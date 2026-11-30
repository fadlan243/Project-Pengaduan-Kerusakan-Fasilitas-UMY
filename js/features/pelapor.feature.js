// ================================================================
// SIPKFU - Fitur Pelapor (Mahasiswa, Dosen, Staf) & Interaksi Laporan
// File: js/features/pelapor.feature.js
// ================================================================

const PelaporFeature = (() => {
  let selectedRating = 0;

  function openCreateReport() {
    App.navigate('chat');
  }

  function viewComplaint(id) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === id);
    if (!complaint) {
      Toast.show('Laporan tidak ditemukan atau telah dihapus otomatis dari riwayat.', 'warning');
      return;
    }
    Modal.open(ComplaintDetailModal(complaint), { size: 'lg' });
  }

  function addComment(complaintId) {
    const input = document.getElementById('new-comment-input');
    if (!input || !input.value.trim()) {
      Toast.show('Komentar tidak boleh kosong!', 'warning');
      return;
    }

    const user = Auth.getUser();
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;

    complaint.komentar.push({
      user: user.name,
      role: user.role,
      pesan: input.value.trim(),
      waktu: new Date().toLocaleString('id-ID'),
    });
    complaint.updatedAt = new Date().toISOString().split('T')[0];
    Store.save();

    Toast.show('Komentar berhasil ditambahkan', 'success');
    viewComplaint(complaintId);
  }

  // Filter daftar laporan berjalan maupun riwayat
  function filterComplaints(mode = null) {
    const search    = (document.getElementById('filter-search')?.value || '').toLowerCase();
    const status    = document.getElementById('filter-status')?.value || '';
    const prioritas = document.getElementById('filter-prioritas')?.value || '';
    const gedung    = document.getElementById('filter-gedung')?.value || '';

    const isHistoryView = mode === 'history' || App.getCurrentPage() === 'riwayat';
    const user = Auth.getUser();

    let complaints = MOCK_COMPLAINTS.filter(c => isHistoryView ? isHistoryComplaint(c) : isActiveComplaint(c));

    if (isReporterRole(user.role)) {
      complaints = complaints.filter(c => c.userId === user.id);
    } else if (user.role === 'petugas') {
      complaints = complaints.filter(c => c.petugasId === user.id);
    }

    complaints = complaints.slice().reverse().filter(c => {
      const matchSearch = !search ||
        c.title.toLowerCase().includes(search) ||
        c.id.toLowerCase().includes(search) ||
        c.deskripsi.toLowerCase().includes(search) ||
        (c.ruangan && c.ruangan.toLowerCase().includes(search)) ||
        (c.userName && c.userName.toLowerCase().includes(search)) ||
        (c.petugasName && c.petugasName.toLowerCase().includes(search));
      const matchStatus = !status || c.status === status;
      const matchPrioritas = !prioritas || c.prioritas === prioritas;
      const matchGedung = !gedung || c.gedung === gedung;
      return matchSearch && matchStatus && matchPrioritas && matchGedung;
    });

    const container = document.getElementById('complaints-container');
    const tbody = document.getElementById('complaints-tbody');

    if (container) {
      container.innerHTML = complaints.length === 0 ? `
        <div class="empty-state">
          <div class="empty-icon">${Icons.search}</div>
          <h3>Tidak Ditemukan</h3>
          <p>Tidak ada laporan yang sesuai dengan filter Anda.</p>
        </div>
      ` : complaints.map(c => ComplaintCard(c, true, user.role)).join('');
    }

    if (tbody) {
      tbody.innerHTML = complaints.length === 0 ? `
        <tr>
          <td colspan="10" style="text-align:center; padding:32px; color:var(--text-muted)">Tidak ada laporan yang sesuai dengan pencarian/filter.</td>
        </tr>
      ` : complaints.map(c => `
        <tr>
          <td data-label="ID"><code style="font-size:0.75rem; color:var(--text-muted)">${c.id}</code></td>
          <td data-label="Judul" style="max-width:200px">
            <p style="font-weight:600; font-size:0.84rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">${c.title}</p>
          </td>
          <td data-label="Lokasi" style="font-size:0.8rem; color:var(--text-secondary)">${escapeHtml(c.gedung)} - ${escapeHtml(c.ruangan)}</td>
          <td data-label="Kategori" style="font-size:0.8rem">${getKategoriName(c.kategori)}</td>
          <td data-label="Pelapor" style="font-size:0.8rem; color:var(--text-secondary)">${escapeHtml(c.userName)}</td>
          <td data-label="Petugas" style="font-size:0.8rem; color:var(--text-secondary)">${escapeHtml(c.petugasName || 'Belum dipilih')}</td>
          <td data-label="Status">${StatusBadge(c.status)}</td>
          <td data-label="Prioritas">${PriorityBadge(c.prioritas)}</td>
          <td data-label="Tanggal" style="font-size:0.78rem; color:var(--text-muted)">${formatDate(c.tanggal)}</td>
          <td data-label="Aksi">
            <div class="table-actions">
              <button class="btn-icon" onclick="App.viewComplaint('${c.id}')" title="Detail">${Icons.eye}</button>
              ${user.role === 'admin' && c.status === 'pending' ? `
                <button class="btn-icon" onclick="App.openAcceptAndAssignModal('${c.id}')" title="Terima & Pilih Petugas" style="color:var(--success)">${Icons.check}</button>
              ` : ''}
              ${user.role === 'admin' ? `
                <button class="btn-icon" onclick="App.deleteComplaint('${c.id}')" title="Hapus" style="color:var(--danger)">${Icons.trash}</button>
              ` : ''}
            </div>
          </td>
        </tr>
      `).join('');
    }
  }

  // Penilaian / Rating
  function selectRating(stars) {
    selectedRating = stars;
    for (let i = 1; i <= 5; i++) {
      const star = document.getElementById(`star-${i}`);
      if (star) star.style.color = i <= stars ? '#f59e0b' : 'var(--text-muted)';
    }
  }

  function openRating(id) {
    selectedRating = 0;
    Modal.open(RatingModal(id));
  }

  function submitRating(complaintId) {
    const comment = escapeHtml((document.getElementById('rating-comment')?.value || '').trim());
    if (selectedRating === 0) {
      Toast.show('Pilih rating bintang terlebih dahulu!', 'warning');
      return;
    }
    const c = MOCK_COMPLAINTS.find(x => x.id === complaintId);
    if (c) {
      c.rating = { stars: selectedRating, comment, at: new Date().toISOString() };
      Store.save();
    }
    Toast.show(`Terima kasih! Rating ${selectedRating} bintang berhasil dikirim.`, 'success');
    Modal.close();
    selectedRating = 0;
    if (App.getCurrentPage() === 'chat') Chat.refresh();
    else App.render();
  }

  // Notifikasi
  function markAllRead() {
    const user = Auth.getUser();
    MOCK_NOTIFICATIONS.forEach(n => {
      if (n.userId === user.id) n.read = true;
    });
    Store.save();
    Toast.show('Semua notifikasi ditandai dibaca', 'success');
    const notifPanel = document.getElementById('notif-panel');
    if (notifPanel) notifPanel.innerHTML = renderNotifPanel();
    App.render();
  }

  function readNotif(notifId) {
    const notif = MOCK_NOTIFICATIONS.find(n => n.id === notifId);
    if (!notif) return;
    notif.read = true;
    Store.save();

    const notifPanel = document.getElementById('notif-panel');
    if (notifPanel) notifPanel.classList.add('hidden');

    App.render();
    if (notif.complaintId) {
      setTimeout(() => viewComplaint(notif.complaintId), 80);
    }
  }

  return {
    openCreateReport,
    viewComplaint,
    addComment,
    filterComplaints,
    openRating,
    selectRating,
    submitRating,
    markAllRead,
    readNotif,
  };
})();

