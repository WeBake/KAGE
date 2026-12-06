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
  function gk(d) { return { MLBB: 1, PUBG: 1, EFOOTBALL: 1 }[d] ? d : 'MLBB'; }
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
      html += '<article class="mt ' + (i++ % 2 ? 'r' : 'l') + ' ' + cls(t.Jenis) + ' ' + r.top + '" data-tid="' + esc(t.TournID || '') + '"><div class="mt-card">' +
        '<div class="mt-date"><b>' + esc(+d.slice(8, 10) || '') + '</b><span>' + esc(BULAN[+d.slice(5, 7) - 1] || '') + '</span></div>' +
        '<div class="mt-body"><span class="gwm gl-' + gk(t.Divisyen) + ' wm-strip"></span><div class="mt-type"><i></i>' + esc(JENIS[t.Jenis] || t.Jenis) + ' · ' + esc(GAME[t.Divisyen] || t.Divisyen) + '</div>' +
        '<h3>' + esc(t.Nama) + '</h3>' + (t.Lokasi ? '<p>' + esc(t.Lokasi) + '</p>' : '') + '</div>' +
        '<div class="mt-res' + (r.txt ? ' txt' : '') + '"><b>' + esc(r.big) + (r.small ? '<small>' + esc(r.small) + '</small>' : '') + '</b>' + (r.label ? '<em>' + esc(r.label) + '</em>' : '') + '</div>' +
        '</div></article>';
    });
    el.innerHTML = html;
    addArenaPics();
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

  /* ---------- Media (gambar pencapaian / keputusan / hebahan) ---------- */
  var media = [], thumbs = {};
  var KAT_RANK = { 'Pencapaian': 0, 'Keputusan': 1, 'Hebahan': 2, 'Aktiviti': 3 };
  function picsOf(tid) {
    return media.filter(function (m) { return tid && m.RujukanID === tid; })
      .sort(function (a, b) { return (KAT_RANK[a.Kategori] || 9) - (KAT_RANK[b.Kategori] || 9); });
  }
  function needThumbs(ids) {
    ids = ids.filter(function (id) { return !(id in thumbs); });
    if (!ids.length) return Promise.resolve();
    return window.KAGE_API.call('PUBLIC_THUMBS', { ids: ids.slice(0, 60) }).then(function (r) {
      ids.forEach(function (id) { thumbs[id] = r[id] || ''; });
    }).catch(function () { /* abaikan */ });
  }
  function fillImgs(root) {
    root.querySelectorAll('img[data-mid]').forEach(function (im) {
      var t = thumbs[im.getAttribute('data-mid')];
      if (t && t.indexOf('data:image/') === 0) { im.src = t; im.removeAttribute('data-mid'); }
    });
  }

  function renderHof() {
    var el = document.getElementById('hof');
    var sfx = { 1: 'st', 2: 'nd', 3: 'rd' };
    var list = data.filter(function (t) { return RANK[t.Pencapaian]; })
      .sort(function (a, b) { return RANK[a.Pencapaian] - RANK[b.Pencapaian] || (a.TarikhMula < b.TarikhMula ? 1 : -1); }).slice(0, 9);
    if (!list.length) { el.innerHTML = '<div class="empty">Pencapaian akan dipaparkan di sini.</div>'; return; }
    el.innerHTML = list.map(function (t) {
      var r = RANK[t.Pencapaian];
      var md = r === 1 ? '' : r === 2 ? 'silver' : r === 3 ? 'bronze' : 'plain';
      var pics = picsOf(t.TournID);
      return '<article class="hcard' + (pics.length ? ' has-img' : '') + '" data-tid="' + esc(t.TournID || '') + '">' +
        '<div class="cover"><span class="gwm gl-' + gk(t.Divisyen) + '"></span>' +
        (pics.length ? '<img data-mid="' + esc(pics[0].MediaID) + '" alt="' + esc(pics[0].Tajuk || t.Nama) + '"><span class="cnt-img">' + pics.length + ' gambar</span>' : '') + '</div>' +
        '<div class="body"><div class="medal ' + md + '">' + r + '<sup>' + (sfx[r] || 'th') + '</sup></div><div><b>' + esc(t.Nama) + '</b>' +
        '<div class="muted small">' + esc(LABEL[r]) + (t.Keputusan && /\//.test(t.Keputusan) ? ' · ' + esc(t.Keputusan) : '') + ' · ' + esc(String(t.TarikhMula).slice(0, 4)) + '</div></div></div></article>';
    }).join('');
    needThumbs(list.map(function (t) { var p = picsOf(t.TournID); return p.length ? p[0].MediaID : ''; }).filter(String)).then(function () { fillImgs(el); });
  }

  function addArenaPics() {
    document.querySelectorAll('#arena .mt').forEach(function (a) {
      var tid = a.getAttribute('data-tid'), n = picsOf(tid).length;
      if (!n || a.querySelector('.mt-pics')) return;
      var b = document.createElement('button'); b.className = 'mt-pics'; b.type = 'button';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" style="vertical-align:-2px"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg> ' + n + ' gambar';
      b.setAttribute('data-tid', tid);
      a.querySelector('.mt-card').appendChild(b);
    });
  }

  function openCarousel(items, idx) {
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal wide"><button class="x" aria-label="Tutup">✕</button><div class="carousel"><img alt=""><button class="nav-b prev" aria-label="Sebelum">‹</button><button class="nav-b next" aria-label="Seterusnya">›</button><div class="cap"><span class="t"></span><span class="n"></span></div></div></div>';
    document.body.appendChild(bg);
    var im = bg.querySelector('img'), full = {};
    function show() {
      var it = items[idx];
      bg.querySelector('.t').textContent = [it.Kategori, it.Tajuk].filter(Boolean).join(' · ');
      bg.querySelector('.n').textContent = (idx + 1) + ' / ' + items.length;
      im.alt = it.Tajuk || '';
      im.src = full[it.MediaID] || thumbs[it.MediaID] || '';
      bg.querySelector('.prev').style.display = bg.querySelector('.next').style.display = items.length > 1 ? '' : 'none';
      if (!full[it.MediaID]) {
        needThumbs([it.MediaID]).then(function () { if (!full[it.MediaID] && items[idx] === it) im.src = thumbs[it.MediaID] || ''; });
        window.KAGE_API.call('PUBLIC_MEDIA_FULL', { id: it.MediaID }).then(function (r) {
          if (String(r.data).indexOf('data:image/') === 0) { full[it.MediaID] = r.data; if (items[idx] === it) im.src = r.data; }
        }).catch(function () { /* kekal thumbnail */ });
      }
    }
    function close() { bg.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') { idx = (idx + 1) % items.length; show(); } if (e.key === 'ArrowLeft') { idx = (idx - 1 + items.length) % items.length; show(); } }
    document.addEventListener('keydown', key);
    bg.onclick = function (e) {
      if (e.target === bg || e.target.closest('.x')) return close();
      if (e.target.closest('.next')) { idx = (idx + 1) % items.length; show(); }
      if (e.target.closest('.prev')) { idx = (idx - 1 + items.length) % items.length; show(); }
    };
    show();
  }

  document.addEventListener('click', function (e) {
    var h = e.target.closest('.hcard.has-img, .mt-pics');
    if (h) { var pics = picsOf(h.getAttribute('data-tid')); if (pics.length) openCarousel(pics, 0); return; }
    var t = e.target.closest('.mt[data-tid], [data-tour]');
    if (t) { var id = t.getAttribute('data-tid') || t.getAttribute('data-tour'); if (id) openTour(id); }
  });

  /* Butiran pertandingan: pemain (IGN & role sahaja) + gambar */
  var ROLE_S = { 'Roamer': 'ROAM', 'Jungler': 'JGL', 'Mid Laner': 'MID', 'EXP Laner': 'EXP', 'Gold Laner': 'GOLD', 'IGL (In-Game Leader)': 'IGL', 'Fragger / Assaulter': 'FRAG', 'Support': 'SUP', 'Sniper': 'SNP', 'Scout': 'SCT' };
  function fmtTarikh(d) { d = String(d || ''); return d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : ''; }
  function openTour(id) {
    var bg = document.createElement('div'); bg.className = 'tmodal';
    bg.innerHTML = '<div class="tm-box" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="Tutup">&times;</button><div class="tm-body"><div class="tm-load">Memuatkan...</div></div></div>';
    document.body.appendChild(bg); document.body.style.overflow = 'hidden';
    function close() { bg.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape' && !document.querySelector('.modal-bg')) close(); }
    document.addEventListener('keydown', key);
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('.x')) close(); });
    var body = bg.querySelector('.tm-body');
    window.KAGE_API.call('PUBLIC_TOURNAMENT', { id: id }).then(function (d) {
      var t = d.tour, r = result(t);
      (d.gambar || []).forEach(function (m) { if (m.thumb) thumbs[m.MediaID] = m.thumb; });
      var grp = {};
      d.pemain.forEach(function (p) { var k = p.Pasukan || ''; (grp[k] = grp[k] || []).push(p); });
      var keys = Object.keys(grp).sort();
      body.innerHTML = '<div class="tm-head g-' + gk(t.Divisyen) + '"><span class="gwm gl-' + gk(t.Divisyen) + ' wm-strip"></span>' +
        '<div class="mt-type"><i></i>' + esc(JENIS[t.Jenis] || t.Jenis || '') + ' · ' + esc(GAME[t.Divisyen] || t.Divisyen) + '</div><h2>' + esc(t.Nama) + '</h2>' +
        '<p>' + [fmtTarikh(t.TarikhMula), t.Lokasi, t.Hadiah ? 'Hadiah: ' + t.Hadiah : ''].filter(Boolean).map(esc).join(' · ') + '</p>' +
        (t.Status === 'Selesai' && (t.Keputusan || t.Pencapaian) ? '<div class="tm-res"><b>' + esc(r.big) + (r.small ? '<small>' + esc(r.small) + '</small>' : '') + '</b><span>' + esc(r.label || 'Keputusan') + '</span></div>' : '') + '</div>' +
        (t.Keterangan ? '<p class="tm-desc">' + esc(t.Keterangan) + '</p>' : '') +
        '<h3 class="tm-sec">Pemain KAGE <small>' + d.pemain.length + '</small></h3>' +
        (d.pemain.length ? keys.map(function (k) {
          return (k && keys.length > 1 ? '<div class="tm-team">' + esc(k) + '</div>' : (k ? '<div class="tm-team">' + esc(k) + '</div>' : '')) + '<div class="tm-players">' + grp[k].map(function (p) {
            var ini = String(p.IGN || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
            return '<div class="tm-p"><span class="tm-av g-' + gk(p.Divisyen) + '">' + esc(ini) + '</span><b>' + esc(p.IGN) + '</b>' + (p.Role ? '<em>' + esc(ROLE_S[p.Role] || p.Role) + '</em>' : '') + '</div>';
          }).join('') + '</div>';
        }).join('') : '<div class="tm-empty">' + (d.papar ? 'Senarai pemain belum dikemas kini.' : 'Senarai pemain tidak dipaparkan untuk pertandingan ini.') + '</div>') +
        '<h3 class="tm-sec">Gambar <small>' + d.gambar.length + '</small></h3>' +
        (d.gambar.length ? '<div class="tm-gal">' + d.gambar.map(function (g, i) {
          return '<figure data-ti="' + i + '"><img data-mid="' + esc(g.MediaID) + '" alt="' + esc(g.Tajuk || t.Nama) + '" loading="lazy">' + (g.Tajuk ? '<figcaption>' + esc(g.Tajuk) + '</figcaption>' : '') + '</figure>';
        }).join('') + '</div>' : '<div class="tm-empty">Belum ada gambar.</div>');
      fillImgs(body);
      needThumbs(d.gambar.map(function (g) { return g.MediaID; })).then(function () { fillImgs(body); });
      var gal = body.querySelector('.tm-gal');
      if (gal) gal.onclick = function (e) { var f = e.target.closest('[data-ti]'); if (f) openCarousel(d.gambar, +f.getAttribute('data-ti')); };
    }).catch(function (er) { body.innerHTML = '<div class="tm-empty">' + esc(er.message || 'Gagal memuatkan') + '</div>'; });
  }

  function renderGallery() {
    var list = media.slice(0, 24);
    if (!list.length) return;
    var el = document.getElementById('gal');
    el.innerHTML = list.map(function (g, i) {
      return '<figure class="gi" data-gi="' + i + '"><img data-mid="' + esc(g.MediaID) + '" alt="' + esc(g.Tajuk || g.Pertandingan || 'Gambar KAGE') + '" loading="lazy">' +
        '<figcaption><b>' + esc(g.Tajuk || g.Pertandingan || 'KAGE') + '</b>' + (g.Pertandingan ? '<span>' + esc(g.Pertandingan) + '</span>' : '') + '</figcaption></figure>';
    }).join('');
    el.onclick = function (e) { var f = e.target.closest('[data-gi]'); if (f) openCarousel(list, +f.getAttribute('data-gi')); };
    needThumbs(list.map(function (g) { return g.MediaID; })).then(function () { fillImgs(el); });
    document.getElementById('galeri').classList.remove('hide');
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
    el.innerHTML = '<div class="next-up"' + (n.TournID ? ' data-tour="' + esc(n.TournID) + '" style="cursor:pointer"' : '') + '><div><div class="k">PERTANDINGAN AKAN DATANG</div><h3>' + esc(n.Nama) + '</h3><p>' +
      [JENIS[n.Jenis] || n.Jenis, GAME[n.Divisyen] || n.Divisyen, n.Lokasi, n.Hadiah].filter(Boolean).map(esc).join(' · ') + '</p></div>' +
      (n.TarikhMula ? '<div class="countdown" data-cd="' + esc(n.TarikhMula) + '">' + cd(n.TarikhMula) + '</div>' : '') + '</div>' +
      (up.length > 1 ? '<div class="row" style="margin-bottom:26px">' + up.slice(1).map(function (t) {
        return '<span class="chip or"' + (t.TournID ? ' data-tour="' + esc(t.TournID) + '" style="cursor:pointer"' : '') + '>' + esc(t.Nama) + ' · ' + esc(String(t.TarikhMula).split('-').reverse().join('/')) + '</span>';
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

  // Gambar pertandingan awam: galeri + Hall of Fame + Laluan Arena
  window.KAGE_API.call('PUBLIC_GALLERY').then(function (list) {
    media = list || [];
    media.forEach(function (m) { if (m.thumb) thumbs[m.MediaID] = m.thumb; });
    renderGallery(); renderHof(); addArenaPics();
  }).catch(function () { /* tiada galeri */ });
})();
