// ───────────────────────────────────────────────────────────
//  Game state & rules: economy, needs, time, jobs, missions, events
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { RANKS, JOBS, EDUCATION, VEHICLES, PROPERTIES, BUSINESSES, BIZ_MAX_LEVEL, ITEMS, FOOD, STOCKS, ACHIEVEMENTS, GOAL } from './data.js';
import { makeHuman } from './models.js';

export const MIN_PER_SEC = 2.4; // 1 real second = 2.4 game minutes → 1 day = 10 min
const SAVE_KEY = 'riseup3d_save_v1';

export function fmt(n) {
  const neg = n < 0; n = Math.abs(n); let s;
  if (n >= 1e7) s = (n / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' Cr';
  else if (n >= 1e5) s = (n / 1e5).toFixed(2) + ' L';
  else s = Math.floor(n).toLocaleString('en-IN');
  return (neg ? '-₹' : '₹') + s;
}

export function newState() {
  return {
    v: 1, cash: 50, bank: 0, loan: 0, total: 7 * 60,
    needs: { hunger: 55, energy: 80, health: 100, happy: 25 },
    edu: 0, course: null, classes: 0,
    job: null, jobXP: {}, lastShift: 0,
    vehicles: [], homes: ['footpath'], home: 'footpath', propValue: { footpath: 0 },
    biz: {}, bizInvested: {},
    stocks: {}, prices: Object.fromEntries(STOCKS.map(s => [s.sym, { p: s.price, open: s.price, hist: Array(60).fill(s.price) }])),
    stockProfit: 0, items: [], ach: [], coins: [], fitness: 0,
    langarDay: 0, prayDay: 0, rankIdx: 0,
    stats: { earned: 0, jobs: 0, casinoWon: 0, casinoLost: 0, dist: 0 },
    rain: false, rainUntil: 0,
    pos: null, yaw: 0, won: false,
    settings: { quality: null, sound: true, music: true },
    news: [],
  };
}

export class Game {
  constructor(world, scene) {
    this.world = world; this.scene = scene;
    this.s = newState();
    this.mission = null;
    this.ui = null; this.audio = null;
    this.stockTimer = 0; this.saveTimer = 0;
    this.pickups = [];
    this.coinMeshes = [];
    this.busy = false; // time-skip in progress
  }

  // ── time ──
  get day() { return Math.floor(this.s.total / 1440) + 1; }
  get minutes() { return this.s.total % 1440; }
  clock() {
    const m = this.minutes, h = Math.floor(m / 60), mm = Math.floor(m % 60);
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  }
  isNight() { const h = this.minutes / 60; return h >= 20 || h < 6; }

  advance(mins, mode = 'live') {
    const s = this.s, n = s.needs, hrs = mins / 60;
    const prevHour = Math.floor(s.total / 60), prevDay = this.day;
    s.total += mins;
    const rates = { live: [3.0, 3.4], work: [4.5, 5.5], study: [4, 5], sleep: [1.6, 0], gym: [6, 12] }[mode];
    n.hunger -= rates[0] * hrs;
    if (mode === 'sleep') n.energy += (this.homeDef().comfort / 7.5) * hrs;
    else n.energy -= rates[1] * hrs;
    const target = this.happyTarget();
    n.happy += Math.sign(target - n.happy) * Math.min(Math.abs(target - n.happy), 2.5 * hrs);
    if (n.hunger <= 0 || n.energy <= 0) n.health -= 6 * hrs;
    else if (n.hunger > 35 && n.energy > 20) n.health += 2 * hrs;
    for (const k of ['hunger', 'energy', 'health', 'happy']) n[k] = Math.max(0, Math.min(100, n[k]));
    const nowHour = Math.floor(s.total / 60);
    for (let h = prevHour + 1; h <= nowHour; h++) this.onHour(h % 24, mode);
    if (this.day !== prevDay) this.onDay();
    if (n.health <= 0 && !this.busy) this.hospitalize();
  }

  happyTarget() {
    const s = this.s;
    let t = this.homeDef().happy;
    for (const id of s.items) t += ITEMS.find(i => i.id === id).happy;
    t += s.vehicles.length * 2 + Object.keys(s.biz).length * 2;
    if (s.needs.hunger < 20) t -= 15;
    if (s.rain) t -= 3;
    return Math.max(0, Math.min(100, t));
  }
  homeDef() { return PROPERTIES.find(p => p.id === this.s.home); }

  onHour(h, mode) {
    const s = this.s;
    // passive income
    let inc = 0;
    for (const [id, lvl] of Object.entries(s.biz)) inc += this.bizIncome(id, lvl) / 24;
    for (const id of s.homes) if (id !== s.home) inc += (s.propValue[id] || 0) * 0.008 / 24;
    if (inc > 0) { s.cash += inc; s.stats.earned += inc; this.todayPassive = (this.todayPassive || 0) + inc; }
    // weather
    if (s.rain && s.total > s.rainUntil) { s.rain = false; this.ui?.toast('🌤️ The rain has stopped.'); }
    else if (!s.rain && Math.random() < 0.05) { s.rain = true; s.rainUntil = s.total + (2 + Math.random() * 4) * 60; this.ui?.toast('🌧️ It started raining!'); }
    // stock news
    if (Math.random() < 0.12) this.stockNews();
    // random life events (only while living normally)
    if (mode === 'live' && Math.random() < 0.07) this.randomEvent(h);
  }

  onDay() {
    const s = this.s;
    const interest = s.bank * 0.01, loanInt = s.loan * 0.025;
    s.bank += interest; s.loan += loanInt;
    for (const id of s.homes) if (s.propValue[id]) s.propValue[id] *= 1.004;
    for (const p of Object.values(s.prices)) p.open = p.p;
    const passive = this.todayPassive || 0; this.todayPassive = 0;
    let msg = `🌅 Day ${this.day} begins!`;
    if (passive > 0) msg += ` Passive income: ${fmt(passive)}.`;
    if (interest > 1) msg += ` Bank interest: ${fmt(interest)}.`;
    if (loanInt > 1) msg += ` Loan interest: -${fmt(loanInt)}.`;
    this.ui?.toast(msg, 'gold', 6000);
    this.save();
  }

  // ── money ──
  earn(amount, label, fromJob = false) {
    amount = Math.round(amount);
    this.s.cash += amount; this.s.stats.earned += amount;
    if (fromJob) { this.unlock('first'); this.s.stats.jobs++; }
    this.ui?.floatMoney('+' + fmt(amount));
    this.audio?.play('cash');
    if (label) this.ui?.toast(`${label} <b class="gold">+${fmt(amount)}</b>`, 'good');
    this.checkProgress();
  }
  canPay(amount) { return this.s.cash + this.s.bank >= amount; }
  pay(amount, silent) {
    if (!this.canPay(amount)) {
      if (!silent) { this.ui?.toast(`❌ Not enough money! Need ${fmt(amount)}.`, 'bad'); this.audio?.play('error'); }
      return false;
    }
    const fromCash = Math.min(this.s.cash, amount);
    this.s.cash -= fromCash; this.s.bank -= amount - fromCash;
    if (amount - fromCash > 0 && !silent) this.ui?.toast(`💳 Paid ${fmt(amount - fromCash)} by debit card from your bank.`);
    this.audio?.play('buy');
    return true;
  }
  netWorth() {
    const s = this.s;
    let w = s.cash + s.bank - s.loan;
    for (const id of s.homes) w += s.propValue[id] || 0;
    for (const id of s.vehicles) w += VEHICLES.find(v => v.id === id).price * 0.6;
    for (const id of Object.keys(s.biz)) w += (s.bizInvested[id] || 0) * 0.7;
    for (const [sym, h] of Object.entries(s.stocks)) w += h.qty * s.prices[sym].p;
    for (const id of s.items) w += ITEMS.find(i => i.id === id).price * 0.5;
    return w;
  }
  rank() { const w = this.netWorth(); let r = 0; RANKS.forEach((k, i) => { if (w >= k.min) r = i; }); return r; }
  checkProgress() {
    const s = this.s, w = this.netWorth(), r = this.rank();
    if (r > s.rankIdx) {
      s.rankIdx = r;
      this.ui?.bigToast(`${RANKS[r].icon} RANK UP!`, RANKS[r].name);
      this.audio?.play('levelup');
    }
    if (w >= 1e5) this.unlock('lakh');
    if (w >= 1e7) this.unlock('crore');
    if (w >= GOAL) { this.unlock('arab'); if (!s.won) { s.won = true; this.ui?.showWin(); } }
  }
  unlock(id) {
    if (this.s.ach.includes(id)) return;
    this.s.ach.push(id);
    const a = ACHIEVEMENTS.find(x => x.id === id);
    this.ui?.achievement(a);
    this.audio?.play('achieve');
  }

  // ── needs ──
  eat(place, id) {
    const f = FOOD[place].find(x => x.id === id);
    if (this.s.needs.hunger >= 99) return this.ui.toast('😋 You are already full!');
    if (!this.pay(f.price)) return;
    const n = this.s.needs;
    n.hunger = Math.min(100, n.hunger + f.hunger); n.energy = Math.min(100, n.energy + f.energy); n.happy = Math.min(100, n.happy + f.happy);
    this.audio.play('eat');
    this.ui.toast(`${f.icon} Yum! ${f.name}.`);
    this.advance(15);
  }
  langar() {
    if (this.s.langarDay === this.day) return this.ui.toast('🙏 Langar is served once a day. Come back tomorrow!');
    this.s.langarDay = this.day;
    const n = this.s.needs; n.hunger = Math.min(100, n.hunger + 50); n.happy = Math.min(100, n.happy + 5);
    this.unlock('langar'); this.audio.play('eat');
    this.ui.toast('🍛 You ate free langar. Bless you!', 'good');
    this.advance(20);
  }
  pray() {
    if (this.s.prayDay === this.day) return this.ui.toast('🙏 You already prayed today.');
    this.s.prayDay = this.day; this.s.needs.happy = Math.min(100, this.s.needs.happy + 10);
    this.ui.toast('🪔 You feel peaceful. Happiness +10', 'good'); this.audio.play('bell');
  }
  donate() {
    const amt = Math.max(100, Math.round(this.s.cash * 0.05));
    if (!this.pay(amt)) return;
    this.s.needs.happy = Math.min(100, this.s.needs.happy + 15);
    this.blessing = 3;
    this.ui.toast(`🪔 Donated ${fmt(amt)}. Happiness +15 and you feel lucky…`, 'good');
  }
  sleep() {
    const m = this.minutes;
    if (m > 9 * 60 && m < 19 * 60) {
      if (this.s.needs.energy > 70) return this.ui.toast('😳 It is daytime and you are not tired. Sleep after 7 PM.');
      return this.skip(180, 'sleep', '😴 Taking a nap…', () => { this.ui.toast(`😌 Refreshing nap! Energy ${Math.round(this.s.needs.energy)}%.`, 'good'); this.save(); });
    }
    const mins = (24 * 60 + 7 * 60 - m) % 1440 || 60;
    this.skip(mins, 'sleep', '😴 Sleeping…', () => {
      const n = this.s.needs; n.energy = Math.max(n.energy, this.homeDef().comfort);
      this.ui.toast(`☀️ Good morning! Energy restored to ${Math.round(n.energy)}%.`, 'good');
      this.save();
    });
  }
  skip(mins, mode, label, done) {
    this.busy = true;
    this.ui.timeSkip(label, 1600, () => {
      this.advance(mins, mode);
      this.busy = false;
      done && done();
      if (this.s.needs.health <= 0) this.hospitalize();
      this.ui.refresh();
    });
  }
  hospitalize() {
    const s = this.s, bill = Math.round(Math.max(500, (s.cash + s.bank) * 0.15));
    const paid = Math.min(bill, s.cash + s.bank);
    this.pay(paid, true);
    s.needs.health = 70; s.needs.hunger = Math.max(s.needs.hunger, 50); s.needs.energy = Math.max(s.needs.energy, 60);
    s.total += 8 * 60;
    this.mission && this.cancelMission(true);
    this.onRespawn?.('hospital');
    this.ui.modal('🏥 You collapsed!', `<p>You fainted from exhaustion/hunger and woke up in the City Hospital.</p><p>Medical bill: <b class="bad">${fmt(paid)}</b></p><p class="muted">Eat regularly and sleep at home to stay healthy!</p>`);
    this.audio.play('error');
  }
  treat() {
    const cost = Math.round(800 + this.s.cash * 0.02);
    if (this.s.needs.health >= 99) return this.ui.toast('🩺 Doctor: You are perfectly healthy!');
    if (!this.pay(cost)) return;
    this.skip(120, 'live', '🩺 Getting treated…', () => { this.s.needs.health = 100; this.ui.toast('💚 Fully healed!', 'good'); });
  }
  workout() {
    const cost = 300 * (1 + Math.floor(this.s.fitness / 5));
    if (this.s.needs.energy < 20) return this.ui.toast('😮‍💨 Too tired to work out. Rest first!', 'bad');
    if (!this.pay(cost)) return;
    this.skip(60, 'gym', '🏋️ Working out…', () => {
      const s = this.s; s.fitness = Math.min(20, s.fitness + 1);
      s.needs.health = Math.min(100, s.needs.health + 10); s.needs.happy = Math.min(100, s.needs.happy + 4);
      this.ui.toast(`💪 Fitness level ${s.fitness}! You run faster now.`, 'good');
      if (s.fitness >= 10) this.unlock('fit');
    });
  }

  // ── education & jobs ──
  enroll() {
    const next = EDUCATION[this.s.edu + 1];
    if (!next) return;
    if (this.s.course !== null) return this.ui.toast('📚 You are already enrolled. Attend classes!');
    if (!this.pay(next.fee)) return;
    this.s.course = next.id; this.s.classes = 0;
    this.ui.toast(`🎓 Enrolled in ${next.name}! Attend ${next.classes} classes.`, 'good');
  }
  attendClass() {
    const s = this.s; if (s.course === null) return;
    if (s.needs.energy < 20) return this.ui.toast('😴 Too tired to study. Sleep first!', 'bad');
    const h = this.minutes / 60; if (h < 7 || h > 19) return this.ui.toast('🏫 College is open 7 AM – 7 PM.');
    this.skip(240, 'study', '📖 Attending class…', () => {
      s.classes++;
      const c = EDUCATION[s.course];
      if (s.classes >= c.classes) {
        s.edu = c.id; s.course = null; s.classes = 0;
        this.ui.bigToast('🎓 GRADUATED!', c.name);
        this.audio.play('levelup');
        if (s.edu === 3) this.unlock('mba');
      } else this.ui.toast(`📖 Class done (${s.classes}/${c.classes}).`);
    });
  }
  jobAllowed(j) {
    const s = this.s;
    if (s.edu < j.edu) return `Needs ${EDUCATION[j.edu].name}`;
    if (j.needs === 'bike' && !s.vehicles.length) return 'Needs any vehicle (Bicycle+)';
    if (j.needs === 'car' && !s.vehicles.some(v => ['car'].includes(VEHICLES.find(x => x.id === v).kind))) return 'Needs a car';
    if (j.needs === 'biz3' && Object.keys(s.biz).length < 3) return 'Needs 3 businesses';
    return null;
  }
  takeJob(id) {
    const j = JOBS.find(x => x.id === id), why = this.jobAllowed(j);
    if (why) return this.ui.toast('❌ ' + why, 'bad');
    if (this.mission) this.cancelMission(true);
    this.s.job = id;
    this.ui.toast(`💼 You are now a <b>${j.name}</b>! ${j.type === 'gig' ? 'Press <kbd>J</kbd> (or the 💼 button) to start a task.' : 'Go to the Office Tower to work shifts (6 AM – 8 PM).'}`, 'good', 6000);
    this.audio.play('achieve');
  }
  jobLevel(id) { return Math.min(10, Math.floor((this.s.jobXP[id] || 0) / 5)); }
  payMult(id) { return (0.8 + this.s.needs.happy / 250) * (1 + this.jobLevel(id) * 0.1); }
  workShift() {
    const s = this.s, j = JOBS.find(x => x.id === s.job);
    if (!j || j.type !== 'shift') return this.ui.toast('💼 You need an office job first. Visit the Job Center!');
    if (s.lastShift === this.day) return this.ui.toast('⏰ You already worked today. Come back tomorrow!');
    const h = this.minutes / 60; if (h < 6 || h > 20) return this.ui.toast('🏢 Office is open 6 AM – 8 PM.');
    if (s.needs.energy < 25) return this.ui.toast('😴 Too tired to work. Sleep first!', 'bad');
    this.skip(480, 'work', `${j.icon} Working your shift…`, () => {
      s.lastShift = this.day; s.jobXP[j.id] = (s.jobXP[j.id] || 0) + 1;
      const pay = j.salary * this.payMult(j.id);
      this.earn(pay, `${j.icon} Shift complete!`, true);
      if ((s.jobXP[j.id]) % 5 === 0) this.ui.bigToast('📈 PROMOTION!', `${j.name} — Level ${this.jobLevel(j.id)}`);
    });
  }

  // ── gig missions ──
  startMission(player) {
    const s = this.s, j = JOBS.find(x => x.id === s.job);
    if (!j) return this.ui.toast('💼 You have no job! Visit the 💼 Job Center.');
    if (j.type !== 'gig') return this.ui.toast('🏢 Your job is at the Office Tower. Go there to work a shift.');
    if (this.mission) return this.ui.toast('📍 Finish your current task first (or cancel it from the task panel).');
    const W = this.world, ppos = player.pos;
    if (j.id === 'scrap') {
      const items = [];
      for (let k = 0; k < 5; k++) {
        let p; for (let tries = 0; tries < 40; tries++) { p = W.randomSidewalkPoint(); if (p.distanceTo(ppos) < 110 && p.distanceTo(ppos) > 12) break; }
        const mesh = this.scrapMesh(); mesh.position.copy(p); this.scene.add(mesh);
        items.push({ pos: p, mesh, got: false });
      }
      this.mission = { type: 'scrap', title: '♻️ Collect scrap', items, stage: 'collect' };
      this.ui.toast('♻️ Find 5 scrap items (yellow dots on the map), then sell them at the Scrap Yard.');
    } else if (j.id === 'delivery') {
      const spots = W.markers.filter(m => ['dhaba', 'restaurant', 'mall'].includes(m.id));
      const shop = spots.reduce((a, b) => (Math.hypot(a.x - ppos.x, a.z - ppos.z) < Math.hypot(b.x - ppos.x, b.z - ppos.z) ? a : b));
      this.mission = { type: 'delivery', title: `🛵 Pick up order at ${shop.name}`, stage: 'pickup', target: new THREE.Vector3(shop.x, 0, shop.z), shop };
      this.ui.toast(`🛵 New order! Pick it up at ${shop.name}.`);
    } else if (j.id === 'taxi') {
      let p; for (let tries = 0; tries < 50; tries++) { p = W.randomRoadsidePoint(); const d = p.distanceTo(ppos); if (d > 40 && d < 170) break; }
      const pax = makeHuman({ shirt: [0xff006e, 0x8338ec, 0x3a86ff, 0xfb5607][(Math.random() * 4) | 0], pants: 0x222222 });
      pax.group.position.copy(p); pax.armR.rotation.x = -2.6; this.scene.add(pax.group);
      this.mission = { type: 'taxi', title: '🚕 Pick up the passenger', stage: 'pickup', target: p, pax };
      this.ui.toast('🚕 A passenger is waving for a taxi! Drive to them.');
    }
    this.audio.play('click');
  }
  cancelMission(silent) {
    const m = this.mission; if (!m) return;
    if (m.items) m.items.forEach(i => this.scene.remove(i.mesh));
    if (m.pax) this.scene.remove(m.pax.group);
    this.mission = null;
    if (!silent) this.ui.toast('🚫 Task cancelled.');
  }
  scrapMesh() {
    const g = new THREE.Group();
    const kinds = [
      () => new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.9, roughness: 0.3 })),
      () => new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.7, 10), new THREE.MeshStandardMaterial({ color: 0x2e8b57, transparent: true, opacity: 0.8, roughness: 0.1 })),
      () => new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.5), new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 1 })),
    ];
    const m = kinds[(Math.random() * 3) | 0](); m.position.y = 0.4; m.rotation.z = 0.4; m.castShadow = true; g.add(m);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.15; g.add(glow);
    return g;
  }
  missionTarget() {
    const m = this.mission; if (!m) return null;
    if (m.type === 'scrap' && m.stage === 'collect') return null;
    return m.target;
  }
  updateMission(dt, player) {
    const m = this.mission; if (!m) return;
    const p = player.pos, W = this.world;
    const near = (t, r) => Math.hypot(t.x - p.x, t.z - p.z) < r;
    if (m.type === 'scrap') {
      if (m.stage === 'collect') {
        for (const it of m.items) {
          if (it.got) { continue; }
          it.mesh.rotation.y += dt * 2;
          if (near(it.pos, 2.4) && p.y < 3) { it.got = true; this.scene.remove(it.mesh); this.audio.play('pickup'); this.ui.toast(`♻️ Scrap ${m.items.filter(i => i.got).length}/5`); }
        }
        if (m.items.every(i => i.got)) {
          const yard = W.markers.find(k => k.id === 'scrapyard');
          m.stage = 'return'; m.target = new THREE.Vector3(yard.x, 0, yard.z); m.title = '♻️ Sell scrap at the Scrap Yard';
          this.ui.toast('♻️ Bag is full! Sell it at the Scrap Yard.');
        }
      } else if (near(m.target, 4)) {
        this.cancelMission(true);
        this.s.jobXP.scrap = (this.s.jobXP.scrap || 0) + 1;
        this.earn(5 * 40 * this.payMult('scrap'), '♻️ Scrap sold!', true);
      }
    } else if (m.type === 'delivery') {
      if (m.stage === 'pickup' && near(m.target, 4)) {
        let d; let t;
        for (let k = 0; k < 40; k++) { t = W.randomSidewalkPoint(); d = t.distanceTo(p); if (d > 90 && d < 300) break; }
        m.stage = 'drop'; m.target = t; m.dist = d; m.timeLeft = 25 + d / 7; m.title = '📦 Deliver the order';
        this.audio.play('pickup');
        this.ui.toast(`📦 Order picked up! Deliver within ${Math.round(m.timeLeft)}s for a tip.`);
      } else if (m.stage === 'drop') {
        m.timeLeft -= dt;
        if (near(m.target, 4)) {
          const base = (80 + m.dist * 1.3) * this.payMult('delivery');
          const tip = m.timeLeft > 0 ? base * 0.5 : 0;
          this.cancelMission(true);
          this.s.jobXP.delivery = (this.s.jobXP.delivery || 0) + 1;
          this.earn(base + tip, tip ? '📦 Delivered on time! (+tip)' : '📦 Delivered (late, no tip).', true);
        }
      }
    } else if (m.type === 'taxi') {
      if (m.stage === 'pickup') {
        m.pax.group.lookAt(p.x, 0, p.z);
        m.pax.armR.rotation.x = -2.4 + Math.sin(performance.now() * 0.01) * 0.3;
        if (near(m.target, 6)) {
          if (player.vehicleKind() !== 'car') { if (!m.warned) { m.warned = true; this.ui.toast('🚕 Passenger: "Where is your car, bhai?" Come back in a car!'); } return; }
          this.scene.remove(m.pax.group);
          let t, d; for (let k = 0; k < 50; k++) { t = W.randomRoadsidePoint(); d = t.distanceTo(p); if (d > 140 && d < 420) break; }
          m.stage = 'drop'; m.target = t; m.dist = d; m.title = '🚕 Drop the passenger';
          this.audio.play('pickup'); this.ui.toast('🚕 Passenger on board! Follow the GPS.');
        }
      } else if (near(m.target, 7)) {
        const fare = (500 + m.dist * 6) * this.payMult('taxi');
        this.cancelMission(true);
        this.s.jobXP.taxi = (this.s.jobXP.taxi || 0) + 1;
        this.earn(fare, '🚕 Ride complete!', true);
      }
    }
  }

  // ── shopping ──
  buyVehicle(id) {
    const v = VEHICLES.find(x => x.id === id);
    if (this.s.vehicles.includes(id)) return;
    if (!this.pay(v.price)) return;
    this.s.vehicles.push(id);
    this.ui.bigToast(`${v.icon} NEW RIDE!`, `${v.name} — press V to ride`);
    this.unlock('wheels'); if (id === 'heli') this.unlock('sky');
    this.checkProgress(); this.save();
  }
  sellVehicle(id) {
    const v = VEHICLES.find(x => x.id === id), i = this.s.vehicles.indexOf(id); if (i < 0) return;
    this.s.vehicles.splice(i, 1); this.onVehicleSold?.(id);
    this.earn(v.price * 0.6, `Sold ${v.name}`);
  }
  buyProperty(id) {
    const p = PROPERTIES.find(x => x.id === id);
    if (this.s.homes.includes(id)) return;
    if (!this.pay(p.price)) return;
    this.s.homes.push(id); this.s.propValue[id] = p.price;
    if (p.comfort >= this.homeDef().comfort) this.s.home = id;
    this.ui.bigToast(`${p.icon} PROPERTY BOUGHT!`, p.name);
    this.unlock('roof'); if (id === 'island') this.unlock('island');
    this.updatePropertyLabels(); this.checkProgress(); this.save();
  }
  sellProperty(id) {
    if (id === this.s.home) return this.ui.toast('🏠 You cannot sell the home you live in. Move first!');
    if (id === 'footpath') return;
    const v = (this.s.propValue[id] || 0) * 0.95;
    this.s.homes = this.s.homes.filter(h => h !== id); delete this.s.propValue[id];
    this.earn(v, 'Property sold'); this.updatePropertyLabels();
  }
  setHome(id) { if (!this.s.homes.includes(id)) return; this.s.home = id; this.ui.toast(`🏠 Moved into ${PROPERTIES.find(p => p.id === id).name}.`, 'good'); this.updatePropertyLabels(); }
  updatePropertyLabels() {
    for (const p of PROPERTIES) {
      const sub = p.id === this.s.home ? '🏠 YOUR HOME' : this.s.homes.includes(p.id) ? '✅ OWNED · RENTED OUT' : p.price ? 'FOR SALE · ' + fmt(p.price) : 'FREE';
      this.world.setMarkerSub(p.id, sub);
    }
  }
  bizIncome(id, lvl) { const b = BUSINESSES.find(x => x.id === id); return b.income * (1 + (lvl - 1) * 0.45); }
  bizUpgradeCost(id, lvl) { const b = BUSINESSES.find(x => x.id === id); return b.price * 0.6 * lvl; }
  buyBiz(id) {
    const b = BUSINESSES.find(x => x.id === id), s = this.s;
    if (s.biz[id]) {
      if (s.biz[id] >= BIZ_MAX_LEVEL) return;
      const c = this.bizUpgradeCost(id, s.biz[id]);
      if (!this.pay(c)) return;
      s.biz[id]++; s.bizInvested[id] += c;
      this.ui.toast(`⬆️ ${b.name} upgraded to level ${s.biz[id]}!`, 'good');
    } else {
      if (!this.pay(b.price)) return;
      s.biz[id] = 1; s.bizInvested[id] = b.price;
      this.ui.bigToast(`${b.icon} YOU'RE THE MALIK!`, `${b.name} earns ${fmt(b.income)}/day`);
      this.unlock('boss'); if (Object.keys(s.biz).length >= 5) this.unlock('tycoon');
    }
    this.checkProgress(); this.save();
  }
  sellBiz(id) {
    const s = this.s; if (!s.biz[id]) return;
    const v = s.bizInvested[id] * 0.7; delete s.biz[id]; delete s.bizInvested[id];
    this.earn(v, 'Business sold');
  }
  buyItem(id) {
    const it = ITEMS.find(x => x.id === id);
    if (this.s.items.includes(id)) return;
    if (!this.pay(it.price)) return;
    this.s.items.push(id); this.onOutfit?.();
    if (id === 'yacht') this.world.addYacht();
    this.ui.toast(`${it.icon} You bought ${it.name}!`, 'good');
    this.checkProgress(); this.save();
  }

  // ── bank ──
  deposit(a) { a = a === 'all' ? this.s.cash : Math.min(a, this.s.cash); if (a <= 0) return; this.s.cash -= a; this.s.bank += a; this.audio.play('click'); }
  withdraw(a) { a = a === 'all' ? this.s.bank : Math.min(a, this.s.bank); if (a <= 0) return; this.s.bank -= a; this.s.cash += a; this.audio.play('click'); }
  loanLimit() { return Math.max(0, 50000 + Math.max(0, this.netWorth() + this.s.loan) * 0.4 - this.s.loan); }
  takeLoan(a) { a = Math.min(a, this.loanLimit()); if (a < 1) return this.ui.toast('🏦 Loan limit reached.', 'bad'); this.s.loan += a; this.s.cash += a; this.audio.play('cash'); this.ui.toast(`🏦 Loan approved: ${fmt(a)} (2.5% daily interest!)`); }
  repay(a) { a = a === 'all' ? this.s.loan : a; a = Math.min(a, this.s.loan, this.s.cash + this.s.bank); if (a <= 0) return; this.pay(a, true); this.s.loan -= a; this.ui.toast(`🏦 Repaid ${fmt(a)}.`, 'good'); }

  // ── stocks ──
  tickStocks() {
    for (const st of STOCKS) {
      const P = this.s.prices[st.sym];
      const g = (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
      P.p = Math.max(0.5, P.p * (1 + st.drift + st.vol * g * 0.6));
      P.hist.push(P.p); if (P.hist.length > 80) P.hist.shift();
    }
  }
  stockNews() {
    const st = STOCKS[(Math.random() * STOCKS.length) | 0], up = Math.random() < 0.55;
    const k = (0.08 + Math.random() * 0.2) * (st.sym === 'DOGE' ? 2 : 1);
    const P = this.s.prices[st.sym]; P.p *= up ? 1 + k : 1 - k * 0.8;
    const good = [`${st.name} wins a huge government contract!`, `${st.name} reports record profits!`, `Celebrity invests in ${st.name}!`];
    const bad = [`${st.name} CEO caught in scandal!`, `${st.name} misses earnings target.`, `Raid at ${st.name} headquarters!`];
    const msg = (up ? good : bad)[(Math.random() * 3) | 0];
    this.s.news.unshift({ day: this.day, t: this.clock(), msg, up, sym: st.sym });
    this.s.news = this.s.news.slice(0, 12);
    if (this.s.stocks[st.sym]?.qty || this.s.items.includes('phone')) this.ui?.toast(`📰 ${msg} <b class="${up ? 'good' : 'bad'}">${st.sym} ${up ? '▲' : '▼'}${Math.round(k * 100)}%</b>`);
  }
  buyStock(sym, q) {
    const P = this.s.prices[sym];
    if (q === 'max') q = Math.floor((this.s.cash + this.s.bank) / P.p);
    if (q <= 0) return;
    const cost = q * P.p; if (!this.pay(cost)) return;
    const h = this.s.stocks[sym] ||= { qty: 0, avg: 0 };
    h.avg = (h.avg * h.qty + cost) / (h.qty + q); h.qty += q;
  }
  sellStock(sym, q) {
    const h = this.s.stocks[sym]; if (!h || !h.qty) return;
    if (q === 'max') q = h.qty; q = Math.min(q, h.qty);
    const P = this.s.prices[sym], val = q * P.p, profit = (P.p - h.avg) * q;
    h.qty -= q; this.s.cash += val; this.s.stockProfit += profit;
    if (!h.qty) delete this.s.stocks[sym];
    this.audio.play('cash');
    this.ui.toast(`📈 Sold ${q} ${sym} for ${fmt(val)} (${profit >= 0 ? '+' : ''}${fmt(profit)})`, profit >= 0 ? 'good' : 'bad');
    if (this.s.stockProfit >= 1e5) this.unlock('trader');
    this.checkProgress();
  }

  // ── casino ──
  spin(bet) {
    if (!this.pay(bet, false)) return null;
    const sym = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'], wts = [30, 25, 18, 13, 9, 5];
    const luck = this.blessing ? 1.25 : 1; if (this.blessing) this.blessing--;
    const pick = () => { let r = Math.random() * 100; for (let i = 0; i < 6; i++) { r -= wts[i]; if (r < 0) return i; } return 0; };
    let reels = [pick(), pick(), pick()];
    if (Math.random() < 0.06 * luck) reels = [reels[0], reels[0], reels[0]];
    const pays = [6, 10, 15, 25, 60, 150];
    let win = 0, jackpot = false;
    if (reels[0] === reels[1] && reels[1] === reels[2]) { win = bet * pays[reels[0]]; jackpot = reels[0] >= 4; }
    else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) win = bet * 1.5;
    if (win) { this.s.cash += win; this.s.stats.casinoWon += win; } else this.s.stats.casinoLost += bet;
    if (jackpot) this.unlock('jackpot');
    this.checkProgress();
    return { reels: reels.map(i => sym[i]), win, jackpot };
  }
  coinFlip(bet, call) {
    if (!this.pay(bet, false)) return null;
    const res = Math.random() < 0.49 ? call : (call === 'H' ? 'T' : 'H');
    const win = res === call ? bet * 2 : 0;
    if (win) { this.s.cash += win; this.s.stats.casinoWon += win; } else this.s.stats.casinoLost += bet;
    this.checkProgress();
    return { res, win };
  }

  // ── random events ──
  randomEvent(h) {
    const s = this.s, w = this.netWorth(), scale = Math.max(1, w / 50000);
    const night = h >= 21 || h < 5;
    const ev = [];
    ev.push(() => { const a = Math.round((200 + Math.random() * 800) * Math.min(scale, 50)); this.earn(a, '👛 You found a wallet on the road!'); });
    ev.push(() => { s.needs.happy = Math.min(100, s.needs.happy + 12); this.ui.toast('📱 Your street-dance reel went viral! Happiness +12', 'good'); });
    if (night && s.cash > 5000 && !this.inVehicle?.()) ev.push(() => { const l = Math.round(s.cash * 0.2); s.cash -= l; this.ui.toast(`🦹 Pickpocket! You lost ${fmt(l)} cash. Use the bank!`, 'bad', 6000); this.audio.play('error'); });
    if (w > 2e5) ev.push(() => { const l = Math.round(Math.min(s.cash + s.bank, 2000 + w * 0.002)); this.pay(l, true); this.ui.toast(`🧾 Unexpected bill: -${fmt(l)}`, 'bad'); });
    if (Object.keys(s.biz).length) ev.push(() => { let inc = 0; for (const [id, l] of Object.entries(s.biz)) inc += this.bizIncome(id, l) * 0.5; this.earn(inc, '🪔 Festival rush! Businesses earned a bonus'); });
    if (s.items.includes('phone')) ev.push(() => this.stockNews());
    if (w > 1e7) ev.push(() => { const t = Math.round(s.cash * 0.03); s.cash -= t; this.ui.toast(`🏛️ Income tax notice: paid ${fmt(t)}.`, 'bad'); });
    ev[(Math.random() * ev.length) | 0]();
  }

  // ── collectibles ──
  initCollectibles() {
    const W = this.world;
    const coinGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.15, 24); coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 1, roughness: 0.2, emissive: 0x6b4e00, emissiveIntensity: 0.6 });
    W.coinSpots.forEach((sp, i) => {
      const m = new THREE.Mesh(coinGeo, coinMat); m.position.set(sp.x, sp.y, sp.z); m.castShadow = true;
      m.visible = !this.s.coins.includes(i); m.userData = { i, roof: !!sp.roof, island: sp.x > 400 };
      this.scene.add(m); this.coinMeshes.push(m);
    });
    const noteMat = new THREE.MeshStandardMaterial({ color: 0x7bd389, roughness: 0.6, emissive: 0x0d3b12, emissiveIntensity: 0.6 });
    for (let k = 0; k < 10; k++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.45), noteMat); m.castShadow = true;
      this.scene.add(m); this.pickups.push({ mesh: m, value: 0, respawn: 0 });
    }
  }
  updateCollectibles(dt, player) {
    const p = player.pos, t = performance.now() * 0.001;
    for (const m of this.coinMeshes) {
      if (!m.visible) continue;
      m.rotation.y = t * 2 + m.userData.i; m.position.y = W_COIN_Y(m) + Math.sin(t * 2 + m.userData.i) * 0.2;
      const dx = m.position.x - p.x, dz = m.position.z - p.z, dy = m.position.y - (p.y + 1);
      if (dx * dx + dz * dz < 4.5 && Math.abs(dy) < 2.6) {
        m.visible = false; this.s.coins.push(m.userData.i);
        const v = m.userData.roof ? 100000 : m.userData.island ? 25000 : 1000;
        this.earn(v, `🏅 Golden coin found! (${this.s.coins.length}/${this.coinMeshes.length})`);
        this.audio.play('coin');
        if (this.s.coins.length >= 20) this.unlock('coins');
      }
    }
    for (const pk of this.pickups) {
      const d = Math.hypot(pk.mesh.position.x - p.x, pk.mesh.position.z - p.z);
      if (pk.respawn > 0) { pk.respawn -= dt; if (pk.respawn <= 0) this.placePickup(pk, p); continue; }
      if (!pk.value || d > 170) { this.placePickup(pk, p); continue; }
      pk.mesh.rotation.y += dt; pk.mesh.position.y = 0.35 + Math.sin(t * 3 + pk.value) * 0.08;
      if (d < 1.8 && p.y < 2) {
        this.s.cash += pk.value; this.s.stats.earned += pk.value;
        this.ui.floatMoney('+' + fmt(pk.value)); this.audio.play('coin');
        pk.value = 0; pk.mesh.visible = false; pk.respawn = 20 + Math.random() * 30;
      }
    }
  }
  placePickup(pk, p) {
    let q; for (let k = 0; k < 30; k++) { q = this.world.randomSidewalkPoint(); const d = q.distanceTo(p); if (d > 25 && d < 150) break; }
    pk.mesh.position.set(q.x, 0.35, q.z); pk.mesh.visible = true;
    pk.value = Math.round(10 + Math.random() * 90);
  }

  // ── persistence ──
  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch (e) { /* storage full or disabled */ }
  }
  static hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!d) return false;
      const base = newState();
      this.s = { ...base, ...d, needs: { ...base.needs, ...d.needs }, stats: { ...base.stats, ...d.stats }, settings: { ...base.settings, ...d.settings }, prices: { ...base.prices, ...d.prices } };
      return true;
    } catch (e) { return false; }
  }
  static wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  update(dt, player) {
    if (!this.busy) this.advance(dt * MIN_PER_SEC, 'live');
    this.stockTimer += dt; if (this.stockTimer > 2) { this.stockTimer = 0; this.tickStocks(); }
    this.saveTimer += dt; if (this.saveTimer > 15) { this.saveTimer = 0; this.save(); }
    this.updateMission(dt, player);
    this.updateCollectibles(dt, player);
  }
}
function W_COIN_Y(m) { return m.userData.baseY ?? (m.userData.baseY = m.position.y); }
