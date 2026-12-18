/* ===== storage.js — storage adapter layer =====
   Phase 1 ships ONE adapter: LocalDemoAdapter (localStorage, marked Demo).
   Phase 2 plugs a real shared store (Firebase / Supabase / Cloudflare D1 …) by writing
   another adapter with the same 4 methods and flipping MT.config.storage.mode.
   Nothing in the UI talks to localStorage directly. */

(function () {
  const cfg = MT.config.storage;

  /* Adapter contract ---------------------------------------------------
     load()          -> Promise<state>
     save(state)     -> Promise<void>
     subscribe(cb)   -> unsubscribe()      cb(state, meta{source:'local'|'remote-tab'|'remote'})
     reset()         -> Promise<state>     (demo only: reseed)
     kind            -> 'local' | 'remote'
     demo            -> boolean
  --------------------------------------------------------------------- */

  class LocalDemoAdapter {
    constructor() {
      this.kind = 'local';
      this.demo = true;
      this._subs = [];
      this._ch = ('BroadcastChannel' in window) ? new BroadcastChannel(cfg.channel) : null;
      if (this._ch) {
        this._ch.onmessage = (ev) => {
          if (ev.data && ev.data.type === 'state') {
            try { this._emit(JSON.parse(ev.data.state), 'remote-tab'); } catch (_) {}
          }
        };
      }
      window.addEventListener('storage', (ev) => {
        if (ev.key === cfg.key && ev.newValue) {
          try { this._emit(JSON.parse(ev.newValue).state, 'remote-tab'); } catch (_) {}
        }
      });
    }

    _read() {
      try {
        const raw = localStorage.getItem(cfg.key);
        if (!raw) return null;
        const box = JSON.parse(raw);
        return box && box.state ? box.state : null;
      } catch (_) { return null; }
    }

    _write(state) {
      const box = { demo: true, schema: 1, savedAt: new Date().toISOString(), state };
      localStorage.setItem(cfg.key, JSON.stringify(box));
    }

    _emit(state, source) {
      this._subs.forEach(fn => { try { fn(state, { source }); } catch (e) { console.error(e); } });
    }

    async load() {
      let state = this._read();
      if (!state) {
        state = MT.demoData.build();
        this._write(state);
      }
      return state;
    }

    async save(state) {
      this._write(state);
      if (this._ch) this._ch.postMessage({ type: 'state', state: JSON.stringify(state) });
    }

    subscribe(cb) {
      this._subs.push(cb);
      return () => { this._subs = this._subs.filter(f => f !== cb); };
    }

    async reset() {
      const state = MT.demoData.build();
      this._write(state);
      this._emit(state, 'local');
      return state;
    }
  }

  /* ---- Phase 2 stub: same surface, real shared store ----
     Endpoints the backend must expose (see README):
       GET  /state            -> { state, version }
       PUT  /state            -> { version }         (whole-state save; simple start)
       GET  /events           -> SSE/WebSocket stream of state changes
       POST /requests/:id/status, POST /requests/:id/confirma-done, POST /requests/:id/payment
     Auth: the shared company password -> server session cookie/JWT.
     Concurrency: send `version` with PUT, server rejects stale writes (409). */
  class RestAdapter {
    constructor(baseUrl) { this.kind = 'remote'; this.demo = false; this.baseUrl = baseUrl; this._subs = []; }
    async load() { const r = await fetch(this.baseUrl + '/state', { credentials: 'include' }); const j = await r.json(); this.version = j.version; return j.state; }
    async save(state) {
      const r = await fetch(this.baseUrl + '/state', {
        method: 'PUT', credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ state, version: this.version })
      });
      if (r.status === 409) throw new Error('stale-version');
      const j = await r.json(); this.version = j.version;
    }
    subscribe(cb) {
      this._subs.push(cb);
      const es = new EventSource(this.baseUrl + '/events');
      es.onmessage = (ev) => { try { const s = JSON.parse(ev.data); this._subs.forEach(f => f(s, { source: 'remote' })); } catch (_) {} };
      return () => { es.close(); this._subs = this._subs.filter(f => f !== cb); };
    }
    async reset() { throw new Error('reset is demo-only'); }
  }

  const adapter = cfg.mode === 'remote' ? new RestAdapter(cfg.baseUrl || '') : new LocalDemoAdapter();

  let cache = null;

  const storage = {
    adapter,
    contract: ['load', 'save', 'subscribe', 'reset'],
    async load() { cache = await adapter.load(); return cache; },
    async save(state) { cache = state; await adapter.save(state); },
    /* mutate + persist in one call */
    async update(fn) {
      const state = cache || await this.load();
      const out = fn(state);
      const next = out && typeof out === 'object' ? out : state;
      await this.save(next);
      return next;
    },
    subscribe(cb) { return adapter.subscribe(cb); },
    async resetDemo() { cache = await adapter.reset(); return cache; },
    get state() { return cache; }
  };

  MT.storage = storage;
})();
