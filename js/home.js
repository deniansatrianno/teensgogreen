let currentUser = null;
    let pendingProgram = null; // program yang mau diikuti sebelum login

    // ============================================================
    // TOAST
    // ============================================================
    function showToast(type, title, msg, dur = 3500) {
      const icons = { error: '🔒', success: '✅', info: 'ℹ️' };
      const el = document.createElement('div');
      el.className = `toast toast-${type}`;
      el.innerHTML = `<span class="toast-icon">${icons[type] || '💬'}</span><div class="toast-body"><div class="toast-title">${title}</div><div class="toast-msg">${msg}</div></div><button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
      document.getElementById('toast-container').appendChild(el);
      setTimeout(() => { el.classList.add('toast-out'); setTimeout(() => el.remove(), 300); }, dur);
    }

    // ============================================================
    // STATS
    // ============================================================
    async function loadUserCount() {
  try {
    // Ambil data dari server lokal Node.js lo
    const response = await fetch('http://localhost:3000/stats');
    const data = await response.json();

    if (data) {
      // s1: Total semua user (relawan)
      updateDisplay('s1', data.length);
      
      // s4: Total sekolah yang unik (tidak duplikat)
      const totalSekolah = [...new Set(data.map(i => i.sekolah?.toLowerCase().trim()).filter(Boolean))].length;
      updateDisplay('s4', totalSekolah);
      
      // s3: Total kota yang unik (tidak duplikat)
      const totalKota = [...new Set(data.map(i => i.kota?.toLowerCase().trim()).filter(Boolean))].length;
      updateDisplay('s3', totalKota);
    }
  } catch (err) {
    console.error("Gagal memuat statistik:", err);
  }
}

    function updateDisplay(id, v) { const el = document.getElementById(id); if (el) el.textContent = v.toLocaleString('id-ID'); }
    
    // ============================================================
    // AUTH
    // ============================================================
    // GANTI BLOK sb.auth.onAuthStateChange JADI INI:
function checkSession() {
const params = new URLSearchParams(window.location.search);
const googleUser = params.get('google_user');
if (googleUser) {
  const user = JSON.parse(decodeURIComponent(googleUser));
  localStorage.setItem('user_session', JSON.stringify(user));
  window.history.replaceState({}, '', 'home.html');
}
  const pending = localStorage.getItem('pending_program');
if (pending) { pendingProgram = pending; localStorage.removeItem('pending_program'); }
    const savedUser = localStorage.getItem('user_session');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showUserPill(currentUser);
    } else {
        currentUser = null;
        showAuthButtons();
    }
}

    async function showUserPill(user) {
  // GANTI: Nggak perlu fetch ke Supabase lagi. 
  // Langsung ambil 'nama' dari data user yang dikirim backend.
  const nama = user.nama || user.email.split('@')[0];
  
  // Tampilkan nama di UI
  document.getElementById('user-name-display').textContent = nama;
  // Tambahin ini setelah set nama user
const initials = (nama || 'A').charAt(0).toUpperCase();
document.getElementById('nav-avatar-initials').textContent = initials;

// Kalau ada foto profil dari localStorage/data user:
// const img = document.getElementById('nav-avatar-img');
// if (user.foto) img.src = user.foto;
  
  // Atur visibilitas tombol
  document.getElementById('user-pill').style.display = 'flex';
  document.getElementById('auth-buttons').style.display = 'none';
  document.getElementById('btn-notif').style.display = 'flex';
  document.getElementById('btn-dm').style.display = 'flex';
  document.getElementById('btn-badge').style.display = 'flex';
  const heroCta = document.getElementById('hero-cta-buttons');
if (heroCta) heroCta.style.display = 'none';
updateBadgeCountDot();
  
  // Jalankan fungsi pendukung[cite: 2]
  renderNotif();
  renderDmBadge();
  
  // Logika pending program tetap sama[cite: 2]
  if (pendingProgram) {
    const pn = pendingProgram; 
    pendingProgram = null;
    setTimeout(() => bukaModalProgram(pn), 600);
  }
}

    function showAuthButtons() {
      
      document.getElementById('user-pill').style.display = 'none';
      document.getElementById('auth-buttons').style.display = 'flex';
      document.getElementById('btn-notif').style.display = 'none';
      document.getElementById('btn-dm').style.display = 'none';
      const heroCta = document.getElementById('hero-cta-buttons');
if (heroCta) heroCta.style.display = '';
      document.getElementById('inbox-panel').classList.remove('open');
    }

   async function logoutUser() {
  // ✅ FIX: Dialog konfirmasi sebelum logout
  showLogoutConfirm();
}

function showLogoutConfirm() {
  // Buat modal konfirmasi kalau belum ada
  let modal = document.getElementById('modal-logout-confirm');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-logout-confirm';
    modal.style.cssText = `
      position:fixed;inset:0;background:rgba(0,0,0,.5);
      backdrop-filter:blur(6px);z-index:9999;
      display:flex;align-items:center;justify-content:center;
      animation:fadeIn .2s ease;
    `;
    modal.innerHTML = `
      <div style="
        background:var(--card,#fff);border-radius:20px;
        padding:32px 28px;max-width:360px;width:90%;
        box-shadow:0 20px 60px rgba(0,0,0,.2);
        text-align:center;animation:slideUp .25s ease;
      ">
        <div style="font-size:48px;margin-bottom:16px">👋</div>
        <h3 style="font-size:1.15rem;font-weight:800;color:var(--text,#111);margin-bottom:8px">
          Yakin ingin keluar?
        </h3>
        <p style="font-size:13px;color:var(--muted,#666);line-height:1.6;margin-bottom:24px">
          Kamu akan keluar dari akun ini.<br>Progress kuis dan misi tetap tersimpan ya!
        </p>
        <div style="display:flex;gap:10px;justify-content:center">
          <button id="btn-cancel-logout"
            style="flex:1;padding:11px 20px;border-radius:12px;border:1.5px solid var(--border,#e5e7eb);
            background:transparent;font-size:13px;font-weight:600;cursor:pointer;color:var(--text,#111);
            font-family:inherit;transition:all .15s"
            onmouseover="this.style.background='var(--accent,#f9fafb)'"
            onmouseout="this.style.background='transparent'"
            onclick="document.getElementById('modal-logout-confirm').remove()">
            Batal
          </button>
          <button id="btn-confirm-logout"
            style="flex:1;padding:11px 20px;border-radius:12px;border:none;
            background:#e53e3e;color:#fff;font-size:13px;font-weight:700;
            cursor:pointer;font-family:inherit;transition:all .15s"
            onmouseover="this.style.background='#c53030'"
            onmouseout="this.style.background='#e53e3e'"
            onclick="doLogout()">
            Ya, Keluar
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    // Tutup kalau klik backdrop
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  }
}

async function doLogout() {
  const modal = document.getElementById('modal-logout-confirm');
  if (modal) modal.remove();

  // Hapus semua key user-specific
  const keysToRemove = ['user_session', 'notifs', 'tgg_notif'];
  keysToRemove.forEach(key => localStorage.removeItem(key));

  const allKeys = Object.keys(localStorage);
  allKeys.forEach(key => {
    if (key.startsWith('misi_') || key.startsWith('upload_preview_')) {
      localStorage.removeItem(key);
    }
  });

  currentUser = null;
  showToast('info', 'Sampai jumpa!', 'Kamu berhasil keluar dari akun.');
  setTimeout(() => location.reload(), 1100);
}

    // ============================================================
    // IKUT PROGRAM — LOGIN GATE
    // ============================================================
    const PROG_EMOJI = { 'Tanam Pohon': '🌳', 'Daur Ulang': '♻️', 'Energi Bersih': '⚡', 'Jaga Laut': '🌊' };


    // ============================================================
    // DAFTAR
    // ============================================================
    async function submitDaftar() {
  const nama = document.getElementById('d-nama').value.trim();
  const email = document.getElementById('d-email').value.trim();
  const pass = document.getElementById('d-password').value;
  const sekolah = document.getElementById('d-sekolah').value.trim();
  const kota = document.getElementById('d-kota').value;

  // ✅ Validasi dulu
  if (!nama || !email || !pass || !sekolah || !kota) {
    showToast('error', 'Data kurang', 'Semua field harus diisi!');
    return;
  }

  try {
    const res = await fetch('http://localhost:3000/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama, email, password: pass, sekolah, kota })
    });

    // Hapus data akun lama dulu
const allKeys = Object.keys(localStorage);
allKeys.forEach(key => {
  if (key.startsWith('misi_') || key.startsWith('upload_preview_')) {
    localStorage.removeItem(key);
  }
});
['notifs', 'tgg_notif', 'badge_riwayat', 'my_badges', 'my_poin', 'dm_list']
  .forEach(key => localStorage.removeItem(key));

    const data = await res.json();

    // ✅ Cek error dari server dulu
    if (!res.ok) {
      const pesanError = data.error || '';
      if (pesanError.includes('Duplicate entry')) {
        showToast('error', 'Email udah kepake!', 'Coba pakai email lain atau langsung login aja.');
      } else {
        showToast('error', 'Gagal daftar', pesanError || 'Ada error di server.');
      }
      return;
    }

    if (data.success) {
      showToast('success', 'Berhasil daftar! 🌱', 'Selamat datang di Gerakan Remaja Hijau!');

      const userSession = { nama, email, sekolah, kota };
      ['badge_riwayat', 'my_badges', 'my_poin', 'notif_list', 'dm_list']
        .forEach(key => localStorage.removeItem(key));
      localStorage.setItem('user_session', JSON.stringify(userSession));
      currentUser = userSession;

      if (typeof showUserPill === 'function') showUserPill(userSession);
      closeModal('daftar');
      if (typeof loadUserCount === 'function') loadUserCount();
    }
  } catch (err) {
    showToast('error', 'Server mati', 'Nyalain Node.js dulu bos!');
  }
}

    // ============================================================
    // LOGIN
    // ============================================================
    async function submitLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass = document.getElementById('l-password').value;
  const btn = document.getElementById('btn-login');
  
  if (!email || !pass) { 
    showToast('error', 'Data kurang', 'Isi email dan password dulu!'); 
    return; 
  }

  btn.disabled = true; btn.textContent = 'Memproses...';

  try {
    const response = await fetch('http://localhost:3000/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: pass })
    });

    const result = await response.json();

    // Hapus data akun lama dulu
const allKeys = Object.keys(localStorage);
allKeys.forEach(key => {
  if (key.startsWith('misi_') || key.startsWith('upload_preview_')) {
    localStorage.removeItem(key);
  }
});
['notifs', 'tgg_notif', 'badge_riwayat', 'my_badges', 'my_poin', 'dm_list']
  .forEach(key => localStorage.removeItem(key));

    if (result.success) {
      showToast('success', 'Berhasil masuk! 🌿', `Halo ${result.user.nama}`);
      ['badge_riwayat', 'my_badges', 'my_poin', 'notif_list', 'dm_list']
    .forEach(key => localStorage.removeItem(key));
      // Simpan session sederhana
      localStorage.setItem('user_session', JSON.stringify(result.user));
      currentUser = result.user;
      
      showUserPill(result.user); // Update UI biar tombol login ilang
      setTimeout(() => { closeModal('login'); }, 900);
    } else {
      showToast('error', 'Login gagal', result.message);
      btn.disabled = false; btn.textContent = 'Masuk Sekarang 🌿';
    }
  } catch (err) {
    showToast('error', 'Server mati', 'Nyalakan Node.js lo dulu bos!');
    btn.disabled = false; btn.textContent = 'Masuk Sekarang 🌿';
  }
}

    function showErrBox(title, msg) {
      const eb = document.getElementById('login-error-box');
      document.getElementById('login-err-title').textContent = title;
      document.getElementById('login-err-msg').textContent = msg;
      eb.style.display = 'flex';
    }

    // ============================================================
    // NOTIFIKASI (localStorage)
    // ============================================================
    const NOTIF_KEY = 'tgg_notif';
    let inboxOpen = false;

    function getNotif() { try { return JSON.parse(localStorage.getItem(NOTIF_KEY)) || []; } catch { return []; } }
    function saveNotif(d) { localStorage.setItem(NOTIF_KEY, JSON.stringify(d)); }

    function addNotif(icon, title, desc) {
      const arr = getNotif();
      arr.unshift({ id: Date.now(), icon, title, desc, time: fmtTime(), read: false });
      saveNotif(arr.slice(0, 40));
      renderNotif();
    }

    function renderNotif() {
      const arr = getNotif();
      const list = document.getElementById('notif-list');
      const badge = document.getElementById('notif-badge');
      const unread = arr.filter(n => !n.read).length;
      badge.textContent = unread > 9 ? '9+' : unread;
      badge.style.display = unread > 0 ? 'flex' : 'none';
      if (!arr.length) { list.innerHTML = '<div class="inbox-empty">📭 Belum ada notifikasi</div>'; return; }
      list.innerHTML = arr.map(n => `
      <div class="inbox-item ${n.read ? '' : 'unread'}" onclick="markNotif(${n.id})">
        <div class="inbox-icon-box">${n.icon || '🌿'}</div>
        <div class="inbox-content">
          <div class="inbox-title">${n.title || n.msg || ''}</div>
          ${n.desc ? `<div class="inbox-desc">${n.desc}</div>` : ''}
          <div class="inbox-time">${n.time}</div>
        </div>
      </div>`).join('');
    }

    function markNotif(id) { const a = getNotif().map(n => n.id === id ? { ...n, read: true } : n); saveNotif(a); renderNotif(); }
    function markAllNotifRead() { saveNotif(getNotif().map(n => ({ ...n, read: true }))); renderNotif(); }
    function clearNotif() { saveNotif([]); renderNotif(); }

    function toggleInbox() {
      inboxOpen = !inboxOpen;
      document.getElementById('inbox-panel').classList.toggle('open', inboxOpen);
      if (inboxOpen) markAllNotifRead();
    }

    document.addEventListener('click', e => {
      const panel = document.getElementById('inbox-panel');
      const btn = document.getElementById('btn-notif');
      if (inboxOpen && !panel.contains(e.target) && !btn.contains(e.target)) { inboxOpen = false; panel.classList.remove('open'); }
    });

    // ============================================================
    // DM SYSTEM (localStorage) — Masuk / Terkirim / Kirim
    // ============================================================
    const DM_KEY = 'tgg_dm_v2';
    let activeDmThread = null;
    const CONTACTS = {
      admin: { name: 'Admin TeensGoGreen', av: '🌿' },
      support: { name: 'Tim Support', av: '🛠️' },
      relawan: { name: 'Koordinator Relawan', av: '🤝' },
      system: { name: 'TeensGoGreen System', av: '🤖' },
    };
    const AUTO_REPLIES = [
      'Terima kasih pesanmu! Tim kami akan segera merespons. 🌿',
      'Halo! Pesan kamu sudah kami terima. Ditunggu ya!',
      'Siap! Kami akan membantu kamu secepatnya. 🌱',
      'Terima kasih sudah menghubungi TeensGoGreen! Kami akan balas dalam 1×24 jam.',
    ];

    function getDm() { try { return JSON.parse(localStorage.getItem(DM_KEY)) || { threads: {}, sent: [] }; } catch { return { threads: {}, sent: [] }; } }
    function saveDm(d) { localStorage.setItem(DM_KEY, JSON.stringify(d)); }

    function renderDmBadge() {
      const dm = getDm();
      const unread = Object.values(dm.threads).reduce((acc, t) => {
        return acc + (t.msgs || []).filter(m => !m.read && m.from !== 'me').length;
      }, 0);
      const badge = document.getElementById('dm-badge');
      badge.textContent = unread > 9 ? '9+' : unread;
      badge.style.display = unread > 0 ? 'flex' : 'none';
    }

    function renderDmMasuk() {
      const dm = getDm();
      const list = document.getElementById('dm-list-masuk');
      const threads = Object.entries(dm.threads);
      if (!threads.length) { list.innerHTML = '<div class="dm-empty"><div class="dm-empty-icon">📭</div>Belum ada pesan masuk</div>'; return; }
      list.innerHTML = threads.map(([key, t]) => {
        const c = CONTACTS[key] || { name: key, av: '👤' };
        const last = t.msgs?.[t.msgs.length - 1];
        const unread = (t.msgs || []).filter(m => !m.read && m.from !== 'me').length;
        return `<div class="dm-list-item ${unread ? 'unread' : ''}" onclick="openDmThread('${key}')">
        <div class="dm-av">${c.av}</div>
        <div class="dm-li-meta">
          <div class="dm-li-from">${c.name}${unread ? ` <span style="font-size:10px;background:#1976d2;color:#fff;border-radius:100px;padding:1px 6px">${unread} baru</span>` : ''}</div>
          <div class="dm-li-prev">${last ? (last.from === 'me' ? 'Kamu: ' : '') + last.text : '-'}</div>
          <div class="dm-li-time">${last?.time || ''}</div>
        </div>
      </div>`;
      }).join('');
    }

    function renderDmTerkirim() {
      const dm = getDm();
      const list = document.getElementById('dm-list-terkirim');
      const sent = (dm.sent || []);
      if (!sent.length) { list.innerHTML = '<div class="dm-empty"><div class="dm-empty-icon">📤</div>Belum ada pesan terkirim</div>'; return; }
      list.innerHTML = sent.map(s => {
        const c = CONTACTS[s.to] || { name: s.to, av: '👤' };
        return `<div class="dm-list-item">
        <div class="dm-av">${c.av}</div>
        <div class="dm-li-meta">
          <div class="dm-li-from">Ke: ${c.name}</div>
          <div class="dm-li-prev">${s.subj ? '[' + s.subj + '] ' : ''} ${s.text}</div>
          <div class="dm-li-time">${s.time}</div>
        </div>
      </div>`;
      }).join('');
    }

    function openDmThread(key) {
      activeDmThread = key;
      const c = CONTACTS[key] || { name: key, av: '👤' };
      document.getElementById('dm-thread-name').textContent = c.name;
      document.getElementById('dm-thread-av').textContent = c.av;
      const dm = getDm();
      if (dm.threads[key]) { dm.threads[key].msgs = dm.threads[key].msgs.map(m => ({ ...m, read: true })); saveDm(dm); }
      renderDmMessages(key);
      document.getElementById('dm-list-masuk').style.display = 'none';
      document.getElementById('dm-thread').style.display = 'flex';
      renderDmBadge(); renderNotif();
    }

    function closeDmThread() {
      activeDmThread = null;
      document.getElementById('dm-list-masuk').style.display = 'block';
      document.getElementById('dm-thread').style.display = 'none';
      renderDmMasuk();
    }

    function renderDmMessages(key) {
      const dm = getDm();
      const msgs = (dm.threads[key]?.msgs || []);
      const el = document.getElementById('dm-msgs');
      const c = CONTACTS[key] || { av: '👤' };
      el.innerHTML = msgs.map(m => `
      <div class="dm-bw ${m.from === 'me' ? 'mine' : ''}">
        ${m.from !== 'me' ? `<div class="dm-av" style="width:30px;height:30px;font-size:14px">${c.av}</div>` : ''}
        <div>
          <div class="dm-bubble">${m.text}</div>
          <div class="dm-bubble-time" style="text-align:${m.from === 'me' ? 'right' : 'left'}">${m.time}</div>
        </div>
      </div>`).join('');
      el.scrollTop = el.scrollHeight;
    }

    function sendDmReply() {
      const box = document.getElementById('dm-reply-txt');
      const text = box.value.trim();
      if (!text || !activeDmThread) return;
      const dm = getDm();
      if (!dm.threads[activeDmThread]) dm.threads[activeDmThread] = { msgs: [] };
      dm.threads[activeDmThread].msgs.push({ from: 'me', text, time: fmtTime(), read: true });
      const target = activeDmThread;
      saveDm(dm);
      box.value = ''; box.style.height = 'auto';
      renderDmMessages(target);
      // Auto reply
      setTimeout(() => {
        const dm2 = getDm();
        const rep = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
        if (!dm2.threads[target]) dm2.threads[target] = { msgs: [] };
        dm2.threads[target].msgs.push({ from: target, text: rep, time: fmtTime(), read: false });
        saveDm(dm2);
        if (activeDmThread === target) renderDmMessages(target);
        renderDmBadge();
        addNotif('✉️', `Balasan dari ${CONTACTS[target]?.name || target}`, rep);
        showToast('info', 'Pesan baru!', `${CONTACTS[target]?.name} membalas pesanmu.`);
      }, 1600);
    }

    function kirimDmBaru() {
      const to = document.getElementById('dm-to').value;
      const subj = document.getElementById('dm-subj').value.trim();
      const body = document.getElementById('dm-body-txt').value.trim();
      if (!to || !body) { showToast('error', 'Belum lengkap', 'Pilih penerima dan tulis pesan dulu!'); return; }
      const dm = getDm();
      const txt = subj ? `[${subj}] ${body}` : body;
      // Simpan ke terkirim
      if (!dm.sent) dm.sent = [];
      dm.sent.unshift({ to, subj, text: body, time: fmtTime() });
      // Simpan ke thread masuk (sebagai pesan keluar)
      if (!dm.threads[to]) dm.threads[to] = { msgs: [] };
      dm.threads[to].msgs.push({ from: 'me', text: txt, time: fmtTime(), read: true });
      saveDm(dm);
      showToast('success', 'Pesan terkirim! ✉️', `Pesanmu ke ${CONTACTS[to]?.name} sudah terkirim.`);
      document.getElementById('dm-to').value = '';
      document.getElementById('dm-subj').value = '';
      document.getElementById('dm-body-txt').value = '';
      // Auto reply
      setTimeout(() => {
        const dm2 = getDm();
        const rep = `Halo! Pesanmu${subj ? ' tentang "' + subj + '"' : ''} sudah kami terima. Tim kami akan merespons secepatnya. 🌿`;
        if (!dm2.threads[to]) dm2.threads[to] = { msgs: [] };
        dm2.threads[to].msgs.push({ from: to, text: rep, time: fmtTime(), read: false });
        saveDm(dm2);
        renderDmBadge();
        addNotif('✉️', `Balasan dari ${CONTACTS[to]?.name || to}`, rep);
        showToast('info', 'Ada balasan!', `${CONTACTS[to]?.name} membalas pesanmu.`);
      }, 2000);
      // Pindah ke tab terkirim
      document.querySelectorAll('.dm-tab').forEach(b => b.classList.remove('active'));
      document.querySelector('.dm-tab:nth-child(2)').classList.add('active');
      switchDmTab('terkirim', document.querySelector('.dm-tab:nth-child(2)'));
    }

    function switchDmTab(tab, btn) {
      document.querySelectorAll('.dm-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('dm-masuk-pane').style.display = 'none';
      document.getElementById('dm-terkirim-pane').style.display = 'none';
      document.getElementById('dm-kirim-pane').style.display = 'none';
      closeDmThread();
      if (tab === 'masuk') { document.getElementById('dm-masuk-pane').style.display = 'flex'; renderDmMasuk(); }
      else if (tab === 'terkirim') { document.getElementById('dm-terkirim-pane').style.display = 'flex'; renderDmTerkirim(); }
      else { document.getElementById('dm-kirim-pane').style.display = 'flex'; }
    }

    // ============================================================
    // UTILS
    // ============================================================
    function fmtTime() { return new Date().toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }); }

    // ============================================================
    // QUIZ
    // ============================================================
    const Qs = [
      { q: "Apa gas utama penyebab efek rumah kaca?", opts: ["Oksigen (O₂)", "Karbon Dioksida (CO₂)", "Nitrogen (N₂)", "Hidrogen (H₂)"], ans: 1, info: "CO₂ adalah gas utama penyebab efek rumah kaca dari pembakaran bahan bakar fosil." },
      { q: "Berapa lama plastik terurai di alam?", opts: ["10 tahun", "50 tahun", "100 tahun", "400–500 tahun"], ans: 3, info: "Plastik bisa bertahan ratusan tahun di lingkungan." },
      { q: "Apa kepanjangan 3R dalam pengelolaan sampah?", opts: ["Reduce, Reuse, Recycle", "Run, Rest, Repeat", "Read, Record, Revise", "Rotate, Renew, Restore"], ans: 0, info: "3R: kurangi, pakai ulang, dan daur ulang." },
      { q: "Lapisan atmosfer yang melindungi bumi dari radiasi UV?", opts: ["Troposfer", "Stratosfer (lapisan ozon)", "Mesosfer", "Termosfer"], ans: 1, info: "Lapisan ozon di stratosfer menyerap radiasi UV dari matahari." },
      { q: "Apa yang dimaksud dengan hujan asam?", opts: ["Hujan pH di atas 7", "Hujan terkontaminasi SO₂ dan NOₓ", "Hujan deras disertai petir", "Hujan di daerah industri"], ans: 1, info: "Hujan asam terbentuk dari polutan SO₂ dan NOₓ yang bereaksi dengan uap air." },
      { q: "Negara dengan hutan hujan tropis terluas di dunia?", opts: ["Indonesia", "Kongo", "Brasil", "India"], ans: 2, info: "Brasil memiliki hutan Amazon, sekitar 5,5 juta km²." },
      { q: "Dampak utama deforestasi terhadap perubahan iklim?", opts: ["Menurunkan suhu bumi", "Meningkatkan penyerapan CO₂", "Melepaskan CO₂ dan mengurangi penyerapan karbon", "Tidak berpengaruh"], ans: 2, info: "Deforestasi melepas karbon tersimpan dan mengurangi kapasitas penyerapan CO₂." },
      { q: "Energi terbarukan yang berasal dari matahari?", opts: ["Batu bara", "Minyak bumi", "Gas alam", "Energi surya"], ans: 3, info: "Energi surya berasal dari sinar matahari yang tidak akan habis." },
    ];
    let qi = 0, score = 0;
    function initQuiz() { 
  qi = 0; score = 0;
  if (!currentUser) {
    // Tampilkan pesan login dulu
    document.getElementById('quiz-header').style.display = 'none';
    document.getElementById('q-bar').parentElement.style.display = 'none';
    document.getElementById('q-text').style.display = 'none';
    document.getElementById('q-options').innerHTML = `
      <div style="text-align:center;padding:20px 0">
        <div style="font-size:48px;margin-bottom:12px">🔒</div>
        <h3 style="font-weight:800;color:var(--text);margin-bottom:8px">Login dulu yuk!</h3>
        <p style="color:var(--muted);font-size:14px;margin-bottom:20px">Kamu harus login untuk bisa ikut kuis dan dapet poin.</p>
        <button class="btn btn-primary" onclick="window.location.href='auth.html'">Login Sekarang 🌿</button>
      </div>
    `;
    return;
  }
  showQ(); 
}
    function showQ() {
      const q = Qs[qi];
      document.getElementById('q-text').textContent = q.q;
      document.getElementById('q-num').textContent = `Soal ${qi + 1} / ${Qs.length}`;
      document.getElementById('q-score').textContent = `Skor: ${score}`;
      document.getElementById('q-bar').style.width = `${((qi + 1) / Qs.length) * 100}%`;
      document.getElementById('q-options').innerHTML = q.opts.map((o, i) => `<button class="option-btn" onclick="answer(${i})">${o}</button>`).join('');
      document.getElementById('q-feedback').style.display = 'none';
      document.getElementById('q-next').style.display = 'none';
      document.getElementById('q-result').style.display = 'none';
      document.getElementById('quiz-header').style.display = 'flex';
    }
    function answer(i) {
      const q = Qs[qi];
      document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);
      const fb = document.getElementById('q-feedback');
      const ok = i === q.ans;
      if (ok) { score++; document.querySelectorAll('.option-btn')[i].classList.add('correct'); fb.style.cssText = 'display:block;background:rgba(34,160,80,.08);border:1px solid rgba(34,160,80,.25);color:#1a5030'; fb.innerHTML = `<strong>✅ Benar!</strong><br><span style="color:var(--muted)">${q.info}</span>`; }
      else { document.querySelectorAll('.option-btn')[i].classList.add('wrong'); document.querySelectorAll('.option-btn')[q.ans].classList.add('correct'); fb.style.cssText = 'display:block;background:rgba(220,60,60,.06);border:1px solid rgba(220,60,60,.2);color:#b83030'; fb.innerHTML = `<strong>❌ Salah!</strong> Jawaban: <span style="color:var(--green);font-weight:700">${q.opts[q.ans]}</span><br><span style="color:var(--muted)">${q.info}</span>`; }
      document.getElementById('q-score').textContent = `Skor: ${score}`;
      if (qi < Qs.length - 1) { document.getElementById('q-next').style.display = 'inline-block'; }
      else { setTimeout(showResult, 900); }
    }
    function nextQuestion() { qi++; showQ(); }
    function showResult() {
      document.getElementById('q-options').innerHTML = '';
      document.getElementById('q-feedback').style.display = 'none';
      document.getElementById('q-next').style.display = 'none';
      document.getElementById('quiz-header').style.display = 'none';
      document.getElementById('q-bar').style.width = '100%';
      const pct = score / Qs.length;
      document.getElementById('q-emoji').textContent = pct === 1 ? '🏆' : pct >= .625 ? '🌱' : '🍂';
      document.getElementById('q-final').textContent = `${pct === 1 ? 'Sempurna!' : pct >= .625 ? 'Bagus sekali!' : 'Terus belajar!'} Skor: ${score}/${Qs.length}`;

      // ✅ FIX: Kasih badge "Juara Kuis" kalau skor sempurna dan sudah login
      if (pct === 1 && currentUser) {
        const QUIZ_BADGE_KEY = 'badge_kuis_sempurna';
        const sudahPunya = localStorage.getItem(QUIZ_BADGE_KEY);
        if (!sudahPunya) {
          // Award badge kuis ke DB
          awardBadgeKuis();
          localStorage.setItem(QUIZ_BADGE_KEY, '1');
          document.getElementById('q-msg').innerHTML = `
            Kamu menjawab semua benar! Pejuang hijau sejati.<br><br>
            <div style="background:rgba(34,160,80,.08);border:1.5px solid rgba(34,160,80,.25);border-radius:12px;padding:14px;margin-top:6px;text-align:center">
              <div style="font-size:32px">🏆</div>
              <div style="font-size:14px;font-weight:800;color:var(--green);margin:6px 0">Badge "Juara Kuis" Didapat!</div>
              <div style="font-size:12px;color:var(--muted)">+20 poin masuk ke akun kamu</div>
            </div>`;
        } else {
          document.getElementById('q-msg').textContent = 'Kamu menjawab semua benar lagi! Keren banget.';
        }
      } else {
        document.getElementById('q-msg').textContent = pct >= .625 ? 'Cukup paham! Terus tingkatkan.' : 'Jangan menyerah, coba lagi!';
      }
      document.getElementById('q-result').style.display = 'block';
    }

    async function awardBadgeKuis() {
      const session = JSON.parse(localStorage.getItem('user_session'));
      if (!session) return;
      try {
        // Tambah poin kuis ke localStorage (20 poin badge juara kuis)
        const poinSekarang = getMyPoin();
        saveMyPoin(poinSekarang + 20);
        addRiwayat('Dapat badge <strong>Juara Kuis</strong> dari skor sempurna kuis!', '🏆');
        addNotif('🏆', 'Badge Juara Kuis!', 'Selamat! Kamu menjawab semua soal dengan benar.');
        updateBadgeCountDot();
        // Kirim ke server
        await fetch('http://localhost:3000/award-badge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: session.id, badge_id: 'kuis', program_nama: 'Kuis Lingkungan' })
        }).catch(() => {});
        showToast('success', '🏆 Badge Juara Kuis!', 'Skor sempurna! +20 poin kamu terima.');
      } catch(e) { console.error('Gagal award badge kuis:', e); }
    }

    function restartQuiz() { initQuiz(); }

    // ============================================================
    // UI HELPERS
    // ============================================================
    function openModal(id) {
      document.getElementById('modal-' + id).classList.add('open');
      if (id === 'badge-collection') {
        renderBadgeKoleksi();
      }
      if (id === 'dm') {
        renderDmMasuk();
        // reset semua pane
        document.getElementById('dm-masuk-pane').style.display = 'flex';
        document.getElementById('dm-terkirim-pane').style.display = 'none';
        document.getElementById('dm-kirim-pane').style.display = 'none';
        document.querySelectorAll('.dm-tab').forEach((b, i) => b.classList.toggle('active', i === 0));
      }
      if (id === 'login') {
        document.getElementById('login-error-box').style.display = 'none';
        document.getElementById('l-password').classList.remove('input-error');
      }
    }
    function closeModal(id) { document.getElementById('modal-' + id).classList.remove('open'); }
    function switchModal(from, to) { closeModal(from); openModal(to); }
    function toggleMenu() { document.getElementById('mobileMenu').classList.toggle('hidden'); }

    function showProgram(id, btn) {
      ['tanam', 'daur', 'energi', 'laut'].forEach(p => { document.getElementById('prog-' + p).style.display = 'none'; });
      document.getElementById('prog-' + id).style.display = 'block';
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }

    async function kirimForm() {
      const nama = document.getElementById('f-nama').value.trim();
      const email = document.getElementById('f-email').value.trim();
      const pesan = document.getElementById('f-pesan').value.trim();

      if (!nama || !email) {
        showToast('error', 'Form belum lengkap', 'Isi nama dan email dulu ya!');
        return;
      }

      try {
        const res = await fetch('http://localhost:3000/pesan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nama, email, pesan })
        });

        const data = await res.json();
        if (data.success) {
          document.getElementById('form-ok').style.display = 'block';
          showToast('success', 'Pesan terkirim! ✅', 'Tim kami akan menghubungimu dalam 2 hari.');
          document.getElementById('f-nama').value = '';
          document.getElementById('f-email').value = '';
          document.getElementById('f-pesan').value = '';
        }
      } catch (err) {
        showToast('error', 'Gagal kirim', 'Pastikan server sedang berjalan!');
      }
    }

    // Tutup modal klik luar
    document.querySelectorAll('.modal-bg').forEach(bg => { bg.addEventListener('click', e => { if (e.target === bg) bg.classList.remove('open'); }); });

    // ============================================================
    // INIT
    // ============================================================
    document.addEventListener('DOMContentLoaded', () => {
      // ✅ FIX: checkSession dulu biar navbar update setelah redirect dari auth.html
      checkSession();
      loadUserCount();
      loadAndRenderPrograms();
      loadAndRenderTips();



      // ✅ FIX: initQuiz setelah checkSession, biar currentUser sudah ke-set
      initQuiz();
      const obs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('show'); }), { threshold: .1 });
      document.querySelectorAll('.fade-up').forEach(el => obs.observe(el));
    });

    async function loadAndRenderTips() {
  try {
    const res = await fetch('http://localhost:3000/tips');
    const tips = await res.json();
    const grid = document.getElementById('tips-grid');
    if (!tips.length) {
      grid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted)">Belum ada tips.</div>';
      return;
    }
    grid.innerHTML = tips.map(t => `
      <div class="tip-card transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-lg rounded-xl">
        <div style="font-weight:700;color:var(--text);margin-bottom:8px">${t.icon || '🌿'} ${t.judul}</div>
        <p style="font-size:13px;color:var(--muted);line-height:1.7">${t.deskripsi || ''}</p>
        ${t.link ? `<a href="${t.link}" style="font-size:12px;color:var(--green);margin-top:8px;display:block">Pelajari lebih lanjut →</a>` : ''}
      </div>
    `).join('');
  } catch(e) {
    document.getElementById('tips-grid').innerHTML =
      '<div style="text-align:center;padding:40px;color:var(--muted)">Gagal memuat tips.</div>';
  }
}
  

    // ============================================================
// IKUT PROGRAM — FULL FLOW (misi → checklist → upload → badge)
// ============================================================
const PROG_DATA = {
  'Tanam Pohon': {
    emoji: '🌳',
    badge: '🏅',
    badgeNama: 'Pejuang Hijau',
    misi: [
      { id: 'tp1', teks: 'Tanam minimal 1 pohon di sekitar rumah atau sekolah', sub: 'Pilih bibit yang cocok dengan iklim lokal' },
      { id: 'tp2', teks: 'Siram pohon setiap hari selama 7 hari', sub: 'Catat pertumbuhan di buku harianmu' },
      { id: 'tp3', teks: 'Ajak 1 teman untuk ikut menanam', sub: 'Semakin banyak yang ikut, semakin baik!' },
      { id: 'tp4', teks: 'Upload foto bukti tanamanmu', sub: 'Foto selfie dengan pohonmu lebih seru' },
    ]
  },
  'Daur Ulang': {
    emoji: '♻️',
    badge: '🥇',
    badgeNama: 'Pahlawan Daur Ulang',
    misi: [
      { id: 'du1', teks: 'Pisahkan sampah organik dan anorganik di rumah', sub: 'Siapkan 2 tempat sampah berbeda' },
      { id: 'du2', teks: 'Buat 1 produk dari barang bekas', sub: 'Contoh: pot dari botol, tas dari koran' },
      { id: 'du3', teks: 'Edukasi 1 anggota keluarga tentang daur ulang', sub: 'Ceritakan dampak positifnya' },
      { id: 'du4', teks: 'Upload foto hasil karya daur ulangmu', sub: 'Tunjukkan kreativitasmu!' },
    ]
  },
  'Energi Bersih': {
    emoji: '⚡',
    badge: '🌟',
    badgeNama: 'Duta Energi Bersih',
    misi: [
      { id: 'ec1', teks: 'Matikan lampu dan elektronik saat tidak digunakan', sub: 'Lakukan selama 5 hari berturut-turut' },
      { id: 'ec2', teks: 'Kurangi penggunaan AC, gunakan kipas atau ventilasi alami', sub: 'Bantu kurangi emisi karbon' },
      { id: 'ec3', teks: 'Cari tahu 1 sumber energi terbarukan di daerahmu', sub: 'Tulis ringkasan singkat temuanmu' },
      { id: 'ec4', teks: 'Upload foto bukti aksi hemat energimu', sub: 'Misalnya: lampu mati, catatan tagihan turun' },
    ]
  },
  'Jaga Laut': {
    emoji: '🌊',
    badge: '🐬',
    badgeNama: 'Penjaga Samudra',
    misi: [
      { id: 'jl1', teks: 'Kurangi penggunaan plastik sekali pakai selama seminggu', sub: 'Bawa tas belanja dan botol minum sendiri' },
      { id: 'jl2', teks: 'Ikut atau inisiasi bersih-bersih pantai / sungai terdekat', sub: 'Minimal 30 menit bersama temanmu' },
      { id: 'jl3', teks: 'Bagikan 1 konten edukasi jaga laut di sosmed', sub: 'Tag @teensgogreen.id agar kita support!' },
      { id: 'jl4', teks: 'Upload foto aksi bersih-bersih atau kontenmu', sub: 'Tunjukkan semangat menjaga lautmu' },
    ]
  }
};

// ============================================================
// LOAD & RENDER PROGRAMS DARI DB
// ============================================================
let ALL_PROGRAMS = []; // cache program dari DB

async function loadAndRenderPrograms() {
  try {
    const res = await fetch('http://localhost:3000/programs');
    const programs = await res.json();
    ALL_PROGRAMS = programs;
    renderProgramCards(programs);
    // tampilkan detail program pertama otomatis
    if (programs.length > 0) renderProgramDetail(programs[0]);
  } catch(e) {
    document.getElementById('program-cards-grid').innerHTML =
      '<div style="color:var(--muted);text-align:center;padding:40px">Gagal memuat program.</div>';
  }
}

function renderProgramCards(programs) {
  const grid = document.getElementById('program-cards-grid');
  if (!programs.length) {
    grid.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted)">Belum ada program.</div>';
    return;
  }
  grid.innerHTML = programs.map((p, i) => {
    const pct = p.target_peserta > 0 ? Math.round((p.peserta / p.target_peserta) * 100) : 0;
    const statusColor = p.status === 'aktif' ? 'var(--green)' : 'rgba(255,140,0,.8)';
   const statusMap = {
  'aktif':   { label: 'AKTIF',   bg: 'var(--green)',           txt: '#fff' },
  'populer': { label: 'POPULER', bg: 'rgba(255,140,0,.15)',    txt: '#b36000' },
  'baru':    { label: 'BARU',    bg: 'rgba(37,99,235,.12)',    txt: '#1d4ed8' },
  'selesai': { label: 'SELESAI', bg: 'rgba(100,100,100,.12)',  txt: '#555' },
};
const s = statusMap[p.status?.toLowerCase()] || statusMap['baru'];
const statusLabel = s.label;
const statusBg = s.bg;
const statusTxt = s.txt;
    return `
    <div class="prog-card" onclick="selectProgram(${p.id})" data-prog-id="${p.id}"
      style="background:#fff;border:2px solid ${i===0?'var(--green)':'var(--border)'};border-radius:20px;padding:26px;cursor:pointer;transition:all .25s;position:relative;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
        <div style="width:52px;height:52px;background:var(--green-light);border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:28px">
          ${p.icon || '🌿'}</div>
        <span style="background:${statusBg};color:${statusTxt};font-size:10px;font-weight:800;padding:4px 10px;border-radius:99px">${statusLabel}</span>
      </div>
      <div style="font-size:1rem;font-weight:800;color:var(--text);margin-bottom:6px">${p.nama}</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:16px;line-height:1.6">${p.deskripsi || ''}</div>
      <div style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:11px;font-weight:700;color:var(--muted)">Progress Peserta</span>
        <span style="font-size:12px;font-weight:800;color:var(--green)">${pct}%</span>
      </div>
      <div class="progress"><div class="progress-fill prog-green" style="width:${pct}%"></div></div>
      <div style="display:flex;gap:12px;margin-top:14px;font-size:11px;color:var(--muted)">
        <span>👥 <strong>${p.peserta || 0}</strong> peserta</span>
        <span>${p.icon || '🌿'} <strong>${p.pohon_ditanam || 0}</strong> aksi</span>
      </div>
    </div>`;
  }).join('');
}

function selectProgram(id) {
  const p = ALL_PROGRAMS.find(x => x.id === id);
  if (!p) return;
  // highlight card aktif
  document.querySelectorAll('.prog-card').forEach(c => {
    c.style.border = '2px solid var(--border)';
  });
  const active = document.querySelector(`[data-prog-id="${id}"]`);
  if (active) active.style.border = '2px solid var(--green)';
  renderProgramDetail(p);
}

function renderProgramDetail(p) {
  const pct = p.target_peserta > 0 ? Math.round((p.peserta / p.target_peserta) * 100) : 0;
  // update PROG_DATA dinamis supaya ikutProgram & shareProgram tetap jalan
  if (!PROG_DATA[p.nama]) {
    PROG_DATA[p.nama] = {
      emoji: p.icon || '🌿',
      badge: '🏅',
      badgeNama: p.nama,
      misi: [
        { id: p.id+'_m1', teks: 'Ikuti kegiatan program '+p.nama, sub: '' },
        { id: p.id+'_m2', teks: 'Upload bukti partisipasimu', sub: '' },
      ]
    };
  }
  document.getElementById('program-detail-content').innerHTML = `
    <div style="display:flex;align-items:flex-start;gap:24px;flex-wrap:wrap">
      <div style="width:72px;height:72px;background:var(--green-light);border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:38px;flex-shrink:0">
        ${p.icon || '🌿'}</div>
      <div style="flex:1;min-width:240px">
        <h3 style="font-size:1.3rem;font-weight:800;color:var(--text);margin-bottom:10px">${p.nama}</h3>
        <p style="font-size:14px;color:var(--muted);line-height:1.75">${p.deskripsi || ''}</p>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;background:var(--accent);border-radius:14px;padding:18px">
      <div style="text-align:center">
        <div style="font-size:1.4rem;font-weight:900;color:var(--green);font-family:'Playfair Display',serif">${p.peserta || 0}</div>
        <div style="font-size:11px;color:var(--muted);font-weight:600;margin-top:2px">Peserta</div>
      </div>
      <div style="text-align:center;border-left:1px solid var(--border);border-right:1px solid var(--border)">
        <div style="font-size:1.4rem;font-weight:900;color:var(--green);font-family:'Playfair Display',serif">${p.pohon_ditanam || 0}</div>
        <div style="font-size:11px;color:var(--muted);font-weight:600;margin-top:2px">Aksi Dilakukan</div>
      </div>
      <div style="text-align:center">
        <div style="font-size:1.4rem;font-weight:900;color:var(--green);font-family:'Playfair Display',serif">${pct}%</div>
        <div style="font-size:11px;color:var(--muted);font-weight:600;margin-top:2px">Target Tercapai</div>
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--muted);margin-bottom:8px">
        <span>Target ${p.target_peserta || 0} peserta</span>
        <span style="color:var(--green)">${pct}% tercapai</span>
      </div>
      <div class="progress" style="height:10px"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button class="btn btn-primary" onclick="ikutProgram('${p.nama}')" style="font-size:13px;padding:10px 22px">${p.icon || '🌿'} Ikut Program Ini</button>
      <button class="btn btn-ghost" onclick="shareProgram('${p.nama}')" style="font-size:13px;padding:10px 22px">📢 Bagikan</button>
    </div>`;
}

// State misi per program (disimpan di localStorage)
function getMisiState(nama) {
  const raw = localStorage.getItem('misi_' + nama);
  return raw ? JSON.parse(raw) : {};
}
function saveMisiState(nama, state) {
  localStorage.setItem('misi_' + nama, JSON.stringify(state));
}
function getUploadState(nama) {
  return localStorage.getItem('upload_preview_' + nama) || null;
}
function saveUploadState(nama, dataUrl) {
  localStorage.setItem('upload_preview_' + nama, dataUrl);
}

let _currentProgNama = null;
let _currentProgStep = 1; // 1=misi, 2=upload, 3=selesai

function ikutProgram(nama) {
  if (!currentUser) {
    pendingProgram = nama;
    document.getElementById('gate-emoji').textContent = (PROG_DATA[nama]?.emoji) || '🌿';
    document.getElementById('gate-program-name').textContent = nama;
    localStorage.setItem('pending_program', nama); // tambah sebelum openModal
    openModal('login-gate');
    return;
  }
  _currentProgNama = nama;
  _currentProgStep = 1;
  bukaModalProgram(nama);
}

function bukaModalProgram(nama) {
  // Buat modal jika belum ada
  let modalEl = document.getElementById('modal-program-flow');
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.className = 'modal-bg';
    modalEl.id = 'modal-program-flow';
    modalEl.innerHTML = '<div class="modal-program-box" id="program-flow-box"></div>';
    modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal('program-flow'); });
    document.body.appendChild(modalEl);
  }
  modalEl.classList.add('open');
  renderProgStep(nama, _currentProgStep);
}

function renderProgStep(nama, step) {
  const data = PROG_DATA[nama];
  if (!data) return;
  const box = document.getElementById('program-flow-box');
  const state = getMisiState(nama);
  const totalMisi = data.misi.length;
  const checkedCount = data.misi.filter(m => state[m.id]).length;
  const pct = Math.round((checkedCount / totalMisi) * 100);
  const uploadPreview = getUploadState(nama);

  const isTanam = nama === 'Tanam Pohon';
  const stepLabels = isTanam
    ? ['Lihat Misi', 'Jumlah Pohon', 'Upload Bukti', 'Selesai!']
    : ['Lihat Misi', 'Upload Bukti', 'Selesai!'];

  // Buat step dots HTML
  const dotsHtml = stepLabels.map((label, i) => {
    const n = i + 1;
    const cls = n < step ? 'done' : n === step ? 'active' : '';
    const lineAfter = i < stepLabels.length - 1
      ? `<div class="prog-step-line ${n < step ? 'done' : ''}"></div>`
      : '';
    return `<div class="prog-step-dot ${cls}">${n < step ? '✓' : n}</div>${lineAfter}`;
  }).join('');

  let contentHtml = '';

  if (step === 1) {
    // STEP 1: Lihat misi + checklist
    const misiHtml = data.misi.map(m => `
      <div class="misi-item ${state[m.id] ? 'checked' : ''}" onclick="toggleMisi('${nama}','${m.id}',this)">
        <div class="misi-check">${state[m.id] ? '✓' : ''}</div>
        <div>
          <div class="misi-text">${m.teks}</div>
          <div class="misi-sub">${m.sub}</div>
        </div>
      </div>`).join('');

    contentHtml = `
      <div style="margin-bottom:18px">
        <div style="font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--green);margin-bottom:6px">Misi Program</div>
        <h3 style="font-size:1.2rem;font-weight:800;color:var(--text)">${data.emoji} ${nama}</h3>
        <p style="font-size:13px;color:var(--muted);margin-top:5px">Centang semua misi yang sudah kamu selesaikan!</p>
      </div>
      <div class="prog-progress-wrap">
        <div class="prog-progress-label">
          <span>Progress</span>
          <span id="prog-pct-label">${pct}% (${checkedCount}/${totalMisi})</span>
        </div>
        <div class="prog-bar"><div class="prog-bar-fill" id="prog-bar-fill" style="width:${pct}%"></div></div>
      </div>
      ${misiHtml}
      <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:10px"
        onclick="progNextStep('${nama}', ${isTanam ? 2 : 2})">
        Lanjut${isTanam ? ': Input Pohon 🌳' : ': Upload Bukti →'}
      </button>`;

  } else if (step === 2 && isTanam) {
    // STEP 2 khusus Tanam Pohon: input jumlah pohon
    const today = new Date().toDateString();
    const savedHari = localStorage.getItem('pohon_hari');
    const pohonHariIni = savedHari === today ? (parseInt(localStorage.getItem('pohon_count')) || 0) : 0;

    contentHtml = `
      <div style="margin-bottom:20px">
        <div style="font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--green);margin-bottom:6px">Input Pohon</div>
        <h3 style="font-size:1.2rem;font-weight:800;color:var(--text)">🌳 Kamu nanam berapa pohon?</h3>
        <p style="font-size:13px;color:var(--muted);margin-top:5px">Setiap pohon = 1 poin! Input akan reset tiap hari.</p>
      </div>
      <div style="text-align:center;margin:20px 0">
        <div style="font-size:13px;color:var(--muted);margin-bottom:8px">Pohon hari ini</div>
        <div style="display:flex;align-items:center;justify-content:center;gap:16px">
          <button onclick="ubahPohon(-1)" style="width:44px;height:44px;border-radius:50%;border:2px solid var(--green);background:white;font-size:20px;cursor:pointer;color:var(--green);font-weight:800">−</button>
          <span id="pohon-input-val" style="font-size:2.5rem;font-weight:900;color:var(--green);min-width:60px;text-align:center">${pohonHariIni}</span>
          <button onclick="ubahPohon(1)" style="width:44px;height:44px;border-radius:50%;border:2px solid var(--green);background:var(--green);font-size:20px;cursor:pointer;color:white;font-weight:800">+</button>
        </div>
        <div id="pohon-poin-label" style="font-size:12px;color:var(--muted);margin-top:10px">= <strong style="color:var(--green)">${pohonHariIni} poin</strong> akan ditambahkan</div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-ghost" style="flex:1;justify-content:center;padding:11px;font-size:13px"
          onclick="progNextStep('${nama}',1)">← Kembali</button>
        <button class="btn btn-primary" style="flex:1;justify-content:center;padding:11px;font-size:13px"
          onclick="simpanPohon('${nama}')">Lanjut: Upload Bukti →</button>
      </div>`;

  } else if ((step === 2 && !isTanam) || (step === 3 && isTanam)) {
    // STEP upload foto
    contentHtml = `
      <div style="margin-bottom:20px">
        <div style="font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--green);margin-bottom:6px">Upload Bukti</div>
        <h3 style="font-size:1.2rem;font-weight:800;color:var(--text)">📸 Foto Aksimu</h3>
        <p style="font-size:13px;color:var(--muted);margin-top:5px">Upload foto sebagai bukti nyata aksimu untuk lingkungan.</p>
      </div>
      <div class="upload-area" id="upload-area-prog" ondragover="event.preventDefault();this.classList.add('dragover')" ondragleave="this.classList.remove('dragover')" ondrop="handleProgDrop(event,'${nama}')">
        <input type="file" accept="image/*" onchange="handleProgUpload(event,'${nama}')">
        <div style="font-size:36px;margin-bottom:10px">📷</div>
        <div style="font-size:14px;font-weight:700;color:var(--text);margin-bottom:4px">Klik atau drag foto ke sini</div>
        <div style="font-size:12px;color:var(--muted)">Format: JPG, PNG, WEBP • Maks 5MB</div>
      </div>
      <div class="upload-preview" id="upload-preview-prog" style="position:relative;${uploadPreview ? 'display:block' : 'display:none'}">

  ${uploadPreview ? `
    <img src="${uploadPreview}" alt="preview">
    <button onclick="hapusUpload('${nama}')" style="
      position:absolute;top:8px;right:8px;
      background:#e53935;color:white;border:none;
      border-radius:50%;width:28px;height:28px;
      cursor:pointer;font-size:14px;font-weight:800;
    ">✕</button>
  ` : ''}
</div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-ghost" style="flex:1;justify-content:center;padding:11px;font-size:13px"
          onclick="progNextStep('${nama}', ${isTanam ? 2 : 1})">← Kembali</button>
        <button class="btn btn-primary" style="flex:1;justify-content:center;padding:11px;font-size:13px"
          onclick="selesaikanProgram('${nama}')">Selesaikan Program 🌿</button>
      </div>`;

      

  } else if ((step === 3 && !isTanam) || (step === 4 && isTanam)) {
    const myBadges = getMyBadges();
    const badgesHtml = ALL_BADGES.map(def => {
      const owned = myBadges.find(b => b.id === def.id);
      const isNew = owned && owned.prog === nama; // badge yang baru didapat sekarang
      return `
        <div style="
          display:flex;flex-direction:column;align-items:center;gap:6px;
          padding:14px 10px;border-radius:16px;
          border:1.5px solid ${owned ? 'var(--green)' : 'var(--border)'};
          background:${owned ? 'rgba(94,139,119,.07)' : 'var(--accent)'};
          opacity:${owned ? '1' : '0.4'};
          position:relative;
          transition:all .3s;
          ${isNew ? 'animation:popIn .5s ease;' : ''}
        ">
          ${isNew ? '<span style="position:absolute;top:-8px;right:-8px;background:#e53935;color:#fff;font-size:9px;font-weight:800;padding:2px 7px;border-radius:99px;letter-spacing:.04em">BARU!</span>' : ''}
          <span style="font-size:${isNew ? '38px' : '30px'};transition:font-size .3s">${def.icon}</span>
          <div style="font-size:10.5px;font-weight:700;color:${owned ? 'var(--text)' : 'var(--subtle)'};text-align:center;line-height:1.4">${def.nama}</div>
          <div style="font-size:9.5px;color:${owned ? 'var(--green)' : 'var(--subtle)'}">${owned ? '✓ Dimiliki' : '🔒 Terkunci'}</div>
        </div>`;
    }).join('');

    const rank = getMyRank();
    const poin = getMyPoin();

    contentHtml = `
      <div style="text-align:center;margin-bottom:20px">
        <div style="font-size:48px;margin-bottom:10px;animation:popIn .4s ease">${data.badge}</div>
        <div style="font-size:1.1rem;font-weight:800;color:var(--text);margin-bottom:6px">
          Selamat, ${currentUser?.nama || 'Sobat Hijau'}! 🎉
        </div>
        <span class="badge" style="font-size:11px">${data.badgeNama}</span>
        <p style="font-size:12.5px;color:var(--muted);margin-top:10px;line-height:1.6">
          Kamu berhasil menyelesaikan program <strong>${nama}</strong>!<br>Aksimu nyata membantu bumi kita 🌱
        </p>
      </div>

      <div style="background:linear-gradient(135deg,var(--green-faint),rgba(94,139,119,.08));border:1.5px solid var(--green);border-radius:14px;padding:12px 16px;display:flex;align-items:center;gap:12px;margin-bottom:20px">
        <span style="font-size:26px">${rank.icon}</span>
        <div>
          <div style="font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">Rank Kamu</div>
          <div style="font-size:14px;font-weight:800;color:var(--text)">${rank.nama}</div>
          <div style="font-size:11px;color:var(--green);font-weight:600">${poin} poin total</div>
        </div>
      </div>

      <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.07em;margin-bottom:12px">
        🎖️ Koleksi Badge Kamu
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px">
        ${badgesHtml}
      </div>

      <div style="display:flex;gap:10px">
        <button class="btn btn-ghost" style="flex:1;justify-content:center;font-size:13px;padding:11px"
          onclick="shareProgBadge('${nama}')">📤 Bagikan</button>
        <button class="btn btn-primary" style="flex:1;justify-content:center;font-size:13px;padding:11px"
          onclick="openModal('badge-collection');closeModal('program-flow')">🏆 Lihat Semua</button>
        <button class="btn btn-ghost" style="flex:1;justify-content:center;font-size:13px;padding:11px"
          onclick="closeModal('program-flow')">Tutup</button>
      </div>`;
  }

  box.innerHTML = `
    <button class="modal-close" onclick="closeModal('program-flow')">✕</button>
    <div class="prog-steps">${dotsHtml}</div>
    ${contentHtml}`;
}

function toggleMisi(nama, misiId, el) {
  const state = getMisiState(nama);
  state[misiId] = !state[misiId];
  saveMisiState(nama, state);
  el.classList.toggle('checked', state[misiId]);
  el.querySelector('.misi-check').textContent = state[misiId] ? '✓' : '';
  // Update progress bar live
  const data = PROG_DATA[nama];
  const total = data.misi.length;
  const checked = data.misi.filter(m => state[m.id]).length;
  const pct = Math.round((checked / total) * 100);
  const fill = document.getElementById('prog-bar-fill');
  const label = document.getElementById('prog-pct-label');
  if (fill) fill.style.width = pct + '%';
  if (label) label.textContent = `${pct}% (${checked}/${total})`;
}

function progNextStep(nama, step) {
  _currentProgStep = step;
  renderProgStep(nama, step);
}

function handleProgUpload(e, nama) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast('error', 'File terlalu besar', 'Maksimal ukuran foto 5MB ya!');
    return;
  }
  const reader = new FileReader();
  reader.onload = ev => {
    saveUploadState(nama, ev.target.result);
    const prev = document.getElementById('upload-preview-prog');
    prev.style.display = 'block';
    prev.innerHTML = `
  <img src="${ev.target.result}" alt="preview" style="width:100%;border-radius:10px">
  <button onclick="hapusUpload('${nama}')" style="position:absolute;top:8px;right:8px;background:#e53935;color:white;border:none;border-radius:50%;width:28px;height:28px;cursor:pointer;font-size:16px;font-weight:800;">✕</button>
`;
prev.style.position = 'relative';
    document.getElementById('upload-area-prog').classList.add('dragover');
    setTimeout(() => document.getElementById('upload-area-prog')?.classList.remove('dragover'), 400);
    showToast('success', 'Foto berhasil diupload! 📸', 'Keren! Sekarang selesaikan programnya.');
  };
  reader.readAsDataURL(file);
}

function handleProgDrop(e, nama) {
  e.preventDefault();
  document.getElementById('upload-area-prog')?.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  handleProgUpload({ target: { files: [file] } }, nama);
}

function ubahPohon(delta) {
  const today = new Date().toDateString();
  const savedHari = localStorage.getItem('pohon_hari');
  let count = savedHari === today ? (parseInt(localStorage.getItem('pohon_count')) || 0) : 0;
  count = Math.max(0, count + delta);
  localStorage.setItem('pohon_count', count);
  localStorage.setItem('pohon_hari', today);
  const el = document.getElementById('pohon-input-val');
  const label = document.getElementById('pohon-poin-label');
  if (el) el.textContent = count;
  if (label) label.innerHTML = `= <strong style="color:var(--green)">${count} poin</strong> akan ditambahkan`;
}

function hapusUpload(nama) {
  localStorage.removeItem('upload_preview_' + nama);
  const prev = document.getElementById('upload-preview-prog');
  if (prev) { prev.style.display = 'none'; prev.innerHTML = ''; }
  const area = document.getElementById('upload-area-prog');
  if (area) area.style.display = 'block';
  showToast('info', 'Foto dihapus', 'Silakan upload foto baru.');
}

function simpanPohon(nama) {
  const today = new Date().toDateString();
  const savedHari = localStorage.getItem('pohon_hari');
  const jumlah = savedHari === today ? (parseInt(localStorage.getItem('pohon_count')) || 0) : 0;

  if (jumlah === 0) {
    showToast('info', 'Input dulu! 🌳', 'Masukkan jumlah pohon yang kamu tanam.');
    return;
  }

  fetch('http://localhost:3000/programs/tanam-pohon', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jumlah })
  }).catch(err => console.error('Gagal update pohon:', err));

  const poinSekarang = getMyPoin();
  saveMyPoin(poinSekarang + jumlah);
  showToast('success', `+${jumlah} poin! 🌳`, `Makasih udah nanam ${jumlah} pohon!`);

  progNextStep(nama, 3);
}

function selesaikanProgram(nama) {
  const data = PROG_DATA[nama];
  const state = getMisiState(nama);
  const checkedCount = data.misi.filter(m => state[m.id]).length;
  if (checkedCount === 0) {
    showToast('info', 'Centang misi dulu! 🌿', 'Selesaikan minimal 1 misi sebelum submit.');
    return;
  }

  const isTanam = nama === 'Tanam Pohon';
  _currentProgStep = isTanam ? 4 : 3;
  renderProgStep(nama, isTanam ? 4 : 3);

  // ✅ FIX: Simpan program yang diikuti ke localStorage biar nyambung ke profil
  const joinedPrograms = JSON.parse(localStorage.getItem('my_programs') || '[]');
  if (!joinedPrograms.includes(nama)) {
    joinedPrograms.push(nama);
    localStorage.setItem('my_programs', JSON.stringify(joinedPrograms));
  }

  // Update ke server
  fetch('http://localhost:3000/programs/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama })
  }).catch(err => console.error('Gagal update peserta:', err));

  // ✅ FIX: Tambah ke riwayat aktivitas sesuai badge
  const badgeDef = ALL_BADGES.find(b => b.prog === nama);
  if (badgeDef) {
    addRiwayat(`Menyelesaikan program <strong>${data.emoji} ${nama}</strong> dan mendapat badge ${badgeDef.icon} ${badgeDef.nama}`, badgeDef.icon);
  }

  addNotif('🏅', `Badge ${data.badgeNama}!`, `Kamu dapat badge dari program ${data.emoji} ${nama}!`);
  awardBadge(nama);
  showToast('success', `Badge diterima! ${data.badge}`, `Selamat menyelesaikan program ${nama}!`);
}

function shareProgBadge(nama) {
  const data = PROG_DATA[nama];
  const text = `Aku baru selesaikan program ${data.emoji} ${nama} di TeensGoGreen Indonesia dan dapat badge ${data.badge} ${data.badgeNama}! Yuk ikutan jaga bumi bareng! 🌿 #TeensGoGreen #GoGreen`;
  if (navigator.share) {
    navigator.share({ title: 'TeensGoGreen Badge', text });
  } else {
    navigator.clipboard.writeText(text).then(() =>
      showToast('success', 'Teks disalin! 📋', 'Paste di sosmed kamu ya!')
    );
  }
}

function shareProgram(nama) {
  if (!currentUser) {
    localStorage.setItem('pending_program', nama);
    document.getElementById('gate-emoji').textContent = (PROG_DATA[nama]?.emoji) || '🌿';
    document.getElementById('gate-program-name').textContent = nama;
    openModal('login-gate');
    return;
  }
  const data = PROG_DATA[nama];
  if (!data) return;
  const text = `Yuk ikut program ${data.emoji} ${nama} di TeensGoGreen Indonesia! Bareng-bareng jaga bumi kita 🌿 #TeensGoGreen #GoGreen`;
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({ title: `Program ${nama} — TeensGoGreen`, text, url });
  } else {
    navigator.clipboard.writeText(text + '\n' + url).then(() =>
      showToast('success', 'Link disalin! 📋', 'Paste di sosmed kamu ya!')
    );
  }
}

function addNotif(icon, title, desc) {
  // Support dua format: addNotif(icon, title, desc) atau addNotif(msg) untuk backward compat
  if (typeof icon === 'string' && title === undefined) {
    // Format lama: addNotif('teks langsung')
    const arr = getNotif();
    arr.unshift({ id: Date.now(), icon: '🌿', title: icon, desc: '', time: fmtTime(), read: false });
    saveNotif(arr.slice(0, 40));
  } else {
    const arr = getNotif();
    arr.unshift({ id: Date.now(), icon: icon || '🌿', title: title || '', desc: desc || '', time: fmtTime(), read: false });
    saveNotif(arr.slice(0, 40));
  }
  renderNotif();
}

// ============================================================
// BADGE COLLECTION & REWARD SYSTEM
// ============================================================
const ALL_BADGES = [
  { id: 'tanam',  icon: '🏅', nama: 'Pejuang Hijau',       prog: 'Tanam Pohon',  poin: 10 },
  { id: 'daur',   icon: '🥇', nama: 'Pahlawan Daur Ulang', prog: 'Daur Ulang',   poin: 10 },
  { id: 'energi', icon: '🌟', nama: 'Duta Energi Bersih',  prog: 'Energi Bersih',poin: 10 },
  { id: 'laut',   icon: '🐬', nama: 'Penjaga Samudra',     prog: 'Jaga Laut',    poin: 10 },
  { id: 'kuis',   icon: '🏆', nama: 'Juara Kuis',          prog: 'Kuis Lingkungan', poin: 20 },
];



let REWARDS = []; // kosong dulu, diisi dari DB

async function loadRewardsFromDB() {
  try {
    const res = await fetch('http://localhost:3000/rewards');
    const data = await res.json();
    REWARDS = data.map(r => ({
      id: r.id,
      icon: r.icon,
      nama: r.nama,
      desc: r.deskripsi,
      cost: r.poin_dibutuhkan,
      stok: r.stok,
      kategori: r.kategori
    }));
    // Refresh tampilan kalau tab tukar lagi dibuka
    const el = document.getElementById('reward-list');
    if (el) renderBadgeTukar();
  } catch(err) {
    console.error('Gagal load rewards:', err);
  }
}

const RANKS = [
  { min: 0,  icon: '🌱', nama: 'Pemula Hijau' },
  { min: 10, icon: '🌿', nama: 'Relawan Aktif' },
  { min: 20, icon: '🌳', nama: 'Aktivis Muda' },
  { min: 30, icon: '🦋', nama: 'Duta Lingkungan' },
  { min: 40, icon: '🌍', nama: 'Pejuang Bumi' },
];

function getMyBadges() {
  return JSON.parse(localStorage.getItem('my_badges') || '[]');
}
function saveMyBadges(arr) {
  localStorage.setItem('my_badges', JSON.stringify(arr));
}
function getMyPoin() {
  return parseInt(localStorage.getItem('my_poin') || '0');
}
function saveMyPoin(n) {
  localStorage.setItem('my_poin', String(n));
}
function getRiwayat() {
  return JSON.parse(localStorage.getItem('badge_riwayat') || '[]');
}
function addRiwayat(teks, icon) {
  const r = getRiwayat();
  r.unshift({ teks, icon, time: fmtTime() });
  localStorage.setItem('badge_riwayat', JSON.stringify(r.slice(0, 30)));
}
function getMyRank() {
  const poin = getMyPoin();
  let rank = RANKS[0];
  for (const r of RANKS) { if (poin >= r.min) rank = r; }
  return rank;
}

// Panggil ini setelah selesaikan program (ganti addNotif di selesaikanProgram)
async function awardBadge(progNama) {
  const badgeDef = ALL_BADGES.find(b => b.prog === progNama);
  if (!badgeDef) return;

  const session = JSON.parse(localStorage.getItem('user_session'));
  if (!session) {
    showToast('error', 'Woi Login!', 'Login dulu biar badge lo kesimpen di DB');
    return;
  }

  // ✅ FIX: Simpan badge ke localStorage biar tampil di profil & badge collection
  const myBadges = getMyBadges();
  const sudahAda = myBadges.find(b => b.id === badgeDef.id);
  if (!sudahAda) {
    myBadges.push({
      id: badgeDef.id,
      icon: badgeDef.icon,
      nama: badgeDef.nama,
      prog: progNama,
      poin: badgeDef.poin,
      tanggal: new Date().toLocaleDateString('id-ID'),
      isNew: true
    });
    saveMyBadges(myBadges);
    // Tambah poin
    const poinSekarang = getMyPoin();
    saveMyPoin(poinSekarang + badgeDef.poin);
    updateBadgeCountDot();
  }

  const payload = {
    user_id: session.id,
    badge_id: badgeDef.id,
    program_nama: progNama
  };

  try {
    const response = await fetch('http://localhost:3000/award-badge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (result.success) {
      showToast('success', 'Badge Tersimpan!', `Selamat! Dapat badge ${badgeDef.nama}`);
      addNotif('🏅', 'Badge Baru!', `Kamu dapat badge ${badgeDef.nama}!`);
      updateBadgeCountDot();
    }
  } catch (err) {
    console.error("Gagal nembak server:", err);
    // Badge tetap tersimpan di localStorage meski server mati
  }
}

function updateBadgeCountDot() {
  const dot = document.getElementById('badge-count-dot');
  if (!dot) return;
  const newCount = getMyBadges().filter(b => b.isNew).length;
  dot.textContent = newCount > 0 ? newCount : '';
  dot.style.display = newCount > 0 ? '' : 'none';
}

function switchBadgeTab(tab, btn) {
  document.querySelectorAll('.badge-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  ['koleksi','tukar','riwayat'].forEach(t => {
    document.getElementById('badge-tab-' + t).style.display = t === tab ? 'block' : 'none';
  });
  if (tab === 'koleksi') renderBadgeKoleksi();
  if (tab === 'tukar')   renderBadgeTukar();
  if (tab === 'riwayat') renderBadgeRiwayat();
}

function renderBadgeKoleksi() {
  const myBadges = getMyBadges();
  const grid = document.getElementById('badge-grid');
  const empty = document.getElementById('badge-empty');
  const rankWrap = document.getElementById('badge-rank-wrap');

  // Tandai semua badge sudah dilihat
  const updated = myBadges.map(b => ({ ...b, isNew: false }));
  saveMyBadges(updated);
  updateBadgeCountDot();

  if (myBadges.length === 0) {
    grid.innerHTML = '';
    grid.className = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    grid.className = 'badge-grid';
    grid.innerHTML = ALL_BADGES.map(def => {
      const owned = myBadges.find(b => b.id === def.id);
      const isNew = owned?.isNew;
      return `
        <div class="badge-card ${owned ? '' : 'locked'}">
          ${isNew ? '<span class="badge-card-new">BARU</span>' : ''}
          <span class="badge-card-icon">${def.icon}</span>
          <div class="badge-card-name">${def.nama}</div>
          <div class="badge-card-prog">${def.prog}</div>
          <span class="badge-card-poin">+${def.poin} poin</span>
          ${owned ? `<div style="font-size:10px;color:var(--subtle);margin-top:4px">${owned.tanggal}</div>` : '<div style="font-size:10px;color:var(--subtle);margin-top:4px">🔒 Belum didapat</div>'}
        </div>`;
    }).join('');
  }

  // Rank banner
  const rank = getMyRank();
  const poin = getMyPoin();
  const nextRank = RANKS.find(r => r.min > poin);
  rankWrap.innerHTML = `
    <div class="rank-banner">
      <div class="rank-icon">${rank.icon}</div>
      <div>
        <div class="rank-label">Rank Saat Ini</div>
        <div class="rank-name">${rank.nama}</div>
        <div class="rank-poin">${poin} poin total${nextRank ? ` · ${nextRank.min - poin} poin lagi ke rank berikutnya` : ' · Rank tertinggi! 🎉'}</div>
      </div>
    </div>`;
}

function renderBadgeTukar() {
  const poin = getMyPoin();
  const el = document.getElementById('reward-list');
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <span style="font-size:13px;font-weight:700;color:var(--text)">Poin kamu</span>
      <span style="font-size:18px;font-weight:900;color:var(--green)">${poin} poin</span>
    </div>` +
    REWARDS.map(r => `
      <div class="reward-item">
        <div class="reward-icon">${r.icon}</div>
        <div class="reward-info">
          <div class="reward-name">${r.nama}</div>
          <div class="reward-desc">${r.desc}</div>
          <span class="reward-cost">${r.cost} poin · ${r.tipe}</span>
        </div>
        <button class="reward-btn" onclick="tukarReward('${r.id}')" ${poin < r.cost ? 'disabled' : ''}>
          ${poin >= r.cost ? 'Tukar' : 'Kurang'}
        </button>
      </div>`).join('');
}

async function tukarReward(rewardId) {
  const reward = REWARDS.find(r => r.id == rewardId);
  if (!reward) return;
  const poin = getMyPoin();
  if (poin < reward.cost) {
    showToast('error', 'Poin tidak cukup!', `Butuh ${reward.cost} poin, punya ${poin}.`);
    return;
  }
  showTukarModal(reward);
}

function showTukarModal(reward) {
  let formHtml = '';
  if (reward.kategori === 'voucher') {
    formHtml = `
      <label style="font-size:13px;font-weight:700;color:var(--muted)">Nomor ${reward.nama}</label>
      <input id="tukar-input" type="text" placeholder="Contoh: 08123456789"
        style="width:100%;padding:12px;border:1.5px solid var(--border);border-radius:10px;font-size:14px;margin-top:6px;box-sizing:border-box">
    `;
  } else if (reward.kategori === 'merchandise' || reward.kategori === 'bibit') {
    formHtml = `
      <label style="font-size:13px;font-weight:700;color:var(--muted)">Alamat Pengiriman</label>
      <textarea id="tukar-input" placeholder="Tulis alamat lengkap..." rows="3"
        style="width:100%;padding:12px;border:1.5px solid var(--border);border-radius:10px;font-size:14px;margin-top:6px;resize:none;box-sizing:border-box"></textarea>
    `;
  } else if (reward.kategori === 'sertifikat') {
    formHtml = `
      <label style="font-size:13px;font-weight:700;color:var(--muted)">Nama Lengkap</label>
      <input id="tukar-input" type="text" placeholder="Nama untuk sertifikat..."
        style="width:100%;padding:12px;border:1.5px solid var(--border);border-radius:10px;font-size:14px;margin-top:6px;box-sizing:border-box">
    `;
  }

  const el = document.getElementById('tukar-reward-content');
  if (!el) { showToast('error', 'Error', 'Modal tidak ditemukan!'); return; }

  el.innerHTML = `
    <div style="text-align:center;margin-bottom:20px">
      <div style="font-size:48px">${reward.icon}</div>
      <h3 style="font-weight:800;margin:8px 0 4px;color:var(--text)">${reward.nama}</h3>
      <span style="background:var(--green-faint);color:var(--green);padding:4px 12px;border-radius:99px;font-size:12px;font-weight:700">
        ${reward.cost} poin
      </span>
    </div>
    <div style="margin-bottom:16px">${formHtml}</div>
    <button class="btn btn-primary" style="width:100%;justify-content:center"
      onclick="submitTukar(${reward.id})">🎁 Tukar Sekarang</button>
  `;

  document.getElementById('modal-tukar-reward').classList.add('open');
}

async function submitTukar(rewardId) {
  const reward = REWARDS.find(r => r.id == rewardId);
  if (!reward) return;
  const input = document.getElementById('tukar-input')?.value.trim();
  if (!input) { showToast('error', 'Isi dulu!', 'Field tidak boleh kosong.'); return; }

  const poin = getMyPoin();
  let info = {};
  if (reward.kategori === 'voucher') info = { nomor: input };
  else if (reward.kategori === 'merchandise' || reward.kategori === 'bibit') info = { alamat: input };
  else if (reward.kategori === 'sertifikat') info = { nama: input, email: currentUser?.email };

  try {
    const res = await fetch('http://localhost:3000/rewards/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: currentUser?.id, reward_id: reward.id, poin_dipakai: reward.cost, info_pengiriman: info })
    });
    const data = await res.json();
    if (!data.success) { showToast('error', 'Gagal!', data.error); return; }

    saveMyPoin(poin - reward.cost);
    addRiwayat(`Menukar <strong>${reward.nama}</strong> seharga ${reward.cost} poin`, reward.icon);
    addNotif(`🎁 Penukaran <strong>${reward.nama}</strong> berhasil! Tim kami akan menghubungimu.`);
    document.getElementById('modal-tukar-reward').classList.remove('open');
    showToast('success', `Reward ditukar! ${reward.icon}`, `${reward.nama} berhasil ditukar!`);
    renderBadgeTukar();
  } catch(err) {
    showToast('error', 'Server mati', 'Nyalain Node.js dulu!');
  }
}

function renderBadgeRiwayat() {
  const r = getRiwayat();
  const el = document.getElementById('riwayat-list');
  if (r.length === 0) {
    el.innerHTML = '<div class="badge-empty"><div style="font-size:36px;margin-bottom:10px">📋</div>Belum ada riwayat.</div>';
    return;
  }
  el.innerHTML = r.map(item => `
    <div class="riwayat-item">
      <div class="riwayat-icon">${item.icon}</div>
      <div class="riwayat-teks">${item.teks}</div>
      <div class="riwayat-time">${item.time}</div>
    </div>`).join('');
}

async function updateStats() {
    try {
        const response = await fetch('http://localhost:3000/stats');
        const data = await response.json(); // Isinya list sekolah & kota dari database

        if (data) {
            // 1. Hitung total anggota aktif (jumlah semua baris di users_1)
            const totalAnggota = data.length;
            const elAnggota = document.getElementById('total-anggota');
            const elSekolah = document.getElementById('total-sekolah');
            const elKota = document.getElementById('total-kota');
            if (elAnggota) elAnggota.innerText = totalAnggota;

            // 2. Hitung jumlah sekolah unik (biar gak double hitung)
            const listSekolah = [...new Set(data.map(item => item.sekolah))];
            if (elSekolah) elSekolah.innerText = listSekolah.length;

            // 3. Hitung jumlah kota unik
            const listKota = [...new Set(data.map(item => item.kota))];
            if (elKota) elKota.innerText = listKota.length;
            
            console.log("Statistik berhasil diupdate dari database!");
        }
    } catch (err) {
        console.error("Gagal ambil stats:", err);
    }
}

// Panggil fungsinya pas halaman dibuka
updateStats();

// ============================================================
// WEBSOCKET - Real Time Programs
// ============================================================
// ✅ FIX: WebSocket dengan batas retry — gak bakal infinite loop
let wsRetryCount = 0;
const WS_MAX_RETRY = 5;

function initWebSocket() {
  if (wsRetryCount >= WS_MAX_RETRY) {
    console.warn('⚠️ WebSocket berhenti reconnect setelah ' + WS_MAX_RETRY + 'x. Program stats pakai data statis.');
    return;
  }

  let ws;
  try { ws = new WebSocket('ws://localhost:3000'); }
  catch (e) { console.warn('WebSocket gagal dibuat:', e); return; }

  ws.onopen = () => {
    console.log('🔌 WebSocket konek!');
    wsRetryCount = 0; // reset kalau berhasil
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.type === 'programs') updateProgramStats(msg.data);
    } catch (e) { /* silent */ }
  };

  ws.onerror = () => { /* silent, biar console gak spam */ };

  ws.onclose = () => {
    wsRetryCount++;
    if (wsRetryCount < WS_MAX_RETRY) {
      const delay = wsRetryCount * 3000; // delay makin lama tiap retry
      console.log('WebSocket putus. Retry ke-' + wsRetryCount + ' dalam ' + (delay/1000) + 's...');
      setTimeout(initWebSocket, delay);
    }
  };
}

function updateProgramStats(programs) {
  ALL_PROGRAMS = programs;
  renderProgramCards(programs);
  // refresh detail yang sedang tampil
  const activeCard = document.querySelector('.prog-card[style*="var(--green)"]');
  if (activeCard) {
    const id = parseInt(activeCard.dataset.progId);
    const p = programs.find(x => x.id === id);
    if (p) renderProgramDetail(p);
  } else if (programs.length > 0) {
    renderProgramDetail(programs[0]);
  }
}

// Panggil pas halaman load
initWebSocket();

// ============================================================
// IMPACT COUNTER ANIMATION
// ============================================================
function animateCountUp(el, target, duration = 2000) {
  const start = performance.now();
  const startVal = 0;
  function update(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(startVal + (target - startVal) * ease);
    el.textContent = current.toLocaleString('id-ID');
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function initImpactCounters() {
  const counters = document.querySelectorAll('.impact-num[data-target]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target);
        animateCountUp(el, target);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => observer.observe(c));
}

// ============================================================
// LIVE CO2 TICKER
// ============================================================
let liveCO2 = 3610;
function updateLiveCO2() {
  liveCO2 += Math.floor(Math.random() * 3);
  const el = document.getElementById('live-co2');
  const eqEl = document.getElementById('live-equiv');
  if (el) el.textContent = liveCO2.toLocaleString('id-ID');
  if (eqEl) eqEl.textContent = Math.floor(liveCO2 / 20);
}
setInterval(updateLiveCO2, 5000);

// ============================================================
// CARBON CALCULATOR
// ============================================================
function hitungKarbon() {
  const motor = parseFloat(document.getElementById('calc-motor').value) || 0;
  const flight = parseFloat(document.getElementById('calc-flight').value) || 0;
  const listrik = parseFloat(document.getElementById('calc-listrik').value) || 0;
  const daging = parseFloat(document.getElementById('calc-daging').value) || 0;

  // Faktor emisi (kg CO2)
  const motorCO2 = motor * 365 * 0.12;          // 0.12 kg/km motor
  const flightCO2 = flight * 250;                 // 250 kg/perjalanan avg
  const listrikCO2 = listrik * 12 * 0.85;        // 0.85 kg/kWh PLN
  const dagingCO2 = daging * 52 * 6.5;           // 6.5 kg/porsi daging sapi

  const total = Math.round(motorCO2 + flightCO2 + listrikCO2 + dagingCO2);

  let emoji, level, tips;
  if (total < 1000) {
    emoji = '🌱'; level = 'Jejak karbonmu sangat rendah — kamu udah keren!';
    tips = [
      { icon: '🌳', text: 'Pertahankan gaya hidupmu! Coba ajak 3 teman untuk lakukan hal sama.' },
      { icon: '🚲', text: 'Terus kurangi kendaraan bermotor dengan jalan kaki atau bersepeda.' },
      { icon: '♻️', text: 'Aktifkan program daur ulang di lingkunganmu.' }
    ];
  } else if (total < 3000) {
    emoji = '🌿'; level = 'Jejak karbonmu rata-rata — masih ada ruang untuk lebih hijau!';
    tips = [
      { icon: '🚌', text: 'Coba ganti 2–3 hari/minggu pakai transportasi umum atau sepeda.' },
      { icon: '💡', text: 'Matikan lampu & cabut charger saat tidak dipakai, hemat ~15% listrik.' },
      { icon: '🥦', text: 'Kurangi konsumsi daging merah 1 hari/minggu, bisa kurangi 300+ kg CO₂/tahun.' }
    ];
  } else {
    emoji = '🌋'; level = 'Jejak karbonmu tinggi — yuk mulai perubahan hari ini!';
    tips = [
      { icon: '✈️', text: 'Kurangi penerbangan jarak pendek, ganti dengan transportasi darat atau video call.' },
      { icon: '🌿', text: 'Beralih ke pola makan nabati lebih sering bisa kurangi emisi hingga 50%.' },
      { icon: '⚡', text: 'Pertimbangkan beralih ke energi terbarukan atau panel surya di rumah.' }
    ];
  }

  document.getElementById('calc-emoji').textContent = emoji;
  document.getElementById('calc-total').textContent = total.toLocaleString('id-ID');
  document.getElementById('calc-level').textContent = level;

  const items = [
    { label: '🚗 Kendaraan', val: Math.round(motorCO2), color: '#5E8B77', total },
    { label: '✈️ Penerbangan', val: Math.round(flightCO2), color: '#4A6D5F', total },
    { label: '💡 Listrik', val: Math.round(listrikCO2), color: '#76a58f', total },
    { label: '🥩 Konsumsi Daging', val: Math.round(dagingCO2), color: '#2E5245', total },
  ];

  document.getElementById('calc-bars').innerHTML = items.map(item => `
    <div class="calc-bar-item">
      <div class="calc-bar-label">
        <span>${item.label}</span>
        <span>${item.val.toLocaleString('id-ID')} kg CO₂</span>
      </div>
      <div class="calc-bar-track">
        <div class="calc-bar-fill" style="width:0%;background:${item.color}" data-w="${total > 0 ? Math.round((item.val/total)*100) : 0}%"></div>
      </div>
    </div>
  `).join('');

  document.getElementById('calc-tips').innerHTML = `
    <div style="font-size:12px;font-weight:700;color:var(--muted);letter-spacing:.06em;text-transform:uppercase;margin-bottom:12px">💡 Tips Untukmu</div>
    ${tips.map(t => `<div class="calc-tip-item"><span class="calc-tip-icon">${t.icon}</span><span>${t.text}</span></div>`).join('')}
  `;

  document.getElementById('calc-result').style.display = 'block';
  setTimeout(() => {
    document.querySelectorAll('.calc-bar-fill[data-w]').forEach(el => {
      el.style.width = el.dataset.w;
    });
  }, 100);

  document.getElementById('calc-result').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ============================================================
// LEADERBOARD
// ============================================================
const lbData = {
  bulan: [
    { name: 'Rizki Aditya', school: 'SMAN 2 Bandung', avatar: '🧑‍🎓', points: 1240, badge: '🌳' },
    { name: 'Nadya Salsabila', school: 'MAN 1 Surabaya', avatar: '👩‍🎓', points: 1180, badge: '♻️' },
    { name: 'Made Surya', school: 'UNDIKSHA Bali', avatar: '🧑‍💻', points: 970, badge: '🌊' },
    { name: 'Fitria Rahma', school: 'SMAN 5 Makassar', avatar: '👩‍🔬', points: 850, badge: '⚡' },
    { name: 'Dimas Pratama', school: 'SMA Muhammadiyah Jakarta', avatar: '🧑‍🌾', points: 780, badge: '🌿' },
    { name: 'Sari Dewi', school: 'SMAN 3 Yogyakarta', avatar: '👩‍🎨', points: 740, badge: '🌱' },
    { name: 'Bagus Santoso', school: 'SMA Kristen 1 Medan', avatar: '🧑‍⚕️', points: 680, badge: '🌳' },
  ],
  total: [
    { name: 'Dimas Pratama', school: 'SMA Muhammadiyah Jakarta', avatar: '🧑‍🌾', points: 8420, badge: '🏆' },
    { name: 'Fitria Rahma', school: 'SMAN 5 Makassar', avatar: '👩‍🔬', points: 7650, badge: '⚡' },
    { name: 'Made Surya', school: 'UNDIKSHA Bali', avatar: '🧑‍💻', points: 6980, badge: '🌊' },
    { name: 'Rizki Aditya', school: 'SMAN 2 Bandung', avatar: '🧑‍🎓', points: 6540, badge: '🌳' },
    { name: 'Nadya Salsabila', school: 'MAN 1 Surabaya', avatar: '👩‍🎓', points: 5990, badge: '♻️' },
    { name: 'Sari Dewi', school: 'SMAN 3 Yogyakarta', avatar: '👩‍🎨', points: 5320, badge: '🌱' },
    { name: 'Bagus Santoso', school: 'SMA Kristen 1 Medan', avatar: '🧑‍⚕️', points: 4780, badge: '🌳' },
  ],
  pohon: [
    { name: 'Rizki Aditya', school: 'SMAN 2 Bandung', avatar: '🧑‍🎓', points: 47, badge: '🌳', unit: 'pohon' },
    { name: 'Dimas Pratama', school: 'SMA Muhammadiyah Jakarta', avatar: '🧑‍🌾', points: 42, badge: '🌿', unit: 'pohon' },
    { name: 'Bagus Santoso', school: 'SMA Kristen 1 Medan', avatar: '🧑‍⚕️', points: 38, badge: '🌳', unit: 'pohon' },
    { name: 'Made Surya', school: 'UNDIKSHA Bali', avatar: '🧑‍💻', points: 35, badge: '🌊', unit: 'pohon' },
    { name: 'Sari Dewi', school: 'SMAN 3 Yogyakarta', avatar: '👩‍🎨', points: 29, badge: '🌱', unit: 'pohon' },
    { name: 'Fitria Rahma', school: 'SMAN 5 Makassar', avatar: '👩‍🔬', points: 24, badge: '⚡', unit: 'pohon' },
    { name: 'Nadya Salsabila', school: 'MAN 1 Surabaya', avatar: '👩‍🎓', points: 21, badge: '♻️', unit: 'pohon' },
  ]
};

let currentLBTab = 'bulan';

function renderLeaderboard(tab) {
  const data = lbData[tab];
  const unit = tab === 'pohon' ? 'pohon' : 'poin';
  const medals = ['🥇', '🥈', '🥉'];
  const rankClass = ['gold', 'silver', 'bronze'];
  const topClass = ['top-1', 'top-2', 'top-3'];
  const el = document.getElementById('lb-list');
  if (!el) return;
  el.innerHTML = data.map((item, i) => `
    <div class="lb-item ${i < 3 ? topClass[i] : ''}">
      <div class="lb-rank ${i < 3 ? rankClass[i] : ''}">${i < 3 ? medals[i] : i + 1}</div>
      <div class="lb-avatar">${item.avatar}</div>
      <div class="lb-info">
        <div class="lb-name">${item.name} ${item.badge}</div>
        <div class="lb-school">${item.school}</div>
      </div>
      <div class="lb-score">
        <div class="lb-points">${item.points.toLocaleString('id-ID')}</div>
        <div class="lb-label">${unit}</div>
      </div>
    </div>
  `).join('');
}

function switchLB(tab, btn) {
  currentLBTab = tab;
  document.querySelectorAll('#leaderboard .tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderLeaderboard(tab);
}

// ============================================================
// TESTIMONIAL CAROUSEL
// ============================================================
let testiIndex = 0;
let testiCards = [];
let testiAuto;

async function initTestimonial() {
  const track = document.getElementById('testi-track');
  if (!track) return;
  track.innerHTML = `<div style="padding:40px;text-align:center;color:var(--muted)">🌿 Memuat testimoni...</div>`;
  try {
    const res = await fetch('http://localhost:3000/testimoni');
    const json = await res.json();
    renderTestiCards(json.data || []);
    initWSTestimoni(); // aktifkan real-time setelah load pertama
  } catch(e) {
    track.innerHTML = `<div style="padding:40px;text-align:center;color:var(--muted)">Gagal memuat testimoni. Pastikan server menyala. 🔌</div>`;
  }
}

// Tambah di bawah baris 1724 (setelah fungsi initTestimonial)
function initWSTestimoni() {
  const ws = new WebSocket('ws://localhost:3000');
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'testimoni') {
      renderTestiCards(msg.data); // langsung render ulang
    }
  };
  ws.onerror = () => {}; // silent fail kalau WS mati
}

function renderTestiCards(data) {
  const track = document.getElementById('testi-track');
  const dotsEl = document.getElementById('testi-dots');
  if (!track) return;
  if (data.length === 0) {
    track.innerHTML = `<div style="padding:40px;text-align:center;color:var(--muted)">Belum ada testimoni. Jadilah yang pertama! 🌿</div>`;
    return;
  }
  track.innerHTML = data.map(t => `
    <div class="testi-card" style="min-width:100%;padding:32px;box-sizing:border-box">
      <div class="testi-stars" style="color:#f59e0b;font-size:20px;margin-bottom:12px">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>
      <p class="testi-isi" style="font-size:15px;line-height:1.7;color:var(--text);margin-bottom:20px">"${t.isi}"</p>
      <div class="testi-author" style="display:flex;align-items:center;gap:12px">
        <div class="testi-avatar" style="width:40px;height:40px;border-radius:50%;background:var(--green);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px">${t.nama.charAt(0).toUpperCase()}</div>
        <div>
          <div class="testi-nama" style="font-weight:700;font-size:14px;color:var(--text)">${t.nama}</div>
          <div class="testi-peran" style="font-size:12px;color:var(--muted)">${t.peran || 'Anggota TeensGoGreen'}</div>
        </div>
      </div>
    </div>
  `).join('');
  testiCards = document.querySelectorAll('.testi-card');
  if (dotsEl) dotsEl.innerHTML = Array.from(testiCards).map((_, i) =>
    `<button class="testi-dot" onclick="goTesti(${i})" style="width:8px;height:8px;border-radius:50%;border:none;background:${i===0?'var(--green)':'var(--border)'};cursor:pointer;padding:0"></button>`
  ).join('');
  clearInterval(testiAuto);
  testiAuto = setInterval(() => nextTesti(), 5000);
}

function goTesti(index) {
  testiIndex = (index + testiCards.length) % testiCards.length;
  const track = document.getElementById('testi-track');
  if (track) track.style.transform = `translateX(-${testiIndex * 100}%)`;
  document.querySelectorAll('.testi-dot').forEach((d, i) => {
  d.style.background = i === testiIndex ? 'var(--green)' : 'var(--border)';
  d.style.width = i === testiIndex ? '22px' : '8px';
  d.style.borderRadius = i === testiIndex ? '4px' : '50%';
});
  clearInterval(testiAuto);
  testiAuto = setInterval(() => nextTesti(), 5000);
}

function nextTesti() { goTesti(testiIndex + 1); }
function prevTesti() { goTesti(testiIndex - 1); }

// ============================================================
// FAQ ACCORDION
// ============================================================
function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

// ============================================================
// HERO PARTICLE EFFECT (floating leaves)
// ============================================================
function createHeroParticles() {
  const hero = document.querySelector('section');
  if (!hero) return;
  const leaves = ['🍃', '🌿', '🍀', '🌱'];
  for (let i = 0; i < 8; i++) {
    const span = document.createElement('span');
    span.textContent = leaves[i % leaves.length];
    span.style.cssText = `
      position:absolute;
      left:${Math.random() * 100}%;
      top:${Math.random() * 100}%;
      font-size:${12 + Math.random() * 16}px;
      opacity:${0.05 + Math.random() * 0.1};
      pointer-events:none;
      animation:leafFloat ${5 + Math.random() * 8}s ease-in-out infinite;
      animation-delay:${Math.random() * 4}s;
      z-index:0;
    `;
    hero.appendChild(span);
  }
}
    /* Navbar scroll shrink */
    (function() {
      var nav = document.querySelector('nav');
      window.addEventListener('scroll', function() {
        nav.classList.toggle('scrolled', window.scrollY > 30);
      }, { passive: true });
    })();

    /* Navbar active link on scroll */
    (function() {
      var links = document.querySelectorAll('nav .hidden a[href^="#"]');
      var sections = Array.from(links).map(function(a) {
        return document.querySelector(a.getAttribute('href'));
      }).filter(Boolean);

      function setActive() {
        var current = '';
        sections.forEach(function(s) {
          if (window.scrollY >= s.offsetTop - 120) current = '#' + s.id;
        });
        links.forEach(function(a) {
          a.classList.toggle('nav-active', a.getAttribute('href') === current);
        });
      }
      window.addEventListener('scroll', setActive, { passive: true });
      setActive();
    })();

    const apiKey = '5a314ab359694b0b8cad8284e9d0eff9';
const newsContainer = document.getElementById('news-container');

async function ambilBeritaLingkungan() {
    try {
        // Mengambil berita lingkungan bahasa Indonesia terbaru
        const url = `https://newsapi.org/v2/everything?q=lingkungan+hidup+indonesia&language=id&sortBy=publishedAt&apiKey=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.articles && data.articles.length > 0) {
            newsContainer.innerHTML = ''; // Hapus tulisan "Memuat..."
            
            data.articles.slice(0, 10).forEach(article => {
                const slide = document.createElement('div');
                slide.className = 'swiper-slide';
                
                // Struktur kartu berita otomatis
                slide.innerHTML = `
                    <div class="news-card">
                        <div class="news-thumb" style="background-image: url('${article.urlToImage || 'https://via.placeholder.com/400x250?text=Berita+Hijau'}'); background-size: cover; background-position: center; height: 200px;"></div>
                        <div class="news-body">
                            <span class="news-tag">Lingkungan</span>
                            <h3 class="news-title" style="font-size: 1.1rem; margin: 10px 0;">${article.title}</h3>
                            <p class="news-excerpt" style="font-size: 0.9rem; color: #666;">${article.description ? article.description.substring(0, 80) : 'Klik baca untuk informasi lebih lanjut...'}...</p>
                            <div class="news-meta" style="display: flex; justify-content: space-between; margin-top: 15px; font-size: 0.8rem;">
                                <span>📅 ${new Date(article.publishedAt).toLocaleDateString('id-ID')}</span>
                                <a href="${article.url}" target="_blank" style="color:var(--green); font-weight: bold; text-decoration: none;">Baca →</a>
                            </div>
                        </div>
                    </div>
                `;
                newsContainer.appendChild(slide);
            });

            // Jalankan animasi setelah berita masuk
            initSwiper();
        }
    } catch (err) {
        console.error("Gagal load berita:", err);
        newsContainer.innerHTML = "<p>Gagal memuat berita terbaru.</p>";
    }
}

function initSwiper() {
    new Swiper(".mySwiper", {
        slidesPerView: 1,
        spaceBetween: 20,
        loop: true,
        autoplay: {
            delay: 4000, // Geser setiap 4 detik
            disableOnInteraction: false,
        },
        pagination: {
            el: ".swiper-pagination",
            clickable: true,
        },
        breakpoints: {
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 } // Tampil 3 kartu di laptop
        }
    });
}

// Efek border ngikutin cursor di prog-card
document.querySelectorAll('.prog-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    card.style.setProperty('--mx', x + '%');
    card.style.setProperty('--my', y + '%');
  });
  card.addEventListener('mouseleave', () => {
    card.style.removeProperty('--mx');
    card.style.removeProperty('--my');
  });
});

// Jalankan mesinnya!
ambilBeritaLingkungan();
// ✅ FIX: Semua init digabung jadi satu DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  initImpactCounters();
  initTestimonial();
  renderLeaderboard('bulan');
  createHeroParticles();
  loadRewardsFromDB();
  initMitra();
  updateTestiUI();
});

function toggleFormTesti() {
  const wrap = document.getElementById('testi-form-wrap');
  wrap.style.display = wrap.style.display === 'none' ? 'block' : 'none';
}

function setRating(val) {
  document.getElementById('testi-rating').value = val;
  const stars = document.querySelectorAll('#star-input .star');
  stars.forEach((s, i) => {
    s.textContent = i < val ? '★' : '☆';
    s.style.color = i < val ? '#f59e0b' : 'var(--muted)';
  });
}

async function kirimTestimoni() {
  const sesi = localStorage.getItem('user_session');
  // baris 1907 — ganti:
if (!sesi) { showToast('error', 'Belum Login', 'Login dulu untuk kirim testimoni ya!'); return; }
  const user = JSON.parse(sesi);

  const isi = document.getElementById('testi-isi').value.trim();
  const peran = document.getElementById('testi-peran').value.trim();
  const rating = document.getElementById('testi-rating').value;

  // baris 1914 — ganti:
if (isi.length < 10) { showToast('error', 'Terlalu Pendek', 'Testimoni minimal 10 karakter ya!'); return; }

  try {
    const res = await fetch('http://localhost:3000/testimoni', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.id, nama: user.nama, peran, rating: parseInt(rating), isi })
    });
    const data = await res.json();
    if (data.success) {
  showToast('success', 'Testimoni Terkirim! 🌿', 'Makasih udah berbagi pengalamanmu!');
  document.getElementById('testi-isi').value = '';
  document.getElementById('testi-peran').value = '';
  setRating(5); // reset bintang
  toggleFormTesti();
  initTestimonial(); // refresh tampilan
} else {
  showToast('error', 'Gagal Kirim', data.message || 'Coba lagi ya.');
}
  } catch(e) {
    alert('Server mati! Nyalain Node.js dulu.');
  }
}

// Tampilin tombol tulis testimoni kalau udah login
// Tampilin tombol tulis testimoni kalau udah login
function updateTestiUI() {
  const sesi = localStorage.getItem('user_session');
  const tesTiSection = document.querySelector('#testimonial .section-inner');
  const loginHint = document.getElementById('testi-login-hint');

  if (!sesi) {
    if (!loginHint && tesTiSection) {
      const div = document.createElement('div');
      div.id = 'testi-login-hint';
      div.style.cssText = 'text-align:center;margin-top:16px;padding:14px 20px;background:var(--green-light);border-radius:12px;max-width:400px;margin-left:auto;margin-right:auto';
      div.innerHTML = `
        <p style="font-size:13px;color:var(--text);margin:0 0 10px">
          🌿 Punya pengalaman di TeensGoGreen? <strong>Bagikan testimonimu!</strong>
        </p>
        <button class="btn btn-primary" style="font-size:12px;padding:8px 18px" onclick="window.location.href='auth.html'">
          Masuk / Daftar
        </button>
      `;
      tesTiSection.appendChild(div);
    }
    const btnTesti = document.getElementById('btn-tulis-testi');
    if (btnTesti) btnTesti.style.display = 'none';
  } else {
    if (loginHint) loginHint.remove();
    const btnTesti = document.getElementById('btn-tulis-testi');
    if (btnTesti) btnTesti.style.display = 'inline-flex';
  }
}


function updatePeran() {
  const role = document.getElementById('testi-role').value;
  const program = document.getElementById('testi-program').value;
  const hasil = [role, program].filter(Boolean).join(' · ');
  document.getElementById('testi-peran').value = hasil;
}

function initMitra() {
  const mitraList = [
    { nama: 'Kementerian LHK',     logo: '../gambar/lhk.jpg' },
    { nama: 'Kemendikbud',         logo: '../gambar/kemen.jpg' },
    { nama: 'WWF Indonesia',       logo: '../gambar/wwf.jpg' },
    { nama: 'UNDP Indonesia',      logo: '../gambar/undp.jpg' },
  

  ];
  const icons = ['🏛️','🎓','🌿','🌍','🌱','☀️','📚','♻️'];
  const track = document.getElementById('marquee-track');
  if (!track) return;
  const all = [...mitraList, ...mitraList];
  track.innerHTML = all.map((m, i) => `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px 28px;background:#fff;border:1px solid var(--border);border-radius:16px;white-space:nowrap;flex-shrink:0;min-width:140px;transition:box-shadow .2s"
      onmouseover="this.style.boxShadow='0 4px 20px rgba(0,0,0,0.08)'"
      onmouseout="this.style.boxShadow='none'">
      ${m.logo
        ? `<img src="${m.logo}" alt="${m.nama}"
             style="height:44px;width:auto;max-width:100px;object-fit:contain;filter:grayscale(30%);opacity:.85;transition:all .2s"
             onmouseover="this.style.filter='grayscale(0)';this.style.opacity='1'"
             onmouseout="this.style.filter='grayscale(30%)';this.style.opacity='.85'"
             onerror="this.style.display='none';this.nextElementSibling.style.display='block'">`
        : ''}
      <span style="display:${m.logo ? 'none' : 'block'};font-size:28px">${icons[i % icons.length]}</span>
      <span style="font-size:12px;font-weight:700;color:var(--muted)">${m.nama}</span>
    </div>
  `).join('');
}