// rival.js — Wren, the rival courier racing you along the letter-road.
// She rides the real road network place to place on her grey mare, delivers
// her own letters, taunts you when she pulls ahead, and sulks when you pass
// her. The dual progress bar in the HUD is the race made visible: twelve
// deliveries each, first to close the circle wins the island's memory.
import { QUESTS, roadPath, roadPoint, place } from './places.js';
import { groundHeight } from './terrain.js';
import { makePerson, makeHorse, animateWalk, animateHorse } from './actors.js';
import { nameSprite } from './landmarks.js';

export const RIVAL_TAUNTS = [
  '🐎 Wren gallops past: “Twelve letters, courier — I’m counting yours too!”',
  '🐎 Wren, from the next hill: “The island remembers the FASTEST road!”',
  '🐎 Wren rings her courier bell: “Keep up, letter-carrier!”',
  '🐎 Wren waves a letter: “Another beacon with MY name on it soon!”',
];
export const RIVAL_SULKS = [
  '🐎 Wren, behind you: “…the shortcut was YOUR idea, I suppose.”',
  '🐎 Wren mutters: “Fine. FINE. Race you to the next beacon.”',
  '🐎 Wren’s mare snorts. Wren pretends not to hear.',
];

export function buildRival(scene) {
  const person = makePerson({ coat: 0x3d6b8a, hat: 0xc94f3d, scarf: 0xffffff });
  const horse = makeHorse();
  horse.group.children.forEach(c => { if (c.isSprite) c.visible = false; });
  const label = nameSprite('🐎 Wren · rival courier', '#a8d8ff');
  label.scale.set(13, 2.45, 1); label.position.y = 6.4;
  horse.group.add(label);
  scene.add(person.group, horse.group);
  return {
    person, horse,
    x: place('village').x - 14, z: place('village').z + 20,
    heading: 0, phase: 0,
    deliveries: 0,          // letters Wren has closed
    leg: null, legT: 0,     // current road leg + progress along it
    route: [],              // remaining legs to her next keeper
    dwell: 6,               // seconds chatting at each keeper
    speed: 17.5,            // a touch slower than a galloping hero (34)
    slowUntil: 0,           // choice consequences hold her back
    tauntCooldown: 0,
  };
}

// Her next destination mirrors the letter-road order, offset by her progress.
function rivalTarget(rival) {
  const q = QUESTS[Math.min(rival.deliveries, QUESTS.length - 1)];
  return rival.deliveries >= QUESTS.length ? 'village' : q.to;
}

export function updateRival(rival, dt, elapsed, playerDeliveries, toast) {
  rival.tauntCooldown = Math.max(0, rival.tauntCooldown - dt);
  if (rival.dwell > 0) {
    rival.dwell -= dt;
    animateHorse(rival.horse, rival.phase, 0.05);
    placeRival(rival);
    return;
  }
  if (!rival.leg) {
    const from = nearestPlaceId(rival.x, rival.z);
    rival.route = roadPath(from, rivalTarget(rival));
    rival.leg = rival.route.shift() ?? null;
    rival.legT = 0;
    if (!rival.leg) { rival.dwell = 4; placeRival(rival); return; }
  }
  const slowed = elapsed < rival.slowUntil;
  const speed = rival.speed * (slowed ? 0.45 : 1);
  const A = place(rival.leg.road.a), B = place(rival.leg.road.b);
  const legLen = Math.hypot(B.x - A.x, B.z - A.z) * 1.12;
  rival.legT += (speed * dt) / Math.max(legLen, 1);
  const t = rival.leg.flip ? 1 - rival.legT : rival.legT;
  const p = roadPoint(rival.leg.road, Math.max(0, Math.min(1, t)));
  const ahead = roadPoint(rival.leg.road, Math.max(0, Math.min(1, t + (rival.leg.flip ? -0.02 : 0.02))));
  rival.heading = Math.atan2(ahead.x - p.x, ahead.z - p.z);
  rival.x = p.x + 3.2; rival.z = p.z + 1.5; // ride the road's edge, not through you
  rival.phase += dt * speed * 0.42;
  animateHorse(rival.horse, rival.phase, 0.8);
  placeRival(rival);

  if (rival.legT >= 1) {
    rival.leg = rival.route.shift() ?? null;
    rival.legT = 0;
    if (!rival.leg) {
      // Arrived at her keeper: one more letter closed.
      if (rival.deliveries < QUESTS.length) rival.deliveries++;
      rival.dwell = 7 + Math.random() * 5;
      if (toast && rival.tauntCooldown <= 0) {
        if (rival.deliveries > playerDeliveries) {
          toast(RIVAL_TAUNTS[rival.deliveries % RIVAL_TAUNTS.length], 3800);
          rival.tauntCooldown = 50;
        } else if (rival.deliveries < playerDeliveries) {
          toast(RIVAL_SULKS[rival.deliveries % RIVAL_SULKS.length], 3800);
          rival.tauntCooldown = 50;
        }
      }
    }
  }
}

function nearestPlaceId(x, z) {
  let best = 'village', bd = 1e9;
  for (const id of ['village', 'lighthouse', 'windmill', 'castle', 'shrine', 'harbor',
                    'observatory', 'ruins', 'quarry', 'lodge', 'chapel', 'farm', 'market']) {
    const p = place(id), d = Math.hypot(x - p.x, z - p.z);
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}

function placeRival(rival) {
  const y = groundHeight(rival.x, rival.z);
  rival.horse.group.position.set(rival.x, y, rival.z);
  rival.horse.group.rotation.y = rival.heading - Math.PI / 2;
  rival.person.group.position.set(rival.x, y + 3.15, rival.z);
  rival.person.group.rotation.y = rival.heading;
  rival.person.legL.rotation.x = 0.75;
  rival.person.legR.rotation.x = 0.75;
  animateWalk(rival.person, rival.phase, 0.1);
}

// Stage Wren for a screenshot: beside the hero, mid-gallop, label readable.
export function stageRival(rival, x, z, heading, deliveries) {
  rival.x = x; rival.z = z; rival.heading = heading;
  rival.deliveries = deliveries; rival.dwell = 999; rival.phase = 2.2;
  animateHorse(rival.horse, rival.phase, 0.85);
  placeRival(rival);
}
