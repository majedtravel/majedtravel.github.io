/* ===== config.js — brand, statuses, constants ===== */
window.MT = window.MT || {};

MT.config = {
  appName: 'طلبات وكونفرما',
  brandAr: 'ماجد ترافل',
  brandEn: 'Majed Travel',
  tursab: 'TÜRSAB No: 14981',
  version: '1.0.0-phase1',

  /* demo switch: whole app runs on fake data until the real store is plugged in */
  demo: true,

  /* one shared company account (Majed + Ibrahim). DEMO ONLY:
     client-side password is a screen, not real security — phase 2 moves auth to the server. */
  auth: {
    demoPassword: '1234',
    sessionKey: 'mt_session_v1',
    sessionHours: 12
  },

  storage: {
    /* 'local' = localStorage demo adapter · 'remote' = REST adapter (phase 2, see storage.js) */
    mode: 'local',
    key: 'mt_talabat_state_v1',
    channel: 'mt_talabat_sync'
  },

  /* Ibrahim reply SLA: warn after 2h, late after 3h (Majed's rule) */
  sla: { warnHours: 2, lateHours: 3 },

  linkFeePercent: 4,
  currency: 'EUR',
  defaultCity: 'İstanbul',

  roles: {
    majed: { label: 'ماجد', full: 'ماجد — صاحب الوكالة' },
    ibrahim: { label: 'إبراهيم', full: 'إبراهيم — المورد' }
  },

  statuses: [
    { key: 'sent_to_ibrahim',  label: 'أُرسل لإبراهيم',   chip: 'مرسل لإبراهيم',  actor: 'majed'   },
    { key: 'viewed_by_ibrahim',label: 'شاهده إبراهيم',    chip: 'شاهده إبراهيم',  actor: 'ibrahim' },
    { key: 'price_received',   label: 'وصل السعر',        chip: 'وصل السعر',      actor: 'ibrahim' },
    { key: 'replied_client',   label: 'ردّيت على استفسار', chip: 'ردّ على استفسار', actor: 'majed'  },
    { key: 'sent_to_client',   label: 'أُرسل للزبون',      chip: 'أُرسل للزبون',   actor: 'majed'   },
    { key: 'confirmed',        label: 'مؤكد',             chip: 'مؤكد',           actor: 'majed'   },
    { key: 'cancelled',        label: 'ملغي',             chip: 'ملغي',           actor: 'majed'   }
  ],

  types: {
    hotel:    { label: 'فندق',   icon: 'M12 3 3 8v13h6v-6h6v6h6V8Z' },
    car:      { label: 'سيارة',  icon: 'M5 11 6.6 6.4A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.4L19 11h1a1 1 0 0 1 1 1v5h-2v2h-2v-2H7v2H5v-2H3v-5a1 1 0 0 1 1-1Zm2.4 0h9.2l-1.1-3.2H8.5Z' },
    transfer: { label: 'توصيل',  icon: 'M3 7a2 2 0 0 1 2-2h9l4 4h3v7h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H3Zm11 1v3h5l-3-3Z' },
    tour:     { label: 'جولة',   icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.4 6.6-2 5.4-5.4 2 2-5.4Z' }
  },

  icons: {
    calendar: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2Zm-2 8h14v10H5Z',
    users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.3 3.1-6 7-6s7 2.7 7 6Zm14.5 0c-.2-1.9-1-3.6-2.2-4.9 3.4.4 6 2.9 6.2 4.9Z',
    bed: 'M3 6h2v6h6V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10h-2v-4H5v4H3Zm4 3a2 2 0 1 1 4 0 2 2 0 0 1-4 0Z',
    note: 'M6 2h9l5 5v15H6Zm8 1.5V8h4.5ZM8 12h8v1.8H8Zm0 4h8v1.8H8Z',
    coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15.5v1.2h-2v-1.2a4 4 0 0 1-2.9-2.1l1.8-1.1c.5.9 1.2 1.4 2.2 1.4.9 0 1.4-.4 1.4-1 0-.6-.5-.9-1.7-1.3-1.7-.5-3.3-1.2-3.3-3.2 0-1.5 1.1-2.6 2.6-2.9V6h2v1.3c1 .2 1.9.8 2.4 1.7l-1.7 1.1c-.4-.7-1-1.1-1.8-1.1s-1.3.3-1.3.9c0 .6.5.8 1.7 1.2 1.8.6 3.4 1.3 3.4 3.3 0 1.6-1.2 2.7-2.8 3.1Z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 5v5.3l4 2.4-1 1.7-5-3V7Z',
    warn: 'M12 2 1.5 21h21Zm1 13h-2v2h2Zm0-7h-2v5h2Z',
    edit: 'M4 16.5V20h3.5L18 9.5 14.5 6Zm15.7-10.2a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0L15.3 5l3.5 3.5Z',
    check: 'M9.5 17.6 4.9 13l1.6-1.6 3 3 7.9-7.9L19 8.1Z'
  }
};
