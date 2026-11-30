// ================================================================
// SIPKFU - Local Storage Persistence, Auto-Purge & Cross-Tab Sync
// ================================================================

const Store = (() => {
  const KEY = 'sipkfu_db_v4';
  let last = '';
  let warned = false;

  function snapshot() {
    return JSON.stringify({
      users: MOCK_USERS,
      complaints: MOCK_COMPLAINTS,
      notifications: MOCK_NOTIFICATIONS,
      gedungList: GEDUNG_LIST,
      ruanganMap: RUANGAN_MAP,
      kategoriList: KATEGORI_LIST,
    });
  }

  function replaceArray(target, source) {
    target.splice(0, target.length, ...source);
  }

  function replaceObject(target, source) {
    Object.keys(target).forEach(k => delete target[k]);
    Object.assign(target, source);
  }

  function load() {
    try {
      localStorage.removeItem('sipkfu_db_v3');
      localStorage.removeItem('sipkfu_db_v2');
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        purgeExpiredHistory();
        last = snapshot();
        return false;
      }
      const d = JSON.parse(raw);
      if (Array.isArray(d.users)) replaceArray(MOCK_USERS, d.users);
      if (Array.isArray(d.complaints)) replaceArray(MOCK_COMPLAINTS, d.complaints);
      if (Array.isArray(d.notifications)) replaceArray(MOCK_NOTIFICATIONS, d.notifications);
      if (Array.isArray(d.gedungList)) replaceArray(GEDUNG_LIST, d.gedungList);
      if (d.ruanganMap && typeof d.ruanganMap === 'object') replaceObject(RUANGAN_MAP, d.ruanganMap);
      if (Array.isArray(d.kategoriList)) replaceArray(KATEGORI_LIST, d.kategoriList);

      // Otomatis hapus riwayat yang sudah lebih dari 30 hari (1 bulan)
      purgeExpiredHistory();
      last = snapshot();
      return true;
    } catch (e) {
      console.warn('Store.load gagal', e);
      last = snapshot();
      return false;
    }
  }

  function saveIfChanged() {
    purgeExpiredHistory();
    const cur = snapshot();
    if (cur === last) return;
    try {
      localStorage.setItem(KEY, cur);
      last = cur;
    } catch (e) {
      if (!warned && typeof Toast !== 'undefined') {
        warned = true;
        Toast.show('Penyimpanan browser penuh. Sebagian data baru mungkin tidak tersimpan.', 'warning', 5000);
      }
    }
  }

  function start() {
    load();
    setInterval(saveIfChanged, 800);
    window.addEventListener('beforeunload', saveIfChanged);
  }

  function reset() {
    localStorage.removeItem(KEY);
    localStorage.removeItem('sipkfu_db_v3');
    localStorage.removeItem('sipkfu_db_v2');
    localStorage.removeItem('sipkfu_chats_v2');
    localStorage.removeItem('sipkfu_chats_v1');
    replaceArray(MOCK_USERS, JSON.parse(JSON.stringify(INITIAL_USERS)));
    replaceArray(MOCK_COMPLAINTS, JSON.parse(JSON.stringify(INITIAL_COMPLAINTS)));
    replaceArray(MOCK_NOTIFICATIONS, JSON.parse(JSON.stringify(INITIAL_NOTIFICATIONS)));
    replaceArray(GEDUNG_LIST, JSON.parse(JSON.stringify(INITIAL_GEDUNG_LIST)));
    replaceObject(RUANGAN_MAP, JSON.parse(JSON.stringify(INITIAL_RUANGAN_MAP)));
    replaceArray(KATEGORI_LIST, JSON.parse(JSON.stringify(INITIAL_KATEGORI_LIST)));
    last = snapshot();
    localStorage.setItem(KEY, last);
  }

  return { KEY, load, save: saveIfChanged, start, reset };
})();

// Muat data tersimpan & mulai autosave
Store.start();
