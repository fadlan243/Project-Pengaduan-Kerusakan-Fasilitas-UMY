// ================================================================
// SIPKFU - Chat Pengaduan (SIFA)
// Pelapor (mahasiswa/dosen/staf) membuat laporan LEWAT CHAT, tanpa form.
// Alur: ceritakan kerusakan -> SIFA melengkapi data -> konfirmasi ->
//       laporan masuk antrian validasi admin.
// ================================================================

const Chat = (() => {
  const KEY = 'sipkfu_chats_v2';
  const MAX_MSG = 300;

  let all = {};            // { userId: [session, ...] }
  let activeId = null;
  let typingSessionId = null;
  let chain = Promise.resolve();   // antrian proses supaya balasan bot berurutan
  let historyOpen = false;

  // ---------------------------------------------------------------
  // Penyimpanan
  // ---------------------------------------------------------------
  function load() {
    try {
      localStorage.removeItem('sipkfu_chats_v1');
      all = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    }
    catch { all = {}; }
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (e) {
      Toast.show('Penyimpanan browser penuh. Hapus beberapa riwayat chat lama.', 'warning', 5000);
    }
  }

  const uid = () => Math.random().toString(36).slice(2, 9);
  const nowTime = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  function sessions() {
    const u = Auth.getUser();
    if (!all[u.id]) all[u.id] = [];
    return all[u.id];
  }

  function active() {
    return sessions().find(s => s.id === activeId) || null;
  }

  function newSession() {
    const s = {
      id: 'S' + uid(), title: 'Percakapan baru',
      createdAt: Date.now(), updatedAt: Date.now(),
      messages: [], draft: null, awaiting: null, chips: [],
    };
    sessions().unshift(s);
    activeId = s.id;
    return s;
  }

  function ensureActive() {
    if (active()) return;
    const list = sessions();
    const empty = list.find(s => s.messages.length === 0);
    if (empty) { activeId = empty.id; return; }
    newSession();
  }

  function reset() {
    activeId = null;
    typingSessionId = null;
    historyOpen = false;
  }

  function clearAll() {
    all = {};
    reset();
    localStorage.removeItem(KEY);
  }

  // ---------------------------------------------------------------
  // Pemahaman teks (rule-based + dinamis dari Master Data)
  // ---------------------------------------------------------------
  const GEDUNG_ALIASES = {
    'F': ['siti walidah', 'gedung f', 'fakultas teknik', 'teknologi informasi', 'ftti'],
    'AR-A': ['ar fachruddin', 'fachruddin', 'gedung ar', 'ar-a', 'fakultas hukum', 'feb', 'fakultas ekonomi'],
    'KB': ['ki bagus', 'hadikusumo', 'ki bagus hadikusumo', 'gedung kb', 'fisipol', 'ilmu sosial', 'ilmu politik'],
    'FKIK': ['gedung fkik', 'fkik umy', 'kedokteran', 'ilmu kesehatan'],
  };

  const DAMAGE_RE = /\b(rusak|mati|bocor|pecah|patah|retak|macet|mampet|tersumbat|error|eror|copot|lepas|goyah|goyang|jebol|berlubang|bau|kotor|korslet|konslet|kerusakan|rembes|hilang|ambruk|roboh|berasap|putus|menetes|tidak (bisa|berfungsi|menyala|nyala|dingin|mengalir|jalan)|gak (bisa|nyala|dingin|berfungsi)|ga (bisa|nyala|dingin|berfungsi)|nggak (bisa|nyala|dingin)|susah dibuka|lemot|lambat|lapor|melapor|mengadu)\b/i;
  const GREET_RE = /^(halo|hai|hi|hello|hey|p|permisi|assalamu.?alaikum|selamat (pagi|siang|sore|malam))\b/i;
  const HELP_RE = /\b(cara|bagaimana|gimana|bantuan|help|panduan|fitur|bisa apa)\b/i;
  const THANKS_RE = /\b(terima kasih|makasih|thanks|thx|tengkyu)\b/i;
  const STATUS_RE = /(\b(status|cek|lihat|pantau|progres|progress|riwayat)\b.*\b(laporan|pengaduan|tiket)\b|\blaporan (saya|ku)\b|\brpt-\d+\b)/i;
  const YES_RE = /^(ya|iya|y|yes|ok|oke|okay|kirim|setuju|benar|betul|sip|siap|submit|gas)\b/i;
  const NO_RE = /^(tidak|nggak|gak|ga|enggak|jangan)\b/i;
  const SKIP_RE = /^(lewati|skip|tidak|tdk|nggak|gak|ga|enggak|tanpa foto|tidak ada|belum ada|lanjut|lanjutkan|sudah|udah|ok|oke)\b/i;
  const EDIT_RE = /\b(ubah|ganti|edit|revisi|salah|koreksi)\b/i;
  const CANCEL_RE = /^(batal|batalkan|cancel|ulang dari awal|hapus draft)\b/i;

  function getGedungPattern() {
    const ids = GEDUNG_LIST.map(g => g.id.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length);
    return ids.join('|') || 'ar-a|fkik|kb|f';
  }

  function detectRuangan(t, gedung) {
    const rooms = RUANGAN_MAP[gedung] || [];
    const normT = String(t || '').toLowerCase();

    // 1. Cek pencocokan langsung dengan daftar ruangan di gedung tersebut (dengan atau tanpa spasi/strip)
    for (const r of rooms) {
      const rLow = r.toLowerCase();
      const rCompact = rLow.replace(/[\s-]+/g, '');
      const escapedCompact = rLow.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s-]*');
      if (new RegExp(`\\b${escapedCompact}\\b`, 'i').test(normT) || normT.includes(rLow) || normT.includes(rCompact)) {
        return r;
      }
    }

    // 2. Jika user hanya mengetik nomor ruangan 3 digit (misal "101" atau "202") saat gedung sudah dipilih
    const numOnly = normT.match(/\b(\d{3})\b/);
    if (numOnly) {
      const matchedByNum = rooms.find(r => r.endsWith(' ' + numOnly[1]) || r.endsWith(numOnly[1]));
      if (matchedByNum) return matchedByNum;
    }

    return null;
  }

  function detectLocation(text) {
    const t = String(text || '').toLowerCase();
    let gedung = null, ruangan = null;

    // 1. Cek apakah teks menyebut ruangan spesifik dari RUANGAN_MAP (misal "F 102", "F102", "AR 201", "AR201", "KB 101", "FKIK 102")
    for (const gItem of GEDUNG_LIST) {
      const r = detectRuangan(t, gItem.id);
      if (r) {
        gedung = gItem.id;
        ruangan = r;
        break;
      }
    }

    // 2. Cek pola eksplisit "gedung <kode>"
    if (!gedung) {
      const pat = getGedungPattern();
      const g = t.match(new RegExp(`\\b(?:gedung|ged\\.?|gd\\.?)\\s*(${pat})\\b`, 'i'));
      if (g) {
        const found = GEDUNG_LIST.find(x => x.id.toLowerCase() === g[1].toLowerCase());
        if (found) gedung = found.id;
      }
    }

    // 3. Cek dari GEDUNG_ALIASES
    if (!gedung) {
      for (const [id, words] of Object.entries(GEDUNG_ALIASES)) {
        if (GEDUNG_LIST.some(x => x.id === id) && words.some(w => t.includes(w))) {
          gedung = id;
          break;
        }
      }
    }

    // 4. Cek juga berdasarkan nama gedung atau fakultas di GEDUNG_LIST
    if (!gedung) {
      for (const gItem of GEDUNG_LIST) {
        const cleanName = (gItem.building_name || gItem.name || '').toLowerCase().replace(/^gedung\s+/i, '').replace(/\([a-z0-9-]+\)/gi, '').trim();
        const cleanFaculty = (gItem.faculty || '').toLowerCase().trim();
        if ((cleanName.length >= 4 && t.includes(cleanName)) || (cleanFaculty.length >= 4 && t.includes(cleanFaculty))) {
          gedung = gItem.id;
          break;
        }
      }
    }

    if (gedung && !ruangan) ruangan = detectRuangan(t, gedung);
    return { gedung, ruangan };
  }

  const stripTags = (s) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  const wordCount = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

  function makeJudul(d) {
    let base = (d.deskripsi || '').split(/[.!?\n]/)[0].trim();
    if (base.length < 6) base = (KATEGORI_LIST.find(k => k.id === d.kategori)?.name || 'Kerusakan fasilitas') + (d.ruangan ? ' - ' + d.ruangan : '');
    if (base.length > 70) {
      const cut = base.slice(0, 70);
      const sp = cut.lastIndexOf(' ');
      base = cut.slice(0, sp > 40 ? sp : 70) + '…';
    }
    return base.charAt(0).toUpperCase() + base.slice(1);
  }

  function newDraft(firstText) {
    return {
      gedung: null, ruangan: null, kategori: null, prioritas: null,
      kategoriManual: false, prioritasManual: false, judulManual: false,
      judul: '', deskripsi: '',
      foto: [], fotoThumbs: [], fotoAsked: false,
      transcript: firstText ? [{ role: 'user', text: firstText, time: nowTime() }] : [],
    };
  }

  function absorb(d, text, { asDetail = true } = {}) {
    const clean = stripTags(text);
    const loc = detectLocation(clean);
    if (loc.gedung && !d.gedung) d.gedung = loc.gedung;
    if (d.gedung && loc.gedung === d.gedung && loc.ruangan && !d.ruangan) d.ruangan = loc.ruangan;
    if (d.gedung && !d.ruangan) { const r = detectRuangan(clean.toLowerCase(), d.gedung); if (r) d.ruangan = r; }
    if (asDetail && clean) d.deskripsi = d.deskripsi ? `${d.deskripsi} ${clean}` : clean;
    refreshAuto(d);
  }

  // ---- Klasifikasi kategori & prioritas oleh model AI (lewat /api/classify) ----
  // Kalau offline / timeout / error -> otomatis tetap memakai deteksi rule-based.
  async function aiClassify(d) {
    if ((d.kategoriManual && d.prioritasManual) || (d.deskripsi || '').trim().length < 8) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: d.deskripsi,
          kategori: KATEGORI_LIST.map(k => ({ id: k.id, name: k.name })),
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) return;
      const r = await res.json();
      if (!d.kategoriManual && KATEGORI_LIST.some(k => k.id === r.kategori)) d.kategori = r.kategori;
      if (!d.prioritasManual && PRIORITAS_LIST.some(p => p.id === r.prioritas)) d.prioritas = r.prioritas;
      d.aiUsed = true;
      if (!d.judulManual) d.judul = makeJudul(d);
    } catch (e) { /* fallback ke rule-based */ }
    finally { clearTimeout(timer); }
  }

  async function absorbAI(d, text, opts) {
    absorb(d, text, opts);
    await aiClassify(d);
  }

  function refreshAuto(d) {
    if (!d.kategoriManual) d.kategori = detectKategori(d.deskripsi) || d.kategori || 'lainnya';
    if (!d.prioritasManual) d.prioritas = aiPrioritize(d.deskripsi, d.kategori || 'lainnya');
    if (!d.judulManual) d.judul = makeJudul(d);
  }

  const lokasiText = (d) => d.gedung
    ? `${getGedungName(d.gedung)}${d.ruangan ? ', ' + d.ruangan : ''}`
    : '-';
  const kategoriText = (id) => getKategoriName(id);
  const prioritasText = (id) => PRIORITAS_LIST.find(p => p.id === id)?.name || id;

  // ---------------------------------------------------------------
  // Pesan
  // ---------------------------------------------------------------
  function addMsg(s, msg) {
    s.messages.push({ id: 'M' + uid(), time: nowTime(), ...msg });
    if (s.messages.length > MAX_MSG) s.messages.splice(0, s.messages.length - MAX_MSG);
    s.updatedAt = Date.now();
    persist();
    if (s.id === activeId) { paintThread(); paintHistory(); }
  }

  function setChips(s, chips) {
    s.chips = chips || [];
    persist();
    if (s.id === activeId) paintChips();
  }

  async function typing(s, ms) {
    typingSessionId = s.id;
    if (s.id === activeId) paintThread();
    await sleep(ms);
    typingSessionId = null;
  }

  async function botSay(s, text, ms) {
    await typing(s, ms ?? Math.min(350 + text.length * 6, 1000));
    if (s.draft) s.draft.transcript.push({ role: 'bot', text, time: nowTime() });
    addMsg(s, { role: 'bot', type: 'text', text });
  }

  // ---------------------------------------------------------------
  // Mesin percakapan
  // ---------------------------------------------------------------
  function send(text, action) {
    text = String(text || '').trim();
    if (!text && !action) return;
    const s = active();
    if (!s) return;
    setChips(s, []);
    addMsg(s, { role: 'user', type: 'text', text });
    if (s.title === 'Percakapan baru' || s.title === 'Kabar terbaru laporanmu') s.title = text.slice(0, 42);
    if (s.draft) s.draft.transcript.push({ role: 'user', text, time: nowTime() });
    chain = chain.then(() => handle(s, text, action)).catch(err => {
      console.error(err);
      typingSessionId = null;
      addMsg(s, { role: 'bot', type: 'text', text: 'Maaf, ada kendala di sisi saya. Coba ulangi pesanmu ya.' });
    });
  }

  async function handle(s, text, action) {
    if (action) return handleAction(s, action, text);

    const t = text.toLowerCase();
    const d = s.draft;

    if (d && CANCEL_RE.test(t)) return cancelDraft(s);
    if (STATUS_RE.test(t)) {
      await listStatus(s, text);
      if (d) await botSay(s, 'Oh iya, draft laporanmu masih terbuka. Lanjut saja ya 🙂', 500);
      if (d) return advance(s, { silent: true });
      return;
    }

    if (d) return handleDraftText(s, text);

    if (s.awaiting === 'report') { s.awaiting = null; return startDraft(s, text); }
    if (THANKS_RE.test(t)) {
      return botSay(s, 'Sama-sama! Kalau ada kerusakan fasilitas lain, tinggal ceritakan di sini ya 🙌', 500)
        .then(() => setChips(s, quickStart()));
    }
    if (HELP_RE.test(t) && !detectKategori(t)) return showHelp(s);
    if (DAMAGE_RE.test(t) || (detectKategori(t) && wordCount(t) >= 3)) return startDraft(s, text);
    if (GREET_RE.test(t)) {
      await botSay(s, `Halo ${Auth.getUser().name.split(' ')[0]}! Aku SIFA 👋\nCeritakan saja fasilitas kampus apa yang rusak dan di mana, nanti aku bantu bikin laporannya.`);
      return setChips(s, quickStart());
    }
    await botSay(s, 'Aku belum menangkap kerusakan apa yang ingin kamu laporkan. Coba ceritakan **apa yang rusak** dan **di mana**, misalnya: "AC ruang AR 201 bocor". Atau pilih salah satu di bawah.');
    setChips(s, quickStart());
  }

  async function showHelp(s) {
    await botSay(s,
      'Caranya gampang, tanpa isi form:\n' +
      '1. Ceritakan kerusakannya (apa & di mana). Contoh: "Lampu F 102 mati sejak kemarin"\n' +
      '2. Aku lengkapi kategori & prioritasnya, lalu tanya data yang masih kurang\n' +
      '3. Lampirkan foto lewat tombol 📎 (opsional, maks. ' + PHOTO_MAX_COUNT + ' foto)\n' +
      '4. Cek ringkasan, lalu kirim. Laporan masuk **antrian validasi admin**\n\n' +
      'Setelah itu kamu dapat kabar di chat ini saat divalidasi, dikerjakan, dan selesai (lengkap dengan foto bukti perbaikan).');
    setChips(s, quickStart());
  }

  const quickStart = () => ([
    { label: 'Cek status laporan saya', action: { type: 'status' } },
    { label: 'Buat laporan baru', action: { type: 'newReport' } },
  ]);

  async function startDraft(s, text) {
    const d = s.draft = newDraft(text);
    await absorbAI(d, text);
    const lines = ['Siap, aku catat laporanmu 📝'];
    lines.push(`• Kategori: ${kategoriText(d.kategori)}`);
    lines.push(`• Prioritas: ${prioritasText(d.prioritas)}`);
    if (d.aiUsed) lines.push('• 🤖 Dianalisis oleh AI');
    if (d.gedung) lines.push(`• Lokasi: ${lokasiText(d)}`);
    await botSay(s, lines.join('\n'));
    return advance(s);
  }

  async function advance(s, { silent = false } = {}) {
    const d = s.draft;
    if (!d) return;

    if (d.deskripsi.trim().length < 8) {
      s.awaiting = 'deskripsi';
      await botSay(s, 'Ceritakan dulu ya, **apa yang rusak** dan kondisinya seperti apa? (misal: "Lampu mati di ruang F 102 sejak kemarin")');
      return setChips(s, [{ label: 'Batalkan', action: { type: 'cancel' } }]);
    }
    if (!d.gedung) {
      s.awaiting = 'gedung';
      await botSay(s, 'Kerusakannya ada di **gedung** mana?');
      return setChips(s, [
        ...GEDUNG_LIST.map(g => ({ label: g.name, action: { type: 'pickGedung', id: g.id } })),
        { label: 'Batalkan', action: { type: 'cancel' } },
      ]);
    }
    if (!d.ruangan) {
      s.awaiting = 'ruangan';
      await botSay(s, `Di **ruangan** mana di ${getGedungName(d.gedung)}? Pilih di bawah atau ketik sendiri.`);
      return setChips(s, [
        ...(RUANGAN_MAP[d.gedung] || []).map(r => ({ label: r, action: { type: 'pickRuangan', name: r } })),
        { label: 'Ganti gedung', action: { type: 'edit', field: 'lokasi' } },
      ]);
    }
    if (!d.fotoAsked && d.foto.length === 0) {
      s.awaiting = 'foto';
      await botSay(s, `Punya foto kerusakannya? Lampirkan lewat tombol 📎 di kolom chat (maks. ${PHOTO_MAX_COUNT} foto, ${PHOTO_MAX_SIZE_MB} MB per foto). Foto membantu petugas, tapi boleh dilewati.`);
      return setChips(s, [{ label: 'Lewati, tanpa foto', action: { type: 'skipFoto' } }]);
    }
    d.fotoAsked = true;
    s.awaiting = 'confirm';
    refreshAuto(d);
    addMsg(s, {
      role: 'bot', type: 'confirm',
      snapshot: {
        judul: d.judul, lokasi: lokasiText(d), kategori: kategoriText(d.kategori),
        prioritas: d.prioritas, deskripsi: d.deskripsi, thumbs: [...d.fotoThumbs],
      },
    });
    await botSay(s, silent ? 'Ini ringkasan laporanmu. Sudah benar?' : 'Ini ringkasan laporanmu. Kalau sudah benar, kirim ya. Laporan akan masuk antrian validasi admin.', 500);
    setChips(s, [
      { label: '✅ Kirim laporan', action: { type: 'submit' } },
      { label: '✏️ Ubah data', action: { type: 'editMenu' } },
      { label: 'Batalkan', action: { type: 'cancel' } },
    ]);
  }

  async function handleDraftText(s, text) {
    const d = s.draft;
    const t = text.toLowerCase().trim();
    const a = s.awaiting;
    const clean = stripTags(text);

    if (a === 'edit-deskripsi') {
      d.deskripsi = clean; refreshAuto(d); await aiClassify(d);
      await botSay(s, 'Deskripsi diperbarui ✔', 400);
      return advance(s, { silent: true });
    }
    if (a === 'edit-judul') {
      d.judul = clean.slice(0, 90); d.judulManual = true;
      await botSay(s, 'Judul diperbarui ✔', 400);
      return advance(s, { silent: true });
    }
    if (a === 'edit-kategori') {
      const k = detectKategori(t);
      if (!k) { await botSay(s, 'Pilih salah satu kategori di bawah ya.', 400); return setChips(s, kategoriChips()); }
      d.kategori = k; d.kategoriManual = true; refreshAuto(d);
      await botSay(s, `Kategori diubah ke ${kategoriText(k)} ✔`, 400);
      return advance(s, { silent: true });
    }
    if (a === 'edit-prioritas') {
      const p = PRIORITAS_LIST.find(x => t.includes(x.name.toLowerCase()) || t === x.id);
      if (!p) { await botSay(s, 'Pilih salah satu prioritas di bawah ya.', 400); return setChips(s, prioritasChips()); }
      d.prioritas = p.id; d.prioritasManual = true;
      await botSay(s, `Prioritas diubah ke ${p.name} ✔`, 400);
      return advance(s, { silent: true });
    }

    if (a === 'confirm') {
      if (YES_RE.test(t) && wordCount(t) <= 3) return submitDraft(s);
      if (NO_RE.test(t) && wordCount(t) <= 3) return showEditMenu(s);
      if (EDIT_RE.test(t) && wordCount(t) <= 6) {
        if (/lokasi|gedung|ruang/.test(t)) return handleAction(s, { type: 'edit', field: 'lokasi' });
        if (/kategori/.test(t)) return handleAction(s, { type: 'edit', field: 'kategori' });
        if (/prioritas/.test(t)) return handleAction(s, { type: 'edit', field: 'prioritas' });
        if (/judul/.test(t)) return handleAction(s, { type: 'edit', field: 'judul' });
        if (/deskripsi|cerita|keterangan/.test(t)) return handleAction(s, { type: 'edit', field: 'deskripsi' });
        return showEditMenu(s);
      }
      await absorbAI(d, text);
      await botSay(s, 'Oke, tambahan informasinya sudah kucatat ✔', 400);
      return advance(s, { silent: true });
    }

    if (a === 'gedung') {
      const pat = getGedungPattern();
      const single = t.match(new RegExp(`^(?:gedung\\s*)?(${pat})$`, 'i'));
      const loc = single ? { gedung: single[1].toUpperCase(), ruangan: null } : detectLocation(text);
      if (loc.gedung) {
        d.gedung = loc.gedung; if (loc.ruangan) d.ruangan = loc.ruangan;
        if (wordCount(text) > 5) await absorbAI(d, text);
        await botSay(s, `Gedung dicatat: ${getGedungName(d.gedung)} ✔`, 350);
        return advance(s);
      }
      if (wordCount(t) > 5 || DAMAGE_RE.test(t)) { await absorbAI(d, text); await botSay(s, 'Tambahan infonya kucatat ✔', 350); return advance(s); }
      await botSay(s, 'Hmm, aku belum mengenali gedung itu. Pilih dari daftar di bawah, atau tulis misalnya "Gedung F" / "F 102" / "AR 201".', 450);
      return setChips(s, [
        ...GEDUNG_LIST.map(g => ({ label: g.name, action: { type: 'pickGedung', id: g.id } })),
        { label: 'Batalkan', action: { type: 'cancel' } },
      ]);
    }

    if (a === 'ruangan') {
      const r = detectRuangan(t, d.gedung);
      if (r) { d.ruangan = r; await botSay(s, `Ruangan dicatat: ${r} ✔`, 350); return advance(s); }
      if (wordCount(t) <= 5 && !DAMAGE_RE.test(t)) {
        d.ruangan = clean.slice(0, 40);
        await botSay(s, `Ruangan dicatat: ${d.ruangan} ✔`, 350);
        return advance(s);
      }
      await absorbAI(d, text);
      await botSay(s, 'Tambahan infonya kucatat ✔', 350);
      return advance(s);
    }

    if (a === 'foto') {
      if (SKIP_RE.test(t) && wordCount(t) <= 4) { d.fotoAsked = true; return advance(s); }
      await absorbAI(d, text);
      await botSay(s, 'Tambahan infonya kucatat ✔', 350);
      return advance(s);
    }

    await absorbAI(d, text);
    return advance(s);
  }

  const kategoriChips = () => ([
    ...KATEGORI_LIST.map(k => ({ label: `${k.icon} ${k.name}`, action: { type: 'pickKategori', id: k.id } })),
    { label: 'Kembali', action: { type: 'backConfirm' } },
  ]);
  const prioritasChips = () => ([
    ...PRIORITAS_LIST.map(p => ({ label: p.name, action: { type: 'pickPrioritas', id: p.id } })),
    { label: 'Kembali', action: { type: 'backConfirm' } },
  ]);

  async function showEditMenu(s) {
    s.awaiting = 'confirm';
    await botSay(s, 'Bagian mana yang mau diubah?', 400);
    setChips(s, [
      { label: 'Lokasi', action: { type: 'edit', field: 'lokasi' } },
      { label: 'Kategori', action: { type: 'edit', field: 'kategori' } },
      { label: 'Prioritas', action: { type: 'edit', field: 'prioritas' } },
      { label: 'Deskripsi', action: { type: 'edit', field: 'deskripsi' } },
      { label: 'Judul', action: { type: 'edit', field: 'judul' } },
      { label: 'Kembali', action: { type: 'backConfirm' } },
    ]);
  }

  async function handleAction(s, a, label) {
    const d = s.draft;
    switch (a.type) {
      case 'status': return listStatus(s, '');
      case 'newReport':
        s.awaiting = 'report';
        await botSay(s, 'Siap! Ceritakan kerusakannya: **apa yang rusak** dan **di mana**. Boleh sekalian lampirkan foto lewat 📎.', 450);
        return;
      case 'cancel': return cancelDraft(s);
      case 'pickGedung':
        if (!d) return;
        if (d.gedung !== a.id) d.ruangan = null;
        d.gedung = a.id;
        return advance(s);
      case 'pickRuangan':
        if (!d) return;
        d.ruangan = a.name;
        return advance(s);
      case 'skipFoto':
        if (!d) return;
        d.fotoAsked = true;
        return advance(s);
      case 'submit': return submitDraft(s);
      case 'editMenu': return showEditMenu(s);
      case 'backConfirm': return advance(s, { silent: true });
      case 'edit':
        if (!d) return;
        if (a.field === 'lokasi') { d.gedung = null; d.ruangan = null; return advance(s); }
        if (a.field === 'kategori') {
          s.awaiting = 'edit-kategori';
          await botSay(s, 'Pilih kategori yang paling sesuai:', 350);
          return setChips(s, kategoriChips());
        }
        if (a.field === 'prioritas') {
          s.awaiting = 'edit-prioritas';
          await botSay(s, 'Pilih tingkat prioritas. Kritis = membahayakan/harus segera ditangani.', 350);
          return setChips(s, prioritasChips());
        }
        if (a.field === 'deskripsi') {
          s.awaiting = 'edit-deskripsi';
          await botSay(s, 'Ketik deskripsi barunya (akan menggantikan yang lama).', 350);
          return setChips(s, [{ label: 'Kembali', action: { type: 'backConfirm' } }]);
        }
        if (a.field === 'judul') {
          s.awaiting = 'edit-judul';
          await botSay(s, 'Ketik judul laporan yang baru.', 350);
          return setChips(s, [{ label: 'Kembali', action: { type: 'backConfirm' } }]);
        }
        return;
      case 'pickKategori':
        if (!d) return;
        d.kategori = a.id; d.kategoriManual = true; refreshAuto(d);
        return advance(s, { silent: true });
      case 'pickPrioritas':
        if (!d) return;
        d.prioritas = a.id; d.prioritasManual = true;
        return advance(s, { silent: true });
      default: return;
    }
  }

  async function cancelDraft(s) {
    s.draft = null; s.awaiting = null;
    await botSay(s, 'Oke, draft laporan dibatalkan. Kalau ada kerusakan lain, ceritakan saja ya.', 450);
    setChips(s, quickStart());
  }

  async function listStatus(s, text) {
    const u = Auth.getUser();
    const mine = MOCK_COMPLAINTS.filter(c => c.userId === u.id);
    const idMatch = String(text).toUpperCase().match(/RPT-\d+/);
    if (idMatch) {
      const c = mine.find(x => x.id === idMatch[0]);
      if (!c) {
        await botSay(s, `Aku tidak menemukan laporan ${idMatch[0]} atas namamu. Cek lagi nomor tiketnya ya.`, 450);
      } else {
        await botSay(s, `Ini status laporan ${c.id}:`, 350);
        addMsg(s, { role: 'bot', type: 'list', ids: [c.id] });
      }
    } else if (mine.length === 0) {
      await botSay(s, 'Kamu belum punya laporan. Ceritakan kerusakan yang kamu temukan, nanti aku bantu buat laporannya.', 450);
    } else {
      const latest = mine.slice(-5).reverse();
      await botSay(s, `Ini ${latest.length} laporan terakhirmu. Ketuk kartu untuk lihat detail, foto, dan bukti perbaikan.`, 450);
      addMsg(s, { role: 'bot', type: 'list', ids: latest.map(c => c.id) });
    }
    setChips(s, quickStart());
  }

  async function submitDraft(s) {
    const d = s.draft;
    if (!d) return;
    const u = Auth.getUser();
    refreshAuto(d);

    const today = new Date().toISOString().split('T')[0];
    const c = {
      id: generateId('RPT'),
      title: escapeHtml(d.judul),
      deskripsi: escapeHtml(d.deskripsi),
      gedung: d.gedung,
      ruangan: escapeHtml(d.ruangan),
      kategori: d.kategori,
      prioritas: d.prioritas,
      status: 'pending',
      userId: u.id, userName: u.name, userRole: u.role,
      petugasId: null, petugasName: null,
      tanggal: today, updatedAt: today, createdAt: new Date().toISOString(),
      foto: [...d.foto],
      fotoValidasi: [],
      komentar: [],
      estimasiSelesai: null,
      aiSuggestion: aiGenerateSuggestion(d.kategori, d.deskripsi),
      ai_auto_category: true,
      source: 'chatbot',
      chatSessionId: s.id,
      chatTranscript: d.transcript.slice(-40).map(m => ({ ...m, text: String(m.text).slice(0, 300) })),
    };
    MOCK_COMPLAINTS.push(c);

    MOCK_USERS.filter(x => x.role === 'admin').forEach(a => {
      pushNotif(a.id, `Laporan baru ${c.id}: "${c.title}" dari ${escapeHtml(u.name)} menunggu validasi`, 'new_report', c.id, 'new');
    });
    Store.save();

    s.draft = null; s.awaiting = null;
    await botSay(s,
      `✅ Laporan terkirim! Nomor tiketmu **${c.id}**.\n` +
      'Laporan masuk **antrian validasi admin**. Kamu akan dapat kabar di chat ini (dan di menu Notifikasi) saat laporan divalidasi, dikerjakan, dan selesai, lengkap dengan foto bukti perbaikannya.', 600);
    addMsg(s, { role: 'bot', type: 'list', ids: [c.id] });
    setChips(s, quickStart());
    Toast.show(`Laporan ${c.id} masuk antrian validasi admin`, 'success');
  }

  // ---------------------------------------------------------------
  // Foto
  // ---------------------------------------------------------------
  function attach(fileList) {
    const s = active();
    if (!s || !fileList || !fileList.length) return;
    const files = Array.from(fileList);
    setChips(s, []);
    chain = chain.then(() => doAttach(s, files)).catch(err => { console.error(err); Toast.show('Gagal memproses foto', 'error'); });
  }

  async function doAttach(s, files) {
    const have = s.draft ? s.draft.foto.length : 0;
    const cap = PHOTO_MAX_COUNT - have;
    if (cap <= 0) {
      Toast.show(`Maks. ${PHOTO_MAX_COUNT} foto per laporan.`, 'warning');
      if (s.draft) setChips(s, s.chips);
      return;
    }
    const done = [];
    for (const f of files.slice(0, cap)) {
      try { done.push(await processPhotoFile(f)); }
      catch (e) { Toast.show(e.message, 'error'); }
    }
    if (files.length > cap) Toast.show(`Hanya ${cap} foto yang diterima (maks. ${PHOTO_MAX_COUNT}).`, 'warning');
    if (!done.length) return;

    const hadDraft = !!s.draft;
    if (!hadDraft) { s.draft = newDraft(''); s.draft.fotoAsked = true; }
    const d = s.draft;
    done.forEach(p => { d.foto.push(p.full); d.fotoThumbs.push(p.thumb); });
    d.transcript.push({ role: 'user', text: `[melampirkan ${done.length} foto]`, time: nowTime() });
    if (s.title === 'Percakapan baru') s.title = 'Laporan dengan foto';
    addMsg(s, { role: 'user', type: 'photos', thumbs: done.map(p => p.thumb) });

    if (!hadDraft || d.deskripsi.trim().length < 8) {
      s.awaiting = 'deskripsi';
      await botSay(s, 'Foto diterima 📸 Sekarang ceritakan **apa yang rusak** dan **di mana** ya.', 450);
      return setChips(s, [{ label: 'Batalkan', action: { type: 'cancel' } }]);
    }
    if (s.awaiting === 'foto') {
      d.fotoAsked = true;
      await botSay(s, `Foto ditambahkan (${d.foto.length}/${PHOTO_MAX_COUNT}) ✔` + (d.foto.length < PHOTO_MAX_COUNT ? ' Mau tambah satu lagi, atau lanjut?' : ''), 400);
      return setChips(s, [{ label: 'Lanjut ➡️', action: { type: 'skipFoto' } }]);
    }
    await botSay(s, `Foto ditambahkan (${d.foto.length}/${PHOTO_MAX_COUNT}) ✔`, 400);
    return advance(s, { silent: true });
  }

  // ---------------------------------------------------------------
  // Sinkron notifikasi -> pesan di chat
  // ---------------------------------------------------------------
  function syncNotifs() {
    const u = Auth.getUser();
    const s = active();
    if (!u || !s) return false;
    const items = MOCK_NOTIFICATIONS.filter(n => n.userId === u.id && n.complaintId && !n.inChat);
    if (!items.length) return false;

    if (s.messages.length === 0) {
      s.title = 'Kabar terbaru laporanmu';
      s.messages.push({
        id: 'M' + uid(), role: 'bot', type: 'text', time: nowTime(),
        text: `Halo ${u.name.split(' ')[0]}! Ada kabar terbaru untuk laporanmu 👇`,
      });
    }
    items.forEach(n => {
      s.messages.push({
        id: 'M' + uid(), role: 'bot', type: 'notif', kind: n.kind || 'info',
        html: n.message, complaintId: n.complaintId,
        time: n.ts ? new Date(n.ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : nowTime(),
      });
      n.inChat = true;
      n.read = true;
    });
    s.updatedAt = Date.now();
    if (!s.draft) s.chips = quickStart();
    persist();
    Store.save();
    return true;
  }

  // ---------------------------------------------------------------
  // Tampilan
  // ---------------------------------------------------------------
  function fmtText(text) {
    return escapeHtml(text).replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }

  const botAvatar = `<div class="cavatar">${Icons.ai}</div>`;
  const wrapBot = (inner, time) => `<div class="cmsg bot">${botAvatar}<div class="cbody">${inner}<div class="ctime">${time || ''}</div></div></div>`;
  const wrapUser = (inner, time) => `<div class="cmsg user"><div class="cbody">${inner}<div class="ctime">${time || ''}</div></div></div>`;

  function progressHtml(c) {
    if (c.status === 'rejected') return '<div class="cc-rejected">Laporan ditolak admin</div>';
    const steps = [
      ['pending', 'Validasi Awal'],
      ['process', 'Dikerjakan'],
      ['waiting_admin', 'Validasi Hasil'],
      ['done', 'Selesai'],
    ];
    const idx = steps.findIndex(x => x[0] === c.status);
    return `<div class="cc-steps">${steps.map((st, i) =>
      `<div class="cc-step ${i <= idx ? 'on' : ''}"><i></i><span>${st[1]}</span></div>`).join('')}</div>`;
  }

  function complaintCardHtml(id) {
    const c = MOCK_COMPLAINTS.find(x => x.id === id);
    if (!c) return '<div class="cc-card gone">Laporan ini sudah tidak tersedia atau terhapus otomatis setelah 30 hari di Riwayat.</div>';
    return `
      <div class="cc-card" style="--status-color:${getStatusColor(c.status)}" onclick="App.viewComplaint('${c.id}')">
        <div class="cc-top"><code>${c.id}</code>${StatusBadge(c.status)}</div>
        <div class="cc-title">${c.title}</div>
        <div class="cc-meta">${Icons.location} ${escapeHtml(getGedungName(c.gedung))}, ${escapeHtml(c.ruangan)} ${PriorityBadge(c.prioritas)}</div>
        ${progressHtml(c)}
        <div class="cc-more">Ketuk untuk detail ›</div>
      </div>`;
  }

  function confirmCardHtml(sn) {
    const thumbs = (sn.thumbs || []).map(t => `<img src="${t}" alt="Foto kerusakan" />`).join('');
    return `
      <div class="cc-card confirm">
        <div class="cc-top"><span class="cc-label">Ringkasan laporan</span>${PriorityBadge(sn.prioritas)}</div>
        <div class="cc-title">${escapeHtml(sn.judul)}</div>
        <dl class="cc-dl">
          <dt>Lokasi</dt><dd>${escapeHtml(sn.lokasi)}</dd>
          <dt>Kategori</dt><dd>${escapeHtml(sn.kategori)}</dd>
          <dt>Deskripsi</dt><dd>${escapeHtml(sn.deskripsi)}</dd>
        </dl>
        ${thumbs ? `<div class="cc-thumbs">${thumbs}</div>` : ''}
      </div>`;
  }

  function notifHtml(m) {
    const c = MOCK_COMPLAINTS.find(x => x.id === m.complaintId);
    const icons = { new: '📋', verified: '✅', rejected: '❌', assigned: '👷', process: '🔧', waiting_admin: '🔍', done: '🎉' };
    let proof = '';
    let actions = c ? `<button class="cc-btn" onclick="App.viewComplaint('${c.id}')">Lihat detail</button>` : '';
    if (m.kind === 'done' && c) {
      if (c.fotoValidasi && c.fotoValidasi.length) {
        proof = `<div class="cc-proof-label">Bukti perbaikan</div><div class="cc-thumbs proof">${c.fotoValidasi.map(f => `<img src="${f}" alt="Bukti perbaikan" onclick="Chat.zoom(this.src)" />`).join('')}</div>`;
      }
      if (!c.rating) actions += `<button class="cc-btn primary" onclick="App.openRating('${c.id}')">⭐ Beri penilaian</button>`;
    }
    return `
      <div class="cc-card notif ${m.kind || ''}">
        <div class="cc-notif-head">${icons[m.kind] || '🔔'} <span>Pembaruan laporan</span></div>
        <div class="cc-notif-text">${m.html}</div>
        ${proof}
        <div class="cc-actions">${actions}</div>
      </div>`;
  }

  function msgHtml(m) {
    if (m.role === 'user') {
      if (m.type === 'photos') {
        return wrapUser(`<div class="cbubble photos">${m.thumbs.map(t => `<img src="${t}" alt="Foto lampiran" onclick="Chat.zoom(this.src)" style="cursor:pointer" />`).join('')}</div>`, m.time);
      }
      return wrapUser(`<div class="cbubble">${fmtText(m.text)}</div>`, m.time);
    }
    switch (m.type) {
      case 'confirm': return wrapBot(confirmCardHtml(m.snapshot), m.time);
      case 'list': return wrapBot(m.ids.map(complaintCardHtml).join(''), m.time);
      case 'notif': return wrapBot(notifHtml(m), m.time);
      default: return wrapBot(`<div class="cbubble">${fmtText(m.text)}</div>`, m.time);
    }
  }

  const EXAMPLES = [
    'Lampu ruang F 102 mati sejak kemarin',
    'AC di ruang AR 201 bocor dan tidak dingin',
    'Proyektor ruang KB 101 mati total',
    'Cek status laporan saya',
  ];

  function welcomeHtml() {
    const first = Auth.getUser().name.split(' ')[0];
    const ex = EXAMPLES;
    return `
      <div class="chat-welcome">
        <div class="cw-logo">${Icons.ai}</div>
        <h2>Halo, ${escapeHtml(first)}! Ada fasilitas kampus yang rusak?</h2>
        <p>Ceritakan saja lewat chat, tanpa isi form. SIFA yang melengkapi datanya, lalu laporanmu masuk antrian validasi admin.</p>
        <div class="cw-examples">
          ${ex.map((e, i) => `<button onclick="Chat.example(${i})">${escapeHtml(e)}</button>`).join('')}
        </div>
        <small>📎 Kamu juga bisa melampirkan foto kerusakan (maks. ${PHOTO_MAX_COUNT} foto, ${PHOTO_MAX_SIZE_MB} MB per foto)</small>
      </div>`;
  }

  // Ringkasan sambutan untuk widget (ruang sempit)
  function welcomeCompactHtml() {
    const first = Auth.getUser().name.split(' ')[0];
    const ex = EXAMPLES.slice(0, 3);
    return `
      <div class="wgt-welcome">
        <div class="wgt-logo">${Icons.ai}</div>
        <h3>Halo, ${escapeHtml(first)}!</h3>
        <p>Ceritakan fasilitas kampus yang rusak, SIFA bantu buatkan laporannya.</p>
        <div class="wgt-examples">
          ${ex.map((e, i) => `<button onclick="Chat.example(${i})">${escapeHtml(e)}</button>`).join('')}
        </div>
        <small>📎 Bisa lampirkan foto (maks. ${PHOTO_MAX_COUNT} foto).</small>
      </div>`;
  }

  // Chat bisa tampil di 2 tempat sekaligus: halaman penuh "Chat Pengaduan" dan widget melayang.
  // Keduanya memakai sesi percakapan yang sama.
  const SURFACES = [
    { thread: 'chat-thread', chips: 'chat-chips', input: 'chat-input', compact: false },
    { thread: 'wgt-thread',  chips: 'wgt-chips',  input: 'wgt-input',  compact: true  },
  ];

  function placeholderFor(s, compact) {
    if (compact) {
      return {
        gedung: 'Ketik nama gedung...',
        ruangan: 'Ketik ruangan (mis. F 101)...',
        foto: 'Foto lewat 📎 atau ketik "lewati"',
        confirm: 'Ketik "kirim" untuk mengirim...',
        'edit-deskripsi': 'Ketik deskripsi baru...',
        'edit-judul': 'Ketik judul baru...',
      }[s.awaiting] || 'Ceritakan kerusakannya...';
    }
    return {
      gedung: 'Pilih gedung di atas, atau ketik (mis. "Gedung F")...',
      ruangan: 'Pilih ruangan di atas, atau ketik nama/nomor ruangan (mis. "F 101")...',
      foto: 'Lampirkan foto lewat 📎, atau ketik "lewati"...',
      confirm: 'Ketik "kirim" untuk mengirim, atau tambahkan info...',
      'edit-deskripsi': 'Ketik deskripsi baru...',
      'edit-judul': 'Ketik judul baru...',
    }[s.awaiting] || 'Ceritakan kerusakan yang kamu temukan...';
  }

  function paintThread() {
    const s = active();
    if (!s) return;
    SURFACES.forEach(sf => {
      const el = document.getElementById(sf.thread);
      if (!el) return;
      let html = s.messages.length === 0
        ? (sf.compact ? welcomeCompactHtml() : welcomeHtml())
        : s.messages.map(msgHtml).join('');
      if (typingSessionId === s.id) {
        html += `<div class="cmsg bot">${botAvatar}<div class="cbody"><div class="cbubble typing"><i></i><i></i><i></i></div></div></div>`;
      }
      el.innerHTML = html;
      el.scrollTop = el.scrollHeight;
      const input = document.getElementById(sf.input);
      if (input) input.placeholder = placeholderFor(s, sf.compact);
    });
  }

  function paintChips() {
    const s = active();
    if (!s) return;
    SURFACES.forEach(sf => {
      const el = document.getElementById(sf.chips);
      if (!el) return;
      el.innerHTML = (s.chips || []).map((c, i) => `<button class="chat-chip" onclick="Chat.chip(${i})">${escapeHtml(c.label)}</button>`).join('');
      el.classList.toggle('empty', !(s.chips && s.chips.length));
    });
  }

  function paintHistory() {
    const el = document.getElementById('chat-history-list');
    if (!el) return;
    const list = sessions().filter(s => s.messages.length > 0 || s.id === activeId)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    el.innerHTML = list.map(s => {
      const reports = s.messages.filter(m => m.type === 'list' && m.role === 'bot').length;
      return `
        <div class="ch-item ${s.id === activeId ? 'active' : ''}" onclick="Chat.openSession('${s.id}')">
          <div class="ch-info">
            <div class="ch-title">${escapeHtml(s.title)}</div>
            <div class="ch-sub">${timeAgo(new Date(s.updatedAt).toISOString())}${s.draft ? ' · <b>draft</b>' : ''}${reports ? ` · ${reports} laporan` : ''}</div>
          </div>
          <button class="ch-del" title="Hapus percakapan" onclick="event.stopPropagation(); Chat.deleteSession('${s.id}')">${Icons.trash}</button>
        </div>`;
    }).join('') || '<p class="ch-empty">Belum ada riwayat</p>';
  }

  function paintAll() { paintHistory(); paintThread(); paintChips(); }

  // ---------------------------------------------------------------
  // API publik
  // ---------------------------------------------------------------
  function renderPage() {
    return `
      <div class="chat-page ${historyOpen ? 'history-open' : ''}" id="chat-page">
        <aside class="chat-history">
          <button class="chat-new" onclick="Chat.startNew()">${Icons.plus} Chat baru</button>
          <div class="ch-label">Riwayat chat</div>
          <div class="ch-list" id="chat-history-list"></div>
        </aside>
        <section class="chat-main" id="chat-drop">
          <div class="chat-toolbar">
            <button class="btn-icon chat-history-toggle" onclick="Chat.toggleHistory()" title="Riwayat chat">${Icons.menu}</button>
            <div class="chat-toolbar-title">
              <strong>SIFA</strong><span>Asisten pengaduan fasilitas UMY</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="Chat.startNew()">${Icons.plus} Chat baru</button>
          </div>
          <div class="chat-thread" id="chat-thread"></div>
          <div class="chat-chips empty" id="chat-chips"></div>
          <div class="chat-composer">
            <input type="file" id="chat-file" accept="image/*" multiple hidden />
            <button class="chat-attach" id="chat-attach" title="Lampirkan foto (maks. ${PHOTO_MAX_COUNT})">📎</button>
            <textarea id="chat-input" rows="1" placeholder="Ceritakan kerusakan yang kamu temukan..."></textarea>
            <button class="chatbot-send" id="chat-send" title="Kirim">${Icons.send}</button>
          </div>
        </section>
      </div>`;
  }

  function mount() {
    ensureActive();
    syncNotifs();
    paintAll();

    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send');
    const fileInput = document.getElementById('chat-file');
    const attachBtn = document.getElementById('chat-attach');
    const drop = document.getElementById('chat-drop');

    const submit = () => {
      const v = input.value;
      if (!v.trim()) return;
      input.value = ''; autosize(input);
      send(v);
    };
    const autosize = (el) => { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    input.addEventListener('input', () => autosize(input));
    sendBtn.addEventListener('click', submit);
    attachBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => { attach(fileInput.files); fileInput.value = ''; });

    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragging'); });
    drop.addEventListener('dragleave', (e) => { if (e.target === drop) drop.classList.remove('dragging'); });
    drop.addEventListener('drop', (e) => {
      e.preventDefault(); drop.classList.remove('dragging');
      if (e.dataTransfer?.files?.length) attach(e.dataTransfer.files);
    });
    input.focus();
  }

  function refresh() {
    if (!document.getElementById('chat-thread') && !document.getElementById('wgt-thread')) return;
    syncNotifs();
    paintAll();
  }

  function focusInput() {
    const el = document.getElementById('chat-input') || document.getElementById('wgt-input');
    if (el) el.focus();
  }

  // Dipakai widget: siapkan sesi aktif, masukkan kabar terbaru, lalu gambar ulang
  function prepare() { ensureActive(); syncNotifs(); paintAll(); }

  // Jumlah kabar laporan yang belum masuk ke percakapan (untuk badge widget)
  function pendingCount() {
    const u = Auth.getUser();
    if (!u) return 0;
    return MOCK_NOTIFICATIONS.filter(n => n.userId === u.id && n.complaintId && !n.inChat).length;
  }

  function chip(i) {
    const s = active();
    const c = s && s.chips[i];
    if (c) send(c.label, c.action);
  }

  function example(i) { send(EXAMPLES[i]); }

  function startNew() {
    const s = active();
    if (s && s.messages.length === 0) { focusInput(); return; }
    newSession(); historyOpen = false;
    document.getElementById('chat-page')?.classList.remove('history-open');
    paintAll(); persist();
    focusInput();
  }

  function openSession(id) {
    activeId = id; historyOpen = false;
    document.getElementById('chat-page')?.classList.remove('history-open');
    paintAll();
  }

  function deleteSession(id) {
    const s = sessions().find(x => x.id === id);
    if (!s) return;
    if (!confirm('Hapus percakapan ini dari riwayat? Laporan yang sudah terkirim tidak ikut terhapus.')) return;
    const list = sessions();
    list.splice(list.indexOf(s), 1);
    if (activeId === id) { activeId = null; ensureActive(); }
    persist(); paintAll();
  }

  function toggleHistory() {
    historyOpen = !historyOpen;
    document.getElementById('chat-page')?.classList.toggle('history-open', historyOpen);
  }

  function zoom(src) {
    Modal.open(`<div class="modal-header"><h2 class="modal-title">Pratinjau Foto</h2><button class="modal-close" onclick="Modal.close()">${Icons.x}</button></div><div class="modal-body"><img src="${src}" alt="Pratinjau foto" style="width:100%;border-radius:12px" /></div>`);
  }

  load();
  window.addEventListener('storage', (e) => { if (e.key === KEY) load(); });

  return { renderPage, mount, refresh, prepare, pendingCount, reset, clearAll, send, attach, chip, example, startNew, openSession, deleteSession, toggleHistory, zoom };
})();

