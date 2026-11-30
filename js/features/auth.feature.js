// ================================================================
// SIPKFU - Fitur Autentikasi & Manajemen Akun Pengguna
// File: js/features/auth.feature.js
// ================================================================

const AuthFeature = (() => {
  function handleLogin() {
    const email = document.getElementById('login-email')?.value?.trim();
    const password = document.getElementById('login-password')?.value;
    const remember = document.getElementById('remember-me')?.checked;

    if (!email || !password) {
      Toast.show('Email dan password harus diisi!', 'error');
      return;
    }

    const btn = document.getElementById('login-btn');
    if (btn) {
      btn.innerHTML = '<div class="spinner"></div> Masuk...';
      btn.disabled = true;
    }

    setTimeout(() => {
      const result = Auth.login(email, password, remember);
      if (result.success) {
        Toast.show(`Selamat datang, ${result.user.name.split(' ')[0]}!`, 'success');
        Chat.reset();
        App.resetAfterAuth();
      } else {
        Toast.show(result.error, 'error');
        if (btn) {
          btn.innerHTML = 'Masuk ke Sistem';
          btn.disabled = false;
        }
      }
    }, 300);
  }

  function handleRegister() {
    const name     = document.getElementById('reg-name')?.value?.trim();
    const nim      = document.getElementById('reg-nim')?.value?.trim();
    const extra    = document.getElementById('reg-extra')?.value?.trim();
    const phone    = document.getElementById('reg-phone')?.value?.trim();
    const fakultas = document.getElementById('reg-fakultas')?.value;
    const email    = document.getElementById('reg-email')?.value?.trim();
    const password = document.getElementById('reg-password')?.value;
    const confirm  = document.getElementById('reg-confirm')?.value;
    const role     = document.querySelector('input[name="role"]:checked')?.value || 'mahasiswa';

    if (!name || !email || !password) {
      Toast.show('Lengkapi nama, email, dan password!', 'error');
      return;
    }
    if (password !== confirm) {
      Toast.show('Konfirmasi password tidak cocok!', 'error');
      return;
    }
    if (password.length < 8) {
      Toast.show('Password minimal 8 karakter!', 'error');
      return;
    }

    const payload = { name, email, password, role, fakultas, telepon: phone };
    if (role === 'mahasiswa') { payload.nim = nim; payload.prodi = extra; }
    else if (role === 'dosen') { payload.nip = nim; payload.prodi = extra; }
    else if (role === 'staf')  { payload.nip = nim; payload.jabatan = extra; }

    const result = Auth.register(payload);
    if (result.success) {
      Toast.show('Akun berhasil dibuat! Selamat datang!', 'success');
      Chat.reset();
      App.resetAfterAuth();
    } else {
      Toast.show(result.error, 'error');
    }
  }

  function updateRegisterFields() {
    const role = document.querySelector('input[name="role"]:checked')?.value || 'mahasiswa';
    const labelNip = document.getElementById('label-nip-nim');
    const labelExtra = document.getElementById('label-extra');
    const regExtra = document.getElementById('reg-extra');
    if (!labelNip || !labelExtra || !regExtra) return;

    if (role === 'mahasiswa') {
      labelNip.textContent = 'NIM *';
      labelExtra.textContent = 'Program Studi';
      regExtra.placeholder = 'Nama program studi';
    } else if (role === 'dosen') {
      labelNip.textContent = 'NIP *';
      labelExtra.textContent = 'Program Studi';
      regExtra.placeholder = 'Nama program studi';
    } else if (role === 'staf') {
      labelNip.textContent = 'NIP *';
      labelExtra.textContent = 'Jabatan';
      regExtra.placeholder = 'Jabatan / posisi';
    }
  }

  function openForgotPassword() {
    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">🔑 Reset Password</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px">
          Masukkan email institusi UMY Anda yang terdaftar beserta password baru yang diinginkan.
        </p>
        <div class="form-group">
          <label class="form-label">Email Institusi *</label>
          <input type="email" class="form-input" id="forgot-email" placeholder="email@umy.ac.id" />
        </div>
        <div class="form-group">
          <label class="form-label">Password Baru *</label>
          <input type="password" class="form-input" id="forgot-new-pass" placeholder="Min. 6 karakter" />
        </div>
        <div class="form-group">
          <label class="form-label">Konfirmasi Password Baru *</label>
          <input type="password" class="form-input" id="forgot-confirm-pass" placeholder="Ulangi password baru" />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.submitForgotPassword()">Reset Password</button>
      </div>
    `);
  }

  function submitForgotPassword() {
    const email = document.getElementById('forgot-email')?.value?.trim();
    const newPass = document.getElementById('forgot-new-pass')?.value;
    const confirmPass = document.getElementById('forgot-confirm-pass')?.value;

    if (!email || !newPass || !confirmPass) {
      Toast.show('Lengkapi semua field!', 'error');
      return;
    }
    if (newPass.length < 6) {
      Toast.show('Password baru minimal 6 karakter!', 'error');
      return;
    }
    if (newPass !== confirmPass) {
      Toast.show('Konfirmasi password tidak cocok!', 'error');
      return;
    }

    const res = Auth.resetPasswordByEmail(email, newPass);
    if (!res.success) {
      Toast.show(res.error, 'error');
      return;
    }
    Modal.close();
    Toast.show(`Password untuk ${res.user.email} berhasil direset! Silakan login.`, 'success');
    const loginEmail = document.getElementById('login-email');
    if (loginEmail) loginEmail.value = res.user.email;
  }

  function demoLogin(role) {
    const demoMap = {
      admin:     { email: 'admin@umy.ac.id',     password: 'admin123' },
      mahasiswa: { email: 'mahasiswa@umy.ac.id', password: 'mhs123'   },
      dosen:     { email: 'dosen@umy.ac.id',     password: 'dosen123' },
      staf:      { email: 'staf@umy.ac.id',      password: 'staf123'  },
      petugas:   { email: 'petugas@umy.ac.id',   password: 'ptgs123'  },
    };

    const creds = demoMap[role];
    if (!creds) return;

    const found = MOCK_USERS.find(u => u.email === creds.email);
    const emailInput = document.getElementById('login-email');
    const passInput  = document.getElementById('login-password');
    if (emailInput) emailInput.value = creds.email;
    if (passInput)  passInput.value  = found ? found.password : creds.password;

    setTimeout(() => handleLogin(), 120);
  }

  function resetDemoData() {
    if (!confirm('Reset seluruh data (laporan, pengguna, riwayat chat, dan master data) kembali ke kondisi awal demo?')) return;
    Store.reset();
    Chat.clearAll();
    if (Auth.isLoggedIn()) {
      Auth.init();
    }
    Toast.show('Data demo berhasil dikembalikan ke kondisi awal!', 'success');
    App.render();
  }

  function logout() {
    Auth.logout();
    Chat.reset();
    Toast.show('Anda telah keluar dari sistem', 'info');
    App.resetAfterAuth();
  }

  function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    btn.innerHTML = isPass ? Icons.eyeOff : Icons.eye;
  }

  function editProfile() {
    const user = Auth.getUser();
    const isMhs = user.role === 'mahasiswa';
    const idLabel = isMhs ? 'NIM' : 'NIP / ID Pegawai';
    const idVal = isMhs ? (user.nim || '') : (user.nip || user.nim || '');

    let extraLabel = 'Program Studi';
    let extraVal = user.prodi || '';
    if (user.role === 'staf' || user.role === 'admin') {
      extraLabel = 'Jabatan';
      extraVal = user.jabatan || '';
    } else if (user.role === 'petugas') {
      extraLabel = 'Divisi';
      extraVal = user.divisi || '';
    }

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">Edit Profil</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label class="form-label">Nama Lengkap *</label>
          <input type="text" class="form-input" id="edit-name" value="${escapeHtml(user.name)}" />
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">${idLabel}</label>
            <input type="text" class="form-input" id="edit-id-val" value="${escapeHtml(idVal)}" />
          </div>
          <div class="form-group">
            <label class="form-label">No. Telepon</label>
            <input type="tel" class="form-input" id="edit-phone" value="${escapeHtml(user.telepon || '')}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Fakultas / Unit Kerja</label>
          <input type="text" class="form-input" id="edit-fakultas" value="${escapeHtml(user.fakultas || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">${extraLabel}</label>
          <input type="text" class="form-input" id="edit-extra-val" value="${escapeHtml(extraVal)}" />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.saveProfile()">Simpan Perubahan</button>
      </div>
    `);
  }

  function saveProfile() {
    const user = Auth.getUser();
    const name = document.getElementById('edit-name')?.value?.trim();
    const idVal = document.getElementById('edit-id-val')?.value?.trim();
    const telepon = document.getElementById('edit-phone')?.value?.trim();
    const fakultas = document.getElementById('edit-fakultas')?.value?.trim();
    const extraVal = document.getElementById('edit-extra-val')?.value?.trim();

    if (!name) {
      Toast.show('Nama tidak boleh kosong!', 'error');
      return;
    }

    const avatar = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const updates = { name, telepon, fakultas, avatar };
    if (user.role === 'mahasiswa') { updates.nim = idVal; updates.prodi = extraVal; }
    else if (user.role === 'dosen') { updates.nip = idVal; updates.prodi = extraVal; }
    else if (user.role === 'petugas') { updates.nip = idVal; updates.divisi = extraVal; }
    else { updates.nip = idVal; updates.jabatan = extraVal; }

    Auth.updateProfile(updates);
    Toast.show('Profil berhasil diperbarui!', 'success');
    Modal.close();
    App.render();
  }

  function changePassword() {
    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">Ubah Password</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label class="form-label">Password Lama *</label>
          <input type="password" class="form-input" id="old-password" placeholder="Password saat ini" />
        </div>
        <div class="form-group">
          <label class="form-label">Password Baru *</label>
          <input type="password" class="form-input" id="new-password" placeholder="Min. 6 karakter" />
        </div>
        <div class="form-group">
          <label class="form-label">Konfirmasi Password Baru *</label>
          <input type="password" class="form-input" id="confirm-new-password" placeholder="Ulangi password baru" />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.savePassword()">Simpan</button>
      </div>
    `);
  }

  function savePassword() {
    const oldPass = document.getElementById('old-password')?.value;
    const newPass = document.getElementById('new-password')?.value;
    const confirmPass = document.getElementById('confirm-new-password')?.value;

    if (!oldPass || !newPass || !confirmPass) {
      Toast.show('Lengkapi semua field!', 'error');
      return;
    }
    if (newPass !== confirmPass) {
      Toast.show('Konfirmasi password baru tidak cocok!', 'error');
      return;
    }
    if (newPass.length < 6) {
      Toast.show('Password baru minimal 6 karakter!', 'error');
      return;
    }

    const res = Auth.changePassword(oldPass, newPass);
    if (!res.success) {
      Toast.show(res.error, 'error');
      return;
    }

    Toast.show('Password berhasil diubah dan disimpan!', 'success');
    Modal.close();
  }

  return {
    handleLogin,
    handleRegister,
    updateRegisterFields,
    openForgotPassword,
    submitForgotPassword,
    demoLogin,
    resetDemoData,
    logout,
    togglePassword,
    editProfile,
    saveProfile,
    changePassword,
    savePassword,
  };
})();

