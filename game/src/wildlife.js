// wildlife.js — Embervale is inhabited: deer graze the vale at dawn, foxes
// dart through Foxglove Farm, wolves circle the Pinewood at dusk (they keep
// their distance from a lit lantern), and fireflies rise over the marsh and
// shrine lake after dark. All of it moves whether you watch or not.
import { groundHeight } from './terrain.js';

// Soft round sprite so points never render as hard squares near the camera.
function dotTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}


const lam = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });
let seed = 777001;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

function quadruped({ body, belly, legLen, neckUp = 0.6, antlers = false, tailLen = 0.8 }) {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.35, 4, 10), lam(body));
  torso.rotation.z = Math.PI / 2; torso.position.y = legLen + 0.55; torso.castShadow = true; g.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), lam(belly));
  chest.position.set(0.75, legLen + 0.42, 0); g.add(chest);
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.75, 4, 8), lam(body));
  neck.position.set(1.15, legLen + 1.0, 0); neck.rotation.z = -neckUp; g.add(neck);
  const head = new THREE.Group(); head.position.set(1.55, legLen + 1.42, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.42), lam(body));
  skull.rotation.z = -0.25; skull.castShadow = true; head.add(skull);
  for (const sz of [-0.16, 0.16]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), lam(body));
    ear.position.set(-0.28, 0.34, sz); head.add(ear);
    if (antlers) {
      const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 1.15, 5), lam(0xe8dcc0));
      antler.position.set(-0.34, 0.75, sz * 1.6); antler.rotation.z = 0.5; antler.rotation.x = sz * 2.2;
      head.add(antler);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), lam(0xe8dcc0));
      tine.position.set(-0.62, 1.05, sz * 2.1); tine.rotation.z = -0.4; head.add(tine);
    }
  }
  g.add(head);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, tailLen, 7), lam(belly));
  tail.position.set(-1.25, legLen + 0.62, 0); tail.rotation.z = 0.9; g.add(tail);
  const legs = [];
  for (const [lx, lz] of [[0.72, 0.3], [0.72, -0.3], [-0.72, 0.3], [-0.72, -0.3]]) {
    const pivot = new THREE.Group(); pivot.position.set(lx, legLen + 0.25, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, legLen + 0.25, 6), lam(body));
    leg.position.y = -(legLen + 0.25) / 2; leg.castShadow = true; pivot.add(leg);
    g.add(pivot); legs.push(pivot);
  }
  return { group: g, head, legs, tail };
}

export function buildWildlife(scene) {
  const deer = [], foxes = [], wolves = [];
  const deerSpots = [[-40, 130], [30, 150], [110, 60], [-120, 90], [60, -30], [-30, -70], [150, 30], [-160, 130]];
  deerSpots.forEach(([x, z], i) => {
    const d = quadruped({ body: 0xa87948, belly: 0xf2e3c2, legLen: 1.5, antlers: i % 3 === 0 });
    d.group.position.set(x, groundHeight(x, z), z);
    d.group.rotation.y = rnd() * 6.28;
    scene.add(d.group);
    deer.push({ ...d, x, z, home: [x, z], phase: rnd() * 9, graze: rnd() * 6, heading: rnd() * 6.28 });
  });
  const foxSpots = [[86, 34], [58, 2], [96, -14], [-138, 44], [130, 210], [-168, 168]];
  foxSpots.forEach(([x, z]) => {
    const f = quadruped({ body: 0xd96a2e, belly: 0xfff3d6, legLen: 0.72, neckUp: 0.35, tailLen: 1.25 });
    f.group.scale.setScalar(0.82);
    f.group.position.set(x, groundHeight(x, z), z);
    scene.add(f.group);
    foxes.push({ ...f, x, z, home: [x, z], phase: rnd() * 9, dart: rnd() * 5, heading: rnd() * 6.28, tx: x, tz: z });
  });
  for (let i = 0; i < 5; i++) {
    const w = quadruped({ body: 0x5a6068, belly: 0x9aa2ac, legLen: 1.0, neckUp: 0.3, tailLen: 1.0 });
    scene.add(w.group);
    wolves.push({ ...w, cx: -190, cz: 84, r: 44 + i * 7, a: i * 1.35, speed: 0.055 + i * 0.006, phase: i * 2.2 });
  }
  // Fireflies over marsh, shrine lake and village green.
  const N = 240;
  const pos = new Float32Array(N * 3);
  const centers = [[-150, 165], [150, -110], [0, 72], [-190, 70]];
  const flies = [];
  for (let i = 0; i < N; i++) {
    const [cx, cz] = centers[i % centers.length];
    const x = cx + (rnd() - 0.5) * 90, z = cz + (rnd() - 0.5) * 90;
    flies.push({ x, z, y: groundHeight(x, z) + 1.6 + rnd() * 3.4, phase: rnd() * 9 });
    pos.set([x, flies[i].y, z], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const fireflies = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffe98a, size: 0.95, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true,
  }));
  scene.add(fireflies);
  return { deer, foxes, wolves, fireflies, flies };
}

function trot(animal, phase, amount) {
  animal.legs[0].rotation.z = Math.sin(phase) * amount;
  animal.legs[3].rotation.z = Math.sin(phase) * amount;
  animal.legs[1].rotation.z = Math.sin(phase + Math.PI) * amount;
  animal.legs[2].rotation.z = Math.sin(phase + Math.PI) * amount;
}

export function updateWildlife(wild, dt, elapsed, dayT, player) {
  const night = dayT < 0.24 || dayT > 0.86;
  const dusk = dayT > 0.72 && dayT < 0.92;
  for (const d of wild.deer) {
    d.graze -= dt;
    const fleeing = Math.hypot(d.x - player.x, d.z - player.z) < 17 && player.speedNow > 14;
    if (fleeing) {
      d.heading = Math.atan2(d.x - player.x, d.z - player.z);
      d.x += Math.sin(d.heading) * dt * 15; d.z += Math.cos(d.heading) * dt * 15;
      d.phase += dt * 11; trot(d, d.phase, 0.75);
      d.head.rotation.z = 0;
    } else if (d.graze < -4) {
      d.graze = 3 + Math.random() * 5;
      d.heading += (Math.random() - 0.5) * 1.6;
    } else if (d.graze < 0) {
      d.x += Math.sin(d.heading) * dt * 2.6; d.z += Math.cos(d.heading) * dt * 2.6;
      d.phase += dt * 5.2; trot(d, d.phase, 0.4);
      d.head.rotation.z = 0;
    } else {
      trot(d, d.phase, 0.02);
      d.head.rotation.z = 0.85 + Math.sin(elapsed * 0.8 + d.phase) * 0.12; // grazing
    }
    // drift home so herds stay in their meadows
    d.x += (d.home[0] - d.x) * dt * 0.012; d.z += (d.home[1] - d.z) * dt * 0.012;
    d.group.position.set(d.x, groundHeight(d.x, d.z), d.z);
    d.group.rotation.y = d.heading - Math.PI / 2;
  }
  for (const f of wild.foxes) {
    f.dart -= dt;
    if (f.dart < 0) {
      f.dart = 2.5 + Math.random() * 4;
      f.tx = f.home[0] + (Math.random() - 0.5) * 56;
      f.tz = f.home[1] + (Math.random() - 0.5) * 56;
    }
    const dx = f.tx - f.x, dz = f.tz - f.z, dist = Math.hypot(dx, dz);
    if (dist > 2) {
      f.heading = Math.atan2(dx, dz);
      const sp = Math.min(13, dist * 1.4);
      f.x += Math.sin(f.heading) * dt * sp; f.z += Math.cos(f.heading) * dt * sp;
      f.phase += dt * sp * 1.15; trot(f, f.phase, 0.7);
      f.tail.rotation.x = Math.sin(f.phase * 0.8) * 0.3;
    } else {
      trot(f, f.phase, 0.03);
      f.head.rotation.y = Math.sin(elapsed * 0.9 + f.phase) * 0.5; // listening
    }
    f.group.position.set(f.x, groundHeight(f.x, f.z), f.z);
    f.group.rotation.y = f.heading - Math.PI / 2;
  }
  for (const w of wild.wolves) {
    const active = dusk || night;
    w.group.visible = true;
    w.a += dt * w.speed * (active ? 1 : 0.35);
    // Wolves keep 26+ paces from a lit lantern; closer in the dark.
    const keep = player.lanternOn ? 30 : 19;
    let x = w.cx + Math.cos(w.a) * w.r, z = w.cz + Math.sin(w.a) * w.r;
    const pd = Math.hypot(x - player.x, z - player.z);
    if (pd < keep) { x = player.x + (x - player.x) / pd * keep; z = player.z + (z - player.z) / pd * keep; }
    w.phase += dt * (active ? 7.5 : 3.5);
    trot(w, w.phase, active ? 0.6 : 0.3);
    w.group.position.set(x, groundHeight(x, z), z);
    w.group.rotation.y = -w.a + Math.PI;
    w.head.rotation.z = active ? -0.12 : 0.4;
  }
  const targetOpacity = night || dusk ? 0.95 : 0;
  wild.fireflies.material.opacity += (targetOpacity - wild.fireflies.material.opacity) * Math.min(1, dt * 1.5);
  if (wild.fireflies.material.opacity > 0.02) {
    const pos = wild.fireflies.geometry.attributes.position;
    wild.flies.forEach((f, i) => {
      pos.setXYZ(i,
        f.x + Math.sin(elapsed * 0.7 + f.phase) * 3.2,
        f.y + Math.sin(elapsed * 1.3 + f.phase * 2) * 0.9,
        f.z + Math.cos(elapsed * 0.55 + f.phase) * 3.2);
    });
    pos.needsUpdate = true;
  }
}
