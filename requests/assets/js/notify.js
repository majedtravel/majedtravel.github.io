/* ===== notify.js — alert rules + device notifications =====
   Rules (Majed's):
     • Ibrahim doesn't reply within 2h  -> warn
     • Ibrahim doesn't reply within 3h  -> late
     • A request was edited after Ibrahim viewed it -> edit alert, right away
   Alerts are stored in state.alertLog (who/when), shown in the bell, and — when the
   browser allows it — pushed as a device notification that opens the request itself.
   Phase 1 sends device notifications while the app is open/installed. True background
   push (app closed) needs the phase-2 backend (see README). */

(function () {
  const H = 3600 * 1000;

  function stamp(req, status) {
    const h = (req.history || []).filter(x => x.to === status && x.at).pop();
    return h ? h.at : null;
  }

  function compute(state) {
    const cfg = MT.config;
    const now = Date.now();
    const out = [];

    (state.requests || []).forEach(req => {
      if (req.status === 'cancelled') return;

      if (req.status === 'sent_to_ibrahim') {
        const since = stamp(req, 'sent_to_ibrahim') || req.createdAt;
        if (since) {
          const h = (now - new Date(since).getTime()) / H;
          if (h >= cfg.sla.lateHours) {
            out.push({ key: `${req.id}:late:${since}`, level: 'late', requestId: req.id, target: 'ibrahim',
              title: 'ما ردّ على الطلب', body: `${req.service} — بانتظار الرد ${Math.floor(h)} ساعة`, since });
          } else if (h >= cfg.sla.warnHours) {
            out.push({ key: `${req.id}:warn:${since}`, level: 'warn', requestId: req.id, target: 'ibrahim',
              title: 'تذكير: طلب بانتظارك', body: `${req.service} — بانتظار الرد ${Math.floor(h)} ساعة`, since });
          }
        }
      }

      if (req.status === 'viewed_by_ibrahim') {
        const since = stamp(req, 'viewed_by_ibrahim');
        if (since) {
          const h = (now - new Date(since).getTime()) / H;
          if (h >= cfg.sla.lateHours) {
            out.push({ key: `${req.id}:late:${since}`, level: 'late', requestId: req.id, target: 'ibrahim',
              title: 'شاهد الطلب وما وصل السعر', body: `${req.service} — ${Math.floor(h)} ساعة بدون سعر`, since });
          } else if (h >= cfg.sla.warnHours) {
            out.push({ key: `${req.id}:warn:${since}`, level: 'warn', requestId: req.id, target: 'ibrahim',
              title: 'شاهد الطلب — السعر لسا ما وصل', body: `${req.service} — ${Math.floor(h)} ساعة`, since });
          }
        }
      }

      if (req.editedAt && req.status !== 'cancelled') {
        const viewed = stamp(req, 'viewed_by_ibrahim');
        if (viewed && new Date(req.editedAt) > new Date(viewed)) {
          out.push({ key: `${req.id}:edit:${req.editedAt}`, level: 'edit', requestId: req.id, target: 'ibrahim',
            title: 'انعدّل الطلب بعد ما شاهدته', body: `${req.service} — افتح الطلب تشوف التعديل`, since: req.editedAt });
        }
      }
    });

    return out.sort((a, b) => new Date(b.since) - new Date(a.since));
  }

  const notify = {
    supported() { return 'Notification' in window; },
    permission() { return this.supported() ? Notification.permission : 'unsupported'; },
    async ask() {
      if (!this.supported()) return 'unsupported';
      try { return await Notification.requestPermission(); } catch (_) { return Notification.permission; }
    },
    send({ title, body, tag, url }) {
      if (!this.supported() || Notification.permission !== 'granted') return false;
      try {
        const n = new Notification(title, { body, tag, icon: 'assets/img/icon-192.png', badge: 'assets/img/icon-192.png', dir: 'rtl', lang: 'ar' });
        n.onclick = () => {
          try { window.focus(); } catch (_) {}
          if (url) location.hash = url;
          n.close();
        };
        return true;
      } catch (_) { return false; }
    }
  };

  /* push new alerts to the device once, and record them */
  async function dispatch(state) {
    if (!state.settings || state.settings.alertsEnabled === false) return [];
    const fresh = compute(state).filter(a => !state.alertsRead || !state.alertsRead[a.key]);
    const role = (state.settings && state.settings.role) || 'majed';
    const forMe = fresh.filter(a => a.target === role);
    if (forMe.length) {
      const a = forMe[0];
      notify.send({
        title: a.title,
        body: a.body,
        tag: a.key,
        url: `#/talab/${a.requestId}`
      });
    }
    return fresh;
  }

  MT.notify = notify;
  MT.alerts = { compute, dispatch, stamp };
})();
