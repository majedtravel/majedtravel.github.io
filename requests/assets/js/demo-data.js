/* ===== demo-data.js — fictional demo dataset (no real client data) =====
   Everything here is invented: names are "Demo Misafir", phones/emails are placeholders.
   Phase 2 replaces this with data from the real store; nothing in the UI depends on these ids. */
(function () {
  const pad = n => String(n).padStart(2, '0');

  function iso(offsetDays) {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function ago(hours) { return new Date(Date.now() - hours * 3600 * 1000).toISOString(); }
  function agoMin(min) { return new Date(Date.now() - min * 60 * 1000).toISOString(); }

  function build() {
    const tomorrow = iso(1);

    const requests = [
      {
        id: 'REQ-1041', type: 'hotel', service: 'Rixos Tersane İstanbul',
        client: { name: 'زبون تجريبي ١', nameTr: 'Demo Misafir 1', phone: '+90 5XX XXX 0001', email: 'demo1@example.com', country: 'TR' },
        dates: { in: iso(4), out: iso(7), nights: 3 },
        pax: { adults: 2, children: 1, rooms: 1 },
        room: 'Premium Room · deniz manzaralı', board: 'BB',
        notes: 'الوصول TK 1234 الساعة 02:40 — يفضّل غرفة في طابق عالٍ.',
        status: 'price_received',
        supplier: { perNight: 320, currency: 'EUR' },
        sale: { perNight: 385, currency: 'EUR' },
        deposit: 200,
        transfers: { arrival: 60, departure: 60, note: 'VIP Vito' },
        payment: { link: '', receipt: null, confirmation: null },
        history: [
          { at: ago(5), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(5), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(4.3), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: agoMin(50), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر: 320 EUR لليلة' }
        ]
      },
      {
        id: 'REQ-1042', type: 'hotel', service: 'Wish More Hotel Şişli',
        client: { name: 'زبون تجريبي ٢', nameTr: 'Demo Misafir 2', phone: '+90 5XX XXX 0002', email: 'demo2@example.com', country: 'TR' },
        dates: { in: iso(3), out: iso(7), nights: 4 },
        pax: { adults: 2, children: 2, rooms: 2 },
        room: 'Corner Suite · 2 غرف نوم وصالة', board: 'BB',
        notes: 'عائلتان مع أطفال — سريران إضافيان.',
        status: 'sent_to_client',
        supplier: { perNight: 210, currency: 'EUR' },
        sale: { perNight: 265, currency: 'EUR' },
        deposit: 300,
        transfers: { arrival: 60, departure: 65, note: 'VIP Vito' },
        payment: { link: '', receipt: null, confirmation: null },
        history: [
          { at: ago(8), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(8), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(7), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(5), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(3), actor: 'majed', kind: 'status', from: 'price_received', to: 'replied_client', text: 'ردّيت على استفسار الزبون' },
          { at: ago(1.3), actor: 'majed', kind: 'status', from: 'replied_client', to: 'sent_to_client', text: 'أُرسل العرض للزبون' }
        ]
      },
      {
        id: 'REQ-1043', type: 'hotel', service: 'DoubleTree by Hilton Old City',
        client: { name: 'زبون تجريبي ٣', nameTr: 'Demo Misafir 3', phone: '+90 5XX XXX 0003', email: 'demo3@example.com', country: 'TR' },
        dates: { in: iso(6), out: iso(9), nights: 3 },
        pax: { adults: 3, children: 0, rooms: 1 },
        room: 'Deluxe Triple', board: 'BB',
        notes: 'ثلاثة أشخاص بالغين، غرفة واحدة.',
        status: 'sent_to_ibrahim',
        supplier: null, sale: null, deposit: null,
        transfers: { arrival: 60, departure: 60, note: '' },
        payment: { link: '', receipt: null, confirmation: null },
        history: [
          { at: ago(3.25), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(3.25), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' }
        ]
      },
      {
        id: 'REQ-1044', type: 'hotel', service: 'Sofitel Taksim',
        client: { name: 'زبون تجريبي ٤', nameTr: 'Demo Misafir 4', phone: '+90 5XX XXX 0004', email: 'demo4@example.com', country: 'TR' },
        dates: { in: iso(9), out: iso(12), nights: 3 },
        pax: { adults: 2, children: 0, rooms: 1 },
        room: 'Superior Room', board: 'BB',
        notes: 'عُدّلت التواريخ بعد المشاهدة — كانت من 10 إلى 13.',
        status: 'viewed_by_ibrahim',
        supplier: null, sale: null, deposit: null,
        transfers: { arrival: 60, departure: 60, note: '' },
        payment: { link: '', receipt: null, confirmation: null },
        editedAt: agoMin(25),
        history: [
          { at: ago(4), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(4), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(2.4), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: agoMin(25), actor: 'majed', kind: 'edit', text: 'تعديل بعد المشاهدة: التواريخ 9–12 بدل 10–13' }
        ]
      },
      {
        id: 'REQ-1045', type: 'hotel', service: 'Anthill Residence Bomonti',
        client: { name: 'زبون تجريبي ٥', nameTr: 'Demo Misafir 5', phone: '+90 5XX XXX 0005', email: 'demo5@example.com', country: 'TR' },
        dates: { in: iso(2), out: iso(6), nights: 4 },
        pax: { adults: 2, children: 1, rooms: 1 },
        room: '2 Bedroom Deluxe · غرفتا نوم وصالة', board: 'BB',
        notes: 'استقبال من IST في يوم الوصول + توديع.',
        status: 'confirmed',
        supplier: { perNight: 190, currency: 'EUR' },
        sale: { perNight: 240, currency: 'EUR' },
        deposit: 300,
        transfers: { arrival: 60, departure: 60, note: 'VIP Vito' },
        payment: { link: 'https://pay.majedtravel.example/1045', linkSentAt: ago(18), receipt: { label: 'RECPT-1301 · 300 EUR', at: ago(16), img: 'assets/img/demo-receipt.png' }, confirmation: { label: 'تأكيد الحجز — Anthill', at: ago(15), img: 'assets/img/demo-booking.png' }, state: 'paid' },
        history: [
          { at: ago(26), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(26), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(25), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(23), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(21), actor: 'majed', kind: 'status', from: 'price_received', to: 'sent_to_client', text: 'أُرسل العرض للزبون' },
          { at: ago(20), actor: 'majed', kind: 'status', from: 'sent_to_client', to: 'confirmed', text: 'الزبون أكّد' }
        ]
      },
      {
        id: 'REQ-1046', type: 'car', service: 'Mercedes Vito — 4 günlük program',
        client: { name: 'زبون تجريبي ٦', nameTr: 'Demo Misafir 6', phone: '+90 5XX XXX 0006', email: 'demo6@example.com', country: 'TR' },
        dates: { in: iso(1), out: iso(4), nights: 3 },
        pax: { adults: 4, children: 0, rooms: 0 },
        room: 'VIP Vito · şoförlü', board: '',
        notes: 'جولة يوم كامل + توصيلان. الشنط: 4 كبيرة + 2 كابين.',
        status: 'confirmed',
        supplier: null,
        sale: { total: 380, currency: 'EUR' },
        deposit: 0,
        transfers: { arrival: 0, departure: 0, note: '' },
        payment: { link: 'https://pay.majedtravel.example/1046', linkSentAt: ago(6), receipt: null, confirmation: null, state: 'link' },
        history: [
          { at: ago(30), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(30), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(28), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(27), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(24), actor: 'majed', kind: 'status', from: 'price_received', to: 'confirmed', text: 'الزبون أكّد' }
        ]
      },
      {
        id: 'REQ-1047', type: 'transfer', service: 'IST Havalimanı karşılama',
        client: { name: 'زبون تجريبي ٥', nameTr: 'Demo Misafir 5', phone: '+90 5XX XXX 0005', email: 'demo5@example.com', country: 'TR' },
        dates: { in: tomorrow, out: tomorrow, nights: 0 },
        pax: { adults: 2, children: 1, rooms: 0 },
        room: 'VIP Vito', board: '',
        notes: 'TK 1234 · iniş 02:40 · Anthill Bomonti.',
        status: 'confirmed',
        supplier: null, sale: { total: 60, currency: 'EUR' }, deposit: 0,
        transfers: { arrival: 60, departure: 0, note: 'Nakit, şoföre' },
        payment: { link: '', receipt: { label: 'نقداً للسائق', at: ago(2), img: null }, confirmation: null, state: 'wait' },
        history: [
          { at: ago(40), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(40), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(39), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(38), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(36), actor: 'majed', kind: 'status', from: 'price_received', to: 'confirmed', text: 'الزبون أكّد' }
        ]
      },
      {
        id: 'REQ-1048', type: 'hotel', service: 'Marriott Executive Apartments İnvestvadi',
        client: { name: 'زبون تجريبي ٧', nameTr: 'Demo Misafir 7', phone: '+90 5XX XXX 0007', email: 'demo7@example.com', country: 'TR' },
        dates: { in: iso(14), out: iso(18), nights: 4 },
        pax: { adults: 2, children: 2, rooms: 1 },
        room: '2+1 · غرفتا نوم وصالة', board: 'RO',
        notes: 'فطور +20€ للشخص. تفضيل فيو الغابة.',
        status: 'replied_client',
        supplier: { perNight: 130, currency: 'EUR' },
        sale: { perNight: 175, currency: 'EUR' },
        deposit: 0,
        transfers: { arrival: 60, departure: 60, note: '' },
        payment: { link: '', receipt: null, confirmation: null },
        history: [
          { at: ago(12), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(12), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(11), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(9), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(7), actor: 'majed', kind: 'status', from: 'price_received', to: 'replied_client', text: 'ردّيت على استفسار الزبون' }
        ]
      },
      {
        id: 'REQ-1049', type: 'hotel', service: 'CVK Park Bosphorus',
        client: { name: 'زبون تجريبي ٨', nameTr: 'Demo Misafir 8', phone: '+90 5XX XXX 0008', email: 'demo8@example.com', country: 'TR' },
        dates: { in: iso(20), out: iso(23), nights: 3 },
        pax: { adults: 2, children: 0, rooms: 1 },
        room: 'Deluxe', board: 'BB',
        notes: 'أُلغي — الزبون اختار فندقاً آخر.',
        status: 'cancelled',
        supplier: { perNight: 200, currency: 'EUR' },
        sale: { perNight: 250, currency: 'EUR' },
        deposit: 0,
        transfers: { arrival: 0, departure: 0, note: '' },
        payment: { link: '', receipt: null, confirmation: null },
        history: [
          { at: ago(70), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(70), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(68), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(48), actor: 'majed', kind: 'status', from: 'price_received', to: 'cancelled', text: 'أُلغي الطلب' }
        ]
      },
      {
        id: 'REQ-1050', type: 'hotel', service: 'Grand Hyatt İstanbul',
        client: { name: 'زبون تجريبي ٩', nameTr: 'Demo Misafir 9', phone: '+90 5XX XXX 0009', email: 'demo9@example.com', country: 'TR' },
        dates: { in: iso(10), out: iso(13), nights: 3 },
        pax: { adults: 2, children: 0, rooms: 1 },
        room: 'Grand King', board: 'BB',
        notes: 'دفع كامل — وصل الاستلام وتأكيد الحجز على الجهاز.',
        status: 'confirmed',
        supplier: { perNight: 140, currency: 'EUR' },
        sale: { perNight: 185, currency: 'EUR' },
        deposit: 555,
        transfers: { arrival: 60, departure: 60, note: 'VIP Vito' },
        payment: { link: 'https://pay.majedtravel.example/1050', linkSentAt: ago(20), receipt: { label: 'RECPT-1305 · 555 EUR', at: ago(18), img: 'assets/img/demo-receipt.png' }, confirmation: { label: 'تأكيد الحجز — Grand Hyatt', at: ago(17), img: 'assets/img/demo-booking.png' }, state: 'paid' },
        confirma: { doneAt: ago(3), doneBy: 'ibrahim' },
        history: [
          { at: ago(46), actor: 'majed', kind: 'created', text: 'أُنشئ الطلب' },
          { at: ago(46), actor: 'majed', kind: 'status', from: null, to: 'sent_to_ibrahim', text: 'أُرسل لإبراهيم' },
          { at: ago(44), actor: 'ibrahim', kind: 'status', from: 'sent_to_ibrahim', to: 'viewed_by_ibrahim', text: 'شاهده إبراهيم' },
          { at: ago(43), actor: 'ibrahim', kind: 'status', from: 'viewed_by_ibrahim', to: 'price_received', text: 'وصل السعر' },
          { at: ago(40), actor: 'majed', kind: 'status', from: 'price_received', to: 'sent_to_client', text: 'أُرسل العرض للزبون' },
          { at: ago(30), actor: 'majed', kind: 'status', from: 'sent_to_client', to: 'confirmed', text: 'الزبون أكّد' },
          { at: ago(3), actor: 'ibrahim', kind: 'done', text: 'تم — إبراهيم استلم الكونفرما' }
        ]
      }
    ];

    const jobs = [
      { id: 'JOB-1', requestId: 'REQ-1047', date: tomorrow, time: '02:40', kind: 'arrival', title: 'Havalimanı karşılama', from: 'İstanbul Havalimanı (IST)', to: 'Anthill Residence Bomonti', flight: 'TK 1234', pax: 3, price: 60, driver: 'Amjad' },
      { id: 'JOB-2', requestId: 'REQ-1046', date: tomorrow, time: '09:30', kind: 'tour', title: '10 saatlik günlük tur', from: 'Rixos Tersane İstanbul', to: 'İstanbul', flight: '', pax: 4, price: 150, driver: 'Amjad' },
      { id: 'JOB-3', requestId: 'REQ-1045', date: tomorrow, time: '10:00', kind: 'departure', title: 'Otelden havalimanına', from: 'Anthill Residence Bomonti', to: 'İstanbul Havalimanı (IST)', flight: 'TK 1985 · 13:25', pax: 3, price: 60, driver: 'Amjad' },
      { id: 'JOB-4', requestId: 'REQ-1042', date: tomorrow, time: '18:00', kind: 'departure', title: 'Otelden Sabiha Gökçen’e', from: 'Wish More Hotel Şişli', to: 'Sabiha Gökçen (SAW)', flight: 'PC 741 · 21:10', pax: 4, price: 65, driver: 'Amjad' }
    ];

    return {
      schema: 1,
      demo: true,
      seededAt: new Date().toISOString(),
      settings: { role: 'majed', alertsEnabled: true, linkFeePercent: 4 },
      requests,
      jobs,
      alertLog: [],
      alertsRead: {}
    };
  }

  MT.demoData = { build };
})();
