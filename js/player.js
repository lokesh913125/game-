// Player: on-foot movement, driving, flying, outfit
import * as THREE from '../lib/three.bundle.js';
import { makeHuman, animateHuman, makeVehicle } from './models.js';
import { VEHICLES } from './data.js';

export class Player {
  constructor(scene, world, game) {
    this.scene = scene; this.world = world; this.game = game;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vy = 0; this.heading = 0; this.speed = 0; this.grounded = true;
    this.vel = new THREE.Vector2();
    this.phase = 0;
    this.human = makeHuman({ shirt: 0x8d6e63, pants: 0x4e4e50, skin: 0xb5764a, hair: 0x111111, shoes: 0x3e2723 });
    scene.add(this.human.group);
    this.veh = null; // {id, def, mdl}
    this.parked = null; // parked vehicle when on foot
    this.driving = false;
    this.headlight = new THREE.SpotLight(0xfff1d0, 0, 60, 0.55, 0.5, 1.2);
    this.headlight.castShadow = false;
    scene.add(this.headlight, this.headlight.target);
    this.rotorSpin = 0;
    this.lastHit = 0;
  }

  vehicleKind() { return this.driving ? this.veh.def.kind : 'foot'; }

  setOutfit(s) {
    const h = this.human, it = id => s.items.includes(id);
    h.shirtM.color.set(it('suit') ? 0x1b263b : it('clothes') ? 0x2a9df4 : 0x8d6e63);
    h.pantsM.color.set(it('suit') ? 0x0d1b2a : it('clothes') ? 0x22223b : 0x4e4e50);
    h.acc.shades.visible = it('shades');
    h.acc.chain.visible = it('chain');
    h.acc.watch.visible = it('watch');
    h.acc.tie.visible = it('suit');
    h.acc.ring.visible = it('ring');
    h.acc.cap.visible = !it('clothes') && !it('suit');
  }

  spawnVehicleModel(id) {
    const def = VEHICLES.find(v => v.id === id);
    const mdl = makeVehicle(def);
    this.scene.add(mdl.group);
    return { id, def, mdl };
  }
  removeParked() { if (this.parked) { this.scene.remove(this.parked.mdl.group); this.parked = null; } }

  // V key: enter nearby parked vehicle, summon selected vehicle, or exit
  toggleVehicle(selId) {
    const g = this.game;
    if (this.driving) return this.exitVehicle();
    if (!g.s.vehicles.length) { g.ui.toast('🚲 You don\'t own a vehicle yet. Buy one at the 🚘 Auto Showroom!'); return; }
    if (this.parked && this.parked.mdl.group.position.distanceTo(this.pos) < 7 && (!selId || this.parked.id === selId)) {
      this.veh = this.parked; this.parked = null;
    } else {
      this.removeParked();
      const id = selId && g.s.vehicles.includes(selId) ? selId : g.s.vehicles[g.s.vehicles.length - 1];
      this.veh = this.spawnVehicleModel(id);
      // place a little ahead, try to keep out of buildings
      const p = this.pos.clone(); p.x += Math.sin(this.heading) * 2.5; p.z += Math.cos(this.heading) * 2.5;
      this.world.collide(p, this.veh.mdl.radius, this.pos.y);
      if (!this.world.walkable(p.x, p.z, this.pos.y)) p.copy(this.pos);
      this.veh.mdl.group.position.copy(p);
      this.veh.mdl.group.rotation.y = this.heading;
      g.ui.toast(`${this.veh.def.icon} ${this.veh.def.name} ready!`);
    }
    this.pos.copy(this.veh.mdl.group.position);
    this.heading = this.veh.mdl.group.rotation.y;
    this.driving = true; this.speed = 0; this.vy = 0;
    const k = this.veh.def.kind;
    this.human.group.visible = k === 'bike';
    g.audio.play(k === 'heli' ? 'heliStart' : 'door');
  }
  exitVehicle() {
    const g = this.game, k = this.veh.def.kind;
    if (k === 'heli' && this.pos.y - this.world.groundAt(this.pos.x, this.pos.z, this.pos.y) > 0.6) { g.ui.toast('🚁 Land first! (hold C / ⬇️ to descend)'); return; }
    if (Math.abs(this.speed) > 6 && k !== 'heli') { g.ui.toast('🛑 Slow down before getting off!'); return; }
    this.parked = this.veh; this.veh = null; this.driving = false;
    const side = new THREE.Vector3(-Math.cos(this.heading), 0, Math.sin(this.heading));
    const p = this.pos.clone().addScaledVector(side, k === 'bike' ? 1.2 : 2.4);
    this.world.collide(p, 0.5, this.pos.y);
    if (this.world.walkable(p.x, p.z, this.pos.y)) this.pos.copy(p);
    this.scene.add(this.human.group); this.human.group.rotation.set(0, 0, 0); this.human.body.position.y = 0;
    this.human.group.visible = true; this.speed = 0;
    this.headlight.intensity = 0;
    g.audio.play('door'); g.audio.setEngine(null, 0);
  }
  onVehicleSold(id) {
    if (this.parked?.id === id) this.removeParked();
    if (this.veh?.id === id) { this.exitVehicle(); this.removeParked(); }
  }

  teleport(x, z) {
    if (this.driving) {
      this.scene.remove(this.veh.mdl.group); this.veh = null; this.driving = false;
      this.scene.add(this.human.group); this.human.group.rotation.set(0, 0, 0); this.human.body.position.y = 0;
      this.human.group.visible = true; this.headlight.intensity = 0; this.game.audio.setEngine(null, 0);
    }
    this.removeParked();
    this.pos.set(x, this.world.groundAt(x, z, 0), z); this.vy = 0; this.speed = 0;
  }

  update(dt, inp, camYaw) {
    const W = this.world, s = this.game.s;
    const mx = THREE.MathUtils.clamp(inp.x, -1, 1), my = THREE.MathUtils.clamp(inp.y, -1, 1);
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw); // camera forward
    const rx = -fz, rz = fx; // camera right
    const prev = this.pos.clone();

    if (!this.driving) {
      // ── on foot ──
      let dx = fx * my + rx * mx, dz = fz * my + rz * mx;
      const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
      const fit = 1 + s.fitness * 0.025, tired = s.needs.energy < 10 ? 0.6 : 1;
      const canSprint = inp.sprint && s.needs.energy > 3;
      const max = (canSprint ? 9 : 5) * fit * tired;
      this.vel.x += (dx * max - this.vel.x) * Math.min(1, dt * 10);
      this.vel.y += (dz * max - this.vel.y) * Math.min(1, dt * 10);
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt;
      const sp = Math.hypot(this.vel.x, this.vel.y);
      if (sp > 0.3) { const t = Math.atan2(this.vel.x, this.vel.y); let d = t - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading += d * Math.min(1, dt * 12); }
      if (canSprint && sp > 6) s.needs.energy = Math.max(0, s.needs.energy - dt * 0.12);
      if (inp.jump && this.grounded) { this.vy = 7.5; this.grounded = false; this.game.audio.play('jump'); }
      this.vy -= 22 * dt; this.pos.y += this.vy * dt;
      W.collide(this.pos, 0.45, this.pos.y);
      this.collideTraffic(0.45);
      this.fixBounds(prev);
      const gy = W.groundAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.pos.y <= gy) {
        if (this.vy < -18) { const dmg = (-this.vy - 18) * 3; s.needs.health = Math.max(0, s.needs.health - dmg); this.game.ui.toast('🤕 Ouch! Fall damage.', 'bad'); }
        this.pos.y = gy; this.vy = 0; this.grounded = true;
      } else if (this.pos.y > gy + 0.05) this.grounded = false;
      this.phase += dt * sp * 1.7;
      animateHuman(this.human, this.phase, Math.min(1, sp / 5));
      if (!this.grounded) { this.human.legL.rotation.x = -0.6; this.human.legR.rotation.x = 0.3; }
      this.human.group.position.copy(this.pos);
      this.human.group.rotation.y = this.heading;
      s.stats.dist += sp * dt;
      return;
    }

    const def = this.veh.def, mdl = this.veh.mdl, g = mdl.group;
    const max = def.speed;
    if (def.kind === 'heli') {
      // ── helicopter ──
      let dx = fx * my + rx * mx, dz = fz * my + rz * mx;
      const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
      const gy0 = W.groundAt(this.pos.x, this.pos.z, this.pos.y), airborne = this.pos.y > gy0 + 0.3;
      const k = airborne ? 1 : 0;
      this.vel.x += (dx * max * k - this.vel.x) * Math.min(1, dt * 1.6);
      this.vel.y += (dz * max * k - this.vel.y) * Math.min(1, dt * 1.6);
      const climb = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
      this.vy += (climb * 14 - this.vy) * Math.min(1, dt * 3);
      this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt; this.pos.y += this.vy * dt;
      this.pos.y = Math.min(this.pos.y, 260);
      if (W.collide(this.pos, mdl.radius, this.pos.y)) { this.vel.multiplyScalar(0.3); this.bump(); }
      this.fixBounds(prev);
      const gy = W.groundAt(this.pos.x, this.pos.z, this.pos.y);
      if (this.pos.y < gy) { this.pos.y = gy; if (this.vy < 0) this.vy = 0; }
      const sp = Math.hypot(this.vel.x, this.vel.y);
      if (sp > 1) { const t = Math.atan2(this.vel.x, this.vel.y); let d = t - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); this.heading += d * Math.min(1, dt * 2.5); }
      this.speed = sp;
      const on = airborne || climb > 0 ? 1 : 0.25;
      this.rotorSpin += (on * 28 - this.rotorSpin) * Math.min(1, dt * 1.5);
      mdl.rotor.rotation.y += this.rotorSpin * dt; mdl.tailRotor.rotation.x += this.rotorSpin * 1.5 * dt;
      g.position.copy(this.pos); g.rotation.set(0, 0, 0);
      g.rotation.y = this.heading;
      g.rotateX(Math.min(0.25, sp / max * 0.25));
      this.game.audio.setEngine('heli', this.rotorSpin / 28);
      s.stats.dist += sp * dt;
      this.updateHeadlight(false);
      return;
    }

    // ── bikes & cars ──
    const accel = max * (def.kind === 'bike' ? 0.7 : 0.55);
    if (my > 0.05) this.speed += accel * my * dt * (this.speed < 0 ? 3 : 1);
    else if (my < -0.05) this.speed += (this.speed > 0.5 ? -max * 1.6 : -accel * 0.6) * -my * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), (3 + Math.abs(this.speed) * 0.25) * dt);
    if (inp.jump) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), max * 2 * dt); // handbrake
    const boost = inp.sprint ? 1.25 : 1;
    this.speed = THREE.MathUtils.clamp(this.speed, -max * 0.35, max * boost);
    const turnK = THREE.MathUtils.clamp(Math.abs(this.speed) / 7, 0, 1) * Math.sign(this.speed);
    const steerRate = def.kind === 'bike' ? 2.4 : 2.0;
    this.heading -= mx * steerRate * turnK * dt * (1 - Math.min(0.45, Math.abs(this.speed) / max * 0.45));
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z += Math.cos(this.heading) * this.speed * dt;
    if (W.collide(this.pos, mdl.radius * (def.kind === 'bike' ? 1 : 0.8), this.pos.y)) { if (Math.abs(this.speed) > 6) this.bump(); this.speed *= -0.25; }
    if (this.collideTraffic(mdl.radius * 0.8)) { if (Math.abs(this.speed) > 6) this.bump(); this.speed *= 0.3; }
    if (this.fixBounds(prev)) this.speed *= 0.2;
    this.pos.y = W.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.3);
    g.position.copy(this.pos);
    g.rotation.set(0, this.heading, 0);
    if (def.kind === 'bike') {
      g.rotation.z = mx * 0.25 * Math.min(1, Math.abs(this.speed) / 8);
      this.human.group.position.set(0, 0, 0);
      g.add(this.human.group);
      this.human.group.position.set(0, mdl.seatY, mdl.seatZ); this.human.group.rotation.set(0, 0, 0);
      animateHuman(this.human, 0, 0, true);
      if (def.id === 'bicycle') { this.phase += this.speed * dt * 1.5; this.human.legL.rotation.x = -1.0 + Math.sin(this.phase) * 0.5; this.human.legR.rotation.x = -1.0 - Math.sin(this.phase) * 0.5; }
    }
    for (const w of mdl.wheels) w.children.forEach(c => (c.rotation.x += this.speed * dt * 2.6));
    if (def.id !== 'bicycle') this.game.audio.setEngine(def.kind === 'bike' ? 'scooter' : 'car', Math.abs(this.speed) / max);
    s.stats.dist += Math.abs(this.speed) * dt;
    this.updateHeadlight(def.kind === 'car');
  }

  updateHeadlight(on) {
    const n = this.world.night;
    if (!on || n < 0.4) { this.headlight.intensity = 0; return; }
    const f = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.headlight.position.copy(this.pos).addScaledVector(f, 2).add(new THREE.Vector3(0, 1, 0));
    this.headlight.target.position.copy(this.pos).addScaledVector(f, 20);
    this.headlight.intensity = 250 * n;
  }

  bump() {
    const now = performance.now(); if (now - this.lastHit < 400) return; this.lastHit = now;
    this.game.audio.play('crash');
    this.onBump?.();
  }
  collideTraffic(r) {
    let hit = false;
    if (this.pos.y > 3) return false;
    for (const c of this.world.traffic.cars) {
      const dx = this.pos.x - c.pos.x, dz = this.pos.z - c.pos.z, R = r + c.mdl.radius * 0.75, d = Math.hypot(dx, dz);
      if (d < R && d > 1e-4) { this.pos.x += dx / d * (R - d); this.pos.z += dz / d * (R - d); hit = true; }
    }
    return hit;
  }
  fixBounds(prev) {
    const W = this.world, y = this.pos.y;
    if (W.walkable(this.pos.x, this.pos.z, y)) return false;
    if (W.walkable(this.pos.x, prev.z, y)) { this.pos.z = prev.z; return true; }
    if (W.walkable(prev.x, this.pos.z, y)) { this.pos.x = prev.x; return true; }
    this.pos.x = prev.x; this.pos.z = prev.z; return true;
  }
}
