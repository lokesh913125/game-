// ───────────────────────────────────────────────────────────
//  Idle "Poor to Rich" game rules
// ───────────────────────────────────────────────────────────
import { RANKS, JOBS, EDUCATION, VEHICLES, PROPERTIES, BUSINESSES, BIZ_GROWTH, BIZ_MILESTONES, ITEMS, FOOD, STOCKS, ACHIEVEMENTS, GOAL, DAY_SECONDS } from './data.js';

const SAVE_KEY = 'riseup_idle_save_v2';
const GIFT_EVERY = 150, BOOST_TIME = 60;

export function fmt(n) {
  const neg = n < 0; n = Math.abs(n); let s;
  if (n >= 1e7) s = (n / 1e7).toLocaleString('en-IN', { maximumFractionDigits: n >= 1e9 ? 1 : 2 }) + ' Cr';
  else if (n >= 1e5) s = (n / 1e5).toFixed(2) + ' L';
  else if (n >= 100 || n === Math.floor(n)) s = Math.floor(n).toLocaleString('en-IN');
  else s = n.toFixed(1);
  return (neg ? '-₹' : '₹') + s;
}

function walk(st) { const h = []; let p = st.price; for (let k = 0; k < 60; k++) { p *= 1 + (Math.random() - 0.5) * st.vol * 2; h.unshift(p); } h[59] = st.price; return h; }

export function newState() {
  return {
    v: 2, cash: 20, bank: 0, loan: 0, time: DAY_SECONDS * 0.3,
    needs: { hunger: 70, energy: 100, happy: 15 },
    job: 'beggar', edu: 0, study: null,
    vehicles: [], homes: ['footpath'], items: [], biz: {}, bizSpent: {},
    stocks: {}, prices: Object.fromEntries(STOCKS.map(s => [s.sym, { p: s.price, open: s.price, hist: walk(s) }])),
    stockProfit: 0, hustle: 0, taps: 0, earned: 0, ach: [], rankIdx: 0, won: false,
    giftIn: 30, boost: 0, sleep: 0, eventIn: 40, pending: [],
    casinoWon: 0, casinoLost: 0, news: [],
    settings: { quality: null, sound: true, music: true },
    savedAt: Date.now(),
  };
}

export class Game {
  constructor() { this.s = newState(); this.ui = null; this.audio = null; this.stockT = 0; this.saveT = 0; }

  // ── derived values ──
  get day() { return Math.floor(this.s.time / DAY_SECONDS) + 1; }
  get dayFrac() { return (this.s.time % DAY_SECONDS) / DAY_SECONDS; }
  clock() { const m = this.dayFrac * 1440, h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; }
  job() { return JOBS.find(j => j.id === this.s.job); }
  home() { let best = PROPERTIES[0]; for (const p of PROPERTIES) if (this.s.homes.includes(p.id)) best = p; return best; }
  bestVehicle() { let b = null; for (const v of VEHICLES) if (this.s.vehicles.includes(v.id)) b = v; return b; }
  bizLevelMult(lvl) { let m = 1; for (const x of BIZ_MILESTONES) if (lvl >= x) m *= 2; return m; }
  bizIncome(id, lvl = this.s.biz[id] || 0) { const b = BUSINESSES.find(x => x.id === id); return b.income * lvl * this.bizLevelMult(lvl); }
  bizCost(id, n = 1) { const b = BUSINESSES.find(x => x.id === id), l = this.s.biz[id] || 0; let c = 0; for (let k = 0; k < n; k++) c += b.price * BIZ_GROWTH ** (l + k); return c; }
  bizMaxAffordable(id) { let n = 0; while (n < 500 && this.canPay(this.bizCost(id, n + 1))) n++; return n; }
  totalBiz() { let t = 0; for (const id in this.s.biz) t += this.bizIncome(id); return t; }
  mult() {
    const s = this.s; let m = 1 + this.home().mult;
    for (const id of s.vehicles) m += VEHICLES.find(v => v.id === id).mult;
    m *= 0.75 + s.needs.happy / 200;
    if (s.needs.hunger < 15) m *= 0.5;
    if (s.boost > 0) m *= 2;
    return m;
  }
  perSec() { return (this.job().pay + this.totalBiz()) * this.mult(); }
  tapValue() {
    const s = this.s; let it = 0; for (const id of s.items) it += ITEMS.find(i => i.id === id).tap;
    return (1 + this.job().pay * 0.5) * (1 + s.hustle * 0.3) * (1 + it) * this.mult();
  }
  hustleCost() { return Math.round(30 * 1.55 ** this.s.hustle); }
  happyTarget() {
    const s = this.s; let t = this.home().happy;
    for (const id of s.items) t += ITEMS.find(i => i.id === id).happy;
    t += s.vehicles.length * 2 + Object.keys(s.biz).length;
    if (s.needs.hunger < 15) t -= 20;
    return Math.max(0, Math.min(100, t));
  }
  netWorth() {
    const s = this.s; let w = s.cash + s.bank - s.loan;
    for (const id of s.homes) w += PROPERTIES.find(p => p.id === id).price * 0.9;
    for (const id of s.vehicles) w += VEHICLES.find(v => v.id === id).price * 0.6;
    for (const id in s.bizSpent) w += s.bizSpent[id] * 0.7;
    for (const [sym, h] of Object.entries(s.stocks)) w += h.qty * s.prices[sym].p;
    for (const id of s.items) w += ITEMS.find(i => i.id === id).price * 0.4;
    return w;
  }
  rank() { const w = this.netWorth(); let r = 0; RANKS.forEach((k, i) => { if (w >= k.min) r = i; }); return r; }

  // ── money ──
  canPay(a) { return this.s.cash + this.s.bank >= a; }
  pay(a, quiet) {
    if (!this.canPay(a)) { if (!quiet) { this.ui?.toast(`❌ Paise kam hain! Chahiye ${fmt(a)}`, 'bad'); this.audio?.play('error'); } return false; }
    const c = Math.min(this.s.cash, a); this.s.cash -= c; this.s.bank -= a - c;
    if (!quiet) this.audio?.play('buy');
    return true;
  }
  gain(a) { this.s.cash += a; this.s.earned += a; }

  // ── tapping ──
  tap() {
    const s = this.s;
    if (s.sleep > 0) return 0;
    if (s.needs.energy < 1) { this.ui?.toast('😮‍💨 Bahut thak gaye! Khana khao ya so jao.', 'bad'); return 0; }
    s.needs.energy = Math.max(0, s.needs.energy - 0.45);
    const v = this.tapValue(); this.gain(v); s.taps++;
    if (s.taps === 100) this.unlock('tap100'); if (s.taps === 1000) this.unlock('tap1000');
    return v;
  }
  buyHustle() { const c = this.hustleCost(); if (!this.pay(c)) return; this.s.hustle++; this.ui.toast(`💪 Hustle level ${this.s.hustle}! Har tap ab zyada kamata hai.`, 'good'); }

  // ── needs ──
  eat(id) {
    const f = FOOD.find(x => x.id === id), n = this.s.needs;
    if (n.hunger >= 99 && f.energy < 10) return this.ui.toast('😋 Pet bhara hua hai!');
    if (!this.pay(f.price)) return;
    n.hunger = Math.min(100, n.hunger + f.hunger); n.energy = Math.min(100, n.energy + f.energy); n.happy = Math.min(100, n.happy + f.happy);
    this.audio.play('eat'); this.ui.toast(`${f.icon} ${f.name} — mazaa aa gaya!`);
  }
  sleep() {
    if (this.s.sleep > 0) return;
    this.s.sleep = 6; this.ui.toast('😴 So rahe ho… (kamai chalti rahegi)');
  }

  // ── jobs / education ──
  jobBlock(j) {
    const s = this.s, n = j.need;
    if (n.edu && s.edu < n.edu) return `${EDUCATION[n.edu].name} chahiye`;
    if (n.item && !s.items.includes(n.item)) return `${ITEMS.find(i => i.id === n.item).name} chahiye`;
    if (n.veh) { const ri = VEHICLES.findIndex(v => v.id === n.veh); if (!s.vehicles.some(id => VEHICLES.findIndex(v => v.id === id) >= ri)) return `${VEHICLES[ri].name} ya usse badi gaadi chahiye`; }
    if (n.biz && Object.keys(s.biz).length < n.biz) return `${n.biz} business chahiye`;
    return null;
  }
  takeJob(id) {
    const j = JOBS.find(x => x.id === id), why = this.jobBlock(j);
    if (why) return this.ui.toast('🔒 ' + why, 'bad');
    this.s.job = id; this.audio.play('achieve');
    this.ui.toast(`💼 Ab aap <b>${j.name}</b> ho! Kamai: ${fmt(j.pay)}/sec`, 'good');
    if (id !== 'beggar') this.unlock('job');
    this.onLook?.();
  }
  enroll() {
    const s = this.s, next = EDUCATION[s.edu + 1];
    if (!next || s.study) return;
    if (!this.pay(next.fee)) return;
    s.study = { id: next.id, left: next.time };
    this.ui.toast(`🎓 ${next.name} shuru! ${next.time} second me poora hoga.`, 'good');
  }

  // ── shopping ──
  buyVehicle(id) { const v = VEHICLES.find(x => x.id === id); if (this.s.vehicles.includes(id) || !this.pay(v.price)) return; this.s.vehicles.push(id); this.ui.bigToast(`${v.icon} NAYI GAADI!`, v.name); this.unlock('wheels'); if (id === 'heli') this.unlock('sky'); this.after(); }
  buyProperty(id) { const p = PROPERTIES.find(x => x.id === id); if (this.s.homes.includes(id) || !this.pay(p.price)) return; this.s.homes.push(id); this.ui.bigToast(`${p.icon} NAYA GHAR!`, p.name); this.unlock('roof'); if (id === 'island') this.unlock('island'); this.after(); }
  buyItem(id) { const i = ITEMS.find(x => x.id === id); if (this.s.items.includes(id) || !this.pay(i.price)) return; this.s.items.push(id); this.ui.toast(`${i.icon} ${i.name} khareeda!`, 'good'); this.after(); }
  buyBiz(id, n) {
    if (n === 'max') n = this.bizMaxAffordable(id); n = Math.max(1, n | 0);
    const c = this.bizCost(id, n); if (!this.pay(c)) return;
    const s = this.s, first = !s.biz[id], before = s.biz[id] || 0;
    s.biz[id] = before + n; s.bizSpent[id] = (s.bizSpent[id] || 0) + c;
    const b = BUSINESSES.find(x => x.id === id);
    if (first) { this.ui.bigToast(`${b.icon} AAP MALIK HO!`, b.name); this.unlock('boss'); }
    const hit = BIZ_MILESTONES.find(m => before < m && s.biz[id] >= m);
    if (hit) this.ui.toast(`🚀 ${b.name} level ${hit}! Kamai DOUBLE!`, 'gold');
    if (Object.keys(s.biz).length >= 5) this.unlock('tycoon');
    this.after();
  }
  after() { this.onLook?.(); this.checkProgress(); this.save(); }

  // ── bank & stocks ──
  deposit(a) { a = a === 'all' ? this.s.cash : Math.min(a, this.s.cash); if (a > 0) { this.s.cash -= a; this.s.bank += a; this.audio.play('click'); } }
  withdraw(a) { a = a === 'all' ? this.s.bank : Math.min(a, this.s.bank); if (a > 0) { this.s.bank -= a; this.s.cash += a; this.audio.play('click'); } }
  loanLimit() { return Math.max(0, 20000 + Math.max(0, this.netWorth() + this.s.loan) * 0.4 - this.s.loan); }
  takeLoan(a) { a = Math.min(a, this.loanLimit()); if (a < 1) return this.ui.toast('🏦 Loan limit khatam.', 'bad'); this.s.loan += a; this.s.cash += a; this.audio.play('cash'); this.ui.toast(`🏦 Loan mila: ${fmt(a)} (2.5% roz byaaj!)`); }
  repay(a) { a = a === 'all' ? this.s.loan : a; a = Math.min(a, this.s.loan, this.s.cash + this.s.bank); if (a <= 0) return; this.pay(a, true); this.s.loan -= a; this.ui.toast(`🏦 ${fmt(a)} loan chukaya.`, 'good'); }
  tickStocks() {
    for (const st of STOCKS) {
      const P = this.s.prices[st.sym], g = (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
      P.p = Math.max(0.5, P.p * (1 + st.drift + st.vol * g * 0.6)); P.hist.push(P.p); if (P.hist.length > 80) P.hist.shift();
    }
  }
  stockNews() {
    const st = STOCKS[(Math.random() * STOCKS.length) | 0], up = Math.random() < 0.55, k = (0.08 + Math.random() * 0.2) * (st.sym === 'DOGE' ? 2 : 1);
    this.s.prices[st.sym].p *= up ? 1 + k : 1 - k * 0.8;
    const msg = (up ? [`${st.name} ko bada sarkari contract mila!`, `${st.name} ka record profit!`, `Celebrity ne ${st.name} me invest kiya!`] : [`${st.name} ke CEO ka scandal!`, `${st.name} ka profit gira.`, `${st.name} pe income tax raid!`])[(Math.random() * 3) | 0];
    this.s.news.unshift({ day: this.day, msg, up, sym: st.sym, pct: Math.round(k * 100) }); this.s.news = this.s.news.slice(0, 10);
    if (this.s.items.includes('phone')) this.ui?.toast(`📰 ${msg} <b class="${up ? 'good' : 'bad'}">${st.sym} ${up ? '▲' : '▼'}${Math.round(k * 100)}%</b>`);
  }
  buyStock(sym, q) { const P = this.s.prices[sym]; if (q === 'max') q = Math.floor((this.s.cash + this.s.bank) / P.p); if (q <= 0) return; const c = q * P.p; if (!this.pay(c)) return; const h = this.s.stocks[sym] ||= { qty: 0, avg: 0 }; h.avg = (h.avg * h.qty + c) / (h.qty + q); h.qty += q; }
  sellStock(sym, q) {
    const h = this.s.stocks[sym]; if (!h) return; if (q === 'max') q = h.qty; q = Math.min(q, h.qty);
    const P = this.s.prices[sym], val = q * P.p, pr = (P.p - h.avg) * q;
    h.qty -= q; this.s.cash += val; this.s.stockProfit += pr; if (!h.qty) delete this.s.stocks[sym];
    this.audio.play('cash'); this.ui.toast(`📈 ${q} ${sym} beche: ${fmt(val)} (${pr >= 0 ? '+' : ''}${fmt(pr)})`, pr >= 0 ? 'good' : 'bad');
    if (this.s.stockProfit >= 1e5) this.unlock('trader'); this.checkProgress();
  }

  // ── casino ──
  spin(bet) {
    if (!this.pay(bet, false)) return null;
    const sym = ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣'], wts = [30, 25, 18, 13, 9, 5];
    const pick = () => { let r = Math.random() * 100; for (let i = 0; i < 6; i++) { r -= wts[i]; if (r < 0) return i; } return 0; };
    let r = [pick(), pick(), pick()]; if (Math.random() < 0.06) r = [r[0], r[0], r[0]];
    const pays = [6, 10, 15, 25, 60, 150]; let win = 0, jackpot = false;
    if (r[0] === r[1] && r[1] === r[2]) { win = bet * pays[r[0]]; jackpot = r[0] >= 4; } else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) win = bet * 1.5;
    if (win) { this.s.cash += win; this.s.casinoWon += win; } else this.s.casinoLost += bet;
    if (jackpot) this.unlock('jackpot'); this.checkProgress();
    return { reels: r.map(i => sym[i]), win, jackpot };
  }
  coinFlip(bet, call) {
    if (!this.pay(bet, false)) return null;
    const res = Math.random() < 0.49 ? call : (call === 'H' ? 'T' : 'H'), win = res === call ? bet * 2 : 0;
    if (win) { this.s.cash += win; this.s.casinoWon += win; } else this.s.casinoLost += bet;
    this.checkProgress(); return { res, win };
  }

  // ── gifts & events ──
  claimGift() {
    const s = this.s; if (s.giftIn > 0) return;
    const a = Math.max(200, this.perSec() * 45);
    this.gain(a); s.boost = BOOST_TIME; s.giftIn = GIFT_EVERY;
    this.audio.play('levelup'); this.ui.bigToast('🎁 FREE GIFT!', `+${fmt(a)} aur 60 sec ke liye 2x kamai!`);
  }
  scale() { return Math.max(100, this.perSec() * 30); }
  makeEvent() {
    const s = this.s, S = Math.round(this.scale()), r = Math.random;
    const E = [
      { t: '🎟️ Lottery Ticket', d: `Ek ladka lottery ticket bech raha hai — sirf ${fmt(S * 0.1)}. Inaam ${fmt(S * 10)}!`, c: [
        ['Khareedo', () => { if (!this.pay(S * 0.1)) return; if (r() < 0.1) { this.gain(S * 10); return `🎉 Lottery lag gayi! +${fmt(S * 10)}`; } return '😢 Kuch nahi nikla.'; }],
        ['Nahi chahiye', () => 'Theek hai, paisa bacha liya.']] },
      { t: '👛 Wallet Mila', d: `Sadak pe ek wallet pada hai, usme ${fmt(S)} hain. Kya karoge?`, c: [
        ['Wapas karo', () => { s.needs.happy = Math.min(100, s.needs.happy + 15); this.gain(S * 0.3); this.unlock('honest'); return `😇 Maalik ne khush hoke ${fmt(S * 0.3)} inaam diya!`; }],
        ['Rakh lo', () => { this.gain(S); s.needs.happy = Math.max(0, s.needs.happy - 10); return `🤫 +${fmt(S)}… par mann thoda bhaari hai.`; }]] },
      { t: '🤝 Dost ko Udhaar', d: `Tumhara purana dost ${fmt(S)} udhaar maang raha hai. Kehta hai jaldi lauta dega.`, c: [
        ['De do', () => { if (!this.pay(S)) return; if (r() < 0.65) s.pending.push({ in: 40, amt: S * 1.6, msg: '🤝 Dost ne udhaar byaaj ke saath lauta diya!' }); return '🤞 Umeed hai wapas aayega…'; }],
        ['Mana karo', () => { s.needs.happy = Math.max(0, s.needs.happy - 5); return '😐 Dost naraz ho gaya.'; }]] },
      { t: '💸 Paisa Double Scheme', d: `"Bhai ${fmt(S * 2)} lagao, kal double!" — ek sketchy aadmi.`, c: [
        ['Invest karo', () => { if (!this.pay(S * 2)) return; if (r() < 0.25) { this.gain(S * 5); return `🤑 Sach me double+ ho gaya! +${fmt(S * 5)}`; } return '🤡 Scam tha! Paisa gaya.'; }],
        ['Ignore', () => '👍 Samajhdaari!']] },
      { t: '💒 Shaadi ka Nyota', d: 'Dost ki shaadi hai. Jaoge to gift dena padega.', c: [
        ['Jao, nacho!', () => { if (!this.pay(S * 0.5)) return; s.needs.happy = Math.min(100, s.needs.happy + 18); s.needs.hunger = 100; return '💃 Full masti, pet bhi bhar gaya!'; }],
        ['Bahana banao', () => { s.needs.happy = Math.max(0, s.needs.happy - 5); return '🙊 Chalo, agli baar.'; }]] },
      { t: '🤒 Bukhar', d: 'Tabiyat kharab lag rahi hai.', c: [
        ['Doctor ke paas', () => { if (!this.pay(S * 0.4)) return; return '💊 Dawai li, ab theek ho.'; }],
        ['Ignore karo', () => { s.needs.energy = Math.max(0, s.needs.energy - 50); s.needs.happy = Math.max(0, s.needs.happy - 10); return '🤧 Energy aur khushi gir gayi.'; }]] },
      { t: '📱 Viral Reel', d: 'Tumhari ek reel viral ho gayi!', c: [['Wah!', () => { this.gain(S * 0.6); s.needs.happy = Math.min(100, s.needs.happy + 10); return `🔥 Brand deal! +${fmt(S * 0.6)}`; }]] },
    ];
    if (Object.keys(s.biz).length) E.push({ t: '💼 Investor', d: 'Ek investor tumhare business me paisa lagana chahta hai.', c: [
      ['Deal pakki', () => { const a = this.totalBiz() * this.mult() * 90; this.gain(a); return `🤝 Deal done! +${fmt(a)}`; }],
      ['Nahi, apna hi theek', () => { s.needs.happy = Math.min(100, s.needs.happy + 5); return '😎 Malik apni marzi ka.'; }]] });
    if (s.cash > 5000 && s.cash > s.bank) E.push({ t: '🦹 Jebkatra!', d: 'Bheed me kisi ne jeb kaat li!', c: [['Oh no!', () => { const l = Math.round(s.cash * 0.15); s.cash -= l; return `💸 ${fmt(l)} gaye. Paisa bank me rakho!`; }]] });
    return E[(Math.random() * E.length) | 0];
  }

  // ── progress ──
  checkProgress() {
    const s = this.s, w = this.netWorth(), r = this.rank();
    if (r > s.rankIdx) { s.rankIdx = r; this.ui?.bigToast(`${RANKS[r].icon} RANK UP!`, RANKS[r].name); this.audio?.play('levelup'); }
    if (w >= 1e5) this.unlock('lakh'); if (w >= 1e7) this.unlock('crore');
    if (w >= GOAL) { this.unlock('arab'); if (!s.won) { s.won = true; this.ui?.showWin(); } }
  }
  unlock(id) { if (this.s.ach.includes(id)) return; this.s.ach.push(id); this.ui?.achievement(ACHIEVEMENTS.find(a => a.id === id)); this.audio?.play('achieve'); }

  // ── simulation ──
  step(dt, offline = false) {
    const s = this.s, n = s.needs;
    const prevDay = this.day;
    s.time += dt * (s.sleep > 0 ? 6 : 1);
    this.gain(this.perSec() * dt * (offline ? 0.5 : 1));
    if (s.items.includes('chef')) n.hunger = Math.max(n.hunger, 90);
    n.hunger = Math.max(offline ? 30 : 0, n.hunger - dt * 0.33);
    if (s.sleep > 0) { s.sleep -= dt; n.energy = Math.min(100, n.energy + dt * 18); if (s.sleep <= 0) { n.happy = Math.min(100, n.happy + 5); this.ui?.toast('☀️ Fresh ho gaye! Energy full.', 'good'); } }
    else n.energy = Math.min(100, n.energy + dt * 0.35);
    const t = this.happyTarget(); n.happy += Math.sign(t - n.happy) * Math.min(Math.abs(t - n.happy), dt * 0.6);
    if (s.study) { s.study.left -= dt; if (s.study.left <= 0) { s.edu = s.study.id; s.study = null; this.ui?.bigToast('🎓 PASS HO GAYE!', EDUCATION[s.edu].name); this.audio?.play('levelup'); if (s.edu === 3) this.unlock('mba'); } }
    if (s.boost > 0) s.boost -= dt;
    if (s.giftIn > 0) s.giftIn -= dt;
    for (const p of s.pending) { p.in -= dt; if (p.in <= 0) { this.gain(p.amt); this.ui?.toast(`${p.msg} +${fmt(p.amt)}`, 'good'); } }
    s.pending = s.pending.filter(p => p.in > 0);
    if (this.day !== prevDay) {
      const i = s.bank * 0.01, li = s.loan * 0.025; s.bank += i; s.loan += li;
      for (const p of Object.values(s.prices)) p.open = p.p;
      if (!offline && (i > 1 || li > 1)) this.ui?.toast(`🌅 Din ${this.day}! ${i > 1 ? 'Bank byaaj +' + fmt(i) : ''} ${li > 1 ? ' Loan byaaj -' + fmt(li) : ''}`, 'gold');
    }
    if (offline) return;
    this.stockT += dt; if (this.stockT > 2) { this.stockT = 0; this.tickStocks(); if (Math.random() < 0.05) this.stockNews(); }
    s.eventIn -= dt;
    if (s.eventIn <= 0 && !this.ui?.busy()) { s.eventIn = 55 + Math.random() * 50; this.ui?.showEvent(this.makeEvent()); }
    this.saveT += dt; if (this.saveT > 10) { this.saveT = 0; this.checkProgress(); this.save(); }
  }

  // ── persistence ──
  save() { if (this.noSave) return; this.s.savedAt = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch (e) { } }
  static hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  static wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!d) return 0;
      const b = newState();
      this.s = { ...b, ...d, needs: { ...b.needs, ...d.needs }, settings: { ...b.settings, ...d.settings }, prices: { ...b.prices, ...d.prices } };
      const away = Math.min(8 * 3600, Math.max(0, (Date.now() - (d.savedAt || Date.now())) / 1000));
      if (away < 30) return 0;
      const before = this.s.cash;
      let left = away; while (left > 0) { const st = Math.min(5, left); this.step(st, true); left -= st; }
      return this.s.cash - before;
    } catch (e) { return 0; }
  }
}
