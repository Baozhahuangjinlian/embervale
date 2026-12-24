// places.js — the island's named places, roads and quest road. One source of
// truth shared by terrain flattening, landmark building, the minimap, the big
// map and the quest chain, so the map always matches the world.
export const ISLAND_R = 300;
export const SEA_Y = 0;

// x = east, z = south. flat = radius of level ground around the place.
export const PLACES = [
  { id: 'village',    name: 'Emberwick Village',   short: 'Village',    x: 0,    z: 62,   flat: 46, icon: '⌂', color: '#ffd98c' },
  { id: 'lighthouse', name: 'Lighthouse of First Light', short: 'Lighthouse', x: 178, z: 168, flat: 30, icon: '✦', color: '#ff9d7a' },
  { id: 'windmill',   name: 'Windmill Hill',       short: 'Windmill',   x: -158, z: 26,   flat: 34, icon: '✿', color: '#b8e6a0' },
  { id: 'castle',     name: 'Castle Thornwatch',   short: 'Castle',     x: -46,  z: -178, flat: 42, icon: '♜', color: '#c9b8ff' },
  { id: 'shrine',     name: 'Sunken Shrine',       short: 'Shrine',     x: 150,  z: -128, flat: 30, icon: '◆', color: '#8fe3ff' },
  { id: 'harbor',     name: 'Gull Harbor',         short: 'Harbor',     x: 58,   z: 196,  flat: 36, icon: '⚓', color: '#7ad0c9' },
  { id: 'peak',       name: 'Mount Cinder',        short: 'Mt Cinder',  x: -196, z: -104, flat: 0,  icon: '▲', color: '#ffffff' },
];
export const place = id => PLACES.find(p => p.id === id);

// Roads are quadratic curves between places; bend offsets the control point.
export const ROADS = [
  { a: 'village', b: 'lighthouse', bend: 34 },
  { a: 'village', b: 'windmill',   bend: -26 },
  { a: 'village', b: 'castle',     bend: 40 },
  { a: 'village', b: 'harbor',     bend: 18 },
  { a: 'castle',  b: 'shrine',     bend: -38 },
  { a: 'village', b: 'shrine',     bend: 52 },
  { a: 'harbor',  b: 'lighthouse', bend: 22 },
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

// The letter-road: each delivery lights that place's beacon.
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
  { from: 'castle',     giver: 'Warden Sera',     to: 'shrine',     keeper: 'Oracle Lume',
    ask: 'East to the Sunken Shrine, where the lake holds the sky. Lume reads letters the water writes. Carry mine gently.',
    done: 'The lake already told me your footsteps. Six roads, one island — the shrine crystal wakes for you.' },
  { from: 'shrine',     giver: 'Oracle Lume',     to: 'harbor',     keeper: 'Captain Rho',
    ask: 'South to Gull Harbor. Rho sails when the harbour beacon burns. Your road has nearly closed the circle.',
    done: 'Well now — every beacon but mine lit, and here you stand. Gull Harbor sails again, thanks to your feet.' },
  { from: 'harbor',     giver: 'Captain Rho',     to: 'village',    keeper: 'Elder Mira',
    ask: 'Last letter, traveller: home to Emberwick. Bring the circle closed and we’ll light the village green together.',
    done: 'You walked every road back into memory. Embervale is whole again — the festival lanterns are yours to light, always.' },
];

// Twelve star shards: roofs, peak, lake, ruins — discovery off the road.
export const SHARDS = [
  [-196, -104], [178, 168], [150, -128], [-158, 26], [-46, -178], [58, 196],
  [96, -40], [-96, 120], [30, -96], [-120, -40], [210, 40], [-30, 150],
];
