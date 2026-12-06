/**
 * KONFIGURASI KAGE
 * 1. Deploy apps-script/Code.js sebagai Web App (lihat README.md).
 * 2. Tampal URL Web App (berakhir dengan /exec) di API_URL.
 * Selagi API_URL kosong, portal berjalan dalam MOD DEMO (data rekaan dalam browser).
 * URL ini BUKAN rahsia — semua akses dikawal oleh login + session token di server.
 */
window.KAGE_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbwga3w8W-oviqFxwKSB9LjR_vsGMESZjxJ8oPGk9FVrJpDlBJ-wBwqA24qDIkHSp-nnvQ/exec',

  // Ikon lane MLBB pada tab kad pemain (pilihan). Kosong = ikon garis biasa.
  // Hanya guna fail yang kelab ada kebenaran untuk guna, cth: { EXP: 'assets/img/lane/exp.png', JGL: ..., MID: ..., ROAM: ..., GOLD: ... }
  LANE_ICON: {},

  GAMES: {
    MLBB: {
      nama: 'Mobile Legends: Bang Bang', short: 'MLBB', sejak: 2024,
      roles: ['Roamer', 'Jungler', 'Mid Laner', 'EXP Laner', 'Gold Laner'],
      ranks: ['Warrior', 'Elite', 'Master', 'Grandmaster', 'Epic', 'Legend', 'Mythic', 'Mythical Honor', 'Mythical Glory', 'Mythical Immortal'],
      idHint: 'User ID (Zone ID), cth: 128844551 (2201)'
    },
    PUBG: {
      nama: 'PUBG Mobile', short: 'PUBG', sejak: 2025,
      roles: ['IGL (In-Game Leader)', 'Fragger / Assaulter', 'Support', 'Sniper', 'Scout'],
      ranks: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Crown', 'Ace', 'Ace Master', 'Ace Dominator', 'Conqueror'],
      idHint: 'Character ID (10 digit)'
    },
    EFOOTBALL: {
      nama: 'eFootball', short: 'eFootball', sejak: 2026,
      roles: ['Possession Game', 'Quick Counter', 'Long Ball Counter', 'Out Wide', 'Long Ball'],
      ranks: ['Division 10', 'Division 9', 'Division 8', 'Division 7', 'Division 6', 'Division 5', 'Division 4', 'Division 3', 'Division 2', 'Division 1'],
      idHint: 'User ID eFootball'
    }
  },

  KEDUDUKAN: ['', 'Juara', 'Naib Johan', 'Tempat Ketiga', 'Tempat Keempat', 'Top 8', 'Peringkat Kumpulan', 'Penyertaan'],

  KATEGORI_SEKATAN: [
    'Akademik (bawah gred D subjek teras)',
    'Disiplin kategori B/C',
    'Kehadiran sekolah bawah 80%',
    'Tiada kebenaran ibu bapa',
    'Komitmen latihan',
    'Lain-lain'
  ],

  JAWATAN: ['Penasihat', 'Pengerusi', 'Naib Pengerusi', 'Setiausaha/Bendahari', 'Media', 'Pengurus MLBB', 'Pengurus PUBG', 'Pengurus eFootball', 'Kapten MLBB', 'Kapten PUBG', 'Jurulatih']
};
