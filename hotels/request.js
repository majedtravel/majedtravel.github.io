/* Majed Travel — one request form: arrival transfer, return transfer, tours+car, hotel + passenger data
   Follows the page language (ar / en / tr). Static labels live in index.html ([data-i]); everything this file
   generates reads its words from Q below, and re-renders when the language changes. */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var WA = 'https://wa.me/905411459996';
  var form = $('#rf');
  if (!form) return;

  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nextISO(value) { var a = value.split('-'), d = new Date(+a[0], +a[1] - 1, +a[2]); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var TOURS = window.MT_TOURS || [];
  var svc = { arr: $('#svArr'), dep: $('#svDep'), tours: $('#svTours'), hotel: $('#svHotel'), only: $('#svOnly') };
  var secs = { arr: $('#secArr'), dep: $('#secDep'), tours: $('#secTours'), hotel: $('#secHotel'), only: $('#secOnly') };

  /* ---------------- language ---------------- */
  var Q = {
    ar: {
      ten: "بدون جولات محددة — ١٠ ساعات مع سائق",
      tenNote: "سيارة مع سائق: ١٠ ساعات — بدون برنامج محدد",
      pickTour: "اختار الجولة",
      stops: "المحطات:",
      tourDate: "تاريخ الجولة",
      delDay: "احذف اليوم",
      pax: "راكب ",
      asInPass: "كما في الجواز",
      nameLbl: "الاسم كما في الجواز (بالإنجليزية)",
      namePh: "الاسم الكامل",
      natLbl: "الجنسية",
      natPh: "الجنسية",
      passLbl: "رقم الجواز",
      passPh: "رقم الجواز",
      genderLbl: "الجنس", genderChoose: "اختر الجنس", genderMale: "ذكر", genderFemale: "أنثى",
      ist: "مطار إسطنبول (IST)",
      saw: "مطار صبيحة (SAW)",
      bjv: "مطار بودروم (BJV)", ayt: "مطار أنطاليا (AYT)", tzx: "مطار طرابزون (TZX)",
      rzv: "مطار ريزا-أرتفين (RZV)", asr: "مطار كبادوكيا - قيصرية (ASR)", nav: "مطار كبادوكيا - نوشهر (NAV)",
      adb: "مطار إزمير (ADB)", esb: "مطار أنقرة (ESB)",
      dlm: "مطار دالامان (DLM)", szf: "مطار سامسون (SZF)", ogu: "مطار أوردو-غيرسون (OGU)",
      gzt: "مطار غازي عنتاب (GZT)", cov: "مطار أضنة - مرسين تشوكوروفا (COV)", kya: "مطار قونية (KYA)",
      erz: "مطار أرضروم (ERZ)", dnz: "مطار دنيزلي (DNZ)",
      notSet: "لم يُحدَّد",
      svcArr: "توصيل قدوم", svcDep: "توصيل عودة", svcTours: "جولات وسيارة مع سائق", svcHotel: "فندق", svcOnly: "توصيل فقط",
      mOnly: "*توصيل فقط:*", mFromTo: "من ", mTo: " إلى ", mWhen: "التاريخ والساعة: ", mBagsN: "عدد الشنط: ",
      eOnlyFrom: "اكتب مكان الانطلاق (فندق أو منطقة).", eOnlyTo: "اكتب مكان الوصول (فندق أو منطقة).",
      eOnlyDate: "اختار تاريخ التوصيل.", eOnlyTime: "حدد ساعة التوصيل.",
      mTitle: "*طلب عرض — Majed Travel*",
      mServices: "*الخدمات:* ",
      mArr: "*رحلة الوصول:*", mDep: "*رحلة المغادرة:*", mTours: "*الجولات والسيارة:*", mHotel: "*الفندق:*",
      mAirport: "المطار: ", mFlight: "رقم الرحلة: ",
      mArrWhen: "تاريخ ووقت الوصول: ", mDepWhen: "تاريخ ووقت المغادرة: ",
      mHotelName: "الفندق/المنطقة: ", mIn: "الوصول: ", mOut: " — المغادرة: ",
      mRooms: "الغرف: ", mAdults: " — البالغون: ", mChildren: " — الأطفال: ",
      mPax: "*الركاب (", mPassport: " — جواز: ",
      mBags: "*الحقائب:* كبيرة ", mSmall: " — صغيرة ", mStroller: " — عربة أطفال ", mWheel: " — كرسي متحرك ",
      mWa: "*واتساب:* ", mNotes: "*ملاحظات:* ",
      mPrice: "*السعر:* عند الطلب",
      mTail: "وإذا بتحب، ابعتلنا التفاصيل على واتساب وبنعبيها عنك.",
      eSvc: "اختار خدمة وحدة على الأقل من «شو بدك؟».",
      eNoDay: "أضف يوم وجولة وحدة على الأقل، أو شيّل خدمة «جولات وسيارة مع سائق».",
      eHalfDay: "كل يوم لازم يكون فيه تاريخ وجولة — عبّي الناقص أو احذف السطر.",
      eArrFl: "اكتب رقم رحلة الوصول، مثال: SV 1234.",
      eArrFlBad: "رقم رحلة الوصول شكله غلط — مثال صحيح: SV 1234.",
      eArrDate: "اختار تاريخ الوصول.",
      eArrTime: "حدد وقت الوصول (وقت هبوط الطيارة).",
      eDepFl: "اكتب رقم رحلة المغادرة بشكل صحيح، مثال: TK 1234.",
      eDepDate: "اختار تاريخ المغادرة.",
      eDepTime: "حدد وقت المغادرة.",
      eHotelIn: "اختار تاريخ وصول الفندق.",
      eHotelOut: "اختار تاريخ مغادرة الفندق.",
      eHotelOrder: "تاريخ المغادرة لازم يكون بعد تاريخ الوصول.",
      ePaxName: ": اكتب الاسم والكنية بالأحرف الإنجليزية كما في الجواز.",
      ePaxNat: ": اكتب الجنسية.",
      ePaxPass: ": رقم الجواز غير صحيح (5 إلى 15 حرفاً أو رقماً).",
      ePaxGender: ": اختار الجنس.", eArrDest: "اكتب وجهة الوصول (فندق أو منطقة).", eDepFrom: "اكتب مكان الانطلاق (فندق أو منطقة).",
      ePhone: "اكتب رقم واتساب صحيح مع رمز الدولة، مثال: +966501234567."
    },
    en: {
      ten: "No fixed tour — 10 hours with a driver",
      tenNote: "Car with driver: 10 hours — no fixed itinerary",
      pickTour: "Choose a tour",
      stops: "Stops:",
      tourDate: "Tour date",
      delDay: "Delete this day",
      pax: "Passenger ",
      asInPass: "as in passport",
      nameLbl: "Full name as in passport (in English)",
      namePh: "Full name",
      natLbl: "Nationality",
      natPh: "Nationality",
      passLbl: "Passport number",
      passPh: "Passport number",
      genderLbl: "Gender", genderChoose: "Choose gender", genderMale: "Male", genderFemale: "Female",
      ist: "Istanbul Airport (IST)",
      saw: "Sabiha Gökçen Airport (SAW)",
      bjv: "Bodrum Airport (BJV)", ayt: "Antalya Airport (AYT)", tzx: "Trabzon Airport (TZX)",
      rzv: "Rize-Artvin Airport (RZV)", asr: "Cappadocia - Kayseri Airport (ASR)", nav: "Cappadocia - Nevşehir Airport (NAV)",
      adb: "Izmir Adnan Menderes Airport (ADB)", esb: "Ankara Esenboğa Airport (ESB)",
      dlm: "Dalaman Airport (DLM)", szf: "Samsun Çarşamba Airport (SZF)", ogu: "Ordu-Giresun Airport (OGU)",
      gzt: "Gaziantep Airport (GZT)", cov: "Adana - Mersin Çukurova International Airport (COV)", kya: "Konya Airport (KYA)",
      erz: "Erzurum Airport (ERZ)", dnz: "Denizli Çardak Airport (DNZ)",
      notSet: "not set",
      svcArr: "Arrival transfer", svcDep: "Return transfer", svcTours: "Tours with car and driver", svcHotel: "Hotel", svcOnly: "Transfer only",
      mOnly: "*Transfer only:*", mFromTo: "from ", mTo: " to ", mWhen: "Date and time: ", mBagsN: "Bags: ",
      eOnlyFrom: "Enter the pickup place (hotel or area).", eOnlyTo: "Enter the drop-off place (hotel or area).",
      eOnlyDate: "Choose the transfer date.", eOnlyTime: "Set the transfer time.",
      mTitle: "*Quote request — Majed Travel*",
      mServices: "*Services:* ",
      mArr: "*Arrival flight:*", mDep: "*Departure flight:*", mTours: "*Tours and car:*", mHotel: "*Hotel:*",
      mAirport: "Airport: ", mFlight: "Flight number: ",
      mArrWhen: "Arrival date and time: ", mDepWhen: "Departure date and time: ",
      mHotelName: "Hotel/area: ", mIn: "Check-in: ", mOut: " — Check-out: ",
      mRooms: "Rooms: ", mAdults: " — Adults: ", mChildren: " — Children: ",
      mPax: "*Passengers (", mPassport: " — passport: ",
      mBags: "*Bags:* large ", mSmall: " — small ", mStroller: " — stroller ", mWheel: " — wheelchair ",
      mWa: "*WhatsApp:* ", mNotes: "*Notes:* ",
      mPrice: "*Price:* on request",
      mTail: "Or send us the details on WhatsApp and we will fill it in for you.",
      eSvc: "Choose at least one service under \"What do you need?\".",
      eNoDay: "Add at least one day and tour, or uncheck \"Tours with car and driver\".",
      eHalfDay: "Each day needs a date and a tour. Fill the missing one or delete the row.",
      eArrFl: "Enter the arrival flight number, e.g. SV 1234.",
      eArrFlBad: "The arrival flight number looks wrong. Correct example: SV 1234.",
      eArrDate: "Choose the arrival date.",
      eArrTime: "Set the arrival time (plane landing time).",
      eDepFl: "Enter the departure flight number correctly, e.g. TK 1234.",
      eDepDate: "Choose the departure date.",
      eDepTime: "Set the departure time.",
      eHotelIn: "Choose the hotel check-in date.",
      eHotelOut: "Choose the hotel check-out date.",
      eHotelOrder: "Check-out must be after check-in.",
      ePaxName: ": enter full name in English letters as in the passport.",
      ePaxNat: ": enter the nationality.",
      ePaxPass: ": invalid passport number (5 to 15 letters or digits).",
      ePaxGender: ": choose a gender.", eArrDest: "Enter the arrival destination (hotel or area).", eDepFrom: "Enter the pickup location (hotel or area).",
      ePhone: "Enter a valid WhatsApp number with country code, e.g. +966501234567."
    },
    tr: {
      ten: "Belirli tur yok — şoförlü 10 saat",
      tenNote: "Şoförlü araç: 10 saat — belirli program yok",
      pickTour: "Tur seçin",
      stops: "Duraklar:",
      tourDate: "Tur tarihi",
      delDay: "Bu günü sil",
      pax: "Yolcu ",
      asInPass: "pasaporttaki gibi",
      nameLbl: "Pasaporttaki ad ve soyad (İngilizce)",
      namePh: "Ad Soyad",
      natLbl: "Uyruk",
      natPh: "Uyruk",
      passLbl: "Pasaport numarası",
      passPh: "Pasaport numarası",
      genderLbl: "Cinsiyet", genderChoose: "Cinsiyet seçin", genderMale: "Erkek", genderFemale: "Kadın",
      ist: "İstanbul Havalimanı (IST)",
      saw: "Sabiha Gökçen Havalimanı (SAW)",
      bjv: "Bodrum Havalimanı (BJV)", ayt: "Antalya Havalimanı (AYT)", tzx: "Trabzon Havalimanı (TZX)",
      rzv: "Rize-Artvin Havalimanı (RZV)", asr: "Kapadokya - Kayseri Havalimanı (ASR)", nav: "Kapadokya - Nevşehir Havalimanı (NAV)",
      adb: "İzmir Adnan Menderes Havalimanı (ADB)", esb: "Ankara Esenboğa Havalimanı (ESB)",
      dlm: "Muğla Dalaman Havalimanı (DLM)", szf: "Samsun Çarşamba Havalimanı (SZF)", ogu: "Ordu-Giresun Havalimanı (OGU)",
      gzt: "Gaziantep Havalimanı (GZT)", cov: "Adana - Mersin Çukurova Uluslararası Havalimanı (COV)", kya: "Konya Havalimanı (KYA)",
      erz: "Erzurum Havalimanı (ERZ)", dnz: "Denizli Çardak Havalimanı (DNZ)",
      notSet: "belirtilmedi",
      svcArr: "Havalimanı karşılama", svcDep: "Dönüş transferi", svcTours: "Şoförlü araçla turlar", svcHotel: "Otel", svcOnly: "Yalnızca transfer",
      mOnly: "*Yalnızca transfer:*", mFromTo: "", mTo: " → ", mWhen: "Tarih ve saat: ", mBagsN: "Bavul sayısı: ",
      eOnlyFrom: "Kalkış yerini girin (otel veya bölge).", eOnlyTo: "Varış yerini girin (otel veya bölge).",
      eOnlyDate: "Transfer tarihini seçin.", eOnlyTime: "Transfer saatini girin.",
      mTitle: "*Teklif talebi — Majed Travel*",
      mServices: "*Hizmetler:* ",
      mArr: "*Varış uçuşu:*", mDep: "*Kalkış uçuşu:*", mTours: "*Turlar ve araç:*", mHotel: "*Otel:*",
      mAirport: "Havalimanı: ", mFlight: "Uçuş numarası: ",
      mArrWhen: "Varış tarihi ve saati: ", mDepWhen: "Kalkış tarihi ve saati: ",
      mHotelName: "Otel/bölge: ", mIn: "Giriş: ", mOut: " — Çıkış: ",
      mRooms: "Odalar: ", mAdults: " — Yetişkin: ", mChildren: " — Çocuk: ",
      mPax: "*Yolcular (", mPassport: " — pasaport: ",
      mBags: "*Bavullar:* büyük ", mSmall: " — küçük ", mStroller: " — bebek arabası ", mWheel: " — tekerlekli sandalye ",
      mWa: "*WhatsApp:* ", mNotes: "*Notlar:* ",
      mPrice: "*Fiyat:* talep üzerine",
      mTail: "Dilerseniz detayları WhatsApp'tan gönderin, biz dolduralım.",
      eSvc: "\"Neye ihtiyacınız var?\" bölümünden en az bir hizmet seçin.",
      eNoDay: "En az bir gün ve tur ekleyin veya \"Şoförlü araçla turlar\" seçeneğini kaldırın.",
      eHalfDay: "Her günde tarih ve tur olmalı. Eksiği tamamlayın veya satırı silin.",
      eArrFl: "Varış uçuş numarasını girin, örn: SV 1234.",
      eArrFlBad: "Varış uçuş numarası hatalı görünüyor. Doğru örnek: SV 1234.",
      eArrDate: "Varış tarihini seçin.",
      eArrTime: "Varış saatini girin (uçağın iniş saati).",
      eDepFl: "Kalkış uçuş numarasını doğru girin, örn: TK 1234.",
      eDepDate: "Kalkış tarihini seçin.",
      eDepTime: "Kalkış saatini girin.",
      eHotelIn: "Otel giriş tarihini seçin.",
      eHotelOut: "Otel çıkış tarihini seçin.",
      eHotelOrder: "Çıkış tarihi giriş tarihinden sonra olmalı.",
      ePaxName: ": ad ve soyadı pasaporttaki gibi İngilizce harflerle girin.",
      ePaxNat: ": uyruğu girin.",
      ePaxPass: ": geçersiz pasaport numarası (5-15 harf veya rakam).",
      ePaxGender: ": cinsiyet seçin.", eArrDest: "Varış noktasını girin (otel veya bölge).", eDepFrom: "Alış yerini girin (otel veya bölge).",
      ePhone: "Ülke koduyla geçerli bir WhatsApp numarası girin, örn: +966501234567."
    }
  };
  function lang() { var l = document.documentElement.getAttribute('lang'); return Q[l] ? l : 'ar'; }
  function T() { return Q[lang()]; }
  function tourName(t) { return t ? (t['name_' + lang()] || t.name || '') : ''; }
  function tourStops(t) { return (t && (t['stops_' + lang()] || t.stops)) || []; }

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------------- passengers ---------------- */
  var PAX = [{ n: '', c: '', g: '', p: '' }];
  function paxRows() {
    var t = T(), box = $('#pBox'), h = '';
    PAX.forEach(function (p, k) {
      h += '<div class="pax"><div class="ph"><span>' + esc(t.pax) + (k + 1) + '</span><small>' + esc(t.asInPass) + '</small></div>' +
        '<div class="f"><label for="pn' + k + '">' + esc(t.nameLbl) + '</label>' +
        '<input id="pn' + k + '" data-k="' + k + '" data-f="n" class="ltr" value="' + esc(p.n) + '" placeholder="' + esc(t.namePh) + '" autocomplete="off"></div>' +
        '<div class="sgrid2"><div class="f"><label for="pc' + k + '">' + esc(t.natLbl) + '</label>' +
        '<input id="pc' + k + '" data-k="' + k + '" data-f="c" value="' + esc(p.c) + '" placeholder="' + esc(t.natPh) + '" autocomplete="off"></div>' +
        '<div class="f"><label for="pg' + k + '">' + esc(t.genderLbl) + '</label>' +
        '<select id="pg' + k + '" data-k="' + k + '" data-f="g"><option value=""' + (p.g ? '' : ' selected') + '>' + esc(t.genderChoose) + '</option>' +
        '<option value="male"' + (p.g === 'male' ? ' selected' : '') + '>' + esc(t.genderMale) + '</option>' +
        '<option value="female"' + (p.g === 'female' ? ' selected' : '') + '>' + esc(t.genderFemale) + '</option></select></div>' +
        '<div class="f"><label for="pp' + k + '">' + esc(t.passLbl) + '</label>' +
        '<input id="pp' + k + '" data-k="' + k + '" data-f="p" class="ltr" value="' + esc(p.p) + '" placeholder="' + esc(t.passPh) + '" autocomplete="off"></div></div></div>';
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
    box.querySelectorAll('select').forEach(function (el) {
      el.addEventListener('change', function () { PAX[+el.dataset.k][el.dataset.f] = el.value; });
    });
  }
  $('#pAdd').onclick = function () { if (PAX.length < 15) { PAX.push({ n: '', c: '', g: '', p: '' }); paxRows(); } };
  $('#pDel').onclick = function () { if (PAX.length > 1) { PAX.pop(); paxRows(); } };

  /* ---------------- bags ---------------- */
  var BAGS = { L: 0, S: 0, T: 0, W: 0 };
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
    var t = T();
    var h = '<option value=""' + (sel ? '' : ' selected') + '>' + esc(t.pickTour) + '</option>';
    h += '<option value="' + TEN + '"' + (sel === TEN ? ' selected' : '') + '>' + esc(t.ten) + '</option>';
    TOURS.forEach(function (x) {
      h += '<option value="' + x.id + '"' + (sel === x.id ? ' selected' : '') + '>' + esc(tourName(x)) + '</option>';
    });
    return h;
  }
  function stopsFor(id) {
    var t = TOURS.filter(function (x) { return x.id === id; })[0];
    if (!t) return '';
    return '<b>' + esc(T().stops) + '</b> ' + tourStops(t).map(esc).join(' · ');
  }

  function renderDays() {
    var t = T(), box = $('#gListBox'), today = todayISO();
    box.innerHTML = DAYS.map(function (r, i) {
      var note = r.t === TEN
        ? '<b>' + esc(t.tenNote) + '</b>'
        : (r.t ? stopsFor(r.t) : '');
      return '<div class="drow2">' +
        '<div class="dline">' +
        '<input type="date" class="dd" data-row="' + i + '" min="' + today + '" value="' + r.d + '" aria-label="' + esc(t.tourDate) + '">' +
        '<select class="dsel" data-row="' + i + '" aria-label="' + esc(t.pickTour) + '">' + tourOptions(r.t) + '</select>' +
        '<button type="button" class="drm" data-row="' + i + '" aria-label="' + esc(t.delDay) + '">×</button>' +
        '</div>' +
        '<div class="dstops"' + (note ? '' : ' hidden') + '>' + note + '</div>' +
        '</div>';
    }).join('');
    box.querySelectorAll('.dd').forEach(function (e) {
      e.addEventListener('input', function () { DAYS[+e.dataset.row].d = e.value; updateDateMins(); });
    });
    box.querySelectorAll('.dsel').forEach(function (e) {
      e.addEventListener('change', function () { DAYS[+e.dataset.row].t = e.value; renderDays(); });
    });
    box.querySelectorAll('.drm').forEach(function (e) {
      e.addEventListener('click', function () {
        DAYS.splice(+e.dataset.row, 1);
        if (!DAYS.length) DAYS.push({ d: '', t: '' });
        renderDays();
      });
    });
    updateDateMins();
  }
  $('#gAdd').addEventListener('click', function () {
    if (DAYS.length >= 20) return;
    DAYS.push({ d: '', t: '' });
    renderDays();
  });

  /* ---------------- show / hide ---------------- */
  function sync() {
    ['arr', 'dep', 'tours', 'hotel', 'only'].forEach(function (k) {
      var on = svc[k].checked;
      secs[k].hidden = !on;
      svc[k].closest('.sv').classList.toggle('on', on);
    });
    $('#agesWrap').hidden = !svc.hotel.checked || $('#hCh').value === '0';
    var onlyAlone = svc.only.checked && !svc.arr.checked && !svc.dep.checked && !svc.tours.checked && !svc.hotel.checked;
    $('#secBags').hidden = onlyAlone;
    var n = 0;
    document.querySelectorAll('#rf .tsec').forEach(function (s) {
      var b = s.querySelector('h3 .n');
      if (!b) return;
      if (s.hidden) { b.textContent = ''; return; }
      b.textContent = ++n;
    });
  }
  ['arr', 'dep', 'tours', 'hotel', 'only'].forEach(function (k) { svc[k].addEventListener('change', sync); });
  $('#hCh').addEventListener('change', sync);

  /* ---------------- helpers ---------------- */
  function updatePair(first, second, today) {
    var min = today;
    if (first.value) { var next = nextISO(first.value); if (next > min) min = next; }
    second.min = min;
    if (second.value && second.value < min) second.value = '';
  }
  function updateDateMins() {
    var today = todayISO();
    form.querySelectorAll('input[type="date"]').forEach(function (el) { el.min = today; });
    updatePair($('#aDate'), $('#dDate'), today);
    updatePair($('#hIn'), $('#hOut'), today);
    var prev = '';
    $('#gListBox').querySelectorAll('.dd').forEach(function (el) {
      var min = prev ? nextISO(prev) : today;
      if (min < today) min = today;
      el.min = min;
      if (el.value && el.value < min) { el.value = ''; DAYS[+el.dataset.row].d = ''; }
      if (el.value) prev = el.value;
    });
  }
  function fdate(v) { if (!v) return ''; var d = v.split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
  function air(v) { var t = T(); return t[(v || '').toLowerCase()] || ''; }
  function up(v) {
    var s = (v || '').trim().toUpperCase().replace(/\s+/g, '');
    var m = s.match(/^([A-Z]{2,3})(\d{1,4}[A-Z]?)$/) || s.match(/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
    return m ? m[1] + ' ' + m[2] : s;
  }
  function flightCompact(v) { return (v || '').trim().toUpperCase().replace(/[\s-]+/g, ''); }
  function okFlight(v) { return /^(?:[A-Z]{2,3}|[A-Z0-9]{2})\d{1,4}[A-Z]?$/.test(flightCompact(v)); }
  function flightTR(v) { var s = flightCompact(v), m = s.match(/^([A-Z]{2,3}|[A-Z0-9]{2})(\d{1,4}[A-Z]?)$/); return m ? m[1] + '-' + m[2] : s; }
  function tourNameById(id) {
    var t = TOURS.filter(function (x) { return x.id === id; })[0];
    return t ? tourName(t) : (id === TEN ? T().ten : '');
  }
  function tourNameByIdTR(id) {
    var t = TOURS.filter(function (x) { return x.id === id; })[0];
    return t ? (t.name_tr || t.name || '') : (id === TEN ? Q.tr.ten : '');
  }

  /* ---------------- message ---------------- */
  function dateTR(v) {
    if (!v) return '-';
    var a = v.split('-'), d = new Date(+a[0], +a[1] - 1, +a[2]);
    function cap(x) { return x.charAt(0).toLocaleUpperCase('tr-TR') + x.slice(1); }
    var month = cap(new Intl.DateTimeFormat('tr-TR', { month: 'long' }).format(d));
    var day = cap(new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(d));
    return (+a[2]) + ' ' + month + ' ' + a[0] + ' ' + day;
  }
  function airportTR(v) { return (Q.tr[(v || '').toLowerCase()] || '').replace(/\s*\([A-Z]{3}\)\s*$/, ''); }
  function lastVowelTR(s) {
    var x = s.toLocaleLowerCase('tr-TR'), vowels = 'aıoueiöü';
    for (var i = x.length - 1; i >= 0; i--) if (vowels.indexOf(x.charAt(i)) >= 0) return x.charAt(i);
    return 'a';
  }
  function trFrom(s) {
    s = (s || '').trim(); if (!s) return '-';
    var lower = s.toLocaleLowerCase('tr-TR'), special = /havalimanı$/.test(lower);
    var v = lastVowelTR(s), low = 'aıou'.indexOf(v) >= 0;
    var last = lower.charAt(lower.length - 1), hard = 'çfhkpsşt'.indexOf(last) >= 0;
    return s + "'" + (special ? 'n' : '') + (low ? (hard ? 'tan' : 'dan') : (hard ? 'ten' : 'den'));
  }
  function trTo(s) {
    s = (s || '').trim(); if (!s) return '-';
    var lower = s.toLocaleLowerCase('tr-TR'), special = /havalimanı$/.test(lower);
    var v = lastVowelTR(s), low = 'aıou'.indexOf(v) >= 0;
    var vowelEnd = 'aıoueiöü'.indexOf(lower.charAt(lower.length - 1)) >= 0;
    return s + "'" + (special ? 'n' : (vowelEnd ? 'y' : '')) + (low ? 'a' : 'e');
  }
  function routeTR(from, to) { return trFrom(from) + ' ' + trTo(to); }
  function msg() {
    var L = [];
    function blank() { if (L.length && L[L.length - 1] !== '') L.push(''); }
    function add(lines) { blank(); lines.forEach(function (x) { L.push(x); }); }
    if (svc.arr.checked) add([dateTR($('#aDate').value), '', flightTR($('#aFl').value), '', 'iniş ' + $('#aTime').value, '', routeTR(airportTR($('#aAir').value), $('#aDest').value)]);
    if (svc.tours.checked) {
      var days = DAYS.filter(function (r) { return r.d && r.t; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
      days.forEach(function (r) { add([dateTR(r.d), '', tourNameByIdTR(r.t)]); });
    }
    if (svc.dep.checked) add([dateTR($('#dDate').value), '', flightTR($('#dFl').value), '', 'kalkış ' + $('#dTime').value, '', routeTR($('#dFrom').value, airportTR($('#dAir').value))]);
    if (svc.only.checked) add([dateTR($('#oDate').value), '', 'hareket ' + $('#oTime').value, '', routeTR($('#oFrom').value, $('#oTo').value)]);
    if (svc.hotel.checked) {
      var hotel = $('#hName').value.trim(), ages = $('#hAges').value.trim();
      add((hotel ? [hotel] : []).concat(['Giriş: ' + dateTR($('#hIn').value), 'Çıkış: ' + dateTR($('#hOut').value),
        $('#hRooms').value + ' oda, ' + $('#hAd').value + ' yetişkin, ' + $('#hCh').value + ' çocuk' + ($('#hCh').value !== '0' && ages ? ' (yaşlar: ' + ages + ')' : '')]));
    }
    blank();
    PAX.forEach(function (p) { L.push(p.n.trim() + ' – Uyruk: ' + p.c.trim() + ' – ' + (p.g === 'female' ? 'kadın' : 'erkek') + ' - Pasaport: ' + p.p.trim().toUpperCase()); });
    blank();
    L.push(PAX.length + ' kişi');
    if (!(svc.only.checked && !svc.arr.checked && !svc.dep.checked && !svc.tours.checked && !svc.hotel.checked)) {
      blank();
      L.push('Bagaj: ' + BAGS.L + ' büyük, ' + BAGS.S + ' küçük, ' + BAGS.T + ' bebek arabası, ' + BAGS.W + ' tekerlekli sandalye');
    }
    blank();
    L.push('WhatsApp: ' + $('#cPhone').value.trim());
    if ($('#cNote').value.trim()) L.push('Not: ' + $('#cNote').value.trim());
    blank();
    L.push('Fiyat: Talep üzerine');
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------------- validation ---------------- */
  function err(m, el) {
    var e = $('#rerr');
    e.textContent = m; e.classList.add('show');
    if (el) { el.focus({ preventScroll: false }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return false;
  }
  function valid() {
    var invalidDate = Array.prototype.find.call(form.querySelectorAll('input[type="date"]'), function (el) { return el.value && !el.closest('[hidden]') && el.value < el.min; });
    if (invalidDate) return err('اختار تاريخ صحيح (اليوم أو بعده).', invalidDate);
    var t = T();
    $('#rerr').classList.remove('show'); $('#rerr').textContent = '';
    if (!svc.arr.checked && !svc.dep.checked && !svc.tours.checked && !svc.hotel.checked && !svc.only.checked)
      return err(t.eSvc, svc.arr);

    if (svc.tours.checked) {
      var filled = DAYS.filter(function (r) { return r.d || r.t; });
      if (!filled.length) return err(t.eNoDay, $('#gAdd'));
      for (var i = 0; i < filled.length; i++) {
        if (!filled[i].d || !filled[i].t)
          return err(t.eHalfDay, $('#gListBox'));
      }
    }
    if (svc.arr.checked) {
      if (!up($('#aFl').value)) return err(t.eArrFl, $('#aFl'));
      if (!okFlight($('#aFl').value)) return err(t.eArrFlBad, $('#aFl'));
      if (!$('#aDate').value) return err(t.eArrDate, $('#aDate'));
      if (!$('#aTime').value) return err(t.eArrTime, $('#aTime'));
      if (!$('#aDest').value.trim()) return err(t.eArrDest, $('#aDest'));
    }
    if (svc.dep.checked) {
      if (!okFlight($('#dFl').value)) return err(t.eDepFl, $('#dFl'));
      if (!$('#dDate').value) return err(t.eDepDate, $('#dDate'));
      if (!$('#dTime').value) return err(t.eDepTime, $('#dTime'));
      if (!$('#dFrom').value.trim()) return err(t.eDepFrom, $('#dFrom'));
    }
    if (svc.only.checked) {
      if (!$('#oFrom').value.trim()) return err(t.eOnlyFrom, $('#oFrom'));
      if (!$('#oTo').value.trim()) return err(t.eOnlyTo, $('#oTo'));
      if (!$('#oDate').value) return err(t.eOnlyDate, $('#oDate'));
      if (!$('#oTime').value) return err(t.eOnlyTime, $('#oTime'));
    }
    if (svc.hotel.checked) {
      if (!$('#hIn').value) return err(t.eHotelIn, $('#hIn'));
      if (!$('#hOut').value) return err(t.eHotelOut, $('#hOut'));
      if ($('#hOut').value <= $('#hIn').value) return err(t.eHotelOrder, $('#hOut'));
    }
    var nr = /^[A-Za-z][A-Za-z'.\- ]*(\s+[A-Za-z][A-Za-z'.\- ]+)+$/, pr = /^[A-Za-z0-9]{5,15}$/;
    for (var k = 0; k < PAX.length; k++) {
      var p = PAX[k], who = t.pax + (k + 1);
      if (!nr.test(p.n.trim())) return err(who + t.ePaxName, $('#pn' + k));
      if (!p.c.trim()) return err(who + t.ePaxNat, $('#pc' + k));
      if (!p.g) return err(who + t.ePaxGender, $('#pg' + k));
      if (!pr.test(p.p.trim())) return err(who + t.ePaxPass, $('#pp' + k));
    }
    var ph = $('#cPhone').value.replace(/[\s\-()]/g, '');
    if (!/^\+?\d{8,15}$/.test(ph)) return err(t.ePhone, $('#cPhone'));
    return true;
  }

  /* ---------------- submit ---------------- */
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!valid()) return;
    window.open(WA + '?text=' + encodeURIComponent(msg()), '_blank', 'noopener');
  });

  /* ---------------- language switch ---------------- */
  document.addEventListener('mt:lang', function () {
    paxRows();
    renderDays();
    var e = $('#rerr'); e.classList.remove('show'); e.textContent = '';
    sync();
  });

  ['#aDate', '#dDate', '#hIn', '#hOut', '#oDate'].forEach(function (selector) { $(selector).addEventListener('change', updateDateMins); });

  /* ---------------- boot ---------------- */
  var q = location.search.replace(/^\?/, '').split('&').reduce(function (o, kv) {
    if (!kv) return o; var p = kv.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
    return o;
  }, {});
  if (q.mode === 'transfer') svc.arr.checked = true;

  paxRows();
  renderDays();
  sync();
  updateDateMins();
})();
