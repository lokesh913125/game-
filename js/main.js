// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich: bootstrap, renderer, tap input, loop
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { Diorama } from './scene.js';
import { Game, fmt } from './game.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';

const $ = s => document.querySelector(s);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const audio = new Audio();
const game = new Game(); game.audio = audio;
const scene = new Diorama(renderer);
const ui = new UI(game); game.ui = ui;

let composer = null, W = 1, H = 1, P = { pr: 1 };
function size() {
  const r = canvas.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  renderer.setSize(W, H, false); composer?.setSize(W, H);
}
function applyQuality(q) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  P = {
    low: { pr: Math.min(dpr, 1) * (isTouch ? 0.8 : 1), shadow: 0, bloom: false },
    medium: { pr: Math.min(dpr, 1.5), shadow: 1024, bloom: false },
    high: { pr: Math.min(dpr, 1.75), shadow: 2048, bloom: true },
    ultra: { pr: dpr, shadow: 4096, bloom: true },
  }[q] || { pr: 1, shadow: 1024, bloom: false };
  renderer.setPixelRatio(P.pr);
  const was = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = P.shadow > 0; scene.sun.castShadow = P.shadow > 0;
  if (P.shadow) { scene.sun.shadow.mapSize.set(P.shadow, P.shadow); scene.sun.shadow.map?.dispose(); scene.sun.shadow.map = null; }
  if (was !== renderer.shadowMap.enabled) scene.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true)); });
  if (P.bloom) {
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: q === 'ultra' ? 4 : 2 });
    composer = new THREE.EffectComposer(renderer, rt); composer.setPixelRatio(P.pr);
    composer.addPass(new THREE.RenderPass(scene.scene, scene.camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.5, 1.0));
    composer.addPass(new THREE.OutputPass());
  } else composer = null;
  size();
}
ui.onQuality = applyQuality;
addEventListener('resize', () => setTimeout(size, 50));

game.onLook = () => {
  const s = game.s;
  scene.setHome(game.home().id);
  scene.setVehicle(game.bestVehicle()?.id || null);
  scene.setOutfit(s.items, s.job);
  scene.setYacht(s.items.includes('yacht'));
};

// ── tapping the 3D scene ──
let started = false;
canvas.addEventListener('pointerdown', e => {
  if (!started) return;
  audio.init();
  const v = game.tap(); if (!v) return;
  ui.pop(e.clientX, e.clientY, '+' + fmt(v));
  scene.burst(2 + Math.min(4, Math.floor(Math.log10(v + 1))));
  audio.play('coin');
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ── menu ──
const hasSave = Game.hasSave();
const defQ = isTouch ? 'medium' : 'high';
$('#sel-q').value = defQ;
setTimeout(() => {
  applyQuality(defQ);
  game.onLook();
  $('#loading').classList.add('hidden');
  $('#menu-buttons').classList.remove('hidden');
  if (!hasSave) $('#btn-continue').classList.add('hidden');
  requestAnimationFrame(loop);
}, 50);

$('#sel-q').onchange = e => applyQuality(e.target.value);
$('#btn-continue').onclick = () => start(true);
let newArmed = false;
$('#btn-new').onclick = () => {
  if (hasSave && !newArmed) { newArmed = true; $('#btn-new').textContent = '⚠ DOBARA TAP KARO — PURANA SAVE DELETE HOGA'; return; }
  Game.wipe(); start(false);
};

function start(load) {
  audio.init();
  const offline = load ? game.load() : 0;
  if (!load || !game.s.settings.quality) game.s.settings.quality = $('#sel-q').value;
  applyQuality(game.s.settings.quality);
  audio.setSfx(game.s.settings.sound); audio.setMusic(game.s.settings.music);
  game.onLook();
  started = true;
  $('#menu').classList.add('hidden'); $('#hud').classList.remove('hidden'); $('#sheet').classList.remove('hidden');
  size(); ui.render(true);
  if (!load) ui.modal('🥺 Footpath se shuruat…', `<p>Shehar ke footpath pe aankh khuli. Jeb me sirf <b class="gold">₹20</b> aur aankhon me bade sapne.</p>
      <p>👆 <b>Upar 3D scene pe tap karo</b> — har tap paisa deta hai.<br>💼 Kaam badlo, 🏪 business kharido, 🏠 ghar aur 🚗 gaadi lo.</p>
      <p>🎯 Target: <b class="gold">₹1 Arab</b> — Arabpati bano!</p>`, [['Chalo shuru karein! 💪']]);
  else if (offline > 1) { ui.modal('💤 Wapas aagaye!', `<p>Aapke jaane ke baad bhi kamai chalti rahi.</p><p class="center" style="font-size:28px"><b class="gold">+${fmt(offline)}</b></p>`, [['Paisa lo 💰']]); audio.play('cash'); }
  game.save();
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (started) { game.step(dt); ui.update(dt); }
  const sleeping = started && game.s.sleep > 0;
  scene.setSleeping(sleeping);
  scene.update(dt, sleeping ? 0.95 : game.dayFrac, W, H);
  if (composer) composer.render(); else renderer.render(scene.scene, scene.camera);
}

addEventListener('visibilitychange', () => { if (document.hidden && started) game.save(); });
addEventListener('pagehide', () => { if (started) game.save(); });
