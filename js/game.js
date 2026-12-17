// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich life sim: rules
//  An orphan (anath) leaves the orphanage at 14 and lives month by month:
//  salary + business + rent + YouTube in; food, rent, vehicles, EMI, tax out.
// ───────────────────────────────────────────────────────────
import { RANKS, JOBS, EDUCATION, COURSES, VEHICLES, PROPERTIES, BUSINESSES, BIZ_GROWTH, BIZ_MILESTONES, ITEMS, FOOD, TREATS, GYMS, CONTESTS, VACATIONS, VIDEO, HORSES, STOCKS, ACHIEVEMENTS, GOAL, MONTH_SECONDS, START_AGE, ADULT, MONTHS, NAMES_F, NAMES_M } from './data.js';

const SAVE_KEY = 'riseup_life_save_v4';
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];

export function fmt(n) {
  const neg = n < 0; n = Math.abs(n); let s;
  if (n >= 1e7) s = (n / 1e7).toLocaleString('en-IN', { maximumFractionDigits: n >= 1e9 ? 1 : 2 }) + ' Cr';
  else if (n >= 1e5) s = (n / 1e5).toFixed(2) + ' L';
  else s = Math.round(n).toLocaleString('en-IN');
  return (neg ? '-₹' : '₹') + s;
}
export function fmtN(n) { return n >= 1e7 ? (n / 1e7).toFixed(2) + ' Cr' : n >= 1e5 ? (n / 1e5).toFixed(2) + ' L' : Math.round(n).toLocaleString('en-IN'); }

function walk(st) { const h = []; let p = st.price; for (let k = 0; k < 60; k++) { p *= 1 + (Math.random() - 0.5) * st.vol * 2; h.unshift(p); } h[59] = st.price; return h; }

export function newState() {
  return {
    v: 4, cash: 200, bank: 0, loan: 0, months: 0, tick: 0, speed: 1, gen: 1, name: pick(NAMES_M),
    stats: { health: 60, happy: 25, smarts: 15, looks: 25 }, boost: 0,
    job: 'beggar', jobMonths: 0, overtime: false, edu: 0, study: null, course: null, courses: [],
    vehicles: [], homes: [], rentId: null, items: [], biz: {}, bizSpent: {},
    food: 'cheap', gym: 'none', cd: {}, wins: 0,
    partner: null, kids: [], pet: null, donated: 0,
    fd: [], ins: { health: false, car: false }, yt: null,
    stocks: {}, prices: Object.fromEntries(STOCKS.map(s => [s.sym, { p: s.price, open: s.price, hist: walk(s) }])),
    stockProfit: 0, ach: [], rankIdx: 0, won: false, dead: false, eventIn: 3, pending: [],
    casinoWon: 0, casinoLost: 0, news: [], last: null, earned: 0,
    settings: { quality: null, sound: true, music: true }, savedAt: Date.now(),
  };
}

export class Game {
  constructor() { this.s = newState(); this.ui = null; this.audio = null; this.stockT = 0; this.saveT = 0; }

  // ── time ──
  get age() { return START_AGE + Math.floor(this.s.months / 12); }
  get monthName() { return MONTHS[this.s.months % 12]; }
  get monthFrac() { return this.s.tick / MONTH_SECONDS; }
  ageText() { return `${this.age} saal ${this.s.months % 12} mahine`; }
  adult() { return this.age >= ADULT; }
  needAdult(what) { if (this.adult()) return true; this.ui?.toast(`🔞 ${what} ke liye 18 saal ka hona zaroori hai.`, 'bad'); return false; }

  // ── lookups ──
  job() { return JOBS.find(j => j.id === this.s.job) || JOBS[0]; }
  owns(list, id) { return list.some(x => x.id === id); }
  home() {
    let best = PROPERTIES[0];
    for (const p of PROPERTIES) if (this.owns(this.s.homes, p.id) || this.s.rentId === p.id) best = p;
    return best;
  }
  bestVehicle() { let b = null; for (const v of VEHICLES) if (this.owns(this.s.vehicles, v.id)) b = v; return b; }
  tier() { return PROPERTIES.indexOf(this.home()); }
  gymDef() { return GYMS.find(g => g.id === this.s.gym) || GYMS[0]; }
  hasCourse(id) { return this.s.courses.includes(id); }

  // ── income parts ──
  raise() { return Math.min(0.8, 0.08 * Math.floor(this.s.jobMonths / 12)); }
  salary() {
    const s = this.s, st = s.stats;
    let p = this.job().pay * (1 + this.raise()) * (0.8 + st.happy / 250);
    if (st.health < 25) p *= 0.8;
    if (s.overtime) p *= 1.3;
    return p;
  }
  bizLevelMult(l) { let m = 1; for (const x of BIZ_MILESTONES) if (l >= x) m *= 2; return m; }
  bizProfit(id, l = this.s.biz[id] || 0) { const b = BUSINESSES.find(x => x.id === id); return b.profit * l * this.bizLevelMult(l); }
  bizCost(id, n = 1) { const b = BUSINESSES.find(x => x.id === id), l = this.s.biz[id] || 0; let c = 0; for (let k = 0; k < n; k++) c += b.price * BIZ_GROWTH ** (l + k); return c; }
  bizMaxAffordable(id) { let n = 0; while (n < 300 && this.canPay(this.bizCost(id, n + 1))) n++; return n; }
  totalBiz() { let t = 0; for (const id in this.s.biz) t += this.bizProfit(id); return t; }
  rentIncome() { const live = this.home().id; let r = 0; for (const h of this.s.homes) if (h.id !== live) r += PROPERTIES.find(p => p.id === h.id).rent * (h.value / PROPERTIES.find(p => p.id === h.id).price); return r; }
  ytIncome() { const y = this.s.yt; if (!y) return 0; return y.subs * 0.08 + (y.subs >= 100000 ? y.subs * 0.15 : 0); }
  tax(g) { return Math.max(0, Math.min(g, 100000) - 60000) * 0.1 + Math.max(0, Math.min(g, 250000) - 100000) * 0.2 + Math.max(0, g - 250000) * 0.3; }
  healthPremium() { return Math.round(300 + Math.max(0, this.age - 18) * 40 + this.tier() * 400); }
  carPremium() { const v = this.bestVehicle(); return v && v.id !== 'bicycle' ? Math.round(v.price * 0.0025) : 0; }

  // full monthly statement (used for both the HUD forecast and the real month end)
  monthly() {
    const s = this.s, inc = {}, exp = {};
    const sal = this.salary(); if (sal) inc['💼 Salary'] = sal;
    const bz = this.totalBiz(); if (bz) inc['🏪 Business'] = bz;
    const ri = this.rentIncome(); if (ri) inc['🏘️ Kiraya aamdani'] = ri;
    const yt = this.ytIncome(); if (yt >= 1) inc['▶️ YouTube'] = yt;
    const bi = s.bank * 0.065 / 12; if (bi >= 1) inc['🏦 Bank byaaj'] = bi;
    const gross = sal + bz + ri + yt;
    const f = FOOD.find(x => x.id === s.food); exp[f.icon + ' Khana'] = f.cost * (1 + (s.partner?.status === 'married' ? 0.8 : 0) + s.kids.length * 0.4);
    if (s.rentId) exp['🏠 Kiraya'] = PROPERTIES.find(p => p.id === s.rentId).rent;
    let up = 0; for (const h of s.homes) up += h.value * 0.0008; if (up) exp['🔧 Ghar maintenance'] = up;
    let vc = 0; for (const v of s.vehicles) vc += VEHICLES.find(x => x.id === v.id).cost; if (vc) exp['⛽ Gaadi kharcha'] = vc;
    const gy = this.gymDef(); if (gy.cost) exp[gy.icon + ' Gym'] = gy.cost;
    if (s.pet) exp['🐕 Pet'] = 2500;
    if (s.kids.length) exp['👶 Bachche'] = s.kids.reduce((a, k) => a + 4000 + (k.months >= 48 ? [500, 2000, 6000, 15000, 40000, 100000, 200000, 300000][this.tier()] : 0), 0);
    if (s.partner?.status === 'married') exp['💑 Ghar-grihasti'] = 3000 + gross * 0.04;
    if (s.ins.health) exp['🛡️ Health insurance'] = this.healthPremium();
    if (s.ins.car && this.carPremium()) exp['🛡️ Gaadi insurance'] = this.carPremium();
    if (s.loan > 0) exp['📉 Loan byaaj'] = s.loan * 0.01;
    const t = this.tax(gross); if (t > 0) exp['🧾 Income tax'] = t;
    let I = 0, E = 0; for (const k in inc) I += inc[k]; for (const k in exp) E += exp[k];
    return { inc, exp, I, E, net: I - E, gross };
  }

  // ── stats ──
  happyTarget() {
    const s = this.s; let t = 25 + this.home().happy * 0.6;
    const v = this.bestVehicle(); if (v) t += v.happy;
    for (const id of s.items) t += ITEMS.find(i => i.id === id).happy || 0;
    t += FOOD.find(x => x.id === s.food).happy + this.gymDef().happy;
    if (s.partner) t += 4 + s.partner.rel * 0.12;
    t += s.kids.length * 4 + (s.pet ? 5 : 0) + Math.min(8, Math.log10(1 + s.donated) * 1.2);
    if (s.overtime) t -= 8; if (s.loan > 0) t -= 8;
    return clamp(t + s.boost);
  }
  looksBonus() { let b = 0; for (const id of this.s.items) b += ITEMS.find(i => i.id === id).looks || 0; return b + this.gymDef().looks; }
  netWorth() {
    const s = this.s; let w = s.cash + s.bank - s.loan;
    for (const f of s.fd) w += f.amt;
    for (const h of s.homes) w += h.value;
    for (const v of s.vehicles) w += v.value;
    for (const id of s.items) { const i = ITEMS.find(x => x.id === id); w += i.price * (id === 'art' ? 1.2 : 0.3); }
    for (const id in s.bizSpent) w += s.bizSpent[id] * 0.8;
    for (const [sym, h] of Object.entries(s.stocks)) w += h.qty * s.prices[sym].p;
    return w;
  }
  rank() { const w = this.netWorth(); let r = 0; RANKS.forEach((x, i) => { if (w >= x.min) r = i; }); return r; }

  // ── money ──
  canPay(a) { return this.s.cash + this.s.bank >= a; }
  pay(a, quiet) {
    if (!this.canPay(a)) { if (!quiet) { this.ui?.toast(`❌ Paise kam hain! Chahiye ${fmt(a)}`, 'bad'); this.audio?.play('error'); } return false; }
    const c = Math.min(Math.max(0, this.s.cash), a); this.s.cash -= c; this.s.bank -= a - c;
    if (!quiet) this.audio?.play('buy');
    return true;
  }
  gain(a) { this.s.cash += a; if (a > 0) this.s.earned += a; }
  used(key) { return this.s.cd[key] === this.s.months; }
  once(key) { const s = this.s; if (s.cd[key] === s.months) { this.ui?.toast('⏳ Ye is mahine ho chuka. Agle mahine phir.', 'bad'); return false; } s.cd[key] = s.months; return true; }
  // pay a one-per-month activity: checks money first, then the monthly limit
  monthlyPay(key, cost) { if (!this.canPay(cost)) return this.pay(cost); if (!this.once(key)) return false; return this.pay(cost); }

  // ── work ──
  jobBlock(j) {
    const s = this.s, n = j.need;
    if (n.age && this.age < n.age) return `Umar ${n.age}+ chahiye`;
    if (n.item && !s.items.includes(n.item)) return `${ITEMS.find(i => i.id === n.item).name} chahiye`;
    if (n.veh) { const idx = VEHICLES.findIndex(v => v.id === n.veh); if (!s.vehicles.some(v => VEHICLES.findIndex(x => x.id === v.id) >= idx)) return `${VEHICLES[idx].name} ya behtar gaadi chahiye`; }
    if (n.edu && s.edu < n.edu) return `${EDUCATION[n.edu].name} chahiye`;
    if (n.course && !this.hasCourse(n.course)) return `${COURSES.find(c => c.id === n.course).name} course chahiye`;
    if (n.smarts && s.stats.smarts < n.smarts) return `Dimaag 🧠 ${n.smarts}+ chahiye`;
    if (n.biz && Object.keys(s.biz).length < n.biz) return `${n.biz} business ke malik bano`;
    return null;
  }
  takeJob(id) {
    const j = JOBS.find(x => x.id === id), why = this.jobBlock(j);
    if (why) return this.ui.toast('🔒 ' + why, 'bad');
    this.s.job = id; this.s.jobMonths = 0; this.audio.play('achieve');
    this.ui.toast(`💼 Naya kaam: <b>${j.name}</b> — ${fmt(j.pay)}/mahina`, 'good');
    if (id !== 'beggar') this.unlock('job'); if (id === 'pilot') this.unlock('pilot');
    this.after();
  }
  quitJob() { this.s.job = 'none'; this.s.jobMonths = 0; this.s.overtime = false; this.ui.toast('🚪 Naukri chhod di.'); this.after(); }
  toggleOvertime() { this.s.overtime = !this.s.overtime; this.ui.toast(this.s.overtime ? '⏱️ Overtime ON: +30% salary, par health aur khushi kam hogi.' : 'Overtime band.'); }

  // ── study ──
  enroll() {
    const s = this.s, next = EDUCATION[s.edu + 1]; if (!next || s.study) return;
    if (!this.pay(next.fee)) return;
    s.study = { id: next.id, left: next.months };
    this.ui.toast(`🎓 ${next.name} me admission! ${next.months} mahine lagenge.`, 'good');
  }
  courseBlock(c) {
    if (this.hasCourse(c.id)) return 'Ho chuka';
    if (c.minAge && this.age < c.minAge) return `Umar ${c.minAge}+ chahiye`;
    if (c.edu && this.s.edu < c.edu) return `${EDUCATION[c.edu].name} chahiye`;
    if (this.s.course) return 'Ek course chal raha hai';
    return null;
  }
  takeCourse(id) {
    const c = COURSES.find(x => x.id === id), why = this.courseBlock(c);
    if (why) return this.ui.toast('🔒 ' + why, 'bad');
    if (!this.pay(c.fee)) return;
    this.s.course = { id, left: c.months }; this.ui.toast(`${c.icon} ${c.name} shuru — ${c.months} mahine`, 'good');
  }

  // ── homes ──
  buyHome(id) {
    const s = this.s, p = PROPERTIES.find(x => x.id === id); if (this.owns(s.homes, id)) return;
    if (p.price > 200000 && !this.needAdult('Property khareedne')) return;
    if (!this.pay(p.price)) return;
    s.homes.push({ id, value: p.price });
    if (s.rentId && PROPERTIES.findIndex(x => x.id === s.rentId) <= PROPERTIES.indexOf(p)) s.rentId = null;
    this.ui.bigToast(`${p.icon} APNA GHAR!`, p.name); this.unlock('roof'); if (id === 'island') this.unlock('island');
    if (this.rentIncome() > 0) this.unlock('landlord');
    this.after();
  }
  rentHome(id) {
    const s = this.s, p = PROPERTIES.find(x => x.id === id);
    if (!this.pay(p.rent * 2)) return; // deposit
    s.rentId = id; this.ui.toast(`🔑 ${p.name} kiraye pe liya — ${fmt(p.rent)}/mahina (2 mahine ka deposit diya)`, 'good');
    if (this.rentIncome() > 0) this.unlock('landlord');
    this.after();
  }
  stopRent() { this.s.rentId = null; this.ui.toast('📦 Kiraye ka ghar chhod diya.'); this.after(); }
  sellHome(id) {
    const s = this.s, h = s.homes.find(x => x.id === id); if (!h) return;
    const v = h.value * 0.97; s.homes = s.homes.filter(x => x !== h); this.gain(v); this.audio.play('cash');
    this.ui.toast(`🏷️ Ghar becha: +${fmt(v)} (3% brokerage)`, 'good'); this.after();
  }

  // ── vehicles & items ──
  vehBlock(v) { if (v.id !== 'bicycle' && !this.hasCourse('license')) return 'Driving License chahiye (Padhai tab)'; return null; }
  buyVehicle(id) {
    const s = this.s, v = VEHICLES.find(x => x.id === id); if (this.owns(s.vehicles, id)) return;
    const why = this.vehBlock(v); if (why) return this.ui.toast('🔒 ' + why, 'bad');
    if (!this.pay(v.price)) return;
    s.vehicles.push({ id, value: v.price }); this.ui.bigToast(`${v.icon} NAYI GAADI!`, v.name);
    this.unlock('wheels'); if (id === 'heli') this.unlock('sky'); this.after();
  }
  sellVehicle(id) {
    const s = this.s, v = s.vehicles.find(x => x.id === id); if (!v) return;
    s.vehicles = s.vehicles.filter(x => x !== v); this.gain(v.value); this.audio.play('cash');
    this.ui.toast(`🏷️ Gaadi bech di: +${fmt(v.value)}`, 'good'); this.after();
  }
  buyItem(id) {
    const s = this.s, i = ITEMS.find(x => x.id === id); if (s.items.includes(id) || !this.pay(i.price)) return;
    s.items.push(id); if (i.smarts) s.stats.smarts = clamp(s.stats.smarts + i.smarts);
    this.ui.toast(`${i.icon} ${i.name} khareeda!`, 'good'); this.after();
  }
  buyBiz(id, n = 1) {
    if (!this.needAdult('Business kholne')) return;
    if (n === 'max') n = Math.max(1, this.bizMaxAffordable(id));
    const b = BUSINESSES.find(x => x.id === id), cost = this.bizCost(id, n); if (!this.pay(cost)) return;
    const s = this.s, before = s.biz[id] || 0, first = !before;
    s.biz[id] = before + n; s.bizSpent[id] = (s.bizSpent[id] || 0) + cost;
    if (first) { this.ui.bigToast(`${b.icon} AAP MALIK HO!`, b.name); this.unlock('boss'); }
    else this.ui.toast(`${b.icon} ${b.name}: ab ${s.biz[id]} branches`, 'good');
    const hit = BIZ_MILESTONES.find(m => before < m && s.biz[id] >= m);
    if (hit) this.ui.toast(`🚀 ${b.name} ki ${hit} branches! Profit DOUBLE!`, 'gold');
    if (Object.keys(s.biz).length >= 5) this.unlock('tycoon');
    this.after();
  }
  after() { this.onLook?.(); this.checkProgress(); this.save(); }

  // ── food ──
  setFood(id) { this.s.food = id; this.ui.toast(`${FOOD.find(f => f.id === id).icon} Khana plan badla.`); }
  treat(id) { const t = TREATS.find(x => x.id === id); if (!this.monthlyPay('treat', t.cost)) return; this.s.boost = Math.max(this.s.boost, t.happy); this.ui.toast(`${t.icon} ${t.name}! Khushi +${t.happy}`, 'good'); }

  // ── fitness ──
  setGym(id) { this.s.gym = id; const g = this.gymDef(); this.ui.toast(id === 'none' ? 'Gym chhod diya.' : `${g.icon} ${g.name} join kiya — ${fmt(g.cost)}/mahina`, 'good'); }
  workout() { if (this.s.gym === 'none') return this.ui.toast('🏋️ Pehle gym join karo.', 'bad'); if (!this.once('workout')) return; const st = this.s.stats; st.health = clamp(st.health + 2); st.looks = clamp(st.looks + 2); this.ui.toast('💪 Jamke workout! Health +2, Looks +2', 'good'); }
  yoga() { if (!this.once('yoga')) return; this.s.stats.health = clamp(this.s.stats.health + 1); this.s.boost = Math.max(this.s.boost, 4); this.ui.toast('🧘 Subah ka yoga. Mann shaant.', 'good'); }
  doctorCost() { const c = [500, 1500, 3000, 8000, 20000, 50000, 100000, 200000][this.tier()]; return this.s.ins.health ? Math.round(c * 0.1) : c; }
  doctor() { if (!this.monthlyPay('doc', this.doctorCost())) return; this.s.stats.health = clamp(this.s.stats.health + 12); this.ui.toast('🩺 Check-up + dawai. Health +12', 'good'); }
  contest(id) {
    const c = CONTESTS.find(x => x.id === id), st = this.s.stats, v = st[c.stat];
    if (v < c.min) return this.ui.toast(`🔒 ${c.stat === 'health' ? 'Health' : 'Looks'} ${c.min}+ chahiye`, 'bad');
    if (!this.monthlyPay('contest', c.fee)) return;
    const ch = Math.min(0.85, (v - c.min + 10) / 60);
    if (Math.random() < ch) {
      this.gain(c.prize); this.s.wins++; this.s.boost = Math.max(this.s.boost, 15); this.unlock('champ');
      if (this.s.yt) this.s.yt.subs += c.prize / 10;
      this.audio.play('jackpot'); this.ui.bigToast(`${c.icon} JEET GAYE!`, `${c.name} — inaam ${fmt(c.prize)}`);
    } else {
      if (c.risk) { st.health = clamp(st.health - 15); this.ui.toast(`🤕 ${c.name} haar gaye aur chot lagi. Health -15`, 'bad'); }
      else this.ui.toast(`😓 ${c.name} me haar gaye. Agli baar!`, 'bad');
    }
  }

  // ── travel ──
  vacCost(v) { const s = this.s; return v.cost * (1 + (s.partner ? 1 : 0) + s.kids.length * 0.5); }
  vacation(id) {
    const v = VACATIONS.find(x => x.id === id), s = this.s;
    if (v.abroad && !this.needAdult('Videsh jaane (passport)')) return;
    if (!this.monthlyPay('vac', this.vacCost(v))) return;
    s.boost = Math.max(s.boost, v.happy); if (s.partner) s.partner.rel = clamp(s.partner.rel + 15);
    this.audio.play('levelup'); this.ui.bigToast(`${v.icon} ${v.name}`, `${s.partner || s.kids.length ? 'Parivaar ke saath ' : ''}mazaa aa gaya! Khushi +${v.happy}`);
    if (v.abroad) this.unlock('travel'); if (id === 'space') this.unlock('space');
  }

  // ── people (no parents: you grew up in an orphanage) ──
  visitOrphanage() { if (!this.once('orph')) return; this.s.boost = Math.max(this.s.boost, 6); this.ui.toast('🏚️ Anathalay gaye. Bachchon ke saath khele, purani yaadein taaza hui.', 'good'); }
  donate(a) {
    if (!this.pay(a)) return; const s = this.s; s.donated += a; s.boost = Math.max(s.boost, Math.min(25, 5 + Math.log10(a) * 2));
    this.ui.toast(`🙏 Anathalay ko ${fmt(a)} daan. Kul daan: ${fmt(s.donated)}`, 'good');
    if (s.donated >= 1e6) this.unlock('daan');
  }
  donateAmounts() { return [1000, 10000, 100000, 1000000, 10000000].filter(a => a <= Math.max(1000, (this.s.cash + this.s.bank) * 0.5)).slice(-3); }
  adopt() {
    const s = this.s;
    if (this.age < 25) return this.ui.toast('🔒 God lene ke liye umar 25+ chahiye.', 'bad');
    if (this.tier() < 2) return this.ui.toast('🔒 Kam se kam 1RK room chahiye.', 'bad');
    if (s.kids.length >= 4) return this.ui.toast('👨‍👧‍👦 Itne bachche kaafi hain!', 'bad');
    if (!this.pay(50000)) return;
    const g = Math.random() < 0.5, name = pick(g ? NAMES_F : NAMES_M);
    s.kids.push({ name, girl: g, months: 36 + ((Math.random() * 48) | 0), adopted: true });
    this.unlock('adopt'); this.unlock('parent'); this.audio.play('jackpot');
    this.ui.bigToast('🤲 NAYA PARIVAAR', `${name} ko anathalay se god liya. Ab use wo pyaar milega jo aapko nahi mila.`); this.after();
  }
  matchChance() { const s = this.s; return Math.min(0.9, 0.15 + s.stats.looks / 220 + this.tier() * 0.05 + s.stats.happy / 500); }
  findPartner() {
    const s = this.s; if (s.partner || !this.needAdult('Dating')) return;
    if (!s.items.includes('phone')) return this.ui.toast('📱 Dating app ke liye Smartphone chahiye (Shopping tab).', 'bad');
    if (!this.once('date-find')) return;
    if (Math.random() < this.matchChance()) { s.partner = { name: pick(NAMES_F), rel: 45, status: 'dating', months: 0 }; this.audio.play('achieve'); this.ui.bigToast('💘 MATCH!', `${s.partner.name} ke saath date fix!`); this.after(); }
    else this.ui.toast('💔 Is mahine koi match nahi mila. Looks badhao, ghar bada karo!', 'bad');
  }
  dateCost() { return [300, 800, 1500, 3000, 10000, 25000, 60000, 150000][this.tier()]; }
  dateNight() { const p = this.s.partner; if (!p || !this.monthlyPay('date', this.dateCost())) return; p.rel = clamp(p.rel + 12); this.s.boost = Math.max(this.s.boost, 6); this.ui.toast(`🌹 ${p.name} ke saath date. Pyaar +12`, 'good'); }
  giftCost() { return Math.max(1000, Math.round(this.monthly().gross * 0.15)); }
  giftPartner() { const p = this.s.partner; if (!p || !this.monthlyPay('gift', this.giftCost())) return; p.rel = clamp(p.rel + 10); this.ui.toast(`🎁 ${p.name} ko gift diya. Pyaar +10`, 'good'); }
  propose() {
    const s = this.s, p = s.partner; if (!p || p.status !== 'dating' || !this.once('propose')) return;
    if (this.age < 21) return this.ui.toast('🔒 Shaadi ke liye umar 21+ chahiye.', 'bad');
    if (p.rel < 70 || Math.random() > p.rel / 100 + 0.1) { p.rel = clamp(p.rel - 10); return this.ui.toast(`😬 ${p.name} ne kaha "abhi nahi…". Pyaar 70+ karo.`, 'bad'); }
    const grand = Math.max(2e6, this.netWorth() * 0.03);
    this.ui.modal('💍 HAAN!', `<p><b>${p.name}</b> ne haan keh diya! Shaadi kaisi karni hai?</p>`, [
      ['💒 Grand Shaadi (' + fmt(grand) + ')', () => this.wed(grand, 30)],
      ['🎊 Normal Shaadi (₹5 L)', () => this.wed(5e5, 18)],
      ['📝 Court Marriage (₹15,000)', () => this.wed(15000, 8)],
    ]);
  }
  wed(cost, happy) {
    const s = this.s; if (!s.partner) return;
    if (!this.pay(cost, true)) { this.ui.toast('❌ Itne paise nahi. Agle mahine phir propose karo.', 'bad'); return; }
    s.partner.status = 'married'; s.partner.rel = clamp(s.partner.rel + 15); s.boost = Math.max(s.boost, happy);
    this.audio.play('jackpot'); this.ui.bigToast('💒 SHAADI MUBARAK!', `Aap aur ${s.partner.name} ab hamesha saath.`); this.unlock('love'); this.after();
  }
  breakUp() {
    const s = this.s, p = s.partner; if (!p) return;
    if (p.status === 'married') { const l = Math.max(0, (s.cash + s.bank) * 0.3); this.pay(l, true); this.ui.toast(`⚖️ Talaaq ho gaya. Alimony: ${fmt(l)}`, 'bad'); }
    else this.ui.toast(`💔 ${p.name} se breakup ho gaya.`, 'bad');
    s.partner = null; s.boost = 0; s.stats.happy = clamp(s.stats.happy - 15); this.after();
  }
  planBaby() {
    const s = this.s, p = s.partner; if (!p || p.status !== 'married') return;
    if (s.pending.some(x => x.kind === 'baby')) return this.ui.toast('🤰 Baby aane wala hai!');
    if (s.kids.length >= 4) return this.ui.toast('👨‍👩‍👧‍👦 Itne bachche kaafi hain!', 'bad');
    if (p.rel < 50) return this.ui.toast(`${p.name} abhi ready nahi. Pyaar 50+ karo.`, 'bad');
    s.pending.push({ in: 9, kind: 'baby' }); this.ui.toast('🤰 Khushkhabri! 9 mahine me baby aayega.', 'good');
  }
  adoptPet() { if (this.s.pet || !this.pay(20000)) return; this.s.pet = { name: pick(['Sheru', 'Moti', 'Tommy', 'Bruno', 'Simba']) }; this.ui.toast(`🐕 ${this.s.pet.name} ghar aa gaya!`, 'good'); this.after(); }

  // ── YouTube ──
  startChannel() { if (!this.s.items.includes('phone')) return this.ui.toast('📱 YouTube ke liye Smartphone chahiye.', 'bad'); this.s.yt = { subs: 0, videos: 0, best: 0, lastVid: -1 }; this.ui.toast(`▶️ "${this.s.name} Vlogs" channel shuru!`, 'good'); }
  makeVideo(q) {
    const s = this.s, y = s.yt, v = VIDEO.find(x => x.id === q); if (!y) return;
    if (v.item && !s.items.includes(v.item)) return this.ui.toast('📷 DSLR Camera chahiye (Shopping tab).', 'bad');
    if (!this.monthlyPay('video', v.cost)) return;
    const st = s.stats, viral = Math.random() < 0.06;
    let g = v.base * (0.4 + (st.looks + st.smarts + st.happy) / 200) * (0.5 + Math.random() * 1.5) * Math.sqrt(1 + y.subs / 20000);
    if (viral) g *= 10;
    g = Math.round(g); y.subs += g; y.videos++; y.lastVid = s.months; y.best = Math.max(y.best, g);
    this.audio.play(viral ? 'jackpot' : 'coin');
    if (viral) this.ui.bigToast('🔥 VIDEO VIRAL!', `+${fmtN(g)} subscribers!`); else this.ui.toast(`▶️ Video upload! +${fmtN(g)} subscribers`, 'good');
    if (y.subs >= 1e5) this.unlock('yt'); if (y.subs >= 1e6) this.unlock('ytgold');
  }

  // ── bank, FD, insurance ──
  deposit(a) { a = a === 'all' ? this.s.cash : Math.min(a, this.s.cash); if (a > 0) { this.s.cash -= a; this.s.bank += a; } }
  withdraw(a) { a = a === 'all' ? this.s.bank : Math.min(a, this.s.bank); if (a > 0) { this.s.bank -= a; this.s.cash += a; } }
  openFD(a) { if (!this.pay(a)) return; this.s.fd.push({ amt: a, left: 12 }); this.ui.toast(`🔒 FD khuli: ${fmt(a)} · 12 mahine · 7.5%`, 'good'); }
  breakFD(i) { const f = this.s.fd[i]; if (!f) return; this.s.fd.splice(i, 1); this.gain(f.amt * 0.99); this.ui.toast(`FD tod di (1% penalty): +${fmt(f.amt * 0.99)}`); }
  toggleIns(k) { if (!this.needAdult('Insurance')) return; this.s.ins[k] = !this.s.ins[k]; this.ui.toast(this.s.ins[k] ? '🛡️ Insurance chalu!' : 'Insurance band.', this.s.ins[k] ? 'good' : ''); }
  loanLimit() { if (!this.adult()) return 0; return Math.max(0, this.monthly().gross * 24 + Math.max(0, this.netWorth() + this.s.loan) * 0.5 - this.s.loan); }
  takeLoan(a) { if (!this.needAdult('Loan')) return; a = Math.min(a, this.loanLimit()); if (a < 1) return this.ui.toast('🏦 Loan limit khatam.', 'bad'); this.s.loan += a; this.s.cash += a; this.audio.play('cash'); this.ui.toast(`🏦 Loan mila: ${fmt(a)} (1% mahina byaaj)`); }
  repay(a) { a = a === 'all' ? this.s.loan : a; a = Math.min(a, this.s.loan, Math.max(0, this.s.cash + this.s.bank)); if (a <= 0) return; this.pay(a, true); this.s.loan -= a; if (this.s.loan < 1) this.s.loan = 0; this.ui.toast(`🏦 ${fmt(a)} loan chukaya.`, 'good'); }

  // ── stocks ──
  tickStocks() {
    for (const st of STOCKS) {
      const P = this.s.prices[st.sym], g = (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
      P.p = Math.max(0.5, P.p * (1 + st.drift + st.vol * g * 0.6)); P.hist.push(P.p); if (P.hist.length > 80) P.hist.shift();
    }
  }
  stockNews() {
    const st = pick(STOCKS), up = Math.random() < 0.55, k = 0.08 + Math.random() * 0.2;
    this.s.prices[st.sym].p *= up ? 1 + k : 1 - k * 0.8;
    const msg = up ? pick(['ko bada contract mila!', 'ka profit record tod gaya!', 'me FII buying!']) : pick(['pe SEBI ki jaanch!', 'ka CEO bhaag gaya!', 'ke results kharab!']);
    this.s.news.unshift({ when: `${this.monthName}, umar ${this.age}`, msg, up, sym: st.sym }); this.s.news = this.s.news.slice(0, 10);
    if (this.s.items.includes('phone')) this.ui?.toast(`📰 <b>${st.sym}</b> ${msg}`, up ? 'good' : 'bad');
  }
  buyStock(sym, q) { if (!this.needAdult('Demat account')) return; const P = this.s.prices[sym]; if (q === 'max') q = Math.floor(Math.max(0, this.s.cash + this.s.bank) / P.p); if (q <= 0) return; const c = q * P.p; if (!this.pay(c)) return; const h = this.s.stocks[sym] ||= { qty: 0, avg: 0 }; h.avg = (h.avg * h.qty + c) / (h.qty + q); h.qty += q; }
  sellStock(sym, q) {
    const h = this.s.stocks[sym]; if (!h) return; if (q === 'max') q = h.qty; q = Math.min(q, h.qty); if (q <= 0) return;
    const P = this.s.prices[sym], val = q * P.p, pr = (P.p - h.avg) * q;
    this.s.cash += val; this.s.stockProfit += pr; h.qty -= q; if (!h.qty) delete this.s.stocks[sym];
    this.audio.play('cash'); this.ui.toast(`📈 ${q} ${sym} beche: ${fmt(val)} (${pr >= 0 ? '+' : ''}${fmt(pr)})`, pr >= 0 ? 'good' : 'bad');
    if (this.s.stockProfit >= 1e5) this.unlock('trader');
  }

  // ── casino (18+) ──
  bet(b) { if (!this.needAdult('Casino')) return false; if (!this.pay(b, true)) { this.ui.toast('❌ Paise kam hain!', 'bad'); return false; } return true; }
  settle(bet, win) { if (win) { this.s.cash += win; this.s.casinoWon += win; } else this.s.casinoLost += bet; this.checkProgress(); }
  spin(bet) {
    if (!this.bet(bet)) return null;
    const sym = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'], wts = [30, 25, 18, 13, 9, 5];
    const pk = () => { let r = Math.random() * 100; for (let i = 0; i < 6; i++) { r -= wts[i]; if (r < 0) return i; } return 0; };
    let r = [pk(), pk(), pk()]; if (Math.random() < 0.06) r = [r[0], r[0], r[0]];
    const pays = [6, 10, 15, 25, 60, 150]; let win = 0, jackpot = false;
    if (r[0] === r[1] && r[1] === r[2]) { win = bet * pays[r[0]]; jackpot = r[0] >= 4; } else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) win = bet * 1.5;
    if (jackpot) this.unlock('jackpot'); this.settle(bet, win);
    return { reels: r.map(i => sym[i]), win, jackpot };
  }
  coinFlip(bet, call) {
    if (!this.bet(bet)) return null;
    const res = Math.random() < 0.49 ? call : (call === 'H' ? 'T' : 'H'), win = res === call ? bet * 2 : 0;
    this.settle(bet, win); return { res, win };
  }
  roulette(bet, color) {
    if (!this.bet(bet)) return null;
    const n = (Math.random() * 37) | 0, c = n === 0 ? 'G' : [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n) ? 'R' : 'B';
    const win = c === color ? bet * (c === 'G' ? 14 : 2) : 0;
    if (win && c === 'G') this.unlock('jackpot');
    this.settle(bet, win); return { n, c, win };
  }
  horseRace(bet, idx) {
    if (!this.bet(bet)) return null;
    let r = Math.random(), w = 0; for (let i = 0; i < HORSES.length; i++) { r -= HORSES[i].p; if (r < 0) { w = i; break; } }
    const win = w === idx ? bet * HORSES[idx].odds * 0.95 : 0;
    this.settle(bet, win); return { w, win };
  }
  lottery() { if (!this.bet(100)) return; const r = Math.random(); if (r < 1 / 3000) { this.gain(2e7); this.ui.bigToast('🎟️ LOTTERY LAG GAYI!', '+₹2 Crore!'); this.audio.play('jackpot'); this.unlock('jackpot'); } else if (r < 0.03) { this.gain(1000); this.ui.toast('🎟️ Chhota inaam: +₹1,000', 'good'); } else this.ui.toast('🎟️ Kuch nahi nikla…'); }

  // ── random life events ──
  makeEvent() {
    const s = this.s, S = Math.max(1000, Math.round(this.monthly().gross * 0.6)), r = Math.random, st = s.stats;
    const E = [
      { t: '👛 Wallet Mila', d: `Sadak pe ek wallet pada hai, usme ${fmt(S)} hain. Kya karoge?`, c: [
        ['Wapas karo', () => { s.boost = Math.max(s.boost, 10); this.gain(S * 0.3); this.unlock('honest'); return `😇 Maalik ne khush hoke ${fmt(S * 0.3)} inaam diya!`; }],
        ['Rakh lo', () => { this.gain(S); st.happy = clamp(st.happy - 8); return `🤫 +${fmt(S)}… par mann thoda bhaari hai.`; }]] },
      { t: '🤝 Anathalay ka Dost', d: `Anathalay ka purana dost Chhotu ${fmt(S)} udhaar maang raha hai. Kehta hai 6 mahine me lauta dega.`, c: [
        ['De do', () => { if (!this.pay(S, true)) return; if (r() < 0.7) s.pending.push({ in: 6, kind: 'money', amt: S * 1.3, msg: '🤝 Chhotu ne udhaar byaaj ke saath lauta diya!' }); return '🤞 Dosti pe bharosa…'; }],
        ['Mana karo', () => { st.happy = clamp(st.happy - 4); return '😐 Chhotu naraz ho gaya.'; }]] },
      { t: '💸 Paisa Double Scheme', d: `"Bhai ${fmt(S * 2)} lagao, 3 mahine me double!" — ek sketchy aadmi.`, c: [
        ['Invest karo', () => { if (!this.pay(S * 2, true)) return; if (r() < 0.2) s.pending.push({ in: 3, kind: 'money', amt: S * 4, msg: '🤑 Sach me double ho gaya!' }); else s.pending.push({ in: 3, kind: 'money', amt: 0, msg: '🤡 Scheme wala gayab! Paisa doob gaya.' }); return '🤞 Dekhte hain…'; }],
        ['Ignore', () => '👍 Samajhdaari!']] },
      { t: '💒 Dost ki Shaadi', d: 'Kaam wale dost ki shaadi hai. Jaoge to shagun dena padega.', c: [
        ['Jao, nacho!', () => { if (!this.pay(S * 0.3, true)) return; s.boost = Math.max(s.boost, 12); return '💃 Full masti! Pet bhi bhar gaya.'; }],
        ['Bahana banao', () => { st.happy = clamp(st.happy - 3); return '🙊 Chalo, agli baar.'; }]] },
      { t: '🤒 Bimaari', d: `Tez bukhar aur kamzori.${s.ins.health ? ' (Health insurance hai — 90% cover!)' : ''}`, c: [
        ['Hospital jao', () => { const c = S * 0.5 * (s.ins.health ? 0.1 : 1); if (!this.pay(c, true)) return; st.health = clamp(st.health + 3); return `💊 Ilaaj ho gaya (${fmt(c)}).`; }],
        ['Ghar pe aaram', () => { st.health = clamp(st.health - 12); return '🤧 Theek to hue, par health -12.'; }]] },
      { t: '🏚️ Anathalay se Phone', d: `Anathalay ki chhat tapak rahi hai. Warden ji ko ${fmt(S)} chahiye.`, c: [
        ['Poora de do', () => { if (!this.pay(S, true)) return; s.donated += S; s.boost = Math.max(s.boost, 15); if (s.donated >= 1e6) this.unlock('daan'); return '🙏 Bachchon ne aapke liye dua ki.'; }],
        ['Thoda bhejo', () => { if (!this.pay(S * 0.3, true)) return; s.donated += S * 0.3; return '🙂 Jitna ho saka kiya.'; }],
        ['Abhi nahi', () => { st.happy = clamp(st.happy - 5); return '😔 Mann bhaari ho gaya.'; }]] },
      { t: '🚀 Startup Pitch', d: `Ek college ka ladka apne startup me ${fmt(S * 3)} lagane ko bol raha hai. 10x return ka sapna.`, c: [
        ['Invest karo', () => { if (!this.pay(S * 3, true)) return; if (r() < 0.25) s.pending.push({ in: 18, kind: 'money', amt: S * 30, msg: '🦄 Startup unicorn ban gaya!' }); else s.pending.push({ in: 12, kind: 'money', amt: 0, msg: '📉 Startup band ho gaya. Paisa doob gaya.' }); return '🤞 Dekhte hain…'; }],
        ['Mana karo', () => '😌 Safe khela.']] },
    ];
    if (s.yt) E.push({ t: '🤝 Brand Collab', d: `Ek brand aapke channel (${fmtN(s.yt.subs)} subs) pe sponsored video chahta hai.`, c: [
      ['Deal karo', () => { const a = Math.max(2000, s.yt.subs * 0.5); this.gain(a); return `💰 Sponsorship: +${fmt(a)}`; }],
      ['Mana karo (audience trust)', () => { s.yt.subs = Math.round(s.yt.subs * 1.05); return '👍 Fans ko imaandaari pasand aayi: +5% subs'; }]] });
    if (s.job !== 'beggar' && s.job !== 'none') E.push({ t: '📈 Promotion Offer', d: 'Boss promotion de raha hai, par kaam bahut badh jayega.', c: [
      ['Accept!', () => { s.jobMonths += 12; st.happy = clamp(st.happy - 6); return '🎉 Promotion! Salary me ek saal ka increment.'; }],
      ['Nahi, balance zaroori', () => { s.boost = Math.max(s.boost, 4); return '🧘 Work-life balance.'; }]] });
    if (Object.keys(s.biz).length) E.push({ t: '💼 Investor', d: 'Ek investor tumhare business me paisa lagana chahta hai.', c: [
      ['Deal pakki', () => { const a = this.totalBiz() * 6; this.gain(a); return `🤝 Deal done! +${fmt(a)}`; }],
      ['Nahi, apna hi theek', () => { s.boost = Math.max(s.boost, 5); return '😎 Malik apni marzi ka.'; }]] });
    if (this.tax(this.monthly().gross) > 20000) E.push({ t: '🧾 CA ka Jugaad', d: 'CA keh raha hai "thoda income chhupa lo, tax bachega".', c: [
      ['Haan, chhupao', () => { if (r() < 0.35) { const f = this.tax(this.monthly().gross) * 12; this.pay(f, true); return `🚨 INCOME TAX RAID! Jurmana ${fmt(f)}`; } const g = this.tax(this.monthly().gross) * 3; this.gain(g); return `🤫 ${fmt(g)} bach gaye… is baar.`; }],
      ['Nahi, imaandaari', () => { s.boost = Math.max(s.boost, 5); return '😇 Sukoon ki neend.'; }]] });
    if (s.vehicles.length) E.push({ t: '💥 Accident!', d: `${this.bestVehicle().name} thok di!${s.ins.car ? ' (Insurance hai — 90% cover)' : ' Repair ka kharcha aayega.'}`, c: [['Repair karao', () => { const c = this.bestVehicle().price * 0.04 * (s.ins.car ? 0.1 : 1); this.pay(c, true); return `🔧 Repair: ${fmt(c)}`; }]] });
    if (s.partner) E.push({ t: `💞 ${s.partner.name}`, d: `${s.partner.name} naraz hai — "tum mujhe time hi nahi dete!"`, c: [
      ['Sorry + dinner', () => { if (!this.pay(this.dateCost(), true)) return; s.partner.rel = clamp(s.partner.rel + 12); return '🥰 Sab theek ho gaya.'; }],
      ['Ignore', () => { s.partner.rel = clamp(s.partner.rel - 15); return '😤 Pyaar -15'; }]] });
    if (s.cash > 5000 && s.cash > s.bank) E.push({ t: '🦹 Jebkatra!', d: 'Bheed me kisi ne jeb kaat li!', c: [['Oh no!', () => { const l = Math.round(s.cash * 0.12); s.cash -= l; return `💸 ${fmt(l)} gaye. Paisa bank me rakho!`; }]] });
    return pick(E);
  }

  // ── progress ──
  checkProgress() {
    const s = this.s, w = this.netWorth(), r = this.rank();
    if (r > s.rankIdx) { s.rankIdx = r; this.ui?.bigToast(`${RANKS[r].icon} RANK UP!`, RANKS[r].name); this.audio?.play('levelup'); }
    if (w >= 1e5) this.unlock('lakh'); if (w >= 1e7) this.unlock('crore');
    if (s.stats.health >= 90) this.unlock('fit');
    if (w >= GOAL) { this.unlock('arab'); if (!s.won) { s.won = true; this.ui?.showWin(); } }
  }
  unlock(id) { if (this.s.ach.includes(id)) return; this.s.ach.push(id); this.ui?.achievement(ACHIEVEMENTS.find(a => a.id === id)); this.audio?.play('achieve'); }

  // ── one month passes ──
  monthTick(offline) {
    const s = this.s, st = s.stats, m = this.monthly();
    s.cash += m.net; if (m.I > 0) s.earned += m.I;
    s.last = { inc: m.inc, exp: m.exp, I: m.I, E: m.E, net: m.net };
    if (s.cash < 0) { const b = Math.min(s.bank, -s.cash); s.bank -= b; s.cash += b; }
    if (s.cash < 0) {
      if (this.adult()) { s.loan += -s.cash; if (!offline) this.ui?.toast('🚨 Kharche zyada! Bank ne zabardasti loan diya. Kharche kam karo!', 'bad'); }
      else { st.health = clamp(st.health - 3); if (!offline) this.ui?.toast('🚨 Paise khatam! Bhookhe sona pada. Health -3', 'bad'); }
      s.cash = 0;
    }
    s.months++; s.jobMonths++;
    const age = this.age;
    if (s.months % 12 === 0) {
      if (!offline) { this.ui?.bigToast('🎂 HAPPY BIRTHDAY!', age === ADULT ? 'Ab aap 18 ke — BALIG! License, business, bank sab khul gaya.' : `Ab aap ${age} saal ke ho gaye.`); this.audio?.play('levelup'); }
      if (age >= 80) this.unlock('old');
      this.onLook?.();
    }
    // stats
    const f = FOOD.find(x => x.id === s.food), gy = this.gymDef();
    st.health = clamp(st.health + f.health + gy.health - (age > 45 ? (age - 45) * 0.05 : 0) - (s.overtime ? 0.8 : 0) - (s.study ? 0.2 : 0));
    st.looks = clamp(st.looks + ((30 + this.looksBonus() - Math.max(0, age - 40) * 0.6) - st.looks) * 0.08);
    st.happy = clamp(st.happy + (this.happyTarget() - st.happy) * 0.3);
    s.boost = Math.max(0, s.boost * 0.7 - 0.5);
    for (const h of s.homes) h.value *= 1.005;
    for (const v of s.vehicles) v.value = Math.max(VEHICLES.find(x => x.id === v.id).price * 0.35, v.value * 0.99);
    // study & courses
    if (s.study) { s.study.left--; st.smarts = clamp(st.smarts + EDUCATION[s.study.id].smarts / EDUCATION[s.study.id].months); if (s.study.left <= 0) { s.edu = s.study.id; s.study = null; if (!offline) { this.ui?.bigToast('🎓 PASS HO GAYE!', EDUCATION[s.edu].name); this.audio?.play('levelup'); } if (s.edu === 4) this.unlock('mba'); } }
    if (s.course) { const c = COURSES.find(x => x.id === s.course.id); s.course.left--; st.smarts = clamp(st.smarts + c.smarts / c.months); if (s.course.left <= 0) { s.courses.push(c.id); s.course = null; if (!offline) this.ui?.toast(`${c.icon} ${c.name} poora! Certificate mil gaya.`, 'gold'); } }
    // FDs
    for (const fd of s.fd) if (--fd.left <= 0) { const back = fd.amt * 1.075; s.bank += back; if (!offline) this.ui?.toast(`🔓 FD poori: ${fmt(back)} bank me aaya`, 'good'); }
    s.fd = s.fd.filter(x => x.left > 0);
    // YouTube: subs slip if no video this month
    if (s.yt && s.yt.lastVid < s.months - 1) s.yt.subs = Math.floor(s.yt.subs * 0.985);
    // people
    const p = s.partner;
    if (p) { p.months++; p.rel = clamp(p.rel - (p.status === 'married' ? 1.5 : 2.5)); if (p.rel < 8 && !offline) { this.ui?.toast(`💔 ${p.name} ne rishta tod diya. Pyaar bahut kam ho gaya tha.`, 'bad'); this.breakUp(); } }
    for (const k of s.kids) k.months++;
    for (const x of s.pending) {
      if (--x.in > 0) continue;
      if (x.kind === 'baby') { const g = Math.random() < 0.5, name = pick(g ? NAMES_F : NAMES_M); s.kids.push({ name, girl: g, months: 0 }); this.unlock('parent'); this.audio?.play('jackpot'); this.ui?.bigToast(g ? '👧 BETI HUI!' : '👦 BETA HUA!', `Naam rakha: ${name}`); this.onLook?.(); }
      else if (x.amt) { this.gain(x.amt); this.ui?.toast(`${x.msg} +${fmt(x.amt)}`, 'good'); }
      else this.ui?.toast(x.msg, 'bad');
    }
    s.pending = s.pending.filter(x => x.in > 0);
    for (const pr of Object.values(s.prices)) pr.open = pr.p;
    if (!offline) { this.onPayday?.(m.net); this.checkProgress(); }
    // death & events
    if (!offline) {
      const risk = (age >= 60 ? (age - 58) ** 2 * 0.00005 : 0) + (st.health < 10 ? 0.03 : 0) + (age >= 100 ? 1 : 0);
      if (Math.random() < risk || st.health <= 0) { s.dead = true; this.save(); this.ui?.showDeath(); return; }
      if (--s.eventIn <= 0 && !this.ui?.busy()) { s.eventIn = 2 + ((Math.random() * 3) | 0); this.ui?.showEvent(this.makeEvent()); }
    }
  }

  step(dt, offline = false) {
    const s = this.s; if (s.dead) return;
    if (!offline) {
      if (this.ui?.busy()) return; // time stops while a popup is open
      s.tick += dt * s.speed;
      if (s.speed) { this.stockT += dt * s.speed; if (this.stockT > 1.5) { this.stockT = 0; this.tickStocks(); if (Math.random() < 0.03) this.stockNews(); } }
    } else s.tick += dt;
    while (s.tick >= MONTH_SECONDS && !s.dead) { s.tick -= MONTH_SECONDS; this.monthTick(offline); if (!offline && this.ui?.busy()) break; }
    this.saveT += dt; if (!offline && this.saveT > 10) { this.saveT = 0; this.save(); }
  }

  // ── next generation ──
  inherit(kidIdx) {
    const s = this.s, kid = s.kids[kidIdx]; if (!kid) return;
    const prev = s.name;
    s.name = kid.name; s.gen++; s.months = (ADULT - START_AGE) * 12; s.tick = 0; s.dead = false;
    s.stats = { health: 80, happy: 45, smarts: 35, looks: 40 }; s.boost = 0;
    s.job = 'none'; s.jobMonths = 0; s.overtime = false; s.edu = 2; s.study = null; s.course = null; s.courses = [];
    s.partner = null; s.kids = []; s.pending = s.pending.filter(x => x.kind !== 'baby');
    if (s.food === 'cheap') s.food = 'home';
    const tax = Math.max(0, s.cash + s.bank) * 0.1; this.pay(tax, true);
    this.unlock('legacy');
    this.ui?.bigToast('🧬 NAYI PEEDHI', `${prev} ki virasat ab ${s.name} (18) ke haath me.`);
    this.after();
  }

  // ── persistence ──
  save() { if (this.noSave) return; this.s.savedAt = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch (e) { } }
  static hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  static wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!d) return 0;
      const b = newState();
      this.s = { ...b, ...d, stats: { ...b.stats, ...d.stats }, ins: { ...b.ins, ...d.ins }, settings: { ...b.settings, ...d.settings }, prices: { ...b.prices, ...d.prices } };
      if (this.s.dead) return 0;
      // offline: up to 6 months pass at 1x, no events, no death
      const away = Math.min(6 * MONTH_SECONDS, Math.max(0, (Date.now() - (d.savedAt || Date.now())) / 1000));
      if (away < 10 || !this.s.speed) return 0;
      const before = this.s.cash + this.s.bank - this.s.loan;
      this.step(away, true);
      return this.s.cash + this.s.bank - this.s.loan - before;
    } catch (e) { return 0; }
  }
}
