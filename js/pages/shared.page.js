// ================================================================
// SIPKFU - Halaman Bersama Lintas Role (Riwayat 30 Hari, Profil, Notifikasi)
// File: js/pages/shared.page.js
// ================================================================

// ---- 1. Halaman Riwayat Laporan & Tugas (Otomatis Terhapus Setelah 1 Bulan / 30 Hari) ----
function renderRiwayatPage(initialSearch = '') {
  purgeExpiredHistory();
  const user = Auth.getUser();
  const role = user.role;

  let historyList = MOCK_COMPLAINTS.filter(isHistoryComplaint);
  if (isReporterRole(role)) {
    historyList = historyList.filter(c => c.userId === user.id);
  } else if (role === 'petugas') {
    historyList = historyList.filter(c => c.petugasId === user.id);
  }
  historyList = historyList.slice().reverse();

  const pageTitle = role === 'petugas' ? 'Riwayat Tugas Selesai' : 'Riwayat Laporan';
  const pageSubtitle = role === 'petugas'
    ? 'Daftar tugas perbaikan yang telah selesai dan divalidasi oleh Admin'
    : 'Daftar laporan yang telah selesai diperbaiki atau ditolak';

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>${pageTitle} (${historyList.length})</h2>
        <p>${pageSubtitle}</p>
      </div>
      ${role === 'admin' ? `
        <div class="page-header-actions">
          <button class="btn btn-secondary" onclick="App.exportData()">
            ${Icons.export} Export CSV
          </button>
        </div>
      ` : ''}
    </div>

    <div class="info-banner info-banner-history" style="display:flex; align-items:center; gap:12px">
      <span style="font-size:1.25rem">⏳</span>
      <div style="font-size:0.83rem; color:var(--text-secondary)">
        <b style="color:var(--text-primary)">Kebijakan Penyimpanan Riwayat 1 Bulan (${RETENTION_DAYS} Hari):</b>
        Laporan dan tugas yang telah selesai/ditolak dipisahkan dari laporan berjalan dan disimpan di halaman Riwayat ini selama <b>${RETENTION_DAYS} hari</b> sebelum otomatis terhapus dari sistem.
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-search">
        <span class="filter-search-icon">${Icons.search}</span>
        <input type="text" id="filter-search" placeholder="Cari di riwayat..." value="${escapeHtml(initialSearch)}" oninput="App.filterComplaints('history')" />
      </div>
      <select class="form-select" id="filter-status" onchange="App.filterComplaints('history')">
        <option value="">Semua Status Riwayat</option>
        <option value="done">Selesai Diperbaiki</option>
        ${role !== 'petugas' ? '<option value="rejected">Ditolak Admin</option>' : ''}
      </select>
      <select class="form-select" id="filter-prioritas" onchange="App.filterComplaints('history')">
        <option value="">Semua Prioritas</option>
        ${PRIORITAS_LIST.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
      </select>
      <select class="form-select" id="filter-gedung" onchange="App.filterComplaints('history')">
        <option value="">Semua Gedung</option>
        ${GEDUNG_LIST.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}
      </select>
    </div>

    <div class="complaints-grid" id="complaints-container">
      ${historyList.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">${Icons.clock}</div>
          <h3>Belum Ada Riwayat</h3>
          <p>Laporan dan tugas yang telah divalidasi selesai oleh Admin akan masuk ke dalam Riwayat ini.</p>
        </div>
      ` : historyList.map(c => ComplaintCard(c, true, role)).join('')}
    </div>
  `;
}

// ---- 2. Halaman Profil Pengguna ----
function renderProfilPage() {
  const user = Auth.getUser();
  const isMhs = user.role === 'mahasiswa';
  const idLabel = isMhs ? 'NIM' : 'NIP / ID Pegawai';
  const idValue = isMhs ? (user.nim || '-') : (user.nip || user.nim || '-');

  let extraLabel = 'Program Studi';
  let extraValue = user.prodi || '-';
  if (user.role === 'staf' || user.role === 'admin') {
    extraLabel = 'Jabatan';
    extraValue = user.jabatan || '-';
  } else if (user.role === 'petugas') {
    extraLabel = 'Divisi';
    extraValue = user.divisi || '-';
  }

  const activityStats = user.role === 'petugas' ? [
    { icon: Icons.wrench, label: 'Total Tugas Ditangani', value: MOCK_COMPLAINTS.filter(c => c.petugasId === user.id).length },
    { icon: Icons.check, label: 'Tugas Selesai (Riwayat)', value: MOCK_COMPLAINTS.filter(c => c.petugasId === user.id && c.status === 'done').length },
    { icon: Icons.calendar, label: 'Bergabung', value: formatDate(user.createdAt) },
  ] : user.role === 'admin' ? [
    { icon: Icons.report, label: 'Laporan Berjalan', value: MOCK_COMPLAINTS.filter(isActiveComplaint).length },
    { icon: Icons.clock, label: 'Riwayat (30 Hari)', value: MOCK_COMPLAINTS.filter(isHistoryComplaint).length },
    { icon: Icons.calendar, label: 'Bergabung', value: formatDate(user.createdAt) },
  ] : [
    { icon: Icons.report, label: 'Laporan Berjalan', value: MOCK_COMPLAINTS.filter(c => c.userId === user.id && isActiveComplaint(c)).length },
    { icon: Icons.check, label: 'Riwayat Selesai', value: MOCK_COMPLAINTS.filter(c => c.userId === user.id && c.status === 'done').length },
    { icon: Icons.calendar, label: 'Bergabung', value: formatDate(user.createdAt) },
  ];

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Profil Saya</h2>
        <p>Kelola informasi akun dan preferensi keamanan Anda</p>
      </div>
    </div>

    <div class="profile-section">
      <div class="profile-avatar-large">${escapeHtml(user.avatar)}</div>
      <div class="profile-info">
        <h2>${escapeHtml(user.name)}</h2>
        <p>${escapeHtml(user.email)}</p>
        <div class="profile-badge">
          ${escapeHtml(getRoleLabel(user.role))}
        </div>
      </div>
    </div>

    <div class="dashboard-split-grid">
      <div class="card">
        <div class="card-header">
          <p class="card-title">Informasi Akun</p>
          <button class="btn btn-secondary btn-sm" onclick="App.editProfile()">${Icons.edit} Edit Profil</button>
        </div>
        <div class="card-body">
          <div class="detail-grid">
            <div class="detail-item">
              <label>Nama Lengkap</label>
              <p>${escapeHtml(user.name)}</p>
            </div>
            <div class="detail-item">
              <label>${idLabel}</label>
              <p>${escapeHtml(idValue)}</p>
            </div>
            <div class="detail-item">
              <label>Email</label>
              <p>${escapeHtml(user.email)}</p>
            </div>
            <div class="detail-item">
              <label>No. Telepon</label>
              <p>${escapeHtml(user.telepon || '-')}</p>
            </div>
            <div class="detail-item">
              <label>Fakultas / Unit Kerja</label>
              <p>${escapeHtml(user.fakultas || '-')}</p>
            </div>
            <div class="detail-item">
              <label>${extraLabel}</label>
              <p>${escapeHtml(extraValue)}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="side-widgets-col">
        <div class="card">
          <div class="card-header"><p class="card-title">Ringkasan Aktivitas</p></div>
          <div class="card-body">
            <div style="display:flex; flex-direction:column; gap:12px">
              ${activityStats.map(a => `
                <div style="display:flex; justify-content:space-between; align-items:center">
                  <div style="display:flex; align-items:center; gap:8px; color:var(--text-secondary); font-size:0.84rem">
                    ${a.icon} ${a.label}
                  </div>
                  <span style="font-weight:700; font-size:0.88rem">${a.value}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><p class="card-title">Keamanan &amp; Sistem</p></div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:8px">
            <button class="btn btn-secondary btn-full" onclick="App.changePassword()">
              ${Icons.key} Ubah Password
            </button>
            <button class="btn btn-secondary btn-full" onclick="App.resetDemoData()">
              ${Icons.refresh} Reset Data Demo
            </button>
            <button class="btn btn-danger btn-full" onclick="App.logout()">
              ${Icons.logout} Keluar dari Akun
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ---- 3. Halaman Notifikasi ----
function renderNotifikasiPage() {
  const user = Auth.getUser();
  const notifs = MOCK_NOTIFICATIONS.filter(n => n.userId === user.id).slice().reverse();

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Notifikasi</h2>
        <p>Semua pemberitahuan terkait laporan Anda (klik untuk melihat detail laporan)</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.markAllRead()">
          ${Icons.check} Tandai Semua Dibaca
        </button>
      </div>
    </div>

    <div class="card">
      ${notifs.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">${Icons.bell}</div>
          <h3>Tidak Ada Notifikasi</h3>
          <p>Anda tidak memiliki notifikasi saat ini.</p>
        </div>
      ` : notifs.map(n => {
        const typeIconMap = {
          repair_done: '✅',
          new_report: '📋',
          admin_alert: '🔔',
          status_update: '🔄',
        };
        const icon = typeIconMap[n.type] || '💬';
        const isRepairDone = n.type === 'repair_done';
        return `
          <div class="notif-page-row ${n.read ? '' : isRepairDone ? 'unread-done' : 'unread'}" onclick="App.readNotif('${n.id}')">
            <div class="notif-status-dot ${n.read ? 'read' : isRepairDone ? 'done' : 'active'}"></div>
            <div style="flex:1">
              <p class="notif-page-msg ${n.read ? '' : 'bold'}">
                <span style="margin-right:6px">${icon}</span>${n.message}
              </p>
              <span class="notif-page-meta">${notifTime(n)}${n.complaintId ? ` · Klik untuk lihat ${n.complaintId}` : ''}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

