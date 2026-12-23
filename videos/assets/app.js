/* Majed Travel — hotel pages: lightbox, share, language switch (AR / EN / TR) */
(function () {
  var LANGS = ['ar', 'en', 'tr'];
  var KEY = 'mt_lang';
  var T = {
    ar: { share: 'مشاركة', shareAria: 'مشاركة الصفحة', copied: 'تم نسخ الرابط ✓', close: 'إغلاق', langAria: 'اللغة' },
    en: { share: 'Share', shareAria: 'Share this page', copied: 'Link copied ✓', close: 'Close', langAria: 'Language' },
    tr: { share: 'Paylaş', shareAria: 'Sayfayı paylaş', copied: 'Bağlantı kopyalandı ✓', close: 'Kapat', langAria: 'Dil' }
  };
  var LABELS = { ar: 'ع', en: 'EN', tr: 'TR' };

  function readLang() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    if (LANGS.indexOf(q) >= 0) return q;
    var s = null;
    try { s = localStorage.getItem(KEY); } catch (e) {}
    return LANGS.indexOf(s) >= 0 ? s : 'ar';
  }

  var current = readLang();

  function t(key) { return (T[current] && T[current][key]) || T.ar[key]; }

  function apply(lang) {
    if (LANGS.indexOf(lang) < 0) lang = 'ar';
    current = lang;
    var root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.setAttribute('data-lang', lang);

    document.querySelectorAll('[data-ar]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang);
      if (v !== null) el.textContent = v;
    });

    var title = document.querySelector('title[data-ar]');
    if (title) {
      var tv = title.getAttribute('data-' + lang);
      if (tv) document.title = tv;
    }

    document.querySelectorAll('[data-ar-alt]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang + '-alt');
      if (v !== null) el.setAttribute('alt', v);
    });
    document.querySelectorAll('[data-ar-aria]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang + '-aria');
      if (v !== null) el.setAttribute('aria-label', v);
    });
    document.querySelectorAll('[data-ar-html]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang + '-html');
      if (v !== null) el.innerHTML = v;
    });
    document.querySelectorAll('[data-ar-ph]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang + '-ph');
      if (v !== null) el.setAttribute('placeholder', v);
    });

    /* hide the English name line when the heading already shows the same name */
    var h1 = document.querySelector('.h-head h1');
    var en = document.querySelector('.h-head .en');
    if (h1 && en) {
      var same = h1.textContent.trim().toLowerCase() === en.textContent.trim().toLowerCase();
      en.style.display = (same || lang !== 'ar') ? 'none' : '';
    }

    document.querySelectorAll('.lang-switch button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });

    document.querySelectorAll('.vcap .en').forEach(function (el) {
      el.style.display = (lang === 'ar') ? '' : 'none';
    });
    document.querySelectorAll('.room .ren').forEach(function (el) {
      el.style.display = (lang === 'ar') ? '' : 'none';
    });

    var sh = document.querySelector('.shb span');
    if (sh) sh.textContent = t('share');
    var shb = document.querySelector('.shb');
    if (shb) shb.setAttribute('aria-label', t('shareAria'));
    var lsw = document.querySelector('.lang-switch');
    if (lsw) lsw.setAttribute('aria-label', t('langAria'));
    var lb = document.querySelector('#lb button');
    if (lb) lb.setAttribute('aria-label', t('close'));

    var toastEl = document.getElementById('shtoast');
    if (toastEl) toastEl.textContent = '';

    try { document.dispatchEvent(new CustomEvent('mt:lang', { detail: lang })); } catch (e) {}
  }

  function setLang(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    apply(lang);
  }

  /* ---------- lightbox ---------- */
  document.addEventListener('click', function (e) {
    var lb = document.getElementById('lb');
    if (!lb) return;
    var b = e.target.closest('[data-lb]');
    if (b) {
      var im = lb.querySelector('img');
      im.src = b.getAttribute('data-lb');
      var s = b.querySelector('img');
      im.alt = s ? s.alt : '';
      lb.classList.add('on');
      document.body.style.overflow = 'hidden';
      return;
    }
    if (lb.classList.contains('on') && (e.target === lb || e.target.tagName === 'BUTTON' || e.target.tagName === 'IMG')) {
      lb.classList.remove('on');
      document.body.style.overflow = '';
    }
  });

  /* ---------- copy helpers ---------- */
  function toast(msg) {
    var el = document.getElementById('shtoast');
    if (!el) { el = document.createElement('div'); el.id = 'shtoast'; el.className = 'shtoast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('on');
    clearTimeout(el._h); el._h = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  function legacyCopy(url, done) {
    var i = document.createElement('textarea'); i.value = url; i.setAttribute('readonly', '');
    i.style.cssText = 'position:fixed;top:-1000px;opacity:0'; document.body.appendChild(i); i.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(i); done();
  }
  function copy(url) {
    var done = function () { toast(t('copied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { legacyCopy(url, done); });
    } else legacyCopy(url, done);
  }
  function share() {
    var url = location.href.split('#')[0];
    var title = (document.title || '').replace(/\s*\|\s*Majed Travel\s*$/, '').trim() || document.title;
    var data = { title: title, text: title + ' — Majed Travel', url: url };
    if (navigator.share) {
      navigator.share(data).catch(function (e) { if (e && e.name === 'AbortError') return; copy(url); });
    } else copy(url);
  }

  /* ---------- inject share + language switch into the top bar ---------- */
  function build() {
    var bar = document.querySelector('.topbar');
    if (!bar) return;

    var actions = bar.querySelector('.tb-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'tb-actions';
      bar.appendChild(actions);
    }

    if (!actions.querySelector('.shb')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'shb';
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg><span>' + t('share') + '</span>';
      b.addEventListener('click', share);
      actions.appendChild(b);
    }

    if (!actions.querySelector('.lang-switch')) {
      var sw = document.createElement('div');
      sw.className = 'lang-switch';
      sw.setAttribute('role', 'group');
      LANGS.forEach(function (l) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.lang = l;
        btn.textContent = LABELS[l];
        btn.setAttribute('aria-pressed', String(l === current));
        btn.addEventListener('click', function () { setLang(l); });
        sw.appendChild(btn);
      });
      actions.appendChild(sw);
    }

    apply(current);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  window.MT = { setLang: setLang, lang: function () { return current; } };
})();
