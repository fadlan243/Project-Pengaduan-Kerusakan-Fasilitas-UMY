// ================================================================
// SIPKFU - Core Data, Constants, Auto-Purge & Dynamic Statistics
// File: js/core/data.js
// ================================================================

const RETENTION_DAYS = 30; // Riwayat laporan otomatis terhapus setelah 30 hari (1 bulan)

function daysAgoIso(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().split('T')[0];
}

function daysAgoFullIso(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

// Data Gedung & Ruangan Resmi UMY
const INITIAL_BUILDINGS_DATA = [
  {
    faculty: 'Fakultas Teknik & Teknologi Informasi',
    building_code: 'F',
    building_name: 'Gedung Siti Walidah (F)',
    rooms: ['F 101', 'F 102', 'F 103', 'F 104', 'F 201', 'F 202', 'F 203', 'F 204', 'F 301', 'F 302', 'F 303', 'F 304'],
  },
  {
    faculty: 'Fakultas Hukum & FEB',
    building_code: 'AR-A',
    building_name: 'Gedung AR Fachruddin A',
    rooms: ['AR 101', 'AR 102', 'AR 103', 'AR 201', 'AR 202', 'AR 203', 'AR 301', 'AR 302', 'AR 303', 'AR 401', 'AR 402'],
  },
  {
    faculty: 'Fakultas Ilmu Sosial & Ilmu Politik',
    building_code: 'KB',
    building_name: 'Gedung Ki Bagus Hadikusumo',
    rooms: ['KB 101', 'KB 102', 'KB 103', 'KB 201', 'KB 202', 'KB 203', 'KB 301', 'KB 302', 'KB 303'],
  },
  {
    faculty: 'Fakultas Kedokteran & Ilmu Kesehatan',
    building_code: 'FKIK',
    building_name: 'Gedung FKIK UMY',
    rooms: ['FKIK 101', 'FKIK 102', 'FKIK 201', 'FKIK 202', 'FKIK 301', 'FKIK 302'],
  },
];

const INITIAL_GEDUNG_LIST = INITIAL_BUILDINGS_DATA.map(b => ({
  id: b.building_code,
  building_code: b.building_code,
  name: b.building_name,
  building_name: b.building_name,
  faculty: b.faculty,
}));

const INITIAL_RUANGAN_MAP = INITIAL_BUILDINGS_DATA.reduce((acc, b) => {
  acc[b.building_code] = [...b.rooms];
  return acc;
}, {});

const INITIAL_KATEGORI_LIST = [
  { id: 'listrik', name: 'Listrik & Kelistrikan', icon: '⚡', color: '#f59e0b' },
  { id: 'air', name: 'Air & Sanitasi', icon: '💧', color: '#10b981' },
  { id: 'ac', name: 'AC & Pendingin', icon: '❄️', color: '#0ea5e9' },
  { id: 'mebel', name: 'Mebel & Perabot', icon: '🪑', color: '#6366f1' },
  { id: 'komputer', name: 'Komputer & IT', icon: '💻', color: '#ef4444' },
  { id: 'proyektor', name: 'Proyektor & AV', icon: '📽️', color: '#8b5cf6' },
  { id: 'pintu', name: 'Pintu & Jendela', icon: '🚪', color: '#ec4899' },
  { id: 'lantai', name: 'Lantai & Dinding', icon: '🏗️', color: '#14b8a6' },
  { id: 'lainnya', name: 'Lainnya', icon: '🔧', color: '#64748b' },
];

let GEDUNG_LIST = JSON.parse(JSON.stringify(INITIAL_GEDUNG_LIST));
let RUANGAN_MAP = JSON.parse(JSON.stringify(INITIAL_RUANGAN_MAP));
let KATEGORI_LIST = JSON.parse(JSON.stringify(INITIAL_KATEGORI_LIST));

const PRIORITAS_LIST = [
  { id: 'low', name: 'Rendah', color: 'success' },
  { id: 'medium', name: 'Sedang', color: 'warning' },
  { id: 'high', name: 'Tinggi', color: 'danger' },
  { id: 'critical', name: 'Kritis', color: 'critical' },
];

// Alur Status:
// pending       -> Menunggu Validasi Awal Admin (& pemilihan petugas)
// process       -> Sedang Dikerjakan Petugas (termasuk jika diminta revisi oleh Admin)
// waiting_admin -> Petugas sudah unggah foto bukti, Menunggu Validasi Hasil oleh Admin
// done          -> Disetujui Admin & Selesai (Masuk Riwayat selama 30 hari)
// rejected      -> Ditolak Admin saat validasi awal (Masuk Riwayat selama 30 hari)
const STATUS_LIST = [
  { id: 'pending', name: 'Menunggu Validasi', badge: 'badge-pending' },
  { id: 'process', name: 'Sedang Dikerjakan', badge: 'badge-process' },
  { id: 'waiting_admin', name: 'Validasi Hasil Admin', badge: 'badge-verified' },
  { id: 'done', name: 'Selesai', badge: 'badge-done' },
  { id: 'rejected', name: 'Ditolak', badge: 'badge-rejected' },
];

const FAKULTAS_LIST = [
  'Fakultas Teknik & Teknologi Informasi',
  'Fakultas Hukum & FEB',
  'Fakultas Ilmu Sosial & Ilmu Politik',
  'Fakultas Kedokteran & Ilmu Kesehatan',
  'Biro Sarana & Prasarana',
  'Biro Teknik & Pemeliharaan',
  'Bagian Akademik',
  'Bagian Keuangan',
  'Bagian Kemahasiswaan',
];

// Photo upload constants
const PHOTO_MAX_COUNT = 2;       // maks 2 foto per unggahan
const PHOTO_MAX_SIZE_MB = 10;    // maks 10 MB per foto
const PHOTO_MAX_SIZE_BYTES = PHOTO_MAX_SIZE_MB * 1024 * 1024;

// Initial Seed Users — role: admin | mahasiswa | dosen | staf | petugas
const INITIAL_USERS = [
  {
    id: 'U001',
    email: 'admin@umy.ac.id',
    password: 'admin123',
    name: 'Ir. Budi Santoso, M.T.',
    role: 'admin',
    nip: 'NIP-196801011990031001',
    jabatan: 'Kepala Biro Sarana & Prasarana',
    fakultas: 'Biro Sarana & Prasarana',
    telepon: '0274-387656',
    avatar: 'BS',
    createdAt: '2024-01-01',
  },
  {
    id: 'U002',
    email: 'mahasiswa@umy.ac.id',
    password: 'mhs123',
    name: 'Ahmad Fauzi',
    role: 'mahasiswa',
    nim: '20220140001',
    fakultas: 'Fakultas Teknik & Teknologi Informasi',
    prodi: 'Teknologi Informasi',
    telepon: '081234567890',
    avatar: 'AF',
    createdAt: '2024-02-15',
  },
  {
    id: 'U003',
    email: 'petugas@umy.ac.id',
    password: 'ptgs123',
    name: 'Hendra Wijaya',
    role: 'petugas',
    nip: 'PTG-2023-003',
    fakultas: 'Biro Teknik & Pemeliharaan',
    divisi: 'Tim Kelistrikan & AV',
    telepon: '081298765432',
    avatar: 'HW',
    createdAt: '2023-06-01',
  },
  {
    id: 'U004',
    email: 'siti@umy.ac.id',
    password: 'mhs456',
    name: 'Siti Rahayu',
    role: 'mahasiswa',
    nim: '20220130045',
    fakultas: 'Fakultas Hukum & FEB',
    prodi: 'Ilmu Hukum',
    telepon: '085678901234',
    avatar: 'SR',
    createdAt: '2024-03-10',
  },
  {
    id: 'U005',
    email: 'dosen@umy.ac.id',
    password: 'dosen123',
    name: 'Dr. Rina Handayani, M.Sc.',
    role: 'dosen',
    nip: 'NIP-197503152001122002',
    fakultas: 'Fakultas Teknik & Teknologi Informasi',
    prodi: 'Teknologi Informasi',
    telepon: '081345678901',
    avatar: 'RH',
    createdAt: '2023-08-01',
  },
  {
    id: 'U006',
    email: 'staf@umy.ac.id',
    password: 'staf123',
    name: 'Agus Prabowo',
    role: 'staf',
    nip: 'STF-2022-006',
    fakultas: 'Fakultas Ilmu Sosial & Ilmu Politik',
    jabatan: 'Staf Administrasi',
    telepon: '082134567890',
    avatar: 'AP',
    createdAt: '2022-11-15',
  },
  {
    id: 'U007',
    email: 'petugas2@umy.ac.id',
    password: 'ptgs456',
    name: 'Wahyu Setiawan',
    role: 'petugas',
    nip: 'PTG-2022-007',
    fakultas: 'Biro Teknik & Pemeliharaan',
    divisi: 'Tim AC & Mekanikal',
    telepon: '083456789012',
    avatar: 'WS',
    createdAt: '2022-09-01',
  },
];

// Initial Seed Complaints (Menggunakan data gedung & ruangan baru: F, AR-A, KB, FKIK)
const INITIAL_COMPLAINTS = [
  {
    id: 'RPT-001',
    title: 'Lampu Kelas F 102 Mati',
    deskripsi: 'Lampu di kelas F 102 Gedung Siti Walidah (F) sudah mati sejak kemarin dan mengganggu kegiatan perkuliahan. Mohon segera diperbaiki.',
    gedung: 'F',
    ruangan: 'F 102',
    kategori: 'listrik',
    prioritas: 'high',
    status: 'process',
    userId: 'U002',
    userName: 'Ahmad Fauzi',
    userRole: 'mahasiswa',
    petugasId: 'U003',
    petugasName: 'Hendra Wijaya',
    tanggal: daysAgoIso(4),
    updatedAt: daysAgoIso(2),
    foto: ['https://placehold.co/300x200/0f1f3d/60a5fa?text=Foto+Kerusakan+F+102'],
    fotoValidasi: [],
    komentar: [
      { user: 'Ir. Budi Santoso, M.T.', role: 'admin', pesan: 'Laporan divalidasi dan ditugaskan kepada Hendra Wijaya.', waktu: daysAgoIso(3) + ' 08:30' },
      { user: 'Hendra Wijaya', role: 'petugas', pesan: 'Sudah dicek di ruang F 102, perlu penggantian 3 buah lampu TL 36W.', waktu: daysAgoIso(2) + ' 09:00' },
    ],
    estimasiSelesai: daysAgoIso(-1),
    aiSuggestion: 'Berdasarkan laporan ini, kemungkinan penyebab adalah usia lampu yang habis atau masalah pada ballast. Rekomendasi: Ganti lampu TL dengan LED untuk efisiensi energi.',
    ai_auto_category: true,
  },
  {
    id: 'RPT-002',
    title: 'AC Ruang AR 201 Bocor & Tidak Dingin',
    deskripsi: 'Air menetes dari unit indoor AC di ruang AR 201 Gedung AR Fachruddin A. Selain itu suhu tidak cukup dingin meski sudah diatur di 16°C.',
    gedung: 'AR-A',
    ruangan: 'AR 201',
    kategori: 'ac',
    prioritas: 'critical',
    status: 'waiting_admin',
    userId: 'U004',
    userName: 'Siti Rahayu',
    userRole: 'mahasiswa',
    petugasId: 'U007',
    petugasName: 'Wahyu Setiawan',
    tanggal: daysAgoIso(3),
    updatedAt: daysAgoIso(1),
    foto: ['https://placehold.co/300x200/0f1f3d/60a5fa?text=Foto+AC+AR+201'],
    fotoValidasi: ['https://placehold.co/300x200/0f3d1f/60fa6a?text=Bukti+Servis+AC+AR+201'],
    catatanPetugas: 'Saluran pembuangan AC di AR 201 sudah dibersihkan dan tekanan freon sudah ditambah. Unit kembali dingin dan tidak menetes.',
    komentar: [
      { user: 'Ir. Budi Santoso, M.T.', role: 'admin', pesan: 'Laporan divalidasi dan ditugaskan ke Wahyu Setiawan (Tim AC).', waktu: daysAgoIso(3) + ' 10:00' },
      { user: 'Wahyu Setiawan', role: 'petugas', pesan: 'Perbaikan selesai, saluran pembuangan sudah dibersihkan dan bukti foto telah diunggah. Menunggu validasi hasil oleh Admin.', waktu: daysAgoIso(1) + ' 15:20' },
    ],
    estimasiSelesai: daysAgoIso(0),
    aiSuggestion: 'AC bocor biasanya disebabkan oleh saluran pembuangan tersumbat atau freon rendah. Diperlukan servis AC dan pembersihan filter.',
    ai_auto_category: true,
  },
  {
    id: 'RPT-003',
    title: 'Proyektor F 201 Tidak Dapat Menyala',
    deskripsi: 'Proyektor di ruang F 201 Gedung Siti Walidah (F) tidak bisa dinyalakan sama sekali. Tombol power tidak merespons.',
    gedung: 'F',
    ruangan: 'F 201',
    kategori: 'proyektor',
    prioritas: 'medium',
    status: 'done',
    userId: 'U002',
    userName: 'Ahmad Fauzi',
    userRole: 'mahasiswa',
    petugasId: 'U003',
    petugasName: 'Hendra Wijaya',
    tanggal: daysAgoIso(7),
    updatedAt: daysAgoIso(5),
    selesaiAt: daysAgoIso(5),
    closedAt: daysAgoFullIso(5),
    foto: ['https://placehold.co/300x200/0f1f3d/60a5fa?text=Proyektor+F+201+Rusak'],
    fotoValidasi: ['https://placehold.co/300x200/0f3d1f/60fa6a?text=Bukti+Proyektor+F+201+Normal'],
    catatanPetugas: 'Fuse proyektor di ruang F 201 sudah diganti baru dan diuji nyala.',
    komentar: [
      { user: 'Hendra Wijaya', role: 'petugas', pesan: 'Proyektor sudah diperbaiki, masalah pada fuse yang putus.', waktu: daysAgoIso(5) + ' 11:00' },
      { user: 'Ir. Budi Santoso, M.T.', role: 'admin', pesan: 'Hasil perbaikan dan foto bukti telah divalidasi. Laporan selesai.', waktu: daysAgoIso(5) + ' 13:00' },
    ],
    estimasiSelesai: daysAgoIso(5),
    rating: { stars: 5, comment: 'Penanganan sangat cepat dan proyektor ruang F 201 sudah kembali normal!', at: daysAgoFullIso(5) },
    aiSuggestion: 'Masalah proyektor tidak menyala sering disebabkan fuse putus, masalah power supply, atau lampu proyektor yang aus.',
    ai_auto_category: true,
  },
  {
    id: 'RPT-004',
    title: 'Wastafel & Keran Air Ruang FKIK 102 Bocor',
    deskripsi: 'Keran wastafel di ruang FKIK 102 Gedung FKIK UMY patah dan air terus merembes ke lantai.',
    gedung: 'FKIK',
    ruangan: 'FKIK 102',
    kategori: 'air',
    prioritas: 'high',
    status: 'pending',
    userId: 'U004',
    userName: 'Siti Rahayu',
    userRole: 'mahasiswa',
    petugasId: null,
    petugasName: null,
    tanggal: daysAgoIso(1),
    updatedAt: daysAgoIso(1),
    foto: [],
    fotoValidasi: [],
    komentar: [],
    estimasiSelesai: null,
    aiSuggestion: 'Kebocoran keran memerlukan penggantian katup atau unit keran baru oleh teknisi sanitasi.',
    ai_auto_category: true,
  },
  {
    id: 'RPT-005',
    title: 'Kursi Kuliah Ruang KB 101 Banyak yang Goyah',
    deskripsi: 'Terdapat 6 kursi kuliah di ruang KB 101 Gedung Ki Bagus Hadikusumo yang kaki-kakinya goyah dan berbahaya jika diduduki.',
    gedung: 'KB',
    ruangan: 'KB 101',
    kategori: 'mebel',
    prioritas: 'medium',
    status: 'pending',
    userId: 'U006',
    userName: 'Agus Prabowo',
    userRole: 'staf',
    petugasId: null,
    petugasName: null,
    tanggal: daysAgoIso(0),
    updatedAt: daysAgoIso(0),
    foto: ['https://placehold.co/300x200/0f1f3d/60a5fa?text=Kursi+KB+101+Rusak'],
    fotoValidasi: [],
    komentar: [],
    estimasiSelesai: null,
    aiSuggestion: 'Kerusakan kursi memerlukan pengelasan rangka atau penggantian unit kursi baru.',
    ai_auto_category: true,
  },
  {
    id: 'RPT-006',
    title: 'Komputer & Jaringan Ruang F 301 Bermasalah',
    deskripsi: 'Beberapa unit komputer di ruang F 301 Gedung Siti Walidah (F) tidak bisa terkoneksi jaringan lokal dan mengalami layar hitam saat boot.',
    gedung: 'F',
    ruangan: 'F 301',
    kategori: 'komputer',
    prioritas: 'high',
    status: 'process',
    userId: 'U005',
    userName: 'Dr. Rina Handayani, M.Sc.',
    userRole: 'dosen',
    petugasId: 'U003',
    petugasName: 'Hendra Wijaya',
    tanggal: daysAgoIso(2),
    updatedAt: daysAgoIso(1),
    foto: [],
    fotoValidasi: [],
    komentar: [
      { user: 'Hendra Wijaya', role: 'petugas', pesan: 'Sedang dilakukan pengecekan switch jaringan dan instalasi ulang di ruang F 301.', waktu: daysAgoIso(1) + ' 10:00' },
    ],
    estimasiSelesai: daysAgoIso(-2),
    aiSuggestion: 'Perlu pemeriksaan konektor RJ45, switch ruangan, serta pengecekan boot drive PC.',
    ai_auto_category: true,
  },
];

// Initial Seed Notifications
const INITIAL_NOTIFICATIONS = [
  { id: 'N001', userId: 'U002', complaintId: 'RPT-001', message: 'Laporan RPT-001 (Lampu Kelas F 102 Mati) telah divalidasi admin dan sedang dikerjakan oleh Hendra Wijaya', waktu: '2 jam lalu', read: false, type: 'status_update', kind: 'process' },
  { id: 'N002', userId: 'U002', complaintId: 'RPT-003', message: '✅ Perbaikan SELESAI! Proyektor F 201 telah divalidasi selesai oleh Admin. Silakan cek bukti foto perbaikan di Riwayat.', waktu: '3 hari lalu', read: true, type: 'repair_done', kind: 'done' },
  { id: 'N003', userId: 'U003', complaintId: 'RPT-001', message: 'Anda ditugaskan oleh Admin untuk menangani laporan RPT-001 (Lampu Kelas F 102 Mati)', waktu: '5 jam lalu', read: false, type: 'new_report', kind: 'assigned' },
  { id: 'N004', userId: 'U001', complaintId: 'RPT-002', message: 'Petugas Wahyu Setiawan telah mengunggah bukti perbaikan RPT-002 (AC Ruang AR 201) dan menunggu validasi akhir Admin', waktu: '1 jam lalu', read: false, type: 'admin_alert', kind: 'waiting_admin' },
  { id: 'N005', userId: 'U004', complaintId: 'RPT-002', message: 'Petugas selesai memperbaiki RPT-002 (AC Ruang AR 201), sedang menunggu validasi hasil oleh Admin', waktu: '1 jam lalu', read: false, type: 'status_update', kind: 'waiting_admin' },
  { id: 'N006', userId: 'U005', complaintId: 'RPT-006', message: 'Laporan RPT-006 (Ruang F 301) sedang dikerjakan oleh Hendra Wijaya', waktu: '6 jam lalu', read: false, type: 'status_update', kind: 'process' },
];

let MOCK_USERS = JSON.parse(JSON.stringify(INITIAL_USERS));
let MOCK_COMPLAINTS = JSON.parse(JSON.stringify(INITIAL_COMPLAINTS));
let MOCK_NOTIFICATIONS = JSON.parse(JSON.stringify(INITIAL_NOTIFICATIONS));

// ----------------------------------------------------------------
// Status Helpers: Laporan Berjalan vs Riwayat & Retensi 30 Hari
// ----------------------------------------------------------------
function isActiveComplaint(c) {
  return ['pending', 'process', 'waiting_admin'].includes(c.status);
}

function isHistoryComplaint(c) {
  return ['done', 'rejected'].includes(c.status);
}

function getClosedTimestamp(c) {
  const raw = c.closedAt || c.selesaiAt || c.updatedAt || c.tanggal;
  const ms = raw ? new Date(raw).getTime() : NaN;
  return isNaN(ms) ? Date.now() : ms;
}

function getRemainingHistoryDays(c) {
  if (!isHistoryComplaint(c)) return RETENTION_DAYS;
  const elapsedDays = (Date.now() - getClosedTimestamp(c)) / 86400000;
  return Math.max(0, Math.ceil(RETENTION_DAYS - elapsedDays));
}

// Hapus otomatis laporan di Riwayat yang sudah lewat dari 30 hari (1 bulan)
function purgeExpiredHistory() {
  let removed = 0;
  for (let i = MOCK_COMPLAINTS.length - 1; i >= 0; i--) {
    const c = MOCK_COMPLAINTS[i];
    if (isHistoryComplaint(c) && getRemainingHistoryDays(c) <= 0) {
      MOCK_COMPLAINTS.splice(i, 1);
      removed++;
    }
  }
  return removed;
}

// ----------------------------------------------------------------
// Dynamic Statistics Calculator (Real-time from MOCK_COMPLAINTS)
// ----------------------------------------------------------------
function computeStats() {
  purgeExpiredHistory();
  const totalLaporan = MOCK_COMPLAINTS.length;
  const activeLaporan = MOCK_COMPLAINTS.filter(isActiveComplaint).length;
  const riwayatLaporan = MOCK_COMPLAINTS.filter(isHistoryComplaint).length;

  const pending = MOCK_COMPLAINTS.filter(c => c.status === 'pending').length;
  const processOnly = MOCK_COMPLAINTS.filter(c => c.status === 'process').length;
  const waitingAdmin = MOCK_COMPLAINTS.filter(c => c.status === 'waiting_admin').length;
  const proses = processOnly + waitingAdmin;
  const selesai = MOCK_COMPLAINTS.filter(c => c.status === 'done').length;
  const ditolak = MOCK_COMPLAINTS.filter(c => c.status === 'rejected').length;
  const critical = MOCK_COMPLAINTS.filter(c => isActiveComplaint(c) && c.prioritas === 'critical').length;

  const rated = MOCK_COMPLAINTS.filter(c => c.rating && typeof c.rating.stars === 'number');
  const kepuasanRata = rated.length > 0
    ? (rated.reduce((sum, c) => sum + c.rating.stars, 0) / rated.length).toFixed(1)
    : '4.5';

  const completedWithDates = MOCK_COMPLAINTS.filter(c => c.status === 'done' && c.tanggal && c.selesaiAt);
  let rataWaktuSelesai = '2.0 hari';
  if (completedWithDates.length > 0) {
    const totalDays = completedWithDates.reduce((acc, c) => {
      const diff = (new Date(c.selesaiAt) - new Date(c.tanggal)) / (1000 * 60 * 60 * 24);
      return acc + Math.max(1, Math.round(diff));
    }, 0);
    rataWaktuSelesai = `${(totalDays / completedWithDates.length).toFixed(1)} hari`;
  }

  const palette = ['#f59e0b', '#10b981', '#0ea5e9', '#6366f1', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b'];
  const katCounts = {};
  MOCK_COMPLAINTS.forEach(c => {
    katCounts[c.kategori] = (katCounts[c.kategori] || 0) + 1;
  });

  const byKategori = KATEGORI_LIST
    .map((k, idx) => ({
      id: k.id,
      kategori: k.name.split(' ')[0],
      fullName: k.name,
      count: katCounts[k.id] || 0,
      color: k.color || palette[idx % palette.length],
    }))
    .filter(item => item.count > 0);

  const gedungCounts = {};
  MOCK_COMPLAINTS.forEach(c => {
    gedungCounts[c.gedung] = (gedungCounts[c.gedung] || 0) + 1;
  });

  const byGedung = GEDUNG_LIST.map(g => ({
    id: g.id,
    gedung: g.id.length <= 2 ? `Ged. ${g.id}` : g.id,
    fullName: `${g.name}${g.faculty ? ' — ' + g.faculty : ''}`,
    count: gedungCounts[g.id] || 0,
  }));

  return {
    totalLaporan,
    activeLaporan,
    riwayatLaporan,
    pending,
    processOnly,
    waitingAdmin,
    proses,
    selesai,
    ditolak,
    critical,
    rataWaktuSelesai,
    kepuasanRata,
    ratedCount: rated.length,
    laporanBulanIni: totalLaporan,
    byGedung,
    byKategori,
  };
}

// ----------------------------------------------------------------
// Domain Helper Functions
// ----------------------------------------------------------------
function generateId(prefix) {
  const max = MOCK_COMPLAINTS.reduce((m, c) => {
    const n = parseInt(String(c.id).split('-')[1], 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

function getRoleLabel(role) {
  const map = {
    admin: 'Administrator',
    mahasiswa: 'Mahasiswa',
    dosen: 'Dosen',
    staf: 'Staf',
    petugas: 'Petugas Teknik',
  };
  return map[role] || role;
}

function getRoleBadgeInfo(role) {
  const map = {
    admin: { label: '👑 Admin', cls: 'priority-high' },
    petugas: { label: '🔧 Petugas', cls: 'priority-medium' },
    dosen: { label: '👨‍🏫 Dosen', cls: 'priority-low' },
    staf: { label: '💼 Staf', cls: 'priority-low' },
    mahasiswa: { label: '🎓 Mahasiswa', cls: 'priority-low' },
  };
  return map[role] || { label: role, cls: 'priority-low' };
}

function isReporterRole(role) {
  return ['mahasiswa', 'dosen', 'staf'].includes(role);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const d = new Date(dateStr);
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return 'Baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

function getStatusBadge(status) {
  const s = STATUS_LIST.find(x => x.id === status);
  return s ? { name: s.name, cls: s.badge } : { name: status, cls: '' };
}

function getPrioritasBadge(prioritas) {
  const map = {
    low: { name: 'Rendah', cls: 'priority-low' },
    medium: { name: 'Sedang', cls: 'priority-medium' },
    high: { name: 'Tinggi', cls: 'priority-high' },
    critical: { name: 'Kritis', cls: 'priority-critical' },
  };
  return map[prioritas] || { name: prioritas, cls: '' };
}

function getStatusColor(status) {
  const map = {
    pending: '#f59e0b',
    process: '#0ea5e9',
    waiting_admin: '#6366f1',
    done: '#10b981',
    rejected: '#ef4444',
  };
  return map[status] || '#64748b';
}

function getPrioritasColor(p) {
  return { low: '#10b981', medium: '#f59e0b', high: '#ef4444', critical: '#dc2626' }[p] || '#64748b';
}

function getGedungName(id) {
  const g = GEDUNG_LIST.find(x => x.id === id);
  return g ? g.name : id;
}

function getGedungFaculty(id) {
  const g = GEDUNG_LIST.find(x => x.id === id);
  return g && g.faculty ? g.faculty : '';
}

function getKategoriName(id) {
  const k = KATEGORI_LIST.find(x => x.id === id);
  return k ? `${k.icon} ${k.name}` : id;
}

function pushNotif(userId, message, type = 'status_update', complaintId = null, kind = null) {
  MOCK_NOTIFICATIONS.push({
    id: 'N' + Date.now() + Math.random().toString(36).slice(2, 6),
    userId,
    message,
    type,
    complaintId,
    kind,
    waktu: 'Baru saja',
    ts: new Date().toISOString(),
    read: false,
    inChat: false,
  });
}

function notifTime(n) {
  return n.ts ? timeAgo(n.ts) : n.waktu;
}
