/* Majed Travel — shared hotel template: policy popup, dates & guests, room counter, WhatsApp request */
(function () {
  var WA = 'https://wa.me/905411459996';
  var LANGS = ['ar', 'en', 'tr'];
  var S = {
    ar: {
      hello: 'مرحبا، بدي أحجز في',
      ci: 'الدخول', co: 'الخروج',
      night: 'ليلة', nights: 'ليالٍ',
      adults: 'بالغ', children: 'أطفال',
      agesWord: 'أعمار الأطفال',
      roomsWord: 'الغرف',
      noRooms: 'بدون تحديد غرف بعد',
      pickDates: 'اختر تاريخ الدخول والخروج',
      badOrder: 'تاريخ الخروج لازم يكون بعد تاريخ الدخول',
      oneNight: 'ليلة واحدة',
      ageLabel: 'عمر الطفل',
      agePick: 'العمر',
      roomOne: 'غرفة',
      roomMany: 'غرف',
      rcNone: 'ما في غرف مختارة — الحد الأدنى المطلوب {minP} لـ {guests} ضيوف.',
      rcOk: 'السعة كافية: {roomsP} لـ {guests} ضيوف (السعة {cap}).',
      rcBad: 'السعة غير كافية: الغرف المختارة تكفي {cap} من {guests} ضيوف — زيد {moreP} على الأقل.',
      rcBlock: 'أزرار واتساب مقفولة لحد ما تكفي الغرف عدد الضيوف.',
      priceNote: 'الأسعار عند الطلب — نبعتلك السعر على واتساب.',
      askRoom: 'اسأل عن هالغرفة على واتساب',
      sendAll: 'أرسل الطلب على واتساب',
      more: 'شاهد المزيد من الغرف',
      moreRooms: 'شاهد المزيد من الغرف',
      morePhotos: 'المزيد من الصور'
    },
    en: {
      hello: 'Hello, I would like to book',
      ci: 'Check-in', co: 'Check-out',
      night: 'night', nights: 'nights',
      adults: 'adults', children: 'children',
      agesWord: 'children ages',
      roomsWord: 'Rooms',
      noRooms: 'no rooms selected yet',
      pickDates: 'Choose your check-in and check-out dates',
      badOrder: 'Check-out has to be after check-in',
      oneNight: '1 night',
      ageLabel: 'Child age',
      agePick: 'Age',
      roomOne: 'room', roomMany: 'rooms',
      rcNone: 'No rooms selected yet — you need at least {minP} for {guests} guests.',
      rcOk: 'Capacity is enough: {roomsP} for {guests} guests (capacity {cap}).',
      rcBad: 'Not enough capacity: the selected rooms hold {cap} of {guests} guests — add at least {moreP}.',
      rcBlock: 'The WhatsApp buttons stay locked until the rooms fit the party.',
      priceNote: 'Prices on request — we send the price on WhatsApp.',
      askRoom: 'Ask about this room on WhatsApp',
      sendAll: 'Send the request on WhatsApp',
      more: 'See more rooms',
      moreRooms: 'See more rooms',
      morePhotos: 'More photos'
    },
    tr: {
      hello: 'Merhaba, rezervasyon yapmak istiyorum:',
      ci: 'Giriş', co: 'Çıkış',
      night: 'gece', nights: 'gece',
      adults: 'yetişkin', children: 'çocuk',
      agesWord: 'çocuk yaşları',
      roomsWord: 'Odalar',
      noRooms: 'henüz oda seçilmedi',
      pickDates: 'Giriş ve çıkış tarihlerini seçin',
      badOrder: 'Çıkış tarihi girişten sonra olmalı',
      oneNight: '1 gece',
      ageLabel: 'Çocuk yaşı',
      agePick: 'Yaş',
      roomOne: 'oda', roomMany: 'oda',
      rcNone: 'Henüz oda seçilmedi — {guests} kişi için en az {minP} gerekiyor.',
      rcOk: 'Kapasite yeterli: {guests} kişi için {roomsP} (kapasite {cap}).',
      rcBad: 'Kapasite yetersiz: seçilen odalar {guests} kişiden {cap} kişiyi alıyor — en az {moreP} ekleyin.',
      rcBlock: 'Odalar kişi sayısına yetene kadar WhatsApp düğmeleri kapalı.',
      priceNote: 'Fiyatlar talep üzerine — fiyatı WhatsApp\'tan gönderiyoruz.',
      askRoom: 'Bu oda için WhatsApp\'tan sorun',
      sendAll: 'Talebi WhatsApp\'tan gönder',
      more: 'Daha fazla oda gör',
      moreRooms: 'Daha fazla oda gör',
      morePhotos: 'Daha fazla fotoğraf'
    }
  };

  var lang = 'ar';
  var state = { ci: '', co: '', adults: 2, children: 0, ages: [], rooms: {} };
  var rooms = window.MT_ROOMS || [];
  var hotel = window.MT_HOTEL || { ar: '', en: '', tr: '' };

  function L() { return S[lang] || S.ar; }
  function fill(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fdate(v) {
    if (!v) return '';
    var p = v.split('-');
    return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : v;
  }
  function nights() {
    if (!state.ci || !state.co) return 0;
    var a = new Date(state.ci + 'T00:00:00'), b = new Date(state.co + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function guests() { return state.adults + state.children; }
  function maxCap() { var m = 1; rooms.forEach(function (r) { if (r.cap > m) m = r.cap; }); return m; }
  function minRooms() { return Math.max(1, Math.ceil(guests() / maxCap())); }
  function chosen() {
    var total = 0, cap = 0;
    rooms.forEach(function (r) {
      var c = state.rooms[r.slug] || 0;
      total += c; cap += c * r.cap;
    });
    return { total: total, cap: cap };
  }
  function roomName(r) { return r[lang] || r.en || r.ar; }
  function roomsPhrase(n) {
    if (lang === 'ar') return n === 1 ? 'غرفة واحدة' : n === 2 ? 'غرفتين' : n + ' غرف';
    if (lang === 'tr') return n + ' oda';
    return n + (n === 1 ? ' room' : ' rooms');
  }
  function roomLines() {
    var out = [];
    rooms.forEach(function (r) {
      var c = state.rooms[r.slug] || 0;
      if (c > 0) out.push(roomName(r) + ' × ' + c);
    });
    return out.join(' + ');
  }
  function details() {
    var t = L(), parts = [];
    if (state.ci && state.co && nights() > 0) {
      var n = nights();
      parts.push(t.ci + ' ' + fdate(state.ci) + ' · ' + t.co + ' ' + fdate(state.co) + ' (' + (n === 1 ? t.oneNight : n + ' ' + t.nights) + ')');
    }
    parts.push(state.adults + ' ' + t.adults);
    if (state.children > 0) {
      var ag = state.ages.filter(function (a) { return a !== '' && a !== null && a !== undefined; });
      parts.push(state.children + ' ' + t.children + (ag.length ? ' (' + t.agesWord + ': ' + ag.join(', ') + ')' : ''));
    }
    var rl = roomLines();
    parts.push(t.roomsWord + ': ' + (rl || t.noRooms));
    return parts.join(' · ');
  }
  function waHref(prefix) {
    var msg = L().hello + ' ' + (hotel[lang] || hotel.en || '') + ' — ' + (prefix ? prefix + ' ' : '') + details() +
      ' — ' + location.href.split('#')[0];
    return WA + '?text=' + encodeURIComponent(msg);
  }
  function fits() {
    var c = chosen();
    return !(c.total > 0 && c.cap < guests());
  }

  /* ---------- render ---------- */
  function renderNights() {
    var el = document.getElementById('nights');
    if (!el) return;
    var n = nights();
    if (!state.ci || !state.co) { el.textContent = L().pickDates; return; }
    if (n <= 0) { el.textContent = L().badOrder; return; }
    el.textContent = n === 1 ? L().oneNight : n + ' ' + L().nights;
  }

  function renderAges() {
    var box = document.getElementById('ages');
    if (!box) return;
    var keep = state.ages.slice();
    box.innerHTML = '';
    state.ages = [];
    for (var i = 0; i < state.children; i++) {
      var val = keep[i] !== undefined ? keep[i] : '';
      state.ages.push(val);
      var row = document.createElement('label');
      row.className = 'age';
      var sp = document.createElement('span');
      sp.className = 't';
      sp.textContent = L().ageLabel + ' ' + (i + 1);
      var sel = document.createElement('select');
      sel.setAttribute('data-age', String(i));
      sel.setAttribute('aria-label', L().ageLabel + ' ' + (i + 1));
      var o0 = document.createElement('option');
      o0.value = ''; o0.textContent = L().agePick;
      sel.appendChild(o0);
      for (var a = 0; a <= 17; a++) {
        var o = document.createElement('option');
        o.value = String(a); o.textContent = String(a);
        if (String(val) === String(a)) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', function (e) {
        state.ages[Number(e.target.getAttribute('data-age'))] = e.target.value;
        renderWa();
      });
      row.appendChild(sp); row.appendChild(sel);
      box.appendChild(row);
    }
  }

  function renderCounter() {
    var sum = document.getElementById('rcsum');
    if (!sum) return;
    var c = chosen(), g = guests(), t = L();
    sum.className = 'rc-sum';
    if (c.total === 0) {
      sum.classList.add('none');
      sum.textContent = fill(t.rcNone, { minP: roomsPhrase(minRooms()), guests: g });
    } else if (c.cap < g) {
      sum.classList.add('bad');
      var need = Math.ceil((g - c.cap) / maxCap());
      sum.textContent = fill(t.rcBad, { cap: c.cap, guests: g, moreP: roomsPhrase(need) });
    } else {
      sum.classList.add('ok');
      sum.textContent = fill(t.rcOk, { roomsP: roomsPhrase(c.total), guests: g, cap: c.cap });
    }
    document.querySelectorAll('.rc-row').forEach(function (row) {
      var slug = row.getAttribute('data-slug');
      var n = state.rooms[slug] || 0;
      row.classList.toggle('on', n > 0);
      var out = row.querySelector('output');
      if (out) out.textContent = String(n);
      var minus = row.querySelector('[data-step="-1"]');
      if (minus) minus.disabled = n <= 0;
    });
    var note = document.getElementById('rcnote');
    if (note) note.textContent = fits() ? '' : t.rcBlock;
  }

  function renderWa() {
    var ok = fits();
    document.querySelectorAll('[data-wa]').forEach(function (a) {
      var kind = a.getAttribute('data-wa');
      var prefix = '';
      if (kind && kind !== 'hotel') {
        var r = rooms.filter(function (x) { return x.slug === kind; })[0];
        if (r) prefix = roomName(r) + '.';
      }
      a.setAttribute('href', waHref(prefix));
      a.classList.toggle('dis', !ok);
      a.setAttribute('aria-disabled', ok ? 'false' : 'true');
      if (!ok) a.setAttribute('tabindex', '-1'); else a.removeAttribute('tabindex');
    });
    document.querySelectorAll('.btn-room[data-wa], .btn-wa[data-wa]').forEach(function (a) {
      a.classList.toggle('dis', !ok);
    });
  }

  function renderAll() { renderNights(); renderAges(); renderCounter(); renderWa(); }

  /* ---------- events ---------- */
  function initInputs() {
    var ci = document.getElementById('ci'), co = document.getElementById('co');
    var today = new Date();
    var iso = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
    [ci, co].forEach(function (el) { if (el) el.setAttribute('min', iso); });
    if (ci) ci.addEventListener('change', function () {
      state.ci = ci.value;
      if (co) co.setAttribute('min', ci.value || iso);
      if (state.co && state.ci && state.co <= state.ci) { state.co = ''; co.value = ''; }
      renderNights(); renderWa();
    });
    if (co) co.addEventListener('change', function () { state.co = co.value; renderNights(); renderWa(); });

    document.querySelectorAll('.bp [data-k]').forEach(function (box) {
      var key = box.getAttribute('data-k');
      box.querySelectorAll('[data-step]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = Number(b.getAttribute('data-step'));
          var v = state[key] + d;
          var lo = key === 'adults' ? 1 : 0;
          var hi = key === 'adults' ? 12 : 6;
          if (v < lo || v > hi) return;
          state[key] = v;
          var out = box.querySelector('output');
          if (out) out.textContent = String(v);
          box.querySelector('[data-step="-1"]').disabled = v <= lo;
          box.querySelector('[data-step="1"]').disabled = v >= hi;
          renderAll();
        });
      });
    });

    document.querySelectorAll('.rc-row').forEach(function (row) {
      var slug = row.getAttribute('data-slug');
      row.querySelectorAll('[data-step]').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = Number(b.getAttribute('data-step'));
          var v = (state.rooms[slug] || 0) + d;
          if (v < 0 || v > 9) return;
          state.rooms[slug] = v;
          renderCounter(); renderWa();
        });
      });
    });
  }

  function initModal() {
    document.querySelectorAll('[data-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = document.getElementById(btn.getAttribute('data-modal'));
        if (!m) return;
        m.classList.add('on');
        document.body.style.overflow = 'hidden';
        var x = m.querySelector('.modal-x');
        if (x) x.focus();
      });
    });
    document.querySelectorAll('.modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.closest('.modal-x')) {
          m.classList.remove('on');
          document.body.style.overflow = '';
        }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal.on').forEach(function (m) {
          m.classList.remove('on');
          document.body.style.overflow = '';
        });
      }
    });
  }



  function makeMoreBtn(label, onclick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn-more';
    var p = document.createElement('span'); p.className = 'plus'; p.textContent = '+';
    var t = document.createElement('span'); t.className = 'lbl'; t.textContent = label;
    b.appendChild(p); b.appendChild(t);
    b.addEventListener('click', onclick);
    return b;
  }
  function relabel(btn, label) {
    if (!btn) return;
    var t = btn.querySelector('.lbl');
    if (t) t.textContent = label; else btn.textContent = label;
  }

  /* ---------- rooms: first two cards, then reveal the rest ---------- */
  var moreBtn = null, roomCards = [];

  function hideEmptyGroupHeads() {
    [].slice.call(document.querySelectorAll('h2.sec')).forEach(function (h) {
      var box = h.nextElementSibling;
      if (!box || !box.classList || !box.classList.contains('rooms')) return;
      var cards = [].slice.call(box.querySelectorAll('.room'));
      if (!cards.length) return;
      var allHidden = cards.every(function (c) { return c.classList.contains('is-hide'); });
      h.classList.toggle('is-hide', allHidden);
    });
  }

  function moreLabel() { return L().more; }

  function expandRooms() {
    [].slice.call(document.querySelectorAll('.room.is-hide, h2.sec.is-hide')).forEach(function (el) { el.classList.remove('is-hide'); });
    if (moreBtn && moreBtn.parentNode) moreBtn.parentNode.removeChild(moreBtn);
    moreBtn = null;
  }

  function setupRooms() {
    roomCards = [].slice.call(document.querySelectorAll('.room'));
    if (roomCards.length <= 2) return;
    roomCards.slice(2).forEach(function (c) { c.classList.add('is-hide'); });
    hideEmptyGroupHeads();
    moreBtn = makeMoreBtn(moreLabel(), expandRooms);
    if (roomCards[1].parentNode) roomCards[1].insertAdjacentElement('afterend', moreBtn);
  }


  /* ---------- photo gallery: first six, then the rest ---------- */
  var photoBtn = null, photoItems = [];

  function expandPhotos() {
    [].slice.call(document.querySelectorAll('.hotel-gal .is-hide')).forEach(function (el) { el.classList.remove('is-hide'); });
    if (photoBtn && photoBtn.parentNode) photoBtn.parentNode.removeChild(photoBtn);
    photoBtn = null;
  }

  function setupGallery() {
    var g = document.querySelector('.hotel-gal');
    if (!g) return;
    photoItems = [].slice.call(g.children).filter(function (el) { return el.tagName === 'BUTTON'; });
    if (photoItems.length <= 6) return;
    photoItems.slice(6).forEach(function (b) { b.classList.add('is-hide'); });
    photoBtn = makeMoreBtn(L().morePhotos, expandPhotos);
    photoItems[5].insertAdjacentElement('afterend', photoBtn);
  }

  /* ---------- room counter: first four types, then reveal the rest ---------- */
  var counterBtn = null, counterRows = [];

  function counterMoreLabel() { return L().moreRooms; }

  function expandCounter() {
    [].slice.call(document.querySelectorAll('.rc-row.is-hide')).forEach(function (el) { el.classList.remove('is-hide'); });
    if (counterBtn && counterBtn.parentNode) counterBtn.parentNode.removeChild(counterBtn);
    counterBtn = null;
  }

  function setupCounter() {
    counterRows = [].slice.call(document.querySelectorAll('.rc-row'));
    if (counterRows.length <= 2) return;
    counterRows.slice(2).forEach(function (r) { r.classList.add('is-hide'); });
    counterBtn = makeMoreBtn(counterMoreLabel(), expandCounter);
    if (counterRows[1].parentNode) counterRows[1].insertAdjacentElement('afterend', counterBtn);
  }

  /* ---------- floating "see the rooms" button ---------- */
  function setupGoRooms() {
    var b = document.querySelector('.go-rooms'), target = document.getElementById('rooms');
    if (!b || !target || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { b.classList.toggle('off', e.isIntersecting); });
    }, { rootMargin: '-15% 0px -35% 0px' });
    io.observe(target);
  }

  document.addEventListener('mt:lang', function (e) {
    lang = e.detail || 'ar';
    document.querySelectorAll('.btn-room .t').forEach(function (el) {
      var v = el.getAttribute('data-' + lang);
      if (v !== null) el.textContent = v;
    });
    renderAll();
    relabel(moreBtn, moreLabel());
    relabel(counterBtn, counterMoreLabel());
    relabel(photoBtn, L().morePhotos);
  });

  function boot() {
    var root = document.documentElement;
    lang = root.getAttribute('data-lang') || root.lang || 'ar';
    if (LANGS.indexOf(lang) < 0) lang = 'ar';
    var aOut = document.querySelector('.bp [data-k="adults"] output');
    if (aOut) aOut.textContent = String(state.adults);
    var cOut = document.querySelector('.bp [data-k="children"] output');
    if (cOut) cOut.textContent = String(state.children);
    document.querySelectorAll('.bp [data-step="-1"]').forEach(function (b) { b.disabled = true; });
    initInputs();
    initModal();
    renderAll();
    setupGallery();
    setupCounter();
    setupRooms();
    setupGoRooms();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.MT_BOOK = { state: state, render: renderAll };
})();
