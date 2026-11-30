// ================================================================
// SIPKFU - Halaman Khusus Role: MAHASISWA
// File: js/pages/mahasiswa.page.js
// ================================================================

// ---- Dashboard Ringkasan Mahasiswa ----
function renderDashboardMahasiswa() {
  const user = Auth.getUser();
  const myComplaints = MOCK_COMPLAINTS.filter(c => c.userId === user.id);
  const activeList = myComplaints.filter(isActiveComplaint);
  const pending = myComplaints.filter(c => c.status === 'pending').length;
  const proses = myComplaints.filter(c => ['process', 'waiting_admin'].includes(c.status)).length;
  const riwayatCount = myComplaints.filter(isHistoryComplaint).length;
  const recentActive = activeList.slice(-3).reverse();

  const repairDoneNotifs = MOCK_NOTIFICATIONS.filter(
    n => n.userId === user.id && n.type === 'repair_done' && !n.read
  );

  const repairDoneBanner = repairDoneNotifs.length > 0 ? `
    <div class="info-banner info-banner-success" style="display:flex; align-items:center; gap:14px">
      <span style="font-size:1.6rem">✅</span>
      <div style="flex:1">
        <p style="font-weight:700; color:var(--success); margin-bottom:2px">Perbaikan Selesai &amp; Divalidasi Admin!</p>
        <p style="font-size:0.84rem; color:var(--text-secondary)">${repairDoneNotifs[repairDoneNotifs.length - 1].message}</p>
      </div>
      <button class="btn btn-secondary btn-sm" onclick="App.navigate('riwayat')">Lihat di Riwayat</button>
    </div>
  ` : '';

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Halo Mahasiswa, ${escapeHtml(user.name.split(' ')[0])}! 🎓</h2>
        <p>NIM: <b>${escapeHtml(user.nim || '-')}</b> · ${escapeHtml(user.prodi || user.fakultas || 'Mahasiswa UMY')} — Pantau laporan fasilitas perkuliahan Anda</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="App.openCreateReport()">
          ${Icons.plus} Lapor via Chat SIFA
        </button>
      </div>
    </div>

    ${repairDoneBanner}

    <div class="stats-grid">
      <div class="stat-card" style="--stat-color: var(--primary-light); --stat-icon-bg: rgba(147,112,219,0.12); cursor:pointer" onclick="App.navigate('laporan')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.report}</div></div>
        <div class="stat-value">${activeList.length}</div>
        <div class="stat-label">Laporan Berjalan</div>
      </div>
      <div class="stat-card" style="--stat-color: var(--warning); --stat-icon-bg: rgba(245,158,11,0.12)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.clock}</div></div>
        <div class="stat-value">${pending}</div>
        <div class="stat-label">Menunggu Validasi Admin</div>
      </div>
      <div class="stat-card" style="--stat-color: var(--secondary); --stat-icon-bg: rgba(14,165,233,0.12)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.wrench}</div></div>
        <div class="stat-value">${proses}</div>
        <div class="stat-label">Sedang Dikerjakan Petugas</div>
      </div>
      <div class="stat-card" style="--stat-color: var(--success); --stat-icon-bg: rgba(16,185,129,0.12); cursor:pointer" onclick="App.navigate('riwayat')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.check}</div></div>
        <div class="stat-value">${riwayatCount}</div>
        <div class="stat-label">Riwayat (1 Bulan Terakhir)</div>
      </div>
    </div>

    <div class="dashboard-split-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <p class="card-title">Laporan Berjalan Mahasiswa</p>
            <p class="card-subtitle">Laporan aktif yang sedang diproses oleh Admin &amp; Petugas</p>
          </div>
          <button class="btn btn-secondary btn-sm" data-page="laporan">Lihat Semua</button>
        </div>
        <div class="card-body">
          ${recentActive.length === 0 ? `
            <div class="empty-state" style="padding:36px 0">
              <div class="empty-icon">${Icons.report}</div>
              <h3>Tidak Ada Laporan Berjalan</h3>
              <p>Semua laporan Anda sudah selesai di Riwayat, atau belum ada laporan aktif.</p>
              <button class="btn btn-primary" onclick="App.openCreateReport()">
                ${Icons.plus} Lapor via Chat SIFA
              </button>
            </div>
          ` : `<div class="complaints-grid">${recentActive.map(c => ComplaintCard(c, true, 'mahasiswa')).join('')}</div>`}
        </div>
      </div>

      <div class="side-widgets-col">
        <div class="card">
          <div class="card-header"><p class="card-title">Panduan Pelaporan Mahasiswa</p></div>
          <div class="card-body">
            ${[
              { icon: Icons.chat, text: '1. Laporkan ruang kelas/lab lewat Chat SIFA', action: "App.navigate('chat')" },
              { icon: Icons.report, text: '2. Pantau progres di Laporan Berjalan', action: "App.navigate('laporan')" },
              { icon: Icons.clock, text: '3. Cek Riwayat selesai (tersimpan 30 hari)', action: "App.navigate('riwayat')" },
            ].map(item => `
              <div onclick="${item.action}" class="quick-nav-row">
                <span style="color:var(--primary-light)">${item.icon}</span>
                <span>${item.text}</span>
                <span style="margin-left:auto">${Icons.chevron}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header"><p class="card-title">Kontak Biro Sarana &amp; Prasarana</p></div>
          <div class="card-body">
            <p style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:10px">
              Layanan darurat fasilitas perkuliahan kampus UMY:
            </p>
            <div class="contact-list">
              <div>${Icons.phone} <span>Ext. 123 (Helpdesk Sarpras UMY)</span></div>
              <div>${Icons.mail} <span>sarana@umy.ac.id</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---- Halaman Laporan Berjalan Mahasiswa ----
function renderLaporanMahasiswa(initialSearch = '') {
  const user = Auth.getUser();
  const activeComplaints = MOCK_COMPLAINTS.filter(c => c.userId === user.id && isActiveComplaint(c)).slice().reverse();
  const historyCount = MOCK_COMPLAINTS.filter(c => c.userId === user.id && isHistoryComplaint(c)).length;

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Laporan Berjalan Mahasiswa</h2>
        <p>Daftar pengaduan kerusakan fasilitas yang sedang menunggu validasi Admin atau dikerjakan Petugas</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.navigate('riwayat')">
          ${Icons.clock} Riwayat Laporan (${historyCount})
        </button>
        <button class="btn btn-primary" onclick="App.openCreateReport()">
          ${Icons.plus} Lapor via Chat
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-search">
        <span class="filter-search-icon">${Icons.search}</span>
        <input type="text" id="filter-search" placeholder="Cari laporan berjalan..." value="${escapeHtml(initialSearch)}" oninput="App.filterComplaints('active')" />
      </div>
      <select class="form-select" id="filter-status" onchange="App.filterComplaints('active')">
        <option value="">Semua Status Berjalan</option>
        <option value="pending">Menunggu Validasi Admin</option>
        <option value="process">Sedang Dikerjakan Petugas</option>
        <option value="waiting_admin">Menunggu Validasi Hasil Admin</option>
      </select>
      <select class="form-select" id="filter-prioritas" onchange="App.filterComplaints('active')">
        <option value="">Semua Prioritas</option>
        ${PRIORITAS_LIST.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
      </select>
      <select class="form-select" id="filter-gedung" onchange="App.filterComplaints('active')">
        <option value="">Semua Gedung</option>
        ${GEDUNG_LIST.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}
      </select>
    </div>

    <div class="complaints-grid" id="complaints-container">
      ${activeComplaints.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">${Icons.report}</div>
          <h3>Tidak Ada Laporan Berjalan</h3>
          <p>Laporan yang sudah selesai atau ditolak dapat dilihat pada menu Riwayat Laporan.</p>
          <button class="btn btn-primary" onclick="App.openCreateReport()">
            ${Icons.plus} Buat Laporan Baru via Chat
          </button>
        </div>
      ` : activeComplaints.map(c => ComplaintCard(c, true, 'mahasiswa')).join('')}
    </div>
  `;
}

