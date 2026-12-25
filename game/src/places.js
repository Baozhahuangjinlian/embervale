// places.js — Embervale v2: fourteen landmarks across six districts, twenty
// roads, the twelve-letter road, thirty-six star shards and twelve relics.
// One source of truth shared by terrain flattening, landmark building, the
// minimap, the big map and the quest chain, so the map always matches the world.
export const ISLAND_R = 300;
export const SEA_Y = 0;

// x = east, z = south. flat = radius of level ground around the place.
// beacon = a pillar the letter-road relights (12 of the 14 landmarks).
export const PLACES = [
  { id: 'village',    name: 'Emberwick Village',      short: 'Village',    x: 0,    z: 62,   flat: 46, icon: '⌂', color: '#ffd98c', beacon: true,  district: 'vale' },
  { id: 'lighthouse', name: 'Lighthouse of First Light', short: 'Lighthouse', x: 178, z: 168, flat: 30, icon: '✦', color: '#ff9d7a', beacon: true,  district: 'coast' },
  { id: 'windmill',   name: 'Windmill Hill',          short: 'Windmill',   x: -158, z: 26,   flat: 34, icon: '✿', color: '#b8e6a0', beacon: true,  district: 'pinewood' },
  { id: 'castle',     name: 'Castle Thornwatch',      short: 'Castle',     x: -46,  z: -178, flat: 42, icon: '♜', color: '#c9b8ff', beacon: true,  district: 'north' },
  { id: 'shrine',     name: 'Sunken Shrine',          short: 'Shrine',     x: 150,  z: -128, flat: 30, icon: '◆', color: '#8fe3ff', beacon: true,  district: 'lakes' },
  { id: 'harbor',     name: 'Gull Harbor',            short: 'Harbor',     x: 58,   z: 196,  flat: 36, icon: '⚓', color: '#7ad0c9', beacon: true,  district: 'coast' },
  { id: 'peak',       name: 'Mount Cinder',           short: 'Mt Cinder',  x: -196, z: -104, flat: 0,  icon: '▲', color: '#ffffff', beacon: false, district: 'highlands' },
  { id: 'observatory', name: 'Emberfall Observatory', short: 'Observatory', x: 215, z: -60,  flat: 26, icon: '☾', color: '#a8c8ff', beacon: true,  district: 'lakes' },
  { id: 'ruins',      name: 'Skybridge Ruins',        short: 'Ruins',      x: 40,   z: -150, flat: 30, icon: '⌒', color: '#e8d8a8', beacon: true,  district: 'north' },
  { id: 'quarry',     name: 'Ember Quarry',           short: 'Quarry',     x: -95,  z: -35,  flat: 30, icon: '⛏', color: '#e09a6a', beacon: false, district: 'highlands' },
  { id: 'lodge',      name: 'Pinewatch Lodge',        short: 'Lodge',      x: -190, z: 60,   flat: 28, icon: '♣', color: '#7ac98a', beacon: true,  district: 'pinewood' },
  { id: 'chapel',     name: 'Saltmarsh Chapel',       short: 'Chapel',     x: -150, z: 155,  flat: 26, icon: '†', color: '#c8e6d8', beacon: true,  district: 'coast' },
  { id: 'farm',       name: 'Foxglove Farm',          short: 'Farm',       x: 72,   z: 18,   flat: 34, icon: '❀', color: '#ffb0c8', beacon: true,  district: 'vale' },
  { id: 'market',     name: 'Tidepool Market',        short: 'Market',     x: 118,  z: 228,  flat: 30, icon: '⚖', color: '#ffd76a', beacon: true,  district: 'coast' },
];
export const place = id => PLACES.find(p => p.id === id);
export const BEACON_PLACES = PLACES.filter(p => p.beacon);

// Six districts: biome tint, map label, and the toast when you cross into one.
export const DISTRICTS = [
  { id: 'vale',      name: 'Emberwick Vale',   x: -34,  z: 96,    tint: '#8fbf5e' },
  { id: 'highlands', name: 'Cinder Highlands', x: -228, z: -70,  tint: '#9a8a7a' },
  { id: 'north',     name: 'Thornwatch North', x: -102, z: -210, tint: '#7a9a6a' },
  { id: 'lakes',     name: 'Shrine Lakes',     x: 232,  z: -108, tint: '#6ab5c9' },
  { id: 'coast',     name: 'Gull Coast',       x: 162,  z: 260,  tint: '#e8d29a' },
  { id: 'pinewood',  name: 'Pinewood West',    x: -208, z: 122,  tint: '#3f7d43' },
];
export const districtOf = (x, z) =>
  DISTRICTS.reduce((best, d) => {
    const dist = Math.hypot(x - d.x, z - d.z);
    return dist < best.dist ? { d, dist } : best;
  }, { d: DISTRICTS[0], dist: 1e9 }).d;

// Roads are quadratic curves between places; bend offsets the control point.
export const ROADS = [
  { a: 'village', b: 'lighthouse', bend: 34 },
  { a: 'village', b: 'windmill',   bend: -26 },
  { a: 'village', b: 'castle',     bend: 40 },
  { a: 'village', b: 'harbor',     bend: 18 },
  { a: 'castle',  b: 'shrine',     bend: -38 },
  { a: 'village', b: 'shrine',     bend: 52 },
  { a: 'harbor',  b: 'lighthouse', bend: 22 },
  { a: 'village', b: 'farm',       bend: -18 },
  { a: 'farm',    b: 'observatory', bend: 30 },
  { a: 'observatory', b: 'shrine', bend: -24 },
  { a: 'shrine',  b: 'ruins',      bend: 26 },
  { a: 'ruins',   b: 'castle',     bend: -20 },
  { a: 'castle',  b: 'quarry',     bend: 28 },
  { a: 'quarry',  b: 'lodge',      bend: -30 },
  { a: 'lodge',   b: 'chapel',     bend: 24 },
  { a: 'chapel',  b: 'harbor',     bend: -34 },
  { a: 'harbor',  b: 'market',     bend: 16 },
  { a: 'market',  b: 'lighthouse', bend: -14 },
  { a: 'village', b: 'quarry',     bend: -36 },
  { a: 'windmill', b: 'lodge',     bend: 18 },
];
export function roadPoint(road, t) {
  const A = place(road.a), B = place(road.b);
  const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
  const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz) || 1;
  const cx = mx + (-dz / len) * road.bend, cz = mz + (dx / len) * road.bend;
  const u = 1 - t;
  return { x: u * u * A.x + 2 * u * t * cx + t * t * B.x, z: u * u * A.z + 2 * u * t * cz + t * t * B.z };
}
export function distToRoads(x, z) {
  let best = 1e9;
  for (const r of ROADS) for (let i = 0; i <= 24; i++) {
    const p = roadPoint(r, i / 24);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
// The road network as a graph, for the rival courier's route planning.
export const ROAD_GRAPH = (() => {
  const g = {};
  for (const r of ROADS) {
    (g[r.a] ??= []).push({ to: r.b, road: r, flip: false });
    (g[r.b] ??= []).push({ to: r.a, road: r, flip: true });
  }
  return g;
})();
export function roadPath(fromId, toId) {
  const prev = { [fromId]: null }, queue = [fromId];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === toId) break;
    for (const e of ROAD_GRAPH[cur] ?? []) if (!(e.to in prev)) { prev[e.to] = { from: cur, edge: e }; queue.push(e.to); }
  }
  if (!(toId in prev)) return [];
  const legs = [];
  for (let cur = toId; prev[cur]; cur = prev[cur].from) legs.unshift(prev[cur].edge);
  return legs;
}

// The letter-road: twelve deliveries, each lights that place's beacon.
// Three deliveries carry a choice (see quests.js CHOICES) with numeric stakes.
export const QUESTS = [
  { from: 'village',    giver: 'Elder Mira',      to: 'lighthouse', keeper: 'Keeper Ansel',
    ask: 'The beacons went dark the winter the roads were forgotten. Carry my letter east to the Lighthouse — walk the road, and Embervale will remember it.',
    done: 'Mira still writes by hand? Ha! Then the road is alive again. Watch — the First Light answers you.' },
  { from: 'lighthouse', giver: 'Keeper Ansel',    to: 'windmill',   keeper: 'Miller Bram',
    ask: 'Take this oil-lamp list west to Bram at the Windmill. Mind the hill road — and take the horse, she knows the way.',
    done: 'Ansel’s list! And look at you, road-dust and all. The mill turns for travellers again — feel that wind?' },
  { from: 'windmill',   giver: 'Miller Bram',     to: 'castle',     keeper: 'Warden Sera',
    ask: 'Flour for the Castle garrison, north past the pines. Sera swore she’d light Thornwatch when a letter reached her. Prove her right.',
    done: 'A letter, flour, and a lit road behind you. Thornwatch stands watch again — beacon up, traveller.' },
  { from: 'castle',     giver: 'Warden Sera',     to: 'ruins',      keeper: 'Cartographer Ash',
    ask: 'East to the Skybridge Ruins. Ash maps roads that no longer exist — give her one that does.',
    done: 'A real road, drawn in gold behind you! The ruins remember the skybridge now. Beacon lit, cartographer’s honour.' },
  { from: 'ruins',      giver: 'Cartographer Ash', to: 'shrine',    keeper: 'Oracle Lume',
    ask: 'South-east to the Sunken Shrine, where the lake holds the sky. Lume reads letters the water writes. Carry mine gently.',
    done: 'The lake already told me your footsteps. Roads upon roads — the shrine crystal wakes for you.' },
  { from: 'shrine',     giver: 'Oracle Lume',     to: 'observatory', keeper: 'Astronomer Ilya',
    ask: 'South to the Observatory. Ilya counts stars that fell; tell him the island is gathering them back.',
    done: 'Twelve beacons, thirty-six fallen stars, one stubborn courier. The dome opens for you — beacon lit.' },
  { from: 'observatory', giver: 'Astronomer Ilya', to: 'farm',      keeper: 'Farmer Tilda',
    ask: 'West to Foxglove Farm. Tilda’s foxgloves bloom where the road is remembered. She’ll know your step.',
    done: 'Look at them bloom behind you! Every foxglove on the road just opened. Beacon up, letter-carrier.' },
  { from: 'farm',       giver: 'Farmer Tilda',    to: 'market',     keeper: 'Trader Noor',
    ask: 'South to Tidepool Market with my price list. Noor haggles with the tide itself — don’t let her haggle you.',
    done: 'Tilda’s list, delivered dry! The market lanterns are lit and the tide owes me money. Beacon yours.' },
  { from: 'market',     giver: 'Trader Noor',     to: 'harbor',     keeper: 'Captain Rho',
    ask: 'West to Gull Harbor. Rho sails when the harbour beacon burns. Tell him his cargo of lamp oil is priced and ready.',
    done: 'Well now — Noor’s prices and a lit road. Gull Harbor sails again, thanks to your feet.' },
  { from: 'harbor',     giver: 'Captain Rho',     to: 'chapel',     keeper: 'Sister Maren',
    ask: 'West through the marsh to Saltmarsh Chapel. Maren rings the bell for lost travellers; give her a found one.',
    done: 'The bell rang itself as you crossed the marsh. Saltmarsh remembers. Beacon lit, traveller.' },
  { from: 'chapel',     giver: 'Sister Maren',    to: 'lodge',      keeper: 'Ranger Holt',
    ask: 'North into the Pinewood, to Pinewatch Lodge. Holt watches the wolves so the road can sleep. Wake him kindly.',
    done: 'Wolves quiet, road gold, beacon lit. The Pinewood lets you pass, letter-carrier — that’s rare.' },
  { from: 'lodge',      giver: 'Ranger Holt',     to: 'village',    keeper: 'Elder Mira',
    ask: 'Last letter, traveller: home to Emberwick. Bring the circle closed and we’ll light the village green together.',
    done: 'You walked every road back into memory. Embervale is whole again — the festival lanterns are yours to light, always.' },
];

// Thirty-six star shards: roofs, peak, lake, ruins, marsh — discovery off the road.
export const SHARDS = [
  [-196, -104], [178, 168], [150, -128], [-158, 26], [-46, -178], [58, 196],
  [215, -60], [40, -150], [-95, -35], [-190, 60], [-150, 155], [72, 18], [118, 228],
  [96, -40], [-96, 120], [30, -96], [-120, -40], [210, 40], [-30, 150],
  [140, 90], [-210, -20], [10, -60], [180, -170], [-60, 210], [90, 140],
  [-170, 200], [240, 110], [-240, 130], [60, -210], [-140, -190], [200, 210],
  [-20, 250], [120, -40], [-80, 60], [30, 110], [-220, -160],
];

// Twelve relics of the old road-keepers, each named, each off the beaten path.
export const RELICS = [
  { name: 'the First Letter',        x: 4,    z: 58 },
  { name: 'the Cinder Crown',        x: -196, z: -98 },
  { name: 'Ansel’s First Lens',      x: 172,  z: 158 },
  { name: 'the Skybridge Keystone',  x: 46,   z: -144 },
  { name: 'Lume’s Listening Shell',  x: 158,  z: -118 },
  { name: 'Ilya’s Fallen Star',      x: 222,  z: -52 },
  { name: 'the Quarry Heart',        x: -88,  z: -28 },
  { name: 'Holt’s Wolf Bell',        x: -182, z: 68 },
  { name: 'Maren’s Marsh Candle',    x: -142, z: 148 },
  { name: 'Tilda’s Golden Sheaf',    x: 80,   z: 12 },
  { name: 'Noor’s Tide Coin',        x: 126,  z: 220 },
  { name: 'Rho’s Unsent Letter',     x: 50,   z: 188 },
];
