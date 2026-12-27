window.APEX_TEXTURES = (function () {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Asphalt PBR (Diffuse + Bump) with cracks, aggregate grain & road markings
  function createAsphaltTextures(isHigh) {
    const size = isHigh ? 512 : 256;
    const diffC = makeCanvas(size, size);
    const bumpC = makeCanvas(size, size);
    const ctx = diffC.getContext('2d');
    const bctx = bumpC.getContext('2d');

    ctx.fillStyle = '#25272d';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Aggregate mineral speckle
    const count = isHigh ? 14000 : 4500;
    for (let i = 0; i < count; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 26 + Math.floor(Math.random() * 44);
      const a = 0.28 + Math.random() * 0.45;
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},${a})`;
      ctx.fillRect(x, y, 2, 2);
      const bv = 90 + Math.floor(Math.random() * 90);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Tire wear dark tracks
    const trackGrad = ctx.createLinearGradient(0, 0, size, 0);
    trackGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
    trackGrad.addColorStop(0.24, 'rgba(0,0,0,0.22)');
    trackGrad.addColorStop(0.32, 'rgba(0,0,0,0.06)');
    trackGrad.addColorStop(0.68, 'rgba(0,0,0,0.06)');
    trackGrad.addColorStop(0.76, 'rgba(0,0,0,0.22)');
    trackGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(0, 0, size, size);

    // Cracks
    ctx.strokeStyle = 'rgba(10,12,16,0.68)';
    bctx.strokeStyle = 'rgb(20,20,20)';
    for (let c = 0; c < 6; c++) {
      let x = Math.random() * size;
      let y = Math.random() * size;
      ctx.lineWidth = 1 + Math.random() * 1.4;
      bctx.lineWidth = ctx.lineWidth;
      ctx.beginPath(); bctx.beginPath();
      ctx.moveTo(x, y); bctx.moveTo(x, y);
      for (let s = 0; s < 10; s++) {
        x += (Math.random() - 0.5) * 32;
        y += Math.random() * 24;
        ctx.lineTo(x, y); bctx.lineTo(x, y);
      }
      ctx.stroke(); bctx.stroke();
    }

    // Edge lines (solid white + slight distress)
    ctx.fillStyle = 'rgba(235, 240, 245, 0.85)';
    ctx.fillRect(size * 0.04, 0, size * 0.022, size);
    ctx.fillRect(size * 0.938, 0, size * 0.022, size);

    // Center dashed yellow line
    ctx.fillStyle = 'rgba(245, 190, 45, 0.88)';
    ctx.fillRect(size * 0.486, size * 0.08, size * 0.028, size * 0.34);
    ctx.fillRect(size * 0.486, size * 0.58, size * 0.028, size * 0.34);

    const map = new THREE.CanvasTexture(diffC);
    const bumpMap = new THREE.CanvasTexture(bumpC);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    return { map, bumpMap };
  }

  // Terrain grass & dirt patch texture
  function createTerrainTexture(isHigh) {
    const size = isHigh ? 512 : 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d4726';
    ctx.fillRect(0, 0, size, size);

    const patches = isHigh ? 5000 : 1800;
    for (let i = 0; i < patches; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 5;
      const roll = Math.random();
      if (roll < 0.75) {
        ctx.fillStyle = `rgba(${34 + Math.floor(Math.random() * 35)},${62 + Math.floor(Math.random() * 44)},${24 + Math.floor(Math.random() * 25)},0.35)`;
      } else {
        // Soil / dry grass flecks
        ctx.fillStyle = `rgba(${88 + Math.floor(Math.random() * 35)},${72 + Math.floor(Math.random() * 25)},${42 + Math.floor(Math.random() * 20)},0.25)`;
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    return tex;
  }

  // 2x2 Twill Carbon Fiber texture
  function createCarbonTexture() {
    const size = 64;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14171f';
    ctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const shift = ((x / 8) + (y / 8)) % 2 === 0;
        const grad = ctx.createLinearGradient(x, y, x + 8, y + 8);
        if (shift) {
          grad.addColorStop(0, '#0d0f14');
          grad.addColorStop(0.5, '#3b4252');
          grad.addColorStop(1, '#0d0f14');
        } else {
          grad.addColorStop(0, '#2a2f3a');
          grad.addColorStop(0.5, '#11141c');
          grad.addColorStop(1, '#2a2f3a');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, 8, 8);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    return tex;
  }

  // Showroom glossy floor texture with subtle radial tech grid
  function createShowroomFloorTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    g.addColorStop(0, '#1e2536');
    g.addColorStop(0.6, '#121622');
    g.addColorStop(1, '#080b12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(0, 180, 255, 0.14)';
    ctx.lineWidth = 2;
    for (let r = 64; r < size / 2; r += 64) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  // Livery decal overlay texture (alpha canvas)
  function createLiveryTexture(type, accentColor) {
    if (!type || type === 'none') return null;
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);

    const col = accentColor || '#ef233c';
    if (type === 'stripes') {
      ctx.fillStyle = col;
      ctx.fillRect(204, 0, 42, 512);
      ctx.fillRect(266, 0, 42, 512);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(194, 0, 6, 512);
      ctx.fillRect(312, 0, 6, 512);
    } else if (type === 'side_slash') {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 380);
      ctx.lineTo(512, 120);
      ctx.lineTo(512, 195);
      ctx.lineTo(0, 455);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(0, 358);
      ctx.lineTo(512, 98);
      ctx.lineTo(512, 114);
      ctx.lineTo(0, 374);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'apex_num') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(196, 196, 120, 120);
      ctx.strokeStyle = col;
      ctx.lineWidth = 8;
      ctx.strokeRect(196, 196, 120, 120);
      ctx.fillStyle = '#090d16';
      ctx.font = '900 italic 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('01', 256, 260);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // Procedural Cube/PMREM environment map so glossy/metallic paint gets crisp reflections
  function createEnvMap(renderer, mode) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();

    const bgColor = mode === 'night' ? 0x091022 : mode === 'sunset' ? 0x2d1b2e : mode === 'showroom' ? 0x0f1420 : 0x5c8dc4;
    envScene.background = new THREE.Color(bgColor);

    const addStrip = (x, y, z, w, h, color, rx, ry) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      envScene.add(m);
    };

    if (mode === 'showroom') {
      addStrip(0, 10, 0, 18, 2.5, 0xffffff, Math.PI / 2, 0);
      addStrip(0, 10, 6, 16, 1.5, 0x00b4ff, Math.PI / 2, 0);
      addStrip(0, 10, -6, 16, 1.5, 0xef233c, Math.PI / 2, 0);
      addStrip(12, 3, 0, 14, 1.8, 0xdceeff, 0, Math.PI / 2);
      addStrip(-12, 3, 0, 14, 1.8, 0xffe6e6, 0, Math.PI / 2);
    } else if (mode === 'night') {
      addStrip(0, 12, -10, 22, 4, 0x1e3a8a, Math.PI / 3, 0);
      addStrip(10, 4, 10, 10, 1.5, 0xffd6a5, 0, -Math.PI / 4);
      addStrip(-10, 4, -10, 10, 1.5, 0x38bdf8, 0, Math.PI / 4);
    } else if (mode === 'sunset') {
      addStrip(0, 10, -14, 30, 8, 0xff7b3b, Math.PI / 4, 0);
      addStrip(0, 14, 6, 28, 10, 0x4c1d95, Math.PI / 2, 0);
      addStrip(0, 2, -18, 10, 5, 0xffd27a, 0, 0);
    } else {
      addStrip(0, 16, 0, 32, 32, 0x99ccff, Math.PI / 2, 0);
      addStrip(0, 10, -14, 12, 6, 0xfff5db, Math.PI / 3, 0);
      addStrip(0, -4, 0, 40, 40, 0x3a4d30, -Math.PI / 2, 0);
    }

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  return {
    createAsphaltTextures,
    createTerrainTexture,
    createCarbonTexture,
    createShowroomFloorTexture,
    createLiveryTexture,
    createEnvMap
  };
})();
