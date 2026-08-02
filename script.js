(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------
     Phase toggle (day / night theme) — persisted, respects system pref
     ------------------------------------------------------------------- */
  const root = document.documentElement;
  const phaseToggle = document.getElementById('phaseToggle');

  function applyTheme(theme, { persist = true } = {}) {
    root.setAttribute('data-theme', theme);
    phaseToggle.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    if (persist) {
      try { localStorage.setItem('solace-theme', theme); } catch (e) { /* storage unavailable */ }
    }
  }

  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem('solace-theme'); } catch (e) { /* storage unavailable */ }
    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved, { persist: false });
    } else {
      const hour = new Date().getHours();
      applyTheme(hour >= 7 && hour < 19 ? 'light' : 'dark', { persist: false });
    }
  })();

  if (phaseToggle) phaseToggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  /* ---------------------------------------------------------------------
     Mobile nav
     ------------------------------------------------------------------- */
  const nav = document.getElementById('nav');
  const navBurger = document.getElementById('navBurger');
  if (navBurger && nav) navBurger.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    navBurger.setAttribute('aria-expanded', String(isOpen));
  });
  document.querySelectorAll('.nav-mobile a').forEach(a => {
    a.addEventListener('click', () => {
      nav.classList.remove('is-open');
      navBurger.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if (prefersReducedMotion) {
    revealEls.forEach(el => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => revealObserver.observe(el));
  }

  /* ---------------------------------------------------------------------
     Hero boot terminal — typewriter, then reveal desktop mockup
     ------------------------------------------------------------------- */
  const bootLinesEl = document.getElementById('bootLines');
  const bootCursor = document.getElementById('bootCursor');
  const desktopReveal = document.getElementById('desktopReveal');

  const bootScript = [
    { text: '[  0.412000] solace-kernel: initializing…', cls: '' },
    { text: '[  0.803000] fs: mounting root (btrfs, snapshot 214)', cls: '' },
    { text: '[  1.114000] net: link up — eth0', cls: '' },
    { text: '[  1.398000] compositor: wayland session starting', cls: '' },
    { text: '[  1.611000] theme: phase detected — adjusting palette', cls: 'hi' },
    { text: '[  1.802000] boot complete — welcome back', cls: 'ok' },
  ];

  function typeLine(line, cb) {
    let i = 0;
    const span = document.createElement('span');
    if (line.cls) span.className = line.cls;
    bootLinesEl.appendChild(span);
    bootLinesEl.appendChild(document.createTextNode('\n'));

    function step() {
      if (i <= line.text.length) {
        span.textContent = line.text.slice(0, i);
        i++;
        setTimeout(step, 8 + Math.random() * 10);
      } else {
        cb();
      }
    }
    step();
  }

  function runBootSequence(lines, idx = 0) {
    if (idx >= lines.length) {
      setTimeout(() => {
        bootCursor.style.display = 'none';
        desktopReveal.classList.add('is-active');
      }, 500);
      return;
    }
    typeLine(lines[idx], () => setTimeout(() => runBootSequence(lines, idx + 1), 140));
  }

  function startBoot() {
    bootLinesEl.textContent = '';
    bootCursor.style.display = 'inline-block';
    desktopReveal.classList.remove('is-active');
    if (prefersReducedMotion) {
      bootLinesEl.textContent = bootScript.map(l => l.text).join('\n');
      bootCursor.style.display = 'none';
      desktopReveal.classList.add('is-active');
    } else {
      runBootSequence(bootScript);
    }
  }

  const bootObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        startBoot();
        bootObserver.disconnect();
      }
    });
  }, { threshold: 0.4 });
  const __bt=document.getElementById('bootTerminal');
  if(__bt) bootObserver.observe(__bt);

  /* ---------------------------------------------------------------------
     Desktop showcase tabs
     ------------------------------------------------------------------- */
  const tabBtns = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.showcase-panel');
  const showcaseTitle = document.getElementById('showcaseTitle');
  const titles = {
    editor: 'editor — main.rs',
    terminal: 'terminal — zsh',
    files: 'files — ~/',
    launcher: 'launcher',
    notifications: 'notification center',
    settings: 'settings — appearance',
  };

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
      panels.forEach(p => p.classList.toggle('is-active', p.dataset.panel === target));
      showcaseTitle.textContent = titles[target] || '';
    });
  });

  /* ---------------------------------------------------------------------
     Stat counters
     ------------------------------------------------------------------- */
  const statEls = document.querySelectorAll('.stat-num');

  function animateCount(el) {
    const target = parseFloat(el.dataset.target);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    if (prefersReducedMotion) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = value.toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        statObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });
  statEls.forEach(el => statObserver.observe(el));

  /* ---------------------------------------------------------------------
     CLI demo terminal — looping command typewriter
     ------------------------------------------------------------------- */
  const cliLinesEl = document.getElementById('cliLines');
  const cliCursor = document.getElementById('cliCursor');

  const cliScript = [
    { text: '~$ solace install --sandbox figma', cls: '' },
    { text: 'resolving dependencies…', cls: '' },
    { text: 'figma installed in isolated view', cls: 'ok' },
    { text: '~$ solace rollback figma', cls: '' },
    { text: 'reverted to previous version — 0.4s', cls: 'ok' },
  ];

  let cliRunning = false;

  function typeCliLine(line, cb) {
    let i = 0;
    const span = document.createElement('span');
    if (line.cls) span.className = line.cls;
    cliLinesEl.appendChild(span);
    cliLinesEl.appendChild(document.createTextNode('\n'));
    function step() {
      if (i <= line.text.length) {
        span.textContent = line.text.slice(0, i);
        i++;
        setTimeout(step, 10 + Math.random() * 12);
      } else {
        cb();
      }
    }
    step();
  }

  function runCliSequence(idx = 0) {
    if (idx >= cliScript.length) {
      setTimeout(() => { cliLinesEl.textContent = ''; runCliSequence(0); }, 2200);
      return;
    }
    typeCliLine(cliScript[idx], () => setTimeout(() => runCliSequence(idx + 1), 260));
  }

  function startCli() {
    if (cliRunning) return;
    cliRunning = true;
    if (prefersReducedMotion) {
      cliLinesEl.textContent = cliScript.map(l => l.text).join('\n');
      cliCursor.style.display = 'none';
    } else {
      runCliSequence();
    }
  }

  const cliObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        startCli();
        cliObserver.disconnect();
      }
    });
  }, { threshold: 0.4 });
  const __cl=document.getElementById('cliLines');
  if(__cl){ const __tw=__cl.closest('.terminal-window'); if(__tw) cliObserver.observe(__tw);}

})();

/* ---------------------------------------------------------------------
   FAQ accordion (docs page)
   ------------------------------------------------------------------- */
(() => {
  const items = document.querySelectorAll('.accordion-item');
  if (!items.length) return;
  items.forEach(item => {
    const trigger = item.querySelector('.accordion-trigger');
    trigger.addEventListener('click', () => {
      const wasOpen = item.classList.contains('is-open');
      items.forEach(i => i.classList.remove('is-open'));
      if (!wasOpen) item.classList.add('is-open');
    });
  });
})();

/* ---------------------------------------------------------------------
   Docs sidebar — highlight section in view
   ------------------------------------------------------------------- */
(() => {
  const sideLinks = document.querySelectorAll('.docs-side a');
  const sections = document.querySelectorAll('.docs-content section[id]');
  if (!sideLinks.length || !sections.length) return;
  const map = {};
  sideLinks.forEach(a => { map[a.getAttribute('href').replace('#', '')] = a; });
  const docsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        sideLinks.forEach(a => a.classList.remove('is-active'));
        const link = map[entry.target.id];
        if (link) link.classList.add('is-active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  sections.forEach(s => docsObserver.observe(s));
})();

/* ---------------------------------------------------------------------
   Benchmark bars (performance page)
   ------------------------------------------------------------------- */
(() => {
  const bars = document.querySelectorAll('.bench-fill');
  if (!bars.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const benchObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const fill = entry.target;
        const value = fill.dataset.value || '0';
        requestAnimationFrame(() => { fill.style.width = reduced ? value : value; });
        benchObserver.unobserve(fill);
      }
    });
  }, { threshold: 0.4 });
  bars.forEach(bar => {
    bar.style.width = '0%';
    benchObserver.observe(bar);
  });
})();

/* ---------------------------------------------------------------------
   Live theming swatches (desktop page) — previews accent colors
   ------------------------------------------------------------------- */
(() => {
  const panel = document.querySelector('.swatch-panel');
  if (!panel) return;
  const swatches = panel.querySelectorAll('.swatch');
  const resetBtn = panel.querySelector('.swatch-reset');
  const root = document.documentElement;

  swatches.forEach(sw => {
    sw.addEventListener('click', () => {
      swatches.forEach(s => s.classList.remove('is-active'));
      sw.classList.add('is-active');
      root.style.setProperty('--accent', sw.dataset.accent);
      root.style.setProperty('--accent-2', sw.dataset.accent2);
      root.style.setProperty('--accent-soft', sw.dataset.accentSoft);
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      swatches.forEach(s => s.classList.remove('is-active'));
      root.style.removeProperty('--accent');
      root.style.removeProperty('--accent-2');
      root.style.removeProperty('--accent-soft');
    });
  }
})();

/* ---------------------------------------------------------------------
   Settings mock toggles (desktop page) — decorative interactivity
   ------------------------------------------------------------------- */
(() => {
  const toggles = document.querySelectorAll('.ms-toggle');
  toggles.forEach(t => {
    t.addEventListener('click', () => t.classList.toggle('is-on'));
  });
})();
