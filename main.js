(function () {
  const SAVE_KEY = 'apex_street_3d_save_v1';

  function loadSave() {
    const def = {
      driverName: 'Okta Racer',
      level: 1,
      xp: 120,
      cash: 150000,
      racesPlayed: 0,
      bestDrift: 0,
      bestSpeed: 0,
      selectedCar: 0,
      settings: {
        graphics: 'high',
        control: 'wheel',
        sensitivity: 1.0,
        timeOfDay: 'day',
        weather: 'clear',
        audio: true
      },
      customs: {}
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(def, parsed, {
          settings: Object.assign(def.settings, parsed.settings || {}),
          customs: parsed.customs || {}
        });
      }
    } catch (e) {}
    return def;
  }

  const state = {
    save: loadSave(),
    mode: 'garage', // 'main' | 'garage' | 'race' | 'driving'
    prevScreen: 'main',
    raceMode: 'freeroam', // 'freeroam' | 'sprint' | 'circuit' | 'drift'
    garageTab: 'cars',
    paused: false,
    camMode: 0, // 0 chase, 1 far, 2 hood
    camOrbitYaw: 0.65,
    camOrbitPitch: 0.28,
    camOrbitDist: 6.4,
    raceTimer: 0,
    countdown: 0,
    cpIdx: 0,
    lap: 1,
    totalLaps: 2,
    totalCps: 10,
    driftChallengeLeft: 90,
    smokeTick: 0,
    fpsFrames: 0,
    fpsTime: performance.now(),
    input: { steer: 0, gas: false, brake: false, rev: false, hb: false, nos: false, left: false, right: false }
  };

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state.save)); } catch (e) {}
  }

  function getCurrentCustom() {
    const car = window.APEX_CONFIG.CARS[state.save.selectedCar];
    if (!state.save.customs[car.id]) {
      state.save.customs[car.id] = {
        color: car.defaultColor,
        finish: car.finish,
        accentColor: car.accentColor,
        livery: 'none',
        frontBumper: 0,
        rearBumper: 0,
        bodyKit: 0,
        spoiler: 0,
        hood: 0,
        exhaust: 0,
        rims: 0,
        tireSize: 0,
        rideHeight: 0,
        camber: 0,
        upgrades: {},
        tuning: { gearRatio: 0, driftBias: 0, brakeBias: 0 }
      };
    }
    return state.save.customs[car.id];
  }

  // Three.js Globals
  let renderer, scene, camera, showroomGroup, world, playerCarMesh;
  let sunLight, hemiLight, ambientLight;
  let envMaps = {};
  let customGlbCar = null;
  let carState = window.APEX_PHYSICS.createCarState();
  let lastFrame = performance.now();
  let rafId = null;

  function setLoading(pct, msg) {
    const bar = document.getElementById('loading-bar');
    const txt = document.getElementById('loading-status');
    const pctEl = document.getElementById('loading-pct');
    if (bar) bar.style.width = pct + '%';
    if (txt) txt.textContent = msg;
    if (pctEl) pctEl.textContent = Math.round(pct) + '%';
  }

  function applyGraphicsSettings() {
    if (!renderer) return;
    const g = state.save.settings.graphics;
    const dpr = window.devicePixelRatio || 1;
    if (g === 'low') {
      renderer.setPixelRatio(Math.min(1, dpr));
      renderer.shadowMap.enabled = false;
    } else if (g === 'medium') {
      renderer.setPixelRatio(Math.min(1.25, dpr));
      renderer.shadowMap.enabled = true;
    } else if (g === 'high') {
      renderer.setPixelRatio(Math.min(1.6, dpr));
      renderer.shadowMap.enabled = true;
    } else {
      renderer.setPixelRatio(Math.min(2.0, dpr));
      renderer.shadowMap.enabled = true;
    }
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function applyEnvironment() {
    const t = state.save.settings.timeOfDay;
    const w = state.save.settings.weather;
    const inShowroom = state.mode !== 'driving';

    if (inShowroom) {
      scene.background = new THREE.Color(0x0a0e18);
      scene.fog = new THREE.FogExp2(0x0a0e18, 0.025);
      sunLight.intensity = 1.1;
      hemiLight.intensity = 0.7;
      ambientLight.intensity = 0.55;
      if (playerCarMesh && playerCarMesh.userData.headlight) playerCarMesh.userData.headlight.intensity = 0;
      document.getElementById('rain-overlay').classList.add('hidden');
      return;
    }

    let sky = 0x7cb7eb;
    let fogDensity = 0.0014;
    if (t === 'night') {
      sky = 0x070d1d;
      sunLight.color.setHex(0x88aaff);
      sunLight.intensity = 0.38;
      sunLight.position.set(-40, 80, -40);
      hemiLight.intensity = 0.25;
      ambientLight.intensity = 0.25;
    } else if (t === 'sunset') {
      sky = 0xde7a54;
      sunLight.color.setHex(0xffb570);
      sunLight.intensity = 1.65;
      sunLight.position.set(-140, 48, -90);
      hemiLight.intensity = 0.55;
      ambientLight.intensity = 0.35;
    } else {
      sky = 0x7cb7eb;
      sunLight.color.setHex(0xfff4df);
      sunLight.intensity = 1.9;
      sunLight.position.set(120, 140, 80);
      hemiLight.intensity = 0.75;
      ambientLight.intensity = 0.42;
    }

    if (w === 'fog') fogDensity = 0.0085;
    else if (w === 'rain') {
      fogDensity = 0.0042;
      sunLight.intensity *= 0.65;
    }

    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.FogExp2(sky, fogDensity);

    if (playerCarMesh && playerCarMesh.userData.headlight) {
      playerCarMesh.userData.headlight.intensity = t === 'night' ? 3.2 : (t === 'sunset' || w === 'fog' ? 1.4 : 0);
    }
    const rainEl = document.getElementById('rain-overlay');
    if (w === 'rain') rainEl.classList.remove('hidden');
    else rainEl.classList.add('hidden');
  }

  function rebuildPlayerCar() {
    if (playerCarMesh) scene.remove(playerCarMesh);
    const carDef = window.APEX_CONFIG.CARS[state.save.selectedCar];
    const custom = getCurrentCustom();
    const envKey = state.mode === 'driving' ? state.save.settings.timeOfDay : 'showroom';
    const env = envMaps[envKey] || envMaps.showroom;

    if (customGlbCar) {
      playerCarMesh = customGlbCar.clone();
      playerCarMesh.userData = customGlbCar.userData;
    } else {
      playerCarMesh = window.APEX_CARS.buildCar(carDef, custom, env);
    }
    scene.add(playerCarMesh);
    if (state.mode !== 'driving') {
      playerCarMesh.position.set(0, 0.16, 0);
      playerCarMesh.rotation.set(0, 0, 0);
    }
    window.APEX_UI.updateCarStatsDisplay(carDef, custom, state.save.selectedCar);
    applyEnvironment();
  }

  function showScreen(name) {
    ['screen-main', 'screen-garage', 'screen-race', 'screen-settings', 'screen-profile', 'screen-hud', 'screen-pause']
      .forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
    const topbar = document.getElementById('menu-topbar');
    const target = document.getElementById('screen-' + name);
    if (target) target.classList.remove('hidden');
    if (name === 'hud') {
      topbar.classList.add('hidden');
    } else {
      topbar.classList.remove('hidden');
    }

    if (name === 'main' || name === 'garage' || name === 'race') {
      state.prevScreen = name;
    }
    checkOrientationHint();
  }

  function checkOrientationHint() {
    const hint = document.getElementById('rotate-hint');
    if (!hint) return;
    if (state.mode === 'driving' && window.innerHeight > window.innerWidth && !state.rotateDismissed) {
      hint.classList.remove('hidden');
    } else {
      hint.classList.add('hidden');
    }
  }

  function enterGarage(tab) {
    state.mode = 'garage';
    state.paused = false;
    state.garageTab = tab || 'cars';
    showroomGroup.visible = true;
    world.group.visible = false;
    window.APEX_AUDIO.updateEngine(0, false, false, false);
    rebuildPlayerCar();
    document.querySelectorAll('#garage-tabs .tab-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tab === state.garageTab);
    });
    window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
    showScreen('garage');
  }

  function enterMainMenu() {
    state.mode = 'main';
    state.paused = false;
    showroomGroup.visible = true;
    world.group.visible = false;
    window.APEX_AUDIO.updateEngine(0, false, false, false);
    rebuildPlayerCar();
    showScreen('main');
  }

  function startDriveMode(mode) {
    window.APEX_AUDIO.init();
    state.raceMode = mode || 'freeroam';
    state.mode = 'driving';
    state.paused = false;
    showroomGroup.visible = false;
    world.group.visible = true;
    rebuildPlayerCar();

    // Position player on start line
    const p0 = world.curve.getPointAt(0);
    const t0 = world.curve.getTangentAt(0);
    carState = window.APEX_PHYSICS.createCarState();
    carState.x = p0.x;
    carState.z = p0.z;
    carState.heading = Math.atan2(t0.x, t0.z);

    state.raceTimer = 0;
    state.cpIdx = 0;
    state.lap = 1;
    state.driftChallengeLeft = 90;
    state.countdown = (state.raceMode === 'sprint' || state.raceMode === 'circuit') ? 3.2 : 0;

    // Setup checkpoints & AI racers
    world.checkpoints.forEach((cp, i) => {
      cp.mesh.visible = (state.raceMode === 'sprint' || state.raceMode === 'circuit') && i === 0;
    });
    world.aiRacers.forEach((ai, idx) => {
      const showAi = (state.raceMode === 'sprint' || state.raceMode === 'circuit');
      ai.mesh.visible = showAi;
      ai.t = 0.002 + idx * 0.002;
      ai.laps = 0;
      ai.progress = 0;
    });

    document.getElementById('hud-mode-name').textContent =
      state.raceMode === 'sprint' ? 'SPRINT RACE' :
      state.raceMode === 'circuit' ? 'CIRCUIT (2 LAP)' :
      state.raceMode === 'drift' ? 'DRIFT CHALLENGE' : 'FREE ROAM';

    updateControlVisibility();
    showScreen('hud');
    applyEnvironment();
    window.APEX_UI.toast(`Mode ${state.raceMode.toUpperCase()} dimulai!`);
  }

  function finishEvent(title, rewardCash, rewardXp, extraText) {
    state.paused = true;
    state.save.cash += rewardCash;
    state.save.xp += rewardXp;
    state.save.racesPlayed += 1;
    while (state.save.xp >= state.save.level * 500) {
      state.save.xp -= state.save.level * 500;
      state.save.level += 1;
      window.APEX_UI.toast(`LEVEL UP! Sekarang LV ${state.save.level}`);
    }
    if (carState.driftTotal > state.save.bestDrift) state.save.bestDrift = carState.driftTotal;
    if (carState.bestSpeedKmh > state.save.bestSpeed) state.save.bestSpeed = carState.bestSpeedKmh;
    persist();
    window.APEX_UI.renderProfileHeader(state.save);
    window.APEX_AUDIO.cash();

    document.getElementById('pause-title').textContent = title;
    const statsEl = document.getElementById('pause-stats');
    statsEl.innerHTML = `
      <div>${extraText}</div>
      <div>Hadiah Uang: <strong style="color:#22c55e">+$${window.APEX_UI.fmtMoney(rewardCash)}</strong></div>
      <div>Bonus XP: <strong style="color:#00b4ff">+${rewardXp} XP</strong></div>
      <div>Top Speed: <strong>${Math.round(carState.bestSpeedKmh)} KM/H</strong></div>
    `;
    statsEl.classList.remove('hidden');
    document.getElementById('btn-resume').classList.add('hidden');
    showScreen('pause');
  }

  function updateControlVisibility() {
    const isWheel = state.save.settings.control === 'wheel';
    document.getElementById('steer-wheel-wrap').classList.toggle('hidden', !isWheel);
    document.getElementById('steer-buttons-wrap').classList.toggle('hidden', isWheel);
  }

  const appAPI = {
    save: state.save,
    getCurrentCustom,
    selectCar(idx) {
      customGlbCar = null;
      state.save.selectedCar = idx;
      persist();
      window.APEX_AUDIO.click();
      rebuildPlayerCar();
      window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
    },
    updateCustom(patch) {
      Object.assign(getCurrentCustom(), patch);
      persist();
      rebuildPlayerCar();
      window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
    },
    applyBodyPart(key, val, cost) {
      const custom = getCurrentCustom();
      if (custom[key] === val) return;
      if (cost > 0 && state.save.cash < cost) {
        window.APEX_UI.toast('Uang tidak cukup!');
        return;
      }
      if (cost > 0) state.save.cash -= cost;
      custom[key] = val;
      persist();
      window.APEX_AUDIO.cash();
      window.APEX_UI.renderProfileHeader(state.save);
      rebuildPlayerCar();
      window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
    },
    applyEngineUpgrade(id, lvl, cost) {
      const custom = getCurrentCustom();
      const cur = custom.upgrades[id] || 0;
      if (cur === lvl) return;
      if (lvl > cur) {
        if (state.save.cash < cost) {
          window.APEX_UI.toast('Saldo kurang untuk upgrade ini!');
          return;
        }
        state.save.cash -= cost;
        window.APEX_AUDIO.cash();
      }
      custom.upgrades[id] = lvl;
      persist();
      window.APEX_UI.renderProfileHeader(state.save);
      rebuildPlayerCar();
      window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
    },
    updateTuning(key, val) {
      const c = getCurrentCustom();
      c.tuning = c.tuning || { gearRatio: 0, driftBias: 0, brakeBias: 0 };
      c.tuning[key] = val;
      persist();
      const carDef = window.APEX_CONFIG.CARS[state.save.selectedCar];
      window.APEX_UI.updateCarStatsDisplay(carDef, c, state.save.selectedCar);
    }
  };

  function bindTouchControls() {
    const bindHold = (id, field) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (e) => { e.preventDefault(); window.APEX_AUDIO.init(); state.input[field] = true; el.classList.add('pressed'); };
      const off = (e) => { e.preventDefault(); state.input[field] = false; el.classList.remove('pressed'); };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointerleave', off);
      el.addEventListener('pointercancel', off);
    };
    bindHold('btn-gas', 'gas');
    bindHold('btn-brake', 'brake');
    bindHold('btn-rev', 'rev');
    bindHold('btn-hb', 'hb');
    bindHold('btn-nos', 'nos');
    bindHold('btn-left', 'left');
    bindHold('btn-right', 'right');

    // Virtual Steering Wheel drag rotation
    const wheel = document.getElementById('virtual-wheel');
    let wheelActive = false;
    let wheelId = null;
    let wheelCenterX = 0, wheelCenterY = 0, wheelStartAngle = 0, currentDeg = 0;

    function getPointerAngle(cx, cy, x, y) {
      return Math.atan2(y - cy, x - cx) * (180 / Math.PI);
    }
    wheel.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      window.APEX_AUDIO.init();
      wheelActive = true;
      wheelId = e.pointerId;
      wheel.setPointerCapture(e.pointerId);
      const rect = wheel.getBoundingClientRect();
      wheelCenterX = rect.left + rect.width / 2;
      wheelCenterY = rect.top + rect.height / 2;
      wheelStartAngle = getPointerAngle(wheelCenterX, wheelCenterY, e.clientX, e.clientY) - currentDeg;
    });
    wheel.addEventListener('pointermove', (e) => {
      if (!wheelActive || e.pointerId !== wheelId) return;
      e.preventDefault();
      let deg = getPointerAngle(wheelCenterX, wheelCenterY, e.clientX, e.clientY) - wheelStartAngle;
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      currentDeg = Math.max(-110, Math.min(110, deg));
      wheel.style.transform = `rotate(${currentDeg}deg)`;
      state.input.steer = currentDeg / 110;
    });
    const endWheel = (e) => {
      if (!wheelActive || (e && e.pointerId !== wheelId)) return;
      wheelActive = false;
      currentDeg = 0;
      wheel.style.transform = 'rotate(0deg)';
      state.input.steer = 0;
    };
    wheel.addEventListener('pointerup', endWheel);
    wheel.addEventListener('pointercancel', endWheel);

    // 360° Garage Orbit Touch & Mouse
    const canvas = document.getElementById('game-canvas');
    let orbiting = false;
    let lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (state.mode === 'driving') return;
      orbiting = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!orbiting || state.mode === 'driving') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.camOrbitYaw -= dx * 0.008;
      state.camOrbitPitch = Math.max(0.08, Math.min(0.95, state.camOrbitPitch + dy * 0.005));
    });
    window.addEventListener('pointerup', () => orbiting = false);
    canvas.addEventListener('wheel', (e) => {
      if (state.mode === 'driving') return;
      state.camOrbitDist = Math.max(3.8, Math.min(11.5, state.camOrbitDist + e.deltaY * 0.005));
    }, { passive: true });

    // Keyboard support for desktop testing
    const keyMap = {};
    window.addEventListener('keydown', (e) => {
      keyMap[e.code] = true;
      if (e.code === 'KeyC') state.camMode = (state.camMode + 1) % 3;
      syncKeys();
    });
    window.addEventListener('keyup', (e) => {
      keyMap[e.code] = false;
      syncKeys();
    });
    function syncKeys() {
      if (state.mode !== 'driving') return;
      state.input.gas = !!(keyMap['KeyW'] || keyMap['ArrowUp']);
      state.input.brake = !!(keyMap['KeyS'] || keyMap['ArrowDown']);
      state.input.left = !!(keyMap['KeyA'] || keyMap['ArrowLeft']);
      state.input.right = !!(keyMap['KeyD'] || keyMap['ArrowRight']);
      state.input.hb = !!keyMap['Space'];
      state.input.nos = !!(keyMap['ShiftLeft'] || keyMap['ShiftRight']);
    }
  }

  function bindUIEvents() {
    document.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.APEX_AUDIO.init();
        window.APEX_AUDIO.click();
        const act = btn.dataset.action;
        if (act === 'open-world') startDriveMode('freeroam');
        else if (act === 'race-menu') showScreen('race');
        else if (act === 'garage') enterGarage('cars');
        else if (act === 'custom') enterGarage('body');
        else if (act === 'performance') enterGarage('engine');
        else if (act === 'settings') showScreen('settings');
        else if (act === 'back-main') enterMainMenu();
        else if (act === 'back-prev') showScreen(state.prevScreen || 'main');
      });
    });

    document.getElementById('btn-top-settings').addEventListener('click', () => showScreen('settings'));
    document.getElementById('btn-open-profile').addEventListener('click', () => {
      window.APEX_UI.renderProfileHeader(state.save);
      showScreen('profile');
    });
    document.getElementById('btn-save-name').addEventListener('click', () => {
      const v = document.getElementById('input-driver-name').value.trim();
      if (v) {
        state.save.driverName = v;
        persist();
        window.APEX_UI.renderProfileHeader(state.save);
        window.APEX_UI.toast('Nama pembalap disimpan!');
      }
    });

    document.getElementById('btn-dismiss-rotate').addEventListener('click', () => {
      state.rotateDismissed = true;
      document.getElementById('rotate-hint').classList.add('hidden');
    });

    // Garage zoom
    document.getElementById('btn-cam-zoom-in').addEventListener('click', () => state.camOrbitDist = Math.max(3.8, state.camOrbitDist - 0.8));
    document.getElementById('btn-cam-zoom-out').addEventListener('click', () => state.camOrbitDist = Math.min(11.5, state.camOrbitDist + 0.8));
    document.getElementById('btn-cam-reset').addEventListener('click', () => {
      state.camOrbitYaw = 0.65;
      state.camOrbitPitch = 0.28;
      state.camOrbitDist = 6.4;
    });

    // Garage Tabs
    document.querySelectorAll('#garage-tabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.APEX_AUDIO.click();
        state.garageTab = btn.dataset.tab;
        document.querySelectorAll('#garage-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.APEX_UI.renderGarageTab(state.garageTab, appAPI);
      });
    });

    // Race Mode cards
    document.querySelectorAll('.mode-card').forEach(card => {
      card.addEventListener('click', () => {
        window.APEX_AUDIO.click();
        startDriveMode(card.dataset.mode);
      });
    });

    // Settings Controls
    const bindSeg = (id, key, cb) => {
      const grp = document.getElementById(id);
      if (!grp) return;
      grp.querySelectorAll('button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.val === state.save.settings[key]);
        btn.addEventListener('click', () => {
          state.save.settings[key] = btn.dataset.val;
          grp.querySelectorAll('button').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          persist();
          if (cb) cb(btn.dataset.val);
        });
      });
    };
    bindSeg('set-graphics', 'graphics', () => applyGraphicsSettings());
    bindSeg('set-control', 'control', () => updateControlVisibility());
    bindSeg('set-time', 'timeOfDay', () => applyEnvironment());
    bindSeg('set-weather', 'weather', () => applyEnvironment());

    const sensEl = document.getElementById('set-sensitivity');
    sensEl.value = state.save.settings.sensitivity;
    document.getElementById('set-sens-val').textContent = state.save.settings.sensitivity.toFixed(1) + 'x';
    sensEl.addEventListener('input', () => {
      state.save.settings.sensitivity = Number(sensEl.value);
      document.getElementById('set-sens-val').textContent = state.save.settings.sensitivity.toFixed(1) + 'x';
      persist();
    });

    const audioBtn = document.getElementById('set-audio');
    audioBtn.addEventListener('click', () => {
      state.save.settings.audio = !state.save.settings.audio;
      audioBtn.textContent = state.save.settings.audio ? 'ON' : 'OFF';
      audioBtn.classList.toggle('active', state.save.settings.audio);
      window.APEX_AUDIO.setEnabled(state.save.settings.audio);
      persist();
    });

    // Custom GLB/GLTF import
    const glbInput = document.getElementById('glb-upload-input');
    if (glbInput) {
      glbInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        window.APEX_UI.toast('Memuat model 3D ' + file.name + '...');
        window.APEX_CARS.loadCustomGLB(file, (wrap) => {
          customGlbCar = wrap;
          rebuildPlayerCar();
          window.APEX_UI.toast('Model GLB berhasil dimuat!');
        }, (err) => window.APEX_UI.toast(err));
      });
    }

    // HUD Quick Buttons
    document.getElementById('btn-hud-cam').addEventListener('click', () => {
      state.camMode = (state.camMode + 1) % 3;
      window.APEX_UI.toast(['Kamera Chase', 'Kamera Far', 'Kamera Kap Mesin'][state.camMode]);
    });
    document.getElementById('btn-hud-time').addEventListener('click', () => {
      const order = ['day', 'sunset', 'night'];
      const next = order[(order.indexOf(state.save.settings.timeOfDay) + 1) % order.length];
      state.save.settings.timeOfDay = next;
      applyEnvironment();
      window.APEX_UI.toast('Waktu: ' + next.toUpperCase());
    });
    document.getElementById('btn-hud-weather').addEventListener('click', () => {
      const order = ['clear', 'rain', 'fog'];
      const next = order[(order.indexOf(state.save.settings.weather) + 1) % order.length];
      state.save.settings.weather = next;
      applyEnvironment();
      window.APEX_UI.toast('Cuaca: ' + next.toUpperCase());
    });
    document.getElementById('btn-hud-pause').addEventListener('click', () => {
      state.paused = true;
      document.getElementById('pause-title').textContent = 'Jeda Balapan';
      document.getElementById('pause-stats').classList.add('hidden');
      document.getElementById('btn-resume').classList.remove('hidden');
      showScreen('pause');
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
      state.paused = false;
      showScreen('hud');
    });
    document.getElementById('btn-restart-race').addEventListener('click', () => startDriveMode(state.raceMode));
    document.getElementById('btn-to-garage').addEventListener('click', () => enterGarage('cars'));
  }

  function resizeAll() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    applyGraphicsSettings();
    const fx = document.getElementById('fx-overlay');
    if (fx) { fx.width = window.innerWidth; fx.height = window.innerHeight; }
    checkOrientationHint();
  }

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // FPS meter
    state.fpsFrames++;
    if (now - state.fpsTime >= 600) {
      const fps = Math.round((state.fpsFrames * 1000) / (now - state.fpsTime));
      const fpsEl = document.getElementById('hud-fps');
      if (fpsEl) fpsEl.textContent = fps + ' FPS';
      state.fpsFrames = 0;
      state.fpsTime = now;
    }

    if (state.mode !== 'driving') {
      // Smooth showroom orbit rotation
      state.camOrbitYaw += dt * 0.16;
      const d = state.camOrbitDist;
      const px = Math.sin(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * d;
      const py = Math.sin(state.camOrbitPitch) * d + 0.85;
      const pz = Math.cos(state.camOrbitYaw) * Math.cos(state.camOrbitPitch) * d;
      camera.position.set(px, py, pz);
      camera.lookAt(0, 0.72, 0);
      renderer.render(scene, camera);
      return;
    }

    if (!state.paused) {
      // Countdown before race starts
      const cdEl = document.getElementById('countdown-text');
      if (state.countdown > 0) {
        const prevCeil = Math.ceil(state.countdown);
        state.countdown -= dt;
        const curCeil = Math.ceil(state.countdown);
        if (curCeil !== prevCeil && curCeil > 0) window.APEX_AUDIO.beep(false);
        if (state.countdown <= 0) {
          window.APEX_AUDIO.beep(true);
          cdEl.textContent = 'GO!';
          setTimeout(() => cdEl.classList.add('hidden'), 650);
        } else {
          cdEl.textContent = String(curCeil);
          cdEl.classList.remove('hidden');
        }
      } else {
        // Steering from buttons or wheel
        if (state.save.settings.control === 'buttons') {
          state.input.steer = (state.input.right ? 1 : 0) - (state.input.left ? 1 : 0);
        } else if (state.input.left || state.input.right) {
          state.input.steer = (state.input.right ? 1 : 0) - (state.input.left ? 1 : 0);
        }

        const carDef = window.APEX_CONFIG.CARS[state.save.selectedCar];
        const stats = window.APEX_PHYSICS.computeStats(carDef, getCurrentCustom());
        carState.offRoad = window.APEX_WORLD.distToRoad(carState.x, carState.z, world.roadSamples) > world.roadWidth * 0.56;
        window.APEX_PHYSICS.stepCar(carState, state.input, stats, dt, state.save.settings.sensitivity, state.save.settings.weather);

        state.raceTimer += dt;

        // Drift challenge countdown
        if (state.raceMode === 'drift') {
          state.driftChallengeLeft -= dt;
          if (state.driftChallengeLeft <= 0) {
            const total = carState.driftTotal + Math.round(carState.driftScoreLive * carState.driftMult);
            const reward = Math.min(25000, 3500 + Math.round(total * 1.4));
            finishEvent('Drift Challenge Selesai!', reward, 450, `Total Skor Drift: <strong>${window.APEX_UI.fmtMoney(total)}</strong>`);
          }
        }

        // Checkpoints for Sprint / Circuit
        if (state.raceMode === 'sprint' || state.raceMode === 'circuit') {
          const cp = world.checkpoints[state.cpIdx];
          if (cp && Math.hypot(carState.x - cp.x, carState.z - cp.z) < cp.radius) {
            cp.mesh.visible = false;
            state.cpIdx++;
            window.APEX_AUDIO.beep(true);
            if (state.cpIdx >= state.totalCps) {
              if (state.raceMode === 'sprint' || state.lap >= state.totalLaps) {
                const cashR = state.raceMode === 'sprint' ? 12000 : 22000;
                const xpR = state.raceMode === 'sprint' ? 350 : 600;
                finishEvent('FINISH! Mantap!', cashR, xpR, `Waktu Tempuh: <strong>${state.raceTimer.toFixed(1)}s</strong>`);
              } else {
                state.lap++;
                state.cpIdx = 0;
                window.APEX_UI.toast(`LAP ${state.lap}/${state.totalLaps}!`);
              }
            }
            if (world.checkpoints[state.cpIdx]) world.checkpoints[state.cpIdx].mesh.visible = true;
          }
        }

        // Update AI Traffic
        world.traffic.forEach(tr => {
          tr.t = (tr.t + tr.speed * dt) % 1;
          const p = world.curve.getPointAt(tr.t);
          const tan = world.curve.getTangentAt(tr.t);
          const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
          tr.mesh.position.set(p.x + side.x * tr.laneOffset, 0.04, p.z + side.z * tr.laneOffset);
          tr.mesh.rotation.y = Math.atan2(tan.x, tan.z);
        });

        // Update AI Racers
        world.aiRacers.forEach(ai => {
          if (!ai.mesh.visible) return;
          ai.t = (ai.t + ai.baseSpeed * dt) % 1;
          const p = world.curve.getPointAt(ai.t);
          const tan = world.curve.getTangentAt(ai.t);
          const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
          ai.mesh.position.set(p.x + side.x * ai.laneOffset, 0.04, p.z + side.z * ai.laneOffset);
          ai.mesh.rotation.y = Math.atan2(tan.x, tan.z);
        });

        // Smoke & Dust Particles
        state.smokeTick += dt;
        if (state.smokeTick > 0.045) {
          state.smokeTick = 0;
          if (carState.isDrifting) {
            const bx = carState.x - Math.sin(carState.heading) * 1.6;
            const bz = carState.z - Math.cos(carState.heading) * 1.6;
            world.spawnParticle(bx, 0.28, bz, 0xe5e7eb, 0.85);
          } else if (carState.offRoad && carState.speed > 6) {
            const bx = carState.x - Math.sin(carState.heading) * 1.6;
            const bz = carState.z - Math.cos(carState.heading) * 1.6;
            world.spawnParticle(bx, 0.24, bz, 0x9c8262, 0.9);
          }
        }
        world.updateParticles(dt);

        // Apply car transform & wheel spin / steer / NOS flames
        playerCarMesh.position.set(carState.x, 0.05, carState.z);
        playerCarMesh.rotation.set(0, carState.heading, 0);
        const ud = playerCarMesh.userData;
        if (ud) {
          if (ud.wheelPivots) {
            ud.wheelPivots.forEach(wp => {
              if (wp.front) wp.pivot.rotation.y = -carState.steerAngle * 0.48;
            });
          }
          if (ud.wheels) {
            ud.wheels.forEach(w => { w.rotation.x = carState.wheelSpin; });
          }
          if (ud.nosFlames) {
            ud.nosFlames.forEach(fl => {
              fl.visible = carState.nosActive;
              if (carState.nosActive) fl.scale.y = 0.75 + Math.random() * 0.65;
            });
          }
        }

        // Update audio
        window.APEX_AUDIO.updateEngine(carState.rpmNorm, carState.isDrifting, carState.nosActive, true);
      }

      // Dynamic Camera Follow
      const fwdX = Math.sin(carState.heading);
      const fwdZ = Math.cos(carState.heading);
      const kmh = carState.speed * 3.6;
      const targetFov = 58 + Math.min(20, kmh * 0.06) + (carState.nosActive ? 10 : 0);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();

      if (state.camMode === 2) {
        camera.position.set(carState.x + fwdX * 0.6, 1.38, carState.z + fwdZ * 0.6);
        camera.lookAt(carState.x + fwdX * 26, 1.05, carState.z + fwdZ * 26);
      } else {
        const dist = state.camMode === 1 ? 10.6 : 7.6;
        const height = state.camMode === 1 ? 4.2 : 2.95;
        const tx = carState.x - fwdX * dist;
        const tz = carState.z - fwdZ * dist;
        camera.position.lerp(new THREE.Vector3(tx, height, tz), Math.min(1, dt * 7.5));
        camera.lookAt(carState.x + fwdX * 4.5, 1.15, carState.z + fwdZ * 4.5);
      }

      // Update HUD
      document.getElementById('hud-speed').textContent = Math.round(kmh);
      document.getElementById('hud-gear').textContent = carState.gear;
      document.getElementById('hud-rpm-bar').style.width = Math.round(carState.rpmNorm * 100) + '%';
      document.getElementById('hud-nos-bar').style.width = Math.round(carState.nos) + '%';

      const mins = Math.floor((state.raceMode === 'drift' ? Math.max(0, state.driftChallengeLeft) : state.raceTimer) / 60);
      const secs = Math.floor((state.raceMode === 'drift' ? Math.max(0, state.driftChallengeLeft) : state.raceTimer) % 60);
      document.getElementById('hud-timer').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      document.getElementById('hud-race-info').textContent =
        state.raceMode === 'drift' ? `SKOR: ${window.APEX_UI.fmtMoney(carState.driftTotal)}` :
        state.raceMode === 'freeroam' ? (carState.offRoad ? 'OFF-ROAD (DEBU)' : 'ASPAL JALAN RAYA') :
        `CP ${state.cpIdx}/${state.totalCps} • LAP ${state.lap}/${state.raceMode === 'circuit' ? state.totalLaps : 1}`;

      const dp = document.getElementById('drift-popup');
      if (carState.isDrifting && carState.driftScoreLive > 20) {
        dp.classList.remove('hidden');
        document.getElementById('drift-score-live').textContent = Math.round(carState.driftScoreLive);
        document.getElementById('drift-mult').textContent = 'x' + carState.driftMult;
      } else {
        dp.classList.add('hidden');
      }

      window.APEX_UI.drawMinimap(document.getElementById('minimap-canvas'), world, carState, state.raceMode, state.cpIdx);
      window.APEX_UI.drawSpeedBlurFX(document.getElementById('fx-overlay'), kmh, carState.nosActive);
    }

    renderer.render(scene, camera);
  }

  function init() {
    setLoading(15, 'Menyiapkan WebGLRenderer & PBR...');
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    applyGraphicsSettings();

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 1600);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x3a4d30, 0.72);
    sunLight = new THREE.DirectionalLight(0xfff4df, 1.85);
    sunLight.position.set(120, 140, 80);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(ambientLight, hemiLight, sunLight);

    setTimeout(() => {
      setLoading(42, 'Membangun peta refleksi showroom & langit...');
      envMaps.showroom = window.APEX_TEXTURES.createEnvMap(renderer, 'showroom');
      envMaps.day = window.APEX_TEXTURES.createEnvMap(renderer, 'day');
      envMaps.sunset = window.APEX_TEXTURES.createEnvMap(renderer, 'sunset');
      envMaps.night = window.APEX_TEXTURES.createEnvMap(renderer, 'night');

      setTimeout(() => {
        setLoading(68, 'Merakit showroom garasi & dunia open world 3D...');
        showroomGroup = window.APEX_WORLD.createShowroomGroup(envMaps.showroom);
        scene.add(showroomGroup);

        world = window.APEX_WORLD.createOpenWorld(state.save.settings.graphics, envMaps.day);
        world.group.visible = false;
        scene.add(world.group);

        setTimeout(() => {
          setLoading(90, 'Memuat 7 supercar volumetrik PBR...');
          window.APEX_UI.renderProfileHeader(state.save);
          bindTouchControls();
          bindUIEvents();
          window.addEventListener('resize', resizeAll);
          resizeAll();
          enterMainMenu();

          setLoading(100, 'Siap melaju!');
          const loadEl = document.getElementById('loading-screen');
          loadEl.style.opacity = '0';
          setTimeout(() => loadEl.classList.add('hidden'), 480);

          if (rafId) cancelAnimationFrame(rafId);
          lastFrame = performance.now();
          rafId = requestAnimationFrame(tick);
        }, 120);
      }, 120);
    }, 100);
  }

  window.addEventListener('load', init);
})();
