/* Majed Travel — one request form: arrival transfer, return transfer, tours+car, hotel + passenger data */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var WA = 'https://wa.me/905411459996';
  var form = $('#rf');
  if (!form) return;

  var TOURS = window.MT_TOURS || [];
  var svc = { arr: $('#svArr'), dep: $('#svDep'), tours: $('#svTours'), hotel: $('#svHotel') };
  var secs = { arr: $('#secArr'), dep: $('#secDep'), tours: $('#secTours'), hotel: $('#secHotel') };

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------------- passengers ---------------- */
  var PAX = [{ n: '', c: '', p: '' }];
  function paxRows() {
    var box = $('#pBox'), h = '';
    PAX.forEach(function (p, k) {
      h += '<div class="pax"><div class="ph"><span>راكب ' + (k + 1) + '</span><small>كما في الجواز</small></div>' +
        '<div class="f"><label for="pn' + k + '">الاسم كما في الجواز (بالإنجليزية)</label>' +
        '<input id="pn' + k + '" data-k="' + k + '" data-f="n" class="ltr" value="' + esc(p.n) + '" placeholder="Ghassan Talal Mahboub" autocomplete="off"></div>' +
        '<div class="sgrid2"><div class="f"><label for="pc' + k + '">الجنسية</label>' +
        '<input id="pc' + k + '" data-k="' + k + '" data-f="c" value="' + esc(p.c) + '" placeholder="سعودي" autocomplete="off"></div>' +
        '<div class="f"><label for="pp' + k + '">رقم الجواز</label>' +
        '<input id="pp' + k + '" data-k="' + k + '" data-f="p" class="ltr" value="' + esc(p.p) + '" placeholder="X1234567" autocomplete="off"></div></div></div>';
    });
    box.innerHTML = h;
    $('#pNum').textContent = PAX.length;
    box.querySelectorAll('input').forEach(function (el) {
      el.addEventListener('input', function () { PAX[+el.dataset.k][el.dataset.f] = el.value; });
      el.addEventListener('blur', function () {
        var k = +el.dataset.k;
        if (el.dataset.f === 'p') { el.value = el.value.toUpperCase().replace(/\s/g, ''); PAX[k].p = el.value; }
        else if (el.dataset.f === 'n') { el.value = el.value.replace(/\s+/g, ' ').trim(); PAX[k].n = el.value; }
        else { PAX[k].c = el.value.trim(); el.value = PAX[k].c; }
      });
    });
  }
  $('#pAdd').onclick = function () { if (PAX.length < 15) { PAX.push({ n: '', c: '', p: '' }); paxRows(); } };
  $('#pDel').onclick = function () { if (PAX.length > 1) { PAX.pop(); paxRows(); } };

  /* ---------------- bags ---------------- */
  var BAGS = { L: 0, S: 0, T: 0, W: 0, C: 0 };
  document.querySelectorAll('#rf [data-b]').forEach(function (b) {
    b.onclick = function () {
      var k = b.dataset.b;
      BAGS[k] = Math.max(0, Math.min(20, BAGS[k] + (+b.dataset.d)));
      $('#b' + k).textContent = BAGS[k];
    };
  });

  /* ---------------- tours rows ---------------- */
  var DAYS = [{ d: '', t: '' }];
  var TEN = 'ten';

  function tourOptions(sel) {
    var h = '<option value="">اختار الجولة</option>';
    TOURS.forEach(function (t) {
      h += '<option value="' + t.id + '"' + (sel === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>';
    });
    h += '<option value="' + TEN + '"' + (sel === TEN ? ' selected' : '') + '>بدون جولات محددة — يومي ١٠ ساعات مع سائق</option>';
    return h;
  }
  function stopsFor(id) {
    var t = TOURS.filter(function (x) { return x.id === id; })[0];
    if (!t) return '';
    return '<b>المحطات:</b> ' + t.stops.map(esc).join(' · ');
  }

  function renderDays() {
    var box = $('#gListBox');
    box.innerHTML = DAYS.map(function (r, i) {
      var note = r.t === TEN
        ? '<b>سيارة مع سائق:</b> ١٠ ساعات — بدون برنامج محدد'
        : (r.t ? stopsFor(r.t) : '');
      return '<div class="drow2">' +
        '<div class="dline">' +
        '<input type="date" class="dd" data-i="' + i + '" value="' + r.d + '" aria-label="تاريخ الجولة">' +
        '<select class="dsel" data-i="' + i + '" aria-label="الجولة">' + tourOptions(r.t) + '</select>' +
        '<button type="button" class="drm" data-i="' + i + '" aria-label="احذف اليوم">×</button>' +
        '</div>' +
        '<div class="dstops"' + (note ? '' : ' hidden') + '>' + note + '</div>' +
        '</div>';
    }).join('');
    box.querySelectorAll('.dd').forEach(function (e) {
      e.addEventListener('input', function () { DAYS[+e.dataset.i].d = e.value; });
    });
    box.querySelectorAll('.dsel').forEach(function (e) {
      e.addEventListener('change', function () { DAYS[+e.dataset.i].t = e.value; renderDays(); });
    });
    box.querySelectorAll('.drm').forEach(function (e) {
      e.addEventListener('click', function () {
        DAYS.splice(+e.dataset.i, 1);
        if (!DAYS.length) DAYS.push({ d: '', t: '' });
        renderDays();
      });
    });
  }
  $('#gAdd').addEventListener('click', function () {
    if (DAYS.length >= 20) return;
    DAYS.push({ d: '', t: '' });
    renderDays();
  });

  /* ---------------- show / hide ---------------- */
  function sync() {
    ['arr', 'dep', 'tours', 'hotel'].forEach(function (k) {
      var on = svc[k].checked;
      secs[k].hidden = !on;
      svc[k].closest('.sv').classList.toggle('on', on);
    });
    var none = $('#gNone').checked;
    $('#gRows').hidden = none;
    $('#gNoneNote').hidden = !none;
    $('#agesWrap').hidden = !svc.hotel.checked || $('#hCh').value === '0';
    var n = 0;
    document.querySelectorAll('#rf .tsec').forEach(function (s) {
      var b = s.querySelector('h3 .n');
      if (!b) return;
      if (s.hidden) { b.textContent = ''; return; }
      b.textContent = ++n;
    });
  }
  ['arr', 'dep', 'tours', 'hotel'].forEach(function (k) { svc[k].addEventListener('change', sync); });
  $('#gNone').addEventListener('change', sync);
  $('#hCh').addEventListener('change', sync);

  /* ---------------- helpers ---------------- */
  function fdate(v) { if (!v) return ''; var d = v.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
  function air(v) { return v === 'SAW' ? 'مطار صبيحة (SAW)' : v === 'IST' ? 'مطار إسطنبول (IST)' : ''; }
  function up(v) {
    var s = (v || '').trim().toUpperCase().replace(/\s+/g, '');
    var m = s.match(/^([A-Z]{2,3})(\d{1,4}[A-Z]?)$/) || s.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
    return m ? m[1] + ' ' + m[2] : s;
  }
  function okFlight(v) { return /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(up(v).replace(/\s/g, '')); }
  function tourName(id) {
    var t = TOURS.filter(function (x) { return x.id === id; })[0];
    return t ? t.name : (id === TEN ? 'بدون جولات محددة — يومي ١٠ ساعات مع سائق' : '');
  }

  /* ---------------- message ---------------- */
  function msg() {
    var L = [], names = [];
    if (svc.arr.checked) names.push('توصيل قدوم');
    if (svc.dep.checked) names.push('توصيل عودة');
    if (svc.tours.checked) names.push('جولات وسيارة مع سائق');
    if (svc.hotel.checked) names.push('فندق');

    L.push('*طلب عرض — Majed Travel*');
    L.push('*الخدمات:* ' + names.join(' + '));
    L.push('');

    if (svc.tours.checked) {
      L.push('*الجولات والسيارة:*');
      if ($('#gNone').checked) {
        L.push('بدون جولات');
      } else {
        var days = DAYS.filter(function (r) { return r.d && r.t; })
          .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
        days.forEach(function (r, i) {
          L.push((i + 1) + ') ' + fdate(r.d) + ' — ' + tourName(r.t));
        });
      }
      L.push('');
    }
    if (svc.arr.checked) {
      L.push('*رحلة الوصول:*');
      L.push('المطار: ' + air($('#aAir').value));
      L.push('رقم الرحلة: ' + (up($('#aFl').value) || 'لم يُحدَّد'));
      L.push('تاريخ ووقت الوصول: ' + (fdate($('#aDate').value) || '-') + ' - ' + ($('#aTime').value || '-'));
      L.push('');
    }
    if (svc.dep.checked) {
      L.push('*رحلة المغادرة:*');
      L.push('المطار: ' + air($('#dAir').value));
      L.push('رقم الرحلة: ' + (up($('#dFl').value) || 'لم يُحدَّد'));
      L.push('تاريخ ووقت المغادرة: ' + (fdate($('#dDate').value) || '-') + ' - ' + ($('#dTime').value || '-'));
      L.push('');
    }
    if (svc.hotel.checked) {
      L.push('*الفندق:*');
      if ($('#hName').value.trim()) L.push('الفندق/المنطقة: ' + $('#hName').value.trim());
      L.push('الوصول: ' + (fdate($('#hIn').value) || 'لم يُحدَّد') + ' — المغادرة: ' + (fdate($('#hOut').value) || 'لم يُحدَّد'));
      L.push('الغرف: ' + $('#hRooms').value + ' — البالغون: ' + $('#hAd').value + ' — الأطفال: ' + $('#hCh').value + ($('#hCh').value !== '0' && $('#hAges').value.trim() ? ' (' + $('#hAges').value.trim() + ')' : ''));
      L.push('');
    }

    L.push('*الركاب (' + PAX.length + '):*');
    PAX.forEach(function (p, i) {
      L.push((i + 1) + ') ' + p.n.trim() + ' — ' + (p.c.trim() || '-') + ' — جواز: ' + (p.p.trim() || '-').toUpperCase());
    });
    L.push('');
    L.push('*الحقائب:* كبيرة ' + BAGS.L + ' — صغيرة ' + BAGS.S + ' — عربة أطفال ' + BAGS.T + ' — كرسي متحرك ' + BAGS.W + ' — كرسي أطفال ' + BAGS.C);
    L.push('');
    L.push('*واتساب:* ' + $('#cPhone').value.trim());
    if ($('#cNote').value.trim()) L.push('*ملاحظات:* ' + $('#cNote').value.trim());
    L.push('');
    L.push('*السعر:* عند الطلب');
    L.push('وإذا بتحب، ابعتلنا التفاصيل على واتساب وبنعبيها عنك.');
    return L.join('\n');
  }

  /* ---------------- validation ---------------- */
  function err(m, el) {
    var e = $('#rerr');
    e.textContent = m; e.classList.add('show');
    if (el) { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return false;
  }
  function valid() {
    $('#rerr').classList.remove('show'); $('#rerr').textContent = '';
    if (!svc.arr.checked && !svc.dep.checked && !svc.tours.checked && !svc.hotel.checked)
      return err('اختار خدمة وحدة على الأقل من «شو بدك؟».', svc.arr);

    if (svc.tours.checked && !$('#gNone').checked) {
      var filled = DAYS.filter(function (r) { return r.d || r.t; });
      if (!filled.length) return err('أضف يوم وجولة وحدة على الأقل، أو اختار «بدون جولات».', $('#gAdd'));
      for (var i = 0; i < filled.length; i++) {
        if (!filled[i].d || !filled[i].t)
          return err('كل يوم لازم يكون فيه تاريخ وجولة — عبّي الناقص أو احذف السطر.', $('#gListBox'));
      }
    }
    if (svc.arr.checked) {
      if (!up($('#aFl').value)) return err('اكتب رقم رحلة الوصول، مثال: SV 1234.', $('#aFl'));
      if (!okFlight($('#aFl').value)) return err('رقم رحلة الوصول شكله غلط — مثال صحيح: SV 1234.', $('#aFl'));
      if (!$('#aDate').value) return err('اختار تاريخ الوصول.', $('#aDate'));
      if (!$('#aTime').value) return err('حدد وقت الوصول (وقت هبوط الطيارة).', $('#aTime'));
    }
    if (svc.dep.checked) {
      if (!okFlight($('#dFl').value)) return err('اكتب رقم رحلة المغادرة بشكل صحيح، مثال: TK 1234.', $('#dFl'));
      if (!$('#dDate').value) return err('اختار تاريخ المغادرة.', $('#dDate'));
      if (!$('#dTime').value) return err('حدد وقت المغادرة.', $('#dTime'));
    }
    if (svc.hotel.checked) {
      if (!$('#hIn').value) return err('اختار تاريخ وصول الفندق.', $('#hIn'));
      if (!$('#hOut').value) return err('اختار تاريخ مغادرة الفندق.', $('#hOut'));
      if ($('#hOut').value <= $('#hIn').value) return err('تاريخ المغادرة لازم يكون بعد تاريخ الوصول.', $('#hOut'));
    }
    var nr = /^[A-Za-z][A-Za-z'.\- ]*(\s+[A-Za-z][A-Za-z'.\- ]+)+$/, pr = /^[A-Za-z0-9]{5,15}$/;
    for (var k = 0; k < PAX.length; k++) {
      var p = PAX[k];
      if (!nr.test(p.n.trim())) return err('الراكب ' + (k + 1) + ': اكتب الاسم والكنية بالأحرف الإنجليزية كما في الجواز.', $('#pn' + k));
      if (!p.c.trim()) return err('الراكب ' + (k + 1) + ': اكتب الجنسية.', $('#pc' + k));
      if (!pr.test(p.p.trim())) return err('الراكب ' + (k + 1) + ': رقم الجواز غير صحيح (5 إلى 15 حرفاً أو رقماً).', $('#pp' + k));
    }
    var ph = $('#cPhone').value.replace(/[\s\-()]/g, '');
    if (!/^\+?\d{8,15}$/.test(ph)) return err('اكتب رقم واتساب صحيح مع رمز الدولة، مثال: +966501234567.', $('#cPhone'));
    return true;
  }

  /* ---------------- submit ---------------- */
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!valid()) return;
    window.open(WA + '?text=' + encodeURIComponent(msg()), '_blank', 'noopener');
  });

  /* ---------------- boot ---------------- */
  var q = location.search.replace(/^\?/, '').split('&').reduce(function (o, kv) {
    if (!kv) return o; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); return o;
  }, {});
  if (q.mode === 'transfer') svc.arr.checked = true;

  paxRows();
  renderDays();
  sync();
})();
