// landmarks.js — the six places you can see from across the island: village,
// lighthouse, windmill, castle, shrine, harbour, each with a beacon pillar
// the quest road relights, a floating name, and the forests between them.
import { PLACES, place, distToRoads } from './places.js';
import { groundHeight, padHeight } from './terrain.js';

const lam = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
const box = (w, h, d, color, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};
const cyl = (rt, rb, h, color, x = 0, y = 0, z = 0, seg = 12) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), lam(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
};
const cone = (r, h, color, x = 0, y = 0, z = 0, seg = 10) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), lam(color));
  m.position.set(x, y, z); m.castShadow = true; return m;
};
// Deterministic scatter so every visit grows the same island.
let seed = 20261224;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

export function nameSprite(text, color = '#ffe9bd') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const g = cv.getContext('2d');
  g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 10;
  g.fillStyle = color; g.fillText(text, 256, 60);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  sp.scale.set(30, 5.6, 1);
  return sp;
}

function house(w, h, d, wall, roof) {
  const g = new THREE.Group();
  g.add(box(w, h, d, wall, 0, h / 2, 0));
  const r = cone(Math.hypot(w, d) / 2 + 0.7, h * 0.85, roof, 0, h + h * 0.42, 0, 4);
  r.rotation.y = Math.PI / 4; r.scale.set(w / Math.hypot(w, d) * 1.42, 1, d / Math.hypot(w, d) * 1.42);
  g.add(r);
  g.add(box(1.5, 2.6, 0.25, 0x5a3d22, 0, 1.3, d / 2 + 0.1));
  const winMat = lam(0xffd98c, { emissive: 0xcc8a2a });
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.15), winMat);
    win.position.set(sx * w * 0.28, h * 0.55, d / 2 + 0.08); g.add(win);
  }
  g.add(box(0.9, 2.2, 0.9, 0x9a8a7a, w * 0.3, h + h * 0.55, 0));
  return g;
}

function beaconPillar() {
  const g = new THREE.Group();
  g.add(cyl(1.7, 2.3, 1.4, 0x8a8378, 0, 0.7, 0, 8));
  g.add(box(1.5, 6.5, 1.5, 0xa79c8c, 0, 4.6, 0));
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.25),
    lam(0x6b7a86, { emissive: 0x11181f }));
  crystal.position.y = 9.2; crystal.castShadow = true; g.add(crystal);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.7, 130, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff9d2e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 72; g.add(beam);
  const light = new THREE.PointLight(0xffb84d, 0, 70); light.position.y = 10; g.add(light);
  return { group: g, crystal, beam, light, lit: false };
}

export function buildLandmarks(scene, lanternSpots) {
  const beacons = {}, flags = [], anim = {};
  const at = (id, obj, dx = 0, dz = 0, dy = 0) => {
    const p = place(id);
    obj.position.set(p.x + dx, padHeight(id) + dy, p.z + dz);
    scene.add(obj); return obj;
  };
  for (const p of PLACES) {
    if (p.id === 'peak') continue;
    const b = beaconPillar();
    at(p.id, b.group, 9, -7);
    beacons[p.id] = b;
    const label = nameSprite(`${p.icon} ${p.name}`, p.color);
    label.position.set(p.x, padHeight(p.id) + 26, p.z);
    scene.add(label);
  }
  const peakLabel = nameSprite('▲ Mount Cinder', '#ffffff');
  peakLabel.position.set(-196, groundHeight(-196, -104) + 22, -104); scene.add(peakLabel);

  // ---- Emberwick Village: plaza, well, houses, market stalls, bunting
  const v = place('village'), vy = padHeight('village');
  const plazaMesh = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 0.35, 28), lam(0xcbb489));
  plazaMesh.position.set(v.x, vy + 0.17, v.z); plazaMesh.receiveShadow = true; scene.add(plazaMesh);
  const well = new THREE.Group();
  well.add(cyl(2.1, 2.3, 1.5, 0x9a8a7a, 0, 0.75, 0, 10));
  well.add(box(0.35, 3.6, 0.35, 0x6b4a2a, -1.8, 1.8, 0)); well.add(box(0.35, 3.6, 0.35, 0x6b4a2a, 1.8, 1.8, 0));
  well.add(cone(3.1, 1.7, 0xb4562e, 0, 4.4, 0, 4));
  at('village', well);
  const walls = [0xf2e3c2, 0xeed9b8, 0xf6ead2, 0xe8d3ae], roofs = [0xb4562e, 0x9c4a34, 0xc46a35, 0x7a8a4a];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.24, r = 24 + (i % 3) * 8;
    const hx = v.x + Math.cos(a) * r, hz = v.z + Math.sin(a) * r;
    const h = house(7 + (i % 3) * 1.6, 5.2 + (i % 4), 6.5, walls[i % 4], roofs[i % 4]);
    h.position.set(hx, groundHeight(hx, hz), hz); h.rotation.y = -a + Math.PI / 2;
    scene.add(h);
  }
  for (let i = 0; i < 4; i++) { // market stalls with striped awnings
    const a = i * 1.7 + 0.6, sx = v.x + Math.cos(a) * 16.5, sz = v.z + Math.sin(a) * 16.5;
    const stall = new THREE.Group();
    stall.add(box(4.4, 1.6, 2.6, 0x8a6238, 0, 0.8, 0));
    const awn = box(5.2, 0.18, 3.6, [0xc94f3d, 0x3d7ac9, 0xe0a83c, 0x5aa860][i], 0, 3.4, 0);
    awn.rotation.x = 0.16; stall.add(awn);
    for (const px of [-2.3, 2.3]) stall.add(box(0.22, 3.4, 0.22, 0x6b4a2a, px, 1.7, 1.4));
    for (let j = 0; j < 5; j++) stall.add(box(0.7, 0.7, 0.7, [0xe07a3c, 0xc93d5a, 0x8fbf5e][j % 3], -1.6 + j * 0.8, 1.95, 0));
    stall.position.set(sx, groundHeight(sx, sz), sz); stall.rotation.y = -a;
    scene.add(stall);
  }

  // ---- Lighthouse of First Light: striped tower, rotating beam, cottage
  const lh = new THREE.Group();
  const stripeCols = [0xf4efe4, 0xc94f3d];
  for (let i = 0; i < 6; i++) lh.add(cyl(3.4 - i * 0.28, 3.7 - i * 0.28, 4.6, stripeCols[i % 2], 0, 2.3 + i * 4.6, 0, 16));
  lh.add(cyl(3.1, 3.1, 0.7, 0x3a4654, 0, 28.2, 0, 16));
  const lampRoom = cyl(1.9, 1.9, 2.6, 0xffe2a0, 0, 29.8, 0, 10);
  lampRoom.material = lam(0xffe2a0, { emissive: 0xffb84d }); lh.add(lampRoom);
  lh.add(cone(2.7, 2.6, 0x3a4654, 0, 32.4, 0, 12));
  const beamPivot = new THREE.Group(); beamPivot.position.y = 29.8;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 95, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffdf9a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2 - 0.06; beam.position.x = 47; beamPivot.add(beam); lh.add(beamPivot);
  anim.lighthouseBeam = beamPivot;
  at('lighthouse', lh, -4, -4);
  at('lighthouse', house(7, 4.6, 6, 0xf2e3c2, 0xc94f3d), 10, 8);

  // ---- Windmill Hill: tower, turning sails, wheat field, farmhouse
  const wm = new THREE.Group();
  wm.add(cyl(3.2, 4.6, 15, 0xe9dcc0, 0, 7.5, 0, 14));
  wm.add(cone(4.4, 4.6, 0x8a5a34, 0, 17.2, 0, 14));
  wm.add(box(1.7, 3, 0.3, 0x5a3d22, 0, 1.5, 4.35));
  const sails = new THREE.Group(); sails.position.set(0, 14.6, 4.6);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
    arm.add(box(0.35, 11.5, 0.35, 0x6b4a2a, 0, 5.4, 0));
    arm.add(box(2.9, 8.6, 0.12, 0xf6ead2, 1.55, 6.4, -0.1));
    sails.add(arm);
  }
  wm.add(sails); anim.windmillSails = sails;
  at('windmill', wm, 0, -3);
  at('windmill', house(8, 5, 6.5, 0xf6ead2, 0x7a8a4a), 14, 9);
  const wheat = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 1.9, 5), lam(0xe0b84d), 420);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2, r = 12 + rnd() * 26;
    const x = place('windmill').x + Math.cos(a) * r, z = place('windmill').z + Math.sin(a) * r * 0.8 + 8;
    m4.makeTranslation(x, groundHeight(x, z) + 0.9, z); wheat.setMatrixAt(i, m4);
  }
  scene.add(wheat);

  // ---- Castle Thornwatch: keep, four towers, walls, banners
  const cs = new THREE.Group();
  cs.add(box(17, 19, 15, 0x9a948a, 0, 9.5, 0));
  cs.add(box(19, 2.2, 17, 0x7d766c, 0, 20, 0));
  for (const [tx, tz] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) {
    cs.add(cyl(3.4, 3.9, 24, 0xa39b8f, tx, 12, tz, 12));
    cs.add(cone(4.5, 6.5, 0x4a5a8a, tx, 27.2, tz, 12));
    const flag = box(3.6, 1.5, 0.1, 0xc94f3d, tx + 1.9, 30.6, tz);
    cs.add(flag); flags.push(flag);
  }
  cs.add(box(4.6, 7, 0.6, 0x3d2c1c, 0, 3.5, 7.8));
  const winMat = lam(0xffd98c, { emissive: 0xcc8a2a });
  for (let i = 0; i < 8; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1, 1.7, 0.2), winMat);
    win.position.set(-6 + (i % 4) * 4, 7 + Math.floor(i / 4) * 7, 7.6); cs.add(win);
  }
  for (const [wx, wz, rot] of [[0, 17, 0], [0, -17, 0], [-19, 0, 1], [19, 0, 1]]) {
    const wall = box(rot ? 2.4 : 40, 7.5, rot ? 36 : 2.4, 0x8f887d, wx, 3.75, wz);
    cs.add(wall);
  }
  at('castle', cs, 0, -4);

  // ---- Sunken Shrine: stone circle in the lake, altar, glowing crystal
  const sh = new THREE.Group();
  const isle = cyl(15, 19, 3.2, 0x7d9a68, 0, 0.4, 0, 20); sh.add(isle);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const pillar = box(1.7, 6.5 + (i % 3), 1.7, 0x8f9a94, Math.cos(a) * 10.5, 4.6, Math.sin(a) * 10.5);
    pillar.rotation.y = -a; pillar.rotation.z = (i % 3 - 1) * 0.05; sh.add(pillar);
    if (i % 3 === 0) {
      const lintel = box(7.6, 1.3, 1.9, 0x7d8a84, Math.cos(a + 0.35) * 10.5, 8.6, Math.sin(a + 0.35) * 10.5);
      lintel.rotation.y = -a - 0.35 + Math.PI / 2; sh.add(lintel);
    }
  }
  sh.add(cyl(3.4, 4.2, 1.6, 0x9a948a, 0, 2.6, 0, 10));
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.1),
    lam(0x8fe3ff, { emissive: 0x2a7a9c, transparent: true, opacity: 0.92 }));
  crystal.position.y = 6.4; sh.add(crystal); anim.shrineCrystal = crystal;
  const shLight = new THREE.PointLight(0x6fd3ff, 1.6, 55); shLight.position.y = 7; sh.add(shLight);
  at('shrine', sh, 0, 0, 1.2);

  // ---- Gull Harbor: dock, crates, stalls, moored boats (the sailboat is an actor)
  const hb = place('harbor'), hy = padHeight('harbor');
  const dock = new THREE.Group();
  for (let i = 0; i < 9; i++) dock.add(box(5.5, 0.4, 2.1, 0x8a6238, 0, 0, i * 2.2));
  for (let i = 0; i < 5; i++) for (const sx of [-2.4, 2.4])
    dock.add(cyl(0.32, 0.32, 4.5, 0x6b4a2a, sx, -2, i * 4.4, 7));
  dock.position.set(hb.x + 6, Math.max(1.6, hy - 1.2), hb.z + 14);
  dock.rotation.y = 0.5; scene.add(dock);
  anim.dockEnd = { x: hb.x + 6 - Math.sin(0.5) * 19, z: hb.z + 14 + Math.cos(0.5) * 19 };
  for (let i = 0; i < 7; i++) {
    const cx = hb.x - 12 + rnd() * 26, cz = hb.z - 8 + rnd() * 16;
    const crate = box(1.8, 1.8, 1.8, [0xa87948, 0x8a6238, 0xb98d55][i % 3], cx, groundHeight(cx, cz) + 0.9, cz);
    crate.rotation.y = rnd(); scene.add(crate);
    scene.add(cyl(0.85, 0.85, 1.7, 0x7a5230, cx + 2.2, groundHeight(cx, cz) + 0.85, cz + 1, 10));
  }
  at('harbor', house(9, 5.4, 7, 0xe8f0ee, 0x3d7a8a), -15, -6);
  at('harbor', house(7, 4.6, 6, 0xf2e3c2, 0x3d7ac9), 13, -11);

  // ---- Road lanterns: dark until their road is remembered
  const lanternMat = lam(0x8a7a5a, { emissive: 0x201408 });
  const lanterns = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.4), lanternMat, lanternSpots.length);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 3.4, 6), lam(0x5a4630), lanternSpots.length);
  lanternSpots.forEach((s, i) => {
    const y = groundHeight(s.x, s.z);
    m4.makeTranslation(s.x, y + 3.6, s.z); lanterns.setMatrixAt(i, m4);
    m4.makeTranslation(s.x, y + 1.7, s.z); posts.setMatrixAt(i, m4);
  });
  scene.add(lanterns, posts);

  // ---- Forest, rocks, grass: instanced, kept off roads and pads
  const treeSpots = [];
  for (let i = 0; i < 2600 && treeSpots.length < 850; i++) {
    const a = rnd() * Math.PI * 2, r = 30 + Math.pow(rnd(), 0.7) * 265;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundHeight(x, z);
    if (h < 2.4 || h > 38) continue;
    if (distToRoads(x, z) < 8.5) continue;
    if (PLACES.some(p => Math.hypot(x - p.x, z - p.z) < p.flat * 0.92)) continue;
    if (Math.hypot(x + 70, z - 2) < 21 || Math.hypot(x + 88, z + 12) < 17) continue; // cover viewpoint clearing
    treeSpots.push({ x, z, h, s: 0.72 + rnd() * 0.72, pine: rnd() < 0.62 });
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.5, 3.2, 6), lam(0x6b4a2a), treeSpots.length);
  const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(2.15, 7.6, 8), lam(0x2f6b3a), treeSpots.length);
  const oaks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.45, 1), lam(0x4d8a3d), treeSpots.length);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  treeSpots.forEach((t, i) => {
    q.setFromAxisAngle(pv.set(0, 1, 0), rnd() * 6.28);
    m4.compose(new THREE.Vector3(t.x, t.h + 1.6 * t.s, t.z), q, sc.set(t.s, t.s, t.s));
    trunks.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(t.x, t.h + (t.pine ? 6.4 : 5.6) * t.s, t.z), q, sc.set(t.s, t.s, t.s));
    (t.pine ? pines : oaks).setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(0, -60, 0), q, sc.set(0.001, 0.001, 0.001));
    (t.pine ? oaks : pines).setMatrixAt(i, m4);
  });
  pines.castShadow = oaks.castShadow = true;
  scene.add(trunks, pines, oaks);

  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.6, 0), lam(0x8a8378), 190);
  for (let i = 0; i < 190; i++) {
    const a = rnd() * Math.PI * 2, r = 40 + rnd() * 255;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.35 + rnd() * 1.15;
    q.setFromAxisAngle(pv.set(rnd(), 1, rnd()).normalize(), rnd() * 6.28);
    m4.compose(new THREE.Vector3(x, groundHeight(x, z) + 0.4 * s, z), q, sc.set(s, s * 0.75, s));
    rocks.setMatrixAt(i, m4);
  }
  rocks.castShadow = true; scene.add(rocks);

  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1.5, 5), lam(0x7ab54e), 1100);
  let gi = 0;
  for (let i = 0; i < 4000 && gi < 1100; i++) {
    const a = rnd() * Math.PI * 2, r = 25 + Math.pow(rnd(), 0.75) * 255;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundHeight(x, z);
    if (h < 2.2 || h > 34 || distToRoads(x, z) < 4.6) continue;
    m4.makeTranslation(x, h + 0.65, z); grass.setMatrixAt(gi++, m4);
  }
  grass.count = gi; scene.add(grass);

  // Flower drifts near the village and windmill
  const flowers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.34),
    lam(0xff8fb0, { emissive: 0x66263a }), 260);
  for (let i = 0; i < 260; i++) {
    const c = i < 150 ? place('village') : place('windmill');
    const a = rnd() * Math.PI * 2, r = 16 + rnd() * 34;
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    m4.makeTranslation(x, groundHeight(x, z) + 0.55, z); flowers.setMatrixAt(i, m4);
  }
  scene.add(flowers);

  return { beacons, flags, lanternMat, ...anim };
}
