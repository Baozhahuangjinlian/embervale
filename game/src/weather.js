// weather.js — Embervale's sky has moods: clear mornings, gathering cloud,
// rain showers that drum the harbour roofs, and the rainbow that follows
// over Gull Coast. Weather changes what the island looks like, how far you
// can see, and what the keepers say — the road is remembered in all of it.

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

export const WEATHERS = ['clear', 'cloudy', 'rain', 'rainbow'];

export function buildWeather(scene) {
  // Rain: a cylinder of falling streaks that follows the hero.
  const N = 1600;
  const pos = new Float32Array(N * 3);
  const drops = [];
  for (let i = 0; i < N; i++) {
    drops.push({ x: (Math.random() - 0.5) * 150, y: Math.random() * 70, z: (Math.random() - 0.5) * 150, v: 46 + Math.random() * 22 });
    pos.set([drops[i].x, drops[i].y, drops[i].z], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xbfe0f2, size: 0.8, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false,
  }));
  rain.frustumCulled = false;
  scene.add(rain);

  // Rainbow: three nested arcs, additive, hung over the coast after rain.
  const rainbow = new THREE.Group();
  const bands = [0xff6a5e, 0xffc94d, 0x7ac98a, 0x5e9aff];
  bands.forEach((color, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(300 - i * 9, 4.6, 8, 48, Math.PI),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    rainbow.add(arc);
  });
  rainbow.position.set(60, -6, 330);
  scene.add(rainbow);

  return {
    rain, drops, rainbow,
    kind: 'clear', timer: 95, intensity: 0, // 0 clear … 1 full shower
  };
}

const NEXT = { clear: 'cloudy', cloudy: 'rain', rain: 'rainbow', rainbow: 'clear' };
const HOLD = { clear: 110, cloudy: 55, rain: 70, rainbow: 65 };

export function updateWeather(weather, dt, elapsed, player, toast) {
  weather.timer -= dt;
  if (weather.timer <= 0) {
    weather.kind = NEXT[weather.kind];
    weather.timer = HOLD[weather.kind] * (0.75 + Math.random() * 0.6);
    if (toast) {
      if (weather.kind === 'rain') toast('🌧 A shower rolls in off Gull Coast — lanterns up, courier', 3600);
      if (weather.kind === 'rainbow') toast('🌈 The rain breaks: a rainbow over the harbour beacons', 4200);
      if (weather.kind === 'clear') toast('☀️ The island dries gold again', 3000);
    }
  }
  const target = weather.kind === 'rain' ? 1 : weather.kind === 'cloudy' ? 0.25 : 0;
  weather.intensity += (target - weather.intensity) * Math.min(1, dt * 0.55);
  weather.rain.material.opacity = weather.intensity * 0.75;
  weather.rain.visible = weather.intensity > 0.02;
  if (weather.rain.visible) {
    const pos = weather.rain.geometry.attributes.position;
    weather.drops.forEach((d, i) => {
      d.y -= d.v * dt; d.x += dt * 7; // wind off the sea
      if (d.y < 0) { d.y = 62 + Math.random() * 10; d.x = (Math.random() - 0.5) * 150; d.z = (Math.random() - 0.5) * 150; }
      pos.setXYZ(i, player.x + d.x, player.y + d.y, player.z + d.z);
    });
    pos.needsUpdate = true;
  }
  const bowTarget = weather.kind === 'rainbow' ? 0.34 : 0;
  for (const arc of weather.rainbow.children) {
    arc.material.opacity += (bowTarget - arc.material.opacity) * Math.min(1, dt * 0.8);
  }
  weather.rainbow.visible = weather.rainbow.children[0].material.opacity > 0.01;
  return weather.intensity; // main.js dims sun/fog by this
}

// Stage a shower or a rainbow for a screenshot, instantly at full strength.
export function stageWeather(weather, kind) {
  weather.kind = kind;
  weather.timer = 999;
  weather.intensity = kind === 'rain' ? 1 : 0;
  weather.rain.material.opacity = kind === 'rain' ? 0.75 : 0;
  weather.rain.visible = kind === 'rain';
  for (const arc of weather.rainbow.children) arc.material.opacity = kind === 'rainbow' ? 0.34 : 0;
  weather.rainbow.visible = kind === 'rainbow';
}
