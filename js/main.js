// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich life sim: bootstrap, renderer, payday effects, loop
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
  scene.setFamily(!!s.partner, s.kids.length, !!s.pet);
  scene.setAge(game.age);
};

// ── payday: coins fly out of the character ──
let started = false;
game.onPayday = net => {
  ui.payday(net);
  if (net > 0) { scene.burst(4 + Math.min(10, Math.floor(Math.log10(net + 1)))); audio.play('coin'); }
  else audio.play('error');
};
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
  if (!load) ui.modal('🏚️ Ek Anath ki Kahani', `<p>Aap <b>${game.s.name}</b> ho — 14 saal ke. Na maa ka pata, na baap ka. <b>Shanti Anathalay</b> me bade hue, aur aaj wahan se nikal ke shehar ke footpath pe ho.</p>
      <p>Jeb me sirf <b class="gold">₹200</b>. Na koi parivaar, na sahara — bas aap aur aapke sapne.</p>
      <p>📅 Har mahine kamai aati hai aur kharche katte hain. Umar badhti rehti hai. 18 ke baad license, business, bank, shares sab khulega.</p>
      <p>🎯 Target: <b class="gold">₹100 Crore (1 Arab)</b>. Aur jab ameer bano, to anathalay ko mat bhoolna. 🙏</p><p class="muted">Tip: Shopping tab se ₹200 ki Kabaad ki Bori lo aur Kabadiwala bano.</p>`, [['Chalo, zindagi badalte hain! 💪']]);
  else if (Math.abs(offline) > 1) { ui.modal('📅 Wapas aagaye!', `<p>Aapke jaane ke baad zindagi chalti rahi (max 6 mahine).</p><p class="center" style="font-size:28px"><b class="${offline >= 0 ? 'gold' : 'bad'}">${offline >= 0 ? '+' : ''}${fmt(offline)}</b></p>`, [['Theek hai 👍']]); audio.play('cash'); }
  if (load && game.s.dead) setTimeout(() => ui.showDeath(), 300);
  game.save();
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (started) { game.step(dt); ui.update(dt); }
  scene.update(dt, 0.42, W, H); // fixed sunny day — no day/night cycle
  if (composer) composer.render(); else renderer.render(scene.scene, scene.camera);
}

addEventListener('visibilitychange', () => { if (document.hidden && started) game.save(); });
addEventListener('pagehide', () => { if (started) game.save(); });
