/**
 * Data rekaan untuk MOD DEMO. Semua nama, IC dan nombor telefon di sini PALSU.
 * Kata laluan semua akaun demo: kage1234
 */
(function (G) {
  'use strict';
  function d(offsetDays) {
    var t = new Date(); t.setDate(t.getDate() + offsetDays);
    return G.Utilities.formatDate(t, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  }
  function dt(offsetDays) { return d(offsetDays) + ' 21:15:00'; }

  G.seedKageDemo = function () {
    if (G.KAGE_DEMO.isSeeded()) return;
    G.setupSheets();
    var P = 'kage1234';
    function user(u, role, sid, name) {
      var salt = G.Utilities.getUuid();
      G.upsert_('Users', { Username: u, Role: role, StudentID: sid || '', NamaPaparan: name, Salt: salt, Hash: G.hash_(P, salt), MustChange: 'Tidak', Aktif: 'Ya', LastLogin: '' });
    }
    user('SUPERADMIN', 'superadmin', '', 'Cikgu Penasihat');
    user('PENGURUS', 'admin', '', 'Pengurus MLBB');
    G.upsert_('Users', { Username: 'PENGURUS', Divisyen: 'MLBB' });
    user('JURULATIH', 'admin', '', 'Jurulatih (semua divisyen)');

    var S = [
      ['KG0001', 'AHMAD HAZIQ BIN ROSLAN', 'MLBB', 'Hzq.Shadow', '128844551 (2201)', 'Jungler', 'Mythical Glory', '100314-10-5521', '4 Ibnu Sina'],
      ['KG0002', 'MUHAMMAD AQIL BIN FAUZI', 'MLBB', 'AqilZz', '99231877 (3011)', 'Gold Laner', 'Mythical Honor', '100822-14-6633', '4 Ibnu Sina'],
      ['KG0003', 'DANISH IRFAN BIN KAMAL', 'MLBB', 'Dnsh', '77120345 (2190)', 'Roamer', 'Mythic', '110105-10-7713', '3 Al-Farabi'],
      ['KG0004', 'AMIRUL HAKIM BIN SAIFUL', 'MLBB', 'MirulGG', '65432111 (2042)', 'Mid Laner', 'Mythical Glory', '100611-08-5511', '4 Al-Khawarizmi'],
      ['KG0005', 'ARIF ZUHAIR BIN NORDIN', 'MLBB', 'ZhrXP', '81234567 (3122)', 'EXP Laner', 'Legend', '110920-10-6617', '3 Al-Farabi'],
      ['KG0006', 'FAIZ IKHWAN BIN HAMDAN', 'MLBB', 'Ikhwan.Yuu', '55443322 (2001)', 'Roamer', 'Epic', '120203-10-5531', '2 Ibnu Battutah'],
      ['KG0007', 'HARRIS DANIAL BIN AZMAN', 'MLBB', 'HrsDnl', '44112233 (2311)', 'Jungler', 'Mythic', '110416-14-5579', '3 Ibnu Rusyd'],
      ['KG0008', 'IMAN NAQIUDDIN BIN AZHAR', 'MLBB', 'Naqi', '99887766 (2133)', 'Gold Laner', 'Legend', '120715-10-6659', '2 Ibnu Battutah'],
      ['KG0009', 'LUQMAN HAKIMI BIN SULAIMAN', 'MLBB', 'LqmnHkm', '66554433 (2077)', 'Mid Laner', 'Mythic', '110228-08-5545', '3 Ibnu Rusyd'],
      ['KG0010', 'NAJMI ADLI BIN RAHIM', 'MLBB', 'Najmi', '11223344 (2401)', 'EXP Laner', 'Mythical Honor', '100930-10-5587', '5 Al-Khawarizmi'],
      ['KG0011', 'RAYYAN HAFIY BIN ZULKIFLI', 'PUBG', 'RYNx', '5123456789', 'IGL (In-Game Leader)', 'Ace', '100205-10-5591', '4 Ibnu Sina'],
      ['KG0012', 'SYAHMI ARIF BIN ISMAIL', 'PUBG', 'SyhmSniper', '5198765432', 'Sniper', 'Crown', '110517-14-5603', '3 Al-Farabi'],
      ['KG0013', 'UMAR FARIS BIN HASSAN', 'PUBG', 'UmrFrs', '5133344455', 'Fragger / Assaulter', 'Ace Master', '100808-10-5619', '4 Ibnu Sina'],
      ['KG0014', 'ZAFRAN IZZAT BIN MOKHTAR', 'PUBG', 'Zfrn', '5177788899', 'Support', 'Diamond', '120111-10-5625', '2 Ibnu Battutah'],
      ['KG0015', 'ADAM MUQRI BIN YUSOF', 'EFOOTBALL', 'AdamMQ', '8821-4410-2201', 'Quick Counter', 'Division 2', '110302-10-5637', '3 Ibnu Rusyd'],
      ['KG0016', 'HAZIM AIMAN BIN RIDZUAN', 'EFOOTBALL', 'HzmFC', '8821-5521-3302', 'Possession Game', 'Division 3', '120419-14-5649', '2 Ibnu Battutah']
    ];
    S.forEach(function (r, i) {
      G.upsert_('Pelajar', {
        StudentID: r[0], NamaPenuh: r[1], Divisyen: r[2], IGN: r[3], GameID: r[4], Role: r[5], RankTertinggi: r[6], IC: r[7], Kelas: r[8],
        TelPelajar: '011-0000 00' + ('0' + i).slice(-2), TelIbuBapa: '012-0000 00' + ('0' + i).slice(-2), Email: r[0].toLowerCase() + '@contoh.edu.my',
        Status: 'Aktif', ConsentIbuBapa: r[0] === 'KG0008' ? 'Tidak' : 'Ya', TarikhConsent: r[0] === 'KG0008' ? '' : '2026-01-15', TarikhDaftar: '2026-01-10', Catatan: '', ProfilKunci: r[0] === 'KG0002' ? '' : 'Ya', TarikhProfil: r[0] === 'KG0002' ? '' : '2026-01-11 20:00:00'
      });
      user(r[0], 'pelajar', r[0], r[3]);
    });

    var T = [
      ['T-MEL24', 'Malaysia E-Sports League (MEL) KL', 'MLBB', 'Rasmi', '2024-08-10', 'Selesai', '4/32', 'Tempat Keempat'],
      ['T-GEMPAK1', 'GAME MLBB Piala KAGE (GEMPAK S1)', 'MLBB', 'Anjuran KAGE', '2024-11-13', 'Selesai', '1/21', 'Juara'],
      ['T-UKHWAH', 'MLBB Ukhuwah (Masjid Usamah)', 'MLBB', 'Terbuka', '2025-02-09', 'Selesai', '4/8', 'Tempat Keempat'],
      ['T-OEC', 'OEC Cup S1', 'MLBB', 'Terbuka', '2025-08-31', 'Selesai', '3', 'Tempat Ketiga'],
      ['T-SFC', 'Selangor Future Cup (MSN Selangor x SRG)', 'MLBB', 'Rasmi', '2025-12-20', 'Selesai', '4/16', 'Tempat Keempat'],
      ['T-MSSD', 'Kejohanan E-Sukan MSSD Gombak 2026', 'MLBB', 'Rasmi', d(18), 'Dibuka'],
      ['T-PUBGOPEN', 'PUBGM Campus Clash Open', 'PUBG', 'Terbuka', d(25), 'Dibuka'],
      ['T-EFC', 'eFootball Schools Cup Selangor', 'EFOOTBALL', 'Terbuka', d(32), 'Dibuka'],
      ['T-GEMPAK3', 'GAME MLBB Piala KAGE (GEMPAK S3)', 'SEMUA', 'Anjuran KAGE', d(60), 'Ditutup']
    ];
    T.forEach(function (r) {
      G.upsert_('Pertandingan', {
        TournID: r[0], Nama: r[1], Divisyen: r[2], Jenis: r[3], TarikhMula: r[4], TarikhTutup: r[5] === 'Dibuka' ? d(10) : '',
        Lokasi: r[3] === 'Rasmi' ? 'Kuala Lumpur' : 'Atas talian', Yuran: r[3] === 'Terbuka' ? 'RM30 / pasukan' : 'Percuma',
        Hadiah: 'RM1,000 + sijil', Pautan: '', Status: r[5], Keterangan: 'Format BO3 kumpulan, BO5 akhir.', Awam: 'Ya', SlotMaks: '10', MinXP: r[0] === 'T-MSSD' ? '250' : '',
        Keputusan: r[6] || '', Pencapaian: r[7] || ''
      });
    });
    G.importPortfolioHistory(); // isi baki sejarah portfolio (yang namanya belum wujud)

    function pen(t, sid, st, ked, skor, pas) {
      G.upsert_('Penyertaan', { PID: G.newId_('P'), TournID: t, StudentID: sid, Pasukan: pas || 'KAGE A', Status: st, Kedudukan: ked || '', Skor: skor || '', Catatan: '', TarikhMohon: '2025-01-01 10:00:00', Kebenaran: st === 'Minat' && sid !== 'KG0002' ? '' : 'Ya', TarikhKebenaran: st === 'Minat' && sid !== 'KG0002' ? '' : '2025-01-02' });
    }
    ['KG0001', 'KG0002', 'KG0004', 'KG0010', 'KG0003'].forEach(function (s) { pen('T-MEL24', s, 'Selesai', 'Tempat Keempat', '4/32'); });
    ['KG0001', 'KG0002', 'KG0004', 'KG0010', 'KG0005'].forEach(function (s) { pen('T-GEMPAK1', s, 'Selesai', 'Juara', '1/21'); });
    ['KG0003', 'KG0007', 'KG0009', 'KG0005', 'KG0006'].forEach(function (s) { pen('T-UKHWAH', s, 'Selesai', 'Tempat Keempat', '4/8', 'KAGE B'); });
    ['KG0001', 'KG0002', 'KG0004', 'KG0009', 'KG0003'].forEach(function (s) { pen('T-OEC', s, 'Selesai', 'Tempat Ketiga', '3'); });
    ['KG0001', 'KG0010', 'KG0004', 'KG0007', 'KG0003'].forEach(function (s) { pen('T-SFC', s, 'Selesai', 'Tempat Keempat', '4/16'); });
    pen('T-MSSD', 'KG0002', 'Minat'); pen('T-MSSD', 'KG0007', 'Minat'); pen('T-MSSD', 'KG0004', 'Diluluskan');
    pen('T-PUBGOPEN', 'KG0011', 'Diluluskan', '', '', 'KAGE PUBG');

    var L = [
      ['L-W48', 'MLBB', 'Minggu 48', 'Ranked push: 5 game role utama', 'Main 5 ranked match guna role utama. Hantar SS skrin "Match History" yang tunjuk keputusan.', d(5), 10],
      ['L-W47', 'MLBB', 'Minggu 47', 'Drill rotation: Turtle & Lord', 'Custom 5v5 bersama pasukan. SS papan skor akhir + nota satu pengajaran.', d(-2), 15],
      ['L-W46', 'MLBB', 'Minggu 46', 'Hero pool: kuasai 3 hero', 'Main 3 classic dengan 3 hero berbeza dalam role anda. SS statistik hero.', d(-9), 10],
      ['L-W45', 'MLBB', 'Minggu 45', 'Review replay perlawanan', 'Tonton replay perlawanan terakhir, SS momen penting & tulis 2 kesilapan.', d(-16), 10],
      ['L-P48', 'PUBG', 'Minggu 48', 'TDM aim training', 'Main 5 TDM, SS keputusan dengan K/D.', d(5), 10],
      ['L-E48', 'EFOOTBALL', 'Minggu 48', 'Division match x5', 'Main 5 perlawanan Division. SS keputusan.', d(5), 10],
      ['L-S48', 'SEMUA', 'Minggu 48', 'Latihan spiritual: Quran 2 muka surat sehari', 'SS rekod bacaan / jadual tilawah minggu ini.', d(5), 5]
    ];
    L.forEach(function (r) { G.upsert_('Latihan', { LatihanID: r[0], Divisyen: r[1], Minggu: r[2], Tajuk: r[3], Arahan: r[4], TarikhAkhir: r[5], XP: String(r[6]) }); });

    function hs(l, sid, st, ago) {
      G.upsert_('Hantaran', { HID: G.newId_('H'), LatihanID: l, StudentID: sid, FileID: 'demo-file', Catatan: '', Status: st, TarikhHantar: dt(-ago), DisemakOleh: st === 'Menunggu' ? '' : 'PENGURUS', KomenJurulatih: st === 'Lulus' ? 'Mantap, teruskan.' : '' });
    }
    ['KG0001', 'KG0002', 'KG0004', 'KG0009', 'KG0003', 'KG0007'].forEach(function (s, i) {
      hs('L-W45', s, 'Lulus', 16); hs('L-W46', s, 'Lulus', 9);
      if (i < 4) hs('L-W47', s, 'Lulus', 3);
    });
    hs('L-W48', 'KG0002', 'Menunggu', 0); hs('L-W48', 'KG0009', 'Menunggu', 0); hs('L-W47', 'KG0005', 'Ditolak', 3);
    hs('L-P48', 'KG0011', 'Menunggu', 0);

    // Kumpulan tetap + skuad utama (nama ikut tetapan)
    G.teamsSetup_({}, { u: 'SUPERADMIN', role: 'superadmin' });
    var T = {};
    G.rows_('Pasukan').forEach(function (t) { T[t.Divisyen + '|' + t.Kod] = t.TeamID; });
    function grp(div, code, ids, kap) { G.upsert_('Pasukan', { TeamID: T[div + '|' + code], Ahli: ids.join(','), Kapten: kap || ids[0] }); }
    grp('MLBB', 'ALPHA', ['KG0001', 'KG0002', 'KG0003', 'KG0004', 'KG0010'], 'KG0001');
    grp('MLBB', 'BETA', ['KG0005', 'KG0006', 'KG0007', 'KG0008', 'KG0009'], 'KG0009');
    grp('PUBG', 'ALPHA', ['KG0011', 'KG0012'], 'KG0011');
    grp('PUBG', 'BETA', ['KG0013', 'KG0014'], 'KG0013');
    grp('EFOOTBALL', 'ALPHA', ['KG0015'], 'KG0015');
    grp('EFOOTBALL', 'BETA', ['KG0016'], 'KG0016');
    G.upsert_('Pasukan', { TeamID: T['MLBB|UTAMA'], Ahli: 'KG0001,KG0002,KG0003,KG0004,KG0010,KG0009' });
    G.upsert_('Pasukan', { TeamID: T['PUBG|UTAMA'], Ahli: 'KG0011,KG0012,KG0013,KG0014' });

    G.upsert_('Sekatan', { SID: 'S-DEMO1', StudentID: 'KG0006', Kategori: 'Akademik (bawah gred D subjek teras)', Sebab: 'Peperiksaan Penggal: Matematik gred E. Sekatan ditarik selepas ujian pemulihan.', TarikhMula: d(-20), TarikhTamat: d(40), Aktif: 'Ya', DitetapkanOleh: 'SUPERADMIN' });

    var O = [['Penasihat', 'Ust Wan Muhammad Taufiq', 'SEMUA', 1], ['Pengerusi', 'Hzq.Shadow', 'SEMUA', 2], ['Setiausaha/Bendahari', 'MirulGG', 'SEMUA', 3], ['Media', 'Najmi', 'SEMUA', 4],
      ['Pengurus MLBB', 'AqilZz', 'MLBB', 5], ['Pengurus PUBG', 'RYNx', 'PUBG', 6], ['Pengurus eFootball', 'AdamMQ', 'EFOOTBALL', 7]];
    O.forEach(function (r, i) { G.upsert_('Organisasi', { OID: 'O' + i, Jawatan: r[0], Nama: r[1], Divisyen: r[2], Susunan: String(r[3]) }); });

    var IMG = G.KAGE_DEMO_IMG;
    if (IMG) {
      var sa = { u: 'SUPERADMIN', role: 'superadmin' };
      [['g0', 'T-GEMPAK1', 'Juara GEMPAK S1, menang akhir 3-0', 'Pencapaian'], ['g1', 'T-MEL24', 'Skuad MEL KL 2024', 'Pencapaian'], ['g2', 'T-SFC', 'Selangor Future Cup', 'Pencapaian'], ['g3', '', 'Bootcamp KAGE x KEMMAH', 'Aktiviti'], ['g1', 'T-MEL24', 'Keputusan akhir MEL KL', 'Keputusan'], ['g2', 'T-OEC', 'Podium OEC Cup S1', 'Pencapaian']]
        .forEach(function (g) { G.uploadMedia_({ jenis: 'Pertandingan', rujukan: g[1], tajuk: g[2], awam: 'Ya', kategori: g[3], full: IMG[g[0]], thumb: IMG[g[0]] }, sa); });
      G.uploadMedia_({ jenis: 'Pemain', rujukan: 'KG0001', full: IMG.p0, thumb: IMG.p0 }, sa);
      G.uploadMedia_({ jenis: 'Pemain', rujukan: 'KG0011', full: IMG.p1, thumb: IMG.p1 }, sa);
    }

    // Peperiksaan PPSA (markah rekaan)
    var yr = d(0).slice(0, 4);
    [['KG0001', { BM: 78, BI: 70, MT: 82, SN: 75, PI: 88 }], ['KG0002', { BM: 65, BI: 55, MT: 60, SN: 58, PI: 72 }],
      ['KG0007', { BM: 52, BI: 41, MT: 32, SN: 38, PI: 60 }], ['KG0009', { BM: 45, BI: 35, MT: 38, SN: 44, PI: 50 }]]
      .forEach(function (e) { G.upsert_('Peperiksaan', { EID: G.newId_('E'), StudentID: e[0], Tahun: yr, Jenis: 'PPSA', Markah: JSON.stringify(e[1]), Catatan: '', DikemasKini: G.now_() }); });
    // Permohonan ahli baru (rekaan)
    [['AIMAN HAKIMI BIN RAZALI', '2', '2 Ibnu Battutah', 'MLBB', 'AimanX', '99887711 (2011)', 'Roamer', 'Epic', '820', '54', 'Tigreal, Khufra'],
      ['IRFAN DANISH BIN YUSRI', '3', '3 Al-Farabi', 'PUBG', 'IrfnDns', '5188877766', 'Sniper', 'Platinum', '410', '48', 'Kar98k, M416']]
      .forEach(function (a, i) {
        G.upsert_('Permohonan', { AppID: 'AP-DEMO' + i, Tarikh: d(-i) + ' 20:10:00', NamaPenuh: a[0], Tingkatan: a[1], Kelas: a[2], Divisyen: a[3], IGN: a[4], GameID: a[5], Role: a[6], RankTertinggi: a[7], MatchPlayed: a[8], WinRate: a[9], HeroUtama: a[10], TelPelajar: '011-1111 22' + i, TelIbuBapa: '012-2222 33' + i, Email: '', Sebab: 'Minat bertanding dan nak belajar strategi pasukan.', Status: 'Baru' });
      });

    // Sesi latihan & kehadiran (rekaan)
    var mlbb = ['KG0001', 'KG0002', 'KG0003', 'KG0004', 'KG0005', 'KG0006', 'KG0007', 'KG0008', 'KG0009', 'KG0010'];
    [-21, -14, -7].forEach(function (off, i) {
      var id = 'SS-DEMO' + i;
      G.upsert_('Sesi', { SesiID: id, Tarikh: d(off), Divisyen: 'MLBB', Tajuk: 'Latihan mingguan Sabtu', Mula: '08:00', Tamat: '10:00', Rahsia: G.Utilities.getUuid(), XP: '5', Status: 'Ditutup', DibuatOleh: 'PENGURUS' });
      mlbb.forEach(function (sid, j) {
        var st = (j + i) % 5 === 0 ? 'Tidak Hadir' : ((j + i) % 4 === 0 ? 'Lewat' : 'Hadir');
        if (sid === 'KG0006' && i < 2) st = 'Tidak Hadir';
        G.upsert_('Kehadiran', { KID: G.newId_('K'), SesiID: id, StudentID: sid, Status: st, Masa: d(off) + ' 08:05:00', Cara: 'QR', Catatan: '' });
      });
    });
    G.upsert_('Sesi', { SesiID: 'SS-HARIINI', Tarikh: d(0), Divisyen: 'SEMUA', Tajuk: 'Latihan & taklimat kejohanan', Mula: '', Tamat: '', Rahsia: G.Utilities.getUuid(), XP: '5', Status: 'Dibuka', DibuatOleh: 'PENGURUS', Jenis: 'Latihan game' });
    // Mesyuarat & latihan fizikal (rekaan)
    G.upsert_('Sesi', { SesiID: 'SS-MESY1', Tarikh: d(-10), Divisyen: 'SEMUA', Tajuk: 'Mesyuarat agung KAGE', Mula: '14:00', Tamat: '15:00', Rahsia: G.Utilities.getUuid(), XP: '5', Status: 'Ditutup', DibuatOleh: 'SUPERADMIN', Jenis: 'Mesyuarat' });
    G.upsert_('Sesi', { SesiID: 'SS-FIZ1', Tarikh: d(-5), Divisyen: 'SEMUA', Tajuk: 'Latihan fizikal: larian & regangan', Mula: '07:30', Tamat: '08:30', Rahsia: G.Utilities.getUuid(), XP: '8', Status: 'Ditutup', DibuatOleh: 'PENGURUS', Jenis: 'Latihan fizikal' });
    ['KG0001', 'KG0002', 'KG0003', 'KG0005', 'KG0009', 'KG0011', 'KG0013', 'KG0015'].forEach(function (sid) {
      G.upsert_('Kehadiran', { KID: G.newId_('K'), SesiID: 'SS-MESY1', StudentID: sid, Status: 'Hadir', Masa: d(-10) + ' 14:02:00', Cara: 'QR', Catatan: '' });
    });
    ['KG0001', 'KG0004', 'KG0007', 'KG0012', 'KG0016'].forEach(function (sid) {
      G.upsert_('Kehadiran', { KID: G.newId_('K'), SesiID: 'SS-FIZ1', StudentID: sid, Status: 'Hadir', Masa: d(-5) + ' 07:31:00', Cara: 'Manual', Catatan: '' });
    });
    // Disiplin (rekaan): KG0007 melebihi had mencarut -> disekat
    for (var dc = 0; dc < 11; dc++) G.upsert_('Disiplin', { DID: 'DS-DEMO' + dc, StudentID: 'KG0007', Tarikh: d(-30 + dc * 2), Kategori: 'Mencarut', Catatan: dc === 0 ? 'Semasa scrim dalaman' : '', XP: '5', DirekodOleh: 'PENGURUS' });
    G.upsert_('Disiplin', { DID: 'DS-DEMO-A', StudentID: 'KG0003', Tarikh: d(-4), Kategori: 'Mencarut', Catatan: 'Ketika kalah ranked', XP: '5', DirekodOleh: 'PENGURUS' });

    // Scrim (rekaan)
    var heroes = { KG0001: 'Fanny', KG0002: 'Beatrix', KG0003: 'Khufra', KG0004: 'Valentina', KG0010: 'Yu Zhong', KG0005: 'Paquito', KG0006: 'Tigreal', KG0007: 'Ling', KG0008: 'Brody', KG0009: 'Kagura' };
    [[-20, 3, 1], [-13, 2, 3], [-6, 3, 2], [-2, 1, 0]].forEach(function (x, i) {
      var sa2 = { u: 'PENGURUS', role: 'admin' };
      var A = ['KG0001', 'KG0002', 'KG0003', 'KG0004', 'KG0010'], B = ['KG0005', 'KG0006', 'KG0007', 'KG0008', 'KG0009'];
      var players = A.map(function (id, j) { return { StudentID: id, Pihak: 'A', Hero: heroes[id], K: String(3 + ((i + j) * 3) % 9), D: String(1 + (i + j) % 4), A: String(4 + (j * 2 + i) % 8), MVP: x[1] > x[2] && j === (i % 5) ? 'Ya' : 'Tidak' }; })
        .concat(B.map(function (id, j) { return { StudentID: id, Pihak: 'B', Hero: heroes[id], K: String(2 + ((i + j) * 5) % 8), D: String(2 + (i + j) % 5), A: String(3 + (j + i) % 7), MVP: x[2] > x[1] && j === 1 ? 'Ya' : 'Tidak' }; }));
      G.saveScrim_({ data: { Tarikh: d(x[0]), Divisyen: 'MLBB', Jenis: 'Liga dalaman', TeamA: T['MLBB|ALPHA'], TeamB: T['MLBB|BETA'], SkorA: String(x[1]), SkorB: String(x[2]), Catatan: 'BO' + (x[1] + x[2] > 3 ? 5 : 3) }, players: players }, sa2);
    });

    G.saveScrim_({ data: { Tarikh: d(-3), Divisyen: 'PUBG', Jenis: 'Scrim luar', PasukanA: 'KAGE Squad PUBG', PasukanB: 'Lobi scrim daerah', Kedudukan: '1', JumlahPasukan: '22', Catatan: 'Erangel, zon akhir Pochinki' },
      players: [{ StudentID: 'KG0011', Pihak: 'A', Hero: 'M416', K: '4', D: '875', A: '2', MVP: 'Ya' }, { StudentID: 'KG0012', Pihak: 'A', Hero: 'Kar98k', K: '3', D: '640', A: '1' }, { StudentID: 'KG0013', Pihak: 'A', Hero: 'UMP45', K: '5', D: '910', A: '0' }, { StudentID: 'KG0014', Pihak: 'A', Hero: 'M762', K: '1', D: '320', A: '3' }] }, { u: 'PENGURUS', role: 'admin' });
    G.saveScrim_({ data: { Tarikh: d(-10), Divisyen: 'PUBG', Jenis: 'Scrim luar', PasukanA: 'KAGE Squad PUBG', PasukanB: 'Lobi scrim daerah', Kedudukan: '2', JumlahPasukan: '26' },
      players: [{ StudentID: 'KG0011', Pihak: 'A', Hero: 'M416', K: '2', D: '842', A: '1' }, { StudentID: 'KG0012', Pihak: 'A', Hero: 'Kar98k', K: '4', D: '875', A: '2', MVP: 'Ya' }, { StudentID: 'KG0013', Pihak: 'A', K: '3', D: '318', A: '2' }] }, { u: 'PENGURUS', role: 'admin' });

    // Kewangan (rekaan, ikut struktur portfolio)
    G.upsert_('Tetapan', { Kunci: 'YURAN_TAHUNAN', Nilai: '20' });
    var yr2 = d(0).slice(0, 4), sa3 = { u: 'SUPERADMIN', role: 'superadmin' };
    [[(Number(yr2) - 1) + '-12-31', 'Masuk', 'Peruntukan sekolah', 'Baki dibawa (GEMPAK & jualan baju)', '486'],
      [yr2 + '-01-15', 'Masuk', 'Peruntukan sekolah', 'Peruntukan kokurikulum', '300'],
      [yr2 + '-03-02', 'Masuk', 'Sumbangan / penaja', 'Sumbangan PIBG', '500'],
      [yr2 + '-08-31', 'Masuk', 'Hadiah pertandingan', 'Hadiah OEC Cup S1 (tempat ke-3)', '150'],
      [yr2 + '-04-10', 'Keluar', 'Jersi / pakaian', 'Jersi kelab 10 helai', '350'],
      [yr2 + '-08-20', 'Keluar', 'Yuran penyertaan', 'Yuran OEC Cup S1', '30'],
      [yr2 + '-08-31', 'Keluar', 'Pengangkutan', 'Grab ke venue OEC Cup', '45.50']]
      .forEach(function (t) { G.saveTx_({ data: { Tarikh: t[0], Jenis: t[1], Kategori: t[2], Perkara: t[3], Jumlah: t[4], Kaedah: 'Tunai' } }, sa3); });
    ['KG0001', 'KG0002', 'KG0003', 'KG0004', 'KG0011'].forEach(function (sid) {
      G.saveTx_({ data: { Tarikh: yr2 + '-02-01', Jenis: 'Masuk', Kategori: 'Yuran ahli', Perkara: 'Yuran ahli ' + yr2, Jumlah: '20', StudentID: sid, Kaedah: 'Tunai' } }, sa3);
    });
    G.upsert_('Permohonan', { AppID: 'AP-DEMO0', Email: 'aiman.contoh@contoh.edu.my' });

    // Laporan latihan, jadual mingguan & cadangan Skuad Utama (rekaan)
    var pg = { u: 'PENGURUS', role: 'admin', div: 'MLBB' };
    G.saveReport_({ data: { SesiID: 'SS-DEMO1', Fokus: 'Rotasi awal permainan dan kawalan turtle minit 2-4.', Menonjol: ['KG0001', 'KG0004'], Kelemahan: 'Komunikasi lambat bila team fight di lane bawah. Roamer kerap tinggal Gold Laner.', Tindakan: 'Drill 15 minit panggilan rotasi minggu depan. Roamer ikut Gold Laner sampai minit 3.' } }, pg);
    G.saveReport_({ data: { SesiID: 'SS-DEMO2', Fokus: 'Draft pick lawan komposisi tank berat.', Menonjol: ['KG0002'], Kelemahan: 'Ban phase tak dirancang awal.', Tindakan: 'Kapten sediakan senarai ban 3 hero sebelum scrim.' } }, pg);
    G.saveSchedule_({ data: { Hari: '6', Divisyen: 'MLBB', Tajuk: 'Latihan mingguan Sabtu', Jenis: 'Latihan game', Mula: '08:00', Tamat: '10:00', XP: '5' } }, pg);
    G.saveSchedule_({ data: { Hari: '3', Divisyen: 'SEMUA', Tajuk: 'Latihan fizikal Rabu', Jenis: 'Latihan fizikal', Mula: '16:30', Tamat: '17:30', XP: '8' } }, sa3);
    var uMl = G.rows_('Pasukan').filter(function (t) { return t.Divisyen === 'MLBB' && t.Jenis === 'Skuad Utama'; })[0];
    if (uMl && !uMl.Ahli) G.upsert_('Pasukan', { TeamID: uMl.TeamID, Ahli: 'KG0001,KG0002,KG0003,KG0004,KG0010' });
    G.proposeSquad_({ studentId: 'KG0005', tindakan: 'Masuk', justifikasi: 'Kehadiran penuh 3 minggu, KDA scrim naik dan boleh main EXP dan Jungler. Sesuai jadi simpanan.' }, pg);
    G.proposeSquad_({ studentId: 'KG0003', tindakan: 'Keluar', justifikasi: 'Rekod disiplin mencarut minggu ini dan kehadiran latihan menurun. Rehat dahulu dari Skuad Utama.' }, pg);
    // Kapten pertandingan & lineup (rekaan)
    ['KG0001', 'KG0010', 'KG0005', 'KG0009'].forEach(function (sid) { pen('T-MSSD', sid, 'Diluluskan'); });
    G.rows_('Penyertaan').forEach(function (r) { if (r.TournID === 'T-MSSD' && r.StudentID === 'KG0001') G.upsert_('Penyertaan', { PID: r.PID, Kapten: 'Ya' }); });
    G.saveLineup_({ data: { TournID: 'T-MSSD', Pasukan: 'KAGE A', Perlawanan: 'Kumpulan B game 1', Lawan: 'SMK Seri Bayu', Utama: 'KG0001,KG0004,KG0010,KG0005,KG0009', Keputusan: 'Menang', Tukar: '' } }, { u: 'KG0001', sid: 'KG0001', role: 'pelajar' });

    // Alumni lama untuk demo pembersihan PDPA
    G.upsert_('Pelajar', { StudentID: 'KG0099', NamaPenuh: 'ALUMNI CONTOH BIN LAMA', Divisyen: 'MLBB', IGN: 'OldBoy', Status: 'Alumni', TarikhAlumni: d(-420), Tingkatan: '5', ConsentIbuBapa: 'Ya' });

    G.KAGE_DEMO.markSeeded();
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
