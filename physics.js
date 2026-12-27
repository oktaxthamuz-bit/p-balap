window.APEX_PHYSICS = (function () {
  // Compute real-time vehicle stats from base car + engine upgrades + tuning sliders
  function computeStats(carDef, custom) {
    const b = carDef.baseStats;
    let hp = b.hp;
    let tq = b.torque;
    let wt = b.weight;
    let top = b.topSpeed;
    let acc = b.accel;
    let hnd = b.handling;
    let brk = b.braking;
    let grip = b.grip;

    const up = (custom && custom.upgrades) || {};
    window.APEX_CONFIG.ENGINE_UPGRADES.forEach(item => {
      const lvl = up[item.id] || 0;
      if (lvl > 0) {
        if (item.hp) hp += item.hp[lvl] || 0;
        if (item.tq) tq += item.tq[lvl] || 0;
        if (item.wt) wt += item.wt[lvl] || 0;
        if (item.topBonus) top += item.topBonus[lvl] || 0;
        if (item.accBonus) acc += item.accBonus[lvl] || 0;
        if (item.brkBonus) brk += item.brkBonus[lvl] || 0;
        if (item.hndBonus) hnd += item.hndBonus[lvl] || 0;
        if (item.gripBonus) grip += item.gripBonus[lvl] || 0;
      }
    });

    // Body aero effects
    if (custom) {
      if (custom.spoiler >= 2) { grip += 5; top -= 4; }
      if (custom.bodyKit === 2) { grip += 6; hnd += 4; wt += 18; }
      if (custom.tireSize) { grip += custom.tireSize * 3; }

      // Tuning sliders
      const tune = custom.tuning || {};
      if (tune.gearRatio) {
        top += tune.gearRatio * 14;
        acc += tune.gearRatio * 0.12;
      }
      if (tune.driftBias) {
        hnd += tune.driftBias * 3;
        grip -= tune.driftBias * 6;
      }
      if (tune.brakeBias) {
        brk += tune.brakeBias * 3;
      }
    }

    // Power-to-weight scaling
    const hpGain = hp - b.hp;
    top += hpGain * 0.095;
    acc -= hpGain * 0.0014;

    return {
      hp: Math.round(hp),
      torque: Math.round(tq),
      topSpeed: Math.max(220, Math.round(top)),
      accel: Math.max(1.4, Number(acc.toFixed(2))),
      handling: Math.max(40, Math.min(100, Math.round(hnd))),
      braking: Math.max(40, Math.min(100, Math.round(brk))),
      grip: Math.max(40, Math.min(100, Math.round(grip))),
      weight: Math.max(980, Math.round(wt))
    };
  }

  function createCarState() {
    return {
      x: 0,
      z: 0,
      heading: 0,
      speed: 0,        // m/s
      vx: 0,
      vz: 0,
      steerAngle: 0,
      slipAngle: 0,
      isDrifting: false,
      offRoad: false,
      gear: 1,
      rpmNorm: 0.15,
      nos: 100,
      nosActive: false,
      wheelSpin: 0,
      driftScoreLive: 0,
      driftMult: 1,
      driftTotal: 0,
      bestSpeedKmh: 0
    };
  }

  function stepCar(state, input, stats, dt, sensitivity, weather) {
    const maxSpeedMs = stats.topSpeed / 3.6;
    const accelPower = (stats.hp / stats.weight) * 44; // realistic responsive feel
    const brakePower = 26 + stats.braking * 0.25;
    const rainGripFactor = weather === 'rain' ? 0.72 : 1.0;

    // Input smoothing
    const targetSteer = input.steer * sensitivity;
    state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, dt * 10);

    // NOS boost
    state.nosActive = !!(input.nos && state.nos > 1 && input.gas);
    if (state.nosActive) {
      state.nos = Math.max(0, state.nos - dt * 28);
    } else {
      state.nos = Math.min(100, state.nos + dt * (state.isDrifting ? 14 : 4.5));
    }

    const fwdX = Math.sin(state.heading);
    const fwdZ = Math.cos(state.heading);
    const rightX = Math.cos(state.heading);
    const rightZ = -Math.sin(state.heading);

    // Forward acceleration / reverse / braking
    let accel = 0;
    if (input.gas) {
      accel = accelPower * (state.nosActive ? 1.52 : 1.0);
    } else if (input.rev) {
      accel = -16;
    } else {
      // Natural engine drag
      accel = -state.speed * 0.42;
    }

    if (input.brake) {
      if (state.speed > 1.5) accel -= brakePower;
      else accel -= 12;
    }
    if (input.hb) {
      accel -= state.speed * 0.9;
    }
    if (state.offRoad) {
      accel -= state.speed * 0.85;
    }

    // Apply forward velocity
    let fwdVel = state.vx * fwdX + state.vz * fwdZ;
    let latVel = state.vx * rightX + state.vz * rightZ;

    fwdVel += accel * dt;
    const capMs = state.nosActive ? maxSpeedMs * 1.18 : maxSpeedMs;
    if (fwdVel > capMs) fwdVel = capMs;
    if (fwdVel < -16) fwdVel = -16;

    // Steering angular velocity
    const speedFactor = Math.min(1, Math.abs(fwdVel) / 14);
    const steerDir = fwdVel >= -0.5 ? 1 : -1;
    const driftBonus = input.hb ? 1.48 : 1.0;
    const turnRate = (1.65 + (stats.handling / 100) * 0.95) * driftBonus;
    state.heading -= state.steerAngle * turnRate * speedFactor * steerDir * dt;

    // Lateral grip (lower when handbrake or rain or driftBias)
    const gripCoeff = (input.hb ? 1.6 : (3.4 + (stats.grip / 100) * 4.5)) * rainGripFactor * (state.offRoad ? 0.65 : 1.0);
    latVel *= Math.max(0, 1 - gripCoeff * dt);

    // Recombine world velocity
    const nFwdX = Math.sin(state.heading);
    const nFwdZ = Math.cos(state.heading);
    const nRightX = Math.cos(state.heading);
    const nRightZ = -Math.sin(state.heading);
    state.vx = nFwdX * fwdVel + nRightX * latVel;
    state.vz = nFwdZ * fwdVel + nRightZ * latVel;

    state.x += state.vx * dt;
    state.z += state.vz * dt;
    state.speed = Math.hypot(state.vx, state.vz);
    state.wheelSpin += fwdVel * dt * 2.4;

    // Keep within outer valley bounds
    const maxR = 490;
    const r = Math.hypot(state.x, state.z);
    if (r > maxR) {
      const k = maxR / r;
      state.x *= k;
      state.z *= k;
      state.vx *= -0.3;
      state.vz *= -0.3;
    }

    // Drift detection & scoring
    const slip = Math.abs(latVel);
    state.slipAngle = slip;
    const kmh = state.speed * 3.6;
    if (kmh > state.bestSpeedKmh) state.bestSpeedKmh = kmh;

    if (slip > 3.2 && kmh > 35 && !state.offRoad) {
      state.isDrifting = true;
      state.driftScoreLive += slip * dt * 16;
      state.driftMult = Math.min(5, 1 + Math.floor(state.driftScoreLive / 450));
    } else {
      if (state.isDrifting && state.driftScoreLive > 40) {
        state.driftTotal += Math.round(state.driftScoreLive * state.driftMult);
      }
      state.isDrifting = false;
      state.driftScoreLive = 0;
      state.driftMult = 1;
    }

    // Virtual 6-speed gearbox & RPM curve
    if (input.rev && fwdVel < -0.5) {
      state.gear = 'R';
      state.rpmNorm = Math.min(1, Math.abs(fwdVel) / 14);
    } else if (kmh < 2) {
      state.gear = 'N';
      state.rpmNorm = input.gas ? 0.45 : 0.14;
    } else {
      const gSize = stats.topSpeed / 6;
      const gIdx = Math.min(6, Math.max(1, Math.ceil(kmh / gSize)));
      state.gear = String(gIdx);
      const low = (gIdx - 1) * gSize;
      state.rpmNorm = Math.min(1, Math.max(0.22, (kmh - low) / gSize));
    }
  }

  return { computeStats, createCarState, stepCar };
})();
