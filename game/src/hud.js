// hud.js — the map that matches the world: minimap and big map are painted
// from the same height function and road curves the 3D island uses, with the
// golden route to the current letter drawn over them. Plus compass, dialogue
// and toasts.
import { PLACES, ROADS, roadPoint, ISLAND_R } from './places.js';
import { groundHeight } from './terrain.js';

const $ = id => document.getElementById(id);
let islandPaint = null;
function paintIsland(size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  const sea = g.createLinearGradient(0, 0, 0, size);
  sea.addColorStop(0, '#2a6b94'); sea.addColorStop(1, '#1d4f73');
  g.fillStyle = sea; g.fillRect(0, 0, size, size);
  const step = 4, scale = size / (ISLAND_R * 2.3);
  for (let py = 0; py < size; py += step) for (let px = 0; px < size; px += step) {
    const x = (px / scale) - ISLAND_R * 1.15, z = (py / scale) - ISLAND_R * 1.15;
    const h = groundHeight(x, z);
    if (h < 0.2) continue;
    g.fillStyle = h < 2 ? '#e8d29a' : h > 44 ? '#f4f7fa' : h > 32 ? '#9a948a'
      : h > 20 ? '#4d8a4a' : h > 10 ? '#69a84f' : '#84bd5e';
    g.fillRect(px, py, step, step);
  }
  const toPx = (x, z) => [(x + ISLAND_R * 1.15) * scale, (z + ISLAND_R * 1.15) * scale];
  g.strokeStyle = '#d9bd85'; g.lineWidth = Math.max(2, size / 190); g.lineCap = 'round';
  for (const road of ROADS) {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const p = roadPoint(road, i / 40), [px, py] = toPx(p.x, p.z);
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.stroke();
  }
  return { cv, toPx };
}

export function drawMap(canvas, state, big) {
  const size = canvas.width;
  if (!islandPaint || islandPaint.cv.width !== 760) islandPaint = paintIsland(760);
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.drawImage(islandPaint.cv, 0, 0, size, size);
  const k = size / 760;
  const toPx = (x, z) => islandPaint.toPx(x, z).map(v => v * k);
  // Golden route: dashed line from hero to the letter's destination.
  if (state.target) {
    const [ax, ay] = toPx(state.player.x, state.player.z);
    const [bx, by] = toPx(state.target.x, state.target.z);
    g.strokeStyle = '#ffd98c'; g.lineWidth = big ? 4 : 2.4;
    g.setLineDash([9, 7]); g.lineDashOffset = -performance.now() / 60;
    g.beginPath(); g.moveTo(ax, ay);
    g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - 26 * k, bx, by); g.stroke();
    g.setLineDash([]);
    const pulse = 7 + Math.sin(performance.now() / 240) * 2.4;
    g.fillStyle = '#ffd98c'; g.beginPath(); g.arc(bx, by, (big ? pulse + 3 : pulse) * k + 2, 0, 7); g.fill();
    g.fillStyle = '#7a4a12'; g.font = `bold ${big ? 21 : 13}px Georgia`;
    g.textAlign = 'center'; g.fillText('✉', bx, by + (big ? 7 : 4.5));
  }
  for (const p of PLACES) {
    const [px, py] = toPx(p.x, p.z);
    const lit = state.lit.has(p.id);
    g.fillStyle = lit ? '#ffd98c' : 'rgba(20,30,44,.85)';
    g.strokeStyle = p.color; g.lineWidth = big ? 2.4 : 1.6;
    g.beginPath(); g.arc(px, py, big ? 13 : 8.5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = lit ? '#7a4a12' : p.color;
    g.font = `${big ? 16 : 11}px Georgia`; g.textAlign = 'center';
    g.fillText(p.icon, px, py + (big ? 5.5 : 4));
    if (big) {
      g.fillStyle = '#fff8ea'; g.font = 'bold 19px Georgia';
      g.shadowColor = '#000'; g.shadowBlur = 5;
      g.fillText(p.name, px, py - 20); g.shadowBlur = 0;
    }
  }
  // Hero arrow, pointing the way she faces.
  const [hx, hy] = toPx(state.player.x, state.player.z);
  g.save(); g.translate(hx, hy); g.rotate(Math.atan2(Math.sin(state.player.heading), -Math.cos(state.player.heading)) + Math.PI);
  g.fillStyle = '#ffffff'; g.strokeStyle = '#c94f3d'; g.lineWidth = 2;
  const s = big ? 13 : 9;
  g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.72, s); g.lineTo(0, s * 0.45); g.lineTo(-s * 0.72, s);
  g.closePath(); g.fill(); g.stroke(); g.restore();
  if (big) {
    g.fillStyle = '#ffe9bd'; g.font = 'italic 18px Georgia'; g.textAlign = 'center';
    g.fillText('✦ lit beacons glow gold · ✉ follow the golden route · the island remembers every road you walk ✦', size / 2, size - 14);
    g.font = 'bold 26px Georgia'; g.fillText('N ↑', size - 44, 40);
  }
}

export function drawCompass(canvas, heading, targetBearing) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);
  const dirs = [[0, 'N'], [Math.PI / 4, 'NE'], [Math.PI / 2, 'E'], [3 * Math.PI / 4, 'SE'],
                [Math.PI, 'S'], [-3 * Math.PI / 4, 'SW'], [-Math.PI / 2, 'W'], [-Math.PI / 4, 'NW']];
  const pxPerRad = W / 2.4;
  g.textAlign = 'center';
  for (const [ang, label] of dirs) {
    let d = ang - heading;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 1.25) continue;
    const x = W / 2 + d * pxPerRad;
    g.fillStyle = label === 'N' ? '#ffd98c' : '#e8f2ff';
    g.font = `bold ${label.length === 1 ? 30 : 22}px Georgia`;
    g.fillText(label, x, 40);
  }
  if (targetBearing !== null) {
    let d = targetBearing - heading;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const x = W / 2 + Math.max(-1.18, Math.min(1.18, d)) * pxPerRad;
    g.fillStyle = '#ffd98c'; g.font = '30px Georgia';
    g.fillText('✉', x, 40);
  }
  g.fillStyle = '#ffd98c';
  g.beginPath(); g.moveTo(W / 2 - 8, 4); g.lineTo(W / 2 + 8, 4); g.lineTo(W / 2, 16); g.fill();
}

let toastTimer = 0;
export function toast(text, ms = 3400) {
  const el = $('toast'); el.textContent = text; el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.style.display = 'none', ms);
}
export function showDialogue(who, line) {
  const el = $('dialogue');
  el.querySelector('.who').textContent = who;
  el.querySelector('.line').textContent = line;
  el.style.display = 'block';
}
export function hideDialogue() { $('dialogue').style.display = 'none'; }
export function showPrompt(html) {
  const el = $('prompt');
  if (!html) { el.style.display = 'none'; return; }
  el.innerHTML = html; el.style.display = 'block';
}
export function setObjective(html, beacons, shards, clock) {
  $('objective').innerHTML = html;
  $('beacons').textContent = `✦ Beacons lit ${beacons}/6`;
  $('shards').textContent = `★ Star shards ${shards}/12`;
  $('clock').textContent = clock;
}
