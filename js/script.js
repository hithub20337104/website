/**
 * 杰杰个人网站 - 交互系统
 * 性能优化版 v3
 *
 * 优化要点：
 * - 磁吸按钮使用 rAF 节流 + layout 缓存
 * - 光标循环更轻量
 * - 滚动监听 passive + 减少 DOM 查询
 */

document.addEventListener('DOMContentLoaded', function() {
    initLoaderSequence();
    initHamburgerMenu();
});

// ========================================
// 1. 加载序列 — Hero Canvas 后台预跑
// ========================================
function initLoaderSequence() {
    const loader = document.getElementById('loader');
    
    if (typeof startHeroCanvas === 'function') {
        startHeroCanvas();
    }
    
    setTimeout(() => {
        if (loader) loader.classList.add('hidden');
        document.body.style.overflow = '';
        initCustomCursor();
        initMagneticButtons();
        initScrollAnimations();
        initNavigation();
        initBackToTop();
    }, 2400);
    
    setTimeout(() => {
        if (loader && !loader.classList.contains('hidden')) {
            loader.classList.add('hidden');
            document.body.style.overflow = '';
            initCustomCursor();
            initMagneticButtons();
            initScrollAnimations();
            initNavigation();
            initBackToTop();
        }
    }, 5000);
}

// ========================================
// 2. 汉堡菜单
// ========================================
function initHamburgerMenu() {
    const toggle = document.getElementById('navToggle');
    const navLinks = document.querySelector('.nav-links');
    if (!toggle || !navLinks) return;
    
    toggle.addEventListener('click', function() {
        this.classList.toggle('active');
        navLinks.classList.toggle('open');
        document.body.style.overflow = navLinks.classList.contains('open') ? 'hidden' : '';
    });
    
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            toggle.classList.remove('active');
            navLinks.classList.remove('open');
            document.body.style.overflow = '';
        });
    });
}

// ========================================
// 3. 自定义光标（轻量化）
// ========================================
function initCustomCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    
    const cursor = document.getElementById('cursor');
    const cursorDot = document.getElementById('cursorDot');
    if (!cursor || !cursorDot) return;
    
    let mx = 0, my = 0, cx = 0, cy = 0, dx = 0, dy = 0;
    let running = false;
    
    function frame() {
        cx += (mx - cx) * 0.15;
        cy += (my - cy) * 0.15;
        dx += (mx - dx) * 0.35;
        dy += (my - dy) * 0.35;
        cursor.style.left = cx + 'px';
        cursor.style.top = cy + 'px';
        cursorDot.style.left = dx + 'px';
        cursorDot.style.top = dy + 'px';
        if (running) requestAnimationFrame(frame);
    }
    
    document.addEventListener('mousemove', e => {
        mx = e.clientX;
        my = e.clientY;
        if (!running) { running = true; requestAnimationFrame(frame); }
        // 恢复可见性
        if (cursor.style.opacity !== '1') { cursor.style.opacity = '1'; cursorDot.style.opacity = '1'; }
    }, { passive: true });
    
    document.addEventListener('mouseleave', () => {
        cursor.style.opacity = '0';
        cursorDot.style.opacity = '0';
    }, { passive: true });
    
    document.addEventListener('mouseenter', () => {
        cursor.style.opacity = '1';
        cursorDot.style.opacity = '1';
    }, { passive: true });
    
    // 悬停状态委托（减少绑定数量）
    document.addEventListener('mouseover', e => {
        const t = e.target.closest('a, button, .magnetic-btn, .work-entry');
        cursor.classList.toggle('hover', !!t);
    }, { passive: true });
}

// ========================================
// 4. 磁吸按钮（rAF 节流）
// ========================================
function initMagneticButtons() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    
    document.querySelectorAll('.magnetic-btn').forEach(el => {
        let ticking = false;
        el.addEventListener('mousemove', e => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(() => {
                    const rect = el.getBoundingClientRect();
                    const dx = e.clientX - (rect.left + rect.width / 2);
                    const dy = e.clientY - (rect.top + rect.height / 2);
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 120) {
                        const s = (1 - dist / 120) * 0.25;
                        el.style.transform = `translate(${dx * s}px, ${dy * s}px)`;
                    }
                    ticking = false;
                });
            }
        }, { passive: true });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; }, { passive: true });
    });
}

// ========================================
// 5. 滚动渐入动画
// ========================================
function initScrollAnimations() {
    const elements = document.querySelectorAll('.reveal');
    if (!elements.length) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const parent = entry.target.parentElement;
                const idx = parent ? Array.from(parent.children).indexOf(entry.target) : 0;
                entry.target.style.transitionDelay = `${idx * 0.08}s`;
                requestAnimationFrame(() => entry.target.classList.add('visible'));
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    
    elements.forEach(el => observer.observe(el));
}

// ========================================
// 6. 导航系统
// ========================================
function initNavigation() {
    const navbar = document.querySelector('.navbar');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id]');
    if (!navbar || !navLinks.length) return;
    
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(() => {
                const sy = window.scrollY || window.pageYOffset;
                navbar.classList.toggle('scrolled', sy > 80);
                
                if (sections.length) {
                    let current = '';
                    sections.forEach(s => {
                        const top = s.offsetTop - 150;
                        if (sy >= top && sy < top + s.offsetHeight) current = s.id;
                    });
                    navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href')?.slice(1) === current));
                }
                ticking = false;
            });
        }
    }, { passive: true });
    
    navLinks.forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const id = link.getAttribute('href')?.slice(1);
            if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
}

// ========================================
// 7. 回到顶部
// ========================================
function initBackToTop() {
    const btn = document.getElementById('back-to-top');
    if (!btn) return;
    
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(() => {
                btn.classList.toggle('visible', (window.scrollY || window.pageYOffset) > window.innerHeight * 0.5);
                ticking = false;
            });
        }
    }, { passive: true });
    
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}