window.APEX_UI = (function () {
  function fmtMoney(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function renderProfileHeader(save) {
    const setText = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    setText('ui-level', 'LV ' + save.level);
    setText('ui-driver-name', save.driverName);
    setText('ui-cash', fmtMoney(save.cash));
    const xpBar = document.getElementById('ui-xp-bar');
    if (xpBar) {
      const need = save.level * 500;
      xpBar.style.width = Math.min(100, Math.round((save.xp / need) * 100)) + '%';
    }
    setText('prof-name', save.driverName);
    setText('prof-level', save.level);
    setText('prof-cash', '$' + fmtMoney(save.cash));
    setText('prof-races', save.racesPlayed);
    setText('prof-best-drift', fmtMoney(save.bestDrift));
    setText('prof-best-speed', Math.round(save.bestSpeed) + ' KM/H');
  }

  function updateCarStatsDisplay(carDef, custom, carIndex) {
    const st = window.APEX_PHYSICS.computeStats(carDef, custom);
    const setText = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
    setText('main-car-tag', `KOLEKSI UTAMA • ${carIndex + 1}/${window.APEX_CONFIG.CARS.length}`);
    setText('main-car-name', carDef.name);
    setText('main-stat-hp', st.hp);
    setText('main-stat-top', st.topSpeed);
    setText('main-stat-acc', st.accel);
    setText('garage-car-label', carDef.name);
    setText('gp-hp', st.hp);
    setText('gp-tq', st.torque);
    setText('gp-top', st.topSpeed);
    setText('gp-grip', st.grip);
    setText('gp-wt', st.weight);
  }

  function renderGarageTab(tab, app) {
    const body = document.getElementById('garage-panel-body');
    if (!body) return;
    const carDef = window.APEX_CONFIG.CARS[app.save.selectedCar];
    const custom = app.getCurrentCustom();

    if (tab === 'cars') {
      body.innerHTML = `<div class="chip-scroll">${
        window.APEX_CONFIG.CARS.map((c, idx) => `
          <button class="car-select-card ${idx === app.save.selectedCar ? 'active' : ''}" data-select-car="${idx}">
            <div class="car-swatch-dot" style="background:${c.defaultColor}; border-bottom: 3px solid ${c.accentColor}"></div>
            <div class="car-card-name">${c.name}</div>
            <div class="car-card-sub">${c.baseStats.hp} HP • ${c.subtitle}</div>
          </button>
        `).join('')
      }</div>`;
      body.querySelectorAll('[data-select-car]').forEach(btn => {
        btn.addEventListener('click', () => {
          app.selectCar(Number(btn.dataset.selectCar));
        });
      });
    } else if (tab === 'body') {
      const groups = [
        { key: 'frontBumper', label: 'Bumper Depan' },
        { key: 'rearBumper', label: 'Bumper Belakang' },
        { key: 'bodyKit', label: 'Body Kit / Wide' },
        { key: 'spoiler', label: 'Spoiler / Wing' },
        { key: 'hood', label: 'Kap Mesin' },
        { key: 'exhaust', label: 'Knalpot' }
      ];
      body.innerHTML = `<div class="opt-grid">${
        groups.map(g => {
          const opts = window.APEX_CONFIG.BODY_PARTS[g.key];
          return `<div class="opt-group">
            <div class="opt-label">${g.label}</div>
            <div class="opt-pills">${
              opts.map(o => {
                const active = (custom[g.key] || 0) === o.id;
                const priceTag = o.cost > 0 && !active ? ` ($${(o.cost / 1000).toFixed(1)}k)` : '';
                return `<button class="opt-pill ${active ? 'active' : ''}" data-body="${g.key}" data-val="${o.id}" data-cost="${o.cost}">${o.label}${priceTag}</button>`;
              }).join('')
            }</div>
          </div>`;
        }).join('')
      }</div>`;
      body.querySelectorAll('[data-body]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.body;
          const val = Number(btn.dataset.val);
          const cost = Number(btn.dataset.cost);
          app.applyBodyPart(key, val, cost);
        });
      });
    } else if (tab === 'paint') {
      body.innerHTML = `<div class="opt-grid">
        <div class="opt-group">
          <div class="opt-label">Warna Bodi</div>
          <div class="opt-pills">${
            window.APEX_CONFIG.PAINTS.map(hex =>
              `<button class="color-swatch ${(custom.color || carDef.defaultColor) === hex ? 'active' : ''}" data-color="${hex}" style="background:${hex}"></button>`
            ).join('')
          }</div>
        </div>
        <div class="opt-group">
          <div class="opt-label">Tipe Cat (Metallic / Glossy / Carbon)</div>
          <div class="opt-pills">${
            window.APEX_CONFIG.FINISHES.map(f =>
              `<button class="opt-pill ${(custom.finish || carDef.finish) === f.id ? 'active' : ''}" data-finish="${f.id}">${f.label}</button>`
            ).join('')
          }</div>
        </div>
        <div class="opt-group">
          <div class="opt-label">Stiker &amp; Livery</div>
          <div class="opt-pills">${
            window.APEX_CONFIG.LIVERIES.map(lv =>
              `<button class="opt-pill ${(custom.livery || 'none') === lv.id ? 'active' : ''}" data-livery="${lv.id}">${lv.label}</button>`
            ).join('')
          }</div>
        </div>
      </div>`;
      body.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => app.updateCustom({ color: b.dataset.color })));
      body.querySelectorAll('[data-finish]').forEach(b => b.addEventListener('click', () => app.updateCustom({ finish: b.dataset.finish })));
      body.querySelectorAll('[data-livery]').forEach(b => b.addEventListener('click', () => app.updateCustom({ livery: b.dataset.livery })));
    } else if (tab === 'stance') {
      const rims = window.APEX_CONFIG.BODY_PARTS.rims;
      body.innerHTML = `<div class="opt-grid" style="margin-bottom:8px;">
        <div class="opt-group">
          <div class="opt-label">Model Velg</div>
          <div class="opt-pills">${
            rims.map(r => `<button class="opt-pill ${(custom.rims || 0) === r.id ? 'active' : ''}" data-rim="${r.id}">${r.label}</button>`).join('')
          }</div>
        </div>
        <div class="opt-group">
          <div class="opt-label">Lebar Ban</div>
          <div class="opt-pills">${
            [0, 1, 2].map(sz => `<button class="opt-pill ${(custom.tireSize || 0) === sz ? 'active' : ''}" data-tire="${sz}">${['Standar', 'Sport', 'Semi-Slick'][sz]}</button>`).join('')
          }</div>
        </div>
      </div>
      <div class="slider-grid">
        <div class="tune-item">
          <div class="tune-head"><span>Tinggi Suspensi</span><strong id="lbl-rh">${((custom.rideHeight || 0) * 100).toFixed(0)} cm</strong></div>
          <input type="range" id="sl-rh" min="-0.08" max="0.12" step="0.01" value="${custom.rideHeight || 0}" />
        </div>
        <div class="tune-item">
          <div class="tune-head"><span>Sudut Camber</span><strong id="lbl-cam">${(custom.camber || 0).toFixed(1)}°</strong></div>
          <input type="range" id="sl-cam" min="0" max="12" step="0.5" value="${custom.camber || 0}" />
        </div>
      </div>`;
      body.querySelectorAll('[data-rim]').forEach(b => b.addEventListener('click', () => app.updateCustom({ rims: Number(b.dataset.rim) })));
      body.querySelectorAll('[data-tire]').forEach(b => b.addEventListener('click', () => app.updateCustom({ tireSize: Number(b.dataset.tire) })));
      const slRh = document.getElementById('sl-rh');
      const slCam = document.getElementById('sl-cam');
      if (slRh) slRh.addEventListener('input', () => {
        const v = Number(slRh.value);
        document.getElementById('lbl-rh').textContent = (v * 100).toFixed(0) + ' cm';
        app.updateCustom({ rideHeight: v });
      });
      if (slCam) slCam.addEventListener('input', () => {
        const v = Number(slCam.value);
        document.getElementById('lbl-cam').textContent = v.toFixed(1) + '°';
        app.updateCustom({ camber: v });
      });
    } else if (tab === 'engine') {
      body.innerHTML = `<div class="opt-grid">${
        window.APEX_CONFIG.ENGINE_UPGRADES.map(up => {
          const cur = (custom.upgrades && custom.upgrades[up.id]) || 0;
          return `<div class="opt-group">
            <div class="opt-label">${up.label}</div>
            <div class="opt-pills">${
              up.options.map((lbl, idx) => {
                const cost = up.costs[idx];
                const isAct = cur === idx;
                const price = !isAct && idx > cur ? ` ($${(cost / 1000).toFixed(0)}k)` : '';
                return `<button class="opt-pill ${isAct ? 'active' : ''}" data-eng="${up.id}" data-lvl="${idx}" data-cost="${cost}">${lbl}${price}</button>`;
              }).join('')
            }</div>
          </div>`;
        }).join('')
      }</div>`;
      body.querySelectorAll('[data-eng]').forEach(btn => {
        btn.addEventListener('click', () => {
          app.applyEngineUpgrade(btn.dataset.eng, Number(btn.dataset.lvl), Number(btn.dataset.cost));
        });
      });
    } else if (tab === 'tuning') {
      const t = custom.tuning || { gearRatio: 0, driftBias: 0, brakeBias: 0 };
      body.innerHTML = `<div class="slider-grid">
        <div class="tune-item">
          <div class="tune-head"><span>Rasio Gigi (Top Speed ↔ Accel)</span><strong id="lbl-gr">${t.gearRatio >= 0 ? '+' : ''}${t.gearRatio}</strong></div>
          <input type="range" id="sl-gr" min="-2" max="2" step="0.5" value="${t.gearRatio}" />
        </div>
        <div class="tune-item">
          <div class="tune-head"><span>Drift Bias (Grip ↔ Slide)</span><strong id="lbl-db">${t.driftBias}</strong></div>
          <input type="range" id="sl-db" min="-1" max="2" step="0.5" value="${t.driftBias}" />
        </div>
        <div class="tune-item">
          <div class="tune-head"><span>Tekanan Rem</span><strong id="lbl-bb">${t.brakeBias}</strong></div>
          <input type="range" id="sl-bb" min="-1" max="2" step="0.5" value="${t.brakeBias}" />
        </div>
      </div>`;
      const bindTune = (id, lblId, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => {
          const val = Number(el.value);
          document.getElementById(lblId).textContent = (val > 0 ? '+' : '') + val;
          app.updateTuning(key, val);
        });
      };
      bindTune('sl-gr', 'lbl-gr', 'gearRatio');
      bindTune('sl-db', 'lbl-db', 'driftBias');
      bindTune('sl-bb', 'lbl-bb', 'brakeBias');
    }
  }

  function drawMinimap(canvas, world, playerState, mode, cpIdx) {
    if (!canvas || !world) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(7, 11, 20, 0.85)';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    const scale = 0.11;
    const ox = w / 2;
    const oy = h / 2;

    // Road loop
    ctx.strokeStyle = 'rgba(190, 205, 225, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    world.roadSamples.forEach((p, i) => {
      const mx = ox + (p.x - playerState.x) * scale;
      const my = oy + (p.z - playerState.z) * scale;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.stroke();

    // Active checkpoint
    if ((mode === 'sprint' || mode === 'circuit') && world.checkpoints[cpIdx]) {
      const cp = world.checkpoints[cpIdx];
      const cx = ox + (cp.x - playerState.x) * scale;
      const cy = oy + (cp.z - playerState.z) * scale;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // AI opponents
    world.aiRacers.forEach(ai => {
      if (!ai.mesh.visible) return;
      const ax = ox + (ai.mesh.position.x - playerState.x) * scale;
      const ay = oy + (ai.mesh.position.z - playerState.z) * scale;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player dot
    ctx.fillStyle = '#ef233c';
    ctx.beginPath();
    ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawSpeedBlurFX(canvas, kmh, isNos) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const intensity = Math.max(0, (kmh - 140) / 220) + (isNos ? 0.35 : 0);
    if (intensity <= 0.02) return;

    const lines = Math.min(28, Math.floor(10 + intensity * 22));
    ctx.save();
    ctx.strokeStyle = isNos ? `rgba(0, 212, 255, ${Math.min(0.42, intensity * 0.4)})` : `rgba(255,255,255,${Math.min(0.28, intensity * 0.25)})`;
    ctx.lineWidth = isNos ? 2.2 : 1.5;
    const cx = w / 2;
    const cy = h / 2;
    for (let i = 0; i < lines; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = Math.min(w, h) * (0.28 + Math.random() * 0.16);
      const r1 = r0 + 60 + intensity * 140;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { fmtMoney, toast, renderProfileHeader, updateCarStatsDisplay, renderGarageTab, drawMinimap, drawSpeedBlurFX };
})();
