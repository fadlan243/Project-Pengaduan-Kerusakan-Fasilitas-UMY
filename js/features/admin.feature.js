// ================================================================
// SIPKFU - Fitur Khusus Role: ADMIN (Validasi 2 Tahap, Pengguna, Master Data)
// File: js/features/admin.feature.js
// ================================================================

const AdminFeature = (() => {
  // ---- Tahap 1A: Terima Laporan & Pilih Petugas dari Antrian ----
  function verifyFromQueue(id) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === id);
    if (!complaint) return;
    const kat = document.getElementById('q-kat-' + id)?.value;
    const pri = document.getElementById('q-pri-' + id)?.value;
    const ptgId = document.getElementById('q-ptg-' + id)?.value;

    if (kat) complaint.kategori = kat;
    if (pri) complaint.prioritas = pri;

    if (!ptgId) {
      Toast.show('Silakan pilih petugas yang akan mengerjakan terlebih dahulu!', 'warning');
      openAcceptAndAssignModal(id);
      return;
    }

    const petugas = MOCK_USERS.find(u => u.id === ptgId);
    if (!petugas) {
      Toast.show('Petugas tidak ditemukan!', 'error');
      return;
    }

    const adminUser = Auth.getUser();
    const today = new Date().toISOString().split('T')[0];
    complaint.status = 'process';
    complaint.petugasId = petugas.id;
    complaint.petugasName = petugas.name;
    complaint.updatedAt = today;

    complaint.komentar.push({
      user: adminUser ? adminUser.name : 'Admin',
      role: 'admin',
      pesan: `Laporan diterima (divalidasi) dan ditugaskan kepada petugas ${petugas.name}.`,
      waktu: new Date().toLocaleString('id-ID'),
    });

    pushNotif(
      petugas.id,
      `Tugas Baru: Laporan ${complaint.id} "${complaint.title}" di ${getGedungName(complaint.gedung)}, ${complaint.ruangan} telah ditugaskan kepada Anda.`,
      'new_report',
      complaint.id,
      'assigned'
    );
    pushNotif(
      complaint.userId,
      `Laporan ${complaint.id} "${complaint.title}" telah diterima Admin dan sedang dikerjakan oleh petugas ${petugas.name}.`,
      'status_update',
      complaint.id,
      'process'
    );
    Store.save();

    Toast.show(`Laporan diterima & ditugaskan ke ${petugas.name}!`, 'success');
    App.render();
  }

  // ---- Modal Terima Laporan & Pilih Petugas ----
  function openAcceptAndAssignModal(complaintId) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;
    const petugasList = MOCK_USERS.filter(u => u.role === 'petugas');
    const options = petugasList.map(p => `<option value="${p.id}" ${complaint.petugasId === p.id ? 'selected' : ''}>${escapeHtml(p.name)} — ${escapeHtml(p.divisi || p.fakultas)}</option>`).join('');
    const isInitialValidation = complaint.status === 'pending';

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">${isInitialValidation ? `Terima & Pilih Petugas (${complaint.id})` : `Tugaskan / Ganti Petugas (${complaint.id})`}</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px">
          <b>${complaint.title}</b> — ${escapeHtml(getGedungName(complaint.gedung))}, ${escapeHtml(complaint.ruangan)}
        </p>
        <div class="form-group">
          <label class="form-label">Pilih Petugas Teknik yang Akan Bekerja *</label>
          <select class="form-select" id="select-petugas">
            <option value="">-- Pilih Petugas --</option>
            ${options}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Estimasi Selesai</label>
          <input type="date" class="form-input" id="estimasi-selesai" value="${complaint.estimasiSelesai || ''}" min="${new Date().toISOString().split('T')[0]}" />
        </div>
        <div class="form-group">
          <label class="form-label">Catatan / Instruksi untuk Petugas (Opsional)</label>
          <textarea class="form-textarea" id="catatan-petugas" placeholder="Contoh: Harap bawa tangga lipat dan ganti lampu dengan LED..." rows="3"></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-success" onclick="App.confirmAcceptAndAssign('${complaint.id}')">
          ${Icons.check} ${isInitialValidation ? 'Terima Laporan & Tugaskan' : 'Simpan Penugasan'}
        </button>
      </div>
    `);
  }

  function confirmAcceptAndAssign(complaintId) {
    const petugasId = document.getElementById('select-petugas')?.value;
    const estimasi = document.getElementById('estimasi-selesai')?.value;
    const catatan = (document.getElementById('catatan-petugas')?.value || '').trim();

    if (!petugasId) {
      Toast.show('Wajib memilih petugas yang akan mengerjakan laporan ini!', 'error');
      return;
    }

    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    const petugas = MOCK_USERS.find(u => u.id === petugasId);
    const adminUser = Auth.getUser();
    if (!complaint || !petugas) return;

    const today = new Date().toISOString().split('T')[0];
    complaint.status = 'process';
    complaint.petugasId = petugas.id;
    complaint.petugasName = petugas.name;
    if (estimasi) complaint.estimasiSelesai = estimasi;
    complaint.updatedAt = today;

    complaint.komentar.push({
      user: adminUser ? adminUser.name : 'Admin',
      role: 'admin',
      pesan: `Laporan diterima dan ditugaskan kepada ${petugas.name}${catatan ? `. Instruksi: ${catatan}` : '.'}`,
      waktu: new Date().toLocaleString('id-ID'),
    });

    pushNotif(
      petugas.id,
      `Tugas Baru: Laporan ${complaint.id} "${complaint.title}" telah ditugaskan kepada Anda${catatan ? ` (Instruksi: ${escapeHtml(catatan)})` : ''}.`,
      'new_report',
      complaint.id,
      'assigned'
    );
    pushNotif(
      complaint.userId,
      `Laporan ${complaint.id} "${complaint.title}" telah diterima Admin dan sedang dikerjakan oleh petugas ${petugas.name}${estimasi ? ' (estimasi selesai ' + formatDate(estimasi) + ')' : ''}.`,
      'status_update',
      complaint.id,
      'process'
    );
    Store.save();

    Toast.show(`Laporan diterima & masuk ke tugas ${petugas.name}!`, 'success');
    Modal.close();
    App.render();
  }

  // ---- Tahap 1B: Tolak Laporan Masuk ----
  function rejectComplaint(id) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === id);
    if (!complaint) return;
    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">Tolak Laporan Masuk (${complaint.id})</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px">${complaint.title}</p>
        <div class="form-group">
          <label class="form-label">Alasan penolakan *</label>
          <textarea class="form-textarea" id="reject-reason" rows="3" placeholder="Contoh: Laporan duplikat dengan RPT-001 / lokasi tidak ditemukan / bukan kerusakan fasilitas"></textarea>
          <p style="font-size:0.72rem; color:var(--text-muted); margin-top:6px">Laporan yang ditolak akan dipindahkan ke menu Riwayat (tersimpan 30 hari) dan pelapor akan diberi tahu.</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-danger" onclick="App.confirmReject('${complaint.id}')">Tolak Laporan</button>
      </div>
    `);
  }

  function confirmReject(id) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === id);
    if (!complaint) return;
    const reason = escapeHtml((document.getElementById('reject-reason')?.value || '').trim());
    if (reason.length < 5) {
      Toast.show('Tulis alasan penolakan (min. 5 karakter).', 'error');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    complaint.status = 'rejected';
    complaint.alasanTolak = reason;
    complaint.updatedAt = today;
    complaint.closedAt = new Date().toISOString();

    pushNotif(
      complaint.userId,
      `Laporan ${complaint.id} "${complaint.title}" ditolak admin. Alasan: ${reason}`,
      'status_update',
      complaint.id,
      'rejected'
    );
    Store.save();

    Toast.show('Laporan ditolak dan dipindahkan ke Riwayat', 'warning');
    Modal.close();
    App.render();
  }

  // ---- Tahap 2A: Terima Hasil Perbaikan Petugas -> Selesai & Masuk Riwayat ----
  function approveRepairResult(complaintId) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;

    const adminUser = Auth.getUser();
    const today = new Date().toISOString().split('T')[0];

    complaint.status = 'done';
    complaint.selesaiAt = today;
    complaint.updatedAt = today;
    complaint.closedAt = new Date().toISOString();
    delete complaint.alasanRevisi;

    complaint.komentar.push({
      user: adminUser ? adminUser.name : 'Admin',
      role: 'admin',
      pesan: 'Hasil perbaikan dan foto bukti telah divalidasi dan diterima oleh Admin. Laporan dinyatakan selesai dan masuk ke Riwayat.',
      waktu: new Date().toLocaleString('id-ID'),
    });

    pushNotif(
      complaint.userId,
      `✅ Perbaikan SELESAI! Laporan ${complaint.id} "${complaint.title}" telah selesai diperbaiki oleh petugas dan divalidasi oleh Admin. Laporan kini berada di menu Riwayat.`,
      'repair_done',
      complaint.id,
      'done'
    );

    if (complaint.petugasId) {
      pushNotif(
        complaint.petugasId,
        `🎉 Hasil perbaikan Anda pada laporan ${complaint.id} "${complaint.title}" telah diterima oleh Admin. Tugas selesai dan masuk ke Riwayat Tugas.`,
        'repair_done',
        complaint.id,
        'done'
      );
    }

    Store.save();
    Modal.close();
    Toast.show('Hasil perbaikan diterima! Laporan & tugas selesai dan masuk ke Riwayat (30 hari).', 'success');
    App.render();
  }

  // ---- Tahap 2B: Tolak Hasil Perbaikan Petugas -> Kembali ke Petugas untuk Revisi ----
  function rejectRepairResult(complaintId) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">Tolak Hasil Perbaikan (${complaint.id})</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px">
          Kembalikan tugas <b>${complaint.title}</b> kepada petugas <b>${escapeHtml(complaint.petugasName || 'Petugas')}</b> untuk diperbaiki ulang.
        </p>
        <div class="form-group">
          <label class="form-label">Catatan / Alasan Penolakan Hasil Perbaikan *</label>
          <textarea class="form-textarea" id="reject-repair-reason" rows="3" placeholder="Contoh: Foto bukti kurang jelas / masih ada bagian yang belum rapi, mohon dicek kembali..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-danger" onclick="App.confirmRejectRepairResult('${complaint.id}')">Kembalikan ke Petugas</button>
      </div>
    `);
  }

  function confirmRejectRepairResult(complaintId) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;

    const reason = escapeHtml((document.getElementById('reject-repair-reason')?.value || '').trim());
    if (reason.length < 5) {
      Toast.show('Tulis alasan penolakan/revisi minimal 5 karakter!', 'error');
      return;
    }

    const adminUser = Auth.getUser();
    complaint.status = 'process';
    complaint.alasanRevisi = reason;
    complaint.updatedAt = new Date().toISOString().split('T')[0];

    complaint.komentar.push({
      user: adminUser ? adminUser.name : 'Admin',
      role: 'admin',
      pesan: `Hasil perbaikan ditolak (perlu revisi): ${reason}`,
      waktu: new Date().toLocaleString('id-ID'),
    });

    if (complaint.petugasId) {
      pushNotif(
        complaint.petugasId,
        `⚠️ Hasil perbaikan laporan ${complaint.id} "${complaint.title}" ditolak Admin dan perlu revisi. Alasan: ${reason}`,
        'status_update',
        complaint.id,
        'process'
      );
    }

    Store.save();
    Modal.close();
    Toast.show('Hasil perbaikan ditolak dan dikembalikan ke daftar tugas Petugas.', 'warning');
    App.render();
  }

  function deleteComplaint(id) {
    if (!confirm('Hapus laporan ini? Tindakan tidak dapat dibatalkan!')) return;
    const idx = MOCK_COMPLAINTS.findIndex(c => c.id === id);
    if (idx > -1) {
      MOCK_COMPLAINTS.splice(idx, 1);
      Store.save();
      Toast.show('Laporan berhasil dihapus', 'info');
      App.render();
    }
  }

  // ---- Manajemen Pengguna CRUD (Admin) ----
  function filterUsers() {
    const search = (document.getElementById('filter-user-search')?.value || '').toLowerCase();
    const roleFilter = document.getElementById('filter-user-role')?.value || '';
    const currentUser = Auth.getUser();
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;

    const filtered = MOCK_USERS.filter(u => {
      const idStr = (u.nim || u.nip || '').toLowerCase();
      const matchSearch = !search ||
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        idStr.includes(search) ||
        (u.fakultas && u.fakultas.toLowerCase().includes(search));
      const matchRole = !roleFilter || u.role === roleFilter;
      return matchSearch && matchRole;
    });

    tbody.innerHTML = filtered.length === 0 ? `
      <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted)">Pengguna tidak ditemukan.</td></tr>
    ` : filtered.map(u => {
      const badge = getRoleBadgeInfo(u.role);
      const subUnit = u.prodi || u.divisi || u.jabatan || '';
      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:10px">
              <div class="user-avatar" style="width:32px;height:32px;font-size:0.75rem">${escapeHtml(u.avatar)}</div>
              <div>
                <span style="font-weight:600; font-size:0.85rem; display:block">${escapeHtml(u.name)}</span>
                <span style="font-size:0.72rem; color:var(--text-muted)">${escapeHtml(u.telepon || '-')}</span>
              </div>
            </div>
          </td>
          <td style="font-size:0.82rem; color:var(--text-secondary)">${escapeHtml(u.email)}</td>
          <td style="font-size:0.82rem; color:var(--text-muted)"><code>${escapeHtml(u.nim || u.nip || '-')}</code></td>
          <td style="font-size:0.82rem; color:var(--text-secondary)">
            ${escapeHtml(u.fakultas || '-')}
            ${subUnit ? `<div style="font-size:0.72rem; color:var(--text-muted)">${escapeHtml(subUnit)}</div>` : ''}
          </td>
          <td><span class="priority-badge ${badge.cls}">${badge.label}</span></td>
          <td style="font-size:0.78rem; color:var(--text-muted)">${formatDate(u.createdAt)}</td>
          <td>
            <div class="table-actions">
              <button class="btn-icon" onclick="App.openUserModal('${u.id}')" title="Edit Pengguna">${Icons.edit}</button>
              ${u.id !== currentUser.id ? `
                <button class="btn-icon" style="color:var(--danger)" onclick="App.deleteUser('${u.id}')" title="Hapus Pengguna">${Icons.trash}</button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openUserModal(userId = null) {
    const existing = userId ? MOCK_USERS.find(u => u.id === userId) : null;
    const role = existing ? existing.role : 'mahasiswa';
    const idVal = existing ? (existing.nim || existing.nip || '') : '';
    const extraVal = existing ? (existing.prodi || existing.divisi || existing.jabatan || '') : '';

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">${existing ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Nama Lengkap *</label>
            <input type="text" class="form-input" id="um-name" value="${escapeHtml(existing?.name || '')}" placeholder="Nama lengkap" />
          </div>
          <div class="form-group">
            <label class="form-label">Role *</label>
            <select class="form-select" id="um-role" onchange="App.updateUserModalFields()">
              <option value="mahasiswa" ${role === 'mahasiswa' ? 'selected' : ''}>Mahasiswa</option>
              <option value="dosen" ${role === 'dosen' ? 'selected' : ''}>Dosen</option>
              <option value="staf" ${role === 'staf' ? 'selected' : ''}>Staf</option>
              <option value="petugas" ${role === 'petugas' ? 'selected' : ''}>Petugas Teknik</option>
              <option value="admin" ${role === 'admin' ? 'selected' : ''}>Administrator</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label" id="um-id-label">${role === 'mahasiswa' ? 'NIM' : 'NIP / ID Pegawai'}</label>
            <input type="text" class="form-input" id="um-id-val" value="${escapeHtml(idVal)}" placeholder="NIM / NIP" />
          </div>
          <div class="form-group">
            <label class="form-label">No. Telepon</label>
            <input type="tel" class="form-input" id="um-phone" value="${escapeHtml(existing?.telepon || '')}" placeholder="08xx" />
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Fakultas / Unit Kerja</label>
            <select class="form-select" id="um-fakultas">
              ${FAKULTAS_LIST.map(f => `<option value="${f}" ${existing?.fakultas === f ? 'selected' : ''}>${f}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" id="um-extra-label">${role === 'petugas' ? 'Divisi' : (role === 'staf' || role === 'admin') ? 'Jabatan' : 'Program Studi'}</label>
            <input type="text" class="form-input" id="um-extra-val" value="${escapeHtml(extraVal)}" placeholder="Prodi / Divisi / Jabatan" />
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Email Institusi *</label>
            <input type="email" class="form-input" id="um-email" value="${escapeHtml(existing?.email || '')}" placeholder="email@umy.ac.id" />
          </div>
          <div class="form-group">
            <label class="form-label">${existing ? 'Password (kosongkan jika tetap)' : 'Password *'}</label>
            <input type="password" class="form-input" id="um-password" placeholder="${existing ? '••••••••' : 'Min. 6 karakter'}" />
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.saveUserModal('${existing ? existing.id : ''}')">Simpan</button>
      </div>
    `);
  }

  function updateUserModalFields() {
    const role = document.getElementById('um-role')?.value || 'mahasiswa';
    const idLabel = document.getElementById('um-id-label');
    const extraLabel = document.getElementById('um-extra-label');
    if (idLabel) idLabel.textContent = role === 'mahasiswa' ? 'NIM' : 'NIP / ID Pegawai';
    if (extraLabel) {
      extraLabel.textContent = role === 'petugas' ? 'Divisi' : (role === 'staf' || role === 'admin') ? 'Jabatan' : 'Program Studi';
    }
  }

  function saveUserModal(userId) {
    const name = document.getElementById('um-name')?.value?.trim();
    const role = document.getElementById('um-role')?.value || 'mahasiswa';
    const idVal = document.getElementById('um-id-val')?.value?.trim() || '-';
    const telepon = document.getElementById('um-phone')?.value?.trim() || '-';
    const fakultas = document.getElementById('um-fakultas')?.value || '-';
    const extraVal = document.getElementById('um-extra-val')?.value?.trim() || '-';
    const email = document.getElementById('um-email')?.value?.trim().toLowerCase();
    const password = document.getElementById('um-password')?.value;

    if (!name || !email) {
      Toast.show('Nama lengkap dan email wajib diisi!', 'error');
      return;
    }

    const duplicate = MOCK_USERS.find(u => u.email.toLowerCase() === email && u.id !== userId);
    if (duplicate) {
      Toast.show('Email sudah digunakan oleh pengguna lain!', 'error');
      return;
    }

    const avatar = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

    if (userId) {
      const u = MOCK_USERS.find(x => x.id === userId);
      if (!u) return;
      u.name = name;
      u.role = role;
      u.email = email;
      u.telepon = telepon;
      u.fakultas = fakultas;
      u.avatar = avatar;
      if (password && password.length > 0) u.password = password;

      delete u.nim; delete u.nip; delete u.prodi; delete u.divisi; delete u.jabatan;
      if (role === 'mahasiswa') { u.nim = idVal; u.prodi = extraVal; }
      else if (role === 'dosen') { u.nip = idVal; u.prodi = extraVal; }
      else if (role === 'petugas') { u.nip = idVal; u.divisi = extraVal; }
      else { u.nip = idVal; u.jabatan = extraVal; }

      Store.save();
      Modal.close();
      Toast.show('Data pengguna berhasil diperbarui!', 'success');
      App.render();
    } else {
      if (!password || password.length < 6) {
        Toast.show('Password wajib diisi (minimal 6 karakter)!', 'error');
        return;
      }
      const newUser = {
        id: Auth.generateUserId(),
        name,
        email,
        password,
        role,
        fakultas,
        telepon,
        avatar,
        createdAt: new Date().toISOString().split('T')[0],
      };
      if (role === 'mahasiswa') { newUser.nim = idVal; newUser.prodi = extraVal; }
      else if (role === 'dosen') { newUser.nip = idVal; newUser.prodi = extraVal; }
      else if (role === 'petugas') { newUser.nip = idVal; newUser.divisi = extraVal; }
      else { newUser.nip = idVal; newUser.jabatan = extraVal; }

      MOCK_USERS.push(newUser);
      Store.save();
      Modal.close();
      Toast.show(`Pengguna ${name} berhasil ditambahkan!`, 'success');
      App.render();
    }
  }

  function deleteUser(userId) {
    const currentUser = Auth.getUser();
    if (currentUser && currentUser.id === userId) {
      Toast.show('Anda tidak dapat menghapus akun Anda sendiri!', 'error');
      return;
    }
    const target = MOCK_USERS.find(u => u.id === userId);
    if (!target) return;
    if (!confirm(`Hapus pengguna "${target.name}" (${target.email})?`)) return;

    const idx = MOCK_USERS.findIndex(u => u.id === userId);
    if (idx > -1) {
      MOCK_USERS.splice(idx, 1);
      Store.save();
      Toast.show('Pengguna berhasil dihapus', 'info');
      App.render();
    }
  }

  // ---- Master Data CRUD (Admin) ----
  function openGedungModal(gedungId = null) {
    const existing = gedungId ? GEDUNG_LIST.find(g => g.id === gedungId) : null;
    const rooms = existing ? (RUANGAN_MAP[existing.id] || []).join(', ') : '';

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">${existing ? 'Edit Gedung & Ruangan' : 'Tambah Gedung Baru'}</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Kode Gedung * (contoh: F, AR-A, KB)</label>
            <input type="text" class="form-input" id="gm-id" value="${escapeHtml(existing?.building_code || existing?.id || '')}" ${existing ? 'disabled' : ''} placeholder="Kode singkat gedung" />
          </div>
          <div class="form-group">
            <label class="form-label">Fakultas *</label>
            <input type="text" class="form-input" id="gm-faculty" value="${escapeHtml(existing?.faculty || '')}" placeholder="Contoh: Fakultas Teknik & Teknologi Informasi" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Nama Gedung *</label>
          <input type="text" class="form-input" id="gm-name" value="${escapeHtml(existing?.building_name || existing?.name || '')}" placeholder="Contoh: Gedung Siti Walidah (F)" />
        </div>
        <div class="form-group">
          <label class="form-label">Daftar Ruangan (pisahkan dengan koma)</label>
          <textarea class="form-textarea" id="gm-rooms" rows="3" placeholder="Contoh: F 101, F 102, F 201">${escapeHtml(rooms)}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.saveGedungModal('${existing ? existing.id : ''}')">Simpan</button>
      </div>
    `);
  }

  function saveGedungModal(existingId) {
    const rawId = existingId || (document.getElementById('gm-id')?.value || '').trim().toUpperCase();
    const faculty = (document.getElementById('gm-faculty')?.value || '').trim();
    const name = (document.getElementById('gm-name')?.value || '').trim();
    const roomsRaw = (document.getElementById('gm-rooms')?.value || '');
    const rooms = roomsRaw.split(',').map(r => r.trim()).filter(Boolean);

    if (!rawId || !name) {
      Toast.show('Kode gedung dan nama gedung wajib diisi!', 'error');
      return;
    }

    if (existingId) {
      const g = GEDUNG_LIST.find(x => x.id === existingId);
      if (g) {
        g.name = name;
        g.building_name = name;
        g.faculty = faculty;
      }
      RUANGAN_MAP[existingId] = rooms;
      Toast.show(`Gedung ${existingId} berhasil diperbarui!`, 'success');
    } else {
      if (GEDUNG_LIST.some(x => x.id.toUpperCase() === rawId)) {
        Toast.show(`Kode gedung "${rawId}" sudah terdaftar!`, 'error');
        return;
      }
      GEDUNG_LIST.push({
        id: rawId,
        building_code: rawId,
        name,
        building_name: name,
        faculty,
      });
      RUANGAN_MAP[rawId] = rooms.length ? rooms : [`${rawId} 101`, `${rawId} 102`];
      Toast.show(`Gedung ${name} berhasil ditambahkan!`, 'success');
    }

    Store.save();
    Modal.close();
    App.render();
  }

  function deleteGedung(gedungId) {
    const g = GEDUNG_LIST.find(x => x.id === gedungId);
    if (!g) return;
    if (!confirm(`Hapus "${g.name}" dari Master Data?`)) return;

    const idx = GEDUNG_LIST.findIndex(x => x.id === gedungId);
    if (idx > -1) {
      GEDUNG_LIST.splice(idx, 1);
      delete RUANGAN_MAP[gedungId];
      Store.save();
      Toast.show('Data gedung berhasil dihapus', 'info');
      App.render();
    }
  }

  function openKategoriModal(kategoriId = null) {
    const existing = kategoriId ? KATEGORI_LIST.find(k => k.id === kategoriId) : null;

    Modal.open(`
      <div class="modal-header">
        <h2 class="modal-title">${existing ? 'Edit Kategori Kerusakan' : 'Tambah Kategori Kerusakan'}</h2>
        <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">ID Kategori *</label>
            <input type="text" class="form-input" id="km-id" value="${escapeHtml(existing?.id || '')}" ${existing ? 'disabled' : ''} placeholder="contoh: lift" />
          </div>
          <div class="form-group">
            <label class="form-label">Ikon (Emoji) *</label>
            <input type="text" class="form-input" id="km-icon" value="${escapeHtml(existing?.icon || '🔧')}" placeholder="🔧" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Nama Kategori *</label>
          <input type="text" class="form-input" id="km-name" value="${escapeHtml(existing?.name || '')}" placeholder="Contoh: Lift & Eskalator" />
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="Modal.close()">Batal</button>
        <button class="btn btn-primary" onclick="App.saveKategoriModal('${existing ? existing.id : ''}')">Simpan</button>
      </div>
    `);
  }

  function saveKategoriModal(existingId) {
    const rawId = existingId || (document.getElementById('km-id')?.value || '').trim().toLowerCase().replace(/\s+/g, '-');
    const icon = (document.getElementById('km-icon')?.value || '🔧').trim();
    const name = (document.getElementById('km-name')?.value || '').trim();

    if (!rawId || !name) {
      Toast.show('ID dan Nama Kategori wajib diisi!', 'error');
      return;
    }

    if (existingId) {
      const k = KATEGORI_LIST.find(x => x.id === existingId);
      if (k) { k.icon = icon; k.name = name; }
      Toast.show('Kategori berhasil diperbarui!', 'success');
    } else {
      if (KATEGORI_LIST.some(x => x.id === rawId)) {
        Toast.show(`ID kategori "${rawId}" sudah ada!`, 'error');
        return;
      }
      KATEGORI_LIST.push({ id: rawId, name, icon, color: '#3b82f6' });
      Toast.show(`Kategori ${name} berhasil ditambahkan!`, 'success');
    }

    Store.save();
    Modal.close();
    App.render();
  }

  function deleteKategori(kategoriId) {
    const k = KATEGORI_LIST.find(x => x.id === kategoriId);
    if (!k) return;
    if (!confirm(`Hapus kategori "${k.name}"?`)) return;

    const idx = KATEGORI_LIST.findIndex(x => x.id === kategoriId);
    if (idx > -1) {
      KATEGORI_LIST.splice(idx, 1);
      Store.save();
      Toast.show('Kategori berhasil dihapus', 'info');
      App.render();
    }
  }

  // ---- Export Data ke CSV ----
  function exportData() {
    const complaints = [...MOCK_COMPLAINTS];
    const headers = ['ID', 'Judul', 'Gedung', 'Ruangan', 'Kategori', 'Prioritas', 'Status', 'Pelapor', 'Petugas', 'Tanggal', 'Selesai', 'Rating'];
    const rows = complaints.map(c => [
      c.id,
      `"${String(c.title).replace(/"/g, '""')}"`,
      c.gedung,
      `"${String(c.ruangan).replace(/"/g, '""')}"`,
      c.kategori,
      c.prioritas,
      c.status,
      `"${String(c.userName).replace(/"/g, '""')}"`,
      `"${String(c.petugasName || '-').replace(/"/g, '""')}"`,
      c.tanggal,
      c.selesaiAt || '-',
      c.rating ? c.rating.stars : '-',
    ]);

    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan_sipkfu_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    Toast.show('Data laporan berhasil diexport ke CSV!', 'success');
  }

  return {
    verifyFromQueue,
    openAcceptAndAssignModal,
    confirmAcceptAndAssign,
    rejectComplaint,
    confirmReject,
    approveRepairResult,
    rejectRepairResult,
    confirmRejectRepairResult,
    deleteComplaint,
    filterUsers,
    openUserModal,
    updateUserModalFields,
    saveUserModal,
    deleteUser,
    openGedungModal,
    saveGedungModal,
    deleteGedung,
    openKategoriModal,
    saveKategoriModal,
    deleteKategori,
    exportData,
  };
})();

