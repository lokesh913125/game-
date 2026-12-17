// ───────────────────────────────────────────────────────────
//  UI: HUD, location panels, phone, minimap, toasts
// ───────────────────────────────────────────────────────────
import * as THREE from '../lib/three.bundle.js';
import { RANKS, JOBS, EDUCATION, VEHICLES, PROPERTIES, BUSINESSES, BIZ_MAX_LEVEL, ITEMS, FOOD, STOCKS, ACHIEVEMENTS, GOAL, TIPS } from './data.js';
import { fmt } from './game.js';
import { HALF, IX } from './world.js';

const $ = s => document.querySelector(s);
const btn = (label, a, cls = '', dis = false) => `<button class="btn ${cls}" data-a="${a}" ${dis ? 'disabled' : ''}>${label}</button>`;

export class UI {
  constructor(game, world, player) {
    this.g = game; this.w = world; this.p = player;
    this.panel = null; this.hudTimer = 0; this.panelTimer = 0;
    this.selSym = 'CHAI';
    this.mm = $('#minimap'); this.mmc = this.mm.getContext('2d');
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
      e.preventDefault(); this.act(...b.dataset.a.split(':'));
    });
    $('#panel-close').onclick = () => this.close();
    $('#panel').addEventListener('pointerdown', e => e.stopPropagation());
  }

  get open() { return !!this.panel; }

  // ── notifications ──
  toast(html, type = '', ms = 4200) {
    const d = document.createElement('div'); d.className = 'toast ' + type; d.innerHTML = html;
    $('#toasts').prepend(d);
    while ($('#toasts').children.length > 5) $('#toasts').lastChild.remove();
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, ms);
  }
  bigToast(title, sub) {
    const d = $('#bigtoast'); d.innerHTML = `<div class="bt-title">${title}</div><div class="bt-sub">${sub}</div>`;
    d.classList.remove('show'); void d.offsetWidth; d.classList.add('show');
    this.confetti();
  }
  achievement(a) {
    const d = document.createElement('div'); d.className = 'ach-pop';
    d.innerHTML = `<div class="ach-icon">${a.icon}</div><div><div class="ach-t">ACHIEVEMENT UNLOCKED</div><div class="ach-n">${a.name}</div></div>`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 4200);
  }
  floatMoney(text) {
    const d = document.createElement('div'); d.className = 'floatmoney'; d.textContent = text;
    d.style.left = (45 + Math.random() * 10) + '%';
    document.body.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  confetti() {
    const cols = ['#ffd700', '#ff4d6d', '#4cc9f0', '#80ffdb', '#c77dff'];
    for (let k = 0; k < 40; k++) {
      const d = document.createElement('i'); d.className = 'confetti';
      d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[k % cols.length];
      d.style.animationDelay = Math.random() * 0.5 + 's'; d.style.animationDuration = 1.8 + Math.random() * 1.5 + 's';
      document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
    }
  }
  modal(title, html) { this.show(title, () => html + `<div class="row end">${btn('OK', 'close', 'gold')}</div>`); }
  timeSkip(label, ms, cb) {
    this.close();
    const o = $('#skip'); o.querySelector('.skip-label').textContent = label; o.classList.add('show');
    const bar = o.querySelector('.skip-bar i'); bar.style.transition = 'none'; bar.style.width = '0%';
    requestAnimationFrame(() => { bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%'; });
    setTimeout(() => { o.classList.remove('show'); cb(); }, ms);
  }
  showWin() {
    const s = this.g.s;
    this.show('👑 YOU BECAME ARABPATI!', () => `
      <div class="win">
        <div class="win-crown">👑</div>
        <p>From sleeping on the footpath with <b>₹50</b> to a net worth of <b class="gold">${fmt(this.g.netWorth())}</b> in <b>${this.g.day}</b> days!</p>
        <p class="muted">Total earned: ${fmt(s.stats.earned)} · Jobs done: ${s.stats.jobs} · Coins: ${s.coins.length}</p>
        <p>You can keep playing — try to become a <b>Kharabpati Legend</b> (₹1,000 Cr)!</p>
      </div><div class="row end">${btn('Keep Playing 🚀', 'close', 'gold')}</div>`);
    this.confetti(); setTimeout(() => this.confetti(), 800);
  }

  // ── panel system ──
  show(title, render) {
    this.panel = { title, render };
    $('#panel').classList.add('show');
    $('#panel-title').innerHTML = title;
    this.renderPanel();
    document.exitPointerLock?.();
  }
  renderPanel() {
    if (!this.panel) return;
    const body = $('#panel-body'), st = body.scrollTop;
    body.innerHTML = this.panel.render();
    body.scrollTop = st;
    this.panel.after?.();
  }
  close() { this.panel = null; this.phoneApp = null; $('#panel').classList.remove('show'); }

  openLoc(m) {
    const g = this.g, s = g.s;
    if (m.kind === 'prop') return this.openProperty(m.id);
    const P = {
      jobs: ['💼 Job Center', () => this.jobsHTML()],
      college: ['🎓 City College', () => this.collegeHTML()],
      bank: ['🏦 National Bank', () => this.bankHTML()],
      stocks: ['📈 Stock Exchange', () => this.stocksHTML(), () => this.drawChart()],
      showroom: ['🚘 Auto Showroom', () => this.showroomHTML()],
      realestate: ['🏘️ Real Estate Office', () => this.realEstateHTML()],
      bizhub: ['🤝 Business Hub', () => this.bizHTML()],
      mall: ['🛍️ Phoenix Mall', () => this.mallHTML()],
      dhaba: ['🍛 Sharma Dhaba', () => this.foodHTML('dhaba')],
      restaurant: ['🍽️ The Grand Restaurant', () => this.foodHTML('restaurant')],
      temple: ['🛕 Mandir', () => this.templeHTML()],
      hospital: ['🏥 City Hospital', () => this.hospitalHTML()],
      gym: ['🏋️ Iron Gym', () => this.gymHTML()],
      casino: ['🎰 Lucky Casino', () => this.casinoHTML()],
      office: ['🏢 Office Tower', () => this.officeHTML()],
      scrapyard: ['♻️ Scrap Yard', () => `<p>Scrap pickers sell their collected junk here.</p>${s.job === 'scrap' ? '<p class="good">Collect 5 scrap items, then just walk into the marker to sell!</p>' : `<p class="muted">Get the <b>Kabadiwala</b> job at the Job Center to earn here.</p>`}`],
    }[m.id];
    if (!P) return;
    this.show(P[0], P[1]); this.panel.after = P[2]; P[2]?.();
    this.panel.live = ['stocks', 'bank'].includes(m.id);
  }

  wallet() { const s = this.g.s; return `<div class="wallet"><span>💵 Cash <b>${fmt(s.cash)}</b></span><span>🏦 Bank <b>${fmt(s.bank)}</b></span>${s.loan ? `<span>📉 Loan <b class="bad">${fmt(s.loan)}</b></span>` : ''}</div>`; }

  jobsHTML() {
    const g = this.g, s = g.s;
    return this.wallet() + `<p class="muted">Education: <b>${EDUCATION[s.edu].name}</b>. Study at City College to unlock better jobs.</p>` +
      JOBS.map(j => {
        const why = g.jobAllowed(j), cur = s.job === j.id, lvl = g.jobLevel(j.id);
        return `<div class="card ${cur ? 'active' : ''}"><div class="ci">${j.icon}</div><div class="cb"><b>${j.name}</b> ${lvl ? `<span class="tag">Lv ${lvl}</span>` : ''}<br><small>${j.desc}</small><br><small class="gold">${j.pay}</small>${why ? `<br><small class="bad">🔒 ${why}</small>` : ''}</div>
        <div>${cur ? '<span class="tag good">Current</span>' : btn('Take Job', 'job:' + j.id, 'gold', !!why)}</div></div>`;
      }).join('');
  }
  collegeHTML() {
    const s = this.g.s, next = EDUCATION[s.edu + 1];
    let h = `<p>Current qualification: <b class="gold">${EDUCATION[s.edu].name}</b></p>`;
    h += EDUCATION.slice(1).map(e => `<div class="card ${s.edu >= e.id ? 'active' : ''}"><div class="ci">🎓</div><div class="cb"><b>${e.name}</b><br><small>Fee ${fmt(e.fee)} · ${e.classes} classes (4 hrs each)</small></div><div>${s.edu >= e.id ? '<span class="tag good">✔ Done</span>' : s.course === e.id ? `<span class="tag">${s.classes}/${e.classes}</span>` : ''}</div></div>`).join('');
    if (!next) h += `<p class="good">🎉 You are fully educated!</p>`;
    else if (s.course === null) h += `<div class="row">${btn(`Enroll in ${next.name} (${fmt(next.fee)})`, 'enroll', 'gold', !this.g.canPay(next.fee))}</div>`;
    else h += `<div class="row">${btn('📖 Attend Class (4 hrs)', 'class', 'gold')}</div><p class="muted">Open 7 AM – 7 PM. Needs 20+ energy.</p>`;
    return h;
  }
  bankHTML() {
    const g = this.g, s = g.s, amts = [1000, 10000, 100000, 1000000, 10000000];
    const row = (lbl, a, max) => amts.filter(x => x <= max).map(x => btn(fmt(x), `${a}:${x}`)).join('') + btn('All', `${a}:all`, 'gold', max <= 0);
    return this.wallet() + `
      <p class="muted">Savings earn <b class="good">1% interest per day</b>. Cash in your pocket can get stolen at night!</p>
      <h4>Deposit</h4><div class="row wrap">${row('dep', 'dep', s.cash)}</div>
      <h4>Withdraw</h4><div class="row wrap">${row('wd', 'wd', s.bank)}</div>
      <h4>Loans <small class="muted">(2.5% daily interest · available ${fmt(g.loanLimit())})</small></h4>
      <div class="row wrap">${[10000, 100000, 1000000, 10000000].filter(x => x <= g.loanLimit()).map(x => btn('Borrow ' + fmt(x), 'loan:' + x)).join('') || '<span class="muted">No loan available.</span>'}</div>
      ${s.loan ? `<div class="row wrap">${btn('Repay ₹10,000', 'repay:10000')}${btn('Repay All', 'repay:all', 'gold')}</div>` : ''}`;
  }
  stocksHTML() {
    const s = this.g.s;
    let port = 0, cost = 0;
    for (const [sym, h] of Object.entries(s.stocks)) { port += h.qty * s.prices[sym].p; cost += h.qty * h.avg; }
    const rows = STOCKS.map(st => {
      const P = s.prices[st.sym], ch = (P.p / P.open - 1) * 100, h = s.stocks[st.sym];
      return `<tr class="${this.selSym === st.sym ? 'sel' : ''}" data-a="ssel:${st.sym}"><td><b>${st.sym}</b><br><small class="muted">${st.name}</small></td>
        <td>${fmt(P.p < 100 ? Math.round(P.p * 100) / 100 : P.p).replace(/\.00$/, '')}<br><small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%</small></td>
        <td>${h ? `${h.qty}<br><small class="${P.p >= h.avg ? 'good' : 'bad'}">${fmt((P.p - h.avg) * h.qty)}</small>` : '-'}</td></tr>`;
    }).join('');
    const sym = this.selSym, P = s.prices[sym], h = s.stocks[sym];
    const news = s.news.slice(0, 4).map(n => `<li><small class="muted">D${n.day} ${n.t}</small> ${n.msg} <b class="${n.up ? 'good' : 'bad'}">${n.sym}</b></li>`).join('');
    return this.wallet() + `<div class="wallet"><span>📊 Portfolio <b>${fmt(port)}</b></span><span>P/L <b class="${port >= cost ? 'good' : 'bad'}">${fmt(port - cost)}</b></span></div>
      <table class="stocks">${rows}</table>
      <canvas id="chart" width="600" height="160"></canvas>
      <div class="row wrap"><b>${sym}</b> @ ${P.p.toFixed(2)}
        ${[1, 10, 100, 1000].map(q => btn('Buy ' + q, `sbuy:${sym}:${q}`, 'good', !this.g.canPay(q * P.p))).join('')}${btn('Buy Max', `sbuy:${sym}:max`, 'good')}</div>
      <div class="row wrap">${[1, 10, 100, 1000].map(q => btn('Sell ' + q, `ssell:${sym}:${q}`, 'bad', !h || h.qty < q)).join('')}${btn('Sell All', `ssell:${sym}:max`, 'bad', !h)}</div>
      ${news ? `<h4>📰 Market News</h4><ul class="news">${news}</ul>` : ''}`;
  }
  drawChart() {
    const c = $('#chart'); if (!c) return;
    const ctx = c.getContext('2d'), H = this.g.s.prices[this.selSym].hist, W = c.width, Hh = c.height;
    const mn = Math.min(...H), mx = Math.max(...H), r = mx - mn || 1;
    ctx.clearRect(0, 0, W, Hh);
    const up = H[H.length - 1] >= H[0], col = up ? '#3ddc84' : '#ff5c6c';
    const gr = ctx.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, up ? 'rgba(61,220,132,.35)' : 'rgba(255,92,108,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    H.forEach((v, i) => { const x = i / (H.length - 1) * W, y = Hh - 10 - (v - mn) / r * (Hh - 20); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineTo(W, Hh); ctx.lineTo(0, Hh); ctx.fillStyle = gr; ctx.fill();
  }
  showroomHTML() {
    const s = this.g.s;
    return this.wallet() + VEHICLES.map(v => {
      const own = s.vehicles.includes(v.id);
      return `<div class="card ${own ? 'active' : ''}"><div class="ci big">${v.icon}</div><div class="cb"><b>${v.name}</b><br><small>Top speed ${Math.round(v.speed * 3.6)} km/h${v.kind === 'heli' ? ' · FLIES!' : ''}</small><br><small class="gold">${fmt(v.price)}</small></div>
        <div>${own ? btn('Ride (V)', 'vuse:' + v.id, 'good') + btn('Sell 60%', 'vsell:' + v.id, 'ghost') : btn('Buy', 'vbuy:' + v.id, 'gold', !this.g.canPay(v.price))}</div></div>`;
    }).join('');
  }
  realEstateHTML() {
    const s = this.g.s;
    return this.wallet() + `<p class="muted">Owned properties you don't live in are <b>rented out</b> (0.8%/day). Property value grows 0.4%/day.</p>` + PROPERTIES.slice(1).map(p => this.propCard(p)).join('');
  }
  propCard(p) {
    const s = this.g.s, own = s.homes.includes(p.id), home = s.home === p.id;
    return `<div class="card ${own ? 'active' : ''}"><div class="ci big">${p.icon}</div><div class="cb"><b>${p.name}</b> ${home ? '<span class="tag good">HOME</span>' : ''}<br><small>${p.desc}</small><br><small>😴 Sleep ${p.comfort}% · 😊 +${p.happy}</small><br><small class="gold">${own ? 'Value ' + fmt(s.propValue[p.id] || 0) : fmt(p.price)}</small></div>
      <div>${own ? (home ? '' : btn('Move In', 'phome:' + p.id, 'good') + (p.id !== 'footpath' ? btn('Sell', 'psell:' + p.id, 'ghost') : '')) : btn('Buy', 'pbuy:' + p.id, 'gold', !this.g.canPay(p.price))}${btn('📍 GPS', 'pgps:' + p.id, 'ghost')}</div></div>`;
  }
  openProperty(id) {
    const s = this.g.s, p = PROPERTIES.find(x => x.id === id);
    if (s.home === id) {
      this.show(`${p.icon} Home — ${p.name}`, () => `${this.wallet()}<p>Welcome home! Sleeping here restores energy to <b>${p.comfort}%</b>.</p>
        <div class="row wrap">${btn('😴 Sleep until morning', 'sleep', 'gold')}${btn('💾 Save Game', 'save')}</div>
        <p class="muted">${TIPS[(Math.random() * TIPS.length) | 0]}</p>`);
    } else this.show(`${p.icon} ${p.name}`, () => this.wallet() + this.propCard(p));
  }
  bizHTML() {
    const g = this.g, s = g.s;
    let total = 0; for (const [id, l] of Object.entries(s.biz)) total += g.bizIncome(id, l);
    return this.wallet() + `<p>Passive income: <b class="good">${fmt(total)}/day</b> <small class="muted">(paid every hour, even while you sleep)</small></p>` +
      BUSINESSES.map(b => {
        const lvl = s.biz[b.id];
        if (!lvl) return `<div class="card"><div class="ci big">${b.icon}</div><div class="cb"><b>${b.name}</b><br><small>Earns ${fmt(b.income)}/day</small><br><small class="gold">${fmt(b.price)}</small></div><div>${btn('Buy', 'bbuy:' + b.id, 'gold', !g.canPay(b.price))}</div></div>`;
        const c = g.bizUpgradeCost(b.id, lvl), max = lvl >= BIZ_MAX_LEVEL;
        return `<div class="card active"><div class="ci big">${b.icon}</div><div class="cb"><b>${b.name}</b> <span class="tag">Lv ${lvl}</span><br><small class="good">Earns ${fmt(g.bizIncome(b.id, lvl))}/day</small>${max ? '' : `<br><small>Upgrade → ${fmt(g.bizIncome(b.id, lvl + 1))}/day</small>`}</div>
          <div>${max ? '<span class="tag good">MAX</span>' : btn('Upgrade ' + fmt(c), 'bbuy:' + b.id, 'gold', !g.canPay(c))}${btn('Sell', 'bsell:' + b.id, 'ghost')}</div></div>`;
      }).join('');
  }
  mallHTML() {
    const s = this.g.s;
    return this.wallet() + ITEMS.map(i => `<div class="card ${s.items.includes(i.id) ? 'active' : ''}"><div class="ci big">${i.icon}</div><div class="cb"><b>${i.name}</b><br><small>${i.desc}</small><br><small class="gold">${fmt(i.price)} · 😊 +${i.happy}</small></div>
      <div>${s.items.includes(i.id) ? '<span class="tag good">Owned</span>' : btn('Buy', 'ibuy:' + i.id, 'gold', !this.g.canPay(i.price))}</div></div>`).join('');
  }
  foodHTML(place) {
    const s = this.g.s;
    return this.wallet() + `<p>🍔 Hunger: <b>${Math.round(s.needs.hunger)}%</b> · ⚡ Energy: <b>${Math.round(s.needs.energy)}%</b></p>` +
      FOOD[place].map(f => `<div class="card"><div class="ci big">${f.icon}</div><div class="cb"><b>${f.name}</b><br><small>🍔 +${f.hunger} ⚡ +${f.energy} 😊 +${f.happy}</small><br><small class="gold">${fmt(f.price)}</small></div><div>${btn('Eat', `eat:${place}:${f.id}`, 'gold', !this.g.canPay(f.price))}</div></div>`).join('');
  }
  templeHTML() {
    const s = this.g.s, d = this.g.day;
    return `<p>A peaceful temple. The community kitchen serves <b>free langar</b> to everyone, once a day.</p>
      <div class="row wrap">${btn('🍛 Eat Free Langar', 'langar', 'gold', s.langarDay === d)}${btn('🪔 Pray (+10 😊)', 'pray', '', s.prayDay === d)}${btn('🙏 Donate 5% cash', 'donate')}</div>
      <p class="muted">Donating makes you happy… and maybe a little lucky at the casino 😉</p>`;
  }
  hospitalHTML() {
    const s = this.g.s, cost = Math.round(800 + s.cash * 0.02);
    return `${this.wallet()}<p>❤️ Health: <b>${Math.round(s.needs.health)}%</b></p><div class="row">${btn(`🩺 Full treatment (${fmt(cost)})`, 'treat', 'gold')}</div><p class="muted">If your health hits 0 you will collapse and the bill will be much bigger!</p>`;
  }
  gymHTML() {
    const s = this.g.s, cost = 300 * (1 + Math.floor(s.fitness / 5));
    return `${this.wallet()}<p>💪 Fitness level: <b>${s.fitness}/20</b> — each level makes you run 2.5% faster.</p><div class="row">${btn(`🏋️ Work out 1 hr (${fmt(cost)})`, 'workout', 'gold', s.fitness >= 20)}</div>`;
  }
  officeHTML() {
    const g = this.g, s = g.s, j = JOBS.find(x => x.id === s.job);
    if (!j || j.type !== 'shift') return `<p>Only employees can work here.</p><p class="muted">Get an office job (needs 12th Pass or better) at the 💼 Job Center.</p>`;
    return `<p>You work here as <b>${j.icon} ${j.name}</b> (Level ${g.jobLevel(j.id)}).</p>
      <p>Pay this shift: <b class="gold">${fmt(j.salary * g.payMult(j.id))}</b> <small class="muted">(happiness & level boost your pay)</small></p>
      <div class="row">${btn('💼 Work 8-hour Shift', 'shift', 'gold', s.lastShift === g.day)}</div>
      ${s.lastShift === g.day ? '<p class="muted">Already worked today. Come back tomorrow!</p>' : '<p class="muted">One shift per day, 6 AM – 8 PM.</p>'}`;
  }
  casinoHTML() {
    const s = this.g.s, bets = [100, 1000, 10000, 100000, 1000000, 10000000].filter(b => b <= Math.max(100, s.cash + s.bank));
    const r = this.lastSpin;
    return `${this.wallet()}
      <div class="slots"><div class="reels ${this.spinning ? 'spin' : ''}">${(r?.reels || ['🍒', '💎', '7️⃣']).map(x => `<span>${x}</span>`).join('')}</div>
      <div class="slot-msg">${r ? (r.win ? `<b class="gold">${r.jackpot ? '💥 JACKPOT! ' : ''}WON ${fmt(r.win)}</b>` : '<span class="muted">No luck…</span>') : 'Match 3 to win big! 7️⃣7️⃣7️⃣ pays 150x'}</div></div>
      <h4>🎰 Slots</h4><div class="row wrap">${bets.map(b => btn('Spin ' + fmt(b), 'spin:' + b, 'gold', this.spinning)).join('')}</div>
      <h4>🪙 Coin Toss <small class="muted">double or nothing</small></h4>
      <div class="row wrap">${bets.slice(0, 5).map(b => btn('Heads ' + fmt(b), `flip:${b}:H`) + btn('Tails ' + fmt(b), `flip:${b}:T`)).join('')}</div>
      ${this.lastFlip ? `<p>Coin: <b>${this.lastFlip.res === 'H' ? 'HEADS' : 'TAILS'}</b> — ${this.lastFlip.win ? `<b class="good">You won ${fmt(this.lastFlip.win)}!</b>` : '<span class="bad">You lost.</span>'}</p>` : ''}
      <p class="muted">Won ${fmt(s.stats.casinoWon)} · Lost ${fmt(s.stats.casinoLost)}. Gamble responsibly 😅</p>`;
  }

  // ── phone ──
  openPhone(app = 'home') {
    const s = this.g.s, hasPhone = s.items.includes('phone');
    const apps = [['profile', '👤', 'Profile'], ['map', '🗺️', 'Map'], ['jobs', '💼', 'My Job'], ['assets', '🏠', 'Assets'], ['bank', '🏦', 'Bank'], ['stocks', '📈', 'Stocks'], ['ach', '🏆', 'Awards'], ['settings', '⚙️', 'Settings'], ['help', '❓', 'Help']];
    const back = btn('◀ Back', 'phone:home', 'ghost');
    const need = `<p class="bad">📵 This app needs a <b>Smartphone</b>. Buy one at 🛍️ Phoenix Mall (${fmt(12000)}).</p>`;
    const views = {
      home: () => `<div class="phone-time">${this.g.clock()} · Day ${this.g.day}</div><div class="apps">${apps.map(([id, ic, n]) => `<button class="app" data-a="phone:${id}"><span>${ic}</span>${n}</button>`).join('')}</div>${hasPhone ? '' : '<p class="muted center">📟 Basic phone — buy a smartphone for Bank & Stocks apps.</p>'}`,
      profile: () => back + this.profileHTML(),
      map: () => back + `<canvas id="bigmap" width="760" height="760"></canvas><p class="muted center">Tap the map to set a GPS waypoint.</p><div class="row wrap center">${btn('Clear waypoint', 'wpclear', 'ghost')}${btn('🏠 GPS Home', 'pgps:' + s.home, 'ghost')}</div>`,
      jobs: () => back + this.myJobHTML(),
      assets: () => back + this.assetsHTML(),
      bank: () => back + (hasPhone ? this.bankHTML() : need),
      stocks: () => back + (hasPhone ? this.stocksHTML() : need),
      ach: () => back + `<p>${s.ach.length}/${ACHIEVEMENTS.length} unlocked · 🏅 Coins ${s.coins.length}/${this.g.coinMeshes.length}</p><div class="achs">${ACHIEVEMENTS.map(a => `<div class="achc ${s.ach.includes(a.id) ? 'on' : ''}"><span>${a.icon}</span><b>${a.name}</b><small>${a.desc}</small></div>`).join('')}</div>`,
      settings: () => back + this.settingsHTML(),
      help: () => back + HELP_HTML,
    };
    this.phoneApp = app;
    this.show(app === 'home' ? '📱 Phone' : '📱 ' + (apps.find(a => a[0] === app)?.[2] || ''), views[app]);
    this.panel.live = ['bank', 'stocks', 'profile'].includes(app);
    if (app === 'stocks' && hasPhone) this.panel.after = () => this.drawChart();
    if (app === 'map') { this.panel.after = () => this.drawBigMap(); this.panel.live = true; }
    this.panel.after?.();
  }
  profileHTML() {
    const g = this.g, s = g.s, r = RANKS[g.rank()], nw = g.netWorth();
    const next = RANKS[g.rank() + 1];
    const job = JOBS.find(j => j.id === s.job);
    return `<div class="profile"><div class="pf-icon">${r.icon}</div><div><div class="pf-rank">${r.name}</div><div class="gold big">${fmt(nw)}</div>${next ? `<small class="muted">Next: ${next.icon} ${next.name} at ${fmt(next.min)}</small>` : ''}</div></div>
      <table class="kv">
        <tr><td>💵 Cash</td><td>${fmt(s.cash)}</td></tr><tr><td>🏦 Bank</td><td>${fmt(s.bank)}</td></tr><tr><td>📉 Loan</td><td>${fmt(s.loan)}</td></tr>
        <tr><td>🎓 Education</td><td>${EDUCATION[s.edu].name}</td></tr><tr><td>💼 Job</td><td>${job ? job.name : 'Unemployed'}</td></tr>
        <tr><td>🏠 Home</td><td>${g.homeDef().name}</td></tr><tr><td>💪 Fitness</td><td>${s.fitness}/20</td></tr>
        <tr><td>💰 Total earned</td><td>${fmt(s.stats.earned)}</td></tr><tr><td>✅ Tasks done</td><td>${s.stats.jobs}</td></tr>
        <tr><td>👣 Distance</td><td>${(s.stats.dist / 1000).toFixed(1)} km</td></tr><tr><td>🎯 Goal</td><td>${fmt(GOAL)} (Arabpati) — ${Math.min(100, nw / GOAL * 100).toFixed(3)}%</td></tr>
      </table>`;
  }
  myJobHTML() {
    const g = this.g, s = g.s, j = JOBS.find(x => x.id === s.job);
    if (!j) return `<p>You are unemployed. Visit the 💼 Job Center.</p><div class="row">${btn('📍 GPS to Job Center', 'gps:jobs', 'gold')}</div>`;
    return `<div class="card active"><div class="ci big">${j.icon}</div><div class="cb"><b>${j.name}</b> <span class="tag">Lv ${g.jobLevel(j.id)}</span><br><small>${j.desc}</small><br><small class="gold">${j.pay}</small></div></div>
      ${j.type === 'gig' ? `<div class="row">${g.mission ? btn('🚫 Cancel current task', 'cancel', 'bad') : btn('▶ Start a task (J)', 'task', 'gold')}</div>` : `<div class="row">${btn('📍 GPS to Office Tower', 'gps:office', 'gold')}</div>`}
      <div class="row">${btn('Quit job', 'quit', 'ghost')}</div>`;
  }
  assetsHTML() {
    const g = this.g, s = g.s;
    const veh = s.vehicles.map(id => { const v = VEHICLES.find(x => x.id === id); return `<div class="card"><div class="ci big">${v.icon}</div><div class="cb"><b>${v.name}</b><br><small class="gold">Resale ${fmt(v.price * 0.6)}</small></div><div>${btn('Ride', 'vuse:' + id, 'good')}${btn('Sell', 'vsell:' + id, 'ghost')}</div></div>`; }).join('') || '<p class="muted">No vehicles.</p>';
    const props = s.homes.map(id => this.propCard(PROPERTIES.find(p => p.id === id))).join('');
    const biz = Object.entries(s.biz).map(([id, l]) => { const b = BUSINESSES.find(x => x.id === id); return `<div class="card"><div class="ci big">${b.icon}</div><div class="cb"><b>${b.name}</b> <span class="tag">Lv ${l}</span><br><small class="good">${fmt(g.bizIncome(id, l))}/day</small></div><div>${btn('Sell 70%', 'bsell:' + id, 'ghost')}</div></div>`; }).join('') || '<p class="muted">No businesses yet.</p>';
    const items = s.items.map(id => ITEMS.find(i => i.id === id).icon).join(' ') || '<span class="muted">None</span>';
    return `<h4>🚗 Vehicles</h4>${veh}<h4>🏠 Properties</h4>${props}<h4>🏪 Businesses</h4>${biz}<h4>💎 Items</h4><p class="big">${items}</p>`;
  }
  settingsHTML() {
    const s = this.g.s.settings;
    return `<h4>Graphics</h4><div class="row wrap">${['low', 'medium', 'high', 'ultra'].map(q => btn(q.toUpperCase(), 'q:' + q, s.quality === q ? 'gold' : '')).join('')}</div>
      <h4>Audio</h4><div class="row wrap">${btn('Sound FX: ' + (s.sound ? 'ON' : 'OFF'), 'sfx', s.sound ? 'good' : '')}${btn('Music: ' + (s.music ? 'ON' : 'OFF'), 'music', s.music ? 'good' : '')}</div>
      <h4>Game</h4><div class="row wrap">${btn('💾 Save now', 'save')}${btn('🔄 Respawn at home', 'respawn')}${this.resetArmed ? btn('⚠ Yes, delete everything', 'reset2', 'bad') : btn('🗑️ Delete save & restart', 'reset', 'bad')}</div>`;
  }

  // ── actions ──
  act(a, x, y) {
    const g = this.g, s = g.s, P = this.p;
    g.audio.play('click');
    switch (a) {
      case 'close': this.close(); return;
      case 'eat': g.eat(x, y); break;
      case 'langar': g.langar(); break;
      case 'pray': g.pray(); break;
      case 'donate': g.donate(); break;
      case 'sleep': g.sleep(); return;
      case 'save': g.save(); this.toast('💾 Game saved!', 'good'); break;
      case 'job': g.takeJob(x); break;
      case 'quit': g.cancelMission(true); s.job = null; this.toast('You quit your job.'); break;
      case 'task': this.close(); g.startMission(P); return;
      case 'cancel': g.cancelMission(); break;
      case 'shift': g.workShift(); return;
      case 'enroll': g.enroll(); break;
      case 'class': g.attendClass(); return;
      case 'dep': g.deposit(x === 'all' ? 'all' : +x); break;
      case 'wd': g.withdraw(x === 'all' ? 'all' : +x); break;
      case 'loan': g.takeLoan(+x); break;
      case 'repay': g.repay(x === 'all' ? 'all' : +x); break;
      case 'ssel': this.selSym = x; break;
      case 'sbuy': g.buyStock(x, y === 'max' ? 'max' : +y); break;
      case 'ssell': g.sellStock(x, y === 'max' ? 'max' : +y); break;
      case 'vbuy': g.buyVehicle(x); break;
      case 'vsell': g.sellVehicle(x); break;
      case 'vuse': s.selVeh = x; this.close(); if (P.driving) P.exitVehicle(); if (!P.driving) P.toggleVehicle(x); return;
      case 'pbuy': g.buyProperty(x); break;
      case 'psell': g.sellProperty(x); break;
      case 'phome': g.setHome(x); break;
      case 'pgps': { const m = this.w.markers.find(k => k.id === x); if (m) { g.waypoint = new THREE.Vector3(m.x, 0, m.z); this.toast('📍 GPS set to ' + m.name); this.close(); } return; }
      case 'gps': { const m = this.w.markers.find(k => k.id === x); if (m) { g.waypoint = new THREE.Vector3(m.x, 0, m.z); this.toast('📍 GPS set to ' + m.name); this.close(); } return; }
      case 'wpclear': g.waypoint = null; break;
      case 'bbuy': g.buyBiz(x); break;
      case 'bsell': g.sellBiz(x); break;
      case 'ibuy': g.buyItem(x); break;
      case 'treat': g.treat(); return;
      case 'workout': g.workout(); return;
      case 'spin': {
        const r = g.spin(+x); if (!r) break;
        this.spinning = true; g.audio.play('spin'); this.renderPanel();
        setTimeout(() => { this.spinning = false; this.lastSpin = r; g.audio.play(r.jackpot ? 'jackpot' : r.win ? 'cash' : 'error'); if (r.jackpot) this.confetti(); this.renderPanel(); }, 900);
        return;
      }
      case 'flip': { const r = g.coinFlip(+x, y); if (r) { this.lastFlip = r; g.audio.play(r.win ? 'cash' : 'error'); } break; }
      case 'phone': this.openPhone(x); return;
      case 'q': s.settings.quality = x; this.onQuality?.(x); break;
      case 'sfx': s.settings.sound = !s.settings.sound; g.audio.setSfx(s.settings.sound); break;
      case 'music': s.settings.music = !s.settings.music; g.audio.setMusic(s.settings.music); break;
      case 'respawn': this.close(); this.onRespawn?.('home'); return;
      case 'reset': this.resetArmed = true; break;
      case 'reset2': this.g.constructor.wipe(); g.noSave = true; location.reload(); return;
    }
    this.renderPanel();
  }

  // ── HUD ──
  update(dt) {
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) { this.hudTimer = 0.2; this.refresh(); }
    this.panelTimer -= dt;
    if (this.panel?.live && this.panelTimer <= 0 && !this.spinning) { this.panelTimer = 1; this.renderPanel(); }
    this.drawMinimap();
  }
  refresh() {
    const g = this.g, s = g.s, r = RANKS[g.rank()], nw = g.netWorth();
    $('#h-rank').innerHTML = `${r.icon} ${r.name}`;
    $('#h-cash').textContent = fmt(s.cash);
    $('#h-bank').textContent = fmt(s.bank);
    $('#h-nw').textContent = fmt(nw);
    const prog = Math.max(0, Math.min(1, Math.log10(Math.max(1, nw)) / Math.log10(GOAL)));
    $('#h-goal i').style.width = (prog * 100).toFixed(1) + '%';
    $('#h-day').textContent = 'Day ' + g.day;
    const h = g.minutes / 60;
    $('#h-time').textContent = (s.rain ? '🌧️ ' : h >= 6 && h < 19 ? '☀️ ' : '🌙 ') + g.clock();
    for (const k of ['hunger', 'energy', 'health', 'happy']) {
      const v = s.needs[k], el = $('#n-' + k);
      el.querySelector('i').style.width = v + '%';
      el.classList.toggle('low', v < 20);
    }
    // mission card
    const m = g.mission, jc = $('#mission');
    const job = JOBS.find(j => j.id === s.job);
    if (m) {
      let extra = '';
      if (m.type === 'scrap' && m.stage === 'collect') extra = `${m.items.filter(i => i.got).length}/5 collected`;
      if (m.target) extra += ` · ${Math.round(Math.hypot(m.target.x - this.p.pos.x, m.target.z - this.p.pos.z))} m`;
      if (m.timeLeft !== undefined && m.stage === 'drop' && m.type === 'delivery') extra += ` · ⏱ <b class="${m.timeLeft > 0 ? 'good' : 'bad'}">${Math.max(0, Math.ceil(m.timeLeft))}s</b>`;
      jc.innerHTML = `<b>${m.title}</b><br><small>${extra}</small>`; jc.style.display = 'block';
    } else if (job) {
      jc.innerHTML = job.type === 'gig' ? `<b>${job.icon} ${job.name}</b><br><small>Press <kbd>J</kbd> / 💼 for a new task</small>` : `<b>${job.icon} ${job.name}</b><br><small>${s.lastShift === g.day ? 'Shift done today ✔' : 'Go to 🏢 Office Tower to work'}</small>`;
      jc.style.display = 'block';
    } else { jc.innerHTML = `<b>💡 Start here</b><br><small>Get a job at the 💼 Job Center (GPS on map) · eat free at the 🛕 Temple</small>`; jc.style.display = 'block'; }
    // speedometer
    const sp = $('#speedo');
    if (this.p.driving) { sp.style.display = 'block'; sp.innerHTML = `<b>${Math.round(Math.abs(this.p.speed) * 3.6)}</b><small>km/h</small>${this.p.veh.def.kind === 'heli' ? `<small>ALT ${Math.round(this.p.pos.y)} m</small>` : ''}`; }
    else sp.style.display = 'none';
    document.body.classList.toggle('in-heli', this.p.driving && this.p.veh.def.kind === 'heli');
    document.body.classList.toggle('in-veh', this.p.driving);
  }
  setPrompt(text) {
    const p = $('#prompt');
    if (text) { p.innerHTML = text; p.classList.add('show'); } else p.classList.remove('show');
  }

  drawMinimap() {
    const c = this.mmc, S = this.mm.width, W = this.w, p = this.p.pos;
    const range = this.p.driving ? 180 : 110, sc = W.mapScale;
    c.save();
    c.clearRect(0, 0, S, S);
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2, 0, 7); c.clip();
    c.fillStyle = '#1b2a1b'; c.fillRect(0, 0, S, S);
    const sx = (p.x - range - W.mapMin) * sc, sz = (p.z - range - W.mapMin) * sc;
    c.drawImage(W.mapBase, sx, sz, range * 2 * sc, range * 2 * sc, 0, 0, S, S);
    const toM = (x, z) => [(x - p.x) / range * S / 2 + S / 2, (z - p.z) / range * S / 2 + S / 2];
    c.font = '15px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const m of W.markers) {
      let [x, y] = toM(m.x, m.z);
      const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy), lim = S / 2 - 12;
      if (d > lim) { if (m.kind === 'prop' && m.id !== this.g.s.home) continue; x = S / 2 + dx / d * lim; y = S / 2 + dy / d * lim; }
      c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
      c.fillText(m.id === this.g.s.home ? '🏠' : m.icon, x, y + 1);
    }
    const m = this.g.mission;
    if (m?.items) for (const it of m.items) if (!it.got) { const [x, y] = toM(it.pos.x, it.pos.z); c.fillStyle = '#ffd60a'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.strokeStyle = '#000'; c.stroke(); }
    const tgt = this.g.missionTarget() || this.g.waypoint;
    if (tgt) {
      let [x, y] = toM(tgt.x, tgt.z); const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy), lim = S / 2 - 10;
      if (d > lim) { x = S / 2 + dx / d * lim; y = S / 2 + dy / d * lim; }
      c.fillStyle = this.g.missionTarget() ? '#ff3d71' : '#00e5ff'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    }
    // player arrow
    c.translate(S / 2, S / 2); c.rotate(-this.p.heading + Math.PI);
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.stroke();
    c.restore();
    // north mark
    c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('N', S / 2, 12);
  }
  drawBigMap() {
    const cv = $('#bigmap'); if (!cv) return;
    const c = cv.getContext('2d'), W = this.w, S = cv.width, sc = S / W.mapBase.width;
    c.drawImage(W.mapBase, 0, 0, S, S);
    const toM = (x, z) => [(x - W.mapMin) * W.mapScale * sc, (z - W.mapMin) * W.mapScale * sc];
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const m of W.markers) {
      const [x, y] = toM(m.x, m.z);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill();
      c.font = '17px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.fillText(m.id === this.g.s.home ? '🏠' : m.icon, x, y + 1);
      c.font = 'bold 11px sans-serif'; c.fillStyle = '#fff'; c.fillText(m.name.split('·')[0].trim(), x, y + 22);
    }
    const tgt = this.g.missionTarget() || this.g.waypoint;
    if (tgt) { const [x, y] = toM(tgt.x, tgt.z); c.fillStyle = '#00e5ff'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); }
    const [px, py] = toM(this.p.pos.x, this.p.pos.z);
    c.save(); c.translate(px, py); c.rotate(-this.p.heading + Math.PI); c.fillStyle = '#ff3d71'; c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -12); c.lineTo(8, 9); c.lineTo(0, 5); c.lineTo(-8, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * S, y = (e.clientY - r.top) / r.height * S;
      const wx = x / sc / W.mapScale + W.mapMin, wz = y / sc / W.mapScale + W.mapMin;
      this.g.waypoint = new THREE.Vector3(wx, 0, wz); this.toast('📍 Waypoint set!'); this.g.audio.play('click');
    };
  }
}

const HELP_HTML = `
<h4>🎯 Goal</h4><p>Start on the footpath with ₹50 and become an <b class="gold">Arabpati (₹100 Crore net worth)</b>.</p>
<h4>🎮 Controls (PC)</h4>
<table class="kv"><tr><td>WASD / Arrows</td><td>Move / drive</td></tr><tr><td>Mouse drag</td><td>Look around (wheel = zoom)</td></tr><tr><td>Shift</td><td>Sprint / boost</td></tr><tr><td>Space</td><td>Jump / handbrake / heli up</td></tr><tr><td>C or Ctrl</td><td>Heli down</td></tr><tr><td>E</td><td>Interact with places</td></tr><tr><td>V</td><td>Get in/out of vehicle</td></tr><tr><td>J</td><td>Start job task</td></tr><tr><td>P / Tab</td><td>Phone</td></tr><tr><td>M</td><td>Map</td></tr><tr><td>Esc</td><td>Close panel</td></tr></table>
<h4>📱 Mobile</h4><p>Left side: joystick. Right side: drag to look. Buttons for jump, sprint, interact, vehicle, phone.</p>
<h4>💡 How to get rich</h4>
<ol><li>Eat free langar at the 🛕 Temple and take the ♻️ Kabadiwala job.</li><li>Buy a 🚲 bicycle → become a Delivery Rider.</li><li>Study at 🎓 College to unlock office jobs.</li><li>Buy a ☕ Chai Tapri at the 🤝 Business Hub for passive income.</li><li>Grow: bank interest, 📈 stocks, property rent, bigger businesses.</li><li>Find 🏅 golden coins — some are on rooftops (helicopter!).</li></ol>
<h4>❤️ Stay alive</h4><p>Hunger and energy drop over time. Eat, sleep at your 🏠 home, and visit the 🏥 hospital if needed. Happiness boosts your pay.</p>`;
