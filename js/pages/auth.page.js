// ================================================================
// SIPKFU - Halaman Autentikasi (Login & Register)
// File: js/pages/auth.page.js
// ================================================================

// ---- Halaman Login ----
function renderLoginPage() {
  return `
    <div class="auth-wrapper">
      <div class="auth-bg">
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-grid"></div>
      </div>

      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">
            <img src="assets/logo-umy-256.png" alt="Logo Universitas Muhammadiyah Yogyakarta" />
          </div>
          <h1>SIPKFU</h1>
          <p>Sistem Informasi Pengaduan Kerusakan<br/>Fasilitas Universitas Muhammadiyah Yogyakarta</p>
        </div>

        <h2 class="auth-title">Masuk ke Akun</h2>
        <p class="auth-subtitle">Tersedia untuk Mahasiswa, Dosen, Staf, Petugas &amp; Admin</p>

        <div class="form-group">
          <label class="form-label">Email Institusi</label>
          <div class="input-with-icon">
            <span class="input-icon">${Icons.mail}</span>
            <input type="email" class="form-input" id="login-email" placeholder="email@umy.ac.id" onkeydown="if(event.key==='Enter') App.handleLogin()" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Password</label>
          <div class="input-with-icon">
            <span class="input-icon">${Icons.key}</span>
            <input type="password" class="form-input" id="login-password" placeholder="••••••••" onkeydown="if(event.key==='Enter') App.handleLogin()" />
            <button class="toggle-password" onclick="App.togglePassword('login-password', this)">
              ${Icons.eye}
            </button>
          </div>
        </div>

        <div class="auth-remember-row">
          <label class="auth-remember-label">
            <input type="checkbox" id="remember-me" style="accent-color:var(--primary)" />
            Ingat saya
          </label>
          <a onclick="App.openForgotPassword()" class="auth-forgot-link">Lupa password?</a>
        </div>

        <button class="btn btn-primary btn-full btn-lg" id="login-btn" onclick="App.handleLogin()">
          Masuk ke Sistem
        </button>

        <div class="auth-divider">atau masuk cepat dengan akun demo</div>

        <div class="demo-login-grid">
          <button class="btn btn-secondary btn-sm demo-btn" onclick="App.demoLogin('admin')">
            👑 Admin
          </button>
          <button class="btn btn-secondary btn-sm demo-btn" onclick="App.demoLogin('mahasiswa')">
            🎓 Mahasiswa
          </button>
          <button class="btn btn-secondary btn-sm demo-btn" onclick="App.demoLogin('dosen')">
            👨‍🏫 Dosen
          </button>
          <button class="btn btn-secondary btn-sm demo-btn" onclick="App.demoLogin('staf')">
            💼 Staf
          </button>
          <button class="btn btn-secondary btn-sm demo-btn" onclick="App.demoLogin('petugas')">
            🔧 Petugas
          </button>
        </div>

        <div class="auth-switch">
          Belum punya akun? <a onclick="App.navigate('register')">Daftar sekarang</a>
        </div>
        <div style="text-align:center; margin-top:10px">
          <button class="btn btn-ghost btn-sm" onclick="App.resetDemoData()">
            ${Icons.refresh} Reset Data Demo ke Awal
          </button>
        </div>
      </div>
    </div>
  `;
}

// ---- Halaman Registrasi ----
function renderRegisterPage() {
  return `
    <div class="auth-wrapper">
      <div class="auth-bg">
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-orb"></div>
        <div class="auth-bg-grid"></div>
      </div>

      <div class="auth-card" style="max-width:500px">
        <div class="auth-logo">
          <div class="auth-logo-icon">
            <img src="assets/logo-umy-256.png" alt="Logo Universitas Muhammadiyah Yogyakarta" />
          </div>
          <h1>SIPKFU</h1>
        </div>

        <h2 class="auth-title">Buat Akun Baru</h2>
        <p class="auth-subtitle">Daftar sebagai Mahasiswa, Dosen, atau Staf UMY</p>

        <p class="form-label" style="margin-bottom:8px">Daftar sebagai</p>
        <div class="auth-role-selector" style="grid-template-columns:repeat(3,1fr)">
          <div class="role-option">
            <input type="radio" name="role" id="role-mahasiswa" value="mahasiswa" checked onchange="App.updateRegisterFields()" />
            <label class="role-label" for="role-mahasiswa">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <span>Mahasiswa</span>
            </label>
          </div>
          <div class="role-option">
            <input type="radio" name="role" id="role-dosen" value="dosen" onchange="App.updateRegisterFields()" />
            <label class="role-label" for="role-dosen">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/><path d="M16 14l2 2 4-4"/></svg>
              <span>Dosen</span>
            </label>
          </div>
          <div class="role-option">
            <input type="radio" name="role" id="role-staf" value="staf" onchange="App.updateRegisterFields()" />
            <label class="role-label" for="role-staf">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
              <span>Staf</span>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Nama Lengkap *</label>
          <div class="input-with-icon">
            <span class="input-icon">${Icons.user}</span>
            <input type="text" class="form-input" id="reg-name" placeholder="Nama lengkap sesuai identitas" />
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group" id="field-nim">
            <label class="form-label" id="label-nip-nim">NIM *</label>
            <input type="text" class="form-input" id="reg-nim" placeholder="NIM / NIP" />
          </div>
          <div class="form-group">
            <label class="form-label">No. Telepon</label>
            <div class="input-with-icon">
              <span class="input-icon">${Icons.phone}</span>
              <input type="tel" class="form-input" id="reg-phone" placeholder="08xx" />
            </div>
          </div>
        </div>

        <div class="form-group" id="field-extra">
          <label class="form-label" id="label-extra">Program Studi</label>
          <input type="text" class="form-input" id="reg-extra" placeholder="Nama program studi" />
        </div>

        <div class="form-group">
          <label class="form-label">Fakultas / Unit Kerja</label>
          <select class="form-select" id="reg-fakultas">
            ${FAKULTAS_LIST.map(f => `<option value="${f}">${f}</option>`).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Email Institusi *</label>
          <div class="input-with-icon">
            <span class="input-icon">${Icons.mail}</span>
            <input type="email" class="form-input" id="reg-email" placeholder="email@umy.ac.id" />
          </div>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Password *</label>
            <div class="input-with-icon">
              <span class="input-icon">${Icons.key}</span>
              <input type="password" class="form-input" id="reg-password" placeholder="Min. 8 karakter" />
              <button class="toggle-password" onclick="App.togglePassword('reg-password', this)">${Icons.eye}</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Konfirmasi Password *</label>
            <div class="input-with-icon">
              <span class="input-icon">${Icons.key}</span>
              <input type="password" class="form-input" id="reg-confirm" placeholder="Ulangi password" />
            </div>
          </div>
        </div>

        <button class="btn btn-primary btn-full btn-lg" onclick="App.handleRegister()">
          Daftar Sekarang
        </button>

        <div class="auth-switch" style="margin-top:14px">
          Sudah punya akun? <a onclick="App.navigate('login')">Masuk</a>
        </div>
      </div>
    </div>
  `;
}

