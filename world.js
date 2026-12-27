window.APEX_WORLD = (function () {
  function createRoadCurve() {
    // Long looping open-world circuit with fast highway straight, sweeping mountain S-curves & drift hairpins
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 170),
      new THREE.Vector3(75, 0, 290),
      new THREE.Vector3(210, 0, 310),
      new THREE.Vector3(310, 0, 200),
      new THREE.Vector3(260, 0, 50),
      new THREE.Vector3(320, 0, -120),
      new THREE.Vector3(210, 0, -280),
      new THREE.Vector3(40, 0, -300),
      new THREE.Vector3(-140, 0, -240),
      new THREE.Vector3(-250, 0, -120),
      new THREE.Vector3(-210, 0, 80),
      new THREE.Vector3(-110, 0, 160),
      new THREE.Vector3(-90, 0, 20),
      new THREE.Vector3(-25, 0, -90)
    ];
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
  }

  function buildRibbonGeometry(curve, segments, width) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const half = width * 0.5;
    const totalLen = curve.getLength();

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t % 1);
      const tan = curve.getTangentAt(t % 1);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const lx = p.x - side.x * half;
      const lz = p.z - side.z * half;
      const rx = p.x + side.x * half;
      const rz = p.z + side.z * half;

      positions.push(lx, 0.04, lz, rx, 0.04, rz);
      normals.push(0, 1, 0, 0, 1, 0);
      const v = (t * totalLen) / 14;
      uvs.push(0, v, 1, v);

      if (i < segments) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  function createShowroomGroup(envMap) {
    const group = new THREE.Group();
    const floorTex = window.APEX_TEXTURES.createShowroomFloorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.16, metalness: 0.55, envMap: envMap || null, envMapIntensity: 1.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Raised turntable platform
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0x161b28, metalness: 0.72, roughness: 0.22, envMap: envMap || null })
    );
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    group.add(pad);

    // Glowing cyan/crimson showroom ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.02, 0.045, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x00b4ff })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    group.add(ring);

    // Overhead light bars (for AAA studio feel)
    [-3.2, 0, 3.2].forEach((z, idx) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.08, 0.24),
        new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xffffff : idx === 0 ? 0x00b4ff : 0xef233c })
      );
      bar.position.set(0, 4.2, z);
      group.add(bar);
    });

    // Studio backdrop pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f1422, metalness: 0.4, roughness: 0.65 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.5, 0.6), pillarMat);
      pil.position.set(Math.cos(a) * 11.5, 2.75, Math.sin(a) * 11.5);
      pil.lookAt(0, 2.75, 0);
      group.add(pil);
    }

    const spot1 = new THREE.SpotLight(0xffffff, 2.2, 26, Math.PI / 3, 0.45, 1.2);
    spot1.position.set(5, 8, 6);
    group.add(spot1);
    const spot2 = new THREE.SpotLight(0x00b4ff, 1.5, 24, Math.PI / 3, 0.6, 1.2);
    spot2.position.set(-7, 5, -5);
    group.add(spot2);
    const spot3 = new THREE.SpotLight(0xef233c, 1.3, 24, Math.PI / 3, 0.6, 1.2);
    spot3.position.set(7, 4, -6);
    group.add(spot3);

    return group;
  }

  function createOpenWorld(quality, envMap) {
    const isHigh = quality === 'high' || quality === 'ultra';
    const group = new THREE.Group();
    const curve = createRoadCurve();
    const roadWidth = 17.5;

    // Terrain floor (grass & soil)
    const terrainTex = window.APEX_TEXTURES.createTerrainTexture(isHigh);
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({ map: terrainTex, roughness: 0.96, metalness: 0.02 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.receiveShadow = true;
    group.add(terrain);

    // Asphalt highway mesh
    const asphalt = window.APEX_TEXTURES.createAsphaltTextures(isHigh);
    const roadGeo = buildRibbonGeometry(curve, isHigh ? 320 : 180, roadWidth);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.08,
      roughness: 0.72,
      metalness: 0.08,
      envMap: envMap || null,
      envMapIntensity: 0.35
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Dirt / Gravel shoulder ribbon beneath road
    const shoulderGeo = buildRibbonGeometry(curve, isHigh ? 180 : 100, roadWidth + 7.5);
    const shoulderMat = new THREE.MeshStandardMaterial({ color: 0x5c4d3a, roughness: 0.98, metalness: 0.0 });
    const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    shoulder.position.y = -0.02;
    shoulder.receiveShadow = true;
    group.add(shoulder);

    // Sample road points for proximity/off-road detection
    const roadSamples = [];
    for (let i = 0; i < 200; i++) {
      const p = curve.getPointAt(i / 200);
      roadSamples.push({ x: p.x, z: p.z, t: i / 200 });
    }

    // Distant Layered Mountains framing the valley
    const mtMat = new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.92, metalness: 0.05 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xdbe5f0, roughness: 0.85 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const dist = 540 + (i % 3) * 90;
      const h = 95 + (i * 37 % 110);
      const r = 85 + (i * 19 % 55);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mtMat);
      cone.position.set(Math.cos(a) * dist, h * 0.48, Math.sin(a) * dist);
      cone.rotation.y = a;
      group.add(cone);
      if (h > 140) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.32, 7), snowCapMat);
        cap.position.set(cone.position.x, h * 0.82, cone.position.z);
        group.add(cap);
      }
    }

    // Instanced Trees (Android optimized!)
    const treeCount = quality === 'low' ? 75 : quality === 'medium' ? 140 : 220;
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.6, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.95 });
    const leafGeo = new THREE.ConeGeometry(2.6, 6.2, 7);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.88 });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
    const dummy = new THREE.Object3D();

    let placed = 0;
    for (let attempt = 0; attempt < treeCount * 6 && placed < treeCount; attempt++) {
      const x = (Math.random() - 0.5) * 920;
      const z = (Math.random() - 0.5) * 920;
      if (!isFarFromRoad(x, z, roadSamples, roadWidth * 0.5 + 10)) continue;
      const sc = 0.75 + Math.random() * 1.1;
      dummy.position.set(x, 1.8 * sc, z);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(x, 5.2 * sc, z);
      dummy.updateMatrix();
      leaves.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    trunks.count = placed;
    leaves.count = placed;
    group.add(trunks, leaves);

    // Instanced Rocks & Bushes
    const rockCount = quality === 'low' ? 40 : 95;
    const rockGeo = new THREE.DodecahedronGeometry(1.4, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x626970, roughness: 0.94 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    let rPlaced = 0;
    for (let attempt = 0; attempt < rockCount * 5 && rPlaced < rockCount; attempt++) {
      const x = (Math.random() - 0.5) * 860;
      const z = (Math.random() - 0.5) * 860;
      if (!isFarFromRoad(x, z, roadSamples, roadWidth * 0.5 + 7)) continue;
      const sx = 0.6 + Math.random() * 1.6;
      const sy = 0.4 + Math.random() * 0.8;
      dummy.position.set(x, sy * 0.6, z);
      dummy.scale.set(sx, sy, sx);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      rocks.setMatrixAt(rPlaced++, dummy.matrix);
    }
    rocks.count = rPlaced;
    group.add(rocks);

    // Streetlamps along road edges
    const lampCount = 36;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a313d, metalness: 0.7, roughness: 0.4 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    const lampBulbs = [];
    for (let i = 0; i < lampCount; i++) {
      const t = i / lampCount;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const sSign = i % 2 === 0 ? 1 : -1;
      const lx = p.x + side.x * sSign * (roadWidth * 0.5 + 2.4);
      const lz = p.z + side.z * sSign * (roadWidth * 0.5 + 2.4);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.2, 6), poleMat);
      pole.position.set(lx, 3.6, lz);
      group.add(pole);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.35), bulbMat);
      bulb.position.set(lx - side.x * sSign * 0.7, 7.1, lz - side.z * sSign * 0.7);
      group.add(bulb);
      lampBulbs.push(bulb);
    }

    // Checkpoints (10 glowing arches around the circuit)
    const checkpoints = [];
    const cpCount = 10;
    for (let i = 0; i < cpCount; i++) {
      const t = (i + 0.5) / cpCount;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const arch = new THREE.Group();
      arch.position.set(p.x, 0, p.z);
      arch.lookAt(p.x + tan.x, 0, p.z + tan.z);

      const postMat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0x22c55e : 0x00b4ff, transparent: true, opacity: 0.75 });
      const lPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 0.5), postMat);
      lPost.position.set(-roadWidth * 0.48, 3.25, 0);
      const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 0.5), postMat);
      rPost.position.set(roadWidth * 0.48, 3.25, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(roadWidth * 1.0, 0.5, 0.5), postMat);
      topBar.position.set(0, 6.4, 0);
      arch.add(lPost, rPost, topBar);
      arch.visible = false;
      group.add(arch);
      checkpoints.push({ mesh: arch, x: p.x, z: p.z, t, radius: 13.5 });
    }

    // City Horizon Skyline Buildings near start straightaway
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1a2232, roughness: 0.55, metalness: 0.45 });
    for (let i = 0; i < 16; i++) {
      const bh = 16 + (i * 17 % 42);
      const bw = 10 + (i % 4) * 4;
      const side = i % 2 === 0 ? -1 : 1;
      const bx = side * (46 + (i % 3) * 18);
      const bz = -20 + i * 16;
      if (!isFarFromRoad(bx, bz, roadSamples, 22)) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
      b.position.set(bx, bh * 0.5, bz);
      group.add(b);
    }

    // Particle pool (Tire Smoke & Dirt Dust)
    const pCount = 90;
    const particles = [];
    const smokeGeo = new THREE.SphereGeometry(0.45, 6, 6);
    for (let i = 0; i < pCount; i++) {
      const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
      const m = new THREE.Mesh(smokeGeo, pm);
      m.visible = false;
      group.add(m);
      particles.push({ mesh: m, mat: pm, life: 0, maxLife: 0.8, vx: 0, vy: 0, vz: 0 });
    }
    let pCursor = 0;
    function spawnParticle(x, y, z, colorHex, size) {
      const p = particles[pCursor];
      pCursor = (pCursor + 1) % particles.length;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(size || 0.7);
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 0.55;
      p.life = p.maxLife = 0.65 + Math.random() * 0.35;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = 0.8 + Math.random() * 1.1;
      p.vz = (Math.random() - 0.5) * 1.4;
    }
    function updateParticles(dt) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
          continue;
        }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.multiplyScalar(1 + dt * 1.9);
        p.mat.opacity = (p.life / p.maxLife) * 0.45;
      }
    }

    // AI Traffic Vehicles
    const trafficColors = [0x94a3b8, 0x3b82f6, 0xef4444, 0xf59e0b, 0x10b981, 0xe2e8f0];
    const traffic = [];
    for (let i = 0; i < 8; i++) {
      const tc = buildSimpleTrafficCar(trafficColors[i % trafficColors.length]);
      group.add(tc);
      traffic.push({
        mesh: tc,
        t: (i / 8 + 0.07) % 1,
        speed: 0.011 + (i % 3) * 0.004,
        laneOffset: (i % 2 === 0 ? 4.1 : -4.1)
      });
    }

    // AI Opponent Racers (3 distinct supercars)
    const aiDefs = [
      window.APEX_CONFIG.CARS[4], // Red SF90
      window.APEX_CONFIG.CARS[6], // White/Orange Jesko
      window.APEX_CONFIG.CARS[2]  // Olive 720S
    ];
    const aiRacers = aiDefs.map((def, idx) => {
      const mesh = window.APEX_CARS.buildCar(def, { spoiler: 2, color: def.defaultColor }, envMap);
      mesh.visible = false;
      group.add(mesh);
      return {
        mesh,
        t: 0,
        baseSpeed: 0.036 + idx * 0.003,
        laneOffset: (idx - 1) * 3.8,
        laps: 0,
        progress: 0
      };
    });

    return {
      group,
      curve,
      roadWidth,
      roadSamples,
      checkpoints,
      lampBulbs,
      traffic,
      aiRacers,
      spawnParticle,
      updateParticles
    };
  }

  function buildSimpleTrafficCar(colorHex) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.72, 4.3),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.55 })
    );
    body.position.y = 0.62;
    g.add(body);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.55, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 })
    );
    roof.position.set(0, 1.18, -0.2);
    g.add(roof);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2233 }));
    tail.position.set(0, 0.68, -2.16);
    g.add(tail);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    head.position.set(0, 0.68, 2.16);
    g.add(head);
    return g;
  }

  function isFarFromRoad(x, z, samples, minDist) {
    const md2 = minDist * minDist;
    for (let i = 0; i < samples.length; i += 2) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      if (dx * dx + dz * dz < md2) return false;
    }
    return true;
  }

  function distToRoad(x, z, samples) {
    let best = Infinity;
    for (let i = 0; i < samples.length; i++) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const d = dx * dx + dz * dz;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  return { createShowroomGroup, createOpenWorld, distToRoad };
})();
