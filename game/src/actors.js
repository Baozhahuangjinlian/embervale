// actors.js — everyone who moves: the letter-carrier hero with a swinging
// lantern, her horse Bramble, the sailboat, the glider, thirteen named
// keepers at the landmarks, wandering villagers, grazing sheep, circling
// gulls, drifting clouds, thirty-six star shards and twelve named relics.
import { place, SHARDS, RELICS } from './places.js';
import { groundHeight, padHeight } from './terrain.js';
import { nameSprite } from './landmarks.js';

const lam = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
function limb(w, h, d, color, px, py, pz) {
  const pivot = new THREE.Group(); pivot.position.set(px, py, pz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color));
  m.position.y = -h / 2; m.castShadow = true; pivot.add(m);
  return pivot;
}

export function makePerson({ coat = 0xc94f3d, skin = 0xf0c8a0, hat = 0x3d6b8a, scarf = 0xffd98c } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.85, 4, 10), lam(coat));
  body.position.y = 1.55; body.castShadow = true; g.add(body);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.3, 10), lam(0x5a3d22));
  belt.position.y = 1.18; g.add(belt);
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.3), lam(0x8a6238));
  satchel.position.set(0.62, 1.25, 0.1); satchel.castShadow = true; g.add(satchel);
  const letter = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.06), lam(0xfff6dd, { emissive: 0x554411 }));
  letter.position.set(0.62, 1.72, 0.1); letter.rotation.z = 0.25; g.add(letter);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), lam(skin));
  head.position.y = 2.62; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 10, 0, Math.PI * 2, 0, 1.5), lam(0x4a2e1a));
  hair.position.y = 2.7; g.add(hair);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.1, 14), lam(hat));
  brim.position.y = 2.94; g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 12), lam(hat));
  crown.position.y = 3.22; crown.castShadow = true; g.add(crown);
  const sc = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.16, 8, 14), lam(scarf));
  sc.position.y = 2.28; sc.rotation.x = Math.PI / 2; g.add(sc);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.1), lam(scarf));
  scarfTail.position.set(0.18, 1.95, -0.5); scarfTail.rotation.x = 0.35; g.add(scarfTail);
  const armL = limb(0.3, 1.15, 0.3, coat, -0.66, 2.05, 0);
  const armR = limb(0.3, 1.15, 0.3, coat, 0.66, 2.05, 0);
  const legL = limb(0.36, 1.15, 0.36, 0x4a4038, -0.28, 1.12, 0);
  const legR = limb(0.36, 1.15, 0.36, 0x4a4038, 0.28, 1.12, 0);
  g.add(armL, armR, legL, legR);
  return { group: g, armL, armR, legL, legR, body, head, scarfTail };
}
export function animateWalk(p, phase, amount) {
  const s = Math.sin(phase) * amount;
  p.legL.rotation.x = s; p.legR.rotation.x = -s;
  p.armL.rotation.x = -s * 0.8; p.armR.rotation.x = s * 0.8;
  p.group.position.y += Math.abs(Math.cos(phase)) * 0.09 * amount;
  p.scarfTail.rotation.x = 0.35 + Math.sin(phase * 0.7) * 0.18 * amount;
}

export function makeHorse() {
  const g = new THREE.Group();
  const coat = lam(0x8a5a34), dark = lam(0x4a2e1a);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 1.9, 4, 12), coat);
  body.rotation.z = Math.PI / 2; body.position.y = 2.15; body.castShadow = true; g.add(body);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.1, 4, 10), coat);
  neck.position.set(1.75, 2.95, 0); neck.rotation.z = -0.7; neck.castShadow = true; g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 0.55), coat);
  head.position.set(2.65, 3.55, 0); head.rotation.z = -0.35; head.castShadow = true; g.add(head);
  for (const sz of [-0.22, 0.22]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), dark);
    ear.position.set(2.15, 4.0, sz); g.add(ear);
  }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 0.16), dark);
  mane.position.set(1.55, 3.35, 0); mane.rotation.z = -0.7; g.add(mane);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.9, 8), dark);
  tail.position.set(-2.05, 2.1, 0); tail.rotation.z = 0.5; g.add(tail);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.32, 1.35), lam(0xc94f3d));
  saddle.position.set(0.1, 2.95, 0); saddle.castShadow = true; g.add(saddle);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.8), lam(0x3d7ac9));
  blanket.position.set(0.1, 2.78, 0); g.add(blanket);
  const legs = [];
  for (const [lx, lz] of [[1.35, 0.5], [1.35, -0.5], [-1.35, 0.5], [-1.35, -0.5]]) {
    const leg = limb(0.34, 1.95, 0.34, 0x7a4e2c, lx, 1.95, lz);
    g.add(leg); legs.push(leg);
  }
  const label = nameSprite('🐴 Bramble', '#ffe9bd'); label.scale.set(10, 1.9, 1);
  label.position.y = 5.6; g.add(label);
  return { group: g, legs, tail, head };
}
export function animateHorse(h, phase, amount) {
  h.legs[0].rotation.z = Math.sin(phase) * amount;
  h.legs[3].rotation.z = Math.sin(phase) * amount;
  h.legs[1].rotation.z = Math.sin(phase + Math.PI) * amount;
  h.legs[2].rotation.z = Math.sin(phase + Math.PI) * amount;
  h.tail.rotation.x = Math.sin(phase * 0.6) * 0.35;
  h.head.rotation.z = -0.35 + Math.sin(phase) * 0.05 * amount;
}

export function makeBoat() {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.7, 7.5, 8, 1), lam(0x7a4e2c));
  hull.rotation.z = Math.PI / 2; hull.rotation.y = Math.PI / 8;
  hull.scale.set(1, 1, 0.62); hull.position.y = 0.7; hull.castShadow = true; g.add(hull);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 2.5), lam(0xa87948));
  rim.position.y = 1.55; g.add(rim);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.6, 8), lam(0x5a3d22));
  mast.position.y = 5.6; mast.castShadow = true; g.add(mast);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.lineTo(0, 7.4); sailShape.quadraticCurveTo(2.6, 3.6, 3.9, 0.4); sailShape.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
    lam(0xfff3d6, { side: THREE.DoubleSide }));
  sail.position.set(0.15, 1.9, 0); sail.scale.set(1.3, 1.18, 1); sail.castShadow = true; g.add(sail);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.05), lam(0xc94f3d));
  stripe.position.set(1.15, 4.6, 0.03); stripe.rotation.z = 0.5; g.add(stripe);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.06), lam(0xffd98c));
  flag.position.set(0.8, 9.7, 0); g.add(flag);
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.34), lam(0xffd98c, { emissive: 0xcc8a2a }));
  lantern.position.set(-3.6, 2.6, 0); g.add(lantern);
  return { group: g, sail, flag };
}

// Named keepers at each landmark + villagers who wander the plaza and market.
export const KEEPERS = [
  { name: 'Elder Mira',      at: 'village',    dx: 4,   dz: 5,   coat: 0x6b4a8a, hat: 0xffd98c },
  { name: 'Keeper Ansel',    at: 'lighthouse', dx: 3,   dz: 6,   coat: 0xc94f3d, hat: 0x3a4654 },
  { name: 'Miller Bram',     at: 'windmill',   dx: 5,   dz: 4,   coat: 0x7a8a4a, hat: 0xe0b84d },
  { name: 'Warden Sera',     at: 'castle',     dx: 3,   dz: 13,  coat: 0x4a5a8a, hat: 0xc9b8ff },
  { name: 'Oracle Lume',     at: 'shrine',     dx: 4.5, dz: 3,   coat: 0x2a7a9c, hat: 0x8fe3ff },
  { name: 'Captain Rho',     at: 'harbor',     dx: 2,   dz: 8,   coat: 0x3d7a8a, hat: 0xfff3d6 },
  { name: 'Astronomer Ilya', at: 'observatory', dx: 4,  dz: 6,   coat: 0x2c3a6e, hat: 0xa8c8ff },
  { name: 'Cartographer Ash', at: 'ruins',     dx: 5,   dz: 8,   coat: 0x8a6a3a, hat: 0xe8d8a8 },
  { name: 'Foreman Dain',    at: 'quarry',     dx: -6,  dz: 12,  coat: 0x9a5a34, hat: 0xe09a6a },
  { name: 'Ranger Holt',     at: 'lodge',      dx: 3,   dz: 7,   coat: 0x3d6b3a, hat: 0x7ac98a },
  { name: 'Sister Maren',    at: 'chapel',     dx: 3,   dz: 10,  coat: 0xe8f0ee, hat: 0x5e8a7a },
  { name: 'Farmer Tilda',    at: 'farm',       dx: 4,   dz: 9,   coat: 0xc93d8a, hat: 0xffb0c8 },
  { name: 'Trader Noor',     at: 'market',     dx: 0,   dz: 4,   coat: 0xb8860b, hat: 0xffd76a },
];
export function buildPeople(scene) {
  const keepers = KEEPERS.map(k => {
    const p = place(k.at);
    const person = makePerson({ coat: k.coat, hat: k.hat });
    person.group.position.set(p.x + k.dx, padHeight(k.at) + (k.at === 'shrine' ? 3.4 : 0), p.z + k.dz);
    person.group.rotation.y = Math.atan2(-k.dx, -k.dz);
    const label = nameSprite(k.name, '#ffffff'); label.scale.set(12, 2.3, 1);
    label.position.y = 4.6; person.group.add(label);
    scene.add(person.group);
    return { ...k, person, x: p.x + k.dx, z: p.z + k.dz };
  });
  const villagers = [];
  const coats = [0x3d7ac9, 0xe0a83c, 0x5aa860, 0xc93d5a, 0x8a6238, 0x6b8a9c];
  for (let i = 0; i < 8; i++) {
    const person = makePerson({ coat: coats[i % 6], hat: coats[(i + 2) % 6], scarf: 0xfff3d6 });
    scene.add(person.group);
    villagers.push({ person, a: i * 0.9, r: 17 + (i % 3) * 7, speed: 0.05 + (i % 4) * 0.012, phase: i * 2.1 });
  }
  return { keepers, villagers };
}

export function buildAnimals(scene) {
  const sheep = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const wool = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), lam(0xf4efe4));
    wool.position.y = 1.05; wool.scale.set(1.25, 0.9, 0.95); wool.castShadow = true; g.add(wool);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.5), lam(0x4a4038));
    head.position.set(1.25, 1.05, 0); g.add(head);
    for (const [lx, lz] of [[0.6, 0.35], [0.6, -0.35], [-0.6, 0.35], [-0.6, -0.35]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 6), lam(0x4a4038));
      leg.position.set(lx, 0.42, lz); g.add(leg);
    }
    const cx = i < 5 ? -95 : 70, cz = i < 5 ? 95 : -60;
    const x = cx + (i % 5) * 7 - 12, z = cz + (i % 3) * 6;
    g.position.set(x, groundHeight(x, z), z);
    g.rotation.y = i * 1.3;
    scene.add(g);
    sheep.push({ group: g, head, phase: i * 1.7, x, z });
  }
  const gulls = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const bodyM = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 3, 8), lam(0xffffff));
    bodyM.rotation.z = Math.PI / 2; g.add(bodyM);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 1.9), lam(0xe8f0f4));
    wingL.position.z = -1.05; const pivL = new THREE.Group(); pivL.add(wingL); g.add(pivL);
    const wingR = wingL.clone(); wingR.position.z = 1.05;
    const pivR = new THREE.Group(); pivR.add(wingR); g.add(pivR);
    scene.add(g);
    gulls.push({ group: g, pivL, pivR, cx: [60, 178, 0][i % 3], cz: [210, 168, 62][i % 3],
                 r: 26 + (i % 5) * 9, h: 34 + (i % 4) * 7, speed: 0.11 + (i % 3) * 0.03, phase: i * 1.9 });
  }
  const clouds = [];
  const cloudMat = lam(0xffffff, { transparent: true, opacity: 0.5 });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + j * 2.2, 2), cloudMat);
      puff.position.set(j * 7 - 10, (j % 2) * 2.4, (j % 3) * 3 - 3);
      puff.scale.y = 0.36; g.add(puff);
    }
    const ca = i * 2.39996, cr = 300 + (i % 4) * 45;
    g.position.set(Math.cos(ca) * cr, 152 + (i % 5) * 16, Math.sin(ca) * cr);
    scene.add(g); clouds.push(g);
  }
  return { sheep, gulls, clouds };
}

// Star shards hover and spin; the ones over roofs and the peak float high.
export function buildShards(scene) {
  return SHARDS.map(([x, z], i) => {
    const g = new THREE.Group();
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.85),
      lam(0xffd98c, { emissive: 0xcc8a2a }));
    star.scale.y = 1.7; g.add(star);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe9bd, transparent: true, opacity: 0.75 }));
    halo.rotation.x = Math.PI / 2.4; g.add(halo);
    const lift = i === 0 ? 4 : i === 1 ? 35 : i === 3 ? 21 : i === 4 ? 26 : i === 6 ? 24 : 3.2;
    g.position.set(x, groundHeight(x, z) + lift, z);
    scene.add(g);
    return { group: g, star, halo, x, z, y: g.position.y, taken: false, phase: i * 1.3 };
  });
}

// Twelve named relics on stone plinths, each with a floating name — the
// island's museum, scattered where only a wanderer finds it.
export function buildRelics(scene) {
  return RELICS.map(r => {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 1.6, 9), lam(0x9a948a));
    plinth.position.y = 0.8; plinth.castShadow = true; g.add(plinth);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.95),
      lam(0xc9a2ff, { emissive: 0x6a3acc, transparent: true, opacity: 0.95 }));
    gem.scale.y = 1.6; gem.position.y = 3.1; g.add(gem);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.09, 8, 26),
      new THREE.MeshBasicMaterial({ color: 0xd8bcff, transparent: true, opacity: 0.8 }));
    halo.rotation.x = Math.PI / 2.3; halo.position.y = 3.1; g.add(halo);
    const label = nameSprite(`✧ ${r.name}`, '#d8bcff');
    label.scale.set(17, 3.2, 1); label.position.y = 6.2; g.add(label);
    const y = groundHeight(r.x, r.z);
    g.position.set(r.x, y, r.z);
    scene.add(g);
    return { group: g, gem, halo, name: r.name, x: r.x, z: r.z, y, taken: false, phase: Math.random() * 9 };
  });
}

// The letter-carrier's glider: canvas wings on a spruce frame, launched from
// the castle wall, the observatory dome or Mount Cinder's shoulder.
export function makeGlider() {
  const g = new THREE.Group();
  const wingMat = lam(0xe07a3c, { side: THREE.DoubleSide });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.9); wingShape.quadraticCurveTo(4.6, 1.2, 7.4, -1.6);
  wingShape.quadraticCurveTo(3.6, -0.7, 0, -1.15); wingShape.lineTo(0, 1.9);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(wingShape), wingMat);
    wing.rotation.x = -Math.PI / 2;
    wing.scale.x = s;
    wing.castShadow = true;
    g.add(wing);
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7.6, 6), lam(0x6b4a2a));
    spar.rotation.z = Math.PI / 2; spar.rotation.y = s * 0.32;
    spar.position.set(s * 3.6, 0.06, 0.15);
    g.add(spar);
  }
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 4.4), lam(0x6b4a2a));
  keel.position.set(0, -0.1, 0.3); g.add(keel);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.1), lam(0xc94f3d, { side: THREE.DoubleSide }));
  tail.position.set(0, 0.05, -2.1); g.add(tail);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.5), lam(0xffd98c));
  banner.position.set(0, -0.9, -2.1); g.add(banner);
  g.visible = false;
  return { group: g, banner };
}
