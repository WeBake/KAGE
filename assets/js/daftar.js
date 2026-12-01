/* Borang permohonan ahli baru KAGE */
(function () {
  'use strict';
  var CFG = window.KAGE_CONFIG, A = window.KAGE_API;
  var f = document.getElementById('f');
  var ssData = '';
  var HERO = { MLBB: 'Hero utama (2-3 hero)', PUBG: 'Senjata / gaya main kegemaran', EFOOTBALL: 'Pasukan & formasi kegemaran' };

  function fill(sel, list) {
    sel.textContent = '';
    [''].concat(list).forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = v || '— pilih —'; sel.appendChild(o); });
  }
  function syncGame() {
    var d = f.Divisyen.value, g = CFG.GAMES[d];
    fill(f.Role, g.roles);
    fill(f.RankTertinggi, g.ranks.slice().reverse());
    document.getElementById('idhint').textContent = g.idHint;
    document.getElementById('herolab').textContent = HERO[d];
  }
  f.addEventListener('change', function (e) { if (e.target.name === 'Divisyen') syncGame(); });
  syncGame();

  function compress(file, max, q) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Pilih fail gambar'));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Gambar tak dapat dibaca')); };
      img.src = url;
    });
  }
  document.getElementById('ss').onchange = function (e) {
    var lab = document.getElementById('ssl');
    compress(e.target.files[0], 1400, 0.8).then(function (d) {
      ssData = d;
      var drop = lab.parentElement, old = drop.querySelector('img');
      if (old) old.remove();
      var im = document.createElement('img'); im.src = d; im.alt = 'Pratonton screenshot'; drop.prepend(im);
      lab.textContent = 'Tukar screenshot';
    }).catch(function (er) { lab.textContent = er.message; });
  };

  f.onsubmit = async function (e) {
    e.preventDefault();
    var err = document.getElementById('err'), btn = document.getElementById('go');
    err.textContent = '';
    var data = {};
    ['Divisyen', 'IGN', 'GameID', 'Role', 'RankTertinggi', 'MatchPlayed', 'WinRate', 'HeroUtama', 'NamaPenuh', 'Tingkatan', 'Kelas', 'TelPelajar', 'TelIbuBapa', 'Email', 'Sebab', 'website']
      .forEach(function (k) { data[k] = (f[k].value || '').trim(); });
    var miss = [['NamaPenuh', 'Nama penuh'], ['Tingkatan', 'Tingkatan'], ['IGN', 'IGN'], ['GameID', 'ID game'], ['TelIbuBapa', 'No. tel ibu bapa']]
      .filter(function (x) { return !data[x[0]]; }).map(function (x) { return x[1]; });
    if (miss.length) { err.textContent = 'Wajib diisi: ' + miss.join(', '); return; }
    if (!f.consent.checked) { err.textContent = 'Sila tanda persetujuan notis privasi.'; return; }
    data.consent = true;
    if (ssData) data.ss = ssData;
    btn.disabled = true; btn.textContent = 'Menghantar...';
    try {
      var r = await A.call('SUBMIT_APPLICATION', data);
      f.classList.add('hide');
      var done = document.getElementById('done');
      done.classList.remove('hide');
      done.innerHTML = '<div class="next-up" style="grid-template-columns:1fr"><div><div class="k">PERMOHONAN DITERIMA</div><h3>Terima kasih, <span id="dn"></span></h3>' +
        '<p>No. rujukan: <b id="dref" style="color:#fff"></b>. Guru penasihat akan semak permohonan anda dan hubungi melalui telefon untuk tapisan seterusnya. Sementara tu, teruskan berlatih dan jaga akademik.</p></div></div>' +
        '<a class="btn ghost" href="index.html">Kembali ke laman KAGE</a>';
      document.getElementById('dn').textContent = data.IGN;
      document.getElementById('dref').textContent = r.AppID;
      window.scrollTo(0, 0);
    } catch (er) {
      err.textContent = er.message;
    } finally {
      btn.disabled = false; btn.textContent = 'Hantar permohonan';
    }
  };
})();
