/* Majed Travel — transfer request form (hotels page) */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var WA = 'https://wa.me/905411459996';
  var form = $('#tf');
  if (!form) return;

  var S = { pax: [{ n: '', c: '', p: '' }], bL: 0, bS: 0, bT: 0 };

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  /* ---- passengers ---- */
  function rows() {
    var n = S.pax.length, box = $('#tpx'), h = '';
    for (var k = 0; k < n; k++) {
      var p = S.pax[k];
      h += '<div class="pax"><div class="ph"><span>راكب ' + (k + 1) + '</span><small>كما في الجواز</small></div>' +
        '<div class="f"><label for="tpn' + k + '">الاسم والكنية بالإنجليزية</label>' +
        '<input id="tpn' + k + '" data-k="' + k + '" data-f="n" class="ltr" value="' + esc(p.n) + '" placeholder="Ghassan Talal Mahboub" autocomplete="off"></div>' +
        '<div class="sgrid2"><div class="f"><label for="tpc' + k + '">الجنسية</label>' +
        '<input id="tpc' + k + '" data-k="' + k + '" data-f="c" value="' + esc(p.c) + '" placeholder="سعودي" autocomplete="off"></div>' +
        '<div class="f"><label for="tpp' + k + '">رقم الجواز</label>' +
        '<input id="tpp' + k + '" data-k="' + k + '" data-f="p" class="ltr" value="' + esc(p.p) + '" placeholder="X1234567" autocomplete="off"></div></div></div>';
    }
    box.innerHTML = h;
    $('#tpn').textContent = n;
    box.querySelectorAll('input').forEach(function (el) {
      el.addEventListener('input', function () { S.pax[+el.dataset.k][el.dataset.f] = el.value; });
      el.addEventListener('blur', function () {
        var k = +el.dataset.k;
        if (el.dataset.f === 'p') { el.value = el.value.toUpperCase().replace(/\s/g, ''); S.pax[k].p = el.value; }
        else if (el.dataset.f === 'n') { el.value = el.value.replace(/\s+/g, ' ').trim(); S.pax[k].n = el.value; }
        else { S.pax[k].c = el.value.trim(); el.value = S.pax[k].c; }
      });
    });
  }
  $('#tadd').onclick = function () { if (S.pax.length < 15) { S.pax.push({ n: '', c: '', p: '' }); rows(); } };
  $('#tdel').onclick = function () { if (S.pax.length > 1) { S.pax.pop(); rows(); } };

  /* ---- bags ---- */
  document.querySelectorAll('#tf [data-b]').forEach(function (b) {
    b.onclick = function () {
      var key = 'b' + b.dataset.b;
      var v = Math.max(0, Math.min(20, (S[key] || 0) + (+b.dataset.d)));
      S[key] = v;
      $('#tb' + b.dataset.b).textContent = v;
    };
  });

  /* ---- helpers ---- */
  function fdate(v) { if (!v) return ''; var d = v.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
  function air(v) { return v === 'SAW' ? 'مطار صبيحة (SAW)' : v === 'IST' ? 'مطار إسطنبول (IST)' : ''; }
  function up(v) {
    var s = (v || '').trim().toUpperCase().replace(/\s+/g, '');
    var m = s.match(/^([A-Z0-9]{2,3})(\d.*)$/);
    return m ? m[1] + ' ' + m[2] : s;
  }

  /* ---- message ---- */
  function msg() {
    var L = [];
    L.push('*طلب توصيل من المطار*');
    L.push('');
    L.push('*الوصول:* ' + air($('#taa').value));
    L.push('*رقم الرحلة:* ' + up($('#taf').value));
    L.push('*تاريخ ووقت الوصول:* ' + fdate($('#tad').value) + ' - ' + ($('#tat').value || '-'));
    L.push('');
    if ($('#tda').value) {
      L.push('*المغادرة:* ' + air($('#tda').value));
      L.push('*رقم الرحلة:* ' + up($('#tdf').value));
      L.push('*تاريخ ووقت المغادرة:* ' + fdate($('#tdd').value) + ' - ' + ($('#tdt').value || '-'));
      L.push('');
    }
    L.push('*الفندق:* ' + $('#tht').value.trim());
    if ($('#tha').value.trim()) L.push('*العنوان/المنطقة:* ' + $('#tha').value.trim());
    L.push('');
    L.push('*الركاب (' + S.pax.length + '):*');
    S.pax.forEach(function (p, i) {
      L.push((i + 1) + ') ' + p.n.trim() + ' - ' + (p.c.trim() || '-') + ' - جواز: ' + (p.p.trim() || '-').toUpperCase());
    });
    L.push('');
    L.push('*الحقائب:* كبيرة ' + S.bL + ' - صغيرة ' + S.bS + ' - عربة أطفال ' + S.bT);
    if ($('#tacc').value && $('#tacc').value !== 'بدون') L.push('*احتياج خاص:* ' + $('#tacc').value);
    L.push('');
    L.push('*واتساب:* ' + $('#tph').value.trim());
    if ($('#tnote').value.trim()) L.push('*ملاحظات:* ' + $('#tnote').value.trim());
    L.push('');
    L.push('*السعر:* عند الطلب');
    return L.join('\n');
  }

  /* ---- validation ---- */
  function err(m, el) {
    var e = $('#terr');
    e.textContent = m; e.classList.add('show');
    if (el) { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return false;
  }
  function valid() {
    $('#terr').classList.remove('show'); $('#terr').textContent = '';
    var fl = /^[A-Za-z0-9]{2,3}\s?\d{1,4}[A-Za-z]?$/;
    if (!fl.test($('#taf').value.trim())) return err('اكتب رقم رحلة الوصول بشكل صحيح، مثال: SV 1234.', $('#taf'));
    if (!$('#tad').value) return err('اختار تاريخ الوصول.', $('#tad'));
    if (!$('#tat').value) return err('حدد وقت الوصول (وقت هبوط الطيارة).', $('#tat'));
    var dep = $('#tda').value, anyDep = $('#tdf').value.trim() || $('#tdd').value || $('#tdt').value;
    if (!dep && anyDep) return err('اختار مطار المغادرة إذا بدك توديع، أو فرّغ خانات المغادرة.', $('#tda'));
    if (dep) {
      if (!fl.test($('#tdf').value.trim())) return err('اكتب رقم رحلة المغادرة بشكل صحيح، مثال: TK 1234.', $('#tdf'));
      if (!$('#tdd').value) return err('اختار تاريخ المغادرة.', $('#tdd'));
      if (!$('#tdt').value) return err('حدد وقت المغادرة.', $('#tdt'));
    }
    if (!$('#tht').value.trim()) return err('اكتب اسم الفندق.', $('#tht'));
    var nr = /^[A-Za-z][A-Za-z'.\- ]*(\s+[A-Za-z][A-Za-z'.\- ]*)+$/, pr = /^[A-Za-z0-9]{5,15}$/;
    for (var k = 0; k < S.pax.length; k++) {
      var p = S.pax[k];
      if (!nr.test(p.n.trim())) return err('الراكب ' + (k + 1) + ': اكتب الاسم والكنية بالأحرف الإنجليزية كما في الجواز.', $('#tpn' + k));
      if (!p.c.trim()) return err('الراكب ' + (k + 1) + ': اكتب الجنسية.', $('#tpc' + k));
      if (!pr.test(p.p.trim())) return err('الراكب ' + (k + 1) + ': رقم الجواز غير صحيح (5 إلى 15 حرفاً أو رقماً).', $('#tpp' + k));
    }
    var ph = $('#tph').value.replace(/[\s\-()]/g, '');
    if (!/^\+?\d{8,15}$/.test(ph)) return err('اكتب رقم واتساب صحيح مع رمز الدولة، مثال: +966501234567.', $('#tph'));
    return true;
  }

  /* ---- submit -> preview -> whatsapp ---- */
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!valid()) return;
    var m = msg();
    $('#tpm').innerHTML = m.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    $('#twa').href = WA + '?text=' + encodeURIComponent(m);
    var pv = $('#tprev');
    pv.hidden = false;
    pv.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  $('#tedit').onclick = function () { $('#tprev').hidden = true; $('#tsub').focus(); };

  rows();
})();
