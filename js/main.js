// ───────────────────────────────────────────────────────────
//  RISE UP 3D — bootstrap, renderer, input, camera, game loop
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { World, blockC } from './world.js';
import { Game } from './game.js';
import { Player } from './player.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { TIPS } from './data.js';

const $ = s => document.querySelector(s);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

// ── renderer ──
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 4000);
camera.position.set(0, 30, -30);

let composer = null, bloom = null, quality = 'high';
function applyQuality(q) {
  quality = q;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const P = {
    low: { pr: Math.min(dpr, 1) * (isTouch ? 0.8 : 1), shadow: 0, bloom: false },
    medium: { pr: Math.min(dpr, 1.25), shadow: 1024, bloom: false },
    high: { pr: Math.min(dpr, 1.6), shadow: 2048, bloom: true },
    ultra: { pr: dpr, shadow: 4096, bloom: true },
  }[q];
  renderer.setPixelRatio(P.pr);
  const wasOn = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = P.shadow > 0;
  if (world?.sun) {
    world.sun.castShadow = P.shadow > 0;
    if (P.shadow) { world.sun.shadow.mapSize.set(P.shadow, P.shadow); world.sun.shadow.map?.dispose(); world.sun.shadow.map = null; }
  }
  if (wasOn !== renderer.shadowMap.enabled) scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true)); });
  if (P.bloom) {
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: q === 'ultra' ? 4 : 2 });
    composer = new THREE.EffectComposer(renderer, rt);
    composer.setPixelRatio(P.pr);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.6, 0.82);
    composer.addPass(bloom);
    composer.addPass(new THREE.OutputPass());
    composer.setSize(innerWidth, innerHeight);
  } else { composer = null; bloom = null; }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
});

// ── build everything ──
let world, game, player, ui;
const audio = new Audio();

function build() {
  world = new World(scene, renderer);
  world.build();
  game = new Game(world, scene);
  game.audio = audio;
  player = new Player(scene, world, game);
  ui = new UI(game, world, player);
  game.ui = ui;
  game.onOutfit = () => player.setOutfit(game.s);
  game.onVehicleSold = id => player.onVehicleSold(id);
  game.inVehicle = () => player.driving;
  game.onRespawn = where => {
    const id = where === 'hospital' ? 'hospital' : game.s.home;
    const m = world.markers.find(k => k.id === id);
    if (m) player.teleport(m.x, m.z + 2);
  };
  ui.onQuality = q => applyQuality(q);
  ui.onRespawn = w => game.onRespawn(w);
  player.onBump = () => { shake = 0.35; };
  window.__rise = { game, player, world, ui, cam: () => cam };
}

// ── start menu ──
const hasSave = Game.hasSave();
setTimeout(() => {
  build();
  const defQ = isTouch ? 'medium' : 'high';
  $('#sel-q').value = defQ;
  applyQuality(defQ);
  // warm-up render behind the menu
  world.update(0.016, 17 * 60, new THREE.Vector3(), camera, 0);
  camera.position.set(-120, 70, -260); camera.lookAt(0, 20, 0);
  renderer.render(scene, camera);
  $('#loading').classList.add('hidden');
  $('#menu-buttons').classList.remove('hidden');
  if (!hasSave) $('#btn-continue').classList.add('hidden');
  menuSpin = true;
  requestAnimationFrame(loop);
}, 60);

$('#sel-q').onchange = e => applyQuality(e.target.value);
$('#btn-continue').onclick = () => start(true);
let newArmed = false;
$('#btn-new').onclick = () => {
  if (hasSave && !newArmed) { newArmed = true; $('#btn-new').textContent = '⚠ TAP AGAIN — OLD SAVE WILL BE DELETED'; return; }
  Game.wipe(); start(false);
};

let started = false, menuSpin = false;
function start(load) {
  audio.init();
  if (load) game.load();
  game.s.settings.quality = $('#sel-q').value;
  applyQuality(game.s.settings.quality);
  audio.setSfx(game.s.settings.sound); audio.setMusic(game.s.settings.music);
  game.initCollectibles();
  if (game.s.items.includes('yacht')) world.addYacht();
  game.updatePropertyLabels();
  player.setOutfit(game.s);
  if (load && game.s.pos) {
    player.pos.set(game.s.pos.x, 0, game.s.pos.z);
    player.pos.y = world.groundAt(player.pos.x, player.pos.z, game.s.pos.y ?? 0);
    cam.yaw = game.s.yaw || 0;
  } else {
    const m = world.markers.find(k => k.id === 'footpath');
    player.pos.set(m.x, 0.12, m.z + 1.5);
    cam.yaw = 0;
  }
  menuSpin = false; started = true;
  $('#menu').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  if (!load) {
    ui.modal('🥺 Footpath se shuruat…', `<p>You wake up on a city footpath with just <b class="gold">₹50</b> in your pocket and big dreams.</p>
      <p>Your goal: become an <b class="gold">Arabpati</b> — ₹100 Crore net worth! 👑</p>
      <ol><li>🛕 <b>Temple</b> gives free food once a day.</li><li>💼 <b>Job Center</b> — take the ♻️ Kabadiwala job and press <kbd>J</kbd>.</li><li>💵 Pick up loose cash and 🏅 golden coins around the city.</li><li>📱 Press <kbd>P</kbd> for your phone (map, help, settings).</li></ol>
      <p class="muted">Follow the icons on the minimap. Good luck, bhai!</p>`);
    game.waypoint = (() => { const m = world.markers.find(k => k.id === 'temple'); return new THREE.Vector3(m.x, 0, m.z); })();
  } else ui.toast('💾 Welcome back! ' + TIPS[(Math.random() * TIPS.length) | 0], 'gold', 6000);
  ui.refresh();
  addEventListener('beforeunload', () => { if (!game.noSave) { saveRuntime(); game.save(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !game.noSave) { saveRuntime(); game.save(); } });
}
function saveRuntime() { game.s.pos = { x: player.pos.x, y: player.pos.y, z: player.pos.z }; game.s.yaw = cam.yaw; }

// ── input ──
const keys = new Set();
const inp = { x: 0, y: 0, sprint: false, jump: false, up: false, down: false };
const touchState = { joyId: null, jx: 0, jy: 0, ox: 0, oy: 0, lookId: null, lx: 0, ly: 0, sprint: false, jump: false, up: false, down: false };
const cam = { yaw: 0, pitch: 0.32, dist: 7.5, lastLook: 0 };
let dragging = false, lastX = 0, lastY = 0, shake = 0;

addEventListener('keydown', e => {
  if (!started) return;
  const k = e.key.toLowerCase();
  if (k === 'tab') e.preventDefault();
  if (k === 'escape') { ui.close(); return; }
  if (k === 'p' || k === 'tab') { ui.open && ui.phoneApp ? ui.close() : ui.openPhone(); return; }
  if (k === 'm') { ui.open ? ui.close() : ui.openPhone('map'); return; }
  if (ui.open || game.busy) return;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  keys.add(k === ' ' ? 'space' : k);
  if (e.repeat) return;
  if (k === 'e' || k === 'enter') interact();
  if (k === 'v' || k === 'f') player.toggleVehicle(game.s.selVeh);
  if (k === 'j') game.startMission(player);
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k === ' ' ? 'space' : k); });
addEventListener('blur', () => keys.clear());

canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!dragging || e.pointerType === 'touch') return;
  look(e.clientX - lastX, e.clientY - lastY); lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('wheel', e => { cam.dist = THREE.MathUtils.clamp(cam.dist + e.deltaY * 0.01, 3, 40); }, { passive: true });
canvas.addEventListener('contextmenu', e => e.preventDefault());
function look(dx, dy) {
  cam.yaw -= dx * 0.0055; cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.004, -0.15, 1.35);
  cam.lastLook = performance.now();
}

// touch: joystick on left half, look on right half
const joy = $('#joy'), knob = $('#joy-knob');
canvas.addEventListener('touchstart', e => {
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * 0.45 && touchState.joyId === null) {
      touchState.joyId = t.identifier; touchState.ox = t.clientX; touchState.oy = t.clientY;
      joy.style.left = (t.clientX - 65) + 'px'; joy.style.top = (t.clientY - 65) + 'px'; joy.style.bottom = 'auto';
    } else if (touchState.lookId === null) { touchState.lookId = t.identifier; touchState.lx = t.clientX; touchState.ly = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) {
      let dx = t.clientX - touchState.ox, dy = t.clientY - touchState.oy; const d = Math.hypot(dx, dy), R = 55;
      if (d > R) { dx *= R / d; dy *= R / d; }
      touchState.jx = dx / R; touchState.jy = -dy / R;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === touchState.lookId) {
      look((t.clientX - touchState.lx) * 1.3, (t.clientY - touchState.ly) * 1.3); touchState.lx = t.clientX; touchState.ly = t.clientY;
    }
  }
  e.preventDefault();
}, { passive: false });
const endTouch = e => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchState.joyId) { touchState.joyId = null; touchState.jx = touchState.jy = 0; knob.style.transform = ''; joy.style.left = ''; joy.style.top = ''; joy.style.bottom = ''; }
    if (t.identifier === touchState.lookId) touchState.lookId = null;
  }
};
canvas.addEventListener('touchend', endTouch); canvas.addEventListener('touchcancel', endTouch);
const hold = (id, key) => {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); touchState[key] = true; el.classList.add('on'); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, () => { touchState[key] = false; el.classList.remove('on'); });
};
hold('#t-jump', 'jump'); hold('#t-sprint', 'sprint'); hold('#t-up', 'up'); hold('#t-down', 'down');
const tap = (id, fn) => $(id).addEventListener('click', e => { e.preventDefault(); if (started && !game.busy) { audio.play('click'); fn(); } });
tap('#t-act', () => !ui.open && interact());
tap('#b-veh', () => player.toggleVehicle(game.s.selVeh));
tap('#b-task', () => game.startMission(player));
tap('#b-phone', () => ui.open ? ui.close() : ui.openPhone());
tap('#b-map', () => ui.open ? ui.close() : ui.openPhone('map'));

function readInput() {
  const k = n => keys.has(n);
  inp.x = (k('d') || k('arrowright') ? 1 : 0) - (k('a') || k('arrowleft') ? 1 : 0) + touchState.jx;
  inp.y = (k('w') || k('arrowup') ? 1 : 0) - (k('s') || k('arrowdown') ? 1 : 0) + touchState.jy;
  inp.sprint = k('shift') || touchState.sprint;
  inp.jump = k('space') || touchState.jump;
  inp.up = k('space') || touchState.up;
  inp.down = k('c') || k('control') || k('q') || touchState.down;
  if (ui.open || game.busy) { inp.x = inp.y = 0; inp.jump = inp.up = inp.down = false; }
}

// ── interaction ──
let nearMarker = null;
function findMarker() {
  if (player.pos.y > 3 && !(player.driving && player.veh.def.kind === 'heli' && player.pos.y < 4)) return null;
  let best = null, bd = 5.5;
  for (const m of world.markers) { const d = Math.hypot(m.x - player.pos.x, m.z - player.pos.z); if (d < bd) { bd = d; best = m; } }
  return best;
}
function interact() {
  if (!nearMarker) {
    if (player.parked && player.parked.mdl.group.position.distanceTo(player.pos) < 7) return player.toggleVehicle(player.parked.id);
    return;
  }
  if (player.driving && Math.abs(player.speed) > 4) return ui.toast('🛑 Stop first!');
  ui.openLoc(nearMarker);
}

// ── GPS beacon + direction arrow ──
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 300, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
beacon.position.y = 150; scene.add(beacon);
const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 12).rotateX(Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00a0c0, emissiveIntensity: 0.5 }));
scene.add(arrow);

// ── camera ──
const tmpV = new THREE.Vector3(), camTarget = new THREE.Vector3();
function updateCamera(dt) {
  const kind = player.vehicleKind();
  const baseDist = { foot: 0, bike: 2.5, car: 5, heli: 12 }[kind];
  const tH = { foot: 1.6, bike: 1.9, car: 2.0, heli: 3 }[kind];
  // auto-align behind vehicles
  if (player.driving && performance.now() - cam.lastLook > 1400 && Math.abs(player.speed) > 2) {
    let target = player.heading + (player.speed < -0.5 ? Math.PI : 0);
    let d = target - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    cam.yaw += d * Math.min(1, dt * 2.2);
  }
  const dist = cam.dist + baseDist;
  camTarget.lerp(tmpV.set(player.pos.x, player.pos.y + tH, player.pos.z), 1 - Math.exp(-dt * 14));
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const want = new THREE.Vector3(camTarget.x - Math.sin(cam.yaw) * cp * dist, camTarget.y + sp * dist, camTarget.z - Math.cos(cam.yaw) * cp * dist);
  // keep the camera out of buildings
  const steps = 14; let free = camTarget.clone();
  for (let i = 1; i <= steps; i++) {
    const p = camTarget.clone().lerp(want, i / steps);
    let blocked = false;
    for (const b of world.query(p.x, p.z, 0.4)) if (p.x > b.minX - 0.3 && p.x < b.maxX + 0.3 && p.z > b.minZ - 0.3 && p.z < b.maxZ + 0.3 && p.y < b.h + 0.3) { blocked = true; break; }
    if (blocked) break; free = p;
  }
  free.y = Math.max(free.y, world.groundAt(free.x, free.z, free.y) + 0.4);
  camera.position.copy(free);
  if (shake > 0) { shake -= dt; camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; }
  camera.lookAt(camTarget);
  const fovT = 60 + (player.driving ? Math.min(14, Math.abs(player.speed) * 0.22) : 0);
  camera.fov += (fovT - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
}

// ── loop ──
let last = performance.now(), progTimer = 0, fpsAcc = 0, fpsN = 0, autoQ = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;

  if (menuSpin) {
    const t = now * 0.00005;
    camera.position.set(Math.cos(t) * 300, 90, Math.sin(t) * 300); camera.lookAt(0, 25, 0);
    world.update(dt, 18.2 * 60, new THREE.Vector3(0, 0, 0), camera, 0);
    composer ? composer.render() : renderer.render(scene, camera);
    return;
  }
  if (!started) return;

  readInput();
  if (!game.busy) player.update(dt, inp, cam.yaw);
  game.update(dt, player);
  updateCamera(dt);
  world.update(dt, game.minutes, player.pos, camera, game.s.rain ? 1 : 0);
  audio.setRain(world.rainAmt);
  if (!player.driving) audio.setEngine(null, 0);

  // distance-cull crowd & traffic for performance
  for (const p of world.peds.list) p.h.group.visible = p.pos.distanceToSquared(player.pos) < 140 * 140;
  for (const c of world.traffic.cars) c.mdl.group.visible = c.pos.distanceToSquared(player.pos) < 260 * 260;

  // interaction prompt
  nearMarker = findMarker();
  if (ui.open || game.busy) ui.setPrompt(null);
  else if (nearMarker) ui.setPrompt(`<kbd>${isTouch ? 'E' : 'E'}</kbd> ${nearMarker.id === game.s.home ? '🏠 Home' : nearMarker.icon + ' ' + nearMarker.name}`);
  else if (!player.driving && player.parked && player.parked.mdl.group.position.distanceTo(player.pos) < 7) ui.setPrompt(`<kbd>V</kbd> Get in ${player.parked.def.icon} ${player.parked.def.name}`);
  else ui.setPrompt(null);

  // GPS beacon / arrow
  const tgt = game.missionTarget() || game.waypoint;
  if (game.waypoint && !game.missionTarget() && Math.hypot(game.waypoint.x - player.pos.x, game.waypoint.z - player.pos.z) < 8) { game.waypoint = null; ui.toast('📍 You have arrived!'); }
  if (tgt) {
    beacon.visible = true; beacon.position.x = tgt.x; beacon.position.z = tgt.z;
    beacon.material.color.set(game.missionTarget() ? 0xff3d71 : 0x00e5ff);
    const d = Math.hypot(tgt.x - player.pos.x, tgt.z - player.pos.z);
    arrow.visible = d > 10;
    arrow.position.set(player.pos.x, player.pos.y + (player.driving ? 4.2 : 2.7) + Math.sin(now * 0.005) * 0.15, player.pos.z);
    arrow.rotation.y = Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z);
    arrow.material.color.copy(beacon.material.color); arrow.material.emissive.copy(beacon.material.color).multiplyScalar(0.35);
  } else { beacon.visible = false; arrow.visible = false; }

  ui.update(dt);
  progTimer += dt; if (progTimer > 2) { progTimer = 0; game.checkProgress(); saveRuntime(); }

  if (bloom) bloom.strength = 0.35 + world.night * 0.55;
  composer ? composer.render() : renderer.render(scene, camera);

  // adaptive quality: drop a level if the device struggles for a while
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 4) {
    const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (fps < 24 && quality !== 'low' && autoQ < 3) {
      autoQ++; const order = ['low', 'medium', 'high', 'ultra'];
      const q = order[Math.max(0, order.indexOf(quality) - 1)]; applyQuality(q); game.s.settings.quality = q;
      ui.toast(`⚙️ Graphics lowered to ${q.toUpperCase()} for smoother play.`);
    }
  }
}
