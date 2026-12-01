/* Laman awam KAGE: Laluan Arena (sejarah pertandingan), Hall of Fame & hebahan.
 * Data diambil dari Google Sheet (tab Pertandingan: Awam = Ya). Jika API belum
 * disambung atau gagal, guna salinan sejarah portfolio di bawah. */
(function () {
  'use strict';
  var FALLBACK = [
    ['Shark Online', 'Terbuka', '2024-06-07', '65/84', ''],
    ['Mikasa MLBB', 'Terbuka', '2024-06-14', '9/16', ''],
    ['PSAS League', 'Terbuka', '2024-06-20', '9/48', ''],
    ['Kucing Mini Tournament', 'Terbuka', '2024-06-27', '33/64', ''],
    ['SIY Mini Tournament', 'Terbuka', '2024-06-28', '5/32', ''],
    ['Malaysia E-Sports League (MEL) KL', 'Rasmi', '2024-08-10', '4/32', 'Tempat Keempat'],
    ['MLBB Academy League Malaysia (MAL MY)', 'Rasmi', '2024-08-12', '6/96', 'Top 8'],
    ['MDEC Junior Cup', 'Rasmi', '2024-08-26', '13-20/60', ''],
    ['Meow Community', 'Terbuka', '2024-08-28', '9/13', ''],
    ['Conquerors Cup 2024', 'Terbuka', '2024-10-02', '3/7', ''],
    ['GAME MLBB Piala KAGE (GEMPAK S1)', 'Anjuran KAGE', '2024-11-13', '1/21', 'Juara'],
    ['MWL S3', 'Terbuka', '2025-01-31', '9-12/32', ''],
    ['MLBB Ukhuwah (Masjid Usamah)', 'Terbuka', '2025-02-09', '4/8', 'Tempat Keempat'],
    ['KEP x OHNO', 'Terbuka', '2025-02-16', '7-8/40', ''],
    ['Bootcamp KAGE x KEMMAH', 'Anjuran KAGE', '2025-05-30', 'Bootcamp', ''],
    ['GAME MLBB Piala KAGE (GEMPAK S2)', 'Anjuran KAGE', '2025-08-10', 'Penganjur', ''],
    ['OEC Cup S1', 'Terbuka', '2025-08-31', '3', 'Tempat Ketiga'],
    ['Selangor Future Cup (MSN Selangor x SRG)', 'Rasmi', '2025-12-20', '4/16', 'Tempat Keempat']
  ].map(function (r) { return { Nama: r[0], Divisyen: 'MLBB', Jenis: r[1], TarikhMula: r[2], Keputusan: r[3], Pencapaian: r[4] }; });

  var BULAN = ['JAN', 'FEB', 'MAC', 'APR', 'MEI', 'JUN', 'JUL', 'OGO', 'SEP', 'OKT', 'NOV', 'DIS'];
  var RANK = { 'Juara': 1, 'Naib Johan': 2, 'Tempat Ketiga': 3, 'Tempat Keempat': 4, 'Top 8': 8 };
  var LABEL = { 1: 'Juara', 2: 'Naib johan', 3: 'Tempat ke-3', 4: 'Tempat ke-4', 8: 'Top 8' };
  var GAME = { MLBB: 'MLBB', PUBG: 'PUBG Mobile', EFOOTBALL: 'eFootball', SEMUA: 'Semua divisyen' };
  var JENIS = { 'Rasmi': 'Kejohanan rasmi', 'Terbuka': 'Pertandingan terbuka', 'Anjuran KAGE': 'Anjuran KAGE' };

  var data = FALLBACK.slice().reverse();
  var filter = 'Semua';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cls(j) { return String(j || 'Terbuka').split(' ')[0]; }

  function result(t) {
    var k = String(t.Keputusan || '').trim();
    var m = /^(\d+(?:\s*-\s*\d+)?)\s*\/\s*(\d+)/.exec(k);
    var r = RANK[t.Pencapaian];
    if (r) {
      return { top: r <= 3 ? 'top' + r : '', big: m ? m[1].replace(/\s/g, '') : String(r), small: m ? '/' + m[2] : '', label: LABEL[r] };
    }
    if (m) return { top: '', big: m[1].replace(/\s/g, ''), small: '/' + m[2], label: 'Kedudukan' };
    if (/^\d+$/.test(k)) return { top: '', big: k, small: '', label: 'Kedudukan' };
    return { top: '', big: k || '—', small: '', label: '', txt: true };
  }

  function renderArena() {
    var el = document.getElementById('arena');
    var list = data.filter(function (t) { return filter === 'Semua' || t.Jenis === filter; });
    if (!list.length) { el.innerHTML = '<div class="empty" style="position:relative;z-index:1">Tiada rekod untuk tapisan ini.</div>'; return; }
    var html = '', year = '', i = 0;
    list.forEach(function (t) {
      var y = String(t.TarikhMula || '').slice(0, 4);
      if (y !== year) { year = y; html += '<div class="yr"><span>' + esc(y || '—') + '</span></div>'; }
      var d = String(t.TarikhMula || '');
      var r = result(t);
      html += '<article class="mt ' + (i++ % 2 ? 'r' : 'l') + ' ' + cls(t.Jenis) + ' ' + r.top + '"><div class="mt-card">' +
        '<div class="mt-date"><b>' + esc(+d.slice(8, 10) || '') + '</b><span>' + esc(BULAN[+d.slice(5, 7) - 1] || '') + '</span></div>' +
        '<div class="mt-body"><div class="mt-type"><i></i>' + esc(JENIS[t.Jenis] || t.Jenis) + ' · ' + esc(GAME[t.Divisyen] || t.Divisyen) + '</div>' +
        '<h3>' + esc(t.Nama) + '</h3>' + (t.Lokasi ? '<p>' + esc(t.Lokasi) + '</p>' : '') + '</div>' +
        '<div class="mt-res' + (r.txt ? ' txt' : '') + '"><b>' + esc(r.big) + (r.small ? '<small>' + esc(r.small) + '</small>' : '') + '</b>' + (r.label ? '<em>' + esc(r.label) + '</em>' : '') + '</div>' +
        '</div></article>';
    });
    el.innerHTML = html;
  }

  function renderFilter() {
    var el = document.getElementById('arena-filter');
    var opts = [['Semua', ''], ['Rasmi', 'var(--cyan)'], ['Terbuka', 'var(--or)'], ['Anjuran KAGE', 'var(--green)']];
    el.innerHTML = opts.map(function (o) {
      var n = o[0] === 'Semua' ? data.length : data.filter(function (t) { return t.Jenis === o[0]; }).length;
      return '<button data-f="' + esc(o[0]) + '" class="' + (filter === o[0] ? 'on' : '') + '">' + (o[1] ? '<i style="background:' + o[1] + '"></i>' : '') + esc(o[0]) + ' · ' + n + '</button>';
    }).join('');
    el.onclick = function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      filter = b.getAttribute('data-f'); renderFilter(); renderArena();
    };
  }

  function renderHof() {
    var el = document.getElementById('hof');
    var sfx = { 1: 'st', 2: 'nd', 3: 'rd' };
    var list = data.filter(function (t) { return RANK[t.Pencapaian]; })
      .sort(function (a, b) { return RANK[a.Pencapaian] - RANK[b.Pencapaian] || (a.TarikhMula < b.TarikhMula ? 1 : -1); }).slice(0, 6);
    if (!list.length) { el.innerHTML = '<div class="empty">Pencapaian akan dipaparkan di sini.</div>'; return; }
    el.innerHTML = list.map(function (t, i) {
      var r = RANK[t.Pencapaian];
      var md = r === 1 ? '' : r === 2 ? 'silver' : r === 3 ? 'bronze' : 'plain';
      return '<div class="card ach' + (i === 0 && r === 1 ? ' glow' : '') + '"><div class="medal ' + md + '">' + r + '<sup>' + (sfx[r] || 'th') + '</sup></div><div><b>' + esc(t.Nama) + '</b>' +
        '<div class="muted small">' + esc(LABEL[r]) + (t.Keputusan && /\//.test(t.Keputusan) ? ' · ' + esc(t.Keputusan) : '') + ' · ' + esc(String(t.TarikhMula).slice(0, 4)) + '</div></div></div>';
    }).join('');
  }

  function cd(dateStr) {
    var ms = new Date(String(dateStr).slice(0, 10) + 'T08:00:00+08:00') - new Date();
    if (ms <= 0) return '<div><b>LIVE</b><span>hari ini</span></div>';
    return '<div><b>' + Math.floor(ms / 864e5) + '</b><span>hari</span></div><div><b>' + (Math.floor(ms / 36e5) % 24) + '</b><span>jam</span></div><div><b>' + (Math.floor(ms / 6e4) % 60) + '</b><span>minit</span></div>';
  }
  function renderNext(up) {
    var el = document.getElementById('next-up');
    if (!up || !up.length) { el.innerHTML = ''; return; }
    var n = up[0];
    el.innerHTML = '<div class="next-up"><div><div class="k">PERTANDINGAN AKAN DATANG</div><h3>' + esc(n.Nama) + '</h3><p>' +
      [JENIS[n.Jenis] || n.Jenis, GAME[n.Divisyen] || n.Divisyen, n.Lokasi, n.Hadiah].filter(Boolean).map(esc).join(' · ') + '</p></div>' +
      (n.TarikhMula ? '<div class="countdown" data-cd="' + esc(n.TarikhMula) + '">' + cd(n.TarikhMula) + '</div>' : '') + '</div>' +
      (up.length > 1 ? '<div class="row" style="margin-bottom:26px">' + up.slice(1).map(function (t) {
        return '<span class="chip or">' + esc(t.Nama) + ' · ' + esc(String(t.TarikhMula).split('-').reverse().join('/')) + '</span>';
      }).join('') + '</div>' : '');
    setInterval(function () { var c = el.querySelector('[data-cd]'); if (c) c.innerHTML = cd(c.getAttribute('data-cd')); }, 30000);
  }

  function renderAll() { renderFilter(); renderArena(); renderHof(); document.getElementById('st-tour').textContent = data.length; }

  document.getElementById('yr').textContent = new Date().getFullYear();
  renderAll();
  if (window.KAGE_API.demo) return;
  window.KAGE_API.call('PUBLIC_INFO').then(function (d) {
    if (d.jumlahAhli) document.getElementById('st-ahli').textContent = d.jumlahAhli;
    if (d.sejarah && d.sejarah.length) { data = d.sejarah; renderAll(); }
    renderNext(d.upcoming);
  }).catch(function () { /* senyap: kekal guna data portfolio */ });

  // Galeri awam
  window.KAGE_API.call('PUBLIC_GALLERY').then(function (list) {
    list = (list || []).filter(function (g) { return String(g.thumb).indexOf('data:image/') === 0; });
    if (!list.length) return;
    var el = document.getElementById('gal');
    list.forEach(function (g) {
      var f = document.createElement('figure'); f.className = 'gi';
      var im = document.createElement('img'); im.src = g.thumb; im.alt = g.Tajuk || g.Pertandingan || 'Gambar KAGE'; im.loading = 'lazy';
      var cap = document.createElement('figcaption');
      var b = document.createElement('b'); b.textContent = g.Tajuk || g.Pertandingan || 'KAGE';
      cap.appendChild(b);
      if (g.Pertandingan) { var sp = document.createElement('span'); sp.textContent = g.Pertandingan; cap.appendChild(sp); }
      f.append(im, cap);
      f.onclick = function () { openFull(g, im.src); };
      el.appendChild(f);
    });
    document.getElementById('galeri').classList.remove('hide');
  }).catch(function () { /* tiada galeri */ });

  function openFull(g, thumb) {
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    var box = document.createElement('div'); box.className = 'modal wide';
    var im = document.createElement('img'); im.src = thumb; im.alt = g.Tajuk || '';
    im.style.cssText = 'width:100%;max-height:78vh;object-fit:contain;border-radius:10px;background:var(--navy)';
    var cap = document.createElement('p'); cap.className = 'muted small'; cap.textContent = [g.Tajuk, g.Pertandingan].filter(Boolean).join(' · ');
    box.append(im, cap); bg.appendChild(box); document.body.appendChild(bg);
    bg.onclick = function (e) { if (e.target === bg) bg.remove(); };
    window.KAGE_API.call('PUBLIC_MEDIA_FULL', { id: g.MediaID }).then(function (r) {
      if (String(r.data).indexOf('data:image/') === 0) im.src = r.data;
    }).catch(function () { /* kekal thumbnail */ });
  }
})();
