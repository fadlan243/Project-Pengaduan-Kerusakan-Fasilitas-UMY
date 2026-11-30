// ================================================================
// SIPKFU - Halaman Khusus Role: PETUGAS TEKNIK
// File: js/pages/petugas.page.js
// ================================================================

// ---- Dashboard Petugas ----
function renderDashboardPetugas() {
  const user = Auth.getUser();
  const myAllTasks = MOCK_COMPLAINTS.filter(c => c.petugasId === user.id);
  const ongoingTasks = myAllTasks.filter(c => c.status === 'process');
  const waitingAdminTasks = myAllTasks.filter(c => c.status === 'waiting_admin');
  const doneTasks = myAllTasks.filter(c => c.status === 'done');
  const activeTasks = myAllTasks.filter(isActiveComplaint).slice().reverse();

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Dashboard Petugas 🔧</h2>
        <p>${escapeHtml(user.name)} · <b>${escapeHtml(user.divisi || user.fakultas || 'Tim Teknik')}</b> — Kerjakan tugas dari Admin &amp; unggah foto bukti perbaikan</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.navigate('riwayat')">
          ${Icons.clock} Riwayat Tugas (${doneTasks.length})
        </button>
        <button class="btn btn-primary" onclick="App.navigate('tugas-saya')">
          ${Icons.wrench} Buka Tugas Berjalan (${activeTasks.length})
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card" style="--stat-color:var(--secondary); --stat-icon-bg:rgba(14,165,233,0.12); cursor:pointer" onclick="App.navigate('tugas-saya')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.wrench}</div></div>
        <div class="stat-value">${ongoingTasks.length}</div>
        <div class="stat-label">Sedang Dikerjakan</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--accent); --stat-icon-bg:rgba(99,102,241,0.12); cursor:pointer" onclick="App.navigate('tugas-saya')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.clock}</div></div>
        <div class="stat-value">${waitingAdminTasks.length}</div>
        <div class="stat-label">Menunggu Validasi Admin</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--success); --stat-icon-bg:rgba(16,185,129,0.12); cursor:pointer" onclick="App.navigate('riwayat')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.check}</div></div>
        <div class="stat-value">${doneTasks.length}</div>
        <div class="stat-label">Riwayat Tugas Selesai</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--primary-light); --stat-icon-bg:rgba(147,112,219,0.12)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.report}</div></div>
        <div class="stat-value">${myAllTasks.length}</div>
        <div class="stat-label">Total Tugas Diterima</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <p class="card-title">Tugas Berjalan Saya</p>
          <p class="card-subtitle">Unggah foto bukti perbaikan untuk menyelesaikan tugas dan mengajukannya ke Admin</p>
        </div>
        <button class="btn btn-secondary btn-sm" data-page="tugas-saya">Lihat Semua</button>
      </div>
      <div class="card-body">
        ${activeTasks.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${Icons.check}</div>
            <h3>Tidak Ada Tugas Berjalan</h3>
            <p>Semua tugas Anda sudah selesai dan masuk ke menu Riwayat Tugas.</p>
          </div>
        ` : `<div class="complaints-grid">${activeTasks.map(c => ComplaintCard(c, true, 'petugas')).join('')}</div>`}
      </div>
    </div>
  `;
}

// ---- Halaman Tugas Berjalan Petugas ----
function renderTugasPetugas() {
  const user = Auth.getUser();
  const activeTasks = MOCK_COMPLAINTS.filter(c => c.petugasId === user.id && isActiveComplaint(c)).slice().reverse();
  const historyCount = MOCK_COMPLAINTS.filter(c => c.petugasId === user.id && isHistoryComplaint(c)).length;

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Tugas Berjalan (${activeTasks.length})</h2>
        <p>Laporan yang ditugaskan Admin kepada Anda. Wajib unggah foto bukti perbaikan untuk menyelesaikan pekerjaan.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.navigate('riwayat')">
          ${Icons.clock} Riwayat Tugas Selesai (${historyCount})
        </button>
      </div>
    </div>

    <div class="complaints-grid" id="tugas-container">
      ${activeTasks.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">${Icons.wrench}</div>
          <h3>Tidak Ada Tugas Berjalan</h3>
          <p>Saat ini tidak ada tugas perbaikan yang sedang berjalan untuk Anda.</p>
        </div>
      ` : activeTasks.map(c => ComplaintCard(c, true, 'petugas')).join('')}
    </div>
  `;
}

