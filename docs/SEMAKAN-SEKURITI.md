# Semakan Sekuriti & PDPA — Sistem KAGE

Tarikh semakan: 01/12/2026. Skop: laman awam, portal, borang permohonan, backend Apps Script, repo GitHub.

## Dibetulkan dalam semakan ini

| # | Isu | Risiko | Pembaikan |
|---|---|---|---|
| 1 | Nama sebenar 3 pelajar + kedudukan peperiksaan dalam `Code.js` (repo public) | **Tinggi** (PDPA, data murid bawah umur) | Dibuang dari kod. **Masih ada dalam sejarah git**, lihat "Tindakan cikgu" |
| 2 | Sesi kekal aktif 6 jam selepas akaun dinyahaktif, kata laluan direset, peranan ditukar, pelajar dipadam/jadi alumni | Tinggi | Indeks token setiap pengguna; semua sesi dibatalkan serta-merta |
| 3 | "Wajib tukar kata laluan sementara" hanya dikuatkuasa di browser | Sederhana | Server tolak semua tindakan selain tukar kata laluan selagi belum ditukar |
| 4 | Password spraying (satu kata laluan cuba pada banyak ID, ID mudah diteka KG0001…) | Sederhana | Had global 300 cubaan gagal / 10 minit + senarai kata laluan lemah ditolak + kata laluan tak boleh mengandungi ID |
| 5 | Admin (pengurus) boleh terbitkan gambar pelajar ke laman awam | Sederhana (PDPA) | Hanya superadmin boleh tanda "Awam" |
| 6 | Padam pelajar tak padam markah PPSA/PASA & permohonan asal | Sederhana (hak dipadam PDPA) | Kini dipadam bersama |
| 7 | Admin tak boleh buka SS latihan (fail Drive persendirian milik cikgu) | Fungsi | SS dipapar terus dalam portal melalui API, Drive kekal tak dikongsi |
| 8 | Tiada Content Security Policy | Rendah (pertahanan berlapis XSS) | CSP ketat pada semua halaman: skrip hanya dari laman sendiri, sambungan hanya ke Apps Script |
| 9 | Laman boleh dibenam dalam iframe laman lain (clickjacking) | Rendah | Halangan iframe |
| 10 | Borang permohonan awam boleh disalah guna untuk isi Drive | Rendah | Saiz screenshot maks 2MB, had 300 permohonan menunggu |
| 11 | Tukar kata laluan tak log keluar peranti lain | Rendah | Sesi lain dibatalkan bila kata laluan ditukar |

## Kawalan sedia ada (disahkan masih berfungsi)

- Sheet tidak di-Publish to Web; semua akses melalui Apps Script dengan token.
- Kata laluan: SHA-256 + salt unik + pepper (Script Properties), 300 pusingan.
- Peranan disemak di server untuk setiap tindakan (pelajar / admin / superadmin).
- IC, telefon, emel, markah: superadmin sahaja. Diuji dengan panggilan API terus.
- Output di-escape (anti-XSS); input ke Sheet & CSV dineutralkan (anti formula injection, diuji dengan `=CMD()`).
- Log audit untuk login, buka data peribadi, eksport, import, padam.
- Borang awam: honeypot anti-bot, had 40 permohonan sejam, tiada IC diminta.

## Risiko yang masih ada (terima / pantau)

1. **Akaun Google pemilik Sheet = kunci utama sistem.** Sesiapa yang masuk akaun tu boleh baca semua data terus. Wajib aktifkan 2-Step Verification dan jangan kongsi akses editor Sheet.
2. **Hashing**: SHA-256 berulang lebih lemah daripada bcrypt/argon2 (Apps Script tiada library tu). Cukup untuk skala kelab dengan rate limit sedia ada.
3. **Data di pelayan Google** (mungkin di luar Malaysia). Dinyatakan dalam notis privasi.
4. **Fail CSV eksport/import** yang dimuat turun ke komputer berada di luar kawalan sistem. Padam selepas guna.
5. **Lockout sengaja**: orang boleh cuba login salah 8 kali untuk kunci akaun seseorang selama 5 minit. Kesan kecil, diterima.
6. **Kuota Apps Script**: endpoint awam (laman, galeri) boleh dipanggil berulang untuk habiskan kuota harian. Risiko rendah untuk laman sekolah.
7. **Sesi dalam CacheService** boleh dibuang awal oleh Google (pengguna perlu login semula). Arah selamat.

## Tindakan cikgu

1. **Sejarah git**: nama 3 pelajar masih ada dalam commit lama di repo public. Pilihan:
   - (a) Jadikan repo **private** (Settings → General → Danger zone → Change visibility). GitHub Pages untuk repo private perlukan pelan berbayar, atau
   - (b) Benarkan saya tulis semula sejarah git (force push) untuk buang commit tersebut. Salinan yang mungkin sudah di-cache/fork tak dapat ditarik balik.
2. Aktifkan 2-Step Verification pada akaun Google yang memiliki Sheet & Apps Script.
3. Kemas kini `Code.gs` dan deploy versi baharu (pembaikan #2–#7 dan #10–#11 berlaku di server).
4. Padam fail CSV akaun selepas kata laluan diedarkan.
