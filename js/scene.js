// ───────────────────────────────────────────────────────────
//  3D diorama: your home, ride and character — upgrades as you get rich
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { makeHuman, animateHuman, makeVehicle, HEAD_MAT, TAIL_MAT, paint } from './models.js';
import { VEHICLES } from './data.js';

// ── texture helpers ──
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function noise(ctx, w, h, n, a = 0.08) { for (let k = 0; k < n; k++) { ctx.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
const FAC = {
  glass: { wall: '#22303d', win: ['#5f8fb5', '#86b4d8', '#4b7499'], ww: 0.94, wh: 0.9, lit: 0.45, metal: 0.7, rough: 0.12, tile: [3, 3.6] },
  office: { wall: '#9aa3ad', win: ['#2d3e50', '#41566b'], ww: 0.7, wh: 0.55, lit: 0.4, metal: 0.2, rough: 0.5, tile: [3, 3.5] },
  brick: { wall: '#8c3b2a', win: ['#2b3440', '#38424f'], ww: 0.5, wh: 0.55, lit: 0.4, metal: 0, rough: 0.9, tile: [3, 3.2], brick: true },
  aptA: { wall: '#e9d8a6', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2] },
  aptB: { wall: '#f4acb7', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2] },
  aptC: { wall: '#a8dadc', win: ['#33415c', '#3d4c6b'], ww: 0.45, wh: 0.5, lit: 0.5, metal: 0, rough: 0.85, tile: [3, 3.2] },
  modern: { wall: '#f1f1ee', win: ['#1d2731', '#24313d'], ww: 0.8, wh: 0.7, lit: 0.55, metal: 0.1, rough: 0.4, tile: [3.5, 3.6] },
  white: { wall: '#dcdcdc', win: ['#27313b'], ww: 0.5, wh: 0.6, lit: 0.55, metal: 0, rough: 0.6, tile: [3, 3.5] },
};
const facadeMats = {};
function facade(key) {
  if (facadeMats[key]) return facadeMats[key];
  const f = FAC[key], S = 256, C = 32;
  const map = canvasTex(S, S, ctx => {
    ctx.fillStyle = f.wall; ctx.fillRect(0, 0, S, S);
    if (f.brick) for (let y = 0; y < S; y += 6) for (let x = (y / 6) % 2 ? -6 : 0; x < S; x += 12) { ctx.fillStyle = `hsl(${8 + Math.random() * 8},50%,${28 + Math.random() * 10}%)`; ctx.fillRect(x + 1, y + 1, 10, 4); }
    noise(ctx, S, S, 3000, 0.05);
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
      const w = C * f.ww, h = C * f.wh, x = cx * C + (C - w) / 2, y = cy * C + (C - h) / 2;
      ctx.fillStyle = f.win[(Math.random() * f.win.length) | 0]; ctx.fillRect(x, y, w, h);
      const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.5, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
  });
  const em = canvasTex(S, S, ctx => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
    const cols = ['#ffd48a', '#ffe8b5', '#fff2d6', '#cfe6ff'];
    for (let cy = 0; cy < 8; cy++) for (let cx = 0; cx < 8; cx++) {
      if (Math.random() > f.lit) continue;
      const w = C * f.ww, h = C * f.wh; ctx.fillStyle = cols[(Math.random() * 4) | 0];
      ctx.fillRect(cx * C + (C - w) / 2, cy * C + (C - h) / 2, w, h);
    }
  });
  return (facadeMats[key] = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: f.rough, metalness: f.metal }));
}
function wallBox(w, h, d, key) {
  const f = FAC[key], g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let fc = 0; fc < 6; fc++) for (let k = 0; k < 4; k++) { const i = fc * 4 + k; uv.setXY(i, uv.getX(i) * dims[fc][0] / (f.tile[0] * 8), uv.getY(i) * dims[fc][1] / (f.tile[1] * 8)); }
  return g;
}
function uvScale(g, sx, sy) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return g; }

const M = {};
function mats() {
  if (M.done) return M;
  M.concrete = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#a7a9ac'; c.fillRect(0, 0, w, h); noise(c, w, h, 6000, 0.06); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } }), roughness: 0.9 });
  M.asphalt = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#34373c'; c.fillRect(0, 0, w, h); noise(c, w, h, 14000, 0.07); }), roughness: 0.85 });
  M.grass = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4c8c3a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { c.fillStyle = `hsl(${85 + Math.random() * 30},${40 + Math.random() * 25}%,${25 + Math.random() * 18}%)`; c.fillRect(Math.random() * w, Math.random() * h, 1, 3); } }), roughness: 1 });
  M.sand = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e3c98f'; c.fillRect(0, 0, w, h); noise(c, w, h, 12000, 0.08); }), roughness: 1 });
  M.dirt = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#7a6347'; c.fillRect(0, 0, w, h); noise(c, w, h, 4000, 0.1); }), roughness: 1 });
  M.tin = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#8a8f96'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x, 0, 3, h); } for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(140,70,20,${Math.random() * .4})`; c.fillRect(Math.random() * w, Math.random() * h, 20, 14); } }), roughness: 0.6, metalness: 0.5 });
  M.tinBlue = M.tin.clone(); M.tinBlue.color.set(0x7aa7d9);
  M.tinRed = M.tin.clone(); M.tinRed.color.set(0xd98a7a);
  M.roof = new THREE.MeshStandardMaterial({ color: 0x5c5f66, roughness: 0.95 });
  M.white = new THREE.MeshStandardMaterial({ color: 0xd2cfc8, roughness: 0.6 });
  M.marble = new THREE.MeshPhysicalMaterial({ color: 0xd8d3c8, roughness: 0.3, clearcoat: 0.4 });
  M.gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.22, emissive: 0x332200 });
  M.wood = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
  M.card = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 1 });
  M.tarp = new THREE.MeshStandardMaterial({ color: 0x1e6fd9, roughness: 0.7, side: THREE.DoubleSide });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0x1d3a52, metalness: 0.8, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
  M.pool = new THREE.MeshStandardMaterial({ color: 0x29b6f6, emissive: 0x0277bd, emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.2 });
  M.hedge = new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: 1, flatShading: true });
  M.leaf = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.85, flatShading: true });
  M.trunk = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 1 });
  M.lamp = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffd27a, emissiveIntensity: 0 });
  M.pole = new THREE.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0.7, roughness: 0.4 });
  M.fire = new THREE.MeshStandardMaterial({ color: 0xff7a00, emissive: 0xff5500, emissiveIntensity: 3, transparent: true, opacity: 0.9 });
  M.done = true; return M;
}

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true; return m;
}
function tree(g, x, z, s = 1) {
  g.add(mesh(new THREE.CylinderGeometry(0.2 * s, 0.32 * s, 2.6 * s, 6), M.trunk, x, 1.3 * s, z));
  const c = mesh(new THREE.IcosahedronGeometry(1.8 * s, 1), M.leaf, x, 3.4 * s, z); g.add(c);
  g.add(mesh(new THREE.IcosahedronGeometry(1.2 * s, 1), M.leaf, x + 0.3 * s, 4.6 * s, z));
}
function palm(g, x, z, s = 1) {
  const t = mesh(new THREE.CylinderGeometry(0.15 * s, 0.28 * s, 7 * s, 7), M.trunk, x, 3.5 * s, z); t.rotation.z = 0.08; g.add(t);
  for (let k = 0; k < 7; k++) {
    const l = mesh(new THREE.ConeGeometry(0.7 * s, 3.6 * s, 4), M.leaf, 0, 0, 0);
    l.geometry.rotateX(Math.PI / 2); l.geometry.translate(0, 0, 1.8 * s);
    l.position.set(x + 0.3, 7 * s, z); l.rotation.set(0.5, k / 7 * Math.PI * 2, 0, 'YXZ'); l.scale.y = 0.3; g.add(l);
  }
}
function lampPost(g, x, z, lights) {
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.13, 6, 8), M.pole, x, 3, z));
  g.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4), M.pole, x, 6, z + 0.6));
  g.add(mesh(new THREE.BoxGeometry(0.45, 0.16, 0.8), M.lamp, x, 5.9, z + 1.2, false));
  const l = new THREE.PointLight(0xffc977, 0, 18, 1.8); l.position.set(x, 5.6, z + 1.2); g.add(l); lights.push(l);
}

// ───────────── the diorama ─────────────
export class Diorama {
  constructor(renderer) {
    this.renderer = renderer; mats();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
    this.lights = []; this.fires = [];
    this.night = 0; this.homeId = null; this.vehId = null;
    this.coins = []; this.t = 0;
    this.camPos = new THREE.Vector3(0, 5, 14); this.camLook = new THREE.Vector3(0, 2, 0);
    this.camGoalPos = this.camPos.clone(); this.camGoalLook = this.camLook.clone();
    this.buildSky(); this.buildBackdrop();
    this.home = new THREE.Group(); this.scene.add(this.home);
    this.human = makeHuman({ shirt: 0x8d6e63, pants: 0x4e4e50, skin: 0xb5764a, hair: 0x111111, shoes: 0x3e2723 });
    this.scene.add(this.human.group);
    this.bowl = mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.9, roughness: 0.3 }), 0, 0.06, 0.6);
    this.human.group.add(this.bowl);
    this.buildCoins(); this.buildFamily();
    this.tapAnim = 0; this.sleeping = false;
  }

  buildSky() {
    this.sky = {
      top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() }, night: { value: 0 },
    };
    const m = new THREE.ShaderMaterial({
      uniforms: this.sky, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 top, horizon, sunColor, sunDir; uniform float night; varying vec3 vDir;
        void main(){ vec3 d = normalize(vDir); float h = d.y;
          vec3 col = mix(horizon, top, pow(clamp(h,0.,1.), .55)); col = mix(col, horizon*.5, smoothstep(0.,-.3,h));
          float s = max(dot(d, normalize(sunDir)), 0.);
          col += sunColor * (pow(s, 900.) * 30. + pow(s, 14.) * .45 + pow(s, 3.) * .08);
          float mo = max(dot(d, -normalize(sunDir)), 0.);
          col += vec3(.85,.9,1.) * night * (smoothstep(.9993,.9996,mo)*2.5 + pow(mo,40.)*.12);
          gl_FragColor = vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), m); this.skyMesh.frustumCulled = false; this.scene.add(this.skyMesh);
    const sg = new THREE.BufferGeometry(), sp = [];
    for (let k = 0; k < 1500; k++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) + 0.05; v.normalize().multiplyScalar(1400); sp.push(v.x, v.y, v.z); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
    this.scene.add(new THREE.Points(sg, this.starMat));
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m));
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const c = this.sun.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 300;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04; this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xcfe8ff, 0x4a4030, 0.8); this.scene.add(this.hemi);
    this.scene.fog = new THREE.Fog(0xbfe3ff, 120, 900);
  }

  buildBackdrop() {
    // city skyline ring
    this.city = new THREE.Group(); this.scene.add(this.city);
    const keys = ['glass', 'office', 'aptA', 'aptB', 'aptC', 'brick', 'modern'];
    for (let k = 0; k < 140; k++) {
      const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 150;
      const x = Math.cos(a) * r, z = Math.sin(a) * r - 40;
      if (z > -20 && Math.abs(x) < 40) continue;
      const near = r < 110, key = near ? keys[(Math.random() * keys.length) | 0] : (Math.random() < 0.6 ? 'glass' : 'office');
      const w = 10 + Math.random() * 12, h = (near ? 10 : 30) + Math.random() * (near ? 40 : 110);
      const b = mesh(wallBox(w, h, w, key), facade(key), x, h / 2, z); b.castShadow = false; this.city.add(b);
    }
    const mm = new THREE.MeshStandardMaterial({ color: 0x4a5d4f, roughness: 1, flatShading: true });
    for (let k = 0; k < 26; k++) {
      const a = k / 26 * Math.PI * 2, r = 650 + Math.random() * 200, h = 80 + Math.random() * 160;
      this.scene.add(mesh(new THREE.ConeGeometry(90 + Math.random() * 100, h, 7, 2), mm, Math.cos(a) * r, h / 2 - 5, Math.sin(a) * r, false));
    }
    this.ground = mesh(uvScale(new THREE.PlaneGeometry(3000, 3000), 300, 300), M.grass.clone(), 0, -0.05, 0, false);
    this.ground.material.map = M.grass.map.clone(); this.ground.material.map.repeat.set(1, 1);
    this.ground.rotation.x = -Math.PI / 2; this.scene.add(this.ground);
    this.road = mesh(uvScale(new THREE.PlaneGeometry(400, 14), 40, 1.4), M.asphalt, 0, -0.02, 9, false);
    this.road.rotation.x = -Math.PI / 2; this.scene.add(this.road);
    const dash = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
    for (let x = -200; x < 200; x += 6) { const d = mesh(new THREE.BoxGeometry(3, 0.02, 0.2), dash, x, 0, 9, false); this.road.parent.add(d); this.roadDash = this.roadDash || []; this.roadDash.push(d); }
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x0f6a99, roughness: 0.06, metalness: 0.2 });
    this.water = mesh(new THREE.PlaneGeometry(4000, 4000), this.waterMat, 0, -0.4, 0, false);
    this.water.rotation.x = -Math.PI / 2; this.water.visible = false; this.scene.add(this.water);
    // passing traffic
    this.cars = [];
  }

  // ── home builders ──
  setHome(id) {
    if (id === this.homeId) return;
    this.homeId = id;
    this.home.clear(); this.lights.length = 0; this.fires.length = 0;
    const g = this.home;
    this.city.position.y = 0; this.city.visible = true; this.water.visible = false; this.ground.visible = true;
    this.road.visible = true; (this.roadDash || []).forEach(d => (d.visible = true));
    const slab = (w, d, mat = M.concrete, y = 0.1) => g.add(mesh(uvScale(new THREE.BoxGeometry(w, 0.2, d), w / 6, d / 6), mat, 0, y, 0, false));
    let cam = { pos: [0, 4.2, 13], look: [0, 1.6, -1] };
    let charPos = [0, 0.2, 2.5], vehPos = [5.2, 0.2, 2.2, -0.7];
    switch (id) {
      case 'footpath': {
        slab(30, 12, M.concrete); g.children[0].position.z = 1;
        const wall = mesh(uvScale(new THREE.BoxGeometry(30, 4, 0.6), 6, 1), facade('brick'), 0, 2.2, -4.5); g.add(wall);
        const tent = mesh(new THREE.ConeGeometry(2.2, 2.2, 4, 1, true), M.tarp, -3.2, 1.3, -2.2); tent.rotation.y = Math.PI / 4; g.add(tent);
        g.add(mesh(new THREE.BoxGeometry(1.2, 0.7, 1), M.card, 2.6, 0.55, -2.8), mesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), M.card, 3.4, 0.45, -2.2), mesh(new THREE.BoxGeometry(1.8, 0.08, 1), M.card, -0.8, 0.24, -1.5));
        // little fire in a drum
        g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 12, 1, true), M.pole, -5.5, 0.6, 0.2));
        const fire = mesh(new THREE.ConeGeometry(0.3, 0.8, 8), M.fire, -5.5, 1.3, 0.2, false); g.add(fire); this.fires.push(fire);
        const fl = new THREE.PointLight(0xff7a20, 6, 10, 1.6); fl.position.set(-5.5, 1.8, 0.2); g.add(fl); this.fireLight = fl;
        lampPost(g, 7, -3, this.lights);
        cam = { pos: [0, 3.8, 11], look: [0, 1.4, -1] };
        break;
      }
      case 'shack': {
        g.add(mesh(uvScale(new THREE.BoxGeometry(34, 0.2, 14), 6, 3), M.dirt, 0, 0.08, 0, false));
        const sh = (x, z, w, d, h, mat) => { g.add(mesh(new THREE.BoxGeometry(w, h, d), mat, x, h / 2, z)); const r = mesh(new THREE.BoxGeometry(w + 0.6, 0.12, d + 0.6), M.tin, x, h + 0.1, z); r.rotation.x = 0.08; g.add(r); };
        sh(0, -3, 5, 4, 3, M.tinBlue);
        g.add(mesh(new THREE.BoxGeometry(1.1, 2, 0.1), M.wood, 0, 1, -0.95));
        sh(-7, -5, 5, 4.5, 2.7, M.tinRed); sh(7, -4.5, 4.5, 4, 3.2, M.tin); sh(-12, -3, 4, 4, 2.6, M.tinBlue); sh(12, -3.5, 4, 4, 2.8, M.tinRed);
        // clothes line
        g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 6, 4), M.pole, -4.2, 2.3, -0.3)).children;
        g.children[g.children.length - 1].rotation.z = Math.PI / 2;
        [0xe63946, 0xffd166, 0x118ab2].forEach((c, k) => g.add(mesh(new THREE.BoxGeometry(0.6, 0.8, 0.02), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide }), -6 + k * 1.3, 1.85, -0.3)));
        lampPost(g, 9, 1, this.lights);
        cam = { pos: [0, 4.2, 12.5], look: [0, 1.6, -1.5] };
        break;
      }
      case 'room': {
        slab(36, 14);
        g.add(mesh(wallBox(18, 10, 7, 'aptB'), facade('aptB'), 0, 5.1, -5));
        g.add(mesh(new THREE.BoxGeometry(18.6, 0.5, 7.6), M.roof, 0, 10.3, -5));
        for (let f = 1; f < 3; f++) { g.add(mesh(new THREE.BoxGeometry(18, 0.2, 1.4), M.roof, 0, f * 3.4, -0.9)); g.add(mesh(new THREE.BoxGeometry(18, 0.9, 0.08), M.pole, 0, f * 3.4 + 0.5, -0.25)); }
        g.add(mesh(new THREE.BoxGeometry(1.4, 2.4, 0.1), M.wood, 0, 1.3, -1.45));
        tree(g, -11, -2); lampPost(g, 10, 0.5, this.lights);
        cam = { pos: [0, 4.6, 15], look: [0, 2.4, -2] };
        break;
      }
      case 'flat': {
        slab(40, 18);
        g.add(mesh(wallBox(16, 28, 10, 'aptC'), facade('aptC'), -2, 14.1, -9));
        g.add(mesh(wallBox(12, 20, 10, 'aptA'), facade('aptA'), 13, 10.1, -10));
        g.add(mesh(new THREE.BoxGeometry(16.6, 0.6, 10.6), M.roof, -2, 28.4, -9));
        g.add(mesh(uvScale(new THREE.BoxGeometry(10, 0.3, 5), 2, 1), M.grass, -10, 0.15, -1, false));
        g.add(mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), M.white, -3, 1.2, 1), mesh(new THREE.BoxGeometry(0.4, 2.4, 0.4), M.white, 3, 1.2, 1), mesh(new THREE.BoxGeometry(6.4, 0.5, 0.4), M.white, 0, 2.6, 1));
        tree(g, -12, -1, 0.9); tree(g, -8, -1.5, 0.8); lampPost(g, 9, 1, this.lights);
        cam = { pos: [0, 5.5, 17], look: [0, 3.5, -3] };
        break;
      }
      case 'villa': {
        this.city.position.y = 0;
        g.add(mesh(uvScale(new THREE.BoxGeometry(44, 0.3, 26), 6, 4), M.grass, 0, 0.1, -3, false));
        g.add(mesh(new THREE.BoxGeometry(18, 4.2, 9), M.white, -2, 2.2, -9));
        g.add(mesh(new THREE.BoxGeometry(11, 4, 8), M.white, 3, 6.3, -9.5));
        g.add(mesh(new THREE.BoxGeometry(8, 3.4, 0.15), M.glass, -5, 2.1, -4.45), mesh(new THREE.BoxGeometry(6, 3, 0.15), M.glass, 3, 6.3, -5.45));
        g.add(mesh(new THREE.BoxGeometry(18.6, 0.3, 9.6), M.roof, -2, 4.4, -9), mesh(new THREE.BoxGeometry(11.6, 0.3, 8.6), M.roof, 3, 8.4, -9.5));
        g.add(mesh(new THREE.BoxGeometry(9, 0.3, 4.5), M.white, -9, 0.2, -1.5, false), mesh(new THREE.BoxGeometry(8, 0.32, 3.6), M.pool, -9, 0.25, -1.5, false));
        palm(g, -16, -6); palm(g, 14, -7); palm(g, 17, -2, 0.85);
        for (let x = -20; x <= 20; x += 2.5) g.add(mesh(new THREE.BoxGeometry(2.3, 1.2, 1), M.hedge, x, 0.6, -15.5));
        lampPost(g, 11, 2, this.lights); lampPost(g, -13, 3, this.lights);
        cam = { pos: [-1, 5.5, 17], look: [0, 3, -4] };
        break;
      }
      case 'penthouse': {
        this.city.position.y = -150; this.ground.visible = false; this.road.visible = false; (this.roadDash || []).forEach(d => (d.visible = false));
        this.water.visible = true; this.water.position.y = -150;
        g.add(mesh(uvScale(new THREE.BoxGeometry(36, 1, 22), 8, 5), M.marble, 0, -0.4, -3));
        g.add(mesh(wallBox(36, 150, 22, 'glass'), facade('glass'), 0, -75.9, -3, false));
        g.add(mesh(new THREE.BoxGeometry(20, 5, 8), M.glass, -3, 2.6, -10), mesh(new THREE.BoxGeometry(20.6, 0.4, 8.6), M.white, -3, 5.2, -10));
        for (const [x, z, w, d] of [[0, 7.9, 36, 0.1], [-17.9, -3, 0.1, 22], [17.9, -3, 0.1, 22]]) g.add(mesh(new THREE.BoxGeometry(w, 1.1, d), M.glass, x, 0.65, z, false));
        g.add(mesh(new THREE.CylinderGeometry(2, 2, 0.6, 24), M.white, 10, 0.3, -4), mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.62, 24), M.pool, 10, 0.32, -4, false));
        g.add(mesh(new THREE.BoxGeometry(2, 0.5, 0.9), M.wood, -10, 0.3, 1), mesh(new THREE.BoxGeometry(2, 0.5, 0.9), M.wood, -7, 0.3, 1));
        lampPost(g, 14, 3, this.lights);
        charPos = [0, 0.1, 2.5]; vehPos = [5.5, 0.1, 2, -0.7];
        cam = { pos: [-4, 6, 16], look: [0, 1, -3] };
        break;
      }
      case 'mansion': {
        g.add(mesh(uvScale(new THREE.BoxGeometry(70, 0.3, 40), 10, 6), M.grass, 0, 0.1, -8, false));
        g.add(mesh(uvScale(new THREE.BoxGeometry(6, 0.32, 24), 1, 4), M.marble, 0, 0.12, -4, false));
        g.add(mesh(new THREE.BoxGeometry(30, 12, 12), M.marble, 0, 6, -19));
        g.add(mesh(new THREE.BoxGeometry(9, 9, 12), M.marble, -18, 4.5, -17), mesh(new THREE.BoxGeometry(9, 9, 12), M.marble, 18, 4.5, -17));
        g.add(mesh(new THREE.SphereGeometry(5.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.gold, 0, 12, -19));
        g.add(mesh(new THREE.BoxGeometry(30, 1.5, 5), M.marble, 0, 11, -11.5));
        for (let k = 0; k < 8; k++) g.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 10, 16), M.marble, -10.5 + k * 3, 5, -11));
        for (let w = 0; w < 5; w++) for (const y of [3, 8]) g.add(mesh(new THREE.BoxGeometry(1.4, 2.2, 0.1), M.glass, -12 + w * 6, y, -12.95, false));
        g.add(mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.8, 32), M.marble, -10, 0.4, -3), mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.82, 32), M.pool, -10, 0.42, -3, false), mesh(new THREE.CylinderGeometry(0.3, 0.5, 3, 12), M.marble, -10, 1.5, -3), mesh(new THREE.SphereGeometry(0.6, 16, 12), M.gold, -10, 3.2, -3));
        for (let x = -30; x <= 30; x += 3) if (Math.abs(x) > 4) g.add(mesh(new THREE.BoxGeometry(2.8, 1.4, 1.2), M.hedge, x, 0.7, 5));
        palm(g, -24, -8); palm(g, 24, -8); palm(g, -26, -1, 0.9); palm(g, 26, -2, 0.9);
        g.add(mesh(new THREE.CylinderGeometry(5, 5, 0.25, 32), M.roof, 16, 0.15, -3, false));
        lampPost(g, 4.5, 2, this.lights); lampPost(g, -4.5, 2, this.lights);
        charPos = [0, 0.3, 2]; vehPos = [6, 0.25, 1, -0.6];
        cam = { pos: [0, 7.5, 22], look: [0, 4, -6] };
        break;
      }
      case 'island': {
        this.city.visible = false; this.ground.visible = false; this.road.visible = false; (this.roadDash || []).forEach(d => (d.visible = false));
        this.water.visible = true; this.water.position.y = -0.4;
        g.add(mesh(uvScale(new THREE.CylinderGeometry(34, 42, 3, 48), 10, 1), M.sand, 0, -1.4, -6, false));
        g.add(mesh(uvScale(new THREE.CylinderGeometry(26, 26, 0.3, 48), 8, 8), M.grass, 0, 0.12, -9, false));
        g.add(mesh(new THREE.BoxGeometry(22, 5, 10), M.white, -2, 2.6, -16), mesh(new THREE.BoxGeometry(14, 4.5, 9), M.white, 4, 7.4, -16.5));
        g.add(mesh(new THREE.BoxGeometry(12, 4, 0.15), M.glass, -4, 2.6, -10.9), mesh(new THREE.BoxGeometry(8, 3.4, 0.15), M.glass, 4, 7.4, -11.9));
        g.add(mesh(new THREE.BoxGeometry(12, 0.3, 5), M.white, -12, 0.25, -5, false), mesh(new THREE.BoxGeometry(11, 0.32, 4), M.pool, -12, 0.28, -5, false));
        for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; palm(g, Math.cos(a) * 24, Math.sin(a) * 22 - 9, 0.9 + (k % 3) * 0.12); }
        g.add(mesh(new THREE.BoxGeometry(3, 0.4, 16), M.wood, 18, 0.1, 12));
        g.add(mesh(new THREE.CylinderGeometry(5, 5, 0.25, 32), M.roof, 13, 0.2, -12, false));
        lampPost(g, 5, 3, this.lights);
        charPos = [0, 0.3, 4]; vehPos = [6, 0.25, 2.5, -0.6];
        cam = { pos: [-6, 9, 26], look: [0, 3, -5] };
        break;
      }
    }
    this.charPos = charPos; this.vehPos = vehPos;
    this.human.group.position.set(...charPos);
    this.camGoalPos.set(...cam.pos); this.camGoalLook.set(...cam.look);
    this.vehId = null; // force re-place vehicle
    g.traverse(o => { if (o.isMesh && o.material === undefined) o.material = M.white; });
  }

  setVehicle(id) {
    if (id === this.vehId) return;
    this.vehId = id;
    if (this.veh) { this.scene.remove(this.veh.group); this.veh = null; }
    if (!id) return;
    const def = VEHICLES.find(v => v.id === id);
    this.veh = makeVehicle(def);
    const [x, y, z, r] = this.vehPos;
    if (id === 'heli') this.veh.group.position.set(this.homeId === 'mansion' ? 16 : this.homeId === 'island' ? 13 : -10, this.homeId === 'island' ? 0.3 : y, this.homeId === 'mansion' ? -3 : this.homeId === 'island' ? -12 : -3);
    else this.veh.group.position.set(x, y, z);
    this.veh.group.rotation.y = id === 'heli' ? 0.8 : r;
    this.scene.add(this.veh.group);
  }

  setYacht(on) {
    if (on && !this.yacht) {
      const g = new THREE.Group(), white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 });
      const hull = mesh(new THREE.CylinderGeometry(3, 1.2, 3, 16), white, 0, 0.5, 0); hull.scale.set(1, 1, 4.5); g.add(hull);
      g.add(mesh(new THREE.RoundedBoxGeometry(5, 2, 13, 3, 0.4), white, 0, 2.4, -1), mesh(new THREE.RoundedBoxGeometry(5.1, 0.9, 9, 2, 0.3), M.glass, 0, 2.7, -0.5), mesh(new THREE.RoundedBoxGeometry(4, 1.5, 6, 3, 0.4), white, 0, 4.2, -2));
      this.yacht = g; this.scene.add(g);
    }
    if (this.yacht) {
      this.yacht.visible = on;
      const isl = this.homeId === 'island';
      this.yacht.position.set(isl ? 24 : 40, -0.6, isl ? 14 : -60); this.yacht.rotation.y = isl ? 0 : 1.2;
      if (!isl && this.homeId !== 'villa') this.yacht.visible = false;
    }
  }

  setOutfit(items, job) {
    const h = this.human, it = id => items.includes(id);
    h.shirtM.color.set(it('suit') ? 0x1b263b : it('clothes') ? 0x2a9df4 : 0x8d6e63);
    h.pantsM.color.set(it('suit') ? 0x0d1b2a : it('clothes') ? 0x22223b : 0x4e4e50);
    h.acc.shades.visible = it('shades'); h.acc.chain.visible = it('chain'); h.acc.watch.visible = it('watch');
    h.acc.tie.visible = it('suit'); h.acc.ring.visible = it('ring'); h.acc.cap.visible = !it('clothes') && !it('suit');
    this.job = job; this.bowl.visible = job === 'beggar';
  }

  // ── tap coins ──
  buildCoins() {
    const geo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 20); geo.rotateX(Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1, roughness: 0.2, emissive: 0x6b4e00, emissiveIntensity: 0.8 });
    for (let k = 0; k < 60; k++) { const c = new THREE.Mesh(geo, m); c.visible = false; this.scene.add(c); this.coins.push({ m: c, v: new THREE.Vector3(), life: 0 }); }
  }
  burst(n = 4) {
    const p = this.human.group.position;
    for (let k = 0; k < n; k++) {
      const c = this.coins.find(c => c.life <= 0); if (!c) return;
      c.m.position.set(p.x, p.y + 1.6, p.z + 0.3); c.m.visible = true; c.life = 1.1;
      c.v.set((Math.random() - 0.5) * 5, 5 + Math.random() * 4, (Math.random() - 0.2) * 4);
    }
    this.tapAnim = 1;
  }
  setSleeping(on) { this.sleeping = on; }
  setAge(age) { this.human.group.scale.setScalar(0.74 + Math.min(1, Math.max(0, (age - 14) / 4)) * 0.26); }

  // ── partner, kids, pet ──
  buildFamily() {
    this.partner = makeHuman({ shirt: 0xd63384, pants: 0x6f42c1, skin: 0xc68642, hair: 0x2b1a10, shoes: 0x3e2723 });
    const hair = mesh(new THREE.BoxGeometry(0.5, 0.75, 0.22), new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.9 }), 0, 1.7, -0.16);
    this.partner.group.add(hair);
    this.kidH = [0x2a9df4, 0xffb703, 0x80ed99].map(c => { const k = makeHuman({ shirt: c, pants: 0x22223b, skin: 0xc68642 }); k.group.scale.setScalar(0.6); return k; });
    const dog = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: 0xb5835a, roughness: 0.9 });
    dog.add(mesh(new THREE.BoxGeometry(0.32, 0.3, 0.7), fur, 0, 0.42, 0), mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), fur, 0, 0.66, 0.42), mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), fur, 0, 0.6, 0.62));
    for (const [x, z] of [[-0.11, 0.26], [0.11, 0.26], [-0.11, -0.26], [0.11, -0.26]]) dog.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), fur, x, 0.15, z));
    this.dogTail = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), fur, 0, 0.55, -0.45); dog.add(this.dogTail);
    this.dog = dog;
    for (const o of [this.partner.group, ...this.kidH.map(k => k.group), dog]) { o.visible = false; this.scene.add(o); }
  }
  setFamily(partner, kids, pet) {
    this.partner.group.visible = !!partner;
    this.kidH.forEach((k, i) => (k.group.visible = i < kids));
    this.dog.visible = !!pet;
  }

  // ── per frame ──
  update(dt, dayFrac, w, h) {
    this.t += dt;
    // camera
    const aspect = w / h; this.camera.aspect = aspect;
    const portrait = aspect < 1;
    this.camera.fov = portrait ? 62 : 45;
    this.camera.updateProjectionMatrix();
    this.camPos.lerp(this.camGoalPos, 1 - Math.exp(-dt * 2.5)); this.camLook.lerp(this.camGoalLook, 1 - Math.exp(-dt * 2.5));
    const sway = Math.sin(this.t * 0.15) * 1.4;
    this.camera.position.set(this.camPos.x + sway, this.camPos.y + (portrait ? 1.5 : 0), this.camPos.z + (portrait ? 3 : 0));
    this.camera.lookAt(this.camLook.x, this.camLook.y + (portrait ? -0.2 : 0), this.camLook.z);

    // day/night
    const a = dayFrac * Math.PI * 2 - Math.PI / 2;
    const sunDir = new THREE.Vector3(Math.cos(a) * 0.7, Math.sin(a), 0.55).normalize();
    const sh = sunDir.y, day = THREE.MathUtils.smoothstep(sh, -0.12, 0.22);
    this.night = 1 - day;
    const sunset = Math.max(0, 1 - Math.abs(sh) / 0.3);
    const L = (x, y, k) => new THREE.Color(x).lerp(new THREE.Color(y), k);
    const hz = L(0x0a1226, 0xa9d6ff, day).lerp(new THREE.Color(0xff7a45), sunset * 0.7);
    this.sky.top.value.copy(L(0x02040c, 0x1f63c6, day)); this.sky.horizon.value.copy(hz);
    this.sky.sunDir.value.copy(sunDir); this.sky.night.value = this.night;
    this.sky.sunColor.value.copy(L(0xffa060, 0xfff1d6, Math.min(1, sh * 3 + 0.3))).multiplyScalar(sh > -0.1 ? 1 : 0);
    this.starMat.opacity = Math.max(0, this.night - 0.2);
    this.skyMesh.position.copy(this.camera.position);
    const isSun = sh > -0.05, ld = isSun ? sunDir : sunDir.clone().negate();
    this.sun.position.copy(ld).multiplyScalar(120); this.sun.target.position.set(0, 0, -3);
    this.sun.intensity = isSun ? 0.3 + day * 2.2 : 0.35;
    this.sun.color.copy(isSun ? L(0xffb070, 0xfff4e0, Math.min(1, sh * 2.5)) : new THREE.Color(0x9db4ff));
    this.hemi.intensity = 0.2 + day * 0.8; this.hemi.color.copy(L(0x31406b, 0xcfe8ff, day));
    this.scene.fog.color.copy(hz);
    const glow = THREE.MathUtils.smoothstep(this.night, 0.3, 0.9);
    for (const k in facadeMats) facadeMats[k].emissiveIntensity = glow * 1.1;
    M.lamp.emissiveIntensity = glow * 4; for (const l of this.lights) l.intensity = glow * 30;
    HEAD_MAT.emissiveIntensity = 0.4 + glow * 3; TAIL_MAT.emissiveIntensity = 0.6 + glow * 2;
    this.waterMat.color.copy(L(0x041a2c, 0x0f6a99, day));
    for (const f of this.fires) { f.scale.set(1 + Math.sin(this.t * 17) * 0.15, 1 + Math.sin(this.t * 23) * 0.25, 1); }
    if (this.fireLight) this.fireLight.intensity = 4 + Math.sin(this.t * 19) * 1.5 + glow * 6;

    if (Math.abs(dayFrac - (this.lastEnv ?? -1)) > 0.02) {
      this.lastEnv = dayFrac;
      const old = this.envRT; this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 200);
      this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = 0.25 + day * 0.75; old?.dispose();
    }

    // character
    const hm = this.human;
    if (this.job === 'beggar' && !this.sleeping) {
      hm.group.position.y = this.charPos[1] - 0.55;
      hm.legL.rotation.x = hm.legR.rotation.x = -1.45; hm.body.position.y = 0;
      hm.armR.rotation.x = -0.9 - this.tapAnim * 1.2; hm.armL.rotation.x = -0.4;
      hm.body.rotation.x = 0;
    } else if (this.sleeping) {
      hm.group.position.y = this.charPos[1] + 0.25; hm.body.rotation.x = -Math.PI / 2; hm.body.position.y = 0;
      hm.legL.rotation.x = hm.legR.rotation.x = 0; hm.armL.rotation.x = hm.armR.rotation.x = 0;
    } else {
      hm.group.position.y = this.charPos[1]; hm.body.rotation.x = 0;
      animateHuman(hm, 0, 0);
      hm.body.position.y = Math.sin(this.t * 2) * 0.015 + this.tapAnim * 0.12;
      hm.armR.rotation.x = -this.tapAnim * 2.4; hm.armL.rotation.x = -this.tapAnim * 0.8;
    }
    hm.group.rotation.y = Math.sin(this.t * 0.5) * 0.15;
    const [cx, cy, cz] = this.charPos;
    this.partner.group.position.set(cx + 1.15, cy, cz + 0.1); this.partner.group.rotation.y = -0.25 + Math.sin(this.t * 0.6) * 0.1;
    animateHuman(this.partner, 0, 0); this.partner.body.position.y = Math.sin(this.t * 2 + 1) * 0.015;
    this.kidH.forEach((k, i) => { k.group.position.set(cx - 0.9 - i * 0.7, cy, cz + 0.6 + (i % 2) * 0.4); k.group.rotation.y = 0.3; animateHuman(k, 0, 0); k.body.position.y = Math.abs(Math.sin(this.t * 3 + i)) * 0.06; });
    this.dog.position.set(cx + 0.6, cy, cz + 1.3); this.dog.rotation.y = 0.6 + Math.sin(this.t * 0.8) * 0.3; this.dogTail.rotation.y = Math.sin(this.t * 12) * 0.6;
    this.tapAnim = Math.max(0, this.tapAnim - dt * 4);

    for (const c of this.coins) {
      if (c.life <= 0) continue;
      c.life -= dt; c.v.y -= 18 * dt; c.m.position.addScaledVector(c.v, dt);
      c.m.rotation.y += dt * 12; c.m.rotation.x += dt * 5;
      if (c.life <= 0) c.m.visible = false;
    }
    if (this.veh?.rotor) { this.veh.rotor.rotation.y += dt * 0.4; }
    if (this.yacht?.visible) this.yacht.position.y = -0.6 + Math.sin(this.t * 1.2) * 0.2;
  }
}
