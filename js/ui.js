// ───────────────────────────────────────────────────────────
//  UI: HUD, bottom-sheet tabs (one tab per field), events, toasts
// ───────────────────────────────────────────────────────────
import { RANKS, JOBS, EDUCATION, COURSES, VEHICLES, PROPERTIES, BUSINESSES, BIZ_MILESTONES, ITEMS, FOOD, TREATS, GYMS, CONTESTS, VACATIONS, VIDEO, HORSES, STOCKS, ACHIEVEMENTS, GOAL, TIPS, ADULT } from './data.js';
import { fmt, fmtN } from './game.js';

const $ = s => document.querySelector(s);
const btn = (label, a, cls = '', dis = false) => `<button class="btn ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}>${label}</button>`;
const pm = n => (n >= 0 ? '+' : '') + fmt(n);

export class UI {
  constructor(game) {
    this.g = game; this.tab = 'work'; this.bizN = 1; this.selSym = 'CHAI'; this.renderT = 0; this.hudT = 0; this.down = false;
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      e.preventDefault(); this.act(...b.dataset.a.split(':'));
    });
    $('#content').addEventListener('pointerdown', () => (this.down = true));
    addEventListener('pointerup', () => setTimeout(() => (this.down = false), 50));
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { this.tab = b.dataset.tab; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $('#content').scrollTop = 0; this.g.audio.play('click'); this.render(true); });
    document.querySelectorAll('#speed button').forEach(b => b.onclick = () => { this.g.s.speed = +b.dataset.sp; this.g.audio.play('click'); this.hudT = 0; });
  }

  busy() { return !$('#modal').classList.contains('hidden'); }

  // ── notifications ──
  toast(html, type = '', ms = 3800) {
    const d = document.createElement('div'); d.className = 'toast ' + type; d.innerHTML = html;
    $('#toasts').prepend(d); while ($('#toasts').children.length > 3) $('#toasts').lastChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, ms);
  }
  bigToast(t, sub) { const d = $('#bigtoast'); d.innerHTML = `<div class="bt-title">${t}</div><div class="bt-sub">${sub}</div>`; d.classList.remove('show'); void d.offsetWidth; d.classList.add('show'); this.confetti(); }
  achievement(a) { const d = document.createElement('div'); d.className = 'ach-pop'; d.innerHTML = `<div class="ach-icon">${a.icon}</div><div><div class="ach-t">ACHIEVEMENT</div><div class="ach-n">${a.name}</div></div>`; document.body.appendChild(d); setTimeout(() => d.remove(), 4000); }
  payday(net) {
    const d = $('#payday'); d.className = '';
    void d.offsetWidth;
    d.className = net >= 0 ? 'plus' : 'minus';
    d.textContent = `${net >= 0 ? '💰' : '📉'} ${this.g.monthName} ka hisaab: ${pm(net)}`;
  }
  confetti() {
    const cols = ['#ffd700', '#ff4d6d', '#4cc9f0', '#80ffdb', '#c77dff'];
    for (let k = 0; k < 36; k++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[k % 5]; d.style.animationDelay = Math.random() * 0.5 + 's'; d.style.animationDuration = 1.8 + Math.random() * 1.5 + 's'; document.body.appendChild(d); setTimeout(() => d.remove(), 3800); }
  }
  modal(title, html, choices) {
    $('#modal-title').innerHTML = title;
    $('#modal-body').innerHTML = html + `<div class="choices">${choices.map((c, i) => `<button class="btn ${i ? '' : 'gold'}" data-mc="${i}">${c[0]}</button>`).join('')}</div>`;
    $('#modal').classList.remove('hidden');
    $('#modal-body').querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { $('#modal').classList.add('hidden'); this.g.audio.play('click'); choices[+b.dataset.mc][1]?.(); this.render(true); });
  }
  showEvent(e) {
    this.g.audio.play('bell');
    this.modal(e.t, `<p>${e.d}</p>`, e.c.map(([label, fn]) => [label, () => { const r = fn(); if (r) this.toast(r, 'gold', 5000); else if (r === undefined) this.toast('❌ Itne paise nahi the.', 'bad'); }]));
  }
  showWin() {
    const g = this.g;
    this.modal('👑 AAP ARABPATI BAN GAYE!', `<p class="center" style="font-size:70px;margin:0">👑</p><p>Anathalay se bhaag ke footpath pe ₹200 se shuru kiya, aur aaj net worth <b class="gold">${fmt(g.netWorth())}</b> — sirf <b>${g.age}</b> saal ki umar me!</p><p class="muted">Ab agla target: ₹1,000 Crore — Kharabpati Legend!</p>`, [['Khelte raho 🚀']]);
    this.confetti(); setTimeout(() => this.confetti(), 700);
  }
  showDeath() {
    const g = this.g, s = g.s; g.audio.play('bell');
    const ch = s.kids.map((k, i) => [`🧬 ${k.girl ? '👧' : '👦'} ${k.name} ban ke aage khelo`, () => g.inherit(i)]);
    ch.push(['🔄 Bilkul nayi zindagi shuru karo', () => { g.noSave = true; g.constructor.wipe(); location.reload(); }]);
    this.modal('🕯️ Zindagi ka safar khatam', `<div class="death"><p class="big">🪦</p><p><b>${s.name}</b> (${g.age} saal) is duniya se chale gaye.</p>
      <table class="kv"><tr><td>💰 Net worth</td><td><b class="gold">${fmt(g.netWorth())}</b></td></tr><tr><td>🏆 Rank</td><td>${RANKS[g.rank()].icon} ${RANKS[g.rank()].name}</td></tr>
      <tr><td>💼 Aakhri kaam</td><td>${g.job().name}</td></tr><tr><td>🙏 Anathalay ko daan</td><td>${fmt(s.donated)}</td></tr><tr><td>👨‍👧 Bachche</td><td>${s.kids.length}</td></tr><tr><td>🧬 Peedhi</td><td>${s.gen}</td></tr></table>
      ${s.kids.length ? '<p class="muted">Bachche saari jaaydaad (10% inheritance tax ke baad) ke saath 18 saal ki umar se aage badh sakte hain.</p>' : '<p class="muted">Koi waaris nahi tha. Agli baar shaadi karo ya anathalay se bachcha god lo!</p>'}</div>`, ch);
  }

  // ── actions ──
  act(a, x, y) {
    const g = this.g, s = g.s; g.audio.play('click');
    const confirm2 = key => { if (this.armed !== key) { this.armed = key; return false; } this.armed = null; return true; };
    switch (a) {
      case 'job': g.takeJob(x); break;
      case 'quit': g.quitJob(); break;
      case 'ot': g.toggleOvertime(); break;
      case 'enroll': g.enroll(); break;
      case 'course': g.takeCourse(x); break;
      case 'bizn': this.bizN = x === 'max' ? 'max' : +x; break;
      case 'biz': g.buyBiz(x, this.bizN); break;
      case 'buyh': g.buyHome(x); break;
      case 'renth': g.rentHome(x); break;
      case 'stoprent': g.stopRent(); break;
      case 'sellh': if (confirm2(a + x)) g.sellHome(x); break;
      case 'veh': g.buyVehicle(x); break;
      case 'sellv': if (confirm2(a + x)) g.sellVehicle(x); break;
      case 'item': g.buyItem(x); break;
      case 'food': g.setFood(x); break;
      case 'treat': g.treat(x); break;
      case 'gym': g.setGym(x); break;
      case 'workout': g.workout(); break;
      case 'yoga': g.yoga(); break;
      case 'doc': g.doctor(); break;
      case 'contest': g.contest(x); break;
      case 'vac': g.vacation(x); break;
      case 'orph': g.visitOrphanage(); break;
      case 'donate': g.donate(+x); break;
      case 'adopt': g.adopt(); break;
      case 'findp': g.findPartner(); break;
      case 'date': g.dateNight(); break;
      case 'giftp': g.giftPartner(); break;
      case 'propose': g.propose(); break;
      case 'baby': g.planBaby(); break;
      case 'pet': g.adoptPet(); break;
      case 'breakup': if (confirm2(a)) g.breakUp(); break;
      case 'ytstart': g.startChannel(); break;
      case 'video': g.makeVideo(x); break;
      case 'dep': g.deposit(x === 'all' ? 'all' : +x); break;
      case 'wd': g.withdraw(x === 'all' ? 'all' : +x); break;
      case 'fd': g.openFD(+x); break;
      case 'fdbreak': if (confirm2(a + x)) g.breakFD(+x); break;
      case 'ins': g.toggleIns(x); break;
      case 'loan': g.takeLoan(+x); break;
      case 'repay': g.repay(x === 'all' ? 'all' : +x); break;
      case 'ssel': this.selSym = x; break;
      case 'sbuy': g.buyStock(x, y === 'max' ? 'max' : +y); break;
      case 'ssell': g.sellStock(x, y === 'max' ? 'max' : +y); break;
      case 'betamt': this.betAmt = +x; break;
      case 'spin': { const r = g.spin(this.bet()); if (!r) break; this.spinning = true; g.audio.play('spin'); this.render(true); setTimeout(() => { this.spinning = false; this.lastSpin = r; g.audio.play(r.jackpot ? 'jackpot' : r.win ? 'cash' : 'error'); if (r.jackpot) this.confetti(); this.render(true); }, 900); return; }
      case 'flip': { const r = g.coinFlip(this.bet(), x); if (r) { this.lastGame = r.win ? `🪙 ${r.res === 'H' ? 'Heads' : 'Tails'}! <b class="good">+${fmt(r.win)}</b>` : `🪙 ${r.res === 'H' ? 'Heads' : 'Tails'} — <span class="bad">haar gaye</span>`; g.audio.play(r.win ? 'cash' : 'error'); } break; }
      case 'roul': { const r = g.roulette(this.bet(), x); if (r) { this.lastGame = `🎡 Number <b>${r.n}</b> ${r.c === 'R' ? '🔴' : r.c === 'B' ? '⚫' : '🟢'} — ${r.win ? `<b class="good">+${fmt(r.win)}</b>` : '<span class="bad">haar gaye</span>'}`; g.audio.play(r.win ? 'cash' : 'error'); } break; }
      case 'horse': { const r = g.horseRace(this.bet(), +x); if (r) { this.lastGame = `🏇 Race jeeta: <b>${HORSES[r.w].name}</b> — ${r.win ? `<b class="good">+${fmt(r.win)}</b>` : '<span class="bad">aapka ghoda haar gaya</span>'}`; g.audio.play(r.win ? 'jackpot' : 'error'); } break; }
      case 'lotto': g.lottery(); break;
      case 'q': s.settings.quality = x; this.onQuality?.(x); break;
      case 'sfx': s.settings.sound = !s.settings.sound; g.audio.setSfx(s.settings.sound); break;
      case 'music': s.settings.music = !s.settings.music; g.audio.setMusic(s.settings.music); break;
      case 'save': g.save(); this.toast('💾 Game save ho gaya!', 'good'); break;
      case 'reset': this.armed = 'reset'; break;
      case 'reset2': g.noSave = true; g.constructor.wipe(); location.reload(); return;
    }
    if (!['sellh', 'sellv', 'breakup', 'reset', 'fdbreak'].includes(a)) this.armed = null;
    this.render(true);
  }
  bets() { const s = this.g.s; return [100, 1000, 10000, 100000, 1000000, 10000000, 100000000].filter(b => b <= Math.max(100, s.cash + s.bank)); }
  bet() { const b = this.bets(); return b.includes(this.betAmt) ? this.betAmt : b[0]; }

  // ── tab content ──
  render(force) {
    if (!force && (this.down || this.spinning)) return;
    const c = $('#content'), st = c.scrollTop;
    c.innerHTML = this[this.tab + 'HTML']();
    c.scrollTop = st;
    if (this.tab === 'stocks') this.drawChart();
  }
  card(icon, title, sub, right = '', cls = '') { return `<div class="card ${cls}"><div class="ci">${icon}</div><div class="cb"><b>${title}</b>${sub}</div>${right ? `<div class="cr">${right}</div>` : ''}</div>`; }
  wallet() { const s = this.g.s; return `<div class="wallet"><span>💵 <b>${fmt(s.cash)}</b></span><span>🏦 <b>${fmt(s.bank)}</b></span>${s.loan ? `<span>📉 <b class="bad">${fmt(s.loan)}</b></span>` : ''}</div>`; }
  kid() { return this.g.adult() ? '' : `<p class="bad">🔞 Abhi aap ${this.g.age} saal ke ho. 18 ke baad ye khulega.</p>`; }

  // 💼 jobs
  workHTML() {
    const g = this.g, s = g.s, j = g.job(), r = g.raise();
    let h = `<h4>Abhi ka kaam</h4>` + this.card(j.icon, j.name,
      `<small class="good">${fmt(g.salary())}/mahina${r ? ` · Increment +${Math.round(r * 100)}%` : ''}</small><small class="muted">${Math.floor(s.jobMonths / 12)} saal ${s.jobMonths % 12} mahine se</small>`,
      s.job !== 'none' && s.job !== 'beggar' ? btn(s.overtime ? '⏱️ Overtime ON' : '⏱️ Overtime', 'ot', s.overtime ? 'gold sm' : 'sm') + btn('Resign', 'quit', 'bad sm') : '', 'on');
    if (s.overtime) h += `<p class="muted">Overtime: +30% salary, par har mahine health -0.8 aur khushi kam.</p>`;
    h += `<h4>Naukriyan <small class="muted">(salary per mahina)</small></h4>` + JOBS.filter(x => !x.hidden).map(x => {
      const why = g.jobBlock(x), cur = s.job === x.id;
      return this.card(x.icon, x.name, `<small class="gold">${fmt(x.pay)}/mahina</small>${why ? `<small class="bad">🔒 ${why}</small>` : ''}`, cur ? '<span class="tag good">Current</span>' : btn('Join', 'job:' + x.id, 'gold', !!why), cur ? 'on' : why ? 'lock' : '');
    }).join('');
    return h;
  }
  // 🎓 education + courses
  eduHTML() {
    const g = this.g, s = g.s, next = EDUCATION[s.edu + 1];
    let h = `<h4>🎓 Degree — abhi: ${EDUCATION[s.edu].name} · 🧠 ${Math.round(s.stats.smarts)}</h4>`;
    if (s.study) { const e = EDUCATION[s.study.id]; h += this.card('📖', `${e.name} chal rahi hai`, `<small>${s.study.left} mahine baaki (kaam ke saath)</small><div class="prog"><i style="width:${(1 - s.study.left / e.months) * 100}%"></i></div>`, '', 'on'); }
    else if (next) h += this.card('🎓', next.name, `<small>Fees ${fmt(next.fee)} · ${next.months} mahine · 🧠 +${next.smarts}</small>`, btn('Admission', 'enroll', 'gold', !g.canPay(next.fee)));
    else h += `<p class="good">🎉 Poori padhai ho gayi!</p>`;
    h += `<h4>📜 Courses <small class="muted">(degree ke saath chal sakte hain)</small></h4>`;
    if (s.course) { const c = COURSES.find(x => x.id === s.course.id); h += this.card(c.icon, `${c.name} chal raha hai`, `<small>${s.course.left} mahine baaki</small><div class="prog"><i style="width:${(1 - s.course.left / c.months) * 100}%"></i></div>`, '', 'on'); }
    h += COURSES.map(c => {
      const done = g.hasCourse(c.id), why = g.courseBlock(c);
      return this.card(c.icon, c.name, `<small>${c.desc}</small><small class="gold">${fmt(c.fee)} · ${c.months} mahine${c.smarts ? ` · 🧠+${c.smarts}` : ''}</small>${why && !done && why !== 'Ek course chal raha hai' ? `<small class="bad">🔒 ${why}</small>` : ''}`,
        done ? '<span class="tag good">✔ Certificate</span>' : btn('Join', 'course:' + c.id, 'gold sm', !!why || !g.canPay(c.fee)), done ? 'on' : '');
    }).join('');
    return h;
  }
  // 🏪 business
  bizHTML() {
    const g = this.g, s = g.s, N = this.bizN;
    let h = this.kid() + `<div class="row"><b>Profit: <span class="good">${fmt(g.totalBiz())}/mahina</span></b><span style="flex:1"></span><span class="seg">${[1, 10, 'max'].map(n => btn(n === 'max' ? 'MAX' : 'x' + n, 'bizn:' + n, N === n ? 'gold' : '')).join('')}</span></div>`;
    h += BUSINESSES.map((b, i) => {
      const lvl = s.biz[b.id] || 0, prevOwned = i === 0 || s.biz[BUSINESSES[i - 1].id];
      const n = N === 'max' ? Math.max(1, g.bizMaxAffordable(b.id)) : N, cost = g.bizCost(b.id, n);
      const nextM = BIZ_MILESTONES.find(m => m > lvl), prevM = [...BIZ_MILESTONES].reverse().find(m => m <= lvl) || 0;
      if (!prevOwned && !lvl) return this.card('🔒', b.name, `<small>Pehle ${BUSINESSES[i - 1].name} kharido</small>`, '', 'lock');
      const roi = Math.round(g.bizCost(b.id, 1) / b.profit / g.bizLevelMult(lvl + 1));
      return this.card(b.icon, `${b.name} ${lvl ? `<span class="tag">${lvl} branch</span>` : ''}`,
        `<small class="good">${lvl ? fmt(g.bizProfit(b.id)) + '/mahina' : 'Profit ' + fmt(b.profit) + '/mahina per branch'}</small><small class="muted">Paisa wapas: ~${roi} mahine</small>${nextM ? `<div class="prog"><i style="width:${(lvl - prevM) / (nextM - prevM) * 100}%"></i></div><small>${nextM} branches pe profit 2x</small>` : ''}`,
        btn((lvl ? '+ ' : 'Kholo ') + (n > 1 ? `x${n} ` : '') + fmt(cost), 'biz:' + b.id, 'gold', !g.canPay(cost) || !g.adult()), lvl ? 'on' : '');
    }).join('');
    return h;
  }
  // 🏠 homes
  homeHTML() {
    const g = this.g, s = g.s, home = g.home(), cur = s.rentId ? 'Kiraye pe' : home.id === 'footpath' ? 'Beghar' : 'Apna';
    let h = `<h4>🏠 Abhi: ${home.icon} ${home.name} <span class="tag">${cur}</span></h4>`;
    if (s.rentId) h += `<div class="row">${btn('📦 Kiraya ghar chhodo', 'stoprent', 'bad')}</div>`;
    const ri = g.rentIncome(); if (ri) h += `<p class="good">🏘️ Aapke khaali ghar kiraye pe chal rahe hain: +${fmt(ri)}/mahina</p>`;
    h += `<p class="muted">Jis ghar me aap nahi rehte, wo apne aap kiraye pe chala jata hai. Ghar har saal ~6% mehnga hota hai.</p>`;
    h += PROPERTIES.slice(1).map(p => {
      const own = s.homes.find(x => x.id === p.id), rent = s.rentId === p.id, live = home.id === p.id;
      const right = own ? `<span class="tag good">${live ? '🏠 Yahan rehte ho' : '🏘️ Kiraye pe diya'}</span>` + btn(this.armed === 'sellh' + p.id ? '⚠ Pakka?' : `Becho ${fmt(own.value * 0.97)}`, 'sellh:' + p.id, 'bad sm')
        : btn('Khareedo', 'buyh:' + p.id, 'gold sm', !g.canPay(p.price)) + (p.rent && !rent ? btn(`Kiraya ${fmt(p.rent)}`, 'renth:' + p.id, 'sm', !g.canPay(p.rent * 2)) : rent ? '<span class="tag">🔑 Kiraye pe</span>' : '');
      return this.card(p.icon, p.name, `<small>${p.desc} · 😊+${p.happy}</small><small class="gold">${own ? 'Value ' + fmt(own.value) : fmt(p.price)} · kiraya ${fmt(p.rent)}/mahina</small>`, right, own || rent ? 'on' : '');
    }).join('');
    return h;
  }
  // 🚗 vehicles
  carHTML() {
    const g = this.g, s = g.s;
    let h = g.hasCourse('license') ? '<p class="good">🪪 Driving License hai.</p>' : '<p class="bad">🪪 Cycle ke alawa sab ke liye Driving License chahiye (Padhai tab, 18+).</p>';
    h += `<p class="muted">Gaadi ki value har mahine ~1% girti hai. Petrol aur service ka kharcha har mahine.</p>`;
    h += VEHICLES.map(v => {
      const own = s.vehicles.find(x => x.id === v.id), why = g.vehBlock(v);
      return this.card(v.icon, v.name, `<small>⛽ ${fmt(v.cost)}/mahina · 😊+${v.happy}</small><small class="gold">${own ? 'Resale ' + fmt(own.value) : fmt(v.price)}</small>`,
        own ? '<span class="tag good">✔ Owned</span>' + btn(this.armed === 'sellv' + v.id ? '⚠ Pakka?' : 'Becho', 'sellv:' + v.id, 'bad sm') : btn('Khareedo', 'veh:' + v.id, 'gold', !!why || !g.canPay(v.price)), own ? 'on' : why ? 'lock' : '');
    }).join('');
    return h;
  }
  // 🛍️ shopping
  shopHTML() {
    const g = this.g, s = g.s, cats = { tool: '🧰 Kaam ka Saamaan', gadget: '📱 Gadgets', fashion: '👔 Fashion', luxury: '💎 Luxury' };
    return Object.entries(cats).map(([c, title]) => `<h4>${title}</h4>` + ITEMS.filter(i => i.cat === c).map(i => {
      const own = s.items.includes(i.id);
      return this.card(i.icon, i.name, `<small>${i.desc}${i.happy ? ` · 😊+${i.happy}` : ''}${i.looks ? ` · ✨+${i.looks}` : ''}</small><small class="gold">${fmt(i.price)}</small>`, own ? '<span class="tag good">✔ Owned</span>' : btn('Khareedo', 'item:' + i.id, 'gold', !g.canPay(i.price)), own ? 'on' : '');
    }).join('')).join('');
  }
  // ❤️ relationships (no parents — you are an orphan)
  loveHTML() {
    const g = this.g, s = g.s, p = s.partner, used = k => g.used(k);
    const meter = v => `<div class="meter"><i style="width:${v}%"></i></div>`;
    let h = `<h4>🏚️ Anathalay (jahan aap pale-bade)</h4>` + this.card('🏚️', 'Shanti Anathalay', `<small>Na maa, na baap — bas yahi ghar tha. Kul daan: <b class="gold">${fmt(s.donated)}</b></small>`, btn('Milne jao', 'orph', 'sm', used('orph')));
    h += `<div class="row">${g.donateAmounts().map(a => btn(`🙏 Daan ${fmt(a)}`, 'donate:' + a, 'gold', !g.canPay(a))).join('')}</div>`;
    h += `<h4>💞 Pyaar</h4>`;
    if (!g.adult()) h += this.kid();
    else if (!p) h += this.card('💘', 'Single', `<small>Match chance: ${Math.round(g.matchChance() * 100)}% (looks, ghar, khushi se badhta hai)</small>`, btn('📱 Partner dhundo', 'findp', 'gold', used('date-find')));
    else {
      h += this.card(p.status === 'married' ? '💑' : '💏', `${p.name} <span class="tag">${p.status === 'married' ? 'Patni' : 'Dating'}</span>`, `<small>Pyaar ${Math.round(p.rel)}% · ${Math.floor(p.months / 12)} saal ${p.months % 12} mahine saath</small>${meter(p.rel)}`, '', 'on');
      h += `<div class="row">${btn(`🌹 Date ${fmt(g.dateCost())}`, 'date', '', used('date') || !g.canPay(g.dateCost()))}${btn(`🎁 Gift ${fmt(g.giftCost())}`, 'giftp', '', used('gift') || !g.canPay(g.giftCost()))}
        ${p.status === 'dating' ? btn('💍 Propose (21+)', 'propose', 'gold', used('propose')) : btn('👶 Baby plan', 'baby', 'gold')}
        ${btn(this.armed === 'breakup' ? '⚠ Pakka?' : p.status === 'married' ? '⚖️ Talaaq' : '💔 Breakup', 'breakup', 'bad sm')}</div>`;
    }
    h += `<h4>👶 Bachche</h4>` + s.kids.map(k => this.card(k.girl ? '👧' : '👦', k.name + (k.adopted ? ' <span class="tag">🤲 God liya</span>' : ''), `<small>${Math.floor(k.months / 12)} saal ${k.months % 12} mahine${k.months >= 48 ? ' · school jaata hai' : ''}</small>`)).join('');
    const b = s.pending.find(x => x.kind === 'baby'); if (b) h += `<p>🤰 Baby ${b.in} mahine me aayega!</p>`;
    h += this.card('🤲', 'Anathalay se bachcha god lo', '<small>Ek anath ko wo ghar do jo aapko nahi mila. ₹50,000 · umar 25+ · kam se kam 1RK</small>', btn('God lo', 'adopt', 'gold', !g.canPay(50000)));
    h += `<h4>🐾 Pet</h4>` + (s.pet ? this.card('🐕', s.pet.name, '<small>Sabse wafadar dost · ₹2,500/mahina</small>', '', 'on') : this.card('🐕', 'Kutta adopt karo', '<small>₹20,000 + ₹2,500/mahina · 😊+5</small>', btn('Adopt', 'pet', 'gold', !g.canPay(20000))));
    return h;
  }
  // 🍛 food
  foodHTML() {
    const g = this.g, s = g.s;
    return `<h4>🍛 Khana Plan (har mahine)</h4><p class="muted">Sasta khana se health girti hai. Achha khana = lambi umar.</p>` +
      FOOD.map(f => this.card(f.icon, f.name, `<small>${f.desc}</small><small>${fmt(f.cost)}/mahina · ❤️${f.health >= 0 ? '+' : ''}${f.health} · 😊${f.happy >= 0 ? '+' : ''}${f.happy}</small>`, s.food === f.id ? '<span class="tag good">✔ Chal raha</span>' : btn('Chuno', 'food:' + f.id, 'sm'), s.food === f.id ? 'on' : '')).join('') +
      `<h4>😋 Kuch special <small class="muted">(mahine me ek)</small></h4>` + TREATS.map(t => this.card(t.icon, t.name, `<small>😊+${t.happy}</small><small class="gold">${fmt(t.cost)}</small>`, btn('Khao', 'treat:' + t.id, 'gold sm', g.used('treat') || !g.canPay(t.cost)))).join('');
  }
  // 🏋️ fitness
  gymHTML() {
    const g = this.g, s = g.s, st = s.stats;
    let h = `<p>❤️ Health <b>${Math.round(st.health)}</b> · ✨ Looks <b>${Math.round(st.looks)}</b></p><p class="muted">Health 25 se kam = salary -20%. Health 0 = maut!</p>`;
    h += `<h4>🏋️ Gym Membership</h4>` + GYMS.map(m => this.card(m.icon, m.name, m.cost ? `<small>${fmt(m.cost)}/mahina · ❤️+${m.health}/mahina · ✨+${m.looks}${m.happy ? ` · 😊+${m.happy}` : ''}</small>` : '<small>Bina gym ke</small>',
      s.gym === m.id ? '<span class="tag good">✔ Active</span>' : btn('Chuno', 'gym:' + m.id, 'sm'), s.gym === m.id ? 'on' : '')).join('');
    h += `<h4>💪 Is mahine</h4><div class="row">${btn('💪 Workout', 'workout', 'gold', g.used('workout') || s.gym === 'none')}${btn('🧘 Yoga (free)', 'yoga', '', g.used('yoga'))}${btn(`🩺 Doctor ${fmt(g.doctorCost())}`, 'doc', '', g.used('doc'))}</div>`;
    h += `<h4>🥇 Competitions <small class="muted">(mahine me ek · jeete: ${s.wins})</small></h4>` + CONTESTS.map(c => this.card(c.icon, c.name, `<small>${c.desc} ${c.stat === 'health' ? '❤️' : '✨'} ${c.min}+ chahiye</small><small class="gold">Fees ${fmt(c.fee)} · Inaam ${fmt(c.prize)}</small>`, btn('Hissa lo', 'contest:' + c.id, 'gold sm', g.used('contest') || st[c.stat] < c.min || !g.canPay(c.fee)), st[c.stat] < c.min ? 'lock' : '')).join('');
    return h;
  }
  // ✈️ travel
  travelHTML() {
    const g = this.g, s = g.s;
    return `<h4>✈️ Ghoomne chalo <small class="muted">(mahine me ek baar${s.partner || s.kids.length ? ', parivaar ke saath' : ''})</small></h4>` + VACATIONS.map(v => { const c = g.vacCost(v); return this.card(v.icon, v.name, `<small>😊+${v.happy}${v.abroad ? ' · 🌍 Videsh (18+)' : ''}</small><small class="gold">${fmt(c)}</small>`, btn('Chalo', 'vac:' + v.id, 'gold sm', g.used('vac') || !g.canPay(c) || (v.abroad && !g.adult()))); }).join('');
  }
  // ▶️ YouTube
  ytHTML() {
    const g = this.g, s = g.s, y = s.yt;
    if (!y) return `<h4>▶️ YouTube Channel</h4><p>Apni kahani duniya ko sunao — "anath se ameer" tak ka safar! Subscribers badhao, har mahine kamai karo.</p>` + (s.items.includes('phone') ? btn('▶️ Channel shuru karo', 'ytstart', 'gold') : '<p class="bad">📱 Pehle Smartphone khareedo (Shopping tab).</p>');
    const next = y.subs < 1e5 ? ['▶️ Silver', 1e5] : y.subs < 1e6 ? ['🏅 Gold', 1e6] : y.subs < 1e7 ? ['💎 Diamond', 1e7] : null;
    let h = this.card('▶️', `${s.name} Vlogs`, `<small><b>${fmtN(y.subs)}</b> subscribers · ${y.videos} videos</small><small class="good">Kamai ~${fmt(g.ytIncome())}/mahina</small>${next ? `<div class="prog"><i style="width:${Math.min(100, y.subs / next[1] * 100)}%"></i></div><small>${next[0]} Play Button: ${fmtN(next[1])}</small>` : ''}`, '', 'on');
    h += `<p class="muted">Har mahine video daalo, warna subscribers ghatne lagte hain. Looks, dimaag aur khushi se video achhi banti hai. 6% chance viral!</p><h4>🎬 Is mahine ki video</h4>`;
    h += VIDEO.map(v => this.card(v.icon, v.name, `<small>${v.item && !s.items.includes(v.item) ? '<span class="bad">📷 DSLR chahiye</span>' : 'Quality x' + v.base / 150}</small><small class="gold">${v.cost ? fmt(v.cost) : 'Free'}</small>`, btn('Upload', 'video:' + v.id, 'gold sm', g.used('video') || !g.canPay(v.cost) || (v.item && !s.items.includes(v.item))))).join('');
    return h;
  }
  // 🎰 casino
  casinoHTML() {
    const g = this.g, s = g.s; if (!g.adult()) return '<h4>🎰 Casino</h4>' + this.kid();
    const bets = this.bets(), b = this.bet(), r = this.lastSpin;
    let h = `<h4>💵 Daav (bet)</h4><div class="row">${bets.map(x => btn(fmt(x), 'betamt:' + x, x === b ? 'gold sm' : 'sm')).join('')}</div>`;
    if (this.lastGame) h += `<p>${this.lastGame}</p>`;
    h += `<h4>🎰 Slot Machine</h4><div class="slots"><div class="reels ${this.spinning ? 'spin' : ''}">${(r?.reels || ['🍒', '💎', '7️⃣']).map(x => `<span>${x}</span>`).join('')}</div>
      <p>${r ? (r.win ? `<b class="gold">${r.jackpot ? '💥 JACKPOT! ' : ''}JEETE ${fmt(r.win)}</b>` : '<span class="muted">Is baar nahi…</span>') : '3 same = jeet! 7️⃣7️⃣7️⃣ = 150x'}</p></div>
      <div class="row">${btn('🎰 Spin ' + fmt(b), 'spin', 'gold', this.spinning)}</div>
      <h4>🎡 Roulette</h4><div class="row">${btn('🔴 Laal (2x)', 'roul:R')}${btn('⚫ Kaala (2x)', 'roul:B')}${btn('🟢 Zero (14x)', 'roul:G')}</div>
      <h4>🪙 Sikka</h4><div class="row">${btn('Heads (2x)', 'flip:H')}${btn('Tails (2x)', 'flip:T')}</div>
      <h4>🏇 Ghoda Race</h4><div class="row">${HORSES.map((x, i) => btn(`${x.name} ${x.odds}x`, 'horse:' + i, 'sm')).join('')}</div>
      <h4>🎟️ Lottery</h4><div class="row">${btn('Ticket ₹100 (inaam ₹2 Cr)', 'lotto')}</div>
      <p class="muted">Jeeta: ${fmt(s.casinoWon)} · Haara: ${fmt(s.casinoLost)}. Casino hamesha jeet-ta hai — sambhal ke! 😉</p>`;
    return h;
  }
  stmt(title, m) {
    const rows = (o, cls) => Object.entries(o).map(([k, v]) => `<tr><td>${k}</td><td class="${cls}">${fmt(v)}</td></tr>`).join('');
    return `<h4>${title}</h4><table class="stmt kv">${rows(m.inc, 'good')}${rows(m.exp, 'bad')}<tr class="tot"><td>Bachat</td><td class="${m.net >= 0 ? 'good' : 'bad'}">${pm(m.net)}</td></tr></table>`;
  }
  // 🏦 bank, FD, loan, insurance
  bankHTML() {
    const g = this.g, s = g.s, amts = [1000, 100000, 10000000];
    let h = this.wallet() + this.stmt('📊 Is mahine ka hisaab (andaaza)', g.monthly());
    if (s.last) h += `<p class="muted">Pichhla mahina: kamai ${fmt(s.last.I)}, kharcha ${fmt(s.last.E)}, bachat <b class="${s.last.net >= 0 ? 'good' : 'bad'}">${pm(s.last.net)}</b></p>`;
    h += `<h4>🏦 Savings <small class="muted">(6.5% saalana byaaj)</small></h4>
      <div class="row">${amts.filter(a => a <= s.cash).map(a => btn('Jama ' + fmt(a), 'dep:' + a)).join('')}${btn('Sab jama', 'dep:all', 'gold', s.cash < 1)}</div>
      <div class="row">${amts.filter(a => a <= s.bank).map(a => btn('Nikalo ' + fmt(a), 'wd:' + a)).join('')}${btn('Sab nikalo', 'wd:all', '', s.bank < 1)}</div>
      <h4>🔒 Fixed Deposit <small class="muted">(12 mahine lock · 7.5%)</small></h4>
      ${s.fd.map((f, i) => this.card('🔒', fmt(f.amt), `<small>${f.left} mahine baaki · milega ${fmt(f.amt * 1.075)}</small>`, btn(this.armed === 'fdbreak' + i ? '⚠ Pakka?' : 'Todo', 'fdbreak:' + i, 'bad sm'))).join('')}
      <div class="row">${[10000, 100000, 1000000, 10000000, 100000000].filter(a => a <= s.cash + s.bank).slice(-3).map(a => btn('FD ' + fmt(a), 'fd:' + a, 'gold')).join('') || '<span class="muted">FD ke liye kam se kam ₹10,000 chahiye.</span>'}</div>
      <h4>🛡️ Insurance</h4>${this.kid()}
      ${this.card('🏥', 'Health Insurance', `<small>Bimaari aur doctor ka 90% kharcha cover · ${fmt(g.healthPremium())}/mahina</small>`, btn(s.ins.health ? '✔ Chalu (band karo)' : 'Lo', 'ins:health', s.ins.health ? 'sm' : 'gold sm', !g.adult()), s.ins.health ? 'on' : '')}
      ${this.card('🚗', 'Gaadi Insurance', `<small>Accident ka 90% cover · ${g.carPremium() ? fmt(g.carPremium()) + '/mahina' : 'gaadi nahi hai'}</small>`, btn(s.ins.car ? '✔ Chalu (band karo)' : 'Lo', 'ins:car', s.ins.car ? 'sm' : 'gold sm', !g.adult() || !g.carPremium()), s.ins.car ? 'on' : '')}
      <h4>📉 Loan <small class="muted">(12% saalana · limit ${fmt(g.loanLimit())})</small></h4>
      <div class="row">${[10000, 500000, 5000000, 100000000].filter(a => a <= g.loanLimit()).map(a => btn('Loan ' + fmt(a), 'loan:' + a, 'bad')).join('')}${s.loan ? btn('Loan chukao', 'repay:all', 'good') : ''}</div>`;
    return h;
  }
  // 📈 share market
  stocksHTML() {
    const g = this.g, s = g.s;
    let h = `<h4>📈 Share Bazaar, Sona & Crypto</h4>${this.kid()}`;
    if (!s.items.includes('phone')) return h + `<p class="bad">📵 Trading ke liye Smartphone chahiye (Shopping tab).</p>`;
    h += `<table class="stocks">${STOCKS.map(st => { const P = s.prices[st.sym], ch = (P.p / P.open - 1) * 100, hd = s.stocks[st.sym]; return `<tr class="${this.selSym === st.sym ? 'sel' : ''}" data-a="ssel:${st.sym}"><td><b>${st.sym}</b> <small class="muted">${st.name}</small></td><td>₹${P.p < 100 ? P.p.toFixed(2) : Math.round(P.p).toLocaleString('en-IN')} <small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'}${Math.abs(ch).toFixed(1)}%</small></td><td>${hd ? hd.qty : '-'}</td></tr>`; }).join('')}</table>`;
    const P = s.prices[this.selSym], hd = s.stocks[this.selSym];
    h += `<canvas id="chart" width="600" height="140"></canvas>
      <div class="row"><b>${this.selSym}</b>${[1, 10, 100].map(q => btn('Buy ' + q, `sbuy:${this.selSym}:${q}`, 'good', !g.canPay(q * P.p) || !g.adult())).join('')}${btn('Max', `sbuy:${this.selSym}:max`, 'good', !g.adult())}</div>
      <div class="row">${[1, 10, 100].map(q => btn('Sell ' + q, `ssell:${this.selSym}:${q}`, 'bad', !hd || hd.qty < q)).join('')}${btn('Sab becho', `ssell:${this.selSym}:max`, 'bad', !hd)}</div>
      ${hd ? `<p>Aapke ${hd.qty} units · P/L <b class="${P.p >= hd.avg ? 'good' : 'bad'}">${fmt((P.p - hd.avg) * hd.qty)}</b></p>` : ''}
      <p class="muted">Kul trading profit: ${fmt(s.stockProfit)}</p>
      ${s.news.length ? '<h4>📰 Khabar</h4>' + s.news.slice(0, 4).map(n => `<p><small class="muted">${n.when}</small> <b class="${n.up ? 'good' : 'bad'}">${n.sym}</b> ${n.msg}</p>`).join('') : ''}`;
    return h;
  }
  drawChart() {
    const c = $('#chart'); if (!c) return;
    const ctx = c.getContext('2d'), H = this.g.s.prices[this.selSym].hist, W = c.width, Hh = c.height;
    const mn = Math.min(...H), mx = Math.max(...H), r = mx - mn || 1, up = H[H.length - 1] >= H[0];
    ctx.clearRect(0, 0, W, Hh); ctx.beginPath();
    H.forEach((v, i) => { const x = i / (H.length - 1) * W, y = Hh - 8 - (v - mn) / r * (Hh - 16); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = up ? '#3ddc84' : '#ff5c6c'; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineTo(W, Hh); ctx.lineTo(0, Hh); ctx.fillStyle = up ? 'rgba(61,220,132,.15)' : 'rgba(255,92,108,.15)'; ctx.fill();
  }
  // 👤 profile
  meHTML() {
    const g = this.g, s = g.s, r = RANKS[g.rank()], next = RANKS[g.rank() + 1], nw = g.netWorth(), st = s.stats;
    return this.card(`<span style="font-size:40px">${r.icon}</span>`, `<span style="font-size:20px">${s.name}</span>`, `<small class="gold">${r.name} · Net worth ${fmt(nw)}</small>${next ? `<small>Agla: ${next.icon} ${next.name} — ${fmt(next.min)}</small>` : ''}<div class="prog"><i style="width:${Math.min(100, Math.log10(Math.max(1, nw)) / 9 * 100)}%"></i></div>`, '', 'on') +
      `<table class="kv"><tr><td>🎂 Umar</td><td>${g.ageText()}</td></tr><tr><td>🏚️ Pehchaan</td><td>Anath — Shanti Anathalay</td></tr><tr><td>🧬 Peedhi</td><td>${s.gen}</td></tr>
      <tr><td>❤️😊🧠✨</td><td>${Math.round(st.health)} · ${Math.round(st.happy)} · ${Math.round(st.smarts)} · ${Math.round(st.looks)}</td></tr><tr><td>🎯 Target</td><td>${fmt(GOAL)} (Arabpati)</td></tr><tr><td>💰 Kul kamai</td><td>${fmt(s.earned)}</td></tr>
      <tr><td>🎓 Padhai</td><td>${EDUCATION[s.edu].name}</td></tr><tr><td>🙏 Daan</td><td>${fmt(s.donated)}</td></tr></table>
      <h4>🏆 Achievements ${s.ach.length}/${ACHIEVEMENTS.length}</h4><div class="achs">${ACHIEVEMENTS.map(a => `<div class="achc ${s.ach.includes(a.id) ? 'on' : ''}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small></div>`).join('')}</div>
      <h4>⚙️ Settings</h4>
      <div class="row">${['low', 'medium', 'high', 'ultra'].map(q => btn(q.toUpperCase(), 'q:' + q, s.settings.quality === q ? 'gold' : '')).join('')}</div>
      <div class="row">${btn('Sound: ' + (s.settings.sound ? 'ON' : 'OFF'), 'sfx')}${btn('Music: ' + (s.settings.music ? 'ON' : 'OFF'), 'music')}${btn('💾 Save', 'save')}</div>
      <div class="row">${this.armed === 'reset' ? btn('⚠ Haan, sab delete karo', 'reset2', 'bad') : btn('🗑️ Naya game shuru karo', 'reset', 'bad')}</div>
      <p class="muted">${TIPS[s.months % TIPS.length]}</p>`;
  }

  // ── HUD ──
  update(dt) {
    const g = this.g, s = g.s;
    $('#mbar i').style.width = g.monthFrac * 100 + '%';
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.25;
      $('#h-cash').textContent = fmt(s.cash + s.bank);
      const net = g.monthly().net, ps = $('#h-ps'); ps.textContent = pm(net) + '/mahina'; ps.style.color = net >= 0 ? '' : 'var(--bad)';
      const r = RANKS[g.rank()]; $('#h-rank').textContent = `${r.icon} ${r.name}`;
      $('#h-age').textContent = `🎂 ${g.age} saal`; $('#h-month').textContent = g.monthName;
      for (const k of ['health', 'happy', 'smarts', 'looks']) { const el = $('#n-' + k); el.querySelector('i').style.width = s.stats[k] + '%'; el.classList.toggle('low', (k === 'health' || k === 'happy') && s.stats[k] < 20); }
      document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.sp === s.speed));
      document.querySelector('[data-tab=love]').classList.toggle('dot', !!(s.partner && s.partner.rel < 25));
      document.querySelector('[data-tab=gym]').classList.toggle('dot', s.stats.health < 25);
      document.querySelector('[data-tab=yt]').classList.toggle('dot', !!(s.yt && !g.used('video')));
    }
    this.renderT -= dt; if (this.renderT <= 0) { this.renderT = 1; this.render(); }
  }
}
