// =============================================
// TERRA AI — terra.js
// Powered by Groq API
// =============================================

const TERRA_API_KEY = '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'; // <-- ganti di sini

const TERRA_SYSTEM = `Kamu adalah Terra, asisten virtual cerdas dari platform TeensGoGreen Indonesia.
Kamu ramah, semangat, dan peduli lingkungan. Kamu berbicara dalam bahasa Indonesia yang santai tapi tetap informatif.
Gunakan emoji sesekali biar lebih hidup.

Informasi tentang TeensGoGreen:
- Platform gerakan remaja hijau Indonesia untuk pelajar SMP dan SMA
- Program yang tersedia: Green Campus (tanam pohon), Daur Ulang, Solar Youth (energi terbarukan), Ocean Guard (jaga laut)
- User bisa daftar gratis, ikut program, kumpulin poin, dan dapet badge
- Ada fitur kuis lingkungan, galeri aksi, leaderboard, dan komunitas
- Sekolah dan komunitas bisa bergabung bersama

Tugas kamu:
- Jawab pertanyaan seputar program dan fitur TeensGoGreen
- Bantu user navigasi website (daftar, login, cari program, dll)
- Kasih tips dan edukasi soal lingkungan hidup
- Semangatin user buat berkontribusi

Jawab singkat dan padat, maksimal 3-4 kalimat per pesan.`;

// =============================================
// STATE
// =============================================
let terraOpen = false;
let terraHistory = [];
let terraTyping = false;

// =============================================
// TOGGLE BUKA/TUTUP
// =============================================
function terraToggle() {
  terraOpen = !terraOpen;
  const win = document.getElementById('terra-window');
  const dot = document.getElementById('terra-notif-dot');

  if (terraOpen) {
    win.classList.remove('terra-hidden');
    dot.style.display = 'none';
    if (terraHistory.length === 0) {
      terraGreet();
    }
    setTimeout(() => {
      document.getElementById('terra-input').focus();
    }, 300);
  } else {
    win.classList.add('terra-hidden');
  }
}

// =============================================
// SAPA USER PERTAMA KALI
// =============================================
function terraGreet() {
  let nama = '';
  try {
    const sesi = localStorage.getItem('user_session');
    if (sesi) {
      const user = JSON.parse(sesi);
      nama = user.nama ? ', ' + user.nama.split(' ')[0] : '';
    }
  } catch(e) {}

  const greet = `Haii${nama}! Aku Terra 🌿 asisten virtual TeensGoGreen. Ada yang bisa aku bantu hari ini?`;
  terraAddMsg('ai', greet);
}

// =============================================
// KIRIM PESAN
// =============================================
async function terraSend(teks) {
  const input = document.getElementById('terra-input');
  const pesan = teks || input.value.trim();
  if (!pesan || terraTyping) return;

  input.value = '';
  document.getElementById('terra-quick').style.display = 'none';
  terraAddMsg('user', pesan);

  terraHistory.push({ role: 'user', content: pesan });

  terraShowTyping();
  const balasan = await terraAsk();
  terraHideTyping();

  terraAddMsg('ai', balasan);
  terraHistory.push({ role: 'assistant', content: balasan });
}

// =============================================
// CALL GROQ API
// =============================================
async function terraAsk() {
  terraTyping = true;
  try {
    const messages = [
      { role: 'system', content: TERRA_SYSTEM },
      ...terraHistory
    ];

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TERRA_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: messages,
        temperature: 0.75,
        max_tokens: 256
      })
    });

    const data = await res.json();

    if (data.choices && data.choices[0]) {
      terraTyping = false;
      return data.choices[0].message.content;
    } else {
      terraTyping = false;
      console.error('Groq error:', data);
      return 'Waduh, aku lagi gangguan bentar 😅 Coba tanya lagi ya!';
    }
  } catch(err) {
    terraTyping = false;
    console.error('Terra fetch error:', err);
    return 'Koneksi aku lagi bermasalah nih 🙏 Coba beberapa saat lagi ya!';
  }
}

// =============================================
// RENDER PESAN
// =============================================
function terraAddMsg(tipe, teks) {
  const body = document.getElementById('terra-body');
  const now = new Date();
  const jam = now.getHours().toString().padStart(2,'0') + '.' + now.getMinutes().toString().padStart(2,'0');

  const div = document.createElement('div');
  div.className = `terra-msg ${tipe === 'ai' ? 'terra-ai' : 'terra-user'}`;
  div.innerHTML = `
    <div class="terra-bubble-msg">${teks.replace(/\n/g, '<br>')}</div>
    <div class="terra-time">${jam}</div>
  `;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
}

// =============================================
// TYPING INDICATOR
// =============================================
function terraShowTyping() {
  const body = document.getElementById('terra-body');
  const el = document.createElement('div');
  el.id = 'terra-typing-el';
  el.className = 'terra-typing';
  el.innerHTML = '<span></span><span></span><span></span>';
  body.appendChild(el);
  body.scrollTop = body.scrollHeight;
}

function terraHideTyping() {
  const el = document.getElementById('terra-typing-el');
  if (el) el.remove();
}

// =============================================
// NOTIF DOT — muncul setelah 3 detik
// =============================================
setTimeout(() => {
  if (!terraOpen) {
    const dot = document.getElementById('terra-notif-dot');
    if (dot) dot.style.display = 'block';
  }
}, 3000);