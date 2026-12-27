window.APEX_CARS = (function () {
  const carbonTex = () => window.APEX_TEXTURES.createCarbonTexture();
  let sharedCarbonTex = null;

  function getCarbonTex() {
    if (!sharedCarbonTex) sharedCarbonTex = carbonTex();
    return sharedCarbonTex;
  }

  function makeBodyMaterial(colorHex, finish, envMap) {
    const col = new THREE.Color(colorHex || '#0c0e13');
    const isMatte = finish === 'matte';
    const isCarbon = finish === 'carbon';
    const isMetallic = finish === 'metallic';

    const mat = new THREE.MeshStandardMaterial({
      color: col,
      metalness: isMatte ? 0.18 : isCarbon ? 0.55 : isMetallic ? 0.78 : 0.45,
      roughness: isMatte ? 0.62 : isCarbon ? 0.28 : isMetallic ? 0.14 : 0.09,
      envMap: envMap || null,
      envMapIntensity: isMatte ? 0.55 : 1.55
    });
    if (isCarbon) {
      mat.map = getCarbonTex();
    }
    return mat;
  }

  function makeCarbonMaterial(envMap) {
    return new THREE.MeshStandardMaterial({
      color: 0x262b36,
      map: getCarbonTex(),
      metalness: 0.45,
      roughness: 0.28,
      envMap: envMap || null,
      envMapIntensity: 1.15
    });
  }

  function makeGlassMaterial(envMap) {
    return new THREE.MeshStandardMaterial({
      color: 0x090f18,
      metalness: 0.92,
      roughness: 0.05,
      transparent: true,
      opacity: 0.78,
      envMap: envMap || null,
      envMapIntensity: 2.0
    });
  }

  // Sculpted side profile for each of the 7 uploaded car photos
  function createSideProfileShape(style, l, h) {
    const hl = l * 0.5;
    const s = new THREE.Shape();

    if (style === 'coupe') {
      // 195167.jpg — BMW M4 G82 muscular coupe
      s.moveTo(-hl, 0.24);
      s.lineTo(-hl * 0.98, 0.74);
      s.quadraticCurveTo(-hl * 0.88, 0.90, -hl * 0.58, 0.94);
      s.lineTo(-hl * 0.28, h);
      s.lineTo(hl * 0.16, h * 0.98);
      s.quadraticCurveTo(hl * 0.36, 0.86, hl * 0.52, 0.78);
      s.lineTo(hl * 0.93, 0.68);
      s.quadraticCurveTo(hl, 0.58, hl, 0.24);
      s.closePath();
    } else if (style === 'teardrop') {
      // 195169.jpg — McLaren 720S smooth teardrop canopy
      s.moveTo(-hl, 0.22);
      s.lineTo(-hl * 0.98, 0.68);
      s.quadraticCurveTo(-hl * 0.78, 0.92, -hl * 0.36, h * 0.95);
      s.quadraticCurveTo(0, h * 1.04, hl * 0.32, 0.92);
      s.quadraticCurveTo(hl * 0.58, 0.72, hl * 0.92, 0.58);
      s.quadraticCurveTo(hl, 0.45, hl, 0.20);
      s.closePath();
    } else if (style === 'senna') {
      // 195170.jpg — McLaren Senna track beast
      s.moveTo(-hl, 0.22);
      s.lineTo(-hl * 0.96, 0.78);
      s.lineTo(-hl * 0.46, 0.90);
      s.lineTo(-hl * 0.22, h);
      s.lineTo(hl * 0.18, h * 0.99);
      s.lineTo(hl * 0.46, 0.70);
      s.lineTo(hl * 0.95, 0.50);
      s.lineTo(hl, 0.20);
      s.closePath();
    } else if (style === 'italian') {
      // 195171.jpg — Ferrari SF90 Stradale sculpted curves
      s.moveTo(-hl, 0.22);
      s.lineTo(-hl * 0.96, 0.74);
      s.quadraticCurveTo(-hl * 0.72, 0.88, -hl * 0.42, 0.86);
      s.quadraticCurveTo(-hl * 0.15, h * 1.02, hl * 0.20, h * 0.98);
      s.quadraticCurveTo(hl * 0.46, 0.76, hl * 0.72, 0.66);
      s.quadraticCurveTo(hl * 0.96, 0.58, hl, 0.20);
      s.closePath();
    } else if (style === 'apollo') {
      // 195173.jpg — Apollo IE extreme curved fenders & canopy
      s.moveTo(-hl, 0.20);
      s.lineTo(-hl * 0.95, 0.76);
      s.quadraticCurveTo(-hl * 0.62, 0.94, -hl * 0.34, 0.88);
      s.quadraticCurveTo(-hl * 0.08, h * 1.06, hl * 0.22, h * 0.96);
      s.quadraticCurveTo(hl * 0.50, 0.74, hl * 0.78, 0.64);
      s.lineTo(hl, 0.34);
      s.lineTo(hl, 0.18);
      s.closePath();
    } else if (style === 'jesko') {
      // 195172.jpg — Koenigsegg Jesko wrap-around jet cockpit
      s.moveTo(-hl, 0.22);
      s.lineTo(-hl * 0.96, 0.74);
      s.quadraticCurveTo(-hl * 0.65, 0.88, -hl * 0.32, h * 0.96);
      s.quadraticCurveTo(hl * 0.05, h * 1.05, hl * 0.34, 0.90);
      s.quadraticCurveTo(hl * 0.62, 0.66, hl * 0.94, 0.52);
      s.lineTo(hl, 0.20);
      s.closePath();
    } else {
      // 195168.jpg — Lamborghini Revuelto sharp stealth wedge
      s.moveTo(-hl, 0.22);
      s.lineTo(-hl * 0.96, 0.72);
      s.lineTo(-hl * 0.54, 0.84);
      s.lineTo(-hl * 0.14, h * 1.02);
      s.lineTo(hl * 0.22, h * 0.96);
      s.lineTo(hl * 0.62, 0.62);
      s.lineTo(hl, 0.44);
      s.lineTo(hl, 0.20);
      s.closePath();
    }
    return s;
  }

  function createWheel(radius, width, rimStyle, caliperColor, envMap) {
    const g = new THREE.Group();

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.86, metalness: 0.08 });
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rimMat = new THREE.MeshStandardMaterial({
      color: rimStyle === 2 ? 0xd4d8e0 : 0x1c202a,
      metalness: 0.88,
      roughness: 0.18,
      envMap: envMap || null,
      envMapIntensity: 1.6
    });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width + 0.012, 20), rimMat);
    barrel.rotation.z = Math.PI / 2;
    g.add(barrel);

    // Inner hub & spokes
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x0d0f14, metalness: 0.9, roughness: 0.25 });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.03, 12), hubMat);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);

    const spokeCount = rimStyle === 1 ? 10 : rimStyle === 3 ? 16 : 5;
    const spokeThick = rimStyle === 3 ? 0.025 : rimStyle === 1 ? 0.03 : 0.055;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.025, radius * 0.66, spokeThick), rimMat);
      spoke.position.set(width * 0.48, Math.sin(a) * radius * 0.34, Math.cos(a) * radius * 0.34);
      spoke.rotation.x = a;
      g.add(spoke);
    }

    // Brake disc & caliper
    const discMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.35 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.04, 18), discMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = width * 0.2;
    g.add(disc);

    const calMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(caliperColor || '#ef233c'), roughness: 0.35, metalness: 0.4 });
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.08, radius * 0.36, 0.14), calMat);
    cal.position.set(width * 0.22, 0.04, -radius * 0.38);
    g.add(cal);

    return g;
  }

  function buildCar(carDef, custom, envMap) {
    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);

    const dims = carDef.dimensions;
    const w = dims.w;
    const h = dims.h;
    const l = dims.l;
    const bodyWidth = w * 0.90;

    const paintColor = (custom && custom.color) || carDef.defaultColor;
    const finish = (custom && custom.finish) || carDef.finish;
    const accentColor = (custom && custom.accentColor) || carDef.accentColor;
    const bodyMat = makeBodyMaterial(paintColor, finish, envMap);
    const carbonMat = makeCarbonMaterial(envMap);
    const glassMat = makeGlassMaterial(envMap);
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.72, metalness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentColor), metalness: 0.65, roughness: 0.25 });
    const drlMat = new THREE.MeshBasicMaterial({ color: carDef.style === 'coupe' ? 0xdbeafe : 0xffffff });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xff1e2d });

    // Main sculpted extruded chassis (runs along +Z front)
    const profileShape = createSideProfileShape(carDef.style, l, h);
    const extrudeSettings = {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.09,
      bevelThickness: 0.10
    };
    const bodyGeo = new THREE.ExtrudeGeometry(profileShape, extrudeSettings);
    bodyGeo.rotateY(-Math.PI / 2); // Shape X (+front) now points toward +Z
    bodyGeo.translate(bodyWidth * 0.5, 0, 0);
    bodyGeo.computeVertexNormals();

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    chassis.add(bodyMesh);

    // Livery overlay shell (if active)
    if (custom && custom.livery && custom.livery !== 'none') {
      const livTex = window.APEX_TEXTURES.createLiveryTexture(custom.livery, accentColor === '#0c0d10' ? '#ef233c' : accentColor);
      if (livTex) {
        const livMat = new THREE.MeshBasicMaterial({ map: livTex, transparent: true, opacity: 0.85, depthWrite: false });
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.96, 0.04, l * 0.86), livMat);
        stripe.position.set(0, h * 0.83, 0);
        chassis.add(stripe);
      }
    }

    // Cabin Greenhouse / Windshield Dome
    const cabinW = bodyWidth * (carDef.style === 'coupe' ? 0.84 : 0.78);
    const cabinL = l * (carDef.style === 'coupe' ? 0.44 : 0.42);
    const cabinH = h * (carDef.style === 'coupe' ? 0.34 : 0.31);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinW, cabinH, cabinL), glassMat);
    cabin.position.set(0, h * 0.82, carDef.style === 'coupe' ? -0.15 : 0.12);
    cabin.scale.set(1, 1, 1);
    chassis.add(cabin);

    // Contrasting Black Roof cap (SF90 / Jesko / Senna / Revuelto look)
    const roofCap = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW * 0.92, 0.055, cabinL * 0.62),
      (carDef.style === 'italian' || carDef.style === 'jesko') ? darkMat : bodyMat
    );
    roofCap.position.set(0, h * 0.99, carDef.style === 'coupe' ? -0.22 : 0.05);
    chassis.add(roofCap);

    // Sculpted Hood Crease / Aero Vents
    const hoodType = (custom && custom.hood) || 0;
    if (hoodType === 1 || carDef.style === 'senna') {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.75), carbonMat);
      vent.position.set(0, 0.66, l * 0.32);
      vent.rotation.x = 0.22;
      chassis.add(vent);
    }
    if (hoodType === 2 || carDef.style === 'apollo') {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.85), carbonMat);
      scoop.position.set(0, h * 1.07, -0.05);
      chassis.add(scoop);
    }

    // Side Mirrors
    [-1, 1].forEach(side => {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), carbonMat);
      stalk.position.set(side * (w * 0.50), 0.76, l * 0.14);
      chassis.add(stalk);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), bodyMat);
      mirror.position.set(side * (w * 0.56), 0.79, l * 0.13);
      chassis.add(mirror);
    });

    // Side Intakes & Sculpted Fender Flared Boxes
    [-1, 1].forEach(side => {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.85), darkMat);
      intake.position.set(side * (bodyWidth * 0.51), 0.50, -l * 0.14);
      chassis.add(intake);
    });

    // Distinct Signature Headlights & Front Grille per uploaded photo!
    if (carDef.style === 'wedge') {
      // 195168.jpg — Lamborghini Revuelto Y-shaped LED DRLs + gold nose emblem
      [-1, 1].forEach(side => {
        const yMain = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.06), drlMat);
        yMain.position.set(side * 0.68, 0.49, l * 0.495);
        yMain.rotation.z = side * -0.25;
        chassis.add(yMain);
        const yUp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.06), drlMat);
        yUp.position.set(side * 0.76, 0.57, l * 0.485);
        yUp.rotation.z = side * 0.65;
        chassis.add(yUp);
        const yLo = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.06), drlMat);
        yLo.position.set(side * 0.64, 0.40, l * 0.50);
        yLo.rotation.z = side * -0.65;
        chassis.add(yLo);
      });
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.04), accentMat);
      badge.position.set(0, 0.51, l * 0.49);
      chassis.add(badge);
    } else if (carDef.style === 'coupe') {
      // 195167.jpg — BMW M4 G82 tall vertical twin kidney grille + laser DRLs
      [-1, 1].forEach(side => {
        const kidney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), darkMat);
        kidney.position.set(side * 0.19, 0.45, l * 0.505);
        chassis.add(kidney);
        const kRim = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.45, 0.03), accentMat);
        kRim.position.set(side * 0.19, 0.45, l * 0.49);
        chassis.add(kRim);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), drlMat);
        hl.position.set(side * 0.64, 0.60, l * 0.49);
        chassis.add(hl);
      });
    } else if (carDef.style === 'teardrop') {
      // 195169.jpg — McLaren 720S deep eye-socket headlights
      [-1, 1].forEach(side => {
        const socket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.12), darkMat);
        socket.position.set(side * 0.66, 0.52, l * 0.47);
        socket.rotation.y = side * 0.25;
        chassis.add(socket);
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.04), drlMat);
        drl.position.set(side * 0.66, 0.52, l * 0.49);
        chassis.add(drl);
      });
    } else {
      // SF90, Senna, Apollo IE, Jesko — sleek aggressive LED blades
      [-1, 1].forEach(side => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.08), drlMat);
        hl.position.set(side * 0.64, 0.52, l * 0.485);
        hl.rotation.z = side * -0.18;
        chassis.add(hl);
        if (carDef.style === 'italian') {
          // Yellow Scuderia side shields
          const shield = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.09), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
          shield.position.set(side * (bodyWidth * 0.55), 0.62, l * 0.20);
          chassis.add(shield);
        }
      });
    }

    // Rear Taillight Bar (Full-width LED glowing strip)
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.88, 0.065, 0.06), tailMat);
    tailBar.position.set(0, 0.66, -l * 0.50);
    chassis.add(tailBar);

    // Front Bumper / Splitter (Modifiable!)
    const fBumper = (custom && custom.frontBumper) || 0;
    const fSplitDepth = fBumper === 2 ? 0.56 : fBumper === 1 ? 0.34 : 0.18;
    const fSplitter = new THREE.Mesh(new THREE.BoxGeometry(w * (fBumper === 2 ? 1.06 : 1.0), 0.05, fSplitDepth), carbonMat);
    fSplitter.position.set(0, 0.20, l * 0.49 + fSplitDepth * 0.25);
    chassis.add(fSplitter);

    if (carDef.style === 'jesko' || fBumper === 2) {
      // Orange / Accent aero center fin + side canards
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, fSplitDepth), accentMat);
      fin.position.set(0, 0.24, l * 0.50 + fSplitDepth * 0.2);
      chassis.add(fin);
    }

    // Rear Diffuser (Modifiable!)
    const rBumper = (custom && custom.rearBumper) || 0;
    const diff = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.22 + rBumper * 0.04, 0.22 + rBumper * 0.08), carbonMat);
    diff.position.set(0, 0.28, -l * 0.50 - rBumper * 0.04);
    chassis.add(diff);

    // Body Kit / Widebody Fenders & Side Skirts (Modifiable!)
    const bKit = (custom && custom.bodyKit) || 0;
    if (bKit >= 1) {
      [-1, 1].forEach(side => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, dims.wheelbase + 0.3), carbonMat);
        skirt.position.set(side * (w * 0.50), 0.21, 0);
        chassis.add(skirt);
      });
    }
    if (bKit === 2) {
      // Widebody flared arches
      [-1, 1].forEach(side => {
        [dims.wheelbase * 0.5, -dims.wheelbase * 0.5].forEach(zPos => {
          const flare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.88), bodyMat);
          flare.position.set(side * (w * 0.52), 0.44, zPos);
          chassis.add(flare);
        });
      });
    }

    // Exhaust Pipes & NOS Flame Meshes (Modifiable!)
    const exType = (custom && custom.exhaust) || 0;
    const exMat = new THREE.MeshStandardMaterial({ color: exType === 2 ? 0x94a3b8 : 0x333945, metalness: 0.92, roughness: 0.22 });
    const nosFlames = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00d8ff, transparent: true, opacity: 0.9 });
    const exOffsets = exType === 1 ? [-0.52, -0.34, 0.34, 0.52] : exType === 2 ? [-0.14, 0, 0.14] : [-0.42, 0.42];
    exOffsets.forEach(ox => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.22, 12), exMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ox, 0.34, -l * 0.51);
      chassis.add(pipe);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.72, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(ox, 0.34, -l * 0.56 - 0.32);
      flame.visible = false;
      chassis.add(flame);
      nosFlames.push(flame);
    });

    // Rear Spoiler / Wing (Modifiable! Default swan-neck for Senna/Jesko/Apollo)
    let spoilerType = (custom && custom.spoiler !== undefined) ? custom.spoiler : 0;
    if (spoilerType === 0 && (carDef.style === 'senna' || carDef.style === 'jesko' || carDef.style === 'apollo')) {
      spoilerType = 3;
    }
    if (spoilerType === 1) {
      const duck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.14, 0.24), bodyMat);
      duck.position.set(0, 0.82, -l * 0.47);
      duck.rotation.x = -0.35;
      chassis.add(duck);
    } else if (spoilerType === 2 || spoilerType === 3) {
      const wingH = spoilerType === 3 ? 0.52 : 0.34;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 0.055, 0.36), carbonMat);
      blade.position.set(0, 0.78 + wingH, -l * 0.49);
      blade.rotation.x = 0.08;
      blade.castShadow = true;
      chassis.add(blade);
      [-1, 1].forEach(side => {
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, wingH, 0.22), carbonMat);
        pylon.position.set(side * 0.38, 0.78 + wingH * 0.5, -l * 0.46);
        chassis.add(pylon);
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.42), carDef.style === 'jesko' ? accentMat : carbonMat);
        endplate.position.set(side * (w * 0.525), 0.78 + wingH, -l * 0.49);
        chassis.add(endplate);
      });
    }

    // Headlight SpotLight (used at night!)
    const headlight = new THREE.SpotLight(0xeef6ff, 0, 55, Math.PI / 5, 0.55, 1.4);
    headlight.position.set(0, 0.55, l * 0.48);
    headlight.target.position.set(0, 0.15, l * 0.48 + 18);
    chassis.add(headlight);
    chassis.add(headlight.target);

    // Wheels (4 corners with ride height, camber & tire width)
    const rimStyle = (custom && custom.rims) || 0;
    const rideOffset = (custom && custom.rideHeight !== undefined) ? custom.rideHeight : 0;
    const camberRad = ((custom && custom.camber) || 0) * (Math.PI / 180);
    const tireWidth = 0.28 + (((custom && custom.tireSize) || 0) * 0.04) + (bKit === 2 ? 0.06 : 0);
    const trackHalf = w * 0.47 + (bKit === 2 ? 0.09 : 0);
    const wheelY = dims.wheelR;

    chassis.position.y = Math.max(-0.08, Math.min(0.14, rideOffset));

    const wheels = [];
    const wheelPivots = [];
    const positions = [
      { x: trackHalf, z: dims.wheelbase * 0.5, front: true, side: 1 },
      { x: -trackHalf, z: dims.wheelbase * 0.5, front: true, side: -1 },
      { x: trackHalf, z: -dims.wheelbase * 0.5, front: false, side: 1 },
      { x: -trackHalf, z: -dims.wheelbase * 0.5, front: false, side: -1 }
    ];
    positions.forEach(p => {
      const pivot = new THREE.Group();
      pivot.position.set(p.x, wheelY, p.z);
      const wMesh = createWheel(dims.wheelR, tireWidth, rimStyle, carDef.caliperColor, envMap);
      wMesh.rotation.z = p.side * -camberRad;
      pivot.add(wMesh);
      root.add(pivot);
      wheels.push(wMesh);
      wheelPivots.push({ pivot, front: p.front });
    });

    root.userData = {
      chassis,
      wheels,
      wheelPivots,
      nosFlames,
      headlight,
      dimensions: dims
    };

    return root;
  }

  // Load user-uploaded GLB / GLTF model safely
  function loadCustomGLB(file, onLoaded, onError) {
    if (typeof THREE.GLTFLoader === 'undefined') {
      if (onError) onError('GLTFLoader belum tersedia di browser offline.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
      const loader = new THREE.GLTFLoader();
      loader.parse(ev.target.result, '', function (gltf) {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 4.7 / maxDim;
        model.scale.setScalar(scale);
        box.setFromObject(model);
        model.position.y -= box.min.y;
        const wrap = new THREE.Group();
        wrap.add(model);
        wrap.userData = { chassis: model, wheels: [], wheelPivots: [], nosFlames: [], headlight: null, dimensions: { w: 2, h: 1.2, l: 4.7, wheelbase: 2.7, wheelR: 0.35 } };
        onLoaded(wrap);
      }, function (err) {
        if (onError) onError('Gagal membaca file GLB/GLTF.');
      });
    };
    reader.readAsArrayBuffer(file);
  }

  return { buildCar, loadCustomGLB };
})();
