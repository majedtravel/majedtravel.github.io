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

  function agoTxt(iso) {
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return 'الآن';
    if (min < 60) return `قبل ${min} دقيقة`;
    const h = Math.floor(min / 60);
    if (h < 24) return `قبل ${h} ساعة`;
    const d = Math.floor(h / 24);
    return d === 1 ? 'قبل يوم' : `قبل ${d} أيام`;
  }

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

      /* anything edited inside the conversation: tell the other person right away */
      (req.thread || []).forEach(m => {
        if (!m.editedAt || !m.editedBy) return;
        const target = m.editedBy === 'majed' ? 'ibrahim' : 'majed';
        const who = (cfg.roles[m.editedBy] && cfg.roles[m.editedBy].label) || m.editedBy;
        out.push({ key: `${req.id}:medit:${m.id}:${m.editedAt}`, level: 'edit', requestId: req.id, target,
          title: 'انعدّل شي بالمحادثة', body: `${req.service} — ${who} عدّل ${m.kind === 'price' ? 'السعر' : 'رسالة'} ${agoTxt(m.editedAt)}`,
          since: m.editedAt, msgId: m.id });
      });

      if (req.editedAt && req.status !== 'cancelled') {
        /* whoever did not make the change is the one who must be shown it */
        const by = req.editedBy || 'majed';
        const target = by === 'ibrahim' ? 'majed' : 'ibrahim';
        const who = (cfg.roles[by] && cfg.roles[by].label) || by;
        out.push({ key: `${req.id}:edit:${req.editedAt}`, level: 'edit', requestId: req.id, target,
          title: 'انعدّل الطلب', body: `${req.service} — ${who} عدّل الطلب ${agoTxt(req.editedAt)}`, since: req.editedAt });
      }

      /* «بعثت العرض للزبون»: Majed ticks it, Ibrahim is told */
      if (req.offerTick && req.offerTick.at) {
        const v = req.offerTick;
        out.push({ key: `${req.id}:otick:${v.at}`, level: 'edit', requestId: req.id, target: 'ibrahim',
          title: 'العرض انبعث للزبون', body: `${req.service} — ماجد أشّر إنه بعث العرض للزبون ${agoTxt(v.at)}`, since: v.at });
      }

      /* hotel / car confirmation ticks: the other side is told */
      Object.keys(req.confirmaTicks || {}).forEach(k => {
        const v = req.confirmaTicks[k];
        if (!v || !v.at) return;
        const target = v.by === 'majed' ? 'ibrahim' : 'majed';
        const who = (cfg.roles[v.by] && cfg.roles[v.by].label) || v.by;
        out.push({ key: `${req.id}:tick:${k}:${v.at}`, level: 'edit', requestId: req.id, target,
          title: k === 'hotel' ? 'تأكيد الفندق' : 'تأكيد السيارة',
          body: `${req.service} — ${who} أكّد ${k === 'hotel' ? 'الفندق' : 'السيارة'} ${agoTxt(v.at)}`, since: v.at });
      });
    });

    (state.jobs || []).forEach(j => {
      (j.thread || []).forEach(m => {
        if (!m.editedAt || !m.editedBy) return;
        const target = m.editedBy === 'majed' ? 'ibrahim' : 'majed';
        const who = (cfg.roles[m.editedBy] && cfg.roles[m.editedBy].label) || m.editedBy;
        out.push({ key: `${j.id}:medit:${m.id}:${m.editedAt}`, level: 'edit', requestId: j.requestId, target,
          title: 'انعدّلت شغلة بكرا', body: `${j.title} · ${j.time} — ${who} عدّل ${m.kind === 'price' ? 'السعر' : 'رسالة'} ${agoTxt(m.editedAt)}`,
          since: m.editedAt, jobId: j.id });
      });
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
