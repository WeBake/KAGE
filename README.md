# KAGE — Laman & Portal Kelab Alagom E-Sports

Sistem untuk KAGE, SMI Al-Amin Gombak:

| Bahagian | Fail | Siapa guna |
|---|---|---|
| Laman awam (portfolio kelab) | `index.html` | Sesiapa |
| Portal ahli | `portal.html` | Pelajar (ID + kata laluan) |
| Panel pengurus | `portal.html` | Admin (pengurus/jurulatih) |
| Panel penuh + data peribadi | `portal.html` | Superadmin (guru penasihat) |
| Backend | `apps-script/Code.js` | Google Apps Script + Google Sheet |
| Notis privasi | `privasi.html` | Sesiapa |

## Cuba dulu (mod demo)

Selagi `API_URL` dalam `assets/js/config.js` kosong, portal jalan dalam **mod demo**: backend sebenar (`Code.js`) dijalankan dalam browser dengan data rekaan. Semua akaun demo guna kata laluan `kage1234`:

- `KG0001` — pelajar biasa
- `KG0006` — pelajar yang disekat
- `PENGURUS` — admin
- `SUPERADMIN` — superadmin

## Setup sebenar (±20 minit)

### 1. Google Sheet + Apps Script
1. Cipta Google Sheet baharu dalam akaun sekolah, namakan `KAGE Database`. **Jangan share** Sheet ni dengan sesiapa, dan **jangan sesekali guna File → Share → Publish to web**.
2. Extensions → Apps Script. Padam kod asal, tampal kandungan `apps-script/Code.js` ke dalam `Code.gs`.
3. Project Settings (ikon gear) → tick *Show "appsscript.json"* → tampal kandungan `apps-script/appsscript.json`.
4. Simpan, tutup tab Apps Script, refresh Sheet. Menu **KAGE** akan muncul.
5. **KAGE → 1. Setup / baiki struktur Sheet** (kali pertama akan minta kebenaran Google — benarkan).
6. **KAGE → 2. Cipta akaun superadmin**. Catat username & kata laluan sementara.

### 2. Deploy Web App
1. Dalam Apps Script: **Deploy → New deployment → Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
   (Ini perlu supaya laman boleh panggil API. Semua data tetap dilindungi login + token di server.)
3. Salin URL yang berakhir dengan `/exec`.
4. Tampal dalam `assets/js/config.js` → `API_URL: 'https://script.google.com/macros/s/.../exec'`.

> Setiap kali ubah `Code.gs`: Deploy → Manage deployments → Edit → Version: **New version** → Deploy. URL kekal sama.

### 3. Hosting laman (GitHub Pages)
Repo → Settings → Pages → Source: branch `main`, folder `/ (root)`. Laman akan ada di `https://<akaun>.github.io/kage/`. Netlify pun boleh (drag & drop folder).

### 4. Mula guna
1. Log masuk portal sebagai superadmin → tukar kata laluan.
2. Tab **Pelajar** → Tambah ahli. Sistem jana ID (`KG0001`…) dan kata laluan sementara. Hantar kepada pelajar melalui WhatsApp peribadi.
3. Tab **Pengguna** → cipta akaun `admin` untuk pengurus/jurulatih (mereka tak nampak IC/telefon/emel).
4. Isi **Organisasi**, **Pasukan**, **Latihan** mingguan dan **Pertandingan**.

## Aliran kerja harian

- **Latihan mingguan**: admin cipta latihan → pelajar upload SS → SS masuk folder Drive `KAGE - Hantaran Latihan (PERSENDIRIAN)` → admin klik Lulus/Tolak → pelajar dapat XP.
- **Pertandingan**: admin cipta pertandingan (status *Dibuka*) → pelajar klik *Saya nak join* → admin sahkan dalam tab Pertandingan → Peserta → superadmin klik **CSV pendaftaran** atau **Salin untuk Google Sheet** (nama penuh, IC, tarikh lahir, umur, ID game, telefon) untuk isi borang penganjur → lepas tamat, isi Kedudukan & status *Selesai* (XP auto masuk).
- **Sekatan**: admin tambah sekatan (akademik, disiplin, kehadiran…). Pelajar nampak sebab di portal dan butang join dikunci.
- **Kebenaran ibu bapa (per pertandingan)**: tak lagi jadi sekatan umum. Bila pelajar klik *Saya nak join*, status jadi *Minat* dan pelajar diingatkan minta ibu bapa isi borang. Bila borang diterima, admin tandakan **Ya** dalam kolum *Kebenaran ibu bapa* di Pertandingan → Peserta. Pemain tak boleh *Diluluskan* selagi kolum ni belum Ya. Medan ConsentIbuBapa dalam profil pelajar kini hanya rekod persetujuan simpan data (PDPA).

## Urus laman awam (tanpa sentuh kod)

Seksyen **Laluan Arena** dan **Pencapaian** di laman awam dibaca terus dari tab *Pertandingan* dalam Sheet:

- Pertandingan dengan **Papar di laman awam = Ya** dan **Status = Selesai** akan muncul dalam Laluan Arena.
- **Keputusan KAGE** (cth `4/32`, `9-12/32`) jadi nombor besar di hujung kad.
- **Pencapaian** (Juara / Naib Johan / Tempat Ketiga / Tempat Keempat / Top 8) beri medal dan masuk Hall of Fame. Juara, naib johan dan ketiga dapat warna emas/perak/gangsa.
- Pertandingan **Dibuka** + Awam = Ya muncul sebagai banner "Akan datang" dengan countdown.

Sejarah 2024–2025 dari portfolio boleh dimasukkan sekali klik: menu **KAGE → Import sejarah pertandingan (portfolio 2024-2025)**. Selepas itu edit/tambah melalui portal (tab Pertandingan).

Jika API belum disambung, laman guna salinan sejarah portfolio dalam `assets/js/site.js`.

## Galeri, foto pemain & akademik

- **Galeri** (tab Galeri, admin & superadmin): muat naik banyak gambar sekali gus, pilih pertandingan & kapsyen. *Papar di laman awam = Ya* → keluar di seksyen Galeri laman awam. Fail asal masuk folder Drive `KAGE - Galeri & Foto Pemain (PERSENDIRIAN)` (tidak dikongsi); thumbnail kecil disimpan dalam tab `MediaThumb`.
- **Foto pemain**: dalam tab Galeri, klik *Foto* pada pemain. Foto jadi avatar dalam portal (ranking, pasukan, profil). Tidak pernah keluar di laman awam.
- **Avatar ikut game**: pemain tanpa foto dapat avatar heksagon. MLBB ungu-emas dengan lambang pedang, PUBG hijau tentera-oren dengan crosshair, eFootball hijau padang-biru dengan bola. Pemain yang ada foto pun dapat lencana game di bucu avatar.
- **Akademik** (superadmin sahaja): rekod keputusan peperiksaan ahli. Tidak dipaparkan di laman awam atau kepada pelajar/admin.

## Import pukal ahli sedia ada

Tab **Pelajar** → **Import pukal** (superadmin):
1. Muat turun templat CSV, isi dalam Google Sheet/Excel (satu baris satu pelajar). Wajib: Nama Penuh & Divisyen.
2. Muat naik fail CSV **atau** salin sel dari Google Sheet dan tampal terus.
3. **Semak data**: server semak setiap baris (format IC, telefon, IC/IGN berulang) tanpa menulis apa-apa.
4. **Daftar**: akaun dijana sekali gus. Muat turun senarai ID + kata laluan sementara (dipapar sekali sahaja), edar secara peribadi, kemudian padam fail tersebut.

Tajuk lajur fleksibel (cth "No IC", "Tel Ibu Bapa", "Kebenaran"). Divisyen boleh ditulis "Mobile Legends", "PUBG Mobile", "eFootball". Jika Excel buang 0 di depan IC/telefon, sistem betulkan secara automatik. Maksimum 150 baris setiap import.

## Permohonan ahli baru

Borang awam di `daftar.html` (butang **Sertai KAGE** di laman utama & portal). Pelajar isi divisyen, IGN, ID game, role, rank, statistik (match & win rate), maklumat hubungan dan screenshot profil (pilihan). **No. IC tidak diminta** di peringkat ini.

Superadmin semak di tab **Permohonan**: Ke tapisan 2 → Terima (isi IC & kebenaran ibu bapa, akaun dijana automatik) atau Tolak. Padam permohonan yang ditolak selepas pengambilan selesai. Borang dilindungi honeypot anti-bot dan had 40 permohonan sejam.

## Tingkatan 5, PPSA/PASA & penalti XP

- Setiap ahli ada medan **Tingkatan**. Tingkatan 5 **dibekukan automatik** daripada pertandingan (boleh dimatikan di Akademik → Standard & penalti). Mereka masih boleh berlatih dan kumpul XP.
- Akhir tahun: tab Pelajar → **Naik tingkatan**. T1-T4 naik satu tingkatan, T5 jadi Alumni.
- Tab **Akademik → Markah PPSA / PASA** (superadmin sahaja): isi markah ikut tahun & jenis pentaksiran. Warna merah = bawah standard, penalti dikira terus.
- **Standard & penalti**: subjek dinilai, markah minimum setiap subjek, penalti XP setiap subjek gagal, purata minimum dan penalti purata.
- Penalti ditolak daripada XP pelajar. Pertandingan boleh ada **XP minimum** (tab Pertandingan). Jadi pelajar yang akademiknya lemah lebih susah layak ke kejohanan besar. Pelajar nampak subjek yang bawah standard dan jumlah penalti, bukan markah penuh.

## Gambar pencapaian di laman awam

Tab Pertandingan → butang gambar pada setiap pertandingan. Muat naik poster hebahan, SS keputusan atau gambar penyampaian hadiah dengan kategori **Pencapaian / Keputusan / Hebahan / Aktiviti**. Gambar bertanda Awam keluar di laman awam:
- **Pencapaian (Hall of Fame)**: gambar kategori Pencapaian jadi gambar utama kad, klik untuk carousel semua gambar.
- **Laluan Arena**: butang "n gambar" pada kad pertandingan.

## Logo divisyen

Logo MLBB, PUBG Mobile dan eFootball (`assets/img/games/`) digunakan sebagai penanda divisyen pada kad divisyen, kad pemain, pasukan, pertandingan, ranking, Laluan Arena dan borang permohonan. Logo ialah tanda dagangan pemilik masing-masing dan digunakan untuk mengenal pasti divisyen kelab sahaja.

## Kehadiran latihan (QR)

Tab **Kehadiran** (admin & superadmin): cipta sesi (tarikh, masa, XP) → **Papar QR** di projektor. Pelajar imbas dengan kamera telefon. Pautan membuka portal, dan selepas log masuk kehadiran direkod automatik. Boleh juga taip kod 6 huruf dalam tab Latihan.
- Kod QR sama sepanjang sesi. Daftar hanya diterima pada hari sesi, semasa status Dibuka, sebelum waktu Tamat.
- Selepas waktu mula + 15 minit (boleh ubah) dikira **Lewat**; XP lewat = 50% (boleh ubah di Data & PDPA).
- **Senarai** untuk tanda manual: Hadir / Lewat / Cuti / Tidak Hadir.
- Lencana "Sentiasa Ada" untuk 10 sesi.
- **Susunan pasukan latihan**: butang **Pasukan** pada sesi menyusun ahli yang hadir sahaja ikut role (MLBB 5 role, PUBG squad 4 dengan seorang IGL, eFootball pasangan 1v1), diseimbangkan ikut XP. Role yang tiada pemain diisi off-role. Susun semula bila ada yang lewat masuk. Pelajar nampak pasukan mereka dalam tab Latihan.
- Bila kumpulan tetap sudah dibentuk, susunan ikut kumpulan: ahli yang hadir kekal dalam kumpulan sendiri, kumpulan yang kurang orang dapat pemain **pinjam** ikut role kosong, dan baki jadi KAGE CAMPURAN.

## Maklumat peribadi pelajar (isi sendiri, kemudian dikunci)

- Selepas log masuk pertama dan tukar kata laluan sementara, pelajar terus nampak borang **Lengkapkan maklumat peribadi**: nama penuh, IC, tingkatan, kelas, telefon pelajar, telefon ibu bapa, emel, ID game dan role. Data sedia ada diisi siap, pelajar hanya semak dan betulkan. Portal hanya dibuka selepas borang dihantar.
- Selepas dihantar, maklumat **dikunci**. Pelajar masih boleh tukar IGN dan rank tertinggi sendiri (butang Profil). Butang mangga di sebelahnya tunjuk maklumat peribadi (bertopeng).
- Untuk pembetulan: superadmin → tab **Pelajar** → butang **Buka** pada pelajar itu. Bila pelajar log masuk, borang keluar semula; selepas dihantar ia dikunci semula automatik. Butang **Dibuka · Kunci** batalkan.
- Divisyen, status dan kebenaran ibu bapa tetap diurus superadmin sahaja.
- Pelajar sedia ada (sebelum fungsi ini) belum ada status kunci, jadi mereka juga akan diminta semak dan sahkan sekali.

## Kapten pertandingan & lineup

Tab **Pertandingan** → **Peserta**: lajur **Kapten**, pilih seorang bagi setiap pasukan (ikut lajur Pasukan) dan Simpan. Hanya pemain Diluluskan boleh jadi kapten; lantik orang lain dan kapten lama digugurkan automatik.
- Kapten nampak kad **Lineup pasukan** dalam tab Pertandingan di portal pelajar. Untuk setiap perlawanan: nama pusingan, lawan, pemain utama (maksimum saiz pasukan game), simpanan, pertukaran pemain dan keputusan.
- Ahli pasukan lain nampak lineup (tak boleh ubah). Guru/pengurus nampak semua lineup di bawah senarai Peserta.
- Bila pertandingan ditanda Selesai, lineup dikunci.

## Jadual mingguan & laporan latihan

- **Jadual mingguan** (tab Kehadiran → Jadual mingguan): set latihan tetap, contohnya setiap Sabtu 08:00–10:00 untuk MLBB. Sistem cipta sesi untuk 7 hari akan datang secara automatik (bila tab Kehadiran atau dashboard pelajar dibuka, sekali sehari, dan terus bila jadual disimpan). Sesi auto ditanda "auto".
- Cuti umum atau latihan dibatalkan: padam sesi auto tarikh itu. Tarikh itu dilangkau dan tidak dicipta semula.
- Edit jadual: sesi auto akan datang yang belum ada kehadiran dicipta semula ikut masa baharu. Rekod lepas tidak disentuh.
- Pelajar nampak jadual tetap dalam tab Latihan.
- **Laporan latihan**: selepas sesi, klik **Laporan** pada sesi itu (tab Kehadiran) atau tab **Laporan latihan**. Isi apa yang dilatih, pemain menonjol (dari senarai yang hadir sahaja), kelemahan pasukan dan tindakan seterusnya. Guru penasihat baca ringkasan ikut minggu. Ringkasan admin tunjuk berapa sesi 2 minggu lepas belum ada laporan.
- **XP dari laporan**: setiap pemain menonjol dapat **+5 XP**, dan setiap MVP pasukan yang menang (pilih dalam medan "MVP pasukan yang menang", maksimum 6) dapat **+5 XP**. Kedua-duanya boleh ditanda pada orang sama (XP dicampur). Nilai boleh diubah di **Tetapan → XP laporan latihan**; XP dikira semula setiap kali, jadi buang tanda = XP ditarik balik, dan sesi yang dipadam tidak beri bonus.

## Pengurus ikut divisyen

Tab **Pengguna** → **Peranan**: pilih divisyen untuk akaun admin. Admin yang diikat (contohnya MLBB) hanya nampak dan urus pelajar, sesi, scrim, disiplin, pasukan, SS, pertandingan dan maklum balas divisyen itu. Sesi/pertandingan "Semua divisyen" boleh dilihat tetapi hanya superadmin boleh ubah. Tab Organisasi disorok untuk pengurus divisyen. Semakan dibuat di server, bukan sekadar sorok butang. Biar kosong = semua divisyen (macam sebelum ni). Pengurus perlu log masuk semula selepas divisyen ditukar.

## Kumpulan tetap & Skuad Utama

Tab **Pasukan** (admin & superadmin). Klik **Sediakan / kemas kini kumpulan** sekali untuk setiap divisyen. Ini cipta 4 kumpulan tetap (KAGE ALPHA, BETA, CHARLIE, DELTA + nama khas divisyen, contohnya KAGE ALPHA LEGION) dan satu Skuad Utama (contohnya KAGE PRIME LEGION).
- Saiz maksimum = saiz pasukan game + 1 simpanan: MLBB 6, PUBG 5, eFootball 2. Seorang pemain hanya dalam satu kumpulan.
- Pengurus lantik **kapten** setiap kumpulan (butang Kapten). Kapten susun ahli kumpulan sendiri dari portal pelajar (tab Pasukan → Panel kapten): ambil pemain bebas, keluarkan ahli. Kapten tak boleh keluarkan diri sendiri. Kapten boleh dipilih dari ahli kumpulan atau terus dari pemain bebas (auto masuk kumpulan).
- Pasukan lama yang dicipta manual di "Pasukan lain" dengan nama `KAGE ALPHA ...` / `KAGE BETA ...` dsb. akan diambil alih jadi kumpulan tetap (ahli dikekalkan) bila klik **Sediakan / kemas kini kumpulan**. Set nama khas di Tetapan dahulu supaya nama tak ditukar.
- **Skuad Utama** ditukar oleh guru penasihat (superadmin, butang Pilih Skuad Utama), first choice untuk kejohanan besar. Pemain disekat tak boleh dipilih. Dalam tab Pertandingan → Peserta, butang **Tambah Skuad Utama** masukkan semua ahli skuad yang layak sekali gus.
- **Cadangan Skuad Utama**: pengurus (admin) tidak ubah Skuad Utama terus. Klik **Cadang perubahan**, pilih Masuk atau Keluar, dan tulis justifikasi. Guru penasihat nampak cadangan bersama skor prestasi, KDA dan kehadiran pemain, kemudian **Lulus** (Skuad Utama dikemas kini terus) atau **Tolak** dengan komen. Kalau skuad penuh, luluskan cadangan keluar dahulu.
- **Perlumbaan Skuad Utama**: setiap pemain ada skor prestasi 0–100 = 30% KDA scrim + 20% win rate scrim + 25% kehadiran latihan + 25% XP. Pelajar nampak ranking ni dalam divisyen sendiri, jadi mereka tahu apa perlu dikejar.
- Nama khas dan nama Skuad Utama boleh ditukar di **Tetapan** (superadmin), kemudian klik Sediakan semula untuk namakan semula.

## Kad pemain

Setiap pemain ada kad gaya "ultimate card" yang boleh di-flip (tekan atau Enter).
- **Depan:** skor prestasi, role, logo game, kod kumpulan, IGN, divisyen dan nama kumpulan. Tanda C untuk kapten.
- **Belakang:** nama penuh, foto profil, 6 statistik (KDA/purata kill, win %, kehadiran, perlawanan, MVP, XP), ID game, role, rank, hero/senjata utama dan status.
- Warna kad ikut tahap: Skuad Utama (biru bintang), Platinum 80+, Emas 65+, Perak 45+, Gangsa.
- Pelajar nampak kad ahli divisyen sendiri sahaja (tab Utama dan Pasukan). Admin nampak semua dalam tab Pasukan.

## Liga dalaman

Scrim latihan mingguan antara kumpulan direkod di tab **Scrim** dengan jenis **Liga dalaman**: pilih Kumpulan A dan B, baris pemain diisi automatik dengan ahli kumpulan.
- MLBB/eFootball: menang 3 mata, seri 1, kalah 0; mata sama ikut beza skor.
- PUBG: setiap kumpulan direkod berasingan dengan kedudukan dalam lobi; mata = kedudukan (#1 = 10, #2 = 6, #3 = 5, #4 = 4, #5 = 3, #6 = 2, #7–8 = 1) + 1 mata setiap kill.
- Jadual liga dikira dari tarikh **Liga musim ini bermula** di Tetapan (kosong = 1 Januari). Pelajar nampak jadual dalam tab Pasukan dan Scrim.

## Disiplin

Tab **Disiplin** (admin & superadmin): tanda pemain, pilih kategori (Mencarut / Salah laku lain), bilangan kali dan tarikh, kemudian **Rekod & tolak XP**.
- Setiap rekod tolak XP (default 5). Nilai XP disimpan bersama rekod, jadi tukar tetapan tidak ubah rekod lama.
- Lebih daripada **10** rekod mencarut dalam tahun semasa = **disekat automatik** daripada pertandingan walaupun XP tinggi. Kiraan bermula semula setiap 1 Januari.
- Rekod yang tersilap boleh dipadam; XP dipulangkan dan sekatan ditarik balik jika kiraan turun.
- Pelajar nampak rekod sendiri sahaja (bar x/10 dan senarai) di tab Utama. Had dan XP boleh ubah di **Tetapan**.

## Mesyuarat & latihan fizikal

Sesi dalam tab **Kehadiran** kini ada **Jenis**: Latihan game, Latihan fizikal, Mesyuarat. QR, kod dan tanda manual sama seperti biasa.
- Fizikal dan mesyuarat ialah **XP tambahan** sahaja: tak hadir tak jejaskan peratus kehadiran atau skor prestasi (yang hanya kira latihan game).
- Lencana baharu: Ahli Komited (5 mesyuarat), Atlet E-Sukan (10 latihan fizikal), Adab Juara (10 sesi tanpa rekod mencarut).

## Maklum balas pelajar

Pelajar tekan butang terapung **Maklum balas** (bucu kanan bawah portal) untuk hantar cadangan atau laporkan masalah (had 5 sehari). Admin urus di tab **Maklum balas**: tukar status (Baru, Dalam tindakan, Selesai, Ditolak) dan balas. Balasan hanya dipapar kepada pelajar itu. Sheet: `MaklumBalas` (dicipta automatik). Dipadam sekali bila rekod pelajar dipadam.

## Halaman pertandingan awam

Di laman utama, pengunjung boleh klik mana-mana pertandingan dalam Laluan Arena atau hebahan akan datang untuk lihat butiran, **senarai pemain KAGE** dan **gambar**.
- Pertandingan mesti bertanda *Papar di laman awam = Ya*.
- Pemain: diambil dari Pertandingan → Peserta (status Diluluskan atau Selesai). Hanya IGN, role dan nama pasukan dipapar, tiada nama penuh, foto profil atau ID game. Medan *Senarai pemain di laman awam* boleh ditukar ke Sembunyi.
- Gambar: Pertandingan → butang **Gambar**. Fail disimpan dalam Google Drive pemilik Sheet, folder `KAGE - Galeri & Foto Pemain (PERSENDIRIAN)`. Hanya gambar bertanda Awam keluar di laman awam.

## Log scrim

Tab **Scrim**: rekod scrim dalaman, scrim luar atau custom tapisan, iaitu skor dan statistik setiap pemain (MLBB: K/D/A & hero; PUBG: kill/mati/assist & senjata; eFootball: gol/bolos/assist & formasi) serta MVP.
- **Tampal statistik**: dalam borang scrim, taip atau tampal semua sekali gus, satu pemain setiap baris (atau dipisah koma), cth `hzq 8/2/5 ling mvp`. Nama boleh pendek, format `8/2/5`, `8-2-5` atau `8 2 5` diterima, hero dan MVP pilihan. Klik *Isi ke jadual*; pemain kumpulan B masuk pihak B sendiri. Baris yang tak dapat dibaca disenaraikan.
- Hero / senjata / formasi dipilih dari **dropdown** (ikut role atau jenis senjata). Hero yang kerap dimain pemain itu keluar paling atas. Pilih *Lain (taip sendiri)* untuk yang tiada dalam senarai. Senarai diedit di **Tetapan → Senarai pilihan scrim** (tambah hero baharu bila dilancarkan).
- Jadual **Statistik pemain** (main, win %, KDA, MVP, hero utama) boleh disusun, untuk bantu pilih skuad utama.
- **PUBG**: rekod kedudukan squad (#/jumlah pasukan). #1 = **chicken dinner**, dikira menang. Statistik PUBG: kill, damage, revive; metrik utama purata kill.
- XP: +2 main, +3 menang (chicken dinner untuk PUBG), +5 MVP.
- Statistik diisi manual. Screenshot keputusan boleh dilampirkan sebagai **bukti** (persendirian, tidak keluar di laman awam). Lencana "MVP Scrim" untuk 3 kali MVP.
- Pelajar nampak prestasi sendiri dan papan KDA divisyen (minimum 3 perlawanan) dalam tab Scrim.

## IGN pelajar

Pelajar boleh tukar **IGN** sendiri di tab Utama (butang **Profil** di sebelah nama), sebab IGN boleh berubah dalam game. **ID game, nama, IC dan maklumat lain dikunci**: hanya superadmin boleh ubah. XP, scrim, kehadiran dan pertandingan terikat pada ID ahli, jadi sejarah tak hilang. Setiap pertukaran direkod dalam log audit (IGN lama → baharu). IGN tak boleh sama dengan ahli lain dalam divisyen yang sama.

## Data & PDPA (pembersihan automatik)

Tab **Data & PDPA** (superadmin): tetapkan tempoh simpanan (alumni 12 bulan, permohonan 6 bulan, fail SS 12 bulan) dan lihat apa yang tamat tempoh. **Bersihkan sekarang** untuk jalankan manual, atau aktifkan automatik melalui menu Sheet **KAGE → Aktifkan pembersihan data automatik** (setiap hari ~3 pagi). Tarikh alumni direkod automatik bila status jadi Alumni atau semasa naik tingkatan.

## Emel keputusan permohonan

Bila superadmin **Terima** atau **Tolak** permohonan, boleh pilih untuk hantar emel makluman kepada pemohon (jika emel diisi dalam borang). Emel dihantar dari akaun Google pemilik Sheet (had harian Gmail: ~100 untuk akaun peribadi, ~1,500 untuk Google Workspace). Templat emel boleh diubah di tab **Tetapan** dengan pemboleh ubah `{NAMA} {IGN} {DIVISYEN} {ID} {PORTAL}`. **Kata laluan tidak pernah dihantar melalui emel**; ia diberi oleh guru secara peribadi.

## Kewangan kelab

Tab **Kewangan** (superadmin sahaja): rekod pendapatan & perbelanjaan ikut kategori (peruntukan sekolah, yuran, hadiah, penaja, jersi, yuran penyertaan, pengangkutan dll), lampirkan gambar resit, pautkan kepada pelajar atau pertandingan. Ringkasan tahunan: baki awal, masuk, keluar, baki semasa, carta ikut kategori, dan eksport CSV untuk laporan.
- **Yuran ahli**: tetapkan jumlah yuran tahunan di tab Tetapan. Senarai siapa dah bayar / baki dengan butang **Rekod bayar**. Pelajar nampak status yuran sendiri di portal.

## Sijil penyertaan & pencapaian

- **Admin**: tab Pertandingan → Peserta → **Jana sijil PDF**. Satu PDF untuk semua peserta berstatus **Selesai**, satu muka setiap pelajar, sedia untuk dicetak.
- **Pelajar**: tab Pertandingan → Rekod saya → **Sijil**. Muat turun sijil sendiri.
- Kedudukan Juara / Naib Johan / Ketiga / Keempat / Top 8 dapat **Sijil Pencapaian** (dengan medal untuk 1–3); lain-lain **Sijil Penyertaan**.
- Setiap sijil ada **kod unik + QR** ke `sahkan.html` untuk semak ketulenan. Laman pengesahan memaparkan nama yang disorok sebahagian sahaja (PDPA).
- Penandatangan & jawatan: tab **Tetapan**.

## Profil game pelajar

Pelajar boleh kemas kini **IGN** dan **rank tertinggi** sendiri (butang **Profil** di tab Utama). ID game dikunci. Setiap perubahan direkod dalam log audit.

## Gamifikasi

| Aktiviti | XP |
|---|---|
| Latihan diluluskan | 5–15 (ikut tetapan latihan) |
| Sertai pertandingan (status Selesai) | 20 |
| Juara / Naib johan / Ketiga / Keempat / Top 8 | +100 / +75 / +60 / +45 / +30 |

Tahap: Rookie (0) → Elite (150) → Pro (400) → Legend (800) → Kage (1500). Ada streak mingguan, 7 lencana dan papan ranking (paparan IGN sahaja). Nilai boleh diubah di bahagian atas `Code.js` (`PLACEMENT_XP`, `LEVELS`).

## Kelajuan portal

- **Cache pelayan:** data setiap tab Sheet disimpan dalam CacheService (dalam akaun Google kelab, tidak awam) selama 15 minit. Sebarang perubahan melalui portal atau edit terus dalam Sheet mengosongkan cache serta-merta.
- Jika cikgu **padam atau susun baris** terus dalam Sheet, guna menu **KAGE → Segarkan cache portal** (cache tamat sendiri selepas 6 jam).
- Cache disimpan **ikut tab**: bila pelajar hantar borang profil, hanya tab Pelajar dibaca semula, bukan semua tab. Ini yang buat portal laju walaupun ramai pelajar guna serentak.
- **Pemanasan cache (disyorkan):** menu **KAGE → Aktifkan pemanasan cache** pasang trigger setiap 10 minit yang baca semula semua tab ke cache. Pelajar pertama yang buka portal waktu pagi pun tak perlu tunggu lama. Kos: lebih kurang 144 larian sehari, jauh bawah had kuota Apps Script.
- Nak tengok tindakan mana yang perlahan: Apps Script → **Executions** → klik larian `doPost` → log menunjukkan `NAMA_TINDAKAN 1234ms`.
- **Paparan segera:** pelajar nampak dashboard terakhir serta-merta bila muat semula, sambil data terkini dimuat di belakang. Disimpan dalam sessionStorage tab itu sahaja dan dibuang bila log keluar.
- Bacaan pertama selepas lama tiada pengguna masih boleh ambil 5–15 saat. Itu masa Google "bangunkan" Apps Script, bukan sistem KAGE.

## Keselamatan & PDPA (ringkas)

1. Sheet tak pernah di-publish; semua akses lalu Apps Script.
2. Kata laluan: SHA-256 + salt unik per pengguna + pepper rahsia dalam Script Properties, 300 pusingan.
3. Session token UUID, tamat 6 jam, disemak setiap request; logout padam token di server.
4. Peranan disemak di server. Pelajar & admin tak boleh tarik IC/telefon/emel walaupun panggil API terus.
5. Had 8 cubaan login / 5 minit setiap ID.
6. Output di-escape (anti-XSS); input ke Sheet & CSV dineutralkan (anti formula injection).
7. Log audit: login, buka senarai data peribadi, eksport, padam.
8. Hak dipadam: butang Padam pelajar buang data peribadi, akaun, sekatan & fail SS; rekod pencapaian pasukan kekal tanpa nama.
9. Borang ibu bapa (dua borang berasingan):
   - `docs/borang-persetujuan-data-pdpa.md`: persetujuan simpan data, diisi sekali semasa masuk kelab.
   - `docs/borang-kebenaran-pertandingan.md`: kebenaran sertai pertandingan, diisi setiap pertandingan.

**Tanggungjawab cikgu**: simpan fail CSV eksport dengan selamat dan padam lepas guna; nyahaktif/padam data alumni dalam tempoh yang dinyatakan dalam notis privasi.

Laporan semakan sekuriti terkini: `docs/SEMAKAN-SEKURITI.md`.

## Ujian tempatan

```bash
python3 -m http.server 8000
```
Buka `http://localhost:8000/portal.html`.
