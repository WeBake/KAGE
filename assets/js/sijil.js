/* Penjana sijil KAGE: dilukis pada canvas, dieksport sebagai PDF A4 landskap.
 * Setiap sijil ada kod pengesahan + QR ke sahkan.html (semakan ketulenan). */
(function () {
  'use strict';
  var W = 2339, H = 1654; // A4 landskap ~200 dpi
  var NAVY = '#1f1b3d', NAVY2 = '#352a6b', OR = '#f9941e', ORT = '#c25f00', MUTED = '#616579';
  var MEDAL = { 'Juara': ['#fde68a', '#eab308', '#a16207', '1'], 'Naib Johan': ['#ffffff', '#cbd5e1', '#64748b', '2'], 'Tempat Ketiga': ['#ffe4c7', '#d97706', '#7c2d12', '3'] };
  var PENCAPAIAN = { 'Juara': 'JUARA', 'Naib Johan': 'NAIB JOHAN', 'Tempat Ketiga': 'TEMPAT KETIGA', 'Tempat Keempat': 'TEMPAT KEEMPAT', 'Top 8': 'TOP 8' };
  var GAME = { MLBB: 'Mobile Legends: Bang Bang', PUBG: 'PUBG Mobile', EFOOTBALL: 'eFootball' };
  var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  var assets = null;

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[data-src="' + src + '"]')) return res();
      var s = document.createElement('script');
      s.src = src; s.setAttribute('data-src', src);
      s.onload = res; s.onerror = function () { rej(new Error('Gagal muat ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadImg(src) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  async function prepare() {
    if (assets) return assets;
    var jobs = [loadScript('assets/js/vendor/jspdf.umd.min.js')];
    if (!window.qrcode) jobs.push(loadScript('assets/js/vendor/qrcode.js'));
    await Promise.all(jobs);
    try {
      await Promise.all([document.fonts.load('600 100px Teko'), document.fonts.load('700 40px Montserrat'), document.fonts.load('500 40px Montserrat')]);
    } catch (e) { /* guna font sandaran */ }
    var imgs = await Promise.all(['assets/img/kage-logo.png', 'assets/img/games/mlbb.png', 'assets/img/games/pubg.png', 'assets/img/games/efootball.png'].map(loadImg));
    assets = { logo: imgs[0], game: { MLBB: imgs[1], PUBG: imgs[2], EFOOTBALL: imgs[3] } };
    return assets;
  }

  function fmtTarikh(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
    return m ? Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1] : '';
  }
  function fitText(ctx, text, font, size, maxW) {
    var s = size;
    do { ctx.font = font.replace('{s}', s); s -= 4; } while (ctx.measureText(text).width > maxW && s > 30);
  }
  function tinted(img, color, alpha) {
    var c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    var x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.globalAlpha = alpha;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function drawQR(ctx, text, x, y, size) {
    var q = window.qrcode(0, 'M');
    q.addData(text); q.make();
    var n = q.getModuleCount(), cell = size / (n + 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size);
    ctx.fillStyle = NAVY;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x + (c + 1) * cell, y + (r + 1) * cell, Math.ceil(cell), Math.ceil(cell));
  }

  /** c = { nama, ign, divisyen, kedudukan, skor, pasukan, kod }, t = { Nama, TarikhMula, Lokasi, Divisyen, Jenis }, sig = { penandatangan, jawatan } */
  function render(c, t, sig, verifyBase) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    // latar
    x.fillStyle = '#f6f7fa'; x.fillRect(0, 0, W, H);
    x.save();
    x.strokeStyle = 'rgba(249,148,30,.10)'; x.lineWidth = 26;
    for (var i = -H; i < W; i += 210) { x.beginPath(); x.moveTo(i, H); x.lineTo(i + H * 0.55, 0); x.stroke(); }
    x.fillStyle = 'rgba(31,27,61,.08)';
    for (var gx = 70; gx < W; gx += 46) for (var gy = 70; gy < H; gy += 46) x.fillRect(gx, gy, 3, 3);
    x.restore();
    // watermark logo game
    var div = c.divisyen || t.Divisyen;
    var gimg = assets.game[div];
    if (gimg) {
      var gw = 900, gh = gw * gimg.naturalHeight / gimg.naturalWidth;
      if (gh > 700) { gh = 700; gw = gh * gimg.naturalWidth / gimg.naturalHeight; }
      x.drawImage(tinted(gimg, NAVY, 0.06), W - gw - 170, H - gh - 260, gw, gh);
    }
    // bingkai
    x.lineWidth = 22; x.strokeStyle = NAVY; x.strokeRect(46, 46, W - 92, H - 92);
    x.lineWidth = 5; x.strokeStyle = OR; x.strokeRect(84, 84, W - 168, H - 168);
    // pita oren condong atas kiri & bawah kanan
    x.fillStyle = OR;
    x.beginPath(); x.moveTo(57, 57); x.lineTo(520, 57); x.lineTo(57, 520); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(W - 57, H - 57); x.lineTo(W - 520, H - 57); x.lineTo(W - 57, H - 520); x.closePath(); x.fill();
    // logo
    if (assets.logo) { var lw = 430, lh = lw * assets.logo.naturalHeight / assets.logo.naturalWidth; x.drawImage(assets.logo, (W - lw) / 2, 120, lw, lh); }
    var podium = !!PENCAPAIAN[c.kedudukan];
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    // tajuk
    x.fillStyle = NAVY; x.font = '600 170px Teko, Arial Narrow, sans-serif';
    x.fillText(podium ? 'SIJIL PENCAPAIAN' : 'SIJIL PENYERTAAN', W / 2, 520);
    x.fillStyle = OR;
    x.beginPath(); x.moveTo(W / 2 - 330, 548); x.lineTo(W / 2 + 350, 548); x.lineTo(W / 2 + 330, 566); x.lineTo(W / 2 - 350, 566); x.closePath(); x.fill();
    // badan
    x.fillStyle = MUTED; x.font = '500 44px Montserrat, Arial, sans-serif';
    x.fillText('Dengan ini disahkan bahawa', W / 2, 660);
    x.fillStyle = NAVY; fitText(x, String(c.nama || '').toUpperCase(), '600 {s}px Teko, Arial Narrow, sans-serif', 136, 1750);
    x.fillText(String(c.nama || '').toUpperCase(), W / 2, 790);
    if (c.ign) { x.fillStyle = ORT; x.font = '700 40px Montserrat, Arial, sans-serif'; x.fillText('IGN: ' + c.ign + (c.pasukan ? '   ·   ' + c.pasukan : ''), W / 2, 855); }
    x.fillStyle = MUTED; x.font = '500 42px Montserrat, Arial, sans-serif';
    var y = 950;
    if (podium) {
      x.fillText('telah meraih', W / 2, y);
      var label = PENCAPAIAN[c.kedudukan], bw;
      x.font = '600 92px Teko, Arial Narrow, sans-serif';
      bw = x.measureText(label).width + 120;
      x.fillStyle = NAVY;
      x.beginPath(); x.moveTo(W / 2 - bw / 2 + 24, y + 30); x.lineTo(W / 2 + bw / 2, y + 30); x.lineTo(W / 2 + bw / 2 - 24, y + 132); x.lineTo(W / 2 - bw / 2, y + 132); x.closePath(); x.fill();
      x.fillStyle = OR; x.fillText(label, W / 2, y + 115);
      y += 210;
      x.fillStyle = MUTED; x.font = '500 42px Montserrat, Arial, sans-serif';
      x.fillText('dalam', W / 2, y);
    } else {
      x.fillText('telah menyertai', W / 2, y);
    }
    x.fillStyle = NAVY; fitText(x, t.Nama || '', '600 {s}px Teko, Arial Narrow, sans-serif', 96, 1450);
    x.fillText(t.Nama || '', W / 2, y + 100);
    x.fillStyle = MUTED; x.font = '500 38px Montserrat, Arial, sans-serif';
    x.fillText([fmtTarikh(t.TarikhMula), t.Lokasi, GAME[div] || div].filter(Boolean).join('   ·   '), W / 2, y + 165);
    // medal untuk podium
    var md = MEDAL[c.kedudukan];
    if (md) {
      var mx = W - 330, my = 330, r = 120;
      x.fillStyle = OR; x.beginPath(); x.moveTo(mx - 70, my + 60); x.lineTo(mx - 120, my + 260); x.lineTo(mx - 40, my + 220); x.lineTo(mx, my + 290); x.lineTo(mx + 10, my + 80); x.fill();
      x.fillStyle = NAVY; x.beginPath(); x.moveTo(mx + 70, my + 60); x.lineTo(mx + 120, my + 260); x.lineTo(mx + 40, my + 220); x.lineTo(mx, my + 290); x.lineTo(mx - 10, my + 80); x.fill();
      var g = x.createRadialGradient(mx - 40, my - 40, 10, mx, my, r);
      g.addColorStop(0, md[0]); g.addColorStop(0.5, md[1]); g.addColorStop(1, md[2]);
      x.fillStyle = '#fff'; x.beginPath(); x.arc(mx, my, r + 14, 0, Math.PI * 2); x.fill();
      x.fillStyle = g; x.beginPath(); x.arc(mx, my, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = NAVY; x.font = '600 150px Teko, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.fillText(md[3], mx, my + 52);
    }
    // tandatangan (kiri bawah)
    x.textAlign = 'left';
    var sx = 230, sy = H - 300;
    x.strokeStyle = NAVY; x.lineWidth = 3; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 620, sy); x.stroke();
    x.fillStyle = NAVY; x.font = '700 40px Montserrat, Arial, sans-serif'; x.fillText(sig.penandatangan || '', sx, sy + 58);
    x.fillStyle = MUTED; x.font = '500 32px Montserrat, Arial, sans-serif'; x.fillText(sig.jawatan || '', sx, sy + 104);
    x.fillText('Sekolah Menengah Islam Al-Amin Gombak', sx, sy + 146);
    // QR pengesahan (kanan bawah)
    var url = verifyBase + '?kod=' + encodeURIComponent(c.kod);
    var qs = 200, qx = W - 200 - qs, qy = H - 135 - qs;
    drawQR(x, url, qx, qy, qs);
    x.textAlign = 'right'; x.fillStyle = NAVY; x.font = '700 34px Montserrat, Arial, sans-serif';
    x.fillText('Kod: ' + c.kod, qx - 30, qy + 125);
    x.fillStyle = MUTED; x.font = '500 28px Montserrat, Arial, sans-serif';
    x.fillText('Imbas QR untuk sahkan ketulenan sijil', qx - 30, qy + 170);
    return cv.toDataURL('image/jpeg', 0.9);
  }

  /** Jana PDF: list = [{nama, ign, divisyen, kedudukan, pasukan, kod}], satu muka setiap sijil. */
  async function generate(list, tour, sig, filename, onProgress) {
    await prepare();
    var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '') + 'sahkan.html';
    var doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    for (var i = 0; i < list.length; i++) {
      if (onProgress) onProgress(i + 1, list.length);
      if (i) doc.addPage();
      doc.addImage(render(list[i], tour, sig, base), 'JPEG', 0, 0, 297, 210, undefined, 'FAST');
      await new Promise(function (r) { setTimeout(r, 0); });
    }
    doc.setProperties({ title: filename, author: 'KAGE · Kelab Alagom E-Sports', creator: 'Portal KAGE' });
    doc.save(String(filename).replace(/[^\w.-]+/g, '_') + '.pdf');
  }

  window.KageSijil = { generate: generate };
})();
