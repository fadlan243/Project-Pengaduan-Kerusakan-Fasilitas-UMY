// ================================================================
// SIPKFU - Grafik statistik (Chart.js v4, file lokal di js/vendor/)
// Dipakai di Dashboard Admin dan halaman Statistik & Grafik.
// Alur: halaman hanya menaruh <canvas id="chart-..."> lalu App.render()
// memanggil Charts.mount() yang membaca data dari computeStats().
// ================================================================

const Charts = (() => {
  const instances = [];

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function applyDefaults() {
    Chart.defaults.color = css('--text-secondary');
    Chart.defaults.borderColor = css('--border');
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
    Chart.defaults.font.size = 12;
  }

  function destroyAll() {
    while (instances.length) {
      try { instances.pop().destroy(); } catch (e) { /* canvas sudah terlepas, abaikan */ }
    }
  }

  function make(id, config) {
    const el = document.getElementById(id);
    if (!el) return;
    instances.push(new Chart(el, config));
  }

  // Donat: laporan per kategori
  function kategoriDonut(id, stats) {
    const data = stats.byKategori;
    const sum = data.reduce((a, d) => a + d.count, 0);
    const hasData = sum > 0;
    make(id, {
      type: 'doughnut',
      data: {
        labels: hasData ? data.map(d => d.fullName) : ['Belum ada data'],
        datasets: [{
          data: hasData ? data.map(d => d.count) : [1],
          backgroundColor: hasData ? data.map(d => d.color) : [css('--bg-elevated')],
          borderColor: css('--bg-card'),
          borderWidth: 2,
          hoverOffset: hasData ? 6 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        animation: { duration: 500 },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: hasData,
            callbacks: { label: (c) => ` ${c.label}: ${c.parsed} laporan (${Math.round((c.parsed / sum) * 100)}%)` },
          },
        },
      },
    });
  }

  // Batang: laporan per gedung
  function gedungBar(id, stats) {
    const data = stats.byGedung;
    make(id, {
      type: 'bar',
      data: {
        labels: data.map(d => d.gedung),
        datasets: [{
          label: 'Laporan',
          data: data.map(d => d.count),
          backgroundColor: css('--primary'),
          hoverBackgroundColor: css('--primary-hover'),
          borderRadius: 6,
          maxBarThickness: 56,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 500 },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => (data[items[0].dataIndex] || {}).fullName || items[0].label,
              label: (c) => ` ${c.parsed.y} laporan`,
            },
          },
        },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, stepSize: 1 }, grid: { color: css('--border') } },
        },
      },
    });
  }

  // Cadangan kalau library gagal dimuat: pakai grafik SVG/CSS lama
  function fallback(stats) {
    ['chart-kategori-dash', 'chart-kategori-stat'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.outerHTML = renderDonutChart(stats.byKategori, stats.totalLaporan);
    });
    ['chart-gedung-dash', 'chart-gedung-stat'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const box = el.parentElement;
      box.classList.add('bar-chart');
      box.innerHTML = renderBarChart(stats.byGedung);
    });
  }

  function mount() {
    destroyAll();
    if (!document.querySelector('canvas[id^="chart-"]')) return;
    const stats = computeStats();
    if (typeof Chart === 'undefined') { fallback(stats); return; }
    applyDefaults();
    kategoriDonut('chart-kategori-dash', stats);
    kategoriDonut('chart-kategori-stat', stats);
    gedungBar('chart-gedung-dash', stats);
    gedungBar('chart-gedung-stat', stats);
  }

  return { mount, destroyAll };
})();
