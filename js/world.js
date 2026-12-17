// ───────────────────────────────────────────────────────────
//  World: procedural city, sky, day/night, weather, traffic, people
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { makeCar, makeRickshaw, makeBus, makeHuman, animateHuman, HEAD_MAT, TAIL_MAT, mat } from './models.js';

export const N = 8, ROAD = 14, CELL = 60, BLOCK = CELL - ROAD, HALF = N * CELL / 2;
export const IX = HALF + 150, IR = 45; // island centre / radius
export const roadLine = k => -HALF + k * CELL;
export const blockC = i => -HALF + i * CELL + CELL / 2;

export function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export const LOCS = [
  { id: 'scrapyard', i: 0, j: 1, name: 'Scrap Yard', icon: '♻️', color: '#9ca3af' },
  { id: 'temple', i: 1, j: 6, name: 'Temple · Free Langar', icon: '🛕', color: '#fb923c' },
  { id: 'dhaba', i: 1, j: 4, name: 'Sharma Dhaba', icon: '🍛', color: '#f59e0b' },
  { id: 'jobs', i: 2, j: 3, name: 'Job Center', icon: '💼', color: '#60a5fa' },
  { id: 'college', i: 2, j: 1, name: 'City College', icon: '🎓', color: '#a78bfa' },
  { id: 'hospital', i: 2, j: 6, name: 'City Hospital', icon: '🏥', color: '#f87171' },
  { id: 'bank', i: 3, j: 3, name: 'National Bank', icon: '🏦', color: '#34d399' },
  { id: 'restaurant', i: 3, j: 4, name: 'The Grand Restaurant', icon: '🍽️', color: '#f472b6' },
  { id: 'realestate', i: 3, j: 2, name: 'Real Estate Office', icon: '🏘️', color: '#2dd4bf' },
  { id: 'stocks', i: 4, j: 3, name: 'Stock Exchange', icon: '📈', color: '#22c55e' },
  { id: 'office', i: 4, j: 4, name: 'Office Tower · Work', icon: '🏢', color: '#38bdf8' },
  { id: 'bizhub', i: 4, j: 5, name: 'Business Hub', icon: '🤝', color: '#facc15' },
  { id: 'showroom', i: 5, j: 3, name: 'Auto Showroom', icon: '🚘', color: '#f97316' },
  { id: 'mall', i: 5, j: 4, name: 'Phoenix Mall', icon: '🛍️', color: '#e879f9' },
  { id: 'gym', i: 5, j: 5, name: 'Iron Gym', icon: '🏋️', color: '#ef4444' },
  { id: 'casino', i: 6, j: 4, name: 'Lucky Casino', icon: '🎰', color: '#c084fc' },
];
export const PROP_LOCS = {
  footpath: { i: 0, j: 7 }, shack: { i: 0, j: 5 }, room: { i: 1, j: 7 }, flat: { i: 3, j: 6 },
  villa: { i: 7, j: 5 }, penthouse: { i: 4, j: 1 }, mansion: { i: 7, j: 2 }, island: null,
};
const PARKS = new Set(['1,2', '2,5', '5,6', '6,1']);
const SPECIAL = new Map();
LOCS.forEach(l => SPECIAL.set(l.i + ',' + l.j, { kind: 'loc', ...l }));
Object.entries(PROP_LOCS).forEach(([id, p]) => p && SPECIAL.set(p.i + ',' + p.j, { kind: 'prop', id, ...p }));

export function district(i, j) {
  if (PARKS.has(i + ',' + j)) return 'park';
  if (i === 0) return j >= 4 ? 'slum' : 'industrial';
  if (i === N - 1) return 'rich';
  const dc = Math.max(Math.abs(i - 3.5), Math.abs(j - 3.5));
  if (dc <= 1) return 'downtown';
  if (dc <= 2) return 'commercial';
  return 'residential';
}

// ───────────── texture helpers ─────────────
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function noise(ctx, w, h, amt, alpha = 0.08) {
  for (let k = 0; k < amt; k++) {
    ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

const FACADES = {
  glassA: { wall: '#22303d', win: ['#5f8fb5', '#86b4d8', '#4b7499', '#9cc6e6'], ww: 0.94, wh: 0.9, lit: 0.45, metal: 0.7, rough: 0.12, tile: [3, 3.6] },
  glassB: { wall: '#1f2a2a', win: ['#3f8b8b', '#6bb3b0', '#2f6f73'], ww: 0.94, wh: 0.84, lit: 0.4, metal: 0.7, rough: 0.12, tile: [3, 3.6] },
  office: { wall: '#9aa3ad', win: ['#2d3e50', '#34495e', '#41566b'], ww: 0.7, wh: 0.55, lit: 0.4, metal: 0.2, rough: 0.5, tile: [3, 3.5] },
  brick: { wall: '#8c3b2a', win: ['#2b3440', '#38424f'], ww: 0.5, wh: 0.55, lit: 0.35, metal: 0, rough: 0.9, tile: [3, 3.2], brick: true },
  aptA: { wall: '#e9d8a6', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2], ac: true },
  aptB: { wall: '#f4acb7', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2], ac: true },
  aptC: { wall: '#a8dadc', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2], ac: true },
  aptD: { wall: '#f6bd60', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2], ac: true },
  modern: { wall: '#f1f1ee', win: ['#1d2731', '#24313d'], ww: 0.8, wh: 0.7, lit: 0.55, metal: 0.1, rough: 0.4, tile: [3.5, 3.6] },
  shackA: { wall: '#4f7cac', tin: true, rough: 0.7, metal: 0.4, tile: [4, 3] },
  shackB: { wall: '#c05746', tin: true, rough: 0.7, metal: 0.4, tile: [4, 3] },
  shackC: { wall: '#7c9a5c', tin: true, rough: 0.7, metal: 0.4, tile: [4, 3] },
  shackD: { wall: '#b08968', tin: true, rough: 0.7, metal: 0.4, tile: [4, 3] },
  warehouse: { wall: '#8d99ae', tin: true, rough: 0.6, metal: 0.5, tile: [6, 6] },
  white: { wall: '#f8f9fa', win: ['#27313b'], ww: 0.55, wh: 0.6, lit: 0.5, metal: 0, rough: 0.6, tile: [3, 3.5] },
};

function makeFacade(f) {
  const S = 256, C = 32;
  const map = canvasTex(S, S, (ctx) => {
    ctx.fillStyle = f.wall; ctx.fillRect(0, 0, S, S);
    if (f.tin) {
      for (let x = 0; x < S; x += 8) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, 0, 3, S); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x + 4, 0, 2, S); }
      for (let k = 0; k < 40; k++) { ctx.fillStyle = `rgba(120,60,20,${Math.random() * 0.25})`; ctx.fillRect(Math.random() * S, Math.random() * S, 6 + Math.random() * 30, 4 + Math.random() * 20); }
      noise(ctx, S, S, 2000);
      return;
    }
    if (f.brick) {
      for (let y = 0; y < S; y += 6) for (let x = (y / 6) % 2 ? -6 : 0; x < S; x += 12) {
        ctx.fillStyle = `hsl(${8 + Math.random() * 8},${45 + Math.random() * 15}%,${28 + Math.random() * 10}%)`; ctx.fillRect(x + 1, y + 1, 10, 4);
      }
    }
    noise(ctx, S, S, 3000, 0.05);
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
      const w = C * f.ww, h = C * f.wh, x = cx * C + (C - w) / 2, y = cy * C + (C - h) / 2;
      ctx.fillStyle = f.win[(Math.random() * f.win.length) | 0]; ctx.fillRect(x, y, w, h);
      const gr = ctx.createLinearGradient(x, y, x + w, y + h);
      gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.08)');
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
      if (f.ac && Math.random() < 0.3) { ctx.fillStyle = '#ddd'; ctx.fillRect(x + w - 6, y + h + 1, 8, 5); }
      if (f.ww < 0.9) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + h, w, 2); }
    }
  });
  const em = canvasTex(S, S, (ctx) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
    if (f.tin) return;
    const cols = ['#ffd48a', '#ffe8b5', '#fff2d6', '#cfe6ff', '#ffc070'];
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
      if (Math.random() > f.lit) continue;
      const w = C * f.ww, h = C * f.wh, x = cx * C + (C - w) / 2, y = cy * C + (C - h) / 2;
      ctx.fillStyle = cols[(Math.random() * cols.length) | 0]; ctx.globalAlpha = 0.6 + Math.random() * 0.4;
      ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
    }
  });
  return new THREE.MeshStandardMaterial({
    map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0,
    roughness: f.rough, metalness: f.metal,
  });
}

// box whose side-face UVs are scaled to world units so windows tile correctly
function wallBox(w, h, d, tw, th) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th);
  }
  return g;
}
function scaleUV(g, sx, sy) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return g; }

// tileable water normal map from summed sines
function waterNormals() {
  const S = 256, hgt = new Float32Array(S * S);
  const waves = []; for (let k = 0; k < 14; k++) waves.push([((Math.random() * 9) | 0) - 4, ((Math.random() * 9) | 0) - 4, Math.random() * 6.28, 0.3 + Math.random()]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0; for (const [kx, ky, ph, a] of waves) v += Math.sin((kx * x + ky * y) / S * Math.PI * 2 + ph) * a / (1 + Math.hypot(kx, ky) * 0.3);
    hgt[y * S + x] = v;
  }
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = hgt[y * S + (x + 1) % S] - hgt[y * S + (x - 1 + S) % S];
    const dy = hgt[((y + 1) % S) * S + x] - hgt[((y - 1 + S) % S) * S + x];
    const n = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize(), o = (y * S + x) * 4;
    img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function iconTexture(icon, color, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), r = size / 2;
  const gr = ctx.createRadialGradient(r, r, r * 0.2, r, r, r);
  gr.addColorStop(0, color); gr.addColorStop(0.75, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(r, r, r * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = size * 0.04; ctx.beginPath(); ctx.arc(r, r, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.font = `${size * 0.48}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(icon, r, r * 1.06);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function labelCanvas(text, sub, color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 64px "Rajdhani","Segoe UI",sans-serif';
  const w = Math.min(1000, Math.max(ctx.measureText(text).width, sub ? 400 : 0) + 80);
  const x0 = (1024 - w) / 2;
  ctx.fillStyle = 'rgba(8,12,20,0.78)'; roundRect(ctx, x0, 10, w, sub ? 170 : 100, 28); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 6; roundRect(ctx, x0, 10, w, sub ? 170 : 100, 28); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 62);
  if (sub) { ctx.font = 'bold 48px "Rajdhani","Segoe UI",sans-serif'; ctx.fillStyle = color; ctx.fillText(sub, 512, 135); }
  return c;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ───────────── World ─────────────
export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    this.colliders = []; this.hash = new Map(); this.stamp = 0;
    this.markers = []; this.blinkers = []; this.animated = [];
    this.geos = {}; this.mats = {};
    this.rand = rng(1337);
    this.rainAmt = 0; this.envTimer = 0; this.lastEnvT = -999;
    this.night = 0;
  }

  build() {
    const R = this.rand;
    for (const [k, f] of Object.entries(FACADES)) { this.mats[k] = makeFacade(f); this.geos[k] = []; }
    this.mats.roof = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#5c5f66'; c.fillRect(0, 0, w, h); noise(c, w, h, 3000, 0.1); }), roughness: 0.95 });
    this.mats.tinRoof = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#8a8f96'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x, 0, 3, h); } for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(140,70,20,${Math.random() * .4})`; c.fillRect(Math.random() * w, Math.random() * h, 20, 14); } }), roughness: 0.6, metalness: 0.5 });
    this.mats.concrete = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#a7a9ac'; c.fillRect(0, 0, w, h); noise(c, w, h, 6000, 0.06); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } }), roughness: 0.9 });
    this.mats.grass = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4c8c3a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { c.fillStyle = `hsl(${85 + Math.random() * 30},${40 + Math.random() * 25}%,${25 + Math.random() * 18}%)`; c.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3); } }), roughness: 1 });
    this.mats.sand = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e3c98f'; c.fillRect(0, 0, w, h); noise(c, w, h, 12000, 0.08); }), roughness: 1 });
    this.mats.asphalt = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#34373c'; c.fillRect(0, 0, w, h); noise(c, w, h, 14000, 0.07); }), roughness: 0.85, metalness: 0.05 });
    this.mats.dirt = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#7a6347'; c.fillRect(0, 0, w, h); noise(c, w, h, 4000, 0.1); }), roughness: 1 });

    this.buildGround();
    this.buildRoads();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) this.buildBlock(i, j);
    this.buildIsland();
    this.buildBeach();
    this.flushGeometry();
    this.buildTreesInstanced();
    this.buildStreetLights();
    this.buildSky();
    this.buildClouds();
    this.buildMountains();
    this.buildRain();
    this.computeCoinSpots();
    this.traffic = new Traffic(this, 26);
    this.peds = new Pedestrians(this, 34);
    this.buildMinimapBase();
  }

  // ── geometry registration ──
  addGeo(key, g) { (this.geos[key] ||= []).push(g); }
  addCollider(x, z, w, d, h) {
    const b = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h, cx: x, cz: z };
    this.colliders.push(b);
    const C = 16;
    for (let gx = Math.floor(b.minX / C); gx <= Math.floor(b.maxX / C); gx++)
      for (let gz = Math.floor(b.minZ / C); gz <= Math.floor(b.maxZ / C); gz++) {
        const k = gx + ',' + gz; if (!this.hash.has(k)) this.hash.set(k, []); this.hash.get(k).push(b);
      }
    return b;
  }
  building(x, z, w, d, h, style, opt = {}) {
    const f = FACADES[style];
    const g = wallBox(w, h, d, f.tile[0] * 8, f.tile[1] * 8); g.translate(x, h / 2, z);
    this.addGeo(style, g);
    const roofKey = f.tin ? 'tinRoof' : 'roof';
    const rp = new THREE.BoxGeometry(w + 0.5, f.tin ? 0.25 : 0.7, d + 0.5); rp.translate(x, h + (f.tin ? 0.12 : 0.35), z);
    this.addGeo(roofKey, rp);
    const top = h + (f.tin ? 0.25 : 0.7);
    this.addCollider(x, z, w + 0.5, d + 0.5, top);
    const R = this.rand;
    if (!f.tin && !opt.noRoof) {
      if (h > 12 && R() < 0.6) { const t = new THREE.CylinderGeometry(1.2, 1.2, 2.2, 12); t.translate(x + (R() - 0.5) * w * 0.5, top + 1.1, z + (R() - 0.5) * d * 0.5); this.addGeo('roof', t); }
      for (let k = 0; k < (w * d > 200 ? 3 : 1); k++) { const a = new THREE.BoxGeometry(1.6, 1, 1.2); a.translate(x + (R() - 0.5) * w * 0.7, top + 0.5, z + (R() - 0.5) * d * 0.7); this.addGeo('roof', a); }
      if (h > 60) {
        const an = new THREE.CylinderGeometry(0.15, 0.25, 12, 6); an.translate(x, top + 6, z); this.addGeo('roof', an);
        this.blinker(x, top + 12.3, z);
      }
      if (opt.neon) this.neon(x, z, w, d, h);
    }
    return top;
  }
  blinker(x, y, z) {
    if (!this.blinkMat) this.blinkMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 2 });
    const g = new THREE.SphereGeometry(0.35, 8, 6); g.translate(x, y, z); this.addGeo('__blink', g);
  }
  neon(x, z, w, d, h) {
    const cols = [0xff2e88, 0x00e5ff, 0xb5ff00, 0xffb000, 0x9d4edd];
    const c = cols[(this.rand() * cols.length) | 0];
    const key = '__neon' + c;
    if (!this.mats[key]) this.mats[key] = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
    const y = Math.min(h - 2, 6 + this.rand() * 10);
    const g = new THREE.BoxGeometry(Math.min(w * 0.7, 10), 1.2, 0.3); g.translate(x, y, z - d / 2 - 0.2); this.addGeo(key, g);
    const g2 = new THREE.BoxGeometry(0.3, Math.min(h * 0.5, 14), 0.3); g2.translate(x + w / 2 + 0.2, h * 0.5, z - d / 2 + 1); this.addGeo(key, g2);
  }
  flushGeometry() {
    for (const [key, list] of Object.entries(this.geos)) {
      if (!list.length) continue;
      let m = this.mats[key];
      if (key === '__blink') m = this.blinkMat;
      const merged = THREE.mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g), false);
      if (!merged) { console.warn('merge failed', key); continue; }
      const mesh = new THREE.Mesh(merged, m);
      mesh.castShadow = !key.startsWith('__') && key !== 'grassTop' && key !== 'walk';
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    this.geos = {};
  }

  // ── ground & roads ──
  buildGround() {
    const grassBig = this.mats.grass.clone(); grassBig.map = this.mats.grass.map.clone(); grassBig.map.repeat.set(200, 200); grassBig.map.needsUpdate = true;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), grassBig);
    g.rotation.x = -Math.PI / 2; g.position.set(-200, -0.06, 0); g.receiveShadow = true; this.scene.add(g);
    const size = N * CELL + ROAD;
    const asphalt = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(size, size), size / 12, size / 12), this.mats.asphalt);
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.y = -0.02; asphalt.receiveShadow = true; this.scene.add(asphalt);
  }
  buildRoads() {
    const dash = new THREE.BoxGeometry(0.22, 0.02, 3), lines = [];
    const zebra = new THREE.BoxGeometry(0.7, 0.02, 5), zebras = [];
    for (let k = 0; k <= N; k++) {
      const p = roadLine(k);
      for (let s = 0; s < N; s++) {
        const a = roadLine(s) + ROAD / 2 + 7, b = roadLine(s + 1) - ROAD / 2 - 7;
        for (let t = a; t <= b; t += 7) { lines.push([p, t, 0]); lines.push([t, p, Math.PI / 2]); }
      }
      for (let l = 0; l <= N; l++) {
        const q = roadLine(l);
        for (let s = -2.5; s <= 2.5; s += 1.25) {
          zebras.push([p + s * 2, q - ROAD / 2 - 3.2, 0]); zebras.push([p + s * 2, q + ROAD / 2 + 3.2, 0]);
          zebras.push([p - ROAD / 2 - 3.2, q + s * 2, Math.PI / 2]); zebras.push([p + ROAD / 2 + 3.2, q + s * 2, Math.PI / 2]);
        }
      }
    }
    const lm = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.7 });
    const put = (geo, arr, m) => {
      const im = new THREE.InstancedMesh(geo, m, arr.length), o = new THREE.Object3D();
      arr.forEach(([x, z, r], i) => { o.position.set(x, 0.0, z); o.rotation.set(0, r, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.receiveShadow = true; this.scene.add(im);
    };
    put(dash, lines, lm);
    // zebra crossings sit just outside intersections, on the road between sidewalks
    put(zebra, zebras.filter(([x, z]) => Math.abs(x) <= HALF + 7 && Math.abs(z) <= HALF + 7 && !this.inBlock(x, z)), lm);
  }
  inBlock(x, z) {
    const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL);
    if (i < 0 || j < 0 || i >= N || j >= N) return false;
    return Math.abs(x - blockC(i)) < BLOCK / 2 && Math.abs(z - blockC(j)) < BLOCK / 2;
  }

  // ── blocks ──
  buildBlock(i, j) {
    const cx = blockC(i), cz = blockC(j), R = this.rand;
    const dist = district(i, j), sp = SPECIAL.get(i + ',' + j);
    const slab = scaleUV(new THREE.BoxGeometry(BLOCK, 0.25, BLOCK), BLOCK / 8, BLOCK / 8); slab.translate(cx, 0.0, cz);
    this.addGeo(dist === 'slum' ? 'dirt' : 'concrete', slab);
    const lawn = (w, d, x = cx, z = cz) => { const g = scaleUV(new THREE.BoxGeometry(w, 0.3, d), w / 10, d / 10); g.translate(x, 0.02, z); this.addGeo('grass', g); };
    const inner = BLOCK - 10;

    if (sp) { this.buildSpecial(sp, cx, cz, i, j); return; }

    if (dist === 'park') {
      lawn(BLOCK - 6, BLOCK - 6);
      const p1 = new THREE.BoxGeometry(BLOCK - 6, 0.34, 3); p1.translate(cx, 0.02, cz); this.addGeo('concrete', p1);
      const p2 = new THREE.BoxGeometry(3, 0.34, BLOCK - 6); p2.translate(cx, 0.02, cz); this.addGeo('concrete', p2);
      this.fountain(cx, cz);
      for (let k = 0; k < 16; k++) {
        const x = cx + (R() - 0.5) * (BLOCK - 10), z = cz + (R() - 0.5) * (BLOCK - 10);
        if (Math.abs(x - cx) < 6 || Math.abs(z - cz) < 6) continue;
        this.tree(x, z, 0.8 + R() * 0.7);
      }
      for (const [bx, bz, r] of [[cx + 8, cz - 3, 0], [cx - 8, cz + 3, 0], [cx - 3, cz - 9, 1], [cx + 3, cz + 9, 1]]) this.bench(bx, bz, r);
      return;
    }
    if (dist === 'slum') {
      const shacks = ['shackA', 'shackB', 'shackC', 'shackD'];
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        if (R() < 0.15) continue;
        const x = cx - inner / 2 + 4.5 + a * (inner / 4) + (R() - 0.5) * 1.5, z = cz - inner / 2 + 4.5 + b * (inner / 4) + (R() - 0.5) * 1.5;
        this.building(x, z, 5 + R() * 2, 5 + R() * 2, 2.8 + R() * 1.6, shacks[(R() * 4) | 0]);
      }
      return;
    }
    if (dist === 'industrial') {
      this.building(cx - 6, cz, 22, 30, 9 + R() * 4, 'warehouse');
      this.building(cx + 12, cz - 8, 10, 12, 7, 'warehouse');
      const chim = new THREE.CylinderGeometry(1.2, 1.8, 28, 12); chim.translate(cx + 12, 14, cz + 10); this.addGeo('brick', scaleUV(chim, 3, 4));
      this.addCollider(cx + 12, cz + 10, 3.6, 3.6, 28);
      this.blinker(cx + 12, 28.6, cz + 10);
      return;
    }
    if (dist === 'rich') {
      lawn(BLOCK - 6, BLOCK - 6);
      for (const s of [-1, 1]) this.villa(cx, cz + s * 10.5, 0.75);
      for (let k = 0; k < 6; k++) this.palm(cx + (k % 2 ? 1 : -1) * 18, cz - 18 + k * 7);
      return;
    }
    // residential / commercial / downtown: 2x2 lots
    const lot = inner / 2;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const x = cx - lot / 2 + a * lot, z = cz - lot / 2 + b * lot;
      const w = lot - 2 - R() * 3, d = lot - 2 - R() * 3;
      if (dist === 'downtown') {
        const h = (14 + ((R() * 26) | 0)) * 3.6;
        const style = R() < 0.6 ? 'glassA' : 'glassB';
        if (R() < 0.35) { // stepped tower
          this.building(x, z, w, d, h * 0.45, 'office', { noRoof: true });
          this.building(x, z, w * 0.7, d * 0.7, h, style);
        } else this.building(x, z, w, d, h, style);
      } else if (dist === 'commercial') {
        const h = (5 + ((R() * 12) | 0)) * 3.5;
        const style = ['office', 'modern', 'glassB', 'brick'][(R() * 4) | 0];
        this.building(x, z, w, d, h, style, { neon: R() < 0.5 });
      } else {
        const h = (3 + ((R() * 6) | 0)) * 3.2;
        const style = ['aptA', 'aptB', 'aptC', 'aptD', 'brick'][(R() * 5) | 0];
        this.building(x, z, w - 1, d - 1, h, style);
      }
    }
    if (dist === 'residential') for (let k = -1; k <= 1; k += 2) { this.tree(cx + k * (BLOCK / 2 - 2.2), cz, 0.7); this.tree(cx, cz + k * (BLOCK / 2 - 2.2), 0.7); }
  }

  sign(x, y, z, w, h, text, icon, color, rotY = 0) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d');
    const gr = ctx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#11161f'); gr.addColorStop(1, '#05070b');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = color; ctx.lineWidth = 14; ctx.strokeRect(10, 10, 1004, 236);
    ctx.font = '150px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(icon, 40, 135);
    ctx.fillStyle = color; ctx.font = 'bold 96px "Rajdhani","Segoe UI",sans-serif';
    ctx.fillText(text.toUpperCase().slice(0, 18), 220, 132);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 }));
    m.position.set(x, y, z); m.rotation.y = rotY; this.scene.add(m);
    this.animated.push({ signMat: m.material });
    return m;
  }

  buildSpecial(sp, cx, cz, i, j) {
    const R = this.rand, fz = cz - BLOCK / 2 + 4; // marker spot on front sidewalk
    const lawn = (w, d) => { const g = scaleUV(new THREE.BoxGeometry(w, 0.3, d), w / 10, d / 10); g.translate(cx, 0.02, cz); this.addGeo('grass', g); };
    const front = (d, z0) => z0 - d / 2 - 0.3;
    let label = sp.name, icon = sp.icon, color = sp.color || '#ffd166';
    const bz = cz + 5;
    switch (sp.kind === 'loc' ? sp.id : 'prop_' + sp.id) {
      case 'scrapyard': {
        this.building(cx + 10, cz + 10, 14, 14, 6, 'warehouse');
        for (let k = 0; k < 14; k++) {
          const x = cx - 14 + R() * 20, z = cz - 6 + R() * 20, s = 1 + R() * 2.5;
          const g = new THREE.DodecahedronGeometry(s, 0); g.translate(x, s * 0.5, z); this.addGeo(['warehouse', 'shackB', 'shackD'][k % 3], g);
          this.addCollider(x, z, s * 1.4, s * 1.4, s);
        }
        this.sign(cx + 10, 4.5, front(14.5, cz + 10), 8, 2, 'SCRAP YARD', icon, color);
        break;
      }
      case 'temple': {
        const base = new THREE.BoxGeometry(22, 2, 20); base.translate(cx, 1, bz); this.addGeo('white', base);
        const body = wallBox(14, 8, 12, 24, 28); body.translate(cx, 6, bz); this.addGeo('white', body);
        const mats = this.mats.__temple ||= new THREE.MeshStandardMaterial({ color: 0xff8c1a, roughness: 0.5, metalness: 0.3, emissive: 0x401000 });
        this.geos.__temple ||= [];
        const shikhara = new THREE.ConeGeometry(6, 16, 8); shikhara.translate(cx, 18, bz); this.geos.__temple.push(shikhara);
        for (const sx of [-1, 1]) { const s2 = new THREE.ConeGeometry(2.5, 7, 8); s2.translate(cx + sx * 6, 13.5, bz); this.geos.__temple.push(s2); }
        const kalash = new THREE.SphereGeometry(0.9, 12, 10); kalash.translate(cx, 26.6, bz); this.geos.__temple.push(kalash);
        this.addCollider(cx, bz, 22, 20, 10);
        this.sign(cx, 8.5, bz - 6.35, 9, 2.2, 'MANDIR', icon, color);
        break;
      }
      case 'dhaba': {
        this.building(cx, bz + 4, 20, 12, 4.5, 'shackD');
        const tarp = new THREE.BoxGeometry(20, 0.2, 8); tarp.translate(cx, 4.2, bz - 6); this.addGeo('__tarp', tarp);
        this.mats.__tarp ||= new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.8, side: THREE.DoubleSide });
        for (const x of [-9.5, 9.5]) { const p = new THREE.CylinderGeometry(0.12, 0.12, 4.2, 6); p.translate(cx + x, 2.1, bz - 9.8); this.addGeo('roof', p); }
        for (let k = 0; k < 4; k++) { const t = new THREE.BoxGeometry(3, 0.8, 1.4); t.translate(cx - 6 + k * 4, 0.4, bz - 5); this.addGeo('shackD', t); }
        this.sign(cx, 5.6, bz - 2.3, 10, 2.4, 'SHARMA DHABA', icon, color);
        break;
      }
      case 'office': {
        const h = 46 * 3.6;
        this.building(cx, bz, 26, 22, h * 0.35, 'office', { noRoof: true });
        this.building(cx, bz, 19, 16, h, 'glassA');
        this.sign(cx, 9, front(22.5, bz), 14, 3.2, 'OFFICE TOWER', icon, color);
        break;
      }
      case 'stocks': {
        this.building(cx, bz, 26, 20, 34 * 3.6, 'glassB');
        this.sign(cx, 8, front(20.5, bz), 14, 3.2, 'STOCK EXCHANGE', icon, color);
        // ticker band
        this.ticker = this.sign(cx, 12, front(20.5, bz) - 0.05, 25, 1.6, 'SENSEX ▲', '📈', '#22c55e');
        break;
      }
      case 'bank': {
        this.building(cx, bz + 2, 28, 18, 14, 'white');
        const steps = new THREE.BoxGeometry(24, 1, 4); steps.translate(cx, 0.5, bz - 9); this.addGeo('white', steps);
        for (let k = 0; k < 7; k++) { const c = new THREE.CylinderGeometry(0.7, 0.8, 12, 14); c.translate(cx - 11 + k * 3.66, 7, bz - 9.5); this.addGeo('white', c); }
        const ped = new THREE.BoxGeometry(28, 2, 6); ped.translate(cx, 14, bz - 8.5); this.addGeo('white', ped);
        this.addCollider(cx, bz - 9.5, 26, 2, 14);
        this.sign(cx, 14, bz - 11.55, 14, 1.9, 'NATIONAL BANK', icon, color);
        break;
      }
      case 'mall': {
        this.building(cx, bz, 34, 22, 22, 'modern', { neon: true });
        this.sign(cx, 17, front(22.5, bz), 18, 4, 'PHOENIX MALL', icon, color);
        break;
      }
      case 'casino': {
        this.building(cx, bz, 30, 22, 18, 'glassB', { neon: true });
        this.mats.__gold ||= new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.25, emissive: 0x332200 });
        this.geos.__gold ||= [];
        const dome = new THREE.SphereGeometry(8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(cx, 18.7, bz); this.geos.__gold.push(dome);
        this.sign(cx, 13, front(22.5, bz), 18, 4, 'LUCKY CASINO', icon, color);
        break;
      }
      case 'showroom': {
        this.building(cx, bz + 4, 32, 16, 10, 'glassA');
        const cols = [0xff006e, 0x3a86ff, 0xffbe0b];
        ['sports', 'suv', 'hyper'].forEach((s, k) => {
          const car = makeCar(s, cols[k]); car.group.position.set(cx - 9 + k * 9, 0.15, cz - 6); car.group.rotation.y = 0.6; this.scene.add(car.group);
          this.addCollider(cx - 9 + k * 9, cz - 6, 3.2, 3.2, 1.5);
        });
        this.sign(cx, 8, bz - 4.3, 16, 3, 'AUTO SHOWROOM', icon, color);
        break;
      }
      case 'hospital': {
        this.building(cx, bz, 28, 20, 24, 'white');
        this.mats.__red ||= new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xff0000, emissiveIntensity: 0.8 });
        this.geos.__red ||= [];
        const c1 = new THREE.BoxGeometry(6, 1.8, 0.4), c2 = new THREE.BoxGeometry(1.8, 6, 0.4);
        c1.translate(cx, 20, front(20.5, bz) - 0.2); c2.translate(cx, 20, front(20.5, bz) - 0.2);
        this.geos.__red.push(c1, c2);
        this.sign(cx, 6, front(20.5, bz), 14, 3, 'CITY HOSPITAL', icon, color);
        break;
      }
      case 'college': {
        this.building(cx, bz + 3, 32, 16, 13, 'brick');
        const tower = wallBox(7, 24, 7, 24, 25.6); tower.translate(cx, 12, bz - 5); this.addGeo('brick', tower);
        this.addCollider(cx, bz - 5, 7, 7, 24);
        const clock = new THREE.CylinderGeometry(2, 2, 0.3, 24); clock.rotateX(Math.PI / 2); clock.translate(cx, 19, bz - 8.6); this.addGeo('white', clock);
        lawnFront(this, cx, cz);
        this.sign(cx, 8, bz - 8.65, 12, 2.6, 'CITY COLLEGE', icon, color);
        break;
      }
      case 'gym': {
        this.building(cx, bz, 28, 20, 9, 'brick', { neon: true });
        this.sign(cx, 7, front(20.5, bz), 12, 2.6, 'IRON GYM', icon, color);
        break;
      }
      case 'jobs': {
        this.building(cx, bz, 26, 18, 18, 'office');
        this.sign(cx, 7, front(18.5, bz), 12, 2.6, 'JOB CENTER', icon, color);
        break;
      }
      case 'restaurant': {
        this.building(cx, bz, 26, 20, 12, 'modern', { neon: true });
        const awn = new THREE.BoxGeometry(24, 0.25, 4); awn.translate(cx, 4.5, bz - 12); this.addGeo('__tarp', awn);
        this.mats.__tarp ||= new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.8 });
        this.sign(cx, 8, front(20.5, bz), 14, 3, 'THE GRAND', icon, color);
        break;
      }
      case 'realestate': {
        this.building(cx, bz, 24, 18, 26, 'modern');
        this.sign(cx, 7, front(18.5, bz), 14, 3, 'REAL ESTATE', icon, color);
        break;
      }
      case 'bizhub': {
        this.building(cx, bz, 28, 20, 30 * 3.6, 'glassA');
        this.sign(cx, 8, front(20.5, bz), 14, 3, 'BUSINESS HUB', icon, color);
        break;
      }
      // ── properties ──
      case 'prop_footpath': {
        // shacks around, tarp tent at the corner
        const shacks = ['shackA', 'shackB', 'shackC', 'shackD'];
        for (let a = 0; a < 3; a++) for (let b = 1; b < 3; b++) this.building(cx - 12 + a * 12, cz - 8 + b * 10, 6, 6, 3 + R(), shacks[(a + b) % 4]);
        this.mats.__blueTarp ||= new THREE.MeshStandardMaterial({ color: 0x1e6fd9, roughness: 0.7, side: THREE.DoubleSide });
        this.geos.__blueTarp ||= [];
        const tent = new THREE.ConeGeometry(2.4, 2.2, 4, 1, true); tent.rotateY(Math.PI / 4); tent.translate(cx - 8, 1.1, fz + 3); this.geos.__blueTarp.push(tent);
        const box = new THREE.BoxGeometry(1.4, 0.8, 1.2); box.translate(cx - 4.5, 0.4, fz + 3.5); this.addGeo('shackD', box);
        label = 'Footpath Corner'; icon = '🛏️'; color = '#a3a3a3';
        break;
      }
      case 'prop_shack': {
        const shacks = ['shackA', 'shackB', 'shackC', 'shackD'];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== 1 || b !== 0) this.building(cx - 12 + a * 12, cz - 8 + b * 11, 5.5, 6, 3 + R(), shacks[(a * 3 + b) % 4]);
        this.building(cx, cz - 7, 7, 6, 3.6, 'shackA');
        label = 'Jhopdi (Shack)'; icon = '🛖'; color = '#facc15';
        break;
      }
      case 'prop_room': {
        this.building(cx, bz, 34, 14, 12.8, 'aptD');
        for (let f = 1; f < 4; f++) { const bal = new THREE.BoxGeometry(34, 0.25, 1.6); bal.translate(cx, f * 3.2, bz - 7.8); this.addGeo('roof', bal); }
        label = '1RK Chawl Room'; icon = '🚪'; color = '#facc15';
        break;
      }
      case 'prop_flat': {
        this.building(cx - 8, bz, 14, 16, 16 * 3.2, 'aptC');
        this.building(cx + 9, bz, 14, 16, 12 * 3.2, 'aptA');
        lawnFront(this, cx, cz);
        label = '2BHK Flat'; icon = '🏢'; color = '#facc15';
        break;
      }
      case 'prop_penthouse': {
        const h = 52 * 3.6;
        this.building(cx, bz, 22, 20, h, 'glassA');
        this.mats.__crown ||= new THREE.MeshStandardMaterial({ color: 0xfff1c1, emissive: 0xffc94d, emissiveIntensity: 1.2, metalness: 0.5, roughness: 0.2 });
        this.geos.__crown ||= [];
        const crown = new THREE.CylinderGeometry(6, 10, 6, 4, 1, true); crown.rotateY(Math.PI / 4); crown.translate(cx, h + 3.7, bz); this.geos.__crown.push(crown);
        this.sign(cx, 9, bz - 10.4, 14, 3, 'SKY TOWER', '🌆', '#ffd166');
        label = 'Sky Penthouse'; icon = '🌆'; color = '#facc15';
        break;
      }
      case 'prop_villa': {
        lawn(BLOCK - 6, BLOCK - 6);
        this.villa(cx, bz, 1.0);
        for (let k = 0; k < 4; k++) this.palm(cx - 19 + k * 12.5, cz + 19);
        label = 'Sea-View Villa'; icon = '🏡'; color = '#facc15';
        break;
      }
      case 'prop_mansion': {
        lawn(BLOCK - 6, BLOCK - 6);
        this.mansion(cx, bz);
        label = 'Royal Mansion'; icon = '🏰'; color = '#facc15';
        break;
      }
    }
    const mx = sp.kind === 'prop' && sp.id === 'footpath' ? cx - 4 : cx;
    this.addMarker({ kind: sp.kind, id: sp.id, x: mx, z: fz, name: label, icon, color });

    function lawnFront(self, cx, cz) { const g = scaleUV(new THREE.BoxGeometry(BLOCK - 8, 0.3, 8), 4, 1); g.translate(cx, 0.02, cz - BLOCK / 2 + 12); self.addGeo('grass', g); }
  }

  villa(cx, cz, s = 1) {
    const w = 22 * s, d = 12 * s;
    this.building(cx - 3 * s, cz, w, d, 4, 'modern', { noRoof: true });
    this.building(cx + 3 * s, cz + 1 * s, w * 0.6, d * 0.8, 8.5, 'modern', { noRoof: true });
    const glass = new THREE.BoxGeometry(w * 0.4, 3.4, 0.2); glass.translate(cx - 5 * s, 2, cz - d / 2 - 0.3); this.addGeo('glassA', scaleUV(glass, 0.2, 0.12));
    this.mats.__pool ||= new THREE.MeshStandardMaterial({ color: 0x29b6f6, emissive: 0x0277bd, emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.2 });
    this.geos.__pool ||= [];
    const pool = new THREE.BoxGeometry(w * 0.55, 0.35, 5 * s); pool.translate(cx, 0.05, cz - d / 2 - 4.5 * s); this.geos.__pool.push(pool);
    const rim = new THREE.BoxGeometry(w * 0.55 + 1, 0.3, 5 * s + 1); rim.translate(cx, 0.0, cz - d / 2 - 4.5 * s); this.addGeo('white', rim);
  }
  mansion(cx, cz) {
    this.building(cx, cz + 4, 30, 16, 12, 'white', { noRoof: true });
    this.building(cx - 13, cz - 2, 8, 12, 9, 'white', { noRoof: true });
    this.building(cx + 13, cz - 2, 8, 12, 9, 'white', { noRoof: true });
    this.mats.__gold ||= new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.25, emissive: 0x332200 });
    this.geos.__gold ||= [];
    const dome = new THREE.SphereGeometry(5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.translate(cx, 12.7, cz + 4); this.geos.__gold.push(dome);
    for (let k = 0; k < 6; k++) { const c = new THREE.CylinderGeometry(0.5, 0.6, 10, 12); c.translate(cx - 7.5 + k * 3, 5, cz - 4.6); this.addGeo('white', c); }
    // helipad on the lawn
    const pad = new THREE.CylinderGeometry(6, 6, 0.3, 32); pad.translate(cx + 14, 0.1, cz - 14); this.addGeo('roof', pad);
    this.fountain(cx - 12, cz - 14);
  }
  fountain(x, z) {
    const basin = new THREE.CylinderGeometry(4, 4.3, 0.9, 24); basin.translate(x, 0.45, z); this.addGeo('white', basin);
    const col = new THREE.CylinderGeometry(0.4, 0.6, 3, 12); col.translate(x, 1.5, z); this.addGeo('white', col);
    const top = new THREE.CylinderGeometry(1.4, 0.8, 0.4, 16); top.translate(x, 3, z); this.addGeo('white', top);
    this.mats.__pool ||= new THREE.MeshStandardMaterial({ color: 0x29b6f6, emissive: 0x0277bd, emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.2 });
    this.geos.__pool ||= [];
    const w = new THREE.CylinderGeometry(3.7, 3.7, 0.2, 24); w.translate(x, 0.85, z); this.geos.__pool.push(w);
    this.addCollider(x, z, 8, 8, 0.9);
  }
  bench(x, z, r) {
    const g = new THREE.BoxGeometry(r ? 0.8 : 3, 0.5, r ? 3 : 0.8); g.translate(x, 0.5, z); this.addGeo('shackD', g);
  }

  tree(x, z, s = 1) { (this.treeList ||= []).push([x, z, s]); this.addCollider(x, z, 0.9 * s, 0.9 * s, 6 * s); }
  palm(x, z, s = 1) { (this.palmList ||= []).push([x, z, s]); this.addCollider(x, z, 0.8, 0.8, 8); }
  buildTreesInstanced() {
    const o = new THREE.Object3D(), col = new THREE.Color();
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 1 });
    const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
    const T = this.treeList || [];
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 3, 6).translate(0, 1.5, 0), trunkM, T.length);
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.4, 1).translate(0, 4.8, 0), leafM, T.length * 2);
    T.forEach(([x, z, s], i) => {
      o.position.set(x, 0.1, z); o.scale.setScalar(s); o.rotation.set(0, i, 0); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
      crown.setMatrixAt(i * 2, o.matrix); col.setHSL(0.25 + Math.random() * 0.08, 0.5, 0.25 + Math.random() * 0.1); crown.setColorAt(i * 2, col);
      o.position.y += 1.6 * s; o.scale.setScalar(s * 0.7); o.updateMatrix(); crown.setMatrixAt(i * 2 + 1, o.matrix); col.offsetHSL(0.02, 0, 0.05); crown.setColorAt(i * 2 + 1, col);
    });
    const P = this.palmList || [];
    const ptrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.32, 8, 7).translate(0, 4, 0), trunkM, P.length);
    const leafGeo = new THREE.ConeGeometry(0.9, 4.2, 4).rotateX(Math.PI / 2).translate(0, 0, 2.1);
    const pleaf = new THREE.InstancedMesh(leafGeo, leafM, P.length * 7);
    P.forEach(([x, z, s], i) => {
      o.position.set(x, 0, z); o.rotation.set(0, 0, (i % 3 - 1) * 0.08); o.scale.setScalar(s); o.updateMatrix(); ptrunk.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 7; k++) {
        o.position.set(x, 8 * s, z); o.rotation.set(0.45, k / 7 * Math.PI * 2 + i, 0, 'YXZ'); o.scale.set(1, 0.25, 1); o.updateMatrix();
        pleaf.setMatrixAt(i * 7 + k, o.matrix); col.setHSL(0.3, 0.6, 0.3 + Math.random() * 0.08); pleaf.setColorAt(i * 7 + k, col);
      }
    });
    for (const m of [trunk, crown, ptrunk, pleaf]) { m.castShadow = true; m.receiveShadow = true; this.scene.add(m); }
  }

  buildStreetLights() {
    const pts = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const cx = blockC(i), cz = blockC(j), e = BLOCK / 2 - 1.0;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push([cx + sx * e, cz + sz * e, sx, sz]);
      pts.push([cx + 11, cz - e, 0, -1], [cx - 11, cz + e, 0, 1]);
    }
    const poleM = new THREE.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0.7, roughness: 0.4 });
    this.lampMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffd27a, emissiveIntensity: 0 });
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 7, 6).translate(0, 3.5, 0), poleM, pts.length);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 1.6).translate(0, 7, 0.8), poleM, pts.length);
    const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 0.9).translate(0, 6.9, 1.5), this.lampMat, pts.length);
    const o = new THREE.Object3D();
    pts.forEach(([x, z, sx, sz], i) => {
      o.position.set(x, 0.1, z); o.rotation.set(0, sz > 0 ? 0 : Math.PI, 0); o.updateMatrix();
      pole.setMatrixAt(i, o.matrix); arm.setMatrixAt(i, o.matrix); lamp.setMatrixAt(i, o.matrix);
    });
    pole.castShadow = true; this.scene.add(pole, arm, lamp);
    // a handful of real lights that follow the player at night
    this.nightLights = [];
    for (let k = 0; k < 4; k++) { const l = new THREE.PointLight(0xffc977, 0, 24, 2); l.position.y = 6.5; this.scene.add(l); this.nightLights.push(l); }
    this.lampPts = pts.map(([x, z, , sz]) => new THREE.Vector3(x, 6.6, z + (sz || 0) * 1.5));
  }

  buildBeach() {
    const bx0 = HALF + ROAD / 2, bx1 = HALF + 62;
    const sand = new THREE.Mesh(scaleUV(new THREE.PlaneGeometry(bx1 - bx0 + 30, 2 * HALF + 200), 12, 60), this.mats.sand);
    sand.rotation.x = -Math.PI / 2; sand.position.set((bx0 + bx1) / 2 + 10, -0.01, 0); sand.receiveShadow = true; this.scene.add(sand);
    // promenade
    const prom = scaleUV(new THREE.BoxGeometry(6, 0.25, 2 * HALF + 14), 1, 60); prom.translate(HALF + ROAD / 2 + 3, 0, 0); this.addGeo('concrete', prom);
    for (let k = -8; k <= 8; k++) this.palm(HALF + 20 + (k % 2) * 6, k * 28);
    // umbrellas
    this.mats.__umb ||= new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.7, side: THREE.DoubleSide });
    this.geos.__umb ||= [];
    for (let k = 0; k < 14; k++) {
      const z = -200 + k * 30 + Math.random() * 6, x = HALF + 38 + Math.random() * 12;
      if (Math.abs(z) < 10) continue;
      const u = new THREE.ConeGeometry(2.2, 0.9, 10, 1, true); u.translate(x, 2.8, z); this.geos.__umb.push(u);
      const p = new THREE.CylinderGeometry(0.05, 0.05, 2.8, 5); p.translate(x, 1.4, z); this.addGeo('white', p);
    }
    // water
    this.waterTex = waterNormals(); this.waterTex.repeat.set(60, 60);
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x0f5e8c, roughness: 0.06, metalness: 0.15, normalMap: this.waterTex, normalScale: new THREE.Vector2(0.55, 0.55), transparent: true, opacity: 0.94 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), this.waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(HALF + 62 + 2000, -0.6, 0); water.receiveShadow = true; this.scene.add(water);
    // foam line
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(4, 2 * HALF + 400), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.4 }));
    foam.rotation.x = -Math.PI / 2; foam.position.set(HALF + 62, -0.45, 0); this.scene.add(foam); this.foam = foam;
  }
  buildIsland() {
    const isl = new THREE.CylinderGeometry(IR, IR + 12, 4, 40); isl.translate(IX, -1.9, 0); this.addGeo('sand', scaleUV(isl, 10, 2));
    const top = new THREE.CylinderGeometry(IR - 6, IR - 6, 0.3, 40); top.translate(IX, 0.02, 0); this.addGeo('grass', scaleUV(top, 8, 8));
    // bridge
    const L = IX - IR - (HALF + 58);
    const deck = scaleUV(new THREE.BoxGeometry(L + 4, 0.6, 8), L / 6, 1); deck.translate(HALF + 58 + L / 2, -0.2, 0); this.addGeo('concrete', deck);
    for (const s of [-1, 1]) {
      const rail = new THREE.BoxGeometry(L + 4, 1, 0.3); rail.translate(HALF + 58 + L / 2, 0.6, s * 3.9); this.addGeo('white', rail);
      for (let k = 0; k <= L; k += 8) { const p = new THREE.CylinderGeometry(0.4, 0.4, 4, 8); p.translate(HALF + 58 + k, -2, s * 3.5); this.addGeo('concrete', p); }
    }
    this.villa(IX, 8, 1.2);
    this.mats.__gold ||= new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.25, emissive: 0x332200 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; this.palm(IX + Math.cos(a) * (IR - 9), Math.sin(a) * (IR - 9), 0.9 + (k % 3) * 0.15); }
    const pad = new THREE.CylinderGeometry(6, 6, 0.3, 32); pad.translate(IX + 18, 0.2, -18); this.addGeo('roof', pad);
    this.addMarker({ kind: 'prop', id: 'island', x: IX - IR + 10, z: 0, name: 'Private Island', icon: '🏝️', color: '#facc15' });
    // yacht spot
    this.yachtSpot = new THREE.Vector3(IX + 10, -0.5, IR + 14);
  }

  buildMountains() {
    const m = new THREE.MeshStandardMaterial({ color: 0x4a5d4f, roughness: 1, flatShading: true });
    const geos = [];
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * Math.PI * 2;
      if (Math.cos(a) > 0.35) continue; // keep the sea side open
      const r = 750 + Math.random() * 250, h = 80 + Math.random() * 180;
      const g = new THREE.ConeGeometry(90 + Math.random() * 120, h, 7, 3);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > -h / 2 + 1 && p.getY(i) < h / 2 - 1) { p.setX(i, p.getX(i) * (0.8 + Math.random() * 0.4)); p.setZ(i, p.getZ(i) * (0.8 + Math.random() * 0.4)); }
      g.computeVertexNormals(); g.translate(Math.cos(a) * r - 150, h / 2 - 5, Math.sin(a) * r); geos.push(g);
    }
    this.scene.add(new THREE.Mesh(THREE.mergeGeometries(geos), m));
  }

  // ── sky ──
  buildSky() {
    this.skyUniforms = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() },
      moonDir: { value: new THREE.Vector3(0, -1, 0) }, night: { value: 0 },
    };
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
      fragmentShader: `
        uniform vec3 top, horizon, bottom, sunColor, sunDir, moonDir; uniform float night; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir); float h = d.y;
          vec3 col = mix(horizon, top, pow(clamp(h,0.,1.), 0.55));
          col = mix(col, bottom, smoothstep(0.0, -0.25, h));
          float s = max(dot(d, normalize(sunDir)), 0.);
          col += sunColor * (pow(s, 900.) * 30. + pow(s, 14.) * 0.45 + pow(s, 3.) * 0.08);
          float m = max(dot(d, normalize(moonDir)), 0.);
          col += vec3(0.85,0.9,1.0) * night * (smoothstep(0.9993, 0.9996, m) * 2.5 + pow(m, 40.) * 0.12);
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false;
    this.scene.add(this.sky);
    // stars
    const sg = new THREE.BufferGeometry(), sp = [];
    for (let k = 0; k < 2500; k++) { const v = new THREE.Vector3().randomDirection(); if (v.y < 0.05) v.y = Math.abs(v.y) + 0.05; v.normalize().multiplyScalar(1700); sp.push(v.x, v.y, v.z); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
    this.stars = new THREE.Points(sg, this.starMat); this.stars.frustumCulled = false; this.scene.add(this.stars);
    // env scene for PMREM reflections
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), this.skyMat));
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    // lights
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -90; sc.right = sc.top = 90; sc.near = 1; sc.far = 500;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfe3ff, 0x4a4030, 0.8); this.scene.add(this.hemi);
    this.scene.fog = new THREE.Fog(0xbfe3ff, 150, 1300);
  }
  buildClouds() {
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, emissive: 0x222222 });
    this.clouds = [];
    for (let k = 0; k < 22; k++) {
      const parts = [];
      const n = 4 + ((Math.random() * 4) | 0);
      for (let p = 0; p < n; p++) { const g = new THREE.IcosahedronGeometry(10 + Math.random() * 10, 2); g.scale(1.4, 0.6, 1); g.translate(p * 12 - n * 6, Math.random() * 5, (Math.random() - 0.5) * 14); parts.push(g); }
      const c = new THREE.Mesh(THREE.mergeGeometries(parts), this.cloudMat);
      c.position.set((Math.random() - 0.5) * 1600, 160 + Math.random() * 80, (Math.random() - 0.5) * 1600);
      this.scene.add(c); this.clouds.push(c);
    }
  }
  buildRain() {
    const n = 2500, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 80, y = Math.random() * 50, z = (Math.random() - 0.5) * 80; pos.set([x, y, z, x + 0.1, y - 1.2, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4dd, transparent: true, opacity: 0 }));
    this.rain.frustumCulled = false; this.scene.add(this.rain);
  }

  // ── markers ──
  addMarker(m) {
    const col = new THREE.Color(m.color);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.7, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(m.x, 0.2, m.z); this.scene.add(ring);
    this.beamAlpha ||= canvasTex(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, false);
    const beamM = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, alphaMap: this.beamAlpha, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 6, 24, 1, true), beamM); beam.position.set(m.x, 3, m.z); this.scene.add(beam);
    const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(m.icon, m.color), fog: false, depthWrite: false }));
    icon.scale.set(3.2, 3.2, 1); icon.position.set(m.x, 6.5, m.z); this.scene.add(icon);
    const lc = labelCanvas(m.name, m.sub, m.color), lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthWrite: false }));
    label.scale.set(10, 1.875, 1); label.position.set(m.x, 9.2, m.z); this.scene.add(label);
    Object.assign(m, { ring, beam, iconSprite: icon, label, labelTex: lt });
    this.markers.push(m);
  }
  setMarkerSub(id, sub) {
    const m = this.markers.find(k => k.id === id); if (!m || m.sub === sub) return;
    m.sub = sub; const c = labelCanvas(m.name, sub, m.color);
    m.labelTex.image = c; m.labelTex.needsUpdate = true;
  }

  computeCoinSpots() {
    const R = rng(777);
    this.coinSpots = [];
    for (let k = 0; k < 30; k++) { const p = this.randomSidewalkPoint(R); this.coinSpots.push({ x: p.x, y: 1.2, z: p.z }); }
    for (let k = 0; k < 4; k++) { const a = R() * 6.28; this.coinSpots.push({ x: IX + Math.cos(a) * 25, y: 1.2, z: Math.sin(a) * 25 }); }
    for (let k = 0; k < 4; k++) this.coinSpots.push({ x: HALF + 30 + R() * 20, y: 1.2, z: (R() - 0.5) * 400 });
    const tall = this.colliders.filter(b => b.h > 30 && (b.maxX - b.minX) > 8);
    for (let k = 0; k < 10 && tall.length; k++) { const b = tall.splice((R() * tall.length) | 0, 1)[0]; this.coinSpots.push({ x: b.cx, y: b.h + 1.2, z: b.cz, roof: true }); }
  }
  randomSidewalkPoint(R = Math.random) {
    const i = (R() * N) | 0, j = (R() * N) | 0, cx = blockC(i), cz = blockC(j), e = BLOCK / 2 - 1.8;
    const side = (R() * 4) | 0, t = (R() - 0.5) * 2 * e;
    const p = [[cx + t, cz - e], [cx + t, cz + e], [cx - e, cz + t], [cx + e, cz + t]][side];
    return new THREE.Vector3(p[0], 0.12, p[1]);
  }
  randomRoadsidePoint(R = Math.random) { // on the road edge, reachable by car
    const k = (R() * (N + 1)) | 0, s = (R() * N) | 0, t = roadLine(s) + CELL / 2 + (R() - 0.5) * 20;
    const off = (R() < 0.5 ? -1 : 1) * (ROAD / 2 - 1.5);
    return R() < 0.5 ? new THREE.Vector3(roadLine(k) + off, 0, t) : new THREE.Vector3(t, 0, roadLine(k) + off);
  }

  // ── physics helpers ──
  query(x, z, r) {
    const C = 16, out = []; this.stamp++;
    for (let gx = Math.floor((x - r) / C); gx <= Math.floor((x + r) / C); gx++)
      for (let gz = Math.floor((z - r) / C); gz <= Math.floor((z + r) / C); gz++) {
        const l = this.hash.get(gx + ',' + gz); if (!l) continue;
        for (const b of l) if (b._s !== this.stamp) { b._s = this.stamp; out.push(b); }
      }
    return out;
  }
  collide(p, r, y) { // pushes p (Vector3) out of building boxes; returns true on hit
    let hit = false;
    for (const b of this.query(p.x, p.z, r)) {
      if (b.h <= y + 0.55) continue;
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), push = r - d; p.x += dx / d * push; p.z += dz / d * push; }
      else { // centre inside box: push out along shortest axis
        const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb);
        if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r;
      }
    }
    return hit;
  }
  groundAt(x, z, y) {
    let g = this.inBlock(x, z) ? 0.12 : 0;
    if ((x - IX) ** 2 + z * z < (IR - 6) ** 2) g = 0.17;
    for (const b of this.query(x, z, 0.1)) if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && b.h <= y + 0.6 && b.h > g) g = b.h;
    return g;
  }
  walkable(x, z, y) {
    if (y > 2.5) return Math.abs(x) < 1100 && Math.abs(z) < 1100;
    if (x < -HALF - 22 || z < -HALF - 22 || z > HALF + 22) return false;
    if (x <= HALF + 57) return true;
    if (Math.abs(z) <= 3.4 && x <= IX - IR + 8) return true;
    return (x - IX) ** 2 + z * z < (IR - 3) ** 2;
  }

  // ── per frame ──
  update(dt, minutes, focus, camera, rainTarget) {
    const t = minutes / 1440;
    const a = t * Math.PI * 2 - Math.PI / 2;
    const sunDir = new THREE.Vector3(Math.cos(a) * 0.85, Math.sin(a), 0.42).normalize();
    const sh = sunDir.y;
    const day = THREE.MathUtils.smoothstep(sh, -0.12, 0.22);
    this.night = 1 - day;
    this.rainAmt += (rainTarget - this.rainAmt) * Math.min(1, dt * 0.5);
    const rain = this.rainAmt;
    const sunset = Math.max(0, 1 - Math.abs(sh) / 0.3) * (1 - rain * 0.7);
    const U = this.skyUniforms;
    const lerp3 = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
    U.top.value.copy(lerp3(0x02040c, 0x1f63c6, day)).lerp(new THREE.Color(0x4b5563), rain * 0.7 * day);
    const hz = lerp3(0x0a1226, 0xa9d6ff, day).lerp(new THREE.Color(0xff7a45), sunset * 0.75).lerp(new THREE.Color(0x6b7280), rain * 0.7 * day);
    U.horizon.value.copy(hz);
    U.bottom.value.copy(hz).multiplyScalar(0.6);
    U.sunDir.value.copy(sunDir);
    U.sunColor.value.copy(lerp3(0xffa060, 0xfff1d6, Math.min(1, sh * 3 + 0.3))).multiplyScalar((1 - rain * 0.9) * (sh > -0.1 ? 1 : 0));
    U.moonDir.value.copy(sunDir).negate(); U.night.value = this.night * (1 - rain);
    this.starMat.opacity = Math.max(0, this.night - 0.2) * (1 - rain);
    this.sky.position.copy(camera.position); this.stars.position.copy(camera.position);

    const isSun = sh > -0.05;
    const lightDir = isSun ? sunDir : sunDir.clone().negate();
    this.sun.position.copy(focus).addScaledVector(lightDir, 200);
    this.sun.target.position.copy(focus);
    this.sun.intensity = isSun ? (0.2 + day * 3.0) * (1 - rain * 0.65) : 0.35 * (1 - rain);
    this.sun.color.copy(isSun ? lerp3(0xffb070, 0xfff4e0, Math.min(1, sh * 2.5)) : new THREE.Color(0x9db4ff));
    this.hemi.intensity = (0.18 + day * 0.85) * (1 - rain * 0.3);
    this.hemi.color.copy(lerp3(0x31406b, 0xcfe8ff, day));
    this.scene.fog.color.copy(hz);
    this.scene.fog.near = 120 - rain * 90; this.scene.fog.far = 1300 - rain * 850;

    // emissives
    const nightGlow = THREE.MathUtils.smoothstep(this.night, 0.3, 0.9);
    for (const k in FACADES) this.mats[k].emissiveIntensity = nightGlow * 1.05 + rain * 0.12;
    this.lampMat.emissiveIntensity = nightGlow * 4;
    HEAD_MAT.emissiveIntensity = 0.4 + nightGlow * 4; TAIL_MAT.emissiveIntensity = 0.6 + nightGlow * 2;
    for (const a of this.animated) if (a.signMat) a.signMat.emissiveIntensity = 0.35 + nightGlow * 0.9;
    if (this.blinkMat) this.blinkMat.emissiveIntensity = (Math.sin(performance.now() * 0.004) > 0 ? 3 : 0.2);
    this.cloudMat.color.copy(lerp3(0x1c2233, 0xffffff, day)).lerp(new THREE.Color(0x808890), rain * 0.8);
    this.cloudMat.emissive.copy(hz).multiplyScalar(0.25 + sunset * 0.3);
    for (const c of this.clouds) { c.position.x += dt * 3; if (c.position.x > 900) c.position.x = -900; }

    // nearest street lamps become real lights at night
    if (nightGlow > 0.05) {
      const near = this.lampPts.map(p => [p, p.distanceToSquared(focus)]).sort((a, b) => a[1] - b[1]).slice(0, this.nightLights.length);
      near.forEach(([p], k) => { this.nightLights[k].position.copy(p); this.nightLights[k].intensity = nightGlow * 22; });
    } else this.nightLights.forEach(l => (l.intensity = 0));

    // water
    this.waterTex.offset.x += dt * 0.004; this.waterTex.offset.y += dt * 0.0025;
    this.waterMat.color.copy(lerp3(0x041a2c, 0x0f6a99, day));
    this.foam.material.opacity = 0.35 + Math.sin(performance.now() * 0.0015) * 0.2;

    // rain
    this.rain.material.opacity = rain * 0.45;
    if (rain > 0.02) {
      this.rain.position.set(camera.position.x, camera.position.y - 25, camera.position.z);
      const p = this.rain.geometry.attributes.position.array;
      for (let i = 0; i < p.length; i += 6) {
        p[i + 1] -= dt * 45; p[i + 4] -= dt * 45;
        if (p[i + 4] < 0) { p[i + 1] += 50; p[i + 4] += 50; }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }

    // markers bobbing
    const tt = performance.now() * 0.001;
    for (const m of this.markers) {
      m.iconSprite.position.y = 6.5 + Math.sin(tt * 2 + m.x) * 0.35;
      m.ring.material.opacity = 0.55 + Math.sin(tt * 3) * 0.3;
      m.ring.scale.setScalar(1 + Math.sin(tt * 3) * 0.06);
    }

    // environment reflections refresh
    this.envTimer -= dt;
    if (this.envTimer <= 0 && (Math.abs(minutes - this.lastEnvT) > 20 || Math.abs(rain - (this.lastEnvRain || 0)) > 0.1)) {
      this.envTimer = 2;
      this.lastEnvT = minutes; this.lastEnvRain = rain;
      const old = this.envRT;
      this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 200);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.25 + day * 0.75;
      if (old) old.dispose();
    }

    this.traffic.update(dt, focus);
    this.peds.update(dt);
    if (this.yacht) { this.yacht.position.y = this.yachtSpot.y + Math.sin(performance.now() * 0.0012) * 0.25; this.yacht.rotation.z = Math.sin(performance.now() * 0.0009) * 0.03; }
  }

  addYacht() {
    if (this.yacht) return;
    const g = new THREE.Group();
    const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 });
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 1.2, 3, 16, 1), white);
    hull.scale.set(1, 1, 4.5); hull.position.y = 0.6; g.add(hull);
    const deck = new THREE.Mesh(new THREE.RoundedBoxGeometry(5, 2.2, 14, 3, 0.4), white); deck.position.set(0, 2.6, -1); g.add(deck);
    const glass = new THREE.Mesh(new THREE.RoundedBoxGeometry(5.1, 1.0, 10, 2, 0.3), new THREE.MeshPhysicalMaterial({ color: 0x0d1b2a, metalness: 0.9, roughness: 0.05 }));
    glass.position.set(0, 2.9, -0.5); g.add(glass);
    const top = new THREE.Mesh(new THREE.RoundedBoxGeometry(4, 1.6, 7, 3, 0.4), white); top.position.set(0, 4.5, -2); g.add(top);
    g.position.copy(this.yachtSpot); g.rotation.y = Math.PI / 2;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.scene.add(g); this.yacht = g;
  }

  // ── minimap ──
  buildMinimapBase() {
    const S = 1024; this.mapMin = -HALF - 70; this.mapMax = IX + IR + 40; this.mapScale = S / (this.mapMax - this.mapMin);
    const c = document.createElement('canvas'); c.width = c.height = S; const ctx = c.getContext('2d');
    const P = v => (v - this.mapMin) * this.mapScale;
    ctx.fillStyle = '#2d4a2b'; ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#1b5f8c'; ctx.fillRect(P(HALF + 60), 0, S, S);
    ctx.fillStyle = '#d9bf85'; ctx.fillRect(P(HALF + 7), 0, P(HALF + 61) - P(HALF + 7), S);
    ctx.fillStyle = '#c9b07a'; ctx.beginPath(); ctx.arc(P(IX), P(0), IR * this.mapScale, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f7a3a'; ctx.beginPath(); ctx.arc(P(IX), P(0), (IR - 6) * this.mapScale, 0, 7); ctx.fill();
    ctx.fillStyle = '#ccc'; ctx.fillRect(P(HALF + 58), P(-4), P(IX - IR) - P(HALF + 58) + 4, 8 * this.mapScale);
    ctx.fillStyle = '#3b3f46'; ctx.fillRect(P(-HALF - 7), P(-HALF - 7), (N * CELL + 14) * this.mapScale, (N * CELL + 14) * this.mapScale);
    const dcol = { slum: '#7a6347', industrial: '#6b7280', rich: '#4d8b46', downtown: '#8a95a5', commercial: '#9aa3ad', residential: '#a8a29e', park: '#4c8c3a' };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      ctx.fillStyle = dcol[district(i, j)]; ctx.fillRect(P(blockC(i) - BLOCK / 2), P(blockC(j) - BLOCK / 2), BLOCK * this.mapScale, BLOCK * this.mapScale);
    }
    ctx.fillStyle = 'rgba(30,35,45,0.75)';
    for (const b of this.colliders) if (b.h > 2 && (b.maxX - b.minX) > 2) ctx.fillRect(P(b.minX), P(b.minZ), (b.maxX - b.minX) * this.mapScale, (b.maxZ - b.minZ) * this.mapScale);
    this.mapBase = c;
  }
}

// ───────────── Traffic ─────────────
class Traffic {
  constructor(world, n) {
    this.w = world; this.cars = [];
    const colors = [0xe63946, 0xf1faee, 0x457b9d, 0x1d3557, 0x2a9d8f, 0xe9c46a, 0x8d99ae, 0x6a4c93, 0x111111, 0xc0c0c0];
    for (let k = 0; k < n; k++) {
      const r = Math.random();
      const mdl = r < 0.18 ? makeRickshaw() : r < 0.3 ? makeCar('taxi', 0xffd60a) : r < 0.36 ? makeBus()
        : makeCar(['hatch', 'sedan', 'suv'][(Math.random() * 3) | 0], colors[(Math.random() * colors.length) | 0]);
      const a = [(Math.random() * (N + 1)) | 0, (Math.random() * (N + 1)) | 0];
      const car = { mdl, a, b: null, t: Math.random(), speed: 0, max: (mdl.len > 8 ? 9 : 11) + Math.random() * 5, pos: new THREE.Vector3(), heading: 0, dir: new THREE.Vector2() };
      car.b = this.next(car.a, null);
      this.place(car, true);
      world.scene.add(mdl.group); this.cars.push(car);
    }
  }
  next(a, prev) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [a[0] + dx, a[1] + dz])
      .filter(([x, z]) => x >= 0 && z >= 0 && x <= N && z <= N && !(prev && x === prev[0] && z === prev[1]));
    return opts[(Math.random() * opts.length) | 0];
  }
  place(car, snap) {
    const ax = roadLine(car.a[0]), az = roadLine(car.a[1]), bx = roadLine(car.b[0]), bz = roadLine(car.b[1]);
    const dx = Math.sign(bx - ax), dz = Math.sign(bz - az);
    car.dir.set(dx, dz);
    const off = 3.4; // drive on the left
    const tx = ax + (bx - ax) * car.t + dz * off, tz = az + (bz - az) * car.t - dx * off;
    if (snap) car.pos.set(tx, 0.1, tz);
    return [tx, tz, Math.atan2(dx, dz)];
  }
  update(dt, player) {
    for (const car of this.cars) {
      let target = car.max;
      const fx = car.dir.x, fz = car.dir.y;
      const look = 6 + car.mdl.len;
      const chk = (px, pz, lat) => { const dx = px - car.pos.x, dz = pz - car.pos.z, f = dx * fx + dz * fz, l = Math.abs(-dx * fz + dz * fx); return f > 0 && f < look && l < lat; };
      if (chk(player.x, player.z, 2.6)) target = 0;
      else for (const o of this.cars) if (o !== car && o.dir.x * fx + o.dir.y * fz > 0.5 && chk(o.pos.x, o.pos.z, 1.8)) { target = 0; break; }
      if (car.t > 0.8 || car.t < 0.1) target = Math.min(target, car.max * 0.55);
      car.speed += (target - car.speed) * Math.min(1, dt * (target < car.speed ? 5 : 1.5));
      car.t += car.speed * dt / CELL;
      if (car.t >= 1) { car.t -= 1; const prev = car.a; car.a = car.b; car.b = this.next(car.a, prev); }
      const [tx, tz, hd] = this.place(car, false);
      const k = Math.min(1, dt * 6);
      car.pos.x += (tx - car.pos.x) * k; car.pos.z += (tz - car.pos.z) * k;
      let d = hd - car.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); car.heading += d * Math.min(1, dt * 5);
      car.mdl.group.position.copy(car.pos); car.mdl.group.rotation.y = car.heading;
      for (const w of car.mdl.wheels) w.children.forEach(c => (c.rotation.x += car.speed * dt * 2.6));
    }
  }
}

// ───────────── Pedestrians ─────────────
class Pedestrians {
  constructor(world, n) {
    this.list = [];
    const shirts = [0xe63946, 0x457b9d, 0xf4a261, 0x2a9d8f, 0xffffff, 0x6a4c93, 0xffb703, 0x3a5a40, 0xff70a6, 0x1d3557];
    const skins = [0x8d5524, 0xc68642, 0xe0ac69, 0xf1c27d, 0x6b4226];
    for (let k = 0; k < n; k++) {
      const h = makeHuman({ shirt: shirts[k % shirts.length], pants: [0x22223b, 0x3d405b, 0x264653, 0x5e503f][k % 4], skin: skins[k % skins.length], hair: k % 7 === 0 ? 0x6b6b6b : 0x111111 });
      const i = (Math.random() * N) | 0, j = (Math.random() * N) | 0, e = BLOCK / 2 - 1.8;
      const cx = blockC(i), cz = blockC(j);
      const corners = [[cx - e, cz - e], [cx + e, cz - e], [cx + e, cz + e], [cx - e, cz + e]];
      if (Math.random() < 0.5) corners.reverse();
      const p = { h, corners, idx: (Math.random() * 4) | 0, pos: new THREE.Vector3(...[corners[0][0], 0.12, corners[0][1]]), speed: 1.2 + Math.random() * 0.8, phase: Math.random() * 6 };
      p.pos.set(corners[p.idx][0], 0.12, corners[p.idx][1]);
      h.group.scale.setScalar(0.92 + Math.random() * 0.16);
      world.scene.add(h.group); this.list.push(p);
    }
  }
  update(dt) {
    for (const p of this.list) {
      const t = p.corners[(p.idx + 1) % 4], dx = t[0] - p.pos.x, dz = t[1] - p.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { p.idx = (p.idx + 1) % 4; continue; }
      p.pos.x += dx / d * p.speed * dt; p.pos.z += dz / d * p.speed * dt;
      p.phase += dt * p.speed * 4.5;
      p.h.group.position.copy(p.pos); p.h.group.rotation.y = Math.atan2(dx, dz);
      animateHuman(p.h, p.phase, 1);
    }
  }
}
