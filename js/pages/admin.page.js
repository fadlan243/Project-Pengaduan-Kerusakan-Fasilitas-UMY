// ================================================================
// SIPKFU - Halaman Khusus Role: ADMIN
// File: js/pages/admin.page.js
// ================================================================

// ---- 1. Dashboard Admin ----
let dashGedungFilter = '';   // filter gedung pada kartu "Laporan Berjalan Terbaru"

function dashFilterGedung(value) {
  dashGedungFilter = value || '';
  App.render();
}

function renderDashboardAdmin() {
  const stats = computeStats();
  const allActive = MOCK_COMPLAINTS.filter(isActiveComplaint);
  const filtered = dashGedungFilter ? allActive.filter(c => c.gedung === dashGedungFilter) : allActive;
  const activeComplaints = filtered.slice().reverse().slice(0, 5);

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Dashboard Admin 📊</h2>
        <p>Monitor validasi laporan masuk, pengerjaan petugas, validasi hasil, dan riwayat 1 bulan</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.resetDemoData()" title="Kembalikan data demo ke awal">
          ${Icons.refresh} Reset Demo
        </button>
        <button class="btn btn-secondary" onclick="App.exportData()">
          ${Icons.export} Export CSV
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card" style="--stat-color:var(--warning); --stat-icon-bg:rgba(245,158,11,0.12); cursor:pointer" onclick="App.navigate('antrian'); setTimeout(() => App.switchAntrianTab('incoming'), 50)">
        <div class="stat-card-top">
          <div class="stat-icon">${Icons.clock}</div>
          ${stats.pending > 0 ? `<span class="stat-change down">⚠ Validasi Awal</span>` : ''}
        </div>
        <div class="stat-value">${stats.pending}</div>
        <div class="stat-label">Laporan Masuk Baru</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--secondary); --stat-icon-bg:rgba(14,165,233,0.12); cursor:pointer" onclick="App.navigate('semua-laporan')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.wrench}</div></div>
        <div class="stat-value">${stats.processOnly}</div>
        <div class="stat-label">Sedang Dikerjakan Petugas</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--accent); --stat-icon-bg:rgba(99,102,241,0.12); cursor:pointer" onclick="App.navigate('antrian'); setTimeout(() => App.switchAntrianTab('result'), 50)">
        <div class="stat-card-top">
          <div class="stat-icon">${Icons.check}</div>
          ${stats.waitingAdmin > 0 ? `<span class="stat-change down">🔍 Cek Bukti</span>` : ''}
        </div>
        <div class="stat-value">${stats.waitingAdmin}</div>
        <div class="stat-label">Menunggu Validasi Hasil</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--success); --stat-icon-bg:rgba(16,185,129,0.12); cursor:pointer" onclick="App.navigate('riwayat')">
        <div class="stat-card-top">
          <div class="stat-icon">${Icons.report}</div>
          <span class="stat-change up">Riwayat 30 Hari</span>
        </div>
        <div class="stat-value">${stats.riwayatLaporan}</div>
        <div class="stat-label">Selesai / Ditolak (Riwayat)</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--danger); --stat-icon-bg:rgba(239,68,68,0.12)">
        <div class="stat-card-top">
          <div class="stat-icon">${Icons.alert}</div>
          ${stats.critical > 0 ? `<span class="stat-change down">⚡ Darurat</span>` : ''}
        </div>
        <div class="stat-value">${stats.critical}</div>
        <div class="stat-label">Laporan Aktif Kritis</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--primary-light); --stat-icon-bg:rgba(147,112,219,0.12)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.star}</div></div>
        <div class="stat-value">${stats.kepuasanRata}</div>
        <div class="stat-label">Rata-rata Kepuasan</div>
      </div>
    </div>

    <div class="dashboard-split-grid" style="margin-bottom:20px">
      <div class="card">
        <div class="card-header">
          <div style="min-width:0; flex:1">
            <p class="card-title">Laporan Berjalan Terbaru</p>
            <p class="card-subtitle">${dashGedungFilter
              ? `Menampilkan ${activeComplaints.length} dari ${filtered.length} laporan aktif di ${escapeHtml(getGedungName(dashGedungFilter))}`
              : 'Laporan aktif yang sedang dalam antrian validasi atau pengerjaan petugas'}</p>
          </div>
          <div class="card-header-tools">
            <select class="form-select dash-filter" id="dash-filter-gedung" aria-label="Filter laporan berdasarkan gedung" onchange="App.dashFilterGedung(this.value)">
              <option value="">Semua Gedung</option>
              ${GEDUNG_LIST.map(g => `<option value="${escapeHtml(g.id)}" ${dashGedungFilter === g.id ? 'selected' : ''}>${escapeHtml(g.name)}</option>`).join('')}
            </select>
            <button class="btn btn-secondary btn-sm" data-page="semua-laporan">Lihat Semua</button>
          </div>
        </div>
        <div class="card-body">
          ${activeComplaints.length === 0
            ? `<p class="text-muted" style="text-align:center; padding:32px">${dashGedungFilter ? 'Tidak ada laporan berjalan di gedung ini' : 'Tidak ada laporan berjalan saat ini'}</p>`
            : `<div class="complaints-grid">${activeComplaints.map(c => ComplaintCard(c, true, 'admin')).join('')}</div>`}
        </div>
      </div>

      <div class="side-widgets-col">
        <div class="card">
          <div class="card-header"><p class="card-title">Distribusi Kategori</p></div>
          <div class="card-body" style="display:flex; align-items:center; gap:16px">
            <div class="donut-chart">
              <canvas id="chart-kategori-dash" role="img" aria-label="Diagram donat distribusi laporan per kategori"></canvas>
              <div class="donut-label">
                <span class="value">${stats.totalLaporan}</span>
                <span class="label">Total</span>
              </div>
            </div>
            <div class="chart-legend">
              ${stats.byKategori.map(k => `
                <div class="legend-item">
                  <div class="legend-dot" style="background:${k.color}"></div>
                  <span class="legend-label">${escapeHtml(k.kategori)}</span>
                  <span class="legend-value">${k.count}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><p class="card-title">Aksi Cepat Admin</p></div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:8px">
            <button class="btn btn-primary btn-full" data-page="antrian">
              ${Icons.check} Antrian Validasi (${stats.pending + stats.waitingAdmin})
            </button>
            <button class="btn btn-secondary btn-full" data-page="semua-laporan">
              ${Icons.report} Laporan Berjalan (${stats.activeLaporan})
            </button>
            <button class="btn btn-secondary btn-full" data-page="riwayat">
              ${Icons.clock} Riwayat 1 Bulan (${stats.riwayatLaporan})
            </button>
            <button class="btn btn-secondary btn-full" data-page="pengguna">
              ${Icons.users} Kelola Pengguna
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <p class="card-title">Laporan per Gedung</p>
          <p class="card-subtitle">Distribusi laporan kerusakan berdasarkan gedung</p>
        </div>
      </div>
      <div class="card-body">
        <div class="chart-box">
          <canvas id="chart-gedung-dash" role="img" aria-label="Diagram batang jumlah laporan per gedung"></canvas>
        </div>
      </div>
    </div>
  `;
}

// ---- 2. Antrian Validasi Admin (Tahap 1: Laporan Masuk & Tahap 2: Hasil Perbaikan Petugas) ----
function renderAntrianAdmin(activeQueueTab = 'incoming') {
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  const incomingQueue = MOCK_COMPLAINTS
    .map((c, i) => ({ c, i }))
    .filter(x => x.c.status === 'pending')
    .sort((a, b) => (order[a.c.prioritas] - order[b.c.prioritas]) || (a.i - b.i))
    .map(x => x.c);

  const resultQueue = MOCK_COMPLAINTS
    .filter(c => c.status === 'waiting_admin')
    .slice()
    .reverse();

  const petugasList = MOCK_USERS.filter(u => u.role === 'petugas');
  const katOpts = (sel) => KATEGORI_LIST.map(k => `<option value="${k.id}" ${k.id === sel ? 'selected' : ''}>${k.icon} ${k.name}</option>`).join('');
  const priOpts = (sel) => PRIORITAS_LIST.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${p.name}</option>`).join('');
  const ptgOpts = () => `<option value="">-- Pilih Petugas Teknik (Wajib) --</option>` + petugasList.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (${escapeHtml(p.divisi || 'Petugas')})</option>`).join('');

  const incomingCard = (c) => `
    <div class="complaint-card queue-card" style="--status-color:${getPrioritasColor(c.prioritas)}">
      <div class="complaint-card-header">
        <div>
          <div class="complaint-card-id">${c.id} ${c.source === 'chatbot' ? '<span class="queue-tag">💬 via chat</span>' : ''}</div>
          <div class="complaint-card-title">${c.title}</div>
        </div>
        ${PriorityBadge(c.prioritas)}
      </div>
      <div class="complaint-card-meta">
        <span>${Icons.user} ${escapeHtml(c.userName)} (${getRoleLabel(c.userRole || 'mahasiswa')})</span>
        <span>${Icons.location} ${escapeHtml(getGedungName(c.gedung))}, ${escapeHtml(c.ruangan)}</span>
        <span>${Icons.calendar} ${formatDate(c.tanggal)}</span>
      </div>
      <div class="complaint-card-desc">${c.deskripsi}</div>
      ${c.foto && c.foto.length ? `<div class="queue-thumbs" style="padding-left:12px">${c.foto.map(f => `<img src="${f}" alt="Foto kerusakan" style="cursor:pointer" onclick="Chat.zoom(this.src)" onerror="this.style.display='none'" />`).join('')}</div>` : '<p class="text-muted" style="font-size:0.75rem; padding-left:12px; margin-bottom:10px">Tanpa foto kerusakan</p>'}
      ${c.chatTranscript && c.chatTranscript.length ? `
        <details class="queue-chat" style="margin-left:12px">
          <summary>💬 Lihat percakapan chat (${c.chatTranscript.length} pesan)</summary>
          <div>${c.chatTranscript.map(m => `<p class="${m.role}"><b>${m.role === 'user' ? 'Pelapor' : 'SIFA'}:</b> ${escapeHtml(m.text)}</p>`).join('')}</div>
        </details>` : ''}
      <div class="queue-fields" style="grid-template-columns: repeat(3, 1fr); padding-left:12px">
        <label>Kategori <select class="form-select" id="q-kat-${c.id}">${katOpts(c.kategori)}</select></label>
        <label>Prioritas <select class="form-select" id="q-pri-${c.id}">${priOpts(c.prioritas)}</select></label>
        <label>Pilih Petugas * <select class="form-select" id="q-ptg-${c.id}">${ptgOpts()}</select></label>
      </div>
      <div class="complaint-card-footer">
        <span class="complaint-card-assignee">Pilih petugas lalu klik Terima, atau klik Tolak bila tidak valid</span>
        <div class="actions">
          <button class="btn btn-secondary btn-sm" onclick="App.viewComplaint('${c.id}')">${Icons.eye} Detail</button>
          <button class="btn btn-danger btn-sm" onclick="App.rejectComplaint('${c.id}')">${Icons.x} Tolak</button>
          <button class="btn btn-success btn-sm" onclick="App.verifyFromQueue('${c.id}')">${Icons.check} Terima &amp; Tugaskan</button>
        </div>
      </div>
    </div>`;

  const resultCard = (c) => `
    <div class="complaint-card queue-card" style="--status-color: var(--accent)">
      <div class="complaint-card-header">
        <div>
          <div class="complaint-card-id">${c.id} · <span style="color:var(--text-accent)">Menunggu Validasi Hasil Perbaikan</span></div>
          <div class="complaint-card-title">${c.title}</div>
        </div>
        ${StatusBadge(c.status)}
      </div>
      <div class="complaint-card-meta">
        <span>${Icons.wrench} Petugas: <b>${escapeHtml(c.petugasName || '-')}</b></span>
        <span>${Icons.location} ${escapeHtml(getGedungName(c.gedung))}, ${escapeHtml(c.ruangan)}</span>
        <span>${Icons.user} Pelapor: ${escapeHtml(c.userName)}</span>
      </div>
      ${c.catatanPetugas ? `
        <div class="info-banner info-banner-success" style="margin-left:12px; margin-bottom:12px">
          <b style="color:var(--success)">Catatan Petugas:</b> ${escapeHtml(c.catatanPetugas)}
        </div>
      ` : ''}
      <div style="padding-left:12px; margin-bottom:14px">
        <p style="font-size:0.78rem; font-weight:700; color:var(--text-secondary); margin-bottom:8px">📷 Foto Bukti Perbaikan dari Petugas (Klik untuk perbesar):</p>
        ${c.fotoValidasi && c.fotoValidasi.length ? `
          <div class="queue-thumbs">
            ${c.fotoValidasi.map(f => `<img src="${f}" alt="Bukti perbaikan" style="cursor:pointer; border:2px solid var(--success)" onclick="Chat.zoom(this.src)" onerror="this.style.display='none'" />`).join('')}
          </div>
        ` : '<p class="text-muted" style="font-size:0.78rem">Tidak ada foto bukti</p>'}
      </div>
      <div class="complaint-card-footer">
        <span class="complaint-card-assignee">Jika diterima, laporan &amp; tugas selesai dan pindah ke Riwayat (30 hari)</span>
        <div class="actions">
          <button class="btn btn-secondary btn-sm" onclick="App.viewComplaint('${c.id}')">${Icons.eye} Detail</button>
          <button class="btn btn-danger btn-sm" onclick="App.rejectRepairResult('${c.id}')">${Icons.x} Tolak Hasil (Revisi)</button>
          <button class="btn btn-success btn-sm" onclick="App.approveRepairResult('${c.id}')">${Icons.check} Terima Hasil &amp; Selesai</button>
        </div>
      </div>
    </div>`;

  const isResultTab = activeQueueTab === 'result';

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Antrian Validasi Admin</h2>
        <p>Tahap 1: Validasi laporan masuk &amp; pilih petugas · Tahap 2: Validasi foto bukti hasil perbaikan petugas</p>
      </div>
    </div>

    <div class="stats-grid" style="margin-bottom:18px; grid-template-columns:repeat(2,1fr)">
      <div class="stat-card" style="--stat-color: var(--warning); --stat-icon-bg: rgba(245,158,11,0.12); cursor:pointer" onclick="App.switchAntrianTab('incoming')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.clock}</div></div>
        <div class="stat-value">${incomingQueue.length}</div>
        <div class="stat-label">1. Laporan Masuk Menunggu Validasi &amp; Petugas</div>
      </div>
      <div class="stat-card" style="--stat-color: var(--accent); --stat-icon-bg: rgba(99,102,241,0.12); cursor:pointer" onclick="App.switchAntrianTab('result')">
        <div class="stat-card-top"><div class="stat-icon">${Icons.check}</div></div>
        <div class="stat-value">${resultQueue.length}</div>
        <div class="stat-label">2. Hasil Perbaikan Petugas Menunggu Validasi Akhir</div>
      </div>
    </div>

    <div class="tabs">
      <button class="tab ${!isResultTab ? 'active' : ''}" id="tab-antrian-incoming" onclick="App.switchAntrianTab('incoming')">
        1. Validasi Laporan Masuk (${incomingQueue.length})
      </button>
      <button class="tab ${isResultTab ? 'active' : ''}" id="tab-antrian-result" onclick="App.switchAntrianTab('result')">
        2. Validasi Hasil Perbaikan Petugas (${resultQueue.length})
      </button>
    </div>

    <div class="complaints-grid" id="antrian-container">
      ${!isResultTab ? (
        incomingQueue.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${Icons.check}</div>
            <h3>Tidak Ada Laporan Masuk Baru</h3>
            <p>Semua laporan awal sudah divalidasi dan ditugaskan ke petugas.</p>
          </div>
        ` : incomingQueue.map(incomingCard).join('')
      ) : (
        resultQueue.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">${Icons.check}</div>
            <h3>Tidak Ada Hasil Perbaikan yang Menunggu Validasi</h3>
            <p>Saat petugas selesai bekerja dan mengunggah foto bukti perbaikan, laporannya akan muncul di sini.</p>
          </div>
        ` : resultQueue.map(resultCard).join('')
      )}
    </div>
  `;
}

// ---- 3. Semua Laporan Berjalan (Admin) ----
function renderSemuaLaporanAdmin(initialSearch = '') {
  const activeComplaints = MOCK_COMPLAINTS.filter(isActiveComplaint).slice().reverse();
  const historyCount = MOCK_COMPLAINTS.filter(isHistoryComplaint).length;

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Laporan Berjalan (${activeComplaints.length})</h2>
        <p>Daftar seluruh laporan aktif yang sedang menunggu validasi atau dalam pengerjaan petugas</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.navigate('riwayat')">
          ${Icons.clock} Buka Riwayat (${historyCount})
        </button>
        <button class="btn btn-secondary" onclick="App.exportData()">
          ${Icons.export} Export CSV
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-search">
        <span class="filter-search-icon">${Icons.search}</span>
        <input type="text" id="filter-search" placeholder="Cari ID, judul, pelapor, petugas..." value="${escapeHtml(initialSearch)}" oninput="App.filterComplaints('active')" />
      </div>
      <select class="form-select" id="filter-status" onchange="App.filterComplaints('active')">
        <option value="">Semua Status Berjalan</option>
        <option value="pending">Menunggu Validasi Awal</option>
        <option value="process">Sedang Dikerjakan Petugas</option>
        <option value="waiting_admin">Menunggu Validasi Hasil Admin</option>
      </select>
      <select class="form-select" id="filter-prioritas" onchange="App.filterComplaints('active')">
        <option value="">Semua Prioritas</option>
        ${PRIORITAS_LIST.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}
      </select>
      <select class="form-select" id="filter-gedung" onchange="App.filterComplaints('active')">
        <option value="">Semua Gedung</option>
        ${GEDUNG_LIST.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}
      </select>
    </div>

    <div class="card">
      <div class="table-wrapper">
        <table id="complaints-table" class="table-stack">
          <thead>
            <tr>
              <th>ID</th>
              <th>Judul</th>
              <th>Lokasi</th>
              <th>Kategori</th>
              <th>Pelapor</th>
              <th>Petugas</th>
              <th>Status</th>
              <th>Prioritas</th>
              <th>Tanggal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody id="complaints-tbody">
            ${activeComplaints.length === 0 ? `
              <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-muted)">Tidak ada laporan berjalan saat ini.</td></tr>
            ` : activeComplaints.map(c => `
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
                    ${c.status === 'pending' ? `
                      <button class="btn-icon" onclick="App.openAcceptAndAssignModal('${c.id}')" title="Terima & Pilih Petugas" style="color:var(--success)">${Icons.check}</button>
                    ` : ''}
                    <button class="btn-icon" onclick="App.deleteComplaint('${c.id}')" title="Hapus" style="color:var(--danger)">${Icons.trash}</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ---- 4. Statistik & Grafik (Admin) ----
function renderStatistikAdmin() {
  const stats = computeStats();
  const safeTotal = Math.max(stats.totalLaporan, 1);

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Statistik &amp; Grafik</h2>
        <p>Analisis real-time data laporan kerusakan fasilitas kampus UMY</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" onclick="App.exportData()">
          ${Icons.export} Export Laporan (CSV)
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card" style="--stat-color:var(--primary-light)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.report}</div><span class="stat-change up">Live</span></div>
        <div class="stat-value">${stats.totalLaporan}</div>
        <div class="stat-label">Total Laporan Terdaftar</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--success)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.clock}</div></div>
        <div class="stat-value">${stats.rataWaktuSelesai}</div>
        <div class="stat-label">Rata-rata Waktu Selesai</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--warning)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.star}</div></div>
        <div class="stat-value">${stats.kepuasanRata}</div>
        <div class="stat-label">Rating Kepuasan (/5)</div>
      </div>
      <div class="stat-card" style="--stat-color:var(--secondary)">
        <div class="stat-card-top"><div class="stat-icon">${Icons.activity}</div><span class="stat-change up">${Math.round((stats.selesai / safeTotal) * 100)}% Selesai</span></div>
        <div class="stat-value">${stats.selesai} / ${stats.totalLaporan}</div>
        <div class="stat-label">Rasio Penyelesaian</div>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:20px">
      <div class="card">
        <div class="card-header">
          <div>
            <p class="card-title">Distribusi Kategori Kerusakan</p>
            <p class="card-subtitle">Berdasarkan jenis kerusakan yang dilaporkan</p>
          </div>
        </div>
        <div class="card-body" style="display:flex; align-items:center; justify-content:center; gap:24px; min-height:200px">
          <div class="donut-chart">
            <canvas id="chart-kategori-stat" role="img" aria-label="Diagram donat distribusi laporan per kategori"></canvas>
            <div class="donut-label">
              <span class="value">${stats.totalLaporan}</span>
              <span class="label">Total</span>
            </div>
          </div>
          <div class="chart-legend">
            ${stats.byKategori.map(k => `
              <div class="legend-item">
                <div class="legend-dot" style="background:${k.color}"></div>
                <span class="legend-label">${escapeHtml(k.fullName)}</span>
                <span class="legend-value">${k.count} (${Math.round((k.count / safeTotal) * 100)}%)</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <p class="card-title">Distribusi Tahap Alur Laporan</p>
            <p class="card-subtitle">Status laporan berjalan vs riwayat</p>
          </div>
        </div>
        <div class="card-body">
          ${[
            { label: '1. Menunggu Validasi Awal', value: stats.pending, color: 'var(--warning)', pct: Math.round((stats.pending / safeTotal) * 100) },
            { label: '2. Sedang Dikerjakan Petugas', value: stats.processOnly, color: 'var(--secondary)', pct: Math.round((stats.processOnly / safeTotal) * 100) },
            { label: '3. Menunggu Validasi Hasil Admin', value: stats.waitingAdmin, color: 'var(--accent)', pct: Math.round((stats.waitingAdmin / safeTotal) * 100) },
            { label: '4. Selesai (Riwayat 30 Hari)', value: stats.selesai, color: 'var(--success)', pct: Math.round((stats.selesai / safeTotal) * 100) },
            { label: '5. Ditolak (Riwayat 30 Hari)', value: stats.ditolak, color: 'var(--danger)', pct: Math.round((stats.ditolak / safeTotal) * 100) },
          ].map(item => `
            <div style="margin-bottom:13px">
              <div style="display:flex; justify-content:space-between; margin-bottom:5px; font-size:0.81rem">
                <span style="color:var(--text-secondary)">${item.label}</span>
                <span style="font-weight:700">${item.value} (${item.pct}%)</span>
              </div>
              <div style="height:8px; background:var(--bg-elevated); border-radius:99px; overflow:hidden">
                <div style="height:100%; width:${item.pct}%; background:${item.color}; border-radius:99px; transition:width 0.8s ease"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <p class="card-title">Laporan per Gedung</p>
          <p class="card-subtitle">Volume laporan kerusakan berdasarkan gedung</p>
        </div>
      </div>
      <div class="card-body">
        <div class="chart-box">
          <canvas id="chart-gedung-stat" role="img" aria-label="Diagram batang jumlah laporan per gedung"></canvas>
        </div>
      </div>
    </div>
  `;
}

// ---- 5. Manajemen Pengguna (Admin) ----
function renderPenggunaAdmin() {
  const currentUser = Auth.getUser();

  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Manajemen Pengguna</h2>
        <p>Kelola akun mahasiswa, dosen, staf, petugas teknik, dan admin (${MOCK_USERS.length} pengguna)</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" onclick="App.openUserModal()">
          ${Icons.plus} Tambah Pengguna
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-search">
        <span class="filter-search-icon">${Icons.search}</span>
        <input type="text" id="filter-user-search" placeholder="Cari nama, email, NIM/NIP..." oninput="App.filterUsers()" />
      </div>
      <select class="form-select" id="filter-user-role" onchange="App.filterUsers()">
        <option value="">Semua Role</option>
        <option value="admin">Administrator</option>
        <option value="petugas">Petugas Teknik</option>
        <option value="dosen">Dosen</option>
        <option value="staf">Staf</option>
        <option value="mahasiswa">Mahasiswa</option>
      </select>
    </div>

    <div class="card">
      <div class="table-wrapper">
        <table class="table-stack">
          <thead>
            <tr>
              <th>Pengguna</th>
              <th>Email</th>
              <th>NIM / NIP</th>
              <th>Fakultas / Unit</th>
              <th>Role</th>
              <th>Bergabung</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody id="users-tbody">
            ${MOCK_USERS.map(u => {
              const badge = getRoleBadgeInfo(u.role);
              const subUnit = u.prodi || u.divisi || u.jabatan || '';
              return `
                <tr>
                  <td data-label="Pengguna">
                    <div style="display:flex; align-items:center; gap:10px">
                      <div class="user-avatar" style="width:32px;height:32px;font-size:0.75rem">${escapeHtml(u.avatar)}</div>
                      <div>
                        <span style="font-weight:600; font-size:0.85rem; display:block">${escapeHtml(u.name)}</span>
                        <span style="font-size:0.72rem; color:var(--text-muted)">${escapeHtml(u.telepon || '-')}</span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Email" style="font-size:0.82rem; color:var(--text-secondary)">${escapeHtml(u.email)}</td>
                  <td data-label="NIM / NIP" style="font-size:0.82rem; color:var(--text-muted)"><code>${escapeHtml(u.nim || u.nip || '-')}</code></td>
                  <td data-label="Fakultas / Unit" style="font-size:0.82rem; color:var(--text-secondary)">
                    ${escapeHtml(u.fakultas || '-')}
                    ${subUnit ? `<div style="font-size:0.72rem; color:var(--text-muted)">${escapeHtml(subUnit)}</div>` : ''}
                  </td>
                  <td data-label="Role"><span class="priority-badge ${badge.cls}">${badge.label}</span></td>
                  <td data-label="Bergabung" style="font-size:0.78rem; color:var(--text-muted)">${formatDate(u.createdAt)}</td>
                  <td data-label="Aksi">
                    <div class="table-actions">
                      <button class="btn-icon" onclick="App.openUserModal('${u.id}')" title="Edit Pengguna">${Icons.edit}</button>
                      ${u.id !== currentUser.id ? `
                        <button class="btn-icon" style="color:var(--danger)" onclick="App.deleteUser('${u.id}')" title="Hapus Pengguna">${Icons.trash}</button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ---- 6. Master Data (Admin) ----
function renderMasterDataAdmin() {
  return `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Master Data</h2>
        <p>Kelola data referensi gedung, ruangan, dan kategori kerusakan fasilitas</p>
      </div>
    </div>

    <div class="master-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <p class="card-title">Data Gedung &amp; Ruangan</p>
            <p class="card-subtitle">${GEDUNG_LIST.length} gedung terdaftar</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="App.openGedungModal()">${Icons.plus} Tambah Gedung</button>
        </div>
        <div class="table-wrapper">
          <table class="table-stack">
            <thead>
              <tr><th>Kode</th><th>Nama Gedung &amp; Fakultas</th><th>Ruangan</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${GEDUNG_LIST.map(g => {
                const rooms = RUANGAN_MAP[g.id] || [];
                return `
                  <tr>
                    <td data-label="Kode"><code style="font-size:0.78rem; font-weight:700">${escapeHtml(g.building_code || g.id)}</code></td>
                    <td data-label="Nama Gedung & Fakultas">
                      <div style="font-size:0.84rem; font-weight:600">${escapeHtml(g.building_name || g.name)}</div>
                      ${g.faculty ? `<div style="font-size:0.74rem; color:var(--primary-light); font-weight:500; margin-top:2px">${escapeHtml(g.faculty)}</div>` : ''}
                      <div style="font-size:0.72rem; color:var(--text-muted); max-width:260px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px">${rooms.map(escapeHtml).join(', ') || 'Belum ada ruangan'}</div>
                    </td>
                    <td data-label="Ruangan" style="font-size:0.78rem; color:var(--text-secondary)">${rooms.length} ruangan</td>
                    <td data-label="Aksi">
                      <div class="table-actions">
                        <button class="btn-icon" onclick="App.openGedungModal('${g.id}')" title="Edit Gedung & Ruangan">${Icons.edit}</button>
                        <button class="btn-icon" style="color:var(--danger)" onclick="App.deleteGedung('${g.id}')" title="Hapus Gedung">${Icons.trash}</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <p class="card-title">Kategori Kerusakan</p>
            <p class="card-subtitle">${KATEGORI_LIST.length} kategori</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="App.openKategoriModal()">${Icons.plus} Tambah Kategori</button>
        </div>
        <div class="table-wrapper">
          <table class="table-stack">
            <thead>
              <tr><th>Ikon</th><th>Kategori</th><th>ID</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${KATEGORI_LIST.map(k => `
                <tr>
                  <td data-label="Ikon" style="font-size:1.15rem">${escapeHtml(k.icon)}</td>
                  <td data-label="Kategori" style="font-size:0.84rem; font-weight:600">${escapeHtml(k.name)}</td>
                  <td data-label="ID"><code style="font-size:0.72rem; color:var(--text-muted)">${escapeHtml(k.id)}</code></td>
                  <td data-label="Aksi">
                    <div class="table-actions">
                      <button class="btn-icon" onclick="App.openKategoriModal('${k.id}')" title="Edit Kategori">${Icons.edit}</button>
                      <button class="btn-icon" style="color:var(--danger)" onclick="App.deleteKategori('${k.id}')" title="Hapus Kategori">${Icons.trash}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

