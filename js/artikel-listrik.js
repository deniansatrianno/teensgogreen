 const obs = new IntersectionObserver(entries => entries.forEach(e => {
            if (e.isIntersecting) e.target.classList.add('show')
        }), { threshold: .12 })
        document.querySelectorAll('.fade-up').forEach(el => obs.observe(el))