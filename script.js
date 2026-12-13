(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ----------------------------------------------------------------------
     Decorative chrome: scroll progress + cursor glow
     ---------------------------------------------------------------------- */

  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  const progressFill = document.createElement('span');
  progressBar.append(progressFill);
  document.body.append(progressBar);

  const cursorGlow = document.createElement('div');
  cursorGlow.className = 'cursor-glow';
  cursorGlow.setAttribute('aria-hidden', 'true');
  document.body.append(cursorGlow);

  let glowX = 0;
  let glowY = 0;
  let glowTargetX = 0;
  let glowTargetY = 0;
  let glowFrame = 0;

  const paintGlow = () => {
    glowX += (glowTargetX - glowX) * 0.18;
    glowY += (glowTargetY - glowY) * 0.18;
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;

    if (Math.abs(glowTargetX - glowX) + Math.abs(glowTargetY - glowY) > 0.4) {
      glowFrame = window.requestAnimationFrame(paintGlow);
    } else {
      glowFrame = 0;
    }
  };

  if (finePointer.matches) {
    document.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        glowTargetX = event.clientX;
        glowTargetY = event.clientY;
        if (!glowFrame) glowFrame = window.requestAnimationFrame(paintGlow);
        cursorGlow.classList.add('is-active');
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => cursorGlow.classList.remove('is-active'));
  }

  /* ----------------------------------------------------------------------
     Theme
     ---------------------------------------------------------------------- */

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
      themeColor.setAttribute('content', isDark ? '#04070f' : '#f3f6ff');
    }
  };

  const applyTheme = (theme, persist) => {
    root.dataset.theme = theme;
    if (persist) storeTheme(theme);
    syncThemeUi();
  };

  applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark', false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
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

  /* A resize listener here read `innerWidth` during the initial mobile viewport
     change, which forced a synchronous layout of the whole page (over a second
     on a throttled phone). A media-query listener answers the same question
     without touching layout. */
  const wideViewport = window.matchMedia('(min-width: 981px)');
  const closeMenuOnWide = (event) => {
    if (event.matches && menu?.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  };

  if (typeof wideViewport.addEventListener === 'function') {
    wideViewport.addEventListener('change', closeMenuOnWide);
  } else if (typeof wideViewport.addListener === 'function') {
    wideViewport.addListener(closeMenuOnWide);
  }

  /* ----------------------------------------------------------------------
     Header, scroll progress, back-to-top, and active-section navigation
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

  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressFill.style.transform = `scaleX(${progress})`;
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

    updateProgress();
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

  /* Prime the initial UI after the first painted frame. Reading `scrollY` in the
     same task that appended the progress bar and cursor glow — or even in the
     first animation frame, which still runs before that paint — forces the
     browser to lay the whole document out a second time. On a throttled phone
     that is a ~1 s blocking task. Two frames later the layout is clean and the
     read is effectively free. */
  const primeScrollState = () => {
    const scrolled = window.scrollY > 8;
    header?.classList.toggle('is-scrolled', scrolled);

    if (backToTop) {
      const visible = window.scrollY > 600;
      backToTop.classList.toggle('is-visible', visible);
      backToTop.setAttribute('aria-hidden', String(!visible));
      backToTop.tabIndex = visible ? 0 : -1;
    }

    if (window.scrollY <= 0) progressFill.style.transform = 'scaleX(0)';
  };
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(primeScrollState);
  });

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

  revealItems.forEach((item) => {
    const siblings = [...(item.parentElement?.children || [])].filter((child) =>
      child.hasAttribute('data-reveal')
    );
    const index = siblings.indexOf(item);
    if (index > 0) {
      item.style.setProperty('--reveal-delay', `${Math.min(index * 70, 280)}ms`);
    }
  });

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

  /* ----------------------------------------------------------------------
     In-view animation gating
     Continuous decorative loops only run while their section is on screen,
     which keeps idle/below-the-fold work at zero.
     ---------------------------------------------------------------------- */

  const animatedSections = [...document.querySelectorAll('main section')];

  if (animatedSections.length && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-in-view', entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );

    animatedSections.forEach((section) => sectionObserver.observe(section));
  } else {
    animatedSections.forEach((section) => section.classList.add('is-in-view'));
  }

  /* ----------------------------------------------------------------------
     Animated counters (real metrics only)
     ---------------------------------------------------------------------- */

  const counters = [...document.querySelectorAll('[data-count]')];

  const formatCounter = (element, value) => {
    const decimals = Number(element.dataset.decimals || 0);
    const suffix = element.dataset.suffix || '';
    const formatted = value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    element.textContent = `${formatted}${suffix}`;
  };

  const animateCounter = (element) => {
    if (element.dataset.counted === 'true') return;
    element.dataset.counted = 'true';

    if (reducedMotion.matches) {
      formatCounter(element, Number(element.dataset.count));
      return;
    }

    const target = Number(element.dataset.count);
    const duration = 1500;
    const start = performance.now();

    const step = (now) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      formatCounter(element, target * eased);

      if (elapsed < 1) {
        window.requestAnimationFrame(step);
      } else {
        formatCounter(element, target);
      }
    };

    formatCounter(element, 0);
    window.requestAnimationFrame(step);
  };

  if (counters.length) {
    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      const counterObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.55 }
      );

      counters.forEach((counter) => counterObserver.observe(counter));
    }
  }

  /* ----------------------------------------------------------------------
     Timeline draw
     ---------------------------------------------------------------------- */

  const timelines = [...document.querySelectorAll('.timeline')];

  if (timelines.length) {
    if (!reducedMotion.matches && 'IntersectionObserver' in window) {
      const timelineObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-drawn');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.16 }
      );

      timelines.forEach((timeline) => timelineObserver.observe(timeline));
    } else {
      timelines.forEach((timeline) => timeline.classList.add('is-drawn'));
    }
  }

  /* ----------------------------------------------------------------------
     Hero: typed roles
     ---------------------------------------------------------------------- */

  const typedElement = document.querySelector('[data-typed]');
  const caretElement = document.querySelector('[data-caret]');
  const roleVisual = document.querySelector('.hero-role-visual');
  const roleStatic = document.querySelector('.hero-role-static');
  const roles = ['AI/ML', 'Computer Vision', 'Full-Stack'];

  let typeTimer = 0;
  let roleIndex = 0;
  let charIndex = 0;
  let deleting = false;

  const stopTyping = () => {
    window.clearTimeout(typeTimer);
    typeTimer = 0;
  };

  const showStaticRole = () => {
    if (roleVisual) roleVisual.hidden = true;
    if (roleStatic) roleStatic.style.display = 'inline';
    if (caretElement) caretElement.hidden = true;
  };

  const showTypedRole = () => {
    if (roleVisual) roleVisual.hidden = false;
    if (roleStatic) roleStatic.style.display = 'none';
    if (caretElement) caretElement.hidden = false;
  };

  const typeTick = () => {
    if (!typedElement || reducedMotion.matches) return;

    const word = roles[roleIndex];

    if (!deleting) {
      charIndex += 1;
      typedElement.textContent = word.slice(0, charIndex);

      if (charIndex >= word.length) {
        deleting = true;
        typeTimer = window.setTimeout(typeTick, 1700);
      } else {
        typeTimer = window.setTimeout(typeTick, 82);
      }
    } else {
      charIndex -= 1;
      typedElement.textContent = word.slice(0, charIndex);

      if (charIndex <= 0) {
        deleting = false;
        roleIndex = (roleIndex + 1) % roles.length;
        typeTimer = window.setTimeout(typeTick, 340);
      } else {
        typeTimer = window.setTimeout(typeTick, 38);
      }
    }
  };

  const startTyping = () => {
    if (!typedElement) return;
    stopTyping();
    showTypedRole();
    roleIndex = 0;
    charIndex = 0;
    deleting = false;
    typedElement.textContent = roles[0];
    charIndex = roles[0].length;
    deleting = true;
    typeTimer = window.setTimeout(typeTick, 1500);
  };

  if (typedElement) {
    if (reducedMotion.matches) {
      showStaticRole();
    } else {
      startTyping();
    }
  }

  /* ----------------------------------------------------------------------
     Project card tilt + cursor glow
     ---------------------------------------------------------------------- */

  const tiltCards = [...document.querySelectorAll('[data-tilt]')];

  tiltCards.forEach((card) => {
    const reset = () => {
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    };

    card.addEventListener('pointermove', (event) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      if (event.pointerType && event.pointerType !== 'mouse') return;

      const rect = card.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

      card.classList.add('is-tilting');
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      card.style.setProperty('--rx', `${(0.5 - py) * 3.2}deg`);
      card.style.setProperty('--ry', `${(px - 0.5) * 4}deg`);
    });

    card.addEventListener('pointerleave', reset);
    card.addEventListener('blur', reset, true);
  });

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

  /* ----------------------------------------------------------------------
     Lazy hero scene
     ---------------------------------------------------------------------- */

  const hero = document.querySelector('.hero');
  const sceneElement = document.querySelector('[data-hero-scene]');
  let sceneBooted = false;

  const hasWebGL = () => {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext('webgl2') || canvas.getContext('webgl'))
      );
    } catch (error) {
      return false;
    }
  };

  const bootScene = async () => {
    if (sceneBooted || !hero || !sceneElement) return;
    if (reducedMotion.matches || !hasWebGL()) return;

    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (connection?.saveData) return;
    if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType)) return;

    sceneBooted = true;
    try {
      const module = await import('/assets/scene.js');
      await module.initHeroScene({ sceneEl: sceneElement, heroEl: hero });
    } catch (error) {
      sceneBooted = false;
      hero.classList.add('no-3d');
    }
  };

  if (hero && sceneElement) {
    const scheduleScene = () => {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(bootScene, { timeout: 3000 });
      } else {
        window.setTimeout(bootScene, 1200);
      }
    };

    if (document.readyState === 'complete') {
      scheduleScene();
    } else {
      window.addEventListener('load', scheduleScene, { once: true });
    }
  }

  /* ----------------------------------------------------------------------
     React to motion-preference changes
     ---------------------------------------------------------------------- */

  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', (event) => {
      if (event.matches) {
        revealItems.forEach((item) => item.classList.add('is-visible'));
        timelines.forEach((timeline) => timeline.classList.add('is-drawn'));
        counters.forEach((counter) => {
          if (counter.dataset.counted !== 'true') {
            formatCounter(counter, Number(counter.dataset.count));
          }
        });
        stopTyping();
        showStaticRole();
        tiltCards.forEach((card) => {
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        });
      } else {
        if (typedElement) startTyping();
        if (hero && sceneElement && !sceneBooted) bootScene();
      }
    });
  }
})();
