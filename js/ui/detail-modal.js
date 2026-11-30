// ================================================================
// SIPKFU - Complaint Detail Modal & Rating Modal
// File: js/ui/detail-modal.js
// ================================================================

// ---- Modal Detail Laporan (Menampilkan Timeline 4 Tahap & Aksi Sesuai Role) ----
function ComplaintDetailModal(complaint) {
  const user = Auth.getUser();
  const isAdmin = Auth.isAdmin();
  const isPetugas = Auth.isPetugas();
  const isHist = isHistoryComplaint(complaint);

  // Timeline 4 tahap sesuai alur sistem
  const statusOrder = ['pending', 'process', 'waiting_admin', 'done'];
  const currentStepIdx = statusOrder.indexOf(complaint.status);

  const timelineItems = [
    {
      label: '1. Laporan Masuk',
      time: `Dilaporkan pada ${formatDate(complaint.tanggal)}`,
      done: true,
    },
    {
      label: '2. Validasi & Penugasan Admin',
      time: complaint.status === 'rejected'
        ? 'Ditolak oleh Admin'
        : complaint.petugasName
        ? `Diterima & ditugaskan ke ${complaint.petugasName}`
        : 'Menunggu validasi Admin',
      done: ['process', 'waiting_admin', 'done'].includes(complaint.status),
    },
    {
      label: '3. Pengerjaan & Unggah Bukti Petugas',
      time: ['waiting_admin', 'done'].includes(complaint.status)
        ? `Bukti perbaikan telah diunggah (${(complaint.fotoValidasi || []).length} foto)`
        : complaint.status === 'process'
        ? (complaint.alasanRevisi ? 'Menunggu revisi perbaikan dari Petugas' : 'Sedang dikerjakan oleh Petugas')
        : 'Menunggu penugasan',
      done: ['waiting_admin', 'done'].includes(complaint.status),
    },
    {
      label: '4. Validasi Hasil Admin & Selesai',
      time: complaint.status === 'done'
        ? `Disetujui Admin pada ${formatDate(complaint.selesaiAt)} (Masuk Riwayat)`
        : complaint.status === 'waiting_admin'
        ? 'Menunggu validasi hasil oleh Admin'
        : 'Belum selesai',
      done: complaint.status === 'done',
    },
  ];

  const timelineHtml = timelineItems.map((item, idx) => `
    <div class="timeline-item ${item.done ? 'completed' : idx === currentStepIdx ? 'current' : ''}">
      <div class="timeline-dot"></div>
      <div class="timeline-content">
        <div class="timeline-title">${item.label}</div>
        <div class="timeline-time">${escapeHtml(item.time)}</div>
      </div>
    </div>
  `).join('');

  const commentsHtml = complaint.komentar.length === 0
    ? '<p class="text-muted" style="font-size:0.84rem; text-align:center; padding:18px">Belum ada komentar</p>'
    : complaint.komentar.map(k => `
      <div style="display:flex; gap:10px; margin-bottom:12px">
        <div class="user-avatar" style="width:30px;height:30px;font-size:0.7rem;flex-shrink:0">
          ${escapeHtml(k.user.split(' ').map(n => n[0]).join('').slice(0, 2))}
        </div>
        <div style="flex:1">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:3px; flex-wrap:wrap">
            <strong style="font-size:0.82rem">${escapeHtml(k.user)}</strong>
            <span class="priority-badge priority-${k.role === 'admin' ? 'medium' : k.role === 'petugas' ? 'high' : 'low'}" style="font-size:0.65rem">
              ${escapeHtml(k.role)}
            </span>
            <span class="text-muted" style="font-size:0.7rem">${escapeHtml(k.waktu)}</span>
          </div>
          <p style="font-size:0.82rem; color:var(--text-secondary)">${escapeHtml(k.pesan)}</p>
        </div>
      </div>
    `).join('');

  const historyBannerHtml = isHist ? `
    <div class="info-banner info-banner-history">
      <div>
        🗂️ <b>Arsip Riwayat Laporan:</b> Laporan ini telah selesai/ditutup dan akan <b>otomatis terhapus dalam ${getRemainingHistoryDays(complaint)} hari</b> (batas penyimpanan 1 bulan).
      </div>
    </div>
  ` : '';

  const revisiBannerHtml = complaint.status === 'process' && complaint.alasanRevisi ? `
    <div class="info-banner info-banner-danger">
      <p style="font-size:0.82rem; font-weight:700; color:var(--danger); margin-bottom:4px">⚠️ Hasil Perbaikan Ditolak Admin (Perlu Revisi)</p>
      <p style="font-size:0.84rem; color:var(--text-secondary); line-height:1.5">${complaint.alasanRevisi}</p>
      <p style="font-size:0.75rem; color:var(--text-muted); margin-top:6px">Silakan perbaiki pekerjaan atau unggah ulang foto bukti perbaikan yang sesuai, lalu kirim kembali ke Admin.</p>
    </div>
  ` : '';

  const renderFotoSection = (fotoArr, label, allowRemove = false) => {
    if (!fotoArr || fotoArr.length === 0) return '';
    return `
      <div style="margin-bottom:18px">
        <p class="form-label" style="margin-bottom:8px">${label}</p>
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); gap:10px">
          ${fotoArr.map((f, idx) => `
            <div style="position:relative; aspect-ratio:4/3; border-radius:var(--radius-md); overflow:hidden; background:var(--bg-card); border:1px solid var(--border)">
              <img src="${f}" alt="${label}" style="width:100%;height:100%;object-fit:cover;cursor:pointer" onclick="Chat.zoom(this.src)" onerror="this.style.display='none'">
              ${allowRemove ? `
                <button onclick="App.removeValidasiPhoto('${complaint.id}', ${idx})" title="Hapus foto" class="photo-preview-remove">✕</button>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  const canPetugasSubmit = isPetugas && complaint.petugasId === user.id && complaint.status === 'process';
  const fotoHtml = renderFotoSection(complaint.foto, '📷 Foto Bukti Kerusakan Awal');
  const fotoValidasiHtml = renderFotoSection(complaint.fotoValidasi, '✅ Foto Bukti Perbaikan Petugas', canPetugasSubmit);

  const catatanPetugasHtml = complaint.catatanPetugas ? `
    <div class="info-banner info-banner-success">
      <p style="font-size:0.78rem; font-weight:700; color:var(--success); margin-bottom:4px">🔧 Catatan Penyelesaian Petugas (${escapeHtml(complaint.petugasName || 'Petugas')})</p>
      <p style="font-size:0.84rem; color:var(--text-secondary); line-height:1.5">${escapeHtml(complaint.catatanPetugas)}</p>
    </div>
  ` : '';

  // Panel Kerja Petugas: Upload Foto Bukti & Kirim ke Admin
  const petugasWorkspaceSection = canPetugasSubmit ? `
    <div class="role-action-panel">
      <p class="role-action-title">📤 Penyelesaian Tugas oleh Petugas</p>
      <p class="role-action-desc">
        <b style="color:var(--warning)">Wajib</b> mengunggah foto bukti perbaikan (maks. ${PHOTO_MAX_COUNT} foto). Setelah dikirim, laporan akan masuk ke Admin untuk divalidasi apakah diterima atau ditolak.
      </p>
      <div class="photo-upload-zone" id="validasi-upload-zone" style="padding:16px; margin-bottom:12px">
        <input type="file" id="validasi-photo-input" multiple accept="image/*" onchange="App.handleValidasiUpload(event, '${complaint.id}')" />
        <div class="photo-upload-icon">${Icons.upload}</div>
        <div class="photo-upload-text">Klik untuk unggah foto bukti perbaikan (${(complaint.fotoValidasi || []).length}/${PHOTO_MAX_COUNT} terunggah)</div>
      </div>
      <div class="form-group" style="margin-bottom:12px">
        <label class="form-label">Catatan Hasil Perbaikan (Opsional)</label>
        <textarea class="form-textarea" id="catatan-selesai-petugas" rows="2" placeholder="Contoh: Lampu TL sudah diganti baru 3 unit dan berfungsi normal...">${escapeHtml(complaint.catatanPetugas || '')}</textarea>
      </div>
      <button class="btn btn-success btn-full" onclick="App.submitWorkForValidation('${complaint.id}')">
        ${Icons.check} Selesaikan Pekerjaan &amp; Kirim ke Admin untuk Divalidasi
      </button>
    </div>
  ` : '';

  // Panel Keputusan Admin (Tahap 1 & Tahap 2)
  const adminActions = isAdmin ? `
    <div style="margin-top:14px">
      <div class="divider"></div>
      <p class="form-label" style="margin-bottom:10px">PANEL VALIDASI &amp; KEPUTUSAN ADMIN</p>
      ${complaint.status === 'pending' ? `
        <div class="info-banner info-banner-warning">
          <p style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:12px">
            <b>Tahap 1 — Validasi Laporan Masuk:</b> Terima laporan ini dan pilih petugas teknik yang akan mengerjakan, atau tolak laporan bila tidak valid.
          </p>
          <div class="btn-group-wrap">
            <button class="btn btn-success" onclick="App.openAcceptAndAssignModal('${complaint.id}')">
              ${Icons.check} Terima &amp; Pilih Petugas
            </button>
            <button class="btn btn-danger" onclick="App.rejectComplaint('${complaint.id}')">
              ${Icons.x} Tolak Laporan
            </button>
          </div>
        </div>
      ` : ''}
      ${complaint.status === 'process' ? `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap">
          <span style="font-size:0.82rem; color:var(--text-secondary)">Sedang dikerjakan oleh <b>${escapeHtml(complaint.petugasName || '-')}</b>. Menunggu petugas mengunggah foto bukti perbaikan.</span>
          <button class="btn btn-secondary btn-sm" onclick="App.openAcceptAndAssignModal('${complaint.id}')">
            ${Icons.users} Ganti Petugas
          </button>
        </div>
      ` : ''}
      ${complaint.status === 'waiting_admin' ? `
        <div class="info-banner info-banner-history">
          <p style="font-size:0.85rem; font-weight:700; color:var(--text-accent); margin-bottom:6px">
            🔍 Tahap 2 — Validasi Hasil Pekerjaan Petugas (${escapeHtml(complaint.petugasName || 'Petugas')})
          </p>
          <p style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:12px">
            Periksa foto bukti perbaikan di atas. Jika diterima, laporan dinyatakan <b>Selesai</b> dan masuk ke <b>Riwayat</b>. Jika ditolak, laporan dikembalikan ke petugas untuk diperbaiki ulang.
          </p>
          <div class="btn-group-wrap">
            <button class="btn btn-success" onclick="App.approveRepairResult('${complaint.id}')">
              ${Icons.check} Terima Hasil Perbaikan (Selesai)
            </button>
            <button class="btn btn-danger" onclick="App.rejectRepairResult('${complaint.id}')">
              ${Icons.x} Tolak Hasil (Minta Revisi Petugas)
            </button>
          </div>
        </div>
      ` : ''}
    </div>
  ` : '';

  const reporterRatingPrompt = complaint.status === 'done' && !complaint.rating && complaint.userId === user.id ? `
    <div class="info-banner info-banner-warning" style="display:flex; align-items:center; justify-content:space-between; gap:12px">
      <div>
        <p style="font-size:0.84rem; font-weight:700; color:var(--warning); margin-bottom:2px">⭐ Beri Penilaian Penanganan</p>
        <p style="font-size:0.78rem; color:var(--text-secondary)">Laporan Anda telah divalidasi selesai. Bantu kami meningkatkan layanan dengan memberi rating.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="App.openRating('${complaint.id}')">Beri Rating</button>
    </div>
  ` : '';

  const sourceTag = complaint.source === 'chatbot'
    ? '<span class="card-tag-source">💬 Dibuat via chat SIFA</span>'
    : '';

  const rejectHtml = complaint.status === 'rejected' && complaint.alasanTolak ? `
    <div class="info-banner info-banner-danger">
      <p style="font-size:0.78rem; font-weight:700; color:var(--danger); margin-bottom:4px">Alasan Penolakan Admin</p>
      <p style="font-size:0.84rem; color:var(--text-secondary); line-height:1.5">${complaint.alasanTolak}</p>
    </div>` : '';

  const ratingHtml = complaint.rating ? `
    <div class="info-banner info-banner-warning">
      <p style="font-size:0.78rem; font-weight:700; color:var(--warning); margin-bottom:4px">Penilaian Pelapor: ${'★'.repeat(complaint.rating.stars)}${'☆'.repeat(5 - complaint.rating.stars)}</p>
      ${complaint.rating.comment ? `<p style="font-size:0.84rem; color:var(--text-secondary)">${complaint.rating.comment}</p>` : ''}
    </div>` : '';

  const transcriptHtml = (isAdmin || isPetugas) && complaint.chatTranscript && complaint.chatTranscript.length ? `
    <details class="queue-chat" style="margin-bottom:18px">
      <summary>💬 Lihat percakapan chat pelapor (${complaint.chatTranscript.length} pesan)</summary>
      <div style="margin-top:10px; display:flex; flex-direction:column; gap:8px; max-height:200px; overflow-y:auto">
        ${complaint.chatTranscript.map(m => `
          <div style="font-size:0.8rem; ${m.role === 'user' ? 'text-align:right' : ''}">
            <span style="display:inline-block; max-width:85%; padding:7px 11px; border-radius:10px; text-align:left; white-space:pre-wrap; background:${m.role === 'user' ? 'var(--bubble-user)' : 'var(--bg-elevated)'}; color:var(--text-primary)">${escapeHtml(m.text)}</span>
            <div style="font-size:0.65rem; color:var(--text-muted); margin-top:2px">${m.role === 'user' ? 'Pelapor' : 'SIFA'} · ${m.time || ''}</div>
          </div>`).join('')}
      </div>
    </details>` : '';

  return `
    <div class="modal-header">
      <div>
        <p style="font-size:0.72rem; color:var(--text-muted); margin-bottom:2px">${complaint.id}</p>
        <h2 class="modal-title">${complaint.title}</h2>
      </div>
      <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
    </div>
    <div class="modal-body">
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:18px; align-items:center">
        ${StatusBadge(complaint.status)}
        ${PriorityBadge(complaint.prioritas)}
        <span class="card-tag-category">${getKategoriName(complaint.kategori)}</span>
        ${sourceTag}
      </div>

      ${historyBannerHtml}
      ${revisiBannerHtml}

      <div class="detail-grid">
        <div class="detail-item">
          <label>Lokasi</label>
          <p>${escapeHtml(getGedungName(complaint.gedung))}</p>
        </div>
        <div class="detail-item">
          <label>Ruangan</label>
          <p>${escapeHtml(complaint.ruangan)}</p>
        </div>
        <div class="detail-item">
          <label>Pelapor</label>
          <p>${escapeHtml(complaint.userName)} (${getRoleLabel(complaint.userRole || 'mahasiswa')})</p>
        </div>
        <div class="detail-item">
          <label>Petugas Ditugaskan</label>
          <p>${escapeHtml(complaint.petugasName || 'Belum ditugaskan')}</p>
        </div>
        <div class="detail-item">
          <label>Tanggal Lapor</label>
          <p>${formatDate(complaint.tanggal)}</p>
        </div>
        <div class="detail-item">
          <label>${complaint.status === 'done' ? 'Tanggal Selesai' : 'Estimasi Selesai'}</label>
          <p>${complaint.selesaiAt ? formatDate(complaint.selesaiAt) : complaint.estimasiSelesai ? formatDate(complaint.estimasiSelesai) : '-'}</p>
        </div>
      </div>

      <div style="margin-bottom:18px">
        <p class="form-label" style="margin-bottom:6px">Deskripsi Kerusakan</p>
        <div class="detail-desc-box">${complaint.deskripsi}</div>
      </div>

      ${rejectHtml}
      ${transcriptHtml}
      ${fotoHtml}
      ${fotoValidasiHtml}
      ${catatanPetugasHtml}
      ${petugasWorkspaceSection}
      ${reporterRatingPrompt}
      ${ratingHtml}

      <div class="detail-split-grid">
        <div>
          <p class="form-label" style="margin-bottom:10px">Alur Progress Status</p>
          <div class="timeline">${timelineHtml}</div>
        </div>
        <div>
          <p class="form-label" style="margin-bottom:10px">Log Aktivitas &amp; Komentar</p>
          <div class="comment-list-box">
            ${commentsHtml}
          </div>
          <div style="display:flex; gap:8px">
            <input type="text" id="new-comment-input" class="form-input" placeholder="Tambah komentar..." style="flex:1" onkeydown="if(event.key==='Enter') App.addComment('${complaint.id}')" />
            <button class="btn btn-primary btn-sm" onclick="App.addComment('${complaint.id}')">Kirim</button>
          </div>
        </div>
      </div>

      ${adminActions}
    </div>
  `;
}

// ---- Rating Modal ----
function RatingModal(complaintId) {
  return `
    <div class="modal-header">
      <h2 class="modal-title">⭐ Nilai Layanan Perbaikan</h2>
      <button class="modal-close" onclick="Modal.close()">${Icons.x}</button>
    </div>
    <div class="modal-body" style="text-align:center">
      <p style="color:var(--text-secondary); font-size:0.88rem; margin-bottom:20px">Bagaimana penilaian Anda terhadap hasil penanganan laporan ini?</p>
      <div style="display:flex; justify-content:center; gap:8px; margin-bottom:20px" id="star-container">
        ${[1, 2, 3, 4, 5].map(i => `
          <button onclick="App.selectRating(${i})" id="star-${i}" class="rating-star-btn">★</button>
        `).join('')}
      </div>
      <div class="form-group">
        <textarea class="form-textarea" id="rating-comment" placeholder="Tulis masukan atau komentar (opsional)..." rows="3"></textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" onclick="Modal.close()">Lewati</button>
      <button class="btn btn-primary" onclick="App.submitRating('${complaintId}')">Kirim Penilaian</button>
    </div>
  `;
}

