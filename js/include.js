const cache = new Map()

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

function splitURL(raw) {
    const u = new URL(raw, location.href);
    const src = u.origin + u.pathname + u.search;
    const frag = u.hash ? u.hash.slice(1) : null;
    return { src, frag }
}


async function loadDoc(src) {
    let doc = cache.get(src);
    if (!doc) {
        const res = await fetch(src, { headers: { 'X-Requested-With': 'fetch-include' } });
        if (!res.ok) throw new Error(`Include statement failed ${res.status} ${abs}`)
        const html = await res.text()
        doc = new DOMParser().parseFromString(html, 'text/html')
        cache.set(src, doc)
    }
    return doc
}

async function insert(el, url) {
    const { src, frag } = splitURL(url)
    const doc = await loadDoc(src);
    const node = frag ? doc.getElementById(frag) : doc.body;
    if (!node) throw new Error(`Fragment not found: ${frag} in ${src}`);
    el.innerHTML = node.innerHTML;
    // Shared links and assets are relative to the template, not the host page.
    el.querySelectorAll('[href], [src]').forEach(element => {
        for (const attribute of ['href', 'src']) {
            const value = element.getAttribute(attribute);
            if (value && !value.startsWith('#')) {
                element.setAttribute(attribute, new URL(value, src).href);
            }
        }
    });
}

async function includeAll(root = document) {
    // await sleep(3000)
    const nodes = Array.from(root.querySelectorAll('[data-include]'));
    await Promise.all(nodes.map(el => insert(el, el.getAttribute('data-include'))))
    enhanceAfterInclude()
    document.body.classList.add('loaded')
}

function ensureTitleSuffix() {
    const SUFFIX = ' - LHS Robotics'
    const base = (document.title || '').trim()
    document.title = base + SUFFIX
}

function enhanceAfterInclude() {
    const here = location.pathname.replace(/\/index\.html$/, '/')
    document.querySelectorAll("#NavBarSection a[href]").forEach(a => {
        const path = new URL(a.getAttribute('href'), location.href).pathname.replace(/\/index\.html$/, '/')
        if (path === here) a.setAttribute('aria-current', 'page')
    })

    const container = document.getElementById('NavBarSection')
    if (!container) return;
    const icon = container.querySelector('.hamburger-icon')
    const menu = container.querySelector('.hamburger')
    if (icon && menu) {
        menu.id = 'mobile-navigation'
        const toggle = () => {
            const active = menu.classList.toggle('active')
            icon.setAttribute('aria-expanded', active ? 'true' : 'false')
            icon.setAttribute('aria-label', active ? 'Close navigation menu' : 'Open navigation menu')
        }
        icon.addEventListener('click', toggle)
        menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
            menu.classList.remove('active')
            icon.setAttribute('aria-expanded', 'false')
            icon.setAttribute('aria-label', 'Open navigation menu')
        }))
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && menu.classList.contains('active')) toggle()
        })
        document.addEventListener('click', e => {
            if (!container.contains(e.target) && menu.classList.contains('active')) toggle()
        })
    }
    document.querySelectorAll(".back-to-top").forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault()
            window.scrollTo({ top: 0, behavior: "smooth" })
        })
    })

    document.querySelectorAll('.roma-top-button').forEach(button => {
        button.addEventListener('click', () => {
            const start = window.scrollY
            const duration = 900
            const startedAt = performance.now()

            button.classList.add('is-returning')

            const animateToTop = (now) => {
                const progress = Math.min((now - startedAt) / duration, 1)
                const eased = 1 - Math.pow(1 - progress, 4)
                window.scrollTo(0, start * (1 - eased))
                if (progress < 1) requestAnimationFrame(animateToTop)
            }

            requestAnimationFrame(animateToTop)
            setTimeout(() => button.classList.remove('is-returning'), duration)
        })
    })
    ensureTitleSuffix()
}



document.addEventListener('DOMContentLoaded', () => { includeAll(); });
