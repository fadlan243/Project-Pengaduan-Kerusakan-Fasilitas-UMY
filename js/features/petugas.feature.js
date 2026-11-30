// ================================================================
// SIPKFU - Fitur Khusus Role: PETUGAS TEKNIK
// File: js/features/petugas.feature.js
// ================================================================

const PetugasFeature = (() => {
  // Unggah foto bukti perbaikan oleh Petugas
  async function handleValidasiUpload(event, complaintId) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;
    if (!complaint.fotoValidasi) complaint.fotoValidasi = [];

    const remaining = PHOTO_MAX_COUNT - complaint.fotoValidasi.length;
    if (remaining <= 0) {
      Toast.show(`Maks. ${PHOTO_MAX_COUNT} foto bukti perbaikan per laporan!`, 'warning');
      event.target.value = '';
      return;
    }

    const catatanEl = document.getElementById('catatan-selesai-petugas');
    if (catatanEl) complaint.catatanPetugas = catatanEl.value.trim();

    let added = 0;
    for (const file of files.slice(0, remaining)) {
      try {
        const p = await processPhotoFile(file);
        complaint.fotoValidasi.push(p.full);
        added++;
      } catch (e) {
        Toast.show(e.message, 'error');
      }
    }
    event.target.value = '';
    if (!added) return;

    complaint.updatedAt = new Date().toISOString().split('T')[0];
    Store.save();
    Toast.show(`${added} foto bukti perbaikan berhasil diunggah!`, 'success');
    PelaporFeature.viewComplaint(complaintId);
  }

  // Hapus foto bukti perbaikan sebelum dikirim
  function removeValidasiPhoto(complaintId, idx) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint || !complaint.fotoValidasi) return;
    const catatanEl = document.getElementById('catatan-selesai-petugas');
    if (catatanEl) complaint.catatanPetugas = catatanEl.value.trim();
    complaint.fotoValidasi.splice(idx, 1);
    Store.save();
    PelaporFeature.viewComplaint(complaintId);
  }

  // Selesaikan pekerjaan & kirim ke Admin untuk divalidasi (Wajib ada foto bukti)
  function submitWorkForValidation(complaintId) {
    const complaint = MOCK_COMPLAINTS.find(c => c.id === complaintId);
    if (!complaint) return;

    if (!complaint.fotoValidasi || complaint.fotoValidasi.length === 0) {
      Toast.show('Wajib mengunggah minimal 1 foto bukti perbaikan sebelum menyelesaikan pekerjaan!', 'error', 4000);
      return;
    }

    const user = Auth.getUser();
    const catatan = (document.getElementById('catatan-selesai-petugas')?.value || '').trim();
    if (catatan) complaint.catatanPetugas = catatan;
    delete complaint.alasanRevisi;

    complaint.status = 'waiting_admin';
    complaint.updatedAt = new Date().toISOString().split('T')[0];

    complaint.komentar.push({
      user: user ? user.name : (complaint.petugasName || 'Petugas'),
      role: 'petugas',
      pesan: `Pekerjaan selesai dan bukti foto perbaikan telah diunggah${catatan ? ` (${catatan})` : ''}. Menunggu validasi hasil oleh Admin.`,
      waktu: new Date().toLocaleString('id-ID'),
    });

    // Notifikasi ke semua Admin
    MOCK_USERS.filter(u => u.role === 'admin').forEach(admin => {
      pushNotif(
        admin.id,
        `Validasi Hasil Diperlukan: Petugas ${complaint.petugasName || user.name} telah menyelesaikan ${complaint.id} "${complaint.title}" dan mengunggah bukti foto perbaikan.`,
        'admin_alert',
        complaint.id,
        'waiting_admin'
      );
    });

    // Notifikasi progres ke Pelapor
    pushNotif(
      complaint.userId,
      `Petugas ${complaint.petugasName || user.name} telah menyelesaikan perbaikan laporan ${complaint.id} "${complaint.title}" dan sedang menunggu validasi akhir oleh Admin.`,
      'status_update',
      complaint.id,
      'waiting_admin'
    );

    Store.save();
    Modal.close();
    Toast.show('Hasil perbaikan & foto bukti berhasil dikirim ke Admin untuk divalidasi!', 'success');
    App.render();
  }

  return {
    handleValidasiUpload,
    removeValidasiPhoto,
    submitWorkForValidation,
  };
})();

