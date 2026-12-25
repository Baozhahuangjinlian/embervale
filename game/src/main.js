// main.js — Embervale's heart: scene, sun and sky, walking / riding / sailing
// / gliding, the twelve-letter road that relights twelve beacons across
// fourteen landmarks and six districts, twelve errands, three choice
// deliveries, the rival courier Wren racing you, wildlife, weather, star
// shards and relics — and the staged ?shot= views the screenshots come from.
import { PLACES, QUESTS, place, districtOf } from './places.js';
import { ERRANDS, CHOICES, errandState, errandByGiver } from './quests.js';
import { groundHeight, buildTerrain, buildRoads, buildWater } from './terrain.js';
import { buildLandmarks, nameSprite } from './landmarks.js';
import { makePerson, animateWalk, makeHorse, animateHorse, makeBoat, makeGlider,
         buildPeople, buildAnimals, buildShards, buildRelics } from './actors.js';
import { buildRival, updateRival, stageRival } from './rival.js';
import { buildWildlife, updateWildlife } from './wildlife.js';
import { buildWeather, updateWeather, stageWeather } from './weather.js';
import { drawMap, drawCompass, toast, showDialogue, hideDialogue, showPrompt,
         setObjective, setCounts, setRivalBar, showChoice } from './hud.js';
import { startAudio, chime, bell, splash } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe4f2, 350, 1150);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

const hemi = new THREE.HemisphereLight(0xbfe0ff, 0x6b8a4a, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe3b0, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
sun.shadow.camera.left = -130; sun.shadow.camera.right = 130;
sun.shadow.camera.top = 130; sun.shadow.camera.bottom = -130;
sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
// Gradient sky dome + sun disc.
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x4a90c9) }, mid: { value: new THREE.Color(0xbfe0f2) }, low: { value: new THREE.Color(0xffe3b0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low;
    void main(){ float h = normalize(vP).y;
      vec3 c = h > 0.22 ? mix(mid, top, smoothstep(0.22, 0.75, h)) : mix(low, mid, smoothstep(-0.06, 0.22, h));
      gl_FragColor = vec4(c, 1.0); }`,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1100, 24, 14), skyMat));
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(46, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false, transparent: true, opacity: 0.95 }));
scene.add(sunDisc);

buildTerrain(scene);
const lanternSpots = buildRoads(scene);
const water = buildWater(scene);
const world = buildLandmarks(scene, lanternSpots);
const hero = makePerson({});
scene.add(hero.group);
const heroLantern = new THREE.PointLight(0xffc766, 0, 42);
heroLantern.position.set(0.9, 2.2, 0.4); hero.group.add(heroLantern);
const horse = makeHorse(); scene.add(horse.group);
const boat = makeBoat(); scene.add(boat.group);
const glider = makeGlider(); scene.add(glider.group);
const { keepers, villagers } = buildPeople(scene);
const { sheep, gulls, clouds } = buildAnimals(scene);
const shards = buildShards(scene);
const relics = buildRelics(scene);
const rival = buildRival(scene);
const wild = buildWildlife(scene);
const weather = buildWeather(scene);

// Golden quest marker + the route line the island draws for you.
const marker = new THREE.Group();
const markerDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.15),
  new THREE.MeshLambertMaterial({ color: 0xffd98c, emissive: 0xcc8a2a }));
markerDiamond.scale.y = 1.8; marker.add(markerDiamond);
const markerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.1, 90, 10, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
markerBeam.position.y = 45; marker.add(markerBeam);
const markerLabel = nameSprite('✦', '#ffd98c'); markerLabel.scale.set(11, 2.1, 1);
markerLabel.position.y = 5.4; marker.add(markerLabel);
scene.add(marker);
// Errand marker: a smaller teal diamond over the lost thing.
const errandMarker = new THREE.Group();
const errandDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.85),
  new THREE.MeshLambertMaterial({ color: 0x6fe8d8, emissive: 0x1d7a6e }));
errandDiamond.scale.y = 1.8; errandMarker.add(errandDiamond);
const errandLabel = nameSprite('◆', '#6fe8d8'); errandLabel.scale.set(9, 1.8, 1);
errandLabel.position.y = 4.4; errandMarker.add(errandLabel);
scene.add(errandMarker);
const routeGeo = new THREE.BufferGeometry().setFromPoints(new Array(41).fill(0).map(() => new THREE.Vector3()));
const routeLine = new THREE.Line(routeGeo,
  new THREE.LineDashedMaterial({ color: 0xffd98c, dashSize: 3.2, gapSize: 2.2, transparent: true, opacity: 0.9 }));
scene.add(routeLine);

// ---------------- state ----------------
const S = {
  player: { x: 6, z: 78, y: 0, vy: 0, heading: Math.PI, mode: 'foot', phase: 0, speedNow: 0, lanternOn: false },
  horse: { x: 13, z: 84, heading: 2.4, phase: 0 },
  boat: { x: world.dockEnd.x, z: world.dockEnd.z, heading: 0.5 },
  camYaw: Math.PI, camPitch: 0.34, camDist: 26,
  quest: 0, phase: 'toGiver', lit: new Set(), shardsGot: 0, relicsGot: 0,
  errands: errandState(), visited: new Set(['village']), districtsSeen: new Set(['vale']),
  dayT: 0.30, lanternOn: false, lanternBoost: 0, dialogue: null, choice: null,
  started: false, mapOpen: false, district: 'vale',
};
S.player.y = groundHeight(S.player.x, S.player.z);
const keeperOf = name => keepers.find(k => k.name === name);
function targetInfo() {
  if (S.phase === 'done') return null;
  const q = QUESTS[S.quest];
  const name = S.phase === 'toGiver' ? q.giver : q.keeper;
  const k = keeperOf(name);
  return { name, x: k.x, z: k.z, place: S.phase === 'toGiver' ? q.from : q.to };
}
function lightBeacon(id, announce = true) {
  if (S.lit.has(id)) return;
  S.lit.add(id);
  const b = world.beacons[id];
  if (b) {
    b.lit = true;
    b.crystal.material = new THREE.MeshLambertMaterial({ color: 0xffd98c, emissive: 0xcc8a2a });
    b.beam.material.opacity = 0.14;
    b.light.intensity = 2.4;
  }
  const glow = Math.min(1, S.lit.size / 12) + S.lanternBoost;
  world.lanternMat.emissive.setRGB(0.12 + glow * 0.75, 0.05 + glow * 0.45, glow * 0.1);
  if (announce) { bell(); toast(`✦ The ${place(id).name} beacon is lit! (${S.lit.size}/12) ✦`, 4200); }
}
function objectiveText() {
  const t = targetInfo();
  let main;
  if (!t) main = `🌅 <b>Embervale is whole again.</b> Roam free: errands, relics, shards — and Wren still races you.`;
  else {
    const q = QUESTS[S.quest];
    const dist = Math.round(Math.hypot(t.x - S.player.x, t.z - S.player.z));
    main = S.phase === 'toGiver'
      ? `✉ Talk to <b>${q.giver}</b> at ${place(q.from).name} — ${dist} paces. <i>(press E)</i>`
      : `✉ Carry the letter to <b>${q.keeper}</b> at ${place(q.to).name} — ${dist} paces. Follow the golden route; outrun Wren.`;
  }
  const e = S.errands.active;
  if (e) {
    const where = S.errands.carrying ? `return to <b>${e.giver}</b>` : `fetch <b>${e.item}</b> (teal ⚑)`;
    main += `<br>⚑ Errand: ${where} — reward ★${e.reward}`;
  }
  return main;
}

// ---------------- input ----------------
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyF') { S.lanternOn = !S.lanternOn; S.player.lanternOn = S.lanternOn; heroLantern.intensity = S.lanternOn ? 2.2 : 0; }
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyG') toggleGlider();
  if (S.choice && (e.code === 'Digit1' || e.code === 'Digit2')) resolveChoice(e.code === 'Digit1' ? 0 : 1);
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys[e.code] = false);
let dragging = false, lastMX = 0, lastMY = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; lastMX = e.clientX; lastMY = e.clientY; });
addEventListener('pointerup', () => dragging = false);
addEventListener('pointermove', e => {
  if (!dragging) return;
  S.camYaw -= (e.clientX - lastMX) * 0.0052;
  S.camPitch = Math.max(0.05, Math.min(1.25, S.camPitch + (e.clientY - lastMY) * 0.004));
  lastMX = e.clientX; lastMY = e.clientY;
});
addEventListener('wheel', e => S.camDist = Math.max(11, Math.min(64, S.camDist + e.deltaY * 0.03)));
function toggleMap(force) {
  S.mapOpen = force !== undefined ? force : !S.mapOpen;
  document.getElementById('bigmap').style.display = S.mapOpen ? 'flex' : 'none';
}
document.getElementById('startBtn').addEventListener('click', () => {
  document.getElementById('title').style.display = 'none';
  S.started = true; startAudio();
  toast('✉ Elder Mira waits by the village well — Wren is already saddling up!', 4600);
});

function toggleGlider() {
  const p = S.player;
  if (!S.started && !SHOT) return;
  if (p.mode === 'glider') { p.mode = 'foot'; glider.group.visible = false; toast('🪂 Folded the glider away.'); return; }
  if (p.mode !== 'foot') return;
  const high = groundHeight(p.x, p.z);
  if (high < 16 && p.y - high < 6) { toast('🪂 The glider needs height — castle wall, observatory dome, Mount Cinder…'); return; }
  p.mode = 'glider'; p.vy = 2.5; p.speedNow = Math.max(p.speedNow, 19);
  glider.group.visible = true;
  toast('🪂 Gliding! WASD steers, Shift dives for speed, G folds away.');
}

let lastInteract = 0;
function interact() {
  if (!S.started && !SHOT) return;
  const nowMs = performance.now();
  if (nowMs - lastInteract < 280) return;
  lastInteract = nowMs;
  if (S.choice) return; // choices resolve on 1 / 2
  if (S.dialogue) { advanceDialogue(); return; }
  const p = S.player;
  if (p.mode === 'horse') { p.mode = 'foot'; p.x += Math.sin(p.heading) * 3.4; p.z += Math.cos(p.heading) * 3.4; toast('🐴 Bramble waits here, grazing.'); return; }
  if (p.mode === 'boat') {
    if (groundHeight(p.x, p.z) > -2.6 || Math.hypot(p.x - world.dockEnd.x, p.z - world.dockEnd.z) < 16) {
      p.mode = 'foot'; toast('⚓ Ashore. The boat bobs at anchor.');
    } else toast('🌊 Too deep to step off — sail closer to shore.');
    return;
  }
  if (p.mode === 'glider') return;
  const t = targetInfo();
  if (t && Math.hypot(t.x - p.x, t.z - p.z) < 8.5) { talkToQuest(); return; }
  const near = keepers.find(k => Math.hypot(k.x - p.x, k.z - p.z) < 8.5);
  if (near && talkErrand(near)) return;
  if (Math.hypot(S.horse.x - p.x, S.horse.z - p.z) < 6.5) {
    p.mode = 'horse'; p.heading = S.horse.heading;
    toast('🐴 Riding Bramble — Shift to gallop, E to dismount.'); return;
  }
  if (Math.hypot(S.boat.x - p.x, S.boat.z - p.z) < 10) {
    p.mode = 'boat'; p.heading = S.boat.heading;
    toast('⛵ Sailing! WASD steers with the wind, E to step ashore.'); return;
  }
  if (near) {
    const lines = {
      'Elder Mira': 'Every road you walk, the lanterns remember. That is the whole secret of Embervale.',
      'Keeper Ansel': 'First Light, last light — either way, she burns for travellers now.',
      'Miller Bram': 'Wind’s up, sails are turning, bread’s in the oven. Life is good on the hill.',
      'Warden Sera': 'Thornwatch sees the whole island. Your beacons make a fine constellation.',
      'Oracle Lume': 'The lake shows me your road, traveller. It glows.',
      'Captain Rho': 'Fair winds and a lit harbour — a sailor asks for nothing more.',
      'Astronomer Ilya': 'Thirty-six stars fell on this island. You are gathering them home, one by one.',
      'Cartographer Ash': 'I map the roads you walk in gold ink. Wren’s in blue. Yours is longer.',
      'Foreman Dain': 'Ember steel, ember roads. The quarry heart beats under your feet, courier.',
      'Ranger Holt': 'Wolves circle the Pinewood at dusk. Keep your lantern lit and they keep their distance.',
      'Sister Maren': 'The marsh candle burns under water. Some lights refuse to go out — like yours.',
      'Farmer Tilda': 'Foxgloves bloom where the road is remembered. Look behind you, courier.',
      'Trader Noor': 'Prices rise with the tide, fall with the beacons. You are good for business.',
    };
    S.dialogue = { who: near.name, line: lines[near.name], after: null };
    showDialogue(near.name, lines[near.name]);
  }
}

// Errands: talk to the giver, fetch the lost thing, bring it back.
function talkErrand(keeper) {
  const e = errandByGiver(keeper.name);
  if (!e || S.errands.done.has(e.id)) return false;
  if (S.errands.active === e && S.errands.carrying) {
    S.errands.done.add(e.id);
    S.errands.active = null; S.errands.carrying = false;
    S.shardsGot = Math.min(36, S.shardsGot + e.reward);
    chime();
    S.dialogue = { who: keeper.name, line: e.done, after: () =>
      toast(`⚑ Errand done (${S.errands.done.size}/12) — ★ +${e.reward} star shards`, 4000) };
    showDialogue(keeper.name, e.done);
    return true;
  }
  if (!S.errands.active) {
    S.errands.active = e; S.errands.carrying = false;
    S.dialogue = { who: keeper.name, line: e.ask, after: () =>
      toast(`⚑ Errand: fetch ${e.item} — follow the teal ⚑`, 4200) };
    showDialogue(keeper.name, e.ask);
    return true;
  }
  return false;
}

function talkToQuest() {
  const q = QUESTS[S.quest];
  if (S.phase === 'toGiver') {
    S.dialogue = { who: q.giver, line: q.ask, after: () => { S.phase = 'toKeeper'; toast(`✉ Letter for ${q.keeper} — ${place(q.to).name}`); } };
    showDialogue(q.giver, q.ask);
  } else if (CHOICES[S.quest]) {
    const c = CHOICES[S.quest];
    S.choice = { quest: S.quest, keeper: q.keeper, options: c.options };
    showChoice(q.keeper, c.prompt, c.options);
  } else {
    S.dialogue = { who: q.keeper, line: q.done, after: () => deliverLetter(q) };
    showDialogue(q.keeper, q.done);
  }
}
function deliverLetter(q) {
  lightBeacon(q.to);
  S.quest++;
  if (S.quest >= QUESTS.length) {
    S.phase = 'done';
    setTimeout(() => toast(rival.deliveries >= 12
      ? '🌅 ALL TWELVE BEACONS LIT — Wren closed her circle too. The island remembers you both!'
      : '🌅 ALL TWELVE BEACONS LIT — you beat Wren home. Embervale remembers YOUR road!', 8000), 600);
  } else S.phase = 'toGiver';
}
function resolveChoice(idx) {
  const c = S.choice; if (!c) return;
  const opt = c.options[idx];
  S.choice = null;
  if (opt.kind === 'shards') S.shardsGot = Math.min(36, S.shardsGot + opt.amount);
  if (opt.kind === 'slowRival') rival.slowUntil = elapsed + 150;
  if (opt.kind === 'lanterns') {
    S.lanternBoost = 0.45;
    world.lanternMat.emissive.setRGB(0.85, 0.55, 0.14);
  }
  chime();
  const q = QUESTS[c.quest];
  S.dialogue = { who: c.keeper, line: opt.reply, after: () => deliverLetter(q) };
  showDialogue(c.keeper, opt.reply);
}
function advanceDialogue() {
  const d = S.dialogue; S.dialogue = null; hideDialogue();
  if (d && d.after) d.after();
}

// ---------------- simulation ----------------
const clockNames = t => t < 0.24 ? '🌙 night' : t < 0.36 ? '🌅 dawn' : t < 0.62 ? '☀️ morning' : t < 0.78 ? '🌤️ afternoon' : t < 0.9 ? '🌇 dusk' : '🌙 night';
let rainDim = 0;
function updateSky() {
  const t = S.dayT;
  const ang = (t - 0.25) * Math.PI * 2;             // sunrise at 0.25, sunset 0.75
  const elev = Math.sin(ang), azim = Math.cos(ang);
  const warmth = S.lit.size / 12;
  const sunDir = new THREE.Vector3(azim * 0.85, Math.max(elev, -0.25), 0.45).normalize();
  sun.position.copy(new THREE.Vector3(S.player.x, 0, S.player.z)).addScaledVector(sunDir, 260);
  sun.target.position.set(S.player.x, 0, S.player.z);
  sunDisc.position.copy(camera.position).addScaledVector(sunDir, 980);
  sunDisc.lookAt(camera.position);
  const day = Math.max(0, Math.min(1, elev * 2.4 + 0.25));
  const dusk = Math.max(0, 1 - Math.abs(elev) * 3.2);
  sun.intensity = (0.25 + day * 1.95) * (1 - rainDim * 0.55);
  sun.color.setHSL(0.1, 0.75 * dusk + 0.18, 0.72);
  hemi.intensity = (0.38 + day * 0.62) * (1 - rainDim * 0.3);
  skyMat.uniforms.top.value.setHSL(0.58, 0.55 - rainDim * 0.3, 0.16 + day * 0.34 - rainDim * 0.08);
  skyMat.uniforms.mid.value.setHSL(0.55 - dusk * 0.06, 0.5 - rainDim * 0.28, 0.3 + day * 0.42 - rainDim * 0.1);
  skyMat.uniforms.low.value.setHSL(0.09, 0.55 + dusk * 0.4 + warmth * 0.1, 0.42 + day * 0.3 - rainDim * 0.12);
  scene.fog.color.copy(skyMat.uniforms.mid.value);
  scene.fog.near = 350 - rainDim * 190;
  scene.fog.far = 1150 - rainDim * 520;
  sunDisc.material.opacity = elev > -0.06 ? 0.95 * (1 - rainDim) : 0;
  if (elev < 0.12 && !S.lanternOn) { S.lanternOn = true; S.player.lanternOn = true; heroLantern.intensity = 2.2; }
}
const lerpAngle = (a, b, t) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
let elapsed = 0;
function step(dt) {
  elapsed += dt;
  if (!SHOT) S.dayT = (S.dayT + dt / 420) % 1;
  const p = S.player;
  // movement input, camera-relative
  let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  let iz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  const moving = (ix || iz) && !S.dialogue && !S.choice && !S.mapOpen;
  const groundHere = groundHeight(p.x, p.z);
  const swimming = p.mode === 'foot' && groundHere < -0.6;
  const maxSpeed = p.mode === 'horse' ? (keys.ShiftLeft ? 34 : 21)
    : p.mode === 'boat' ? 27
    : p.mode === 'glider' ? (keys.ShiftLeft ? 46 : 30)
    : swimming ? 6.5 : (keys.ShiftLeft ? 21 : 12.5);
  if (moving) {
    const len = Math.hypot(ix, iz); ix /= len; iz /= len;
    const sin = Math.sin(S.camYaw), cos = Math.cos(S.camYaw);
    const wx = ix * cos - iz * sin, wz = -ix * sin - iz * cos;
    const want = Math.atan2(wx, wz);
    p.heading = lerpAngle(p.heading, want, Math.min(1, dt * (p.mode === 'boat' ? 1.6 : p.mode === 'glider' ? 2.4 : 9)));
    p.speedNow = Math.min(maxSpeed, p.speedNow + dt * 42);
  } else if (p.mode === 'glider') p.speedNow = Math.max(17, p.speedNow - dt * 9);
  else p.speedNow = Math.max(0, p.speedNow - dt * 55);
  if (p.speedNow > 0.1) {
    const nx = p.x + Math.sin(p.heading) * p.speedNow * dt;
    const nz = p.z + Math.cos(p.heading) * p.speedNow * dt;
    const nh = groundHeight(nx, nz);
    const blocked = p.mode === 'boat' ? nh > 0.9
      : p.mode === 'horse' ? nh < -0.4
      : false;
    if (!blocked && Math.hypot(nx, nz) < 430) { p.x = nx; p.z = nz; }
    else if (p.mode === 'boat') p.speedNow *= 0.4;
    p.phase += dt * p.speedNow * (p.mode === 'horse' ? 0.42 : 0.62);
    if (swimming && Math.random() < dt * 2) splash();
  }
  // vertical: terrain, water, jump, glider sink
  const floorY = p.mode === 'boat' ? 1.1 : swimming ? -0.55 : groundHeight(p.x, p.z);
  if (p.mode === 'glider') {
    const sink = keys.ShiftLeft ? 7.5 : 3.1;
    p.vy += ((-sink) - p.vy) * Math.min(1, dt * 2.2);
    p.y += p.vy * dt;
    if (p.y <= floorY + 0.4) {
      p.y = floorY; p.vy = 0; p.mode = 'foot'; glider.group.visible = false;
      toast('🪂 Touchdown — the road takes it from here.');
    }
  } else {
    if (keys.Space && p.mode === 'foot' && p.y <= floorY + 0.05 && !S.dialogue) p.vy = 11.5;
    p.vy -= 30 * dt;
    p.y += p.vy * dt;
    if (p.y < floorY) { p.y = floorY; p.vy = 0; }
    if (p.mode !== 'foot') p.y = floorY;
  }

  // place hero / horse / boat / glider
  if (p.mode === 'horse') { S.horse.x = p.x; S.horse.z = p.z; S.horse.heading = p.heading; S.horse.phase = p.phase; }
  if (p.mode === 'boat') { S.boat.x = p.x; S.boat.z = p.z; S.boat.heading = p.heading; }
  horse.group.position.set(S.horse.x, groundHeight(S.horse.x, S.horse.z), S.horse.z);
  horse.group.rotation.y = S.horse.heading - Math.PI / 2;
  animateHorse(horse, S.horse.phase, p.mode === 'horse' ? Math.min(0.85, p.speedNow / 26) : 0.06);
  if (p.mode !== 'horse') horse.head.rotation.z = -0.35 + Math.sin(elapsed * 0.7) * 0.22; // grazing
  boat.group.position.set(S.boat.x, 0.15 + Math.sin(elapsed * 1.3) * 0.22, S.boat.z);
  boat.group.rotation.y = S.boat.heading - Math.PI / 2;
  boat.group.rotation.z = Math.sin(elapsed * 1.1) * 0.045 + (p.mode === 'boat' ? p.speedNow * 0.0022 : 0);
  boat.sail.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
  boat.flag.rotation.y = Math.sin(elapsed * 6) * 0.3;
  if (p.mode === 'glider') {
    glider.group.position.set(p.x, p.y + 3.4, p.z);
    glider.group.rotation.y = p.heading - Math.PI / 2;
    glider.group.rotation.x = Math.sin(elapsed * 1.7) * 0.05;
    glider.banner.rotation.x = Math.sin(elapsed * 7) * 0.35;
  }

  const stern = p.mode === 'boat' ? 1.9 : 0;
  hero.group.position.set(p.x - Math.sin(p.heading) * stern, p.y + (p.mode === 'horse' ? 3.15 : p.mode === 'boat' ? 1.55 : 0), p.z - Math.cos(p.heading) * stern);
  hero.group.rotation.y = p.heading;
  const walkAmt = p.mode === 'foot' ? Math.min(1, p.speedNow / 13) : 0.12;
  animateWalk(hero, p.phase, walkAmt);
  if (p.mode === 'horse') { hero.legL.rotation.x = 0.75; hero.legR.rotation.x = 0.75; }
  if (p.mode === 'glider') { hero.legL.rotation.x = 0.5; hero.legR.rotation.x = 0.5; hero.armL.rotation.x = -2.6; hero.armR.rotation.x = -2.6; }
  if (swimming) { hero.armL.rotation.x = Math.sin(elapsed * 5) * 1.2; hero.armR.rotation.x = -Math.sin(elapsed * 5) * 1.2; }

  // camera
  const camTarget = new THREE.Vector3(p.x, p.y + 4.2, p.z);
  const camPos = new THREE.Vector3(
    p.x - Math.sin(S.camYaw) * Math.cos(S.camPitch) * S.camDist,
    p.y + 4.2 + Math.sin(S.camPitch) * S.camDist,
    p.z - Math.cos(S.camYaw) * Math.cos(S.camPitch) * S.camDist);
  const camFloor = groundHeight(camPos.x, camPos.z) + 2.2;
  if (camPos.y < camFloor) camPos.y = camFloor;
  camera.position.lerp(camPos, SHOT ? 1 : Math.min(1, dt * 7));
  camera.lookAt(camTarget);

  // world life
  world.windmillSails.rotation.z += dt * 0.55;
  world.lighthouseBeam.rotation.y += dt * 0.5;
  world.shrineCrystal.rotation.y += dt * 0.8;
  world.shrineCrystal.position.y = 6.4 + Math.sin(elapsed * 1.4) * 0.35;
  if (world.observatoryScope) world.observatoryScope.rotation.y = Math.sin(elapsed * 0.05) * 0.9;
  if (world.quarryCrane) world.quarryCrane.rotation.y = Math.sin(elapsed * 0.13) * 0.55;
  if (world.chapelBell) world.chapelBell.rotation.x = Math.sin(elapsed * 1.9) * 0.16;
  for (const f of world.flags) f.rotation.y = Math.sin(elapsed * 3.4 + f.position.x) * 0.28;
  for (const id of S.lit) if (world.beacons[id]) world.beacons[id].crystal.rotation.y += dt * 1.6;
  water.tex.offset.x += dt * 0.008; water.tex.offset.y += dt * 0.005;
  water.sea.position.y = Math.sin(elapsed * 0.8) * 0.14;
  for (const v of villagers) {
    v.a += dt * v.speed;
    const vx = place('village').x + Math.cos(v.a) * v.r, vz = place('village').z + Math.sin(v.a) * v.r;
    v.person.group.position.set(vx, groundHeight(vx, vz), vz);
    v.person.group.rotation.y = Math.atan2(-Math.sin(v.a), Math.cos(v.a)) + Math.PI / 2;
    v.phase += dt * 6.4;
    animateWalk(v.person, v.phase, 0.55);
  }
  for (const k of keepers) {
    k.person.group.position.y += Math.sin(elapsed * 2 + k.x) * 0.0016;
    if (Math.hypot(k.x - p.x, k.z - p.z) < 16)
      k.person.group.rotation.y = lerpAngle(k.person.group.rotation.y, Math.atan2(p.x - k.x, p.z - k.z), dt * 3);
  }
  for (const s of sheep) {
    s.head.position.y = 1.05 - Math.max(0, Math.sin(elapsed * 0.55 + s.phase)) * 0.55;
    s.group.rotation.y += Math.sin(elapsed * 0.11 + s.phase) * dt * 0.14;
  }
  for (const gl of gulls) {
    const a = elapsed * gl.speed + gl.phase;
    gl.group.position.set(gl.cx + Math.cos(a) * gl.r, gl.h + Math.sin(elapsed * 0.9 + gl.phase) * 2.4, gl.cz + Math.sin(a) * gl.r);
    gl.group.rotation.y = -a;
    const flap = Math.sin(elapsed * 7 + gl.phase) * 0.55;
    gl.pivL.rotation.x = flap; gl.pivR.rotation.x = -flap;
  }
  for (const c of clouds) { c.position.x += dt * 2.1; if (c.position.x > 430) c.position.x = -430; }

  // the rival, the wildlife, the weather
  if (S.started && !SHOT) updateRival(rival, dt, elapsed, S.quest, toast);
  updateWildlife(wild, dt, elapsed, S.dayT, { x: p.x, z: p.z, speedNow: p.speedNow, lanternOn: S.lanternOn });
  rainDim = SHOT ? weather.intensity : updateWeather(weather, dt, elapsed, p, S.started ? toast : null);

  // district crossing + landmark visiting
  const dist = districtOf(p.x, p.z);
  if (dist.id !== S.district) {
    S.district = dist.id;
    if (!S.districtsSeen.has(dist.id)) {
      S.districtsSeen.add(dist.id);
      if (S.started && !SHOT) toast(`🗺 ${dist.name} — district ${S.districtsSeen.size}/6 discovered`, 3800);
    }
  }
  for (const pl of PLACES) {
    if (!S.visited.has(pl.id) && Math.hypot(pl.x - p.x, pl.z - p.z) < 34) {
      S.visited.add(pl.id);
      if (S.started && !SHOT) toast(`${pl.icon} ${pl.name} — landmark ${S.visited.size}/14`, 3600);
    }
  }

  // shards drift down to a traveller who finds them
  for (const s of shards) {
    if (s.taken) continue;
    s.star.rotation.y += dt * 2.2;
    s.halo.rotation.z += dt * 1.4;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    if (d < 16) s.group.position.y += ((p.y + 3) - s.group.position.y) * Math.min(1, dt * 1.8);
    else s.group.position.y = s.y + Math.sin(elapsed * 1.6 + s.phase) * 0.5;
    if (d < 4.2 && Math.abs(s.group.position.y - (p.y + 2.4)) < 4.5) {
      s.taken = true; scene.remove(s.group); S.shardsGot = Math.min(36, S.shardsGot + 1); chime();
      toast(`★ Star shard ${S.shardsGot}/36 — the island hums a little brighter`, 3000);
    }
  }
  // relics wait on their plinths for a wanderer
  for (const r of relics) {
    if (r.taken) continue;
    r.gem.rotation.y += dt * 1.5;
    r.halo.rotation.z += dt * 1.1;
    r.gem.position.y = 3.1 + Math.sin(elapsed * 1.5 + r.phase) * 0.28;
    if (Math.hypot(r.x - p.x, r.z - p.z) < 5) {
      r.taken = true; scene.remove(r.group); S.relicsGot++; bell();
      toast(`✧ Relic found: ${r.name} (${S.relicsGot}/12)`, 4600);
    }
  }
  // errand item pickup
  const e = S.errands.active;
  errandMarker.visible = !!(e && !S.errands.carrying);
  if (e && !S.errands.carrying) {
    errandMarker.position.set(e.x, groundHeight(e.x, e.z) + 5.2 + Math.sin(elapsed * 2.4) * 0.7, e.z);
    errandDiamond.rotation.y += dt * 2.8;
    if (Math.hypot(e.x - p.x, e.z - p.z) < 5) {
      S.errands.carrying = true; chime();
      toast(`⚑ Found ${e.item}! Carry it back to ${e.giver}.`, 4200);
    }
  }

  // quest marker + route
  const t = targetInfo();
  marker.visible = routeLine.visible = !!t;
  if (t) {
    marker.position.set(t.x, groundHeight(t.x, t.z) + 7.5 + Math.sin(elapsed * 2.2) * 0.8, t.z);
    markerDiamond.rotation.y += dt * 2.6;
    const pos = routeGeo.attributes.position;
    for (let i = 0; i < 41; i++) {
      const f = i / 40;
      const x = p.x + (t.x - p.x) * f, z = p.z + (t.z - p.z) * f;
      pos.setXYZ(i, x, Math.max(groundHeight(x, z), 0) + 2.6 + Math.sin(f * Math.PI) * 7, z);
    }
    pos.needsUpdate = true;
    routeLine.computeLineDistances();
  }

  // prompts
  let prompt = '';
  if (!S.dialogue && !S.choice && S.started) {
    if (p.mode === 'horse') prompt = '<b>E</b> dismount';
    else if (p.mode === 'boat') prompt = '<b>E</b> step ashore';
    else if (p.mode === 'glider') prompt = '<b>G</b> fold glider · <b>Shift</b> dive';
    else if (t && Math.hypot(t.x - p.x, t.z - p.z) < 8.5) prompt = `<b>E</b> talk to ${t.name}`;
    else if (Math.hypot(S.horse.x - p.x, S.horse.z - p.z) < 6.5) prompt = '<b>E</b> ride Bramble 🐴';
    else if (Math.hypot(S.boat.x - p.x, S.boat.z - p.z) < 10) prompt = '<b>E</b> sail the boat ⛵';
    else if (groundHeight(p.x, p.z) > 16) prompt = '<b>G</b> launch the glider 🪂';
  }
  showPrompt(prompt);

  updateSky();
  // HUD
  const state = { player: p, target: t, lit: S.lit, rival: { x: rival.x, z: rival.z } };
  drawMap(document.getElementById('minimap'), state, false);
  if (S.mapOpen) drawMap(document.getElementById('bigmapCv'), state, true);
  const bearing = t ? Math.atan2(t.x - p.x, -(t.z - p.z)) : null;
  drawCompass(document.getElementById('compassCv'), Math.atan2(Math.sin(S.camYaw), -Math.cos(S.camYaw)), bearing);
  setObjective(objectiveText(), S.lit.size, S.shardsGot, clockNames(S.dayT));
  setCounts({
    landmarks: S.visited.size, beacons: S.lit.size, letters: S.quest,
    errands: S.errands.done.size, shards: S.shardsGot, relics: S.relicsGot,
    districts: S.districtsSeen.size,
  });
  setRivalBar(S.quest, rival.deliveries);
}

// ---------------- staged screenshot views ----------------
function stageShot(name) {
  document.getElementById('title').style.display = 'none';
  S.started = true;
  const p = S.player;
  const light = ids => ids.forEach(id => lightBeacon(id, false));
  if (name === 'cover') {
    // Mid-game climax: galloping the golden road toward the farm, castle and
    // Mount Cinder behind, lighthouse beam sweeping the sea, Wren alongside.
    light(['village', 'lighthouse', 'windmill', 'castle', 'ruins', 'shrine', 'observatory', 'farm', 'market']);
    S.quest = 8; S.phase = 'toKeeper'; S.shardsGot = 21; S.relicsGot = 5;
    S.errands.done = new Set(['sheepbell', 'lens', 'compass', 'flour']);
    S.visited = new Set(PLACES.slice(0, 11).map(pl => pl.id));
    S.districtsSeen = new Set(['vale', 'highlands', 'north', 'lakes', 'coast']);
    p.mode = 'horse'; p.x = 30; p.z = 125; p.heading = 0.42; p.speedNow = 30; p.phase = 2.4;
    S.horse.x = p.x; S.horse.z = p.z; S.horse.heading = p.heading; S.horse.phase = p.phase;
    stageRival(rival, 44, 131, 0.42, 7);
    S.camYaw = 0.42; S.camPitch = 0.12; S.camDist = 24; S.dayT = 0.735; // dusk gold
  } else if (name === 'map') {
    light(['village', 'lighthouse', 'windmill', 'castle', 'ruins', 'shrine']);
    S.quest = 5; S.phase = 'toKeeper'; S.shardsGot = 14; S.relicsGot = 3;
    S.errands.done = new Set(['flour', 'banner']);
    S.visited = new Set(PLACES.slice(0, 9).map(pl => pl.id));
    S.districtsSeen = new Set(['vale', 'highlands', 'north', 'lakes']);
    p.x = 96; p.z = -64; p.heading = 0.8;
    S.horse.x = 102; S.horse.z = -56; S.horse.heading = 1.1;
    stageRival(rival, 60, -118, 2.2, 5);
    S.camYaw = 2.6; S.camPitch = 0.42; S.camDist = 34; S.dayT = 0.44;
    toggleMap(true);
  } else if (name === 'boat') {
    light(['village', 'lighthouse', 'windmill', 'castle', 'ruins', 'shrine', 'observatory', 'farm', 'market', 'harbor']);
    S.quest = 9; S.phase = 'toKeeper'; S.shardsGot = 27; S.relicsGot = 8;
    S.errands.done = new Set(['sheepbell', 'lens', 'compass', 'flour', 'banner', 'ledger', 'sailcloth']);
    S.visited = new Set(PLACES.slice(0, 12).map(pl => pl.id));
    S.districtsSeen = new Set(['vale', 'highlands', 'north', 'lakes', 'coast']);
    p.mode = 'boat'; p.x = 208; p.z = 252; p.heading = -1.95; p.speedNow = 20;
    S.boat.x = p.x; S.boat.z = p.z; S.boat.heading = p.heading;
    stageRival(rival, 96, 214, 2.6, 8);
    S.camYaw = -1.5; S.camPitch = 0.20; S.camDist = 30; S.dayT = 0.52;
    stageWeather(weather, 'rainbow');
  } else if (name === 'shrine') {
    light(['village', 'lighthouse', 'windmill', 'castle']);
    S.quest = 4; S.phase = 'toKeeper'; S.shardsGot = 11; S.relicsGot = 2;
    S.errands.done = new Set(['flour']);
    S.visited = new Set(PLACES.slice(0, 7).map(pl => pl.id));
    S.districtsSeen = new Set(['vale', 'north', 'lakes']);
    p.x = 143; p.z = -112; p.heading = 2.43;
    S.horse.x = 157; S.horse.z = -103; S.horse.heading = 2.6;
    stageRival(rival, 102, -76, 2.9, 4);
    S.camYaw = 2.43; S.camPitch = 0.26; S.camDist = 27; S.dayT = 0.715;
    S.lanternOn = true; S.player.lanternOn = true; heroLantern.intensity = 2.2;
    showDialogue('Oracle Lume', 'The lake already told me your footsteps. Four beacons burn behind you, Wren is a road behind — the shrine crystal wakes.');
    S.dialogue = { who: 'Oracle Lume', line: '', after: null };
  }
  p.y = groundHeight(p.x, p.z);
  camera.position.set(p.x - Math.sin(S.camYaw) * 30, p.y + 14, p.z - Math.cos(S.camYaw) * 30);
}
if (SHOT) stageShot(SHOT);
window.__S = S; window.__keepers = keepers; window.__rival = rival;
window.__scene = scene; window.__camera = camera;

let last = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = last === null ? 0.016 : Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  step(dt);
  renderer.render(scene, camera);
  if (SHOT && !window.__ready) { window.__ready = true; }
}
requestAnimationFrame(frame);
