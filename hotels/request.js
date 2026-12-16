/* Majed Travel — one request form (hotel + tours + car + airport transfer) */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var WA = 'https://wa.me/905411459996';
  var form = $('#rf');
  if (!form) return;

  var svc = { hotel: $('#svHotel'), tours: $('#svTours'), car: $('#svCar'), tr: $('#svTr') };
  var secs = { hotel: $('#secHotel'), tours: $('#secTours'), car: $('#secCar'), tr: $('#secTr') };

  /* ---- show only the chosen services, renumber the sections ---- */
  function sync() {
    ['hotel', 'tours', 'car', 'tr'].forEach(function (k) {
      var on = svc[k].checked;
      secs[k].hidden = !on;
      svc[k].closest('.sv').classList.toggle('on', on);
    });
    var n = 0;
    document.querySelectorAll('#rf .tsec').forEach(function (s) {
      var b = s.querySelector('h3 .n');
      if (!b) return;
      if (s.hidden) { b.textContent = ''; return; }
      b.textContent = ++n;
    });
    $('#agesWrap').hidden = !svc.hotel.checked || $('#hCh').value === '0';
  }
  ['hotel', 'tours', 'car', 'tr'].forEach(function (k) {
    svc[k].addEventListener('change', sync);
  });
  $('#hCh').addEventListener('change', sync);

  function fdate(v) { if (!v) return ''; var d = v.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
  function fdt(v) { return v ? v.replace('T', ' ') : ''; }
  function up(v) {
    var s = (v || '').trim().toUpperCase().replace(/\s+/g, '');
    var m = s.match(/^([A-Z]{2,3})(\d{1,4}[A-Z]?)$/) || s.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
    return m ? m[1] + ' ' + m[2] : s;
  }

  /* ---- message ---- */
  function msg() {
    var L = [], names = [];
    if (svc.hotel.checked) names.push('فندق');
    if (svc.tours.checked) names.push('جولات');
    if (svc.car.checked) names.push('سيارة مع سائق');
    if (svc.tr.checked) names.push('ترانسفير مطار');

    L.push('*طلب عرض — Majed Travel*');
    L.push('*الخدمات:* ' + names.join(' + '));
    L.push('');

    if (svc.hotel.checked) {
      L.push('*الفندق:*');
      L.push('الوصول: ' + (fdate($('#hIn').value) || 'لم يُحدَّد') + ' — المغادرة: ' + (fdate($('#hOut').value) || 'لم يُحدَّد'));
      L.push('الغرف: ' + $('#hRooms').value + ' — البالغون: ' + $('#hAd').value + ' — الأطفال: ' + $('#hCh').value + ($('#hCh').value !== '0' && $('#hAges').value.trim() ? ' (' + $('#hAges').value.trim() + ')' : ''));
      if ($('#hArea').value.trim()) L.push('المنطقة/الفندق: ' + $('#hArea').value.trim());
      L.push('');
    }
    if (svc.tours.checked) {
      L.push('*الجولات:*');
      L.push('عدد الأيام: ' + $('#gDays').value);
      if ($('#gList').value.trim()) L.push('جولات مهتم فيها: ' + $('#gList').value.trim());
      L.push('');
    }
    if (svc.car.checked) {
      L.push('*سيارة مع سائق:*');
      L.push('عدد الأيام: ' + $('#cDays').value + ' — ساعات باليوم: ' + $('#cHours').value);
      if ($('#cArea').value.trim()) L.push('المنطقة: ' + $('#cArea').value.trim());
      L.push('');
    }
    if (svc.tr.checked) {
      L.push('*ترانسفير المطار:*');
      L.push('رقم الرحلة: ' + (up($('#xFlight').value) || 'لم يُحدَّد'));
      L.push('وقت الوصول: ' + (fdt($('#xIn').value) || 'لم يُحدَّد'));
      if ($('#xOut').value) L.push('وقت المغادرة: ' + fdt($('#xOut').value));
      L.push('الشنط: ' + $('#xBags').value);
      if ($('#xAcc').value !== 'بدون') L.push('احتياج خاص: ' + $('#xAcc').value);
      L.push('');
    }

    L.push('*بيانات التواصل:*');
    L.push('الاسم: ' + $('#cName').value.trim());
    L.push('واتساب: ' + $('#cPhone').value.trim());
    L.push('البلد: ' + $('#cCountry').value.trim());
    L.push('');
    L.push('*السعر:* عند الطلب');
    L.push('وإذا بتحب، ابعتلنا التفاصيل على واتساب وبنعبيها عنك.');
    return L.join('\n');
  }

  /* ---- validation ---- */
  function err(m, el) {
    var e = $('#rerr');
    e.textContent = m; e.classList.add('show');
    if (el) { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return false;
  }
  function valid() {
    $('#rerr').classList.remove('show'); $('#rerr').textContent = '';
    if (!svc.hotel.checked && !svc.tours.checked && !svc.car.checked && !svc.tr.checked)
      return err('اختار خدمة وحدة على الأقل من «شو بدك؟».', svc.hotel);
    if (svc.hotel.checked) {
      if (!$('#hIn').value) return err('اختار تاريخ وصول الفندق.', $('#hIn'));
      if (!$('#hOut').value) return err('اختار تاريخ مغادرة الفندق.', $('#hOut'));
      if ($('#hOut').value <= $('#hIn').value) return err('تاريخ المغادرة لازم يكون بعد تاريخ الوصول.', $('#hOut'));
    }
    if (svc.tr.checked) {
      if (!up($('#xFlight').value)) return err('اكتب رقم رحلة الوصول، مثال: TK 1234.', $('#xFlight'));
      if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(up($('#xFlight').value).replace(/\s/g, ''))) return err('رقم الرحلة شكله غلط — مثال صحيح: TK 1234.', $('#xFlight'));
      if (!$('#xIn').value) return err('حدّد وقت وصول الطيارة.', $('#xIn'));
    }
    if (!$('#cName').value.trim()) return err('اكتب اسمك.', $('#cName'));
    var ph = $('#cPhone').value.replace(/[\s\-()]/g, '');
    if (!/^\+?\d{8,15}$/.test(ph)) return err('اكتب رقم جوال صحيح مع مفتاح الدولة، مثال: +966501234567.', $('#cPhone'));
    if (!$('#cCountry').value.trim()) return err('اكتب البلد.', $('#cCountry'));
    return true;
  }

  /* ---- submit -> whatsapp ---- */
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!valid()) return;
    window.open(WA + '?text=' + encodeURIComponent(msg()), '_blank', 'noopener');
  });

  /* ---- boot ---- */
  var q = location.search.replace(/^\?/, '').split('&').reduce(function (o, kv) {
    if (!kv) return o; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); return o;
  }, {});
  if (q.mode === 'transfer') { svc.hotel.checked = false; svc.tr.checked = true; }
  sync();
})();
