// ───────────────────────────────────────────────────────────
//  UI: HUD, bottom-sheet tabs, events, toasts
// ───────────────────────────────────────────────────────────
import { RANKS, JOBS, EDUCATION, VEHICLES, PROPERTIES, BUSINESSES, BIZ_MILESTONES, ITEMS, FOOD, STOCKS, ACHIEVEMENTS, GOAL, TIPS } from './data.js';
import { fmt } from './game.js';

const $ = s => document.querySelector(s);
const btn = (label, a, cls = '', dis = false) => `<button class="btn ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}>${label}</button>`;

export class UI {
  constructor(game) {
    this.g = game; this.tab = 'work'; this.bizN = 1; this.selSym = 'CHAI'; this.renderT = 0; this.hudT = 0; this.down = false;
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      e.preventDefault(); this.act(...b.dataset.a.split(':'));
    });
    $('#content').addEventListener('pointerdown', () => (this.down = true));
    addEventListener('pointerup', () => setTimeout(() => (this.down = false), 50));
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { this.tab = b.dataset.tab; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); $('#content').scrollTop = 0; this.g.audio.play('click'); this.render(); });
    $('#gift').onclick = () => this.g.claimGift();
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
  pop(x, y, text) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = text; d.style.left = x + 'px'; d.style.top = (y - 20) + 'px'; d.style.transform = 'translate(-50%,0)'; document.body.appendChild(d); setTimeout(() => d.remove(), 900); }
  confetti() {
    const cols = ['#ffd700', '#ff4d6d', '#4cc9f0', '#80ffdb', '#c77dff'];
    for (let k = 0; k < 36; k++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[k % 5]; d.style.animationDelay = Math.random() * 0.5 + 's'; d.style.animationDuration = 1.8 + Math.random() * 1.5 + 's'; document.body.appendChild(d); setTimeout(() => d.remove(), 3800); }
  }
  modal(title, html, choices) {
    $('#modal-title').innerHTML = title;
    $('#modal-body').innerHTML = html + `<div class="choices">${choices.map((c, i) => `<button class="btn ${i ? '' : 'gold'}" data-mc="${i}">${c[0]}</button>`).join('')}</div>`;
    $('#modal').classList.remove('hidden');
    $('#modal-body').querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { $('#modal').classList.add('hidden'); this.g.audio.play('click'); choices[+b.dataset.mc][1]?.(); this.render(); });
  }
  showEvent(e) {
    this.g.audio.play('bell');
    this.modal(e.t, `<p>${e.d}</p>`, e.c.map(([label, fn]) => [label, () => { const r = fn(); if (r) this.toast(r, 'gold', 5000); else if (r === undefined) this.toast('❌ Itne paise nahi the.', 'bad'); }]));
  }
  showWin() {
    const g = this.g;
    this.modal('👑 AAP ARABPATI BAN GAYE!', `<p class="center" style="font-size:70px;margin:0">👑</p><p>Footpath pe ₹20 se shuru karke aaj net worth <b class="gold">${fmt(g.netWorth())}</b> — sirf <b>${g.day}</b> din me!</p><p class="muted">Ab ₹1,000 Crore ka target: Kharabpati Legend!</p>`, [['Khelte raho 🚀']]);
    this.confetti(); setTimeout(() => this.confetti(), 700);
  }

  // ── actions ──
  act(a, x, y) {
    const g = this.g, s = g.s; g.audio.play('click');
    switch (a) {
      case 'job': g.takeJob(x); break;
      case 'hustle': g.buyHustle(); break;
      case 'enroll': g.enroll(); break;
      case 'bizn': this.bizN = x === 'max' ? 'max' : +x; break;
      case 'biz': g.buyBiz(x, this.bizN); break;
      case 'veh': g.buyVehicle(x); break;
      case 'prop': g.buyProperty(x); break;
      case 'item': g.buyItem(x); break;
      case 'eat': g.eat(x); break;
      case 'sleep': g.sleep(); break;
      case 'dep': g.deposit(x === 'all' ? 'all' : +x); break;
      case 'wd': g.withdraw(x === 'all' ? 'all' : +x); break;
      case 'loan': g.takeLoan(+x); break;
      case 'repay': g.repay(x === 'all' ? 'all' : +x); break;
      case 'ssel': this.selSym = x; break;
      case 'sbuy': g.buyStock(x, y === 'max' ? 'max' : +y); break;
      case 'ssell': g.sellStock(x, y === 'max' ? 'max' : +y); break;
      case 'spin': { const r = g.spin(+x); if (!r) break; this.spinning = true; g.audio.play('spin'); this.render(true); setTimeout(() => { this.spinning = false; this.lastSpin = r; g.audio.play(r.jackpot ? 'jackpot' : r.win ? 'cash' : 'error'); if (r.jackpot) this.confetti(); this.render(true); }, 900); return; }
      case 'flip': { const r = g.coinFlip(+x, y); if (r) { this.lastFlip = r; g.audio.play(r.win ? 'cash' : 'error'); } break; }
      case 'q': s.settings.quality = x; this.onQuality?.(x); break;
      case 'sfx': s.settings.sound = !s.settings.sound; g.audio.setSfx(s.settings.sound); break;
      case 'music': s.settings.music = !s.settings.music; g.audio.setMusic(s.settings.music); break;
      case 'save': g.save(); this.toast('💾 Game save ho gaya!', 'good'); break;
      case 'reset': this.resetArmed = true; break;
      case 'reset2': g.noSave = true; g.constructor.wipe(); location.reload(); return;
    }
    this.render(true);
  }

  // ── tab content ──
  render(force) {
    if (!force && (this.down || this.spinning)) return;
    const c = $('#content'), st = c.scrollTop;
    c.innerHTML = this[this.tab + 'HTML']();
    c.scrollTop = st;
    if (this.tab === 'money') this.drawChart();
  }
  wallet() { const s = this.g.s; return `<div class="wallet"><span>💵 <b>${fmt(s.cash)}</b></span><span>🏦 <b>${fmt(s.bank)}</b></span>${s.loan ? `<span>📉 <b class="bad">${fmt(s.loan)}</b></span>` : ''}</div>`; }

  workHTML() {
    const g = this.g, s = g.s, j = g.job(), hc = g.hustleCost();
    let h = `<h4>Abhi ka kaam</h4><div class="card on"><div class="ci">${j.icon}</div><div class="cb"><b>${j.name}</b><small class="good">${fmt(j.pay * g.mult())}/sec · Tap = ${fmt(g.tapValue())}</small></div></div>`;
    h += `<div class="card"><div class="ci">💪</div><div class="cb"><b>Hustle Level ${s.hustle}</b><small>Har tap +30% zyada paisa</small></div><div class="cr">${btn(fmt(hc), 'hustle', 'gold', !g.canPay(hc))}</div></div>`;
    const next = EDUCATION[s.edu + 1];
    h += `<h4>🎓 Padhai — ${EDUCATION[s.edu].name}</h4>`;
    if (s.study) { const e = EDUCATION[s.study.id]; h += `<div class="card"><div class="ci">📖</div><div class="cb"><b>${e.name} chal rahi hai</b><small>${Math.ceil(s.study.left)} sec baaki</small><div class="prog"><i style="width:${(1 - s.study.left / e.time) * 100}%"></i></div></div></div>`; }
    else if (next) h += `<div class="card"><div class="ci">🎓</div><div class="cb"><b>${next.name}</b><small>Fees ${fmt(next.fee)} · ${next.time} sec</small></div><div class="cr">${btn('Admission', 'enroll', 'gold', !g.canPay(next.fee))}</div></div>`;
    else h += `<p class="good">🎉 Poori padhai ho gayi!</p>`;
    h += `<h4>Naukriyan</h4>` + JOBS.map(x => {
      const why = g.jobBlock(x), cur = s.job === x.id;
      return `<div class="card ${cur ? 'on' : why ? 'lock' : ''}"><div class="ci">${x.icon}</div><div class="cb"><b>${x.name}</b><small class="gold">${fmt(x.pay)}/sec</small>${why ? `<small class="bad">🔒 ${why}</small>` : ''}</div><div class="cr">${cur ? '<span class="tag good">Current</span>' : btn('Join', 'job:' + x.id, 'gold', !!why || JOBS.indexOf(x) < JOBS.findIndex(q => q.id === s.job) && false)}</div></div>`;
    }).join('');
    return h;
  }
  bizHTML() {
    const g = this.g, s = g.s, N = this.bizN;
    let h = `<div class="row"><b>Passive: <span class="good">${fmt(g.totalBiz() * g.mult())}/sec</span></b><span style="flex:1"></span><span class="seg">${[1, 10, 'max'].map(n => btn(n === 'max' ? 'MAX' : 'x' + n, 'bizn:' + n, N === n ? 'gold' : '')).join('')}</span></div>`;
    h += BUSINESSES.map((b, i) => {
      const lvl = s.biz[b.id] || 0, prevOwned = i === 0 || s.biz[BUSINESSES[i - 1].id];
      const n = N === 'max' ? Math.max(1, g.bizMaxAffordable(b.id)) : N, cost = g.bizCost(b.id, n);
      const nextM = BIZ_MILESTONES.find(m => m > lvl), prevM = [...BIZ_MILESTONES].reverse().find(m => m <= lvl) || 0;
      if (!prevOwned && !lvl) return `<div class="card lock"><div class="ci">🔒</div><div class="cb"><b>${b.name}</b><small>Pehle ${BUSINESSES[i - 1].name} kharido</small></div></div>`;
      return `<div class="card ${lvl ? 'on' : ''}"><div class="ci">${b.icon}</div><div class="cb"><b>${b.name}</b> ${lvl ? `<span class="tag">Lv ${lvl}</span>` : ''}<small class="good">${lvl ? fmt(g.bizIncome(b.id) * g.mult()) + '/sec' : 'Kamai ' + fmt(b.income) + '/sec per level'}</small>${nextM ? `<div class="prog"><i style="width:${(lvl - prevM) / (nextM - prevM) * 100}%"></i></div><small>Lv ${nextM} pe 2x kamai</small>` : ''}</div>
        <div class="cr">${btn((lvl ? '⬆ ' : 'Buy ') + (n > 1 ? `x${n} ` : '') + fmt(cost), 'biz:' + b.id, 'gold', !g.canPay(cost))}</div></div>`;
    }).join('');
    return h;
  }
  assetsHTML() {
    const g = this.g, s = g.s, home = g.home();
    const card = (x, owned, a, extra) => `<div class="card ${owned ? 'on' : ''}"><div class="ci">${x.icon}</div><div class="cb"><b>${x.name}</b><small>${extra}</small><small class="gold">${fmt(x.price)}</small></div><div class="cr">${owned ? '<span class="tag good">✔ Owned</span>' : btn('Buy', a + ':' + x.id, 'gold', !g.canPay(x.price))}</div></div>`;
    let h = `<h4>🏠 Ghar — abhi: ${home.icon} ${home.name}</h4>`;
    h += PROPERTIES.slice(1).map(p => card(p, s.homes.includes(p.id), 'prop', `${p.desc} · +${Math.round(p.mult * 100)}% kamai`)).join('');
    h += `<h4>🚗 Gaadiyan</h4>` + VEHICLES.map(v => card(v, s.vehicles.includes(v.id), 'veh', `+${Math.round(v.mult * 100)}% saari kamai pe`)).join('');
    h += `<h4>🛍️ Shopping</h4>` + ITEMS.map(i => card(i, s.items.includes(i.id), 'item', i.desc + (i.tap ? ` · tap +${Math.round(i.tap * 100)}%` : ''))).join('');
    return h;
  }
  lifeHTML() {
    const g = this.g, s = g.s, n = s.needs;
    let h = `<h4>Haal-chaal</h4><p>🍔 Bhookh <b>${Math.round(n.hunger)}%</b> · ⚡ Energy <b>${Math.round(n.energy)}%</b> · 😊 Khushi <b>${Math.round(n.happy)}%</b></p>
      <p class="muted">Khushi se kamai ${Math.round((0.75 + n.happy / 200) * 100)}% hoti hai. Bhookh 15% se kam = kamai aadhi!</p>
      <div class="row">${btn(s.sleep > 0 ? '😴 So rahe ho…' : '😴 So jao (energy full)', 'sleep', 'gold', s.sleep > 0)}</div>`;
    h += `<h4>🍛 Khana</h4>` + FOOD.map(f => `<div class="card"><div class="ci">${f.icon}</div><div class="cb"><b>${f.name}</b><small>🍔+${f.hunger} ⚡+${f.energy} 😊+${f.happy}</small></div><div class="cr">${btn(fmt(f.price), 'eat:' + f.id, 'gold', !g.canPay(f.price))}</div></div>`).join('');
    const bets = [10, 100, 1000, 10000, 100000, 1000000, 10000000].filter(b => b <= Math.max(10, s.cash + s.bank)).slice(-4);
    const r = this.lastSpin;
    h += `<h4>🎰 Casino</h4><div class="slots"><div class="reels ${this.spinning ? 'spin' : ''}">${(r?.reels || ['🍒', '💎', '7️⃣']).map(x => `<span>${x}</span>`).join('')}</div>
      <p>${r ? (r.win ? `<b class="gold">${r.jackpot ? '💥 JACKPOT! ' : ''}JEETE ${fmt(r.win)}</b>` : '<span class="muted">Is baar nahi…</span>') : '3 same = jeet! 7️⃣7️⃣7️⃣ = 150x'}</p></div>
      <div class="row">${bets.map(b => btn('Spin ' + fmt(b), 'spin:' + b, 'gold', this.spinning)).join('')}</div>
      <div class="row">${bets.slice(0, 2).map(b => btn('🪙 Heads ' + fmt(b), `flip:${b}:H`) + btn('Tails ' + fmt(b), `flip:${b}:T`)).join('')}</div>
      ${this.lastFlip ? `<p>Sikka: <b>${this.lastFlip.res === 'H' ? 'HEADS' : 'TAILS'}</b> — ${this.lastFlip.win ? `<b class="good">+${fmt(this.lastFlip.win)}</b>` : '<span class="bad">haar gaye</span>'}</p>` : ''}`;
    return h;
  }
  moneyHTML() {
    const g = this.g, s = g.s, amts = [1000, 100000, 10000000];
    let h = this.wallet() + `<h4>🏦 Bank <small class="muted">(1% roz byaaj, jebkatre se safe)</small></h4>
      <div class="row">${amts.filter(a => a <= s.cash).map(a => btn('Jama ' + fmt(a), 'dep:' + a)).join('')}${btn('Sab jama', 'dep:all', 'gold', s.cash < 1)}</div>
      <div class="row">${amts.filter(a => a <= s.bank).map(a => btn('Nikalo ' + fmt(a), 'wd:' + a)).join('')}${btn('Sab nikalo', 'wd:all', '', s.bank < 1)}</div>
      <div class="row">${[10000, 1000000, 100000000].filter(a => a <= g.loanLimit()).map(a => btn('Loan ' + fmt(a), 'loan:' + a, 'bad')).join('')}${s.loan ? btn('Loan chukao', 'repay:all', 'good') : ''}</div>`;
    h += `<h4>📈 Share Bazaar</h4>`;
    if (!s.items.includes('phone')) return h + `<p class="bad">📵 Stocks ke liye Smartphone chahiye (Assets → Shopping).</p>`;
    h += `<table class="stocks">${STOCKS.map(st => { const P = s.prices[st.sym], ch = (P.p / P.open - 1) * 100, hd = s.stocks[st.sym]; return `<tr class="${this.selSym === st.sym ? 'sel' : ''}" data-a="ssel:${st.sym}"><td><b>${st.sym}</b> <small class="muted">${st.name}</small></td><td>₹${P.p < 100 ? P.p.toFixed(2) : Math.round(P.p).toLocaleString('en-IN')} <small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'}${Math.abs(ch).toFixed(1)}%</small></td><td>${hd ? hd.qty : '-'}</td></tr>`; }).join('')}</table>`;
    const P = s.prices[this.selSym], hd = s.stocks[this.selSym];
    h += `<canvas id="chart" width="600" height="140"></canvas>
      <div class="row"><b>${this.selSym}</b>${[1, 10, 100].map(q => btn('Buy ' + q, `sbuy:${this.selSym}:${q}`, 'good', !g.canPay(q * P.p))).join('')}${btn('Max', `sbuy:${this.selSym}:max`, 'good')}</div>
      <div class="row">${[1, 10, 100].map(q => btn('Sell ' + q, `ssell:${this.selSym}:${q}`, 'bad', !hd || hd.qty < q)).join('')}${btn('Sab becho', `ssell:${this.selSym}:max`, 'bad', !hd)}</div>
      ${hd ? `<p>Aapke ${hd.qty} share · P/L <b class="${P.p >= hd.avg ? 'good' : 'bad'}">${fmt((P.p - hd.avg) * hd.qty)}</b></p>` : ''}
      ${s.news.length ? '<h4>📰 Khabar</h4>' + s.news.slice(0, 4).map(n => `<p><small class="muted">Din ${n.day}</small> ${n.msg} <b class="${n.up ? 'good' : 'bad'}">${n.sym}</b></p>`).join('') : ''}`;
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
  meHTML() {
    const g = this.g, s = g.s, r = RANKS[g.rank()], next = RANKS[g.rank() + 1], nw = g.netWorth();
    return `<div class="card on"><div class="ci" style="font-size:44px">${r.icon}</div><div class="cb"><b style="font-size:20px">${r.name}</b><small class="gold">Net worth ${fmt(nw)}</small>${next ? `<small>Agla: ${next.icon} ${next.name} — ${fmt(next.min)}</small>` : ''}<div class="prog"><i style="width:${Math.min(100, Math.log10(Math.max(1, nw)) / 9 * 100)}%"></i></div></div></div>
      <table class="kv"><tr><td>🎯 Target</td><td>${fmt(GOAL)} (Arabpati)</td></tr><tr><td>💰 Kul kamai</td><td>${fmt(s.earned)}</td></tr><tr><td>👆 Taps</td><td>${s.taps.toLocaleString('en-IN')}</td></tr>
      <tr><td>🎓 Padhai</td><td>${EDUCATION[s.edu].name}</td></tr><tr><td>📅 Din</td><td>${g.day}</td></tr><tr><td>🎰 Casino</td><td>+${fmt(s.casinoWon)} / -${fmt(s.casinoLost)}</td></tr></table>
      <h4>🏆 Achievements ${s.ach.length}/${ACHIEVEMENTS.length}</h4><div class="achs">${ACHIEVEMENTS.map(a => `<div class="achc ${s.ach.includes(a.id) ? 'on' : ''}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small></div>`).join('')}</div>
      <h4>⚙️ Settings</h4>
      <div class="row">${['low', 'medium', 'high', 'ultra'].map(q => btn(q.toUpperCase(), 'q:' + q, s.settings.quality === q ? 'gold' : '')).join('')}</div>
      <div class="row">${btn('Sound: ' + (s.settings.sound ? 'ON' : 'OFF'), 'sfx')}${btn('Music: ' + (s.settings.music ? 'ON' : 'OFF'), 'music')}${btn('💾 Save', 'save')}</div>
      <div class="row">${this.resetArmed ? btn('⚠ Haan, sab delete karo', 'reset2', 'bad') : btn('🗑️ Naya game shuru karo', 'reset', 'bad')}</div>
      <p class="muted">${TIPS[(g.day + s.taps) % TIPS.length]}</p>`;
  }

  // ── HUD (fast) ──
  update(dt) {
    const g = this.g, s = g.s;
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.1;
      $('#h-cash').textContent = fmt(s.cash);
      $('#h-ps').textContent = '+' + fmt(g.perSec()) + '/sec';
      const r = RANKS[g.rank()]; $('#h-rank').textContent = `${r.icon} ${r.name}`;
      $('#h-day').textContent = 'Din ' + g.day; $('#h-time').textContent = g.clock();
      for (const k of ['hunger', 'energy', 'happy']) { const el = $('#n-' + k); el.querySelector('i').style.width = s.needs[k] + '%'; el.classList.toggle('low', s.needs[k] < 15); }
      const gift = $('#gift'); gift.classList.toggle('ready', s.giftIn <= 0); $('#gift-t').textContent = s.giftIn > 0 ? Math.ceil(s.giftIn) + 's' : 'FREE';
      $('#boost').classList.toggle('hidden', s.boost <= 0); $('#boost-t').textContent = Math.ceil(s.boost) + 's';
      $('#taphint').classList.toggle('hidden', s.taps > 30 || s.sleep > 0);
      $('#sleepz').classList.toggle('hidden', !(s.sleep > 0));
      document.querySelector('[data-tab=life]').classList.toggle('dot', s.needs.hunger < 20 || s.needs.energy < 10);
    }
    this.renderT -= dt; if (this.renderT <= 0) { this.renderT = 1; this.render(); }
  }
}
