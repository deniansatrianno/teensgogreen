// ============================================================
// TESTIMONI — tambahkan ke home.js kamu
// Disesuaikan dengan auth localStorage (sesuai pola server.js)
// ============================================================

const API_BASE = 'http://localhost:3000';

let testiData      = [];
let testiIndex     = 0;
let selectedRating = 5;

// ── Helper: inisial dari nama ──
function buatInisial(nama) {
    const parts = nama.trim().split(' ');
    return parts.length >= 2
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : nama.substring(0, 2).toUpperCase();
}

// ── Helper: warna unik per nama ──
function warnaDariNama(nama) {
    const warna = ['#22a050','#2196f3','#ff9800','#9c27b0','#e91e63','#00bcd4'];
    let h = 0;
    for (let i = 0; i < nama.length; i++) h = nama.charCodeAt(i) + ((h << 5) - h);
    return warna[Math.abs(h) % warna.length];
}

function renderBintang(rating) {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
}

// ── Load testimoni dari API ──
async function loadTestimoni() {
    try {
        const res  = await fetch(`${API_BASE}/testimoni`);
        const json = await res.json();

        document.getElementById('testi-loading').style.display = 'none';

        if (!json.success || json.data.length === 0) {
            document.getElementById('testi-empty').style.display = 'block';
            return;
        }

        testiData  = json.data;
        testiIndex = 0;
        renderTesti();

    } catch (err) {
        document.getElementById('testi-loading').innerHTML =
            '⚠️ Gagal memuat testimoni. Coba refresh halaman.';
        console.error('loadTestimoni error:', err);
    }
}

// ── Render kartu ke carousel ──
function renderTesti() {
    const track = document.getElementById('testi-track');
    const dots  = document.getElementById('testi-dots');

    track.innerHTML = '';
    dots.innerHTML  = '';

    testiData.forEach((t, i) => {
        const inisial = buatInisial(t.nama);
        const warna   = warnaDariNama(t.nama);

        const card = document.createElement('div');
        card.className = 'testi-card';
        card.innerHTML = `
          <div class="testi-stars">${renderBintang(t.rating)}</div>
          <p class="testi-quote">"${t.isi}"</p>
          <div class="testi-author">
            <div class="testi-avatar"
              style="background:${warna};color:#fff;font-size:15px;font-weight:800;
                     display:flex;align-items:center;justify-content:center;
                     border-radius:50%;width:42px;height:42px;flex-shrink:0">
              ${inisial}
            </div>
            <div>
              <div class="testi-name">${t.nama}</div>
              <div class="testi-role">${t.peran || 'Anggota Teens Go Green'}</div>
            </div>
          </div>`;
        track.appendChild(card);

        const dot = document.createElement('div');
        dot.style.cssText = `width:8px;height:8px;border-radius:50%;background:${i===0?'var(--green)':'var(--border)'};cursor:pointer;transition:background .2s`;
        dot.onclick = () => goTesti(i);
        dots.appendChild(dot);
    });

    document.getElementById('testi-track').style.display = '';
    document.getElementById('testi-nav').style.display   = 'flex';
    goTesti(0);
}

function goTesti(i) {
    testiIndex = i;
    document.querySelectorAll('.testi-card').forEach((c, idx) => {
        c.style.display = idx === i ? 'block' : 'none';
    });
    document.querySelectorAll('#testi-dots div').forEach((d, idx) => {
        d.style.background = idx === i ? 'var(--green)' : 'var(--border)';
    });
}

function prevTesti() { goTesti(testiIndex > 0 ? testiIndex - 1 : testiData.length - 1); }
function nextTesti() { goTesti(testiIndex < testiData.length - 1 ? testiIndex + 1 : 0); }

// ── Init saat halaman load ──
document.addEventListener('DOMContentLoaded', () => {
    // Cek login dari localStorage (sama seperti login endpoint kamu)
    const user = JSON.parse(localStorage.getItem('tgg_user') || 'null');
    if (user) {
        document.getElementById('testi-form-wrap').style.display = 'block';
    }

    // Star picker
    const stars = document.querySelectorAll('#star-picker .star');
    stars.forEach(s => {
        s.addEventListener('mouseenter', () => highlightStars(+s.dataset.v));
        s.addEventListener('mouseleave', () => highlightStars(selectedRating));
        s.addEventListener('click', () => {
            selectedRating = +s.dataset.v;
            document.getElementById('testi-rating').value = selectedRating;
            highlightStars(selectedRating);
        });
    });
    highlightStars(5);

    loadTestimoni();
});

function highlightStars(n) {
    document.querySelectorAll('#star-picker .star').forEach(s => {
        s.textContent = +s.dataset.v <= n ? '⭐' : '☆';
    });
}

// ── Kirim testimoni ──
async function kirimTestimoni() {
    // Ambil user dari localStorage (sesuai pola server.js kamu)
    const user = JSON.parse(localStorage.getItem('tgg_user') || 'null');
    if (!user) {
        alert('Kamu harus login dulu untuk mengirim testimoni!');
        return;
    }

    const peran  = document.getElementById('testi-peran').value.trim();
    const isi    = document.getElementById('testi-isi').value.trim();
    const rating = parseInt(document.getElementById('testi-rating').value);
    const msg    = document.getElementById('testi-form-msg');

    if (isi.length < 10) {
        tampilPesan(msg, '⚠️ Testimoni minimal 10 karakter.', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/testimoni`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: user.id,   // dari hasil login kamu: res.json({ user: results[0] })
                nama:    user.nama,
                peran,
                rating,
                isi
            })
        });
        const json = await res.json();

        if (json.success) {
            tampilPesan(msg, '✅ ' + json.message, 'success');
            document.getElementById('testi-peran').value = '';
            document.getElementById('testi-isi').value   = '';
            selectedRating = 5;
            highlightStars(5);
            setTimeout(loadTestimoni, 1000);
        } else {
            tampilPesan(msg, '⚠️ ' + (json.message || json.error), 'error');
        }
    } catch (err) {
        tampilPesan(msg, '⚠️ Gagal terhubung ke server.', 'error');
        console.error('kirimTestimoni error:', err);
    }
}

function tampilPesan(el, teks, tipe) {
    el.style.display    = 'block';
    el.textContent      = teks;
    el.style.background = tipe === 'success' ? 'rgba(34,160,80,.08)' : 'rgba(220,60,60,.06)';
    el.style.border     = tipe === 'success' ? '1px solid rgba(34,160,80,.2)' : '1px solid rgba(220,60,60,.2)';
    el.style.color      = tipe === 'success' ? 'var(--green)' : '#b83030';
    setTimeout(() => { el.style.display = 'none'; }, 4000);
}