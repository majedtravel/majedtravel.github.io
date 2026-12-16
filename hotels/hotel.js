/* Majed Travel — hotel booking (client-side, no server) */
(function () {
  var WA = 'https://wa.me/905411459996';
  var DATA = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function today() { var d = new Date(); d.setHours(12, 0, 0, 0); return d; }
  function nights(a, b) {
    if (!a || !b) return 0;
    var x = new Date(a + 'T12:00:00'), y = new Date(b + 'T12:00:00');
    var n = Math.round((y - x) / 86400000);
    return n > 0 ? n : 0;
  }
  function fmtDate(a) {
    if (!a) return '—';
    var d = new Date(a + 'T12:00:00');
    try { return d.toLocaleDateString('ar', { day: '2-digit', month: 'long', year: 'numeric' }); }
    catch (e) { return a; }
  }
  function qs() {
    var o = {}, p = location.search.replace(/^\?/, '').split('&');
    for (var i = 0; i < p.length; i++) { if (!p[i]) continue; var kv = p[i].split('='); o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); }
    return o;
  }

  function params() {
    var q = qs();
    return {
      in: q.in || '', out: q.out || '',
      ad: Math.min(9, Math.max(1, parseInt(q.ad || '2', 10) || 2)),
      ch: Math.min(8, Math.max(0, parseInt(q.ch || '0', 10) || 0)),
      rm: Math.min(4, Math.max(1, parseInt(q.rm || '1', 10) || 1))
    };
  }

  function waLink(h, room, p) {
    var n = nights(p.in, p.out);
    var lines = ['طلب حجز فندق — Majed Travel', 'الفندق: ' + h.name_ar + ' (' + h.name_en + ')'];
    if (room) lines.push('الغرفة: ' + room.name_ar + ' (' + room.name_en + ')');
    lines.push('الوصول: ' + (p.in ? p.in : 'لم تُحدَّد'));
    lines.push('المغادرة: ' + (p.out ? p.out : 'لم تُحدَّد'));
    if (n) lines.push('الليالي: ' + n);
    lines.push('البالغون: ' + p.ad);
    lines.push('الأطفال: ' + p.ch);
    lines.push('الغرف: ' + p.rm);
    lines.push('السعر: عند الطلب');
    lines.push('رابط الفندق: https://majedtravel.github.io/hotels/hotel.html?slug=' + h.slug);
    return WA + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function capLabel(n) {
    if (n === 1) return 'شخص واحد';
    if (n === 2) return 'شخصين';
    if (n >= 3 && n <= 10) return n + ' أشخاص';
    return 'حتى ' + n + ' أشخاص';
  }

  function bfLabel(b) {
    if (!b) return '';
    if (b === 'مشمول') return 'فطور مشمول';
    if (b === 'متاح مقابل رسوم') return 'فطور مدفوع اختياري';
    if (b === 'غير مضمّن') return 'بدون فطور';
    return b;
  }

  function perRoomCap(p) { return Math.ceil((p.ad + p.ch) / p.rm); }

  function suitable(h, p) {
    var need = perRoomCap(p);
    return h.rooms.filter(function (r) { return (r.cap || 0) >= need; });
  }

  function roomRow(r) {
    var specs = [];
    if (r.m2) specs.push(r.m2 + ' م²');
    specs.push('حتى ' + capLabel(r.cap));
    return '<div class="rrow"><div><b>' + esc(r.name_ar) + '</b><small>' + esc(specs.join(' · ')) +
      (r.breakfast ? ' · ' + esc(bfLabel(r.breakfast)) : '') + '</small></div><span class="ask">السعر عند الطلب</span></div>';
  }

  /* ---------------- index page ---------------- */
  function renderIndex() {
    var p = params();
    var host = $('#results');
    var head = $('#rhead');
    var sum = $('#sum');
    var list = DATA.hotels.slice();

    var rows = [];
    list.forEach(function (h) {
      var ok = p.in && p.out && nights(p.in, p.out) ? suitable(h, p) : h.rooms;
      if (!ok.length) return;
      rows.push({ h: h, rooms: ok });
    });
    /* order follows data/hotels.json */

    if (p.in && p.out && nights(p.in, p.out)) {
      head.textContent = rows.length ? 'فنادق فيها غرف تناسب ' + (p.ad + p.ch) + ' أشخاص' : 'ما في غرف مطابقة';
      sum.textContent = fmtDate(p.in) + ' ← ' + fmtDate(p.out) + ' · ' + nights(p.in, p.out) + ' ليالٍ · ' + p.ad + ' بالغين' +
        (p.ch ? ' + ' + p.ch + ' أطفال' : '') + ' · ' + p.rm + ' غرفة';
    } else {
      head.textContent = 'كل الفنادق';
      sum.textContent = 'حدّد التواريخ وعدد الأشخاص لحتى نطلعلك الغرف المناسبة.';
    }

    host.innerHTML = '';
    if (!rows.length) {
      host.innerHTML = '<div class="empty">ما لقينا غرفة تناسب عددكم بهالتواريخ.<br>جرّب زيادة عدد الغرف أو تواصل معنا على واتساب ونلاقيلك بديل.</div>';
      return;
    }
    rows.forEach(function (row) {
      var h = row.h;
      var c = el('div', 'hcard');
      c.innerHTML =
        '<a class="ph" href="hotel.html?slug=' + h.slug + '&' + (p.in ? 'in=' + p.in + '&out=' + p.out + '&ad=' + p.ad + '&ch=' + p.ch + '&rm=' + p.rm : '') + '">' +
        '<img loading="lazy" src="' + h.photos[0] + '" alt="' + esc(h.name_ar) + '">' +
        '<span class="rate">' + esc(h.rating_badge || ('★ ' + h.rating)) + '</span></a>' +
        '<div class="body"><h3>' + esc(h.name_ar) + '</h3><div class="en">' + esc(h.name_en) + '</div>' +
        '<div class="area">' + esc(h.area_ar) + '</div>' +
        '<div class="rlist">' + row.rooms.slice(0, 3).map(roomRow).join('') + '</div>' +
        (row.rooms.length > 3 ? '<a class="more" href="hotel.html?slug=' + h.slug + '">+' + (row.rooms.length - 3) + ' غرف ثانية ←</a>' : '') +
        '<div class="acts"><a class="btn btn-ghost btn-sm" href="hotel.html?slug=' + h.slug +
        (p.in ? '&in=' + p.in + '&out=' + p.out + '&ad=' + p.ad + '&ch=' + p.ch + '&rm=' + p.rm : '') +
        '">شوف الغرف</a><a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + waLink(h, null, p) + '">اطلب على واتساب</a></div></div>';
      host.appendChild(c);
    });
  }

  function bindSearch() {
    var p = params();
    var f = $('#f');
    var d = today();
    var defIn = iso(new Date(d.getTime() + 86400000));
    var defOut = iso(new Date(d.getTime() + 4 * 86400000));
    f.in.value = p.in || defIn;
    f.out.value = p.out || defOut;
    if ($('#hotel') && !p.in) { f.in.value = ''; f.out.value = ''; }
    f.ad.value = String(p.ad); f.ch.value = String(p.ch); f.rm.value = String(p.rm);
    f.in.min = iso(d); f.out.min = iso(d);
    function upd() {
      var n = nights(f.in.value, f.out.value);
      $('#nights').textContent = n ? n + ' ليالٍ' : 'تاريخ المغادرة لازم يكون بعد الوصول';
      if (f.in.value) f.out.min = f.in.value;
    }
    f.addEventListener('input', upd); upd();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = nights(f.in.value, f.out.value);
      if (!n) { $('#nights').textContent = 'تاريخ المغادرة لازم يكون بعد تاريخ الوصول'; return; }
      var q = 'in=' + f.in.value + '&out=' + f.out.value + '&ad=' + f.ad.value + '&ch=' + f.ch.value + '&rm=' + f.rm.value;
      if ($('#hotel')) {
        q = 'slug=' + encodeURIComponent(qs().slug || '') + '&' + q;
        history.replaceState(null, '', '?' + q);
        renderHotel();
        var rr = $('#rooms'); if (rr && rr.scrollIntoView) rr.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        history.replaceState(null, '', '?' + q);
        renderIndex();
        var r = $('#results'); if (r && r.scrollIntoView) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* ---------------- hotel page ---------------- */
  function renderHotel() {
    var slug = qs().slug || '';
    var h = DATA.hotels.filter(function (x) { return x.slug === slug; })[0];
    var root = $('#hotel');
    if (!h) { root.innerHTML = '<div class="empty">ما لقينا هالفندق. <a href="./">رجوع لكل الفنادق</a></div>'; return; }
    document.title = h.name_ar + ' — حجز | Majed Travel';
    var p = params();
    var n = nights(p.in, p.out);
    var rooms = (n ? suitable(h, p) : h.rooms);
    var hidden = h.rooms.length - rooms.length;

    var kv = '<dl class="kv">' +
      '<dt>ساعات الدخول</dt><dd>' + esc(h.checkin) + '</dd>' +
      '<dt>ساعات الخروج</dt><dd>' + esc(h.checkout) + '</dd>' +
      '<dt>الإلغاء والدفع</dt><dd>' + esc(h.cancel_ar) + '</dd>' +
      '<dt>العنوان</dt><dd>' + esc(h.address) + '</dd></dl>';

    root.innerHTML =
      '<div class="hhead"><h1>' + esc(h.name_ar) + '</h1><div class="en">' + esc(h.name_en) + '</div>' +
      '<div class="area">' + esc(h.area_ar) + ' · ' + esc(h.rating_badge || ('★ ' + h.rating + ' (' + h.reviews + ' تقييم)')) + '</div></div>' +
      '<div class="gal">' + h.photos.slice(0, 5).map(function (s) { return '<img loading="lazy" src="' + s + '" alt="' + esc(h.name_ar) + '">'; }).join('') + '</div>' +
      (h.notes_ar ? '<div class="note">' + esc(h.notes_ar) + '</div>' : '') +
      '<h2 class="sec">عن الفندق</h2><div class="card"><p>' + esc(h.desc_ar) + '</p></div>' +
      '<h2 class="sec">خصائص الفندق</h2><div class="card"><div class="am">' + h.amenities_ar.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div></div>' +
      '<h2 class="sec">الشروط وساعات الدخول</h2><div class="card">' + kv + '</div>' +
      '<h2 class="sec">الغرف' + (n ? ' المناسبة لـ ' + (p.ad + p.ch) + ' أشخاص' : '') + '</h2>' +
      (n ? '<p class="sum" style="font-size:13.5px;color:var(--mut);margin:-2px 0 10px">' + fmtDate(p.in) + ' ← ' + fmtDate(p.out) + ' · ' + n + ' ليالٍ · ' + p.ad + ' بالغين' + (p.ch ? ' + ' + p.ch + ' أطفال' : '') + ' · ' + p.rm + ' غرفة' +
        (hidden > 0 ? ' — فيه ' + hidden + ' غرفة ثانية ما بتكفي عددكم' : '') + '</p>' : '') +
      '<div id="rooms">' + (rooms.length ? rooms.map(function (r) { return roomCard(h, r, p); }).join('') : '<div class="empty">ما في غرفة بهالفندق تناسب عددكم. <a href="./">شوف فنادق ثانية</a></div>') + '</div>' +
      '<h2 class="sec">بدك تحجز؟</h2><div class="card"><p style="font-size:14.5px;color:var(--mut)">السعر النهائي يوصل منّا على واتساب بعد تأكيد التوفر — اضغط «أرسل الطلب» بجانب الغرفة يلي عجبتك.</p></div>';

    if (!n) {
      var bar = el('div', 'note', 'حدّد التواريخ فوق حتى نعرض الغرف المناسبة لعددكم — أو اطلب أي غرفة والسعر بيوصلك على واتساب.');
      $('#rooms').parentNode.insertBefore(bar, $('#rooms'));
    }
  }

  function roomCard(h, r, p) {
    var specs = [];
    if (r.m2) specs.push(r.m2 + ' م²');
    specs.push('حتى ' + capLabel(r.cap));
    if (r.breakfast) specs.push(bfLabel(r.breakfast));
    if (r.refundable) specs.push('إلغاء مجاني متاح');
    return '<div class="room"><div class="t"><div><h3>' + esc(r.name_ar) + '</h3><div class="ren">' + esc(r.name_en) + '</div></div></div>' +
      '<div class="specs">' + specs.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>' +
      (r.beds.length ? '<div class="beds">' + r.beds.map(esc).join(' · ') + '</div>' : '') +
      (r.feats.length ? '<div class="feats">' + r.feats.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="foot"><div class="price">السعر<b>عند الطلب</b></div>' +
      '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + waLink(h, r, p) + '">أرسل الطلب على واتساب</a></div></div>';
  }


  /* ---------------- transfer form ---------------- */
  function fmtDT(v) {
    if (!v) return '';
    return v.replace('T', ' ');
  }

  function transferLink() {
    var pax = $('#tp').value, bags = $('#tb').value, fl = $('#tfl').value.trim();
    var tin = fmtDT($('#tin').value), tout = fmtDT($('#tout').value);
    var area = $('#tarea').value.trim(), note = $('#tnote').value.trim(), acc = $('#tacc').value;
    var L = ['طلب ترانسفير — Majed Travel'];
    L.push('الركاب: ' + pax);
    L.push('الشنط: ' + bags);
    if (fl) L.push('رقم الرحلة: ' + fl);
    L.push('وقت الوصول: ' + (tin || 'لم يُحدَّد'));
    if (tout) L.push('وقت المغادرة: ' + tout);
    L.push('المنطقة أو الفندق: ' + (area || 'لم يُحدَّد'));
    if (acc && acc !== 'بدون') L.push('احتياج خاص: ' + acc);
    if (note) L.push('ملاحظات: ' + note);
    L.push('السعر: عند الطلب');
    return WA + '?text=' + encodeURIComponent(L.join('\n'));
  }

  function bindTransfer() {
    var btn = $('#twa'), hint = $('#thint');
    function upd() {
      var okArea = $('#tarea').value.trim().length > 1;
      var okIn = !!$('#tin').value;
      var ok = okArea && okIn;
      btn.href = transferLink();
      btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
      hint.textContent = ok
        ? 'السعر عند الطلب — بيوصلك على واتساب.'
        : (!okIn ? 'حدّد تاريخ ووقت الوصول حتى ينفتح زر الإرسال.' : 'اكتب المنطقة أو اسم الفندق حتى ينفتح زر الإرسال.');
    }
    ['tp', 'tb', 'tfl', 'tin', 'tout', 'tarea', 'tnote', 'tacc'].forEach(function (id) {
      var e = $('#' + id); if (e) { e.addEventListener('input', upd); e.addEventListener('change', upd); }
    });
    upd();
  }

  function bindTabs() {
    var th = $('#tabHotels'), tt = $('#tabTransfer');
    if (!th || !tt) return;
    function go(which) {
      var isT = which === 'transfer';
      th.classList.toggle('on', !isT); tt.classList.toggle('on', isT);
      th.setAttribute('aria-selected', String(!isT)); tt.setAttribute('aria-selected', String(isT));
      $('#f').hidden = isT;
      $('#tf').hidden = !isT;
      $('#hotelBlock').hidden = isT;
      $('#transferBlock').hidden = !isT;
      var h1 = document.querySelector('.hero h1'), hp = document.querySelector('.hero p');
      if (h1 && hp) {
        if (isT) {
          h1.textContent = 'اطلب مواصلاتك من وإلى المطار';
          hp.textContent = 'استقبال وتوديع بمطار إسطنبول أو صبحة، سيارات خاصة مع سائق. عبّي التفاصيل وبيوصلك السعر على واتساب.';
        } else {
          h1.textContent = 'اختار فندقك بالتاريخ والغرف';
          hp.textContent = 'حدّد تواريخ الوصول والمغادرة وعدد الأشخاص — منعرضلك الغرف يلي بتكفي عددكم بكل فندق، بمساحتها وسريرها وفطورها. السعر النهائي بيوصلك على واتساب بعد ما نأكد التوفر.';
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    th.addEventListener('click', function () { go('hotels'); });
    tt.addEventListener('click', function () { go('transfer'); });
    if (qs().mode === 'transfer') go('transfer');
  }

  /* ---------------- boot ---------------- */
  fetch('../data/hotels.json?v=' + Date.now(), { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    DATA = d;
    if ($('#f')) bindSearch();
    if ($('#tf')) { bindTransfer(); bindTabs(); }
    if ($('#results')) renderIndex();
    if ($('#hotel')) renderHotel();
  }).catch(function (e) {
    var t = $('#results') || $('#hotel');
    if (t) t.innerHTML = '<div class="empty">صار خطأ بتحميل بيانات الفنادق. جرّب تحديث الصفحة أو راسلنا على واتساب.</div>';
  });
})();
