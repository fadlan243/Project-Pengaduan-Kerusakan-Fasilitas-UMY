// ================================================================
// SIPKFU - Authentication & Session Module
// ================================================================

const Auth = (() => {
  const SESSION_KEY = 'sipkfu_session';
  const REMEMBER_KEY = 'sipkfu_remember';

  let currentUser = null;

  function persistSession(user) {
    if (localStorage.getItem(SESSION_KEY) || localStorage.getItem(REMEMBER_KEY) === 'true') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  }

  function init() {
    const saved = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Sinkronkan dengan data terbaru di MOCK_USERS bila ada
        const fresh = MOCK_USERS.find(u => u.id === parsed.id);
        currentUser = fresh ? { ...fresh } : parsed;
      } catch (e) {
        currentUser = null;
      }
    }
  }

  function login(email, password, remember = false) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = MOCK_USERS.find(u => u.email.toLowerCase() === cleanEmail && u.password === password);
    if (!user) {
      return { success: false, error: 'Email atau password salah.' };
    }
    currentUser = { ...user };
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
      localStorage.setItem(REMEMBER_KEY, 'true');
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    }
    return { success: true, user: currentUser };
  }

  function generateUserId() {
    const max = MOCK_USERS.reduce((m, u) => {
      const n = parseInt(String(u.id).replace(/\D/g, ''), 10);
      return isNaN(n) ? m : Math.max(m, n);
    }, 0);
    return 'U' + String(max + 1).padStart(3, '0');
  }

  function register(data) {
    const cleanEmail = String(data.email || '').trim().toLowerCase();
    if (MOCK_USERS.find(u => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, error: 'Email sudah digunakan.' };
    }
    const role = data.role || 'mahasiswa';
    const newUser = {
      id: generateUserId(),
      email: cleanEmail,
      password: data.password,
      name: data.name,
      role,
      fakultas: data.fakultas || '-',
      telepon: data.telepon || '-',
      avatar: data.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
      createdAt: new Date().toISOString().split('T')[0],
    };

    if (role === 'mahasiswa') {
      newUser.nim = data.nim || '-';
      newUser.prodi = data.prodi || '-';
    } else if (role === 'dosen') {
      newUser.nip = data.nip || '-';
      newUser.prodi = data.prodi || '-';
    } else if (role === 'staf' || role === 'admin') {
      newUser.nip = data.nip || '-';
      newUser.jabatan = data.jabatan || '-';
    } else if (role === 'petugas') {
      newUser.nip = data.nip || '-';
      newUser.divisi = data.divisi || '-';
    }

    MOCK_USERS.push(newUser);
    Store.save();
    currentUser = { ...newUser };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    return { success: true, user: currentUser };
  }

  function logout() {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  function getUser() {
    if (currentUser) {
      const fresh = MOCK_USERS.find(u => u.id === currentUser.id);
      if (fresh) currentUser = { ...fresh };
    }
    return currentUser;
  }

  function isLoggedIn() {
    return currentUser !== null;
  }

  function isAdmin() {
    return currentUser && currentUser.role === 'admin';
  }

  function isPetugas() {
    return currentUser && currentUser.role === 'petugas';
  }

  function isMahasiswa() {
    return currentUser && currentUser.role === 'mahasiswa';
  }

  function isDosen() {
    return currentUser && currentUser.role === 'dosen';
  }

  function isStaf() {
    return currentUser && currentUser.role === 'staf';
  }

  function isReporter() {
    return currentUser && isReporterRole(currentUser.role);
  }

  function updateProfile(data) {
    if (!currentUser) return { success: false };
    const idx = MOCK_USERS.findIndex(u => u.id === currentUser.id);
    if (idx === -1) return { success: false };
    Object.assign(MOCK_USERS[idx], data);
    currentUser = { ...MOCK_USERS[idx] };
    persistSession(currentUser);
    Store.save();
    return { success: true, user: currentUser };
  }

  function changePassword(oldPassword, newPassword) {
    if (!currentUser) return { success: false, error: 'Sesi tidak ditemukan.' };
    const idx = MOCK_USERS.findIndex(u => u.id === currentUser.id);
    if (idx === -1) return { success: false, error: 'Pengguna tidak ditemukan.' };
    if (MOCK_USERS[idx].password !== oldPassword) {
      return { success: false, error: 'Password lama yang Anda masukkan salah!' };
    }
    MOCK_USERS[idx].password = newPassword;
    currentUser = { ...MOCK_USERS[idx] };
    persistSession(currentUser);
    Store.save();
    return { success: true };
  }

  function resetPasswordByEmail(email, newPassword) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const user = MOCK_USERS.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { success: false, error: 'Email tidak terdaftar dalam sistem SIPKFU.' };
    }
    user.password = newPassword;
    Store.save();
    return { success: true, user };
  }

  return {
    init,
    login,
    register,
    logout,
    getUser,
    generateUserId,
    isLoggedIn,
    isAdmin,
    isPetugas,
    isMahasiswa,
    isDosen,
    isStaf,
    isReporter,
    updateProfile,
    changePassword,
    resetPasswordByEmail,
  };
})();

// Initialize on load
Auth.init();

