// ================================================================
// SIPKFU - Halaman Formulir Pengaduan (Mahasiswa, Dosen, Staf)
// Alternatif selain Chat SIFA: isi data kerusakan lewat form biasa.
// Logika (validasi, foto, kirim) ada di js/features/form-laporan.feature.js
// ================================================================

const FL_PRIORITAS_HINT = {
  low: 'Tidak mengganggu kegiatan',
  medium: 'Mengganggu sebagian',
  high: 'Mengganggu kegiatan',
  critical: 'Berbahaya / darurat',
};

function renderFormLaporanFotoGrid(s) {
  return s.thumbs.map((src, i) => `
    <div class="photo-preview-item">
      <img src="${src}" alt="Foto bukti ${i + 1}" />
      <button type="button" class="photo-preview-remove" title="Hapus foto" onclick="App.formLaporanRemovePhoto(${i})">✕</button>
    </div>
  `).join('');
}

function renderFormLaporanPage() {
  const s = FormLaporanFeature.getState();
  if (s.done) return renderFormLaporanSukses(s.done);

  const rooms = RUANGAN_MAP[s.gedung] || [];
  const full = s.foto.length >= PHOTO_MAX_COUNT;
  const err = (f) => escapeHtml(s.errors[f] || '');
  const cls = (f) => (s.errors[f] ? 'has-error' : '');

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Formulir Pengaduan 📝</h2>
        <p>Isi data kerusakan fasilitas kampus. Laporan masuk ke antrian validasi admin.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.openCreateReport()">
          ${Icons.chat} Lapor via Chat SIFA
        </button>
      </div>
    </div>

    <div class="fl-layout">
      <div class="card fl-card">
        <div class="fl-section">
          <h3 class="fl-section-title">1 · Lokasi kerusakan</h3>
          <div class="grid-2">
            <div class="form-group fl-field ${cls('gedung')}" id="fl-field-gedung">
              <label class="form-label" for="fl-gedung">Gedung *</label>
              <select class="form-select" id="fl-gedung" onchange="App.formLaporanSetGedung(this.value)">
                <option value="">Pilih gedung...</option>
                ${GEDUNG_LIST.map(g => `<option value="${escapeHtml(g.id)}" ${s.gedung === g.id ? 'selected' : ''}>${escapeHtml(g.name)}</option>`).join('')}
              </select>
              <p class="fl-error" id="fl-err-gedung">${err('gedung')}</p>
            </div>
            <div class="form-group fl-field ${cls('ruangan')}" id="fl-field-ruangan">
              <label class="form-label" for="fl-ruangan">Ruangan *</label>
              <input class="form-input" id="fl-ruangan" type="text" list="fl-ruangan-list" maxlength="30" autocomplete="off"
                placeholder="${rooms.length ? 'Contoh: ' + escapeHtml(rooms[0]) : 'Pilih gedung dulu, lalu ketik ruangan'}"
                value="${escapeHtml(s.ruangan)}"
                oninput="App.formLaporanSet('ruangan', this.value)" />
              <datalist id="fl-ruangan-list">
                ${rooms.map(r => `<option value="${escapeHtml(r)}"></option>`).join('')}
              </datalist>
              <p class="fl-hint">Pilih dari daftar atau ketik manual.</p>
              <p class="fl-error" id="fl-err-ruangan">${err('ruangan')}</p>
            </div>
          </div>
        </div>

        <div class="fl-section">
          <h3 class="fl-section-title">2 · Detail kerusakan</h3>
          <div class="form-group fl-field ${cls('judul')}" id="fl-field-judul">
            <label class="form-label" for="fl-judul">Judul laporan *</label>
            <input class="form-input" id="fl-judul" type="text" maxlength="80" autocomplete="off"
              placeholder="Contoh: Lampu kelas F 102 mati"
              value="${escapeHtml(s.judul)}"
              oninput="App.formLaporanSet('judul', this.value)" />
            <p class="fl-error" id="fl-err-judul">${err('judul')}</p>
          </div>

          <div class="form-group fl-field ${cls('kategori')}" id="fl-field-kategori">
            <label class="form-label" for="fl-kategori">Kategori *</label>
            <select class="form-select" id="fl-kategori" onchange="App.formLaporanSet('kategori', this.value)">
              <option value="">Pilih kategori kerusakan...</option>
              ${KATEGORI_LIST.map(k => `<option value="${escapeHtml(k.id)}" ${s.kategori === k.id ? 'selected' : ''}>${k.icon} ${escapeHtml(k.name)}</option>`).join('')}
            </select>
            <p class="fl-error" id="fl-err-kategori">${err('kategori')}</p>
          </div>

          <div class="form-group fl-field ${cls('prioritas')}" id="fl-field-prioritas">
            <label class="form-label">Tingkat prioritas *</label>
            <div class="fl-chips" role="radiogroup" aria-label="Tingkat prioritas">
              ${PRIORITAS_LIST.map(p => `
                <label class="fl-chip fl-chip-${p.id} ${s.prioritas === p.id ? 'active' : ''}">
                  <input type="radio" name="fl-prioritas" value="${p.id}" ${s.prioritas === p.id ? 'checked' : ''}
                    onchange="App.formLaporanSet('prioritas', this.value)" />
                  <span class="fl-chip-name">${escapeHtml(p.name)}</span>
                  <span class="fl-chip-hint">${FL_PRIORITAS_HINT[p.id] || ''}</span>
                </label>
              `).join('')}
            </div>
            <p class="fl-error" id="fl-err-prioritas">${err('prioritas')}</p>
          </div>

          <div class="form-group fl-field ${cls('deskripsi')}" id="fl-field-deskripsi">
            <label class="form-label" for="fl-deskripsi">Deskripsi kerusakan *</label>
            <textarea class="form-textarea" id="fl-deskripsi" rows="5" maxlength="500"
              placeholder="Jelaskan kerusakannya: apa yang rusak, sejak kapan, dan dampaknya."
              oninput="App.formLaporanSet('deskripsi', this.value)">${escapeHtml(s.deskripsi)}</textarea>
            <div class="fl-meta">
              <p class="fl-error" id="fl-err-deskripsi">${err('deskripsi')}</p>
              <span class="fl-counter" id="fl-desc-count">${s.deskripsi.length}/500</span>
            </div>
          </div>
        </div>

        <div class="fl-section">
          <h3 class="fl-section-title">3 · Foto bukti <span class="fl-optional">(opsional)</span></h3>
          <div class="fl-field" id="fl-field-foto">
            <div class="photo-upload-zone ${full ? 'fl-zone-full' : ''}" id="fl-photo-zone">
              <input type="file" id="fl-photo-input" accept="image/*" multiple ${full ? 'disabled' : ''}
                onchange="App.formLaporanAddPhotos(event)" />
              <div class="photo-upload-icon">${Icons.upload}</div>
              <div class="photo-upload-text" id="fl-photo-text">${full ? 'Batas foto tercapai' : 'Ketuk untuk pilih foto atau ambil dari kamera'}</div>
              <div class="photo-upload-hint">Maks. ${PHOTO_MAX_COUNT} foto · ${PHOTO_MAX_SIZE_MB} MB per foto · JPG / PNG</div>
            </div>
            <div class="photo-preview-grid fl-photo-grid" id="fl-photo-grid">${renderFormLaporanFotoGrid(s)}</div>
          </div>
        </div>

        <div class="fl-actions">
          <button type="button" class="btn btn-secondary" onclick="App.formLaporanReset()">Kosongkan</button>
          <button type="button" class="btn btn-primary" id="fl-submit" onclick="App.formLaporanSubmit()">
            ${Icons.send} Kirim Laporan
          </button>
        </div>
      </div>

      <aside class="fl-side">
        <div class="card fl-side-card">
          <h3 class="fl-side-title">Tips supaya cepat ditangani</h3>
          <ul class="fl-tips">
            <li>Sebutkan <b>gedung dan ruangan</b> yang tepat.</li>
            <li>Tulis <b>sejak kapan</b> rusak dan apa dampaknya.</li>
            <li>Lampirkan <b>foto</b> kondisi kerusakan.</li>
            <li>Pilih prioritas sesuai kondisi, <b>Kritis</b> hanya untuk yang berbahaya.</li>
          </ul>
        </div>
        <div class="card fl-side-card">
          <h3 class="fl-side-title">Setelah laporan dikirim</h3>
          <ol class="fl-steps">
            <li><b>Validasi admin</b><span>Admin memeriksa laporanmu.</span></li>
            <li><b>Penugasan petugas</b><span>Petugas teknik ditunjuk.</span></li>
            <li><b>Pengerjaan</b><span>Perbaikan dilakukan di lokasi.</span></li>
            <li><b>Selesai</b><span>Kamu dapat foto bukti perbaikan.</span></li>
          </ol>
        </div>
      </aside>
    </div>
  `;
}

function renderFormLaporanSukses(d) {
  return `
    <div class="card fl-success">
      <div class="fl-success-icon">${Icons.check}</div>
      <h2>Laporan terkirim!</h2>
      <p class="fl-success-sub">Laporanmu masuk <b>antrian validasi admin</b>. Kamu akan mendapat kabar di menu Notifikasi.</p>
      <div class="fl-ticket">${escapeHtml(d.id)}</div>
      <dl class="fl-summary">
        <div><dt>Judul</dt><dd>${escapeHtml(d.judul)}</dd></div>
        <div><dt>Lokasi</dt><dd>${escapeHtml(d.lokasi)}</dd></div>
        <div><dt>Kategori</dt><dd>${escapeHtml(d.kategori)}</dd></div>
        <div><dt>Prioritas</dt><dd>${escapeHtml(d.prioritas)}</dd></div>
        <div><dt>Foto</dt><dd>${d.jumlahFoto} foto</dd></div>
      </dl>
      <div class="fl-actions fl-actions-center">
        <button class="btn btn-secondary" onclick="App.formLaporanNew()">Buat laporan lagi</button>
        <button class="btn btn-primary" onclick="App.navigate('laporan')">Lihat laporan berjalan</button>
      </div>
    </div>
  `;
}
