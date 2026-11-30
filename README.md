# SIPKFU — Sistem Informasi Pengaduan Kerusakan Fasilitas UMY

Aplikasi web berbasis *Single Page Application* (SPA) untuk pelaporan, validasi, penugasan, dan pemantauan perbaikan kerusakan fasilitas kampus **Universitas Muhammadiyah Yogyakarta (UMY)** lewat **Chat Asisten SIFA** (percakapan) yang kategori & prioritas laporannya dianalisis oleh **model AI**.

---

## Struktur Folder Proyek

```text
Project Pengaduan Kerusakan Fasilitas UMY/
├── index.html                        # Entry point utama aplikasi
├── README.md                         # Dokumentasi struktur & alur sistem
├── package.json                      # Skrip `npm start` (server statis) untuk Railway / lokal
├── vercel.json                       # Konfigurasi deploy Vercel (header keamanan)
├── .gitignore                        # File yang tidak ikut di-commit
├── api/
│   └── classify.js                   # Serverless function (Vercel): klasifikasi laporan oleh model AI
├── dev-server.js                     # Server lokal (static + /api/classify) untuk uji AI tanpa Vercel
├── .env.example                      # Contoh variabel lingkungan (API key)
├── assets/
│   └── favicon.svg                   # Ikon aplikasi (favicon)
├── css/
│   └── style.css                     # Design system, proporsi tombol, dan komponen CSS
└── js/
    ├── core/                         # 1. Modul Inti (Data, Storage, Auth, Utilities)
    │   ├── data.js                   # Konstanta, data awal (seed), retensi 30 hari & statistik
    │   ├── store.js                  # Penyimpanan localStorage & sinkronisasi lintas tab
    │   ├── auth.js                   # Autentikasi, sesi pengguna, manajemen profil & password
    │   └── utils.js                  # Toast, Modal, SVG Icons, Chart, Deteksi AI & Kompresi Foto
    │
    ├── ui/                           # 2. Komponen UI Umum
    │   ├── layout.js                 # Sidebar (navigasi per role), Header, & Panel Notifikasi
    │   ├── cards.js                  # Badge Status/Prioritas & Kartu Laporan (ComplaintCard)
    │   ├── detail-modal.js           # Modal Detail Laporan (Timeline 4 Tahap) & Modal Rating
    │   └── charts.js                 # Grafik statistik (Chart.js): donat kategori & batang per gedung
    │
    ├── vendor/                       # Library pihak ketiga (disimpan lokal, tanpa CDN)
    │   ├── chart.umd.js              # Chart.js v4.4.7 (lisensi MIT)
    │   └── chart.js.LICENSE.md
    │
    ├── pages/                        # 3. Halaman Terpisah per Role
    │   ├── auth.page.js              # Halaman Login & Registrasi
    │   ├── mahasiswa.page.js         # Halaman khusus Mahasiswa (Dashboard & Laporan Berjalan)
    │   ├── dosen.page.js             # Halaman khusus Dosen (Dashboard & Laporan Berjalan)
    │   ├── staf.page.js              # Halaman khusus Staf (Dashboard & Laporan Berjalan)
    │   ├── petugas.page.js           # Halaman khusus Petugas (Dashboard & Tugas Berjalan)
    │   ├── admin.page.js             # Halaman khusus Admin (Dashboard, Antrian, Laporan, Statistik, Pengguna, Master Data)
    │   └── shared.page.js            # Halaman Bersama lintas role (Riwayat 30 Hari, Profil, Notifikasi)
    │
    ├── features/                     # 4. Logika Fitur Terpisah per Role
    │   ├── chat.js                   # Chatbot SIFA (Pelaporan percakapan untuk Mahasiswa/Dosen/Staf)
    │   ├── chat-widget.js            # Widget chatbot melayang di semua halaman pelapor
    │   ├── auth.feature.js           # Fitur Login, Register, Lupa Password, Demo Login, Profil
    │   ├── pelapor.feature.js        # Fitur Pelapor (Filter laporan, Komentar, Rating, Notifikasi)
    │   ├── petugas.feature.js        # Fitur Petugas (Upload Foto Bukti Perbaikan & Ajukan ke Admin)
    │   └── admin.feature.js          # Fitur Admin (Validasi Tahap 1 & 2, CRUD Pengguna & Master Data, Export CSV)
    │
    └── app.js                        # 5. Router & Controller Utama
```

---

## Fitur AI pada Chat SIFA

Saat pelapor menceritakan kerusakan, deskripsinya dikirim ke `/api/classify` (serverless function) yang memanggil model AI Google Gemini (default `gemini-3.5-flash-lite`, tersedia free tier) untuk menentukan **kategori** dan **prioritas**. Hasil AI divalidasi, lalu dipakai di laporan.
Jika AI tidak tersedia (offline, timeout, key belum diisi), Chat SIFA otomatis memakai **deteksi rule-based** (kata kunci) sehingga aplikasi tetap berjalan.

**Pengaturan:**
1. Buat API key gratis di https://aistudio.google.com/apikey (login akun Google, tanpa kartu kredit).
2. Vercel -> Project -> Settings -> Environment Variables -> tambah `GEMINI_API_KEY` (opsional `GEMINI_MODEL`), lalu **Redeploy**.
3. Uji lokal (tanpa Vercel): salin `.env.example` menjadi `.env`, isi `GEMINI_API_KEY`, lalu jalankan `npm run dev:ai` dan buka http://localhost:3000. Kalau dibuka lewat `index.html` langsung atau `npm start`, AI tidak aktif (SIFA memakai rule-based).

> API key tidak boleh ditulis di file JavaScript front-end. Key hanya dibaca oleh `api/classify.js` di sisi server.

---

## Cara Menjalankan

1. **Langsung di Browser:** Klik dua kali file `index.html` untuk membukanya di Chrome, Edge, atau Firefox.
2. **Menggunakan Live Server (VS Code / Editor):** Klik kanan `index.html` -> **Open with Live Server**.
3. **Menggunakan Terminal:**
   ```powershell
   python -m http.server 8080
   ```
   Lalu buka `http://localhost:8080`.

---

## Deployment

Front end statis (tanpa build) ditambah satu *serverless function* (`api/classify.js`) untuk model AI, jadi paling mudah di-host di **Vercel**.

> **Penting:** semua data (laporan, akun, riwayat chat) disimpan di **localStorage browser**, bukan di server.
> Setelah di-deploy, setiap perangkat/browser punya data demo sendiri-sendiri. Gunakan tombol **Reset Demo**
> di dashboard admin untuk mengembalikan data awal. Untuk data bersama antar pengguna dibutuhkan backend.

### Vercel
1. Push folder project ini ke repository GitHub (isi `index.html` harus berada di root repository).
2. Buka [vercel.com](https://vercel.com) -> **Add New... -> Project** -> pilih repository tadi.
3. Pengaturan: **Framework Preset = Other**, **Build Command = kosong**, **Output Directory = kosong** (atau `.`).
4. Klik **Deploy**. Selanjutnya setiap `git push` ke branch utama akan otomatis deploy ulang.

Alternatif lewat terminal: `npx vercel` (preview) lalu `npx vercel --prod`.

### Railway
1. Push ke GitHub, lalu di [railway.app](https://railway.app) pilih **New Project -> Deploy from GitHub repo**.
2. Railway mendeteksi `package.json`, menjalankan `npm install` lalu `npm start` (server statis `serve`, otomatis memakai variabel `PORT`).
3. Di tab **Settings -> Networking**, klik **Generate Domain** untuk mendapat URL publik.

### Uji lokal seperti di server
```powershell
npm install
npm start
```
Lalu buka alamat yang tampil di terminal (mis. `http://localhost:3000`). Untuk port tertentu: `npm run dev` (port 5500).

---

## Akun Demo

| Role | Email | Password | Keterangan |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@umy.ac.id` | `admin123` | Ir. Budi Santoso, M.T. (Biro Sarana & Prasarana) |
| **Mahasiswa** | `mahasiswa@umy.ac.id` | `mhs123` | Ahmad Fauzi (Teknik Informatika) |
| **Dosen** | `dosen@umy.ac.id` | `dosen123` | Dr. Rina Handayani, M.Sc. |
| **Staf** | `staf@umy.ac.id` | `staf123` | Agus Prabowo (Staf Administrasi) |
| **Petugas 1** | `petugas@umy.ac.id` | `ptgs123` | Hendra Wijaya (Tim Kelistrikan & AV) |
| **Petugas 2** | `petugas2@umy.ac.id` | `ptgs456` | Wahyu Setiawan (Tim AC & Mekanikal) |

---

## Alur Sistem (Workflow 2 Tahap Validasi + Riwayat 30 Hari)

1. **Laporan Masuk (`pending`):** Mahasiswa, Dosen, atau Staf membuat laporan kerusakan melalui **Chat SIFA** (dilengkapi deteksi otomatis lokasi/kategori/prioritas dan kompresi foto). Laporan masuk ke antrian **Validasi Awal Admin**.
2. **Validasi Awal oleh Admin (`pending` -> `process` / `rejected`):**
   - **Tolak:** Admin memberikan alasan penolakan; laporan otomatis berpindah ke **Riwayat**.
   - **Terima & Pilih Petugas:** Admin wajib memilih Petugas Teknik yang akan mengerjakan sekaligus dapat menambahkan instruksi khusus. Status berubah menjadi **Dikerjakan Petugas (`process`)** dan langsung masuk ke daftar **Tugas Berjalan** petugas terkait.
3. **Pengerjaan & Bukti Foto oleh Petugas (`process` -> `waiting_admin`):**
   - Petugas mengerjakan perbaikan dan **wajib mengunggah foto bukti perbaikan** untuk mengajukan penyelesaian tugas.
   - Laporan dikirim kembali ke Admin dengan status **Validasi Hasil Admin (`waiting_admin`)**.
4. **Validasi Hasil Perbaikan oleh Admin (`waiting_admin` -> `done` / `process`):**
   - **Terima Hasil:** Laporan dan tugas resmi dinyatakan **Selesai (`done`)** dan langsung dipindahkan ke menu **Riwayat**.
   - **Tolak Hasil (Revisi):** Laporan dikembalikan ke daftar **Tugas Berjalan** petugas (`process`) beserta catatan alasan revisi agar petugas memperbaiki ulang dan mengunggah bukti baru.
5. **Pemisahan Laporan Berjalan vs Riwayat & Auto-Delete 30 Hari:**
   - Menu **Laporan Berjalan** / **Tugas Berjalan** hanya menampilkan laporan yang masih aktif (`pending`, `process`, `waiting_admin`).
   - Menu **Riwayat Laporan** / **Riwayat Tugas** menampilkan laporan yang sudah selesai (`done`) atau ditolak (`rejected`), dilengkapi indikator sisa hari penyimpanan dan **otomatis terhapus setelah 1 bulan (30 hari)**.


