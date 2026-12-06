/** Lapisan panggilan API (Apps Script sebenar atau mod demo). */
(function () {
  'use strict';
  // Halang laman dibenam dalam iframe laman lain (clickjacking)
  if (window.top !== window.self) {
    try { window.top.location = window.location.href; } catch (e) { document.documentElement.style.display = 'none'; }
  }
  var C = window.KAGE_CONFIG;
  var params = new URLSearchParams(location.search);
  var demo = !C.API_URL || params.has('demo');
  var demoReady = null;

  function store(k, v) {
    try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* abaikan */ }
  }
  function read(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Gagal muat ' + src)); };
      document.head.appendChild(s);
    });
  }
  function ensureDemo() {
    if (!demoReady) {
      demoReady = loadScript('assets/js/demo/shim.js')
        .then(function () { return loadScript('apps-script/Code.js'); })
        .then(function () { return loadScript('assets/js/demo/demo-images.js'); })
        .then(function () { return loadScript('assets/js/demo/seed.js'); })
        .then(function () { window.seedKageDemo(); });
    }
    return demoReady;
  }

  // Cache memori ringkas untuk bacaan tab admin (60 saat). Dikosongkan bila ada tulisan.
  var MEMO = { TEAMS_OVERVIEW: 1, SCRIMS: 1, SESSIONS: 1, FINANCE: 1, PDPA_STATUS: 1, GET_SETTINGS: 1, EXAMS: 1, USERS: 1, AUDIT: 1, APPLICATIONS: 1 };
  var memo = {}, MEMO_MS = 60000;
  var WRITES = /^(SUBMIT|SET|ACCEPT|DELETE|SAVE|PROMOTE|UPLOAD|UPDATE|CHANGE|JOIN|CANCEL|CHECK|CAPTAIN|TEAMS_SETUP|TEAM_SET|SESSION_TEAMS|PURGE|ADD|REVIEW|IMPORT|RESET|LOGIN|LOGOUT|SEND|REPLY)/;

  async function call(action, payload) {
    var mk = MEMO[action] ? action + JSON.stringify(payload || {}) : null;
    if (mk && memo[mk] && Date.now() - memo[mk].t < MEMO_MS) return memo[mk].d;
    if (WRITES.test(action)) memo = {};
    var body = Object.assign({}, payload || {}, { action: action, token: read('kage_token') });
    var res;
    if (demo) {
      await ensureDemo();
      await new Promise(function (r) { setTimeout(r, 120); });
      res = window.KAGE_DEMO.call(body);
    } else {
      var r = await fetch(C.API_URL, { method: 'POST', body: JSON.stringify(body) }); // text/plain: tiada preflight CORS
      if (!r.ok) throw new Error('Rangkaian bermasalah (' + r.status + ')');
      res = await r.json();
    }
    if (!res.ok) {
      if (/^Unauthorized/.test(res.error) && action !== 'LOGIN') {
        clear();
        window.dispatchEvent(new CustomEvent('kage:logout', { detail: res.error }));
      }
      throw new Error(res.error);
    }
    if (mk) memo[mk] = { t: Date.now(), d: res.data };
    return res.data;
  }

  function setSession(d) { store('kage_token', d.token); store('kage_role', d.role); store('kage_name', d.name); }
  function clear() { store('kage_token', null); store('kage_role', null); store('kage_name', null); store('kage_dash', null); memo = {}; }
  // Dashboard pelajar terakhir (sessionStorage tab ini sahaja, dibuang bila log keluar) untuk paparan segera
  function lastDash() { try { var o = JSON.parse(read('kage_dash') || 'null'); return o && o.t === read('kage_token') ? o.d : null; } catch (e) { return null; } }
  function saveDash(d) { try { store('kage_dash', JSON.stringify({ t: read('kage_token'), d: d })); } catch (e) { store('kage_dash', null); } }
  function session() { return { token: read('kage_token'), role: read('kage_role'), name: read('kage_name') }; }
  function resetDemo() { if (window.KAGE_DEMO) window.KAGE_DEMO.reset(); else { try { localStorage.removeItem('kage_demo_db_v12'); } catch (e) { /* abaikan */ } } clear(); }

  window.KAGE_API = { call: call, demo: demo, setSession: setSession, clear: clear, session: session, resetDemo: resetDemo, lastDash: lastDash, saveDash: saveDash };
})();
