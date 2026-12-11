(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  /* ----------------------------------------------------------------------
     Theme
     ---------------------------------------------------------------------- */

  const readStoredTheme = () => {
    try {
      return localStorage.getItem('theme');
    } catch (error) {
      return null;
    }
  };

  const storeTheme = (theme) => {
    try {
      localStorage.setItem('theme', theme);
    } catch (error) {
      /* Storage can be unavailable; the theme still applies for this visit. */
    }
  };

  const themeToggle = document.querySelector('[data-theme-toggle]');

  const syncThemeUi = () => {
    const isDark = root.dataset.theme === 'dark';
    const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

    if (themeToggle) {
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute('content', isDark ? '#050b16' : '#f7f9fc');
    }
  };

  const applyTheme = (theme, persist) => {
    root.dataset.theme = theme;
    if (persist) storeTheme(theme);
    syncThemeUi();
  };

  applyTheme(
    root.dataset.theme === 'dark' || root.dataset.theme === 'light'
      ? root.dataset.theme
      : systemTheme.matches
        ? 'dark'
        : 'light',
    false
  );

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', (event) => {
      if (!readStoredTheme()) {
        applyTheme(event.matches ? 'dark' : 'light', false);
      }
    });
  }

  /* ----------------------------------------------------------------------
     Mobile menu
     ---------------------------------------------------------------------- */

  const menu = document.querySelector('[data-menu]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const menuClose = document.querySelector('[data-menu-close]');
  const menuOverlay = document.querySelector('[data-menu-overlay]');
  let lastFocusedElement = null;

  if (menu) {
    menu.inert = true;
  }

  const setMenuOpen = (open) => {
    if (!menu || !menuToggle) return;

    menu.classList.toggle('is-open', open);
    menuOverlay?.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = !open;
    document.body.classList.toggle('menu-open', open);

    if (open) {
      lastFocusedElement = document.activeElement;
      window.setTimeout(() => {
        menu.querySelector('a, button')?.focus();
      }, 40);
    } else if (lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus();
    }
  };

  menuToggle?.addEventListener('click', () => {
    setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
  });

  menuClose?.addEventListener('click', () => setMenuOpen(false));
  menuOverlay?.addEventListener('click', () => setMenuOpen(false));

  menu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (!menu?.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      setMenuOpen(false);
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = [...menu.querySelectorAll('a[href], button:not([disabled])')];
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 980 && menu?.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  });

  /* ----------------------------------------------------------------------
     Header, back-to-top, and active-section navigation
     ---------------------------------------------------------------------- */

  const header = document.querySelector('[data-header]');
  const backToTop = document.querySelector('[data-back-to-top]');

  const navLinks = [...document.querySelectorAll('.site-nav a, .mobile-links a')];
  const sections = [...document.querySelectorAll('main section[id]')];

  const setActiveSection = (id) => {
    navLinks.forEach((link) => {
      if (link.getAttribute('href') === `#${id}`) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const updateActiveSection = () => {
    if (!sections.length) return;

    const offset = (header?.offsetHeight || 0) + 96;
    let current = sections[0].id;

    sections.forEach((section) => {
      if (section.offsetTop - offset <= window.scrollY) {
        current = section.id;
      }
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
      current = sections[sections.length - 1].id;
    }

    setActiveSection(current);
  };

  const updateScrollState = () => {
    const scrolled = window.scrollY > 8;
    header?.classList.toggle('is-scrolled', scrolled);

    if (backToTop) {
      const visible = window.scrollY > 600;
      backToTop.classList.toggle('is-visible', visible);
      backToTop.setAttribute('aria-hidden', String(!visible));
      backToTop.tabIndex = visible ? 0 : -1;
    }

    updateActiveSection();
  };

  let scrollTick = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTick) return;
      scrollTick = true;
      window.requestAnimationFrame(() => {
        updateScrollState();
        scrollTick = false;
      });
    },
    { passive: true }
  );
  updateScrollState();

  backToTop?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  });

  /* ----------------------------------------------------------------------
     Reveal-on-scroll
     ---------------------------------------------------------------------- */

  const revealItems = [...document.querySelectorAll('[data-reveal]')];

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', (event) => {
      if (event.matches) {
        revealItems.forEach((item) => item.classList.add('is-visible'));
      }
    });
  }

  /* ----------------------------------------------------------------------
     Copy email
     ---------------------------------------------------------------------- */

  const copyButton = document.querySelector('[data-copy-email]');

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the legacy path below. */
      }
    }

    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }

    area.remove();
    return copied;
  };

  if (copyButton) {
    const copyStatus = copyButton.querySelector('.copy-status');

    copyButton.addEventListener('click', async () => {
      const email = copyButton.dataset.email || '';
      const copied = await copyText(email);

      if (copyStatus) {
        copyStatus.textContent = copied ? 'Copied' : 'Copy failed';
        if (copied) {
          window.setTimeout(() => {
            copyStatus.textContent = '';
          }, 1800);
        }
      }
    });
  }

  /* ----------------------------------------------------------------------
     Footer year
     ---------------------------------------------------------------------- */

  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
})();
