/* ===== confirma.js — Turkish confirmation texts (Majed's group format) =====
   Hotel bookings  -> Giriş/Çıkış + Alış/Satış + depozito + link bedeli + net kâr
   Single transfer -> date, flight, "<from>'dan <to>'na", passengers, luggage, price
   Car program     -> ARAÇ PROGRAMI, one block per day, TOPLAM
   Daily work      -> one line per job, every time says what it is (uçuş inişi / otelden hareket)
   Rules kept: no "â", Latin digits, blank line between blocks, price as last line. */
(function () {
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  function parse(iso) { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); }
  function fmtDate(iso) { const d = parse(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
  function weekday(iso) { return DAYS[parse(iso).getDay()]; }
  function eur(n) { return `${Math.round(n)} EUR`; }
  function money(n) { return `${Math.round(n)} Euro`; }

  function nightsOf(req) {
    if (req.dates && req.dates.nights) return req.dates.nights;
    if (req.dates && req.dates.in && req.dates.out) {
      return Math.max(1, Math.round((parse(req.dates.out) - parse(req.dates.in)) / 86400000));
    }
    return 0;
  }

  function guestsLine(req) {
    const a = (req.pax && req.pax.adults) || 0;
    const c = (req.pax && req.pax.children) || 0;
    return c > 0 ? `${a} yetişkin + ${c} çocuk` : `${a} yetişkin`;
  }

  function hotelText(req) {
    const n = nightsOf(req);
    const supplier = req.supplier ? req.supplier.perNight : 0;
    const sale = req.sale ? req.sale.perNight : 0;
    const arr = (req.transfers && req.transfers.arrival) || 0;
    const dep = (req.transfers && req.transfers.departure) || 0;
    const deposit = req.deposit || 0;
    const saleTotal = sale * n;
    const supplierTotal = supplier * n;
    const feePct = (MT.config && MT.config.linkFeePercent) || 4;
    const fee = Math.round(saleTotal * feePct / 100);
    const net = saleTotal + arr + dep - supplierTotal - fee;

    const L = [];
    L.push(req.service);
    L.push(`Giriş: ${fmtDate(req.dates.in)}`);
    L.push(`Çıkış: ${fmtDate(req.dates.out)}`);
    L.push(`${n} gece`);
    L.push(`Oda: ${req.room || '-'}${req.board ? ` (${req.board})` : ''}`);
    L.push(`Misafir: ${req.client.nameTr || req.client.name} (${guestsLine(req)})`);
    if (req.pax && req.pax.rooms > 1) L.push(`${req.pax.rooms} oda`);
    L.push(`Telefon: ${req.client.phone}`);
    L.push(`E-posta: ${req.client.email}`);
    L.push('');
    L.push(`Alış: ${supplier} EUR x ${n} gece = ${eur(supplierTotal)}`);
    L.push(`Satış: ${sale} EUR x ${n} gece = ${eur(saleTotal)}`);
    if (arr) L.push(`Havalimanı karşılama: ${eur(arr)}`);
    if (dep) L.push(`Havalimanı uğurlama: ${eur(dep)}`);
    if (deposit) L.push(`Depozito: ${eur(deposit)}`);
    L.push(`Link bedeli (%${feePct}): ${eur(fee)}`);
    L.push(`Net kâr: ${eur(net)}`);
    return L.join('\n');
  }

  function transferText(req) {
    const L = [];
    L.push(fmtDate(req.dates.in));
    if (req.flight) L.push(`${req.flight}${req.time ? ` · İniş saati: ${req.time}` : ''}`);
    if (req.from && req.to) L.push(`${req.from}'dan ${req.to}'na`);
    L.push(`${(req.pax.adults || 0) + (req.pax.children || 0)} kişi`);
    L.push(req.client.nameTr || req.client.name);
    if (req.luggage) L.push(req.luggage);
    if (req.sale && req.sale.total) L.push(`${money(req.sale.total)} (Nakit, şoföre)`);
    return L.join('\n');
  }

  function carText(req, jobs) {
    const mine = (jobs || []).filter(j => j.requestId === req.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const L = [];
    L.push('ARAÇ PROGRAMI');
    L.push('');
    L.push(`Misafir(ler): ${req.client.nameTr || req.client.name}`);
    L.push(`Araç: ${req.room || 'Mercedes Vito, şoförlü'}`);
    if (req.luggage) L.push(`Bagaj: ${req.luggage}`);
    let total = 0;
    mine.forEach(j => {
      L.push('');
      L.push(`${fmtDate(j.date)} ${weekday(j.date)}`);
      const what = j.kind === 'arrival' ? 'Havalimanı karşılama'
        : j.kind === 'tour' ? 'Günlük tur'
        : j.kind === 'departure' ? 'Havalimanı transferi' : 'Transfer';
      const route = j.from && j.to ? ` · ${j.from}'dan ${j.to}'na` : '';
      L.push(`${what}${j.flight ? ` · ${j.flight}` : ''}${j.time ? ` · ${j.time}` : ''}${route}`);
      L.push(`${j.price} EUR`);
      total += j.price || 0;
    });
    if (!mine.length && req.sale && req.sale.total) { L.push(''); L.push(`TOPLAM: ${eur(req.sale.total)}`); }
    else { L.push(''); L.push(`TOPLAM: ${eur(total)}`); }
    return L.join('\n');
  }

  function forRequest(req, jobs) {
    if (req.type === 'car') return carText(req, jobs);
    if (req.type === 'transfer') return transferText(req);
    return hotelText(req);
  }

  /* tomorrow's work as a copy-ready Turkish message */
  function dailyMessage(jobs, isoDate) {
    const list = (jobs || []).slice().sort((a, b) => a.time.localeCompare(b.time));
    const L = [];
    L.push(`${fmtDate(isoDate)} ${weekday(isoDate)}`);
    L.push('Günlük iş programı');
    list.forEach((j, i) => {
      L.push('');
      const what = j.kind === 'arrival' ? `uçuş inişi${j.flight ? ` (${j.flight})` : ''}`
        : j.kind === 'departure' ? `otelden hareket${j.flight ? ` (uçuş ${j.flight})` : ''}`
        : j.kind === 'tour' ? 'günlük tur başlangıcı' : 'transfer';
      L.push(`${i + 1}) ${j.time} – ${what}`);
      if (j.from && j.to) L.push(`${j.from}'dan ${j.to}'na`);
      L.push(`${j.pax} kişi${j.driver ? ` · ${j.driver}` : ''}`);
      if (j.price) L.push(`${j.price} Euro`);
    });
    return L.join('\n');
  }

  MT.confirma = { forRequest, hotelText, transferText, carText, dailyMessage, fmtDate, weekday, nightsOf };
})();
