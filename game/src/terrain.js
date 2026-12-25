// terrain.js — Embervale's landform: one analytic height function shared by
// the mesh, the player, the horse, the boat and every prop, so nothing floats.
// A dome island with a snow peak, a lake basin, a saltmarsh, level ground at
// each of the fourteen landmarks, six district biomes painted into the vertex
// colours, and sandy road ribbons that follow the curves in places.js.
import { PLACES, ROADS, roadPoint, place, districtOf } from './places.js';

const gauss = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
function rawHeight(x, z) {
  const d = Math.hypot(x, z);
  let h = 30 * Math.exp(-((d / 235) ** 2)) - 7;                     // island dome
  h += 5.5 * Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.017 - 0.6); // rolling hills
  h += 3.2 * Math.sin(x * 0.045 - z * 0.03);
  h += gauss(x, z, -196, -104, 78, 58);                             // Mount Cinder
  h += gauss(x, z, -120, -170, 90, 20);                             // north ridge
  h += gauss(x, z, 190, -40, 80, 14);                               // east headland
  h += gauss(x, z, 40, -150, 70, 9);                                // skybridge rise
  h -= gauss(x, z, 150, -128, 62, 17);                              // shrine lake basin
  h -= gauss(x, z, -150, 168, 74, 9);                               // saltmarsh basin
  h -= gauss(x, z, 235, 215, 90, 10);                               // south-east shore
  return h;
}
// Level pads at landmarks, blended smoothly into the hills.
const pads = PLACES.filter(p => p.flat > 0).map(p => ({ ...p, h: Math.max(2.2, rawHeight(p.x, p.z)) }));
export function groundHeight(x, z) {
  let h = rawHeight(x, z);
  for (const p of pads) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.flat * 1.9) {
      const t = Math.min(1, Math.max(0, (p.flat * 1.9 - d) / (p.flat * 0.95)));
      const s = t * t * (3 - 2 * t);
      h = h * (1 - s) + p.h * s;
    }
  }
  return h;
}
export const padHeight = id => pads.find(p => p.id === id)?.h ?? groundHeight(place(id).x, place(id).z);

const C = (hex) => new THREE.Color(hex);
const SAND = C(0xe8d29a), GRASS = C(0x69a84f), MEADOW = C(0x8fbf5e), FOREST = C(0x3f7d43),
      ROCK = C(0x8a8378), SNOW = C(0xf4f7fa), LAKEBED = C(0x9a8a68), CLIFF = C(0x77685a),
      MARSH = C(0x5e8a6a), WHEAT = C(0xd9b95e), CRYSTAL = C(0xa8d8e0), EMBER = C(0xb87a52);
// District biomes: each of the six districts tints its ground so crossing the
// island reads as crossing country — pinewood dark, marsh grey-green, wheat
// gold around the farm and mill, crystal-pale by the shrine lakes, ember-red
// in the quarry highlands.
const BIOME = {
  vale: null, highlands: EMBER, north: C(0x5e8a5a),
  lakes: CRYSTAL, coast: SAND, pinewood: FOREST,
};
function terrainColor(x, z, h, slope, out) {
  const n = 0.5 + 0.5 * Math.sin(x * 0.35 + z * 0.29) * Math.sin(x * 0.07 - z * 0.11);
  if (h < 0.4) out.copy(LAKEBED);
  else if (h < 2.0) out.copy(SAND);
  else if (h > 46) out.copy(SNOW);
  else if (h > 34) out.copy(ROCK).lerp(SNOW, (h - 34) / 12);
  else {
    out.copy(GRASS).lerp(MEADOW, n).lerp(FOREST, Math.max(0, n - 0.45));
    const biome = BIOME[districtOf(x, z).id];
    if (biome) out.lerp(biome, 0.42);
    if (Math.hypot(x + 150, z - 168) < 78 && h < 7) out.lerp(MARSH, 0.65);       // saltmarsh
    if (Math.hypot(x - 72, z - 18) < 58 || Math.hypot(x + 158, z - 26) < 52) out.lerp(WHEAT, 0.4); // farm + mill fields
    if (Math.hypot(x - 150, z + 128) < 70 && h < 12) out.lerp(CRYSTAL, 0.35);   // shrine shore
  }
  if (slope > 0.55 && h > 2) out.lerp(CLIFF, Math.min(1, (slope - 0.55) * 1.6));
  return out;
}

export function buildTerrain(scene) {
  const SIZE = 760, SEG = 190;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundHeight(x, z));
  }
  geo.computeVertexNormals();
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    terrainColor(pos.getX(i), pos.getZ(i), pos.getY(i), 1 - nor.getY(i), c);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Sandy ribbons draped over the terrain — the visible route network.
export function buildRoads(scene) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xd9bd85 });
  const edge = new THREE.MeshLambertMaterial({ color: 0xb99a63 });
  const lanternSpots = [];
  for (const road of ROADS) {
    for (const [width, m, lift] of [[7.4, edge, 0.10], [5.6, mat, 0.16]]) {
      const pts = [];
      const N = 90;
      for (let i = 0; i <= N; i++) pts.push(roadPoint(road, i / N));
      const verts = [], idx = [];
      pts.forEach((p, i) => {
        const q = pts[Math.min(N, i + 1)], r = pts[Math.max(0, i - 1)];
        let dx = q.x - r.x, dz = q.z - r.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        for (const s of [-1, 1]) {
          const x = p.x + (-dz) * s * width / 2, z = p.z + dx * s * width / 2;
          verts.push(x, groundHeight(x, z) + lift, z);
        }
        if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
    }
    for (let i = 3; i < 22; i++) {
      const p = roadPoint(road, i / 22);
      lanternSpots.push({ x: p.x + 4.6, z: p.z + 2.5 });
    }
  }
  return lanternSpots;
}

// Animated sea + the shrine lake, one material, gentle swell.
export function buildWater(scene) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#2e7fa8'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = Math.random() * 128; g.beginPath(); g.moveTo(Math.random() * 60, y); g.lineTo(50 + Math.random() * 78, y + 3); g.stroke(); }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(46, 46);
  const mat = new THREE.MeshPhongMaterial({ map: tex, transparent: true, opacity: 0.86, shininess: 55, specular: 0x4a6a7a });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(900, 48), mat);
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0; scene.add(sea);
  return { sea, tex };
}
