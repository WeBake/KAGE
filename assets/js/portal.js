/* KAGE Portal — UI pelajar, admin & superadmin.
 * Semua data dari server dipaparkan melalui esc() (elak XSS).
 * Kawalan akses sebenar berlaku di server; sorok/papar tab di sini hanya untuk UX. */
(function () {
  'use strict';
  var A = window.KAGE_API, CFG = window.KAGE_CONFIG;
  var root = document.getElementById('root');
  var whoEl = document.getElementById('who');
  var ST = { role: null, name: null, tab: null, d: null, adm: null, full: null, users: null, audit: null, lbScope: 'semua' };

  /* ============================== UTIL ============================== */
  function localToday() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var ICONS = {
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    flame: '<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 1.5-4S9 11 11 11c0-4 1-8 1-8z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 17v3h16v-3"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    sword: '<path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M5 19l-2 2M7 14l3 3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    chat: '<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    down: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V4h12"/>'
  };
  function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
  function fmtD(s) {
    s = String(s || '');
    var m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(s);
    return m ? m[3] + '/' + m[2] + '/' + m[1] + (m[4] ? ' ' + m[4].trim().slice(0, 5) : '') : s;
  }
  function startOf(dateStr) { return new Date(String(dateStr).slice(0, 10) + 'T08:00:00+08:00'); }
  function safeUrl(u) { return /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : ''; }
  /* Loader: logo berdenyut + mesej ikut masa menunggu (Apps Script kadang lambat bila "sejuk") */
  var LOAD_MSG = [[0, 'Memuatkan data'], [3, 'Menghubungi pelayan Google'], [7, 'Pelayan sedang bangun. Kali pertama hari ini biasanya ambil 10–15 saat'], [20, 'Masih memuatkan. Kalau terlalu lama, semak internet dan muat semula halaman']];
  function spinner(big) {
    return '<div class="loader' + (big ? ' big' : '') + '" data-t="' + Date.now() + '"><div class="lg"><img src="assets/img/kage-logo.png" alt=""><i></i><i></i></div>' +
      '<div class="lbar"><b></b></div><p>' + LOAD_MSG[0][1] + '<span class="dots"></span></p></div>';
  }
  setInterval(function () {
    document.querySelectorAll('.loader').forEach(function (el) {
      var sec = (Date.now() - Number(el.getAttribute('data-t'))) / 1000, msg = LOAD_MSG[0][1];
      LOAD_MSG.forEach(function (m) { if (sec >= m[0]) msg = m[1]; });
      var p = el.querySelector('p');
      if (p.firstChild.nodeValue !== msg) p.firstChild.nodeValue = msg;
      el.classList.toggle('slow', sec >= 7);
    });
  }, 500);
  function gameName(d) { return CFG.GAMES[d] ? CFG.GAMES[d].short : (d === 'SEMUA' ? 'Semua divisyen' : d); }
  // Pengurus yang diikat pada satu divisyen hanya nampak divisyen sendiri
  function scopeDiv() { return (ST.adm && ST.adm.div) || ''; }
  function gameKeys() { return scopeDiv() ? [scopeDiv()] : Object.keys(CFG.GAMES); }
  function defDiv() { return scopeDiv() || 'MLBB'; }
  function divOpts(withAll) { return (withAll && !scopeDiv() ? [['SEMUA', 'Semua divisyen']] : []).concat(gameKeys().map(function (k) { return [k, CFG.GAMES[k].nama]; })); }
  function jenisChip(j) {
    var cls = j === 'Rasmi' ? 'cyan' : (j === 'Anjuran KAGE' ? 'green' : 'or');
    return '<span class="chip ' + cls + '">' + esc(j || 'Terbuka') + '</span>';
  }
  function statusChip(s) {
    var map = { Lulus: 'green', Diluluskan: 'green', Selesai: 'green', Dibuka: 'green', Aktif: 'green', Ya: 'green', Menunggu: 'or', Minat: 'or', Ditutup: '', Ditolak: 'red', Tidak: 'red', Alumni: '' };
    return '<span class="chip ' + (map[s] || '') + '">' + esc(s || '—') + '</span>';
  }
  function ageIC(icv) {
    var d = String(icv || '').replace(/\D/g, '');
    if (d.length < 6) return '';
    var now = new Date(), yy = +d.slice(0, 2), mm = +d.slice(2, 4), dd = +d.slice(4, 6), cy = now.getFullYear();
    if (mm < 1 || mm > 12) return '';
    var year = 2000 + yy <= cy ? 2000 + yy : 1900 + yy;
    var m = (cy - year) * 12 + (now.getMonth() + 1 - mm);
    if (now.getDate() < dd) m--;
    return m < 0 ? '' : Math.floor(m / 12) + ' tahun ' + (m % 12) + ' bulan';
  }
  function maskIC(v) { v = String(v || ''); return v ? v.slice(0, 2) + '••••-••-••' + v.slice(-2) : '—'; }

  function toast(msg, bad) {
    var t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, bad ? 6000 : 3500);
  }

  function modal(title, html, opt) {
    opt = opt || {};
    var bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal' + (opt.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
      (opt.locked ? '' : '<button class="x" aria-label="Tutup">✕</button>') + '<h2>' + esc(title) + '</h2><div class="mb">' + html + '</div></div>';
    document.body.appendChild(bg);
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape' && !opt.locked) close(); }
    document.addEventListener('keydown', onKey);
    if (!opt.locked) {
      bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
      bg.querySelector('.x').onclick = close;
    }
    return { el: bg.querySelector('.modal'), body: bg.querySelector('.mb'), close: close };
  }

  function confirmBox(msg, okText) {
    return new Promise(function (res) {
      var m = modal('Pengesahan', '<p>' + esc(msg) + '</p><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn dark sm" data-n>Batal</button><button class="btn red sm" data-y>' + esc(okText || 'Ya, teruskan') + '</button></div>');
      m.body.querySelector('[data-n]').onclick = function () { m.close(); res(false); };
      m.body.querySelector('[data-y]').onclick = function () { m.close(); res(true); };
    });
  }

  async function busy(btn, fn) {
    var old = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '...'; }
    try { return await fn(); }
    catch (e) { toast(e.message, true); throw e; }
    finally { if (btn && document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = old; } }
  }

  /* ---------- Borang generik ---------- */
  function optList(f, data) { return typeof f.o === 'function' ? f.o(data) : f.o; }
  function fieldHtml(f, data) {
    var v = data[f.k] !== undefined && data[f.k] !== null ? data[f.k] : (f.def !== undefined ? f.def : '');
    var lab = esc(f.l || f.k) + (f.req ? ' *' : '');
    var cls = 'f' + (f.full ? ' full' : '');
    var re = f.rerender ? ' data-rerender' : '';
    var hint = f.hint ? '<span class="muted small" style="text-transform:none;letter-spacing:0;font-weight:500">' + esc(typeof f.hint === 'function' ? f.hint(data) : f.hint) + '</span>' : '';
    if (f.t === 'select') {
      return '<label class="' + cls + '">' + lab + '<select name="' + f.k + '"' + re + '>' + optList(f, data).map(function (o) {
        var val = Array.isArray(o) ? o[0] : o, txt = Array.isArray(o) ? o[1] : o;
        return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(txt || '—') + '</option>';
      }).join('') + '</select>' + hint + '</label>';
    }
    if (f.t === 'textarea') return '<label class="' + cls + '">' + lab + '<textarea name="' + f.k + '">' + esc(v) + '</textarea>' + hint + '</label>';
    if (f.t === 'checks') {
      var sel = String(v).split(',');
      var opts = optList(f, data);
      return '<div class="f ' + cls + '"><label class="f" style="margin:0">' + lab + '</label><div class="checks">' + (opts.length ? opts.map(function (o) {
        return '<label><input type="checkbox" name="' + f.k + '" value="' + esc(o[0]) + '"' + (sel.indexOf(o[0]) >= 0 ? ' checked' : '') + '> ' + esc(o[1]) + '</label>';
      }).join('') : '<span class="muted small">Tiada pilihan</span>') + '</div>' + hint + '</div>';
    }
    var list = f.list ? ' list="dl_' + f.k + '"' : '';
    var dl = f.list ? '<datalist id="dl_' + f.k + '">' + f.list.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' : '';
    return '<label class="' + cls + '">' + lab + '<input name="' + f.k + '" type="' + (f.t || 'text') + '" value="' + esc(v) + '"' + list + re + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '') + '>' + hint + dl + '</label>';
  }
  function readForm(form, fields) {
    var o = {};
    fields.forEach(function (f) {
      if (f.t === 'checks') {
        o[f.k] = Array.prototype.map.call(form.querySelectorAll('input[name="' + f.k + '"]:checked'), function (x) { return x.value; }).join(',');
      } else if (form.elements[f.k]) o[f.k] = form.elements[f.k].value.trim();
    });
    return o;
  }
  function openForm(opt) {
    var data = Object.assign({}, opt.data || {});
    var m = modal(opt.title, '<form class="form-grid" novalidate></form><div class="err" data-err></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button type="button" class="btn dark sm" data-cancel>Batal</button><button type="button" class="btn sm" data-save>' + esc(opt.saveText || 'Simpan') + '</button></div>', { wide: opt.wide });
    var form = m.body.querySelector('form');
    function fields() { return typeof opt.fields === 'function' ? opt.fields(data) : opt.fields; }
    function draw() {
      form.innerHTML = fields().map(function (f) { return fieldHtml(f, data); }).join('') + (opt.extra ? opt.extra(data) : '');
    }
    draw();
    form.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-rerender')) { data = Object.assign(data, readForm(form, fields())); draw(); }
    });
    form.addEventListener('input', function () { if (opt.onInput) opt.onInput(form, Object.assign({}, data, readForm(form, fields()))); });
    m.body.querySelector('[data-cancel]').onclick = m.close;
    var saveBtn = m.body.querySelector('[data-save]');
    saveBtn.onclick = async function () {
      var vals = Object.assign({}, data, readForm(form, fields()));
      var missing = fields().filter(function (f) { return f.req && !String(vals[f.k] || '').trim(); });
      var errEl = m.body.querySelector('[data-err]');
      if (missing.length) { errEl.textContent = 'Wajib diisi: ' + missing.map(function (f) { return f.l || f.k; }).join(', '); return; }
      saveBtn.disabled = true; errEl.textContent = '';
      try { await opt.onSave(vals); m.close(); }
      catch (e) { errEl.textContent = e.message; }
      finally { saveBtn.disabled = false; }
    };
    return m;
  }

  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // elak formula injection bila dibuka dalam Excel/Sheets
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function downloadCSV(name, rows, cols) {
    var lines = [cols.map(function (c) { return csvCell(c[1]); }).join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { return csvCell(r[c[0]]); }).join(',');
    }));
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name.replace(/[^\w.-]+/g, '_') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function copyTSV(rows, cols) {
    var txt = [cols.map(function (c) { return c[1]; }).join('\t')].concat(rows.map(function (r) {
      return cols.map(function (c) { return String(r[c[0]] || '').replace(/[\t\n]/g, ' '); }).join('\t');
    })).join('\n');
    return navigator.clipboard.writeText(txt);
  }

  /* ---------- Label statistik scrim ikut game ---------- */
  var SCRIM_LABEL = {
    MLBB: { hero: 'Hero', k: 'K', d: 'D', a: 'A', kn: 'Kill', dn: 'Death', an: 'Assist', metric: 'KDA', metricSub: '(Kill + Assist) ÷ Death', win: 'Menang' },
    PUBG: { hero: 'Senjata', k: 'Kill', d: 'Damage', a: 'Revive', kn: 'Kill', dn: 'Damage', an: 'Revive', metric: 'Purata kill', metricSub: 'Kill setiap perlawanan', win: 'Chicken dinner' },
    EFOOTBALL: { hero: 'Formasi', k: 'Gol', d: 'Bolos', a: 'Assist', kn: 'Gol', dn: 'Bolos', an: 'Assist', metric: 'Ratio', metricSub: '(Gol + Assist) ÷ Bolos', win: 'Menang' }
  };
  function sl(div) { return SCRIM_LABEL[div] || SCRIM_LABEL.MLBB; }
  var HADIR_CHIP = { Hadir: 'green', Lewat: 'or', Cuti: 'cyan', 'Tidak Hadir': 'red' };
  function scoreLine(x) {
    if (x.Divisyen === 'PUBG') return esc(x.PasukanA) + ' <span style="color:var(--ort)">#' + esc(x.Kedudukan) + (x.JumlahPasukan ? '/' + esc(x.JumlahPasukan) : '') + '</span>' + (String(x.Kedudukan) === '1' ? ' <span class="chip gold">' + ic('trophy') + ' Chicken dinner</span>' : '');
    return esc(x.PasukanA) + ' <span style="color:var(--ort)">' + esc(x.SkorA) + '–' + esc(x.SkorB) + '</span> ' + esc(x.PasukanB);
  }
  /* Nama pendek daripada NamaPenuh: buang BIN/BINTI dan ke atas, buang Muhammad/Nur/Siti di depan */
  var NP_BUANG = /^(MUHAMMAD|MUHAMMED|MUHAMAD|MUHD|MOHD|MOHAMAD|MOHAMMAD|MOHAMED|MOHAMMED|MOHD\.|MD|M\.|AHMAD|NUR|NURUL|NOR|NORUL|SITI)$/;
  var NP_DUA = /^(ABDUL|ABD|ABDUL\.|WAN|NIK|MEGAT|SYED|SHARIFAH|SHARIFF|TENGKU|ENGKU|TUAN|CHE|AWANG|DAYANG|RAJA|MIOR|PUTERA|PUTERI|AINUL|NUN)$/;
  function shortName(nama) {
    var w = String(nama || '').toUpperCase().replace(/\s+(BIN|BINTI|BINTE|BTE|BT|B\.|BT\.|A\/L|A\/P)(\s.*)?$/, '').split(/\s+/).filter(Boolean);
    while (w.length > 1 && NP_BUANG.test(w[0])) w.shift();
    var out = w.slice(0, 1);
    if (w.length > 1 && NP_DUA.test(w[0])) { var r = w.slice(1); while (r.length > 1 && NP_BUANG.test(r[0])) r.shift(); out = [w[0], r[0]]; }
    return out.map(function (x) { return x.charAt(0) + x.slice(1).toLowerCase(); }).join(' ');
  }
  function studentName(id) {
    var s = ST.adm && id ? (ST.adm.students || []).filter(function (x) { return x.StudentID === id; })[0] : null;
    return s && s.NamaPenuh ? s.NamaPenuh : '';
  }
  function teamCards(su, mineOnly) {
    if (!su || !su.pasukan || !su.pasukan.length) return '';
    return '<div class="grid g2">' + su.pasukan.filter(function (t) { return !mineOnly || t.ahli.some(function (a) { return a.saya; }); }).map(function (t) {
      var mine = t.ahli.some(function (a) { return a.saya; });
      return '<div class="card team' + (mine ? ' glow' : '') + '" style="overflow:hidden">' + gwm(t.Divisyen, 'wm-side') + '<div class="side">' + esc(t.nama.replace(/^KAGE /, '').replace(/ \(.*\)$/, '')) + '</div><div class="body">' +
        '<div class="row between"><h3 style="margin:0">' + esc(t.nama) + '</h3>' + (mine ? '<span class="chip or">Pasukan anda</span>' : (t.xp !== undefined ? '<span class="small muted">' + esc(t.xp) + ' XP</span>' : '')) + '</div>' +
        (t.kosong && t.kosong.length ? '<div class="small" style="color:var(--red)">Role kosong: ' + esc(t.kosong.join(', ')) + '</div>' : '') +
        t.ahli.map(function (a) {
          var nf = studentName(a.StudentID);
          return '<div class="member' + (a.saya ? ' me' : '') + '"><span><b>' + esc(a.IGN) + '</b>' + (nf ? ' <span class="small muted" title="' + esc(nf) + '">· ' + esc(shortName(nf)) + '</span>' : '') + (a.kapten ? ' <span class="chip gold" style="padding:1px 7px;font-size:10px">KAPTEN</span>' : '') + (a.pinjam ? ' <span class="chip cyan" style="padding:1px 7px;font-size:10px" title="Dipinjam dari kumpulan lain kerana kumpulan ini kurang orang">PINJAM</span>' : '') + '</span><span class="row" style="gap:6px"><span class="chip' + (a.offRole ? ' or' : '') + '">' + esc(a.Slot) + '</span>' + (a.offRole ? '<span class="small muted" title="Role asal">(' + esc(a.RoleAsal) + ')</span>' : '') + '</span></div>';
        }).join('') + '</div></div>';
    }).join('') + '</div>' + (su.lebihan && su.lebihan.length ? '<p class="small muted">Menunggu giliran: ' + su.lebihan.map(function (a) { var nf = studentName(a.StudentID); return esc(a.IGN) + (nf ? ' (' + esc(shortName(nf)) + ')' : ''); }).join(', ') + '</p>' : '');
  }
  /* Kad "pasukan anda hari ini" untuk pelajar — ikut susunan yang dijana pengurus/superadmin */
  function myTeamToday(withLink) {
    var k = ST.d && ST.d.kehadiran; if (!k) return '';
    var x = k.sesi.filter(function (z) { return z.susunan && z.susunan.pasukan && z.susunan.pasukan.length; })[0];
    var link = withLink ? '<button class="btn sm" data-tab-go="latihan">' + ic('users') + ' Lihat semua pasukan</button>' : '';
    if (!x) return '';
    var su = x.susunan, tm = su.pasukan.filter(function (t) { return t.ahli.some(function (a) { return a.saya; }); })[0];
    var hadir = x.Status === 'Hadir' || x.Status === 'Lewat';
    if (tm) {
      var me = tm.ahli.filter(function (a) { return a.saya; })[0];
      var rakan = tm.ahli.filter(function (a) { return !a.saya; });
      return '<div class="banner ok myteam" style="flex-wrap:wrap"><span class="ico">' + ic('users') + '</span><div style="flex:1 1 220px;min-width:0">' +
        '<div class="small muted">Pasukan latihan hari ini · ' + esc(x.Tajuk) + '</div>' +
        '<h4 style="margin:2px 0 4px;font-size:20px">' + esc(tm.nama) + '</h4>' +
        '<div class="row" style="gap:6px;margin-bottom:6px"><span class="chip or">Role anda: ' + esc(me.Slot) + '</span>' +
        (me.offRole ? '<span class="small muted">(role asal ' + esc(me.RoleAsal) + ')</span>' : '') + (me.pinjam ? '<span class="chip cyan">Dipinjam ke pasukan ini</span>' : '') + (me.kapten ? '<span class="chip gold">Anda kapten</span>' : '') + '</div>' +
        (rakan.length ? '<div class="small">Rakan sepasukan:<br>' + rakan.map(function (a) { return '<span style="white-space:nowrap"><b>' + esc(a.IGN) + '</b> <span class="muted">(' + esc(a.Slot) + (a.kapten ? ', kapten' : '') + ')</span></span>'; }).join(' · ') + '</div>' : '') +
        '</div>' + link + '</div>';
    }
    var tunggu = (su.lebihan || []).some(function (a) { return a.saya; });
    if (tunggu) return '<div class="banner"><span class="ico">' + ic('clock') + '</span><div style="flex:1"><h4>Menunggu giliran · ' + esc(x.Tajuk) + '</h4><div class="small muted">Pasukan dah penuh buat masa ni. Tunggu arahan pengurus untuk masuk game seterusnya.</div></div>' + link + '</div>';
    if (hadir) return '<div class="banner"><span class="ico">' + ic('users') + '</span><div style="flex:1"><h4>Pasukan dah disusun, nama anda belum ada</h4><div class="small muted">Anda daftar hadir selepas pasukan disusun. Minta pengurus tekan <b>Susun semula</b>.</div></div>' + link + '</div>';
    return '';
  }
  var JENIS_SESI = { 'Latihan game': ['cyan', 'Latihan game'], 'Latihan fizikal': ['green', 'Fizikal'], 'Mesyuarat': ['gold', 'Mesyuarat'] };
  function jenisSesi(j) { var x = JENIS_SESI[j] || JENIS_SESI['Latihan game']; return '<span class="chip ' + x[0] + '" style="font-size:10px;padding:1px 7px">' + esc(x[1]) + '</span>'; }
  function hadirChip(st) { return st ? '<span class="chip ' + (HADIR_CHIP[st] || '') + '">' + esc(st) + '</span>' : '<span class="chip">Belum</span>'; }

  /* ---------- Logo game ---------- */
  function okDiv(d) { return CFG.GAMES[d] ? d : ''; }
  function gwm(div, pos) { return okDiv(div) ? '<span class="gwm gl-' + div + ' ' + (pos || 'wm-card') + '" aria-hidden="true"></span>' : ''; }
  function glogo(div, cls) { return okDiv(div) ? '<span class="glg gl-' + div + ' ' + (cls || '') + '" role="img" aria-label="' + esc(gameName(div)) + '"></span>' : esc(gameName(div)); }

  /* ---------- Avatar ikut game ---------- */
  var EMBLEM = {
    MLBB: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5 21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
    PUBG: '<circle cx="12" cy="12" r="8"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/><circle cx="12" cy="12" r="1"/>',
    EFOOTBALL: '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.8h-5L8 10z"/><path d="M12 3v4M16 10l4.5-1.5M14.5 14.8l2.5 4M9.5 14.8l-2.5 4M8 10 3.5 8.5"/>'
  };
  function emblem(div) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (EMBLEM[div] || EMBLEM.MLBB) + '</svg>'; }
  function avatar(div, ign, fotoId, size) {
    var d = EMBLEM[div] ? div : 'MLBB';
    var ini = String(ign || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    return '<div class="av g-' + d + '" style="--s:' + (size || 44) + 'px"' + (fotoId ? ' data-foto="' + esc(fotoId) + '"' : '') + ' title="' + esc(gameName(d)) + '">' +
      '<div class="fr"></div><div class="in"><span class="em">' + emblem(d) + '</span><span class="ini">' + esc(ini) + '</span></div>' +
      '<div class="bd">' + emblem(d) + '</div></div>';
  }
  /* ---------- Kad pemain (flip) ---------- */
  var ROLE_AB = { 'Roamer': 'ROAM', 'Jungler': 'JGL', 'Mid Laner': 'MID', 'EXP Laner': 'EXP', 'Gold Laner': 'GOLD', 'IGL (In-Game Leader)': 'IGL', 'Fragger / Assaulter': 'FRAG', 'Support': 'SUP', 'Sniper': 'SNP', 'Scout': 'SCT', 'Possession Game': 'POS', 'Quick Counter': 'QC', 'Long Ball Counter': 'LBC', 'Out Wide': 'WIDE', 'Long Ball': 'LB' };
  var STAT_AB = { MLBB: 'KDA', PUBG: 'AVK', EFOOTBALL: 'RAT' };
  var HGRP_AB = { Tank: 'TK', Fighter: 'FG', Assassin: 'AS', Mage: 'MG', Marksman: 'MM', Support: 'SP', AR: 'AR', SMG: 'SMG', DMR: 'DMR', Sniper: 'SR', LMG: 'LMG', Shotgun: 'SG', Formasi: 'FM' };
  var TIER_N = { prime: 'Skuad Utama', plat: 'Platinum', emas: 'Emas', perak: 'Perak', gangsa: 'Gangsa' };
  var RICON = {
    JGL: '<path d="M5 19c8 0 14-6 14-14C11 5 5 11 5 19zM5 19l7-7"/>',
    GOLD: '<path d="M12 3v18M16.5 7c-1-1.1-2.6-1.7-4.5-1.7-2.5 0-4.3 1.2-4.3 3.2 0 4.6 9 2.4 9 7 0 2-1.9 3.3-4.6 3.3-2 0-3.7-.7-4.8-1.9"/>',
    ROAM: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.6"/>',
    MID: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    EXP: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
    IGL: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    SNP: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    FRAG: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    SUP: '<path d="M12 21s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 11c0 5.6-7 10-7 10z"/>',
    SCT: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'
  };
  /* Ikon lane: hanya dipapar jika fail ikon disediakan dalam config.js (LANE_ICON). Tiada fail = ikon garis biasa. */
  function laneIcon(r) { var f = (CFG.LANE_ICON || {})[roleAb(r)]; return f ? '<img class="lane" src="' + esc(f) + '" alt="">' : ''; }
  function roleIcon(r) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (RICON[roleAb(r)] || '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>') + '</svg>'; }
  function roleAb(r) { return ROLE_AB[r] || String(r || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '—'; }
  function tierOf(c) { return c.utama ? 'prime' : c.skor >= 80 ? 'plat' : c.skor >= 65 ? 'emas' : c.skor >= 45 ? 'perak' : 'gangsa'; }
  /** c: { IGN, NamaPenuh, GameID, Role, RankTertinggi, Divisyen, kumpulan, kod, kapten, utama, skor, kda, winRate, hadir, xp, level, main, mvp, heroUtama, layak, foto } */
  function pcard(c, w, below) {
    w = w || 200;
    var L = sl(c.Divisyen), t = tierOf(c);
    var ini = String(c.IGN || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    var kump = c.kumpulan ? c.kumpulan.replace(/^KAGE /, '') : 'Pemain bebas';
    var gs = (CFG.GAMES[c.Divisyen] || {}).short || c.Divisyen || '';
    var front = '<div class="pc-f"><i class="pnl"></i><i class="shine"></i>' +
      '<div class="tab">' + (laneIcon(c.Role) || roleIcon(c.Role)) + '<span>' + esc(roleAb(c.Role)) + '</span></div>' +
      '<div class="top">' + glogo(c.Divisyen) + (c.kod ? '<span class="kod">' + esc(c.kod) + '</span>' : '') + '</div>' +
      (c.kapten ? '<span class="cap" title="Kapten">C</span>' : '') +
      '<div class="art"><i class="halo"></i>' + gwm(c.Divisyen, 'pcw') + avatar(c.Divisyen, c.IGN, '', Math.round(w * .46)) + '</div>' +
      '<div class="nm"><h4>' + esc(c.IGN) + '</h4><div class="ln"></div><span class="gm">' + esc(gs) + '</span>' +
      '<div class="gp">' + esc(kump) + '</div><div class="tg">' + esc(TIER_N[t].toUpperCase()) + ' · ' + esc(c.skor || 0) + '</div></div></div>';
    var stats = [[c.kda, STAT_AB[c.Divisyen] || 'KDA'], [c.winRate, 'WIN'], [c.hadir, 'HDR'], [c.main, 'MAIN'], [c.mvp, 'MVP'], [c.xp, 'XP']];
    var hk = c.heroKump || [];
    var heroes = (c.heroUtama || []).slice(0, 2).map(function (h, i) { var g = hk[i] || ''; return '<span class="hb h-' + esc(String(g).toLowerCase().replace(/[^a-z]/g, '') || 'x') + '"><i>' + esc(HGRP_AB[g] || (g ? g.slice(0, 2).toUpperCase() : '★')) + '</i><b>' + esc(h) + '</b></span>'; }).join('');
    var rows = [['ID game', c.GameID || '—'], ['Role', c.Role || '—'], ['Rank', c.RankTertinggi || '—'],
      ['Status', c.utama ? 'Skuad Utama' : (c.layak === false ? 'Disekat' : 'Aktif')]];
    var back = '<div class="pc-f pc-b"><i class="pnl"></i><div class="ph">' + (c.foto ? '<img data-thumb="' + esc(c.foto) + '" alt="">' : '') + '<span class="ini">' + esc(ini) + '</span></div>' +
      '<div class="bk"><div class="fn">' + esc(c.NamaPenuh || '—') + '</div><div class="ig">' + esc(c.IGN) + (c.level ? ' · ' + esc(c.level) : '') + '</div>' +
      '<div class="st">' + stats.map(function (x) { return '<div><b>' + esc(x[0] || 0) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' +
      '<div class="hbs"><span class="hbl">' + esc(L.hero) + ' kegemaran</span>' + (heroes || '<span class="hbn">Belum ada rekod scrim</span>') + '</div>' +
      '<div class="dl">' + rows.map(function (x) { return '<div><span>' + esc(x[0]) + '</span><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div></div></div>';
    return '<div class="pc-wrap"><div class="pc t-' + t + '" style="--w:' + w + 'px" tabindex="0" role="button" aria-label="Kad pemain ' + esc(c.IGN) + ', tekan untuk flip">' +
      '<div class="pc-in">' + front + back + '</div></div>' + (below || '') + '</div>';
  }
  function flipCard(e) {
    var c = e.target.closest && e.target.closest('.pc');
    if (!c) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    c.classList.toggle('flip');
  }
  document.addEventListener('click', flipCard);
  document.addEventListener('keydown', flipCard);

  // Muat thumbnail (foto pemain & galeri) secara lazy, cache dalam memori sesi sahaja
  /* ---------- Navigasi: tab desktop + bar bawah & menu untuk telefon ---------- */
  function navHtml(tabs) {
    var cur = tabs.filter(function (t) { return t[0] === ST.tab; })[0] || tabs[0];
    var quick = tabs.slice(0, 3);
    if (quick.indexOf(cur) < 0) quick.push(cur); else if (tabs[3]) quick.push(tabs[3]);
    var lain = tabs.filter(function (t) { return quick.indexOf(t) < 0; });
    var lainCnt = lain.reduce(function (a, t) { return a + (+t[3] || 0); }, 0);
    function cnt(n) { return n ? '<span class="cnt">' + n + '</span>' : ''; }
    return '<nav class="tabs">' + tabs.map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (ST.tab === t[0] ? 'on' : '') + '">' + ic(t[2]) + esc(t[1]) + cnt(t[3]) + '</button>';
    }).join('') + '</nav>' +
      '<nav class="bnav" aria-label="Navigasi utama">' + quick.map(function (t) {
        return '<button data-tab="' + t[0] + '" class="' + (ST.tab === t[0] ? 'on' : '') + '">' + ic(t[2]) + '<span>' + esc(t[1]) + '</span>' + cnt(t[3]) + '</button>';
      }).join('') + (lain.length ? '<button data-bmenu>' + ic('list') + '<span>Menu</span>' + cnt(lainCnt) + '</button>' : '') + '</nav>' +
      '<div class="bsheet hide" data-bsheet><div class="bsheet-in"><div class="row between" style="margin-bottom:10px"><b class="bsheet-t">Semua menu</b><button class="btn dark xs" data-bclose aria-label="Tutup">' + ic('x') + '</button></div><div class="bgrid">' +
      tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (ST.tab === t[0] ? 'on' : '') + '">' + ic(t[2]) + '<span>' + esc(t[1]) + '</span>' + cnt(t[3]) + '</button>'; }).join('') + '</div></div></div>';
  }
  function bindNav(rerender) {
    var sheet = root.querySelector('[data-bsheet]');
    root.querySelectorAll('.tabs, .bnav, [data-bsheet]').forEach(function (n) {
      n.onclick = function (e) {
        if (e.target.closest('[data-bmenu]')) { sheet.classList.remove('hide'); return; }
        if (e.target.closest('[data-bclose]') || e.target === sheet) { sheet.classList.add('hide'); return; }
        var b = e.target.closest('[data-tab]');
        if (b) { ST.tab = b.dataset.tab; rerender(); window.scrollTo(0, 0); }
      };
    });
    var onTab = root.querySelector('.tabs .on'); if (onTab && onTab.scrollIntoView && window.innerWidth > 720) onTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /* Jadual jadi kad di telefon: label setiap sel ikut tajuk lajur */
  function labelTables(el) {
    (el || document).querySelectorAll('table.tbl').forEach(function (t) {
      var th = t.querySelectorAll('thead th');
      if (!th.length) return;
      var lb = Array.prototype.map.call(th, function (h) { return h.textContent.trim(); });
      t.classList.add('tcards');
      t.querySelectorAll('tbody tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) { if (!td.hasAttribute('data-l')) td.setAttribute('data-l', td.colSpan > 1 ? '' : (lb[i] || '')); });
      });
    });
  }
  if (window.MutationObserver) {
    var _lt = 0;
    new MutationObserver(function () { if (_lt) return; _lt = requestAnimationFrame(function () { _lt = 0; labelTables(document); }); })
      .observe(document.body, { childList: true, subtree: true });
  }

  async function hydrate(el) {
    if (!el) return;
    var nodes = Array.prototype.slice.call(el.querySelectorAll('[data-foto],[data-thumb]'));
    if (!nodes.length) return;
    ST.thumbs = ST.thumbs || {};
    var need = [];
    nodes.forEach(function (n) { var id = n.getAttribute('data-foto') || n.getAttribute('data-thumb'); if (!(id in ST.thumbs) && need.indexOf(id) < 0) need.push(id); });
    for (var i = 0; i < need.length; i += 60) {
      try {
        var got = await A.call('MEDIA_THUMBS', { ids: need.slice(i, i + 60) });
        need.slice(i, i + 60).forEach(function (id) { ST.thumbs[id] = got[id] || ''; });
      } catch (e) { return; }
    }
    nodes.forEach(function (n) {
      var id = n.getAttribute('data-foto') || n.getAttribute('data-thumb');
      var src = ST.thumbs[id];
      if (!src || src.indexOf('data:image/') !== 0) return;
      if (n.hasAttribute('data-thumb')) { n.src = src; n.removeAttribute('data-thumb'); return; }
      var inner = n.querySelector('.in');
      var img = document.createElement('img'); img.alt = ''; img.src = src;
      inner.textContent = ''; inner.appendChild(img);
      n.classList.add('has-foto'); n.removeAttribute('data-foto');
    });
  }
  function lightbox(id, title, thumb) {
    var m = modal(title || 'Gambar', '<div class="lb-img"><div class="spin"></div></div>', { wide: true });
    var box = m.body.querySelector('.lb-img');
    function show(src) { box.textContent = ''; var im = document.createElement('img'); im.alt = title || ''; im.src = src; box.appendChild(im); }
    A.call('MEDIA_FULL', { id: id }).then(function (r) { if (String(r.data).indexOf('data:image/') === 0) show(r.data); })
      .catch(function () { if (thumb) show(thumb); else box.textContent = 'Gambar tidak dapat dimuat.'; });
  }
  async function makeThumb(file, max, maxLen) {
    var q = [0.8, 0.7, 0.6, 0.5, 0.4];
    for (var i = 0; i < q.length; i++) {
      var d = await compressImage(file, max, q[i]);
      if (d.length < maxLen) return d;
      max = Math.round(max * 0.85);
    }
    throw new Error('Gambar terlalu kompleks untuk thumbnail');
  }

  function compressImage(file, maxSide, quality) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Pilih fail gambar (screenshot)'));
      if (file.size > 15 * 1024 * 1024) return rej(new Error('Gambar terlalu besar'));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = maxSide || 1600, w = img.naturalWidth, h = img.naturalHeight, sc = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * sc); c.height = Math.round(h * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', quality || 0.82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Gambar tak dapat dibaca')); };
      img.src = url;
    });
  }

  // Kemas kini countdown setiap minit
  setInterval(function () {
    document.querySelectorAll('[data-cd]').forEach(function (el) { el.innerHTML = countdownInner(el.getAttribute('data-cd')); });
  }, 30000);
  function countdownInner(dateStr) {
    var ms = startOf(dateStr) - new Date();
    if (ms <= 0) return '<div><b>LIVE</b><span>hari ini</span></div>';
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60;
    return '<div><b>' + d + '</b><span>hari</span></div><div><b>' + h + '</b><span>jam</span></div><div><b>' + mi + '</b><span>minit</span></div>';
  }

  /* ============================== SESI ============================== */
  function setWho() {
    if (!ST.role) { whoEl.innerHTML = ''; return; }
    var roleTxt = { pelajar: 'Ahli', admin: 'Pengurus', superadmin: 'Superadmin' }[ST.role];
    whoEl.innerHTML = '<span class="nm">' + esc(ST.name) + '</span><span class="chip or">' + esc(roleTxt) + '</span>' +
      '<button class="btn dark xs" data-act="pw" title="Tukar kata laluan">' + ic('key') + '</button>' +
      '<button class="btn dark xs" data-act="logout" title="Log keluar">' + ic('out') + '</button>';
  }
  whoEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'logout') logout();
    if (b.dataset.act === 'pw') changePassword(false);
  });
  window.addEventListener('kage:logout', function (e) { ST.role = null; setWho(); viewLogin(e.detail); });

  async function logout() {
    try { await A.call('LOGOUT'); } catch (e) { /* tetap keluar */ }
    A.clear(); ST = { lbScope: 'semua', thumbs: {} }; setWho(); viewLogin('Anda telah log keluar.');
  }

  function changePassword(forced) {
    return new Promise(function (resolve) {
      var m = modal(forced ? 'Tetapkan kata laluan baharu' : 'Tukar kata laluan',
        (forced ? '<p class="small muted">Ini log masuk pertama anda. Tukar kata laluan sementara kepada kata laluan sendiri (min 8 aksara, ada huruf dan nombor). Jangan kongsi dengan sesiapa.</p>' : '') +
        '<label class="f">Kata laluan semasa<input type="password" name="o" autocomplete="current-password"></label>' +
        '<label class="f">Kata laluan baharu<input type="password" name="n" autocomplete="new-password"></label>' +
        '<label class="f">Ulang kata laluan baharu<input type="password" name="n2" autocomplete="new-password"></label>' +
        '<div class="err" data-err></div><button class="btn block" data-go>Simpan kata laluan</button>', { locked: forced });
      var q = function (n) { return m.body.querySelector('[name="' + n + '"]').value; };
      m.body.querySelector('[data-go]').onclick = async function () {
        var err = m.body.querySelector('[data-err]');
        if (q('n') !== q('n2')) { err.textContent = 'Kata laluan baharu tak sama'; return; }
        try {
          await A.call('CHANGE_PASSWORD', { oldPassword: q('o'), newPassword: q('n') });
          m.close(); toast('Kata laluan dikemas kini'); resolve(true);
        } catch (e) { err.textContent = e.message; }
      };
    });
  }

  function viewLogin(msg) {
    setWho();
    var demoHtml = A.demo ? '<div class="card demo-box"><b class="small">Akaun demo (kata laluan: kage1234)</b><div class="row" style="margin-top:8px">' +
      [['KG0001', 'Pelajar'], ['KG0006', 'Pelajar disekat'], ['PENGURUS', 'Admin'], ['SUPERADMIN', 'Superadmin']].map(function (a) {
        return '<button type="button" class="btn dark xs" data-demo="' + a[0] + '">' + esc(a[1]) + '</button>';
      }).join('') + '</div><p class="small muted" style="margin:8px 0 0">Data demo disimpan dalam browser ini sahaja. <button type="button" class="linkbtn" data-reset>Reset demo</button></p></div>' : '';
    root.innerHTML = '<div class="login-wrap"><form class="login card glow" autocomplete="on">' +
      '<img src="assets/img/kage-logo.png" alt="KAGE"><h1>Portal Ahli</h1>' +
      '<p class="muted small" style="margin:6px 0 18px">Log masuk dengan ID ahli (cth: KG0001) dan kata laluan yang diberi guru penasihat.</p>' +
      '<label class="f">ID ahli / username<input name="u" autocomplete="username" autocapitalize="characters" required></label>' +
      '<label class="f">Kata laluan<input name="p" type="password" autocomplete="current-password" required></label>' +
      '<div class="err">' + esc(msg || '') + '</div>' +
      '<button class="btn block">Masuk arena</button>' +
      '<p class="small" style="margin-top:14px;text-align:center">Belum jadi ahli? <a href="daftar.html"><b>Mohon sertai KAGE</b></a></p>' +
      '<p class="small muted" style="margin-top:6px">Lupa kata laluan? Minta guru penasihat reset. Dengan log masuk, anda bersetuju dengan <a href="privasi.html">notis privasi KAGE</a>.</p>' +
      '</form>' + demoHtml + '</div>';
    var form = root.querySelector('form');
    form.onsubmit = async function (e) {
      e.preventDefault();
      var btn = form.querySelector('button.btn');
      var errEl = form.querySelector('.err');
      errEl.textContent = '';
      btn.disabled = true;
      try {
        var d = await A.call('LOGIN', { username: form.u.value, password: form.p.value });
        A.setSession(d);
        ST.role = d.role; ST.name = d.name;
        setWho();
        if (d.mustChange) await changePassword(true);
        enter();
      } catch (er) { errEl.textContent = er.message; }
      finally { btn.disabled = false; }
    };
    root.querySelectorAll('[data-demo]').forEach(function (b) {
      b.onclick = function () { form.u.value = b.dataset.demo; form.p.value = 'kage1234'; form.requestSubmit(); };
    });
    var rs = root.querySelector('[data-reset]');
    if (rs) rs.onclick = function () { A.resetDemo(); location.reload(); };
  }

  function changeIGN() {
    var me = ST.d.me;
    openForm({
      title: 'Profil game', data: { IGN: me.IGN, RankTertinggi: me.RankTertinggi }, saveText: 'Simpan',
      fields: [{ k: 'IGN', l: 'IGN (nama dalam game)', req: 1, full: 1, hint: 'Tukar bila anda tukar nama dalam game. XP, rekod scrim dan pertandingan kekal.' },
        { k: 'RankTertinggi', l: 'Rank tertinggi', t: 'select', full: 1, o: [''].concat((CFG.GAMES[me.Divisyen] || CFG.GAMES.MLBB).ranks.slice().reverse()), hint: 'Kemas kini bila anda naik rank. Jujur ya, jurulatih akan semak dengan profil game anda.' }],
      extra: function () {
        return '<div class="full note small" style="margin-bottom:12px"><b>' + esc(gameName(me.Divisyen)) + '</b> · ID game: <b>' + esc(me.GameID || '-') + '</b> ' + ic('lock') +
          '<br><span class="muted">ID game dan maklumat peribadi dikunci. Jika salah atau kosong, minta guru penasihat klik <b>Buka</b> pada profil anda (tab Pelajar), kemudian log masuk semula untuk kemas kini sendiri.</span></div>';
      },
      onSave: async function (v) {
        var done = [];
        if (v.IGN !== me.IGN) {
          var r = await A.call('UPDATE_MY_IGN', { ign: v.IGN });
          if (!r.sama) {
            var sess = A.session();
            A.setSession({ token: sess.token, role: sess.role, name: r.IGN });
            ST.name = r.IGN; setWho(); done.push('IGN: ' + r.IGN);
          }
        }
        if (v.RankTertinggi && v.RankTertinggi !== me.RankTertinggi) {
          var rr = await A.call('UPDATE_MY_RANK', { rank: v.RankTertinggi });
          if (!rr.sama) done.push('Rank: ' + rr.RankTertinggi);
        }
        if (done.length) toast('Dikemas kini. ' + done.join(' · '));
        loadStudent(true);
      }
    });
  }

  async function doCheckIn(sesiId, kod, btn) {
    try {
      var r = await busy(btn, function () { return A.call('CHECK_IN', { sesiId: sesiId, kod: kod }); });
      toast(r.sudah ? 'Anda sudah direkod ' + r.status.toLowerCase() + ' untuk ' + r.Tajuk : 'Kehadiran direkod: ' + r.status + ' (+' + r.XP + ' XP' + (r.status === 'Lewat' ? ', XP penuh ' + r.XPPenuh : '') + '). ' + r.Tajuk);
      ST.tab = 'latihan'; loadStudent(true);
    } catch (e) { /* toast sudah dipapar */ }
  }
  function pendingCheckIn() {
    var raw = null;
    try { raw = sessionStorage.getItem('kage_hadir'); sessionStorage.removeItem('kage_hadir'); } catch (e) { /* abaikan */ }
    if (!raw || ST.role !== 'pelajar') return;
    var m = /^([A-Z0-9-]{4,20})\.([A-Z0-9]{6})$/i.exec(raw);
    if (m) doCheckIn(m[1], m[2], null);
  }

  function enter() {
    ST.tab = null;
    if (ST.role === 'pelajar') loadStudent().then(pendingCheckIn); else loadAdmin();
  }

  /* ============================== PELAJAR ============================== */
  var BADGES = [
    { id: 'first', n: 'Langkah Pertama', d: 'SS latihan pertama diluluskan', i: 'check' },
    { id: 'grinder', n: 'Rajin Berlatih', d: '10 latihan diluluskan', i: 'target' },
    { id: 'streak', n: 'Api 4 Minggu', d: '4 minggu berturut hantar latihan', i: 'flame' },
    { id: 'debut', n: 'Debut Arena', d: 'Sertai pertandingan pertama', i: 'sword' },
    { id: 'veteran', n: 'Veteran', d: '5 pertandingan disertai', i: 'shield' },
    { id: 'podium', n: 'Podium', d: 'Tempat 1 hingga 3', i: 'star' },
    { id: 'champ', n: 'Juara', d: 'Menjuarai pertandingan', i: 'trophy' },
    { id: 'hadir', n: 'Sentiasa Ada', d: '10 sesi latihan dihadiri', i: 'cal' },
    { id: 'mvp', n: 'MVP Scrim', d: '3 kali MVP dalam scrim', i: 'star' }
  ];

  async function loadStudent(keepTab) {
    // Papar data terakhir serta-merta (jika ada), kemudian segarkan di belakang
    var cached = !keepTab && !ST.d ? A.lastDash() : null;
    if (cached) { ST.d = cached; ST.tab = ST.tab || 'utama'; renderStudent(); showSync(true); }
    else if (!keepTab) root.innerHTML = spinner(true);
    var fresh;
    try { fresh = await A.call('DASHBOARD'); }
    catch (e) { showSync(false); if (!cached && ST.role) root.innerHTML = '<div class="wrap"><div class="empty" style="margin-top:30px">' + esc(e.message) + '</div></div>'; return; }
    A.saveDash(fresh);
    showSync(false);
    var same = cached && JSON.stringify(cached) === JSON.stringify(fresh);
    ST.d = fresh;
    ST.tab = ST.tab || 'utama';
    if (same) return;
    // jangan ganggu pelajar yang sedang menaip / pilih fail / buka modal: data dikemas kini, paparan pada klik seterusnya
    var busyNow = cached && (document.querySelector('.modal') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && root.contains(document.activeElement)) || root.querySelector('.up img'));
    if (!busyNow) { var y = window.scrollY; renderStudent(); window.scrollTo(0, y); }
  }
  function showSync(on) {
    var el = document.getElementById('kage-sync');
    if (on && !el) { el = document.createElement('div'); el.id = 'kage-sync'; el.className = 'sync'; el.innerHTML = '<i></i> Menyegarkan data'; document.body.appendChild(el); }
    else if (!on && el) el.remove();
  }

  /* Lengkapkan maklumat peribadi: wajib selepas log masuk pertama, atau bila superadmin buka semula */
  async function profileStep() {
    root.innerHTML = spinner(true);
    var p;
    try { p = await A.call('MY_PROFILE'); } catch (e) { root.innerHTML = '<div class="wrap"><div class="empty" style="margin-top:30px">' + esc(e.message) + '</div></div>'; return; }
    var dibuka = ST.d.profil && ST.d.profil.dibuka;
    var fields = [
      { k: 'NamaPenuh', l: 'Nama penuh (ikut IC)', req: 1, full: 1 },
      { k: 'IC', l: 'No. kad pengenalan', req: 1, ph: '100314-10-5521' },
      { k: 'Tingkatan', l: 'Tingkatan', t: 'select', req: 1, o: [['', '— pilih —'], '1', '2', '3', '4', '5'] },
      { k: 'Kelas', l: 'Kelas', req: 1, ph: 'cth: 4 Ibnu Sina' },
      { k: 'TelPelajar', l: 'No. telefon pelajar (pilihan)', ph: '011-1234 5678' },
      { k: 'TelIbuBapa', l: 'No. telefon ibu bapa / penjaga', req: 1, ph: '012-345 6789' },
      { k: 'Email', l: 'Emel (pilihan)' },
      { k: 'GameID', l: 'ID game ' + gameName(p.Divisyen), req: 1, ph: 'cth: 128844551 (2201)' },
      p.roles && p.roles.length ? { k: 'Role', l: 'Role utama', t: 'select', req: 1, o: [['', '— pilih —']].concat(p.roles) } : { k: 'Role', l: 'Posisi / gaya main (pilihan)' }
    ];
    root.innerHTML = '<div class="wrap" style="max-width:760px"><main class="app"><div class="card" style="margin-top:20px"><h2 style="font-size:34px;margin:0 0 6px">' + (dibuka ? 'Kemas kini maklumat peribadi' : 'Lengkapkan maklumat peribadi') + '</h2>' +
      '<p class="small" style="margin-top:0">' + (dibuka ? 'Guru penasihat telah buka profil anda untuk dikemas kini.' : 'Sebelum mula guna portal, semak dan lengkapkan maklumat anda.') + ' Selepas dihantar, maklumat ini <b>dikunci</b>. IGN dan rank tertinggi masih boleh ditukar sendiri. Untuk ubah yang lain, minta guru penasihat buka semula.</p>' +
      '<p class="small muted">' + ic('shield') + ' Maklumat peribadi hanya dilihat guru penasihat, untuk pendaftaran pertandingan dan urusan kecemasan. Tidak dipapar kepada ahli lain atau di laman awam. <a href="privasi.html" target="_blank" rel="noopener">Notis privasi</a></p>' +
      '<div class="note small" style="margin-bottom:12px">' + esc(p.StudentID) + ' · ' + esc(gameName(p.Divisyen)) + ' · IGN <b>' + esc(p.IGN || '-') + '</b></div>' +
      '<form class="form-grid" novalidate>' + fields.map(function (f) { return fieldHtml(f, p); }).join('') + '</form>' +
      '<label class="small" style="display:flex;gap:8px;align-items:flex-start;margin-top:6px"><input type="checkbox" data-sah style="margin-top:3px"> Saya sahkan maklumat di atas betul. Saya faham ia akan dikunci selepas dihantar.</label>' +
      '<div class="err" data-err></div><div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn dark sm" data-out>' + ic('out') + ' Log keluar</button><button class="btn" data-send>' + ic('check') + ' Hantar &amp; kunci</button></div></div></main></div>';
    var form = root.querySelector('form'), err = root.querySelector('[data-err]');
    root.querySelector('[data-out]').onclick = logout;
    root.querySelector('[data-send]').onclick = async function () {
      var v = readForm(form, fields);
      var miss = fields.filter(function (f) { return f.req && !String(v[f.k] || '').trim(); });
      if (miss.length) { err.textContent = 'Wajib diisi: ' + miss.map(function (f) { return f.l; }).join(', '); return; }
      if (!root.querySelector('[data-sah]').checked) { err.textContent = 'Tandakan pengesahan dahulu'; return; }
      err.textContent = '';
      try { await busy(this, function () { return A.call('SAVE_MY_PROFILE', { data: v }); }); }
      catch (e) { err.textContent = e.message; return; }
      toast('Maklumat disimpan dan dikunci');
      ST.d.profil = { kunci: true }; ST.tab = ST.tab || 'utama'; renderStudent(); loadStudent(true);
    };
  }

  function myProfileView() {
    A.call('MY_PROFILE').then(function (p) {
      var rows = [['Nama penuh', p.NamaPenuh], ['No. IC', p.IC], ['Tingkatan / kelas', (p.Tingkatan ? 'T' + p.Tingkatan + ' · ' : '') + (p.Kelas || '')], ['Tel pelajar', p.TelPelajar], ['Tel ibu bapa', p.TelIbuBapa], ['Emel', p.Email], ['ID game', p.GameID], ['Role', p.Role]];
      modal('Maklumat peribadi', '<p class="small muted" style="margin-top:0">' + ic('lock') + ' Dikunci. Untuk pembetulan, minta guru penasihat klik <b>Buka</b> pada profil anda. IGN &amp; rank boleh ditukar sendiri melalui butang Profil.</p>' +
        '<div class="tbl-wrap"><table class="tbl"><tbody>' + rows.map(function (r) { return '<tr><td class="small muted" style="width:40%">' + esc(r[0]) + '</td><td><b>' + esc(r[1] || '—') + '</b></td></tr>'; }).join('') + '</tbody></table></div>');
    }).catch(function (e) { toast(e.message, true); });
  }

  function renderStudent() {
    var d = ST.d;
    if (d.profil && !d.profil.kunci) return profileStep();
    var pendingL = d.latihan.filter(function (l) { return !l.myStatus || l.myStatus === 'Ditolak'; }).filter(function (l) { return !l.lewat; }).length;
    var openT = d.tournaments.filter(function (t) { return t.bolehDaftar && !t.myStatus; }).length;
    var hadirKini = d.kehadiran.sesi.filter(function (x) { return x.terbuka && !x.Status; }).length;
    var tabs = [['utama', 'Utama', 'home'], ['latihan', 'Latihan', 'target', pendingL + hadirKini], ['pertandingan', 'Pertandingan', 'trophy', openT], ['pasukan', 'Pasukan', 'users'], ['scrim', 'Scrim', 'sword'], ['ranking', 'Ranking', 'chart'], ['galeri', 'Galeri', 'image'], ['kage', 'KAGE', 'flag']];
    root.innerHTML = '<div class="wrap">' + navHtml(tabs) + '<main class="app" id="view"></main></div>' +
      '<button class="fab" type="button" data-fb title="Cadangan atau laporkan masalah portal">' + ic('chat') + '<span>Maklum balas</span></button>';
    bindNav(renderStudent);
    root.querySelector('[data-fb]').onclick = feedbackModal;
    var view = document.getElementById('view');
    view.innerHTML = ({ utama: sUtama, latihan: sLatihan, pertandingan: sPertandingan, pasukan: sPasukan, scrim: sScrim, ranking: sRanking, galeri: sGaleri, kage: sKage }[ST.tab])();
    bindStudent(view);
    hydrate(view);
  }

  function eligibilityBanner(el) {
    if (el.eligible) return '<div class="banner ok"><span class="ico">' + ic('shield') + '</span><div><h4>Layak bertanding</h4><div class="small muted">Tiada sekatan aktif. Teruskan jaga akademik, disiplin dan latihan.</div></div></div>';
    return '<div class="banner bad"><span class="ico">' + ic('lock') + '</span><div><h4>Sekatan pertandingan</h4><ul style="margin:6px 0 0;padding-left:18px">' +
      el.reasons.map(function (r) { return '<li><b>' + esc(r.kategori) + '</b> — ' + esc(r.sebab) + (r.hingga ? ' <span class="muted">(hingga ' + esc(fmtD(r.hingga)) + ')</span>' : ''); }).join('') +
      '</ul><div class="small muted" style="margin-top:6px">Anda masih boleh berlatih dan kumpul XP. Selesaikan perkara di atas untuk kembali layak.</div></div></div>';
  }

  function badgeGrid(have) {
    var ids = have.map(function (b) { return b.id; });
    return '<div class="badges">' + BADGES.map(function (b) {
      var on = ids.indexOf(b.id) >= 0;
      return '<div class="badge' + (on ? '' : ' locked') + '"><div class="hx hex">' + ic(on ? b.i : 'lock') + '</div><b>' + esc(b.n) + '</b><span>' + esc(b.d) + '</span></div>';
    }).join('') + '</div>';
  }

  function feeBanner(y) {
    if (!y) return '';
    var baki = Math.max(0, y.jumlah - y.dibayar);
    if (!baki) return '<div class="banner ok" style="margin-top:12px;padding:10px 16px"><span class="ico">' + ic('check') + '</span><div class="small" style="padding-top:4px"><b>Yuran ' + esc(y.tahun) + ' selesai</b> (RM' + esc(y.dibayar.toFixed(2)) + '). Terima kasih.</div></div>';
    return '<div class="banner bad" style="margin-top:12px;padding:10px 16px;background:#fff7ec;border-color:#fbcf98"><span class="ico" style="color:var(--ort)">' + ic('alert') + '</span><div class="small" style="padding-top:4px"><b>Yuran kelab ' + esc(y.tahun) + ': baki RM' + esc(baki.toFixed(2)) + '</b> daripada RM' + esc(y.jumlah.toFixed(2)) + '. Jelaskan kepada guru penasihat atau bendahari.</div></div>';
  }

  function penaltyBanner(list) {
    if (!list || !list.length) return '';
    return '<div class="banner bad" style="margin-top:12px"><span class="ico">' + ic('alert') + '</span><div><h4>Penalti akademik</h4><ul style="margin:6px 0 0;padding-left:18px">' +
      list.map(function (p) {
        return '<li><b>' + esc(p.label) + '</b>: ' + (p.subjek.length ? esc(p.subjek.join(', ')) + ' bawah markah standard' : '') +
          (p.purataBawah ? (p.subjek.length ? '; ' : '') + 'purata ' + esc(p.purata) + ' bawah standard' : '') + ' <b style="color:var(--red)">(−' + esc(p.xp) + ' XP)</b></li>';
      }).join('') + '</ul><div class="small muted" style="margin-top:6px">XP yang berkurang menyukarkan kelayakan ke pertandingan besar. Tingkatkan pencapaian dalam peperiksaan seterusnya.</div></div></div>';
  }

  function disiplinBanner(x) {
    if (!x || !x.rekod || !x.rekod.length) return '';
    var lebih = x.carut > x.had, pct = Math.min(100, Math.round(x.carut / Math.max(1, x.had) * 100));
    return '<div class="banner ' + (lebih ? 'bad' : 'warn') + '" style="margin-top:12px"><span class="ico">' + ic('alert') + '</span><div style="flex:1"><h4>Rekod disiplin: mencarut ' + esc(x.carut) + '/' + esc(x.had) + ' tahun ini</h4>' +
      '<div class="xpbar" style="background:rgba(0,0,0,.08)"><i style="width:' + pct + '%;background:' + (lebih ? 'var(--red)' : 'var(--or)') + ';box-shadow:none"></i></div>' +
      '<div class="small" style="margin-top:6px">Setiap rekod tolak XP (jumlah ditolak: <b>−' + esc(x.xp) + ' XP</b>). ' + (lebih ? '<b>Melebihi had: anda disekat daripada pertandingan walaupun XP tinggi.</b>' : 'Lebih daripada ' + esc(x.had) + ' kali dalam setahun = disekat daripada pertandingan.') + ' Jaga adab ketika bermain.</div>' +
      '<details style="margin-top:6px"><summary class="small" style="cursor:pointer">Lihat rekod</summary><ul class="small" style="margin:6px 0 0;padding-left:18px">' + x.rekod.map(function (r) {
        return '<li>' + esc(fmtD(r.Tarikh)) + ' · ' + esc(r.Kategori) + (r.Catatan ? ' · ' + esc(r.Catatan) : '') + ' <b style="color:var(--red)">−' + esc(r.XP) + ' XP</b></li>';
      }).join('') + '</ul></details></div></div>';
  }

  /* ---------- Maklum balas pelajar ---------- */
  var FB_ST = { 'Baru': '', 'Dalam tindakan': 'or', 'Selesai': 'green', 'Ditolak': 'red' };
  function fbChip(st) { return '<span class="chip ' + (FB_ST[st] || '') + '">' + esc(st) + '</span>'; }
  async function feedbackModal() {
    var m = modal('Maklum balas portal', '<p class="small muted" style="margin-top:-4px">Ada cadangan penambahbaikan atau jumpa masalah dalam portal KAGE? Beritahu guru penasihat di sini. Hanya admin yang nampak mesej anda.</p>' +
      '<div class="form-grid"><label class="f">Jenis<select data-j><option>Cadangan</option><option>Masalah / bug</option><option>Lain-lain</option></select></label>' +
      '<label class="f">Tajuk<input data-t maxlength="100" placeholder="cth: Butang upload SS tak jalan"></label>' +
      '<label class="f full">Mesej<textarea data-m maxlength="1500" rows="5" placeholder="Terangkan apa yang berlaku atau apa cadangan anda. Untuk masalah: tab mana, apa anda tekan, apa keluar."></textarea></label></div>' +
      '<div class="err" data-err></div><button class="btn block" data-send>Hantar</button>' +
      '<div class="sec-title"><h2 style="font-size:24px">Maklum balas saya</h2></div><div data-mine>' + spinner() + '</div>');
    async function loadMine() {
      var box = m.body.querySelector('[data-mine]');
      try {
        var list = await A.call('MY_FEEDBACK');
        box.innerHTML = list.length ? list.map(function (f) {
          return '<div class="card" style="margin-bottom:10px;padding:12px 14px"><div class="row between"><b>' + esc(f.Tajuk) + '</b>' + fbChip(f.Status) + '</div>' +
            '<div class="small muted">' + esc(f.Jenis) + ' · ' + esc(fmtD(String(f.Tarikh).slice(0, 10))) + '</div><p class="small" style="margin:6px 0 0;white-space:pre-wrap">' + esc(f.Mesej) + '</p>' +
            (f.Balasan ? '<div class="banner" style="margin-top:8px;padding:8px 10px"><div><h4 style="font-size:13px;margin:0 0 2px">Balasan guru</h4><div class="small" style="white-space:pre-wrap">' + esc(f.Balasan) + '</div></div></div>' : '') + '</div>';
        }).join('') : '<div class="small muted">Belum ada maklum balas.</div>';
      } catch (e) { box.innerHTML = '<div class="small muted">' + esc(e.message) + '</div>'; }
    }
    loadMine();
    m.body.querySelector('[data-send]').onclick = async function () {
      var err = m.body.querySelector('[data-err]'); err.textContent = '';
      var t = m.body.querySelector('[data-t]').value.trim(), msg = m.body.querySelector('[data-m]').value.trim();
      if (!t || !msg) { err.textContent = 'Isi tajuk dan mesej.'; return; }
      try {
        await busy(this, function () { return A.call('SEND_FEEDBACK', { jenis: m.body.querySelector('[data-j]').value, tajuk: t, mesej: msg }); });
        m.body.querySelector('[data-t]').value = ''; m.body.querySelector('[data-m]').value = '';
        toast('Terima kasih. Maklum balas dihantar kepada guru penasihat.'); loadMine();
      } catch (e) { err.textContent = e.message; }
    };
  }

  function sUtama() {
    var d = ST.d, s = d.stats, lv = s.level, me = d.me;
    var pct = lv.nextMin ? Math.max(0, Math.min(1, (s.xp - lv.min) / (lv.nextMin - lv.min))) : 1;
    var C = 2 * Math.PI * 54;
    var initials = String(me.IGN || me.NamaPenuh || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
    var next = d.tournaments.filter(function (t) { return t.Status !== 'Selesai'; })[0];
    var todo = d.latihan.filter(function (l) { return (!l.myStatus || l.myStatus === 'Ditolak') && !l.lewat; });
    var firstName = String(me.NamaPenuh || '').split(' ')[0];
    var myCard = d.kad && d.kadSaya !== undefined ? d.kad[d.kadSaya] : null;
    return '' +
      (myCard ? '<div class="me-row">' + pcard(myCard, 210, '<div class="pc-hint">Tekan kad untuk flip</div>') : '') +
      '<div class="card player glow">' + gwm(me.Divisyen, 'wm-hero') +
      avatar(me.Divisyen, me.IGN || initials, me.foto, 104) +
      '<div><div class="small muted">Assalamualaikum, ' + esc(firstName.charAt(0) + firstName.slice(1).toLowerCase()) + '</div>' +
      '<div class="row" style="flex-wrap:nowrap;gap:10px"><div class="ign">' + esc(me.IGN || me.StudentID) + '</div><button class="btn dark xs" data-ign title="Kemas kini IGN & rank" style="--c:rgba(255,255,255,.14)">' + ic('edit') + ' Profil</button><button class="btn dark xs" data-myprof title="Maklumat peribadi (dikunci)" style="--c:rgba(255,255,255,.14)">' + ic('lock') + '</button></div>' +
      '<div class="row" style="margin-top:8px"><span class="chip or">' + esc(gameName(me.Divisyen)) + '</span><span class="chip">' + esc(me.Role || 'Role belum ditetapkan') + '</span><span class="chip gold">' + esc(me.RankTertinggi || '—') + '</span></div>' +
      '<div class="xpbar"><i style="width:' + (pct * 100).toFixed(1) + '%"></i></div>' +
      '<div class="small muted" style="margin-top:6px">' + (lv.next ? '<b style="color:var(--text)">' + (lv.nextMin - s.xp) + ' XP</b> lagi untuk naik ke <b style="color:var(--or)">' + esc(lv.next) + '</b>' : 'Tahap tertinggi dicapai. Anda bayang paling gelap di KAGE.') + '</div></div>' +
      '<div class="lvl-ring"><svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="54" stroke="rgba(255,255,255,.12)" stroke-width="10" fill="none"/><circle cx="64" cy="64" r="54" stroke="url(#gx)" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct)).toFixed(1) + '"/><defs><linearGradient id="gx"><stop offset="0" stop-color="#f9941e"/><stop offset="1" stop-color="#ffd08a"/></linearGradient></defs></svg>' +
      '<div class="in"><div><b>' + s.xp + '</b><span>XP · ' + esc(lv.name) + '</span></div></div></div>' +
      '</div>' + (myCard ? '</div>' : '') +

      '<div class="grid g4" style="margin-top:16px">' +
      tile('chart', '#' + (s.rank || '-'), 'Ranking keseluruhan', 'daripada ' + s.total + ' ahli · #' + (s.divRank || '-') + ' dalam ' + gameName(me.Divisyen)) +
      tile('flame', s.streak, 'Streak minggu', s.streak ? 'Jangan putus minggu ni' : 'Hantar latihan untuk mula streak') +
      tile('cal', d.kehadiran.peratus === null ? '-' : d.kehadiran.peratus + '%', 'Kehadiran latihan', d.kehadiran.hadir + '/' + d.kehadiran.jumlah + ' sesi · ' + s.ssLulus + ' SS lulus') +
      tile('trophy', s.tourSelesai, 'Pertandingan', s.podium + ' kali podium') +
      '</div>' +

      (myTeamToday(true) ? '<div style="margin-top:16px">' + myTeamToday(true) + '</div>' : '') +
      '<div style="margin-top:16px">' + eligibilityBanner(d.eligibility) + '</div>' + penaltyBanner(s.penalti) + disiplinBanner(d.disiplin) + feeBanner(d.yuran) +

      '<div class="grid g2" style="margin-top:16px">' +
      '<div>' + '<div class="sec-title" style="margin-top:6px"><h2>Pertandingan seterusnya</h2></div>' + (next ? tourCard(next) : '<div class="empty">Belum ada pertandingan dibuka untuk divisyen anda. Pantau hebahan.</div>') + '</div>' +
      '<div>' + '<div class="sec-title" style="margin-top:6px"><h2>Misi minggu ini</h2><button class="btn ghost xs" data-goto="latihan">Semua latihan</button></div>' +
      (todo.length ? todo.slice(0, 3).map(function (l) {
        return '<div class="card" style="margin-bottom:10px"><div class="row between"><b>' + esc(l.Tajuk) + '</b><span class="chip or">+' + esc(l.XP) + ' XP</span></div><div class="small muted">' + esc(l.Minggu) + ' · hantar sebelum ' + esc(fmtD(l.TarikhAkhir)) + '</div></div>';
      }).join('') : '<div class="empty">Semua misi selesai. Mantap.</div>') + '</div>' +
      '</div>' +

      '<div class="sec-title"><h2>Lencana <small>' + s.badges.length + '/' + BADGES.length + ' dibuka</small></h2></div>' + badgeGrid(s.badges);
  }

  function tile(icon, v, k, sub) {
    return '<div class="card tile"><span class="ico">' + ic(icon) + '</span><div class="v">' + esc(v) + '</div><div class="k">' + esc(k) + '</div><div class="small muted">' + esc(sub) + '</div></div>';
  }

  function tourCard(t) {
    var el = ST.d.eligibility;
    var act;
    if (t.myStatus === 'Minat') act = (t.myKebenaran === 'Ya' ? '<span class="chip or">Menunggu kelulusan</span>' : '<span class="chip or" title="Minta ibu bapa isi borang kebenaran untuk pertandingan ini dan serahkan kepada guru">Perlu borang kebenaran ibu bapa</span>') + '<button class="btn dark xs" data-cancel="' + esc(t.TournID) + '">Batal</button>';
    else if (t.myStatus === 'Diluluskan') act = '<span class="chip green">' + ic('check') + ' Anda dalam senarai pasukan</span>';
    else if (t.myStatus === 'Ditolak') act = '<span class="chip red">Tak terpilih kali ini</span>';
    else if (t.myStatus === 'Selesai') act = '<span class="chip green">Selesai</span>';
    else if (!t.bolehDaftar) act = '<button class="btn sm" disabled>' + ic('lock') + ' Pendaftaran ditutup</button>';
    else if (!el.eligible) act = '<button class="btn sm" disabled title="Anda disekat">' + ic('lock') + ' Disekat</button>';
    else if (!t.cukupXP) act = '<button class="btn sm" disabled title="XP tidak cukup">' + ic('lock') + ' Perlu ' + esc(t.MinXP) + ' XP</button>';
    else act = '<button class="btn sm" data-join="' + esc(t.TournID) + '">' + ic('sword') + ' Saya nak join</button>';
    var link = safeUrl(t.Pautan);
    return '<div class="card tcard ' + esc(String(t.Jenis || '').split(' ')[0]) + '">' + gwm(t.Divisyen, 'wm-side') +
      '<div class="row between">' + jenisChip(t.Jenis) + '<span class="chip">' + esc(gameName(t.Divisyen)) + '</span></div>' +
      '<h3>' + esc(t.Nama) + '</h3>' +
      (t.TarikhMula ? '<div class="countdown" data-cd="' + esc(t.TarikhMula) + '">' + countdownInner(t.TarikhMula) + '</div>' : '') +
      '<dl class="kv">' +
      (t.TarikhMula ? '<dt>Tarikh</dt><dd>' + esc(fmtD(t.TarikhMula)) + '</dd>' : '') +
      (t.TarikhTutup ? '<dt>Tutup daftar</dt><dd>' + esc(fmtD(t.TarikhTutup)) + '</dd>' : '') +
      (t.Lokasi ? '<dt>Lokasi</dt><dd>' + esc(t.Lokasi) + '</dd>' : '') +
      (t.Yuran ? '<dt>Yuran</dt><dd>' + esc(t.Yuran) + '</dd>' : '') +
      (t.Hadiah ? '<dt>Hadiah</dt><dd>' + esc(t.Hadiah) + '</dd>' : '') +
      (t.SlotMaks ? '<dt>Slot</dt><dd>' + esc(t.SlotMaks) + ' pemain</dd>' : '') +
      (Number(t.MinXP) > 0 ? '<dt>Syarat XP</dt><dd>Minimum ' + esc(t.MinXP) + ' XP (anda: ' + esc(ST.d.stats.xp) + ')</dd>' : '') +
      '</dl>' +
      (t.Keterangan ? '<p class="small muted" style="margin:0">' + esc(t.Keterangan) + '</p>' : '') +
      (link ? '<a class="small" href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">Poster / peraturan penuh ↗</a>' : '') +
      '<div class="row between" style="margin-top:auto"><span class="small muted">' + ic('users') + ' ' + esc(t.minat) + ' ahli dah daftar</span><div class="row">' + act + '</div></div>' +
      '</div>';
  }

  function sKehadiran() {
    var k = ST.d.kehadiran;
    var open = k.sesi.filter(function (x) { return x.terbuka && !x.Status; });
    var ij = k.ikutJenis || {};
    function jx(j, icn, lab, sub) { var o = ij[j] || { hadir: 0, jumlah: 0 }; return tile(icn, o.hadir + '/' + o.jumlah, lab, sub); }
    var jad = ST.d.jadual || [];
    var jadHtml = jad.length ? '<div class="card" style="margin-bottom:16px"><h3>' + ic('clock') + ' Jadual latihan mingguan</h3><div class="row" style="gap:8px;flex-wrap:wrap">' + jad.map(function (j) {
      return '<div class="chip" style="padding:6px 12px;font-size:13px"><b>' + esc(j.Hari) + '</b>&nbsp;' + esc(j.Mula) + '–' + esc(j.Tamat) + ' · ' + esc(j.Tajuk) + '</div>';
    }).join('') + '</div></div>' : '';
    return '<div class="sec-title" style="margin-top:0"><h2>Kehadiran <small>' + (k.peratus === null ? 'Belum ada rekod' : 'Latihan game ' + k.peratus + '% · ' + k.hadir + '/' + k.jumlah + ' sesi') + '</small></h2></div>' +
      '<div class="grid g3" style="margin-bottom:16px">' + jx('Latihan game', 'target', 'Latihan game', 'Dikira dalam skor prestasi') + jx('Latihan fizikal', 'flame', 'Latihan fizikal', 'Bonus XP') + jx('Mesyuarat', 'users', 'Mesyuarat kelab', 'Bonus XP') + '</div>' + (myTeamToday(false) ? '<div style="margin-bottom:16px">' + myTeamToday(false) + '</div>' : '') + jadHtml +
      '<div class="grid g2">' +
      '<div class="card' + (open.length ? ' glow' : '') + '"><h3>Daftar hadir</h3>' +
      (open.length ? '<p class="small" style="margin-top:0">Sesi dibuka sekarang: <b>' + esc(open[0].Tajuk) + '</b>. Imbas QR di skrin guna kamera telefon, atau taip kod 6 huruf di bawah.</p>' : '<p class="small muted" style="margin-top:0">Tiada sesi dibuka sekarang. Bila latihan bermula, imbas QR di skrin jurulatih.</p>') +
      '<div class="row" style="flex-wrap:nowrap"><input class="inp" data-kod maxlength="6" placeholder="KOD" autocapitalize="characters" style="margin:0;font-family:var(--font-d);font-size:26px;letter-spacing:.2em;text-transform:uppercase;text-align:center"' + (open.length ? '' : ' disabled') + '>' +
      '<button class="btn" data-checkin="' + esc(open[0] ? open[0].SesiID : '') + '"' + (open.length ? '' : ' disabled') + '>' + ic('check') + ' Hadir</button></div>' +
      '<p class="small muted" style="margin:8px 0 0">Daftar sebelum waktu lewat untuk XP penuh. Lewat = XP dikurangkan.</p></div>' +
      '<div class="card"><h3>Rekod terkini</h3>' + (k.sesi.length ? k.sesi.map(function (x) {
        return '<div class="member"><div><b>' + esc(x.Tajuk) + '</b> ' + jenisSesi(x.Jenis) + '<div class="small muted">' + esc(fmtD(x.Tarikh)) + (x.Mula ? ' · ' + esc(x.Mula) + (x.Tamat ? '–' + esc(x.Tamat) : '') : '') + ' · ' + esc(x.XP) + ' XP</div></div>' +
          (x.terbuka && !x.Status ? '<span class="chip or">Dibuka</span>' : hadirChip(x.Status || (x.terbuka ? '' : 'Tidak Hadir'))) + '</div>';
      }).join('') : '<div class="empty">Belum ada sesi.</div>') + '</div></div>' +
      (function () {
        var today = k.sesi.filter(function (x) { return x.susunan && x.susunan.pasukan && x.susunan.pasukan.length; })[0];
        if (!today) return '';
        return '<div class="sec-title" id="pasukan-hari-ini" style="scroll-margin-top:90px"><h2>Semua pasukan latihan hari ini <small>' + esc(today.Tajuk) + ' · disusun ikut role ahli yang hadir</small></h2></div>' + teamCards(today.susunan, false);
      })();
  }

  function sLatihan() {
    var d = ST.d;
    if (!d.latihan.length) return sKehadiran() + '<div class="empty" style="margin-top:16px">Belum ada latihan diberi. Nanti pengurus akan set latihan mingguan di sini.</div>';
    return sKehadiran() + '<div class="sec-title"><h2>Latihan mingguan <small>Hantar SS keputusan game. Lulus semakan = XP.</small></h2></div>' +
      '<div class="grid g2">' + d.latihan.map(function (l) {
        var st = l.myStatus;
        var chip = st === 'Lulus' ? '<span class="chip green">' + ic('check') + ' Lulus +' + esc(l.XP) + ' XP</span>' :
          st === 'Menunggu' ? '<span class="chip or">Menunggu semakan</span>' :
            st === 'Ditolak' ? '<span class="chip red">Ditolak, hantar semula</span>' :
              l.lewat ? '<span class="chip red">Tamat tempoh</span>' : '<span class="chip or">+' + esc(l.XP) + ' XP</span>';
        var canSubmit = st !== 'Lulus';
        return '<div class="card lcard"><div class="top"><div><div class="small muted">' + esc(l.Minggu) + ' · ' + esc(gameName(l.Divisyen)) + '</div><h3>' + esc(l.Tajuk) + '</h3></div>' + chip + '</div>' +
          '<p style="margin:8px 0">' + esc(l.Arahan) + '</p>' +
          '<div class="small muted">' + ic('cal') + ' Hantar sebelum ' + esc(fmtD(l.TarikhAkhir)) + '</div>' +
          (l.komen ? '<div class="small note"><b>Komen jurulatih:</b> ' + esc(l.komen) + '</div>' : '') +
          (canSubmit ? '<div class="up" data-lid="' + esc(l.LatihanID) + '" style="margin-top:12px">' +
            '<label class="drop">' + ic('upload') + ' <span data-ph>' + (st === 'Menunggu' ? 'Tukar screenshot' : 'Pilih screenshot keputusan') + '</span><input type="file" accept="image/*" hidden></label>' +
            '<input class="inp" data-note placeholder="Catatan ringkas (pilihan): cth K/D/A, hero" maxlength="300" style="margin-top:8px">' +
            '<button class="btn sm block" data-submit style="margin-top:8px" disabled>' + ic('upload') + ' Hantar SS</button></div>' : '') +
          '</div>';
      }).join('') + '</div>' +
      '<p class="small muted" style="margin-top:14px">Screenshot disimpan dalam Google Drive kelab (persendirian), hanya guru & pengurus boleh lihat.</p>';
  }

  var MEDAL = { 'Juara': ['', '1'], 'Naib Johan': ['silver', '2'], 'Tempat Ketiga': ['bronze', '3'], 'Tempat Keempat': ['plain', '4'], 'Top 8': ['plain', '8'] };
  function sPertandingan() {
    var d = ST.d;
    return eligibilityBanner(d.eligibility) + sLineup() +
      '<div class="sec-title"><h2>Hebahan pertandingan</h2></div>' +
      (d.tournaments.length ? '<div class="grid g2">' + d.tournaments.map(tourCard).join('') + '</div>' : '<div class="empty">Tiada pertandingan dibuka buat masa ini.</div>') +
      '<div class="sec-title"><h2>Rekod saya <small>' + d.history.length + ' penyertaan</small></h2></div>' +
      (d.history.length ? '<div class="stack">' + d.history.map(function (h) {
        var md = MEDAL[h.Kedudukan];
        return '<div class="card ach"><div class="medal ' + (md ? md[0] : 'plain') + '" style="width:58px;height:58px;font-size:28px">' + (md ? md[1] : ic('flag')) + '</div>' +
          '<div style="flex:1"><b>' + esc(h.Nama) + '</b><div class="small muted">' + esc(fmtD(h.TarikhMula)) + ' · ' + esc(h.Jenis) + (h.Pasukan ? ' · ' + esc(h.Pasukan) : '') + '</div></div>' +
          '<div style="text-align:right">' + (h.Kedudukan ? '<b style="color:var(--ort)">' + esc(h.Kedudukan) + '</b>' : statusChip(h.Status)) + (h.Skor ? '<div class="small muted">' + esc(h.Skor) + '</div>' : '') +
          (h.kodSijil ? '<button class="btn xs" data-sijil="' + esc(h.kodSijil) + '" style="margin-top:6px">' + ic('down') + ' Sijil</button>' : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="empty">Belum ada rekod. Pertandingan pertama anda sedang menunggu.</div>');
  }

  var KAP = '<span class="chip gold" title="Kapten" style="padding:1px 7px;font-size:11px">KAPTEN</span>';

  /* Lineup pasukan pertandingan: kapten susun, ahli pasukan nampak */
  function sLineup() {
    var L = ST.d.lineup || [];
    if (!L.length) return '';
    var KEP = { Menang: 'green', Kalah: 'red', Seri: 'cyan' };
    function names(arr) { return arr.length ? arr.map(function (a) { return '<span class="chip' + (a.saya ? ' or' : '') + '" style="margin:2px 4px 0 0">' + esc(a.IGN) + '</span>'; }).join('') : '<span class="small muted">—</span>'; }
    return '<div class="sec-title"><h2>Lineup pasukan <small>Kapten susun pemain utama &amp; simpanan setiap perlawanan</small></h2></div>' + L.map(function (x, i) {
      return '<div class="card' + (x.amKapten ? ' glow' : '') + '" style="margin-bottom:14px"><div class="row between"><div><h3 style="margin:0">' + esc(x.Nama) + (x.Pasukan ? ' <small class="muted">' + esc(x.Pasukan) + '</small>' : '') + '</h3>' +
        '<div class="small muted">' + esc(fmtD(x.TarikhMula)) + ' · Kapten: ' + (x.kapten ? '<b>' + esc(x.kapten) + '</b>' : 'belum dilantik') + ' · ' + x.ahli.length + ' pemain · ' + x.saiz + ' utama</div></div>' +
        (x.bolehUbah ? '<button class="btn sm" data-lu-add="' + i + '">' + ic('plus') + ' Perlawanan</button>' : '') + '</div>' +
        (x.amKapten && x.Status !== 'Selesai' ? '<p class="small" style="margin:8px 0 0">Anda kapten pasukan ini. Tambah satu rekod untuk setiap perlawanan: siapa main, siapa simpanan, dan pertukaran yang dibuat.</p>' : '') +
        (x.perlawanan.length ? x.perlawanan.map(function (m, j) {
          return '<div class="member" style="align-items:flex-start;margin-top:8px"><div style="flex:1"><b>' + esc(m.Perlawanan) + '</b>' + (m.Lawan ? ' <span class="muted">vs ' + esc(m.Lawan) + '</span>' : '') + (m.Keputusan ? ' <span class="chip ' + KEP[m.Keputusan] + '" style="font-size:10px;padding:1px 7px">' + esc(m.Keputusan) + '</span>' : '') +
            '<div class="small muted" style="margin-top:4px">Utama</div>' + names(m.Utama) + (m.Simpanan.length ? '<div class="small muted" style="margin-top:4px">Simpanan</div>' + names(m.Simpanan) : '') +
            (m.Tukar ? '<div class="small" style="margin-top:4px"><b>Pertukaran:</b> ' + esc(m.Tukar) + '</div>' : '') + (m.Catatan ? '<div class="small muted" style="margin-top:2px">' + esc(m.Catatan) + '</div>' : '') + '</div>' +
            (x.bolehUbah ? '<span class="row" style="gap:6px;flex-shrink:0"><button class="btn dark xs" data-lu-ed="' + i + '.' + j + '">' + ic('edit') + '</button><button class="btn dark xs" data-lu-del="' + esc(m.LUID) + '">' + ic('trash') + '</button></span>' : '') + '</div>';
        }).join('') : '<div class="small muted" style="margin-top:8px">' + (x.amKapten ? 'Belum ada lineup. Klik <b>Perlawanan</b> untuk susun.' : 'Kapten belum susun lineup.') + '</div>') + '</div>';
    }).join('');
  }

  function lineupForm(x, m) {
    var opts = x.ahli.map(function (a) { return [a.k, a.IGN + (a.Role ? ' · ' + a.Role : '') + (a.kapten ? ' · kapten' : '')]; });
    function keys(arr) { var mp = {}; x.ahli.forEach(function (a) { mp[a.IGN] = a.k; }); return arr.map(function (a) { return a.k || mp[a.IGN]; }).join(','); }
    openForm({
      title: (m ? 'Edit lineup · ' : 'Lineup baharu · ') + x.Nama, wide: true,
      data: m ? { Perlawanan: m.Perlawanan, Lawan: m.Lawan, Utama: keys(m.Utama), Simpanan: keys(m.Simpanan), Tukar: m.Tukar, Keputusan: m.Keputusan, Catatan: m.Catatan } : { Perlawanan: 'Perlawanan ' + (x.perlawanan.length + 1) },
      fields: [
        { k: 'Perlawanan', l: 'Perlawanan / pusingan', req: 1, ph: 'cth: Kumpulan B game 1, Suku akhir' }, { k: 'Lawan', l: 'Lawan', ph: 'cth: SMK Taman Melati' },
        { k: 'Utama', l: 'Pemain utama (maksimum ' + x.saiz + ')', t: 'checks', full: 1, o: opts },
        { k: 'Simpanan', l: 'Simpanan', t: 'checks', full: 1, o: opts },
        { k: 'Tukar', l: 'Pertukaran pemain (pilihan)', t: 'textarea', full: 1, ph: 'cth: Game 2: ZhrXP masuk ganti Dnsh' },
        { k: 'Keputusan', l: 'Keputusan', t: 'select', o: [['', '— belum —'], 'Menang', 'Kalah', 'Seri'] }, { k: 'Catatan', l: 'Catatan (pilihan)' }
      ],
      onSave: async function (v) { await A.call('SAVE_LINEUP', { data: Object.assign({ TournID: x.TournID, Pasukan: x.Pasukan, LUID: m ? m.LUID : '' }, v) }); toast('Lineup disimpan'); loadStudent(true); }
    });
  }
  function ligaTable(liga, div, myTeam) {
    if (!liga || !liga.length) return '<div class="empty">Kumpulan untuk divisyen ini belum disediakan.</div>';
    var pubg = div === 'PUBG';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Kumpulan</th><th>Main</th>' + (pubg ? '<th>Chicken</th><th>Kill</th>' : '<th>M</th><th>S</th><th>K</th><th>Beza</th>') + '<th>Mata</th></tr></thead><tbody>' + liga.map(function (r, i) {
      return '<tr class="' + (r.TeamID === myTeam ? 'me' : '') + '"><td><b>' + (i + 1) + '</b></td><td><b>' + esc(r.NamaPasukan) + '</b></td><td>' + esc(r.main) + '</td>' +
        (pubg ? '<td>' + esc(r.chicken) + '</td><td>' + esc(r.kill) + '</td>' : '<td>' + esc(r.menang) + '</td><td>' + esc(r.seri) + '</td><td>' + esc(r.kalah) + '</td><td>' + (r.beza > 0 ? '+' : '') + esc(r.beza) + '</td>') +
        '<td><b style="color:var(--ort)">' + esc(r.mata) + '</b></td></tr>';
    }).join('') + '</tbody></table></div><p class="small muted">' + (pubg ? 'Mata: kedudukan (#1 = 10, #2 = 6, #3 = 5, #4 = 4, #5 = 3, #6 = 2, #7–8 = 1) + 1 mata setiap kill.' : 'Menang 3 mata, seri 1, kalah 0. Mata sama: ikut beza ' + (div === 'EFOOTBALL' ? 'gol' : 'skor') + '.') + ' Dikira daripada scrim latihan mingguan berjenis Liga dalaman.</p>';
  }

  function sPasukan() {
    var d = ST.d, div = d.me.Divisyen, L = sl(div);
    var utama = d.teams.filter(function (t) { return t.Jenis === 'Skuad Utama'; })[0];
    var groups = d.teams.filter(function (t) { return t.Jenis === 'Kumpulan'; });
    var lain = d.teams.filter(function (t) { return t.Jenis !== 'Kumpulan' && t.Jenis !== 'Skuad Utama'; });
    var mine = groups.filter(function (t) { return t.ahli.some(function (a) { return a.me; }); })[0];
    var race = d.perlumbaan || [], myPos = -1;
    race.forEach(function (r, i) { if (r.me) myPos = i; });
    var meR = race[myPos] || { skor: 0 };
    var inUtama = !!(utama && utama.ahli.some(function (a) { return a.me; }));
    var cap = (groups[0] || utama || {}).saiz || '';
    if (!groups.length && !utama && !lain.length) return '<div class="empty">Kumpulan untuk divisyen ' + esc(gameName(div)) + ' belum dibentuk. Pengurus akan sediakan tidak lama lagi.</div>';

    var h = '<div class="grid g3">' +
      tile('users', mine ? mine.NamaPasukan.replace(/^KAGE /, '') : '—', 'Kumpulan saya', mine ? (mine.ligaPos ? 'Kedudukan liga #' + mine.ligaPos + ' daripada ' + groups.length : 'Liga belum bermula') : 'Belum ada kumpulan. Kapten akan pilih pemain bebas.') +
      tile('star', inUtama ? 'YA' : (myPos >= 0 ? '#' + (myPos + 1) : '—'), 'Skuad Utama', inUtama ? 'Anda first choice untuk kejohanan besar' : 'Kedudukan anda dalam perlumbaan') +
      tile('target', meR.skor, 'Skor prestasi', 'Daripada 100. Naikkan untuk masuk Skuad Utama') + '</div>';

    // Skuad Utama
    h += '<div class="sec-title"><h2>Skuad Utama <small>' + (utama ? esc(utama.NamaPasukan) + ' · ' + utama.ahli.length + '/' + esc(utama.saiz) : 'belum dibentuk') + '</small></h2></div>';
    var K = d.kad || [];
    function kc(a, w, below) { return K[a.k] ? pcard(K[a.k], w, below) : ''; }
    h += utama && utama.ahli.length ? '<p class="small muted" style="margin-top:-6px">Dipilih pengurus daripada perlumbaan di bawah. Tekan kad untuk flip dan lihat data pemain.</p><div class="pcards">' + utama.ahli.map(function (a) { return kc(a, 172); }).join('') + '</div>'
      : '<div class="empty">Pengurus belum pilih Skuad Utama. Kumpul skor prestasi sekarang.</div>';

    // Perlumbaan
    var shown = race.slice(0, 15);
    if (myPos >= 15) shown.push(race[myPos]);
    h += '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>Perlumbaan Skuad Utama</h3><p class="small muted" style="margin-top:-6px">Skor prestasi 0–100: 30% ' + esc(L.metric) + ' scrim, 20% win rate scrim, 25% kehadiran latihan, 25% XP. Pengurus guna ranking ni untuk pilih ' + esc(cap) + ' pemain Skuad Utama. Pemain yang disekat tidak boleh dipilih.</p>' +
      (shown.length ? '<table class="lb"><tbody>' + shown.map(function (r) {
        var i = race.indexOf(r);
        return '<tr class="' + (r.me ? 'me' : '') + '"><td class="pos">' + (i + 1) + '</td><td><div class="row" style="flex-wrap:nowrap">' + avatar(r.Divisyen, r.IGN, r.foto, 34) + '<div><b>' + esc(r.IGN) + '</b> ' + (r.utama ? '<span class="chip or" style="font-size:10px">UTAMA</span>' : '') + (r.layak ? '' : '<span class="chip red" style="font-size:10px">Disekat</span>') +
          '<div class="small muted">' + esc(r.Role || '') + ' · ' + esc(L.metric) + ' ' + esc(r.kda) + ' · win ' + esc(r.winRate) + '% · hadir ' + esc(r.hadir) + '% · ' + esc(r.xp) + ' XP</div></div></div></td><td class="xp">' + esc(r.skor) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">Belum ada data.</div>') + '</div>' +
      '<div class="card"><h3>Liga dalaman</h3>' + ligaTable(d.liga, div, mine ? mine.TeamID : '') + '</div></div>';

    // Kumpulan
    var filled = groups.filter(function (t) { return t.ahli.length || t.sayaKapten; });
    h += '<div class="sec-title"><h2>Kumpulan ' + esc(gameName(div)) + ' <small>Maksimum ' + esc(cap) + ' ahli setiap kumpulan · kapten susun ahli</small></h2></div>';
    h += filled.length ? filled.map(function (t) {
      var mn = t.ahli.some(function (a) { return a.me; });
      return '<div class="grp-head"><h3>' + glogo(div, 'c') + ' ' + esc(t.NamaPasukan) + ' <small class="muted" style="font-size:14px">' + t.ahli.length + '/' + esc(t.saiz) + ' ahli' + (t.Catatan ? ' · ' + esc(t.Catatan) : '') + '</small></h3><span class="row" style="gap:6px">' + (t.ligaPos ? '<span class="chip">Liga #' + esc(t.ligaPos) + '</span>' : '') + (mn ? '<span class="chip or">Kumpulan anda</span>' : '') + '</span></div>' +
        '<div class="pcards">' + t.ahli.map(function (a) {
          return kc(a, 170, t.sayaKapten && a.sid && !a.me ? '<button class="btn dark xs" data-kremove="' + esc(a.sid) + '">' + ic('trash') + ' Keluarkan</button>' : '');
        }).join('') + '</div>';
    }).join('') : '<div class="empty">Belum ada ahli dalam mana-mana kumpulan.</div>';

    // Panel kapten
    if (d.amKapten) {
      var myT = groups.filter(function (t) { return t.sayaKapten; })[0];
      var full = myT.ahli.length >= myT.saiz;
      var bebas = d.pemainBebas || [];
      h += '<div class="card" style="margin-top:16px;border-color:var(--or)"><h3>' + ic('flag') + ' Panel kapten · ' + esc(myT.NamaPasukan) + '</h3>' +
        '<p class="small muted" style="margin-top:-6px">Anda yang susun ahli kumpulan sendiri, maksimum ' + esc(myT.saiz) + ' orang (termasuk seorang simpanan). Pilih pemain bebas di bawah, disusun ikut skor prestasi. Cuba lengkapkan semua role. Untuk tukar kapten, hubungi pengurus.</p>' +
        (full ? '<div class="note small">Kumpulan sudah penuh. Keluarkan seorang ahli dahulu untuk tambah pemain lain.</div>' : '') +
        (bebas.length ? '<div class="pcards">' + bebas.map(function (b) {
          return kc(b, 170, '<button class="btn xs" data-kadd="' + esc(b.sid) + '"' + (full ? ' disabled' : '') + '>' + ic('plus') + ' Ambil</button>');
        }).join('') + '</div>' : '<div class="empty">Tiada pemain bebas. Semua ahli divisyen sudah ada kumpulan.</div>') + '</div>';
    }

    if (lain.length) {
      h += '<div class="sec-title"><h2>Pasukan lain</h2></div><div class="grid g2">' + lain.map(function (t) {
        var mn = t.ahli.some(function (a) { return a.me; });
        return '<div class="card team' + (mn ? ' glow' : '') + '">' + gwm(div, 'wm-side') + '<div class="side">' + esc(t.Jenis || 'PASUKAN') + '</div><div class="body"><h3 style="margin:0">' + esc(t.NamaPasukan) + '</h3>' + (t.Catatan ? '<div class="small muted">' + esc(t.Catatan) + '</div>' : '') +
          t.ahli.map(function (a) { return '<div class="member' + (a.me ? ' me' : '') + '"><b>' + esc(a.IGN) + '</b><span class="chip">' + esc(a.Role || '—') + '</span></div>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  function sScrim() {
    var d = ST.d, sc = d.scrim, L = sl(d.me.Divisyen), me = sc.saya;
    return '<div class="sec-title" style="margin-top:0"><h2>Prestasi scrim saya</h2></div>' +
      (me ? '<div class="grid g4">' +
        tile('sword', me.main, 'Perlawanan', 'Scrim dalaman & luar') +
        tile('trophy', me.menang, L.win, me.winRate + '% daripada ' + me.main + ' perlawanan') +
        tile('target', me.kda, L.metric, L.metricSub + ' · ' + L.kn + ' ' + me.K + ' / ' + L.dn + ' ' + me.D + ' / ' + L.an + ' ' + me.A) +
        tile('star', me.mvp, 'MVP', me.heroUtama.length ? L.hero + ' utama: ' + me.heroUtama.join(', ') : '') + '</div>'
        : '<div class="empty">Anda belum direkod dalam mana-mana scrim. Sertai custom match & scrim untuk kumpul statistik (+2 XP main, +3 menang, +5 MVP).</div>') +
      '<div class="grid g2" style="margin-top:16px">' +
      '<div class="card"><h3>Scrim terkini ' + glogo(d.me.Divisyen, 'c lg') + '</h3>' + (sc.terkini.length ? sc.terkini.map(function (x) {
        var y = x.saya;
        return '<div class="member" style="align-items:flex-start"><div><b>' + scoreLine(x) + '</b>' +
          '<div class="small muted">' + esc(fmtD(x.Tarikh)) + ' · ' + esc(x.Jenis) + '</div>' +
          (y ? '<div class="small">' + (y.Hero ? esc(y.Hero) + ' · ' : '') + esc(y.K || 0) + '/' + esc(y.D || 0) + '/' + esc(y.A || 0) + (y.MVP === 'Ya' ? ' · <b style="color:var(--ort)">MVP</b>' : '') + '</div>' : '') + '</div>' +
          (y ? (x.Divisyen === 'PUBG' ? (y.menang ? '' : '<span class="chip">#' + esc(x.Kedudukan) + '</span>') : '<span class="chip ' + (y.menang ? 'green' : 'red') + '">' + (y.menang ? 'Menang' : 'Kalah') + '</span>') : '') + '</div>';
      }).join('') : '<div class="empty">Belum ada scrim direkod.</div>') + '</div>' +
      '<div class="card"><h3>Papan ' + esc(L.metric) + ' divisyen</h3><p class="small muted" style="margin-top:-6px">Minimum 3 perlawanan.</p>' + (sc.papan.length ? '<table class="lb"><tbody>' + sc.papan.map(function (r, i) {
        return '<tr class="' + (r.me ? 'me' : '') + '"><td class="pos">' + (i + 1) + '</td><td><b>' + esc(r.IGN) + '</b><div class="small muted">' + esc(r.main) + ' main · ' + esc(r.menang) + ' ' + esc(L.win.toLowerCase()) + (d.me.Divisyen === 'PUBG' ? ' · purata damage ' + esc(r.purataD) : '') + ' · ' + esc(r.mvp) + ' MVP</div></td><td class="xp">' + esc(r.kda) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">Belum cukup data.</div>') + '</div></div>' +
      '<div class="sec-title"><h2>Liga dalaman <small>Scrim latihan mingguan antara kumpulan</small></h2></div>' +
      ligaTable(d.liga, d.me.Divisyen, (d.teams.filter(function (t) { return t.Jenis === 'Kumpulan' && t.ahli.some(function (a) { return a.me; }); })[0] || {}).TeamID);
  }

  function sRanking() {
    var d = ST.d;
    var list = d.leaderboard.filter(function (r) { return ST.lbScope === 'semua' || r.Divisyen === d.me.Divisyen; });
    var top = list.slice(0, 3);
    function pod(r, i) {
      if (!r) return '<div class="p p' + (i + 1) + '"></div>';
      return '<div class="p p' + (i + 1) + '"><div class="blk"><div style="display:flex;justify-content:center;margin-bottom:6px">' + avatar(r.Divisyen, r.IGN, r.foto, i === 0 ? 70 : 56) + '</div><div class="pos">' + (i + 1) + '</div><div class="n">' + esc(r.IGN) + '</div><div class="small muted">' + esc(gameName(r.Divisyen)) + ' · ' + esc(r.level) + '</div><div style="font-family:var(--font-d);font-size:28px;color:var(--ort)">' + esc(r.xp) + ' XP</div></div></div>';
    }
    return '<div class="row between" style="margin-bottom:14px"><h2 style="font-size:40px">Papan ranking</h2><div class="row">' +
      '<button class="btn xs ' + (ST.lbScope === 'semua' ? '' : 'dark') + '" data-scope="semua">Semua</button>' +
      '<button class="btn xs ' + (ST.lbScope === 'div' ? '' : 'dark') + '" data-scope="div">' + esc(gameName(d.me.Divisyen)) + '</button></div></div>' +
      '<div class="podium">' + pod(top[1], 1) + pod(top[0], 0) + pod(top[2], 2) + '</div>' +
      '<div class="card" style="padding:4px 10px"><table class="lb"><tbody>' + list.map(function (r, i) {
        return '<tr class="' + (r.me ? 'me' : '') + '"><td class="pos">' + (i + 1) + '</td><td style="width:52px">' + avatar(r.Divisyen, r.IGN, r.foto, 42) + '</td><td><b>' + esc(r.IGN) + '</b>' + (r.me ? ' <span class="chip or">Anda</span>' : '') + '<div class="small muted">' + glogo(r.Divisyen, 'c') + ' · ' + esc(r.Role) + '</div></td><td class="small">' + (r.streak ? '<span style="color:var(--ort)">' + ic('flame') + ' ' + esc(r.streak) + '</span>' : '') + '</td><td><span class="chip">' + esc(r.level) + '</span></td><td class="xp">' + esc(r.xp) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>Cara kumpul XP</h3><dl class="kv">' +
      '<dt>Latihan lulus</dt><dd>+5 hingga +15 XP (ikut latihan)</dd>' + (d.xpLaporan ? '<dt>Menonjol masa latihan</dt><dd>+' + esc(d.xpLaporan.menonjol) + ' XP</dd><dt>MVP pasukan menang (latihan)</dt><dd>+' + esc(d.xpLaporan.mvp) + ' XP</dd>' : '') + '<dt>Sertai pertandingan</dt><dd>+20 XP</dd><dt>Juara</dt><dd>+100 XP</dd><dt>Naib johan</dt><dd>+75 XP</dd><dt>Tempat ketiga</dt><dd>+60 XP</dd><dt>Tempat keempat</dt><dd>+45 XP</dd><dt>Top 8</dt><dd>+30 XP</dd></dl></div>' +
      '<div class="card"><h3>Tahap ninja</h3>' + d.levels.map(function (l) {
        var on = d.stats.xp >= l.min;
        return '<div class="member"><b style="' + (on ? 'color:var(--ort)' : '') + '">' + esc(l.n) + '</b><span class="small muted">' + l.min + ' XP' + (on ? ' ' + ic('check') : '') + '</span></div>';
      }).join('') + '</div></div>';
  }

  function galleryGrid(list, admin) {
    if (!list.length) return '<div class="empty">Belum ada gambar.</div>';
    return '<div class="gal">' + list.map(function (g) {
      return '<figure class="gi" data-open="' + esc(g.MediaID) + '"><img data-thumb="' + esc(g.MediaID) + '" alt="' + esc(g.Tajuk) + '">' +
        '<figcaption><b>' + esc(g.Tajuk || g.Pertandingan || 'Gambar KAGE') + '</b>' + (g.Pertandingan ? '<span>' + esc(g.Pertandingan) + '</span>' : '') + '</figcaption>' +
        (admin ? '<div class="gi-act"><span class="chip ' + (g.Awam === 'Ya' ? 'green' : '') + '">' + (g.Awam === 'Ya' ? 'Awam' : 'Dalaman') + '</span>' +
          '<button class="btn dark xs" data-ged="' + esc(g.MediaID) + '" title="Edit">' + ic('edit') + '</button><button class="btn dark xs" data-gdel="' + esc(g.MediaID) + '" title="Padam">' + ic('trash') + '</button></div>' : '') +
        '</figure>';
    }).join('') + '</div>';
  }
  function sGaleri() {
    return '<div class="sec-title" style="margin-top:0"><h2>Galeri KAGE <small>' + ST.d.galeri.length + ' gambar</small></h2></div>' + galleryGrid(ST.d.galeri, false);
  }

  function sKage() {
    var org = ST.d.organisasi;
    var top = org.filter(function (o) { return Number(o.Susunan) <= 2; });
    var mid = org.filter(function (o) { return Number(o.Susunan) > 2 && Number(o.Susunan) <= 4; });
    var bot = org.filter(function (o) { return !(Number(o.Susunan) <= 4); });
    function node(o) { return '<div class="node"><b>' + esc(o.Jawatan) + '</b><span>' + esc(o.Nama) + '</span></div>'; }
    return '<div class="sec-title" style="margin-top:0"><h2>Organisasi KAGE</h2></div>' +
      (org.length ? '<div class="org">' + top.map(function (o) { return '<div class="lvl">' + node(o) + '</div>'; }).join('') +
        (mid.length ? '<div class="lvl">' + mid.map(node).join('') + '</div>' : '') +
        (bot.length ? '<div class="lvl">' + bot.map(node).join('') + '</div>' : '') + '</div>' : '<div class="empty">Carta organisasi belum diisi.</div>') +
      '<div class="grid g2 rules" style="margin-top:24px">' +
      '<div class="card"><h3>Peraturan kekal dalam kelab</h3><ol><li>Jaga pertuturan dan adab ketika bermain.</li><li>Tidak bermain melebihi 12 tengah malam.</li><li>Komited dengan latihan.</li><li>Kehadiran sekolah minimum 80%.</li><li>Tiada kes disiplin kategori A.</li><li>Jaga adab dengan ibu bapa.</li><li>Quran 1 muka surat &amp; istighfar 100x.</li></ol></div>' +
      '<div class="card"><h3>Syarat sertai pertandingan</h3><ol><li>Sekurang-kurangnya gred D dalam BM, BI, Matematik, Sains, PI.</li><li>Tiada kes disiplin kategori B &amp; C.</li><li>Kebenaran ibu bapa untuk pertandingan luar.</li></ol></div>' +
      '</div>' +
      '<div class="grid g3" style="margin-top:16px"><div class="card"><h3>Latihan MLBB</h3><p class="small">Sabtu 8–10 pagi (mingguan)<br>9–10 malam (bila ada kejohanan)</p></div><div class="card"><h3>Fizikal</h3><p class="small">Dua bulan sekali</p></div><div class="card"><h3>Spiritual</h3><p class="small">Solat 5 waktu · Quran 2 muka surat sehari · hafazan</p></div></div>';
  }

  function bindStudent(view) {
    view.onclick = async function (e) {
      var t = e.target;
      var op = t.closest('[data-open]');
      if (op) { var im = op.querySelector('img'); lightbox(op.dataset.open, im ? im.alt : '', im && im.src.indexOf('data:') === 0 ? im.src : ''); return; }
      var tg = t.closest('[data-tab-go]');
      if (tg) { ST.tab = tg.dataset.tabGo; renderStudent(); var pl = document.getElementById('pasukan-hari-ini'); if (pl && pl.scrollIntoView) pl.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0); return; }
      if (t.closest('[data-ign]')) return changeIGN();
      if (t.closest('[data-myprof]')) return myProfileView();
      var ka = t.closest('[data-kadd]');
      if (ka) {
        await busy(ka, function () { return A.call('CAPTAIN_ADD', { studentId: ka.dataset.kadd }); });
        toast('Pemain ditambah ke kumpulan'); loadStudent(true); return;
      }
      var kr = t.closest('[data-kremove]');
      if (kr) {
        if (!(await confirmBox('Keluarkan pemain ini dari kumpulan? Dia akan jadi pemain bebas.', 'Keluarkan'))) return;
        await busy(kr, function () { return A.call('CAPTAIN_REMOVE', { studentId: kr.dataset.kremove }); });
        toast('Pemain dikeluarkan'); loadStudent(true); return;
      }
      var la = t.closest('[data-lu-add]'); if (la) return lineupForm(ST.d.lineup[+la.dataset.luAdd]);
      var le = t.closest('[data-lu-ed]'); if (le) { var ij = le.dataset.luEd.split('.'); var lx = ST.d.lineup[+ij[0]]; return lineupForm(lx, lx.perlawanan[+ij[1]]); }
      var ld = t.closest('[data-lu-del]');
      if (ld) { if (!(await confirmBox('Padam lineup perlawanan ini?', 'Padam'))) return; await busy(ld, function () { return A.call('DELETE_LINEUP', { id: ld.dataset.luDel }); }); toast('Dipadam'); loadStudent(true); return; }
      var sj = t.closest('[data-sijil]');
      if (sj) {
        var h = ST.d.history.filter(function (x) { return x.kodSijil === sj.dataset.sijil; })[0];
        var me = ST.d.me;
        await busy(sj, function () {
          return window.KageSijil.generate([{ nama: me.NamaPenuh, ign: me.IGN, divisyen: h.Divisyen || me.Divisyen, kedudukan: h.Kedudukan, pasukan: h.Pasukan, kod: h.kodSijil }],
            { Nama: h.Nama, TarikhMula: h.TarikhMula, Lokasi: h.Lokasi, Divisyen: h.Divisyen || me.Divisyen }, ST.d.sijil, 'Sijil_' + h.Nama + '_' + me.IGN);
        });
        toast('Sijil dimuat turun');
        return;
      }
      var chk = t.closest('[data-checkin]');
      if (chk && chk.dataset.checkin) { doCheckIn(chk.dataset.checkin, view.querySelector('[data-kod]').value, chk); return; }
      var g = t.closest('[data-goto]');
      if (g) { ST.tab = g.dataset.goto; renderStudent(); return; }
      var sc = t.closest('[data-scope]');
      if (sc) { ST.lbScope = sc.dataset.scope; renderStudent(); return; }
      var j = t.closest('[data-join]');
      if (j) {
        await busy(j, function () { return A.call('JOIN_TOURNAMENT', { tournId: j.dataset.join }); });
        toast('Minat direkod. Minta ibu bapa isi borang kebenaran untuk pertandingan ini dan serahkan kepada guru.');
        loadStudent(true); return;
      }
      var c = t.closest('[data-cancel]');
      if (c) {
        if (!(await confirmBox('Batalkan permohonan pertandingan ini?', 'Batal permohonan'))) return;
        await busy(c, function () { return A.call('CANCEL_JOIN', { tournId: c.dataset.cancel }); });
        toast('Permohonan dibatalkan'); loadStudent(true); return;
      }
      var sb = t.closest('[data-submit]');
      if (sb) {
        var up = sb.closest('.up');
        if (!up._img) return;
        await busy(sb, function () { return A.call('SUBMIT_SS', { latihanId: up.dataset.lid, image: up._img, catatan: up.querySelector('[data-note]').value }); });
        toast('SS dihantar. Tunggu semakan pengurus.');
        loadStudent(true);
      }
    };
    view.querySelectorAll('.up input[type=file]').forEach(function (inp) {
      inp.onchange = async function () {
        var up = inp.closest('.up');
        try {
          up._img = await compressImage(inp.files[0]);
          var drop = up.querySelector('.drop');
          var old = drop.querySelector('img'); if (old) old.remove();
          var im = document.createElement('img'); im.src = up._img; im.alt = 'Pratonton';
          drop.prepend(im);
          up.querySelector('[data-ph]').textContent = 'Tukar gambar';
          up.querySelector('[data-submit]').disabled = false;
        } catch (er) { toast(er.message, true); }
      };
    });
  }

  /* ============================== ADMIN ============================== */
  async function loadAdmin(keepTab) {
    if (!keepTab) root.innerHTML = spinner(true);
    try { ST.adm = await A.call('ADMIN_DATA'); }
    catch (e) { if (ST.role) root.innerHTML = '<div class="wrap"><div class="empty" style="margin-top:30px">' + esc(e.message) + '</div></div>'; return; }
    ST.tab = ST.tab || 'ringkasan';
    renderAdmin();
  }
  async function refresh() { await loadAdmin(true); }

  function isSuper() { return ST.role === 'superadmin'; }
  function stuName(id) {
    var s = (ST.adm.students || []).filter(function (x) { return x.StudentID === id; })[0];
    return s ? s.IGN + ' — ' + s.NamaPenuh : id;
  }

  function renderAdmin() {
    var a = ST.adm;
    var pendSS = a.hantaran.filter(function (h) { return h.Status === 'Menunggu'; }).length;
    var pendMinat = a.penyertaan.filter(function (p) { return p.Status === 'Minat'; }).length;
    var tabs = [['ringkasan', 'Ringkasan', 'home']];
    if (isSuper()) tabs.push(['pelajar', 'Pelajar', 'users'], ['permohonan', 'Permohonan', 'plus', a.permohonanBaru]);
    tabs.push(['pertandingan', 'Pertandingan', 'trophy', pendMinat], ['latihan', 'Latihan', 'target', pendSS], ['kehadiran', 'Kehadiran', 'cal'], ['laporan', 'Laporan latihan', 'list', a.laporanBelum || 0], ['disiplin', 'Disiplin', 'alert'], ['scrim', 'Scrim', 'sword'], ['maklumbalas', 'Maklum balas', 'chat', (ST.adm.fbBaru || 0)], ['pasukan', 'Pasukan', 'users', a.cadanganBaru || 0], ['sekatan', 'Sekatan', 'lock'], ['organisasi', 'Organisasi', 'flag'], ['galeri', 'Galeri', 'image']);
    if (scopeDiv()) tabs = tabs.filter(function (t) { return t[0] !== 'organisasi'; });
    if (isSuper()) tabs.push(['kewangan', 'Kewangan', 'chart'], ['akademik', 'Akademik', 'chart'], ['tetapan', 'Tetapan', 'edit'], ['pdpa', 'Data & PDPA', 'shield'], ['pengguna', 'Pengguna', 'key'], ['audit', 'Audit', 'list']);
    root.innerHTML = '<div class="wrap">' + navHtml(tabs) + '<main class="app" id="view"></main></div>';
    bindNav(renderAdmin);
    var view = document.getElementById('view');
    var fn = { ringkasan: aRingkasan, pelajar: aPelajar, pertandingan: aPertandingan, latihan: aLatihan, pasukan: aPasukan, sekatan: aEntity, organisasi: aEntity, akademik: aAkademik, permohonan: aPermohonan, kehadiran: aKehadiran, laporan: aLaporan, disiplin: aDisiplin, maklumbalas: aMaklumBalas, scrim: aScrim, pdpa: aPdpa, kewangan: aKewangan, tetapan: aTetapan, galeri: aGaleri, pengguna: aPengguna, audit: aAudit }[ST.tab];
    Promise.resolve(fn(view)).then(function () { hydrate(view); });
  }

  function aRingkasan(view) {
    var a = ST.adm;
    var aktif = a.students.filter(function (s) { return s.Status !== 'Alumni'; });
    var pend = a.hantaran.filter(function (h) { return h.Status === 'Menunggu'; });
    var minat = a.penyertaan.filter(function (p) { return p.Status === 'Minat'; });
    var sek = aktif.filter(function (s) { return !s.eligible; });
    var tById = {}; a.pertandingan.forEach(function (t) { tById[t.TournID] = t; });
    var top = aktif.slice().sort(function (x, y) { return y.xp - x.xp; }).slice(0, 8);
    var divCount = {}; aktif.forEach(function (s) { divCount[s.Divisyen] = (divCount[s.Divisyen] || 0) + 1; });
    var notis = [];
    if (scopeDiv()) notis.push('Anda pengurus divisyen <b>' + esc(gameName(scopeDiv())) + '</b>. Hanya data divisyen ini dipaparkan.');
    if (a.laporanBelum) notis.push('<b>' + a.laporanBelum + '</b> sesi 2 minggu lepas belum ada laporan latihan. <button class="btn xs" data-go="laporan">Tulis laporan</button>');
    if (a.cadanganBaru) notis.push('<b>' + a.cadanganBaru + '</b> cadangan Skuad Utama ' + (isSuper() ? 'menunggu keputusan anda' : 'sedang menunggu keputusan guru') + '. <button class="btn xs" data-go="pasukan">Lihat</button>');
    view.innerHTML = (notis.length ? '<div class="card" style="margin-bottom:14px">' + notis.map(function (n) { return '<div class="small" style="margin:3px 0">' + n + '</div>'; }).join('') + '</div>' : '') + '<div class="grid g4">' +
      tile('users', aktif.length, 'Ahli aktif', Object.keys(divCount).map(function (k) { return gameName(k) + ' ' + divCount[k]; }).join(' · ')) +
      tile('upload', pend.length, 'SS menunggu semakan', 'Tab Latihan') +
      tile('trophy', minat.length, 'Permohonan pertandingan', 'Perlu disahkan') +
      tile('lock', sek.length, 'Ahli tidak layak', 'Sekatan / disiplin') +
      '</div>' +
      '<div class="grid g2" style="margin-top:16px">' +
      '<div class="card"><h3>Permohonan pertandingan</h3>' + (minat.length ? minat.slice(0, 10).map(function (p) {
        var t = tById[p.TournID] || {};
        return '<div class="member"><div><b>' + esc(p.IGN) + '</b> ' + (p.eligible ? '' : '<span class="chip red">Disekat</span>') + (p.Kebenaran === 'Ya' ? ' <span class="chip green" style="font-size:10px">Kebenaran OK</span>' : ' <span class="chip or" style="font-size:10px">Kebenaran belum</span>') + '<div class="small muted">' + esc(t.Nama || '') + '</div></div><div class="row">' +
          '<button class="btn green xs" data-pen="' + esc(p.PID) + '" data-st="Diluluskan">Lulus</button><button class="btn dark xs" data-pen="' + esc(p.PID) + '" data-st="Ditolak">Tolak</button></div></div>';
      }).join('') : '<div class="empty">Tiada permohonan baharu</div>') + '</div>' +
      '<div class="card"><h3>Ranking XP teratas</h3>' + top.map(function (s, i) {
        return '<div class="member"><div class="row" style="flex-wrap:nowrap">' + avatar(s.Divisyen, s.IGN, fotoOf(s.StudentID), 40) + '<div><b>#' + (i + 1) + ' ' + esc(s.IGN) + '</b><div class="small muted">' + esc(gameName(s.Divisyen)) + ' · ' + esc(s.level) + (s.streak ? ' · streak ' + s.streak : '') + '</div></div></div><b style="color:var(--ort)">' + esc(s.xp) + ' XP</b></div>';
      }).join('') + '</div></div>' +
      (sek.length ? '<div class="card" style="margin-top:16px"><h3>Ahli tidak layak bertanding</h3><div class="row">' + sek.map(function (s) {
        return '<span class="chip red">' + esc(s.IGN) + '</span>';
      }).join('') + '</div></div>' : '');
    view.onclick = async function (e) {
      var go = e.target.closest('[data-go]');
      if (go) { ST.tab = go.dataset.go; return renderAdmin(); }
      var b = e.target.closest('[data-pen]');
      if (!b) return;
      var pp = ST.adm.penyertaan.filter(function (x) { return x.PID === b.dataset.pen; })[0] || {};
      var body = { pid: b.dataset.pen, Status: b.dataset.st };
      if (b.dataset.st === 'Diluluskan' && pp.Kebenaran !== 'Ya') {
        if (!(await confirmBox('Borang kebenaran ibu bapa ' + (pp.IGN || '') + ' untuk pertandingan ini sudah diterima?', 'Ya, sudah terima & luluskan'))) return;
        body.Kebenaran = 'Ya';
      }
      await busy(b, function () { return A.call('SET_PENYERTAAN', body); });
      toast('Dikemas kini'); refresh();
    };
  }

  /* ---------- Pelajar (superadmin) ---------- */
  function studentFields(d) {
    var g = CFG.GAMES[d.Divisyen] || CFG.GAMES.MLBB;
    return [
      { k: 'NamaPenuh', l: 'Nama penuh', req: 1, full: 1 },
      { k: 'Divisyen', l: 'Divisyen game', t: 'select', o: divOpts(false), rerender: 1, req: 1 },
      { k: 'Tingkatan', l: 'Tingkatan', t: 'select', o: [['', '—'], '1', '2', '3', '4', '5'], hint: 'Tingkatan 5 dibekukan automatik dari pertandingan' },
      { k: 'Kelas', l: 'Kelas', ph: 'cth: 4 Ibnu Sina' },
      { k: 'IGN', l: 'IGN (in-game name)', req: 1 },
      { k: 'GameID', l: 'ID game', hint: g.idHint },
      { k: 'Role', l: 'Role', t: 'select', o: [''].concat(g.roles) },
      { k: 'RankTertinggi', l: 'Rank tertinggi', t: 'select', o: [''].concat(g.ranks.slice().reverse()) },
      { k: 'IC', l: 'No. kad pengenalan', ph: 'cth: 100314-10-5521', hint: function (x) { var a = ageIC(x.IC); return a ? 'Umur semasa: ' + a : 'Umur dikira automatik daripada IC'; } },
      { k: 'Email', l: 'Emel pelajar', t: 'email' },
      { k: 'TelPelajar', l: 'No. tel pelajar', t: 'tel' },
      { k: 'TelIbuBapa', l: 'No. tel ibu bapa', t: 'tel' },
      { k: 'ConsentIbuBapa', l: 'Persetujuan ibu bapa simpan data (PDPA)', t: 'select', o: [['Tidak', 'Belum'], ['Ya', 'Ya, sudah diterima']], hint: 'Rekod sahaja. Kebenaran bertanding disahkan berasingan untuk setiap pertandingan.' },
      { k: 'TarikhConsent', l: 'Tarikh kebenaran', t: 'date' },
      { k: 'Status', l: 'Status keahlian', t: 'select', o: ['Aktif', 'Alumni'] },
      { k: 'Catatan', l: 'Catatan dalaman', t: 'textarea', full: 1 }
    ];
  }

  async function aPelajar(view) {
    if (!ST.full) {
      view.innerHTML = spinner();
      try { ST.full = await A.call('STUDENTS_FULL'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    }
    var q = (ST.pq || '').toLowerCase(), fd = ST.pd || '', fp = ST.pp || '';
    function profSt(s) { return s.ProfilKunci === 'Ya' ? 'kunci' : s.ProfilKunci === 'Buka' ? 'buka' : 'belum'; }
    var pc = { belum: 0, kunci: 0, buka: 0 };
    ST.full.forEach(function (s) { if (s.Status !== 'Alumni') pc[profSt(s)]++; });
    var list = ST.full.filter(function (s) {
      return (!fd || s.Divisyen === fd) && (!fp || (s.Status !== 'Alumni' && profSt(s) === fp)) && (!q || [s.StudentID, s.NamaPenuh, s.IGN, s.Kelas].join(' ').toLowerCase().indexOf(q) >= 0);
    });
    view.innerHTML = '<div class="toolbar"><div class="row"><input class="inp" id="pq" placeholder="Cari nama / IGN / ID / kelas" value="' + esc(ST.pq || '') + '">' +
      '<select class="inp" id="pd" style="max-width:180px"><option value="">Semua divisyen</option>' + divOpts(false).map(function (o) { return '<option value="' + o[0] + '"' + (fd === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select class="inp" id="pp" style="max-width:220px"><option value="">Semua status profil</option>' + [['belum', 'Belum isi profil'], ['kunci', 'Profil dikunci'], ['buka', 'Profil dibuka (kemas kini)']].map(function (o) { return '<option value="' + o[0] + '"' + (fp === o[0] ? ' selected' : '') + '>' + esc(o[1]) + ' (' + pc[o[0]] + ')</option>'; }).join('') + '</select></div>' +
      '<div class="row"><button class="btn dark sm" data-act="promote" title="Akhir tahun">' + ic('chart') + ' Naik tingkatan</button><button class="btn dark sm" data-act="import">' + ic('upload') + ' Import pukal</button><button class="btn dark sm" data-act="csv">' + ic('down') + ' CSV</button><button class="btn sm" data-act="add">' + ic('plus') + ' Tambah ahli</button></div></div>' +
      '<p class="small muted" style="margin-top:-4px">' + ic('shield') + ' Data peribadi. Setiap kali senarai ini dibuka atau dieksport, ia direkod dalam log audit. IC disorok, klik untuk lihat.</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Nama penuh</th><th>Div</th><th>IGN / ID game</th><th>Role · Rank</th><th>Ting. / Kelas</th><th>IC · Umur</th><th>Tel pelajar</th><th>Tel ibu bapa</th><th>Kebenaran</th><th>Status</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map(function (s) {
        return '<tr><td><b>' + esc(s.StudentID) + '</b></td><td>' + esc(s.NamaPenuh) + '<div class="small muted">' + esc(s.Email) + '</div></td><td>' + esc(gameName(s.Divisyen)) + '</td>' +
          '<td><b>' + esc(s.IGN) + '</b><div class="small muted">' + esc(s.GameID) + '</div></td><td>' + esc(s.Role) + '<div class="small muted">' + esc(s.RankTertinggi) + '</div></td><td>' + (s.Tingkatan ? '<span class="chip' + (s.Tingkatan === '5' ? ' red' : '') + '">T' + esc(s.Tingkatan) + '</span> ' : '') + esc(s.Kelas) + '</td>' +
          '<td><span class="mask" data-ic="' + esc(s.IC) + '">' + esc(maskIC(s.IC)) + '</span><div class="small muted">' + esc(s.Umur) + '</div></td>' +
          '<td>' + esc(s.TelPelajar) + '</td><td>' + esc(s.TelIbuBapa) + '</td><td>' + statusChip(s.ConsentIbuBapa) + '</td><td>' + statusChip(s.Status) + '</td>' +
          '<td class="act"><button class="btn dark xs" data-edit="' + esc(s.StudentID) + '" title="Edit">' + ic('edit') + '</button> <button class="btn dark xs" data-reset="' + esc(s.StudentID) + '" title="Reset kata laluan">' + ic('key') + '</button> ' +
            (s.ProfilKunci === 'Ya' ? '<button class="btn dark xs" data-plock="' + esc(s.StudentID) + '" data-v="1" title="Profil dikunci. Klik untuk benarkan pelajar kemas kini sendiri">' + ic('lock') + ' Buka</button> '
              : s.ProfilKunci === 'Buka' ? '<button class="btn xs" data-plock="' + esc(s.StudentID) + '" data-v="0" title="Profil sedang dibuka untuk kemas kini. Klik untuk kunci semula">Dibuka · Kunci</button> '
                : '<span class="chip or" title="Sudah terbuka. Pelajar akan diminta isi & sahkan profil bila buka portal, kemudian dikunci automatik" style="font-size:10px">Terbuka · belum isi</span> ') +
            '<button class="btn dark xs" data-del="' + esc(s.StudentID) + '" title="Padam">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="12"><div class="empty">Tiada ahli</div></td></tr>') + '</tbody></table></div>';

    view.querySelector('#pq').oninput = function (e) { ST.pq = e.target.value; clearTimeout(ST._pt); ST._pt = setTimeout(function () { aPelajar(view); view.querySelector('#pq').focus(); var el = view.querySelector('#pq'); el.setSelectionRange(el.value.length, el.value.length); }, 250); };
    view.querySelector('#pd').onchange = function (e) { ST.pd = e.target.value; aPelajar(view); };
    view.querySelector('#pp').onchange = function (e) { ST.pp = e.target.value; aPelajar(view); };
    view.onclick = async function (e) {
      var t = e.target;
      var m = t.closest('[data-ic]');
      if (m) { m.textContent = m.dataset.ic || '—'; return; }
      var act = t.closest('[data-act]');
      if (act && act.dataset.act === 'csv') {
        downloadCSV('KAGE_ahli_' + localToday(), list, [['StudentID', 'ID'], ['NamaPenuh', 'Nama Penuh'], ['Divisyen', 'Divisyen'], ['IGN', 'IGN'], ['GameID', 'ID Game'], ['Role', 'Role'], ['RankTertinggi', 'Rank Tertinggi'], ['IC', 'No IC'], ['TarikhLahir', 'Tarikh Lahir'], ['Umur', 'Umur'], ['Kelas', 'Kelas'], ['TelPelajar', 'Tel Pelajar'], ['TelIbuBapa', 'Tel Ibu Bapa'], ['Email', 'Emel'], ['ConsentIbuBapa', 'Kebenaran Ibu Bapa'], ['Status', 'Status']]);
        toast('CSV dimuat turun. Simpan dengan selamat & padam bila tak perlu.'); return;
      }
      if (act && act.dataset.act === 'import') return bulkImport();
      if (act && act.dataset.act === 'promote') {
        if (!(await confirmBox('Naik tingkatan semua ahli aktif? T1-T4 naik satu tingkatan (digit kelas dikemas kini). T5 jadi Alumni dan akaun dinyahaktif. Buat sekali sahaja di akhir tahun.', 'Naik tingkatan'))) return;
        var pr = await busy(act, function () { return A.call('PROMOTE_STUDENTS'); });
        toast(pr.naik + ' ahli naik tingkatan, ' + pr.alumni + ' jadi alumni'); ST.full = null; return refresh();
      }
      if (act && act.dataset.act === 'add') return editStudent({ Divisyen: 'MLBB', Status: 'Aktif', ConsentIbuBapa: 'Tidak' }, view);
      var pl = t.closest('[data-plock]');
      if (pl) {
        var buka = pl.dataset.v === '1';
        if (buka && !(await confirmBox('Buka profil ' + pl.dataset.plock + '? Pelajar akan diminta semak dan kemas kini maklumat peribadi bila log masuk, kemudian dikunci semula automatik.', 'Buka profil'))) return;
        await busy(pl, function () { return A.call('SET_PROFILE_LOCK', { studentId: pl.dataset.plock, buka: buka }); });
        toast(buka ? 'Profil dibuka untuk kemas kini' : 'Profil dikunci'); ST.full = null; return aPelajar(view);
      }
      var ed = t.closest('[data-edit]');
      if (ed) return editStudent(ST.full.filter(function (s) { return s.StudentID === ed.dataset.edit; })[0], view);
      var rs = t.closest('[data-reset]');
      if (rs) {
        if (!(await confirmBox('Reset kata laluan ' + rs.dataset.reset + '? Kata laluan lama tak boleh digunakan lagi.', 'Reset'))) return;
        var r = await busy(rs, function () { return A.call('RESET_PASSWORD', { username: rs.dataset.reset }); });
        showCredentials(r.username, r.tempPassword); return;
      }
      var dl = t.closest('[data-del]');
      if (dl) {
        if (!(await confirmBox('Padam ' + stuName(dl.dataset.del) + ' secara kekal? Data peribadi, akaun, sekatan dan SS latihan akan dibuang (hak PDPA). Rekod pencapaian pasukan dikekalkan tanpa nama.', 'Padam kekal'))) return;
        await busy(dl, function () { return A.call('DELETE_STUDENT', { studentId: dl.dataset.del }); });
        toast('Data pelajar dipadam'); ST.full = null; await refresh();
      }
    };
  }

  function editStudent(s, view) {
    var isNew = !s.StudentID;
    openForm({
      title: isNew ? 'Tambah ahli KAGE' : 'Edit ' + s.StudentID, wide: true, data: s, fields: studentFields,
      saveText: isNew ? 'Daftar & jana akaun' : 'Simpan',
      onInput: function (form, vals) {
        var hint = form.querySelector('[name="IC"]').parentElement.querySelector('.muted');
        if (hint) { var a = ageIC(vals.IC); hint.textContent = a ? 'Umur semasa: ' + a : 'Umur dikira automatik daripada IC'; }
      },
      onSave: async function (vals) {
        var r = await A.call('SAVE_STUDENT', { data: vals });
        ST.full = null;
        toast(isNew ? 'Ahli didaftarkan' : 'Disimpan');
        await refresh();
        if (r.created) showCredentials(r.created.username, r.created.tempPassword);
      }
    });
  }

  /* ---------- Import pukal pelajar (CSV / tampal dari Google Sheet) ---------- */
  var IMPORT_COLS = [['NamaPenuh', 'Nama Penuh', 1], ['Divisyen', 'Divisyen', 1], ['IGN', 'IGN'], ['GameID', 'ID Game'], ['Role', 'Role'], ['RankTertinggi', 'Rank Tertinggi'],
    ['IC', 'No IC'], ['Tingkatan', 'Tingkatan'], ['Kelas', 'Kelas'], ['TelPelajar', 'Tel Pelajar'], ['TelIbuBapa', 'Tel Ibu Bapa'], ['Email', 'Emel'],
    ['ConsentIbuBapa', 'Kebenaran Ibu Bapa'], ['TarikhConsent', 'Tarikh Kebenaran'], ['Catatan', 'Catatan']];
  var HEADER_ALIAS = {
    namapenuh: 'NamaPenuh', nama: 'NamaPenuh', name: 'NamaPenuh', fullname: 'NamaPenuh', divisyen: 'Divisyen', divisyengame: 'Divisyen', game: 'Divisyen', division: 'Divisyen',
    ign: 'IGN', ingamename: 'IGN', namadalamgame: 'IGN', idgame: 'GameID', gameid: 'GameID', id: 'GameID', role: 'Role', ranktertinggi: 'RankTertinggi', rank: 'RankTertinggi', highestrank: 'RankTertinggi',
    ic: 'IC', noic: 'IC', nokp: 'IC', mykad: 'IC', nokadpengenalan: 'IC', tingkatan: 'Tingkatan', ting: 'Tingkatan', form: 'Tingkatan', kelas: 'Kelas', class: 'Kelas',
    telpelajar: 'TelPelajar', notelpelajar: 'TelPelajar', telefonpelajar: 'TelPelajar', nopelajar: 'TelPelajar', telibubapa: 'TelIbuBapa', notelibubapa: 'TelIbuBapa', telefonibubapa: 'TelIbuBapa', telwaris: 'TelIbuBapa', notelwaris: 'TelIbuBapa', noibubapa: 'TelIbuBapa',
    email: 'Email', emel: 'Email', emelpelajar: 'Email', consentibubapa: 'ConsentIbuBapa', kebenaranibubapa: 'ConsentIbuBapa', kebenaran: 'ConsentIbuBapa', consent: 'ConsentIbuBapa',
    tarikhconsent: 'TarikhConsent', tarikhkebenaran: 'TarikhConsent', catatan: 'Catatan', nota: 'Catatan'
  };
  function parseDelimited(text) {
    text = String(text || '').replace(/^\ufeff/, '');
    var first = text.split(/\r?\n/)[0] || '';
    var delim = first.indexOf('\t') >= 0 ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell);
    if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
    return rows;
  }
  function normDiv(v) {
    var x = String(v || '').toLowerCase().replace(/[^a-z]/g, '');
    if (/mlbb|mobilelegend/.test(x)) return 'MLBB';
    if (/pubg/.test(x)) return 'PUBG';
    if (/football|efootball|pes/.test(x)) return 'EFOOTBALL';
    return String(v || '').trim();
  }
  function fixDigits(v, kind) {
    var s = String(v || '').trim();
    if (!s) return s;
    if (/e\+/i.test(s)) return s; // nombor saintifik dari Excel: biar server tolak supaya cikgu betulkan
    var d = s.replace(/\D/g, '');
    if (kind === 'ic' && d.length === 11) return '0' + d;            // Excel buang 0 depan (lahir 2000-2009)
    if (kind === 'tel' && /^1\d{8,9}$/.test(d) && d === s.replace(/[\s-]/g, '')) return '0' + s; // Excel buang 0 depan
    return s;
  }
  function toRecords(rows) {
    if (rows.length < 2) throw new Error('Fail perlu baris tajuk + sekurang-kurangnya satu pelajar');
    var map = rows[0].map(function (h) { return HEADER_ALIAS[String(h).toLowerCase().replace(/[^a-z]/g, '')] || ''; });
    if (map.indexOf('NamaPenuh') < 0 || map.indexOf('Divisyen') < 0) throw new Error('Lajur "Nama Penuh" dan "Divisyen" wajib ada. Guna templat.');
    return rows.slice(1).map(function (r) {
      var o = {};
      map.forEach(function (k, i) { if (k) o[k] = String(r[i] === undefined ? '' : r[i]).trim(); });
      o.Divisyen = normDiv(o.Divisyen);
      if (o.IC) o.IC = fixDigits(o.IC, 'ic');
      if (o.TelPelajar) o.TelPelajar = fixDigits(o.TelPelajar, 'tel');
      if (o.TelIbuBapa) o.TelIbuBapa = fixDigits(o.TelIbuBapa, 'tel');
      if (o.TarikhConsent && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(o.TarikhConsent)) {
        var p = o.TarikhConsent.split('/'); o.TarikhConsent = p[2] + '-' + ('0' + p[1]).slice(-2) + '-' + ('0' + p[0]).slice(-2);
      }
      return o;
    });
  }
  function bulkImport() {
    var recs = null;
    var m = modal('Import pukal ahli', '' +
      '<div class="steps stack">' +
      '<div class="card"><h3>Sediakan data</h3><p class="small" style="margin:0">Muat turun templat, isi dalam Google Sheet atau Excel (satu baris satu pelajar), kemudian simpan sebagai CSV, <b>atau</b> terus salin sel dari Google Sheet dan tampal di bawah.</p>' +
      '<ul class="small muted" style="margin:8px 0 0;padding-left:18px"><li>Wajib: <b>Nama Penuh</b>, <b>Divisyen</b> (MLBB / PUBG / EFOOTBALL). Lajur lain pilihan.</li><li>Dalam Excel, format lajur No IC dan telefon sebagai <b>Text</b> supaya 0 di depan tak hilang.</li><li>Tarikh kebenaran: DD/MM/YYYY atau YYYY-MM-DD. Kebenaran Ibu Bapa: Ya / Tidak.</li><li>Maksimum 150 pelajar setiap import.</li></ul>' +
      '<button class="btn dark sm" data-tpl style="margin-top:10px">' + ic('down') + ' Muat turun templat CSV</button></div>' +
      '<div class="card"><h3>Masukkan fail atau tampal</h3><label class="drop">' + ic('upload') + ' <span data-fl>Pilih fail .csv</span><input type="file" accept=".csv,.tsv,.txt,text/csv" hidden data-file></label>' +
      '<textarea class="inp" data-paste rows="5" placeholder="...atau tampal di sini (termasuk baris tajuk)" style="margin-top:10px;font-family:ui-monospace,monospace;font-size:12.5px"></textarea>' +
      '<button class="btn sm" data-check style="margin-top:10px">' + ic('check') + ' Semak data</button></div>' +
      '<div data-out></div></div>', { wide: true });
    var out = m.body.querySelector('[data-out]');
    m.body.querySelector('[data-tpl]').onclick = function () {
      downloadCSV('Templat_Import_Ahli_KAGE', [
        { NamaPenuh: 'AHMAD CONTOH BIN ALI', Divisyen: 'MLBB', IGN: 'Contoh.GG', GameID: '12345678 (2001)', Role: 'Jungler', RankTertinggi: 'Mythic', IC: '100314-10-5521', Tingkatan: '4', Kelas: '4 Ibnu Sina', TelPelajar: '011-1234 5678', TelIbuBapa: '012-1234 5678', Email: '', ConsentIbuBapa: 'Ya', TarikhConsent: '15/01/2026', Catatan: '' },
        { NamaPenuh: 'BUANG BARIS CONTOH INI', Divisyen: 'PUBG', IGN: 'ContohPUBG', GameID: '5123456789', Role: 'Sniper', RankTertinggi: 'Ace', IC: '', Tingkatan: '3', Kelas: '3 Al-Farabi', TelPelajar: '', TelIbuBapa: '013-1234 5678', Email: '', ConsentIbuBapa: 'Tidak', TarikhConsent: '', Catatan: '' }
      ], IMPORT_COLS);
    };
    m.body.querySelector('[data-file]').onchange = function (e) {
      var f = e.target.files[0];
      if (!f) return;
      if (f.size > 1024 * 1024) return toast('Fail terlalu besar (maks 1MB)', true);
      var rd = new FileReader();
      rd.onload = function () { m.body.querySelector('[data-paste]').value = rd.result; m.body.querySelector('[data-fl]').textContent = f.name; };
      rd.readAsText(f, 'utf-8');
    };
    function table(res, done) {
      return '<div class="tbl-wrap" style="max-height:340px;overflow:auto"><table class="tbl"><thead><tr><th>#</th><th>Nama</th><th>IGN</th><th>Div</th><th>Status</th>' + (done ? '<th>ID</th>' : '') + '</tr></thead><tbody>' +
        res.results.map(function (r) {
          return '<tr><td>' + r.row + '</td><td>' + esc(r.NamaPenuh) + '</td><td>' + esc(r.IGN) + '</td><td>' + esc(r.Divisyen || '') + '</td><td>' +
            (r.ok ? '<span class="chip green">' + (done ? 'Didaftar' : 'OK') + '</span>' : '<span class="chip red">Gagal</span> <span class="small">' + esc(r.error) + '</span>') + '</td>' + (done ? '<td><b>' + esc(r.StudentID || '') + '</b></td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    m.body.querySelector('[data-check]').onclick = async function () {
      try { recs = toRecords(parseDelimited(m.body.querySelector('[data-paste]').value)); }
      catch (er) { out.innerHTML = '<div class="banner bad"><div>' + esc(er.message) + '</div></div>'; return; }
      var res = await busy(this, function () { return A.call('IMPORT_STUDENTS', { rows: recs, dryRun: true }); });
      out.innerHTML = '<div class="card"><h3>Semak keputusan</h3><p class="small"><b>' + res.ok + '</b> sedia diimport, <b style="color:var(--red)">' + res.gagal + '</b> ada masalah (akan dilangkau). Betulkan baris gagal dalam fail dan semak semula, atau teruskan.</p>' + table(res, false) +
        (res.ok ? '<button class="btn green" data-go style="margin-top:12px">' + ic('check') + ' Daftar ' + res.ok + ' ahli sekarang</button>' : '') + '</div>';
      var go = out.querySelector('[data-go]');
      if (go) go.onclick = async function () {
        var fin = await busy(go, function () { return A.call('IMPORT_STUDENTS', { rows: recs, dryRun: false }); });
        var acc = fin.results.filter(function (r) { return r.ok; });
        out.innerHTML = '<div class="card"><h3>Selesai</h3><p class="small"><b>' + fin.ok + '</b> ahli didaftarkan. Kata laluan sementara dipaparkan <b>sekali sahaja</b>. Muat turun senarai akaun sekarang dan edarkan secara peribadi, kemudian <b>padam fail tersebut</b>.</p>' +
          '<button class="btn" data-acc>' + ic('down') + ' Muat turun senarai akaun (ID + kata laluan sementara)</button>' + table(fin, true) + '</div>';
        out.querySelector('[data-acc]').onclick = function () {
          downloadCSV('Akaun_KAGE_SULIT_' + localToday(), acc, [['StudentID', 'ID Ahli'], ['NamaPenuh', 'Nama'], ['IGN', 'IGN'], ['Divisyen', 'Divisyen'], ['tempPassword', 'Kata Laluan Sementara']]);
        };
        ST.full = null; refresh();
      };
    };
  }

  function showCredentials(u, p) {
    var txt = 'Akaun Portal KAGE\nPautan: ' + location.href.split('?')[0] + '\nID: ' + u + '\nKata laluan sementara: ' + p + '\n(Tukar kata laluan semasa log masuk pertama. Jangan kongsi.)';
    var m = modal('Akaun dijana', '<p class="small muted">Kata laluan ini dipaparkan <b>sekali sahaja</b>. Beri terus kepada pelajar (WhatsApp peribadi), bukan dalam group.</p>' +
      '<div class="card" style="font-family:ui-monospace,monospace;white-space:pre-wrap;font-size:14px">' + esc(txt) + '</div>' +
      '<button class="btn block" style="margin-top:12px" data-cp>' + ic('copy') + ' Salin</button>');
    m.body.querySelector('[data-cp]').onclick = function () { navigator.clipboard.writeText(txt).then(function () { toast('Disalin'); }); };
  }

  /* ---------- Pertandingan ---------- */
  var TOUR_FIELDS = [
    { k: 'Nama', l: 'Nama pertandingan', req: 1, full: 1 },
    { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(true) },
    { k: 'Jenis', l: 'Jenis', t: 'select', o: ['Terbuka', 'Rasmi', 'Anjuran KAGE'] },
    { k: 'TarikhMula', l: 'Tarikh pertandingan', t: 'date' },
    { k: 'TarikhTutup', l: 'Tutup pendaftaran dalaman', t: 'date' },
    { k: 'Lokasi', l: 'Lokasi' },
    { k: 'Yuran', l: 'Yuran', ph: 'cth: RM30 / pasukan' },
    { k: 'Hadiah', l: 'Hadiah / prizepool' },
    { k: 'SlotMaks', l: 'Slot pemain', t: 'number' },
    { k: 'MinXP', l: 'XP minimum untuk join', t: 'number', hint: 'Kosong = tiada syarat. Guna untuk kejohanan besar.' },
    { k: 'Pautan', l: 'Pautan poster / peraturan (https://)', full: 1 },
    { k: 'Status', l: 'Status', t: 'select', o: ['Dibuka', 'Ditutup', 'Selesai'] },
    { k: 'Awam', l: 'Papar di laman awam?', t: 'select', o: [['Tidak', 'Tidak'], ['Ya', 'Ya']] },
    { k: 'PaparPemain', l: 'Senarai pemain di laman awam', t: 'select', o: [['Ya', 'Papar (IGN & role sahaja)'], ['Tidak', 'Sembunyi']], hint: 'Pemain Diluluskan / Selesai dalam Peserta. Nama penuh & foto tidak dipapar.' },
    { k: 'Keputusan', l: 'Keputusan KAGE (laman awam)', ph: 'cth: 4/32 atau 9-12/32', hint: 'Isi selepas tamat. Format kedudukan/jumlah pasukan.' },
    { k: 'Pencapaian', l: 'Pencapaian (medal di laman)', t: 'select', o: CFG.KEDUDUKAN.map(function (x) { return [x, x || '— tiada medal —']; }) },
    { k: 'Keterangan', l: 'Keterangan untuk pelajar', t: 'textarea', full: 1 }
  ];

  function aPertandingan(view) {
    var a = ST.adm;
    var rows = a.pertandingan.slice().sort(function (x, y) { return x.TarikhMula < y.TarikhMula ? 1 : -1; });
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Pertandingan</h2><button class="btn sm" data-add>' + ic('plus') + ' Pertandingan baharu</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pertandingan</th><th>Div</th><th>Jenis</th><th>Tarikh</th><th>Status</th><th>Peserta</th><th></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (t) {
        var ps = a.penyertaan.filter(function (p) { return p.TournID === t.TournID; });
        var nm = ps.filter(function (p) { return p.Status === 'Minat'; }).length, nl = ps.filter(function (p) { return p.Status === 'Diluluskan' || p.Status === 'Selesai'; }).length;
        return '<tr><td><b>' + esc(t.Nama) + '</b>' + (t.Awam === 'Ya' ? ' <span class="chip">Awam</span>' : '') + '</td><td>' + esc(gameName(t.Divisyen)) + '</td><td>' + jenisChip(t.Jenis) + '</td><td>' + esc(fmtD(t.TarikhMula)) + '</td><td>' + statusChip(t.Status) + '</td>' +
          '<td>' + (nm ? '<span class="chip or">' + nm + ' minat</span> ' : '') + '<span class="chip green">' + nl + ' disahkan</span></td>' +
          '<td class="act"><button class="btn xs" data-ps="' + esc(t.TournID) + '">' + ic('users') + ' Peserta</button> <button class="btn dark xs" data-pics="' + esc(t.TournID) + '" title="Gambar pencapaian / keputusan / hebahan">' + ic('image') + ' ' + a.media.filter(function (m) { return m.RujukanID === t.TournID; }).length + '</button> <button class="btn dark xs" data-ed="' + esc(t.TournID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-del="' + esc(t.TournID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty">Belum ada pertandingan</div></td></tr>') + '</tbody></table></div>';
    view.onclick = async function (e) {
      var t = e.target;
      if (t.closest('[data-add]')) return editEnt('Pertandingan', { Divisyen: defDiv(), Jenis: 'Terbuka', Status: 'Dibuka', Awam: 'Tidak' });
      var ed = t.closest('[data-ed]');
      if (ed) return editEnt('Pertandingan', a.pertandingan.filter(function (x) { return x.TournID === ed.dataset.ed; })[0]);
      var dl = t.closest('[data-del]');
      if (dl) return delEnt('Pertandingan', dl.dataset.del, 'Padam pertandingan ini berserta semua rekod penyertaan?');
      var pc = t.closest('[data-pics]');
      if (pc) return tourPics(pc.dataset.pics);
      var ps = t.closest('[data-ps]');
      if (ps) peserta(ps.dataset.ps);
    };
  }

  function peserta(tid) {
    var a = ST.adm;
    var t = a.pertandingan.filter(function (x) { return x.TournID === tid; })[0];
    var ps = a.penyertaan.filter(function (p) { return p.TournID === tid; });
    var inIds = ps.map(function (p) { return p.StudentID; });
    var pool = a.students.filter(function (s) { return s.Status !== 'Alumni' && inIds.indexOf(s.StudentID) < 0 && (t.Divisyen === 'SEMUA' || s.Divisyen === t.Divisyen); });
    var poolIds = pool.filter(function (s) { return s.eligible; }).map(function (s) { return s.StudentID; });
    var utamaIds = [];
    a.pasukan.filter(function (p) { return p.Jenis === 'Skuad Utama' && (t.Divisyen === 'SEMUA' || p.Divisyen === t.Divisyen); }).forEach(function (p) {
      String(p.Ahli || '').split(',').forEach(function (id) { if (poolIds.indexOf(id) >= 0) utamaIds.push(id); });
    });
    var m = modal('Peserta · ' + t.Nama, '' +
      '<div class="row" style="margin-bottom:8px"><button class="btn green sm" data-cert>' + ic('down') + ' Jana sijil PDF (semua peserta selesai)</button><span class="small muted">Status <b>Selesai</b> sahaja. Kedudukan podium dapat Sijil Pencapaian, lain-lain Sijil Penyertaan.</span></div>' +
      (isSuper() ? '<div class="row" style="margin-bottom:12px"><button class="btn sm" data-x="csv">' + ic('down') + ' CSV pendaftaran</button><button class="btn dark sm" data-x="tsv">' + ic('copy') + ' Salin untuk Google Sheet / borang</button><label class="small"><input type="checkbox" data-incl> termasuk yang masih "Minat"</label></div>' : '<p class="small muted">Eksport data peribadi untuk pendaftaran hanya untuk superadmin.</p>') +
      '<p class="small muted" style="margin:0 0 8px">Kebenaran ibu bapa disahkan <b>untuk setiap pertandingan</b>. Pemain hanya boleh diluluskan selepas borang kebenaran untuk pertandingan ini diterima.</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>Layak</th><th>Kebenaran ibu bapa</th><th>Status</th><th>Kedudukan</th><th>Skor / catatan</th><th>Pasukan</th><th>Kapten</th><th></th></tr></thead><tbody>' +
      (ps.length ? ps.map(function (p) {
        return '<tr data-pid="' + esc(p.PID) + '"><td><b>' + esc(p.IGN) + '</b><div class="small muted">' + esc(p.NamaPenuh) + '</div></td><td>' + (p.eligible ? '<span class="chip green">Layak</span>' : '<span class="chip red">Disekat</span>') + '</td>' +
          '<td><select class="inp" name="Kebenaran" style="margin:0;min-width:120px"><option value=""' + (p.Kebenaran === 'Ya' ? '' : ' selected') + '>Belum</option><option value="Ya"' + (p.Kebenaran === 'Ya' ? ' selected' : '') + '>Ya, diterima</option></select>' + (p.TarikhKebenaran ? '<div class="small muted">' + esc(fmtD(p.TarikhKebenaran)) + '</div>' : '') + '</td>' +
          '<td><select class="inp" name="Status" style="margin:0;min-width:120px">' + ['Minat', 'Diluluskan', 'Ditolak', 'Selesai'].map(function (s) { return '<option' + (s === p.Status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></td>' +
          '<td><select class="inp" name="Kedudukan" style="margin:0;min-width:140px">' + CFG.KEDUDUKAN.map(function (s) { return '<option value="' + esc(s) + '"' + (s === p.Kedudukan ? ' selected' : '') + '>' + esc(s || '—') + '</option>'; }).join('') + '</select></td>' +
          '<td><input class="inp" name="Skor" value="' + esc(p.Skor) + '" placeholder="cth 4/32" style="margin:0;min-width:90px"></td>' +
          '<td><input class="inp" name="Pasukan" value="' + esc(p.Pasukan) + '" placeholder="KAGE A" style="margin:0;min-width:90px"></td>' +
          '<td><select class="inp" name="Kapten" style="margin:0;min-width:96px"><option value="">—</option><option value="Ya"' + (p.Kapten === 'Ya' ? ' selected' : '') + '>Kapten</option></select></td>' +
          '<td class="act"><button class="btn green xs" data-save>Simpan</button></td></tr>';
      }).join('') : '<tr><td colspan="9"><div class="empty">Belum ada peserta</div></td></tr>') + '</tbody></table></div>' +
      '<p class="small muted" style="margin:6px 0 0">Kapten: seorang bagi setiap pasukan (ikut lajur Pasukan). Kapten susun lineup &amp; pertukaran pemain setiap perlawanan dari portal pelajar (tab Pertandingan).</p><div data-lineups></div>' +
      '<div class="sec-title"><h2 style="font-size:28px">Tambah pemain terus</h2></div>' +
      '<div class="checks">' + (pool.length ? pool.map(function (s) {
        return '<label><input type="checkbox" value="' + esc(s.StudentID) + '"' + (s.eligible ? '' : ' disabled') + '> ' + esc(s.IGN) + ' <span class="muted small">' + esc(s.Role) + (s.eligible ? '' : ' · disekat') + '</span></label>';
      }).join('') : '<span class="muted small">Semua ahli divisyen ini sudah dalam senarai</span>') + '</div>' +
      '<label class="small" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" data-keb> Borang kebenaran ibu bapa untuk pertandingan ini sudah diterima (terus diluluskan). Jika tidak ditanda, pemain ditambah sebagai Minat.</label>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-addp>' + ic('plus') + ' Tambah pemain</button>' +
      (utamaIds.length ? '<button class="btn dark sm" data-addu>' + ic('star') + ' Tambah Skuad Utama (' + utamaIds.length + ')</button>' : '') + '</div>', { wide: true });
    A.call('LINEUPS', { tournId: tid }).then(function (ls) {
      var box = m.body.querySelector('[data-lineups]');
      if (!box || !ls.length) return;
      box.innerHTML = '<div class="sec-title"><h2 style="font-size:28px">Lineup kapten <small>' + ls.length + ' perlawanan</small></h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pasukan</th><th>Perlawanan</th><th>Utama</th><th>Simpanan</th><th>Pertukaran</th><th>Keputusan</th></tr></thead><tbody>' +
        ls.map(function (l) { return '<tr><td>' + esc(l.Pasukan || '—') + '</td><td><b>' + esc(l.Perlawanan) + '</b>' + (l.Lawan ? '<div class="small muted">vs ' + esc(l.Lawan) + '</div>' : '') + '</td><td class="small">' + esc(l.Utama.join(', ')) + '</td><td class="small">' + esc(l.Simpanan.join(', ') || '—') + '</td><td class="small">' + esc(l.Tukar || '—') + '</td><td>' + esc(l.Keputusan || '—') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }).catch(function () { });

    m.body.onclick = async function (e) {
      var tg = e.target;
      var sv = tg.closest('[data-save]');
      if (sv) {
        var tr = sv.closest('tr');
        var q = function (n) { return tr.querySelector('[name="' + n + '"]').value; };
        await busy(sv, function () { return A.call('SET_PENYERTAAN', { pid: tr.dataset.pid, Kebenaran: q('Kebenaran'), Status: q('Status'), Kedudukan: q('Kedudukan'), Skor: q('Skor'), Pasukan: q('Pasukan'), Kapten: q('Kapten') }); });
        toast('Disimpan'); await refresh(); return;
      }
      if (tg.closest('[data-addp]')) {
        var ids = Array.prototype.map.call(m.body.querySelectorAll('.checks input:checked'), function (x) { return x.value; });
        if (!ids.length) return toast('Pilih sekurang-kurangnya seorang', true);
        await busy(tg.closest('[data-addp]'), function () { return A.call('ADD_PENYERTAAN', { tournId: tid, studentIds: ids, kebenaran: m.body.querySelector('[data-keb]').checked }); });
        toast('Ditambah'); m.close(); await refresh(); peserta(tid); return;
      }
      var au = tg.closest('[data-addu]');
      if (au) {
        await busy(au, function () { return A.call('ADD_PENYERTAAN', { tournId: tid, studentIds: utamaIds, kebenaran: m.body.querySelector('[data-keb]').checked }); });
        toast(utamaIds.length + ' pemain Skuad Utama ditambah'); m.close(); await refresh(); peserta(tid); return;
      }
      var ce = tg.closest('[data-cert]');
      if (ce) {
        var cr = await busy(ce, function () { return A.call('CERTS', { tournId: tid }); });
        if (!cr.list.length) return toast('Tiada peserta berstatus Selesai. Kemas kini status & kedudukan dahulu.', true);
        var old = ce.innerHTML;
        ce.disabled = true;
        try {
          await window.KageSijil.generate(cr.list.map(function (p) { return { nama: p.NamaPenuh, ign: p.IGN, divisyen: p.Divisyen, kedudukan: p.Kedudukan, pasukan: p.Pasukan, kod: p.kod }; }),
            cr.tour, { penandatangan: cr.penandatangan, jawatan: cr.jawatan }, 'Sijil_' + cr.tour.Nama,
            function (i, n) { ce.textContent = 'Menjana ' + i + '/' + n + '...'; });
          toast(cr.list.length + ' sijil dijana');
        } catch (er) { toast(er.message, true); }
        finally { ce.disabled = false; ce.innerHTML = old; }
        return;
      }
      var x = tg.closest('[data-x]');
      if (x) {
        var incl = m.body.querySelector('[data-incl]').checked;
        var r = await busy(x, function () { return A.call('EXPORT_TOURNAMENT', { tournId: tid, includeMinat: incl }); });
        if (!r.rows.length) return toast('Tiada pemain disahkan untuk dieksport', true);
        var cols = [['Pasukan', 'Pasukan'], ['NamaPenuh', 'Nama Penuh'], ['IGN', 'IGN'], ['GameID', 'ID Game'], ['Role', 'Role'], ['RankTertinggi', 'Rank Tertinggi'], ['IC', 'No IC'], ['TarikhLahir', 'Tarikh Lahir'], ['Umur', 'Umur'], ['Kelas', 'Kelas'], ['TelPelajar', 'Tel Pelajar'], ['TelIbuBapa', 'Tel Ibu Bapa'], ['Email', 'Emel'], ['Kebenaran', 'Kebenaran Ibu Bapa'], ['Status', 'Status']];
        if (x.dataset.x === 'csv') { downloadCSV('Pendaftaran_' + r.tournament, r.rows, cols); toast('CSV dimuat turun (' + r.rows.length + ' pemain)'); }
        else { await copyTSV(r.rows, cols); toast('Disalin. Tampal terus dalam Google Sheet.'); }
      }
    };
  }

  /* ---------- Latihan & semakan SS ---------- */
  var LAT_FIELDS = [
    { k: 'Tajuk', l: 'Tajuk latihan', req: 1, full: 1 },
    { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(true) },
    { k: 'Minggu', l: 'Minggu', ph: 'cth: Minggu 49' },
    { k: 'TarikhAkhir', l: 'Tarikh akhir hantar', t: 'date', req: 1 },
    { k: 'XP', l: 'XP bila lulus (0-100)', t: 'number', def: '10' },
    { k: 'Arahan', l: 'Arahan (apa perlu buat & SS apa perlu hantar)', t: 'textarea', full: 1, req: 1 }
  ];

  function aLatihan(view) {
    var a = ST.adm;
    var pend = a.hantaran.filter(function (h) { return h.Status === 'Menunggu'; }).sort(function (x, y) { return x.TarikhHantar < y.TarikhHantar ? -1 : 1; });
    var lat = a.latihan.slice().sort(function (x, y) { return x.TarikhAkhir < y.TarikhAkhir ? 1 : -1; });
    view.innerHTML = '<div class="sec-title" style="margin-top:0"><h2>Semakan SS <small>' + pend.length + ' menunggu</small></h2></div>' +
      (pend.length ? '<div class="grid g2">' + pend.map(function (h) {
        var url = safeUrl(h.url);
        return '<div class="card" data-hid="' + esc(h.HID) + '"><div class="row between"><b>' + esc(h.IGN) + '</b><span class="chip">' + esc(gameName(h.Divisyen)) + '</span></div>' +
          '<div class="small muted">' + esc(h.Tajuk) + ' · ' + esc(fmtD(h.TarikhHantar)) + '</div>' +
          (h.Catatan ? '<p class="small" style="margin:6px 0">"' + esc(h.Catatan) + '"</p>' : '') +
          (A.demo ? '<p class="small muted">(Mod demo: fail SS tak disimpan)</p>' : (url ? '<button class="btn dark xs" data-ssv="' + esc(h.HID) + '" style="margin:6px 0">' + ic('eye') + ' Lihat SS</button>' : '')) +
          '<input class="inp" data-komen placeholder="Komen ringkas (pilihan)" style="margin:8px 0">' +
          '<div class="row"><button class="btn green xs" data-rv="Lulus">' + ic('check') + ' Lulus</button><button class="btn red xs" data-rv="Ditolak">Tolak</button></div></div>';
      }).join('') + '</div>' : '<div class="empty">Tiada SS menunggu. Bagus.</div>') +
      '<div class="toolbar" style="margin-top:28px"><h2 style="font-size:36px">Latihan mingguan</h2><button class="btn sm" data-add>' + ic('plus') + ' Latihan baharu</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Latihan</th><th>Div</th><th>Tarikh akhir</th><th>XP</th><th>Hantaran</th><th></th></tr></thead><tbody>' +
      (lat.length ? lat.map(function (l) {
        var hs = a.hantaran.filter(function (h) { return h.LatihanID === l.LatihanID; });
        var lu = hs.filter(function (h) { return h.Status === 'Lulus'; }).length, mn = hs.filter(function (h) { return h.Status === 'Menunggu'; }).length;
        return '<tr><td><b>' + esc(l.Tajuk) + '</b><div class="small muted">' + esc(l.Minggu) + '</div></td><td>' + esc(gameName(l.Divisyen)) + '</td><td>' + esc(fmtD(l.TarikhAkhir)) + '</td><td>' + esc(l.XP) + '</td>' +
          '<td><span class="chip green">' + lu + ' lulus</span> ' + (mn ? '<span class="chip or">' + mn + ' menunggu</span>' : '') + '</td>' +
          '<td class="act"><button class="btn dark xs" data-who="' + esc(l.LatihanID) + '" title="Siapa dah hantar">' + ic('eye') + '</button> <button class="btn dark xs" data-ed="' + esc(l.LatihanID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-del="' + esc(l.LatihanID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="6"><div class="empty">Belum ada latihan</div></td></tr>') + '</tbody></table></div>';

    view.onclick = async function (e) {
      var t = e.target;
      var sv = t.closest('[data-ssv]');
      if (sv) {
        var mm = modal('Screenshot latihan', '<div class="lb-img"><div class="spin"></div></div>', { wide: true });
        A.call('SS_VIEW', { hid: sv.dataset.ssv }).then(function (r) {
          var bx = mm.body.querySelector('.lb-img'); bx.textContent = '';
          var im = document.createElement('img'); if (String(r.data).indexOf('data:image/') === 0) im.src = r.data; bx.appendChild(im);
        }).catch(function (er) { mm.body.querySelector('.lb-img').textContent = er.message; });
        return;
      }
      var rv = t.closest('[data-rv]');
      if (rv) {
        var card = rv.closest('[data-hid]');
        await busy(rv, function () { return A.call('REVIEW_SS', { hid: card.dataset.hid, Status: rv.dataset.rv, komen: card.querySelector('[data-komen]').value }); });
        toast(rv.dataset.rv === 'Lulus' ? 'Lulus, XP diberi' : 'Ditolak'); refresh(); return;
      }
      if (t.closest('[data-add]')) return editEnt('Latihan', { Divisyen: defDiv(), XP: '10' });
      var ed = t.closest('[data-ed]');
      if (ed) return editEnt('Latihan', a.latihan.filter(function (x) { return x.LatihanID === ed.dataset.ed; })[0]);
      var dl = t.closest('[data-del]');
      if (dl) return delEnt('Latihan', dl.dataset.del, 'Padam latihan ini? Semua hantaran SS untuk latihan ini juga dipadam (XP berkaitan hilang).');
      var w = t.closest('[data-who]');
      if (w) {
        var l = a.latihan.filter(function (x) { return x.LatihanID === w.dataset.who; })[0];
        var hs = a.hantaran.filter(function (h) { return h.LatihanID === l.LatihanID; });
        var done = hs.map(function (h) { return h.StudentID; });
        var belum = a.students.filter(function (s) { return s.Status !== 'Alumni' && (l.Divisyen === 'SEMUA' || s.Divisyen === l.Divisyen) && done.indexOf(s.StudentID) < 0; });
        modal(l.Tajuk, '<h3 style="font-size:22px">Sudah hantar (' + hs.length + ')</h3>' + hs.map(function (h) { return '<div class="member"><b>' + esc(h.IGN) + '</b>' + statusChip(h.Status) + '</div>'; }).join('') +
          '<h3 style="font-size:22px;margin-top:16px">Belum hantar (' + belum.length + ')</h3><div class="row">' + belum.map(function (s) { return '<span class="chip">' + esc(s.IGN) + '</span>'; }).join('') + '</div>');
      }
    };
  }

  /* ---------- Entiti generik: Pasukan, Sekatan, Organisasi ---------- */
  function studentOpts(div) {
    return ST.adm.students.filter(function (s) { return s.Status !== 'Alumni' && (!div || div === 'SEMUA' || s.Divisyen === div); })
      .map(function (s) { return [s.StudentID, s.IGN + ' (' + (s.Role || '-') + ')']; });
  }
  var ENT = {
    Pertandingan: { key: 'TournID', fields: TOUR_FIELDS, title: 'pertandingan' },
    Latihan: { key: 'LatihanID', fields: LAT_FIELDS, title: 'latihan' },
    Pasukan: {
      key: 'TeamID', list: 'pasukan', title: 'pasukan', addDefault: { Divisyen: 'MLBB', Jenis: 'Pasukan Dalaman' },
      fields: function (d) {
        return [
          { k: 'NamaPasukan', l: 'Nama pasukan', req: 1 },
          { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(false), rerender: 1 },
          { k: 'Jenis', l: 'Jenis', t: 'select', o: ['Pasukan Dalaman', 'Pasukan Kejohanan', 'Simpanan'], hint: 'Pasukan di sini tiada kapten. Kumpulan tetap (ALPHA/BETA/CHARLIE/DELTA) dan Skuad Utama diurus di bahagian atas tab ini. Pasukan bernama "KAGE ALPHA ..." dsb. akan ditukar jadi kumpulan tetap bila klik Sediakan / kemas kini kumpulan.' },
          { k: 'Catatan', l: 'Catatan (jadual latihan dsb.)' },
          { k: 'Ahli', l: 'Ahli pasukan', t: 'checks', full: 1, o: function () { return studentOpts(d.Divisyen); } }
        ];
      },
      cols: [['NamaPasukan', 'Pasukan', function (r) { return '<b>' + esc(r.NamaPasukan) + '</b>'; }], ['Divisyen', 'Div', function (r) { return esc(gameName(r.Divisyen)); }], ['Jenis', 'Jenis'],
        ['Ahli', 'Ahli', function (r) { return String(r.Ahli || '').split(',').filter(String).map(function (id) { var s = ST.adm.students.filter(function (x) { return x.StudentID === id; })[0]; return '<span class="chip">' + esc(s ? s.IGN : id) + '</span>'; }).join(' '); }]]
    },
    Sekatan: {
      key: 'SID', list: 'sekatan', title: 'sekatan', addDefault: { Aktif: 'Ya' },
      note: 'Sekatan menghalang pelajar daftar pertandingan, tapi mereka masih boleh berlatih dan kumpul XP. Pelajar nampak kategori & sebab dalam portal mereka, jadi tulis sebab dengan berhemah.',
      fields: [
        { k: 'StudentID', l: 'Pelajar', t: 'select', o: function () { return [['', '— pilih —']].concat(studentOpts()); }, req: 1, full: 1 },
        { k: 'Kategori', l: 'Kategori', t: 'select', o: CFG.KATEGORI_SEKATAN, req: 1 },
        { k: 'Aktif', l: 'Aktif?', t: 'select', o: ['Ya', 'Tidak'] },
        { k: 'TarikhMula', l: 'Mula', t: 'date' },
        { k: 'TarikhTamat', l: 'Tamat (kosong = sehingga dibatalkan)', t: 'date' },
        { k: 'Sebab', l: 'Sebab / syarat untuk ditarik balik (dilihat pelajar)', t: 'textarea', full: 1 }
      ],
      cols: [['IGN', 'Pelajar', function (r) { return '<b>' + esc(r.IGN) + '</b>'; }], ['Kategori', 'Kategori'], ['Sebab', 'Sebab'], ['TarikhMula', 'Mula', function (r) { return esc(fmtD(r.TarikhMula)); }], ['TarikhTamat', 'Tamat', function (r) { return esc(fmtD(r.TarikhTamat) || '—'); }], ['Aktif', 'Aktif', function (r) { return statusChip(r.Aktif); }], ['DitetapkanOleh', 'Oleh']]
    },
    Organisasi: {
      key: 'OID', list: 'organisasi', title: 'jawatan', addDefault: { Divisyen: 'SEMUA', Susunan: '5' },
      note: 'Susunan: 1-2 = baris atas (penasihat, pengerusi), 3-4 = baris tengah, 5+ = baris bawah. Untuk ahli pelajar, guna IGN atau nama panggilan.',
      fields: [
        { k: 'Jawatan', l: 'Jawatan', req: 1, list: CFG.JAWATAN },
        { k: 'Nama', l: 'Nama dipaparkan', req: 1 },
        { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(true) },
        { k: 'Susunan', l: 'Susunan', t: 'number' }
      ],
      cols: [['Susunan', '#'], ['Jawatan', 'Jawatan', function (r) { return '<b>' + esc(r.Jawatan) + '</b>'; }], ['Nama', 'Nama'], ['Divisyen', 'Div', function (r) { return esc(gameName(r.Divisyen)); }]]
    }
  };

  /* ---------- Kumpulan tetap & Skuad Utama (admin) ---------- */
  async function aPasukan(view) {
    view.innerHTML = spinner();
    var ov, props;
    try { ov = await A.call('TEAMS_OVERVIEW'); props = await A.call('SQUAD_PROPOSALS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var div = scopeDiv() || ST.pkDiv || 'MLBB', o = ov[div] || { cap: 0, calon: [], liga: [] }, cap = o.cap;
    var all = ST.adm.pasukan.filter(function (p) { return p.Divisyen === div; });
    var groups = all.filter(function (p) { return p.Jenis === 'Kumpulan'; }).sort(function (a, b) { return String(a.Kod).localeCompare(String(b.Kod)); });
    var utama = all.filter(function (p) { return p.Jenis === 'Skuad Utama'; })[0];
    var lain = all.filter(function (p) { return p.Jenis !== 'Kumpulan' && p.Jenis !== 'Skuad Utama'; });
    var byId = {}, sk = {}, pos = {}, inG = {};
    ST.adm.students.forEach(function (x) { byId[x.StudentID] = x; });
    o.calon.forEach(function (c) { sk[c.StudentID] = c; });
    o.liga.forEach(function (r, i) { pos[r.TeamID] = i + 1; });
    var gOf = {};
    groups.forEach(function (g) { ids(g).forEach(function (id) { inG[id] = g.NamaPasukan; gOf[id] = g; }); });
    function card(id, w) {
      var x = byId[id] || {}, c = sk[id] || {}, g = gOf[id];
      return pcard({ IGN: x.IGN || id, NamaPenuh: x.NamaPenuh, GameID: x.GameID, Role: x.Role, RankTertinggi: x.RankTertinggi, Divisyen: div,
        kumpulan: g ? g.NamaPasukan : '', kod: g ? g.Kod : '', kapten: !!(g && g.Kapten === id), utama: inUtama(id), skor: c.skor || 0, kda: c.kda || 0,
        winRate: c.winRate || 0, hadir: c.hadir || 0, xp: c.xp || 0, level: c.level || '', main: c.main || 0, mvp: c.mvp || 0, heroUtama: c.heroUtama || [], heroKump: c.heroKump || [],
        layak: c.layak !== false, foto: fotoOf(id) }, w || 170);
    }
    var bebas = ST.adm.students.filter(function (x) { return x.Status !== 'Alumni' && x.Divisyen === div && !inG[x.StudentID]; });
    function ids(t) { return String(t.Ahli || '').split(',').filter(String); }
    function nm(id) { return byId[id] ? byId[id].IGN : id; }
    function inUtama(id) { return utama && ids(utama).indexOf(id) >= 0; }
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Kumpulan & Skuad Utama</h2><div class="row"><div class="arena-filter" style="margin:0">' +
      gameKeys().map(function (g) { return '<button data-div="' + g + '" class="' + (div === g ? 'on' : '') + '">' + esc(CFG.GAMES[g].short) + '</button>'; }).join('') +
      '</div><button class="btn sm" data-setup>' + ic('users') + ' Sediakan / kemas kini kumpulan</button></div></div>' +
      '<p class="small muted" style="margin-top:-4px">Setiap divisyen ada 4 kumpulan tetap (ALPHA, BETA, CHARLIE, DELTA) dan satu Skuad Utama, maksimum ' + esc(cap) + ' ahli setiap satu. Kapten susun ahli kumpulan sendiri dari portal pelajar; pengurus cadang ahli Skuad Utama dan guru penasihat luluskan. Nama khas ditukar di Tetapan, kemudian klik Sediakan untuk namakan semula.</p>' +
      (!groups.length && !utama ? '<div class="empty">Kumpulan ' + esc(gameName(div)) + ' belum disediakan. Klik <b>Sediakan / kemas kini kumpulan</b>.</div>' :
      // Skuad Utama
      '<div class="card team glow" style="overflow:hidden;margin-bottom:16px">' + gwm(div, 'wm-side') + '<div class="side">UTAMA</div><div class="body">' +
        '<div class="row between"><h3 style="margin:0">' + esc(utama ? utama.NamaPasukan : 'Skuad Utama') + ' <small class="muted">' + (utama ? ids(utama).length : 0) + '/' + esc(cap) + '</small></h3>' +
        (utama ? (isSuper() ? '<button class="btn sm" data-utama>' + ic('star') + ' Pilih Skuad Utama</button>' : '<button class="btn sm" data-prop>' + ic('star') + ' Cadang perubahan</button>') : '') + '</div>' +
        '<div class="small muted">First choice untuk kejohanan besar. Pilih berdasarkan skor prestasi (30% ' + esc(sl(div).metric) + ' scrim, 20% win rate, 25% kehadiran, 25% XP).</div>' +
        (utama && ids(utama).length ? '<div class="pcards" style="margin-top:12px">' + ids(utama).map(function (id) { return card(id, 160); }).join('') + '</div>' : '<div class="empty" style="margin-top:8px">Belum dipilih.</div>') + '</div></div>' +
      propHtml() +
      // Kumpulan
      groups.map(function (g) {
        var m = ids(g);
        return '<div class="grp-head"><div><h3>' + glogo(div, 'c') + ' ' + esc(g.NamaPasukan) + '</h3><div class="small muted">' + m.length + '/' + esc(cap) + ' ahli · Kapten: ' + (g.Kapten ? esc(nm(g.Kapten)) : '<span style="color:var(--red)">belum dilantik</span>') + (g.Catatan ? ' · ' + esc(g.Catatan) : '') + '</div></div>' +
          '<span class="row" style="gap:6px">' + (pos[g.TeamID] ? '<span class="chip">Liga #' + pos[g.TeamID] + '</span>' : '') + '<button class="btn dark xs" data-gcap="' + esc(g.TeamID) + '">Kapten</button><button class="btn dark xs" data-ged="' + esc(g.TeamID) + '">' + ic('edit') + ' Ahli</button></span></div>' +
          (m.length ? '<div class="pcards">' + m.map(function (id) { return card(id); }).join('') + '</div>' : '<div class="empty">Tiada ahli. Klik <b>Kapten</b> untuk lantik kapten (dia akan susun ahli sendiri), atau klik <b>Ahli</b> untuk isi terus.</div>');
      }).join('') +
      '<div class="grid g2" style="margin-top:22px"><div class="card"><h3>Pemain bebas <small class="muted">' + bebas.length + '</small></h3><p class="small muted" style="margin-top:-6px">Belum ada kumpulan. Kapten boleh ambil mereka.</p>' +
        (bebas.length ? bebas.map(function (x) { return '<span class="chip" style="margin:0 6px 6px 0">' + esc(x.IGN) + ' · ' + esc(x.Role || '—') + '</span>'; }).join('') : '<div class="small muted">Semua ahli sudah ada kumpulan.</div>') + '</div>' +
        '<div class="card"><h3>Liga dalaman</h3>' + ligaTable(o.liga, div, '') + '</div></div>') +
      '<div class="sec-title"><h2>Pasukan lain <small>Pasukan khas kejohanan / simpanan</small></h2><button class="btn dark sm" data-add>' + ic('plus') + ' Tambah</button></div>' +
      (lain.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pasukan</th><th>Jenis</th><th>Ahli</th><th></th></tr></thead><tbody>' + lain.map(function (r) {
        return '<tr><td><b>' + esc(r.NamaPasukan) + '</b></td><td>' + esc(r.Jenis) + '</td><td>' + ids(r).map(function (id) { return '<span class="chip">' + esc(nm(id)) + '</span>'; }).join(' ') + '</td>' +
          '<td class="act"><button class="btn dark xs" data-led="' + esc(r.TeamID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-ldel="' + esc(r.TeamID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="small muted">Tiada.</div>');

    function team(id) { return all.filter(function (t) { return t.TeamID === id; })[0]; }
    async function saveTeam(t, patch) {
      await A.call('SAVE_ENTITY', { entity: 'Pasukan', data: Object.assign({}, t, patch) });
      await loadAdmin(true);
    }
    view.onclick = async function (e) {
      var t = e.target;
      var dv = t.closest('[data-div]'); if (dv) { ST.pkDiv = dv.dataset.div; return aPasukan(view); }
      var su = t.closest('[data-setup]');
      if (su) {
        var r = await busy(su, function () { return A.call('TEAMS_SETUP', { divisyen: div }); });
        toast(r.dicipta + ' dicipta, ' + r.dinamaSemula + ' dinamakan semula'); return loadAdmin(true);
      }
      if (t.closest('[data-add]')) return editEnt('Pasukan', { Divisyen: div, Jenis: 'Pasukan Dalaman' });
      var le = t.closest('[data-led]'); if (le) return editEnt('Pasukan', team(le.dataset.led));
      var ld = t.closest('[data-ldel]'); if (ld) return delEnt('Pasukan', ld.dataset.ldel, 'Padam pasukan ini?');
      var ge = t.closest('[data-ged]');
      if (ge) {
        var g = team(ge.dataset.ged);
        return openForm({
          title: 'Ahli ' + g.NamaPasukan, data: { Ahli: g.Ahli, Catatan: g.Catatan }, wide: true,
          fields: [
            { k: 'Ahli', l: 'Ahli (maksimum ' + cap + ')', t: 'checks', full: 1, o: function () {
              return ST.adm.students.filter(function (x) { return x.Status !== 'Alumni' && x.Divisyen === div && (!inG[x.StudentID] || inG[x.StudentID] === g.NamaPasukan); })
                .map(function (x) { return [x.StudentID, x.IGN + ' · ' + (x.Role || '-') + ' · skor ' + ((sk[x.StudentID] || {}).skor || 0)]; });
            }, hint: 'Hanya pemain bebas dan ahli kumpulan ini dipaparkan. Seorang pemain hanya dalam satu kumpulan.' },
            { k: 'Catatan', l: 'Catatan (pilihan)' }
          ],
          onSave: async function (vals) { await saveTeam(g, vals); toast('Kumpulan disimpan'); }
        });
      }
      var gc = t.closest('[data-gcap]');
      if (gc) {
        var g2 = team(gc.dataset.gcap);
        var mem = ids(g2);
        var penuh = mem.length >= Number(cap);
        var bebasOpt = penuh ? [] : bebas.slice().sort(function (a, b) { return ((sk[b.StudentID] || {}).skor || 0) - ((sk[a.StudentID] || {}).skor || 0); })
          .map(function (x) { return [x.StudentID, x.IGN + ' · pemain bebas · skor ' + ((sk[x.StudentID] || {}).skor || 0)]; });
        return openForm({
          title: 'Kapten ' + g2.NamaPasukan, data: { Kapten: g2.Kapten },
          fields: [{ k: 'Kapten', l: 'Kapten', t: 'select', o: [['', '— tiada —']].concat(mem.map(function (id) { return [id, nm(id) + ' · ahli']; }), bebasOpt),
            hint: 'Pilih ahli kumpulan, atau pemain bebas (dia akan dimasukkan ke kumpulan ini sekali).' + (penuh ? ' Kumpulan penuh, jadi hanya ahli sedia ada dipaparkan.' : '') + ' Kapten boleh tambah dan keluarkan ahli dari portal pelajar.' }],
          onSave: async function (vals) { await A.call('TEAM_SET_CAPTAIN', { teamId: g2.TeamID, studentId: vals.Kapten }); toast('Kapten dikemas kini'); await loadAdmin(true); }
        });
      }
      if (t.closest('[data-utama]')) return utamaModal();
      if (t.closest('[data-prop]')) return propForm();
      var dc = t.closest('[data-dec]');
      if (dc) {
        var lulus = dc.dataset.v === 'Diluluskan';
        return openForm({ title: (lulus ? 'Luluskan' : 'Tolak') + ' cadangan', data: {}, fields: [{ k: 'komen', l: 'Komen kepada pengurus (pilihan)', t: 'textarea', full: 1 }],
          onSave: async function (v) { await A.call('DECIDE_SQUAD', { id: dc.dataset.dec, keputusan: dc.dataset.v, komen: v.komen }); toast(lulus ? 'Diluluskan, Skuad Utama dikemas kini' : 'Cadangan ditolak'); await loadAdmin(true); } });
      }
      var cx = t.closest('[data-pcan]');
      if (cx) { if (!(await confirmBox('Tarik balik cadangan ini?', 'Tarik balik'))) return; await A.call('CANCEL_PROPOSAL', { id: cx.dataset.pcan }); toast('Ditarik balik'); return loadAdmin(true); }
    };

    function propHtml() {
      var mine = props.filter(function (c) { return c.Divisyen === div; });
      var pend = mine.filter(function (c) { return c.Status === 'Menunggu'; }), done = mine.filter(function (c) { return c.Status !== 'Menunggu'; }).slice(0, 5);
      if (!mine.length) return isSuper() ? '' : '<p class="small muted" style="margin:-6px 0 16px">Nak ubah Skuad Utama? Klik <b>Cadang perubahan</b> dan tulis justifikasi. Guru penasihat akan luluskan.</p>';
      function row(c) {
        var st = c.Status === 'Menunggu' ? '<span class="chip or">Menunggu</span>' : c.Status === 'Diluluskan' ? '<span class="chip green">Diluluskan</span>' : '<span class="chip red">Ditolak</span>';
        return '<div class="member" style="align-items:flex-start"><div style="flex:1"><b>' + esc(c.IGN) + '</b> <span class="chip ' + (c.Tindakan === 'Masuk' ? 'green' : 'red') + '" style="font-size:10px;padding:1px 7px">' + (c.Tindakan === 'Masuk' ? '+ Masuk' : '− Keluar') + '</span> ' + st +
          '<div class="small muted">' + esc(c.Role || '') + ' · skor ' + esc(c.skor) + ' · ' + esc(sl(div).metric) + ' ' + esc(c.kda) + ' · hadir ' + esc(c.hadirPct) + '%' + (c.layak ? '' : ' · <span style="color:var(--red)">disekat</span>') + ' · oleh ' + esc(c.DicadangOleh) + ', ' + esc(fmtD(c.Tarikh)) + '</div>' +
          '<div style="margin-top:4px;white-space:pre-line">' + esc(c.Justifikasi) + '</div>' + (c.KomenGuru ? '<div class="small" style="margin-top:4px"><b>Guru:</b> ' + esc(c.KomenGuru) + '</div>' : '') + '</div>' +
          (c.Status === 'Menunggu' ? '<span class="row" style="gap:6px;flex-shrink:0">' + (isSuper() ? '<button class="btn xs" data-dec="' + esc(c.CID) + '" data-v="Diluluskan">' + ic('check') + ' Lulus</button><button class="btn dark xs" data-dec="' + esc(c.CID) + '" data-v="Ditolak">' + ic('x') + ' Tolak</button>' : '') +
            (!isSuper() ? '<button class="btn dark xs" data-pcan="' + esc(c.CID) + '">Tarik balik</button>' : '') + '</span>' : '') + '</div>';
      }
      return '<div class="card" style="margin-bottom:16px"><h3>Cadangan Skuad Utama <small class="muted">' + pend.length + ' menunggu</small></h3>' +
        (pend.length ? pend.map(row).join('') : '<div class="small muted">Tiada cadangan menunggu.</div>') +
        (done.length ? '<div class="small muted" style="margin:12px 0 4px;text-transform:uppercase;letter-spacing:.06em;font-size:10px">Keputusan terkini</div>' + done.map(row).join('') : '') + '</div>';
    }

    function propForm() {
      var cur = ids(utama);
      var calon = o.calon.slice();
      openForm({
        title: 'Cadang perubahan ' + utama.NamaPasukan, data: { Tindakan: cur.length < cap ? 'Masuk' : 'Keluar' }, wide: true,
        fields: function (d) {
          var opt = d.Tindakan === 'Keluar' ? cur.map(function (id) { var c = sk[id] || {}; return [id, nm(id) + ' · skor ' + (c.skor || 0) + ' · hadir ' + (c.hadir || 0) + '%']; })
            : calon.filter(function (c) { return cur.indexOf(c.StudentID) < 0; }).map(function (c) { return [c.StudentID, c.IGN + ' · ' + (c.Role || '-') + ' · skor ' + c.skor + (c.layak ? '' : ' · disekat')]; });
          return [
            { k: 'Tindakan', l: 'Cadangan', t: 'select', o: [['Masuk', 'Masukkan ke Skuad Utama'], ['Keluar', 'Keluarkan dari Skuad Utama']], rerender: 1 },
            { k: 'studentId', l: 'Pemain', t: 'select', req: 1, o: [['', '— pilih —']].concat(opt), hint: d.Tindakan === 'Masuk' ? 'Disusun ikut skor prestasi. Skuad sekarang ' + cur.length + '/' + cap + (cur.length >= cap ? ': penuh, jadi guru perlu luluskan satu cadangan keluar dahulu.' : '.') : '' },
            { k: 'justifikasi', l: 'Justifikasi', t: 'textarea', req: 1, full: 1, ph: 'Kenapa? cth: kehadiran penuh 4 minggu, KDA scrim naik dari 2.1 ke 3.4, boleh main dua role' }
          ];
        },
        onSave: async function (v) { await A.call('PROPOSE_SQUAD', { studentId: v.studentId, tindakan: v.Tindakan, justifikasi: v.justifikasi }); toast('Cadangan dihantar kepada guru penasihat'); await loadAdmin(true); }
      });
    }

    function utamaModal() {
      var cur = ids(utama);
      var m = modal('Pilih ' + utama.NamaPasukan, '<p class="small muted" style="margin-top:0">Calon disusun ikut skor prestasi. Pilih maksimum <b>' + esc(cap) + '</b> pemain (' + (cap - 1) + ' utama + 1 simpanan). Pemain disekat tidak boleh dipilih.</p>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>#</th><th>Pemain</th><th>Kumpulan</th><th>Skor</th><th>' + esc(sl(div).metric) + '</th><th>Win %</th><th>Hadir</th><th>XP</th></tr></thead><tbody>' +
        o.calon.map(function (c, i) {
          var on = cur.indexOf(c.StudentID) >= 0;
          return '<tr><td><input type="checkbox" value="' + esc(c.StudentID) + '"' + (on ? ' checked' : '') + (c.layak || on ? '' : ' disabled') + '></td><td>' + (i + 1) + '</td><td><b>' + esc(c.IGN) + '</b>' + (c.layak ? '' : ' <span class="chip red" style="font-size:10px">Disekat</span>') + '<div class="small muted">' + esc(c.Role || '') + '</div></td>' +
            '<td class="small">' + esc((inG[c.StudentID] || '—').replace(/^KAGE /, '')) + '</td><td><b style="color:var(--ort)">' + esc(c.skor) + '</b></td><td>' + esc(c.kda) + '</td><td>' + esc(c.winRate) + '%</td><td>' + esc(c.hadir) + '%</td><td>' + esc(c.xp) + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="row between" style="margin-top:12px"><span class="small" data-cnt></span><button class="btn" data-save>Simpan Skuad Utama</button></div><div class="err" data-err></div>', { wide: true });
      function picked() { return Array.prototype.map.call(m.body.querySelectorAll('tbody input:checked'), function (x) { return x.value; }); }
      function upd() { var n = picked().length; var el = m.body.querySelector('[data-cnt]'); el.textContent = n + '/' + cap + ' dipilih'; el.style.color = n > cap ? 'var(--red)' : ''; }
      upd();
      m.body.onchange = upd;
      m.body.querySelector('[data-save]').onclick = async function () {
        var p2 = picked();
        if (p2.length > cap) { m.body.querySelector('[data-err]').textContent = 'Maksimum ' + cap + ' pemain'; return; }
        try { await busy(this, function () { return saveTeam(utama, { Ahli: p2.join(',') }); }); m.close(); toast('Skuad Utama disimpan'); }
        catch (er) { m.body.querySelector('[data-err]').textContent = er.message; }
      };
    }
  }

  function aEntity(view) {
    var name = { pasukan: 'Pasukan', sekatan: 'Sekatan', organisasi: 'Organisasi' }[ST.tab];
    var e = ENT[name];
    var rows = ST.adm[e.list].slice();
    if (name === 'Organisasi') rows.sort(function (a, b) { return (+a.Susunan || 99) - (+b.Susunan || 99); });
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">' + esc(name) + '</h2><button class="btn sm" data-add>' + ic('plus') + ' Tambah ' + esc(e.title) + '</button></div>' +
      (e.note ? '<p class="small muted" style="margin-top:-4px">' + esc(e.note) + '</p>' : '') +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + e.cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r) {
        return '<tr>' + e.cols.map(function (c) { return '<td>' + (c[2] ? c[2](r) : esc(r[c[0]])) + '</td>'; }).join('') +
          '<td class="act"><button class="btn dark xs" data-ed="' + esc(r[e.key]) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-del="' + esc(r[e.key]) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="' + (e.cols.length + 1) + '"><div class="empty">Tiada rekod</div></td></tr>') + '</tbody></table></div>';
    view.onclick = function (ev) {
      var t = ev.target;
      if (t.closest('[data-add]')) return editEnt(name, Object.assign({}, e.addDefault || {}));
      var ed = t.closest('[data-ed]');
      if (ed) return editEnt(name, rows.filter(function (r) { return r[e.key] === ed.dataset.ed; })[0]);
      var dl = t.closest('[data-del]');
      if (dl) delEnt(name, dl.dataset.del, 'Padam rekod ini?');
    };
  }

  function editEnt(name, data) {
    var e = ENT[name];
    var isNew = !data[e.key];
    openForm({
      title: (isNew ? 'Tambah ' : 'Edit ') + e.title, data: data, fields: e.fields, wide: name === 'Pasukan' || name === 'Pertandingan',
      onSave: async function (vals) {
        await A.call('SAVE_ENTITY', { entity: name, data: vals });
        toast('Disimpan'); await refresh();
      }
    });
  }
  function fotoOf(sid) {
    var m = (ST.adm.media || []).filter(function (x) { return x.Jenis === 'Pemain' && x.RujukanID === sid; })[0];
    return m ? m.MediaID : '';
  }

  /* ---------- Akademik (superadmin sahaja) ---------- */
  ENT.Akademik = {
    key: 'AKID', list: 'akademik', title: 'rekod akademik', addDefault: { Penggal: 'Penggal I' },
    fields: [
      { k: 'Penggal', l: 'Penggal / peperiksaan', req: 1, list: ['Penggal I', 'Penggal II', 'PPT', 'PAT', 'SPM Percubaan'] },
      { k: 'Tajuk', l: 'Perkara', req: 1, full: 1, ph: 'cth: Lulus semua subjek teras' },
      { k: 'Nilai', l: 'Nilai', ph: 'cth: 15' },
      { k: 'Jumlah', l: 'Daripada (pilihan)', ph: 'cth: 22' },
      { k: 'Susunan', l: 'Susunan', t: 'number' },
      { k: 'Catatan', l: 'Catatan', full: 1 }
    ],
    cols: [['Penggal', 'Penggal'], ['Tajuk', 'Perkara', function (r) { return '<b>' + esc(r.Tajuk) + '</b>'; }], ['Nilai', 'Nilai', function (r) { return esc(r.Nilai) + (r.Jumlah ? ' / ' + esc(r.Jumlah) : ''); }], ['Catatan', 'Catatan']]
  };
  function aAkademik(view) {
    var sub = ST.akSub || 'markah';
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Akademik ahli</h2><div class="row arena-filter" style="margin:0">' +
      [['markah', 'Markah PPSA / PASA'], ['tetapan', 'Standard & penalti'], ['ringkasan', 'Ringkasan']].map(function (x) {
        return '<button data-sub="' + x[0] + '" class="' + (sub === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>';
      }).join('') + '</div></div>' +
      '<p class="small muted" style="margin-top:-4px">' + ic('lock') + ' Sulit: hanya superadmin nampak bahagian ini. Pelajar hanya nampak penalti XP mereka sendiri (subjek yang bawah standard), bukan markah penuh.</p><div id="aksub"></div>';
    view.querySelector('.toolbar').onclick = function (e) { var b = e.target.closest('[data-sub]'); if (b) { ST.akSub = b.dataset.sub; aAkademik(view); } };
    var box = view.querySelector('#aksub');
    return ({ markah: akMarkah, tetapan: akTetapan, ringkasan: akRingkasan })[sub](box);
  }

  async function akMarkah(box) {
    box.innerHTML = spinner();
    var q = ST.akQ || { tahun: String(new Date().getFullYear()), jenis: 'PPSA', ting: '' };
    var r;
    try { r = await A.call('EXAMS', { tahun: q.tahun, jenis: q.jenis }); } catch (e) { box.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var cfg = r.settings, subs = String(cfg.SUBJEK).split(',').filter(String);
    var min = +cfg.MARKAH_MIN, pmin = +cfg.PURATA_MIN, ps = +cfg.PENALTI_SUBJEK, pp = +cfg.PENALTI_PURATA;
    var rows = r.rows.filter(function (x) { return !q.ting || String(x.Tingkatan) === q.ting; });
    box.innerHTML = '<div class="toolbar"><div class="row">' +
      '<input class="inp" id="ex-y" style="width:100px" value="' + esc(q.tahun) + '" inputmode="numeric">' +
      '<select class="inp" id="ex-j" style="width:120px"><option' + (q.jenis === 'PPSA' ? ' selected' : '') + '>PPSA</option><option' + (q.jenis === 'PASA' ? ' selected' : '') + '>PASA</option></select>' +
      '<select class="inp" id="ex-t" style="width:150px"><option value="">Semua tingkatan</option>' + ['1', '2', '3', '4', '5'].map(function (t) { return '<option value="' + t + '"' + (q.ting === t ? ' selected' : '') + '>Tingkatan ' + t + '</option>'; }).join('') + '</select>' +
      '</div><button class="btn sm" id="ex-save">' + ic('check') + ' Simpan markah</button></div>' +
      '<p class="small muted">Standard: setiap subjek ≥ ' + min + ' (−' + ps + ' XP setiap subjek gagal), purata ≥ ' + pmin + ' (−' + pp + ' XP). Kosongkan jika belum ada markah. Ubah standard di tab "Standard & penalti".</p>' +
      '<div class="tbl-wrap exam-grid"><table class="tbl"><thead><tr><th>Pelajar</th><th>Ting.</th>' + subs.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '<th>Purata</th><th>Penalti</th><th>Catatan</th></tr></thead><tbody>' +
      rows.map(function (x) {
        return '<tr data-sid="' + esc(x.StudentID) + '"><td><b>' + esc(x.IGN) + '</b><div class="small muted">' + esc(x.NamaPenuh) + '</div></td><td>' + esc(x.Tingkatan || '-') + '</td>' +
          subs.map(function (sb) { var v = x.markah[sb]; return '<td><input class="inp" data-sub="' + esc(sb) + '" inputmode="numeric" maxlength="3" value="' + esc(v === undefined ? '' : v) + '"></td>'; }).join('') +
          '<td class="avg">-</td><td class="pen">-</td><td><input class="inp" data-cat style="width:140px" value="' + esc(x.Catatan) + '"></td></tr>';
      }).join('') + '</tbody></table></div>';
    function calc(tr) {
      var sum = 0, n = 0, fail = 0;
      tr.querySelectorAll('[data-sub]').forEach(function (inp) {
        var v = inp.value.trim();
        inp.classList.remove('low');
        if (v === '' || isNaN(+v)) return;
        sum += +v; n++;
        if (+v < min) { fail++; inp.classList.add('low'); }
      });
      var avg = n ? Math.round(sum / n * 10) / 10 : null;
      var pen = n ? fail * ps + (avg < pmin ? pp : 0) : 0;
      tr.querySelector('.avg').textContent = avg === null ? '-' : avg;
      tr.querySelector('.pen').innerHTML = pen ? '<b style="color:var(--red)">−' + pen + ' XP</b>' : (n ? '<span class="chip green">OK</span>' : '-');
    }
    box.querySelectorAll('tbody tr').forEach(calc);
    box.querySelector('tbody').addEventListener('input', function (e) { var tr = e.target.closest('tr'); if (tr) calc(tr); });
    function reload() { ST.akQ = { tahun: box.querySelector('#ex-y').value.trim(), jenis: box.querySelector('#ex-j').value, ting: box.querySelector('#ex-t').value }; akMarkah(box); }
    box.querySelector('#ex-j').onchange = reload; box.querySelector('#ex-t').onchange = reload; box.querySelector('#ex-y').onchange = reload;
    box.querySelector('#ex-save').onclick = async function () {
      var data = Array.prototype.map.call(box.querySelectorAll('tbody tr'), function (tr) {
        var m = {};
        tr.querySelectorAll('[data-sub]').forEach(function (inp) { m[inp.dataset.sub] = inp.value.trim(); });
        return { StudentID: tr.dataset.sid, markah: m, Catatan: tr.querySelector('[data-cat]').value };
      });
      var res = await busy(this, function () { return A.call('SAVE_EXAMS', { tahun: box.querySelector('#ex-y').value.trim(), jenis: box.querySelector('#ex-j').value, rows: data }); });
      toast(res.saved + ' rekod disimpan. Penalti XP dikemas kini automatik.');
    };
  }

  async function akTetapan(box) {
    box.innerHTML = spinner();
    var r;
    try { r = await A.call('EXAMS', { jenis: 'PPSA' }); } catch (e) { box.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var c = r.settings;
    var fields = [
      { k: 'SUBJEK', l: 'Subjek dinilai (pisah dengan koma)', full: 1, hint: 'cth: BM,BI,MT,SN,PI,SEJ' },
      { k: 'MARKAH_MIN', l: 'Markah minimum setiap subjek', t: 'number' },
      { k: 'PENALTI_SUBJEK', l: 'Penalti XP setiap subjek bawah minimum', t: 'number' },
      { k: 'PURATA_MIN', l: 'Purata minimum', t: 'number' },
      { k: 'PENALTI_PURATA', l: 'Penalti XP jika purata bawah minimum', t: 'number' },
      { k: 'BEKU_T5', l: 'Bekukan Tingkatan 5 dari pertandingan?', t: 'select', o: ['Ya', 'Tidak'] }
    ];
    box.innerHTML = '<div class="card"><form class="form-grid">' + fields.map(function (f) { return fieldHtml(f, c); }).join('') + '</form>' +
      '<div class="row between" style="margin-top:8px"><span class="small muted">Contoh: 2 subjek gagal + purata rendah = 2 × ' + esc(c.PENALTI_SUBJEK) + ' + ' + esc(c.PENALTI_PURATA) + ' = −' + (2 * c.PENALTI_SUBJEK + +c.PENALTI_PURATA) + ' XP</span><button class="btn sm" data-save>Simpan tetapan</button></div></div>' +
      '<div class="card" style="margin-top:16px"><h3>Cara ia berfungsi</h3><ul class="small" style="margin:0;padding-left:18px"><li>Penalti ditolak daripada XP pelajar setiap kali ada rekod PPSA atau PASA yang tak capai standard.</li><li>XP rendah = susah join kejohanan yang ada syarat "XP minimum" (set dalam tab Pertandingan).</li><li>Penalti hilang jika markah dibetulkan atau rekod dipadam.</li><li>Tingkatan 5 (jika dibekukan) tetap boleh berlatih dan kumpul XP, cuma tak boleh daftar pertandingan.</li></ul></div>';
    box.querySelector('[data-save]').onclick = async function () {
      var v = readForm(box.querySelector('form'), fields);
      await busy(this, function () { return A.call('SAVE_SETTINGS', { data: v }); });
      toast('Tetapan disimpan'); akTetapan(box);
    };
  }

  function akRingkasan(view) {
    var rows = ST.adm.akademik.slice().sort(function (a, b) { return a.Penggal < b.Penggal ? -1 : a.Penggal > b.Penggal ? 1 : (+a.Susunan || 99) - (+b.Susunan || 99); });
    var groups = {};
    rows.forEach(function (r) { (groups[r.Penggal] = groups[r.Penggal] || []).push(r); });
    view.innerHTML = '<div class="toolbar"><span class="small muted">Statistik ringkas untuk laporan (cth peratus lulus).</span><button class="btn sm" data-add>' + ic('plus') + ' Tambah rekod</button></div>' +
      (rows.length ? Object.keys(groups).map(function (g) {
        return '<div class="sec-title"><h2>' + esc(g) + '</h2></div><div class="grid g4">' + groups[g].map(function (r) {
          var n = parseFloat(r.Nilai), t = parseFloat(r.Jumlah);
          var pct = t > 0 && n >= 0 ? Math.min(1, n / t) : null;
          var C = 2 * Math.PI * 34;
          return '<div class="card ak">' + (pct !== null ? '<svg viewBox="0 0 80 80" class="ak-ring"><circle cx="40" cy="40" r="34" stroke="var(--panel2)" stroke-width="8" fill="none"/><circle cx="40" cy="40" r="34" stroke="var(--or)" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pct)).toFixed(1) + '"/></svg>' : '') +
            '<div class="tile"><div class="v">' + esc(r.Nilai || '—') + (r.Jumlah ? '<small class="muted" style="font-size:24px">/' + esc(r.Jumlah) + '</small>' : '') + '</div><div class="k">' + esc(r.Tajuk) + '</div>' + (r.Catatan ? '<div class="small muted">' + esc(r.Catatan) + '</div>' : '') + '</div>' +
            '<div class="row" style="margin-top:8px"><button class="btn dark xs" data-ed="' + esc(r.AKID) + '">' + ic('edit') + '</button><button class="btn dark xs" data-del="' + esc(r.AKID) + '">' + ic('trash') + '</button></div></div>';
        }).join('') + '</div>';
      }).join('') : '<div class="empty">Belum ada rekod. Klik Tambah rekod, atau jalankan menu KAGE → Import sejarah dalam Sheet.</div>');
    view.onclick = function (ev) {
      var t = ev.target;
      if (t.closest('[data-add]')) return editEnt('Akademik', { Penggal: 'Penggal I' });
      var ed = t.closest('[data-ed]');
      if (ed) return editEnt('Akademik', rows.filter(function (r) { return r.AKID === ed.dataset.ed; })[0]);
      var dl = t.closest('[data-del]');
      if (dl) delEnt('Akademik', dl.dataset.del, 'Padam rekod akademik ini?');
    };
  }

  /* ---------- Galeri & foto pemain ---------- */
  function aGaleri(view) {
    var a = ST.adm;
    var gal = a.media.filter(function (m) { return m.Jenis === 'Pertandingan'; });
    var tours = a.pertandingan.slice().sort(function (x, y) { return x.TarikhMula < y.TarikhMula ? 1 : -1; });
    var studs = a.students.filter(function (s) { return s.Status !== 'Alumni'; }).sort(function (x, y) { return x.Divisyen < y.Divisyen ? -1 : x.Divisyen > y.Divisyen ? 1 : (x.IGN > y.IGN ? 1 : -1); });
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Galeri pertandingan</h2></div>' +
      '<div class="card" style="margin-bottom:16px"><div class="form-grid">' +
      '<label class="f">Pertandingan<select id="up-t"><option value="">— umum / tiada —</option>' + tours.map(function (t) { return '<option value="' + esc(t.TournID) + '">' + esc(t.Nama) + ' (' + esc(fmtD(t.TarikhMula)) + ')</option>'; }).join('') + '</select></label>' +
      '<label class="f">Papar di laman awam?<select id="up-a"><option value="Tidak">Tidak (ahli sahaja)</option>' + (isSuper() ? '<option value="Ya">Ya</option>' : '') + '</select>' + (isSuper() ? '' : '<span class="muted small" style="text-transform:none;letter-spacing:0;font-weight:500">Hanya superadmin boleh terbitkan ke laman awam</span>') + '</label>' +
      '<label class="f">Kategori<select id="up-k">' + MEDIA_KAT.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label>' +
      '<label class="f full">Kapsyen<input id="up-c" maxlength="200" placeholder="cth: Skuad utama selepas final"></label></div>' +
      '<label class="drop">' + ic('upload') + ' <span id="up-l">Pilih gambar (boleh pilih banyak sekali gus)</span><input type="file" id="up-f" accept="image/*" multiple hidden></label>' +
      '<p class="small muted" style="margin:8px 0 0">Gambar disimpan dalam Drive kelab (persendirian). Pastikan ada kebenaran ibu bapa sebelum papar gambar pelajar di laman awam.</p></div>' +
      galleryGrid(gal, true) +
      '<div class="sec-title"><h2>Foto pemain <small>Dipapar dalam portal sahaja, tidak di laman awam</small></h2></div>' +
      '<div class="grid g4">' + studs.map(function (s) {
        var fid = fotoOf(s.StudentID);
        return '<div class="card" style="display:flex;gap:12px;align-items:center;overflow:hidden">' + gwm(s.Divisyen, 'wm-strip') + avatar(s.Divisyen, s.IGN, fid, 56) +
          '<div style="flex:1;min-width:0"><b>' + esc(s.IGN) + '</b><div class="small muted">' + esc(gameName(s.Divisyen)) + ' · ' + esc(s.Role || '-') + '</div>' +
          '<div class="row" style="margin-top:6px"><label class="btn dark xs" style="cursor:pointer">' + ic('upload') + (fid ? ' Tukar' : ' Foto') + '<input type="file" accept="image/*" hidden data-pfoto="' + esc(s.StudentID) + '"></label>' +
          (fid ? '<button class="btn dark xs" data-gdel="' + esc(fid) + '" title="Buang foto">' + ic('trash') + '</button>' : '') + '</div></div></div>';
      }).join('') + '</div>';

    view.querySelector('#up-f').onchange = async function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      var lab = view.querySelector('#up-l');
      for (var i = 0; i < files.length; i++) {
        lab.textContent = 'Memuat naik ' + (i + 1) + '/' + files.length + '...';
        try {
          var full = await compressImage(files[i], 1600, 0.82);
          var thumb = await makeThumb(files[i], 480, 45000);
          await A.call('UPLOAD_MEDIA', { jenis: 'Pertandingan', rujukan: view.querySelector('#up-t').value, awam: view.querySelector('#up-a').value, kategori: view.querySelector('#up-k').value, tajuk: view.querySelector('#up-c').value, full: full, thumb: thumb });
        } catch (er) { toast(files[i].name + ': ' + er.message, true); }
      }
      toast(files.length + ' gambar dimuat naik'); refresh();
    };
    view.querySelectorAll('[data-pfoto]').forEach(function (inp) {
      inp.onchange = async function () {
        if (!inp.files[0]) return;
        try {
          var full = await compressImage(inp.files[0], 800, 0.82);
          var thumb = await makeThumb(inp.files[0], 220, 30000);
          await A.call('UPLOAD_MEDIA', { jenis: 'Pemain', rujukan: inp.dataset.pfoto, full: full, thumb: thumb });
          toast('Foto pemain dikemas kini'); refresh();
        } catch (er) { toast(er.message, true); }
      };
    });
    view.onclick = async function (ev) {
      var t = ev.target;
      var dl = t.closest('[data-gdel]');
      if (dl) {
        ev.stopPropagation();
        if (!(await confirmBox('Padam gambar ini dari Drive dan galeri?', 'Padam'))) return;
        await busy(dl, function () { return A.call('DELETE_MEDIA', { id: dl.dataset.gdel }); });
        toast('Dipadam'); return refresh();
      }
      var ed = t.closest('[data-ged]');
      if (ed) {
        ev.stopPropagation();
        var g = gal.filter(function (x) { return x.MediaID === ed.dataset.ged; })[0];
        return openForm({
          title: 'Edit gambar', data: { Tajuk: g.Tajuk, Awam: g.Awam, RujukanID: g.RujukanID },
          fields: [{ k: 'Tajuk', l: 'Kapsyen', full: 1 }, { k: 'RujukanID', l: 'Pertandingan', t: 'select', o: [['', '— umum —']].concat(tours.map(function (x) { return [x.TournID, x.Nama]; })) }, { k: 'Awam', l: 'Papar di laman awam?', t: 'select', o: isSuper() ? ['Tidak', 'Ya'] : ['Tidak'] }],
          onSave: async function (v) { await A.call('UPDATE_MEDIA', { id: g.MediaID, tajuk: v.Tajuk, awam: v.Awam, rujukan: v.RujukanID }); toast('Disimpan'); await refresh(); }
        });
      }
      var op = t.closest('[data-open]');
      if (op) { var im = op.querySelector('img'); lightbox(op.dataset.open, im ? im.alt : '', im && im.src.indexOf('data:') === 0 ? im.src : ''); }
    };
  }

  var MEDIA_KAT = ['Pencapaian', 'Keputusan', 'Hebahan', 'Aktiviti'];

  /** Gambar pencapaian / SS keputusan / poster hebahan untuk satu pertandingan (keluar di laman awam). */
  function tourPics(tid) {
    var a = ST.adm;
    var t = a.pertandingan.filter(function (x) { return x.TournID === tid; })[0];
    var list = a.media.filter(function (m) { return m.RujukanID === tid; });
    var m = modal('Gambar · ' + t.Nama, '<p class="small muted">Gambar bertanda <b>Awam</b> akan muncul di laman awam bersama pencapaian pertandingan ini (Laluan Arena & Pencapaian). Kategori <b>Pencapaian</b> dijadikan gambar utama.</p>' +
      '<div class="form-grid"><label class="f">Kategori<select id="tp-k">' + MEDIA_KAT.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">Papar di laman awam?<select id="tp-a">' + (isSuper() ? '<option value="Ya">Ya</option>' : '') + '<option value="Tidak">Tidak (ahli sahaja)</option></select></label>' +
      '<label class="f full">Kapsyen<input id="tp-c" maxlength="200" placeholder="cth: Poster rasmi / SS final 3-0 / Penyampaian hadiah"></label></div>' +
      '<label class="drop">' + ic('upload') + ' <span id="tp-l">Pilih gambar (boleh banyak)</span><input type="file" id="tp-f" accept="image/*" multiple hidden></label>' +
      '<div style="margin-top:14px">' + galleryGrid(list, true) + '</div>', { wide: true });
    hydrate(m.body);
    m.body.querySelector('#tp-f').onchange = async function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      var lab = m.body.querySelector('#tp-l');
      for (var i = 0; i < files.length; i++) {
        lab.textContent = 'Memuat naik ' + (i + 1) + '/' + files.length + '...';
        try {
          await A.call('UPLOAD_MEDIA', { jenis: 'Pertandingan', rujukan: tid, kategori: m.body.querySelector('#tp-k').value, awam: m.body.querySelector('#tp-a').value, tajuk: m.body.querySelector('#tp-c').value, full: await compressImage(files[i], 1600, 0.82), thumb: await makeThumb(files[i], 480, 45000) });
        } catch (er) { toast(files[i].name + ': ' + er.message, true); }
      }
      toast('Gambar dimuat naik'); m.close(); await refresh(); tourPics(tid);
    };
    m.body.onclick = async function (ev) {
      var tg = ev.target;
      var dl = tg.closest('[data-gdel]');
      if (dl) {
        if (!(await confirmBox('Padam gambar ini?', 'Padam'))) return;
        await A.call('DELETE_MEDIA', { id: dl.dataset.gdel }); toast('Dipadam'); m.close(); await refresh(); return tourPics(tid);
      }
      var ed = tg.closest('[data-ged]');
      if (ed) {
        var g = list.filter(function (x) { return x.MediaID === ed.dataset.ged; })[0];
        return openForm({ title: 'Edit gambar', data: { Tajuk: g.Tajuk, Awam: g.Awam, Kategori: g.Kategori || 'Aktiviti' },
          fields: [{ k: 'Tajuk', l: 'Kapsyen', full: 1 }, { k: 'Kategori', l: 'Kategori', t: 'select', o: MEDIA_KAT }, { k: 'Awam', l: 'Papar di laman awam?', t: 'select', o: isSuper() ? ['Ya', 'Tidak'] : ['Tidak'] }],
          onSave: async function (v) { await A.call('UPDATE_MEDIA', { id: g.MediaID, tajuk: v.Tajuk, awam: v.Awam, kategori: v.Kategori }); m.close(); await refresh(); tourPics(tid); } });
      }
      var op = tg.closest('[data-open]');
      if (op) { var im = op.querySelector('img'); lightbox(op.dataset.open, im ? im.alt : '', im && im.src.indexOf('data:') === 0 ? im.src : ''); }
    };
  }

  /* ---------- Permohonan ahli baru (superadmin) ---------- */
  async function aPermohonan(view) {
    view.innerHTML = spinner();
    var list;
    try { list = await A.call('APPLICATIONS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var f = ST.appF || 'aktif';
    var shown = list.filter(function (x) { return f === 'semua' || (f === 'aktif' ? (x.Status === 'Baru' || x.Status === 'Tapisan') : x.Status === f); });
    var link = location.href.split('portal.html')[0] + 'daftar.html';
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Permohonan ahli baru</h2><div class="row arena-filter" style="margin:0">' +
      [['aktif', 'Perlu tindakan'], ['Diterima', 'Diterima'], ['Ditolak', 'Ditolak'], ['semua', 'Semua']].map(function (x) {
        return '<button data-f="' + x[0] + '" class="' + (f === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="card" style="margin-bottom:16px"><div class="row between"><div><b>Pautan borang:</b> <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link) + '</a><div class="small muted">Kongsi pautan ini dalam group sekolah atau poster pengambilan.</div></div><button class="btn dark sm" data-cp>' + ic('copy') + ' Salin pautan</button></div></div>' +
      (shown.length ? '<div class="grid g2">' + shown.map(function (x) {
        return '<div class="card" style="overflow:hidden">' + gwm(x.Divisyen, 'wm-side') +
          '<div class="row between"><div>' + glogo(x.Divisyen, 'c lg') + '</div>' + statusChip(x.Status === 'Baru' ? 'Menunggu' : x.Status === 'Tapisan' ? 'Minat' : x.Status) + '</div>' +
          '<h3 style="margin:8px 0 2px;text-transform:none">' + esc(x.IGN) + '</h3><div class="small"><b>' + esc(x.NamaPenuh) + '</b> · T' + esc(x.Tingkatan) + ' ' + esc(x.Kelas) + '</div>' +
          '<dl class="kv" style="margin-top:10px"><dt>ID game</dt><dd>' + esc(x.GameID) + '</dd><dt>Role / rank</dt><dd>' + esc(x.Role || '-') + ' · ' + esc(x.RankTertinggi || '-') + '</dd>' +
          '<dt>Match / win rate</dt><dd>' + esc(x.MatchPlayed || '-') + ' match · ' + esc(x.WinRate ? x.WinRate + '%' : '-') + '</dd><dt>Utama</dt><dd>' + esc(x.HeroUtama || '-') + '</dd>' +
          '<dt>Tel</dt><dd>' + esc(x.TelPelajar || '-') + ' · ibu bapa ' + esc(x.TelIbuBapa) + '</dd>' + (x.Email ? '<dt>Emel</dt><dd>' + esc(x.Email) + '</dd>' : '') + '<dt>Mohon</dt><dd>' + esc(fmtD(x.Tarikh)) + '</dd></dl>' +
          (x.Sebab ? '<div class="note small">' + esc(x.Sebab) + '</div>' : '') +
          (x.Catatan ? '<div class="small muted" style="margin-top:6px">Catatan: ' + esc(x.Catatan) + '</div>' : '') +
          (x.EmelDihantar ? '<div class="small" style="margin-top:6px;color:var(--green)">' + ic('check') + ' Emel dihantar ' + esc(fmtD(x.EmelDihantar)) + '</div>' : '') +
          '<div class="row" style="margin-top:12px">' +
          (x.FileSS ? '<button class="btn dark xs" data-ss="' + esc(x.AppID) + '">' + ic('eye') + ' SS profil</button>' : '') +
          (x.Status === 'Diterima' ? '<span class="chip green">Ahli ' + esc(x.StudentID) + '</span>' :
            '<button class="btn green xs" data-acc="' + esc(x.AppID) + '">' + ic('check') + ' Terima</button>' +
            (x.Status === 'Baru' ? '<button class="btn xs" data-st="Tapisan" data-id="' + esc(x.AppID) + '">Ke tapisan 2</button>' : '') +
            (x.Status !== 'Ditolak' ? '<button class="btn dark xs" data-st="Ditolak" data-id="' + esc(x.AppID) + '">Tolak</button>' : '') +
            '<button class="btn dark xs" data-note="' + esc(x.AppID) + '">' + ic('edit') + '</button>') +
          '<button class="btn dark xs" data-del="' + esc(x.AppID) + '" title="Padam">' + ic('trash') + '</button></div></div>';
      }).join('') + '</div>' : '<div class="empty">Tiada permohonan dalam senarai ini.</div>') +
      '<p class="small muted" style="margin-top:14px">PDPA: padam permohonan yang ditolak selepas proses pengambilan selesai.</p>';
    view.onclick = async function (e) {
      var t = e.target;
      var fb = t.closest('[data-f]'); if (fb) { ST.appF = fb.dataset.f; return aPermohonan(view); }
      if (t.closest('[data-cp]')) { navigator.clipboard.writeText(link).then(function () { toast('Pautan disalin'); }); return; }
      var ss = t.closest('[data-ss]');
      if (ss) {
        var mm = modal('Screenshot profil', '<div class="lb-img"><div class="spin"></div></div>', { wide: true });
        A.call('APPLICATION_SS', { id: ss.dataset.ss }).then(function (r) { var bx = mm.body.querySelector('.lb-img'); bx.textContent = ''; var im = document.createElement('img'); if (String(r.data).indexOf('data:image/') === 0) im.src = r.data; bx.appendChild(im); })
          .catch(function (er) { mm.body.querySelector('.lb-img').textContent = er.message; });
        return;
      }
      var st = t.closest('[data-st]');
      if (st) {
        var ap = list.filter(function (z) { return z.AppID === st.dataset.id; })[0];
        if (st.dataset.st === 'Ditolak') {
          var mm = modal('Tolak permohonan ' + ap.IGN + '?', '<p class="small">Permohonan akan ditanda Ditolak.</p>' +
            (ap.Email ? '<label class="row small" style="flex-wrap:nowrap;cursor:pointer"><input type="checkbox" data-em checked> Hantar emel makluman kepada ' + esc(ap.Email) + '</label>' : '<p class="small muted">Tiada emel pemohon. Maklumkan melalui telefon ibu bapa (' + esc(ap.TelIbuBapa) + ').</p>') +
            '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn dark sm" data-n>Batal</button><button class="btn red sm" data-y>Tolak</button></div>');
          mm.body.querySelector('[data-n]').onclick = mm.close;
          mm.body.querySelector('[data-y]').onclick = async function () {
            var em = mm.body.querySelector('[data-em]');
            var r = await busy(this, function () { return A.call('SET_APPLICATION', { id: ap.AppID, Status: 'Ditolak', hantarEmel: !!(em && em.checked), portalUrl: location.href.split('?')[0] }); });
            mm.close(); toast('Ditolak' + (r.emel ? (r.emel.sent ? '. Emel dihantar.' : '. Emel tidak dihantar: ' + r.emel.sebab) : ''), r.emel && !r.emel.sent); aPermohonan(view);
          };
          return;
        }
        await busy(st, function () { return A.call('SET_APPLICATION', { id: st.dataset.id, Status: st.dataset.st }); }); toast('Dikemas kini'); refresh(); return;
      }
      var nt = t.closest('[data-note]');
      if (nt) {
        var x = list.filter(function (y) { return y.AppID === nt.dataset.note; })[0];
        return openForm({ title: 'Catatan tapisan', data: { Catatan: x.Catatan }, fields: [{ k: 'Catatan', l: 'Catatan (cth keputusan custom match)', t: 'textarea', full: 1 }], onSave: async function (v) { await A.call('SET_APPLICATION', { id: x.AppID, Catatan: v.Catatan }); toast('Disimpan'); aPermohonan(view); } });
      }
      var ac = t.closest('[data-acc]');
      if (ac) {
        var y = list.filter(function (z) { return z.AppID === ac.dataset.acc; })[0];
        return openForm({
          title: 'Terima ' + y.IGN + ' sebagai ahli', data: { Kelas: y.Kelas, Tingkatan: y.Tingkatan, ConsentIbuBapa: 'Tidak', Emel: y.Email ? 'Ya' : 'Tidak' }, saveText: 'Terima & jana akaun',
          fields: [
            { k: 'IC', l: 'No. IC (untuk pendaftaran pertandingan)', ph: 'boleh diisi kemudian' },
            { k: 'Tingkatan', l: 'Tingkatan', t: 'select', o: ['1', '2', '3', '4', '5'] },
            { k: 'Kelas', l: 'Kelas' },
            { k: 'ConsentIbuBapa', l: 'Borang persetujuan data (PDPA) ibu bapa diterima?', t: 'select', o: [['Tidak', 'Belum'], ['Ya', 'Ya']] },
            { k: 'Emel', l: y.Email ? 'Hantar emel makluman kepada ' + y.Email + '?' : 'Emel makluman (tiada emel pemohon)', t: 'select', full: 1, o: y.Email ? [['Ya', 'Ya, hantar (ID & pautan portal, tanpa kata laluan)'], ['Tidak', 'Tidak']] : [['Tidak', 'Tiada emel']] }
          ],
          onSave: async function (v) {
            var em = v.Emel === 'Ya'; delete v.Emel;
            var r = await A.call('ACCEPT_APPLICATION', { id: y.AppID, data: v, hantarEmel: em, portalUrl: location.href.split('?')[0] });
            ST.full = null; toast('Diterima sebagai ' + r.StudentID + (r.emel ? (r.emel.sent ? '. Emel dihantar.' : '. Emel tidak dihantar: ' + r.emel.sebab) : ''), r.emel && !r.emel.sent); await refresh();
            if (r.created) showCredentials(r.created.username, r.created.tempPassword);
          }
        });
      }
      var dl = t.closest('[data-del]');
      if (dl) {
        if (!(await confirmBox('Padam permohonan ini berserta screenshot?', 'Padam'))) return;
        await busy(dl, function () { return A.call('DELETE_APPLICATION', { id: dl.dataset.del }); }); toast('Dipadam'); aPermohonan(view);
      }
    };
  }

  /* ---------- Kehadiran (admin) ---------- */
  /* ---------- Disiplin (admin) ---------- */
  async function aDisiplin(view) {
    view.innerHTML = spinner();
    var r;
    try { r = await A.call('DISIPLIN'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var div = ST.dsDiv || 'SEMUA';
    var studs = ST.adm.students.filter(function (x) { return x.Status !== 'Alumni' && (div === 'SEMUA' || x.Divisyen === div); });
    var cnt = {};
    r.ringkasan.forEach(function (x) { cnt[x.StudentID] = x; });
    var today = localToday();
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Disiplin</h2><div class="arena-filter" style="margin:0">' +
      [['SEMUA', 'Semua']].concat(gameKeys().map(function (g) { return [g, CFG.GAMES[g].short]; })).map(function (g) { return '<button data-div="' + g[0] + '" class="' + (div === g[0] ? 'on' : '') + '">' + esc(g[1]) + '</button>'; }).join('') + '</div></div>' +
      '<p class="small muted" style="margin-top:-4px">Setiap rekod tolak <b>' + esc(r.xp) + ' XP</b>. Lebih daripada <b>' + esc(r.had) + '</b> rekod mencarut dalam tahun semasa = disekat automatik daripada pertandingan walaupun XP tinggi. Kiraan bermula semula setiap 1 Januari. Nilai ini boleh diubah di Tetapan (superadmin).</p>' +
      '<div class="grid g2"><div class="card"><h3>Rekod kesalahan</h3>' +
      '<p class="small muted" style="margin-top:-6px">Tanda pemain, kemudian rekod. Sesuai direkod terus semasa latihan atau scrim.</p>' +
      '<div class="checks" data-picks style="max-height:300px;overflow:auto">' + (studs.length ? studs.map(function (x) {
        var c = cnt[x.StudentID];
        return '<label><input type="checkbox" value="' + esc(x.StudentID) + '"> ' + esc(x.IGN) + ' <span class="muted small">' + esc(gameName(x.Divisyen)) + (c ? ' · ' + c.carut + '/' + r.had : '') + '</span>' + (c && c.disekat ? ' <span class="chip red" style="font-size:10px;padding:1px 6px">Disekat</span>' : '') + '</label>';
      }).join('') : '<span class="muted small">Tiada pelajar</span>') + '</div>' +
      '<form class="form-grid" style="margin-top:10px" data-dform>' +
      '<label class="f">Kategori<select name="kategori">' + r.kategori.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">Bilangan kali<input name="bilangan" type="number" min="1" max="10" value="1"></label>' +
      '<label class="f">Tarikh<input name="tarikh" type="date" value="' + today + '" max="' + today + '"></label>' +
      '<label class="f">XP ditolak setiap kali<input name="xp" type="number" min="0" max="100" value="' + esc(r.xp) + '"></label>' +
      '<label class="f full">Catatan (pilihan)<input name="catatan" maxlength="200" placeholder="cth: semasa scrim dalaman, voice chat"></label></form>' +
      '<div class="err" data-err></div><button class="btn red block" data-rec style="margin-top:8px">' + ic('alert') + ' Rekod & tolak XP</button></div>' +
      '<div class="card"><h3>Ringkasan tahun ini</h3>' + (r.ringkasan.filter(function (x) { return div === 'SEMUA' || x.Divisyen === div; }).length ? '<table class="lb"><tbody>' + r.ringkasan.filter(function (x) { return div === 'SEMUA' || x.Divisyen === div; }).map(function (x) {
        var pct = Math.min(100, Math.round(x.carut / Math.max(1, r.had) * 100));
        return '<tr><td><b>' + esc(x.IGN) + '</b> ' + (x.disekat ? '<span class="chip red" style="font-size:10px">Disekat</span>' : '') + '<div class="small muted">' + esc(gameName(x.Divisyen)) + ' · ' + esc(x.jumlah) + ' rekod · −' + esc(x.xp) + ' XP</div>' +
          '<div class="xpbar" style="background:var(--line);height:6px;margin-top:6px"><i style="width:' + pct + '%;background:' + (x.disekat ? 'var(--red)' : 'var(--or)') + ';box-shadow:none"></i></div></td><td class="xp" style="white-space:nowrap">' + esc(x.carut) + '/' + esc(r.had) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">Tiada rekod. Bagus.</div>') + '</div></div>' +
      '<div class="sec-title"><h2>Rekod terkini</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarikh</th><th>Pemain</th><th>Kategori</th><th>Catatan</th><th>XP</th><th>Oleh</th><th></th></tr></thead><tbody>' +
      (r.rekod.filter(function (x) { return div === 'SEMUA' || x.Divisyen === div; }).map(function (x) {
        return '<tr><td>' + esc(fmtD(x.Tarikh)) + '</td><td><b>' + esc(x.IGN) + '</b></td><td>' + esc(x.Kategori) + '</td><td class="small">' + esc(x.Catatan || '') + '</td><td style="color:var(--red)">−' + esc(x.XP) + '</td><td class="small muted">' + esc(x.DirekodOleh) + '</td>' +
          '<td class="act"><button class="btn dark xs" data-del="' + esc(x.DID) + '" title="Padam rekod (jika tersilap)">' + ic('trash') + '</button></td></tr>';
      }).join('') || '<tr><td colspan="7"><div class="empty">Tiada rekod.</div></td></tr>') + '</tbody></table></div>';
    view.querySelector('[data-dform]').onsubmit = function (ev) { ev.preventDefault(); };
    view.onclick = async function (e) {
      var t = e.target;
      var dv = t.closest('[data-div]'); if (dv) { ST.dsDiv = dv.dataset.div; return aDisiplin(view); }
      var rec = t.closest('[data-rec]');
      if (rec) {
        var ids = Array.prototype.map.call(view.querySelectorAll('[data-picks] input:checked'), function (x) { return x.value; });
        var f = view.querySelector('form');
        var err = view.querySelector('[data-err]');
        if (!ids.length) { err.textContent = 'Tanda sekurang-kurangnya seorang pemain'; return; }
        var n = (Number(f.bilangan.value) || 1) * ids.length;
        if (!(await confirmBox('Rekod ' + n + ' kesalahan "' + f.kategori.value + '" dan tolak ' + (Number(f.xp.value) || 0) * (Number(f.bilangan.value) || 1) + ' XP setiap pemain (' + ids.length + ' orang)?', 'Rekod'))) return;
        try {
          var res = await busy(rec, function () { return A.call('SAVE_DISIPLIN', { studentIds: ids, kategori: f.kategori.value, bilangan: f.bilangan.value, tarikh: f.tarikh.value, xp: f.xp.value, catatan: f.catatan.value }); });
          toast(res.direkod + ' rekod disimpan' + (res.disekat.length ? '. Kini disekat: ' + res.disekat.join(', ') : ''));
          aDisiplin(view);
        } catch (er) { err.textContent = er.message; }
        return;
      }
      var dl = t.closest('[data-del]');
      if (dl) {
        if (!(await confirmBox('Padam rekod ini? XP yang ditolak akan dipulangkan.', 'Padam'))) return;
        await A.call('DELETE_DISIPLIN', { id: dl.dataset.del }); toast('Rekod dipadam'); aDisiplin(view);
      }
    };
  }

  async function aKehadiran(view) {
    view.innerHTML = spinner();
    var list, jad;
    try { list = await A.call('SESSIONS'); jad = await A.call('SCHEDULE'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var today = localToday();
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Kehadiran</h2><div class="row"><button class="btn dark sm" data-jadd>' + ic('clock') + ' Jadual mingguan</button><button class="btn sm" data-add>' + ic('plus') + ' Sesi baharu</button></div></div>' +
      '<div class="card" style="margin-bottom:14px"><h3 style="margin-bottom:4px">Jadual latihan mingguan</h3><p class="small muted" style="margin-top:0">Sesi dicipta automatik untuk 7 hari akan datang. Padam satu sesi auto (cth cuti umum) dan tarikh itu dilangkau. Pelajar nampak jadual ni dalam tab Latihan.</p>' +
      (jad.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Hari</th><th>Masa</th><th>Sesi</th><th>Div</th><th>Status</th><th></th></tr></thead><tbody>' + jad.map(function (j) {
        return '<tr><td><b>' + esc(j.NamaHari) + '</b></td><td>' + esc(j.Mula) + '–' + esc(j.Tamat) + '</td><td>' + esc(j.Tajuk) + '<div class="small muted">' + jenisSesi(j.Jenis) + ' · ' + esc(j.XP) + ' XP</div></td><td>' + esc(gameName(j.Divisyen)) + '</td><td>' + (j.Aktif === 'Ya' ? '<span class="chip green">Aktif</span>' : '<span class="chip">Henti</span>') + '</td>' +
          '<td class="act"><button class="btn dark xs" data-jed="' + esc(j.JID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-jdel="' + esc(j.JID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="small muted">Belum ada jadual. Klik <b>Jadual mingguan</b> untuk set latihan tetap (cth setiap Sabtu 8:00–10:00).</div>') + '</div>' +
      '<p class="small muted" style="margin-top:-4px">Buka sesi → klik <b>Papar QR</b> di projektor/skrin. Pelajar imbas dengan kamera telefon (perlu log masuk portal). Kod sama sepanjang sesi; daftar selepas waktu lewat dikira <b>Lewat</b> dan XP dikurangkan. QR tutup automatik selepas waktu tamat. Lepas kehadiran diambil, klik <b>Pasukan</b> untuk susun pasukan ikut role ahli yang hadir.</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarikh</th><th>Sesi</th><th>Div</th><th>Masa</th><th>Hadir</th><th>Status</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map(function (x) {
        return '<tr><td>' + esc(fmtD(x.Tarikh)) + '</td><td><b>' + esc(x.Tajuk) + '</b><div class="small muted">' + jenisSesi(x.Jenis) + ' · ' + esc(x.XP) + ' XP' + (x.JadualID ? ' · <span title="Dicipta dari jadual mingguan">auto</span>' : '') + '</div></td><td>' + esc(gameName(x.Divisyen)) + '</td><td>' + esc(x.Mula || '-') + (x.Tamat ? '–' + esc(x.Tamat) : '') + '</td>' +
          '<td><b>' + esc(x.hadir) + '</b>/' + esc(x.jumlah) + '</td><td>' + statusChip(x.Status) + '</td>' +
          '<td class="act">' + (x.Status === 'Dibuka' && x.Tarikh === today ? '<button class="btn xs" data-qr="' + esc(x.SesiID) + '">' + ic('eye') + ' Papar QR</button> ' :
            x.Status === 'Dibuka' && x.Tarikh > today ? '<button class="btn dark xs" disabled title="QR hanya boleh dipapar pada hari sesi" style="opacity:.55">' + ic('eye') + ' QR pada ' + esc(fmtD(x.Tarikh)) + '</button> ' : '') +
          '<button class="btn dark xs" data-ros="' + esc(x.SesiID) + '">' + ic('list') + ' Senarai</button> ' +
          (x.Tarikh <= today && x.Jenis !== 'Mesyuarat' && (!scopeDiv() || x.Divisyen === scopeDiv()) ? '<button class="btn xs' + (x.laporan ? ' dark' : '') + '" data-lap="' + esc(x.SesiID) + '">' + ic(x.laporan ? 'check' : 'edit') + ' Laporan</button> ' : '') + (x.Jenis === 'Latihan game' ? '<button class="btn dark xs" data-tm="' + esc(x.SesiID) + '">' + ic('users') + ' Pasukan</button> ' : '') + '<button class="btn dark xs" data-ed="' + esc(x.SesiID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-del="' + esc(x.SesiID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty">Belum ada sesi. Cipta sesi untuk latihan Sabtu ini.</div></td></tr>') + '</tbody></table></div>';
    function form(data) {
      openForm({
        title: data.SesiID ? 'Edit sesi' : 'Sesi baharu', data: data,
        fields: [{ k: 'Tajuk', l: 'Tajuk', req: 1, full: 1 }, { k: 'Jenis', l: 'Jenis sesi', t: 'select', o: ['Latihan game', 'Latihan fizikal', 'Mesyuarat'], hint: 'Cadangan XP: latihan game 5, latihan fizikal 8, mesyuarat 5' }, { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(true) }, { k: 'Tarikh', l: 'Tarikh', t: 'date', req: 1 },
          { k: 'Mula', l: 'Mula (lewat dikira selepas ini)', t: 'time' }, { k: 'Tamat', l: 'Tamat (QR tutup selepas ini)', t: 'time' },
          { k: 'XP', l: 'XP hadir', t: 'number' }, { k: 'Status', l: 'Status', t: 'select', o: ['Dibuka', 'Ditutup'] }],
        onSave: async function (v) { await A.call('SAVE_SESSION', { data: v }); toast('Disimpan'); aKehadiran(view); }
      });
    }
    view.onclick = async function (e) {
      var t = e.target;
      if (t.closest('[data-add]')) return form({ Tajuk: 'Latihan mingguan', Jenis: 'Latihan game', Divisyen: defDiv(), Tarikh: today, Mula: '08:00', Tamat: '10:00', XP: '5', Status: 'Dibuka' });
      var ed = t.closest('[data-ed]'); if (ed) return form(list.filter(function (x) { return x.SesiID === ed.dataset.ed; })[0]);
      var dl = t.closest('[data-del]');
      if (dl) { if (!(await confirmBox('Padam sesi ini berserta rekod kehadiran?', 'Padam'))) return; await A.call('DELETE_SESSION', { id: dl.dataset.del }); toast('Dipadam'); return aKehadiran(view); }
      var qr = t.closest('[data-qr]'); if (qr) return showQR(list.filter(function (x) { return x.SesiID === qr.dataset.qr; })[0]);
      var ro = t.closest('[data-ros]'); if (ro) return roster(ro.dataset.ros, view);
      var tmb = t.closest('[data-tm]'); if (tmb) return teamsModal(list.filter(function (x) { return x.SesiID === tmb.dataset.tm; })[0], view);
      var lp = t.closest('[data-lap]'); if (lp) return reportForm(list.filter(function (x) { return x.SesiID === lp.dataset.lap; })[0], function () { aKehadiran(view); });
      if (t.closest('[data-jadd]')) return jadualForm({ Hari: '6', Divisyen: defDiv(), Tajuk: 'Latihan mingguan', Jenis: 'Latihan game', Mula: '08:00', Tamat: '10:00', XP: '5', Aktif: 'Ya' });
      var je = t.closest('[data-jed]'); if (je) return jadualForm(jad.filter(function (j) { return j.JID === je.dataset.jed; })[0]);
      var jd = t.closest('[data-jdel]');
      if (jd) {
        if (!(await confirmBox('Padam jadual ini? Sesi auto akan datang yang belum ada kehadiran turut dibuang. Rekod lepas kekal.', 'Padam'))) return;
        var rr = await A.call('DELETE_SCHEDULE', { id: jd.dataset.jdel }); toast('Jadual dipadam' + (rr.sesiDibuang ? ', ' + rr.sesiDibuang + ' sesi akan datang dibuang' : '')); return aKehadiran(view);
      }
    };
    function jadualForm(data) {
      openForm({
        title: data.JID ? 'Edit jadual mingguan' : 'Jadual mingguan baharu', data: data,
        fields: [{ k: 'Tajuk', l: 'Tajuk sesi', req: 1, full: 1 }, { k: 'Hari', l: 'Hari', t: 'select', o: [['1', 'Isnin'], ['2', 'Selasa'], ['3', 'Rabu'], ['4', 'Khamis'], ['5', 'Jumaat'], ['6', 'Sabtu'], ['7', 'Ahad']] },
          { k: 'Divisyen', l: 'Divisyen', t: 'select', o: divOpts(true) }, { k: 'Jenis', l: 'Jenis sesi', t: 'select', o: ['Latihan game', 'Latihan fizikal', 'Mesyuarat'] },
          { k: 'Mula', l: 'Mula', t: 'time', req: 1 }, { k: 'Tamat', l: 'Tamat', t: 'time', req: 1 }, { k: 'XP', l: 'XP hadir', t: 'number' },
          { k: 'Aktif', l: 'Status', t: 'select', o: [['Ya', 'Aktif'], ['Tidak', 'Henti sementara']] }],
        onSave: async function (v) { var r = await A.call('SAVE_SCHEDULE', { data: v }); toast('Jadual disimpan' + (r.dicipta ? ', ' + r.dicipta + ' sesi dicipta' : '')); aKehadiran(view); }
      });
    }
  }

  /* ---------- Laporan latihan ---------- */
  function xpL(k) { var v = ST.adm && ST.adm.xpLaporan; return v && v[k] !== undefined ? v[k] : 5; }
  async function reportForm(x, after) {
    var r, rep;
    try { r = await A.call('SESSION_ROSTER', { id: x.SesiID }); rep = (await A.call('REPORTS')).filter(function (y) { return y.SesiID === x.SesiID; })[0]; }
    catch (e) { return toast(e.message); }
    var hadir = r.rows.filter(function (p) { return p.Status === 'Hadir' || p.Status === 'Lewat'; });
    openForm({
      title: 'Laporan · ' + x.Tajuk + ' (' + fmtD(x.Tarikh) + ')', wide: true,
      data: rep ? { Fokus: rep.Fokus, Menonjol: rep.Menonjol, MVP: rep.MVP, Kelemahan: rep.Kelemahan, Tindakan: rep.Tindakan, Catatan: rep.Catatan } : {},
      fields: [
        { k: 'Fokus', l: 'Apa yang dilatih hari ini', t: 'textarea', req: 1, full: 1, ph: 'cth: Rotasi awal, kawalan turtle minit 2–4, draft lawan tank berat' },
        { k: 'Menonjol', l: 'Pemain menonjol (dari yang hadir)', t: 'checks', full: 1, o: hadir.map(function (p) { return [p.StudentID, p.IGN]; }), hint: (hadir.length ? hadir.length + ' orang hadir. ' : 'Belum ada kehadiran direkod untuk sesi ini. ') + 'Setiap pemain menonjol dapat +' + xpL('menonjol') + ' XP.' },
        { k: 'MVP', l: 'MVP pasukan yang menang', t: 'checks', full: 1, o: hadir.map(function (p) { return [p.StudentID, p.IGN]; }), hint: 'Pilih MVP bagi setiap game yang dimenangi (maksimum 6). Setiap MVP dapat +' + xpL('mvp') + ' XP. Boleh ditanda sekali dengan menonjol, XP dicampur.' },
        { k: 'Kelemahan', l: 'Kelemahan pasukan', t: 'textarea', full: 1, ph: 'cth: Komunikasi lambat masa team fight' },
        { k: 'Tindakan', l: 'Tindakan seterusnya', t: 'textarea', full: 1, ph: 'cth: Drill panggilan rotasi 15 minit minggu depan' },
        { k: 'Catatan', l: 'Catatan lain (pilihan)', full: 1 }
      ],
      onSave: async function (v) { await A.call('SAVE_REPORT', { data: Object.assign({ SesiID: x.SesiID }, v) }); toast('Laporan disimpan'); ST.adm.laporanBelum = Math.max(0, (ST.adm.laporanBelum || 0) - (x.laporan ? 0 : 1)); if (after) after(); }
    });
  }

  async function aLaporan(view) {
    view.innerHTML = spinner();
    var list, ses;
    try { list = await A.call('REPORTS'); ses = await A.call('SESSIONS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var today = localToday();
    var belum = ses.filter(function (x) { return !x.laporan && x.Tarikh <= today && x.Jenis !== 'Mesyuarat' && (!scopeDiv() || x.Divisyen === scopeDiv()); }).slice(0, 8);
    var weeks = [], byW = {};
    list.forEach(function (r) { if (!byW[r.Minggu]) { byW[r.Minggu] = []; weeks.push(r.Minggu); } byW[r.Minggu].push(r); });
    function block(lbl, txt) { return txt ? '<div style="margin-top:6px"><div class="small muted" style="text-transform:uppercase;letter-spacing:.06em;font-size:10px">' + lbl + '</div><div style="white-space:pre-line">' + esc(txt) + '</div></div>' : ''; }
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Laporan latihan</h2></div>' +
      '<p class="small muted" style="margin-top:-4px">' + (isSuper() ? 'Ringkasan mingguan daripada pengurus setiap divisyen.' : 'Isi laporan ringkas selepas setiap sesi. Guru penasihat baca ringkasan mingguan di sini.') + '</p>' +
      (belum.length ? '<div class="card glow" style="margin-bottom:16px"><h3>Belum ada laporan <small class="muted">' + belum.length + '</small></h3>' + belum.map(function (x) {
        return '<div class="member"><div><b>' + esc(x.Tajuk) + '</b> ' + jenisSesi(x.Jenis) + '<div class="small muted">' + esc(fmtD(x.Tarikh)) + ' · ' + esc(gameName(x.Divisyen)) + ' · ' + esc(x.hadir) + '/' + esc(x.jumlah) + ' hadir</div></div><button class="btn xs" data-lap="' + esc(x.SesiID) + '">' + ic('edit') + ' Tulis</button></div>';
      }).join('') + '</div>' : '') +
      (weeks.length ? weeks.map(function (w) {
        var rs = byW[w], stars = {};
        rs.forEach(function (r) { r.menonjol.forEach(function (m) { stars[m.IGN] = (stars[m.IGN] || 0) + 1; }); });
        var top = Object.keys(stars).sort(function (a, b) { return stars[b] - stars[a]; });
        return '<div class="sec-title"><h2>Minggu ' + esc(fmtD(w)) + ' <small>' + rs.length + ' laporan' + (top.length ? ' · Menonjol: ' + top.slice(0, 5).map(function (n) { return esc(n) + (stars[n] > 1 ? ' ×' + stars[n] : ''); }).join(', ') : '') + '</small></h2></div>' +
          '<div class="grid g2">' + rs.map(function (r) {
            return '<div class="card"><div class="row between"><div><b>' + esc(r.Tajuk) + '</b> ' + (r.Jenis ? jenisSesi(r.Jenis) : '') + '<div class="small muted">' + esc(fmtD(r.Tarikh)) + ' · ' + esc(gameName(r.Divisyen)) + ' · ' + esc(r.hadir) + ' hadir · oleh ' + esc(r.DitulisOleh) + '</div></div>' +
              (!scopeDiv() || r.Divisyen === scopeDiv() ? '<button class="btn dark xs" data-lap="' + esc(r.SesiID) + '">' + ic('edit') + '</button>' : '') + '</div>' +
              block('Fokus', r.Fokus) + (r.menonjol.length ? '<div style="margin-top:6px"><div class="small muted" style="text-transform:uppercase;letter-spacing:.06em;font-size:10px">Menonjol</div>' + r.menonjol.map(function (m) { return '<span class="chip or" style="margin:2px 4px 0 0">' + ic('star') + ' ' + esc(m.IGN) + '</span>'; }).join('') + '</div>' : '') +
              (r.mvp && r.mvp.length ? '<div style="margin-top:6px"><div class="small muted" style="text-transform:uppercase;letter-spacing:.06em;font-size:10px">MVP pasukan menang</div>' + r.mvp.map(function (m) { return '<span class="chip gold" style="margin:2px 4px 0 0">' + ic('trophy') + ' ' + esc(m.IGN) + '</span>'; }).join('') + '</div>' : '') +
              block('Kelemahan', r.Kelemahan) + block('Tindakan seterusnya', r.Tindakan) + block('Catatan', r.Catatan) + '</div>';
          }).join('') + '</div>';
      }).join('') : '<div class="empty">Belum ada laporan. Klik <b>Laporan</b> pada sesi dalam tab Kehadiran selepas latihan.</div>');
    view.onclick = function (e) {
      var lp = e.target.closest('[data-lap]');
      if (!lp) return;
      var x = ses.filter(function (y) { return y.SesiID === lp.dataset.lap; })[0];
      if (!x) return toast('Sesi tidak dijumpai (mungkin sudah dipadam)');
      reportForm(x, function () { aLaporan(view); });
    };
  }

  function showQR(x) {
    var base = location.href.split('?')[0].split('#')[0];
    var m = modal(x.Tajuk, '<div style="text-align:center"><div class="small muted">Imbas dengan kamera telefon, log masuk portal, kehadiran direkod automatik</div>' +
      '<div data-qrbox style="max-width:min(68vh,460px);margin:14px auto;background:#fff;padding:10px;border-radius:12px"></div>' +
      '<div style="font-family:var(--font-d);font-size:72px;line-height:1;letter-spacing:.18em;color:var(--navy)" data-code>······</div>' +
      '<div class="small" data-left style="margin-top:6px"></div></div>', { wide: true });
    A.call('SESSION_CODE', { id: x.SesiID }).then(function (r) {
      var info = m.body.querySelector('[data-left]');
      if (!r.terbuka) { info.textContent = 'Sesi tidak dibuka: ' + r.sebab; return; }
      var q = window.qrcode(0, 'M');
      q.addData(base + '?hadir=' + encodeURIComponent(x.SesiID + '.' + r.kod));
      q.make();
      m.body.querySelector('[data-qrbox]').innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
      m.body.querySelector('[data-code]').textContent = r.kod;
      info.innerHTML = r.lewatPada ? 'Daftar sebelum <b>' + esc(r.lewatPada) + '</b> untuk ' + esc(r.xp) + ' XP. Selepas itu <b style="color:var(--red)">Lewat</b>: ' + esc(r.lewatXP) + ' XP sahaja.' + (x.Tamat ? ' QR tutup pada ' + esc(x.Tamat) + '.' : '') : 'Hadir = ' + esc(r.xp) + ' XP.';
    }).catch(function (e) { m.body.querySelector('[data-left]').textContent = e.message; });
  }

  function teamsModal(x, parentView) {
    var su = null;
    try { su = x.Susunan ? JSON.parse(x.Susunan) : null; } catch (e) { su = null; }
    var m = modal('Pasukan latihan · ' + x.Tajuk, '<p class="small muted" style="margin-top:0">Disusun daripada ahli yang <b>Hadir/Lewat</b> sahaja. Jika kumpulan tetap sudah dibentuk, ahli kekal dalam kumpulan sendiri; kumpulan yang kurang orang dapat pemain <b>pinjam</b> ikut role yang kosong, dan baki pemain jadi KAGE CAMPURAN. Tanpa kumpulan, pasukan disusun rawak seimbang ikut role dan XP. Role off-role ditanda oren. Susun semula bila ada ahli lewat masuk. Pelajar nampak susunan ni dalam tab Latihan.</p>' +
      '<button class="btn sm" data-gen>' + ic('users') + (su ? ' Susun semula' : ' Susun pasukan') + '</button><div data-out style="margin-top:14px">' + (su ? teamCards(su, false) + '<p class="small muted">Dijana ' + esc(fmtD(su.dijana)) + ' oleh ' + esc(su.oleh) + '</p>' : '') + '</div>', { wide: true });
    m.body.querySelector('[data-gen]').onclick = async function () {
      var r = await busy(this, function () { return A.call('SESSION_TEAMS', { id: x.SesiID }); });
      x.Susunan = JSON.stringify(r);
      m.body.querySelector('[data-out]').innerHTML = teamCards(r, false);
      toast(r.pasukan.length + ' pasukan disusun');
    };
  }

  async function roster(id, parentView) {
    var r = await A.call('SESSION_ROSTER', { id: id });
    var opts = ['', 'Hadir', 'Lewat', 'Cuti', 'Tidak Hadir'];
    var m = modal('Kehadiran · ' + r.sesi.Tajuk + ' (' + fmtD(r.sesi.Tarikh) + ')',
      '<div class="row" style="margin-bottom:10px"><button class="btn dark xs" data-all="Hadir">Semua hadir</button><button class="btn dark xs" data-all="Tidak Hadir">Baki = tidak hadir</button></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>Status</th><th>Direkod</th></tr></thead><tbody>' + r.rows.map(function (p) {
        return '<tr data-sid="' + esc(p.StudentID) + '"><td><b>' + esc(p.IGN) + '</b><div class="small muted">' + esc(p.NamaPenuh) + '</div></td><td><select class="inp" style="margin:0;min-width:140px">' +
          opts.map(function (o) { return '<option value="' + o + '"' + (o === p.Status ? ' selected' : '') + '>' + (o || '— belum —') + '</option>'; }).join('') + '</select></td><td class="small muted">' + esc(p.Cara || '') + (p.Masa ? '<br>' + esc(fmtD(p.Masa)) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div><button class="btn block" data-save style="margin-top:12px">Simpan kehadiran</button>', { wide: true });
    m.body.onclick = async function (e) {
      var a = e.target.closest('[data-all]');
      if (a) { m.body.querySelectorAll('tbody select').forEach(function (s2) { if (a.dataset.all === 'Hadir' || !s2.value) s2.value = a.dataset.all; }); return; }
      var sv = e.target.closest('[data-save]');
      if (sv) {
        var rows = Array.prototype.map.call(m.body.querySelectorAll('tbody tr'), function (tr) { return { StudentID: tr.dataset.sid, Status: tr.querySelector('select').value }; });
        var res = await busy(sv, function () { return A.call('SET_ATTENDANCE', { id: id, rows: rows }); });
        toast(res.saved + ' rekod dikemas kini'); m.close(); aKehadiran(parentView);
      }
    };
  }

  /* ---------- Scrim (admin) ---------- */
  async function aScrim(view) {
    view.innerHTML = spinner();
    var data;
    try { data = await A.call('SCRIMS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var div = scopeDiv() || ST.scDiv || 'MLBB', L = sl(div), sortK = ST.scSort || 'kda';
    var pemain = data.pemain.filter(function (p) { return p.Divisyen === div; }).sort(function (a, b) { return (b[sortK] || 0) - (a[sortK] || 0); });
    ST.scHero = {}; data.pemain.forEach(function (p) { ST.scHero[p.StudentID] = p.heroUtama || []; });
    var scrims = data.scrims.filter(function (x) { return x.Divisyen === div; });
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Log scrim</h2><div class="row"><div class="arena-filter" style="margin:0">' +
      gameKeys().map(function (g) { return '<button data-div="' + g + '" class="' + (div === g ? 'on' : '') + '">' + esc(CFG.GAMES[g].short) + '</button>'; }).join('') +
      '</div><button class="btn sm" data-add>' + ic('plus') + ' Rekod scrim</button></div></div>' +
      '<div class="sec-title" style="margin-top:4px"><h2>Statistik pemain <small>Bantu pilih skuad utama. Klik tajuk untuk susun.</small></h2></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th>' +
      [['main', 'Main'], ['menang', L.win], ['winRate', 'Win %'], ['kda', L.metric], ['K', L.kn], ['D', L.dn], ['A', L.an], ['mvp', 'MVP']].map(function (c) {
        return '<th style="cursor:pointer" data-sort="' + c[0] + '">' + esc(c[1]) + (sortK === c[0] ? ' ▼' : '') + '</th>';
      }).join('') + '<th>' + esc(L.hero) + ' utama</th></tr></thead><tbody>' +
      (pemain.length ? pemain.map(function (p) {
        return '<tr><td><div class="row" style="flex-wrap:nowrap">' + avatar(p.Divisyen, p.IGN, fotoOf(p.StudentID), 36) + '<div><b>' + esc(p.IGN) + '</b><div class="small muted">' + esc(p.Role || '') + '</div></div></div></td>' +
          '<td>' + esc(p.main) + '</td><td>' + esc(p.menang) + '</td><td>' + esc(p.winRate) + '%</td><td><b style="color:var(--ort)">' + esc(p.kda) + '</b></td><td>' + esc(p.K) + '</td><td>' + esc(p.D) + '</td><td>' + esc(p.A) + '</td><td>' + esc(p.mvp) + '</td><td class="small">' + esc(p.heroUtama.join(', ')) + '</td></tr>';
      }).join('') : '<tr><td colspan="10"><div class="empty">Belum ada data scrim untuk divisyen ini.</div></td></tr>') + '</tbody></table></div>' +
      '<div class="sec-title"><h2>Liga dalaman <small>Scrim latihan mingguan antara kumpulan. Rekod dengan jenis Liga dalaman.</small></h2></div>' + ligaTable((data.liga || {})[div], div, '') +
      '<div class="sec-title"><h2>Perlawanan <small>' + scrims.length + '</small></h2></div>' +
      (scrims.length ? '<div class="grid g2">' + scrims.map(function (x) {
        var a = x.pemain.filter(function (p) { return p.Pihak === 'A'; }), b = x.pemain.filter(function (p) { return p.Pihak === 'B'; });
        function side(lst) { return lst.map(function (p) { return '<div class="small">' + esc(p.IGN) + (p.Hero ? ' <span class="muted">' + esc(p.Hero) + '</span>' : '') + ' · ' + esc(p.K || 0) + '/' + esc(p.D || 0) + '/' + esc(p.A || 0) + (p.MVP === 'Ya' ? ' <b style="color:var(--ort)">MVP</b>' : '') + '</div>'; }).join('') || '<div class="small muted">—</div>'; }
        return '<div class="card" style="overflow:hidden">' + gwm(x.Divisyen, 'wm-side') + '<div class="row between"><span class="small muted">' + esc(fmtD(x.Tarikh)) + ' · ' + esc(x.Jenis) + '</span><span class="row">' + (x.bukti || []).map(function (id, i) { return '<button class="btn xs" data-ss="' + esc(id) + '" title="Screenshot bukti">' + ic('image') + ' SS' + (x.bukti.length > 1 ? ' ' + (i + 1) : '') + '</button>'; }).join('') + '<button class="btn dark xs" data-ed="' + esc(x.ScrimID) + '">' + ic('edit') + '</button><button class="btn dark xs" data-del="' + esc(x.ScrimID) + '">' + ic('trash') + '</button></span></div>' +
          '<h3 style="margin:8px 0;text-transform:none">' + scoreLine(x) + '</h3>' +
          '<div class="grid g2" style="gap:10px"><div>' + side(a) + '</div><div>' + side(b) + '</div></div>' + (x.Catatan ? '<div class="note small">' + esc(x.Catatan) + '</div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="empty">Belum ada scrim.</div>');
    view.onclick = async function (e) {
      var t = e.target;
      var dv = t.closest('[data-div]'); if (dv) { ST.scDiv = dv.dataset.div; return aScrim(view); }
      var ssb = t.closest('[data-ss]'); if (ssb) return lightbox(ssb.dataset.ss, 'Screenshot bukti scrim', '');
      var so = t.closest('[data-sort]'); if (so) { ST.scSort = so.dataset.sort; return aScrim(view); }
      var kump = (data.kumpulan || []).filter(function (g) { return g.Divisyen === div; });
      if (t.closest('[data-add]')) return scrimForm({ Divisyen: div, Tarikh: localToday(), Jenis: kump.some(function (g) { return g.Ahli; }) ? 'Liga dalaman' : 'Scrim dalaman', pemain: [] }, view, kump);
      var ed = t.closest('[data-ed]'); if (ed) return scrimForm(data.scrims.filter(function (x) { return x.ScrimID === ed.dataset.ed; })[0], view, kump);
      var dl = t.closest('[data-del]');
      if (dl) { if (!(await confirmBox('Padam rekod scrim ini? XP berkaitan akan ditarik balik.', 'Padam'))) return; await A.call('DELETE_SCRIM', { id: dl.dataset.del }); toast('Dipadam'); aScrim(view); }
    };
  }

  function scrimForm(x, parentView, kump) {
    kump = kump || [];
    var div = x.Divisyen, L = sl(div);
    var studs = ST.adm.students.filter(function (s2) { return s2.Status !== 'Alumni' && s2.Divisyen === div; });
    var teams = ST.adm.pasukan.filter(function (p) { return p.Divisyen === div; }).map(function (p) { return p.NamaPasukan; });
    var senarai = ((ST.adm && ST.adm.senarai) || {})[div] || [], semua = {};
    senarai.forEach(function (g) { g[1].forEach(function (h) { semua[h] = 1; }); });
    // Dropdown hero/senjata/formasi: kerap dimain pemain di atas, kemudian ikut kumpulan (role / jenis senjata)
    function heroSel(sid, val) {
      var kerap = ((ST.scHero || {})[sid] || []).filter(function (h) { return semua[h]; }), o = '<option value="">— ' + esc(L.hero.toLowerCase()) + ' —</option>';
      if (val && !semua[val]) o += '<option selected>' + esc(val) + '</option>';
      if (kerap.length) o += '<optgroup label="Kerap dimain">' + kerap.map(function (h) { return '<option value="' + esc(h) + '"' + (h === val ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</optgroup>';
      var sel = !kerap.length || kerap.indexOf(val) < 0;
      o += senarai.map(function (g) { return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (h) { return '<option value="' + esc(h) + '"' + (sel && h === val ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      return '<select class="inp" data-f="Hero" style="margin:0;width:150px">' + o + '<option value="__lain">Lain (taip sendiri)…</option></select>';
    }
    function prow(p) {
      return '<tr><td><select class="inp" data-f="StudentID" style="margin:0;min-width:150px"><option value="">— pemain —</option>' + studs.map(function (s2) { return '<option value="' + esc(s2.StudentID) + '"' + (p.StudentID === s2.StudentID ? ' selected' : '') + '>' + esc(s2.IGN) + '</option>'; }).join('') + '</select></td>' +
        '<td><select class="inp" data-f="Pihak" style="margin:0;width:70px"><option' + (p.Pihak !== 'B' ? ' selected' : '') + '>A</option><option' + (p.Pihak === 'B' ? ' selected' : '') + '>B</option></select></td>' +
        '<td>' + (senarai.length ? heroSel(p.StudentID, p.Hero || '') : '<input class="inp" data-f="Hero" value="' + esc(p.Hero || '') + '" style="margin:0;width:120px">') + '</td>' +
        ['K', 'D', 'A'].map(function (k) { return '<td><input class="inp" data-f="' + k + '" inputmode="numeric" value="' + esc(p[k] || '') + '" style="margin:0;width:58px;text-align:center"></td>'; }).join('') +
        '<td style="text-align:center"><input type="radio" name="mvp"' + (p.MVP === 'Ya' ? ' checked' : '') + '></td><td><button class="btn dark xs" data-rm type="button">' + ic('trash') + '</button></td></tr>';
    }
    function gopt(v) { return '<option value="">— pilih kumpulan —</option>' + kump.map(function (g) { return '<option value="' + esc(g.TeamID) + '"' + (g.TeamID === v ? ' selected' : '') + '>' + esc(g.NamaPasukan) + (g.Ahli ? '' : ' (kosong)') + '</option>'; }).join(''); }
    var rows0 = (x.pemain && x.pemain.length) ? x.pemain : [{ Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'B' }, { Pihak: 'B' }, { Pihak: 'B' }, { Pihak: 'B' }, { Pihak: 'B' }].slice(0, div === 'EFOOTBALL' ? 2 : 10);
    if (div === 'EFOOTBALL' && !(x.pemain && x.pemain.length)) rows0 = [{ Pihak: 'A' }, { Pihak: 'B' }];
    if (div === 'PUBG' && !(x.pemain && x.pemain.length)) rows0 = [{ Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'A' }, { Pihak: 'A' }];
    var pasteEg = div === 'PUBG' ? 'cth:\nHzq 5/820/1 M416 MVP\nAqil 2/400/0' : div === 'EFOOTBALL' ? 'cth:\nHzq 3/1/1 4-3-3 MVP\nAqil 1/3/0 4-2-3-1' : 'cth:\nHzq 8/2/5 Ling MVP\nAqil 3/4/10 Tigreal\nDnsh 6/3/7';
    function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
    // Cari pemain dari awal teks: cuba gabungan perkataan terpanjang dahulu
    function cariPemain(words) {
      for (var n = Math.min(words.length, 4); n >= 1; n--) {
        var q = norm(words.slice(0, n).join(' '));
        if (!q) continue;
        var tepat = studs.filter(function (s2) { return norm(s2.IGN) === q; });
        var mula = tepat.length ? tepat : studs.filter(function (s2) { return norm(s2.IGN).indexOf(q) === 0; });
        var ada = mula.length ? mula : (q.length >= 3 ? studs.filter(function (s2) { return norm(s2.IGN).indexOf(q) >= 0 || norm(s2.NamaPenuh).indexOf(q) >= 0; }) : []);
        if (ada.length === 1) return { s: ada[0], baki: words.slice(n) };
        if (ada.length > 1) return { ragu: ada.map(function (z) { return z.IGN; }) };
      }
      return null;
    }
    function cariHero(t) {
      var q = norm(t); if (!q) return '';
      var all = Object.keys(semua), h = all.filter(function (z) { return norm(z) === q; })[0] || all.filter(function (z) { return norm(z).indexOf(q) === 0; })[0];
      return h || String(t).trim().slice(0, 40);
    }
    function parsePaste(txt) {
      var out = [], gagal = [];
      String(txt || '').split(/[\n,;]+/).forEach(function (ln) {
        ln = ln.trim(); if (!ln) return;
        var mm = /(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)/.exec(ln) || /(\d+)\s*-\s*(\d+)\s*-\s*(\d+)(?!\s*-)/.exec(ln) || /(?:^|\s)(\d+)\s+(\d+)\s+(\d+)(?=\s|$)/.exec(ln);
        if (!mm) { gagal.push(ln + ' (tiada ' + L.k + '/' + L.d + '/' + L.a + ')'); return; }
        var kiri = ln.slice(0, mm.index).trim(), kanan = ln.slice(mm.index + mm[0].length).trim();
        var mvp = /\bmvp\b/i.test(ln); kiri = kiri.replace(/\bmvp\b/ig, '').trim(); kanan = kanan.replace(/\bmvp\b/ig, '').trim();
        var r = cariPemain(kiri.split(/\s+/).filter(String));
        if (!r) { gagal.push(ln + ' (pemain tak dijumpai)'); return; }
        if (r.ragu) { gagal.push(ln + ' (kabur: ' + r.ragu.slice(0, 3).join(' / ') + ')'); return; }
        out.push({ StudentID: r.s.StudentID, IGN: r.s.IGN, K: mm[1], D: mm[2], A: mm[3], Hero: cariHero([r.baki.join(' '), kanan].join(' ').trim()), MVP: mvp ? 'Ya' : 'Tidak' });
      });
      return { ok: out, gagal: gagal };
    }
    var m = modal(x.ScrimID ? 'Edit scrim' : 'Rekod scrim ' + gameName(div), '' +
      '<div class="form-grid">' +
      '<label class="f">Tarikh<input type="date" data-s="Tarikh" value="' + esc(x.Tarikh || '') + '"></label>' +
      '<label class="f">Jenis<select data-s="Jenis">' + ['Liga dalaman', 'Scrim dalaman', 'Scrim luar', 'Custom tapisan'].map(function (j) { return '<option' + (x.Jenis === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') + '</select></label>' +
      '<label class="f" data-liga>Kumpulan A<select data-s="TeamA">' + gopt(x.TeamA) + '</select></label>' +
      (div === 'PUBG' ? '' : '<label class="f" data-liga>Kumpulan B<select data-s="TeamB">' + gopt(x.TeamB) + '</select></label>') +
      '<label class="f" data-bebas>Pasukan A<input data-s="PasukanA" list="dl-team" value="' + esc(x.PasukanA || '') + '"></label>' +
      '<label class="f" data-bebas>' + (div === 'PUBG' ? 'Lobi / lawan (pilihan)' : 'Pasukan B / lawan') + '<input data-s="PasukanB" list="dl-team" value="' + esc(x.PasukanB === 'Lobi' ? '' : (x.PasukanB || '')) + '"></label>' +
      (div === 'PUBG' ?
        '<label class="f">Kedudukan squad (#)<input data-s="Kedudukan" inputmode="numeric" value="' + esc(x.Kedudukan || '') + '" placeholder="1 = chicken dinner"></label>' +
        '<label class="f">Jumlah pasukan dalam lobi<input data-s="JumlahPasukan" inputmode="numeric" value="' + esc(x.JumlahPasukan || '') + '" placeholder="cth 26"></label>'
        : '<label class="f">Skor A<input data-s="SkorA" inputmode="numeric" value="' + esc(x.SkorA || '') + '"></label>' +
        '<label class="f">Skor B<input data-s="SkorB" inputmode="numeric" value="' + esc(x.SkorB || '') + '"></label>') +
      '<label class="f full">Catatan<input data-s="Catatan" value="' + esc(x.Catatan || '') + '" placeholder="cth: BO3, draft pick, kelemahan rotation"></label>' +
      '<datalist id="dl-team">' + teams.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist></div>' +
      '<p class="small muted">' + (div === 'PUBG' ? 'Rekod squad KAGE (pihak A). Kedudukan #1 = chicken dinner, dikira menang.' : 'Untuk scrim luar, rekod pemain KAGE sahaja (pihak A).') + ' Statistik: ' + esc(L.kn + ' / ' + L.dn + ' / ' + L.an) + '.</p>' +
      '<div class="card" style="margin:0 0 12px;padding:12px 14px;background:var(--bg2,#f6f7fb)"><div class="row between"><b>' + ic('list') + ' Tampal statistik</b><span class="small muted">Isi jadual sekali gus</span></div>' +
        '<textarea class="inp" data-paste rows="3" style="margin:8px 0 6px;min-height:70px;font-family:inherit" placeholder="' + esc(pasteEg) + '"></textarea>' +
        '<div class="small muted">Satu pemain setiap baris atau dipisah koma: <b>IGN ' + esc(L.k + '/' + L.d + '/' + L.a) + '</b>, ' + esc(L.hero.toLowerCase()) + ' dan MVP pilihan. Nama boleh pendek, cth "hzq". Pemain kumpulan B masuk pihak B sendiri.</div>' +
        '<div class="row" style="margin-top:8px;gap:8px"><button class="btn sm" type="button" data-fill>Isi ke jadual</button><span class="small" data-pmsg></span></div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pemain</th><th>Pihak</th><th>' + esc(L.hero) + '</th><th>' + esc(L.k) + '</th><th>' + esc(L.d) + '</th><th>' + esc(L.a) + '</th><th>MVP</th><th></th></tr></thead><tbody>' + rows0.map(prow).join('') + '</tbody></table></div>' +
      '<button class="btn dark xs" data-addrow type="button" style="margin-top:8px">' + ic('plus') + ' Tambah pemain</button>' +
      '<label class="drop" style="margin-top:12px">' + ic('upload') + ' <span data-ssl>Screenshot keputusan sebagai bukti (pilihan, boleh lebih dari satu)' + (x.bukti && x.bukti.length ? ' · ' + x.bukti.length + ' sudah dilampir' : '') + '</span><input type="file" accept="image/*" multiple hidden data-ssf></label>' +
      '<div class="err" data-err></div><button class="btn block" data-save style="margin-top:10px">Simpan scrim</button>', { wide: true });
    function ligaMode() {
      var on = m.body.querySelector('[data-s="Jenis"]').value === 'Liga dalaman';
      m.body.querySelectorAll('[data-liga]').forEach(function (el) { el.style.display = on ? '' : 'none'; });
      m.body.querySelectorAll('[data-bebas]').forEach(function (el) { el.style.display = on ? 'none' : ''; });
    }
    ligaMode();
    // pilih kumpulan: isi baris pemain pihak itu dengan ahli kumpulan (jika belum diisi)
    m.body.addEventListener('change', function (e) {
      if (e.target.matches('[data-s="Jenis"]')) return ligaMode();
      if (e.target.matches('select[data-f="Hero"]') && e.target.value === '__lain') {
        var inp = document.createElement('input'); inp.className = 'inp'; inp.dataset.f = 'Hero'; inp.maxLength = 40; inp.placeholder = 'Taip ' + L.hero.toLowerCase(); inp.style.cssText = 'margin:0;width:150px';
        e.target.replaceWith(inp); inp.focus(); return;
      }
      if (e.target.matches('[data-f="StudentID"]') && senarai.length) {
        // pemain bertukar: susun semula "Kerap dimain" untuk pemain itu
        var hs = e.target.closest('tr').querySelector('select[data-f="Hero"]');
        if (hs) hs.outerHTML = heroSel(e.target.value, hs.value);
        return;
      }
      var side = e.target.matches('[data-s="TeamA"]') ? 'A' : e.target.matches('[data-s="TeamB"]') ? 'B' : '';
      if (!side) return;
      var g = kump.filter(function (k) { return k.TeamID === e.target.value; })[0];
      if (!g) return;
      var tb = m.body.querySelector('tbody');
      var rowsS = Array.prototype.filter.call(tb.querySelectorAll('tr'), function (tr) { return tr.querySelector('[data-f="Pihak"]').value === side; });
      if (rowsS.some(function (tr) { return tr.querySelector('[data-f="StudentID"]').value; })) return;
      rowsS.forEach(function (tr) { tr.remove(); });
      var html = String(g.Ahli || '').split(',').filter(String).map(function (id) { return prow({ StudentID: id, Pihak: side }); }).join('');
      if (side === 'A') tb.insertAdjacentHTML('afterbegin', html); else tb.insertAdjacentHTML('beforeend', html);
    });
    m.body.querySelector('[data-ssf]').onchange = function (e) { var n = e.target.files.length; if (n) m.body.querySelector('[data-ssl]').textContent = n + ' screenshot dipilih, dimuat naik selepas simpan'; };
    m.body.onclick = async function (e) {
      var t = e.target;
      if (t.closest('[data-addrow]')) { m.body.querySelector('tbody').insertAdjacentHTML('beforeend', prow({ Pihak: 'A' })); return; }
      if (t.closest('[data-fill]')) {
        var pr = parsePaste(m.body.querySelector('[data-paste]').value), tb = m.body.querySelector('tbody'), msg = m.body.querySelector('[data-pmsg]');
        if (!pr.ok.length && !pr.gagal.length) { msg.textContent = 'Kotak kosong.'; return; }
        var liga = m.body.querySelector('[data-s="Jenis"]').value === 'Liga dalaman';
        function ahliOf(sel) { var el = m.body.querySelector(sel), g = el && kump.filter(function (k) { return k.TeamID === el.value; })[0]; return g ? String(g.Ahli || '').split(',') : []; }
        var ahliB = liga ? ahliOf('[data-s="TeamB"]') : [];
        if (pr.ok.some(function (p) { return p.MVP === 'Ya'; })) tb.querySelectorAll('input[type=radio]').forEach(function (r) { r.checked = false; });
        pr.ok.forEach(function (p) {
          var trs = Array.prototype.slice.call(tb.querySelectorAll('tr'));
          var tr = trs.filter(function (r) { return r.querySelector('[data-f="StudentID"]').value === p.StudentID; })[0];
          p.Pihak = tr ? tr.querySelector('[data-f="Pihak"]').value : (div !== 'PUBG' && ahliB.indexOf(p.StudentID) >= 0 ? 'B' : 'A');
          if (tr && !p.Hero) { var hv = tr.querySelector('[data-f="Hero"]'); if (hv && hv.value !== '__lain') p.Hero = hv.value; }
          if (!tr) tr = trs.filter(function (r) { return !r.querySelector('[data-f="StudentID"]').value && r.querySelector('[data-f="Pihak"]').value === p.Pihak; })[0];
          var html = prow(p);
          if (tr) tr.outerHTML = html; else tb.insertAdjacentHTML('beforeend', html);
        });
        msg.innerHTML = '<span style="color:var(--green,#16a34a)">' + pr.ok.length + ' pemain diisi' + (pr.ok.length ? ': ' + esc(pr.ok.map(function (p) { return p.IGN; }).join(', ')) : '') + '.</span> ' +
          (pr.gagal.length ? '<br><span style="color:var(--red)">Tak dapat dibaca: ' + esc(pr.gagal.join(' · ')) + '</span>' : '') + ' Semak jadual sebelum simpan.';
        return;
      }
      var rm = t.closest('[data-rm]'); if (rm) { rm.closest('tr').remove(); return; }
      var sv = t.closest('[data-save]');
      if (!sv) return;
      var d = { ScrimID: x.ScrimID || '', Divisyen: div };
      m.body.querySelectorAll('[data-s]').forEach(function (el) { d[el.dataset.s] = el.value.trim(); });
      if (d.Jenis !== 'Liga dalaman') { d.TeamA = ''; d.TeamB = ''; }
      var players = Array.prototype.map.call(m.body.querySelectorAll('tbody tr'), function (tr) {
        var p = {};
        tr.querySelectorAll('[data-f]').forEach(function (el) { p[el.dataset.f] = el.value.trim(); });
        p.MVP = tr.querySelector('input[type=radio]').checked ? 'Ya' : 'Tidak';
        return p;
      }).filter(function (p) { return p.StudentID; });
      var files = Array.prototype.slice.call(m.body.querySelector('[data-ssf]').files || []);
      sv.disabled = true;
      try {
        var res = await A.call('SAVE_SCRIM', { data: d, players: players });
        for (var i = 0; i < files.length; i++) {
          m.body.querySelector('[data-ssl]').textContent = 'Memuat naik screenshot ' + (i + 1) + '/' + files.length + '...';
          await A.call('UPLOAD_MEDIA', { jenis: 'Scrim', rujukan: res.ScrimID, tajuk: 'Bukti scrim ' + d.Tarikh, full: await compressImage(files[i], 1600, 0.82), thumb: await makeThumb(files[i], 480, 45000) });
        }
        m.close(); toast('Scrim disimpan. XP pemain dikemas kini.'); aScrim(parentView);
      } catch (er) { m.body.querySelector('[data-err]').textContent = er.message; }
      finally { sv.disabled = false; }
    };
  }

  /* ---------- Maklum balas (admin) ---------- */
  async function aMaklumBalas(view) {
    view.innerHTML = spinner();
    var list;
    try { list = await A.call('FEEDBACK'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var f = ST.fbFilter || 'Aktif';
    var shown = list.filter(function (x) { return f === 'Semua' || (f === 'Aktif' ? (x.Status === 'Baru' || x.Status === 'Dalam tindakan') : x.Status === f); });
    var n = function (st) { return list.filter(function (x) { return x.Status === st; }).length; };
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Maklum balas</h2><div class="arena-filter" style="margin:0">' +
      ['Aktif', 'Selesai', 'Ditolak', 'Semua'].map(function (k) { return '<button data-ff="' + k + '" class="' + (f === k ? 'on' : '') + '">' + k + '</button>'; }).join('') + '</div></div>' +
      '<p class="small muted" style="margin-top:-4px">Cadangan dan laporan masalah daripada pelajar melalui butang Maklum balas di portal. Balasan anda dipapar kepada pelajar itu sahaja.</p>' +
      '<div class="grid g4">' + tile('chat', n('Baru'), 'Baru', 'Belum dibaca') + tile('clock', n('Dalam tindakan'), 'Dalam tindakan', '') + tile('check', n('Selesai'), 'Selesai', '') + tile('x', n('Ditolak'), 'Ditolak', '') + '</div>' +
      '<div style="margin-top:16px">' + (shown.length ? shown.map(function (x) {
        return '<div class="card" style="margin-bottom:12px"><div class="row between" style="align-items:flex-start"><div><h3 style="margin:0 0 2px">' + esc(x.Tajuk) + '</h3>' +
          '<div class="small muted">' + esc(x.IGN) + (x.Divisyen ? ' · ' + esc(gameName(x.Divisyen)) : '') + ' · ' + esc(x.Jenis) + ' · ' + esc(fmtD(String(x.Tarikh).slice(0, 10))) + ' ' + esc(String(x.Tarikh).slice(11, 16)) + '</div></div>' + fbChip(x.Status) + '</div>' +
          '<p style="white-space:pre-wrap;margin:10px 0">' + esc(x.Mesej) + '</p>' +
          (x.Balasan ? '<div class="small" style="border-left:3px solid var(--or);padding-left:10px;margin-bottom:10px;white-space:pre-wrap"><b>Balasan (' + esc(x.DibalasOleh) + '):</b> ' + esc(x.Balasan) + '</div>' : '') +
          '<div class="row" style="gap:6px"><button class="btn sm" data-rep="' + esc(x.FID) + '">' + ic('edit') + ' Balas / status</button><button class="btn dark xs" data-fdel="' + esc(x.FID) + '">' + ic('trash') + '</button></div></div>';
      }).join('') : '<div class="empty">Tiada maklum balas dalam senarai ini.</div>') + '</div>';
    view.onclick = async function (e) {
      var t = e.target;
      var ff = t.closest('[data-ff]'); if (ff) { ST.fbFilter = ff.dataset.ff; return aMaklumBalas(view); }
      var rp = t.closest('[data-rep]');
      if (rp) {
        var x = list.filter(function (y) { return y.FID === rp.dataset.rep; })[0];
        return openForm({
          title: 'Balas: ' + x.Tajuk, data: { Status: x.Status === 'Baru' ? 'Dalam tindakan' : x.Status, Balasan: x.Balasan },
          fields: [{ k: 'Status', l: 'Status', t: 'select', o: ['Baru', 'Dalam tindakan', 'Selesai', 'Ditolak'] }, { k: 'Balasan', l: 'Balasan kepada pelajar (pilihan)', t: 'textarea', full: 1 }],
          onSave: async function (v) { await A.call('REPLY_FEEDBACK', { id: x.FID, status: v.Status, balasan: v.Balasan }); toast('Disimpan'); await loadAdmin(true); }
        });
      }
      var fd = t.closest('[data-fdel]');
      if (fd) { if (!(await confirmBox('Padam maklum balas ini?', 'Padam'))) return; await A.call('DELETE_FEEDBACK', { id: fd.dataset.fdel }); toast('Dipadam'); aMaklumBalas(view); }
    };
  }

  /* ---------- Kewangan (superadmin) ---------- */
  function rm(n) { return 'RM' + Number(n || 0).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  async function aKewangan(view) {
    view.innerHTML = spinner();
    var tahun = ST.kwTahun || String(new Date().getFullYear()), f;
    try { f = await A.call('FINANCE', { tahun: tahun }); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var r = f.ringkasan, maxK = Math.max.apply(null, f.ikutKategori.map(function (k) { return k.Jumlah; }).concat([1]));
    var belum = f.yuranTahunan ? f.yuranAhli.filter(function (y) { return y.dibayar < f.yuranTahunan; }) : [];
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Kewangan kelab</h2><div class="row">' +
      '<select class="inp" id="kw-y" style="width:110px">' + [0, 1, 2, 3].map(function (i) { var y = String(new Date().getFullYear() - i); return '<option' + (y === tahun ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>' +
      '<button class="btn dark sm" data-csv>' + ic('down') + ' CSV</button><button class="btn sm" data-add="Masuk">' + ic('plus') + ' Masuk</button><button class="btn red sm" data-add="Keluar">' + ic('plus') + ' Keluar</button></div></div>' +
      '<div class="grid g4">' + tile('flag', rm(r.bakiAwal), 'Baki awal ' + tahun, 'Dibawa dari tahun lepas') + tile('down', rm(r.masuk), 'Pendapatan', f.rows.filter(function (x) { return x.Jenis === 'Masuk'; }).length + ' transaksi') +
      tile('upload', rm(r.keluar), 'Perbelanjaan', f.rows.filter(function (x) { return x.Jenis === 'Keluar'; }).length + ' transaksi') + tile('chart', rm(r.bakiAkhir), 'Baki semasa', r.bakiAkhir < 0 ? 'Defisit!' : 'Baki awal + masuk − keluar') + '</div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>Ikut kategori</h3>' + (f.ikutKategori.length ? f.ikutKategori.map(function (k) {
        return '<div style="margin:8px 0"><div class="row between small"><span>' + esc(k.Kategori) + ' <span class="chip ' + (k.Jenis === 'Masuk' ? 'green' : 'red') + '">' + esc(k.Jenis) + '</span></span><b>' + rm(k.Jumlah) + '</b></div>' +
          '<div class="xpbar" style="background:var(--panel2);margin-top:4px"><i style="width:' + (k.Jumlah / maxK * 100).toFixed(1) + '%;background:' + (k.Jenis === 'Masuk' ? 'var(--green)' : 'var(--red)') + ';box-shadow:none"></i></div></div>';
      }).join('') : '<div class="empty">Tiada transaksi.</div>') + '</div>' +
      '<div class="card"><h3>Yuran ahli ' + esc(tahun) + '</h3>' + (f.yuranTahunan ? '<p class="small" style="margin-top:0">Yuran tahunan <b>' + rm(f.yuranTahunan) + '</b> · <b>' + (f.yuranAhli.length - belum.length) + '/' + f.yuranAhli.length + '</b> selesai. Pelajar nampak status yuran mereka di portal.</p>' +
        '<div style="max-height:300px;overflow:auto">' + f.yuranAhli.map(function (y) {
          var ok2 = y.dibayar >= f.yuranTahunan;
          return '<div class="member"><div><b>' + esc(y.IGN) + '</b><div class="small muted">' + esc(y.NamaPenuh) + '</div></div><div class="row">' + (ok2 ? '<span class="chip green">Selesai</span>' : '<span class="chip red">Baki ' + rm(f.yuranTahunan - y.dibayar) + '</span><button class="btn green xs" data-bayar="' + esc(y.StudentID) + '" data-amt="' + esc((f.yuranTahunan - y.dibayar).toFixed(2)) + '">Rekod bayar</button>') + '</div></div>';
        }).join('') + '</div>' : '<div class="empty">Yuran tahunan belum ditetapkan. Tetapkan di tab <b>Tetapan</b>.</div>') + '</div></div>' +
      '<div class="sec-title"><h2>Transaksi ' + esc(tahun) + ' <small>' + f.rows.length + '</small></h2></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tarikh</th><th>Perkara</th><th>Kategori</th><th>Kaedah / rujukan</th><th style="text-align:right">Masuk</th><th style="text-align:right">Keluar</th><th></th></tr></thead><tbody>' +
      (f.rows.length ? f.rows.map(function (x) {
        return '<tr><td>' + esc(fmtD(x.Tarikh)) + '</td><td><b>' + esc(x.Perkara) + '</b>' + (x.IGN ? '<div class="small muted">' + esc(x.IGN) + '</div>' : '') + (x.Pertandingan ? '<div class="small muted">' + esc(x.Pertandingan) + '</div>' : '') + (x.Catatan ? '<div class="small muted">' + esc(x.Catatan) + '</div>' : '') + '</td>' +
          '<td class="small">' + esc(x.Kategori) + '</td><td class="small">' + esc(x.Kaedah || '') + (x.Rujukan ? '<br>' + esc(x.Rujukan) : '') + '</td>' +
          '<td style="text-align:right;color:var(--green);font-weight:700">' + (x.Jenis === 'Masuk' ? rm(x.Jumlah) : '') + '</td><td style="text-align:right;color:var(--red);font-weight:700">' + (x.Jenis === 'Keluar' ? rm(x.Jumlah) : '') + '</td>' +
          '<td class="act">' + x.resit.map(function (id, i) { return '<button class="btn xs" data-resit="' + esc(id) + '" title="Resit">' + ic('image') + (x.resit.length > 1 ? ' ' + (i + 1) : '') + '</button> '; }).join('') +
          '<button class="btn dark xs" data-ed="' + esc(x.TxID) + '">' + ic('edit') + '</button> <button class="btn dark xs" data-del="' + esc(x.TxID) + '">' + ic('trash') + '</button></td></tr>';
      }).join('') : '<tr><td colspan="7"><div class="empty">Belum ada transaksi untuk ' + esc(tahun) + '.</div></td></tr>') + '</tbody></table></div>';

    function form(data) {
      var studs = ST.adm.students.filter(function (x) { return x.Status !== 'Alumni'; });
      var m = openForm({
        title: (data.TxID ? 'Edit ' : 'Rekod ') + (data.Jenis === 'Masuk' ? 'pendapatan' : 'perbelanjaan'), data: data, wide: true,
        fields: function (d) {
          return [
            { k: 'Jenis', l: 'Jenis', t: 'select', o: ['Masuk', 'Keluar'], rerender: 1 },
            { k: 'Tarikh', l: 'Tarikh', t: 'date', req: 1 },
            { k: 'Kategori', l: 'Kategori', t: 'select', o: d.Jenis === 'Keluar' ? f.katKeluar : f.katMasuk, req: 1 },
            { k: 'Jumlah', l: 'Jumlah (RM)', req: 1, ph: 'cth 30.50' },
            { k: 'Perkara', l: 'Perkara', req: 1, full: 1, ph: 'cth Yuran penyertaan MSSD Gombak' },
            { k: 'Kaedah', l: 'Kaedah', t: 'select', o: ['', 'Tunai', 'Pindahan bank', 'DuitNow / QR', 'Cek', 'Lain-lain'] },
            { k: 'Rujukan', l: 'No. resit / rujukan' },
            { k: 'StudentID', l: 'Pelajar berkaitan (cth yuran)', t: 'select', o: [['', '—']].concat(studs.map(function (x) { return [x.StudentID, x.IGN + ' (' + x.NamaPenuh + ')']; })) },
            { k: 'TournID', l: 'Pertandingan berkaitan', t: 'select', o: [['', '—']].concat(ST.adm.pertandingan.slice().sort(function (a, b) { return a.TarikhMula < b.TarikhMula ? 1 : -1; }).map(function (x) { return [x.TournID, x.Nama]; })) },
            { k: 'Catatan', l: 'Catatan', full: 1 }
          ];
        },
        extra: function () { return '<label class="drop full" style="margin-bottom:12px">' + ic('upload') + ' <span data-rl>Gambar resit (pilihan)</span><input type="file" accept="image/*" hidden data-rf></label>'; },
        onSave: async function (v) {
          var res = await A.call('SAVE_TX', { data: v });
          var fi = m.body.querySelector('[data-rf]');
          if (fi && fi.files[0]) await A.call('UPLOAD_MEDIA', { jenis: 'Resit', rujukan: res.TxID, tajuk: 'Resit ' + v.Perkara, full: await compressImage(fi.files[0], 1600, 0.85), thumb: await makeThumb(fi.files[0], 360, 30000) });
          toast('Transaksi disimpan'); aKewangan(view);
        }
      });
      m.body.addEventListener('change', function (e) { if (e.target.matches('[data-rf]') && e.target.files[0]) m.body.querySelector('[data-rl]').textContent = e.target.files[0].name; });
    }
    view.querySelector('#kw-y').onchange = function (e) { ST.kwTahun = e.target.value; aKewangan(view); };
    view.onclick = async function (e) {
      var t = e.target;
      var ad = t.closest('[data-add]'); if (ad) return form({ Jenis: ad.dataset.add, Tarikh: localToday() });
      var by = t.closest('[data-bayar]'); if (by) return form({ Jenis: 'Masuk', Kategori: 'Yuran ahli', Tarikh: localToday(), StudentID: by.dataset.bayar, Jumlah: by.dataset.amt, Perkara: 'Yuran ahli ' + tahun, Kaedah: 'Tunai' });
      var ed = t.closest('[data-ed]'); if (ed) return form(f.rows.filter(function (x) { return x.TxID === ed.dataset.ed; })[0]);
      var rs = t.closest('[data-resit]'); if (rs) return lightbox(rs.dataset.resit, 'Resit', '');
      var dl = t.closest('[data-del]');
      if (dl) { if (!(await confirmBox('Padam transaksi ini berserta gambar resit?', 'Padam'))) return; await A.call('DELETE_TX', { id: dl.dataset.del }); toast('Dipadam'); return aKewangan(view); }
      if (t.closest('[data-csv]')) {
        downloadCSV('Kewangan_KAGE_' + tahun, f.rows, [['Tarikh', 'Tarikh'], ['Jenis', 'Jenis'], ['Kategori', 'Kategori'], ['Perkara', 'Perkara'], ['Jumlah', 'Jumlah (RM)'], ['Kaedah', 'Kaedah'], ['Rujukan', 'Rujukan'], ['IGN', 'Pelajar'], ['Pertandingan', 'Pertandingan'], ['Catatan', 'Catatan'], ['DirekodOleh', 'Direkod oleh']]);
      }
    };
  }

  /* ---------- Tetapan umum (superadmin) ---------- */
  async function aTetapan(view) {
    view.innerHTML = spinner();
    var c;
    try { c = await A.call('GET_SETTINGS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var groups = [
      ['Kumpulan & liga dalaman', 'Nama kumpulan jadi KAGE ALPHA <nama khas>, dan Skuad Utama jadi KAGE <nama skuad> <nama khas>. Lepas tukar, klik Sediakan / kemas kini kumpulan di tab Pasukan untuk namakan semula.', [
        { k: 'NAMA_KHAS_MLBB', l: 'Nama khas MLBB' }, { k: 'NAMA_KHAS_PUBG', l: 'Nama khas PUBG' }, { k: 'NAMA_KHAS_EFOOTBALL', l: 'Nama khas eFootball' },
        { k: 'NAMA_SKUAD_UTAMA', l: 'Nama Skuad Utama' }, { k: 'LIGA_MULA', l: 'Liga musim ini bermula', t: 'date', hint: 'Kosong = 1 Januari tahun semasa' }]],
      ['Disiplin', 'Rekod mencarut ketika bermain. Lebih daripada had dalam tahun semasa = disekat daripada pertandingan.', [
        { k: 'DISIPLIN_XP', l: 'XP ditolak setiap kesalahan', t: 'number' }, { k: 'DISIPLIN_HAD', l: 'Had mencarut setahun', t: 'number', hint: 'Disekat bila melebihi nilai ini' }]],
      ['XP laporan latihan', 'Bonus XP bila pengurus tanda pemain dalam laporan selepas sesi. Ubah nilai di sini berkuat kuasa untuk semua laporan, termasuk yang lama.', [
        { k: 'XP_MENONJOL', l: 'XP pemain menonjol', t: 'number' }, { k: 'XP_MVP_LATIHAN', l: 'XP MVP pasukan menang', t: 'number' }]],
      ['Senarai pilihan scrim', 'Pilihan dropdown dalam borang scrim. Satu baris = satu kumpulan, format "Kumpulan: nama, nama, nama". Tambah hero baharu di sini bila dilancarkan.', [
        { k: 'SENARAI_MLBB', l: 'Hero MLBB (ikut role)', t: 'textarea', full: 1 }, { k: 'SENARAI_PUBG', l: 'Senjata PUBG (ikut jenis)', t: 'textarea', full: 1 }, { k: 'SENARAI_EFOOTBALL', l: 'Formasi eFootball', t: 'textarea', full: 1 }]],
      ['Sijil', 'Nama & jawatan pada sijil penyertaan/pencapaian.', [{ k: 'SIJIL_PENANDATANGAN', l: 'Penandatangan' }, { k: 'SIJIL_JAWATAN', l: 'Jawatan' }]],
      ['Yuran ahli', 'Jumlah yuran tahunan. 0 = tiada yuran (status yuran tidak dipaparkan kepada pelajar).', [{ k: 'YURAN_TAHUNAN', l: 'Yuran tahunan (RM)', t: 'number' }]],
      ['Emel keputusan permohonan', 'Dihantar dari akaun Google pemilik Sheet. Ganti automatik: {NAMA} {IGN} {DIVISYEN} {ID} {PORTAL}. Kata laluan tidak pernah dihantar melalui emel.', [{ k: 'EMEL_TERIMA', l: 'Emel: diterima', t: 'textarea', full: 1 }, { k: 'EMEL_TOLAK', l: 'Emel: ditolak', t: 'textarea', full: 1 }]]
    ];
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Tetapan</h2><button class="btn sm" data-save>Simpan semua</button></div>' +
      '<p class="small muted" style="margin-top:-4px">Tetapan akademik ada di tab Akademik, tempoh simpanan & kehadiran di Data & PDPA.</p>' +
      groups.map(function (g) {
        return '<div class="card" style="margin-bottom:16px"><h3>' + esc(g[0]) + '</h3><p class="small muted" style="margin-top:-6px">' + esc(g[1]) + '</p><form class="form-grid">' + g[2].map(function (fl) { return fieldHtml(fl, c); }).join('') + '</form></div>';
      }).join('');
    view.querySelectorAll('textarea').forEach(function (ta) { ta.style.minHeight = '220px'; });
    view.querySelector('[data-save]').onclick = async function () {
      var v = {};
      groups.forEach(function (g, i) { Object.assign(v, readForm(view.querySelectorAll('form')[i], g[2])); });
      await busy(this, function () { return A.call('SAVE_SETTINGS', { data: v }); });
      toast('Tetapan disimpan');
    };
  }

  /* ---------- Data & PDPA (superadmin) ---------- */
  async function aPdpa(view) {
    view.innerHTML = spinner();
    var r;
    try { r = await A.call('PDPA_STATUS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var c = r.settings, due = r.alumni.filter(function (a) { return a.tamat; });
    var fields = [
      { k: 'RETENSI_ALUMNI_BULAN', l: 'Padam data alumni selepas (bulan)', t: 'number' },
      { k: 'RETENSI_PERMOHONAN_BULAN', l: 'Padam permohonan selesai selepas (bulan)', t: 'number' },
      { k: 'RETENSI_SS_BULAN', l: 'Padam fail SS latihan selepas (bulan)', t: 'number', hint: 'Rekod & XP kekal, hanya fail gambar dibuang' },
      { k: 'LEWAT_MINIT', l: 'Kehadiran: dikira lewat selepas (minit)', t: 'number' },
      { k: 'LEWAT_XP_PERATUS', l: 'Kehadiran: XP bila lewat (% daripada XP penuh)', t: 'number', hint: '50 = separuh, 0 = tiada XP' }
    ];
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Data & PDPA</h2></div>' +
      '<div class="grid g4">' + tile('users', due.length, 'Alumni tamat tempoh', r.alumni.length + ' alumni keseluruhan') + tile('list', r.permohonanTamat, 'Permohonan lama', 'Diterima / ditolak') + tile('image', r.ssTamat, 'Fail SS lama', 'Dalam Drive') +
      tile('shield', r.trigger === true ? 'ON' : 'OFF', 'Pembersihan automatik', r.trigger === true ? 'Setiap hari ~3 pagi' : 'Aktifkan dari menu Sheet') + '</div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>Tempoh simpanan</h3><form class="form-grid">' + fields.map(function (f) { return fieldHtml(f, c); }).join('') + '</form><button class="btn sm" data-save>Simpan tetapan</button>' +
      '<p class="small muted">Selaraskan tempoh ini dengan notis privasi (kini: alumni 12 bulan).</p></div>' +
      '<div class="card"><h3>Jalankan pembersihan</h3><p class="small" style="margin-top:0">Akan dipadam: <b>' + due.length + '</b> alumni (data peribadi, akaun, markah, kehadiran, foto), <b>' + r.permohonanTamat + '</b> permohonan lama, <b>' + r.ssTamat + '</b> fail SS. Rekod pencapaian pasukan kekal tanpa nama.</p>' +
      '<button class="btn red sm" data-purge' + (due.length + r.permohonanTamat + r.ssTamat ? '' : ' disabled') + '>' + ic('trash') + ' Bersihkan sekarang</button>' +
      '<p class="small muted">Automatik: dalam Google Sheet, menu <b>KAGE → Aktifkan pembersihan data automatik</b>. Alumni lama tanpa tarikh alumni akan mula dikira dari tarikh pembersihan pertama.</p></div></div>' +
      '<div class="sec-title"><h2>Alumni <small>' + r.alumni.length + '</small></h2></div>' +
      (r.alumni.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ID</th><th>Nama</th><th>IGN</th><th>Jadi alumni</th><th>Status</th></tr></thead><tbody>' + r.alumni.map(function (a) {
        return '<tr><td>' + esc(a.StudentID) + '</td><td>' + esc(a.NamaPenuh) + '</td><td>' + esc(a.IGN) + '</td><td>' + esc(fmtD(a.TarikhAlumni) || 'belum direkod') + '</td><td>' + (a.tamat ? '<span class="chip red">Tamat tempoh</span>' : '<span class="chip">Disimpan</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">Tiada alumni.</div>');
    view.onclick = async function (e) {
      var t = e.target;
      var sv = t.closest('[data-save]');
      if (sv) { await busy(sv, function () { return A.call('SAVE_SETTINGS', { data: readForm(view.querySelector('form'), fields) }); }); toast('Disimpan'); return aPdpa(view); }
      var pg = t.closest('[data-purge]');
      if (pg) {
        if (!(await confirmBox('Padam data yang tamat tempoh secara kekal? Tindakan ini tidak boleh dibatalkan.', 'Padam kekal'))) return;
        var res = await busy(pg, function () { return A.call('PURGE_NOW'); });
        toast('Dibersihkan: ' + res.alumni + ' alumni, ' + res.permohonan + ' permohonan, ' + res.ss + ' fail SS'); ST.full = null; aPdpa(view);
      }
    };
  }

  async function delEnt(name, id, msg) {
    if (!(await confirmBox(msg, 'Padam'))) return;
    try { await A.call('DELETE_ENTITY', { entity: name, id: id }); toast('Dipadam'); refresh(); }
    catch (er) { toast(er.message, true); }
  }

  /* ---------- Pengguna & audit (superadmin) ---------- */
  async function aPengguna(view) {
    view.innerHTML = spinner();
    try { ST.users = await A.call('USERS'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    var staff = ST.users.filter(function (u) { return u.Role !== 'pelajar'; });
    var stu = ST.users.filter(function (u) { return u.Role === 'pelajar'; });
    function rowsHtml(list) {
      return list.map(function (u) {
        return '<tr><td><b>' + esc(u.Username) + '</b></td><td>' + esc(u.NamaPaparan) + '</td><td><span class="chip ' + (u.Role === 'superadmin' ? 'or' : '') + '">' + esc(u.Role) + '</span>' + (u.Role === 'admin' ? '<div class="small muted" style="margin-top:3px">' + (u.Divisyen ? esc(gameName(u.Divisyen)) + ' sahaja' : 'Semua divisyen') + '</div>' : '') + '</td><td>' + statusChip(u.Aktif) + (u.MustChange === 'Ya' ? ' <span class="chip">belum tukar kata laluan</span>' : '') + '</td><td class="small">' + esc(fmtD(u.LastLogin) || '—') + '</td>' +
          '<td class="act">' + (u.Role !== 'pelajar' ? '<button class="btn dark xs" data-role="' + esc(u.Username) + '">Peranan</button> ' : '') + '<button class="btn dark xs" data-tog="' + esc(u.Username) + '" data-v="' + (u.Aktif === 'Ya' ? 'Tidak' : 'Ya') + '">' + (u.Aktif === 'Ya' ? 'Nyahaktif' : 'Aktifkan') + '</button> <button class="btn dark xs" data-reset="' + esc(u.Username) + '">' + ic('key') + '</button></td></tr>';
      }).join('');
    }
    var head = '<thead><tr><th>Username</th><th>Nama</th><th>Peranan</th><th>Status</th><th>Log masuk terakhir</th><th></th></tr></thead>';
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Akaun guru &amp; pengurus</h2><button class="btn sm" data-add>' + ic('plus') + ' Akaun admin</button></div>' +
      '<p class="small muted" style="margin-top:-4px"><b>admin</b> (pengurus/jurulatih): urus latihan, semak SS, pertandingan, pasukan, sekatan, laporan latihan dan cadang Skuad Utama. Tak nampak IC, telefon & emel. Ikat pengurus pada satu divisyen supaya dia hanya nampak dan urus pemain divisyen itu. <b>superadmin</b>: kawalan penuh termasuk data peribadi.</p>' +
      '<div class="tbl-wrap"><table class="tbl">' + head + '<tbody>' + rowsHtml(staff) + '</tbody></table></div>' +
      '<div class="sec-title"><h2>Akaun pelajar <small>' + stu.length + '</small></h2></div><div class="tbl-wrap"><table class="tbl">' + head + '<tbody>' + rowsHtml(stu) + '</tbody></table></div>';
    view.onclick = async function (e) {
      var t = e.target;
      if (t.closest('[data-add]')) {
        return openForm({
          title: 'Akaun admin baharu', data: { Role: 'admin' }, fields: [
            { k: 'Username', l: 'Username', req: 1, ph: 'cth: USTAZAMIR' }, { k: 'NamaPaparan', l: 'Nama paparan', req: 1 },
            { k: 'Role', l: 'Peranan', t: 'select', o: [['admin', 'admin (pengurus)'], ['superadmin', 'superadmin']] },
            { k: 'Divisyen', l: 'Divisyen pengurus', t: 'select', o: [['', 'Semua divisyen']].concat(divOpts(false)), hint: 'Untuk admin sahaja. Superadmin sentiasa nampak semua.' }],
          onSave: async function (v) { var r = await A.call('SAVE_USER', { data: v }); aPengguna(view); showCredentials(r.created.username, r.created.tempPassword); }
        });
      }
      var tg = t.closest('[data-tog]');
      if (tg) { await busy(tg, function () { return A.call('SAVE_USER', { data: { Username: tg.dataset.tog, Aktif: tg.dataset.v } }); }); toast('Dikemas kini'); return aPengguna(view); }
      var rl = t.closest('[data-role]');
      if (rl) {
        var u = ST.users.filter(function (x) { return x.Username === rl.dataset.role; })[0];
        return openForm({ title: 'Peranan ' + u.Username, data: u, fields: [{ k: 'Role', l: 'Peranan', t: 'select', o: ['admin', 'superadmin'] },
          { k: 'Divisyen', l: 'Divisyen pengurus', t: 'select', o: [['', 'Semua divisyen']].concat(divOpts(false)), hint: 'Admin yang diikat hanya nampak pelajar, sesi, scrim, pasukan dan maklum balas divisyen itu. Dia perlu log masuk semula selepas ditukar.' }],
          onSave: async function (v) { await A.call('SAVE_USER', { data: { Username: u.Username, Role: v.Role, Divisyen: v.Divisyen } }); toast('Dikemas kini'); aPengguna(view); } });
      }
      var rs = t.closest('[data-reset]');
      if (rs) {
        if (!(await confirmBox('Reset kata laluan ' + rs.dataset.reset + '?', 'Reset'))) return;
        var r = await busy(rs, function () { return A.call('RESET_PASSWORD', { username: rs.dataset.reset }); });
        showCredentials(r.username, r.tempPassword);
      }
    };
  }

  async function aAudit(view) {
    view.innerHTML = spinner();
    try { ST.audit = await A.call('AUDIT'); } catch (e) { view.innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; return; }
    view.innerHTML = '<div class="toolbar"><h2 style="font-size:36px">Log audit</h2></div><p class="small muted" style="margin-top:-4px">300 rekod terkini. Siapa log masuk, siapa buka data peribadi, siapa eksport. Penting untuk akauntabiliti PDPA.</p>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Masa</th><th>Pengguna</th><th>Tindakan</th><th>Butiran</th></tr></thead><tbody>' +
      ST.audit.map(function (r) { return '<tr><td class="small">' + esc(fmtD(r.Masa)) + '</td><td><b>' + esc(r.Pengguna) + '</b></td><td><span class="chip ' + (/VIEW_STUDENTS|EXPORT|DELETE/.test(r.Tindakan) ? 'or' : '') + '">' + esc(r.Tindakan) + '</span></td><td class="small">' + esc(r.Butiran) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }

  /* ============================== MULA ============================== */
  if (A.demo) {
    var bar = document.getElementById('demo-bar');
    bar.classList.remove('hide');
    bar.innerHTML = '<b>MOD DEMO</b> · data rekaan dalam browser anda. Sambung Google Sheet sebenar melalui <b>assets/js/config.js</b> (lihat README).';
  }
  // Pautan QR kehadiran: portal.html?hadir=SESIID.KOD (disimpan sementara jika belum log masuk)
  (function () {
    var h = new URLSearchParams(location.search).get('hadir');
    if (!h) return;
    try { sessionStorage.setItem('kage_hadir', h); } catch (e) { /* abaikan */ }
    history.replaceState(null, '', location.pathname + (A.demo && /demo/.test(location.search) ? '?demo' : ''));
  })();
  var sess = A.session();
  if (sess.token && sess.role) { ST.role = sess.role; ST.name = sess.name; setWho(); enter(); }
  else viewLogin();
})();
