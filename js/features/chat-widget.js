// ================================================================
// SIPKFU - Widget Chatbot SIFA (tombol melayang di pojok kanan bawah)
// Tampil di semua halaman untuk Mahasiswa, Dosen, dan Staf (kecuali di
// halaman "Chat Pengaduan" yang sudah layar penuh). Memakai mesin dan
// sesi percakapan yang sama dengan Chat, jadi obrolan bisa dilanjutkan
// di layar penuh. Elemen widget ada di luar #app supaya tidak ikut
// terhapus saat halaman digambar ulang.
// ================================================================

const ChatWidget = (() => {
  const ROLES = ['mahasiswa', 'dosen', 'staf'];
  let open = false;

  const $ = (id) => document.getElementById(id);

  function allowed(page) {
    const u = Auth.isLoggedIn() ? Auth.getUser() : null;
    return !!(u && ROLES.includes(u.role) && page !== 'chat');
  }

  function build() {
    const root = document.createElement('div');
    root.id = 'wgt-root';
    root.className = 'wgt-root';
    root.hidden = true;
    root.innerHTML = `
      <section class="wgt-panel" id="wgt-panel" role="dialog" aria-label="Chat SIFA" hidden>
        <header class="wgt-head">
          <div class="wgt-head-avatar">${Icons.ai}</div>
          <div class="wgt-head-title"><strong>SIFA</strong><span>Asisten pengaduan fasilitas UMY</span></div>
          <button type="button" class="btn-icon" id="wgt-new" title="Chat baru" aria-label="Chat baru">${Icons.plus}</button>
          <button type="button" class="wgt-full" id="wgt-full" title="Buka di layar penuh">Layar penuh</button>
          <button type="button" class="btn-icon" id="wgt-close" title="Tutup" aria-label="Tutup chat">${Icons.x}</button>
        </header>
        <div class="chat-thread" id="wgt-thread"></div>
        <div class="chat-chips empty" id="wgt-chips"></div>
        <div class="chat-composer">
          <input type="file" id="wgt-file" accept="image/*" multiple hidden />
          <button type="button" class="chat-attach" id="wgt-attach" title="Lampirkan foto (maks. ${PHOTO_MAX_COUNT})" aria-label="Lampirkan foto">📎</button>
          <textarea id="wgt-input" rows="1" aria-label="Pesan untuk SIFA" placeholder="Ceritakan kerusakan yang kamu temukan..."></textarea>
          <button type="button" class="chatbot-send" id="wgt-send" title="Kirim" aria-label="Kirim pesan">${Icons.send}</button>
        </div>
      </section>
      <button type="button" class="wgt-fab" id="wgt-fab" aria-label="Buka chat SIFA" aria-expanded="false" aria-controls="wgt-panel">
        <span class="wgt-fab-open">${Icons.chat}</span>
        <span class="wgt-fab-close">${Icons.x}</span>
        <span class="wgt-badge" id="wgt-badge" hidden>0</span>
      </button>`;
    document.body.appendChild(root);

    const input = $('wgt-input');
    const autosize = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 110) + 'px'; };
    const submit = () => {
      const v = input.value;
      if (!v.trim()) return;
      input.value = ''; autosize();
      Chat.send(v);
    };

    $('wgt-fab').addEventListener('click', toggle);
    $('wgt-close').addEventListener('click', close);
    $('wgt-new').addEventListener('click', () => Chat.startNew());
    $('wgt-full').addEventListener('click', () => { close(); App.navigate('chat'); });
    $('wgt-send').addEventListener('click', submit);
    $('wgt-attach').addEventListener('click', () => $('wgt-file').click());
    $('wgt-file').addEventListener('change', (e) => { Chat.attach(e.target.files); e.target.value = ''; });
    input.addEventListener('input', autosize);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open && !document.getElementById('modal-overlay')) close();
    });
    return root;
  }

  function root() { return $('wgt-root') || build(); }

  function updateBadge() {
    const badge = $('wgt-badge');
    if (!badge) return;
    const n = Chat.pendingCount();
    badge.textContent = n > 9 ? '9+' : String(n);
    badge.hidden = n === 0 || open;
  }

  function apply() {
    const r = $('wgt-root');
    if (!r) return;
    $('wgt-panel').hidden = !open;
    r.classList.toggle('open', open);
    $('wgt-fab').setAttribute('aria-expanded', String(open));
    $('wgt-fab').setAttribute('aria-label', open ? 'Tutup chat SIFA' : 'Buka chat SIFA');
    document.body.classList.toggle('wgt-open', open);
    updateBadge();
  }

  function toggle() { open ? close() : openPanel(); }

  function openPanel() {
    open = true;
    Chat.prepare();
    apply();
    // Di HP jangan langsung munculkan keyboard
    if (!window.matchMedia('(pointer: coarse)').matches) $('wgt-input').focus();
  }

  function close() {
    open = false;
    apply();
    const fab = $('wgt-fab');
    if (fab) fab.focus({ preventScroll: true });
  }

  // Dipanggil App.render() setiap halaman digambar ulang
  function sync(page) {
    if (!allowed(page)) {
      open = false;
      const r = $('wgt-root');
      if (r) {
        document.body.classList.remove('wgt-open', 'has-wgt');
        if (!Auth.isLoggedIn()) r.remove(); else { r.hidden = true; apply(); }
      }
      return;
    }
    const r = root();
    r.hidden = false;
    document.body.classList.add('has-wgt');
    apply();
  }

  // Ada perubahan data dari luar (mis. petugas/admin memperbarui laporan)
  function onExternalChange() {
    if (!$('wgt-root') || $('wgt-root').hidden) return;
    if (open) Chat.refresh(); else updateBadge();
  }

  return { sync, onExternalChange };
})();
