// ================================================================
// SIPKFU - Main Application Router & Controller
// File: js/app.js
// Menghubungkan halaman per role (js/pages/*) dan fitur per role (js/features/*)
// ================================================================

const App = (() => {
  let currentPage = 'login';
  let currentAntrianTab = 'incoming'; // 'incoming' | 'result'
  let pendingSearchQuery = '';

  function getCurrentPage() {
    return currentPage;
  }

  function resetAfterAuth() {
    pendingSearchQuery = '';
    currentPage = 'login';
    render();
  }

  // ---- Router Utama ----
  function navigate(page) {
    currentPage = page;
    render();
    window.scrollTo(0, 0);
  }

  // Render Dashboard sesuai Role (Mahasiswa / Dosen / Staf / Petugas / Admin)
  function renderRoleDashboard(role) {
    if (role === 'admin') return renderDashboardAdmin();
    if (role === 'petugas') return renderDashboardPetugas();
    if (role === 'dosen') return renderDashboardDosen();
    if (role === 'staf') return renderDashboardStaf();
    return renderDashboardMahasiswa();
  }

  // Render Laporan Berjalan sesuai Role Pelapor (Mahasiswa / Dosen / Staf)
  function renderRoleLaporanBerjalan(role, search) {
    if (role === 'dosen') return renderLaporanDosen(search);
    if (role === 'staf') return renderLaporanStaf(search);
    return renderLaporanMahasiswa(search);
  }

  function render() {
    purgeExpiredHistory();
    Charts.destroyAll();
    const app = document.getElementById('app');

    if (!Auth.isLoggedIn()) {
      if (currentPage === 'register') {
        app.innerHTML = renderRegisterPage();
      } else {
        app.innerHTML = renderLoginPage();
        currentPage = 'login';
      }
      ChatWidget.sync(currentPage);
      return;
    }

    const user = Auth.getUser();
    const role = user.role;

    // Halaman default saat baru login
    if (currentPage === 'login' || currentPage === 'register') {
      currentPage = isReporterRole(role) ? 'chat' : 'dashboard';
    }

    // Proteksi akses rute antar role
    const isReporter = isReporterRole(role);
    if (currentPage === 'chat' && !isReporter) currentPage = 'dashboard';
    if (currentPage === 'antrian' && role !== 'admin') currentPage = 'dashboard';
    if (currentPage === 'laporan' && !isReporter) currentPage = 'semua-laporan';
    if (currentPage === 'semua-laporan' && role === 'petugas') currentPage = 'tugas-saya';
    if (currentPage === 'statistik' && role !== 'admin') currentPage = 'dashboard';
    if (currentPage === 'pengguna' && role !== 'admin') currentPage = 'dashboard';
    if (currentPage === 'master-data' && role !== 'admin') currentPage = 'dashboard';
    if (currentPage === 'tugas-saya' && role !== 'petugas') currentPage = 'dashboard';

    let pageTitle = 'Dashboard';
    let pageContent = '';

    switch (currentPage) {
      case 'dashboard':
        pageTitle = role === 'admin' ? 'Dashboard Admin' : role === 'petugas' ? 'Dashboard Petugas' : 'Ringkasan';
        pageContent = renderRoleDashboard(role);
        break;
      case 'laporan':
        pageTitle = 'Laporan Berjalan';
        pageContent = renderRoleLaporanBerjalan(role, pendingSearchQuery);
        break;
      case 'chat':
        pageTitle = 'Chat Pengaduan';
        pageContent = Chat.renderPage();
        break;
      case 'antrian':
        pageTitle = 'Antrian Validasi';
        pageContent = renderAntrianAdmin(currentAntrianTab);
        break;
      case 'semua-laporan':
        pageTitle = 'Laporan Berjalan';
        pageContent = renderSemuaLaporanAdmin(pendingSearchQuery);
        break;
      case 'tugas-saya':
        pageTitle = 'Tugas Berjalan';
        pageContent = renderTugasPetugas();
        break;
      case 'riwayat':
        pageTitle = role === 'petugas' ? 'Riwayat Tugas' : 'Riwayat Laporan';
        pageContent = renderRiwayatPage(pendingSearchQuery);
        break;
      case 'statistik':
        pageTitle = 'Statistik & Grafik';
        pageContent = renderStatistikAdmin();
        break;
      case 'pengguna':
        pageTitle = 'Manajemen Pengguna';
        pageContent = renderPenggunaAdmin();
        break;
      case 'master-data':
        pageTitle = 'Master Data';
        pageContent = renderMasterDataAdmin();
        break;
      case 'profil':
        pageTitle = 'Profil Saya';
        pageContent = renderProfilPage();
        break;
      case 'notifikasi':
        pageTitle = 'Notifikasi';
        pageContent = renderNotifikasiPage();
        break;
      default:
        currentPage = 'dashboard';
        pageContent = renderRoleDashboard(role);
    }

    app.innerHTML = `
      <div class="app-layout">
        ${renderSidebar(currentPage)}
        <main class="main-content">
          ${renderHeader(pageTitle, pendingSearchQuery)}
          <div class="page-content fade-in ${currentPage === 'chat' ? 'chat-mode' : ''}">
            ${pageContent}
          </div>
        </main>
      </div>
    `;

    attachEventListeners();
    if (currentPage === 'chat') Chat.mount();
    Charts.mount();
    ChatWidget.sync(currentPage);
    if (pendingSearchQuery && ['laporan', 'semua-laporan', 'riwayat'].includes(currentPage)) {
      PelaporFeature.filterComplaints(currentPage === 'riwayat' ? 'history' : 'active');
    }
  }

  function attachEventListeners() {
    document.querySelectorAll('.nav-item[data-page]').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.remove('open');
        pendingSearchQuery = '';
        navigate(el.dataset.page);
      });
    });

    document.querySelectorAll('[data-page]').forEach(el => {
      if (!el.closest('.nav-item')) {
        el.addEventListener('click', () => {
          pendingSearchQuery = '';
          navigate(el.dataset.page);
        });
      }
    });

    const userCard = document.getElementById('btn-user-menu');
    if (userCard) {
      userCard.addEventListener('click', () => {
        if (confirm('Yakin ingin keluar dari sistem?')) {
          AuthFeature.logout();
        }
      });
    }

    const notifBtn = document.getElementById('notif-btn');
    const notifPanel = document.getElementById('notif-panel');
    if (notifBtn && notifPanel) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        notifPanel.innerHTML = renderNotifPanel();
        notifPanel.classList.toggle('hidden');
      });
    }

    const btnMobile = document.getElementById('btn-mobile-menu');
    if (btnMobile) {
      btnMobile.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
    }

    setTimeout(() => {
      document.querySelectorAll('.bar').forEach(bar => {
        const h = bar.style.height;
        bar.style.height = '0px';
        setTimeout(() => bar.style.height = h, 80);
      });
    }, 60);
  }

  // ---- Global Search ----
  function handleGlobalSearch(query) {
    const q = String(query || '').trim();
    pendingSearchQuery = q;
    const user = Auth.getUser();
    if (!user) return;
    if (currentPage === 'riwayat') {
      const filterInput = document.getElementById('filter-search');
      if (filterInput) filterInput.value = q;
      PelaporFeature.filterComplaints('history');
      return;
    }
    const targetPage = isReporterRole(user.role) ? 'laporan' : user.role === 'petugas' ? 'riwayat' : 'semua-laporan';
    if (currentPage !== targetPage) {
      navigate(targetPage);
    } else {
      const filterInput = document.getElementById('filter-search');
      if (filterInput) filterInput.value = q;
      PelaporFeature.filterComplaints(targetPage === 'riwayat' ? 'history' : 'active');
    }
  }

  function handleGlobalSearchInput(query) {
    pendingSearchQuery = String(query || '');
    if (['laporan', 'semua-laporan', 'riwayat'].includes(currentPage)) {
      const filterInput = document.getElementById('filter-search');
      if (filterInput) {
        filterInput.value = pendingSearchQuery;
        PelaporFeature.filterComplaints(currentPage === 'riwayat' ? 'history' : 'active');
      }
    }
  }

  function switchAntrianTab(tab) {
    currentAntrianTab = tab === 'result' ? 'result' : 'incoming';
    if (currentPage === 'antrian') {
      render();
    }
  }

  function onExternalChange() {
    if (!Auth.isLoggedIn()) return;
    ChatWidget.onExternalChange();
    if (currentPage === 'chat') { Chat.refresh(); return; }
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (!document.getElementById('modal-overlay') && !typing) render();
  }

  // Ekspos API publik (terhubung ke masing-masing feature module)
  return {
    navigate,
    render,
    getCurrentPage,
    resetAfterAuth,
    handleGlobalSearch,
    handleGlobalSearchInput,
    switchAntrianTab,
    onExternalChange,

    // Auth & Profil (js/features/auth.feature.js)
    handleLogin:          AuthFeature.handleLogin,
    handleRegister:       AuthFeature.handleRegister,
    updateRegisterFields: AuthFeature.updateRegisterFields,
    openForgotPassword:   AuthFeature.openForgotPassword,
    submitForgotPassword: AuthFeature.submitForgotPassword,
    demoLogin:            AuthFeature.demoLogin,
    resetDemoData:        AuthFeature.resetDemoData,
    logout:               AuthFeature.logout,
    togglePassword:       AuthFeature.togglePassword,
    editProfile:          AuthFeature.editProfile,
    saveProfile:          AuthFeature.saveProfile,
    changePassword:       AuthFeature.changePassword,
    savePassword:         AuthFeature.savePassword,

    // Pelapor & Umum (js/features/pelapor.feature.js)
    openCreateReport:     PelaporFeature.openCreateReport,
    viewComplaint:        PelaporFeature.viewComplaint,
    addComment:           PelaporFeature.addComment,
    filterComplaints:     PelaporFeature.filterComplaints,
    openRating:           PelaporFeature.openRating,
    selectRating:         PelaporFeature.selectRating,
    submitRating:         PelaporFeature.submitRating,
    markAllRead:          PelaporFeature.markAllRead,
    readNotif:            PelaporFeature.readNotif,

    dashFilterGedung:     dashFilterGedung,   // Filter gedung di Dashboard Admin

    // Petugas Teknik (js/features/petugas.feature.js)
    handleValidasiUpload:    PetugasFeature.handleValidasiUpload,
    removeValidasiPhoto:     PetugasFeature.removeValidasiPhoto,
    submitWorkForValidation: PetugasFeature.submitWorkForValidation,

    // Admin (js/features/admin.feature.js)
    verifyFromQueue:           AdminFeature.verifyFromQueue,
    openAcceptAndAssignModal:  AdminFeature.openAcceptAndAssignModal,
    confirmAcceptAndAssign:    AdminFeature.confirmAcceptAndAssign,
    rejectComplaint:           AdminFeature.rejectComplaint,
    confirmReject:             AdminFeature.confirmReject,
    approveRepairResult:       AdminFeature.approveRepairResult,
    rejectRepairResult:        AdminFeature.rejectRepairResult,
    confirmRejectRepairResult: AdminFeature.confirmRejectRepairResult,
    deleteComplaint:           AdminFeature.deleteComplaint,
    filterUsers:               AdminFeature.filterUsers,
    openUserModal:             AdminFeature.openUserModal,
    updateUserModalFields:     AdminFeature.updateUserModalFields,
    saveUserModal:             AdminFeature.saveUserModal,
    deleteUser:                AdminFeature.deleteUser,
    openGedungModal:           AdminFeature.openGedungModal,
    saveGedungModal:           AdminFeature.saveGedungModal,
    deleteGedung:              AdminFeature.deleteGedung,
    openKategoriModal:         AdminFeature.openKategoriModal,
    saveKategoriModal:         AdminFeature.saveKategoriModal,
    deleteKategori:            AdminFeature.deleteKategori,
    exportData:                AdminFeature.exportData,
  };
})();

// ---- Bootstrap Aplikasi ----
document.addEventListener('DOMContentLoaded', () => {
  App.render();

  document.addEventListener('click', (e) => {
    if (e.target.id === 'mark-all-read') App.markAllRead();
    const panel = document.getElementById('notif-panel');
    if (panel && !panel.classList.contains('hidden') && !panel.contains(e.target) && e.target.id !== 'notif-btn' && !e.target.closest('#notif-btn')) {
      panel.classList.add('hidden');
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === Store.KEY) {
      Store.load();
      App.onExternalChange();
    }
  });

  window.addEventListener('resize', () => {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth > 768) {
      sidebar?.classList.remove('open');
    }
    const btn = document.getElementById('btn-mobile-menu');
    if (btn) btn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('#btn-mobile-menu')) {
      document.getElementById('sidebar')?.classList.toggle('open');
    }
  });
});
