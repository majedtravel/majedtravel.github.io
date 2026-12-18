/* ===== thread.js — محادثة لكل طلب ولكل شغلة مؤكدة =====
   خيط واحد متل واتساب: ماجد وإبراهيم بيكتبوا بنفس الخيط، والمورد (إبراهيم)
   بيقدر يرد بالسعر أو ينزّل السعر بنفس الخيط.
   أي رسالة أو قيد بينعدل بأي وقت، وبينحط عليه «معدّل» (مين وامتى) مع القيمة القديمة،
   وبيوصل تنبيه للشخص التاني عشان ما يشتغل على معلومة قديمة.
   صفحة الدفعات (Ödeme) بتعرض بس الدفعات المقبوضة فعلياً عبر رابط الدفع. */
(function () {
  const cfg = MT.config;
  const S = MT.storage;
  const OTHER = { majed: 'ibrahim', ibrahim: 'majed' };

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nowIso = () => new Date().toISOString();
  const uid = p => (p || 'm') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const label = a => (cfg.roles[a] && cfg.roles[a].label) || a || '';
  const cur = () => cfg.currency || 'EUR';
  const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(cfg.icons && cfg.icons[name]) || ''}"/></svg>`;

  function clock(iso) { const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  function ago(iso) {
    if (!iso) return '';
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return 'الآن';
    if (min < 60) return `قبل ${min} دقيقة`;
    const h = Math.floor(min / 60);
    if (h < 24) return `قبل ${h} ساعة`;
    const d = Math.floor(h / 24);
    return d === 1 ? 'قبل يوم' : `قبل ${d} أيام`;
  }
  function full(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()} · ${clock(iso)}`;
  }
  function shortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  }
  function isoLocal(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function count(n, one, few, many) {
    const v = Number(n) || 0;
    if (v === 1) return `${v} ${one}`;
    if (v === 2) return few;
    if (v >= 3 && v <= 10) return `${v} ${many}`;
    return `${v} ${one}`;
  }
  function money(n) {
    const v = Number(n) || 0;
    return `${v.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${cur()}`;
  }
  function toast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  const st = () => S.state;
  const reqById = id => (st().requests || []).find(r => r.id === id);
  const jobById = id => (st().jobs || []).find(j => j.id === id);
  const objById = (kind, id) => (kind === 'job' ? jobById(id) : reqById(id));
  const myRole = () => (MT.app && MT.app.role ? MT.app.role() : ((st().settings && st().settings.role) || 'majed'));
  const nights = r => (r.dates && r.dates.nights) || 0;

  /* ---------- payment maths ---------- */
  function linkPayments(r) { const p = (r && r.payment) || {}; return Array.isArray(p.linkPayments) ? p.linkPayments : []; }

  function expectedTotal(r) {
    const p = (r && r.payment) || {};
    if (p.expectedTotal != null && p.expectedTotal !== '') return Math.round(Number(p.expectedTotal) || 0);
    const sale = r.sale ? (r.sale.total != null ? r.sale.total : (r.sale.perNight || 0) * nights(r)) : 0;
    const tr = r.transfers ? ((r.transfers.arrival || 0) + (r.transfers.departure || 0)) : 0;
    return Math.round(sale + tr);
  }
  function received(r) { return linkPayments(r).reduce((s, p) => s + (Number(p.amount) || 0), 0); }
  function remaining(r) { return Math.max(0, expectedTotal(r) - received(r)); }

  /* ---------- migration (keeps whatever is already stored) ---------- */
  function migrate(state) {
    let changed = false;
    const seed = (obj, prefix) => {
      if (!Array.isArray(obj.thread)) {
        obj.thread = (obj.history || []).map((h, i) => ({ id: `${prefix}-h${i}`, at: h.at, by: h.actor || 'majed', kind: 'sys', text: h.text }));
        changed = true;
      }
      if (!obj.seen || typeof obj.seen !== 'object') { obj.seen = {}; changed = true; }
    };
    (state.requests || []).forEach(r => {
      seed(r, r.id);
      r.payment = r.payment || {};
      const p = r.payment;
      if (!Array.isArray(p.linkPayments)) { p.linkPayments = []; changed = true; }
      /* an old single receipt that came with a payment link stays visible as a link payment */
      if (!p.linkPayments.length && p.link && p.receipt && p.state === 'paid') {
        p.linkPayments.push({
          id: uid('lp'), at: p.receipt.at || nowIso(), amount: Number(r.deposit) || expectedTotal(r),
          note: p.receipt.label || '', legacy: true, by: 'majed',
          screenshot: null, invoice: p.receipt.img ? { img: p.receipt.img, at: p.receipt.at || nowIso() } : null
        });
        p.receipt.movedToLinkPayment = true;
        changed = true;
      }
      if (p.expectedTotal == null) { p.expectedTotal = expectedTotal(r); changed = true; }
    });
    (state.jobs || []).forEach(j => {
      seed(j, j.id);
      if (!j.thread.length) {
        const r = (state.requests || []).find(x => x.id === j.requestId);
        j.thread.push({ id: `${j.id}-s0`, at: (r && r.confirmedAt) || state.seededAt || nowIso(), by: 'majed', kind: 'sys',
          text: `شغلة مؤكدة: ${j.title} · ${j.time}${j.driver ? ' · ' + j.driver : ''}` });
        changed = true;
      }
    });
    if (state.schema !== 2) { state.schema = 2; changed = true; }
    return changed;
  }

  /* ---------- reading / writing the thread ---------- */
  function seenAt(obj, role) { return (obj.seen && obj.seen[role]) || null; }
  function isNewEdit(obj, m, role) {
    if (!m || !m.editedAt || m.editedBy === role) return false;
    const s = seenAt(obj, role);
    return !s || new Date(m.editedAt) > new Date(s);
  }
  function newEditsFor(obj, role) { return ((obj && obj.thread) || []).filter(m => isNewEdit(obj, m, role)).length; }
  function markSeen(obj, role) { obj.seen = obj.seen || {}; obj.seen[role] = nowIso(); }

  function push(obj, by, text, extra) {
    obj.thread = obj.thread || [];
    const m = Object.assign({ id: uid('m'), at: nowIso(), by: by, kind: 'msg', text: String(text || '').trim() }, extra || {});
    obj.thread.push(m);
    obj.lastMsgAt = m.at;
    return m;
  }
  function pushSystem(obj, actor, text) { return push(obj, actor || 'majed', text, { kind: 'sys' }); }

  function editMessage(obj, msgId, by, text) {
    const m = (obj.thread || []).find(x => x.id === msgId);
    if (!m) return null;
    const t = String(text || '').trim();
    if (!t || t === m.text) return null;
    const at = nowIso();
    m.edits = m.edits || [];
    m.edits.push({ at, by, from: m.text, to: t });
    m.text = t; m.editedAt = at; m.editedBy = by;
    obj.editedAt = at; obj.editedBy = by;
    return m;
  }

  /* ---------- «معدّل» chip ---------- */
  function chip(at, by, isNew, big) {
    if (!at) return '';
    return `<span class="edited-chip${isNew ? ' new' : ''}${big ? ' big' : ''}" title="${esc('آخر تعديل ' + full(at) + ' — ' + label(by))}">${svg('edit')}معدّل · ${esc(label(by))} · ${esc(ago(at))}</span>`;
  }
  /* the newest edit anywhere on this request/job: its own fields or any message */
  function lastEdit(obj) {
    if (!obj) return null;
    let at = obj.editedAt || null, by = obj.editedBy || null;
    (obj.thread || []).forEach(m => {
      if (m.editedAt && (!at || new Date(m.editedAt) > new Date(at))) { at = m.editedAt; by = m.editedBy; }
    });
    return at ? { at, by } : null;
  }
  function editChip(obj, role, big) {
    const le = lastEdit(obj);
    if (!le) return '';
    const seen = seenAt(obj, role);
    const isNew = le.by !== role && (!seen || new Date(le.at) > new Date(seen));
    return chip(le.at, le.by, isNew, big);
  }

  /* ---------- markup ---------- */
  function priceRows(p) {
    if (!p) return '';
    const suffix = p.per === 'total' ? ' إجمالي' : ' / ليلة';
    const parts = [];
    if (p.buy) parts.push(`<span>شراء ${money(p.buy)}${suffix}</span>`);
    if (p.sell) parts.push(`<span>بيع ${money(p.sell)}${suffix}</span>`);
    return parts.length ? `<div class="price-rows">${parts.join('')}</div>` : '';
  }

  function bubbleHtml(obj, kind, m, role, editing, ctx) {
    const C = `data-ctx="${ctx || 's'}"`;
    const mine = m.by === role;
    const cls = ['bub', mine ? 'me' : 'them'];
    if (m.kind === 'sys') cls.push('sys');
    if (m.kind === 'price') cls.push('price');
    if (m.kind === 'job') cls.push('job-post');
    if (editing) cls.push('edit');
    const nw = isNewEdit(obj, m, role);
    const head = `<div class="who"><b>${esc(label(m.by))}</b><time>${esc(clock(m.at))} · ${esc(ago(m.at))}</time></div>`;
    if (editing) {
      return `<div class="${cls.join(' ')}" data-msg="${esc(m.id)}">${head}
        <textarea class="edit-input" data-edit-input="${esc(m.id)}">${esc(m.text)}</textarea>
        <div class="edit-actions">
          <button type="button" class="btn btn-gold btn-mini" data-tact="save-edit" ${C} data-owner="${kind}" data-id="${esc(obj.id)}" data-msg="${esc(m.id)}">حفظ التعديل</button>
          <button type="button" class="btn btn-ghost btn-mini" data-tact="cancel-edit" ${C} data-owner="${kind}" data-id="${esc(obj.id)}">إلغاء</button>
        </div>
      </div>`;
    }
    const chips = [];
    if (m.editedAt) chips.push(chip(m.editedAt, m.editedBy, nw));
    if (m.edits && m.edits.length > 1) chips.push(`<span class="edit-count">${m.edits.length} تعديلات</span>`);
    const prev = (m.edits && m.edits.length)
      ? `<div class="edit-prev"><b>قبل التعديل:</b> ${esc(m.edits[m.edits.length - 1].from)}</div>` : '';
    return `<div class="${cls.join(' ')}" data-msg="${esc(m.id)}">
      ${head}
      <div class="txt">${esc(m.text)}</div>
      ${priceRows(m.price)}
      ${prev}
      <div class="bub-foot">${chips.join('')}
        <button type="button" class="edit-btn" data-tact="edit" ${C} data-owner="${kind}" data-id="${esc(obj.id)}" data-msg="${esc(m.id)}" aria-label="تعديل">${svg('edit')}<span>تعديل</span></button>
      </div>
    </div>`;
  }

  function html(obj, kind, role, opts) {
    opts = opts || {};
    const ctx = opts.ctx || 's';
    const C = `data-ctx="${ctx}"`;
    const list = ((obj && obj.thread) || []).slice().sort((a, b) => new Date(a.at) - new Date(b.at));
    const nw = newEditsFor(obj, role);
    const last = list.length ? list[list.length - 1].at : null;
    const head = opts.hideHead ? '' : `<div class="chat-head">
        <b>${svg('note')} المحادثة</b>
        <span class="chat-meta">${count(list.length, 'رسالة', 'رسالتين', 'رسائل')}${last ? ' · آخرها ' + esc(ago(last)) : ''}${nw ? ' · <i class="chat-new">' + nw + ' تعديل جديد</i>' : ''}</span>
      </div>`;
    const log = `<div class="chat-log" data-chatlog="${esc(obj.id)}" data-ctx="${ctx}">${opts.pre || ''}${list.length
        ? list.map(m => bubbleHtml(obj, kind, m, role, opts.editing === m.id, ctx)).join('')
        : '<div class="chat-empty">ما في رسائل بعد — اكتب أول رسالة، والتاني بيرد بنفس الخيط.</div>'}${opts.extra || ''}</div>`;
    if (opts.logOnly) return `<div class="chat" data-chat="${esc(obj.id)}" data-ctx="${ctx}" data-logonly="1">${log}</div>`;
    return `<div class="chat" data-chat="${esc(obj.id)}" data-ctx="${ctx}" data-owner="${kind}" data-id="${esc(obj.id)}">
      ${head}
      ${log}
      <form class="chat-compose" data-tact="compose" ${C} data-owner="${kind}" data-id="${esc(obj.id)}" autocomplete="off">
        <textarea name="text" rows="2" placeholder="اكتب رسالة… (بتنحفظ بالمحادثة، وتنعدل بأي وقت)"></textarea>
        <div class="chat-row">
          <button type="button" class="chat-price-btn" data-tact="price-toggle" ${C}>💰 إضافة سعر</button>
          <span class="chat-hint">بتنكتب باسم ${esc(label(role))}</span>
          <button type="submit" class="btn btn-gold btn-mini">إرسال</button>
        </div>
        <div class="chat-price-fields" hidden>
          <label>سعر الشراء<input name="buy" type="number" inputmode="decimal" min="0" step="1" placeholder="0" /></label>
          <label>سعر البيع<input name="sell" type="number" inputmode="decimal" min="0" step="1" placeholder="0" /></label>
          <label>على<select name="per"><option value="night">الليلة</option><option value="total">الإجمالي</option></select></label>
        </div>
      </form>
    </div>`;
  }

  /* ---------- payment section (inside the request sheet) ---------- */
  function shotsHtml(li) {
    const s = li.screenshot, i = li.invoice;
    const fig = (o, cap) => `<figure class="${o && o.img ? '' : 'missing'}">${o && o.img ? `<img src="${esc(o.img)}" alt="${esc(cap)}" data-tact="zoom" />` : ''}<figcaption><span>${esc(cap)}</span></figcaption></figure>`;
    return `<div class="pay-shots">
      ${fig(s, 'لقطة رابط الدفع')}
      ${fig(i, 'الفاتورة' + (i && i.number ? ' · ' + i.number : ''))}
    </div>`;
  }

  function payItemHtml(r, li, role, runRecv) {
    const after = Math.max(0, expectedTotal(r) - runRecv);
    return `<div class="pay-item" data-pay="${esc(li.id)}">
      <div class="pay-item-top">
        <b>${esc(money(li.amount))}</b>
        <span class="pay-date">${esc(shortDate(li.at))}</span>
        ${chip(li.editedAt, li.editedBy, false)}
        <span class="sp"></span>
        <button type="button" class="btn btn-ghost btn-mini" data-tact="pay-edit" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">تعديل</button>
        <button type="button" class="btn btn-ghost btn-mini" data-tact="pay-del" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">حذف</button>
      </div>
      ${li.note ? `<div class="pay-note">${esc(li.note)}${li.legacy ? ' · سُجّلت قبل صفحة الدفعات' : ''}</div>` : ''}
      ${shotsHtml(li)}
      <div class="pay-item-foot"><span>الباقي بعد هالدفعة</span><b>${esc(money(after))}</b></div>
    </div>`;
  }

  function paySection(r, role) {
    const p = r.payment || {};
    const list = linkPayments(r);
    const exp = expectedTotal(r), rec = received(r), rem = remaining(r);
    let run = 0;
    const items = list.map(li => { run += Number(li.amount) || 0; return payItemHtml(r, li, role, run); }).join('');
    return `<div class="sect">الدفع</div>
      <div class="pay-sum">
        <div><span class="k">المطلوب</span><b class="v">${esc(money(exp))}</b></div>
        <div><span class="k">المقبوض عبر الرابط</span><b class="v done">${esc(money(rec))}</b></div>
        <div><span class="k">الباقي</span><b class="v ${rem ? 'rest' : 'done'}">${esc(money(rem))}</b></div>
      </div>
      <div class="field"><label>رابط الدفع</label>
        <div class="link-row">
          <input id="pay-link" dir="ltr" placeholder="https://…" value="${esc(p.link || '')}" />
          ${p.link ? `<button class="btn btn-ghost btn-mini" data-act="copy-link" data-id="${esc(r.id)}">نسخ</button>` : ''}
          <button class="btn btn-ghost btn-mini" data-tact="save-link" data-id="${esc(r.id)}">حفظ</button>
        </div>
      </div>
      <div class="field"><label>الإجمالي المطلوب (${esc(cur())})</label>
        <input id="pay-exp" type="number" inputmode="decimal" min="0" step="1" value="${esc(exp)}" data-tact="exp" data-id="${esc(r.id)}" />
      </div>
      <div class="pay-list">${items || '<div class="pay-empty">ما في دفعة مقبوضة عبر رابط الدفع بعد. أول ما ينقبض مبلغ فعلياً اضغط «إضافة دفعة مقبوضة».</div>'}</div>
      <form class="pay-form" data-tact="pay-form" data-id="${esc(r.id)}" autocomplete="off">
        <div class="pay-form-title" id="payform-title">إضافة دفعة مقبوضة</div>
        <div class="two-col">
          <div class="field"><label>المبلغ المقبوض</label><input name="amount" type="number" inputmode="decimal" min="0" step="1" placeholder="0" required /></div>
          <div class="field"><label>تاريخ القبض</label><input name="at" type="date" value="${esc(todayIso())}" /></div>
        </div>
        <div class="up-row">
          <label class="up-btn" id="up-shot-${esc(r.id)}">📷 لقطة رابط الدفع<input type="file" accept="image/*" data-slot="screenshot" data-id="${esc(r.id)}" hidden /></label>
          <label class="up-btn" id="up-inv-${esc(r.id)}">🧾 صورة الفاتورة<input type="file" accept="image/*" data-slot="invoice" data-id="${esc(r.id)}" hidden /></label>
        </div>
        <div class="two-col">
          <div class="field"><label>رقم الفاتورة</label><input name="invoiceNo" placeholder="bkng…" dir="ltr" /></div>
          <div class="field"><label>ملاحظة</label><input name="note" placeholder="دفعة مقدمة…" /></div>
        </div>
        <div class="sheet-actions" style="margin-top:2px">
          <button type="submit" class="btn btn-gold btn-mini">حفظ الدفعة</button>
          <button type="button" class="btn btn-ghost btn-mini" data-tact="pay-reset" data-id="${esc(r.id)}">إفراغ الحقول</button>
        </div>
      </form>
      ${(p.receipt && !p.receipt.movedToLinkPayment) ? `<div class="pay-row" style="margin-top:10px"><span class="k">قبض خارج الرابط</span>${p.receipt.img ? `<img class="thumb" src="${esc(p.receipt.img)}" alt="" />` : ''}<span class="v">${esc(p.receipt.label || '')}</span></div>
        <div class="pay-note" style="margin-top:4px">هاد القبض نقدي/تحويل — بينحفظ بملف الطلب وبس، وما بينعرض بصفحة Ödeme.</div>` : ''}
      ${p.confirmation ? `<div class="pay-row" style="margin-top:10px"><span class="k">تأكيد الحجز</span>${p.confirmation.img ? `<img class="thumb" src="${esc(p.confirmation.img)}" alt="" />` : ''}<span class="v">${esc(p.confirmation.label)}</span></div>` : ''}`;
  }

  /* ---------- payment card inside a chat ---------- */
  function payCard(r, role) {
    const list = linkPayments(r);
    const exp = expectedTotal(r);
    if (!list.length) return '';
    const rec = received(r), rem = remaining(r);
    let run = 0;
    const rows = list.map(li => {
      run += Number(li.amount) || 0;
      const after = Math.max(0, exp - run);
      const name = r.service || (r.client && r.client.name) || r.id;
      return `<button type="button" class="prow" data-tact="pay-open" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">
        <span class="nm">${esc(name)}</span><span class="pd">${esc(money(li.amount))}</span><span class="rm${after ? '' : ' done'}">${esc(money(after))}</span>
      </button>`;
    }).join('');
    return `<div class="syscard paycard">
      <div class="sc-t">الدفع عبر رابط الدفع</div>
      <div class="payline"><span>المقبوض <b>${esc(money(rec))}</b></span><span class="sep">·</span><span>الباقي <b>${esc(money(rem))}</b></span></div>
      ${rows}
      <button type="button" class="btn btn-ghost btn-mini" data-act="open" data-id="${esc(r.id)}" style="margin-top:8px">${list.length ? 'الدفعات والفاتورة' : 'إضافة دفعة مقبوضة'}</button>
    </div>`;
  }

  /* ---------- Ödeme tab: one line on top, one row per payment ---------- */
  function odemeView(role) {
    const rows = [];
    (st().requests || []).forEach(r => {
      let run = 0;
      linkPayments(r).forEach(li => { run += Number(li.amount) || 0; rows.push({ r, li, run }); });
    });
    rows.sort((a, b) => new Date(b.li.at) - new Date(a.li.at));
    if (!rows.length) {
      return `<div class="payline"><span>المقبوض <b>${esc(money(0))}</b></span><span class="sep">·</span><span>الباقي <b>${esc(money(0))}</b></span></div>
        <div class="empty"><h3>ما في دفعات بعد</h3><p>أول ما تنقبض دفعة عبر رابط الدفع بتطلع هون.</p></div>`;
    }
    const rec = rows.reduce((s, x) => s + (Number(x.li.amount) || 0), 0);
    const exp = rows.reduce((s, x) => s + expectedTotal(x.r), 0);
    const rem = Math.max(0, exp - rec);
    const list = rows.map(({ r, li, run }) => {
      const after = Math.max(0, expectedTotal(r) - run);
      const name = r.service || (r.client && r.client.name) || r.id;
      return `<button type="button" class="srow" data-tact="pay-open" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">
        <span class="nm">${esc(name)}</span>
        <span class="pd">${esc(money(li.amount))}</span>
        <span class="rm${after ? '' : ' done'}">${esc(money(after))}</span>
      </button>`;
    }).join('');
    return `<div class="payline"><span>المقبوض <b>${esc(money(rec))}</b></span><span class="sep">·</span><span>الباقي <b>${esc(money(rem))}</b></span></div>
      <div class="srows">
        <div class="srow head"><span class="nm">الفندق / الزبون</span><span class="pd">المدفوع</span><span class="rm">الباقي</span></div>
        ${list}
      </div>`;
  }

  /* ---------- one payment, opened on tap ---------- */
  function payViewHtml(r, li, role) {
    const name = r.service || (r.client && r.client.name) || r.id;
    const note = li.note ? `<p class="pv-note">${esc(li.note)}</p>` : '';
    return `<div class="pv-card">
      <div class="pv-head">
        <b>${esc(name)}</b>
        <button type="button" class="pv-x" data-tact="pay-close" aria-label="إغلاق">✕</button>
      </div>
      <div class="pv-date"><span dir="ltr">${esc(shortDate(li.at))} · ${esc(clock(li.at))}</span></div>
      ${shotsHtml(li)}
      ${note}
      <div class="pv-seen">
        ${li.seen
          ? `<span class="seen-on">✓ شاهدها ${esc(label(li.seen.by))} · ${esc(ago(li.seen.at))}</span>`
          : `<span class="seen-off">${role === 'ibrahim' ? 'ما شفتها بعد' : 'إبراهيم ما شافها بعد'}</span>`}
        ${role === 'ibrahim'
          ? `<button type="button" class="btn ${li.seen ? 'btn-ghost' : 'btn-ok'} btn-mini" data-tact="pay-seen" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">${li.seen ? 'شيل العلامة' : 'شاهدتها'}</button>`
          : ''}
      </div>
      <div class="pv-actions">
        <button type="button" class="btn btn-gold btn-mini" data-tact="pay-edit-open" data-id="${esc(r.id)}" data-pay="${esc(li.id)}">تعديل الدفعة</button>
        <button type="button" class="btn btn-ghost btn-mini" data-tact="pay-close">إغلاق</button>
      </div>
    </div>`;
  }

  function openPayView(r, li) {
    closePayView();
    const d = document.createElement('div');
    d.className = 'payview';
    d.id = 'payview';
    d.innerHTML = payViewHtml(r, li, myRole());
    d.addEventListener('click', (e) => { if (e.target === d) closePayView(); });
    document.body.appendChild(d);
  }
  function closePayView() {
    const el = document.getElementById('payview');
    if (el) el.remove();
  }

  function payPending() {
    let n = 0;
    (st().requests || []).forEach(r => { if (linkPayments(r).length && remaining(r) > 0) n++; });
    return n;
  }

  /* ---------- rerender helpers ---------- */
  function rerenderThread(obj, kind, role, editing, ctx) {
    const c = ctx || 's';
    const host = document.querySelector(`[data-chat="${obj.id}"][data-ctx="${c}"]`);
    if (!host) return;
    const log = host.querySelector('.chat-log');
    const atBottom = log ? (log.scrollTop + log.clientHeight >= log.scrollHeight - 30) : true;
    const wrap = document.createElement('div');
    wrap.innerHTML = html(obj, kind, role, { editing: editing, ctx: c, logOnly: host.dataset.logonly === '1' });
    host.replaceWith(wrap.firstElementChild);
    const nl = document.querySelector(`[data-chatlog="${obj.id}"][data-ctx="${c}"]`);
    if (nl && atBottom) nl.scrollTop = nl.scrollHeight;
  }

  async function afterChange(kind, id, role, ctx) {
    const obj = objById(kind, id);
    if (MT.app && MT.app.refresh) MT.app.refresh();
    if (obj) rerenderThread(obj, kind, role, null, ctx);
    try { if (MT.alerts && MT.alerts.dispatch) await MT.alerts.dispatch(st()); } catch (_) {}
  }

  /* ---------- إبراهيم شاف / ما شاف ---------- */
  function lastHuman(obj) {
    const h = ((obj && obj.thread) || []).filter(m => m.kind === 'msg' || m.kind === 'price' || m.kind === 'job');
    return h.length ? h[h.length - 1] : null;
  }
  function ibrahimActivityAt(r) {
    let t = null;
    ((r && r.thread) || []).forEach(m => {
      if (m.by === 'ibrahim' && (m.kind === 'msg' || m.kind === 'price') && (!t || new Date(m.at) > new Date(t))) t = m.at;
    });
    Object.keys((r && r.confirmaTicks) || {}).forEach(k => {
      const v = r.confirmaTicks[k];
      if (v && v.at && (!t || new Date(v.at) > new Date(t))) t = v.at;
    });
    return t;
  }
  function unanswered(r) {
    const l = lastHuman(r);
    if (!l || l.by !== 'majed') return false;
    const a = ibrahimActivityAt(r);
    return !a || new Date(a) < new Date(l.at);
  }
  function waitingCount() { return (st().requests || []).filter(r => r.status !== 'cancelled' && unanswered(r)).length; }

  /* ---------- تأكيد الفندق / السيارة ---------- */
  function needsHotel(r) { return r.type === 'hotel'; }
  function needsCar(r) { return ['car', 'transfer', 'tour'].includes(r.type); }

  function ticksHtml(r, role) {
    const t = r.confirmaTicks || {};
    const box = (k, txt) => {
      const v = t[k];
      return `<button type="button" class="tick${v ? ' on' : ''}" data-tact="tick" data-id="${esc(r.id)}" data-k="${k}">
        <span class="box">${v ? '✓' : ''}</span>
        <span class="tt"><b>${txt}</b>${v ? `<i>${esc(label(v.by))} · ${esc(ago(v.at))}</i>` : '<i>ما انأكّد بعد</i>'}</span>
      </button>`;
    };
    const parts = [];
    if (needsHotel(r)) parts.push(box('hotel', 'الفندق مؤكد'));
    if (needsCar(r)) parts.push(box('car', 'السيارة مؤكدة'));
    if (!parts.length) return '';
    return `<div class="ticks">${parts.join('')}</div>`;
  }

  function setTick(r, k, role) {
    r.confirmaTicks = r.confirmaTicks || {};
    const had = r.confirmaTicks[k];
    if (had) {
      delete r.confirmaTicks[k];
      pushSystem(r, role, `أُلغي تأكيد ${k === 'hotel' ? 'الفندق' : 'السيارة'}`);
    } else {
      r.confirmaTicks[k] = { at: nowIso(), by: role };
      pushSystem(r, role, `تم تأكيد ${k === 'hotel' ? 'الفندق' : 'السيارة'}`);
    }
    r.editedAt = nowIso(); r.editedBy = role;
  }

  /* ---------- تأشير ماجد: بعثت العرض للزبون ---------- */
  function hasPrice(r) {
    return ((r && r.thread) || []).some(m => m.kind === 'price' || (m.price && (m.price.buy || m.price.sell)));
  }
  function offerTickHtml(r, role) {
    const v = r && r.offerTick;
    if (!v && !hasPrice(r)) return '';
    const mine = role === 'majed';
    return `<div class="otick-wrap"><button type="button" class="tick otick${v ? ' on' : ''}" data-otick="${esc(r.id)}">
      <span class="box">${v ? '✓' : ''}</span>
      <span class="tt"><b>بعثت العرض للزبون</b>${v
        ? `<i>${esc(label(v.by))} · ${esc(ago(v.at))}</i>`
        : `<i>${mine ? 'أشّرها بعد ما تبعث العرض' : 'ماجد هو اللي بيأشّرها'}</i>`}</span>
    </button></div>`;
  }
  function setOfferTick(r, role) {
    if (role !== 'majed') return 'ro';
    if (r.offerTick) {
      delete r.offerTick;
      pushSystem(r, role, 'شال تأشير «بعثت العرض للزبون»');
    } else {
      r.offerTick = { at: nowIso(), by: role };
      pushSystem(r, role, 'أشّر: بعثت العرض للزبون');
    }
    r.editedAt = nowIso(); r.editedBy = role;
    return 'ok';
  }

  /* ---------- الشغلة المؤكدة بتنزل عالمحادثة ---------- */
  function jobPost(r) {
    const nights = (r.dates && r.dates.nights) || 0;
    const L = [];
    L.push(`شغلة مؤكدة — ${r.service || ''}`);
    if (r.dates && r.dates.in) L.push(`التواريخ: ${r.dates.in}${r.dates.out ? ' → ' + r.dates.out : ''}${nights ? ` (${nights} ليال)` : ''}`);
    if (r.pax) L.push(`الأشخاص: ${r.pax.adults || 0} كبار${r.pax.children ? ' + ' + r.pax.children + ' أطفال' : ''}${r.pax.rooms ? ' · ' + r.pax.rooms + ' غرفة' : ''}`);
    if (r.room) L.push(`الغرفة: ${r.room}${r.board ? ' · ' + r.board : ''}`);
    if (needsHotel(r)) L.push('المطلوب تأكيده: الفندق');
    if (needsCar(r)) L.push(`المطلوب تأكيده: السيارة${r.transfers && (r.transfers.arrival || r.transfers.departure) ? ' (استقبال/توديع)' : ''}`);
    if (r.sale) L.push(`السعر: ${r.sale.perNight ? r.sale.perNight + ' € / ليلة' : (r.sale.total || 0) + ' €'}`);
    return L.join('\n');
  }
  function hasJobPost(r) { return ((r && r.thread) || []).some(m => m.kind === 'job'); }
  function postJob(r, role) {
    if (hasJobPost(r)) return null;
    const m = push(r, role, jobPost(r), { kind: 'job' });
    return m;
  }

  async function saveAll() { await S.save(st()); }

  /* ---------- price posting ---------- */
  function applyPrice(kind, obj, role, p) {
    if (kind === 'job') {
      if (p.sell || p.buy) {
        const v = Number(p.sell || p.buy) || 0;
        if (v && v !== obj.price) { obj.price = v; obj.editedAt = nowIso(); obj.editedBy = role; }
      }
      return;
    }
    if (p.buy) {
      obj.supplier = p.per === 'night'
        ? { perNight: p.buy, currency: cur() }
        : { perNight: Math.round(p.buy / Math.max(1, nights(obj))), currency: cur(), total: p.buy };
    }
    if (p.sell) {
      obj.sale = p.per === 'night' ? { perNight: p.sell, currency: cur() } : { total: p.sell, currency: cur() };
    }
    if (p.buy && role === 'ibrahim' && ['sent_to_ibrahim', 'viewed_by_ibrahim'].includes(obj.status)) {
      const from = obj.status;
      obj.status = 'price_received';
      const entry = { at: nowIso(), actor: role, kind: 'status', text: `الحالة: وصل السعر`, from, to: 'price_received' };
      obj.history = obj.history || []; obj.history.push(entry);
      pushSystem(obj, role, `الحالة: وصل السعر (تلقائي مع السعر المنزّل بالمحادثة)`);
    }
  }

  /* ---------- image handling ---------- */
  async function readImage(file) {
    if (!file) return null;
    const dataUrl = await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
      const max = 1100;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    } catch (_) { return dataUrl; }
  }

  const pending = {}; /* {reqId: {screenshot: dataUrl, invoice: dataUrl}} */

  async function onFile(inp) {
    const slot = inp.dataset.slot, id = inp.dataset.id;
    const file = inp.files && inp.files[0];
    if (!file) return;
    try {
      const url = await readImage(file);
      pending[id] = pending[id] || {};
      pending[id][slot] = url;
      const btn = document.getElementById(`up-${slot === 'invoice' ? 'inv' : 'shot'}-${id}`);
      if (btn) { btn.classList.add('on'); btn.textContent = `✓ ${slot === 'invoice' ? 'الفاتورة' : 'اللقطة'} جاهزة`; }
      toast('انحفظت الصورة بالدفعة');
    } catch (_) { toast('ما زبطت قراءة الصورة'); }
  }

  function clearPayForm(reqId) {
    const form = document.querySelector(`form[data-tact="pay-form"][data-id="${reqId}"]`);
    if (!form) return;
    form.reset();
    delete form.dataset.pay;
    delete pending[reqId];
    const title = form.querySelector('#payform-title') || form.querySelector('.pay-form-title');
    if (title) title.textContent = 'إضافة دفعة مقبوضة';
    ['shot', 'inv'].forEach(k => {
      const b = document.getElementById(`up-${k}-${reqId}`);
      if (b) { b.classList.remove('on'); b.textContent = k === 'shot' ? '📷 لقطة رابط الدفع' : '🧾 صورة الفاتورة'; }
    });
    const at = form.querySelector('[name="at"]');
    if (at) at.value = todayIso();
  }

  /* ---------- events ---------- */
  document.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-tact="cmp-target"]');
    if (!sel) return;
    const form = sel.closest('form[data-tact="compose"]');
    if (!form) return;
    form.dataset.id = sel.value;
    form.dataset.owner = sel.dataset.chat === 'gunluk' ? 'job' : 'req';
    if (MT.app && MT.app.setComposeTarget) MT.app.setComposeTarget(sel.dataset.chat, sel.value);
  });

  document.addEventListener('submit', async (e) => {
    const cf = e.target.closest('form[data-tact="compose"]');
    if (cf) {
      e.preventDefault();
      const kind = cf.dataset.owner, id = cf.dataset.id, ctx = cf.dataset.ctx || 's';
      const obj = objById(kind, id);
      if (!obj) return;
      const role = myRole();
      const ta = cf.querySelector('textarea[name="text"]');
      const buy = Number((cf.querySelector('[name="buy"]') || {}).value) || 0;
      const sell = Number((cf.querySelector('[name="sell"]') || {}).value) || 0;
      const per = (cf.querySelector('[name="per"]') || {}).value || 'night';
      const text = (ta.value || '').trim();
      if (!buy && !sell && !text) { toast('اكتب رسالة أو سعر'); return; }
      if (buy || sell) {
        push(obj, role, text || 'السعر', { kind: 'price', price: { buy: buy || null, sell: sell || null, per, currency: cur() } });
        applyPrice(kind, obj, role, { buy, sell, per });
      } else {
        push(obj, role, text);
      }
      markSeen(obj, role);
      await saveAll();
      await afterChange(kind, id, role, ctx);
      const nl = document.querySelector(`[data-chatlog="${id}"][data-ctx="${ctx}"]`);
      if (nl) nl.scrollTop = nl.scrollHeight;
      return;
    }

    const pf = e.target.closest('form[data-tact="pay-form"]');
    if (pf) {
      e.preventDefault();
      const id = pf.dataset.id;
      const r = reqById(id);
      if (!r) return;
      const role = myRole();
      const amount = Number((pf.querySelector('[name="amount"]') || {}).value) || 0;
      if (!amount) { toast('اكتب المبلغ المقبوض'); return; }
      const atVal = (pf.querySelector('[name="at"]') || {}).value;
      const note = ((pf.querySelector('[name="note"]') || {}).value || '').trim();
      const invNo = ((pf.querySelector('[name="invoiceNo"]') || {}).value || '').trim();
      r.payment = r.payment || {};
      r.payment.linkPayments = linkPayments(r);
      const editId = pf.dataset.pay;
      const pends = pending[id] || {};
      if (editId) {
        const li = r.payment.linkPayments.find(x => x.id === editId);
        if (li) {
          const at = nowIso();
          li.edits = li.edits || [];
          li.edits.push({ at, by: role, from: `${li.amount} ${cur()}`, to: `${amount} ${cur()}` });
          li.amount = amount;
          li.at = atVal ? new Date(atVal + 'T12:00:00').toISOString() : li.at;
          li.note = note;
          if (invNo) li.invoice = Object.assign({}, li.invoice, { number: invNo });
          if (pends.screenshot) li.screenshot = { img: pends.screenshot, at };
          if (pends.invoice) li.invoice = Object.assign({}, li.invoice, { img: pends.invoice, at });
          li.editedAt = at; li.editedBy = role;
          pushSystem(r, role, `تعديل دفعة عبر رابط الدفع: ${money(amount)}`);
        }
      } else {
        const at = atVal ? new Date(atVal + 'T12:00:00').toISOString() : nowIso();
        r.payment.linkPayments.push({
          id: uid('lp'), at, amount, note, by: role,
          screenshot: pends.screenshot ? { img: pends.screenshot, at } : null,
          invoice: (pends.invoice || invNo) ? { img: pends.invoice || null, at, number: invNo } : null
        });
        pushSystem(r, role, `دفعة مقبوضة عبر رابط الدفع: ${money(amount)}`);
      }
      if (!r.payment.linkSentAt && r.payment.link) r.payment.linkSentAt = nowIso();
      r.payment.state = remaining(r) === 0 ? 'paid' : 'link';
      markSeen(r, role);
      await saveAll();
      clearPayForm(id);
      if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      toast('انحفظت الدفعة');
      return;
    }
  });

  document.addEventListener('change', async (e) => {
    const f = e.target.closest('input[type="file"][data-slot]');
    if (f) { await onFile(f); return; }
    const exp = e.target.closest('input[data-tact="exp"]');
    if (exp) {
      const r = reqById(exp.dataset.id);
      if (!r) return;
      const v = Number(exp.value) || 0;
      r.payment = r.payment || {};
      if (v !== expectedTotal(r)) {
        r.payment.expectedTotal = v;
        r.payment.state = remaining(r) === 0 ? 'paid' : (linkPayments(r).length ? 'link' : 'wait');
        r.editedAt = nowIso(); r.editedBy = myRole();
        pushSystem(r, myRole(), `تعديل الإجمالي المطلوب: ${money(v)}`);
        await saveAll();
        if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
        if (MT.app && MT.app.refresh) MT.app.refresh();
        toast('تحدّث الإجمالي المطلوب');
      }
    }
  });

  document.addEventListener('click', async (e) => {
    const z = e.target.closest('[data-tact="zoom"]');
    if (z) { openLightbox(z.getAttribute('src')); return; }

    const rt = e.target.closest('[data-tact="reply-to"]');
    if (rt) {
      const chat = rt.dataset.chat || 'oteller';
      const form = document.querySelector('.chat-compose.merged');
      const sel = form && form.querySelector('[data-tact="cmp-target"]');
      if (form && sel) {
        sel.value = rt.dataset.id;
        form.dataset.id = rt.dataset.id;
        form.dataset.owner = chat === 'gunluk' ? 'job' : 'req';
        if (MT.app && MT.app.setComposeTarget) MT.app.setComposeTarget(chat, rt.dataset.id);
        const ta = form.querySelector('textarea');
        if (ta) { ta.focus(); ta.scrollIntoView({ block: 'center' }); }
        const opt = sel.options[sel.selectedIndex];
        toast('صار الرد على: ' + (opt ? opt.text : ''));
      }
      return;
    }

    const ot = e.target.closest('[data-otick]');
    if (ot) {
      const r = reqById(ot.dataset.otick);
      if (!r) return;
      const role = myRole();
      if (setOfferTick(r, role) === 'ro') { toast('ماجد هو اللي بيأشّرها'); return; }
      await saveAll();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
      try { await MT.alerts.dispatch(st()); } catch (_) {}
      toast(r.offerTick ? 'انحط التأشير — إبراهيم بيشوفه' : 'انشال التأشير');
      return;
    }

    const t = e.target.closest('[data-tact]');
    if (!t) return;
    const act = t.dataset.tact;
    if (['compose', 'pay-form'].includes(act)) return;

    if (act === 'price-toggle') {
      const form = t.closest('form[data-tact="compose"]');
      const fields = form && form.querySelector('.chat-price-fields');
      if (fields) { fields.hidden = !fields.hidden; if (!fields.hidden) { const i = fields.querySelector('input[name="buy"]'); if (i) i.focus(); } }
      return;
    }

    if (act === 'edit') {
      const kind = t.dataset.owner, id = t.dataset.id, ctx = t.dataset.ctx || 's';
      const obj = objById(kind, id);
      if (!obj) return;
      rerenderThread(obj, kind, myRole(), t.dataset.msg, ctx);
      const ta = document.querySelector(`[data-edit-input="${t.dataset.msg}"]`);
      if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      return;
    }

    if (act === 'cancel-edit') {
      const kind = t.dataset.owner, id = t.dataset.id, ctx = t.dataset.ctx || 's';
      const obj = objById(kind, id);
      if (obj) rerenderThread(obj, kind, myRole(), null, ctx);
      return;
    }

    if (act === 'save-edit') {
      const kind = t.dataset.owner, id = t.dataset.id, msgId = t.dataset.msg, ctx = t.dataset.ctx || 's';
      const obj = objById(kind, id);
      const ta = document.querySelector(`[data-edit-input="${msgId}"]`);
      if (!obj || !ta) return;
      const role = myRole();
      const m = editMessage(obj, msgId, role, ta.value);
      if (!m) { toast('ما تغيّر شي'); rerenderThread(obj, kind, role, null, ctx); return; }
      markSeen(obj, role);
      await saveAll();
      await afterChange(kind, id, role, ctx);
      const eb = document.querySelector(`.bub[data-msg="${msgId}"]`);
      if (eb) eb.scrollIntoView({ block: 'center', behavior: 'smooth' });
      toast('انحفظ التعديل — انحط عليه «معدّل» ووصل تنبيه للطرف التاني');
      return;
    }

    if (act === 'save-link') {
      const r = reqById(t.dataset.id);
      if (!r) return;
      const inp = document.getElementById('pay-link');
      const v = (inp.value || '').trim();
      r.payment = r.payment || {};
      if (v !== (r.payment.link || '')) {
        r.payment.link = v;
        if (v && !r.payment.linkSentAt) r.payment.linkSentAt = nowIso();
        if (r.payment.state !== 'paid') r.payment.state = v ? 'link' : 'wait';
        r.editedAt = nowIso(); r.editedBy = myRole();
        pushSystem(r, myRole(), v ? 'رابط الدفع: تحديث الرابط' : 'رابط الدفع: انحذف');
        await saveAll();
        if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
        if (MT.app && MT.app.refresh) MT.app.refresh();
        toast('انحفظ رابط الدفع');
      } else { toast('الرابط نفس الشي'); }
      return;
    }

    if (act === 'pay-edit') {
      const r = reqById(t.dataset.id);
      const li = r && linkPayments(r).find(x => x.id === t.dataset.pay);
      const form = document.querySelector(`form[data-tact="pay-form"][data-id="${t.dataset.id}"]`);
      if (!r || !li || !form) return;
      form.dataset.pay = li.id;
      const title = form.querySelector('.pay-form-title');
      if (title) title.textContent = 'تعديل دفعة مقبوضة';
      form.querySelector('[name="amount"]').value = li.amount;
      form.querySelector('[name="at"]').value = li.at ? isoLocal(li.at) : todayIso();
      form.querySelector('[name="note"]').value = li.note || '';
      form.querySelector('[name="invoiceNo"]').value = (li.invoice && li.invoice.number) || '';
      pending[r.id] = {};
      form.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }

    if (act === 'pay-del') {
      const r = reqById(t.dataset.id);
      if (!r) return;
      const li = linkPayments(r).find(x => x.id === t.dataset.pay);
      if (!li) return;
      r.payment.linkPayments = linkPayments(r).filter(x => x.id !== li.id);
      r.payment.state = remaining(r) === 0 ? 'paid' : (linkPayments(r).length ? 'link' : (r.payment.link ? 'link' : 'wait'));
      r.editedAt = nowIso(); r.editedBy = myRole();
      pushSystem(r, myRole(), `حذف دفعة عبر رابط الدفع كانت ${money(li.amount)}`);
      await saveAll();
      if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      toast('انحذفت الدفعة');
      return;
    }

    if (act === 'pay-reset') { clearPayForm(t.dataset.id); return; }

    if (act === 'tick') {
      const r = reqById(t.dataset.id);
      if (!r) return;
      const role = myRole();
      setTick(r, t.dataset.k, role);
      await saveAll();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
      try { await MT.alerts.dispatch(st()); } catch (_) {}
      const other = role === 'majed' ? 'إبراهيم' : 'ماجد';
      toast(r.confirmaTicks && r.confirmaTicks[t.dataset.k] ? `انحط التأكيد — ${other} بيشوفه` : 'انشال التأكيد');
      return;
    }

    if (act === 'post-job') {
      const r = reqById(t.dataset.id);
      if (!r) return;
      const role = myRole();
      if (!postJob(r, role)) { toast('الشغلة منزّلة عالمحادثة من قبل'); return; }
      markSeen(r, role);
      await saveAll();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      if (MT.app && MT.app.refreshSheet) MT.app.refreshSheet();
      toast('انزلت الشغلة عالمحادثة');
      return;
    }

    if (act === 'pay-seen') {
      const r = reqById(t.dataset.id);
      const li = r && linkPayments(r).find(x => x.id === t.dataset.pay);
      if (!r || !li) return;
      const role = myRole();
      if (li.seen) { delete li.seen; pushSystem(r, role, 'شال علامة «شاهدت» عن دفعة رابط الدفع'); }
      else { li.seen = { at: nowIso(), by: role }; pushSystem(r, role, `شاهد دفعة رابط الدفع (${money(li.amount)})`); }
      await saveAll();
      if (MT.app && MT.app.refresh) MT.app.refresh();
      const still = document.getElementById('payview');
      if (still) openPayView(r, li);
      toast(li.seen ? 'مسجّل إنك شفتها' : 'انشالت العلامة');
      return;
    }

    if (act === 'pay-open') {
      const r = reqById(t.dataset.id);
      const li = r && linkPayments(r).find(x => x.id === t.dataset.pay);
      if (r && li) openPayView(r, li);
      return;
    }

    if (act === 'pay-close') { closePayView(); return; }

    if (act === 'pay-edit-open') {
      const rid = t.dataset.id, pid = t.dataset.pay;
      closePayView();
      if (MT.app && MT.app.openPaymentEdit) MT.app.openPaymentEdit(rid, pid);
      return;
    }
  });

  /* ---------- lightbox ---------- */
  function openLightbox(src) {
    if (!src) return;
    const d = document.createElement('div');
    d.className = 'lightbox';
    d.innerHTML = `<button class="x" aria-label="إغلاق">✕</button><img src="${esc(src)}" alt="" />`;
    d.addEventListener('click', () => d.remove());
    document.body.appendChild(d);
  }

  MT.thread = {
    migrate, html, markSeen, pushSystem, newEditsFor, editChip, lastEdit, chip,
    paySection, odemeView, payPending, openPayView, closePayView,
    unanswered, waitingCount, ticksHtml, needsHotel, needsCar, postJob, hasJobPost, jobPost, expectedTotal, received, remaining, linkPayments,
    offerTickHtml, setOfferTick, hasPrice, payCard,
    money, readImage
  };
})();
