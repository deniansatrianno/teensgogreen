function nav(id, el) {
      document.querySelectorAll('.page').forEach(p => p.classList.remove('active'))
      document.getElementById('page-' + id).classList.add('active')
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'))
      el.classList.add('active')
    }
    function openM(id) { document.getElementById(id).classList.add('open') }
    function closeM(id) { document.getElementById(id).classList.remove('open') }
    document.querySelectorAll('.modal-bg').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open') }))
    function konfHapus(lbl) { document.getElementById('hapus-label').textContent = lbl; openM('m-hapus') }
    function toast(msg) {
      const el = document.createElement('div')
      el.className = 'toast-item'
      el.textContent = msg
      document.getElementById('toast').appendChild(el)
      setTimeout(() => el.remove(), 3200)
    }
    function handleLogout() {
      if (confirm('Yakin logout dari Command Center?')) {
        toast('👋 Logout berhasil')
        setTimeout(() => location.href = 'home.html', 1500)
      }
    }
  