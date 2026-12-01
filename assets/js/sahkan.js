/* Semakan ketulenan sijil KAGE */
(function () {
  'use strict';
  var f = document.getElementById('f'), inp = document.getElementById('kod'), out = document.getElementById('out');
  var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  function tarikh(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1] : ''; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  async function semak(kod) {
    out.textContent = '';
    out.appendChild(el('div', 'spin'));
    try {
      var r = await window.KAGE_API.call('PUBLIC_VERIFY', { kod: kod });
      out.textContent = '';
      var b = el('div', 'banner ' + (r.sah ? 'ok' : 'bad'));
      var box = el('div');
      if (r.sah) {
        box.appendChild(el('h4', '', 'Sijil sah'));
        var dl = el('dl', 'kv');
        [['Kod', r.kod], ['Nama', r.nama], ['Pertandingan', r.pertandingan], ['Tarikh', tarikh(r.tarikh)], ['Divisyen', r.divisyen], ['Pencapaian', r.kedudukan]].forEach(function (p) {
          if (!p[1]) return;
          dl.appendChild(el('dt', '', p[0])); dl.appendChild(el('dd', '', p[1]));
        });
        box.appendChild(dl);
        box.appendChild(el('p', 'small muted', 'Nama disorok sebahagian untuk melindungi privasi pelajar.'));
      } else {
        box.appendChild(el('h4', '', 'Tidak dijumpai'));
        box.appendChild(el('p', 'small', 'Kod ini tiada dalam rekod KAGE. Semak semula ejaan kod atau hubungi guru penasihat.'));
      }
      b.appendChild(box); out.appendChild(b);
    } catch (e) {
      out.textContent = '';
      out.appendChild(el('div', 'empty', e.message));
    }
  }
  f.onsubmit = function (e) { e.preventDefault(); if (inp.value.trim()) semak(inp.value.trim()); };
  var k = new URLSearchParams(location.search).get('kod');
  if (k) { inp.value = k; semak(k); }
})();
