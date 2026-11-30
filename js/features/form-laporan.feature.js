// ================================================================
// SIPKFU - Fitur Formulir Pengaduan (Mahasiswa, Dosen, Staf)
// State form disimpan di memori supaya isian tidak hilang saat
// pindah menu; field diperbarui lewat DOM langsung (tanpa re-render)
// supaya kursor tidak loncat saat mengetik.
// ================================================================

const FormLaporanFeature = (() => {
  const TITLE_MIN = 5, TITLE_MAX = 80;
  const DESC_MIN = 15, DESC_MAX = 500;
  const ROOM_MAX = 30;
  const FIELDS = ['gedung', 'ruangan', 'judul', 'kategori', 'prioritas', 'deskripsi'];

  const blank = () => ({
    gedung: '', ruangan: '', kategori: '', prioritas: 'medium',
    judul: '', deskripsi: '',
    foto: [], thumbs: [],
    errors: {}, submitting: false, done: null,
  });

  let state = blank();
  let ownerId = null;

  const $ = (id) => document.getElementById(id);

  function getState() {
    const u = Auth.getUser();
    if (u && ownerId !== u.id) { state = blank(); ownerId = u.id; }
    return state;
  }

  // ---------- util tampilan ----------
  function paintFieldError(field, msg) {
    const wrap = $('fl-field-' + field);
    const el = $('fl-err-' + field);
    if (el) el.textContent = msg || '';
    if (wrap) wrap.classList.toggle('has-error', !!msg);
  }

  function paintErrors(errors) {
    FIELDS.forEach(f => paintFieldError(f, errors[f]));
  }

  function paintPhotos() {
    const s = getState();
    const full = s.foto.length >= PHOTO_MAX_COUNT;
    const grid = $('fl-photo-grid');
    if (grid) grid.innerHTML = renderFormLaporanFotoGrid(s);
    const zone = $('fl-photo-zone');
    if (zone) zone.classList.toggle('fl-zone-full', full);
    const input = $('fl-photo-input');
    if (input) input.disabled = full;
    const text = $('fl-photo-text');
    if (text) text.textContent = full ? 'Batas foto tercapai' : 'Ketuk untuk pilih foto atau ambil dari kamera';
  }

  function paintSubmit() {
    const btn = $('fl-submit');
    if (!btn) return;
    const s = getState();
    btn.disabled = s.submitting;
    btn.innerHTML = s.submitting ? 'Mengirim...' : `${Icons.send} Kirim Laporan`;
  }

  // ---------- input ----------
  function set(field, value) {
    const s = getState();
    s[field] = value;
    if (field === 'prioritas') {
      document.querySelectorAll('.fl-chip').forEach(el => {
        const radio = el.querySelector('input');
        el.classList.toggle('active', !!radio && radio.value === value);
      });
    }
    if (field === 'deskripsi') {
      const c = $('fl-desc-count');
      if (c) c.textContent = `${value.length}/${DESC_MAX}`;
    }
    if (s.errors[field]) { delete s.errors[field]; paintFieldError(field, ''); }
  }

  function setGedung(value) {
    const s = getState();
    const changed = s.gedung !== value;
    s.gedung = value;
    if (s.errors.gedung) { delete s.errors.gedung; paintFieldError('gedung', ''); }

    const rooms = RUANGAN_MAP[value] || [];
    const list = $('fl-ruangan-list');
    if (list) list.innerHTML = rooms.map(r => `<option value="${escapeHtml(r)}"></option>`).join('');
    const input = $('fl-ruangan');
    if (input) {
      input.placeholder = rooms.length ? 'Contoh: ' + rooms[0] : 'Pilih gedung dulu, lalu ketik ruangan';
      if (changed) { input.value = ''; s.ruangan = ''; }
    }
  }

  async function addFiles(files) {
    const s = getState();
    if (!files.length) return;
    const room = PHOTO_MAX_COUNT - s.foto.length;
    if (room <= 0) { Toast.show(`Maksimal ${PHOTO_MAX_COUNT} foto per laporan.`, 'warning'); return; }
    if (files.length > room) Toast.show(`Hanya ${room} foto yang diterima (maks. ${PHOTO_MAX_COUNT}).`, 'warning');

    for (const f of files.slice(0, room)) {
      try {
        const p = await processPhotoFile(f);
        s.foto.push(p.full);
        s.thumbs.push(p.thumb);
      } catch (e) {
        Toast.show(e.message || 'Foto gagal diproses.', 'error');
      }
    }
    paintPhotos();
  }

  function addPhotos(ev) {
    const input = ev.target;
    const files = Array.from(input.files || []);
    input.value = '';
    return addFiles(files);
  }

  function removePhoto(i) {
    const s = getState();
    s.foto.splice(i, 1);
    s.thumbs.splice(i, 1);
    paintPhotos();
  }

  // ---------- validasi & kirim ----------
  function validate(s) {
    const e = {};
    if (!GEDUNG_LIST.some(g => g.id === s.gedung)) e.gedung = 'Pilih gedung terlebih dahulu.';

    const room = s.ruangan.trim();
    if (!room) e.ruangan = 'Isi ruangan (pilih dari daftar atau ketik manual).';
    else if (room.length > ROOM_MAX) e.ruangan = `Maksimal ${ROOM_MAX} karakter.`;

    const judul = s.judul.trim();
    if (judul.length < TITLE_MIN) e.judul = `Judul minimal ${TITLE_MIN} karakter.`;
    else if (judul.length > TITLE_MAX) e.judul = `Judul maksimal ${TITLE_MAX} karakter.`;

    if (!KATEGORI_LIST.some(k => k.id === s.kategori)) e.kategori = 'Pilih kategori kerusakan.';
    if (!PRIORITAS_LIST.some(p => p.id === s.prioritas)) e.prioritas = 'Pilih tingkat prioritas.';

    const desc = s.deskripsi.trim();
    if (desc.length < DESC_MIN) e.deskripsi = `Deskripsi minimal ${DESC_MIN} karakter (sekarang ${desc.length}).`;
    else if (desc.length > DESC_MAX) e.deskripsi = `Deskripsi maksimal ${DESC_MAX} karakter.`;
    return e;
  }

  function submit() {
    const s = getState();
    if (s.submitting || s.done) return;

    s.errors = validate(s);
    paintErrors(s.errors);
    const first = FIELDS.find(f => s.errors[f]);
    if (first) {
      Toast.show('Lengkapi data yang masih kurang ya.', 'error');
      const wrap = $('fl-field-' + first);
      if (wrap) {
        wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const ctl = wrap.querySelector('input, select, textarea');
        if (ctl) ctl.focus({ preventScroll: true });
      }
      return;
    }

    s.submitting = true;
    paintSubmit();

    const u = Auth.getUser();
    const today = new Date().toISOString().split('T')[0];
    const judul = s.judul.trim();
    const deskripsi = s.deskripsi.trim();
    const ruangan = s.ruangan.trim();

    // Judul/deskripsi/ruangan disimpan sudah di-escape (sama seperti laporan dari chat)
    const c = {
      id: generateId('RPT'),
      title: escapeHtml(judul),
      deskripsi: escapeHtml(deskripsi),
      gedung: s.gedung,
      ruangan: escapeHtml(ruangan),
      kategori: s.kategori,
      prioritas: s.prioritas,
      status: 'pending',
      userId: u.id, userName: u.name, userRole: u.role,
      petugasId: null, petugasName: null,
      tanggal: today, updatedAt: today, createdAt: new Date().toISOString(),
      foto: [...s.foto],
      fotoValidasi: [],
      komentar: [],
      estimasiSelesai: null,
      aiSuggestion: aiGenerateSuggestion(s.kategori, deskripsi),
      ai_auto_category: false,
      source: 'form',
    };

    MOCK_COMPLAINTS.push(c);
    try {
      MOCK_USERS.filter(x => x.role === 'admin').forEach(a => {
        pushNotif(a.id, `Laporan baru ${c.id}: "${c.title}" dari ${escapeHtml(u.name)} menunggu validasi`, 'new_report', c.id, 'new');
      });
      Store.save();
    } catch (err) {
      console.error(err);
      MOCK_COMPLAINTS.pop();
      s.submitting = false;
      paintSubmit();
      Toast.show('Laporan gagal disimpan (penyimpanan browser penuh). Coba kurangi foto.', 'error');
      return;
    }

    const prioritasName = (PRIORITAS_LIST.find(p => p.id === s.prioritas) || {}).name || s.prioritas;
    s.done = {
      id: c.id,
      judul,
      lokasi: `${getGedungName(s.gedung)}, ${ruangan}`,
      kategori: (KATEGORI_LIST.find(k => k.id === s.kategori) || {}).name || s.kategori,
      prioritas: prioritasName,
      jumlahFoto: s.foto.length,
    };
    s.submitting = false;
    Toast.show(`Laporan ${c.id} masuk antrian validasi admin`, 'success');
    App.render();
  }

  function isDirty(s) {
    return !!(s.gedung || s.ruangan.trim() || s.judul.trim() || s.kategori || s.deskripsi.trim() || s.foto.length || s.prioritas !== 'medium');
  }

  function reset() {
    const s = getState();
    if (isDirty(s) && !confirm('Kosongkan semua isian formulir?')) return;
    state = blank();
    App.render();
  }

  function startNew() {
    state = blank();
    App.render();
  }

  // Dipanggil saat pindah menu: layar sukses tidak ditampilkan lagi di kunjungan berikutnya
  function leave() {
    if (state.done) state = blank();
  }

  return { getState, set, setGedung, addPhotos, removePhoto, submit, reset, startNew, leave };
})();
