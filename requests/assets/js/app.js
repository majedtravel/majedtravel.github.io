/* ===== app.js — UI, routing, actions ===== */
(function () {
  const cfg = MT.config;
  const S = MT.storage;
  const AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  let state = null;
  let role = 'majed';
  let tab = 'talabat';
  let filter = 'all';
  let listFilter = 'all';
  let q = '';
  let installEvent = null;
  let started = false;

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${cfg.icons[name] || ''}"/></svg>`;
  const typeIc = t => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(cfg.types[t] || cfg.types.hotel).icon}"/></svg>`;

  function p(iso) { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); }
  function fmtAr(iso) { if (!iso) return '—'; const d = p(iso); return `${d.getDate()} ${AR_M[d.getMonth()]} ${d.getFullYear()}`; }
  function shortAr(iso) { const d = p(iso); return `${d.getDate()} ${AR_M[d.getMonth()]}`; }
  function fmtRange(r) {
    if (!r.dates || !r.dates.in) return '—';
    const a = p(r.dates.in), b = p(r.dates.out || r.dates.in);
    const f = d => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (a.getTime() === b.getTime()) return `${f(a)}.${a.getFullYear()}`;
    return `${f(a)} → ${f(b)}.${b.getFullYear()}`;
  }
  function ago(iso) {
    if (!iso) return '';
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return 'الآن';
    if (min < 60) return `قبل ${min} دقيقة`;
    const h = Math.floor(min / 60);
    if (h < 24) return `قبل ${h} ساعة`;
    const d = Math.floor(h / 24);
    return `قبل ${d} يوم`;
  }
  function clock(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function stMeta(k) { return cfg.statuses.find(s => s.key === k) || { key: k, label: k, chip: k }; }
  function pill(k) { return `<span class="status-pill" data-status="${esc(k)}">${esc(stMeta(k).label)}</span>`; }
  function statusCount(k) { return state.requests.filter(r => r.status === k).length; }
  function activeCount() { return state.requests.filter(r => !['confirmed', 'cancelled'].includes(r.status)).length; }
  function confPending() { return state.requests.filter(r => r.status === 'confirmed' && !(r.confirma && r.confirma.doneAt)).length; }
  function payPending() { return MT.thread ? MT.thread.payPending() : 0; }
  function tomorrowISO() { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  function tomorrowJobs() { return (state.jobs || []).filter(j => j.date === tomorrowISO()); }
  function byId(id) { return state.requests.find(r => r.id === id); }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  async function copy(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMsg || 'انتسخ');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg || 'انتسخ'); } catch (e) { toast('ما زبط النسخ — حدد النص وانسخه'); }
      ta.remove();
    }
  }

  /* ---------- auth (one shared company password) ---------- */
  function authed() {
    try {
      const s = JSON.parse(sessionStorage.getItem(cfg.auth.sessionKey) || 'null');
      return !!(s && s.exp > Date.now());
    } catch (_) { return false; }
  }
  function signIn(pass) {
    if (String(pass).trim() !== cfg.auth.demoPassword) return false;
    sessionStorage.setItem(cfg.auth.sessionKey, JSON.stringify({ at: Date.now(), exp: Date.now() + cfg.auth.sessionHours * 3600e3 }));
    return true;
  }
  function showGate() {
    $('#gate').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const i = $('#gate-pass'); if (i) i.focus(); }, 120);
  }
  function hideGate() {
    $('#gate').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------- persist ---------- */
  async function save() { await S.save(state); }
  function log(req, actor, kind, text, from, to) {
    const at = new Date().toISOString();
    req.history = req.history || [];
    req.history.push({ at, actor, kind, text, from: from || null, to: to || null });
    /* every entry also lands in the conversation so the thread is the whole story */
    if (MT.thread && MT.thread.pushSystem) MT.thread.pushSystem(req, actor, text);
  }
  function setStatus(req, to, actor) {
    if (req.status === to) return;
    const from = req.status;
    req.status = to;
    if (to === 'sent_to_client') req.sentToClientAt = new Date().toISOString();
    if (to === 'confirmed') req.confirmedAt = new Date().toISOString();
    if (to === 'cancelled') req.cancelledAt = new Date().toISOString();
    log(req, actor, 'status', `الحالة: ${stMeta(to).label}`, from, to);
  }

  /* ---------- shell ---------- */
  function renderChrome() {
    document.querySelectorAll('.role-switch button').forEach(b => b.classList.toggle('active', b.dataset.role === role));
    const counts = { talabat: activeCount(), confirma: confPending(), odeme: payPending(), gunluk: tomorrowJobs().length };
    document.querySelectorAll('.tab .badge').forEach(b => {
      const n = counts[b.dataset.count] || 0;
      b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
      b.classList.toggle('red', b.dataset.count === 'odeme' && n > 0);
    });
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    const n = alerts.length;
    const badge = $('#alerts-count');
    badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n;
  }

  function render() {
    if (!state) return;
    renderChrome();
    const v = $('#view');
    const key = chatKeyFromHash();
    const prev = v.querySelector('.merged');
    if (prev) mergedScroll = prev.scrollTop;
    if (key !== lastChatKey) { mergedScroll = null; lastChatKey = key; }
    v.innerHTML = key ? chatScreen(key) : chatsView();
    const m = v.querySelector('.merged');
    if (m) m.scrollTop = mergedScroll != null ? mergedScroll : m.scrollHeight;
  }

  /* ---------- tab 1: requests ---------- */
  function requestCard(r) {
    const t = cfg.types[r.type] || cfg.types.hotel;
    const pax = r.pax ? [r.pax.adults ? `${r.pax.adults} كبار` : '', r.pax.children ? `${r.pax.children} أطفال` : '', r.pax.rooms > 1 ? `${r.pax.rooms} غرف` : ''].filter(Boolean).join(' · ') : '';
    const price = r.supplier ? `<div class="price-row"><span><span class="lbl">شراء</span> <b>${r.supplier.perNight} €</b></span><span><span class="lbl">بيع</span> <b>${r.sale ? r.sale.perNight : '—'} €</b></span></div>` : '';
    let actions = `<button class="btn btn-ghost btn-mini" data-act="open" data-id="${r.id}">تفاصيل</button>`;
    if (role === 'majed' && ['price_received', 'replied_client'].includes(r.status))
      actions = `<button class="btn btn-gold btn-mini" data-act="send-client" data-id="${r.id}">أُرسل للزبون</button>` + actions;
    if (role === 'majed' && r.status === 'sent_to_client')
      actions = `<button class="btn btn-ok btn-mini" data-act="confirm" data-id="${r.id}">مؤكد</button>` + actions;
    if (role === 'ibrahim' && r.status === 'sent_to_ibrahim')
      actions = `<button class="btn btn-cyan btn-mini" data-act="viewed" data-id="${r.id}">شاهدت</button>` + actions;
    if (role === 'ibrahim' && r.status === 'viewed_by_ibrahim')
      actions = `<button class="btn btn-gold btn-mini" data-act="open" data-id="${r.id}">أضف السعر</button>` + actions;

    const waiting = MT.thread ? MT.thread.unanswered(r) : false;
    return `<article class="card ${r.status === 'cancelled' ? 'is-cancelled' : ''}${waiting ? ' awaiting' : ''}" id="card-${r.id}">
      <div class="card-head">
        <div class="type-ico">${typeIc(r.type)}</div>
        <div class="card-title">
          <h3>${esc(r.service)}</h3>
          <p class="sub"><span class="code">${esc(r.id)}</span> ${esc(t.label)} ${r.confirma && r.confirma.doneAt ? '· <b style="color:#14724A">تم</b>' : ''}</p>
        </div>
        ${pill(r.status)}
      </div>
      <div class="meta">
        <div class="meta-row">${ic('calendar')}<span dir="ltr" style="text-align:right">${esc(fmtRange(r))}</span></div>
        <div class="meta-row">${ic('users')}<span>${esc(pax || '—')}</span></div>
        <div class="meta-row" style="grid-column:1/-1">${ic('bed')}<span>${esc(r.room || '—')}</span></div>
      </div>
      ${r.notes ? `<div class="notes">${esc(r.notes)}</div>` : ''}
      ${price}
      ${cardFlags(r)}
      <div class="card-foot">${actions}</div>
    </article>`;
  }

  function cardFlags(r) {
    const n = (r.thread || []).length;
    const nw = MT.thread ? MT.thread.newEditsFor(r, role) : 0;
    const chip = MT.thread ? MT.thread.editChip(r, role) : '';
    const chat = n ? `<button type="button" class="chat-flag" data-act="open-chat" data-id="${r.id}">${ic('note')} محادثة <b>${n}</b>${nw ? ` <i>· ${nw} تعديل جديد</i>` : ''}</button>` : '';
    if (!chip && !chat) return '';
    return `<div class="card-flags">${chip}${chat}</div>`;
  }

  function viewTalabat() {
    const chips = [{ key: 'all', label: 'الكل', n: state.requests.length }]
      .concat(cfg.statuses.map(s => ({ key: s.key, label: s.chip, n: statusCount(s.key) })))
      .filter(c => c.key === 'all' || c.n > 0);
    const list = state.requests
      .filter(r => filter === 'all' ? true
        : filter === 'waiting' ? (r.status !== 'cancelled' && MT.thread.unanswered(r))
        : r.status === filter)
      .filter(r => !q || (r.service + ' ' + r.id + ' ' + (r.client ? r.client.name : '') + ' ' + (r.notes || '')).toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => new Date(b.history[b.history.length - 1].at) - new Date(a.history[a.history.length - 1].at));

    const waitN = MT.thread ? MT.thread.waitingCount() : 0;
    const waitPill = waitN ? `<button type="button" class="wait-pill${filter === 'waiting' ? ' active' : ''}" data-act="filter" data-key="waiting">
        <span class="wp-ico">${ic('clock')}</span>
        <span class="wp-txt">بانتظار رد إبراهيم</span>
        <b>${waitN}</b>
      </button>` : '';
    return `<div class="page-head"><div><h2>الطلبات</h2><p>${activeCount()} طلب شغّال · ${statusCount('confirmed')} مؤكد</p></div></div>
      ${waitPill}
      <div class="chips">${chips.map(c => `<button class="chip ${filter === c.key ? 'active' : ''}" data-act="filter" data-key="${c.key}">${esc(c.label)} <b>${c.n}</b></button>`).join('')}</div>
      <div class="search">${ic('note')}<input id="q" type="search" placeholder="دوّر باسم الفندق أو رقم الطلب" value="${esc(q)}" /></div>
      ${list.length ? list.map(requestCard).join('') : `<div class="empty"><h3>ما في طلبات بهالحالة</h3><p>جرّب تبويب ثاني أو امسح البحث.</p></div>`}`;
  }

  /* ---------- tab 2: confirma ---------- */
  function viewConfirma() {
    const list = state.requests.filter(r => r.status === 'confirmed');
    if (!list.length) return `<div class="empty"><h3>ما في حجوزات مؤكدة</h3><p>أول ما يتأكد حجز بيطلع هون مع نص الكونفرما جاهز.</p></div>`;
    const head = `<div class="page-head"><div><h2>الكونفرما</h2><p>${confPending()} بانتظار «تم» من إبراهيم</p></div></div>`;
    return head + list.map(r => {
      const text = (r.confirma && r.confirma.text) || MT.confirma.forRequest(r, state.jobs);
      const done = r.confirma && r.confirma.doneAt;
      return `<article class="conf-card">
        <div class="conf-head">
          <div class="type-ico">${typeIc(r.type)}</div>
          <h3>${esc(r.service)}<br><span dir="ltr" style="font-weight:600;font-size:11px;color:#61708A">${esc(fmtRange(r))} · ${esc(r.id)}</span></h3>
          ${done ? `<span class="done-flag">تم · ${esc(cfg.roles[r.confirma.doneBy] ? cfg.roles[r.confirma.doneBy].label : r.confirma.doneBy)} · ${esc(clock(r.confirma.doneAt))}</span>` : pill('confirmed')}
        </div>
        ${MT.thread.ticksHtml(r, role)}
        ${(role === 'majed' && MT.thread && !MT.thread.hasJobPost(r)) ? `<button type="button" class="btn btn-gold btn-mini" data-tact="post-job" data-id="${r.id}" style="margin:8px 0 0">أنزل الشغلة المؤكدة عالمحادثة</button>` : ''}
        ${MT.thread ? MT.thread.html(r, 'req', role, { ctx: 'c' }) : ''}
        <pre class="conf-text" id="ct-${r.id}">${esc(text)}</pre>
        <div class="conf-actions">
          <button class="btn btn-navy btn-mini" data-act="copy-text" data-id="${r.id}">نسخ النص</button>
          ${!done && role === 'ibrahim' ? `<button class="btn btn-gold btn-mini" data-act="done" data-id="${r.id}">تم</button>` : ''}
          <button class="btn btn-ghost btn-mini" data-act="open" data-id="${r.id}">تفاصيل الطلب</button>
        </div>
      </article>`;
    }).join('');
  }

  /* ---------- tab 3: ödeme ---------- */
  function viewOdeme() {
    return MT.thread ? MT.thread.odemeView(role) : '';
  }

  /* ---------- tab 4: günlük iş ---------- */
  function viewGunluk() {
    const iso = tomorrowISO();
    const jobs = tomorrowJobs().sort((a, b) => a.time.localeCompare(b.time));
    const msg = MT.confirma.dailyMessage(jobs, iso);
    const head = `<div class="day-head"><div class="cal"><b>${p(iso).getDate()}</b><small>${AR_M[p(iso).getMonth()].slice(0, 4)}</small></div>
      <div><h3>شغل بكرا</h3><p><span dir="ltr">${esc(MT.confirma.fmtDate(iso))}</span> · ${jobs.length} مهمة</p></div></div>`;
    const list = jobs.length
      ? jobs.map(j => `<div class="job"><div class="time">${esc(j.time)}</div><div class="body" dir="ltr">
          <h4>${esc(j.title)}</h4>
          <p>${esc(j.from)} → ${esc(j.to)}${j.flight ? ' · ' + esc(j.flight) : ''}</p>
          <p>${j.pax} kişi${j.driver ? ' · ' + esc(j.driver) : ''}${j.price ? ' · ' + j.price + ' €' : ''}</p>
          <span class="tag" dir="rtl">${j.kind === 'arrival' ? 'استقبال' : j.kind === 'departure' ? 'توصيل' : j.kind === 'tour' ? 'جولة' : 'نقل'}</span>
          ${jobFlag(j)}
        </div></div>`).join('')
      : `<div class="empty"><h3>ما في شغل بكرا</h3><p>أول ما يتأكد حجز بتاريخ بكرا بيطلع هون.</p></div>`;
    return head + `<div style="height:12px"></div>` + list + `
      <div class="msg-box"><h3>${ic('note')} الرسالة الجاهزة (تركي)</h3><pre id="daily-msg">${esc(msg)}</pre>
        <button class="btn btn-gold btn-mini" data-act="copy-daily">نسخ الرسالة</button></div>`;
  }

  function jobFlag(j) {
    if (!MT.thread) return '';
    const n = (j.thread || []).length;
    const nw = MT.thread.newEditsFor(j, role);
    const chip = MT.thread.editChip(j, role);
    return `${chip}<button type="button" class="job-flag" dir="rtl" data-act="open-job" data-id="${j.id}">${ic('note')} محادثة${n ? ` <b>${n}</b>` : ''}${nw ? ` <i>· ${nw} جديد</i>` : ''}</button>`;
  }

  /* ---------- four chats, like Majed's WhatsApp groups ---------- */
  const CHATS = [
    { key: 'oteller',  name: 'Oteller',   ava: 'O', color: '#7A3E6E', sub: 'طلبات الفنادق' },
    { key: 'konfirma', name: 'Konfirma',  ava: 'K', color: '#1E8E5A', sub: 'تأكيدات الحجوزات' },
    { key: 'pay',      name: 'Ödeme',     ava: '€', color: '#166F4A', sub: 'الدفعات عبر رابط الدفع' },
    { key: 'gunluk',   name: 'günlük iş', ava: 'G', color: '#2C5F8A', sub: 'شغل اليوم' }
  ];
  const composeTarget = {};
  let mergedScroll = null;
  let lastChatKey = null;

  function chatKeyFromHash() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const [seg, id] = h.split('/');
    if (seg !== 'c' || !id) return null;
    const k = decodeURIComponent(id);
    if (CHATS.some(c => c.key === k)) return k;
    if (k === 'pay') return 'pay';
    if (k.indexOf('j-') === 0) return 'gunluk';
    if (k.indexOf('r-') === 0) {
      const r = state.requests.find(x => x.id === k.slice(2));
      return r && r.status === 'confirmed' ? 'konfirma' : 'oteller';
    }
    return 'oteller';
  }
  function itemsFor(key) {
    if (key === 'oteller') return (state.requests || []).filter(r => r.type === 'hotel');
    if (key === 'konfirma') return (state.requests || []).filter(r => r.status === 'confirmed');
    if (key === 'gunluk') return (state.jobs || []).slice().sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    return [];
  }
  function itemName(o) { return o.title || o.service || (o.client && o.client.name) || o.id; }
  function lastMsgOf(o) {
    const l = ((o && o.thread) || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at));
    return l.length ? l[l.length - 1] : null;
  }
  function lastAtOf(o) {
    const m = lastMsgOf(o);
    if (m) return m.at;
    if (o.history && o.history.length) return o.history[o.history.length - 1].at;
    if (o.date) return new Date(o.date + 'T' + (o.time || '00:00') + ':00').toISOString();
    return null;
  }
  function unreadFor(o) {
    if (!o) return 0;
    const other = role === 'majed' ? 'ibrahim' : 'majed';
    const seen = o.seen && o.seen[role];
    return ((o.thread) || []).filter(m => m.by === other && (!seen || new Date(m.at) > new Date(seen))).length;
  }
  function initialOf(s) { return String(s || '?').trim().charAt(0); }
  function avaColor(k) { let h = 0; const t = String(k); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return `hsl(${h} 40% 42%)`; }
  function timeShort(iso) {
    if (!iso) return '';
    const d = new Date(iso), n = new Date();
    const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    if (d.toDateString() === n.toDateString()) return hh + ':' + mm;
    const y = new Date(n.getTime()); y.setDate(n.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'أمس';
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function oneLine(t) { return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 90); }
  function backIc() { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 4.6 16.9 12l-8.3 7.4-1.3-1.5L13.9 12 7.3 6.1z"/></svg>`; }
  function roleLabel() { return (cfg.roles[role] && cfg.roles[role].label) || role; }
  function payTotals() {
    let rec = 0, exp = 0, n = 0;
    (state.requests || []).forEach(r => {
      const list = MT.thread.linkPayments(r) || [];
      if (!list.length) return;
      rec += MT.thread.received(r) || 0;
      exp += MT.thread.expectedTotal(r) || 0;
      n += list.length;
    });
    return { rec, exp, rem: Math.max(0, exp - rec), n };
  }
  function payUnread() {
    if (role !== 'ibrahim') return 0;
    let n = 0;
    (state.requests || []).forEach(r => (MT.thread.linkPayments(r) || []).forEach(li => { if (!li.seen) n++; }));
    return n;
  }
  function lastPayAt() {
    let at = null;
    (state.requests || []).forEach(r => (MT.thread.linkPayments(r) || []).forEach(li => { if (!at || new Date(li.at) > new Date(at)) at = li.at; }));
    return at;
  }

  /* ---------- hotel photo pages (videos/hotels) ---------- */
  const HOTEL_PAGES = [
    { page: 'wish-more-sisli', names: ['wish more', 'ويش مور'], variants: [
      { page: 'wish-more-family', room: ['family', 'عائلية'] },
      { page: 'wish-more-premium', room: ['premium', 'بريميوم'] }] },
    { page: null, names: ['anthill', 'انتهل'], variants: [
      { page: 'anthill-city-view', room: ['city', 'مدينة'] },
      { page: 'anthill-sea-view', room: ['sea', 'بحر'] }] },
    { page: 'cvk-park-bosphorus', names: ['cvk'], variants: [
      { page: 'cvk-terrace-suite', room: ['terrace', 'تراس'] }] },
    { page: 'doubletree-oldtown', names: ['doubletree', 'دبل تري'] },
    { page: 'sofitel-taksim', names: ['sofitel', 'سوفيتيل'] },
    { page: 'marriott-fulya', names: ['fulya', 'فوليا'] },
    { page: 'marriott-vadistanbul', names: ['vadistanbul', 'وادي اسطنبول'] },
    { page: 'radisson-blu-sisli', names: ['radisson', 'راديسون'] },
    { page: 'ramada-encore-sisli', names: ['ramada', 'رمادا'] },
    { page: 'erboy-sirkeci', names: ['erboy', 'إربوي'] },
    { page: 'hilton-bomonti', names: ['hilton', 'هيلتون'] },
    { page: 'holiday-inn-bursa', names: ['holiday inn'] },
    { page: 'karinna-uludag', names: ['karinna', 'كارينا'] },
    { page: 'bof-uludag', names: ['bof'] },
    { page: 'burdock-hotel-istanbul', names: ['burdock', 'بردوك'] },
    { page: 'elysium-taksim', names: ['elysium', 'إليزيوم'] },
    { page: 'mandala-karakoy', names: ['mandala', 'ماندالا'] },
    { page: 'mayar', names: ['mayar', 'ميار'] },
    { page: 'rayelin-taksim', names: ['rayelin', 'رايلين'] },
    { page: 'root-karakoy', names: ['root'] },
    { page: 'the-haze-karakoy', names: ['haze'] },
    { page: 'wame-suite-nisantasi', names: ['wame', 'ويم'] },
    { page: 'aliee-istanbul', names: ['aliee', 'عاليه'] }
  ];
  function normName(x) {
    return String(x || '').toLowerCase()
      .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^0-9a-z\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function hotelUrl(pg) { return 'https://majedtravel.github.io/videos/hotels/' + pg + '.html'; }
  function hotelPageFor(r) {
    if (!r || r.type !== 'hotel' || !r.service) return null;
    const svc = normName(r.service), room = normName(r.room || '');
    for (const h of HOTEL_PAGES) {
      if (!h.names.some(a => svc.includes(normName(a)))) continue;
      if (h.variants) {
        const v = h.variants.find(x => x.room.some(k => room.includes(normName(k))));
        if (v) return hotelUrl(v.page);
        if (!h.page) return null;
      }
      return h.page ? hotelUrl(h.page) : null;
    }
    return null;
  }
  function hotelLinkHtml(r) {
    const u = hotelPageFor(r);
    if (!u) return '';
    return `<a class="hotel-link" href="${esc(u)}" target="_blank" rel="noopener">
      <span class="hl-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v9l4.5-4.5 3.5 3.5 3-3L20 15V6Zm4 2.5A1.8 1.8 0 1 0 8 12a1.8 1.8 0 0 0 0-3.5Z"/></svg></span>
      <span class="hl-t"><b>صور الغرفة والفندق</b><i>تفتح صفحة الفندق على موقعنا</i></span>
      <span class="hl-go">›</span>
    </a>`;
  }

  /* ---------- cards inside a chat ---------- */
  function reqCardHtml(o, key) {
    const pax = o.pax ? [o.pax.adults ? o.pax.adults + ' كبار' : '', o.pax.children ? o.pax.children + ' أطفال' : '', o.pax.rooms > 1 ? o.pax.rooms + ' غرف' : ''].filter(Boolean).join(' · ') : '';
    const buy = o.supplier ? o.supplier.perNight : null;
    const sell = o.sale ? (o.sale.perNight || o.sale.total) : (o.price || null);
    const price = (buy || sell) ? `${buy ? 'شراء ' + buy + ' €' : ''}${buy && sell ? ' · ' : ''}${sell ? 'بيع ' + sell + ' €' : ''}` : '';
    return `<div class="reqcard">
      <div class="rc-top">${pill(o.status)}<span class="rc-date" dir="ltr">${esc(fmtRange(o))}</span></div>
      <div class="rc-meta">${esc(o.room || '')}${o.room && pax ? ' · ' : ''}${esc(pax)}</div>
      ${price ? `<div class="rc-price">${esc(price)}</div>` : ''}
      ${hotelLinkHtml(o)}
      <div class="rc-act">
        <button type="button" class="btn btn-ghost btn-mini" data-act="open" data-id="${esc(o.id)}">تفاصيل الطلب</button>
        <button type="button" class="btn btn-ghost btn-mini" data-tact="reply-to" data-id="${esc(o.id)}" data-chat="${key}">ردّ على هالطلب</button>
      </div>
    </div>`;
  }
  function jobCardHtml(j) {
    const k = j.kind === 'arrival' ? 'استقبال' : j.kind === 'departure' ? 'توصيل' : j.kind === 'tour' ? 'جولة' : 'نقل';
    const bits = [j.time, k, j.from && j.to ? j.from + ' → ' + j.to : '', j.flight || '', j.driver ? 'السائق ' + j.driver : '', j.price ? j.price + ' €' : ''].filter(Boolean);
    return `<div class="reqcard jobcard">
      <div class="rc-top"><span class="tag">${esc(k)}</span><span class="rc-date" dir="ltr">${esc(j.date || '')}</span></div>
      <div class="rc-meta" dir="ltr">${esc(bits.join(' · '))}</div>
      <div class="rc-act"><button type="button" class="btn btn-ghost btn-mini" data-act="open-job" data-id="${esc(j.id)}">تفاصيل الشغلة</button>
      <button type="button" class="btn btn-ghost btn-mini" data-tact="reply-to" data-id="${esc(j.id)}" data-chat="gunluk">ردّ</button></div>
    </div>`;
  }
  function otelExtras(o) {
    const out = [];
    if (!MT.thread) return '';
    const ot = MT.thread.offerTickHtml(o, role);
    if (ot) out.push(ot);
    const pc = MT.thread.payCard(o, role);
    if (pc) out.push(pc);
    if (MT.thread.unanswered(o)) out.push(`<div class="chat-note">لسا ما ردّ إبراهيم على آخر رسالة</div>`);
    return out.join('');
  }
  function konfirmaExtras(o) {
    if (!MT.thread) return '';
    const out = [];
    const ticks = MT.thread.ticksHtml(o, role);
    if (ticks) out.push(`<div class="syscard"><div class="sc-t">تأكيد الشغلة</div>${ticks}</div>`);
    const text = (o.confirma && o.confirma.text) || MT.confirma.forRequest(o, state.jobs);
    out.push(`<div class="syscard"><div class="sc-t">نص الكونفرما</div><pre class="conf-text" id="ct-${esc(o.id)}">${esc(text)}</pre>
      <button type="button" class="btn btn-navy btn-mini" data-act="copy-text" data-id="${esc(o.id)}" style="margin-top:6px">نسخ النص</button></div>`);
    const pc = MT.thread.payCard(o, role);
    if (pc) out.push(pc);
    return out.join('');
  }
  function groupHtml(key, o) {
    const isJob = key === 'gunluk';
    const kind = isJob ? 'job' : 'req';
    const pre = isJob ? jobCardHtml(o) : reqCardHtml(o, key);
    const extra = isJob ? '' : (key === 'konfirma' ? konfirmaExtras(o) : otelExtras(o));
    const wait = !isJob && MT.thread && MT.thread.unanswered(o);
    return `<div class="grp">
      <div class="grp-head">
        <span class="grp-ava" style="background:${avaColor(o.id)}">${esc(initialOf(itemName(o)))}</span>
        <span class="grp-nm">${esc(itemName(o))}</span>
        <span class="grp-id">${esc(o.id)}</span>
        ${wait ? '<span class="chwait">بانتظار رد إبراهيم</span>' : ''}
      </div>
      ${MT.thread.html(o, kind, role, { ctx: 'm', logOnly: true, pre, extra })}
    </div>`;
  }
  function composerHtml(key, items) {
    if (!items.length) return '';
    const sel = composeTarget[key];
    const cur = items.find(x => x.id === sel) || items[items.length - 1];
    composeTarget[key] = cur.id;
    return `<form class="chat-compose merged" data-tact="compose" data-owner="${key === 'gunluk' ? 'job' : 'req'}" data-id="${esc(cur.id)}" data-ctx="m" autocomplete="off">
      <div class="cmp-target">
        <span class="cmp-lbl">بتكتب عن</span>
        <select name="target" data-tact="cmp-target" data-chat="${key}">
          ${items.map(o => `<option value="${esc(o.id)}"${o.id === cur.id ? ' selected' : ''}>${esc(itemName(o))}</option>`).join('')}
        </select>
      </div>
      <textarea name="text" rows="2" placeholder="اكتب رسالة… (بتنحفظ بالمحادثة، وتنعدل بأي وقت)"></textarea>
      <div class="chat-row">
        <button type="button" class="chat-price-btn" data-tact="price-toggle">💰 إضافة سعر</button>
        <span class="chat-hint">بتنكتب باسم ${esc(roleLabel())}</span>
        <button type="submit" class="btn btn-gold btn-mini">إرسال</button>
      </div>
      <div class="chat-price-fields" hidden>
        <label>سعر الشراء<input name="buy" type="number" inputmode="decimal" min="0" step="1" placeholder="0" /></label>
        <label>سعر البيع<input name="sell" type="number" inputmode="decimal" min="0" step="1" placeholder="0" /></label>
        <label>على<select name="per"><option value="night">الليلة</option><option value="total">الإجمالي</option></select></label>
      </div>
    </form>`;
  }
  function mergedChat(key) {
    const meta = CHATS.find(c => c.key === key) || CHATS[0];
    const items = itemsFor(key).slice().sort((a, b) => new Date(lastAtOf(a) || 0) - new Date(lastAtOf(b) || 0));
    const waitN = key === 'oteller' ? items.filter(o => MT.thread && MT.thread.unanswered(o)).length : 0;
    const sub = key === 'oteller' ? `${items.length} طلب${waitN ? ' · ' + waitN + ' بانتظار الرد' : ''}`
      : key === 'konfirma' ? `${items.length} مؤكد`
      : key === 'gunluk' ? `${items.length} مهمة` : meta.sub;
    const stream = items.length ? items.map(o => groupHtml(key, o)).join('')
      : `<div class="empty"><h3>ما في شي هون بعد</h3><p>${esc(meta.sub)}</p></div>`;
    return `<div class="chatscreen">
      <div class="chat-top">
        <a class="chat-back" href="#/" aria-label="رجوع">${backIc()}</a>
        <span class="ava sm" style="background:${meta.color}">${meta.ava}</span>
        <span class="chat-ttl"><b>${esc(meta.name)}</b><i>${esc(sub)}</i></span>
      </div>
      <div class="merged" id="merged">${stream}</div>
      ${composerHtml(key, items)}
    </div>`;
  }
  function payChat() {
    const pt = payTotals();
    return `<div class="chatscreen">
      <div class="chat-top">
        <a class="chat-back" href="#/" aria-label="رجوع">${backIc()}</a>
        <span class="ava sm" style="background:#166F4A">€</span>
        <span class="chat-ttl"><b>Ödeme · الدفعات</b><i>الدفعات اللي انقبضت عبر رابط الدفع</i></span>
      </div>
      <div class="merged paychat">${MT.thread.odemeView(role)}<p class="paychat-note">هون بس الدفعات اللي انقبضت عبر رابط الدفع. أي قبض نقدي أو تحويل بينحفظ بملف الطلب نفسه.</p></div>
    </div>`;
  }
  function chatRow(o) {
    return `<a class="chrow" href="#/c/${encodeURIComponent(o.key)}">
      <span class="ava" style="background:${o.color}">${esc(o.ava)}</span>
      <span class="chmid">
        <span class="chtop"><b>${esc(o.name)}</b><i class="chtime">${esc(o.at ? timeShort(o.at) : '')}</i></span>
        <span class="chbot"><span class="chprev">${esc(o.sub || '')}</span>${o.badge ? `<i class="chbadge">${o.badge > 9 ? '9+' : o.badge}</i>` : ''}</span>
        ${o.waitText ? `<span class="chwait">${esc(o.waitText)}</span>` : ''}
      </span>
    </a>`;
  }
  function chatsView() {
    const rows = CHATS.map(c => {
      if (c.key === 'pay') {
        const pt = payTotals();
        return { key: 'pay', name: 'الدفعات · Ödeme', ava: '€', color: c.color, at: lastPayAt(), badge: payUnread(),
          sub: pt.n ? `المقبوض ${MT.thread.money(pt.rec)} · الباقي ${MT.thread.money(pt.rem)}` : 'ما في دفعات بعد' };
      }
      const items = itemsFor(c.key);
      const last = items.map(o => ({ o, m: lastMsgOf(o) })).filter(x => x.m).sort((a, b) => new Date(b.m.at) - new Date(a.m.at))[0];
      const badge = items.reduce((n, o) => n + unreadFor(o), 0);
      const waitN = items.filter(o => MT.thread && MT.thread.unanswered(o)).length;
      let prev = c.sub;
      if (last) prev = (last.m.by === role ? 'أنت: ' : '') + (oneLine(last.m.text) || (last.m.price ? 'سعر' : ''));
      else if (items.length) prev = items.length + (c.key === 'gunluk' ? ' مهمة' : ' طلب');
      return { key: c.key, name: c.name, ava: c.ava, color: c.color, at: last ? last.m.at : null, badge, sub: prev,
        waitText: (c.key === 'oteller' && waitN) ? waitN + ' بانتظار الرد' : '' };
    });
    const waitAll = itemsFor('oteller').filter(o => MT.thread && MT.thread.unanswered(o)).length;
    return `<div class="chats">
      <div class="chats-head"><div><h2>المحادثات</h2><p>أربع محادثات · ماجد وإبراهيم${waitAll ? ' · ' + waitAll + ' طلب بانتظار الرد' : ''}</p></div></div>
      <div class="chatlist">${rows.map(chatRow).join('')}</div>
    </div>`;
  }
  function chatScreen(key) {
    if (key === 'pay') return payChat();
    return mergedChat(key);
  }

  /* ---------- request sheet ---------- */
  function sheetHtml(r) {
    const t = cfg.types[r.type] || cfg.types.hotel;
    const pay = r.payment || {};
    const conf = (r.confirma && r.confirma.text) || MT.confirma.forRequest(r, state.jobs);
    const done = r.confirma && r.confirma.doneAt;
    const opts = cfg.statuses.map(s => `<option value="${s.key}" ${r.status === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('');
    const tl = (r.history || []).slice().reverse().map(h => `<li class="tl-item"><div class="t">${esc(h.text)}</div><div class="d">${esc(cfg.roles[h.actor] ? cfg.roles[h.actor].label : h.actor)} · ${esc(ago(h.at))} · ${esc(clock(h.at))}</div></li>`).join('');
    return `
      <h2 class="detail-title" id="sheet-title">${esc(r.service)}</h2>
      <p class="detail-sub">${esc(r.id)} · ${esc(t.label)} · <span dir="ltr">${esc(fmtRange(r))}</span></p>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pill(r.status)}${done ? `<span class="done-flag">تم · ${esc(cfg.roles[r.confirma.doneBy] ? cfg.roles[r.confirma.doneBy].label : '')}</span>` : ''}${MT.thread ? MT.thread.editChip(r, role, true) : ''}</div>
      <dl class="dl">
        <dt>الزبون</dt><dd>${esc(r.client.name)} · <span dir="ltr">${esc(r.client.phone)}</span></dd>
        <dt>إيميل</dt><dd dir="ltr" style="text-align:right">${esc(r.client.email)}</dd>
        <dt>الأشخاص</dt><dd>${r.pax.adults} كبار${r.pax.children ? ' + ' + r.pax.children + (r.pax.children === 1 ? ' طفل' : ' أطفال') : ''}${r.pax.rooms ? ' · ' + r.pax.rooms + ' غرفة' : ''}</dd>
        <dt>الغرفة</dt><dd>${esc(r.room || '—')}${r.board ? ' · ' + esc(r.board) : ''}</dd>
        ${r.supplier ? `<dt>الشراء</dt><dd><span dir="ltr">${r.supplier.perNight} €</span> / ليلة</dd>` : ''}
        ${r.sale ? `<dt>البيع</dt><dd>${r.sale.perNight ? `<span dir="ltr">${r.sale.perNight} €</span> / ليلة` : `<span dir="ltr">${(r.sale.total || 0)} €</span> إجمالي`}</dd>` : ''}
        ${r.deposit ? `<dt>الدفعة</dt><dd><span dir="ltr">${r.deposit} €</span></dd>` : ''}
      </dl>

      ${MT.thread ? MT.thread.html(r, 'req', role, { ctx: 's' }) : ''}

      ${MT.thread && MT.thread.offerTickHtml ? MT.thread.offerTickHtml(r, role) : ''}

      ${(r.status === 'confirmed' && MT.thread) ? `<div class="sect">تأكيد الشغلة</div>${MT.thread.ticksHtml(r, role)}` : ''}

      <div class="sect">تغيير الحالة</div>
      <div class="two-col">
        <select id="st-select">${opts}</select>
        <button class="btn btn-navy" data-act="save-status" data-id="${r.id}">حفظ الحالة</button>
      </div>

      <div class="sect">تعديل الطلب</div>
      <div class="two-col">
        <div class="field"><label>الوصول</label><input type="date" id="ed-in" value="${esc(r.dates.in || '')}" /></div>
        <div class="field"><label>المغادرة</label><input type="date" id="ed-out" value="${esc(r.dates.out || '')}" /></div>
      </div>
      ${r.type === 'hotel' ? `<div class="two-col">
        <div class="field"><label>سعر الشراء / ليلة</label><input type="number" id="ed-sup" value="${r.supplier ? r.supplier.perNight : ''}" /></div>
        <div class="field"><label>سعر البيع / ليلة</label><input type="number" id="ed-sale" value="${r.sale ? r.sale.perNight : ''}" /></div>
      </div>` : ''}
      <div class="field"><label>ملاحظات</label><textarea id="ed-notes">${esc(r.notes || '')}</textarea></div>
      <button class="btn btn-ghost" data-act="save-edit" data-id="${r.id}">حفظ التعديل</button>

      ${MT.thread ? MT.thread.paySection(r, role) : ''}

      <div class="sect">نص الكونفرما</div>
      <pre class="conf-text" style="border:1px solid var(--line);border-radius:12px">${esc(conf)}</pre>
      <div class="sheet-actions">
        <button class="btn btn-navy btn-mini" data-act="copy-conf" data-id="${r.id}">نسخ الكونفرما</button>
        ${role === 'majed' && ['price_received', 'replied_client'].includes(r.status) ? `<button class="btn btn-gold btn-mini" data-act="send-client" data-id="${r.id}">أُرسل للزبون</button>` : ''}
        ${role === 'majed' && r.status === 'sent_to_client' ? `<button class="btn btn-ok btn-mini" data-act="confirm" data-id="${r.id}">مؤكد</button>` : ''}
        ${role === 'majed' && r.status !== 'cancelled' ? `<button class="btn btn-danger btn-mini" data-act="cancel" data-id="${r.id}">إلغاء</button>` : ''}
        ${role === 'ibrahim' && !done && r.status === 'confirmed' ? `<button class="btn btn-gold btn-mini" data-act="done" data-id="${r.id}">تم</button>` : ''}
      </div>

      <div class="sect">سجل التغييرات</div>
      <ul class="timeline">${tl}</ul>
      <div style="height:6px"></div>
    `;
  }

  function jobSheetHtml(j) {
    const r = j.requestId ? byId(j.requestId) : null;
    const kindTxt = j.kind === 'arrival' ? 'استقبال' : j.kind === 'departure' ? 'توصيل' : j.kind === 'tour' ? 'جولة' : 'نقل';
    return `
      <h2 class="detail-title" id="sheet-title">${esc(j.title)}</h2>
      <p class="detail-sub">${esc(j.id)}${r ? ' · ' + esc(r.id) : ''} · <span dir="ltr">${esc(j.date)} · ${esc(j.time)}</span></p>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="status-pill" data-status="confirmed">${kindTxt}</span>${MT.thread ? MT.thread.editChip(j, role, true) : ''}</div>
      <dl class="dl">
        <dt>الوقت</dt><dd dir="ltr" style="text-align:right">${esc(j.time)}</dd>
        <dt>المسار</dt><dd dir="ltr" style="text-align:right">${esc(j.from || '—')} → ${esc(j.to || '—')}</dd>
        ${j.flight ? `<dt>الرحلة</dt><dd dir="ltr" style="text-align:right">${esc(j.flight)}</dd>` : ''}
        <dt>الأشخاص</dt><dd>${j.pax || '—'}</dd>
        <dt>السائق</dt><dd>${esc(j.driver || '—')}</dd>
        <dt>السعر</dt><dd dir="ltr" style="text-align:right">${j.price ? j.price + ' €' : '—'}</dd>
      </dl>

      ${MT.thread ? MT.thread.html(j, 'job', role) : ''}

      <div class="sect">تعديل الشغلة</div>
      <div class="two-col">
        <div class="field"><label>الوقت</label><input id="job-time" type="time" value="${esc(j.time || '')}" /></div>
        <div class="field"><label>السعر (€)</label><input id="job-price" type="number" min="0" value="${j.price || ''}" /></div>
      </div>
      <div class="field"><label>السائق</label><input id="job-driver" value="${esc(j.driver || '')}" /></div>
      <button class="btn btn-ghost" data-act="save-job" data-id="${j.id}">حفظ التعديل</button>
      <div class="sheet-actions">${r ? `<button class="btn btn-navy btn-mini" data-act="open" data-id="${r.id}">ملف الطلب</button>` : ''}</div>
      <div style="height:6px"></div>`;
  }

  function openSheet(id, keepSeen) {
    const r = byId(id);
    if (!r) return;
    $('#sheet-body').innerHTML = sheetHtml(r);
    const sh = $('#sheet');
    sh.hidden = false; sh.dataset.id = id; sh.dataset.kind = 'req';
    document.body.style.overflow = 'hidden';
    const lg = document.querySelector(`[data-chatlog="${id}"][data-ctx="s"]`);
    if (lg) lg.scrollTop = lg.scrollHeight;
    if (!keepSeen && MT.thread) { MT.thread.markSeen(r, role); save(); }
  }
  function openJobSheet(id) {
    const j = (state.jobs || []).find(x => x.id === id);
    if (!j) return;
    $('#sheet-body').innerHTML = jobSheetHtml(j);
    const sh = $('#sheet');
    sh.hidden = false; sh.dataset.id = id; sh.dataset.kind = 'job';
    document.body.style.overflow = 'hidden';
    const lgj = document.querySelector(`[data-chatlog="${id}"][data-ctx="s"]`);
    if (lgj) lgj.scrollTop = lgj.scrollHeight;
    if (MT.thread) { MT.thread.markSeen(j, role); save(); }
  }
  function closeSheet() {
    $('#sheet').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------- alerts panel ---------- */
  function refreshAlerts() {
    alerts = MT.alerts.compute(state);
    renderChrome();
    if (!$('#alerts').hidden) renderAlerts();
  }
  function renderAlerts() {
    const body = $('#alerts-body');
    if (!alerts.length) {
      body.innerHTML = `<div class="empty"><h3>ما في تنبيهات</h3><p>كل الطلبات ماشية بوقتها.</p></div>`;
      return;
    }
    const mine = alerts.filter(a => a.target === role);
    const theirs = alerts.filter(a => a.target !== role);
    body.innerHTML = mine.concat(theirs).map(a => {
      const icon = a.level === 'edit' ? ic('edit') : ic('warn');
      const forMe = a.target === role;
      return `<div class="alert-item" data-level="${a.level}">
        <div class="ico">${icon}</div>
        <div class="txt"><b>${esc(a.title)}</b>
          <span class="alert-for ${forMe ? 'me' : 'them'}">${forMe ? 'لك' : 'للطرف التاني'}</span>
          <p>${esc(a.body)}</p><time>${esc(ago(a.since))}</time>
          <div style="margin-top:6px"><button class="link-btn" data-act="goto" data-id="${a.requestId}">افتح الطلب ←</button></div>
        </div>
      </div>`;
    }).join('') + `<button class="btn btn-ghost" style="width:100%;justify-content:center" data-act="mark-alerts">تم الاطلاع على الكل</button>`;
  }
  function openAlerts() {
    renderAlerts();
    $('#alerts').hidden = false;
    document.body.style.overflow = 'hidden';
    if (MT.notify.permission() === 'default') MT.notify.ask();
  }

  /* ---------- install (PWA) ---------- */
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function installSheet() {
    const ios = isIOS();
    const body = $('#install-body');
    body.innerHTML = `
      <div class="install-hero"><img src="assets/img/icon-192.png" alt="" /><p>نزّل «طلبات وكونفرما» على الموبايل — يفتح مثل التطبيق، وإشعاراته توصل على الجهاز.</p></div>
      ${ios ? `<ol class="steps">
        <li>افتح الموقع بـ <b>Safari</b>.</li>
        <li>اضغط زر المشاركة <b>⬆️</b> تحت.</li>
        <li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>
        <li>اضغط <b>«إضافة»</b> — بيصير أيقونة على شاشتك.</li>
      </ol>
      <div class="hint">على الآيفون الإشعارات بتشتغل <b>بس بعد التثبيت</b> (iOS 16.4 وأحدث)، ولازم تسمح فيها من داخل التطبيق.</div>`
      : `<ol class="steps">
        <li>افتح الموقع بـ <b>Chrome</b> على أندرويد.</li>
        <li>إذا طلع زر «تثبيت» اضغطه، أو من قائمة <b>⋮</b> اختار <b>«تثبيت التطبيق» / Install app</b>.</li>
        <li>الأيقونة بتطلع على الشاشة الرئيسية وبتفتح بدون شريط المتصفح.</li>
      </ol>
      <div class="hint">إذا الزر ما طلع: تأكد إنك فاتح الموقع على <b>https</b> (أو localhost) — التثبيت ما يشتغل على رابط http عادي.</div>`}
      <div class="sheet-actions">
        <button class="btn btn-gold" data-act="ask-notify">فعّل الإشعارات</button>
        <button class="btn btn-ghost" data-close="install">إغلاق</button>
      </div>
      <p class="hint" style="margin-top:12px">الإشعارات بتوصل على الجهاز لما التطبيق مفتوح أو مثبّت. الإشعارات بالخلفية (التطبيق مسكّر) بتحتاج ربط خدمة إشعارات مجانية (Firebase) — المرحلة الثانية.</p>
      <button class="link-btn" data-act="reset-demo" style="margin-top:8px">إعادة ضبط البيانات التجريبية</button>
    `;
    $('#install').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  async function doInstall() {
    if (installEvent) {
      installEvent.prompt();
      try {
        const res = await installEvent.userChoice;
        if (res && res.outcome === 'accepted') toast('تم التثبيت');
      } catch (_) {}
      installEvent = null;
      return;
    }
    installSheet();
  }

  /* ---------- events ---------- */
  function bind() {
    document.addEventListener('click', async (e) => {
      const roleBtn = e.target.closest('.role-switch button');
      if (roleBtn) {
        role = roleBtn.dataset.role;
        state.settings.role = role;
        await save(); render(); refreshAlerts();
        try { await MT.alerts.dispatch(state); } catch (_) {}
        toast(role === 'majed' ? 'وضع ماجد' : 'وضع إبراهيم');
        return;
      }
      const tabBtn = e.target.closest('.tab');
      if (tabBtn) {
        tab = tabBtn.dataset.tab;
        location.hash = '#/' + tab;
        render();
        return;
      }
      const closer = e.target.closest('[data-close]');
      if (closer) {
        const id = closer.dataset.close;
        $('#' + id).hidden = true;
        document.body.style.overflow = '';
        return;
      }
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act, id = t.dataset.id;
      const r = id ? byId(id) : null;

      if (act === 'lfilter') { listFilter = listFilter === 'waiting' ? 'all' : 'waiting'; render(); }
      else if (act === 'filter') { filter = t.dataset.key; render(); }
      else if (act === 'open' || act === 'goto') {
        if (act === 'goto') { $('#alerts').hidden = true; tab = 'talabat'; location.hash = '#/talabat'; render(); }
        openSheet(id);
        setTimeout(() => { const c = $('#card-' + id); if (c) c.classList.add('flash'); }, 60);
      }
      else if (act === 'open-chat') {
        openSheet(id);
        setTimeout(() => { const c = document.querySelector(`[data-chat="${id}"][data-ctx="s"]`); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 90);
      }
      else if (act === 'open-job') { openJobSheet(id); }
      else if (act === 'save-job') {
        const j = (state.jobs || []).find(x => x.id === id);
        if (!j) return;
        const nt = $('#job-time').value || j.time;
        const np = Number($('#job-price').value) || 0;
        const nd = $('#job-driver').value || '';
        if (nt !== j.time || np !== j.price || nd !== (j.driver || '')) {
          const bits = [];
          if (nt !== j.time) bits.push(`الوقت ${j.time} ← ${nt}`);
          if (np !== j.price) bits.push(`السعر ${j.price || '—'} ← ${np || '—'}`);
          if (nd !== (j.driver || '')) bits.push(`السائق ${j.driver || '—'} ← ${nd || '—'}`);
          j.time = nt; j.price = np; j.driver = nd;
          j.editedAt = new Date().toISOString(); j.editedBy = role;
          if (MT.thread) MT.thread.pushSystem(j, role, 'تعديل الشغلة: ' + bits.join(' · '));
          await save(); refreshAlerts(); render(); openJobSheet(id);
          toast('انحفظ التعديل — انحط «معدّل» ووصل تنبيه للطرف التاني');
        } else { toast('ما تغيّر شي'); }
      }
      else if (act === 'send-client') { setStatus(r, 'sent_to_client', role); await save(); closeSheet(); render(); toast('تم — الطلب صار «أُرسل للزبون»'); }
      else if (act === 'confirm') { setStatus(r, 'confirmed', role); await save(); closeSheet(); render(); toast('تم التأكيد — صار بالكونفرما'); }
      else if (act === 'cancel') { setStatus(r, 'cancelled', role); await save(); closeSheet(); render(); toast('أُلغي الطلب'); }
      else if (act === 'viewed') { setStatus(r, 'viewed_by_ibrahim', role); await save(); render(); toast('سجّلنا المشاهدة'); }
      else if (act === 'save-status') {
        const val = $('#st-select').value;
        setStatus(r, val, role);
        await save(); closeSheet(); render(); toast('تغيّرت الحالة');
      }
      else if (act === 'save-edit') {
        const before = JSON.stringify([r.dates, r.notes, r.supplier, r.sale]);
        const oldIn = r.dates.in, oldOut = r.dates.out, oldNotes = r.notes || '';
        const oldSup = r.supplier ? r.supplier.perNight : null, oldSale = r.sale ? r.sale.perNight : null;
        r.dates.in = $('#ed-in').value || r.dates.in;
        r.dates.out = $('#ed-out').value || r.dates.out;
        r.notes = $('#ed-notes').value;
        if ($('#ed-sup')) r.supplier = { perNight: Number($('#ed-sup').value) || 0, currency: 'EUR' };
        if ($('#ed-sale')) r.sale = { perNight: Number($('#ed-sale').value) || 0, currency: 'EUR' };
        if (JSON.stringify([r.dates, r.notes, r.supplier, r.sale]) !== before) {
          const bits = [];
          if (r.dates.in !== oldIn || r.dates.out !== oldOut) bits.push(`التواريخ ${oldIn}→${oldOut} صارت ${r.dates.in}→${r.dates.out}`);
          if (r.supplier && r.supplier.perNight !== oldSup) bits.push(`سعر الشراء ${oldSup == null ? '—' : oldSup} ← ${r.supplier.perNight}`);
          if (r.sale && r.sale.perNight !== oldSale) bits.push(`سعر البيع ${oldSale == null ? '—' : oldSale} ← ${r.sale.perNight}`);
          if ((r.notes || '') !== oldNotes) bits.push('تعديل الملاحظات');
          r.editedAt = new Date().toISOString();
          r.editedBy = role;
          log(r, role, 'edit', 'تعديل على الطلب: ' + bits.join(' · '));
        }
        await save(); refreshAlerts(); openSheet(id); toast('انحفظ التعديل');
      }
      else if (act === 'copy-link') { copy(r.payment.link, 'انتسخ رابط الدفع'); }
      else if (act === 'copy-text') { copy((r.confirma && r.confirma.text) || MT.confirma.forRequest(r, state.jobs), 'انتسخ نص الكونفرما'); }
      else if (act === 'copy-conf') { copy((r.confirma && r.confirma.text) || MT.confirma.forRequest(r, state.jobs), 'انتسخ الكونفرما'); }
      else if (act === 'copy-daily') { copy($('#daily-msg').textContent, 'انتسخت رسالة شغل بكرا'); }
      else if (act === 'done') {
        r.confirma = { text: MT.confirma.forRequest(r, state.jobs), doneAt: new Date().toISOString(), doneBy: role };
        log(r, role, 'done', 'تم — استلم الكونفرما');
        await save(); closeSheet(); render(); toast('تم — إبراهيم استلم');
      }
      else if (act === 'mark-alerts') {
        alerts.forEach(a => { state.alertsRead[a.key] = new Date().toISOString(); });
        await save(); refreshAlerts(); renderAlerts(); toast('تم الاطلاع');
      }
      else if (act === 'reset-demo') {
        state = await S.resetDemo(); role = 'majed'; filter = 'all'; q = '';
        if (MT.thread && MT.thread.migrate(state)) await S.save(state);
        $('#install').hidden = true; document.body.style.overflow = '';
        refreshAlerts(); render(); toast('رجعنا البيانات التجريبية');
      }
      else if (act === 'ask-notify') {
        const res = await MT.notify.ask();
        toast(res === 'granted' ? 'الإشعارات مفعّلة' : res === 'denied' ? 'الإشعارات مرفوضة من إعدادات المتصفح' : 'ما تفعّلت');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'q') { q = e.target.value; const v = $('#view'); v.innerHTML = viewTalabat(); const inp = $('#q'); inp.focus(); inp.setSelectionRange(q.length, q.length); }
    });

    $('#btn-alerts').addEventListener('click', openAlerts);
    $('#btn-install').addEventListener('click', doInstall);
    $('#btn-lock').addEventListener('click', () => {
      sessionStorage.removeItem(cfg.auth.sessionKey);
      showGate();
    });

    const gf = $('#gate-form');
    if (gf) gf.addEventListener('submit', (e) => {
      e.preventDefault();
      const pass = $('#gate-pass').value;
      if (signIn(pass)) { hideGate(); $('#gate-err').hidden = true; start(); }
      else { $('#gate-err').hidden = false; $('#gate-pass').select(); }
    });
    const eye = $('#gate-eye');
    if (eye) eye.addEventListener('click', () => {
      const i = $('#gate-pass');
      i.type = i.type === 'password' ? 'text' : 'password';
      eye.textContent = i.type === 'password' ? 'إظهار' : 'إخفاء';
    });

    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
    window.addEventListener('appinstalled', () => { installEvent = null; toast('تم التثبيت'); });
    window.addEventListener('hashchange', route);
  }

  /* ---------- router ---------- */
  function route() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const [seg] = h.split('/');
    const key = chatKeyFromHash();
    if (key) {
      if (MT.thread && key !== 'pay') {
        const items = itemsFor(key);
        const n = items.reduce((s, o) => s + unreadFor(o), 0);
        items.forEach(o => MT.thread.markSeen(o, role));
        if (n) save();
      }
      mergedScroll = null;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (seg === 'odeme') { location.hash = '#/c/pay'; return; }
    if (['talabat', 'confirma', 'gunluk'].includes(seg)) tab = seg;
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- bridge for thread.js ---------- */
  MT.app = {
    role: () => role,
    /* from the Ödeme row viewer: open the request and load that payment into the edit form */
    openPaymentEdit: (reqId, payId) => {
      openSheet(reqId, true);
      setTimeout(() => {
        const btn = document.querySelector(`[data-tact="pay-edit"][data-id="${reqId}"][data-pay="${payId}"]`);
        if (btn) btn.click();
        const form = document.querySelector(`form[data-tact="pay-form"][data-id="${reqId}"]`);
        if (form) form.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 140);
    },
    setComposeTarget: (chatKey, id) => { composeTarget[chatKey] = id; },
    refresh: () => { refreshAlerts(); render(); },
    refreshSheet: () => {
      const sh = $('#sheet');
      if (sh.hidden || !sh.dataset.id) return;
      const scroller = sh.querySelector('.sheet');
      const top = scroller ? scroller.scrollTop : 0;
      if (sh.dataset.kind === 'job') openJobSheet(sh.dataset.id); else openSheet(sh.dataset.id, true);
      const s2 = $('#sheet').querySelector('.sheet');
      if (s2) s2.scrollTop = top;
    }
  };

  /* ---------- boot ---------- */
  async function start() {
    if (started) return;
    started = true;
    state = await S.load();
    if (MT.thread && MT.thread.migrate(state)) await S.save(state);
    role = (state.settings && state.settings.role) || 'majed';
    S.subscribe((next, meta) => { if (meta.source === 'remote-tab') { state = next; role = state.settings.role || role; render(); refreshAlerts(); } });
    refreshAlerts();
    render();
    route();
    if (isStandalone()) { const b = $('#btn-install'); if (b) b.style.display = 'none'; }
    setInterval(async () => {
      if (!authed() || !state) return;
      const before = alerts.length;
      refreshAlerts();
      if (alerts.length > before) {
        const fresh = await MT.alerts.dispatch(state);
        if (fresh.length) { await save(); refreshAlerts(); }
      }
    }, 60000);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    bind();
    if (authed()) { hideGate(); start(); }
    else { state = await S.load(); showGate(); }
  });
})();
