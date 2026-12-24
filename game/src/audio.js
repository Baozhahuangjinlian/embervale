// audio.js — a tiny WebAudio soundscape: wind, gulls, a plucked-string road
// tune, chimes for shards and a deep bell when a beacon lights. No files.
let ctx = null, master = null, started = false;
export function startAudio() {
  if (started) return; started = true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // Wind: filtered noise, breathing slowly.
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const windGain = ctx.createGain(); windGain.gain.value = 0.045;
    noise.connect(filt).connect(windGain).connect(master); noise.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(windGain.gain); lfo.start();
    roadTune();
  } catch (e) { /* silent island is fine */ }
}
function pluck(freq, when, dur = 1.6, vol = 0.14) {
  if (!ctx) return;
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g).connect(master); o.start(when); o.stop(when + dur);
}
// A wandering pentatonic tune that never quite repeats.
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
let noteIdx = 3;
function roadTune() {
  if (!ctx) return;
  noteIdx = Math.max(0, Math.min(SCALE.length - 1, noteIdx + [ -2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
  pluck(SCALE[noteIdx], ctx.currentTime + 0.05, 2.2, 0.07);
  if (Math.random() < 0.3) pluck(SCALE[noteIdx] / 2, ctx.currentTime + 0.05, 3, 0.05);
  setTimeout(roadTune, 1400 + Math.random() * 2200);
}
export function chime() { if (ctx) { pluck(1318.5, ctx.currentTime, 1.4, 0.16); pluck(1760, ctx.currentTime + 0.12, 1.8, 0.13); } }
export function bell() {
  if (!ctx) return;
  for (const [f, v] of [[196, 0.22], [294, 0.12], [392, 0.08], [587, 0.05]])
    pluck(f, ctx.currentTime, 4.5, v);
  setTimeout(() => chime(), 500);
}
export function splash() { if (ctx) pluck(220 + Math.random() * 80, ctx.currentTime, 0.35, 0.05); }
