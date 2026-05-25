// Cek kalau udah login, redirect ke home
const session = localStorage.getItem('user_session');
if (session) window.location.href = 'home.html';

// Ambil tab dari URL (auth.html?tab=daftar)
const urlParams = new URLSearchParams(window.location.search);
const tabParam = urlParams.get('tab');
if (tabParam === 'daftar') switchTab('daftar');

// ============================================================
// TAB SWITCHING
// ============================================================
function switchTab(tab) {
  document.querySelectorAll('.auth-tab').forEach((t, i) => {
    t.classList.toggle('active', (tab === 'login' && i === 0) || (tab === 'daftar' && i === 1));
  });
  document.getElementById('form-login').classList.toggle('active', tab === 'login');
  document.getElementById('form-daftar').classList.toggle('active', tab === 'daftar');
  hideAlert();
}

// ============================================================
// ALERT
// ============================================================
function showAlert(msg, type = 'error') {
  const el = document.getElementById('auth-alert');
  el.textContent = msg;
  el.className = `auth-alert ${type}`;
  el.style.display = 'block';
}
function hideAlert() {
  document.getElementById('auth-alert').style.display = 'none';
}

// ============================================================
// PASSWORD TOGGLE
// ============================================================
function togglePw(id, btn) {
  const inp = document.getElementById(id);
  const isText = inp.type === 'text';
  inp.type = isText ? 'password' : 'text';
  btn.querySelector('.eye-icon').textContent = isText ? '👁' : '🙈';
}

// ============================================================
// PASSWORD STRENGTH
// ============================================================
function checkStrength(val) {
  let score = 0;
  if (val.length >= 6) score++;
  if (val.length >= 10) score++;
  if (/[A-Z]/.test(val) || /[0-9]/.test(val)) score++;
  if (/[^a-zA-Z0-9]/.test(val)) score++;

  const colors = ['rgba(94,139,119,0.12)', '#E24B4A', '#EF9F27', '#5E8B77', '#3B6D11'];
  const labels = ['', 'Lemah', 'Lumayan', 'Kuat', 'Sangat kuat'];
  const labelColors = ['', '#E24B4A', '#EF9F27', '#5E8B77', '#3B6D11'];

  for (let i = 1; i <= 4; i++) {
    document.getElementById('sb' + i).style.background = i <= score ? colors[score] : colors[0];
  }

  const lbl = document.getElementById('strength-label');
  if (lbl) {
    lbl.textContent = val.length > 0 ? labels[score] : '';
    lbl.style.color = labelColors[score];
  }
}

// ============================================================
// LOGIN
// ============================================================
async function submitLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass = document.getElementById('l-password').value;
  const btn = document.getElementById('btn-login');

  if (!email || !pass) { showAlert('Isi email dan password dulu!'); return; }

  btn.disabled = true; btn.textContent = 'Memproses...';
  hideAlert();

  try {
    const res = await fetch('http://localhost:3000/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });
    const data = await res.json();

    if (data.success) {
      ['badge_riwayat','my_badges','my_poin','notif_list','dm_list','notifs','tgg_notif']
        .forEach(k => localStorage.removeItem(k));
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('misi_') || k.startsWith('upload_preview_')) localStorage.removeItem(k);
      });

      localStorage.setItem('user_session', JSON.stringify(data.user));
      showAlert('Login berhasil! Mengalihkan...', 'success');
      setTimeout(() => window.location.href = 'home.html', 800);
    } else {
      showAlert(data.message || 'Email atau password salah!');
      btn.disabled = false; btn.textContent = 'Masuk Sekarang 🌿';
    }
  } catch(err) {
    showAlert('Server mati! Nyalain Node.js dulu.');
    btn.disabled = false; btn.textContent = 'Masuk Sekarang 🌿';
  }
}

// ============================================================
// DAFTAR
// ============================================================
async function submitDaftar() {
  const nama = document.getElementById('d-nama').value.trim();
  const email = document.getElementById('d-email').value.trim();
  const pass = document.getElementById('d-password').value;
  const sekolah = document.getElementById('d-sekolah').value.trim();
  const kota = document.getElementById('d-kota').value.trim();
  const btn = document.getElementById('btn-daftar');

  if (!nama || !email || !pass || !sekolah || !kota) { showAlert('Semua field harus diisi!'); return; }
  if (pass.length < 6) { showAlert('Password minimal 6 karakter!'); return; }

  btn.disabled = true; btn.textContent = 'Memproses...';
  hideAlert();

  try {
    const res = await fetch('http://localhost:3000/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama, email, password: pass, sekolah, kota })
    });
    const data = await res.json();

    if (!res.ok) {
      const pesanError = data.error || '';
      if (pesanError.includes('Duplicate entry')) {
        showAlert('Email sudah terdaftar! Coba login atau gunakan email lain.');
      } else {
        showAlert(pesanError || 'Gagal daftar, coba lagi.');
      }
      btn.disabled = false; btn.textContent = 'Daftar Sekarang 🌱';
      return;
    }

    if (data.success) {
      showAlert('Berhasil daftar! Silakan login.', 'success');
      setTimeout(() => switchTab('login'), 1200);
      btn.disabled = false; btn.textContent = 'Daftar Sekarang 🌱';
    }
  } catch(err) {
    showAlert('Server mati! Nyalain Node.js dulu.');
    btn.disabled = false; btn.textContent = 'Daftar Sekarang 🌱';
  }
}

// Enter key support
document.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const loginActive = document.getElementById('form-login').classList.contains('active');
    if (loginActive) submitLogin();
    else submitDaftar();
  }
});

// ============================================================
// FLOATING LEAVES ANIMATION
// ============================================================
const canvas = document.getElementById('leaves-canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
window.addEventListener('resize', () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});

const LEAF_EMOJIS = ['🍃', '🌿', '🍀', '☘️'];
const leaves = [];

function createLeaf(randomY = false) {
  return {
    x: Math.random() * canvas.width,
    y: randomY ? Math.random() * canvas.height : canvas.height + 30,
    size: 13 + Math.random() * 16,
    speed: 0.5 + Math.random() * 1.0,
    drift: (Math.random() - 0.5) * 0.8,
    rotation: Math.random() * 360,
    rotSpeed: (Math.random() - 0.5) * 2,
    opacity: 0.35 + Math.random() * 0.45,
    emoji: LEAF_EMOJIS[Math.floor(Math.random() * LEAF_EMOJIS.length)]
  };
}

for (let i = 0; i < 18; i++) {
  leaves.push(createLeaf(true));
}

function animateLeaves() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  leaves.forEach((leaf, i) => {
    leaf.y -= leaf.speed;
    leaf.x += leaf.drift;
    leaf.rotation += leaf.rotSpeed;

    ctx.save();
    ctx.globalAlpha = leaf.opacity;
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate((leaf.rotation * Math.PI) / 180);
    ctx.font = `${leaf.size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(leaf.emoji, 0, 0);
    ctx.restore();

    if (leaf.y < -30) leaves[i] = createLeaf(false);
  });
  requestAnimationFrame(animateLeaves);
}

animateLeaves();

setInterval(() => {
  if (leaves.length < 22) leaves.push(createLeaf(false));
}, 1800);