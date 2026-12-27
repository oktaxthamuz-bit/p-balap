window.APEX_CONFIG = {
  // 7 Mobil 3D Volumetrik berdasarkan 7 foto referensi yang dikirim pengguna
  CARS: [
    {
      id: 'revuelto',
      name: 'Revuelto V12',
      refPhoto: '195168.jpg',
      style: 'wedge',
      subtitle: 'Black Stealth Hypercar',
      defaultColor: '#0c0e13',
      accentColor: '#d4af37',
      caliperColor: '#d4af37',
      finish: 'metallic',
      baseStats: { hp: 1001, torque: 1062, topSpeed: 350, accel: 2.5, handling: 90, braking: 92, grip: 91, weight: 1772 },
      dimensions: { w: 2.08, h: 1.14, l: 4.94, wheelbase: 2.78, wheelR: 0.36 }
    },
    {
      id: 'm4_g82',
      name: 'M4 Competition G82',
      refPhoto: '195167.jpg',
      style: 'coupe',
      subtitle: 'Black Twin-Kidney Coupe',
      defaultColor: '#0e1116',
      accentColor: '#1f2937',
      caliperColor: '#ef233c',
      finish: 'glossy',
      baseStats: { hp: 503, torque: 650, topSpeed: 290, accel: 3.8, handling: 86, braking: 87, grip: 85, weight: 1730 },
      dimensions: { w: 1.92, h: 1.38, l: 4.79, wheelbase: 2.86, wheelR: 0.36 }
    },
    {
      id: 'mclaren_720s',
      name: '720S Stealth Olive',
      refPhoto: '195169.jpg',
      style: 'teardrop',
      subtitle: 'Matte Olive Supercar',
      defaultColor: '#3f4734',
      accentColor: '#161a14',
      caliperColor: '#1f2937',
      finish: 'matte',
      baseStats: { hp: 710, torque: 770, topSpeed: 341, accel: 2.9, handling: 93, braking: 93, grip: 90, weight: 1419 },
      dimensions: { w: 2.04, h: 1.19, l: 4.54, wheelbase: 2.67, wheelR: 0.35 }
    },
    {
      id: 'senna',
      name: 'Senna Track Edition',
      refPhoto: '195170.jpg',
      style: 'senna',
      subtitle: 'Gloss Black Aero Beast',
      defaultColor: '#090b0f',
      accentColor: '#272c38',
      caliperColor: '#facc15',
      finish: 'glossy',
      baseStats: { hp: 789, torque: 800, topSpeed: 335, accel: 2.8, handling: 98, braking: 99, grip: 97, weight: 1309 },
      dimensions: { w: 2.02, h: 1.18, l: 4.74, wheelbase: 2.67, wheelR: 0.35 }
    },
    {
      id: 'sf90',
      name: 'SF90 Stradale',
      refPhoto: '195171.jpg',
      style: 'italian',
      subtitle: 'Rosso Corsa Hybrid V8',
      defaultColor: '#a3121a',
      accentColor: '#0c0d10',
      caliperColor: '#facc15',
      finish: 'metallic',
      baseStats: { hp: 986, torque: 800, topSpeed: 340, accel: 2.5, handling: 94, braking: 95, grip: 93, weight: 1570 },
      dimensions: { w: 2.00, h: 1.18, l: 4.71, wheelbase: 2.65, wheelR: 0.35 }
    },
    {
      id: 'apollo_ie',
      name: 'Apollo IE Carbon',
      refPhoto: '195173.jpg',
      style: 'apollo',
      subtitle: 'Purple Exposed Carbon',
      defaultColor: '#5c1c87',
      accentColor: '#1a1524',
      caliperColor: '#ef233c',
      finish: 'carbon',
      baseStats: { hp: 780, torque: 760, topSpeed: 335, accel: 2.7, handling: 97, braking: 96, grip: 96, weight: 1250 },
      dimensions: { w: 2.06, h: 1.14, l: 4.86, wheelbase: 2.75, wheelR: 0.36 }
    },
    {
      id: 'jesko',
      name: 'Jesko Attack',
      refPhoto: '195172.jpg',
      style: 'jesko',
      subtitle: 'White/Orange Mega Aero',
      defaultColor: '#dde4ea',
      accentColor: '#ff5a14',
      caliperColor: '#ff5a14',
      finish: 'metallic',
      baseStats: { hp: 1280, torque: 1500, topSpeed: 420, accel: 2.5, handling: 96, braking: 97, grip: 95, weight: 1420 },
      dimensions: { w: 2.03, h: 1.21, l: 4.70, wheelbase: 2.70, wheelR: 0.36 }
    }
  ],

  PAINTS: [
    '#0c0e13', '#a3121a', '#3f4734', '#5c1c87', '#dde4ea',
    '#0077ff', '#ff5a14', '#eab308', '#10b981', '#ec4899',
    '#334155', '#7f1d1d'
  ],

  FINISHES: [
    { id: 'metallic', label: 'Metallic', cost: 0 },
    { id: 'glossy', label: 'Glossy', cost: 2000 },
    { id: 'matte', label: 'Matte', cost: 3500 },
    { id: 'carbon', label: 'Carbon', cost: 6500 }
  ],

  LIVERIES: [
    { id: 'none', label: 'Polos', cost: 0 },
    { id: 'stripes', label: 'Twin Stripe', cost: 2500 },
    { id: 'side_slash', label: 'Street Slash', cost: 3500 },
    { id: 'apex_num', label: 'APEX #01', cost: 4500 }
  ],

  BODY_PARTS: {
    frontBumper: [
      { id: 0, label: 'Stock', cost: 0 },
      { id: 1, label: 'Street Lip', cost: 4000 },
      { id: 2, label: 'GT Splitter', cost: 8500 }
    ],
    rearBumper: [
      { id: 0, label: 'Stock', cost: 0 },
      { id: 1, label: 'Diffuser Sport', cost: 4500 },
      { id: 2, label: 'Track Diffuser', cost: 9000 }
    ],
    bodyKit: [
      { id: 0, label: 'Stock', cost: 0 },
      { id: 1, label: 'Street Skirt', cost: 5500 },
      { id: 2, label: 'Wide Body', cost: 12000 }
    ],
    spoiler: [
      { id: 0, label: 'Stock', cost: 0 },
      { id: 1, label: 'Ducktail', cost: 3500 },
      { id: 2, label: 'GT Wing', cost: 7500 },
      { id: 3, label: 'Swan Neck', cost: 11000 }
    ],
    hood: [
      { id: 0, label: 'Stock', cost: 0 },
      { id: 1, label: 'Carbon Vent', cost: 4500 },
      { id: 2, label: 'Aero Scoop', cost: 8000 }
    ],
    exhaust: [
      { id: 0, label: 'Dual', cost: 0 },
      { id: 1, label: 'Quad', cost: 3000 },
      { id: 2, label: 'Titanium Center', cost: 6500 }
    ],
    rims: [
      { id: 0, label: '5-Spoke', cost: 0 },
      { id: 1, label: 'Multi-Spoke', cost: 4000 },
      { id: 2, label: 'Deep Dish', cost: 6500 },
      { id: 3, label: 'Aero Turbofan', cost: 9500 }
    ]
  },

  ENGINE_UPGRADES: [
    { id: 'engineSwap', label: 'Engine Swap', options: ['Stock', 'V10 Race', 'V12 Hyper'], costs: [0, 18000, 32000], hp: [0, 160, 320], tq: [0, 130, 260], wt: [0, 20, 45] },
    { id: 'turbo', label: 'Forced Induction', options: ['Stock', 'Single Turbo', 'Twin Turbo'], costs: [0, 12000, 24000], hp: [0, 140, 290], tq: [0, 180, 350], wt: [0, 15, 28] },
    { id: 'ecu', label: 'ECU Tuning', options: ['Stock', 'Stage 1', 'Stage 2'], costs: [0, 6000, 14000], hp: [0, 65, 135], tq: [0, 70, 150], wt: [0, 0, 0] },
    { id: 'intake', label: 'Cold Air Intake', options: ['Stock', 'Carbon Intake'], costs: [0, 4500], hp: [0, 35], tq: [0, 30], wt: [0, -5] },
    { id: 'exhaustSys', label: 'Exhaust System', options: ['Stock', 'Valvetronic Ti'], costs: [0, 7500], hp: [0, 45], tq: [0, 40], wt: [0, -18] },
    { id: 'intercooler', label: 'Intercooler', options: ['Stock', 'Front-Mount Pro'], costs: [0, 5500], hp: [0, 40], tq: [0, 55], wt: [0, 4] },
    { id: 'transmission', label: 'Transmission', options: ['Stock', 'Sequential 7-Spd'], costs: [0, 11000], hp: [0, 0], tq: [0, 0], wt: [0, -14], topBonus: [0, 28], accBonus: [0, -0.35] },
    { id: 'brakes', label: 'Brake Kit', options: ['Stock', 'Carbon Ceramic'], costs: [0, 9000], hp: [0, 0], tq: [0, 0], wt: [0, -12], brkBonus: [0, 14] },
    { id: 'suspension', label: 'Suspension Kit', options: ['Stock', 'Coilover Pro'], costs: [0, 8500], hp: [0, 0], tq: [0, 0], wt: [0, -8], hndBonus: [0, 12], gripBonus: [0, 10] }
  ]
};
