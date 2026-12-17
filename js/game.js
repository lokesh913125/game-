// ───────────────────────────────────────────────────────────
//  RISE UP — Poor to Rich life sim: rules
//  Time runs in months. Every month: salary + business profit in,
//  rent / food / vehicles / EMI / tax out. You age, and so does everyone.
// ───────────────────────────────────────────────────────────
import { RANKS, JOBS, EDUCATION, VEHICLES, PROPERTIES, BUSINESSES, BIZ_GROWTH, BIZ_MILESTONES, ITEMS, FOOD, VACATIONS, STOCKS, ACHIEVEMENTS, GOAL, MONTH_SECONDS, START_AGE, MONTHS, NAMES_F, NAMES_M } from './data.js';

const SAVE_KEY = 'riseup_life_save_v3';
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const pick = a => a[(Math.random() * a.length) | 0];

export function fmt(n) {
  const neg = n < 0; n = Math.abs(n); let s;
  if (n >= 1e7) s = (n / 1e7).toLocaleString('en-IN', { maximumFractionDigits: n >= 1e9 ? 1 : 2 }) + ' Cr';
  else if (n >= 1e5) s = (n / 1e5).toFixed(2) + ' L';
  else s = Math.round(n).toLocaleString('en-IN');
  return (neg ? '-₹' : '₹') + s;
}

function walk(st) { const h = []; let p = st.price; for (let k = 0; k < 60; k++) { p *= 1 + (Math.random() - 0.5) * st.vol * 2; h.unshift(p); } h[59] = st.price; return h; }

export function newState() {
  return {
    v: 3, cash: 500, bank: 0, loan: 0, months: 0, tick: 0, speed: 1, gen: 1, name: pick(NAMES_M),
    stats: { health: 70, happy: 30, smarts: 25, looks: 30 }, boost: 0,
    job: 'beggar', jobMonths: 0, overtime: false, edu: 0, study: null,
    vehicles: [], homes: [], rentId: null, items: [], biz: {}, bizSpent: {},
    food: 'cheap', gym: false, cd: {},
    family: { alive: true, age: 46, rel: 60 }, partner: null, kids: [], pet: null,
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

  // ── salary & business ──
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
  tax(g) { return Math.max(0, Math.min(g, 100000) - 60000) * 0.1 + Math.max(0, Math.min(g, 250000) - 100000) * 0.2 + Math.max(0, g - 250000) * 0.3; }

  // full monthly statement (used for both the HUD forecast and the real payday)
  monthly() {
    const s = this.s, inc = {}, exp = {};
    const sal = this.salary(); if (sal) inc['💼 Salary'] = sal;
    const bz = this.totalBiz(); if (bz) inc['🏪 Business'] = bz;
    const bi = s.bank * 0.065 / 12; if (bi >= 1) inc['🏦 Bank byaaj'] = bi;
    const gross = sal + bz;
    const f = FOOD.find(x => x.id === s.food); exp[f.icon + ' Khana'] = f.cost * (1 + (s.partner?.status === 'married' ? 0.8 : 0) + s.kids.length * 0.4);
    if (s.rentId) exp['🏠 Kiraya'] = PROPERTIES.find(p => p.id === s.rentId).rent;
    let up = 0; for (const h of s.homes) up += h.value * 0.0008; if (up) exp['🔧 Ghar maintenance'] = up;
    let vc = 0; for (const v of s.vehicles) vc += VEHICLES.find(x => x.id === v.id).cost; if (vc) exp['⛽ Gaadi kharcha'] = vc;
    if (s.gym) exp['🏋️ Gym'] = 2500;
    if (s.pet) exp['🐕 Pet'] = 2500;
    if (s.kids.length) exp['👶 Bachche'] = s.kids.reduce((a, k) => a + 4000 + (k.months >= 48 ? [500, 2000, 6000, 15000, 40000, 100000, 200000, 300000][this.tier()] : 0), 0);
    if (s.partner?.status === 'married') exp['💑 Ghar-grihasti'] = 3000 + gross * 0.04;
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
    t += FOOD.find(x => x.id === s.food).happy;
    if (s.partner) t += 4 + s.partner.rel * 0.12;
    t += s.kids.length * 4 + (s.pet ? 5 : 0) + (s.family.alive ? s.family.rel * 0.05 : 0);
    if (s.overtime) t -= 8; if (s.loan > 0) t -= 8;
    return clamp(t + s.boost);
  }
  looksBonus() { let b = 0; for (const id of this.s.items) b += ITEMS.find(i => i.id === id).looks || 0; return b; }
  netWorth() {
    const s = this.s; let w = s.cash + s.bank - s.loan;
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

  // ── work & study ──
  jobBlock(j) {
    const s = this.s, n = j.need;
    if (n.item && !s.items.includes(n.item)) return `${ITEMS.find(i => i.id === n.item).name} chahiye`;
    if (n.veh) { const idx = VEHICLES.findIndex(v => v.id === n.veh); if (!s.vehicles.some(v => VEHICLES.findIndex(x => x.id === v.id) >= idx)) return `${VEHICLES[idx].name} ya behtar gaadi chahiye`; }
    if (n.edu && s.edu < n.edu) return `${EDUCATION[n.edu].name} chahiye`;
    if (n.smarts && s.stats.smarts < n.smarts) return `Dimaag 🧠 ${n.smarts}+ chahiye`;
    if (n.biz && Object.keys(s.biz).length < n.biz) return `${n.biz} business ke malik bano`;
    return null;
  }
  takeJob(id) {
    const j = JOBS.find(x => x.id === id), why = this.jobBlock(j);
    if (why) return this.ui.toast('🔒 ' + why, 'bad');
    this.s.job = id; this.s.jobMonths = 0; this.audio.play('achieve');
    this.ui.toast(`💼 Naya kaam: <b>${j.name}</b> — ${fmt(j.pay)}/mahina`, 'good');
    if (id !== 'beggar') this.unlock('job');
    this.after();
  }
  quitJob() { this.s.job = 'none'; this.s.jobMonths = 0; this.s.overtime = false; this.ui.toast('🚪 Naukri chhod di.'); this.after(); }
  toggleOvertime() { this.s.overtime = !this.s.overtime; this.ui.toast(this.s.overtime ? '⏱️ Overtime ON: +30% salary, par health aur khushi kam hogi.' : 'Overtime band.'); }
  enroll() {
    const s = this.s, next = EDUCATION[s.edu + 1]; if (!next || s.study) return;
    if (!this.pay(next.fee)) return;
    s.study = { id: next.id, left: next.months };
    this.ui.toast(`🎓 ${next.name} me admission! ${next.months} mahine lagenge.`, 'good');
  }

  // ── homes ──
  buyHome(id) {
    const s = this.s, p = PROPERTIES.find(x => x.id === id); if (this.owns(s.homes, id) || !this.pay(p.price)) return;
    s.homes.push({ id, value: p.price });
    if (s.rentId && PROPERTIES.findIndex(x => x.id === s.rentId) <= PROPERTIES.indexOf(p)) s.rentId = null;
    this.ui.bigToast(`${p.icon} APNA GHAR!`, p.name); this.unlock('roof'); if (id === 'island') this.unlock('island'); this.after();
  }
  rentHome(id) {
    const s = this.s, p = PROPERTIES.find(x => x.id === id);
    if (!this.pay(p.rent * 2)) return; // deposit
    s.rentId = id; this.ui.toast(`🔑 ${p.name} kiraye pe liya — ${fmt(p.rent)}/mahina (2 mahine ka deposit diya)`, 'good'); this.after();
  }
  stopRent() { this.s.rentId = null; this.ui.toast('📦 Kiraye ka ghar chhod diya.'); this.after(); }
  sellHome(id) {
    const s = this.s, h = s.homes.find(x => x.id === id); if (!h) return;
    const v = h.value * 0.97; s.homes = s.homes.filter(x => x !== h); this.gain(v); this.audio.play('cash');
    this.ui.toast(`🏷️ Ghar becha: +${fmt(v)} (3% brokerage)`, 'good'); this.after();
  }

  // ── vehicles & items ──
  buyVehicle(id) {
    const s = this.s, v = VEHICLES.find(x => x.id === id); if (this.owns(s.vehicles, id) || !this.pay(v.price)) return;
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

  // ── life ──
  setFood(id) { this.s.food = id; this.ui.toast(`${FOOD.find(f => f.id === id).icon} Khana plan badla.`); }
  toggleGym() { this.s.gym = !this.s.gym; this.ui.toast(this.s.gym ? '🏋️ Gym join kiya — ₹2,500/mahina' : 'Gym chhod diya.'); }
  doctorCost() { return [500, 1500, 3000, 8000, 20000, 50000, 100000, 200000][this.tier()]; }
  doctor() { const c = this.doctorCost(); if (!this.canPay(c)) return this.pay(c); if (!this.once('doc')) return; this.pay(c); this.s.stats.health = clamp(this.s.stats.health + 12); this.ui.toast(`🩺 Check-up + dawai (${fmt(c)}). Health +12`, 'good'); }
  read() { if (!this.once('read')) return; this.s.stats.smarts = clamp(this.s.stats.smarts + 2); this.ui.toast('📚 Library me padhai ki. Dimaag +2', 'good'); }
  salon() { if (!this.canPay(1500)) return this.pay(1500); if (!this.once('salon')) return; this.pay(1500); this.s.stats.looks = clamp(this.s.stats.looks + 4); this.ui.toast('💇 Naya look! Looks +4', 'good'); }
  vacCost(v) { const s = this.s; return v.cost * (1 + (s.partner ? 1 : 0) + s.kids.length * 0.5); }
  vacation(id) {
    const v = VACATIONS.find(x => x.id === id), s = this.s, c = this.vacCost(v);
    if (!this.canPay(c)) return this.pay(c); if (!this.once('vac')) return; this.pay(c);
    s.boost = Math.max(s.boost, v.happy); if (s.partner) s.partner.rel = clamp(s.partner.rel + 15);
    this.audio.play('levelup'); this.ui.bigToast(`${v.icon} ${v.name}`, `${s.partner || s.kids.length ? 'Parivaar ke saath ' : ''}mazaa aa gaya! Khushi +${v.happy}`);
    if (v.abroad) this.unlock('travel');
  }
  partyCost() { return [500, 1000, 2000, 5000, 20000, 60000, 200000, 500000][this.tier()]; }
  party() { const c = this.partyCost(); if (!this.canPay(c)) return this.pay(c); if (!this.once('party')) return; this.pay(c); this.s.boost = Math.max(this.s.boost, 10); this.ui.toast(`🎉 Doston ke saath party (${fmt(c)}). Khushi +10`, 'good'); }
  lottery() { if (!this.pay(100)) return; const r = Math.random(); if (r < 1 / 3000) { this.gain(2e7); this.ui.bigToast('🎟️ LOTTERY LAG GAYI!', '+₹2 Crore!'); this.audio.play('jackpot'); } else if (r < 0.03) { this.gain(1000); this.ui.toast('🎟️ Chhota inaam: +₹1,000', 'good'); } else this.ui.toast('🎟️ Kuch nahi nikla…'); }

  // ── relationships ──
  visitFamily() { const f = this.s.family; if (!f.alive || !this.once('fam')) return; f.rel = clamp(f.rel + 15); this.s.boost = Math.max(this.s.boost, 5); this.ui.toast('🏡 Maa-Papa se milne gaye. Unki aankhon me khushi thi. ❤️', 'good'); }
  familyGift() { return Math.max(2000, Math.round(this.monthly().gross * 0.1)); }
  sendFamily() { const f = this.s.family, a = this.familyGift(); if (!f.alive) return; if (!this.canPay(a)) return this.pay(a); if (!this.once('famMoney')) return; this.pay(a); f.rel = clamp(f.rel + 20); this.ui.toast(`💸 Ghar ${fmt(a)} bheje. Maa ne dher saara aashirwad diya.`, 'good'); }
  matchChance() { const s = this.s; return Math.min(0.9, 0.15 + s.stats.looks / 220 + this.tier() * 0.05 + s.stats.happy / 500); }
  findPartner() {
    const s = this.s; if (s.partner) return;
    if (!s.items.includes('phone')) return this.ui.toast('📱 Dating app ke liye Smartphone chahiye (Shopping tab).', 'bad');
    if (!this.once('date-find')) return;
    if (Math.random() < this.matchChance()) { s.partner = { name: pick(NAMES_F), rel: 45, status: 'dating', months: 0 }; this.audio.play('achieve'); this.ui.bigToast('💘 MATCH!', `${s.partner.name} ke saath date fix!`); this.after(); }
    else this.ui.toast('💔 Is mahine koi match nahi mila. Looks badhao, ghar bada karo!', 'bad');
  }
  dateCost() { return [300, 800, 1500, 3000, 10000, 25000, 60000, 150000][this.tier()]; }
  dateNight() { const p = this.s.partner, c = this.dateCost(); if (!p) return; if (!this.canPay(c)) return this.pay(c); if (!this.once('date')) return; this.pay(c); p.rel = clamp(p.rel + 12); this.s.boost = Math.max(this.s.boost, 6); this.ui.toast(`🌹 ${p.name} ke saath date (${fmt(c)}). Pyaar +12`, 'good'); }
  giftCost() { return Math.max(1000, Math.round(this.monthly().gross * 0.15)); }
  giftPartner() { const p = this.s.partner, c = this.giftCost(); if (!p) return; if (!this.canPay(c)) return this.pay(c); if (!this.once('gift')) return; this.pay(c); p.rel = clamp(p.rel + 10); this.ui.toast(`🎁 ${p.name} ko gift diya (${fmt(c)}). Pyaar +10`, 'good'); }
  propose() {
    const s = this.s, p = s.partner; if (!p || p.status !== 'dating' || !this.once('propose')) return;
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
    if (!this.pay(cost, true)) { this.ui.toast('❌ Itne paise nahi. Agle mahine phir propose karo.', 'bad'); s.cd.propose = -1; return; }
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
    if (s.kids.length >= 3) return this.ui.toast('👨‍👩‍👧‍👦 Teen bachche kaafi hain!', 'bad');
    if (p.rel < 50) return this.ui.toast(`${p.name} abhi ready nahi. Pyaar 50+ karo.`, 'bad');
    s.pending.push({ in: 9, kind: 'baby' }); this.ui.toast('🤰 Khushkhabri! 9 mahine me baby aayega.', 'good');
  }
  adoptPet() { if (this.s.pet || !this.pay(20000)) return; this.s.pet = { name: pick(['Sheru', 'Moti', 'Tommy', 'Bruno', 'Simba']) }; this.ui.toast(`🐕 ${this.s.pet.name} ghar aa gaya!`, 'good'); this.after(); }

  // ── bank & stocks ──
  deposit(a) { a = a === 'all' ? this.s.cash : Math.min(a, this.s.cash); if (a > 0) { this.s.cash -= a; this.s.bank += a; } }
  withdraw(a) { a = a === 'all' ? this.s.bank : Math.min(a, this.s.bank); if (a > 0) { this.s.bank -= a; this.s.cash += a; } }
  loanLimit() { return Math.max(0, this.monthly().gross * 24 + Math.max(0, this.netWorth() + this.s.loan) * 0.5 - this.s.loan); }
  takeLoan(a) { a = Math.min(a, this.loanLimit()); if (a < 1) return this.ui.toast('🏦 Loan limit khatam.', 'bad'); this.s.loan += a; this.s.cash += a; this.audio.play('cash'); this.ui.toast(`🏦 Loan mila: ${fmt(a)} (1% mahina byaaj)`); }
  repay(a) { a = a === 'all' ? this.s.loan : a; a = Math.min(a, this.s.loan, Math.max(0, this.s.cash + this.s.bank)); if (a <= 0) return; this.pay(a, true); this.s.loan -= a; if (this.s.loan < 1) this.s.loan = 0; this.ui.toast(`🏦 ${fmt(a)} loan chukaya.`, 'good'); }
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
    this.ui?.toast(`📰 <b>${st.sym}</b> ${msg}`, up ? 'good' : 'bad');
  }
  buyStock(sym, q) { const P = this.s.prices[sym]; if (q === 'max') q = Math.floor(Math.max(0, this.s.cash + this.s.bank) / P.p); if (q <= 0) return; const c = q * P.p; if (!this.pay(c)) return; const h = this.s.stocks[sym] ||= { qty: 0, avg: 0 }; h.avg = (h.avg * h.qty + c) / (h.qty + q); h.qty += q; }
  sellStock(sym, q) {
    const h = this.s.stocks[sym]; if (!h) return; if (q === 'max') q = h.qty; q = Math.min(q, h.qty); if (q <= 0) return;
    const P = this.s.prices[sym], val = q * P.p, pr = (P.p - h.avg) * q;
    this.s.cash += val; this.s.stockProfit += pr; h.qty -= q; if (!h.qty) delete this.s.stocks[sym];
    this.audio.play('cash'); this.ui.toast(`📈 ${q} ${sym} beche: ${fmt(val)} (${pr >= 0 ? '+' : ''}${fmt(pr)})`, pr >= 0 ? 'good' : 'bad');
    if (this.s.stockProfit >= 1e5) this.unlock('trader');
  }

  // ── casino ──
  spin(bet) {
    if (!this.pay(bet, true)) { this.ui.toast('❌ Paise kam hain!', 'bad'); return null; }
    const sym = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'], wts = [30, 25, 18, 13, 9, 5];
    const pk = () => { let r = Math.random() * 100; for (let i = 0; i < 6; i++) { r -= wts[i]; if (r < 0) return i; } return 0; };
    let r = [pk(), pk(), pk()]; if (Math.random() < 0.06) r = [r[0], r[0], r[0]];
    const pays = [6, 10, 15, 25, 60, 150]; let win = 0, jackpot = false;
    if (r[0] === r[1] && r[1] === r[2]) { win = bet * pays[r[0]]; jackpot = r[0] >= 4; } else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) win = bet * 1.5;
    if (win) { this.s.cash += win; this.s.casinoWon += win; } else this.s.casinoLost += bet;
    if (jackpot) this.unlock('jackpot'); this.checkProgress();
    return { reels: r.map(i => sym[i]), win, jackpot };
  }
  coinFlip(bet, call) {
    if (!this.pay(bet, true)) { this.ui.toast('❌ Paise kam hain!', 'bad'); return null; }
    const res = Math.random() < 0.49 ? call : (call === 'H' ? 'T' : 'H'), win = res === call ? bet * 2 : 0;
    if (win) { this.s.cash += win; this.s.casinoWon += win; } else this.s.casinoLost += bet;
    this.checkProgress(); return { res, win };
  }

  // ── random life events (BitLife style) ──
  makeEvent() {
    const s = this.s, S = Math.max(2000, Math.round(this.monthly().gross * 0.6)), r = Math.random, st = s.stats;
    const E = [
      { t: '👛 Wallet Mila', d: `Sadak pe ek wallet pada hai, usme ${fmt(S)} hain. Kya karoge?`, c: [
        ['Wapas karo', () => { s.boost = Math.max(s.boost, 10); this.gain(S * 0.3); this.unlock('honest'); return `😇 Maalik ne khush hoke ${fmt(S * 0.3)} inaam diya!`; }],
        ['Rakh lo', () => { this.gain(S); st.happy = clamp(st.happy - 8); return `🤫 +${fmt(S)}… par mann thoda bhaari hai.`; }]] },
      { t: '🤝 Dost ko Udhaar', d: `Tumhara purana dost ${fmt(S)} udhaar maang raha hai. Kehta hai 6 mahine me lauta dega.`, c: [
        ['De do', () => { if (!this.pay(S, true)) return; if (r() < 0.65) s.pending.push({ in: 6, kind: 'money', amt: S * 1.3, msg: '🤝 Dost ne udhaar byaaj ke saath lauta diya!' }); return '🤞 Umeed hai wapas aayega…'; }],
        ['Mana karo', () => { st.happy = clamp(st.happy - 4); return '😐 Dost naraz ho gaya.'; }]] },
      { t: '💸 Paisa Double Scheme', d: `"Bhai ${fmt(S * 2)} lagao, 3 mahine me double!" — ek sketchy aadmi.`, c: [
        ['Invest karo', () => { if (!this.pay(S * 2, true)) return; if (r() < 0.2) s.pending.push({ in: 3, kind: 'money', amt: S * 4, msg: '🤑 Sach me double ho gaya!' }); else s.pending.push({ in: 3, kind: 'money', amt: 0, msg: '🤡 Scheme wala gayab! Paisa doob gaya.' }); return '🤞 Dekhte hain…'; }],
        ['Ignore', () => '👍 Samajhdaari!']] },
      { t: '💒 Shaadi ka Nyota', d: 'Cousin ki shaadi hai. Jaoge to shagun dena padega.', c: [
        ['Jao, nacho!', () => { if (!this.pay(S * 0.3, true)) return; s.boost = Math.max(s.boost, 12); s.family.rel = clamp(s.family.rel + 8); return '💃 Full masti! Rishtedaar bhi khush.'; }],
        ['Bahana banao', () => { s.family.rel = clamp(s.family.rel - 8); return '🙊 Mummy naraz ho gayi.'; }]] },
      { t: '🤒 Bimaari', d: 'Tez bukhar aur kamzori. Kya karoge?', c: [
        ['Hospital jao', () => { const c = S * 0.5; if (!this.pay(c, true)) return; st.health = clamp(st.health + 3); return `💊 Ilaaj ho gaya (${fmt(c)}).`; }],
        ['Ghar pe aaram', () => { st.health = clamp(st.health - 12); return '🤧 Theek to hue, par health -12.'; }]] },
      { t: '📱 Viral Reel', d: 'Tumhari ek reel viral ho gayi! Ek brand collab offer aaya hai.', c: [['Deal lo!', () => { this.gain(S * 0.5); s.boost = Math.max(s.boost, 8); return `🔥 Brand deal! +${fmt(S * 0.5)}`; }]] },
      { t: '🚀 Startup Pitch', d: `Ek college ka ladka apne startup me ${fmt(S * 3)} lagane ko bol raha hai. 10x return ka sapna.`, c: [
        ['Invest karo', () => { if (!this.pay(S * 3, true)) return; if (r() < 0.25) s.pending.push({ in: 18, kind: 'money', amt: S * 30, msg: '🦄 Startup unicorn ban gaya!' }); else s.pending.push({ in: 12, kind: 'money', amt: 0, msg: '📉 Startup band ho gaya. Paisa doob gaya.' }); return '🤞 Dekhte hain…'; }],
        ['Mana karo', () => '😌 Safe khela.']] },
    ];
    if (s.job !== 'beggar' && s.job !== 'none') E.push({ t: '📈 Promotion Offer', d: 'Boss promotion de raha hai, par kaam bahut badh jayega.', c: [
      ['Accept!', () => { s.jobMonths += 12; st.happy = clamp(st.happy - 6); return '🎉 Promotion! Salary me ek saal ka increment.'; }],
      ['Nahi, balance zaroori', () => { s.boost = Math.max(s.boost, 4); return '🧘 Work-life balance.'; }]] });
    if (Object.keys(s.biz).length) E.push({ t: '💼 Investor', d: 'Ek investor tumhare business me paisa lagana chahta hai.', c: [
      ['Deal pakki', () => { const a = this.totalBiz() * 6; this.gain(a); return `🤝 Deal done! +${fmt(a)}`; }],
      ['Nahi, apna hi theek', () => { s.boost = Math.max(s.boost, 5); return '😎 Malik apni marzi ka.'; }]] });
    if (this.tax(this.monthly().gross) > 20000) E.push({ t: '🧾 CA ka Jugaad', d: 'CA keh raha hai "thoda income chhupa lo, tax bachega".', c: [
      ['Haan, chhupao', () => { if (r() < 0.35) { const f = this.tax(this.monthly().gross) * 12; this.pay(f, true); return `🚨 INCOME TAX RAID! Jurmana ${fmt(f)}`; } const g = this.tax(this.monthly().gross) * 3; this.gain(g); return `🤫 ${fmt(g)} bach gaye… is baar.`; }],
      ['Nahi, imaandaari', () => { s.boost = Math.max(s.boost, 5); return '😇 Sukoon ki neend.'; }]] });
    if (s.vehicles.length) E.push({ t: '💥 Accident!', d: `${this.bestVehicle().name} thok di! Repair ka kharcha aayega.`, c: [['Repair karao', () => { const c = this.bestVehicle().price * 0.04; this.pay(c, true); return `🔧 Repair: ${fmt(c)}`; }]] });
    if (s.partner) E.push({ t: `💞 ${s.partner.name}`, d: `${s.partner.name} naraz hai — "tum mujhe time hi nahi dete!"`, c: [
      ['Sorry + dinner', () => { if (!this.pay(this.dateCost(), true)) return; s.partner.rel = clamp(s.partner.rel + 12); return '🥰 Sab theek ho gaya.'; }],
      ['Ignore', () => { s.partner.rel = clamp(s.partner.rel - 15); return '😤 Pyaar -15'; }]] });
    if (s.family.alive) E.push({ t: '👵 Ghar se Phone', d: `Papa ka operation hai. Ghar walon ko ${fmt(S)} chahiye.`, c: [
      ['Poora kharcha do', () => { if (!this.pay(S, true)) return; s.family.rel = clamp(s.family.rel + 25); return '🙏 Operation safal. Parivaar ko aap pe garv hai.'; }],
      ['Thoda bhejo', () => { if (!this.pay(S * 0.3, true)) return; s.family.rel = clamp(s.family.rel + 5); return '🙂 Jitna ho saka kiya.'; }]] });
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
    if (s.cash < 0) { s.loan += -s.cash; s.cash = 0; if (!offline) this.ui?.toast('🚨 Kharche zyada! Bank ne zabardasti loan diya. Kharche kam karo!', 'bad'); }
    s.months++; s.jobMonths++;
    const age = this.age;
    if (s.months % 12 === 0) {
      if (!offline) { this.ui?.bigToast('🎂 HAPPY BIRTHDAY!', `Ab aap ${age} saal ke ho gaye.`); this.audio?.play('levelup'); }
      if (age >= 80) this.unlock('old');
    }
    // stats
    const f = FOOD.find(x => x.id === s.food);
    st.health = clamp(st.health + f.health + (s.gym ? 1.2 : 0) - (age > 45 ? (age - 45) * 0.05 : 0) - (s.overtime ? 0.8 : 0) - (s.study ? 0.2 : 0));
    st.looks = clamp(st.looks + ((30 + this.looksBonus() + (s.gym ? 12 : 0) - Math.max(0, age - 40) * 0.6) - st.looks) * 0.08);
    st.happy = clamp(st.happy + (this.happyTarget() - st.happy) * 0.3);
    s.boost = Math.max(0, s.boost * 0.7 - 0.5);
    for (const h of s.homes) h.value *= 1.005;
    for (const v of s.vehicles) v.value = Math.max(VEHICLES.find(x => x.id === v.id).price * 0.35, v.value * 0.99);
    if (s.study) { s.study.left--; st.smarts = clamp(st.smarts + EDUCATION[s.study.id].smarts / EDUCATION[s.study.id].months); if (s.study.left <= 0) { s.edu = s.study.id; s.study = null; if (!offline) { this.ui?.bigToast('🎓 PASS HO GAYE!', EDUCATION[s.edu].name); this.audio?.play('levelup'); } if (s.edu === 3) this.unlock('mba'); } }
    // people
    const p = s.partner;
    if (p) { p.months++; p.rel = clamp(p.rel - (p.status === 'married' ? 1.5 : 2.5)); if (p.rel < 8 && !offline) { this.ui?.toast(`💔 ${p.name} ne rishta tod diya. Pyaar bahut kam ho gaya tha.`, 'bad'); this.breakUp(); } }
    const fam = s.family;
    if (fam.alive) { fam.age += 1 / 12; fam.rel = clamp(fam.rel - 1.5); if (fam.age > 70 && Math.random() < (fam.age - 70) * 0.0015 && !offline) { fam.alive = false; const inh = 50000 + Math.random() * 300000; this.gain(inh); st.happy = clamp(st.happy - 25); this.ui?.modal('🕯️ Dukhad Khabar', `<p>Aapke maa-baap ab is duniya me nahi rahe. Unhone aapke liye <b class="gold">${fmt(inh)}</b> chhode.</p>`, [['🙏 Om Shanti']]); } }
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
    s.name = kid.name; s.gen++; s.months = 0; s.tick = 0; s.dead = false;
    s.stats = { health: 80, happy: 45, smarts: 35, looks: 40 }; s.boost = 0;
    s.job = 'none'; s.jobMonths = 0; s.overtime = false; s.edu = 0; s.study = null;
    s.partner = null; s.kids = []; s.pending = s.pending.filter(x => x.kind !== 'baby');
    s.family = { alive: false, age: 0, rel: 0 }; if (s.food === 'cheap') s.food = 'home';
    const tax = Math.max(0, s.cash + s.bank) * 0.1; this.pay(tax, true);
    this.unlock('legacy');
    this.ui?.bigToast('🧬 NAYI PEEDHI', `${prev} ki virasat ab ${s.name} ke haath me.`);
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
      this.s = { ...b, ...d, stats: { ...b.stats, ...d.stats }, settings: { ...b.settings, ...d.settings }, prices: { ...b.prices, ...d.prices } };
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
