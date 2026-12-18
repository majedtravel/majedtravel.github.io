/* ===== app.js — UI, routing, actions ===== */
(function () {
  const cfg = MT.config;
  const S = MT.storage;
  const AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  let state = null;
  let role = 'majed';
  let tab = 'talabat';
  let filter = 'all';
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
  function payPending() { return state.requests.filter(r => r.status === 'confirmed' && (!r.payment || r.payment.state !== 'paid')).length; }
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
    req.history = req.history || [];
    req.history.push({ at: new Date().toISOString(), actor, kind, text, from: from || null, to: to || null });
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
    if (tab === 'talabat') v.innerHTML = viewTalabat();
    else if (tab === 'confirma') v.innerHTML = viewConfirma();
    else if (tab === 'odeme') v.innerHTML = viewOdeme();
    else v.innerHTML = viewGunluk();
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

    return `<article class="card ${r.status === 'cancelled' ? 'is-cancelled' : ''}" id="card-${r.id}">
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
      <div class="card-foot">${actions}</div>
    </article>`;
  }

  function viewTalabat() {
    const chips = [{ key: 'all', label: 'الكل', n: state.requests.length }]
      .concat(cfg.statuses.map(s => ({ key: s.key, label: s.chip, n: statusCount(s.key) })))
      .filter(c => c.key === 'all' || c.n > 0);
    const list = state.requests
      .filter(r => filter === 'all' ? true : r.status === filter)
      .filter(r => !q || (r.service + ' ' + r.id + ' ' + (r.client ? r.client.name : '') + ' ' + (r.notes || '')).toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => new Date(b.history[b.history.length - 1].at) - new Date(a.history[a.history.length - 1].at));

    return `<div class="page-head"><div><h2>الطلبات</h2><p>${activeCount()} طلب شغّال · ${statusCount('confirmed')} مؤكد</p></div></div>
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
    const list = state.requests.filter(r => r.status === 'confirmed');
    if (!list.length) return `<div class="empty"><h3>ما في مدفوعات</h3><p>بتطلع هنا بعد تأكيد أول حجز.</p></div>`;
    const rows = r => {
      const pay = r.payment || {};
      const stateCls = pay.state === 'paid' ? 'paid' : pay.state === 'link' ? 'link' : 'wait';
      const stateTxt = pay.state === 'paid' ? 'مدفوع' : pay.state === 'link' ? 'الرابط مرسل' : 'بانتظار';
      const linkRow = pay.link
        ? `<div class="pay-row"><span class="k">رابط الدفع</span><span class="v">${esc(pay.link)}</span><button class="btn btn-ghost btn-mini" data-act="copy-link" data-id="${r.id}">نسخ</button></div>`
        : `<div class="pay-row missing"><span class="k">رابط الدفع</span><span class="v ar">ما انبعت بعد</span><button class="btn btn-ghost btn-mini" data-act="add-link" data-id="${r.id}">أضف</button></div>`;
      const rec = pay.receipt
        ? `<div class="pay-row"><span class="k">وصل الاستلام</span>${pay.receipt.img ? `<img class="thumb" src="${pay.receipt.img}" alt="" />` : ''}<span class="v">${esc(pay.receipt.label)}</span></div>`
        : `<div class="pay-row missing"><span class="k">وصل الاستلام</span><span class="v ar">ما في وصل</span></div>`;
      const conf = pay.confirmation
        ? `<div class="pay-row"><span class="k">تأكيد الحجز</span>${pay.confirmation.img ? `<img class="thumb" src="${pay.confirmation.img}" alt="" />` : ''}<span class="v">${esc(pay.confirmation.label)}</span></div>`
        : `<div class="pay-row missing"><span class="k">تأكيد الحجز</span><span class="v ar">ما في صورة تأكيد</span></div>`;
      return `<article class="pay-card">
        <div class="pay-top"><div class="type-ico">${typeIc(r.type)}</div><h3>${esc(r.service)}</h3><span class="pay-state ${stateCls}">${stateTxt}</span></div>
        <p style="margin:-2px 0 9px;font-size:11.5px;color:#61708A"><span dir="ltr">${esc(fmtRange(r))}</span> · ${esc(r.id)} · ${esc(r.client.name)}</p>
        <div class="pay-rows">${linkRow}${rec}${conf}</div>
      </article>`;
    };
    return `<div class="page-head"><div><h2>Ödeme linki</h2><p>رابط الدفع والوصل وصورة تأكيد الحجز لكل حجز</p></div></div>` + list.map(rows).join('');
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
        </div></div>`).join('')
      : `<div class="empty"><h3>ما في شغل بكرا</h3><p>أول ما يتأكد حجز بتاريخ بكرا بيطلع هون.</p></div>`;
    return head + `<div style="height:12px"></div>` + list + `
      <div class="msg-box"><h3>${ic('note')} الرسالة الجاهزة (تركي)</h3><pre id="daily-msg">${esc(msg)}</pre>
        <button class="btn btn-gold btn-mini" data-act="copy-daily">نسخ الرسالة</button></div>`;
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
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pill(r.status)}${done ? `<span class="done-flag">تم · ${esc(cfg.roles[r.confirma.doneBy] ? cfg.roles[r.confirma.doneBy].label : '')}</span>` : ''}</div>
      <dl class="dl">
        <dt>الزبون</dt><dd>${esc(r.client.name)} · <span dir="ltr">${esc(r.client.phone)}</span></dd>
        <dt>إيميل</dt><dd dir="ltr" style="text-align:right">${esc(r.client.email)}</dd>
        <dt>الأشخاص</dt><dd>${r.pax.adults} كبار${r.pax.children ? ' + ' + r.pax.children + (r.pax.children === 1 ? ' طفل' : ' أطفال') : ''}${r.pax.rooms ? ' · ' + r.pax.rooms + ' غرفة' : ''}</dd>
        <dt>الغرفة</dt><dd>${esc(r.room || '—')}${r.board ? ' · ' + esc(r.board) : ''}</dd>
        ${r.supplier ? `<dt>الشراء</dt><dd><span dir="ltr">${r.supplier.perNight} €</span> / ليلة</dd>` : ''}
        ${r.sale ? `<dt>البيع</dt><dd>${r.sale.perNight ? `<span dir="ltr">${r.sale.perNight} €</span> / ليلة` : `<span dir="ltr">${(r.sale.total || 0)} €</span> إجمالي`}</dd>` : ''}
        ${r.deposit ? `<dt>الدفعة</dt><dd><span dir="ltr">${r.deposit} €</span></dd>` : ''}
      </dl>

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

      <div class="sect">المدفوعات</div>
      <div class="field"><label>رابط الدفع</label><input id="pay-link" dir="ltr" placeholder="https://…" value="${esc(pay.link || '')}" /></div>
      <div class="two-col">
        <div class="field"><label>وصل الاستلام</label><input id="pay-receipt" placeholder="RECPT-… · المبلغ" value="${esc(pay.receipt ? pay.receipt.label : '')}" /></div>
        <div class="field"><label>تأكيد الحجز</label><input id="pay-conf" placeholder="اسم صورة التأكيد" value="${esc(pay.confirmation ? pay.confirmation.label : '')}" /></div>
      </div>
      <button class="btn btn-ghost" data-act="save-pay" data-id="${r.id}">حفظ المدفوعات</button>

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

  function openSheet(id) {
    const r = byId(id);
    if (!r) return;
    $('#sheet-body').innerHTML = sheetHtml(r);
    $('#sheet').hidden = false;
    document.body.style.overflow = 'hidden';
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
    body.innerHTML = alerts.map(a => {
      const r = byId(a.requestId);
      const icon = a.level === 'edit' ? ic('edit') : ic('warn');
      return `<div class="alert-item" data-level="${a.level}">
        <div class="ico">${icon}</div>
        <div class="txt"><b>${esc(a.title)}</b><p>${esc(a.body)}</p><time>${esc(ago(a.since))}</time>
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

      if (act === 'filter') { filter = t.dataset.key; render(); }
      else if (act === 'open' || act === 'goto') {
        if (act === 'goto') { $('#alerts').hidden = true; tab = 'talabat'; location.hash = '#/talabat'; render(); }
        openSheet(id);
        setTimeout(() => { const c = $('#card-' + id); if (c) c.classList.add('flash'); }, 60);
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
        r.dates.in = $('#ed-in').value || r.dates.in;
        r.dates.out = $('#ed-out').value || r.dates.out;
        r.notes = $('#ed-notes').value;
        if ($('#ed-sup')) r.supplier = { perNight: Number($('#ed-sup').value) || 0, currency: 'EUR' };
        if ($('#ed-sale')) r.sale = { perNight: Number($('#ed-sale').value) || 0, currency: 'EUR' };
        if (JSON.stringify([r.dates, r.notes, r.supplier, r.sale]) !== before) {
          r.editedAt = new Date().toISOString();
          log(r, role, 'edit', 'تعديل على الطلب');
        }
        await save(); refreshAlerts(); openSheet(id); toast('انحفظ التعديل');
      }
      else if (act === 'save-pay') {
        r.payment = r.payment || {};
        const link = $('#pay-link').value.trim();
        const rec = $('#pay-receipt').value.trim();
        const cf = $('#pay-conf').value.trim();
        r.payment.link = link;
        if (rec) r.payment.receipt = Object.assign({ at: new Date().toISOString(), img: 'assets/img/demo-receipt.png' }, r.payment.receipt, { label: rec });
        if (cf) r.payment.confirmation = Object.assign({ at: new Date().toISOString(), img: 'assets/img/demo-booking.png' }, r.payment.confirmation, { label: cf });
        r.payment.state = (r.payment.receipt && r.payment.confirmation) ? 'paid' : (link ? 'link' : 'wait');
        log(r, role, 'payment', 'تحديث بيانات الدفع');
        await save(); openSheet(id); render(); toast('انحفظت المدفوعات');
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
    const [seg, id] = h.split('/');
    if (['talabat', 'talab', 'confirma', 'odeme', 'gunluk'].includes(seg)) {
      tab = seg === 'talab' ? 'talabat' : seg; render();
      if (id) openSheet(id);
    }
  }

  /* ---------- boot ---------- */
  async function start() {
    if (started) return;
    started = true;
    state = await S.load();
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
