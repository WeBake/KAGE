/**
 * Shim Google Apps Script untuk MOD DEMO & ujian tempatan.
 * Menjalankan apps-script/Code.js yang SAMA dalam browser/Node dengan "Sheet" dalam memori.
 * Data demo ialah data rekaan — tiada data pelajar sebenar.
 */
(function (G) {
  'use strict';
  var KEY = 'kage_demo_db_v13';
  var db = null;

  function load() {
    try { var s = G.localStorage && G.localStorage.getItem(KEY); if (s) db = JSON.parse(s); } catch (e) { db = null; }
    if (!db) db = { sheets: {}, props: {}, cache: {} };
  }
  function save() { try { if (G.localStorage) G.localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* abaikan */ } }
  load();

  function norm(v) {
    if (typeof v === 'string' && v.charAt(0) === "'") return v.slice(1);
    return v === undefined || v === null ? '' : v;
  }

  function Range(sheet, r, c, nr, nc) { this.sh = sheet; this.r = r; this.c = c; this.nr = nr; this.nc = nc; }
  Range.prototype.getValues = function () {
    var d = this.sh.data(), out = [];
    for (var i = 0; i < this.nr; i++) {
      var row = [];
      for (var j = 0; j < this.nc; j++) {
        var rr = d[this.r - 1 + i];
        row.push(rr && rr[this.c - 1 + j] !== undefined ? rr[this.c - 1 + j] : '');
      }
      out.push(row);
    }
    return out;
  };
  Range.prototype.setValues = function (v) {
    var d = this.sh.data();
    for (var i = 0; i < v.length; i++) {
      var ri = this.r - 1 + i;
      while (d.length <= ri) d.push([]);
      for (var j = 0; j < v[i].length; j++) d[ri][this.c - 1 + j] = norm(v[i][j]);
    }
    save();
    return this;
  };
  Range.prototype.setNumberFormat = function () { return this; };

  function Sheet(name) { this.name = name; }
  Sheet.prototype.data = function () { return db.sheets[this.name]; };
  Sheet.prototype.getLastRow = function () { return this.data().length; };
  Sheet.prototype.getLastColumn = function () {
    return this.data().reduce(function (m, r) { return Math.max(m, r.length); }, 0);
  };
  Sheet.prototype.getMaxRows = function () { return 1000; };
  Sheet.prototype.getDataRange = function () {
    return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn()));
  };
  Sheet.prototype.getRange = function (r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); };
  Sheet.prototype.appendRow = function (a) { this.data().push(a.map(norm)); save(); };
  Sheet.prototype.deleteRow = function (r) { this.data().splice(r - 1, 1); save(); };
  Sheet.prototype.setFrozenRows = function () { };

  G.SpreadsheetApp = {
    getActive: function () {
      return {
        getSheetByName: function (n) { return db.sheets[n] ? new Sheet(n) : null; },
        insertSheet: function (n) { db.sheets[n] = []; save(); return new Sheet(n); }
      };
    },
    getUi: function () { throw new Error('Tiada UI dalam demo'); }
  };

  G.CacheService = {
    getScriptCache: function () {
      return {
        get: function (k) {
          var e = db.cache[k];
          if (!e) return null;
          if (e.exp < Date.now()) { delete db.cache[k]; save(); return null; }
          return e.v;
        },
        put: function (k, v, ttl) { db.cache[k] = { v: String(v), exp: Date.now() + (ttl || 600) * 1000 }; save(); },
        remove: function (k) { delete db.cache[k]; save(); },
        getAll: function (ks) { var self = this, o = {}; ks.forEach(function (k) { var v = self.get(k); if (v !== null) o[k] = v; }); return o; },
        putAll: function (o, ttl) { Object.keys(o).forEach(function (k) { db.cache[k] = { v: String(o[k]), exp: Date.now() + (ttl || 600) * 1000 }; }); save(); },
        removeAll: function (ks) { ks.forEach(function (k) { delete db.cache[k]; }); save(); }
      };
    }
  };

  G.PropertiesService = {
    getScriptProperties: function () {
      return {
        getProperty: function (k) { return db.props[k] || null; },
        setProperty: function (k, v) { db.props[k] = String(v); save(); }
      };
    }
  };

  G.LockService = { getScriptLock: function () { return { waitLock: function () { }, tryLock: function () { return true; }, releaseLock: function () { } }; } };

  /* ---------- SHA-256 segerak (untuk computeDigest) ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8(s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); }
  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length * 8, m = bytes.slice();
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    var hi = Math.floor(l / 0x100000000);
    m.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255,
      (l >>> 24) & 255, (l >>> 16) & 255, (l >>> 8) & 255, l & 255);
    var w = new Array(64);
    for (var i = 0; i < m.length; i += 64) {
      for (var t = 0; t < 16; t++) w[t] = (m[i + t * 4] << 24) | (m[i + t * 4 + 1] << 16) | (m[i + t * 4 + 2] << 8) | m[i + t * 4 + 3];
      for (t = 16; t < 64; t++) {
        var x = w[t - 15], y = w[t - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
        var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = [];
    H.forEach(function (v) { out.push((v >> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, v & 255); });
    return out.map(function (b2) { return b2 > 127 ? b2 - 256 : b2; }); // bait bertanda seperti Apps Script
  }

  function tzParts(d) {
    var f = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    var p = {};
    f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    if (p.hour === '24') p.hour = '00';
    return p;
  }

  G.Utilities = {
    DigestAlgorithm: { SHA_256: 'SHA_256' },
    Charset: { UTF_8: 'UTF_8' },
    getUuid: function () { return G.crypto.randomUUID(); },
    computeDigest: function (alg, s) { return sha256(utf8(String(s))); },
    formatDate: function (d, tz, f) {
      var p = tzParts(d);
      return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day)
        .replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
    },
    base64Decode: function (b) { return { b64: b }; },
    base64Encode: function (bytes) { return bytes && bytes.b64 ? bytes.b64 : ''; },
    newBlob: function (bytes, mime, name) { return { bytes: bytes, mime: mime, name: name }; }
  };

  // Fail Drive demo disimpan dalam memori sahaja (hilang bila reload)
  var files = {}, fileSeq = 0;
  function folder() {
    return {
      getId: function () { return 'demo-folder'; },
      createFile: function (blob) {
        var id = 'demo-file-' + (++fileSeq) + '-' + Date.now();
        files[id] = blob;
        return { getId: function () { return id; } };
      }
    };
  }
  G.DriveApp = {
    getFolderById: folder, createFolder: folder,
    getFileById: function (id) {
      var f = files[id];
      return {
        setTrashed: function () { delete files[id]; },
        getBlob: function () {
          if (!f) throw new Error('Fail asal tiada dalam mod demo (hanya thumbnail disimpan)');
          return { getContentType: function () { return f.mime; }, getBytes: function () { return f.bytes; } };
        }
      };
    }
  };
  G.MailApp = { sent: [], sendEmail: function (o) { G.MailApp.sent.push(o); } };
  G.ContentService = { MimeType: { JSON: 'json' }, createTextOutput: function (s) { return { s: s, setMimeType: function () { return this; } }; } };

  G.KAGE_DEMO = {
    isSeeded: function () { return !!db.props.SEEDED; },
    reset: function () { db = { sheets: {}, props: {}, cache: {} }; save(); },
    call: function (body) {
      // Laluan sama seperti doPost(): JSON masuk, JSON keluar
      var out;
      try { out = { ok: true, data: G.apiHandle(JSON.parse(JSON.stringify(body))) }; }
      catch (err) { out = { ok: false, error: String((err && err.message) || err) }; }
      return JSON.parse(JSON.stringify(out));
    },
    markSeeded: function () { db.props.SEEDED = '1'; save(); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
