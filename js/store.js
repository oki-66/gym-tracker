/* Lokale Speicherung: IndexedDB (Fallback localStorage). Alles bleibt auf dem Gerät. */
(function (root) {
  var DB = 'gymtracker', KV = 'kv', KEY = 'state', LS = 'gymtracker.state.v2';
  var state = null, timer = null, backend = 'idb';

  function openDb() {
    return new Promise(function (res, rej) {
      if (!root.indexedDB) return rej(new Error('no idb'));
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(KV); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet() {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var q = db.transaction(KV).objectStore(KV).get(KEY);
        q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
      });
    });
  }
  function idbPut(v) {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(KV, 'readwrite'); tx.objectStore(KV).put(v, KEY);
        tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); };
      });
    });
  }

  function fresh() {
    var seed = (root.SEED && root.SEED.sessions) || [];
    return { v: 2, sessions: seed.map(function (s) { s.src = 'import'; return s; }), settings: {}, customEx: {}, draft: null,
             lastBackup: null, createdAt: Date.now() };
  }
  function normalize(s) {
    s.settings = s.settings || {}; s.customEx = s.customEx || {}; s.sessions = s.sessions || [];
    return s;
  }
  function load() {
    return idbGet().then(function (v) { backend = 'idb'; return v; }).catch(function () {
      backend = 'ls';
      try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; }
    }).then(function (v) {
      state = normalize(v || fresh());
      if (!v) return flush().then(function () { return state; });
      return state;
    });
  }
  function flush() {
    clearTimeout(timer);
    var snap = JSON.parse(JSON.stringify(state));
    if (backend === 'idb') return idbPut(snap).catch(function () { backend = 'ls'; try { localStorage.setItem(LS, JSON.stringify(snap)); } catch (e) {} });
    try { localStorage.setItem(LS, JSON.stringify(snap)); } catch (e) {}
    return Promise.resolve();
  }
  function save() { clearTimeout(timer); timer = setTimeout(flush, 250); }

  function replaceAll(obj) { state = normalize(obj); return flush(); }
  function resetToSeed() { var keep = state.settings; state = fresh(); state.settings = keep; return flush(); }
  function persist() {
    if (navigator.storage && navigator.storage.persist) return navigator.storage.persist();
    return Promise.resolve(false);
  }
  function estimate() {
    if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate();
    return Promise.resolve(null);
  }
  root.Store = { load: load, save: save, flush: flush, get state() { return state; }, replaceAll: replaceAll, resetToSeed: resetToSeed,
                 persist: persist, estimate: estimate, backendName: function () { return backend; } };
})(window);
