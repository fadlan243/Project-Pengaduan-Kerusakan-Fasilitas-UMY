// ================================================================
// SIPKFU - Badges & Complaint Card Components
// File: js/ui/cards.js
// ================================================================

// ---- Status Badge ----
function StatusBadge(status) {
  const { name, cls } = getStatusBadge(status);
  return `<span class="badge ${cls}">${name}</span>`;
}

// ---- Priority Badge ----
function PriorityBadge(prioritas) {
  const { name, cls } = getPrioritasBadge(prioritas);
  return `<span class="priority-badge ${cls}">${name}</span>`;
}

// ---- Complaint Card (Digunakan di daftar laporan Mahasiswa, Dosen, Staf, Petugas, Admin) ----
function ComplaintCard(complaint, showActions = true, viewerRole = 'mahasiswa') {
  const user = Auth.getUser();
  const statusColor = getStatusColor(complaint.status);
  const gedungName = getGedungName(complaint.gedung);
  const kategoriName = getKategoriName(complaint.kategori);
  const isHist = isHistoryComplaint(complaint);
  const remainingDays = isHist ? getRemainingHistoryDays(complaint) : null;

  const revisiBadge = complaint.status === 'process' && complaint.alasanRevisi ? `
    <span class="card-tag-alert">⚠ Perlu Revisi Bukti</span>
  ` : '';

  const retentionBadge = isHist ? `
    <span class="card-tag-retention" title="Otomatis dihapus setelah 1 bulan (30 hari) di Riwayat">
      ⏳ Hapus otomatis dlm ${remainingDays} hari
    </span>
  ` : '';

  const actionButtons = (viewerRole === 'admin' || viewerRole === 'petugas') ? `
    <button class="btn btn-secondary btn-sm" onclick="App.viewComplaint('${complaint.id}')">
      ${Icons.eye} Detail
    </button>
    ${viewerRole === 'admin' && complaint.status === 'pending' ? `
      <button class="btn btn-success btn-sm" onclick="App.openAcceptAndAssignModal('${complaint.id}')">
        ${Icons.check} Terima &amp; Pilih Petugas
      </button>
      <button class="btn btn-danger btn-sm" onclick="App.rejectComplaint('${complaint.id}')">
        ${Icons.x} Tolak
      </button>
    ` : ''}
    ${viewerRole === 'admin' && complaint.status === 'waiting_admin' ? `
      <button class="btn btn-primary btn-sm" onclick="App.viewComplaint('${complaint.id}')">
        ${Icons.check} Validasi Hasil
      </button>
    ` : ''}
    ${viewerRole === 'petugas' && complaint.status === 'process' && complaint.petugasId === user.id ? `
      <button class="btn btn-primary btn-sm" onclick="App.viewComplaint('${complaint.id}')">
        ${Icons.upload} Unggah Bukti &amp; Selesai
      </button>
    ` : ''}
  ` : `
    <button class="btn btn-secondary btn-sm" onclick="App.viewComplaint('${complaint.id}')">
      ${Icons.eye} Detail
    </button>
    ${complaint.status === 'done' && !complaint.rating && complaint.userId === user.id ? `
      <button class="btn btn-primary btn-sm" onclick="App.openRating('${complaint.id}')">
        ⭐ Beri Nilai
      </button>
    ` : ''}
  `;

  return `
    <div class="complaint-card" style="--status-color: ${statusColor}" onclick="App.viewComplaint('${complaint.id}')">
      <div class="complaint-card-header">
        <div>
          <div class="complaint-card-id">
            ${complaint.id}
            ${complaint.rating ? `<span style="color:var(--warning); margin-left:6px">${'★'.repeat(complaint.rating.stars)}</span>` : ''}
            ${revisiBadge}
          </div>
          <div class="complaint-card-title">${complaint.title}</div>
        </div>
        <div class="complaint-card-badges">
          ${StatusBadge(complaint.status)}
          ${PriorityBadge(complaint.prioritas)}
        </div>
      </div>
      <div class="complaint-card-meta">
        <span>${Icons.location} ${escapeHtml(gedungName)}, ${escapeHtml(complaint.ruangan)}</span>
        <span>${Icons.calendar} ${formatDate(complaint.tanggal)}</span>
        <span class="card-tag-category">${kategoriName}</span>
        ${retentionBadge}
      </div>
      <div class="complaint-card-desc">${complaint.deskripsi}</div>
      <div class="complaint-card-footer" onclick="event.stopPropagation()">
        <span class="complaint-card-assignee">
          ${complaint.petugasName ? `${Icons.wrench} Petugas: <b>${escapeHtml(complaint.petugasName)}</b>` : 'Menunggu validasi &amp; penugasan Admin'}
        </span>
        ${showActions ? `<div class="actions">${actionButtons}</div>` : ''}
      </div>
    </div>
  `;
}

