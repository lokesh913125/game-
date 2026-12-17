// Procedural low-poly / high-shine models: humans, cars, bikes, helicopter
import * as THREE from '../lib/three.bundle.js';

const cache = new Map();
export function mat(color, opts = {}) {
  const key = color + '|' + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...opts }));
  return cache.get(key);
}
export function paint(color) {
  const key = 'paint' + color;
  if (!cache.has(key)) cache.set(key, new THREE.MeshPhysicalMaterial({
    color, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08,
  }));
  return cache.get(key);
}
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x0d1b2a, metalness: 0.9, roughness: 0.05, clearcoat: 1 });
const TYRE = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
const RIM = new THREE.MeshStandardMaterial({ color: 0xcfd6dd, metalness: 1, roughness: 0.25 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15 });
export const HEAD_MAT = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c0, emissiveIntensity: 0.4 });
export const TAIL_MAT = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.6 });
const GOLD = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 1, roughness: 0.2 });

const G = {
  limb: new THREE.CapsuleGeometry(0.1, 0.5, 4, 8),
  arm: new THREE.CapsuleGeometry(0.07, 0.42, 4, 8),
  torso: new THREE.CapsuleGeometry(0.22, 0.36, 6, 12),
  head: new THREE.SphereGeometry(0.17, 20, 16),
  hair: new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
  hand: new THREE.SphereGeometry(0.075, 10, 8),
  shoe: new THREE.BoxGeometry(0.16, 0.1, 0.3),
};

// ───────────── Human ─────────────
export function makeHuman({ shirt = 0x3a86ff, pants = 0x22223b, skin = 0xc68642, hair = 0x1b1b1b, shoes = 0x222222 } = {}) {
  const g = new THREE.Group();
  const skinM = mat(skin, { roughness: 0.7 });
  const shirtM = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.8 });
  const pantsM = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.85 });
  const shoeM = mat(shoes, { roughness: 0.5 });

  const body = new THREE.Group(); g.add(body);
  const torso = new THREE.Mesh(G.torso, shirtM); torso.position.y = 1.27; torso.scale.set(1, 1, 0.68); body.add(torso);
  const head = new THREE.Mesh(G.head, skinM); head.position.y = 1.73; body.add(head);
  const hairM = new THREE.Mesh(G.hair, mat(hair, { roughness: 0.9 })); hairM.position.y = 1.75; hairM.rotation.x = -0.2; body.add(hairM);

  const mkLimb = (geo, m, x, y, len) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const l = new THREE.Mesh(geo, m); l.position.y = -len; pivot.add(l);
    body.add(pivot); return pivot;
  };
  const legL = mkLimb(G.limb, pantsM, -0.12, 0.95, 0.42);
  const legR = mkLimb(G.limb, pantsM, 0.12, 0.95, 0.42);
  for (const leg of [legL, legR]) { const s = new THREE.Mesh(G.shoe, shoeM); s.position.set(0, -0.88, 0.05); leg.add(s); }
  const armL = mkLimb(G.arm, shirtM, -0.31, 1.5, 0.3);
  const armR = mkLimb(G.arm, shirtM, 0.31, 1.5, 0.3);
  for (const arm of [armL, armR]) { const h = new THREE.Mesh(G.hand, skinM); h.position.y = -0.62; arm.add(h); }

  // accessories (hidden by default)
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.05), mat(0x050505, { metalness: 0.8, roughness: 0.1 }));
  shades.position.set(0, 1.75, 0.15); shades.visible = false; body.add(shades);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 8, 24), GOLD);
  chain.position.set(0, 1.5, 0.03); chain.rotation.x = Math.PI / 2 + 0.35; chain.visible = false; body.add(chain);
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), GOLD);
  watch.position.y = -0.52; watch.visible = false; armL.add(watch);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.02), mat(0xb5179e));
  tie.position.set(0, 1.32, 0.16); tie.visible = false; body.add(tie);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 16), mat(0x8d6e63));
  cap.position.set(0, 1.86, 0.02); cap.visible = false; body.add(cap);
  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.16), mat(0x8d6e63));
  capBrim.position.set(0, 1.83, 0.2); cap.add(capBrim); capBrim.position.set(0, -0.03, 0.18);
  const ring = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x99ddff, emissiveIntensity: 1.5, metalness: 1, roughness: 0 }));
  ring.position.set(0, -0.62, 0.07); ring.visible = false; armR.add(ring);

  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return { group: g, body, legL, legR, armL, armR, shirtM, pantsM, acc: { shades, chain, watch, tie, cap, ring } };
}

export function animateHuman(h, phase, amt, seated = false) {
  if (seated) {
    h.legL.rotation.x = h.legR.rotation.x = -1.35;
    h.armL.rotation.x = h.armR.rotation.x = -1.1;
    h.body.position.y = -0.35;
    return;
  }
  h.body.position.y = Math.abs(Math.sin(phase)) * 0.05 * amt;
  h.legL.rotation.x = Math.sin(phase) * 0.75 * amt;
  h.legR.rotation.x = -Math.sin(phase) * 0.75 * amt;
  h.armL.rotation.x = -Math.sin(phase) * 0.6 * amt;
  h.armR.rotation.x = Math.sin(phase) * 0.6 * amt;
}

// ───────────── Cars ─────────────
const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 20); wheelGeo.rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10); rimGeo.rotateZ(Math.PI / 2);

function addWheels(g, W, L, r = 1, y = 0.38) {
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(wheelGeo, TYRE));
    w.add(new THREE.Mesh(rimGeo, RIM));
    w.scale.setScalar(r);
    w.position.set(sx * (W / 2 - 0.05), y * r, sz * (L / 2 - 0.75));
    g.add(w); wheels.push(w);
  }
  return wheels;
}

export function makeCar(style = 'hatch', color = 0xff0000) {
  const g = new THREE.Group();
  const P = {
    hatch: { W: 1.8, L: 3.9, h1: 0.7, h2: 0.6, cab: 0.55, cabZ: -0.2, y: 0.55 },
    sedan: { W: 1.85, L: 4.5, h1: 0.65, h2: 0.55, cab: 0.48, cabZ: -0.1, y: 0.55 },
    taxi: { W: 1.8, L: 4.1, h1: 0.7, h2: 0.6, cab: 0.52, cabZ: -0.15, y: 0.55 },
    suv: { W: 2.05, L: 4.7, h1: 0.95, h2: 0.7, cab: 0.62, cabZ: -0.25, y: 0.7 },
    sports: { W: 2.0, L: 4.5, h1: 0.55, h2: 0.42, cab: 0.4, cabZ: -0.25, y: 0.45 },
    hyper: { W: 2.1, L: 4.7, h1: 0.5, h2: 0.38, cab: 0.36, cabZ: -0.05, y: 0.42 },
  }[style];
  const bodyM = paint(color);
  const body = new THREE.Mesh(new THREE.RoundedBoxGeometry(P.W, P.h1, P.L, 3, 0.22), bodyM);
  body.position.y = P.y + P.h1 / 2 - 0.1; g.add(body);
  const cab = new THREE.Mesh(new THREE.RoundedBoxGeometry(P.W * 0.84, P.h2, P.L * P.cab, 3, 0.2), GLASS);
  cab.position.set(0, P.y + P.h1 - 0.1 + P.h2 / 2 - 0.05, P.cabZ); g.add(cab);
  const roof = new THREE.Mesh(new THREE.RoundedBoxGeometry(P.W * 0.8, 0.08, P.L * P.cab * 0.9, 2, 0.04), bodyM);
  roof.position.set(0, cab.position.y + P.h2 / 2, P.cabZ); g.add(roof);
  if (style === 'taxi') {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(P.W + 0.02, 0.3, P.L - 0.3), paint(0x111111));
    lower.position.y = P.y + 0.05; g.add(lower);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.25), new THREE.MeshStandardMaterial({ color: 0xffee88, emissive: 0xffcc00, emissiveIntensity: 0.8 }));
    sign.position.set(0, roof.position.y + 0.12, P.cabZ); g.add(sign);
  }
  if (style === 'hyper' || style === 'sports') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(P.W * 0.95, 0.06, 0.45), paint(0x111111));
    wing.position.set(0, P.y + P.h1 + 0.35, -P.L / 2 + 0.3); g.add(wing);
    for (const sx of [-0.6, 0.6]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.15), paint(0x111111));
      st.position.set(sx, P.y + P.h1 + 0.15, -P.L / 2 + 0.3); g.add(st);
    }
  }
  const lights = [];
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.06), HEAD_MAT);
    hl.position.set(sx * (P.W / 2 - 0.35), P.y + P.h1 * 0.55, P.L / 2 - 0.02); g.add(hl); lights.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.06), TAIL_MAT);
    tl.position.set(sx * (P.W / 2 - 0.35), P.y + P.h1 * 0.6, -P.L / 2 + 0.02); g.add(tl);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(P.W * 0.4, 0.12, 0.05), CHROME);
  grille.position.set(0, P.y + P.h1 * 0.4, P.L / 2); g.add(grille);
  const wheels = addWheels(g, P.W, P.L, style === 'suv' ? 1.15 : 1);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, radius: Math.max(P.W, P.L) / 2 * 0.85, len: P.L };
}

export function makeRickshaw() {
  const g = new THREE.Group();
  const green = paint(0x2b9348), yellow = paint(0xffd60a);
  const base = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.4, 0.5, 2.6, 2, 0.12), green); base.position.y = 0.6; g.add(base);
  const canopy = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.45, 0.12, 2.2, 2, 0.06), yellow); canopy.position.set(0, 1.85, -0.15); g.add(canopy);
  for (const [x, z] of [[-0.68, -1.1], [0.68, -1.1], [-0.6, 0.6], [0.6, 0.6]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), mat(0x222222)); p.position.set(x, 1.3, z); g.add(p);
  }
  const front = new THREE.Mesh(new THREE.RoundedBoxGeometry(1.0, 0.9, 0.4, 2, 0.12), yellow); front.position.set(0, 1.25, 1.0); g.add(front);
  const wsh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.05), GLASS); wsh.position.set(0, 1.55, 0.78); g.add(wsh);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), HEAD_MAT); hl.position.set(0, 0.95, 1.22); g.add(hl);
  const wheels = [];
  for (const [x, z] of [[-0.62, -0.8], [0.62, -0.8], [0, 1.05]]) {
    const w = new THREE.Group(); w.add(new THREE.Mesh(wheelGeo, TYRE)); w.add(new THREE.Mesh(rimGeo, RIM));
    w.scale.setScalar(0.75); w.position.set(x, 0.29, z); g.add(w); wheels.push(w);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, radius: 1.4, len: 2.6 };
}

export function makeBus() {
  const g = new THREE.Group();
  const red = paint(0xc1121f);
  const body = new THREE.Mesh(new THREE.RoundedBoxGeometry(2.5, 2.6, 10, 3, 0.25), red); body.position.y = 1.85; g.add(body);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.8, 9), GLASS); win.position.y = 2.35; g.add(win);
  const wf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.05), GLASS); wf.position.set(0, 2.2, 5.0); g.add(wf);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.53, 0.25, 9.9), paint(0xffffff)); stripe.position.y = 1.5; g.add(stripe);
  for (const sx of [-0.8, 0.8]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.06), HEAD_MAT); hl.position.set(sx, 1.0, 5.02); g.add(hl); }
  const wheels = [];
  for (const sx of [-1.2, 1.2]) for (const z of [-3.2, 3.2]) {
    const w = new THREE.Group(); w.add(new THREE.Mesh(wheelGeo, TYRE)); w.add(new THREE.Mesh(rimGeo, RIM));
    w.scale.setScalar(1.35); w.position.set(sx, 0.52, z); g.add(w); wheels.push(w);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, radius: 2.6, len: 10 };
}

// ───────────── Two-wheelers ─────────────
export function makeBicycle(color) {
  const g = new THREE.Group();
  const fm = paint(color);
  const wGeo = new THREE.TorusGeometry(0.36, 0.04, 8, 24); wGeo.rotateY(Math.PI / 2);
  const wheels = [];
  for (const z of [-0.55, 0.55]) {
    const w = new THREE.Group(); w.add(new THREE.Mesh(wGeo, TYRE));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), RIM); hub.rotation.z = Math.PI / 2; w.add(hub);
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.7, 0.01), RIM); sp.rotation.x = k * Math.PI / 4; w.add(sp); }
    w.position.set(0, 0.4, z); g.add(w); wheels.push(w);
  }
  const bar = (len, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), fm); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); };
  bar(0.95, 0, 0.75, 0.0, Math.PI / 2 + 0.25);
  bar(0.6, 0, 0.62, -0.32, 0.6);
  bar(0.6, 0, 0.62, 0.35, -0.4);
  bar(0.5, 0, 0.95, 0.5, -0.2);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6), CHROME); hb.rotation.z = Math.PI / 2; hb.position.set(0, 1.18, 0.55); g.add(hb);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.28), mat(0x111111)); seat.position.set(0, 1.0, -0.35); g.add(seat);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, radius: 0.8, seatY: 0.42, seatZ: -0.25 };
}

export function makeScooter(color) {
  const g = new THREE.Group();
  const bm = paint(color);
  const body = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.55, 0.5, 1.3, 3, 0.18), bm); body.position.set(0, 0.6, -0.15); g.add(body);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.6), mat(0x222222)); floor.position.set(0, 0.4, 0.25); g.add(floor);
  const front = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.5, 0.9, 0.25, 3, 0.1), bm); front.position.set(0, 0.85, 0.6); front.rotation.x = -0.25; g.add(front);
  const seat = new THREE.Mesh(new THREE.RoundedBoxGeometry(0.4, 0.12, 0.7, 2, 0.05), mat(0x111111)); seat.position.set(0, 0.9, -0.3); g.add(seat);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), CHROME); hb.rotation.z = Math.PI / 2; hb.position.set(0, 1.3, 0.62); g.add(hb);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), HEAD_MAT); hl.position.set(0, 1.2, 0.75); g.add(hl);
  const wheels = [];
  for (const z of [-0.65, 0.75]) {
    const w = new THREE.Group(); w.add(new THREE.Mesh(wheelGeo, TYRE)); w.add(new THREE.Mesh(rimGeo, RIM));
    w.scale.setScalar(0.72); w.position.set(0, 0.28, z); g.add(w); wheels.push(w);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels, radius: 0.9, seatY: 0.35, seatZ: -0.3 };
}

// ───────────── Helicopter ─────────────
export function makeHeli() {
  const g = new THREE.Group();
  const bm = paint(0x101820), am = paint(0xffb703);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), bm); body.scale.set(1.25, 1.1, 2.0); body.position.y = 1.6; g.add(body);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18, 0, Math.PI * 2, 0, Math.PI / 2), GLASS);
  glass.scale.set(1.1, 1.0, 1.3); glass.rotation.x = Math.PI / 2 - 0.3; glass.position.set(0, 1.75, 0.9); g.add(glass);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 30), am); stripe.position.set(0, 1.6, -0.3); stripe.rotation.y = Math.PI / 2; stripe.scale.set(1, 0.95, 1); g.add(stripe);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 4.5, 12), bm); tail.rotation.x = Math.PI / 2; tail.position.set(0, 1.9, -3.8); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.7), am); fin.position.set(0, 2.4, -5.9); g.add(fin);
  const tailRotor = new THREE.Group(); tailRotor.position.set(0.18, 2.3, -5.9);
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.2, 0.12), mat(0x333333)); b.rotation.x = k * Math.PI / 2; tailRotor.add(b); }
  g.add(tailRotor);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8), CHROME); mast.position.y = 2.85; g.add(mast);
  const rotor = new THREE.Group(); rotor.position.y = 3.1;
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 9), mat(0x222222)); b.rotation.y = k * Math.PI / 2; rotor.add(b); }
  g.add(rotor);
  for (const sx of [-0.9, 0.9]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), CHROME); skid.rotation.x = Math.PI / 2; skid.position.set(sx, 0.08, 0.1); g.add(skid);
    for (const z of [-0.7, 0.8]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), CHROME); st.position.set(sx * 0.85, 0.45, z); st.rotation.z = sx * 0.3; g.add(st); }
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), TAIL_MAT); beacon.position.set(0, 2.95, -5.9); g.add(beacon);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { group: g, wheels: [], rotor, tailRotor, radius: 2.4 };
}

export function makeVehicle(def) {
  switch (def.id) {
    case 'bicycle': return makeBicycle(def.color);
    case 'scooter': return makeScooter(def.color);
    case 'hatch': return makeCar('hatch', def.color);
    case 'suv': return makeCar('suv', def.color);
    case 'sports': return makeCar('sports', def.color);
    case 'hyper': return makeCar('hyper', def.color);
    case 'heli': return makeHeli();
  }
}
