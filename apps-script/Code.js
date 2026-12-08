/**
 * KAGE Portal — Backend (Google Apps Script, bound pada Google Sheet)
 * Kelab Alagom E-Sports, SMI Al-Amin Gombak
 *
 * Prinsip keselamatan (PDPA):
 *  - Sheet TIDAK di-"Publish to Web". Semua akses lalu doPost() ini sahaja.
 *  - Kata laluan: SHA-256 + salt per pengguna + pepper (Script Properties), diulang 300x.
 *  - Session token (UUID) dalam CacheService, tamat 6 jam, disemak SETIAP request.
 *  - Semakan peranan (pelajar / admin / superadmin) dibuat di server.
 *  - Data peribadi (IC, telefon, emel) hanya keluar untuk superadmin, dan direkod dalam Audit.
 *  - Semua input ditulis ke Sheet melalui clean_() (elak formula injection).
 */

var TZ = 'Asia/Kuala_Lumpur';
var SESSION_TTL = 6 * 60 * 60; // saat (had maksimum CacheService)
var HASH_ROUNDS = 300;
var DIVS = ['MLBB', 'PUBG', 'EFOOTBALL'];
var DIVS_ALL = ['SEMUA', 'MLBB', 'PUBG', 'EFOOTBALL'];

var SHEETS = {
  Pelajar: ['StudentID', 'NamaPenuh', 'Divisyen', 'IGN', 'GameID', 'Role', 'RankTertinggi', 'IC', 'Kelas',
    'TelPelajar', 'TelIbuBapa', 'Email', 'Status', 'ConsentIbuBapa', 'TarikhConsent', 'TarikhDaftar', 'Catatan', 'Tingkatan', 'TarikhAlumni', 'ProfilKunci', 'TarikhProfil'],
  Users: ['Username', 'Role', 'StudentID', 'NamaPaparan', 'Salt', 'Hash', 'MustChange', 'Aktif', 'LastLogin', 'Divisyen'],
  Pasukan: ['TeamID', 'Divisyen', 'NamaPasukan', 'Jenis', 'Ahli', 'Catatan', 'Kod', 'Kapten'],
  Pertandingan: ['TournID', 'Nama', 'Divisyen', 'Jenis', 'TarikhMula', 'TarikhTutup', 'Lokasi', 'Yuran', 'Hadiah',
    'Pautan', 'Status', 'Keterangan', 'Awam', 'SlotMaks', 'Keputusan', 'Pencapaian', 'MinXP', 'PaparPemain'],
  Penyertaan: ['PID', 'TournID', 'StudentID', 'Pasukan', 'Status', 'Kedudukan', 'Skor', 'Catatan', 'TarikhMohon', 'Kebenaran', 'TarikhKebenaran', 'Kapten'],
  Lineup: ['LUID', 'TournID', 'Pasukan', 'Perlawanan', 'Lawan', 'Utama', 'Simpanan', 'Tukar', 'Keputusan', 'Catatan', 'Oleh', 'DikemasKini'],
  Latihan: ['LatihanID', 'Divisyen', 'Minggu', 'Tajuk', 'Arahan', 'TarikhAkhir', 'XP'],
  Hantaran: ['HID', 'LatihanID', 'StudentID', 'FileID', 'Catatan', 'Status', 'TarikhHantar', 'DisemakOleh', 'KomenJurulatih'],
  Sekatan: ['SID', 'StudentID', 'Kategori', 'Sebab', 'TarikhMula', 'TarikhTamat', 'Aktif', 'DitetapkanOleh'],
  Organisasi: ['OID', 'Jawatan', 'Nama', 'Divisyen', 'Susunan'],
  Akademik: ['AKID', 'Penggal', 'Tajuk', 'Nilai', 'Jumlah', 'Catatan', 'Susunan'],
  Media: ['MediaID', 'Jenis', 'RujukanID', 'Tajuk', 'FileID', 'Awam', 'DimuatNaikOleh', 'Tarikh', 'Kategori'],
  Peperiksaan: ['EID', 'StudentID', 'Tahun', 'Jenis', 'Markah', 'Catatan', 'DikemasKini'],
  Tetapan: ['Kunci', 'Nilai'],
  Sesi: ['SesiID', 'Tarikh', 'Divisyen', 'Tajuk', 'Mula', 'Tamat', 'Rahsia', 'XP', 'Status', 'DibuatOleh', 'Susunan', 'Jenis', 'JadualID'],
  Disiplin: ['DID', 'StudentID', 'Tarikh', 'Kategori', 'Catatan', 'XP', 'DirekodOleh'],
  MaklumBalas: ['FID', 'Tarikh', 'StudentID', 'Jenis', 'Tajuk', 'Mesej', 'Status', 'Balasan', 'DibalasOleh', 'TarikhBalas'],
  LaporanSesi: ['LID', 'SesiID', 'Divisyen', 'Tarikh', 'Fokus', 'Menonjol', 'Kelemahan', 'Tindakan', 'Catatan', 'DitulisOleh', 'DikemasKini', 'MVP'],
  CadanganSkuad: ['CID', 'Tarikh', 'Divisyen', 'StudentID', 'Tindakan', 'Justifikasi', 'Status', 'DicadangOleh', 'DiputusOleh', 'TarikhKeputusan', 'KomenGuru'],
  Jadual: ['JID', 'Hari', 'Divisyen', 'Tajuk', 'Jenis', 'Mula', 'Tamat', 'XP', 'Aktif', 'Langkau', 'DibuatOleh'],
  Kehadiran: ['KID', 'SesiID', 'StudentID', 'Status', 'Masa', 'Cara', 'Catatan'],
  Scrim: ['ScrimID', 'Tarikh', 'Divisyen', 'Jenis', 'PasukanA', 'PasukanB', 'SkorA', 'SkorB', 'Catatan', 'DirekodOleh', 'Kedudukan', 'JumlahPasukan', 'TeamA', 'TeamB'],
  ScrimStat: ['SSID', 'ScrimID', 'StudentID', 'Pihak', 'Hero', 'K', 'D', 'A', 'MVP'],
  Permohonan: ['AppID', 'Tarikh', 'NamaPenuh', 'Tingkatan', 'Kelas', 'Divisyen', 'IGN', 'GameID', 'Role', 'RankTertinggi',
    'MatchPlayed', 'WinRate', 'HeroUtama', 'TelPelajar', 'TelIbuBapa', 'Email', 'Sebab', 'FileSS', 'Status', 'Catatan', 'StudentID', 'EmelDihantar'],
  Kewangan: ['TxID', 'Tarikh', 'Jenis', 'Kategori', 'Perkara', 'Jumlah', 'Kaedah', 'Rujukan', 'StudentID', 'TournID', 'Catatan', 'DirekodOleh', 'DirekodPada'],
  MediaThumb: ['MediaID', 'Data'],
  Audit: ['Masa', 'Pengguna', 'Tindakan', 'Butiran']
};

// Mata XP ikut kedudukan pertandingan (ditambah atas 20 XP penyertaan)
var PLACEMENT_XP = { 'Juara': 100, 'Naib Johan': 75, 'Tempat Ketiga': 60, 'Tempat Keempat': 45, 'Top 8': 30 };
var PARTICIPATION_XP = 20;
var LEVELS = [
  { n: 'Rookie', min: 0 }, { n: 'Elite', min: 150 }, { n: 'Pro', min: 400 },
  { n: 'Legend', min: 800 }, { n: 'Kage', min: 1500 }
];

/* ============================== ENTRY POINTS ============================== */

function doGet() {
  return json_({ ok: true, app: 'KAGE API', time: now_() });
}

function doPost(e) {
  var out;
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    out = { ok: true, data: apiHandle(body) };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

var PUB = null, STU = ['pelajar'], ADM = ['admin', 'superadmin'], SUP = ['superadmin'],
  ANY = ['pelajar', 'admin', 'superadmin'];

var ACTIONS = {
  PUBLIC_INFO: { roles: PUB, fn: publicInfo_ },
  PUBLIC_GALLERY: { roles: PUB, fn: publicGallery_ },
  PUBLIC_TOURNAMENT: { roles: PUB, fn: publicTournament_ },
  PUBLIC_MEDIA_FULL: { roles: PUB, fn: function (b) { return mediaFull_(b, null); } },
  MEDIA_THUMBS: { roles: ANY, fn: mediaThumbs_ },
  MEDIA_FULL: { roles: ANY, fn: mediaFull_ },
  PUBLIC_THUMBS: { roles: PUB, fn: publicThumbs_ },
  SUBMIT_APPLICATION: { roles: PUB, fn: submitApplication_, write: true },
  APPLICATIONS: { roles: SUP, fn: listApplications_ },
  SET_APPLICATION: { roles: SUP, fn: setApplication_, write: true },
  ACCEPT_APPLICATION: { roles: SUP, fn: acceptApplication_, write: true },
  DELETE_APPLICATION: { roles: SUP, fn: deleteApplication_, write: true },
  APPLICATION_SS: { roles: SUP, fn: applicationSS_ },
  EXAMS: { roles: SUP, fn: listExams_ },
  SAVE_EXAMS: { roles: SUP, fn: saveExams_, write: true },
  SAVE_SETTINGS: { roles: SUP, fn: saveSettings_, write: true },
  PROMOTE_STUDENTS: { roles: SUP, fn: promoteStudents_, write: true },
  UPLOAD_MEDIA: { roles: ADM, fn: uploadMedia_, write: true },
  UPDATE_MEDIA: { roles: ADM, fn: updateMedia_, write: true },
  DELETE_MEDIA: { roles: ADM, fn: deleteMedia_, write: true },
  LOGIN: { roles: PUB, fn: login_, write: true },
  LOGOUT: { roles: ANY, fn: logout_ },
  CHANGE_PASSWORD: { roles: ANY, fn: changePassword_, write: true },
  // Pelajar
  DASHBOARD: { roles: STU, fn: dashboard_ },
  JOIN_TOURNAMENT: { roles: STU, fn: joinTournament_, write: true },
  CANCEL_JOIN: { roles: STU, fn: cancelJoin_, write: true },
  SUBMIT_SS: { roles: STU, fn: submitSS_, write: true },
  CHECK_IN: { roles: STU, fn: checkIn_, write: true },
  UPDATE_MY_IGN: { roles: STU, fn: updateMyIGN_, write: true },
  UPDATE_MY_RANK: { roles: STU, fn: updateMyRank_, write: true },
  CAPTAIN_ADD: { roles: STU, fn: captainAdd_, write: true },
  CAPTAIN_REMOVE: { roles: STU, fn: captainRemove_, write: true },
  TEAMS_SETUP: { roles: ADM, fn: teamsSetup_, write: true },
  TEAM_SET_CAPTAIN: { roles: ADM, fn: teamSetCaptain_, write: true },
  TEAMS_OVERVIEW: { roles: ADM, fn: teamsOverview_ },
  GET_SETTINGS: { roles: SUP, fn: function () { return settings_(); } },
  FINANCE: { roles: SUP, fn: listFinance_ },
  SAVE_TX: { roles: SUP, fn: saveTx_, write: true },
  DELETE_TX: { roles: SUP, fn: deleteTx_, write: true },
  CERTS: { roles: ADM, fn: certsForTournament_ },
  PUBLIC_VERIFY: { roles: PUB, fn: verifyCert_ },
  SESSIONS: { roles: ADM, fn: listSessions_ },
  SAVE_SESSION: { roles: ADM, fn: saveSession_, write: true },
  DELETE_SESSION: { roles: ADM, fn: deleteSession_, write: true },
  SESSION_CODE: { roles: ADM, fn: sessionCode_ },
  SESSION_ROSTER: { roles: ADM, fn: sessionRoster_ },
  SESSION_TEAMS: { roles: ADM, fn: sessionTeams_, write: true },
  SET_ATTENDANCE: { roles: ADM, fn: setAttendance_, write: true },
  SCRIMS: { roles: ADM, fn: listScrims_ },
  SAVE_SCRIM: { roles: ADM, fn: saveScrim_, write: true },
  DISIPLIN: { roles: ADM, fn: listDisiplin_ },
  SAVE_DISIPLIN: { roles: ADM, fn: saveDisiplin_, write: true },
  SEND_FEEDBACK: { roles: STU, fn: sendFeedback_, write: true },
  MY_FEEDBACK: { roles: STU, fn: myFeedback_ },
  FEEDBACK: { roles: ADM, fn: listFeedback_ },
  REPLY_FEEDBACK: { roles: ADM, fn: replyFeedback_, write: true },
  DELETE_FEEDBACK: { roles: ADM, fn: deleteFeedback_, write: true },
  DELETE_DISIPLIN: { roles: ADM, fn: deleteDisiplin_, write: true },
  DELETE_SCRIM: { roles: ADM, fn: deleteScrim_, write: true },
  PDPA_STATUS: { roles: SUP, fn: pdpaStatus_ },
  PURGE_NOW: { roles: SUP, fn: function (b, s) { return purge_(s.u, false); }, write: true },
  // Admin / pengurus
  ADMIN_DATA: { roles: ADM, fn: adminData_ },
  SAVE_ENTITY: { roles: ADM, fn: saveEntity_, write: true },
  DELETE_ENTITY: { roles: ADM, fn: deleteEntity_, write: true },
  SET_PENYERTAAN: { roles: ADM, fn: setPenyertaan_, write: true },
  ADD_PENYERTAAN: { roles: ADM, fn: addPenyertaan_, write: true },
  REVIEW_SS: { roles: ADM, fn: reviewSS_, write: true },
  // Superadmin sahaja (data peribadi)
  STUDENTS_FULL: { roles: SUP, fn: studentsFull_ },
  SAVE_STUDENT: { roles: SUP, fn: saveStudent_, write: true },
  IMPORT_STUDENTS: { roles: SUP, fn: importStudents_, write: true },
  SS_VIEW: { roles: ADM, fn: viewSS_ },
  DELETE_STUDENT: { roles: SUP, fn: deleteStudent_, write: true },
  RESET_PASSWORD: { roles: SUP, fn: resetPassword_, write: true },
  EXPORT_TOURNAMENT: { roles: SUP, fn: exportTournament_ },
  USERS: { roles: SUP, fn: listUsers_ },
  SAVE_USER: { roles: SUP, fn: saveUser_, write: true },
  AUDIT: { roles: SUP, fn: auditLog_ },
  // Pengurus: laporan latihan, cadangan Skuad Utama, jadual mingguan
  REPORTS: { roles: ADM, fn: listReports_ },
  SAVE_REPORT: { roles: ADM, fn: saveReport_, write: true },
  SQUAD_PROPOSALS: { roles: ADM, fn: listProposals_ },
  PROPOSE_SQUAD: { roles: ADM, fn: proposeSquad_, write: true },
  CANCEL_PROPOSAL: { roles: ADM, fn: cancelProposal_, write: true },
  DECIDE_SQUAD: { roles: SUP, fn: decideSquad_, write: true },
  SCHEDULE: { roles: ADM, fn: listSchedule_ },
  SAVE_SCHEDULE: { roles: ADM, fn: saveSchedule_, write: true },
  DELETE_SCHEDULE: { roles: ADM, fn: deleteSchedule_, write: true },
  // Kapten pasukan pertandingan: lineup & pertukaran pemain setiap perlawanan
  SAVE_LINEUP: { roles: STU, fn: saveLineup_, write: true },
  DELETE_LINEUP: { roles: STU, fn: deleteLineup_, write: true },
  LINEUPS: { roles: ADM, fn: listLineups_ },
  // Profil peribadi: pelajar isi sendiri sekali, kemudian dikunci; superadmin buka semula
  MY_PROFILE: { roles: STU, fn: myProfile_ },
  SAVE_MY_PROFILE: { roles: STU, fn: saveMyProfile_, write: true },
  SET_PROFILE_LOCK: { roles: SUP, fn: setProfileLock_, write: true }
};

function apiHandle(body) {
  body = body || {};
  _settingsCache = null; _mem = {}; _ver = null; _tv = null; _carut = null; _pelDiv = null;
  var def = ACTIONS[body.action];
  if (!def) throw new Error('Tindakan tidak sah');
  var session = null;
  if (def.roles) session = requireAuth_(body.token, def.roles, body.action);
  var lock = null;
  if (def.write) { lock = LockService.getScriptLock(); lock.waitLock(20000); }
  var t0 = Date.now();
  try {
    return def.fn(body, session);
  } finally {
    if (lock) lock.releaseLock();
    try { console.log(body.action + ' ' + (Date.now() - t0) + 'ms'); } catch (e) { /* abaikan */ }
  }
}

/* ============================== SETUP (menu Sheet) ============================== */

/** Edit manual dalam Sheet: buang cache supaya portal nampak perubahan serta-merta. */
function onEdit(e) { try { bumpCache_(); } catch (x) { /* abaikan */ } }

function onOpen() {
  SpreadsheetApp.getUi().createMenu('KAGE')
    .addItem('1. Setup / baiki struktur Sheet', 'setupSheets')
    .addItem('2. Cipta akaun superadmin', 'createSuperadminPrompt')
    .addItem('Reset kata laluan pengguna', 'resetPasswordPrompt')
    .addSeparator()
    .addItem('Import sejarah pertandingan (portfolio 2024-2025)', 'importPortfolioHistory')
    .addSeparator()
    .addItem('Aktifkan pembersihan data automatik (harian)', 'installPurgeTrigger')
    .addItem('Segarkan cache portal (lepas padam/susun baris manual)', 'refreshCacheMenu')
    .addItem('Aktifkan pemanasan cache (portal lebih laju)', 'installWarmTrigger')
    .addToUi();
}

function refreshCacheMenu() {
  bumpCache_();
  try { SpreadsheetApp.getUi().alert('Cache portal dikosongkan. Portal akan baca data terkini.'); } catch (e) { /* tiada UI */ }
}

function setupSheets() {
  Object.keys(SHEETS).forEach(function (n) { sh_(n); });
  bumpCache_();
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('PEPPER')) p.setProperty('PEPPER', Utilities.getUuid() + Utilities.getUuid());
  try { SpreadsheetApp.getUi().alert('Struktur Sheet KAGE sedia. Seterusnya: cipta akaun superadmin.'); } catch (e) { /* tiada UI */ }
}

function createSuperadminPrompt() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Cipta superadmin', 'Masukkan username (cth: WANTAUFIQ):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var res = createUser_({ Username: r.getResponseText(), Role: 'superadmin', NamaPaparan: r.getResponseText() }, 'SETUP');
  ui.alert('Akaun dicipta.\n\nUsername: ' + res.username + '\nKata laluan sementara: ' + res.tempPassword +
    '\n\nAnda akan diminta tukar kata laluan semasa log masuk pertama.');
}

/** Sejarah pertandingan dari portfolio KAGE. [nama, divisyen, jenis, tarikh, keputusan, pencapaian] */
var PORTFOLIO_HISTORY = [
  ['Shark Online', 'MLBB', 'Terbuka', '2024-06-07', '65/84', ''],
  ['Mikasa MLBB', 'MLBB', 'Terbuka', '2024-06-14', '9/16', ''],
  ['PSAS League', 'MLBB', 'Terbuka', '2024-06-20', '9/48', ''],
  ['Kucing Mini Tournament', 'MLBB', 'Terbuka', '2024-06-27', '33/64', ''],
  ['SIY Mini Tournament', 'MLBB', 'Terbuka', '2024-06-28', '5/32', ''],
  ['Malaysia E-Sports League (MEL) KL', 'MLBB', 'Rasmi', '2024-08-10', '4/32', 'Tempat Keempat'],
  ['MLBB Academy League Malaysia (MAL MY)', 'MLBB', 'Rasmi', '2024-08-12', '6/96', 'Top 8'],
  ['MDEC Junior Cup', 'MLBB', 'Rasmi', '2024-08-26', '13-20/60', ''],
  ['Meow Community', 'MLBB', 'Terbuka', '2024-08-28', '9/13', ''],
  ['Conquerors Cup 2024', 'MLBB', 'Terbuka', '2024-10-02', '3/7', ''],
  ['GAME MLBB Piala KAGE (GEMPAK S1)', 'MLBB', 'Anjuran KAGE', '2024-11-13', '1/21', 'Juara'],
  ['MWL S3', 'MLBB', 'Terbuka', '2025-01-31', '9-12/32', ''],
  ['MLBB Ukhuwah (Masjid Usamah)', 'MLBB', 'Terbuka', '2025-02-09', '4/8', 'Tempat Keempat'],
  ['KEP x OHNO', 'MLBB', 'Terbuka', '2025-02-16', '7-8/40', ''],
  ['Bootcamp KAGE x KEMMAH', 'MLBB', 'Anjuran KAGE', '2025-05-30', 'Bootcamp', ''],
  ['GAME MLBB Piala KAGE (GEMPAK S2)', 'MLBB', 'Anjuran KAGE', '2025-08-10', 'Penganjur', ''],
  ['OEC Cup S1', 'MLBB', 'Terbuka', '2025-08-31', '3', 'Tempat Ketiga'],
  ['Selangor Future Cup (MSN Selangor x SRG)', 'MLBB', 'Rasmi', '2025-12-20', '4/16', 'Tempat Keempat']
];

function importPortfolioHistory() {
  var ada = {};
  rows_('Pertandingan').forEach(function (r) { ada[r.Nama.toLowerCase()] = 1; });
  var n = 0;
  PORTFOLIO_HISTORY.forEach(function (h) {
    if (ada[h[0].toLowerCase()]) return;
    upsert_('Pertandingan', {
      TournID: newId_('T'), Nama: h[0], Divisyen: h[1], Jenis: h[2], TarikhMula: h[3], Keputusan: h[4], Pencapaian: h[5],
      Status: 'Selesai', Awam: 'Ya'
    });
    n++;
  });
  var ak = 0;
  if (!rows_('Akademik').length) {
    [['Penggal I', 'Lulus semua subjek', '12', '22', ''], ['Penggal I', 'Lulus semua subjek teras', '15', '22', 'BM, BI, Matematik, Sains, PI'],
      ['Penggal I', 'Pelajar 6A ke atas', '10', '', ''], ['Penggal I', 'Digugurkan dari pertandingan (akademik)', '2', '', ''],
      ['Penggal I', 'Prestasi terbaik #1 (T4)', '4', '117', 'Kedudukan dalam tingkatan'],
      ['Penggal I', 'Prestasi terbaik #2 (T4)', '8', '117', 'Kedudukan dalam tingkatan'],
      ['Penggal I', 'Prestasi terbaik #3 (T3)', '14', '134', 'Kedudukan dalam tingkatan. Isi nama dalam portal (data sulit, jangan letak dalam kod)']
    ].forEach(function (r, i) {
      upsert_('Akademik', { AKID: newId_('A'), Penggal: r[0], Tajuk: r[1], Nilai: r[2], Jumlah: r[3], Catatan: r[4], Susunan: String(i + 1) });
      ak++;
    });
  }
  try { SpreadsheetApp.getUi().alert(n + ' pertandingan diimport' + (ak ? ' dan ' + ak + ' rekod akademik Penggal I' : '') + '. Yang sudah wujud dilangkau.'); } catch (e) { /* tiada UI */ }
  return n;
}

function resetPasswordPrompt() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Reset kata laluan', 'Username / ID pelajar:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var res = resetPassword_({ username: r.getResponseText() }, { u: 'SHEET-OWNER' });
  ui.alert('Kata laluan sementara baharu: ' + res.tempPassword);
}

/* ============================== DATA HELPERS ============================== */

function sh_(name) {
  var ss = SpreadsheetApp.getActive();
  var s = ss.getSheetByName(name);
  var cols = SHEETS[name];
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange(1, 1, s.getMaxRows(), cols.length + 4).setNumberFormat('@'); // semua teks (kekal 0 di depan no. tel)
    s.getRange(1, 1, 1, cols.length).setValues([cols]);
    s.setFrozenRows(1);
  } else {
    // Migrasi: tambah lajur baharu yang belum wujud
    var head = s.getRange(1, 1, 1, Math.max(1, s.getLastColumn())).getValues()[0].map(String);
    cols.forEach(function (c) {
      if (head.indexOf(c) < 0) { head.push(c); s.getRange(1, head.length, 1, 1).setValues([[c]]); }
    });
  }
  return s;
}

/* ---------- Cache data Sheet ----------
 * 1) Memo dalam satu request: setiap tab Sheet dibaca sekali sahaja.
 * 2) CacheService antara request: data tab disimpan (pelayan Google, persendirian) dengan
 *    nombor versi global. Sebarang tulisan (upsert/padam/import/edit manual dalam Sheet)
 *    menukar versi, jadi data lama tidak digunakan lagi.
 * Tulisan sentiasa baca terus dari Sheet (fresh) supaya nombor baris tepat. */
var NO_CACHE = { Users: 1, Audit: 1, MediaThumb: 1 };
// Setiap tab ada nombor versi sendiri: tulisan pada satu tab (cth Pelajar) hanya membatalkan cache
// tab itu, bukan semua tab. Ini elak setiap tulisan memaksa dashboard seterusnya membaca ~20 tab semula.
// Versi global (data_ver) masih ditukar untuk edit manual dalam Sheet / menu Segarkan cache.
var CACHE_TTL = 6 * 60 * 60, CHUNK = 30000;
var _mem = {}, _ss = null, _ver = null, _tv = null;
function ss_() { return _ss || (_ss = SpreadsheetApp.getActive()); }
function tableVers_() {
  if (_tv) return _tv;
  var c = CacheService.getScriptCache(), names = Object.keys(SHEETS);
  var got = c.getAll(['data_ver'].concat(names.map(function (n) { return 'tv_' + n; })));
  _tv = { _g: got.data_ver };
  if (!_tv._g) { _tv._g = String(Date.now()); c.put('data_ver', _tv._g, CACHE_TTL); }
  names.forEach(function (n) { _tv[n] = got['tv_' + n] || '0'; });
  return _tv;
}
function cacheVer_(name) { var v = tableVers_(); return v._g + '.' + (v[name] || '0'); }
/** Panggil selepas data berubah. name = tab yang berubah; tanpa name = semua tab. */
function bumpCache_(name) {
  _carut = null;
  var v = String(Date.now()) + Math.floor(Math.random() * 1000);
  try {
    if (name) {
      delete _mem[name];
      if (name === 'Pelajar') _pelDiv = null;
      CacheService.getScriptCache().put('tv_' + name, v, CACHE_TTL);
      if (_tv) _tv[name] = v;
    } else {
      _mem = {}; _tv = null;
      CacheService.getScriptCache().put('data_ver', v, CACHE_TTL);
    }
  } catch (e) { /* abaikan */ }
}
function cacheGet_(name) {
  try {
    var c = CacheService.getScriptCache(), base = 'tb_' + cacheVer_(name) + '_' + name;
    var n = Number(c.get(base));
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(base + '_' + i);
    var got = c.getAll(keys), str = '';
    for (var j = 0; j < n; j++) { if (got[keys[j]] === undefined) return null; str += got[keys[j]]; }
    return str;
  } catch (e) { return null; }
}
function cachePut_(name, str) {
  try {
    var base = 'tb_' + cacheVer_(name) + '_' + name, o = {}, n = Math.max(1, Math.ceil(str.length / CHUNK));
    for (var i = 0; i < n; i++) o[base + '_' + i] = str.slice(i * CHUNK, (i + 1) * CHUNK);
    var c = CacheService.getScriptCache();
    c.putAll(o, CACHE_TTL);
    c.put(base, String(n), CACHE_TTL);
  } catch (e) { /* cache penuh/terlalu besar: abaikan, baca terus dari Sheet */ }
}

function readTable_(name) {
  var s = ss_().getSheetByName(name) || sh_(name);
  var v = s.getDataRange().getValues();
  var head = v[0].map(String);
  if (SHEETS[name].some(function (c) { return head.indexOf(c) < 0; })) { s = sh_(name); v = s.getDataRange().getValues(); head = v[0].map(String); }
  var key = SHEETS[name][0];
  var rows = [];
  for (var i = 1; i < v.length; i++) {
    var o = { _row: i + 1 };
    for (var j = 0; j < head.length; j++) {
      var x = v[i][j];
      o[head[j]] = (x === null || x === undefined) ? '' :
        (Object.prototype.toString.call(x) === '[object Date]' ? dateCell_(x) : String(x));
    }
    if (o[key] !== '') rows.push(o);
  }
  return { s: s, head: head, rows: rows };
}

/** fresh = true: baca terus dari Sheet (untuk tulisan). Selainnya guna memo/cache.
 *  Setiap panggilan pulangkan objek baris baharu (selamat diubah oleh pemanggil). */
function table_(name, fresh) {
  if (fresh) { var t = readTable_(name); delete _mem[name]; return t; }
  var str = _mem[name];
  if (str === undefined && !NO_CACHE[name]) str = cacheGet_(name);
  if (str === undefined || str === null) {
    var t2 = readTable_(name);
    str = JSON.stringify({ h: t2.head, r: t2.rows });
    if (!NO_CACHE[name]) cachePut_(name, str);
  }
  _mem[name] = str;
  var o = JSON.parse(str);
  return { head: o.h, rows: o.r };
}

function rows_(name) { return table_(name).rows; }

var LONG_CELL = { MediaThumb: 49000, Sesi: 30000 };
function clean_(v, max) {
  var s = String(v === null || v === undefined ? '' : v).trim().slice(0, max || 2000);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // neutralkan formula
  else if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) s = "'" + s; // simpan masa sebagai teks, bukan nilai masa Sheets
  return s;
}

function upsert_(name, obj) {
  var t = table_(name, true);
  var key = SHEETS[name][0];
  var row = null;
  for (var i = 0; i < t.rows.length; i++) if (t.rows[i][key] === String(obj[key])) { row = t.rows[i]; break; }
  var vals = t.head.map(function (h) {
    return clean_(Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : (row ? row[h] : ''), LONG_CELL[name] || 2000);
  });
  if (row) t.s.getRange(row._row, 1, 1, vals.length).setValues([vals]);
  else t.s.appendRow(vals);
  if (!NO_CACHE[name]) bumpCache_(name); else delete _mem[name];
}

function deleteWhere_(name, pred) {
  var t = table_(name, true);
  var n = 0;
  for (var i = t.rows.length - 1; i >= 0; i--) {
    if (pred(t.rows[i])) { t.s.deleteRow(t.rows[i]._row); n++; }
  }
  if (n) { if (!NO_CACHE[name]) bumpCache_(name); else delete _mem[name]; }
  return n;
}

function strip_(o) { var c = {}; for (var k in o) if (k !== '_row') c[k] = o[k]; return c; }
function pick_(o, keys) { var c = {}; keys.forEach(function (k) { c[k] = o[k] === undefined ? '' : o[k]; }); return c; }
function fmt_(d, f) { return Utilities.formatDate(d, TZ, f); }
/** Sheets tukar "19:00" jadi nilai masa (tarikh 1899-12-30). Pulangkan HH:mm untuk sel masa sahaja. */
var _ssTz = null;
function dateCell_(x) {
  if (x.getFullYear() < 1901) {
    if (!_ssTz) { try { _ssTz = ss_().getSpreadsheetTimeZone() || TZ; } catch (e) { _ssTz = TZ; } }
    // zon waktu tahun 1899 ada offset bersaat (LMT); bundarkan ke minit terdekat
    var t = Utilities.formatDate(x, _ssTz, 'HH:mm:ss').split(':'), m = Number(t[0]) * 60 + Number(t[1]) + (Number(t[2]) >= 30 ? 1 : 0);
    return ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2);
  }
  return fmt_(x, 'yyyy-MM-dd');
}
function today_() { return fmt_(new Date(), 'yyyy-MM-dd'); }
function now_() { return fmt_(new Date(), 'yyyy-MM-dd HH:mm:ss'); }
function newId_(prefix) { return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase(); }
function audit_(user, action, detail) {
  (ss_().getSheetByName('Audit') || sh_('Audit')).appendRow([now_(), clean_(user), clean_(action), clean_(detail)]);
}
function req_(v, label) { if (v === undefined || v === null || String(v).trim() === '') throw new Error(label + ' wajib diisi'); return String(v).trim(); }
function oneOf_(v, list, label) { if (list.indexOf(v) < 0) throw new Error(label + ' tidak sah'); return v; }

/* ============================== AUTH ============================== */

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function hash_(password, salt) {
  var pepper = PropertiesService.getScriptProperties().getProperty('PEPPER') || '';
  var h = password + '|' + salt + '|' + pepper;
  for (var i = 0; i < HASH_ROUNDS; i++) {
    h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  }
  return h;
}

function tempPassword_() {
  var chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  var raw = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var out = '';
  for (var i = 0; i < 10; i++) out += chars[parseInt(raw.substr(i * 2, 2), 16) % chars.length];
  return out;
}

var WEAK_PASSWORDS = ['kage1234', 'password1', 'abcd1234', 'qwerty123', 'kage12345', 'alagom123', 'abc12345', '12345678a', 'mlbb1234', 'pubg1234'];
function checkPasswordStrength_(p) {
  if (p.length < 8) throw new Error('Kata laluan minimum 8 aksara');
  if (WEAK_PASSWORDS.indexOf(p.toLowerCase()) >= 0) throw new Error('Kata laluan terlalu mudah diteka');
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) throw new Error('Kata laluan mesti ada huruf dan nombor');
}

function rateLimit_(id) {
  var c = CacheService.getScriptCache();
  var key = 'login_' + id;
  var n = Number(c.get(key) || 0);
  if (n >= 8) throw new Error('Terlalu banyak percubaan. Cuba lagi selepas 5 minit.');
  c.put(key, String(n + 1), 300);
}

function login_(b) {
  var u = String(b.username || '').trim().toUpperCase();
  var p = String(b.password || '');
  if (!u || !p) throw new Error('Isi ID dan kata laluan');
  var cache = CacheService.getScriptCache();
  if (Number(cache.get('loginfail_all') || 0) >= 300) throw new Error('Terlalu banyak cubaan log masuk gagal dalam sistem. Cuba lagi dalam 10 minit.');
  rateLimit_(u);
  var user = rows_('Users').filter(function (r) { return r.Username.toUpperCase() === u; })[0];
  if (!user || user.Aktif !== 'Ya' || hash_(p, user.Salt) !== user.Hash) {
    cache.put('loginfail_all', String(Number(cache.get('loginfail_all') || 0) + 1), 600);
    throw new Error('ID atau kata laluan salah');
  }
  CacheService.getScriptCache().remove('login_' + u);
  upsert_('Users', { Username: user.Username, LastLogin: now_() });
  var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  var sess = { u: user.Username, role: user.Role, sid: user.StudentID, name: user.NamaPaparan, mc: user.MustChange === 'Ya', div: user.Role === 'admin' && DIVS.indexOf(user.Divisyen) >= 0 ? user.Divisyen : '' };
  CacheService.getScriptCache().put('sess_' + token, JSON.stringify(sess), SESSION_TTL);
  trackSession_(user.Username, token);
  audit_(user.Username, 'LOGIN', user.Role);
  return { token: token, role: user.Role, name: user.NamaPaparan, mustChange: user.MustChange === 'Ya' };
}

function requireAuth_(token, roles, action) {
  if (!token || !/^[A-Za-z0-9-]{40,80}$/.test(String(token))) throw new Error('Unauthorized: sila log masuk');
  var raw = CacheService.getScriptCache().get('sess_' + token);
  if (!raw) throw new Error('Unauthorized: sesi tamat, sila log masuk semula');
  var s = JSON.parse(raw);
  // Kata laluan sementara: wajib tukar dahulu sebelum guna fungsi lain (dikuatkuasa di server)
  if (s.mc && action !== 'CHANGE_PASSWORD' && action !== 'LOGOUT') throw new Error('Forbidden: sila tukar kata laluan sementara dahulu');
  if (roles && roles.indexOf(s.role) < 0) throw new Error('Forbidden: anda tiada akses');
  s.token = token;
  return s;
}

/* ============================== SKOP DIVISYEN PENGURUS ==============================
 * Akaun admin (pengurus) boleh diikat pada satu divisyen (Users.Divisyen). Kosong = semua divisyen.
 * Superadmin tidak pernah diskop. Semakan dibuat di server untuk setiap baca dan tulis. */
function scope_(s) { return s && s.role === 'admin' && s.div ? s.div : ''; }
/** Baca: rekod divisyen sendiri atau SEMUA */
function inDiv_(s, div) { var sc = scope_(s); return !sc || div === sc || div === 'SEMUA'; }
/** Tulis: mesti tepat divisyen sendiri */
function needDiv_(s, div) {
  var sc = scope_(s);
  if (sc && div !== sc) throw new Error('Forbidden: anda pengurus divisyen ' + sc + ' sahaja');
}
var _pelDiv = null;
function pelDiv_(sid) {
  if (!_pelDiv) { _pelDiv = {}; rows_('Pelajar').forEach(function (p) { _pelDiv[p.StudentID] = p.Divisyen; }); }
  return _pelDiv[sid];
}
function stuIn_(s, sid) { var sc = scope_(s); return !sc || pelDiv_(sid) === sc; }
function needStu_(s, sid) { if (!stuIn_(s, sid)) throw new Error('Forbidden: pelajar ini bukan dalam divisyen ' + scope_(s)); }

/** Indeks token setiap pengguna supaya sesi boleh dibatalkan (nyahaktif, reset, tukar peranan, padam). */
function trackSession_(username, token) {
  var c = CacheService.getScriptCache(), k = 'utok_' + username;
  var list = [];
  try { list = JSON.parse(c.get(k) || '[]'); } catch (e) { list = []; }
  list.push(token);
  c.put(k, JSON.stringify(list.slice(-10)), SESSION_TTL);
}

function revokeSessions_(username, exceptToken) {
  var c = CacheService.getScriptCache(), k = 'utok_' + username;
  var list = [];
  try { list = JSON.parse(c.get(k) || '[]'); } catch (e) { list = []; }
  var keep = [];
  list.forEach(function (t) { if (t === exceptToken) keep.push(t); else c.remove('sess_' + t); });
  c.put(k, JSON.stringify(keep), SESSION_TTL);
}

function revokeStudentSessions_(studentId) {
  rows_('Users').forEach(function (u) { if (u.StudentID === studentId) revokeSessions_(u.Username); });
}

function logout_(b, s) {
  CacheService.getScriptCache().remove('sess_' + s.token);
  return { done: true };
}

function changePassword_(b, s) {
  var user = rows_('Users').filter(function (r) { return r.Username === s.u; })[0];
  if (!user || hash_(String(b.oldPassword || ''), user.Salt) !== user.Hash) throw new Error('Kata laluan lama salah');
  var np = String(b.newPassword || '');
  checkPasswordStrength_(np);
  var salt = Utilities.getUuid();
  if (hash_(np, user.Salt) === user.Hash) throw new Error('Kata laluan baharu mesti berbeza');
  if (np.toUpperCase().indexOf(s.u.toUpperCase()) >= 0) throw new Error('Kata laluan tidak boleh mengandungi ID anda');
  upsert_('Users', { Username: s.u, Salt: salt, Hash: hash_(np, salt), MustChange: 'Tidak' });
  revokeSessions_(s.u, s.token); // log keluar peranti lain
  var sess = { u: s.u, role: s.role, sid: s.sid, name: s.name, mc: false, div: s.div || '' };
  CacheService.getScriptCache().put('sess_' + s.token, JSON.stringify(sess), SESSION_TTL);
  audit_(s.u, 'CHANGE_PASSWORD', '');
  return { done: true };
}

function createUser_(o, by) {
  var username = req_(o.Username, 'Username').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9._-]{3,30}$/.test(username)) throw new Error('Username hanya huruf/nombor/._- (3-30 aksara)');
  if (rows_('Users').some(function (r) { return r.Username.toUpperCase() === username; })) throw new Error('Username sudah wujud');
  var temp = tempPassword_();
  var salt = Utilities.getUuid();
  upsert_('Users', {
    Username: username, Role: oneOf_(o.Role, ['pelajar', 'admin', 'superadmin'], 'Peranan'),
    StudentID: o.StudentID || '', NamaPaparan: o.NamaPaparan || username, Salt: salt,
    Hash: hash_(temp, salt), MustChange: 'Ya', Aktif: 'Ya', LastLogin: ''
  });
  audit_(by, 'CREATE_USER', username + ' (' + o.Role + ')');
  return { username: username, tempPassword: temp };
}

function resetPassword_(b, s) {
  var u = String(b.username || '').trim().toUpperCase();
  var user = rows_('Users').filter(function (r) { return r.Username.toUpperCase() === u; })[0];
  if (!user) throw new Error('Pengguna tidak dijumpai');
  var temp = tempPassword_();
  var salt = Utilities.getUuid();
  upsert_('Users', { Username: user.Username, Salt: salt, Hash: hash_(temp, salt), MustChange: 'Ya' });
  revokeSessions_(user.Username);
  audit_(s.u, 'RESET_PASSWORD', user.Username);
  return { username: user.Username, tempPassword: temp };
}

/* ============================== UMUR DARI IC ============================== */

function normalizeIC_(ic) {
  var d = String(ic || '').replace(/\D/g, '');
  if (d.length !== 12) throw new Error('No. IC mesti 12 digit');
  var mm = Number(d.substr(2, 2)), dd = Number(d.substr(4, 2));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) throw new Error('Tarikh lahir dalam IC tidak sah');
  return d.substr(0, 6) + '-' + d.substr(6, 2) + '-' + d.substr(8, 4);
}

/** Pulangkan {years, months, dob} berdasarkan 6 digit pertama IC (YYMMDD). */
function ageFromIC(ic, refDate) {
  var d = String(ic || '').replace(/\D/g, '');
  if (d.length < 6) return null;
  var ref = refDate || new Date();
  var refY = Number(fmt_(ref, 'yyyy')), refM = Number(fmt_(ref, 'MM')), refD = Number(fmt_(ref, 'dd'));
  var yy = Number(d.substr(0, 2)), mm = Number(d.substr(2, 2)), dd = Number(d.substr(4, 2));
  var year = (2000 + yy <= refY) ? 2000 + yy : 1900 + yy;
  var months = (refY - year) * 12 + (refM - mm);
  if (refD < dd) months -= 1;
  if (months < 0) return null;
  return {
    years: Math.floor(months / 12), months: months % 12,
    dob: year + '-' + ('0' + mm).slice(-2) + '-' + ('0' + dd).slice(-2)
  };
}

function ageText_(ic) {
  var a = ageFromIC(ic);
  return a ? (a.years + ' tahun ' + a.months + ' bulan') : '';
}

/* ============================== GAMIFIKASI ============================== */

function weekKey_(dateStr) {
  var p = String(dateStr).slice(0, 10).split('-');
  if (p.length < 3) return '';
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  var day = (d.getUTCDay() + 6) % 7; // Isnin = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

function levelOf_(xp) {
  var cur = LEVELS[0], next = null;
  for (var i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].min) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; }
  }
  return { name: cur.n, min: cur.min, next: next ? next.n : null, nextMin: next ? next.min : null };
}

/** Kira XP, lencana & streak untuk semua pelajar sekali gus. */
function idList_(v) { var seen = {}; return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }); }

function computeStats_(ctx) {
  var latXP = {};
  ctx.latihan.forEach(function (l) { latXP[l.LatihanID] = Number(l.XP) || 10; });
  var st = {};
  function g(id) {
    if (!st[id]) st[id] = { xp: 0, ssLulus: 0, weeks: {}, tourSelesai: 0, podium: 0, juara: 0 };
    return st[id];
  }
  ctx.hantaran.forEach(function (h) {
    var o = g(h.StudentID);
    if (h.Status === 'Lulus') { o.xp += latXP[h.LatihanID] || 10; o.ssLulus++; }
    if (h.Status !== 'Ditolak') o.weeks[weekKey_(h.TarikhHantar)] = 1;
  });
  ctx.penyertaan.forEach(function (p) {
    if (p.Status !== 'Selesai') return;
    var o = g(p.StudentID);
    o.xp += PARTICIPATION_XP + (PLACEMENT_XP[p.Kedudukan] || 0);
    o.tourSelesai++;
    if (['Juara', 'Naib Johan', 'Tempat Ketiga'].indexOf(p.Kedudukan) >= 0) o.podium++;
    if (p.Kedudukan === 'Juara') o.juara++;
  });
  // Kehadiran latihan
  var sesiXP = {}, sesiJenis = {};
  (ctx.sesi || []).forEach(function (x) { sesiXP[x.SesiID] = Number(x.XP) || 0; sesiJenis[x.SesiID] = sesiJenis_(x); });
  (ctx.kehadiran || []).forEach(function (k) {
    if (sesiXP[k.SesiID] === undefined) return;
    var o = g(k.StudentID);
    if (k.Status === 'Hadir' || k.Status === 'Lewat') {
      var jn = sesiJenis[k.SesiID];
      if (jn === 'Mesyuarat') o.mesyuarat = (o.mesyuarat || 0) + 1;
      else if (jn === 'Latihan fizikal') o.fizikal = (o.fizikal || 0) + 1;
    }
    if (k.Status === 'Hadir') { o.xp += sesiXP[k.SesiID]; o.hadir = (o.hadir || 0) + 1; }
    if (k.Status === 'Lewat') { o.xp += lateXP_(sesiXP[k.SesiID]); o.hadir = (o.hadir || 0) + 1; o.lewat = (o.lewat || 0) + 1; }
  });
  // Scrim: main +2, menang +3, MVP +5
  var sc = {};
  (ctx.scrim || []).forEach(function (x) { sc[x.ScrimID] = x; });
  (ctx.scrimStat || []).forEach(function (r) {
    var m = sc[r.ScrimID];
    if (!m) return;
    var o = g(r.StudentID);
    o.xp += SCRIM_XP.main + (scrimWon_(m, r.Pihak) ? SCRIM_XP.menang : 0) + (r.MVP === 'Ya' ? SCRIM_XP.mvp : 0);
    o.scrim = (o.scrim || 0) + 1;
    if (r.MVP === 'Ya') o.mvp = (o.mvp || 0) + 1;
  });
  // Laporan latihan: pemain menonjol & MVP pasukan menang (nilai dari Tetapan)
  var xpTon = Number(settings_().XP_MENONJOL) || 0, xpMvp = Number(settings_().XP_MVP_LATIHAN) || 0;
  (ctx.laporan || []).forEach(function (r) {
    if (sesiXP[r.SesiID] === undefined) return; // sesi dipadam = tiada bonus
    idList_(r.Menonjol).forEach(function (id) { var o = g(id); o.xp += xpTon; o.menonjol = (o.menonjol || 0) + 1; });
    idList_(r.MVP).forEach(function (id) { var o = g(id); o.xp += xpMvp; o.mvpLatihan = (o.mvpLatihan || 0) + 1; });
  });
  // Penalti akademik (PPSA / PASA)
  (ctx.peperiksaan || []).forEach(function (e) {
    var pen = examPenalty_(e);
    if (!pen) return;
    var o = g(e.StudentID);
    o.xp -= pen.xp;
    (o.penalti = o.penalti || []).push(pen);
  });
  // Disiplin: setiap rekod tolak XP (nilai disimpan semasa direkod)
  var thn = today_().slice(0, 4);
  (ctx.disiplin || []).forEach(function (r) {
    var o = g(r.StudentID);
    o.xp -= Number(r.XP) || 0;
    o.disiplinXP = (o.disiplinXP || 0) + (Number(r.XP) || 0);
    if (r.Kategori === 'Mencarut' && String(r.Tarikh).slice(0, 4) === thn) o.carut = (o.carut || 0) + 1;
  });
  var thisWeek = weekKey_(today_());
  Object.keys(st).forEach(function (id) {
    var o = st[id];
    if (o.xp < 0) o.xp = 0;
    var d = new Date(thisWeek + 'T00:00:00Z');
    if (!o.weeks[thisWeek]) d.setUTCDate(d.getUTCDate() - 7);
    var streak = 0;
    while (o.weeks[d.toISOString().slice(0, 10)]) { streak++; d.setUTCDate(d.getUTCDate() - 7); }
    o.streak = streak;
    var b = [];
    if (o.ssLulus >= 1) b.push({ id: 'first', n: 'Langkah Pertama', d: 'SS latihan pertama diluluskan' });
    if (o.ssLulus >= 10) b.push({ id: 'grinder', n: 'Rajin Berlatih', d: '10 latihan diluluskan' });
    if (streak >= 4) b.push({ id: 'streak', n: 'Api 4 Minggu', d: '4 minggu berturut-turut hantar latihan' });
    if (o.tourSelesai >= 1) b.push({ id: 'debut', n: 'Debut Arena', d: 'Sertai pertandingan pertama' });
    if (o.tourSelesai >= 5) b.push({ id: 'veteran', n: 'Veteran', d: '5 pertandingan disertai' });
    if (o.podium >= 1) b.push({ id: 'podium', n: 'Podium', d: 'Tempat 1-3 dalam pertandingan' });
    if (o.juara >= 1) b.push({ id: 'champ', n: 'Juara', d: 'Menjuarai pertandingan' });
    if ((o.hadir || 0) >= 10) b.push({ id: 'hadir', n: 'Sentiasa Ada', d: '10 sesi latihan dihadiri' });
    if ((o.mvp || 0) >= 3) b.push({ id: 'mvp', n: 'MVP Scrim', d: '3 kali MVP dalam scrim' });
    if ((o.mesyuarat || 0) >= 5) b.push({ id: 'mesyuarat', n: 'Ahli Komited', d: '5 mesyuarat kelab dihadiri' });
    if ((o.fizikal || 0) >= 10) b.push({ id: 'fizikal', n: 'Atlet E-Sukan', d: '10 latihan fizikal dihadiri' });
    if (!(o.carut || 0) && ((o.hadir || 0) + (o.mesyuarat || 0)) >= 10) b.push({ id: 'adab', n: 'Adab Juara', d: '10 sesi tanpa rekod mencarut tahun ini' });
    o.badges = b;
    delete o.weeks;
  });
  return st;
}

function eligibility_(p, sekatan) {
  var t = today_();
  var reasons = sekatan.filter(function (s) {
    return s.StudentID === p.StudentID && s.Aktif === 'Ya' &&
      (!s.TarikhMula || s.TarikhMula <= t) && (!s.TarikhTamat || s.TarikhTamat >= t);
  }).map(function (s) { return { kategori: s.Kategori, sebab: s.Sebab, hingga: s.TarikhTamat }; });
  var carut = carutCount_()[p.StudentID] || 0, had = Number(settings_().DISIPLIN_HAD) || 10;
  if (carut > had) {
    reasons.push({ kategori: 'Disiplin', sebab: 'Rekod mencarut ketika bermain: ' + carut + ' kali tahun ini (had ' + had + '). Disekat daripada pertandingan walaupun XP tinggi. Rekod bermula semula awal tahun depan.', hingga: '' });
  }
  if (tingkatanOf_(p) === 5 && settings_().BEKU_T5 === 'Ya') {
    reasons.push({ kategori: 'Tingkatan 5', sebab: 'Ahli Tingkatan 5 dibekukan daripada pertandingan KAGE supaya fokus SPM. Teruskan berlatih dan bimbing adik-adik.', hingga: '' });
  }
  return { eligible: reasons.length === 0, reasons: reasons };
}

var _carut = null;
/** Bilangan rekod mencarut tahun semasa bagi setiap pelajar (memo satu request). */
function carutCount_() {
  if (_carut) return _carut;
  var thn = today_().slice(0, 4), o = {};
  rows_('Disiplin').forEach(function (r) { if (r.Kategori === 'Mencarut' && String(r.Tarikh).slice(0, 4) === thn) o[r.StudentID] = (o[r.StudentID] || 0) + 1; });
  return (_carut = o);
}
var SESI_JENIS = ['Latihan game', 'Latihan fizikal', 'Mesyuarat'];
function sesiJenis_(x) { return SESI_JENIS.indexOf(x.Jenis) >= 0 ? x.Jenis : 'Latihan game'; }

function loadCtx_() {
  return {
    pelajar: rows_('Pelajar'), latihan: rows_('Latihan'), hantaran: rows_('Hantaran'),
    penyertaan: rows_('Penyertaan'), pertandingan: rows_('Pertandingan'), sekatan: rows_('Sekatan'),
    pasukan: rows_('Pasukan'), organisasi: rows_('Organisasi'), peperiksaan: rows_('Peperiksaan'),
    sesi: rows_('Sesi'), kehadiran: rows_('Kehadiran'), scrim: rows_('Scrim'), scrimStat: rows_('ScrimStat'),
    disiplin: rows_('Disiplin'), laporan: rows_('LaporanSesi')
  };
}

/* ============================== TETAPAN, TINGKATAN & PEPERIKSAAN ============================== */

var DEFAULT_SETTINGS = {
  SUBJEK: 'BM,BI,MT,SN,PI', MARKAH_MIN: '40', PENALTI_SUBJEK: '15', PURATA_MIN: '50', PENALTI_PURATA: '25', BEKU_T5: 'Ya',
  LEWAT_MINIT: '15', LEWAT_XP_PERATUS: '50', XP_MENONJOL: '5', XP_MVP_LATIHAN: '5', YURAN_TAHUNAN: '0', DISIPLIN_XP: '5', DISIPLIN_HAD: '10',
  NAMA_KHAS_MLBB: 'LEGION', NAMA_KHAS_PUBG: 'STRIKE', NAMA_KHAS_EFOOTBALL: 'FC', NAMA_SKUAD_UTAMA: 'PRIME', LIGA_MULA: '',
  SIJIL_PENANDATANGAN: 'Ust Wan Muhammad Taufiq', SIJIL_JAWATAN: 'Penasihat Kelab Alagom E-Sports (KAGE)',
  EMEL_TERIMA: 'Assalamualaikum {NAMA},\n\nTahniah! Permohonan anda untuk menyertai KAGE (divisyen {DIVISYEN}) telah DITERIMA.\n\nID ahli anda: {ID}\nPortal ahli: {PORTAL}\n\nKata laluan sementara akan diberikan oleh guru penasihat secara peribadi. Sila tukar kata laluan semasa log masuk pertama.\n\nSelamat datang ke KAGE. Jaga akademik, disiplin dan adab.\n\nGuru Penasihat KAGE',
  EMEL_TOLAK: 'Assalamualaikum {NAMA},\n\nTerima kasih kerana memohon menyertai KAGE (divisyen {DIVISYEN}). Untuk pengambilan kali ini, permohonan anda belum berjaya.\n\nJangan putus asa. Teruskan berlatih, jaga akademik, dan cuba lagi pada pengambilan akan datang.\n\nGuru Penasihat KAGE',
  RETENSI_ALUMNI_BULAN: '12', RETENSI_PERMOHONAN_BULAN: '6', RETENSI_SS_BULAN: '12',
  // Senarai pilihan borang scrim. Satu baris = satu kumpulan: "Kumpulan: a, b, c"
  SENARAI_MLBB: 'Tank: Akai, Atlas, Barats, Baxia, Belerick, Edith, Franco, Fredrinn, Gatotkaca, Gloo, Grock, Hylos, Johnson, Khufra, Lolita, Tigreal, Uranus\nFighter: Aldous, Alpha, Alucard, Argus, Arlott, Aulus, Badang, Balmond, Bane, Chou, Cici, Dyrroth, Freya, Guinevere, Hilda, Jawhead, Julian, Khaleed, Lapu-Lapu, Leomord, Lukas, Martis, Masha, Minsitthar, Paquito, Phoveus, Roger, Ruby, Silvanna, Sora, Sun, Terizla, Thamuz, X.Borg, Yin, Yu Zhong, Zilong\nAssassin: Aamon, Benedetta, Fanny, Gusion, Hanzo, Hayabusa, Helcurt, Joy, Karina, Lancelot, Ling, Natalia, Nolan, Saber, Selena, Suyou\nMage: Alice, Aurora, Cecilion, Chang\'e, Cyclops, Esmeralda, Eudora, Gord, Harith, Harley, Kadita, Kagura, Lunox, Luo Yi, Lylia, Nana, Novaria, Odette, Pharsa, Vale, Valentina, Valir, Vexana, Xavier, Yve, Zetian, Zhask, Zhuxin\nMarksman: Beatrix, Brody, Bruno, Claude, Clint, Granger, Hanabi, Irithel, Ixia, Karrie, Kimmy, Layla, Lesley, Melissa, Miya, Moskov, Natan, Obsidia, Popol and Kupa, Wanwan, Yi Sun-shin\nSupport: Angela, Carmilla, Chip, Diggie, Estes, Faramis, Floryn, Kalea, Mathilda, Minotaur, Rafaela',
  SENARAI_PUBG: 'AR: ACE32, AKM, AUG, Beryl M762, FAMAS, Groza, Honey Badger, M16A4, M416, Mk47 Mutant, QBZ, SCAR-L\nSMG: MP5K, P90, PP-19 Bizon, Tommy Gun, UMP45, UZI, Vector\nDMR: Mini14, Mk12, Mk14, QBU, SKS, SLR, VSS\nSniper: AMR, AWM, Kar98k, M24, Mosin-Nagant, Win94\nLMG: DP-28, M249, MG3\nShotgun: DBS, M1014, S12K, S1897, S686',
  SENARAI_EFOOTBALL: 'Formasi: 3-1-4-2, 3-2-4-1, 3-4-1-2, 3-4-3, 3-5-2, 4-1-2-3, 4-1-4-1, 4-2-1-3, 4-2-2-2, 4-2-3-1, 4-3-1-2, 4-3-2-1, 4-3-3, 4-4-2, 4-5-1, 5-2-1-2, 5-3-2, 5-4-1'
};
var TEXT_SETTINGS = { SIJIL_PENANDATANGAN: 80, SIJIL_JAWATAN: 120, EMEL_TERIMA: 1800, EMEL_TOLAK: 1800, NAMA_KHAS_MLBB: 20, NAMA_KHAS_PUBG: 20, NAMA_KHAS_EFOOTBALL: 20, NAMA_SKUAD_UTAMA: 20, SENARAI_MLBB: 6000, SENARAI_PUBG: 3000, SENARAI_EFOOTBALL: 2000 };
var _settingsCache = null;
function settings_() {
  if (_settingsCache) return _settingsCache;
  var o = {};
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) { o[k] = DEFAULT_SETTINGS[k]; });
  rows_('Tetapan').forEach(function (r) { if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, r.Kunci)) o[r.Kunci] = r.Nilai; });
  _settingsCache = o;
  return o;
}

/** "Tank: A, B\nFighter: C" -> [['Tank',['A','B']],['Fighter',['C']]] */
function senarai_(div) {
  var txt = String(settings_()['SENARAI_' + div] || ''), out = [], seen = {};
  txt.split(/\r?\n/).forEach(function (ln) {
    if (!ln.trim()) return;
    var i = ln.indexOf(':'), g = i > 0 ? ln.slice(0, i).trim() : 'Lain-lain', list = (i > 0 ? ln.slice(i + 1) : ln).split(',');
    var names = list.map(function (x) { return x.trim().slice(0, 40); }).filter(function (x) { if (!x || seen[x.toLowerCase()]) return false; seen[x.toLowerCase()] = 1; return true; });
    if (names.length) out.push([g.slice(0, 30), names.sort(function (a, b) { return a.localeCompare(b); })]);
  });
  return out;
}

/** Nama kumpulan (role/jenis) bagi setiap hero dalam senarai, cth ['Fanny'] -> ['Assassin'] */
var _heroGrp = {};
function heroGroups_(div, names) {
  if (!_heroGrp[div]) { var m = {}; senarai_(div).forEach(function (g) { g[1].forEach(function (h) { m[h.toLowerCase()] = g[0]; }); }); _heroGrp[div] = m; }
  return (names || []).map(function (h) { return _heroGrp[div][String(h).toLowerCase()] || ''; });
}

function tingkatanOf_(p) {
  var t = Number(p.Tingkatan);
  if (t >= 1 && t <= 5) return t;
  var m = /^\s*(\d)/.exec(String(p.Kelas || ''));
  return m ? Number(m[1]) : 0;
}

/** Penalti XP satu rekod peperiksaan: subjek bawah markah minimum + purata bawah standard. */
function examPenalty_(e) {
  var cfg = settings_();
  var marks = {};
  try { marks = JSON.parse(e.Markah || '{}'); } catch (er) { return null; }
  var min = Number(cfg.MARKAH_MIN) || 0, pmin = Number(cfg.PURATA_MIN) || 0;
  var bawah = [], sum = 0, n = 0;
  String(cfg.SUBJEK).split(',').map(function (x) { return x.trim(); }).filter(String).forEach(function (sub) {
    var v = marks[sub];
    if (v === '' || v === undefined || v === null || isNaN(Number(v))) return;
    v = Number(v); sum += v; n++;
    if (v < min) bawah.push(sub);
  });
  if (!n) return null;
  var purata = Math.round(sum / n * 10) / 10;
  var xp = bawah.length * (Number(cfg.PENALTI_SUBJEK) || 0) + (purata < pmin ? (Number(cfg.PENALTI_PURATA) || 0) : 0);
  if (!xp) return null;
  return { label: e.Jenis + ' ' + e.Tahun, subjek: bawah, purata: purata, purataBawah: purata < pmin, xp: xp };
}

function listExams_(b, s) {
  var tahun = String(b.tahun || fmt_(new Date(), 'yyyy')), jenis = oneOf_(b.jenis || 'PPSA', ['PPSA', 'PASA'], 'Jenis');
  var ex = {};
  rows_('Peperiksaan').forEach(function (e) { if (e.Tahun === tahun && e.Jenis === jenis) ex[e.StudentID] = e; });
  var list = rows_('Pelajar').filter(function (p) { return p.Status !== 'Alumni'; }).map(function (p) {
    var e = ex[p.StudentID];
    var m = {}; try { m = e ? JSON.parse(e.Markah || '{}') : {}; } catch (er) { m = {}; }
    return { StudentID: p.StudentID, NamaPenuh: p.NamaPenuh, IGN: p.IGN, Divisyen: p.Divisyen, Kelas: p.Kelas, Tingkatan: tingkatanOf_(p), markah: m, Catatan: e ? e.Catatan : '', penalti: e ? examPenalty_(e) : null };
  }).sort(function (a, c) { return a.Tingkatan - c.Tingkatan || (a.NamaPenuh > c.NamaPenuh ? 1 : -1); });
  audit_(s.u, 'VIEW_EXAMS', jenis + ' ' + tahun);
  return { tahun: tahun, jenis: jenis, settings: settings_(), rows: list };
}

function saveExams_(b, s) {
  var tahun = String(b.tahun || ''), jenis = oneOf_(b.jenis, ['PPSA', 'PASA'], 'Jenis');
  if (!/^20\d\d$/.test(tahun)) throw new Error('Tahun tidak sah');
  var subs = String(settings_().SUBJEK).split(',').map(function (x) { return x.trim(); }).filter(String);
  var valid = {};
  rows_('Pelajar').forEach(function (p) { valid[p.StudentID] = 1; });
  var existing = {};
  rows_('Peperiksaan').forEach(function (e) { if (e.Tahun === tahun && e.Jenis === jenis) existing[e.StudentID] = e.EID; });
  var n = 0;
  [].concat(b.rows || []).forEach(function (r) {
    if (!valid[r.StudentID]) return;
    var m = {}, any = false;
    subs.forEach(function (sub) {
      var v = r.markah ? r.markah[sub] : '';
      if (v === '' || v === undefined || v === null) return;
      v = Number(v);
      if (isNaN(v) || v < 0 || v > 100) throw new Error('Markah ' + sub + ' mesti 0-100 (' + r.StudentID + ')');
      m[sub] = v; any = true;
    });
    if (!any && !existing[r.StudentID]) return;
    upsert_('Peperiksaan', { EID: existing[r.StudentID] || newId_('E'), StudentID: r.StudentID, Tahun: tahun, Jenis: jenis, Markah: JSON.stringify(m), Catatan: String(r.Catatan || '').slice(0, 200), DikemasKini: now_() });
    n++;
  });
  audit_(s.u, 'SAVE_EXAMS', jenis + ' ' + tahun + ' (' + n + ' pelajar)');
  return { saved: n };
}

function saveSettings_(b, s) {
  var d = b.data || {};
  var t = rows_('Tetapan');
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (d[k] === undefined) return;
    var v = String(d[k]).trim();
    if (k === 'SUBJEK') {
      v = v.toUpperCase().split(',').map(function (x) { return x.trim().replace(/[^A-Z0-9]/g, ''); }).filter(String).join(',');
      if (!v) throw new Error('Senarai subjek kosong');
    } else if (k === 'BEKU_T5') v = v === 'Tidak' ? 'Tidak' : 'Ya';
    else if (k === 'LIGA_MULA') { if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Tarikh mula liga mesti YYYY-MM-DD'); }
    else if (TEXT_SETTINGS[k]) { v = v.slice(0, TEXT_SETTINGS[k]); if (!v) throw new Error(k + ' tidak boleh kosong'); if (/^NAMA_/.test(k)) v = v.toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim(); }
    else if (isNaN(Number(v)) || Number(v) < 0) throw new Error(k + ' mesti nombor');
    upsert_('Tetapan', { Kunci: k, Nilai: v });
  });
  _settingsCache = null;
  audit_(s.u, 'SAVE_SETTINGS', JSON.stringify(d).slice(0, 300));
  return settings_();
}

/** Akhir tahun: T1-T4 naik satu tingkatan, T5 jadi Alumni (akaun dinyahaktif). */
function promoteStudents_(b, s) {
  var naik = 0, alumni = 0;
  rows_('Pelajar').forEach(function (p) {
    if (p.Status === 'Alumni') return;
    var t = tingkatanOf_(p);
    if (!t) return;
    if (t >= 5) {
      upsert_('Pelajar', { StudentID: p.StudentID, Status: 'Alumni', TarikhAlumni: today_() });
      rows_('Users').forEach(function (u) { if (u.StudentID === p.StudentID) { upsert_('Users', { Username: u.Username, Aktif: 'Tidak' }); revokeSessions_(u.Username); } });
      alumni++;
    } else {
      var kelas = /^\s*\d/.test(p.Kelas) ? String(p.Kelas).replace(/^\s*\d/, String(t + 1)) : p.Kelas;
      upsert_('Pelajar', { StudentID: p.StudentID, Tingkatan: String(t + 1), Kelas: kelas });
      naik++;
    }
  });
  if (alumni) cleanTeams_();
  audit_(s.u, 'PROMOTE_STUDENTS', naik + ' naik, ' + alumni + ' alumni');
  return { naik: naik, alumni: alumni };
}

/* ============================== PUBLIC ============================== */

function publicInfo_() {
  var t = today_();
  var tours = rows_('Pertandingan');
  var pen = rows_('Penyertaan');
  var pel = rows_('Pelajar').filter(function (p) { return p.Status !== 'Alumni'; });
  var counts = {};
  DIVS.forEach(function (d) { counts[d] = 0; });
  pel.forEach(function (p) { if (counts[p.Divisyen] !== undefined) counts[p.Divisyen]++; });
  var upcoming = tours.filter(function (x) {
    return x.Awam === 'Ya' && x.Status !== 'Selesai' && (!x.TarikhMula || x.TarikhMula >= t);
  }).sort(function (a, b) { return a.TarikhMula < b.TarikhMula ? -1 : 1; }).slice(0, 6)
    .map(function (x) { return pick_(x, ['TournID', 'Nama', 'Divisyen', 'Jenis', 'TarikhMula', 'Lokasi', 'Hadiah', 'Status']); });
  var selesai = {};
  pen.forEach(function (p) { if (p.Status === 'Selesai') selesai[p.TournID] = 1; });
  var sejarah = tours.filter(function (x) { return x.Awam === 'Ya' && x.Status === 'Selesai'; })
    .sort(function (a, b) { return a.TarikhMula < b.TarikhMula ? 1 : -1; })
    .map(function (x) { return pick_(x, ['TournID', 'Nama', 'Divisyen', 'Jenis', 'TarikhMula', 'Lokasi', 'Keputusan', 'Pencapaian']); });
  return {
    ahli: counts, jumlahAhli: pel.length, upcoming: upcoming, sejarah: sejarah,
    pertandinganDisertai: Math.max(Object.keys(selesai).length, sejarah.length)
  };
}

/** Butiran satu pertandingan awam: pemain (IGN & role sahaja, tanpa nama penuh/foto) + gambar bertanda Awam. */
function publicTournament_(b) {
  var t = rows_('Pertandingan').filter(function (x) { return x.TournID === String(b.id || '') && x.Awam === 'Ya'; })[0];
  if (!t) throw new Error('Pertandingan tidak dijumpai');
  var byId = {};
  rows_('Pelajar').forEach(function (p) { byId[p.StudentID] = p; });
  var pemain = [];
  if (t.PaparPemain !== 'Tidak') {
    pemain = rows_('Penyertaan').filter(function (p) { return p.TournID === t.TournID && (p.Status === 'Diluluskan' || p.Status === 'Selesai') && byId[p.StudentID]; })
      .map(function (p) { var x = byId[p.StudentID]; return { IGN: x.IGN || '—', Role: x.Role || '', Divisyen: x.Divisyen, Pasukan: p.Pasukan || '' }; })
      .sort(function (a, c) { return (a.Pasukan + a.IGN).localeCompare(c.Pasukan + c.IGN); });
  }
  var rank = { Pencapaian: 0, Keputusan: 1, Aktiviti: 2, Hebahan: 3 };
  var gambar = rows_('Media').filter(function (m) { return m.Jenis === 'Pertandingan' && m.Awam === 'Ya' && m.RujukanID === t.TournID; })
    .sort(function (a, c) { return (rank[a.Kategori] || 9) - (rank[c.Kategori] || 9); })
    .map(function (m) { return { MediaID: m.MediaID, Kategori: m.Kategori, Tajuk: m.Tajuk }; });
  var th = mediaThumbs_({ ids: gambar.slice(0, 24).map(function (m) { return m.MediaID; }) });
  gambar.forEach(function (m) { m.thumb = th[m.MediaID] || ''; });
  return { tour: pick_(t, ['TournID', 'Nama', 'Divisyen', 'Jenis', 'TarikhMula', 'TarikhTutup', 'Lokasi', 'Hadiah', 'Status', 'Keterangan', 'Keputusan', 'Pencapaian']),
    pemain: pemain, papar: t.PaparPemain !== 'Tidak', gambar: gambar };
}

/* ============================== MAKLUM BALAS ============================== */
var FB_JENIS = ['Cadangan', 'Masalah / bug', 'Lain-lain'];
var FB_STATUS = ['Baru', 'Dalam tindakan', 'Selesai', 'Ditolak'];

function sendFeedback_(b, s) {
  var c = CacheService.getScriptCache(), rk = 'fb_' + s.sid, n = Number(c.get(rk) || 0);
  if (n >= 5) throw new Error('Had 5 maklum balas sehari. Cuba lagi esok.');
  var o = {
    FID: newId_('FB'), Tarikh: now_(), StudentID: s.sid, Jenis: oneOf_(b.jenis || 'Cadangan', FB_JENIS, 'Jenis'),
    Tajuk: req_(b.tajuk, 'Tajuk').slice(0, 100), Mesej: req_(b.mesej, 'Mesej').slice(0, 1500), Status: 'Baru', Balasan: '', DibalasOleh: '', TarikhBalas: ''
  };
  upsert_('MaklumBalas', o);
  c.put(rk, String(n + 1), 86400);
  return { FID: o.FID };
}

function myFeedback_(b, s) {
  return rows_('MaklumBalas').filter(function (f) { return f.StudentID === s.sid; })
    .sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 30)
    .map(function (f) { return pick_(f, ['FID', 'Tarikh', 'Jenis', 'Tajuk', 'Mesej', 'Status', 'Balasan', 'TarikhBalas']); });
}

function listFeedback_(b, s) {
  var byId = {};
  rows_('Pelajar').forEach(function (p) { byId[p.StudentID] = p; });
  return rows_('MaklumBalas').filter(function (f) { return stuIn_(s, f.StudentID); }).sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 300).map(function (f) {
    var c = strip_(f), p = byId[f.StudentID];
    c.IGN = p ? p.IGN : '(dipadam)'; c.Divisyen = p ? p.Divisyen : '';
    return c;
  });
}

function replyFeedback_(b, s) {
  var f = rows_('MaklumBalas').filter(function (x) { return x.FID === String(b.id || ''); })[0];
  if (!f) throw new Error('Maklum balas tidak dijumpai');
  needStu_(s, f.StudentID);
  var o = { FID: f.FID, Status: oneOf_(b.status || f.Status, FB_STATUS, 'Status') };
  if (b.balasan !== undefined) { o.Balasan = String(b.balasan).trim().slice(0, 1000); o.DibalasOleh = s.u; o.TarikhBalas = now_(); }
  upsert_('MaklumBalas', o);
  return { done: true };
}

function deleteFeedback_(b, s) {
  var f = rows_('MaklumBalas').filter(function (x) { return x.FID === String(b.id || ''); })[0];
  if (f) needStu_(s, f.StudentID);
  deleteWhere_('MaklumBalas', function (x) { return x.FID === String(b.id || ''); });
  audit_(s.u, 'DELETE_FEEDBACK', b.id);
  return { done: true };
}

/* ============================== PELAJAR ============================== */

function myStudent_(ctx, s) {
  var me = ctx.pelajar.filter(function (p) { return p.StudentID === s.sid; })[0];
  if (!me) throw new Error('Profil pelajar tidak dijumpai. Hubungi guru penasihat.');
  return me;
}

function dashboard_(b, s) {
  if (ensureScheduled_()) _mem = {};
  var ctx = loadCtx_();
  var me = myStudent_(ctx, s);
  var stats = computeStats_(ctx);
  var t = today_();
  var active = ctx.pelajar.filter(function (p) { return p.Status !== 'Alumni'; });
  var byId = {};
  ctx.pelajar.forEach(function (p) { byId[p.StudentID] = p; });

  var media = rows_('Media');
  var foto = {};
  media.forEach(function (m) { if (m.Jenis === 'Pemain') foto[m.RujukanID] = m.MediaID; });
  var board = active.map(function (p) {
    var x = stats[p.StudentID] || { xp: 0, streak: 0 };
    return { id: p.StudentID, IGN: p.IGN || '(tiada IGN)', Divisyen: p.Divisyen, Role: p.Role, xp: x.xp, streak: x.streak || 0, level: levelOf_(x.xp).name, foto: foto[p.StudentID] || '' };
  }).sort(function (a, b2) { return b2.xp - a.xp || (a.IGN > b2.IGN ? 1 : -1); });
  var myRank = 0, divRank = 0, dr = 0;
  board.forEach(function (r, i) {
    if (r.Divisyen === me.Divisyen) dr++;
    if (r.id === me.StudentID) { myRank = i + 1; divRank = dr; }
  });
  var lb = board.slice(0, 30).map(function (r) { var c = strip_(r); c.me = r.id === me.StudentID; delete c.id; return c; });

  var myStat = stats[me.StudentID] || { xp: 0, streak: 0, badges: [], ssLulus: 0, tourSelesai: 0, podium: 0 };
  var elig = eligibility_(me, ctx.sekatan);

  var myPen = {};
  ctx.penyertaan.forEach(function (p) { if (p.StudentID === me.StudentID) myPen[p.TournID] = p; });
  var tourById = {};
  ctx.pertandingan.forEach(function (x) { tourById[x.TournID] = x; });

  var open = ctx.pertandingan.filter(function (x) {
    return (x.Divisyen === me.Divisyen || x.Divisyen === 'SEMUA') && x.Status !== 'Selesai' && (!x.TarikhMula || x.TarikhMula >= t);
  }).sort(function (a, b2) { return a.TarikhMula < b2.TarikhMula ? -1 : 1; }).map(function (x) {
    var c = strip_(x);
    var mine = myPen[x.TournID];
    c.myStatus = mine ? mine.Status : '';
    c.myKebenaran = mine ? (mine.Kebenaran === 'Ya' ? 'Ya' : 'Belum') : '';
    c.minat = ctx.penyertaan.filter(function (p) { return p.TournID === x.TournID && p.Status !== 'Ditolak'; }).length;
    c.bolehDaftar = x.Status === 'Dibuka' && (!x.TarikhTutup || x.TarikhTutup >= t);
    c.cukupXP = !(Number(x.MinXP) > 0) || myStat.xp >= Number(x.MinXP);
    return c;
  });

  var history = Object.keys(myPen).map(function (k) {
    var p = myPen[k], x = tourById[k] || {};
    return { Nama: x.Nama || '(dipadam)', TarikhMula: x.TarikhMula || '', Jenis: x.Jenis || '', Lokasi: x.Lokasi || '', Divisyen: x.Divisyen || '', Status: p.Status, Kedudukan: p.Kedudukan, Skor: p.Skor, Pasukan: p.Pasukan, kodSijil: p.Status === 'Selesai' && x.Nama ? certCode_(p.PID) : '' };
  }).sort(function (a, b2) { return a.TarikhMula < b2.TarikhMula ? 1 : -1; });

  var scores = performanceScores_(ctx, stats, me.Divisyen);
  var liga = leagueTable_(ctx, me.Divisyen);
  var ligaPos = {};
  liga.forEach(function (r, i) { ligaPos[r.TeamID] = i + 1; });
  var inGroup = {}, groupOf = {};
  ctx.pasukan.forEach(function (x) { if (x.Jenis === 'Kumpulan' && x.Divisyen === me.Divisyen) String(x.Ahli || '').split(',').forEach(function (id) { if (id) { inGroup[id] = x.TeamID; groupOf[id] = x; } }); });
  var utama = ctx.pasukan.filter(function (x) { return x.Jenis === 'Skuad Utama' && x.Divisyen === me.Divisyen; })[0];
  var utamaIds = utama ? String(utama.Ahli || '').split(',') : [];
  // Kad pemain (ahli divisyen yang sama sahaja). Tiada StudentID: rujukan ikut indeks k.
  var kad = [], kIdx = {};
  ctx.pelajar.filter(function (p) { return p.Status !== 'Alumni' && p.Divisyen === me.Divisyen; }).forEach(function (p) {
    var o = scores[p.StudentID] || {}, g = groupOf[p.StudentID];
    kIdx[p.StudentID] = kad.length;
    kad.push({
      IGN: p.IGN, NamaPenuh: p.NamaPenuh, GameID: p.GameID, Role: p.Role, RankTertinggi: p.RankTertinggi, Divisyen: p.Divisyen,
      kumpulan: g ? g.NamaPasukan : '', kod: g ? g.Kod : '', kapten: !!(g && g.Kapten === p.StudentID), utama: utamaIds.indexOf(p.StudentID) >= 0,
      skor: o.skor || 0, kda: o.kda || 0, winRate: o.winRate || 0, hadir: o.hadir || 0, xp: o.xp || 0, level: o.level || '', main: o.main || 0, mvp: o.mvp || 0,
      heroUtama: o.heroUtama || [], heroKump: o.heroKump || heroGroups_(p.Divisyen, o.heroUtama), layak: o.layak !== false, foto: foto[p.StudentID] || '', me: p.StudentID === me.StudentID
    });
  });
  var teams = ctx.pasukan.filter(function (x) { return x.Divisyen === me.Divisyen; }).map(function (x) {
    var ids = String(x.Ahli || '').split(',').map(function (v) { return v.trim(); }).filter(String);
    return {
      TeamID: x.TeamID, NamaPasukan: x.NamaPasukan, Jenis: x.Jenis, Catatan: x.Catatan, Kod: x.Kod, ligaPos: ligaPos[x.TeamID] || 0,
      saiz: teamCap_(x.Divisyen), sayaKapten: x.Kapten === me.StudentID,
      ahli: ids.map(function (id) {
        var p = byId[id] || {};
        return { k: kIdx[id], IGN: p.IGN || '?', Role: p.Role || '', RankTertinggi: p.RankTertinggi || '', Divisyen: p.Divisyen || x.Divisyen, foto: foto[id] || '', me: id === me.StudentID, kapten: id === x.Kapten, skor: (scores[id] || {}).skor || 0, sid: x.Kapten === me.StudentID ? id : undefined };
      })
    };
  }).sort(function (a, b2) { return (a.Jenis === 'Skuad Utama' ? 0 : 1) - (b2.Jenis === 'Skuad Utama' ? 0 : 1) || String(a.NamaPasukan).localeCompare(String(b2.NamaPasukan)); });
  var amKapten = teams.some(function (t) { return t.sayaKapten && t.Jenis === 'Kumpulan'; });
  var perlumbaan = Object.keys(scores).map(function (id) {
    var o = scores[id];
    return { k: kIdx[id], IGN: o.IGN, Role: o.Role, skor: o.skor, kda: o.kda, winRate: o.winRate, hadir: o.hadir, xp: o.xp, layak: o.layak, utama: utamaIds.indexOf(id) >= 0, me: id === me.StudentID, foto: foto[id] || '', Divisyen: me.Divisyen };
  }).sort(function (a, b2) { return b2.skor - a.skor; });
  var bebas = amKapten ? ctx.pelajar.filter(function (p) { return p.Status !== 'Alumni' && p.Divisyen === me.Divisyen && !inGroup[p.StudentID]; })
    .map(function (p) { var o = scores[p.StudentID] || {}; return { k: kIdx[p.StudentID], sid: p.StudentID, IGN: p.IGN, Role: p.Role, RankTertinggi: p.RankTertinggi, skor: o.skor || 0, foto: foto[p.StudentID] || '', Divisyen: p.Divisyen }; })
    .sort(function (a, b2) { return b2.skor - a.skor; }) : [];

  var mySubs = {};
  ctx.hantaran.forEach(function (h) { if (h.StudentID === me.StudentID) mySubs[h.LatihanID] = h; });
  var latihan = ctx.latihan.filter(function (l) { return l.Divisyen === me.Divisyen || l.Divisyen === 'SEMUA'; })
    .sort(function (a, b2) { return a.TarikhAkhir < b2.TarikhAkhir ? 1 : -1; }).slice(0, 20).map(function (l) {
      var c = strip_(l), h = mySubs[l.LatihanID];
      c.myStatus = h ? h.Status : '';
      c.komen = h ? h.KomenJurulatih : '';
      c.lewat = !!l.TarikhAkhir && l.TarikhAkhir < t;
      return c;
    });

  var org = ctx.organisasi.map(strip_).sort(function (a, b2) { return (Number(a.Susunan) || 99) - (Number(b2.Susunan) || 99); });

  return {
    me: { StudentID: me.StudentID, NamaPenuh: me.NamaPenuh, IGN: me.IGN, GameID: me.GameID, Divisyen: me.Divisyen, Role: me.Role, RankTertinggi: me.RankTertinggi, Kelas: me.Kelas, foto: foto[me.StudentID] || '' },
    profil: { kunci: me.ProfilKunci === 'Ya', dibuka: me.ProfilKunci === 'Buka', tarikh: me.TarikhProfil || '' },
    galeri: galleryMeta_(media, ctx.pertandingan, false),
    stats: {
      xp: myStat.xp, level: levelOf_(myStat.xp), streak: myStat.streak || 0, badges: myStat.badges || [], penalti: myStat.penalti || [],
      ssLulus: myStat.ssLulus || 0, tourSelesai: myStat.tourSelesai || 0, podium: myStat.podium || 0,
      rank: myRank, divRank: divRank, total: board.length
    },
    kehadiran: myAttendance_(ctx, me), scrim: myScrim_(ctx, me, byId), yuran: myFee_(me),
    disiplin: {
      carut: myStat.carut || 0, had: Number(settings_().DISIPLIN_HAD) || 10, xp: myStat.disiplinXP || 0,
      rekod: ctx.disiplin.filter(function (r) { return r.StudentID === me.StudentID; }).sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 10)
        .map(function (r) { return { Tarikh: r.Tarikh, Kategori: r.Kategori, Catatan: r.Catatan, XP: r.XP }; })
    },
    hadirLain: { mesyuarat: myStat.mesyuarat || 0, fizikal: myStat.fizikal || 0 },
    perlumbaan: perlumbaan, liga: liga, pemainBebas: bebas, amKapten: amKapten, kad: kad, kadSaya: kIdx[me.StudentID],
    sijil: { penandatangan: settings_().SIJIL_PENANDATANGAN, jawatan: settings_().SIJIL_JAWATAN },
    eligibility: elig, tournaments: open, history: history, teams: teams, latihan: latihan,
    leaderboard: lb, organisasi: org, levels: LEVELS, jadual: myScheduleList_(me), lineup: myLineups_(ctx, me, byId),
    xpLaporan: { menonjol: Number(settings_().XP_MENONJOL) || 0, mvp: Number(settings_().XP_MVP_LATIHAN) || 0 }
  };
}

function joinTournament_(b, s) {
  var ctx = loadCtx_();
  var me = myStudent_(ctx, s);
  var x = ctx.pertandingan.filter(function (v) { return v.TournID === b.tournId; })[0];
  if (!x) throw new Error('Pertandingan tidak dijumpai');
  if (x.Divisyen !== 'SEMUA' && x.Divisyen !== me.Divisyen) throw new Error('Pertandingan ini bukan untuk divisyen anda');
  if (x.Status !== 'Dibuka' || (x.TarikhTutup && x.TarikhTutup < today_())) throw new Error('Pendaftaran sudah ditutup');
  var el = eligibility_(me, ctx.sekatan);
  if (!el.eligible) throw new Error('Anda disekat: ' + el.reasons.map(function (r) { return r.kategori; }).join(', '));
  if (ctx.penyertaan.some(function (p) { return p.TournID === x.TournID && p.StudentID === me.StudentID; })) throw new Error('Anda sudah mendaftar minat');
  if (Number(x.MinXP) > 0) {
    var myXp = (computeStats_(ctx)[me.StudentID] || { xp: 0 }).xp;
    if (myXp < Number(x.MinXP)) throw new Error('Pertandingan ini perlukan ' + x.MinXP + ' XP. XP anda: ' + myXp + '. Teruskan berlatih!');
  }
  upsert_('Penyertaan', { PID: newId_('P'), TournID: x.TournID, StudentID: me.StudentID, Status: 'Minat', TarikhMohon: now_() });
  return { done: true };
}

function cancelJoin_(b, s) {
  var n = deleteWhere_('Penyertaan', function (p) { return p.TournID === b.tournId && p.StudentID === s.sid && p.Status === 'Minat'; });
  if (!n) throw new Error('Tiada permohonan yang boleh dibatalkan');
  return { done: true };
}

function driveFolder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('DRIVE_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('KAGE - Hantaran Latihan (PERSENDIRIAN)');
  p.setProperty('DRIVE_FOLDER_ID', f.getId());
  return f;
}

function submitSS_(b, s) {
  var ctx = loadCtx_();
  var me = myStudent_(ctx, s);
  var l = ctx.latihan.filter(function (v) { return v.LatihanID === b.latihanId; })[0];
  if (!l) throw new Error('Latihan tidak dijumpai');
  if (l.Divisyen !== 'SEMUA' && l.Divisyen !== me.Divisyen) throw new Error('Latihan ini bukan untuk divisyen anda');
  var prev = ctx.hantaran.filter(function (h) { return h.LatihanID === l.LatihanID && h.StudentID === me.StudentID; })[0];
  if (prev && prev.Status === 'Lulus') throw new Error('Latihan ini sudah diluluskan');
  var m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+\/=]+)$/.exec(String(b.image || ''));
  if (!m) throw new Error('Fail mesti gambar (JPG/PNG/WEBP)');
  if (m[3].length > 7 * 1024 * 1024) throw new Error('Gambar terlalu besar (maks ~5MB)');
  var ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  var name = l.LatihanID + '_' + (me.IGN || me.StudentID).replace(/[^\w-]/g, '') + '_' + fmt_(new Date(), 'yyyyMMdd-HHmm') + '.' + ext;
  var file = driveFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(m[3]), m[1], name));
  if (prev && prev.FileID) { try { DriveApp.getFileById(prev.FileID).setTrashed(true); } catch (e) { /* abaikan */ } }
  upsert_('Hantaran', {
    HID: prev ? prev.HID : newId_('H'), LatihanID: l.LatihanID, StudentID: me.StudentID, FileID: file.getId(),
    Catatan: String(b.catatan || '').slice(0, 300), Status: 'Menunggu', TarikhHantar: now_(), DisemakOleh: '', KomenJurulatih: ''
  });
  return { done: true };
}

/* ============================== ADMIN ============================== */

function adminData_(b, s) {
  var ctx = loadCtx_();
  var stats = computeStats_(ctx);
  var sc = scope_(s);
  if (sc) {
    // Pengurus divisyen: hanya data divisyen sendiri (pertandingan/latihan SEMUA turut dipapar)
    var mine = {};
    ctx.pelajar = ctx.pelajar.filter(function (p) { if (p.Divisyen === sc) { mine[p.StudentID] = 1; return true; } return false; });
    ['penyertaan', 'hantaran', 'sekatan'].forEach(function (k) { ctx[k] = ctx[k].filter(function (r) { return mine[r.StudentID]; }); });
    ctx.pertandingan = ctx.pertandingan.filter(function (t) { return inDiv_(s, t.Divisyen); });
    ctx.latihan = ctx.latihan.filter(function (l) { return inDiv_(s, l.Divisyen); });
    ctx.pasukan = ctx.pasukan.filter(function (t) { return t.Divisyen === sc; });
  }
  var byId = {};
  ctx.pelajar.forEach(function (p) { byId[p.StudentID] = p; });
  function ign(id) { return byId[id] ? byId[id].IGN : (id === 'DIPADAM' ? '(dipadam)' : id); }
  var latById = {};
  ctx.latihan.forEach(function (l) { latById[l.LatihanID] = l; });
  return {
    role: s.role, xpLaporan: { menonjol: Number(settings_().XP_MENONJOL) || 0, mvp: Number(settings_().XP_MVP_LATIHAN) || 0 },
    students: ctx.pelajar.map(function (p) {
      var c = pick_(p, ['StudentID', 'NamaPenuh', 'Divisyen', 'IGN', 'Role', 'RankTertinggi', 'Kelas', 'Status', 'ConsentIbuBapa']);
      c.Tingkatan = tingkatanOf_(p);
      c.GameID = p.GameID;
      c.ProfilKunci = p.ProfilKunci || '';
      var x = stats[p.StudentID] || { xp: 0, streak: 0 };
      c.xp = x.xp; c.level = levelOf_(x.xp).name; c.streak = x.streak || 0;
      c.eligible = eligibility_(p, ctx.sekatan).eligible;
      return c;
    }),
    pertandingan: ctx.pertandingan.map(strip_),
    penyertaan: ctx.penyertaan.map(function (p) {
      var c = strip_(p); c.IGN = ign(p.StudentID); c.NamaPenuh = byId[p.StudentID] ? byId[p.StudentID].NamaPenuh : '';
      c.eligible = byId[p.StudentID] ? eligibility_(byId[p.StudentID], ctx.sekatan).eligible : false;
      return c;
    }),
    latihan: ctx.latihan.map(strip_),
    hantaran: ctx.hantaran.map(function (h) {
      var c = strip_(h); c.IGN = ign(h.StudentID);
      c.Tajuk = latById[h.LatihanID] ? latById[h.LatihanID].Tajuk : '?';
      c.Divisyen = byId[h.StudentID] ? byId[h.StudentID].Divisyen : '';
      c.url = h.FileID ? 'https://drive.google.com/file/d/' + h.FileID + '/view' : '';
      return c;
    }),
    pasukan: ctx.pasukan.map(strip_),
    sekatan: ctx.sekatan.map(function (x) { var c = strip_(x); c.IGN = ign(x.StudentID); return c; }),
    organisasi: ctx.organisasi.map(strip_),
    media: galleryMeta_(rows_('Media').filter(function (m) { return m.Jenis !== 'Pemain' || stuIn_(s, m.RujukanID); }), ctx.pertandingan, true).map(function (m) {
      if (m.Jenis === 'Pemain') m.IGN = ign(m.RujukanID);
      return m;
    }),
    akademik: s.role === 'superadmin' ? rows_('Akademik').map(strip_) : [],
    permohonanBaru: s.role === 'superadmin' ? rows_('Permohonan').filter(function (a) { return a.Status === 'Baru'; }).length : 0,
    fbBaru: rows_('MaklumBalas').filter(function (f) { return f.Status === 'Baru' && stuIn_(s, f.StudentID); }).length,
    senarai: { MLBB: senarai_('MLBB'), PUBG: senarai_('PUBG'), EFOOTBALL: senarai_('EFOOTBALL') },
    div: sc,
    laporanBelum: reportsPending_(s),
    cadanganBaru: rows_('CadanganSkuad').filter(function (c) { return c.Status === 'Menunggu' && inDiv_(s, c.Divisyen); }).length
  };
}

var ENTITY_RULES = {
  Pertandingan: function (o) {
    req_(o.Nama, 'Nama pertandingan');
    oneOf_(o.Divisyen, DIVS_ALL, 'Divisyen');
    oneOf_(o.Status || 'Dibuka', ['Dibuka', 'Ditutup', 'Selesai'], 'Status');
    o.Status = o.Status || 'Dibuka';
    o.Awam = o.Awam === 'Ya' ? 'Ya' : 'Tidak';
    if (o.PaparPemain !== undefined) o.PaparPemain = o.PaparPemain === 'Tidak' ? 'Tidak' : 'Ya';
    if (o.Pencapaian !== undefined) oneOf_(o.Pencapaian, KEDUDUKAN, 'Pencapaian');
    if (o.MinXP !== undefined && o.MinXP !== '' && (isNaN(Number(o.MinXP)) || Number(o.MinXP) < 0)) throw new Error('XP minimum mesti nombor');
  },
  Latihan: function (o) {
    req_(o.Tajuk, 'Tajuk latihan');
    oneOf_(o.Divisyen, DIVS_ALL, 'Divisyen');
    var xp = Number(o.XP || 10);
    if (!(xp >= 0 && xp <= 100)) throw new Error('XP mesti 0-100');
    o.XP = String(xp);
  },
  Pasukan: function (o, ctx) {
    req_(o.NamaPasukan, 'Nama pasukan');
    oneOf_(o.Divisyen, DIVS, 'Divisyen');
    var ids = String(o.Ahli || '').split(',').map(function (v) { return v.trim(); }).filter(String);
    var valid = {};
    ctx.pelajar.forEach(function (p) { valid[p.StudentID] = p; });
    ids.forEach(function (id) {
      if (!valid[id]) throw new Error('ID pelajar tidak sah: ' + id);
      if (valid[id].Divisyen !== o.Divisyen) throw new Error((valid[id].IGN || id) + ' bukan ahli divisyen ' + o.Divisyen);
    });
    var cap = teamCap_(o.Divisyen);
    if (ids.length > cap) throw new Error('Maksimum ' + cap + ' ahli untuk ' + o.Divisyen + ' (' + (cap - 1) + ' + 1 simpanan)');
    if (o.Jenis === 'Kumpulan') {
      // seorang pemain hanya dalam satu kumpulan tetap
      rows_('Pasukan').forEach(function (t) {
        if (t.TeamID === o.TeamID || t.Jenis !== 'Kumpulan' || t.Divisyen !== o.Divisyen) return;
        var other = String(t.Ahli || '').split(',');
        ids.forEach(function (id) { if (other.indexOf(id) >= 0) throw new Error((valid[id].IGN || id) + ' sudah dalam ' + t.NamaPasukan); });
      });
    }
    if (o.Kapten && ids.indexOf(o.Kapten) < 0) o.Kapten = '';
    o.Ahli = ids.join(',');
  },
  Sekatan: function (o, ctx, s) {
    req_(o.StudentID, 'Pelajar');
    if (!ctx.pelajar.some(function (p) { return p.StudentID === o.StudentID; })) throw new Error('Pelajar tidak sah');
    req_(o.Kategori, 'Kategori');
    o.Aktif = o.Aktif === 'Tidak' ? 'Tidak' : 'Ya';
    o.TarikhMula = o.TarikhMula || today_();
    o.DitetapkanOleh = s.u;
  },
  Organisasi: function (o) { req_(o.Jawatan, 'Jawatan'); req_(o.Nama, 'Nama'); },
  Akademik: function (o) { req_(o.Tajuk, 'Perkara'); }
};
var ENTITY_PREFIX = { Pertandingan: 'T', Latihan: 'L', Pasukan: 'PS', Sekatan: 'S', Organisasi: 'O', Akademik: 'A' };
var ENTITY_ROLES = { Akademik: ['superadmin'] }; // entiti sulit: superadmin sahaja

function entityGuard_(ent, s) {
  if (!ENTITY_RULES[ent]) throw new Error('Entiti tidak sah');
  if (ENTITY_ROLES[ent] && ENTITY_ROLES[ent].indexOf(s.role) < 0) throw new Error('Forbidden: anda tiada akses');
  if (ent === 'Organisasi' && scope_(s)) throw new Error('Forbidden: carta organisasi diurus guru penasihat');
}

/** Skop divisyen + peraturan Skuad Utama untuk satu rekod entiti (lama atau baharu). */
function entityScope_(ent, o, s) {
  if (!o) return;
  if (ent === 'Pertandingan' || ent === 'Latihan' || ent === 'Pasukan') needDiv_(s, o.Divisyen);
  if (ent === 'Sekatan') needStu_(s, o.StudentID);
  // Skuad Utama: pengurus hanya boleh mencadang, guru penasihat yang luluskan
  if (ent === 'Pasukan' && o.Jenis === 'Skuad Utama' && s.role !== 'superadmin') throw new Error('Skuad Utama ditukar melalui cadangan pengurus. Guru penasihat akan luluskan.');
}

function saveEntity_(b, s) {
  var ent = b.entity;
  entityGuard_(ent, s);
  var key = SHEETS[ent][0];
  var o = {};
  SHEETS[ent].forEach(function (k) { if (b.data && b.data[k] !== undefined) o[k] = String(b.data[k]); });
  var ctx = { pelajar: rows_('Pelajar') };
  ENTITY_RULES[ent](o, ctx, s);
  var old = o[key] ? rows_(ent).filter(function (r) { return r[key] === o[key]; })[0] : null;
  entityScope_(ent, old, s);
  entityScope_(ent, old ? Object.assign({}, strip_(old), o) : o, s);
  if (!o[key]) o[key] = newId_(ENTITY_PREFIX[ent]);
  upsert_(ent, o);
  audit_(s.u, 'SAVE_' + ent.toUpperCase(), o[key]);
  return { id: o[key] };
}

function deleteEntity_(b, s) {
  var ent = b.entity;
  entityGuard_(ent, s);
  var key = SHEETS[ent][0];
  entityScope_(ent, rows_(ent).filter(function (r) { return r[key] === String(b.id); })[0], s);
  var n = deleteWhere_(ent, function (r) { return r[key] === String(b.id); });
  if (ent === 'Pertandingan') { deleteWhere_('Penyertaan', function (r) { return r.TournID === String(b.id); }); deleteWhere_('Lineup', function (r) { return r.TournID === String(b.id); }); }
  if (ent === 'Latihan') deleteWhere_('Hantaran', function (r) { return r.LatihanID === String(b.id); });
  audit_(s.u, 'DELETE_' + ent.toUpperCase(), b.id);
  return { deleted: n };
}

var KEDUDUKAN = ['', 'Juara', 'Naib Johan', 'Tempat Ketiga', 'Tempat Keempat', 'Top 8', 'Peringkat Kumpulan', 'Penyertaan'];

function setPenyertaan_(b, s) {
  var p = rows_('Penyertaan').filter(function (r) { return r.PID === b.pid; })[0];
  if (!p) throw new Error('Rekod penyertaan tidak dijumpai');
  needStu_(s, p.StudentID);
  var o = { PID: p.PID };
  if (b.Status !== undefined) o.Status = oneOf_(b.Status, ['Minat', 'Diluluskan', 'Ditolak', 'Selesai'], 'Status');
  if (b.Kedudukan !== undefined) o.Kedudukan = oneOf_(b.Kedudukan, KEDUDUKAN, 'Kedudukan');
  ['Skor', 'Pasukan', 'Catatan'].forEach(function (k) { if (b[k] !== undefined) o[k] = String(b[k]).slice(0, 200); });
  if (b.Kapten !== undefined) o.Kapten = b.Kapten === 'Ya' ? 'Ya' : '';
  if (b.Kebenaran !== undefined) {
    o.Kebenaran = b.Kebenaran === 'Ya' ? 'Ya' : '';
    o.TarikhKebenaran = o.Kebenaran === 'Ya' ? (p.Kebenaran === 'Ya' && p.TarikhKebenaran ? p.TarikhKebenaran : today_()) : '';
  }
  // Kebenaran ibu bapa disahkan untuk setiap pertandingan, sebelum pemain diluluskan
  var keb = o.Kebenaran !== undefined ? o.Kebenaran : p.Kebenaran;
  if (o.Status === 'Diluluskan' && keb !== 'Ya') throw new Error('Rekod borang kebenaran ibu bapa untuk pertandingan ini dahulu sebelum meluluskan pemain');
  var st = o.Status || p.Status;
  if (o.Kapten === 'Ya' && st !== 'Diluluskan' && st !== 'Selesai') throw new Error('Kapten pertandingan mesti pemain yang sudah diluluskan');
  if (o.Kapten === undefined && st !== 'Diluluskan' && st !== 'Selesai' && p.Kapten === 'Ya') o.Kapten = '';
  upsert_('Penyertaan', o);
  if (o.Kapten === 'Ya') {
    // seorang kapten sahaja bagi setiap pasukan dalam pertandingan yang sama
    var pas = o.Pasukan !== undefined ? o.Pasukan : p.Pasukan;
    rows_('Penyertaan').forEach(function (r) {
      if (r.TournID === p.TournID && r.PID !== p.PID && r.Kapten === 'Ya' && String(r.Pasukan || '') === String(pas || '')) upsert_('Penyertaan', { PID: r.PID, Kapten: '' });
    });
  }
  audit_(s.u, 'SET_PENYERTAAN', p.PID + ' ' + (o.Status || '') + ' ' + (o.Kedudukan || '') + (o.Kebenaran !== undefined ? ' kebenaran=' + (o.Kebenaran || 'Belum') : ''));
  return { done: true };
}

function addPenyertaan_(b, s) {
  var tour = rows_('Pertandingan').filter(function (x) { return x.TournID === b.tournId; })[0];
  if (!tour) throw new Error('Pertandingan tidak dijumpai');
  if (!inDiv_(s, tour.Divisyen)) throw new Error('Forbidden: pertandingan divisyen lain');
  var ids = [].concat(b.studentIds || []);
  ids.forEach(function (id) { needStu_(s, String(id)); });
  var pel = {};
  rows_('Pelajar').forEach(function (p) { pel[p.StudentID] = p; });
  var existing = rows_('Penyertaan').filter(function (p) { return p.TournID === tour.TournID; }).map(function (p) { return p.StudentID; });
  var added = 0;
  ids.forEach(function (id) {
    if (!pel[id] || existing.indexOf(id) >= 0) return;
    // tanpa kebenaran ibu bapa, pemain ditambah sebagai Minat (menunggu borang)
    var keb = b.kebenaran === true || b.kebenaran === 'Ya';
    upsert_('Penyertaan', { PID: newId_('P'), TournID: tour.TournID, StudentID: id, Status: keb ? 'Diluluskan' : 'Minat', TarikhMohon: now_(), Kebenaran: keb ? 'Ya' : '', TarikhKebenaran: keb ? today_() : '' });
    added++;
  });
  audit_(s.u, 'ADD_PENYERTAAN', tour.TournID + ' +' + added);
  return { added: added };
}

function reviewSS_(b, s) {
  var h = rows_('Hantaran').filter(function (r) { return r.HID === b.hid; })[0];
  if (!h) throw new Error('Hantaran tidak dijumpai');
  needStu_(s, h.StudentID);
  upsert_('Hantaran', {
    HID: h.HID, Status: oneOf_(b.Status, ['Lulus', 'Ditolak', 'Menunggu'], 'Status'),
    DisemakOleh: s.u, KomenJurulatih: String(b.komen || '').slice(0, 300)
  });
  return { done: true };
}

/* ============================== SUPERADMIN ============================== */

function studentsFull_(b, s) {
  var list = rows_('Pelajar').map(function (p) {
    var c = strip_(p);
    c.Tingkatan = String(tingkatanOf_(p) || '');
    var a = ageFromIC(p.IC);
    c.Umur = a ? a.years + ' tahun ' + a.months + ' bulan' : '';
    c.TarikhLahir = a ? a.dob : '';
    return c;
  });
  audit_(s.u, 'VIEW_STUDENTS_FULL', list.length + ' rekod');
  return list;
}

function normalizeStudent_(d) {
  var o = {};
  SHEETS.Pelajar.forEach(function (k) { if (d[k] !== undefined && d[k] !== null) o[k] = String(d[k]).trim(); });
  req_(o.NamaPenuh, 'Nama penuh');
  oneOf_(o.Divisyen, DIVS, 'Divisyen');
  o.NamaPenuh = o.NamaPenuh.toUpperCase();
  if (o.IC) o.IC = normalizeIC_(o.IC);
  ['TelPelajar', 'TelIbuBapa'].forEach(function (k) {
    if (o[k] && !/^\+?[0-9][0-9\s-]{8,14}$/.test(o[k])) throw new Error('No. telefon tidak sah: ' + o[k]);
  });
  if (o.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.Email)) throw new Error('Emel tidak sah');
  o.Status = o.Status === 'Alumni' ? 'Alumni' : 'Aktif';
  if (o.Status === 'Aktif') o.TarikhAlumni = '';
  if (o.Tingkatan !== undefined && o.Tingkatan !== '') oneOf_(String(o.Tingkatan), ['1', '2', '3', '4', '5'], 'Tingkatan');
  o.ConsentIbuBapa = o.ConsentIbuBapa === 'Ya' ? 'Ya' : 'Tidak';
  if (o.ConsentIbuBapa === 'Ya' && !o.TarikhConsent) o.TarikhConsent = today_();
  if (o.TarikhConsent && !/^\d{4}-\d{2}-\d{2}$/.test(o.TarikhConsent)) throw new Error('Tarikh kebenaran mesti YYYY-MM-DD');
  ['NamaPenuh', 'IGN', 'GameID', 'Kelas', 'Role', 'RankTertinggi', 'Email'].forEach(function (k) { if (o[k]) o[k] = o[k].slice(0, 120); });
  if (o.Catatan) o.Catatan = o.Catatan.slice(0, 500);
  return o;
}

function saveStudent_(b, s) {
  var o = normalizeStudent_(b.data || {});
  var all = rows_('Pelajar');
  if (o.IC && all.some(function (p) { return p.IC === o.IC && p.StudentID !== o.StudentID; })) throw new Error('No. IC sudah didaftarkan');
  var created = null;
  if (!o.StudentID) {
    var max = 0;
    all.forEach(function (p) { var n = Number(String(p.StudentID).replace(/\D/g, '')); if (n > max) max = n; });
    o.StudentID = 'KG' + ('000' + (max + 1)).slice(-4);
    o.TarikhDaftar = today_();
    upsert_('Pelajar', o);
    created = createUser_({ Username: o.StudentID, Role: 'pelajar', StudentID: o.StudentID, NamaPaparan: o.IGN || o.NamaPenuh.split(' ')[0] }, s.u);
  } else {
    var prev = all.filter(function (p) { return p.StudentID === o.StudentID; })[0];
    if (!prev) throw new Error('Pelajar tidak dijumpai');
    if (o.Status === 'Alumni') o.TarikhAlumni = prev.Status === 'Alumni' && prev.TarikhAlumni ? prev.TarikhAlumni : today_();
    upsert_('Pelajar', o);
    var users = rows_('Users').filter(function (u) { return u.StudentID === o.StudentID; });
    users.forEach(function (u) {
      upsert_('Users', { Username: u.Username, Aktif: o.Status === 'Alumni' ? 'Tidak' : 'Ya', NamaPaparan: o.IGN || u.NamaPaparan });
      if (o.Status === 'Alumni') revokeSessions_(u.Username);
    });
    if (o.Status === 'Alumni') cleanTeams_();
  }
  audit_(s.u, created ? 'CREATE_STUDENT' : 'UPDATE_STUDENT', o.StudentID);
  return { StudentID: o.StudentID, created: created };
}

/** Hak PDPA untuk dipadam: buang data peribadi, kekalkan rekod pencapaian kelab tanpa identiti. */
function deleteStudent_(b, s) {
  var id = String(b.studentId || '');
  if (!rows_('Pelajar').some(function (p) { return p.StudentID === id; })) throw new Error('Pelajar tidak dijumpai');
  rows_('Hantaran').forEach(function (h) {
    if (h.StudentID === id && h.FileID) { try { DriveApp.getFileById(h.FileID).setTrashed(true); } catch (e) { /* abaikan */ } }
  });
  revokeStudentSessions_(id);
  deleteWhere_('Hantaran', function (h) { return h.StudentID === id; });
  deleteWhere_('Peperiksaan', function (e) { return e.StudentID === id; });
  deleteWhere_('Kehadiran', function (k) { return k.StudentID === id; });
  deleteWhere_('ScrimStat', function (k) { return k.StudentID === id; });
  deleteWhere_('Disiplin', function (k) { return k.StudentID === id; });
  deleteWhere_('MaklumBalas', function (k) { return k.StudentID === id; });
  deleteWhere_('CadanganSkuad', function (k) { return k.StudentID === id; });
  rows_('Permohonan').forEach(function (a) { if (a.StudentID === id) deleteApplication_({ id: a.AppID }, s); });
  rows_('Media').forEach(function (m) { if (m.Jenis === 'Pemain' && m.RujukanID === id) removeMedia_(m); });
  deleteWhere_('Sekatan', function (x) { return x.StudentID === id; });
  deleteWhere_('Users', function (u) { return u.StudentID === id; });
  deleteWhere_('Pelajar', function (p) { return p.StudentID === id; });
  deleteWhere_('Penyertaan', function (p) { return p.StudentID === id && p.Status !== 'Selesai'; });
  rows_('Penyertaan').forEach(function (p) { if (p.StudentID === id) upsert_('Penyertaan', { PID: p.PID, StudentID: 'DIPADAM' }); });
  cleanTeams_();
  audit_(s.u, 'DELETE_STUDENT', id);
  return { done: true };
}

function exportTournament_(b, s) {
  var tour = rows_('Pertandingan').filter(function (x) { return x.TournID === b.tournId; })[0];
  if (!tour) throw new Error('Pertandingan tidak dijumpai');
  var statuses = b.includeMinat ? ['Minat', 'Diluluskan', 'Selesai'] : ['Diluluskan', 'Selesai'];
  var pel = {};
  rows_('Pelajar').forEach(function (p) { pel[p.StudentID] = p; });
  var out = rows_('Penyertaan').filter(function (p) { return p.TournID === tour.TournID && statuses.indexOf(p.Status) >= 0 && pel[p.StudentID]; })
    .map(function (p) {
      var x = pel[p.StudentID], a = ageFromIC(x.IC);
      return {
        Pasukan: p.Pasukan, NamaPenuh: x.NamaPenuh, IGN: x.IGN, GameID: x.GameID, Role: x.Role, RankTertinggi: x.RankTertinggi,
        IC: x.IC, TarikhLahir: a ? a.dob : '', Umur: a ? a.years + ' tahun ' + a.months + ' bulan' : '', Kelas: x.Kelas,
        TelPelajar: x.TelPelajar, TelIbuBapa: x.TelIbuBapa, Email: x.Email, Status: p.Status,
        Kebenaran: p.Kebenaran === 'Ya' ? 'Ya (' + p.TarikhKebenaran + ')' : 'Belum'
      };
    });
  audit_(s.u, 'EXPORT_TOURNAMENT', tour.Nama + ' (' + out.length + ' pelajar)');
  return { tournament: tour.Nama, rows: out };
}

function listUsers_() {
  return rows_('Users').map(function (u) { return pick_(u, ['Username', 'Role', 'StudentID', 'NamaPaparan', 'MustChange', 'Aktif', 'LastLogin', 'Divisyen']); });
}

function saveUser_(b, s) {
  var d = b.data || {};
  var users = rows_('Users');
  var existing = users.filter(function (u) { return u.Username === String(d.Username || '').toUpperCase(); })[0];
  if (!existing) {
    if (['admin', 'superadmin'].indexOf(d.Role) < 0) throw new Error('Akaun pelajar dicipta melalui tab Pelajar');
    var cr = createUser_({ Username: d.Username, Role: d.Role, NamaPaparan: d.NamaPaparan }, s.u);
    if (d.Role === 'admin' && d.Divisyen) upsert_('Users', { Username: cr.username, Divisyen: oneOf_(d.Divisyen, [''].concat(DIVS), 'Divisyen') });
    return { created: cr };
  }
  var o = { Username: existing.Username };
  if (d.NamaPaparan !== undefined) o.NamaPaparan = d.NamaPaparan;
  if (d.Aktif !== undefined) o.Aktif = d.Aktif === 'Ya' ? 'Ya' : 'Tidak';
  if (d.Role !== undefined && existing.Role !== 'pelajar') o.Role = oneOf_(d.Role, ['admin', 'superadmin'], 'Peranan');
  if (d.Divisyen !== undefined && existing.Role !== 'pelajar') o.Divisyen = oneOf_(String(d.Divisyen || ''), [''].concat(DIVS), 'Divisyen');
  var supersLeft = users.filter(function (u) {
    var role = u.Username === o.Username ? (o.Role || u.Role) : u.Role;
    var aktif = u.Username === o.Username ? (o.Aktif || u.Aktif) : u.Aktif;
    return role === 'superadmin' && aktif === 'Ya';
  }).length;
  if (supersLeft === 0) throw new Error('Mesti ada sekurang-kurangnya seorang superadmin aktif');
  upsert_('Users', o);
  if ((o.Aktif && o.Aktif !== existing.Aktif) || (o.Role && o.Role !== existing.Role) || (o.Divisyen !== undefined && o.Divisyen !== (existing.Divisyen || ''))) revokeSessions_(o.Username);
  audit_(s.u, 'UPDATE_USER', o.Username);
  return { done: true };
}

function auditLog_() {
  return rows_('Audit').slice(-300).reverse().map(strip_);
}

/* ============================== MEDIA: GALERI & FOTO PEMAIN ==============================
 * Fail penuh disimpan dalam Drive (TIDAK dikongsi). Thumbnail kecil (data URL) disimpan
 * dalam tab MediaThumb supaya portal boleh papar dengan cepat tanpa buka akses Drive.
 * Foto pemain tidak pernah dipaparkan di laman awam. Gambar pertandingan hanya keluar di
 * laman awam jika Awam = Ya. */

function mediaFolder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('MEDIA_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('KAGE - Galeri & Foto Pemain (PERSENDIRIAN)');
  p.setProperty('MEDIA_FOLDER_ID', f.getId());
  return f;
}

function parseImg_(d, maxLen, label) {
  var str = String(d || '');
  var m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+\/=]+)$/.exec(str);
  if (!m) throw new Error(label + ' mesti gambar JPG/PNG/WEBP');
  if (str.length > maxLen) throw new Error(label + ' terlalu besar');
  return { mime: m[1], ext: m[2] === 'jpeg' ? 'jpg' : m[2], b64: m[3] };
}

function galleryMeta_(media, tours, all) {
  var tn = {};
  tours.forEach(function (t) { tn[t.TournID] = t; });
  return media.filter(function (m) { return all || m.Jenis === 'Pertandingan'; })
    .map(function (m) {
      var c = pick_(m, ['MediaID', 'Jenis', 'RujukanID', 'Tajuk', 'Awam', 'Tarikh', 'Kategori']);
      var t = tn[m.RujukanID];
      c.Pertandingan = t ? t.Nama : '';
      c.TarikhPertandingan = t ? t.TarikhMula : '';
      return c;
    }).sort(function (a, b) { return (b.TarikhPertandingan || b.Tarikh) < (a.TarikhPertandingan || a.Tarikh) ? -1 : 1; });
}

function mediaScope_(s, jenis, ref) {
  if (!scope_(s) || !ref) return;
  if (jenis === 'Pemain') needStu_(s, ref);
  if (jenis === 'Scrim') { var x = rows_('Scrim').filter(function (r) { return r.ScrimID === ref; })[0]; if (x) needDiv_(s, x.Divisyen); }
  if (jenis === 'Pertandingan') { var t = rows_('Pertandingan').filter(function (r) { return r.TournID === ref; })[0]; if (t && !inDiv_(s, t.Divisyen)) throw new Error('Forbidden: pertandingan divisyen lain'); }
}

function removeMedia_(m) {
  if (m.FileID) { try { DriveApp.getFileById(m.FileID).setTrashed(true); } catch (e) { /* abaikan */ } }
  deleteWhere_('Media', function (r) { return r.MediaID === m.MediaID; });
  deleteWhere_('MediaThumb', function (r) { return r.MediaID === m.MediaID; });
  try { CacheService.getScriptCache().remove('th_' + m.MediaID); } catch (e) { /* abaikan */ }
}

function uploadMedia_(b, s) {
  var jenis = oneOf_(b.jenis, ['Pemain', 'Pertandingan', 'Scrim', 'Resit'], 'Jenis');
  var ref = String(b.rujukan || '');
  mediaScope_(s, jenis, ref);
  if (jenis === 'Pemain') {
    if (!rows_('Pelajar').some(function (p) { return p.StudentID === ref; })) throw new Error('Pilih pemain');
  } else if (jenis === 'Scrim') {
    if (!rows_('Scrim').some(function (x) { return x.ScrimID === ref; })) throw new Error('Scrim tidak sah');
  } else if (jenis === 'Resit') {
    if (s.role !== 'superadmin') throw new Error('Forbidden: anda tiada akses');
    if (!rows_('Kewangan').some(function (x) { return x.TxID === ref; })) throw new Error('Transaksi tidak sah');
  } else if (ref && !rows_('Pertandingan').some(function (t) { return t.TournID === ref; })) {
    throw new Error('Pertandingan tidak sah');
  }
  var full = parseImg_(b.full, 7 * 1024 * 1024, 'Gambar');
  parseImg_(b.thumb, 49000, 'Thumbnail');
  var id = newId_('M');
  var file = mediaFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(full.b64), full.mime, jenis + '_' + (ref || 'umum') + '_' + id + '.' + full.ext));
  if (jenis === 'Pemain') {
    rows_('Media').forEach(function (m) { if (m.Jenis === 'Pemain' && m.RujukanID === ref) removeMedia_(m); });
  }
  upsert_('Media', {
    MediaID: id, Jenis: jenis, RujukanID: ref, Tajuk: String(b.tajuk || '').slice(0, 200), FileID: file.getId(),
    Awam: jenis === 'Pertandingan' && b.awam === 'Ya' && s.role === 'superadmin' ? 'Ya' : 'Tidak', DimuatNaikOleh: s.u, Tarikh: now_(),
    Kategori: jenis === 'Pertandingan' ? oneOf_(b.kategori || 'Aktiviti', MEDIA_KATEGORI, 'Kategori') : ''
  });
  upsert_('MediaThumb', { MediaID: id, Data: b.thumb });
  audit_(s.u, 'UPLOAD_MEDIA', jenis + ' ' + (ref || '') + ' ' + id);
  return { MediaID: id };
}

function updateMedia_(b, s) {
  var m = rows_('Media').filter(function (r) { return r.MediaID === b.id; })[0];
  if (!m) throw new Error('Gambar tidak dijumpai');
  mediaScope_(s, m.Jenis, m.RujukanID);
  if (b.rujukan !== undefined && m.Jenis === 'Pertandingan') mediaScope_(s, m.Jenis, String(b.rujukan));
  var o = { MediaID: m.MediaID };
  if (b.tajuk !== undefined) o.Tajuk = String(b.tajuk).slice(0, 200);
  if (b.awam !== undefined) {
    if (b.awam === 'Ya' && s.role !== 'superadmin') throw new Error('Hanya superadmin boleh terbitkan gambar ke laman awam');
    o.Awam = m.Jenis === 'Pertandingan' && b.awam === 'Ya' ? 'Ya' : 'Tidak';
  }
  if (b.rujukan !== undefined && m.Jenis === 'Pertandingan') o.RujukanID = String(b.rujukan);
  if (b.kategori !== undefined && m.Jenis === 'Pertandingan') o.Kategori = oneOf_(b.kategori, MEDIA_KATEGORI, 'Kategori');
  upsert_('Media', o);
  return { done: true };
}

function deleteMedia_(b, s) {
  var m = rows_('Media').filter(function (r) { return r.MediaID === b.id; })[0];
  if (!m) throw new Error('Gambar tidak dijumpai');
  mediaScope_(s, m.Jenis, m.RujukanID);
  removeMedia_(m);
  audit_(s.u, 'DELETE_MEDIA', m.MediaID);
  return { done: true };
}

function mediaThumbs_(b) {
  var want = {};
  [].concat(b.ids || []).slice(0, 80).forEach(function (id) { want[String(id)] = 1; });
  // Setiap thumbnail dicache berasingan: elak baca seluruh tab MediaThumb (boleh beberapa MB) setiap kali
  var ids = Object.keys(want), out = {}, c = CacheService.getScriptCache(), miss = [];
  var got = {};
  try { got = c.getAll(ids.map(function (id) { return 'th_' + id; })); } catch (e) { got = {}; }
  ids.forEach(function (id) { if (got['th_' + id]) out[id] = got['th_' + id]; else miss.push(id); });
  if (miss.length) {
    var put = {};
    rows_('MediaThumb').forEach(function (r) { if (want[r.MediaID] && !out[r.MediaID]) { out[r.MediaID] = r.Data; put['th_' + r.MediaID] = r.Data; } });
    try { if (Object.keys(put).length) c.putAll(put, CACHE_TTL); } catch (e) { /* abaikan */ }
  }
  return out;
}

function mediaFull_(b, s) {
  var m = rows_('Media').filter(function (r) { return r.MediaID === String(b.id || ''); })[0];
  if (!m) throw new Error('Gambar tidak dijumpai');
  if (!s && !(m.Jenis === 'Pertandingan' && m.Awam === 'Ya')) throw new Error('Gambar tidak dijumpai');
  var blob = DriveApp.getFileById(m.FileID).getBlob();
  return { data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()), Tajuk: m.Tajuk };
}

function publicGallery_() {
  var media = rows_('Media').filter(function (m) { return m.Jenis === 'Pertandingan' && m.Awam === 'Ya'; });
  var list = galleryMeta_(media, rows_('Pertandingan'), false).slice(0, 200);
  var th = mediaThumbs_({ ids: list.slice(0, 24).map(function (m) { return m.MediaID; }) });
  return list.map(function (m) {
    return { MediaID: m.MediaID, RujukanID: m.RujukanID, Kategori: m.Kategori, Tajuk: m.Tajuk, Pertandingan: m.Pertandingan, TarikhPertandingan: m.TarikhPertandingan, thumb: th[m.MediaID] || '' };
  });
}

/** Thumbnail untuk laman awam: hanya gambar pertandingan yang ditanda Awam. */
function publicThumbs_(b) {
  var ok = {};
  rows_('Media').forEach(function (m) { if (m.Jenis === 'Pertandingan' && m.Awam === 'Ya') ok[m.MediaID] = 1; });
  var ids = [].concat(b.ids || []).filter(function (id) { return ok[id]; });
  return mediaThumbs_({ ids: ids });
}

var MEDIA_KATEGORI = ['Pencapaian', 'Keputusan', 'Hebahan', 'Aktiviti'];

/* ============================== PERMOHONAN AHLI BARU ============================== */

function submitApplication_(b) {
  if (b.website) throw new Error('Permohonan tidak sah'); // honeypot anti-bot
  var c = CacheService.getScriptCache();
  var n = Number(c.get('app_count') || 0);
  if (n >= 40) throw new Error('Terlalu banyak permohonan buat masa ini. Cuba lagi dalam sejam.');
  var pending = rows_('Permohonan').filter(function (a) { return a.Status === 'Baru'; }).length;
  if (pending >= 300) throw new Error('Pengambilan sedang penuh. Hubungi guru penasihat.');
  if (b.consent !== true && b.consent !== 'Ya') throw new Error('Sila tanda persetujuan notis privasi');
  var d = {
    NamaPenuh: req_(b.NamaPenuh, 'Nama penuh').toUpperCase().slice(0, 120),
    Tingkatan: oneOf_(String(b.Tingkatan || ''), ['1', '2', '3', '4', '5'], 'Tingkatan'),
    Kelas: String(b.Kelas || '').slice(0, 40),
    Divisyen: oneOf_(b.Divisyen, DIVS, 'Divisyen'),
    IGN: req_(b.IGN, 'IGN').slice(0, 40),
    GameID: req_(b.GameID, 'ID game').slice(0, 60),
    Role: String(b.Role || '').slice(0, 40), RankTertinggi: String(b.RankTertinggi || '').slice(0, 40),
    MatchPlayed: String(b.MatchPlayed || '').replace(/[^\d]/g, '').slice(0, 7),
    WinRate: String(b.WinRate || '').replace(/[^\d.]/g, '').slice(0, 5),
    HeroUtama: String(b.HeroUtama || '').slice(0, 120),
    TelPelajar: String(b.TelPelajar || '').trim(), TelIbuBapa: req_(b.TelIbuBapa, 'No. tel ibu bapa'),
    Email: String(b.Email || '').trim().slice(0, 120), Sebab: String(b.Sebab || '').slice(0, 600)
  };
  ['TelPelajar', 'TelIbuBapa'].forEach(function (k) {
    if (d[k] && !/^\+?[0-9][0-9\s-]{8,14}$/.test(d[k])) throw new Error('No. telefon tidak sah: ' + d[k]);
  });
  if (d.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.Email)) throw new Error('Emel tidak sah');
  var dup = rows_('Permohonan').some(function (a) {
    return a.Status !== 'Ditolak' && a.Divisyen === d.Divisyen && a.IGN.toLowerCase() === d.IGN.toLowerCase();
  });
  if (dup) throw new Error('Permohonan dengan IGN ini sudah diterima. Tunggu makluman guru penasihat.');
  var id = newId_('AP');
  if (b.ss) {
    var img = parseImg_(b.ss, 2 * 1024 * 1024, 'Screenshot');
    var f = appFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(img.b64), img.mime, id + '_profil.' + img.ext));
    d.FileSS = f.getId();
  }
  d.AppID = id; d.Tarikh = now_(); d.Status = 'Baru';
  upsert_('Permohonan', d);
  c.put('app_count', String(n + 1), 3600);
  return { AppID: id };
}

function appFolder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('APP_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('KAGE - Permohonan Ahli (PERSENDIRIAN)');
  p.setProperty('APP_FOLDER_ID', f.getId());
  return f;
}

function listApplications_(b, s) {
  audit_(s.u, 'VIEW_APPLICATIONS', '');
  return rows_('Permohonan').map(strip_).sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; });
}

function setApplication_(b, s) {
  var a = rows_('Permohonan').filter(function (r) { return r.AppID === b.id; })[0];
  if (!a) throw new Error('Permohonan tidak dijumpai');
  var o = { AppID: a.AppID };
  if (b.Status !== undefined) o.Status = oneOf_(b.Status, ['Baru', 'Tapisan', 'Ditolak'], 'Status');
  if (b.portalUrl && /^https:\/\/[^\s"'<>]+$/.test(String(b.portalUrl))) PropertiesService.getScriptProperties().setProperty('PORTAL_URL', String(b.portalUrl));
  if (b.Catatan !== undefined) o.Catatan = String(b.Catatan).slice(0, 300);
  upsert_('Permohonan', o);
  var emel = null;
  if (o.Status === 'Ditolak' && b.hantarEmel) emel = sendDecisionEmail_(a, 'Ditolak', null, s);
  return { done: true, emel: emel };
}

/** Emel makluman keputusan permohonan (tiada kata laluan dihantar melalui emel). */
function sendDecisionEmail_(a, status, studentId, s) {
  if (!a.Email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.Email)) return { sent: false, sebab: 'Tiada emel pemohon' };
  var cfg = settings_();
  var portal = String(b_portalUrl_() || '');
  var div = { MLBB: 'Mobile Legends: Bang Bang', PUBG: 'PUBG Mobile', EFOOTBALL: 'eFootball' }[a.Divisyen] || a.Divisyen;
  var nama = String(a.NamaPenuh || '').split(' ').slice(0, 2).join(' ');
  var body = String(status === 'Diterima' ? cfg.EMEL_TERIMA : cfg.EMEL_TOLAK)
    .replace(/\{NAMA\}/g, nama).replace(/\{IGN\}/g, a.IGN || '').replace(/\{DIVISYEN\}/g, div)
    .replace(/\{ID\}/g, studentId || '').replace(/\{PORTAL\}/g, portal);
  var subject = status === 'Diterima' ? 'Tahniah! Permohonan KAGE anda diterima' : 'Keputusan permohonan KAGE';
  try {
    MailApp.sendEmail({ to: a.Email, subject: subject, body: body, name: 'KAGE · Kelab Alagom E-Sports' });
  } catch (e) {
    return { sent: false, sebab: 'Gagal hantar: ' + e.message };
  }
  upsert_('Permohonan', { AppID: a.AppID, EmelDihantar: now_() + ' (' + status + ')' });
  audit_(s.u, 'EMAIL_DECISION', a.AppID + ' ' + status);
  return { sent: true, to: a.Email };
}

function b_portalUrl_() {
  return PropertiesService.getScriptProperties().getProperty('PORTAL_URL') || '';
}

function acceptApplication_(b, s) {
  var a = rows_('Permohonan').filter(function (r) { return r.AppID === b.id; })[0];
  if (!a) throw new Error('Permohonan tidak dijumpai');
  if (a.Status === 'Diterima') throw new Error('Permohonan ini sudah diterima');
  var data = {
    NamaPenuh: a.NamaPenuh, Divisyen: a.Divisyen, IGN: a.IGN, GameID: a.GameID, Role: a.Role, RankTertinggi: a.RankTertinggi,
    Kelas: a.Kelas, Tingkatan: a.Tingkatan, TelPelajar: a.TelPelajar, TelIbuBapa: a.TelIbuBapa, Email: a.Email,
    ConsentIbuBapa: 'Tidak', Status: 'Aktif', Catatan: 'Dari permohonan ' + a.AppID
  };
  var extra = b.data || {};
  ['IC', 'ConsentIbuBapa', 'TarikhConsent', 'Kelas', 'Tingkatan', 'Role'].forEach(function (k) { if (extra[k] !== undefined && extra[k] !== '') data[k] = extra[k]; });
  var r = saveStudent_({ data: data }, s);
  upsert_('Permohonan', { AppID: a.AppID, Status: 'Diterima', StudentID: r.StudentID });
  if (b.portalUrl && /^https:\/\/[^\s"'<>]+$/.test(String(b.portalUrl))) PropertiesService.getScriptProperties().setProperty('PORTAL_URL', String(b.portalUrl));
  if (b.hantarEmel) r.emel = sendDecisionEmail_(a, 'Diterima', r.StudentID, s);
  return r;
}

function deleteApplication_(b, s) {
  var a = rows_('Permohonan').filter(function (r) { return r.AppID === b.id; })[0];
  if (!a) throw new Error('Permohonan tidak dijumpai');
  if (a.FileSS) { try { DriveApp.getFileById(a.FileSS).setTrashed(true); } catch (e) { /* abaikan */ } }
  deleteWhere_('Permohonan', function (r) { return r.AppID === a.AppID; });
  audit_(s.u, 'DELETE_APPLICATION', a.AppID);
  return { done: true };
}

function applicationSS_(b) {
  var a = rows_('Permohonan').filter(function (r) { return r.AppID === b.id; })[0];
  if (!a || !a.FileSS) throw new Error('Tiada screenshot');
  var blob = DriveApp.getFileById(a.FileSS).getBlob();
  return { data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

/** Admin lihat SS latihan melalui portal (fail Drive kekal persendirian, tak perlu dikongsi). */
function viewSS_(b, s) {
  var h = rows_('Hantaran').filter(function (r) { return r.HID === String(b.hid || ''); })[0];
  if (!h || !h.FileID) throw new Error('Fail tidak dijumpai');
  needStu_(s, h.StudentID);
  var blob = DriveApp.getFileById(h.FileID).getBlob();
  return { data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

/* ============================== IMPORT PUKAL PELAJAR ==============================
 * dryRun = true: semak sahaja, tiada apa ditulis.
 * Ditulis sekali gus (batch) supaya laju; setiap baris divalidasi sama seperti borang. */
function importStudents_(b, s) {
  var input = [].concat(b.rows || []);
  if (!input.length) throw new Error('Tiada data');
  if (input.length > 150) throw new Error('Maksimum 150 pelajar setiap import. Pecahkan fail.');
  var existing = rows_('Pelajar');
  var icSeen = {}, ignSeen = {}, max = 0;
  existing.forEach(function (p) {
    if (p.IC) icSeen[p.IC] = p.StudentID;
    if (p.IGN) ignSeen[p.Divisyen + '|' + p.IGN.toLowerCase()] = p.StudentID;
    var n = Number(String(p.StudentID).replace(/\D/g, '')); if (n > max) max = n;
  });
  var results = [], good = [];
  input.forEach(function (raw, i) {
    var r = { row: i + 1, NamaPenuh: String(raw.NamaPenuh || ''), IGN: String(raw.IGN || '') };
    try {
      var d = {};
      Object.keys(raw || {}).forEach(function (k) { d[k] = raw[k]; });
      delete d.StudentID; delete d.Status; delete d.TarikhDaftar;
      d.Divisyen = String(d.Divisyen || '').toUpperCase().replace(/\s+/g, '').replace('E-FOOTBALL', 'EFOOTBALL');
      if (d.ConsentIbuBapa) d.ConsentIbuBapa = /^(ya|y|yes|1|true)$/i.test(String(d.ConsentIbuBapa)) ? 'Ya' : 'Tidak';
      var o = normalizeStudent_(d);
      if (o.IC && icSeen[o.IC]) throw new Error('IC sudah wujud (' + icSeen[o.IC] + ')');
      var ik = o.Divisyen + '|' + String(o.IGN || '').toLowerCase();
      if (o.IGN && ignSeen[ik]) throw new Error('IGN sudah wujud dalam divisyen ini (' + ignSeen[ik] + ')');
      if (o.IC) icSeen[o.IC] = 'baris ' + r.row;
      if (o.IGN) ignSeen[ik] = 'baris ' + r.row;
      r.ok = true; r.Divisyen = o.Divisyen;
      good.push({ r: r, o: o });
    } catch (e) { r.ok = false; r.error = e.message; }
    results.push(r);
  });
  if (b.dryRun) return { dryRun: true, results: results, ok: good.length, gagal: results.length - good.length };

  var ps = sh_('Pelajar'), us = sh_('Users');
  var pHead = ps.getRange(1, 1, 1, ps.getLastColumn()).getValues()[0].map(String);
  var uHead = us.getRange(1, 1, 1, us.getLastColumn()).getValues()[0].map(String);
  var pRows = [], uRows = [];
  good.forEach(function (g) {
    var o = g.o;
    o.StudentID = 'KG' + ('000' + (++max)).slice(-4);
    o.TarikhDaftar = today_(); o.Status = 'Aktif';
    var temp = tempPassword_(), salt = Utilities.getUuid();
    var u = { Username: o.StudentID, Role: 'pelajar', StudentID: o.StudentID, NamaPaparan: o.IGN || o.NamaPenuh.split(' ')[0], Salt: salt, Hash: hash_(temp, salt), MustChange: 'Ya', Aktif: 'Ya', LastLogin: '' };
    pRows.push(pHead.map(function (h) { return clean_(o[h] === undefined ? '' : o[h]); }));
    uRows.push(uHead.map(function (h) { return clean_(u[h] === undefined ? '' : u[h]); }));
    g.r.StudentID = o.StudentID; g.r.tempPassword = temp;
  });
  if (pRows.length) {
    ps.getRange(ps.getLastRow() + 1, 1, pRows.length, pHead.length).setValues(pRows);
    us.getRange(us.getLastRow() + 1, 1, uRows.length, uHead.length).setValues(uRows);
    bumpCache_('Pelajar');
  }
  audit_(s.u, 'IMPORT_STUDENTS', pRows.length + ' berjaya, ' + (results.length - pRows.length) + ' gagal');
  return { dryRun: false, results: results, ok: pRows.length, gagal: results.length - pRows.length };
}

/* ============================== KEHADIRAN LATIHAN (QR) ==============================
 * Kod kehadiran tetap untuk satu sesi (dijana dari rahsia sesi). Sesi hanya terima
 * daftar hadir pada hari sesi, semasa status Dibuka dan sebelum waktu Tamat.
 * Daftar selepas Mula + LEWAT_MINIT = Lewat, XP dikurangkan ikut LEWAT_XP_PERATUS. */
function lateXP_(xp) {
  var pct = Number(settings_().LEWAT_XP_PERATUS);
  if (isNaN(pct)) pct = 50;
  return Math.floor((Number(xp) || 0) * Math.max(0, Math.min(100, pct)) / 100);
}
function sessionKey_(x) { return codeFor_(x.Rahsia, 'tetap'); }
var CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function codeFor_(secret, w) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, secret + '|' + w, Utilities.Charset.UTF_8);
  var out = '';
  for (var i = 0; i < 6; i++) out += CODE_CHARS[((bytes[i] + 256) % 256) % CODE_CHARS.length];
  return out;
}

function hhmm_() { return fmt_(new Date(), 'HH:mm'); }

function sessionOpen_(x) {
  if (x.Status !== 'Dibuka') return 'Sesi ditutup';
  if (x.Tarikh !== today_()) return 'Sesi ini bukan untuk hari ini';
  if (x.Tamat && hhmm_() > x.Tamat) return 'Sesi sudah tamat';
  return '';
}

function sesiOf_(id, s) {
  var x = rows_('Sesi').filter(function (r) { return r.SesiID === String(id || ''); })[0];
  if (!x) throw new Error('Sesi tidak dijumpai');
  if (s && !inDiv_(s, x.Divisyen)) throw new Error('Forbidden: sesi divisyen lain');
  return x;
}

function listSessions_(b, s) {
  ensureScheduled_();
  var sc = scope_(s), lap = {};
  rows_('LaporanSesi').forEach(function (r) { lap[r.SesiID] = 1; });
  var hd = rows_('Kehadiran'), pel = rows_('Pelajar').filter(function (p) { return p.Status !== 'Alumni' && (!sc || p.Divisyen === sc); });
  return rows_('Sesi').filter(function (x) { return inDiv_(s, x.Divisyen); }).sort(function (a, c) { return a.Tarikh + a.Mula < c.Tarikh + c.Mula ? 1 : -1; }).slice(0, 80).map(function (x) {
    var c = strip_(x); delete c.Rahsia; c.Jenis = sesiJenis_(x); c.laporan = !!lap[x.SesiID];
    var mine = hd.filter(function (k) { return k.SesiID === x.SesiID && stuIn_(s, k.StudentID); });
    c.hadir = mine.filter(function (k) { return k.Status === 'Hadir' || k.Status === 'Lewat'; }).length;
    c.jumlah = pel.filter(function (p) { return x.Divisyen === 'SEMUA' || p.Divisyen === x.Divisyen; }).length;
    return c;
  });
}

function saveSession_(b, s) {
  var d = b.data || {};
  var o = {
    Tajuk: req_(d.Tajuk, 'Tajuk sesi').slice(0, 120), Divisyen: oneOf_(d.Divisyen, DIVS_ALL, 'Divisyen'),
    Tarikh: req_(d.Tarikh, 'Tarikh'), Mula: String(d.Mula || ''), Tamat: String(d.Tamat || ''),
    XP: String(Math.max(0, Math.min(50, Number(d.XP || 5)))), Status: d.Status === 'Ditutup' ? 'Ditutup' : 'Dibuka',
    Jenis: oneOf_(d.Jenis || 'Latihan game', SESI_JENIS, 'Jenis sesi')
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.Tarikh)) throw new Error('Tarikh tidak sah');
  ['Mula', 'Tamat'].forEach(function (k) { if (o[k] && !/^\d{2}:\d{2}$/.test(o[k])) throw new Error(k + ' mesti HH:MM'); });
  needDiv_(s, o.Divisyen);
  if (d.SesiID) {
    needDiv_(s, sesiOf_(d.SesiID).Divisyen);
    o.SesiID = d.SesiID;
  } else {
    o.SesiID = newId_('SS'); o.Rahsia = Utilities.getUuid() + Utilities.getUuid(); o.DibuatOleh = s.u;
  }
  upsert_('Sesi', o);
  return { SesiID: o.SesiID };
}

function deleteSession_(b, s) {
  var x = sesiOf_(b.id);
  needDiv_(s, x.Divisyen);
  // Sesi dari jadual mingguan: tarikh ini dilangkau supaya tidak dicipta semula (cth cuti)
  if (x.JadualID) {
    var j = rows_('Jadual').filter(function (r) { return r.JID === x.JadualID; })[0];
    if (j) upsert_('Jadual', { JID: j.JID, Langkau: String(j.Langkau || '').split(',').filter(function (d) { return d && d >= today_(); }).concat([x.Tarikh]).join(',') });
  }
  deleteWhere_('LaporanSesi', function (r) { return r.SesiID === String(b.id); });
  deleteWhere_('Sesi', function (x) { return x.SesiID === String(b.id); });
  deleteWhere_('Kehadiran', function (k) { return k.SesiID === String(b.id); });
  audit_(s.u, 'DELETE_SESSION', b.id);
  return { done: true };
}

function sessionCode_(b, s) {
  var x = sesiOf_(b.id, s);
  var lewatPada = '';
  if (x.Mula) {
    var p = x.Mula.split(':'), m = Number(p[0]) * 60 + Number(p[1]) + (Number(settings_().LEWAT_MINIT) || 0);
    lewatPada = ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2);
  }
  return { kod: sessionKey_(x), terbuka: !sessionOpen_(x), sebab: sessionOpen_(x), lewatPada: lewatPada, lewatXP: lateXP_(x.XP), xp: Number(x.XP) || 0 };
}

function checkIn_(b, s) {
  var ctx = { pelajar: rows_('Pelajar') };
  var me = myStudent_(ctx, s);
  var x = rows_('Sesi').filter(function (r) { return r.SesiID === String(b.sesiId || ''); })[0];
  if (!x) throw new Error('Sesi tidak dijumpai. Imbas semula QR.');
  var closed = sessionOpen_(x);
  if (closed) throw new Error(closed);
  if (x.Divisyen !== 'SEMUA' && x.Divisyen !== me.Divisyen) throw new Error('Sesi ini untuk divisyen ' + x.Divisyen);
  var kod = String(b.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var c = CacheService.getScriptCache(), rk = 'chk_' + s.u;
  var tries = Number(c.get(rk) || 0);
  if (tries >= 10) throw new Error('Terlalu banyak cubaan kod. Tunggu 5 minit.');
  if (kod !== sessionKey_(x)) {
    c.put(rk, String(tries + 1), 300);
    throw new Error('Kod salah. Imbas QR di skrin jurulatih atau semak semula kod.');
  }
  var prev = rows_('Kehadiran').filter(function (k) { return k.SesiID === x.SesiID && k.StudentID === me.StudentID; })[0];
  if (prev && (prev.Status === 'Hadir' || prev.Status === 'Lewat')) return { status: prev.Status, sudah: true, Tajuk: x.Tajuk };
  var lewat = false;
  if (x.Mula) {
    var p = x.Mula.split(':'), mins = Number(p[0]) * 60 + Number(p[1]) + (Number(settings_().LEWAT_MINIT) || 0);
    var n = hhmm_().split(':');
    lewat = Number(n[0]) * 60 + Number(n[1]) > mins;
  }
  var st = lewat ? 'Lewat' : 'Hadir';
  upsert_('Kehadiran', { KID: prev ? prev.KID : newId_('K'), SesiID: x.SesiID, StudentID: me.StudentID, Status: st, Masa: now_(), Cara: 'QR', Catatan: '' });
  return { status: st, Tajuk: x.Tajuk, XP: lewat ? lateXP_(x.XP) : Number(x.XP), XPPenuh: Number(x.XP) };
}

function sessionRoster_(b, s) {
  var x = sesiOf_(b.id, s);
  var hd = {};
  rows_('Kehadiran').forEach(function (k) { if (k.SesiID === x.SesiID) hd[k.StudentID] = k; });
  var list = rows_('Pelajar').filter(function (p) { return p.Status !== 'Alumni' && (x.Divisyen === 'SEMUA' || p.Divisyen === x.Divisyen) && stuIn_(s, p.StudentID); })
    .map(function (p) { var k = hd[p.StudentID]; return { StudentID: p.StudentID, IGN: p.IGN, NamaPenuh: p.NamaPenuh, Divisyen: p.Divisyen, Status: k ? k.Status : '', Masa: k ? k.Masa : '', Cara: k ? k.Cara : '' }; })
    .sort(function (a, c) { return a.IGN > c.IGN ? 1 : -1; });
  var c = strip_(x); delete c.Rahsia;
  return { sesi: c, rows: list };
}

function setAttendance_(b, s) {
  var x = sesiOf_(b.id, s);
  var hd = {};
  rows_('Kehadiran').forEach(function (k) { if (k.SesiID === x.SesiID) hd[k.StudentID] = k; });
  var valid = {};
  rows_('Pelajar').forEach(function (p) { if (stuIn_(s, p.StudentID)) valid[p.StudentID] = 1; });
  var n = 0;
  [].concat(b.rows || []).forEach(function (r) {
    if (!valid[r.StudentID]) return;
    var st = String(r.Status || '');
    if (st === '') { if (hd[r.StudentID]) { deleteWhere_('Kehadiran', function (k) { return k.KID === hd[r.StudentID].KID; }); n++; } return; }
    oneOf_(st, ['Hadir', 'Lewat', 'Cuti', 'Tidak Hadir'], 'Status kehadiran');
    if (hd[r.StudentID] && hd[r.StudentID].Status === st) return;
    upsert_('Kehadiran', { KID: hd[r.StudentID] ? hd[r.StudentID].KID : newId_('K'), SesiID: x.SesiID, StudentID: r.StudentID, Status: st, Masa: now_(), Cara: 'Manual (' + s.u + ')', Catatan: '' });
    n++;
  });
  return { saved: n };
}

function myAttendance_(ctx, me) {
  var mine = {};
  ctx.kehadiran.forEach(function (k) { if (k.StudentID === me.StudentID) mine[k.SesiID] = k; });
  var t = today_();
  var list = ctx.sesi.filter(function (x) { return (x.Divisyen === 'SEMUA' || x.Divisyen === me.Divisyen) && x.Tarikh <= t; })
    .sort(function (a, c) { return a.Tarikh + a.Mula < c.Tarikh + c.Mula ? 1 : -1; });
  var past = list.filter(function (x) { return x.Tarikh < t || x.Status === 'Ditutup'; });
  function came(x) { var k = mine[x.SesiID]; return !!(k && (k.Status === 'Hadir' || k.Status === 'Lewat')); }
  var lat = past.filter(function (x) { return sesiJenis_(x) === 'Latihan game'; }); // fizikal & mesyuarat = bonus XP sahaja
  var hadir = lat.filter(came).length;
  var ikut = {};
  SESI_JENIS.forEach(function (j) { var a = past.filter(function (x) { return sesiJenis_(x) === j; }); ikut[j] = { hadir: a.filter(came).length, jumlah: a.length }; });
  return {
    peratus: lat.length ? Math.round(hadir / lat.length * 100) : null, hadir: hadir, jumlah: lat.length, ikutJenis: ikut,
    sesi: list.slice(0, 10).map(function (x) {
      var k = mine[x.SesiID];
      var su = null;
      if (x.Tarikh === t && x.Susunan) { try { su = JSON.parse(x.Susunan); } catch (e) { su = null; } }
      if (su) su.pasukan.forEach(function (tm) { tm.ahli.forEach(function (a) { a.saya = a.StudentID === me.StudentID; delete a.StudentID; delete a.xp; }); });
      if (su) (su.lebihan || []).forEach(function (a) { a.saya = a.StudentID === me.StudentID; delete a.StudentID; delete a.xp; });
      return { SesiID: x.SesiID, Tajuk: x.Tajuk, Jenis: sesiJenis_(x), Tarikh: x.Tarikh, Mula: x.Mula, Tamat: x.Tamat, XP: x.XP, terbuka: !sessionOpen_(x), Status: k ? k.Status : '', susunan: su };
    })
  };
}

/* ============================== DISIPLIN ============================== */
var DISIPLIN_KAT = ['Mencarut', 'Salah laku lain'];

function listDisiplin_(b, s) {
  var ctx = loadCtx_(), set = settings_(), had = Number(set.DISIPLIN_HAD) || 10, cc = carutCount_();
  var byId = {};
  ctx.pelajar.forEach(function (p) { byId[p.StudentID] = p; });
  ctx.pelajar = ctx.pelajar.filter(function (p) { return stuIn_(s, p.StudentID); });
  ctx.disiplin = ctx.disiplin.filter(function (r) { return stuIn_(s, r.StudentID); });
  var ringkasan = ctx.pelajar.filter(function (p) { return p.Status !== 'Alumni'; }).map(function (p) {
    var mine = ctx.disiplin.filter(function (r) { return r.StudentID === p.StudentID; });
    return { StudentID: p.StudentID, IGN: p.IGN, Divisyen: p.Divisyen, carut: cc[p.StudentID] || 0, jumlah: mine.length,
      xp: mine.reduce(function (a, r) { return a + (Number(r.XP) || 0); }, 0), disekat: (cc[p.StudentID] || 0) > had };
  }).filter(function (r) { return r.jumlah; }).sort(function (a, c) { return c.carut - a.carut || c.jumlah - a.jumlah; });
  return {
    had: had, xp: Number(set.DISIPLIN_XP) || 0, kategori: DISIPLIN_KAT, ringkasan: ringkasan,
    rekod: ctx.disiplin.sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 300).map(function (r) {
      var c = strip_(r); c.IGN = byId[r.StudentID] ? byId[r.StudentID].IGN : '(dipadam)'; c.Divisyen = byId[r.StudentID] ? byId[r.StudentID].Divisyen : ''; return c;
    })
  };
}

function saveDisiplin_(b, s) {
  var ids = (b.studentIds || []).map(String).filter(String);
  if (!ids.length) throw new Error('Pilih sekurang-kurangnya seorang pelajar');
  if (ids.length > 50) throw new Error('Terlalu ramai sekali gus');
  var pel = {};
  rows_('Pelajar').forEach(function (p) { if (p.Status !== 'Alumni') pel[p.StudentID] = p; });
  ids.forEach(function (id) { if (!pel[id]) throw new Error('Pelajar tidak sah: ' + id); needStu_(s, id); });
  var tarikh = String(b.tarikh || today_());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarikh) || tarikh > today_()) throw new Error('Tarikh tidak sah');
  var kat = oneOf_(b.kategori || 'Mencarut', DISIPLIN_KAT, 'Kategori');
  var bil = Math.max(1, Math.min(10, Math.floor(Number(b.bilangan) || 1)));
  var xp = String(Math.max(0, Math.min(100, Number(b.xp !== undefined && b.xp !== '' ? b.xp : settings_().DISIPLIN_XP) || 0)));
  var n = 0;
  ids.forEach(function (id) {
    for (var i = 0; i < bil; i++) {
      upsert_('Disiplin', { DID: newId_('DS'), StudentID: id, Tarikh: tarikh, Kategori: kat, Catatan: String(b.catatan || '').slice(0, 200), XP: xp, DirekodOleh: s.u });
      n++;
    }
  });
  audit_(s.u, 'SAVE_DISIPLIN', kat + ' x' + n + ' ' + ids.join(','));
  var cc = carutCount_(), had = Number(settings_().DISIPLIN_HAD) || 10;
  return { direkod: n, disekat: ids.filter(function (id) { return (cc[id] || 0) > had; }).map(function (id) { return pel[id].IGN; }) };
}

function deleteDisiplin_(b, s) {
  var r0 = rows_('Disiplin').filter(function (r) { return r.DID === String(b.id); })[0];
  if (r0) needStu_(s, r0.StudentID);
  var n = deleteWhere_('Disiplin', function (r) { return r.DID === String(b.id); });
  if (!n) throw new Error('Rekod tidak dijumpai');
  audit_(s.u, 'DELETE_DISIPLIN', b.id);
  return { done: true };
}

/* ============================== LOG SCRIM ============================== */
var SCRIM_XP = { main: 2, menang: 3, mvp: 5 };

function scrimWon_(m, pihak) {
  if (m.Divisyen === 'PUBG') return pihak === 'A' && Number(m.Kedudukan) === 1; // chicken dinner
  var a = Number(m.SkorA), b = Number(m.SkorB);
  if (isNaN(a) || isNaN(b) || a === b) return false;
  return pihak === 'A' ? a > b : b > a;
}

function scrimAgg_(scrims, stats) {
  var sc = {}, agg = {};
  scrims.forEach(function (x) { sc[x.ScrimID] = x; });
  stats.forEach(function (r) {
    var m = sc[r.ScrimID];
    if (!m) return;
    var o = agg[r.StudentID] = agg[r.StudentID] || { main: 0, menang: 0, K: 0, D: 0, A: 0, mvp: 0, hero: {}, div: m.Divisyen };
    o.main++;
    if (scrimWon_(m, r.Pihak)) o.menang++;
    o.K += Number(r.K) || 0; o.D += Number(r.D) || 0; o.A += Number(r.A) || 0;
    if (r.MVP === 'Ya') o.mvp++;
    if (r.Hero) o.hero[r.Hero] = (o.hero[r.Hero] || 0) + 1;
  });
  Object.keys(agg).forEach(function (id) {
    var o = agg[id];
    o.winRate = o.main ? Math.round(o.menang / o.main * 100) : 0;
    // PUBG: D = damage, jadi metrik utama = purata kill; lain-lain: KDA
    o.kda = o.div === 'PUBG' ? Math.round(o.K / Math.max(1, o.main) * 100) / 100 : Math.round((o.K + o.A) / Math.max(1, o.D) * 100) / 100;
    o.purataD = Math.round(o.D / Math.max(1, o.main));
    o.heroUtama = Object.keys(o.hero).sort(function (a, b) { return o.hero[b] - o.hero[a]; }).slice(0, 3);
    delete o.hero;
  });
  return agg;
}

function listScrims_(b, s) {
  var sc = scope_(s);
  var scrims = rows_('Scrim').filter(function (x) { return !sc || x.Divisyen === sc; }), stats = rows_('ScrimStat'), pel = rows_('Pelajar').filter(function (p) { return !sc || p.Divisyen === sc; });
  var media = rows_('Media').filter(function (m) { return m.Jenis === 'Scrim'; });
  var byId = {};
  pel.forEach(function (p) { byId[p.StudentID] = p; });
  var agg = scrimAgg_(scrims, stats);
  return {
    scrims: scrims.sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 100).map(function (x) {
      var c = strip_(x);
      c.bukti = media.filter(function (m) { return m.RujukanID === x.ScrimID; }).map(function (m) { return m.MediaID; });
      c.pemain = stats.filter(function (r) { return r.ScrimID === x.ScrimID; }).map(function (r) {
        var d = strip_(r); d.IGN = byId[r.StudentID] ? byId[r.StudentID].IGN : '(dipadam)'; return d;
      });
      return c;
    }),
    liga: (function () { var ctx = loadCtx_(); var o = {}; DIVS.forEach(function (dv) { if (!sc || dv === sc) o[dv] = leagueTable_(ctx, dv); }); return o; })(),
    kumpulan: rows_('Pasukan').filter(function (t) { return t.Jenis === 'Kumpulan' && (!sc || t.Divisyen === sc); }).map(function (t) { return pick_(t, ['TeamID', 'Divisyen', 'NamaPasukan', 'Ahli', 'Kod']); }),
    pemain: pel.filter(function (p) { return p.Status !== 'Alumni' && agg[p.StudentID]; }).map(function (p) {
      var o = agg[p.StudentID]; o.StudentID = p.StudentID; o.IGN = p.IGN; o.Divisyen = p.Divisyen; o.Role = p.Role; return o;
    })
  };
}

function saveScrim_(b, s) {
  var d = b.data || {};
  var o = {
    Tarikh: req_(d.Tarikh, 'Tarikh'), Divisyen: oneOf_(d.Divisyen, DIVS, 'Divisyen'),
    Jenis: oneOf_(d.Jenis || 'Scrim dalaman', ['Liga dalaman', 'Scrim dalaman', 'Scrim luar', 'Custom tapisan'], 'Jenis'),
    PasukanA: String(d.PasukanA || '').slice(0, 60), PasukanB: String(d.PasukanB || '').slice(0, 60),
    SkorA: String(d.SkorA === undefined ? '' : d.SkorA), SkorB: String(d.SkorB === undefined ? '' : d.SkorB), Catatan: String(d.Catatan || '').slice(0, 300),
    Kedudukan: String(d.Kedudukan || ''), JumlahPasukan: String(d.JumlahPasukan || ''),
    TeamA: '', TeamB: ''
  };
  needDiv_(s, o.Divisyen);
  if (d.ScrimID) { var old = rows_('Scrim').filter(function (x) { return x.ScrimID === String(d.ScrimID); })[0]; if (old) needDiv_(s, old.Divisyen); }
  if (o.Jenis === 'Liga dalaman') {
    var grp = {};
    rows_('Pasukan').forEach(function (t) { if (t.Jenis === 'Kumpulan' && t.Divisyen === o.Divisyen) grp[t.TeamID] = t; });
    if (!grp[d.TeamA]) throw new Error('Pilih kumpulan A untuk liga dalaman');
    o.TeamA = d.TeamA; o.PasukanA = grp[d.TeamA].NamaPasukan;
    if (o.Divisyen !== 'PUBG') {
      if (!grp[d.TeamB] || d.TeamB === d.TeamA) throw new Error('Pilih kumpulan B yang berbeza');
      o.TeamB = d.TeamB; o.PasukanB = grp[d.TeamB].NamaPasukan;
    }
  }
  if (!o.PasukanA) throw new Error('Pasukan A wajib diisi');
  if (o.Divisyen === 'PUBG') {
    if (!/^\d{1,3}$/.test(o.Kedudukan) || Number(o.Kedudukan) < 1) throw new Error('Kedudukan PUBG wajib (1 = chicken dinner)');
    if (o.JumlahPasukan && (!/^\d{1,3}$/.test(o.JumlahPasukan) || Number(o.JumlahPasukan) < Number(o.Kedudukan))) throw new Error('Jumlah pasukan tidak sah');
    o.PasukanB = o.PasukanB || 'Lobi'; o.SkorA = ''; o.SkorB = '';
  } else {
    req_(o.PasukanB, 'Pasukan B / lawan');
    o.Kedudukan = ''; o.JumlahPasukan = '';
  }
  ['SkorA', 'SkorB'].forEach(function (k) { if (o[k] !== '' && !/^\d{1,3}$/.test(o[k])) throw new Error('Skor mesti nombor'); });
  var valid = {};
  rows_('Pelajar').forEach(function (p) { valid[p.StudentID] = p; });
  var players = [].concat(b.players || []).filter(function (r) { return valid[r.StudentID]; });
  var seen = {};
  players.forEach(function (r) {
    if (seen[r.StudentID]) throw new Error('Pemain berulang: ' + valid[r.StudentID].IGN);
    seen[r.StudentID] = 1;
    oneOf_(r.Pihak, ['A', 'B'], 'Pihak');
    ['K', 'D', 'A'].forEach(function (k) { if (r[k] !== '' && r[k] !== undefined && !/^\d{1,5}$/.test(String(r[k]))) throw new Error('Statistik mesti nombor'); });
  });
  if (players.filter(function (r) { return r.MVP === 'Ya'; }).length > 1) throw new Error('Pilih seorang MVP sahaja');
  o.ScrimID = d.ScrimID || newId_('SC');
  if (!d.ScrimID) o.DirekodOleh = s.u;
  upsert_('Scrim', o);
  deleteWhere_('ScrimStat', function (r) { return r.ScrimID === o.ScrimID; });
  var sh = sh_('ScrimStat'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var out = players.map(function (r) {
    var row = { SSID: newId_('X'), ScrimID: o.ScrimID, StudentID: r.StudentID, Pihak: r.Pihak, Hero: String(r.Hero || '').slice(0, 40), K: r.K, D: r.D, A: r.A, MVP: r.MVP === 'Ya' ? 'Ya' : 'Tidak' };
    return head.map(function (h) { return clean_(row[h] === undefined ? '' : row[h]); });
  });
  if (out.length) { sh.getRange(sh.getLastRow() + 1, 1, out.length, head.length).setValues(out); bumpCache_('ScrimStat'); }
  audit_(s.u, 'SAVE_SCRIM', o.ScrimID + ' ' + o.PasukanA + ' ' + o.SkorA + '-' + o.SkorB + ' ' + o.PasukanB);
  return { ScrimID: o.ScrimID };
}

function deleteScrim_(b, s) {
  var x0 = rows_('Scrim').filter(function (x) { return x.ScrimID === String(b.id); })[0];
  if (x0) needDiv_(s, x0.Divisyen);
  rows_('Media').forEach(function (m) { if (m.Jenis === 'Scrim' && m.RujukanID === String(b.id)) removeMedia_(m); });
  deleteWhere_('Scrim', function (r) { return r.ScrimID === String(b.id); });
  deleteWhere_('ScrimStat', function (r) { return r.ScrimID === String(b.id); });
  audit_(s.u, 'DELETE_SCRIM', b.id);
  return { done: true };
}

function myScrim_(ctx, me, byId) {
  var mine = scrimAgg_(ctx.scrim, ctx.scrimStat)[me.StudentID] || null;
  var divScrims = ctx.scrim.filter(function (x) { return x.Divisyen === me.Divisyen; }).sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 8);
  var stats = ctx.scrimStat;
  var agg = scrimAgg_(ctx.scrim.filter(function (x) { return x.Divisyen === me.Divisyen; }), stats);
  var papan = Object.keys(agg).filter(function (id) { return byId[id] && byId[id].Status !== 'Alumni' && agg[id].main >= 3; })
    .map(function (id) { var o = agg[id]; return { IGN: byId[id].IGN, main: o.main, menang: o.menang, winRate: o.winRate, kda: o.kda, purataD: o.purataD, mvp: o.mvp, me: id === me.StudentID }; })
    .sort(function (a, c) { return c.kda - a.kda; }).slice(0, 10);
  return {
    saya: mine, papan: papan,
    terkini: divScrims.map(function (x) {
      var r = stats.filter(function (q) { return q.ScrimID === x.ScrimID && q.StudentID === me.StudentID; })[0];
      return {
        Tarikh: x.Tarikh, Jenis: x.Jenis, PasukanA: x.PasukanA, PasukanB: x.PasukanB, SkorA: x.SkorA, SkorB: x.SkorB, Kedudukan: x.Kedudukan, JumlahPasukan: x.JumlahPasukan, Divisyen: x.Divisyen,
        saya: r ? { Pihak: r.Pihak, Hero: r.Hero, K: r.K, D: r.D, A: r.A, MVP: r.MVP, menang: scrimWon_(x, r.Pihak) } : null
      };
    })
  };
}

/* ============================== PEMBERSIHAN DATA (PDPA) ==============================
 * Ikut notis privasi: data peribadi alumni dipadam selepas tempoh tertentu. */
function monthsAgo_(n) {
  var d = new Date(); d.setMonth(d.getMonth() - n);
  return fmt_(d, 'yyyy-MM-dd');
}

function pdpaStatus_() {
  var cfg = settings_();
  var cutA = monthsAgo_(Number(cfg.RETENSI_ALUMNI_BULAN) || 12);
  var cutP = monthsAgo_(Number(cfg.RETENSI_PERMOHONAN_BULAN) || 6);
  var cutS = monthsAgo_(Number(cfg.RETENSI_SS_BULAN) || 12);
  var alumni = rows_('Pelajar').filter(function (p) { return p.Status === 'Alumni'; }).map(function (p) {
    return { StudentID: p.StudentID, IGN: p.IGN, NamaPenuh: p.NamaPenuh, TarikhAlumni: p.TarikhAlumni, tamat: !!p.TarikhAlumni && p.TarikhAlumni <= cutA };
  });
  return {
    settings: cfg, alumni: alumni,
    permohonanTamat: rows_('Permohonan').filter(function (a) { return a.Status !== 'Baru' && a.Status !== 'Tapisan' && String(a.Tarikh).slice(0, 10) <= cutP; }).length,
    ssTamat: rows_('Hantaran').filter(function (h) { return h.FileID && String(h.TarikhHantar).slice(0, 10) <= cutS; }).length,
    trigger: hasPurgeTrigger_()
  };
}

function purge_(who, auto) {
  var cfg = settings_();
  var cutA = monthsAgo_(Number(cfg.RETENSI_ALUMNI_BULAN) || 12);
  var cutP = monthsAgo_(Number(cfg.RETENSI_PERMOHONAN_BULAN) || 6);
  var cutS = monthsAgo_(Number(cfg.RETENSI_SS_BULAN) || 12);
  var s = { u: who, role: 'superadmin' };
  var res = { alumni: 0, permohonan: 0, ss: 0, mulaKira: 0 };
  rows_('Pelajar').forEach(function (p) {
    if (p.Status !== 'Alumni') return;
    if (!p.TarikhAlumni) { upsert_('Pelajar', { StudentID: p.StudentID, TarikhAlumni: today_() }); res.mulaKira++; return; }
    if (p.TarikhAlumni <= cutA) { deleteStudent_({ studentId: p.StudentID }, s); res.alumni++; }
  });
  rows_('Permohonan').forEach(function (a) {
    if (a.Status !== 'Baru' && a.Status !== 'Tapisan' && String(a.Tarikh).slice(0, 10) <= cutP) { deleteApplication_({ id: a.AppID }, s); res.permohonan++; }
  });
  rows_('Hantaran').forEach(function (h) {
    if (h.FileID && String(h.TarikhHantar).slice(0, 10) <= cutS) {
      try { DriveApp.getFileById(h.FileID).setTrashed(true); } catch (e) { /* abaikan */ }
      upsert_('Hantaran', { HID: h.HID, FileID: '' }); // rekod & XP kekal, fail dibuang
      res.ss++;
    }
  });
  audit_(who, auto ? 'PURGE_AUTO' : 'PURGE_MANUAL', JSON.stringify(res));
  return res;
}

/** Dipanggil oleh trigger harian. */
function purgeExpiredData() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try { return purge_('SISTEM', true); } finally { lock.releaseLock(); }
}

function hasPurgeTrigger_() {
  try { return ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'purgeExpiredData'; }); }
  catch (e) { return null; }
}

function installPurgeTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'purgeExpiredData') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('purgeExpiredData').timeBased().everyDays(1).atHour(3).create();
  try { SpreadsheetApp.getUi().alert('Pembersihan data automatik aktif: setiap hari sekitar 3 pagi.'); } catch (e) { /* tiada UI */ }
}

/* ============================== PEMANASAN CACHE (pilihan) ==============================
 * Trigger setiap 10 minit: isi semula cache tab yang tamat / dibatalkan dan cipta sesi jadual,
 * supaya pelajar pertama yang buka portal tidak menunggu semua tab dibaca dari Sheet. */
var WARM_TABLES = ['Pelajar', 'Latihan', 'Hantaran', 'Penyertaan', 'Pertandingan', 'Sekatan', 'Pasukan', 'Organisasi', 'Peperiksaan',
  'Sesi', 'Kehadiran', 'Scrim', 'ScrimStat', 'Disiplin', 'Media', 'Tetapan', 'Jadual', 'Lineup', 'LaporanSesi', 'CadanganSkuad'];
function keepWarm() {
  _mem = {}; _tv = null; _settingsCache = null;
  ensureScheduled_();
  WARM_TABLES.forEach(function (n) { try { rows_(n); } catch (e) { /* abaikan */ } });
}

function installWarmTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'keepWarm') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('keepWarm').timeBased().everyMinutes(10).create();
  keepWarm();
  try { SpreadsheetApp.getUi().alert('Pemanasan cache aktif: setiap 10 minit. Portal sepatutnya lebih laju dibuka.'); } catch (e) { /* tiada UI */ }
}

/* ============================== SUSUNAN PASUKAN LATIHAN ==============================
 * Pasukan disusun daripada ahli yang HADIR sahaja, ikut role utama, supaya latihan tetap
 * berjalan walaupun ada ahli pasukan tetap yang tak datang. Dalam setiap role, pemain
 * diagih secara "snake" ikut XP supaya kekuatan pasukan seimbang. */
var TEAM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];
var TEAM_CFG = {
  MLBB: { size: 5, roles: ['Roamer', 'Jungler', 'Mid Laner', 'EXP Laner', 'Gold Laner'] },
  PUBG: { size: 4, roles: ['IGL (In-Game Leader)', 'Fragger / Assaulter', 'Support', 'Sniper', 'Scout'], wajib: 1 },
  EFOOTBALL: { size: 1, roles: [] }
};

function buildTeams_(players, div) {
  var cfg = TEAM_CFG[div] || TEAM_CFG.MLBB;
  var list = players.slice().sort(function (a, b) { return b.xp - a.xp || (a.IGN > b.IGN ? 1 : -1); });
  if (div === 'EFOOTBALL') {
    var pas = [];
    for (var i = 0; i + 1 < list.length; i += 2) pas.push({ nama: 'Perlawanan ' + (pas.length + 1), ahli: [mem_(list[i], 'Pemain 1'), mem_(list[i + 1], 'Pemain 2')] });
    pas.forEach(function (tm) { tm.xp = teamXP_(tm); tm.kosong = []; });
    return { pasukan: pas, lebihan: list.length % 2 ? [mem_(list[list.length - 1], 'Menunggu giliran')] : [] };
  }
  var n = list.length;
  if (!n) return { pasukan: [], lebihan: [] };
  var nt = Math.max(1, Math.round(n / cfg.size));
  if (nt === 1 && n > cfg.size) nt = 2;
  var teams = [];
  for (var t = 0; t < nt; t++) teams.push({ nama: 'KAGE ' + TEAM_NAMES[t % TEAM_NAMES.length], ahli: [], slot: {} });
  var used = {};
  // PUBG: hanya role pertama (IGL) wajib satu setiap squad; MLBB: semua 5 role
  var slotRoles = cfg.wajib ? cfg.roles.slice(0, cfg.wajib) : cfg.roles;
  // Role paling sedikit pemain diproses dahulu; pemain XP tertinggi diberi kepada pasukan paling lemah (seimbang)
  slotRoles.slice().sort(function (r1, r2) {
    return list.filter(function (p) { return p.Role === r1; }).length - list.filter(function (p) { return p.Role === r2; }).length;
  }).forEach(function (role) {
    list.filter(function (p) { return !used[p.StudentID] && p.Role === role; }).forEach(function (p) {
      var open = teams.filter(function (tm) { return !tm.slot[role] && tm.ahli.length < cfg.size; });
      if (!open.length) return;
      open.sort(function (a, b) { return teamXP_(a) - teamXP_(b) || a.ahli.length - b.ahli.length; });
      open[0].slot[role] = 1; open[0].ahli.push(mem_(p, role)); used[p.StudentID] = 1;
    });
  });
  // Baki: isi role yang kosong (off-role) atau tempat kosong, pasukan paling sikit & XP paling rendah dahulu
  var lebihan = [];
  list.filter(function (p) { return !used[p.StudentID]; }).forEach(function (p) {
    var open = teams.filter(function (tm) { return tm.ahli.length < cfg.size; });
    if (!open.length) open = teams.filter(function (tm) { return tm.ahli.length < cfg.size + 1; }); // seorang simpanan setiap pasukan
    if (!open.length) { lebihan.push(mem_(p, 'Menunggu giliran')); return; }
    open.sort(function (a, b) { return a.ahli.length - b.ahli.length || teamXP_(a) - teamXP_(b); });
    var tm = open[0];
    var missing = slotRoles.filter(function (r) { return !tm.slot[r]; });
    var slot;
    if (tm.ahli.length >= cfg.size) slot = 'Simpanan';
    else if (missing.length) { slot = missing[0]; tm.slot[slot] = 1; }
    else slot = p.Role || 'Bebas';
    tm.ahli.push(mem_(p, slot));
  });
  teams.forEach(function (tm) {
    tm.kosong = slotRoles.filter(function (r) { return !tm.slot[r]; });
    tm.xp = teamXP_(tm);
    delete tm.slot;
  });
  return { pasukan: teams, lebihan: lebihan };
}

function mem_(p, slot) { return { StudentID: p.StudentID, IGN: p.IGN, RoleAsal: p.Role || '', Slot: slot, offRole: !!p.Role && slot !== p.Role && slot !== 'Simpanan' && slot !== 'Pemain 1' && slot !== 'Pemain 2' && slot !== 'Menunggu giliran' && slot !== 'Bebas', xp: p.xp }; }
function teamXP_(tm) { return tm.ahli.reduce(function (a, m) { return a + (m.xp || 0); }, 0); }

function sessionTeams_(b, s) {
  var x = sesiOf_(b.id, s);
  needDiv_(s, x.Divisyen);
  var ctx = loadCtx_();
  var stats = computeStats_(ctx);
  var hadir = {};
  ctx.kehadiran.forEach(function (k) { if (k.SesiID === x.SesiID && (k.Status === 'Hadir' || k.Status === 'Lewat')) hadir[k.StudentID] = 1; });
  var present = ctx.pelajar.filter(function (p) { return hadir[p.StudentID]; })
    .map(function (p) { return { StudentID: p.StudentID, IGN: p.IGN || p.StudentID, Role: p.Role, Divisyen: p.Divisyen, xp: (stats[p.StudentID] || { xp: 0 }).xp }; });
  if (!present.length) throw new Error('Belum ada ahli hadir untuk disusun');
  var divs = x.Divisyen === 'SEMUA' ? DIVS : [x.Divisyen];
  var out = { dijana: now_(), oleh: s.u, pasukan: [], lebihan: [] };
  divs.forEach(function (dv) {
    var groups = ctx.pasukan.filter(function (t) { return t.Jenis === 'Kumpulan' && t.Divisyen === dv && t.Ahli; });
    var mode = b.mode === 'rawak' || dv === 'EFOOTBALL' || !groups.length ? 'rawak' : 'kumpulan';
    var r = mode === 'kumpulan' ? buildFromGroups_(present.filter(function (p) { return p.Divisyen === dv; }), groups, dv) : buildTeams_(present.filter(function (p) { return p.Divisyen === dv; }), dv);
    out.mod = out.mod || {}; out.mod[dv] = mode;
    out.mode = Object.keys(out.mod).some(function (k) { return out.mod[k] === 'kumpulan'; }) ? 'kumpulan' : 'rawak';
    r.pasukan.forEach(function (tm) { tm.Divisyen = dv; if (divs.length > 1) tm.nama = tm.nama + ' (' + dv + ')'; out.pasukan.push(tm); });
    r.lebihan.forEach(function (m) { m.Divisyen = dv; out.lebihan.push(m); });
  });
  upsert_('Sesi', { SesiID: x.SesiID, Susunan: JSON.stringify(out) });
  audit_(s.u, 'SESSION_TEAMS', x.SesiID + ' ' + out.pasukan.length + ' pasukan');
  return out;
}

/* ============================== PELAJAR TUKAR IGN ==============================
 * IGN boleh ditukar oleh pelajar sendiri (ia berubah dalam game). ID game, nama, IC dsb.
 * hanya boleh diubah oleh superadmin. Semua rekod (XP, scrim, kehadiran) terikat pada
 * StudentID, jadi sejarah tidak hilang. Setiap pertukaran direkod dalam log audit. */
function updateMyIGN_(b, s) {
  var ign = String(b.ign || '').trim().replace(/\s+/g, ' ');
  if (ign.length < 2 || ign.length > 30) throw new Error('IGN mesti 2 hingga 30 aksara');
  if (/[<>"'`\\]/.test(ign) || /^[=+\-@]/.test(ign)) throw new Error('IGN mengandungi aksara yang tidak dibenarkan');
  var all = rows_('Pelajar');
  var me = all.filter(function (p) { return p.StudentID === s.sid; })[0];
  if (!me) throw new Error('Profil tidak dijumpai');
  if (me.IGN === ign) return { IGN: ign, sama: true };
  var clash = all.some(function (p) { return p.StudentID !== me.StudentID && p.Status !== 'Alumni' && p.Divisyen === me.Divisyen && String(p.IGN).toLowerCase() === ign.toLowerCase(); });
  if (clash) throw new Error('IGN ini sudah digunakan ahli lain dalam divisyen anda');
  var c = CacheService.getScriptCache(), k = 'ign_' + me.StudentID;
  if (c.get(k)) throw new Error('IGN baru sahaja ditukar. Cuba lagi selepas 10 minit.');
  upsert_('Pelajar', { StudentID: me.StudentID, IGN: ign });
  rows_('Users').forEach(function (u) { if (u.StudentID === me.StudentID) upsert_('Users', { Username: u.Username, NamaPaparan: ign }); });
  c.put(k, '1', 600);
  audit_(s.u, 'CHANGE_IGN', (me.IGN || '-') + ' -> ' + ign);
  return { IGN: ign };
}

/* ============================== PELAJAR KEMAS KINI RANK ============================== */
var RANKS = {
  MLBB: ['Warrior', 'Elite', 'Master', 'Grandmaster', 'Epic', 'Legend', 'Mythic', 'Mythical Honor', 'Mythical Glory', 'Mythical Immortal'],
  PUBG: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Crown', 'Ace', 'Ace Master', 'Ace Dominator', 'Conqueror'],
  EFOOTBALL: ['Division 10', 'Division 9', 'Division 8', 'Division 7', 'Division 6', 'Division 5', 'Division 4', 'Division 3', 'Division 2', 'Division 1']
};
function updateMyRank_(b, s) {
  var me = rows_('Pelajar').filter(function (p) { return p.StudentID === s.sid; })[0];
  if (!me) throw new Error('Profil tidak dijumpai');
  var rank = oneOf_(String(b.rank || ''), RANKS[me.Divisyen] || [], 'Rank');
  if (rank === me.RankTertinggi) return { RankTertinggi: rank, sama: true };
  upsert_('Pelajar', { StudentID: me.StudentID, RankTertinggi: rank });
  audit_(s.u, 'CHANGE_RANK', (me.RankTertinggi || '-') + ' -> ' + rank);
  return { RankTertinggi: rank };
}

/* ============================== KEWANGAN KELAB ============================== */
var KAT_MASUK = ['Peruntukan sekolah', 'Yuran ahli', 'Hadiah pertandingan', 'Sumbangan / penaja', 'Jualan (baju dll)', 'Lain-lain'];
var KAT_KELUAR = ['Yuran penyertaan', 'Jersi / pakaian', 'Pengangkutan', 'Makan minum', 'Penginapan', 'Fasiliti / peralatan', 'Elaun jurulatih', 'Hadiah anjuran', 'Lain-lain'];

function money_(n) { return Math.round(Number(n) * 100) / 100; }

function listFinance_(b, s) {
  var tahun = String(b.tahun || fmt_(new Date(), 'yyyy'));
  var all = rows_('Kewangan');
  var resit = {};
  rows_('Media').forEach(function (m) { if (m.Jenis === 'Resit') (resit[m.RujukanID] = resit[m.RujukanID] || []).push(m.MediaID); });
  var pel = rows_('Pelajar'), byId = {};
  pel.forEach(function (p) { byId[p.StudentID] = p; });
  var tours = {};
  rows_('Pertandingan').forEach(function (t) { tours[t.TournID] = t.Nama; });
  var bakiAwal = 0;
  all.forEach(function (t) { if (String(t.Tarikh).slice(0, 4) < tahun) bakiAwal += (t.Jenis === 'Masuk' ? 1 : -1) * Number(t.Jumlah || 0); });
  var rows = all.filter(function (t) { return String(t.Tarikh).slice(0, 4) === tahun; })
    .sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; })
    .map(function (t) {
      var c = strip_(t);
      c.IGN = t.StudentID && byId[t.StudentID] ? byId[t.StudentID].IGN : '';
      c.NamaPelajar = t.StudentID && byId[t.StudentID] ? byId[t.StudentID].NamaPenuh : '';
      c.Pertandingan = tours[t.TournID] || '';
      c.resit = resit[t.TxID] || [];
      return c;
    });
  var masuk = 0, keluar = 0, kat = {};
  rows.forEach(function (t) {
    var n = Number(t.Jumlah || 0);
    if (t.Jenis === 'Masuk') masuk += n; else keluar += n;
    var k = t.Jenis + '|' + t.Kategori;
    kat[k] = (kat[k] || 0) + n;
  });
  var yuran = Number(settings_().YURAN_TAHUNAN) || 0, bayar = {};
  rows.forEach(function (t) { if (t.Jenis === 'Masuk' && t.Kategori === 'Yuran ahli' && t.StudentID) bayar[t.StudentID] = (bayar[t.StudentID] || 0) + Number(t.Jumlah || 0); });
  audit_(s.u, 'VIEW_FINANCE', tahun);
  return {
    tahun: tahun, rows: rows, katMasuk: KAT_MASUK, katKeluar: KAT_KELUAR, yuranTahunan: yuran,
    ringkasan: { bakiAwal: money_(bakiAwal), masuk: money_(masuk), keluar: money_(keluar), bakiAkhir: money_(bakiAwal + masuk - keluar) },
    ikutKategori: Object.keys(kat).map(function (k) { var p = k.split('|'); return { Jenis: p[0], Kategori: p[1], Jumlah: money_(kat[k]) }; })
      .sort(function (a, c) { return c.Jumlah - a.Jumlah; }),
    yuranAhli: pel.filter(function (p) { return p.Status !== 'Alumni'; }).map(function (p) {
      return { StudentID: p.StudentID, IGN: p.IGN, NamaPenuh: p.NamaPenuh, Divisyen: p.Divisyen, dibayar: money_(bayar[p.StudentID] || 0) };
    }).sort(function (a, c) { return a.dibayar - c.dibayar || (a.IGN > c.IGN ? 1 : -1); })
  };
}

function saveTx_(b, s) {
  var d = b.data || {};
  var o = {
    Tarikh: req_(d.Tarikh, 'Tarikh'), Jenis: oneOf_(d.Jenis, ['Masuk', 'Keluar'], 'Jenis'),
    Perkara: req_(d.Perkara, 'Perkara').slice(0, 200), Kaedah: String(d.Kaedah || '').slice(0, 40),
    Rujukan: String(d.Rujukan || '').slice(0, 60), StudentID: String(d.StudentID || ''), TournID: String(d.TournID || ''),
    Catatan: String(d.Catatan || '').slice(0, 300)
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.Tarikh)) throw new Error('Tarikh tidak sah');
  o.Kategori = oneOf_(d.Kategori, o.Jenis === 'Masuk' ? KAT_MASUK : KAT_KELUAR, 'Kategori');
  var raw = String(d.Jumlah || '').replace(/^\s*RM\s*/i, '').replace(/[,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Error('Jumlah mesti nombor positif, cth 30 atau 30.50');
  var n = Number(raw);
  if (!(n > 0) || n >= 1000000) throw new Error('Jumlah tidak sah');
  o.Jumlah = money_(n).toFixed(2);
  if (o.StudentID && !rows_('Pelajar').some(function (p) { return p.StudentID === o.StudentID; })) throw new Error('Pelajar tidak sah');
  if (o.TournID && !rows_('Pertandingan').some(function (t) { return t.TournID === o.TournID; })) throw new Error('Pertandingan tidak sah');
  if (d.TxID) {
    if (!rows_('Kewangan').some(function (t) { return t.TxID === d.TxID; })) throw new Error('Transaksi tidak dijumpai');
    o.TxID = d.TxID;
  } else { o.TxID = newId_('TX'); o.DirekodOleh = s.u; o.DirekodPada = now_(); }
  upsert_('Kewangan', o);
  audit_(s.u, d.TxID ? 'UPDATE_TX' : 'CREATE_TX', o.TxID + ' ' + o.Jenis + ' RM' + o.Jumlah + ' ' + o.Perkara);
  return { TxID: o.TxID };
}

function deleteTx_(b, s) {
  var t = rows_('Kewangan').filter(function (r) { return r.TxID === String(b.id); })[0];
  if (!t) throw new Error('Transaksi tidak dijumpai');
  rows_('Media').forEach(function (m) { if (m.Jenis === 'Resit' && m.RujukanID === t.TxID) removeMedia_(m); });
  deleteWhere_('Kewangan', function (r) { return r.TxID === t.TxID; });
  audit_(s.u, 'DELETE_TX', t.TxID + ' ' + t.Jenis + ' RM' + t.Jumlah + ' ' + t.Perkara);
  return { done: true };
}

function myFee_(me) {
  var yuran = Number(settings_().YURAN_TAHUNAN) || 0;
  if (!yuran) return null;
  var tahun = fmt_(new Date(), 'yyyy'), bayar = 0;
  rows_('Kewangan').forEach(function (t) {
    if (t.StudentID === me.StudentID && t.Jenis === 'Masuk' && t.Kategori === 'Yuran ahli' && String(t.Tarikh).slice(0, 4) === tahun) bayar += Number(t.Jumlah || 0);
  });
  return { tahun: tahun, jumlah: yuran, dibayar: money_(bayar) };
}

/* ============================== SIJIL PENYERTAAN ==============================
 * Sijil dijana dalam browser (PDF). Setiap sijil ada kod pengesahan unik yang boleh
 * disemak di sahkan.html, jadi sijil palsu mudah dikesan. */
function certCode_(pid) {
  var pepper = PropertiesService.getScriptProperties().getProperty('PEPPER') || '';
  var h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pepper + '|sijil|' + pid, Utilities.Charset.UTF_8)).toUpperCase();
  var out = '', chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  for (var i = 0; i < 10; i++) out += chars[parseInt(h.substr(i * 2, 2), 16) % chars.length];
  return out.slice(0, 5) + '-' + out.slice(5);
}

function certsForTournament_(b, s) {
  var tour = rows_('Pertandingan').filter(function (x) { return x.TournID === String(b.tournId); })[0];
  if (!tour) throw new Error('Pertandingan tidak dijumpai');
  if (!inDiv_(s, tour.Divisyen)) throw new Error('Forbidden: pertandingan divisyen lain');
  var pel = {};
  rows_('Pelajar').forEach(function (p) { if (stuIn_(s, p.StudentID)) pel[p.StudentID] = p; });
  var list = rows_('Penyertaan').filter(function (p) { return p.TournID === tour.TournID && p.Status === 'Selesai' && pel[p.StudentID]; })
    .map(function (p) {
      var x = pel[p.StudentID];
      return { PID: p.PID, NamaPenuh: x.NamaPenuh, IGN: x.IGN, Divisyen: x.Divisyen, Kedudukan: p.Kedudukan, Skor: p.Skor, Pasukan: p.Pasukan, kod: certCode_(p.PID) };
    });
  audit_(s.u, 'CERTS', tour.TournID + ' (' + list.length + ')');
  var cfg = settings_();
  return { tour: pick_(tour, ['TournID', 'Nama', 'TarikhMula', 'Lokasi', 'Jenis', 'Divisyen']), list: list, penandatangan: cfg.SIJIL_PENANDATANGAN, jawatan: cfg.SIJIL_JAWATAN };
}

function maskName_(n) {
  var keep = { BIN: 1, BINTI: 1, BT: 1, B: 1, 'A/L': 1, 'A/P': 1 };
  return String(n || '').split(/\s+/).filter(String).map(function (w, i) {
    return i === 0 || keep[w.toUpperCase()] ? w : w.charAt(0) + '***';
  }).join(' ');
}

function verifyCert_(b) {
  var c = CacheService.getScriptCache();
  var n = Number(c.get('verify_all') || 0);
  if (n >= 300) throw new Error('Terlalu banyak semakan. Cuba lagi sebentar.');
  c.put('verify_all', String(n + 1), 600);
  var kod = String(b.kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (kod.length !== 10) return { sah: false };
  kod = kod.slice(0, 5) + '-' + kod.slice(5);
  var tours = {}, pel = {};
  rows_('Pertandingan').forEach(function (t) { tours[t.TournID] = t; });
  rows_('Pelajar').forEach(function (p) { pel[p.StudentID] = p; });
  var hit = rows_('Penyertaan').filter(function (p) { return p.Status === 'Selesai' && pel[p.StudentID] && certCode_(p.PID) === kod; })[0];
  if (!hit) return { sah: false };
  var t = tours[hit.TournID] || {};
  return { sah: true, kod: kod, nama: maskName_(pel[hit.StudentID].NamaPenuh), pertandingan: t.Nama || '', tarikh: t.TarikhMula || '', divisyen: t.Divisyen || '', kedudukan: hit.Kedudukan || 'Penyertaan' };
}

/* ============================== KUMPULAN TETAP, SKUAD UTAMA & LIGA ==============================
 * Setiap divisyen: 4 kumpulan tetap (KAGE ALPHA/BETA/CHARLIE/DELTA + nama khas game) disusun
 * oleh kapten masing-masing, dan satu Skuad Utama (saiz game + 1) yang disusun pengurus
 * berdasarkan Skor Prestasi. Liga dalaman dikira daripada scrim berjenis "Liga dalaman". */
var GROUP_CODES = ['ALPHA', 'BETA', 'CHARLIE', 'DELTA'];

function teamCap_(div) { return ((TEAM_CFG[div] || TEAM_CFG.MLBB).size) + 1; }
function groupName_(code, div) { return 'KAGE ' + code + ' ' + (settings_()['NAMA_KHAS_' + div] || div); }
function mainSquadName_(div) { return 'KAGE ' + (settings_().NAMA_SKUAD_UTAMA || 'PRIME') + ' ' + (settings_()['NAMA_KHAS_' + div] || div); }

function teamsSetup_(b, s) {
  var divs = b.divisyen ? [oneOf_(b.divisyen, DIVS, 'Divisyen')] : (scope_(s) ? [scope_(s)] : DIVS);
  divs.forEach(function (dv) { needDiv_(s, dv); });
  var all = rows_('Pasukan'), made = 0, renamed = 0;
  divs.forEach(function (dv) {
    GROUP_CODES.forEach(function (code) {
      var t = all.filter(function (x) { return x.Divisyen === dv && x.Jenis === 'Kumpulan' && x.Kod === code; })[0];
      var nm = groupName_(code, dv);
      if (!t) {
        // Pasukan lama yang dicipta manual dengan nama kumpulan (cth "KAGE ALPHA ...") diambil alih, ahli dikekalkan
        var lama = all.filter(function (x) { return x.Divisyen === dv && x.Jenis !== 'Kumpulan' && x.Jenis !== 'Skuad Utama' && new RegExp('^\\s*KAGE\\s+' + code + '\\b', 'i').test(String(x.NamaPasukan || '')); })[0];
        if (lama) {
          var cap = teamCap_(dv), ah = String(lama.Ahli || '').split(',').filter(String);
          var lain = {}; all.forEach(function (x) { if (x.Divisyen === dv && x.Jenis === 'Kumpulan') String(x.Ahli || '').split(',').forEach(function (i) { lain[i] = 1; }); });
          ah = ah.filter(function (i) { return !lain[i]; }).slice(0, cap);
          upsert_('Pasukan', { TeamID: lama.TeamID, NamaPasukan: nm, Jenis: 'Kumpulan', Kod: code, Ahli: ah.join(','), Kapten: '' });
          ah.forEach(function (i) { lain[i] = 1; });
          lama.Jenis = 'Kumpulan'; lama.Kod = code; lama.Ahli = ah.join(',');
          made++; return;
        }
      }
      if (!t) { upsert_('Pasukan', { TeamID: newId_('PS'), Divisyen: dv, NamaPasukan: nm, Jenis: 'Kumpulan', Ahli: '', Catatan: '', Kod: code, Kapten: '' }); made++; }
      else if (t.NamaPasukan !== nm) { upsert_('Pasukan', { TeamID: t.TeamID, NamaPasukan: nm }); renamed++; }
    });
    var u = all.filter(function (x) { return x.Divisyen === dv && x.Jenis === 'Skuad Utama'; })[0];
    var un = mainSquadName_(dv);
    if (!u) { upsert_('Pasukan', { TeamID: newId_('PS'), Divisyen: dv, NamaPasukan: un, Jenis: 'Skuad Utama', Ahli: '', Catatan: 'First choice untuk kejohanan besar', Kod: 'UTAMA', Kapten: '' }); made++; }
    else if (u.NamaPasukan !== un) { upsert_('Pasukan', { TeamID: u.TeamID, NamaPasukan: un, Kod: 'UTAMA' }); renamed++; }
  });
  audit_(s.u, 'TEAMS_SETUP', divs.join(',') + ' +' + made + ' ~' + renamed);
  return { dicipta: made, dinamaSemula: renamed };
}

function teamSetCaptain_(b, s) {
  var t = rows_('Pasukan').filter(function (x) { return x.TeamID === String(b.teamId); })[0];
  if (!t) throw new Error('Pasukan tidak dijumpai');
  needDiv_(s, t.Divisyen);
  if (t.Jenis !== 'Kumpulan') throw new Error('Kapten hanya untuk kumpulan tetap. Klik "Sediakan / kemas kini kumpulan" dahulu.');
  var id = String(b.studentId || '');
  var ids = String(t.Ahli || '').split(',').filter(String), patch = { TeamID: t.TeamID, Kapten: id };
  if (id && ids.indexOf(id) < 0) {
    // Lantik pemain bebas terus: dia dimasukkan ke kumpulan ini sekali
    var p = rows_('Pelajar').filter(function (x) { return x.StudentID === id; })[0];
    if (!p || p.Status === 'Alumni' || p.Divisyen !== t.Divisyen) throw new Error('Pemain tidak sah untuk kumpulan ini');
    var other = rows_('Pasukan').filter(function (x) { return x.Jenis === 'Kumpulan' && x.Divisyen === t.Divisyen && x.TeamID !== t.TeamID && String(x.Ahli || '').split(',').indexOf(id) >= 0; })[0];
    if (other) throw new Error((p.IGN || id) + ' sudah dalam ' + other.NamaPasukan + '. Keluarkan dahulu.');
    if (ids.length >= teamCap_(t.Divisyen)) throw new Error('Kumpulan penuh (' + teamCap_(t.Divisyen) + ' ahli). Keluarkan seorang dahulu.');
    ids.push(id); patch.Ahli = ids.join(',');
  }
  upsert_('Pasukan', patch);
  audit_(s.u, 'SET_CAPTAIN', t.NamaPasukan + ' -> ' + (id || '(tiada)'));
  return { done: true };
}

function captainTeam_(s) {
  var t = rows_('Pasukan').filter(function (x) { return x.Jenis === 'Kumpulan' && x.Kapten === s.sid; })[0];
  if (!t) throw new Error('Anda bukan kapten mana-mana kumpulan');
  return t;
}

function captainAdd_(b, s) {
  var t = captainTeam_(s);
  var id = String(b.studentId || '');
  var p = rows_('Pelajar').filter(function (x) { return x.StudentID === id; })[0];
  if (!p || p.Status === 'Alumni' || p.Divisyen !== t.Divisyen) throw new Error('Pemain tidak sah untuk kumpulan ini');
  var ids = String(t.Ahli || '').split(',').filter(String);
  if (ids.indexOf(id) >= 0) throw new Error('Sudah dalam pasukan');
  if (ids.length >= teamCap_(t.Divisyen)) throw new Error('Pasukan penuh (' + teamCap_(t.Divisyen) + ' ahli)');
  var other = rows_('Pasukan').filter(function (x) { return x.Jenis === 'Kumpulan' && x.Divisyen === t.Divisyen && String(x.Ahli || '').split(',').indexOf(id) >= 0; })[0];
  if (other) throw new Error((p.IGN || id) + ' sudah dalam ' + other.NamaPasukan);
  ids.push(id);
  upsert_('Pasukan', { TeamID: t.TeamID, Ahli: ids.join(',') });
  audit_(s.u, 'CAPTAIN_ADD', t.NamaPasukan + ' + ' + (p.IGN || id));
  return { done: true };
}

function captainRemove_(b, s) {
  var t = captainTeam_(s);
  var id = String(b.studentId || '');
  if (id === s.sid) throw new Error('Kapten tidak boleh keluarkan diri sendiri. Hubungi pengurus.');
  var ids = String(t.Ahli || '').split(',').filter(String);
  if (ids.indexOf(id) < 0) throw new Error('Bukan ahli pasukan');
  upsert_('Pasukan', { TeamID: t.TeamID, Ahli: ids.filter(function (x) { return x !== id; }).join(',') });
  audit_(s.u, 'CAPTAIN_REMOVE', t.NamaPasukan + ' - ' + id);
  return { done: true };
}

/** Skor Prestasi (0-100) untuk perlumbaan Skuad Utama:
 *  30% prestasi scrim (KDA / purata kill), 20% win rate scrim, 25% kehadiran latihan, 25% XP relatif. */
function performanceScores_(ctx, stats, div) {
  var pel = ctx.pelajar.filter(function (p) { return p.Status !== 'Alumni' && p.Divisyen === div; });
  var agg = scrimAgg_(ctx.scrim, ctx.scrimStat);
  var maxXP = 1;
  pel.forEach(function (p) { maxXP = Math.max(maxXP, (stats[p.StudentID] || { xp: 0 }).xp); });
  var t = today_();
  var sesi = ctx.sesi.filter(function (x) { return (x.Divisyen === 'SEMUA' || x.Divisyen === div) && (x.Tarikh < t || x.Status === 'Ditutup') && sesiJenis_(x) === 'Latihan game'; });
  var out = {};
  pel.forEach(function (p) {
    var a = agg[p.StudentID], xp = (stats[p.StudentID] || { xp: 0 }).xp;
    var hadir = 0;
    sesi.forEach(function (x) { if (ctx.kehadiran.some(function (k) { return k.SesiID === x.SesiID && k.StudentID === p.StudentID && (k.Status === 'Hadir' || k.Status === 'Lewat'); })) hadir++; });
    var hadirPct = sesi.length ? hadir / sesi.length : 0;
    var perf = a ? Math.min(1, a.kda / (div === 'PUBG' ? 5 : 5)) : 0;
    var win = a ? a.winRate / 100 : 0;
    var skor = Math.round(100 * (0.30 * perf + 0.20 * win + 0.25 * hadirPct + 0.25 * (xp / maxXP)));
    out[p.StudentID] = {
      IGN: p.IGN, Role: p.Role, skor: skor, kda: a ? a.kda : 0, winRate: a ? a.winRate : 0, main: a ? a.main : 0,
      mvp: a ? a.mvp : 0, heroUtama: a ? a.heroUtama : [], heroKump: heroGroups_(div, a ? a.heroUtama : []), level: levelOf_(xp).name,
      hadir: Math.round(hadirPct * 100), xp: xp, layak: eligibility_(p, ctx.sekatan).eligible
    };
  });
  return out;
}

var PUBG_POINTS = { 1: 10, 2: 6, 3: 5, 4: 4, 5: 3, 6: 2, 7: 1, 8: 1 };
/** Jadual liga dalaman. MLBB/eFootball: menang 3, seri 1, kalah 0. PUBG: mata kedudukan + 1 mata setiap kill. */
function leagueTable_(ctx, div) {
  var mula = settings_().LIGA_MULA || (fmt_(new Date(), 'yyyy') + '-01-01');
  var groups = ctx.pasukan.filter(function (t) { return t.Jenis === 'Kumpulan' && t.Divisyen === div; });
  var tb = {};
  groups.forEach(function (g) { tb[g.TeamID] = { TeamID: g.TeamID, NamaPasukan: g.NamaPasukan, Kod: g.Kod, main: 0, menang: 0, seri: 0, kalah: 0, untuk: 0, lawan: 0, kill: 0, chicken: 0, mata: 0 }; });
  ctx.scrim.filter(function (x) { return x.Jenis === 'Liga dalaman' && x.Divisyen === div && x.Tarikh >= mula; }).forEach(function (x) {
    if (div === 'PUBG') {
      var r = tb[x.TeamA]; if (!r) return;
      var kills = ctx.scrimStat.filter(function (q) { return q.ScrimID === x.ScrimID; }).reduce(function (a, q) { return a + (Number(q.K) || 0); }, 0);
      r.main++; r.kill += kills; if (Number(x.Kedudukan) === 1) { r.chicken++; r.menang++; }
      r.mata += (PUBG_POINTS[Number(x.Kedudukan)] || 0) + kills;
      return;
    }
    var A = tb[x.TeamA], B = tb[x.TeamB];
    if (!A || !B) return;
    var a = Number(x.SkorA) || 0, b = Number(x.SkorB) || 0;
    A.main++; B.main++; A.untuk += a; A.lawan += b; B.untuk += b; B.lawan += a;
    if (a > b) { A.menang++; B.kalah++; A.mata += 3; }
    else if (b > a) { B.menang++; A.kalah++; B.mata += 3; }
    else { A.seri++; B.seri++; A.mata++; B.mata++; }
  });
  return Object.keys(tb).map(function (k) { var r = tb[k]; r.beza = r.untuk - r.lawan; return r; })
    .sort(function (a, b) { return b.mata - a.mata || b.beza - a.beza || b.kill - a.kill || String(a.Kod).localeCompare(String(b.Kod)); });
}

function teamsOverview_(b, s) {
  var ctx = loadCtx_();
  var stats = computeStats_(ctx);
  var out = {};
  DIVS.forEach(function (dv) {
    if (!inDiv_(s, dv)) return;
    var sc = performanceScores_(ctx, stats, dv);
    out[dv] = {
      cap: teamCap_(dv),
      calon: Object.keys(sc).map(function (id) { var o = sc[id]; o.StudentID = id; return o; }).sort(function (a, c) { return c.skor - a.skor; }),
      liga: leagueTable_(ctx, dv)
    };
  });
  return out;
}

/** Susunan latihan berasaskan kumpulan tetap: ahli hadir kekal dalam kumpulan sendiri;
 *  kumpulan yang kurang orang dipinjamkan pemain hadir lain ikut role yang diperlukan. */
function buildFromGroups_(present, groups, div) {
  var cfg = TEAM_CFG[div] || TEAM_CFG.MLBB, size = cfg.size;
  var byId = {};
  present.forEach(function (p) { byId[p.StudentID] = p; });
  var used = {}, teams = [];
  groups.forEach(function (g) {
    var mine = String(g.Ahli || '').split(',').filter(function (id) { return byId[id]; }).map(function (id) { return byId[id]; });
    if (mine.length < Math.max(2, size - 2)) return; // terlalu sikit, jadi pemain pinjaman
    var tm = { nama: g.NamaPasukan, TeamID: g.TeamID, ahli: [], slot: {} };
    var sr = cfg.wajib ? cfg.roles.slice(0, cfg.wajib) : cfg.roles;
    mine.sort(function (a, b) { return b.xp - a.xp; });
    var rest = [];
    // pusingan 1: role utama masing-masing
    mine.forEach(function (p) {
      if (sr.indexOf(p.Role) >= 0 && !tm.slot[p.Role]) {
        tm.slot[p.Role] = 1;
        var m = mem_(p, p.Role); m.kapten = g.Kapten === p.StudentID; tm.ahli.push(m); used[p.StudentID] = 1;
      } else rest.push(p);
    });
    // pusingan 2: role berganda isi role yang kosong (off-role), selebihnya simpanan
    rest.forEach(function (p) {
      if (tm.ahli.length >= size + 1) return;
      var miss = sr.filter(function (r) { return !tm.slot[r]; });
      var slot = tm.ahli.length >= size ? 'Simpanan' : (miss[0] || p.Role || 'Bebas');
      if (miss[0] && slot === miss[0]) tm.slot[slot] = 1;
      var m = mem_(p, slot); m.kapten = g.Kapten === p.StudentID; tm.ahli.push(m); used[p.StudentID] = 1;
    });
    teams.push(tm);
  });
  var slotRoles = cfg.wajib ? cfg.roles.slice(0, cfg.wajib) : cfg.roles;
  var pool = present.filter(function (p) { return !used[p.StudentID]; }).sort(function (a, b) { return b.xp - a.xp; });
  // isi kumpulan yang kurang orang dengan pemain pinjaman (role diperlukan dahulu)
  var guard = 0;
  while (pool.length && guard++ < 200) {
    var need = teams.filter(function (t) { return t.ahli.length < size; });
    if (!need.length) break;
    need.sort(function (a, b) { return a.ahli.length - b.ahli.length || teamXP_(a) - teamXP_(b); });
    var tm = need[0];
    var miss = slotRoles.filter(function (r) { return !tm.slot[r]; });
    var idx = pool.findIndex(function (p) { return miss.indexOf(p.Role) >= 0; });
    if (idx < 0) idx = 0;
    var p = pool.splice(idx, 1)[0];
    var slot = miss.indexOf(p.Role) >= 0 ? p.Role : (miss[0] || p.Role || 'Bebas');
    tm.slot[slot] = 1;
    var m = mem_(p, slot); m.pinjam = true;
    tm.ahli.push(m);
  }
  var extra = { pasukan: [], lebihan: [] };
  if (pool.length >= Math.max(2, size - 2)) extra = buildTeams_(pool, div);
  else extra.lebihan = pool.map(function (p) { return mem_(p, 'Menunggu giliran'); });
  teams.forEach(function (t) { t.kosong = slotRoles.filter(function (r) { return !t.slot[r]; }); t.xp = teamXP_(t); delete t.slot; });
  extra.pasukan.forEach(function (t) { t.nama = 'KAGE CAMPURAN' + (extra.pasukan.length > 1 ? ' ' + t.nama.replace('KAGE ', '') : ''); });
  return { pasukan: teams.concat(extra.pasukan), lebihan: extra.lebihan };
}

/** Buang ahli yang sudah tiada / alumni daripada semua pasukan; kosongkan kapten yang tiada. */
function cleanTeams_() {
  var active = {};
  rows_('Pelajar').forEach(function (p) { if (p.Status !== 'Alumni') active[p.StudentID] = 1; });
  rows_('Pasukan').forEach(function (t) {
    var ids = String(t.Ahli || '').split(',').filter(String);
    var keep = ids.filter(function (id) { return active[id]; });
    var kap = keep.indexOf(t.Kapten) >= 0 ? t.Kapten : '';
    if (keep.length !== ids.length || kap !== t.Kapten) upsert_('Pasukan', { TeamID: t.TeamID, Ahli: keep.join(','), Kapten: kap });
  });
}

/* ============================== LAPORAN LATIHAN (pengurus) ==============================
 * Satu laporan ringkas bagi setiap sesi: apa dilatih, pemain menonjol, kelemahan, tindakan seterusnya.
 * Guru penasihat baca ringkasan mingguan dalam tab Laporan. */
function reportsPending_(s) {
  var t = today_(), done = {};
  rows_('LaporanSesi').forEach(function (r) { done[r.SesiID] = 1; });
  var dari = fmt_(new Date(Date.now() - 14 * 86400000), 'yyyy-MM-dd');
  return rows_('Sesi').filter(function (x) {
    return sesiJenis_(x) !== 'Mesyuarat' && x.Tarikh <= t && x.Tarikh >= dari && !done[x.SesiID] && (scope_(s) ? x.Divisyen === scope_(s) : true);
  }).length;
}

function listReports_(b, s) {
  var sesi = {}, byId = {};
  rows_('Sesi').forEach(function (x) { sesi[x.SesiID] = x; });
  rows_('Pelajar').forEach(function (p) { byId[p.StudentID] = p; });
  var hd = {};
  rows_('Kehadiran').forEach(function (k) { if (k.Status === 'Hadir' || k.Status === 'Lewat') hd[k.SesiID] = (hd[k.SesiID] || 0) + 1; });
  return rows_('LaporanSesi').filter(function (r) { return inDiv_(s, r.Divisyen); })
    .sort(function (a, c) { return a.Tarikh < c.Tarikh ? 1 : -1; }).slice(0, 200).map(function (r) {
      var c = strip_(r), x = sesi[r.SesiID] || {};
      c.Tajuk = x.Tajuk || '(sesi dipadam)'; c.Jenis = x.SesiID ? sesiJenis_(x) : ''; c.hadir = hd[r.SesiID] || 0;
      c.Minggu = weekKey_(r.Tarikh);
      c.menonjol = idList_(r.Menonjol).map(function (id) { return { StudentID: id, IGN: byId[id] ? byId[id].IGN : '(dipadam)' }; });
      c.mvp = idList_(r.MVP).map(function (id) { return { StudentID: id, IGN: byId[id] ? byId[id].IGN : '(dipadam)' }; });
      return c;
    });
}

function saveReport_(b, s) {
  var d = b.data || {};
  var x = sesiOf_(d.SesiID, s);
  needDiv_(s, x.Divisyen);
  if (x.Tarikh > today_()) throw new Error('Laporan hanya boleh ditulis pada atau selepas hari sesi');
  var hadir = {};
  rows_('Kehadiran').forEach(function (k) { if (k.SesiID === x.SesiID && (k.Status === 'Hadir' || k.Status === 'Lewat')) hadir[k.StudentID] = 1; });
  var ids = [].concat(d.Menonjol || []).join(',').split(',').map(function (v) { return v.trim(); }).filter(String);
  ids.forEach(function (id) { if (!hadir[id]) throw new Error('Pemain menonjol mesti dari senarai yang hadir'); });
  var mvp = idList_([].concat(d.MVP || []).join(','));
  mvp.forEach(function (id) { if (!hadir[id]) throw new Error('MVP mesti dari senarai yang hadir'); });
  if (mvp.length > 6) throw new Error('Maksimum 6 MVP (satu bagi setiap game yang dimenangi)');
  var old = rows_('LaporanSesi').filter(function (r) { return r.SesiID === x.SesiID; })[0];
  var o = {
    LID: old ? old.LID : newId_('LP'), SesiID: x.SesiID, Divisyen: x.Divisyen, Tarikh: x.Tarikh,
    Fokus: req_(d.Fokus, 'Fokus latihan').slice(0, 600), Menonjol: idList_(ids.join(',')).slice(0, 10).join(','), MVP: mvp.join(','),
    Kelemahan: String(d.Kelemahan || '').slice(0, 600), Tindakan: String(d.Tindakan || '').slice(0, 600), Catatan: String(d.Catatan || '').slice(0, 400),
    DitulisOleh: s.u, DikemasKini: now_()
  };
  upsert_('LaporanSesi', o);
  audit_(s.u, 'SAVE_REPORT', x.SesiID);
  return { LID: o.LID };
}

/* ============================== CADANGAN SKUAD UTAMA ==============================
 * Pengurus cadang masuk/keluar dengan justifikasi. Guru penasihat (superadmin) luluskan atau tolak.
 * Bila diluluskan, pasukan Skuad Utama dikemas kini terus. */
var CADANGAN_TINDAKAN = ['Masuk', 'Keluar'];

function mainSquad_(div) {
  return rows_('Pasukan').filter(function (t) { return t.Divisyen === div && t.Jenis === 'Skuad Utama'; })[0];
}

function listProposals_(b, s) {
  var byId = {};
  rows_('Pelajar').forEach(function (p) { byId[p.StudentID] = p; });
  var ctx = loadCtx_(), stats = computeStats_(ctx), sc = {};
  DIVS.forEach(function (dv) { if (inDiv_(s, dv)) sc[dv] = performanceScores_(ctx, stats, dv); });
  return rows_('CadanganSkuad').filter(function (c) { return inDiv_(s, c.Divisyen); })
    .sort(function (a, c) { return (a.Status === 'Menunggu' ? 0 : 1) - (c.Status === 'Menunggu' ? 0 : 1) || (a.Tarikh < c.Tarikh ? 1 : -1); })
    .slice(0, 150).map(function (c) {
      var o = strip_(c), p = byId[c.StudentID], x = (sc[c.Divisyen] || {})[c.StudentID] || {};
      o.IGN = p ? p.IGN : '(dipadam)'; o.Role = p ? p.Role : '';
      o.skor = x.skor || 0; o.hadirPct = x.hadir || 0; o.kda = x.kda || 0; o.winRate = x.winRate || 0; o.layak = x.layak !== false;
      return o;
    });
}

function proposeSquad_(b, s) {
  var id = String(b.studentId || '');
  var p = rows_('Pelajar').filter(function (x) { return x.StudentID === id; })[0];
  if (!p || p.Status === 'Alumni') throw new Error('Pemain tidak sah');
  needDiv_(s, p.Divisyen);
  var tindakan = oneOf_(b.tindakan, CADANGAN_TINDAKAN, 'Tindakan');
  var just = req_(b.justifikasi, 'Justifikasi');
  if (just.length < 20) throw new Error('Tulis justifikasi sekurang-kurangnya satu ayat (20 aksara)');
  var u = mainSquad_(p.Divisyen);
  if (!u) throw new Error('Skuad Utama ' + p.Divisyen + ' belum disediakan. Klik "Sediakan / kemas kini kumpulan" dahulu.');
  var ahli = String(u.Ahli || '').split(',').filter(String);
  if (tindakan === 'Masuk' && ahli.indexOf(id) >= 0) throw new Error((p.IGN || id) + ' sudah dalam Skuad Utama');
  if (tindakan === 'Keluar' && ahli.indexOf(id) < 0) throw new Error((p.IGN || id) + ' bukan ahli Skuad Utama');
  if (rows_('CadanganSkuad').some(function (c) { return c.StudentID === id && c.Status === 'Menunggu'; })) throw new Error('Sudah ada cadangan menunggu untuk ' + (p.IGN || id));
  var o = { CID: newId_('CS'), Tarikh: now_(), Divisyen: p.Divisyen, StudentID: id, Tindakan: tindakan, Justifikasi: just.slice(0, 800), Status: 'Menunggu', DicadangOleh: s.u, DiputusOleh: '', TarikhKeputusan: '', KomenGuru: '' };
  upsert_('CadanganSkuad', o);
  audit_(s.u, 'PROPOSE_SQUAD', tindakan + ' ' + (p.IGN || id));
  return { CID: o.CID };
}

function cancelProposal_(b, s) {
  var c = rows_('CadanganSkuad').filter(function (x) { return x.CID === String(b.id || ''); })[0];
  if (!c) throw new Error('Cadangan tidak dijumpai');
  if (c.Status !== 'Menunggu') throw new Error('Cadangan sudah diputuskan');
  if (s.role !== 'superadmin' && c.DicadangOleh !== s.u) throw new Error('Hanya pencadang boleh tarik balik');
  deleteWhere_('CadanganSkuad', function (x) { return x.CID === c.CID; });
  audit_(s.u, 'CANCEL_PROPOSAL', c.CID);
  return { done: true };
}

function decideSquad_(b, s) {
  var c = rows_('CadanganSkuad').filter(function (x) { return x.CID === String(b.id || ''); })[0];
  if (!c) throw new Error('Cadangan tidak dijumpai');
  if (c.Status !== 'Menunggu') throw new Error('Cadangan sudah diputuskan');
  var lulus = b.keputusan === 'Diluluskan';
  if (!lulus && b.keputusan !== 'Ditolak') throw new Error('Keputusan tidak sah');
  if (lulus) {
    var u = mainSquad_(c.Divisyen);
    if (!u) throw new Error('Skuad Utama ' + c.Divisyen + ' tidak dijumpai');
    var ahli = String(u.Ahli || '').split(',').filter(String), patch = { TeamID: u.TeamID };
    if (c.Tindakan === 'Masuk') {
      if (ahli.indexOf(c.StudentID) < 0) {
        if (ahli.length >= teamCap_(c.Divisyen)) throw new Error('Skuad Utama penuh (' + teamCap_(c.Divisyen) + '). Luluskan cadangan keluar dahulu.');
        var p = rows_('Pelajar').filter(function (x) { return x.StudentID === c.StudentID; })[0];
        if (!p || p.Status === 'Alumni') throw new Error('Pemain tidak lagi aktif');
        ahli.push(c.StudentID);
      }
    } else {
      ahli = ahli.filter(function (x) { return x !== c.StudentID; });
      if (u.Kapten === c.StudentID) patch.Kapten = '';
    }
    patch.Ahli = ahli.join(',');
    upsert_('Pasukan', patch);
  }
  upsert_('CadanganSkuad', { CID: c.CID, Status: lulus ? 'Diluluskan' : 'Ditolak', DiputusOleh: s.u, TarikhKeputusan: now_(), KomenGuru: String(b.komen || '').slice(0, 400) });
  audit_(s.u, 'DECIDE_SQUAD', c.CID + ' ' + (lulus ? 'lulus' : 'tolak'));
  return { done: true };
}

/* ============================== JADUAL LATIHAN MINGGUAN ==============================
 * Jadual tetap (hari + masa) mencipta Sesi secara automatik untuk 7 hari akan datang.
 * Dijalankan secara malas (lazy) bila senarai sesi / dashboard dibuka, sekali sehari,
 * dan serta-merta bila jadual disimpan. Sesi auto yang dipadam = tarikh itu dilangkau. */
var HARI = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
var JADUAL_HARI_KE_DEPAN = 7;

/** Senarai tarikh {tarikh, hari(1=Isnin..7=Ahad)} bermula hari ini */
function nextDays_(n) {
  var p = today_().split('-').map(Number), out = [];
  for (var i = 0; i < n; i++) {
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + i, 12));
    out.push({ tarikh: d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2), hari: (d.getUTCDay() + 6) % 7 + 1 });
  }
  return out;
}

function ensureScheduled_(force) {
  var c = CacheService.getScriptCache(), t = today_();
  if (!force && c.get('jadual_ok') === t) return 0;
  var jad = rows_('Jadual').filter(function (j) { return j.Aktif === 'Ya'; });
  var n = 0;
  if (jad.length) {
    var lock = null;
    if (!force) { lock = LockService.getScriptLock(); if (lock.tryLock && !lock.tryLock(5000)) return 0; }
    try {
      var ada = {};
      rows_('Sesi').forEach(function (x) { if (x.JadualID) ada[x.JadualID + '|' + x.Tarikh] = 1; });
      var days = nextDays_(JADUAL_HARI_KE_DEPAN);
      jad.forEach(function (j) {
        var langkau = String(j.Langkau || '').split(',');
        days.forEach(function (d) {
          if (Number(j.Hari) !== d.hari || ada[j.JID + '|' + d.tarikh] || langkau.indexOf(d.tarikh) >= 0) return;
          upsert_('Sesi', {
            SesiID: newId_('SS'), Tarikh: d.tarikh, Divisyen: j.Divisyen, Tajuk: j.Tajuk, Mula: j.Mula, Tamat: j.Tamat,
            Rahsia: Utilities.getUuid() + Utilities.getUuid(), XP: j.XP, Status: 'Dibuka', DibuatOleh: 'JADUAL', Susunan: '', Jenis: j.Jenis, JadualID: j.JID
          });
          ada[j.JID + '|' + d.tarikh] = 1; n++;
        });
      });
    } finally { if (lock) lock.releaseLock(); }
  }
  c.put('jadual_ok', t, 21600);
  return n;
}

function listSchedule_(b, s) {
  return rows_('Jadual').filter(function (j) { return inDiv_(s, j.Divisyen); })
    .sort(function (a, c) { return Number(a.Hari) - Number(c.Hari) || (a.Mula > c.Mula ? 1 : -1); })
    .map(function (j) { var o = strip_(j); o.NamaHari = HARI[Number(j.Hari)] || ''; return o; });
}

/** Buang sesi auto akan datang yang belum ada kehadiran (supaya boleh dijana semula ikut jadual baharu) */
function clearFutureAuto_(jid) {
  var t = today_(), hd = {};
  rows_('Kehadiran').forEach(function (k) { hd[k.SesiID] = 1; });
  var buang = rows_('Sesi').filter(function (x) { return x.JadualID === jid && x.Tarikh >= t && !hd[x.SesiID]; }).map(function (x) { return x.SesiID; });
  if (buang.length) deleteWhere_('Sesi', function (x) { return buang.indexOf(x.SesiID) >= 0; });
  return buang.length;
}

function saveSchedule_(b, s) {
  var d = b.data || {};
  var o = {
    Hari: String(Number(d.Hari)), Divisyen: oneOf_(d.Divisyen, DIVS_ALL, 'Divisyen'), Tajuk: req_(d.Tajuk, 'Tajuk').slice(0, 120),
    Jenis: oneOf_(d.Jenis || 'Latihan game', SESI_JENIS, 'Jenis sesi'), Mula: String(d.Mula || ''), Tamat: String(d.Tamat || ''),
    XP: String(Math.max(0, Math.min(50, Number(d.XP || 5)))), Aktif: d.Aktif === 'Tidak' ? 'Tidak' : 'Ya'
  };
  if (!(Number(o.Hari) >= 1 && Number(o.Hari) <= 7)) throw new Error('Pilih hari');
  ['Mula', 'Tamat'].forEach(function (k) { if (!/^\d{2}:\d{2}$/.test(o[k])) throw new Error(k + ' mesti HH:MM'); });
  if (o.Tamat <= o.Mula) throw new Error('Masa tamat mesti selepas masa mula');
  needDiv_(s, o.Divisyen);
  if (d.JID) {
    var old = rows_('Jadual').filter(function (j) { return j.JID === String(d.JID); })[0];
    if (!old) throw new Error('Jadual tidak dijumpai');
    needDiv_(s, old.Divisyen);
    o.JID = old.JID;
    clearFutureAuto_(o.JID);
  } else { o.JID = newId_('J'); o.DibuatOleh = s.u; o.Langkau = ''; }
  upsert_('Jadual', o);
  var dicipta = ensureScheduled_(true);
  audit_(s.u, 'SAVE_SCHEDULE', o.JID + ' ' + HARI[Number(o.Hari)] + ' ' + o.Mula);
  return { JID: o.JID, dicipta: dicipta };
}

function deleteSchedule_(b, s) {
  var j = rows_('Jadual').filter(function (r) { return r.JID === String(b.id || ''); })[0];
  if (!j) throw new Error('Jadual tidak dijumpai');
  needDiv_(s, j.Divisyen);
  var n = clearFutureAuto_(j.JID);
  deleteWhere_('Jadual', function (r) { return r.JID === j.JID; });
  audit_(s.u, 'DELETE_SCHEDULE', j.JID);
  return { done: true, sesiDibuang: n };
}

/** Jadual tetap untuk paparan pelajar (divisyen sendiri + SEMUA) */
function myScheduleList_(me) {
  return rows_('Jadual').filter(function (j) { return j.Aktif === 'Ya' && (j.Divisyen === 'SEMUA' || j.Divisyen === me.Divisyen); })
    .sort(function (a, c) { return Number(a.Hari) - Number(c.Hari) || (a.Mula > c.Mula ? 1 : -1); })
    .map(function (j) { return { Hari: HARI[Number(j.Hari)] || '', Tajuk: j.Tajuk, Jenis: j.Jenis, Mula: j.Mula, Tamat: j.Tamat, XP: j.XP }; });
}

/* ============================== KAPTEN PERTANDINGAN & LINEUP ==============================
 * Guru/pengurus lantik seorang kapten bagi setiap pasukan dalam pertandingan (Penyertaan.Kapten).
 * Kapten susun lineup setiap perlawanan: pemain utama, simpanan dan pertukaran.
 * Pasukan = medan Pasukan dalam Penyertaan (kosong = satu pasukan sahaja). */
var LINEUP_KEPUTUSAN = ['', 'Menang', 'Kalah', 'Seri'];

function tourTeam_(tid, pasukan, pen) {
  return (pen || rows_('Penyertaan')).filter(function (p) {
    return p.TournID === tid && String(p.Pasukan || '') === String(pasukan || '') && (p.Status === 'Diluluskan' || p.Status === 'Selesai');
  });
}

function lineupSize_(tour, capDiv) {
  var dv = tour.Divisyen === 'SEMUA' ? capDiv : tour.Divisyen;
  return (TEAM_CFG[dv] || TEAM_CFG.MLBB).size;
}

/** Data lineup untuk dashboard pelajar: pasukan pertandingan saya (kapten boleh edit) */
function myLineups_(ctx, me, byId) {
  var t = today_(), tours = {}, lus = rows_('Lineup');
  ctx.pertandingan.forEach(function (x) { tours[x.TournID] = x; });
  return ctx.penyertaan.filter(function (p) {
    var x = tours[p.TournID];
    return p.StudentID === me.StudentID && (p.Status === 'Diluluskan' || p.Status === 'Selesai') && x &&
      (x.Status !== 'Selesai' || lus.some(function (l) { return l.TournID === x.TournID; })) && (!x.TarikhMula || x.TarikhMula >= monthsAgo_(2));
  }).map(function (p) {
    var x = tours[p.TournID], team = tourTeam_(p.TournID, p.Pasukan, ctx.penyertaan), kap = team.filter(function (r) { return r.Kapten === 'Ya'; })[0];
    var amKap = p.Kapten === 'Ya';
    function nm(id) { return byId[id] ? byId[id].IGN : '(dipadam)'; }
    function list(csv) { return String(csv || '').split(',').filter(String).map(function (id) { return { k: amKap ? id : undefined, IGN: nm(id), saya: id === me.StudentID }; }); }
    return {
      TournID: x.TournID, Nama: x.Nama, TarikhMula: x.TarikhMula, Divisyen: x.Divisyen, Status: x.Status, Pasukan: p.Pasukan || '',
      kapten: kap ? nm(kap.StudentID) : '', amKapten: amKap, saiz: lineupSize_(x, me.Divisyen), bolehUbah: amKap && x.Status !== 'Selesai',
      ahli: team.map(function (r) { var q = byId[r.StudentID] || {}; return { k: amKap ? r.StudentID : undefined, IGN: q.IGN || '(dipadam)', Role: q.Role || '', saya: r.StudentID === me.StudentID, kapten: r.Kapten === 'Ya' }; }),
      perlawanan: lus.filter(function (l) { return l.TournID === x.TournID && String(l.Pasukan || '') === String(p.Pasukan || ''); })
        .sort(function (a, c) { return a.DikemasKini < c.DikemasKini ? -1 : 1; })
        .map(function (l) { return { LUID: l.LUID, Perlawanan: l.Perlawanan, Lawan: l.Lawan, Utama: list(l.Utama), Simpanan: list(l.Simpanan), Tukar: l.Tukar, Keputusan: l.Keputusan, Catatan: l.Catatan }; })
    };
  }).sort(function (a, c) { return a.TarikhMula < c.TarikhMula ? 1 : -1; });
}

function captainOf_(s, tid, pasukan) {
  var tour = rows_('Pertandingan').filter(function (x) { return x.TournID === String(tid || ''); })[0];
  if (!tour) throw new Error('Pertandingan tidak dijumpai');
  var mine = rows_('Penyertaan').filter(function (p) { return p.TournID === tour.TournID && p.StudentID === s.sid && p.Kapten === 'Ya' && String(p.Pasukan || '') === String(pasukan || ''); })[0];
  if (!mine) throw new Error('Anda bukan kapten pasukan ini untuk pertandingan ini');
  if (mine.Status !== 'Diluluskan' && mine.Status !== 'Selesai') throw new Error('Penyertaan anda belum diluluskan');
  if (tour.Status === 'Selesai') throw new Error('Pertandingan sudah selesai. Lineup tidak boleh diubah lagi.');
  return { tour: tour, me: mine };
}

function saveLineup_(b, s) {
  var d = b.data || {};
  var c = captainOf_(s, d.TournID, d.Pasukan);
  var team = {};
  tourTeam_(c.tour.TournID, c.me.Pasukan).forEach(function (r) { team[r.StudentID] = 1; });
  function ids(v) { return [].concat(v || []).join(',').split(',').map(function (x) { return x.trim(); }).filter(String); }
  var utama = ids(d.Utama), simp = ids(d.Simpanan);
  utama.concat(simp).forEach(function (id) { if (!team[id]) throw new Error('Pemain mesti ahli pasukan yang diluluskan untuk pertandingan ini'); });
  if (!utama.length) throw new Error('Pilih pemain utama');
  var size = lineupSize_(c.tour, pelDiv_(s.sid));
  if (utama.length > size) throw new Error('Maksimum ' + size + ' pemain utama');
  if (simp.some(function (id) { return utama.indexOf(id) >= 0; })) throw new Error('Pemain yang sama tidak boleh jadi utama dan simpanan');
  var old = d.LUID ? rows_('Lineup').filter(function (l) { return l.LUID === String(d.LUID); })[0] : null;
  if (d.LUID && (!old || old.TournID !== c.tour.TournID || String(old.Pasukan || '') !== String(c.me.Pasukan || ''))) throw new Error('Lineup tidak dijumpai');
  var o = {
    LUID: old ? old.LUID : newId_('LU'), TournID: c.tour.TournID, Pasukan: c.me.Pasukan || '',
    Perlawanan: req_(d.Perlawanan, 'Perlawanan').slice(0, 60), Lawan: String(d.Lawan || '').slice(0, 80),
    Utama: utama.join(','), Simpanan: simp.join(','), Tukar: String(d.Tukar || '').slice(0, 400),
    Keputusan: oneOf_(String(d.Keputusan || ''), LINEUP_KEPUTUSAN, 'Keputusan'), Catatan: String(d.Catatan || '').slice(0, 300),
    Oleh: s.u, DikemasKini: old ? old.DikemasKini : now_()
  };
  upsert_('Lineup', o);
  audit_(s.u, 'SAVE_LINEUP', c.tour.TournID + ' ' + o.Perlawanan);
  return { LUID: o.LUID };
}

function deleteLineup_(b, s) {
  var l = rows_('Lineup').filter(function (x) { return x.LUID === String(b.id || ''); })[0];
  if (!l) throw new Error('Lineup tidak dijumpai');
  captainOf_(s, l.TournID, l.Pasukan);
  deleteWhere_('Lineup', function (x) { return x.LUID === l.LUID; });
  audit_(s.u, 'DELETE_LINEUP', l.LUID);
  return { done: true };
}

/** Paparan guru/pengurus dalam Peserta */
function listLineups_(b, s) {
  var tour = rows_('Pertandingan').filter(function (x) { return x.TournID === String(b.tournId || ''); })[0];
  if (!tour) throw new Error('Pertandingan tidak dijumpai');
  if (!inDiv_(s, tour.Divisyen)) throw new Error('Forbidden: pertandingan divisyen lain');
  var byId = {};
  rows_('Pelajar').forEach(function (p) { byId[p.StudentID] = p; });
  function nm(csv) { return String(csv || '').split(',').filter(String).map(function (id) { return byId[id] ? byId[id].IGN : '(dipadam)'; }); }
  return rows_('Lineup').filter(function (l) { return l.TournID === tour.TournID; })
    .sort(function (a, c) { return (a.Pasukan > c.Pasukan ? 1 : a.Pasukan < c.Pasukan ? -1 : 0) || (a.DikemasKini < c.DikemasKini ? -1 : 1); })
    .map(function (l) { var o = strip_(l); o.Utama = nm(l.Utama); o.Simpanan = nm(l.Simpanan); return o; });
}

/* ============================== PROFIL PERIBADI (isi sendiri, kemudian dikunci) ==============================
 * Selepas log masuk pertama (tukar kata laluan sementara), pelajar wajib semak & lengkapkan maklumat
 * peribadi. Selepas dihantar, profil dikunci (ProfilKunci = Ya). IGN & rank tertinggi masih boleh
 * ditukar sendiri. Untuk kemas kini lain, superadmin klik "Buka profil" (ProfilKunci = Buka). */
var PROFIL_MEDAN = ['NamaPenuh', 'IC', 'Tingkatan', 'Kelas', 'TelPelajar', 'TelIbuBapa', 'Email', 'GameID', 'Role'];

function myProfile_(b, s) {
  var me = rows_('Pelajar').filter(function (p) { return p.StudentID === s.sid; })[0];
  if (!me) throw new Error('Profil tidak dijumpai');
  var o = pick_(me, PROFIL_MEDAN.concat(['StudentID', 'Divisyen', 'IGN', 'RankTertinggi']));
  o.kunci = me.ProfilKunci === 'Ya';
  if (o.kunci) {
    // profil dikunci: paparkan bertopeng sahaja (elak data penuh keluar tanpa perlu)
    o.IC = o.IC ? o.IC.slice(0, 2) + '****-**-' + o.IC.slice(-4) : '';
    ['TelPelajar', 'TelIbuBapa'].forEach(function (k) { o[k] = o[k] ? o[k].slice(0, 3) + '****' + o[k].slice(-3) : ''; });
  }
  o.Tingkatan = String(o.Tingkatan || tingkatanOf_(me) || '');
  o.roles = (TEAM_CFG[me.Divisyen] || TEAM_CFG.MLBB).roles;
  return o;
}

function saveMyProfile_(b, s) {
  var all = rows_('Pelajar');
  var me = all.filter(function (p) { return p.StudentID === s.sid; })[0];
  if (!me) throw new Error('Profil tidak dijumpai');
  if (me.ProfilKunci === 'Ya') throw new Error('Profil sudah dikunci. Minta guru penasihat buka semula jika perlu kemas kini.');
  var d = b.data || {}, o = { StudentID: me.StudentID };
  PROFIL_MEDAN.forEach(function (k) { o[k] = String(d[k] === undefined ? '' : d[k]).trim(); });
  req_(o.NamaPenuh, 'Nama penuh'); req_(o.IC, 'No. kad pengenalan'); req_(o.Kelas, 'Kelas');
  req_(o.TelIbuBapa, 'No. telefon ibu bapa / penjaga'); req_(o.GameID, 'ID game');
  oneOf_(o.Tingkatan, ['1', '2', '3', '4', '5'], 'Tingkatan');
  o.NamaPenuh = o.NamaPenuh.toUpperCase().slice(0, 120);
  o.IC = normalizeIC_(o.IC);
  if (all.some(function (p) { return p.IC === o.IC && p.StudentID !== me.StudentID; })) throw new Error('No. IC sudah didaftarkan oleh ahli lain. Hubungi guru penasihat.');
  ['TelPelajar', 'TelIbuBapa'].forEach(function (k) { if (o[k] && !/^\+?[0-9][0-9\s-]{8,14}$/.test(o[k])) throw new Error('No. telefon tidak sah: ' + o[k]); });
  if (o.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.Email)) throw new Error('Emel tidak sah');
  var roles = (TEAM_CFG[me.Divisyen] || TEAM_CFG.MLBB).roles;
  if (roles.length) oneOf_(o.Role, roles, 'Role'); else o.Role = o.Role.slice(0, 60);
  ['Kelas', 'GameID', 'Email'].forEach(function (k) { o[k] = o[k].slice(0, 120); });
  o.ProfilKunci = 'Ya'; o.TarikhProfil = now_();
  upsert_('Pelajar', o);
  audit_(s.u, 'SAVE_MY_PROFILE', me.StudentID); // nilai tidak direkod dalam audit (PDPA)
  return { done: true };
}

function setProfileLock_(b, s) {
  var me = rows_('Pelajar').filter(function (p) { return p.StudentID === String(b.studentId || ''); })[0];
  if (!me) throw new Error('Pelajar tidak dijumpai');
  var v = b.buka ? 'Buka' : 'Ya';
  upsert_('Pelajar', { StudentID: me.StudentID, ProfilKunci: v });
  audit_(s.u, b.buka ? 'UNLOCK_PROFILE' : 'LOCK_PROFILE', me.StudentID);
  return { ProfilKunci: v };
}
