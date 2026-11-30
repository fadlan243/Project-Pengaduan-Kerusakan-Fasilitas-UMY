// ================================================================
// SIPKFU - Layout UI Components (Sidebar, Header, Notification Panel)
// File: js/ui/layout.js
// ================================================================

// ---- Navigasi Sidebar per Role ----
function renderSidebarNavByRole(role, activePage, counts) {
  const { pendingValidationCount, myActiveTasks } = counts;

  if (role === 'admin') {
    return `
      <span class="sidebar-section-title">Dashboard</span>
      <div class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" data-page="dashboard">
        ${Icons.dashboard} Dashboard Admin
      </div>
      <div class="nav-item ${activePage === 'statistik' ? 'active' : ''}" data-page="statistik">
        ${Icons.stats} Statistik &amp; Grafik
      </div>
      <span class="sidebar-section-title">Manajemen Laporan</span>
      <div class="nav-item ${activePage === 'antrian' ? 'active' : ''}" data-page="antrian">
        ${Icons.check} Antrian Validasi
        ${pendingValidationCount > 0 ? `<span class="nav-badge">${pendingValidationCount}</span>` : ''}
      </div>
      <div class="nav-item ${activePage === 'semua-laporan' ? 'active' : ''}" data-page="semua-laporan">
        ${Icons.report} Laporan Berjalan
      </div>
      <div class="nav-item ${activePage === 'riwayat' ? 'active' : ''}" data-page="riwayat">
        ${Icons.clock} Riwayat Laporan
      </div>
      <span class="sidebar-section-title">Data Sistem</span>
      <div class="nav-item ${activePage === 'pengguna' ? 'active' : ''}" data-page="pengguna">
        ${Icons.users} Pengguna
      </div>
      <div class="nav-item ${activePage === 'master-data' ? 'active' : ''}" data-page="master-data">
        ${Icons.building} Master Data
      </div>
      <span class="sidebar-section-title">Akun</span>
      <div class="nav-item ${activePage === 'profil' ? 'active' : ''}" data-page="profil">
        ${Icons.user} Profil
      </div>
    `;
  }

  if (role === 'petugas') {
    return `
      <span class="sidebar-section-title">Menu Petugas</span>
      <div class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" data-page="dashboard">
        ${Icons.dashboard} Dashboard Petugas
      </div>
      <div class="nav-item ${activePage === 'tugas-saya' ? 'active' : ''}" data-page="tugas-saya">
        ${Icons.wrench} Tugas Berjalan
        ${myActiveTasks > 0 ? `<span class="nav-badge">${myActiveTasks}</span>` : ''}
      </div>
      <div class="nav-item ${activePage === 'riwayat' ? 'active' : ''}" data-page="riwayat">
        ${Icons.clock} Riwayat Tugas
      </div>
      <span class="sidebar-section-title">Akun</span>
      <div class="nav-item ${activePage === 'profil' ? 'active' : ''}" data-page="profil">
        ${Icons.user} Profil Saya
      </div>
    `;
  }

  // Navigasi untuk Mahasiswa, Dosen, dan Staf
  const roleTitleMap = {
    mahasiswa: 'Menu Mahasiswa',
    dosen: 'Menu Dosen',
    staf: 'Menu Staf',
  };

  return `
    <span class="sidebar-section-title">${roleTitleMap[role] || 'Menu Utama'}</span>
    <div class="nav-item ${activePage === 'chat' ? 'active' : ''}" data-page="chat">
      ${Icons.chat} Chat Pengaduan
    </div>
    <div class="nav-item ${activePage === 'laporan' ? 'active' : ''}" data-page="laporan">
      ${Icons.report} Laporan Berjalan
    </div>
    <div class="nav-item ${activePage === 'riwayat' ? 'active' : ''}" data-page="riwayat">
      ${Icons.clock} Riwayat Laporan
    </div>
    <div class="nav-item ${activePage === 'dashboard' ? 'active' : ''}" data-page="dashboard">
      ${Icons.dashboard} Ringkasan
    </div>
    <span class="sidebar-section-title">Akun</span>
    <div class="nav-item ${activePage === 'profil' ? 'active' : ''}" data-page="profil">
      ${Icons.user} Profil Saya
    </div>
  `;
}

// ---- Sidebar Component ----
function renderSidebar(activePage) {
  const user = Auth.getUser();
  const isPetugas = Auth.isPetugas();

  const unreadNotifs = MOCK_NOTIFICATIONS.filter(n => n.userId === user.id && !n.read).length;
  const pendingValidationCount = MOCK_COMPLAINTS.filter(
    x => x.status === 'pending' || x.status === 'waiting_admin'
  ).length;
  const myActiveTasks = isPetugas
    ? MOCK_COMPLAINTS.filter(x => x.petugasId === user.id && x.status === 'process').length
    : 0;

  const navContent = renderSidebarNavByRole(user.role, activePage, {
    pendingValidationCount,
    myActiveTasks,
  });
  const roleLabel = getRoleLabel(user.role);

  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <div class="sidebar-logo-icon">
            <img src="assets/logo-umy-256.png" alt="Logo UMY" />
          </div>
          <div class="sidebar-logo-text">
            <strong>SIPKFU</strong>
            <span>UMY - Yogyakarta</span>
          </div>
        </div>
      </div>

      <nav class="sidebar-nav">
        ${navContent}
        <div class="nav-item ${activePage === 'notifikasi' ? 'active' : ''}" id="nav-notif" data-page="notifikasi">
          ${Icons.bell} Notifikasi
          ${unreadNotifs > 0 ? `<span class="nav-badge">${unreadNotifs}</span>` : ''}
        </div>
      </nav>

      <div class="sidebar-footer">
        <div class="user-card" id="btn-user-menu" title="Klik untuk keluar">
          <div class="user-avatar">${escapeHtml(user.avatar)}</div>
          <div class="user-info">
            <div class="user-name">${escapeHtml(user.name)}</div>
            <div class="user-role">${escapeHtml(roleLabel)}</div>
          </div>
          ${Icons.logout}
        </div>
      </div>
    </aside>
  `;
}

// ---- Header Component ----
function renderHeader(title, globalSearchQuery = '') {
  const user = Auth.getUser();
  const unread = MOCK_NOTIFICATIONS.filter(n => n.userId === user.id && !n.read).length;

  return `
    <header class="app-header" id="app-header">
      <button class="btn-icon" id="btn-mobile-menu" style="display:none">
        ${Icons.menu}
      </button>
      <h1 class="header-page-title">${escapeHtml(title)}</h1>
      <div class="header-search">
        <span class="header-search-icon" onclick="App.handleGlobalSearch(document.getElementById('global-search')?.value)" style="cursor:pointer">${Icons.search}</span>
        <input
          type="text"
          id="global-search"
          placeholder="Cari laporan (tekan Enter)..."
          value="${escapeHtml(globalSearchQuery)}"
          onkeydown="if(event.key==='Enter') App.handleGlobalSearch(this.value)"
          oninput="App.handleGlobalSearchInput(this.value)"
        />
      </div>
      <div class="header-actions">
        <div style="position:relative">
          <button class="notification-btn" id="notif-btn" title="Notifikasi">
            ${Icons.bell}
            ${unread > 0 ? '<span class="notification-dot"></span>' : ''}
          </button>
          <div class="notif-panel hidden" id="notif-panel"></div>
        </div>
        <div class="user-avatar" style="cursor:pointer" data-page="profil" title="${escapeHtml(user.name)}">
          ${escapeHtml(user.avatar)}
        </div>
      </div>
    </header>
  `;
}

// ---- Notification Panel Dropdown ----
function renderNotifPanel() {
  const user = Auth.getUser();
  const notifs = MOCK_NOTIFICATIONS.filter(n => n.userId === user.id).slice().reverse();

  const typeIcon = (type) => {
    if (type === 'repair_done') return '✅';
    if (type === 'new_report') return '📋';
    if (type === 'admin_alert') return '🔔';
    if (type === 'status_update') return '🔄';
    return '💬';
  };

  const items = notifs.length === 0 ? `
    <div class="empty-state" style="padding: 28px">
      <p style="font-size:0.84rem; color:var(--text-muted)">Tidak ada notifikasi</p>
    </div>
  ` : notifs.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${n.id}" onclick="App.readNotif('${n.id}')">
      ${!n.read ? '<div class="notif-dot"></div>' : '<div style="width:8px"></div>'}
      <div class="notif-content">
        <p><span style="margin-right:4px">${typeIcon(n.type)}</span>${n.message}</p>
        <span>${notifTime(n)}</span>
      </div>
    </div>
  `).join('');

  return `
    <div class="notif-header">
      <h3>Notifikasi</h3>
      <button class="btn btn-ghost btn-sm" id="mark-all-read">Tandai semua</button>
    </div>
    <div style="max-height: 350px; overflow-y: auto">
      ${items}
    </div>
  `;
}

