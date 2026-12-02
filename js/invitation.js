/**
 * Mahal Swipe - Royal Wedding Invitation
 * ---------------------------------------
 * All content is loaded from data/invitation.json.
 * Edit that file to change names, dates, venue, events, photos, music, etc.
 *
 * The animation / 3D palace swipe / peacock intro / particles logic is the
 * template engine and normally does NOT need to be changed.
 */

(function () {
  'use strict';

  const DATA_URL = 'data/invitation.json';
  const root = document.documentElement;

  /* =========================================================
     SMALL HELPERS
     ========================================================= */
  function resolve(obj, path) {
    return String(path)
      .split('.')
      .reduce((acc, key) => (acc === undefined || acc === null ? undefined : acc[key]), obj);
  }

  function bindAll(rootEl, data) {
    rootEl.querySelectorAll('[data-bind]').forEach((el) => {
      const value = resolve(data, el.dataset.bind);
      if (value === undefined || value === null) return;
      el.textContent = el.dataset.bindFormat === 'bullets' ? '• ' + value + ' •' : String(value);
    });

    rootEl.querySelectorAll('[data-bind-src]').forEach((el) => {
      const value = resolve(data, el.dataset.bindSrc);
      if (value) el.setAttribute('src', value);
    });

    rootEl.querySelectorAll('[data-bind-alt]').forEach((el) => {
      const value = resolve(data, el.dataset.bindAlt);
      if (value) el.setAttribute('alt', value);
    });

    rootEl.querySelectorAll('[data-bind-placeholder]').forEach((el) => {
      const value = resolve(data, el.dataset.bindPlaceholder);
      if (value !== undefined && value !== null) el.setAttribute('placeholder', value);
    });
  }

  /* =========================================================
     RENDER CONTENT FROM JSON
     ========================================================= */
  function renderMeta(data) {
    if (data.meta) {
      if (data.meta.title) document.title = data.meta.title;
      const desc = document.querySelector('meta[name="description"]');
      if (desc && data.meta.description) desc.setAttribute('content', data.meta.description);
      const theme = document.querySelector('meta[name="theme-color"]');
      if (theme && data.meta.themeColor) theme.setAttribute('content', data.meta.themeColor);
    }
  }

  function renderIntro(data) {
    const couple = data.couple || {};
    const intro = data.intro || {};
    const sep = intro.coupleSeparator || '&';

    const introTitle = document.getElementById('intro-couple-title');
    if (introTitle) {
      introTitle.textContent = [couple.groomShort, couple.brideShort].filter(Boolean).join(' ' + sep + ' ');
    }

    const introTagline = document.getElementById('intro-tagline');
    if (introTagline && couple.tagline) introTagline.textContent = couple.tagline;
  }

  function renderBackground(data) {
    const palace = (data.palaces && data.palaces[0]) || null;
    if (!palace) return;
    const bgImg = document.getElementById('palace-bg-img');
    if (bgImg) bgImg.src = palace.bg;
    const archImg = document.getElementById('mahal-arch-img');
    if (archImg) {
      archImg.src = palace.arch;
      if (palace.archClass) archImg.className = palace.archClass;
    }
    const gradient = document.getElementById('palace-bg-gradient');
    if (gradient && palace.gradient) gradient.style.background = palace.gradient;
  }

  function renderCalendar(data) {
    const cal = data.calendar || {};
    const header = document.getElementById('calendar-header');
    const grid = document.getElementById('calendar-grid');
    if (!header || !grid) return;

    header.innerHTML = '';
    (cal.weekdays || ['S', 'M', 'T', 'W', 'T', 'F', 'S']).forEach((day) => {
      const span = document.createElement('span');
      span.textContent = day;
      header.appendChild(span);
    });

    grid.innerHTML = '';
    const startOffset = Number(cal.startOffset) || 0;
    for (let i = 0; i < startOffset; i++) {
      const empty = document.createElement('div');
      empty.className = 'cal-day empty';
      grid.appendChild(empty);
    }

    const highlights = {};
    (cal.highlights || []).forEach((h) => {
      highlights[Number(h.day)] = h;
    });

    const total = Number(cal.daysInMonth) || 31;
    for (let day = 1; day <= total; day++) {
      const cell = document.createElement('div');
      cell.className = 'cal-day';
      cell.textContent = day;
      const mark = highlights[day];
      if (mark) {
        if (mark.className) cell.classList.add.apply(cell.classList, String(mark.className).split(/\s+/));
        if (mark.title) cell.title = mark.title;
      }
      grid.appendChild(cell);
    }
  }

  function renderEvents(data) {
    const list = document.getElementById('events-list');
    const tpl = document.getElementById('tpl-event');
    if (!list || !tpl) return;

    const events = (data.events || []).filter((ev) => ev.enabled !== false);
    list.innerHTML = '';

    events.forEach((ev) => {
      const node = tpl.content.firstElementChild.cloneNode(true);
      node.classList.toggle('main-event', !!ev.featured);

      const img = node.querySelector('.event-icon-img');
      if (img) {
        img.src = ev.image || '';
        img.alt = ev.name || '';
      }

      const name = node.querySelector('.event-name');
      if (name) name.textContent = ev.name || '';

      const badge = node.querySelector('.event-date-badge');
      if (badge) badge.textContent = ev.badge || [ev.date, ev.time].filter(Boolean).join(' • ');

      const venue = node.querySelector('.event-time-venue');
      if (venue) venue.textContent = ev.venue || ev.address || '';

      const notes = node.querySelector('.event-notes');
      if (notes) notes.textContent = ev.notes || ev.description || '';

      const link = node.querySelector('.event-map-link');
      if (link) {
        const url = ev.mapUrl || (data.venue && data.venue.googleMapsUrl) || '';
        if (url && (!data.settings || data.settings.showMap !== false)) {
          link.href = url;
        } else {
          link.style.display = 'none';
        }
      }

      list.appendChild(node);
    });
  }

  function renderStory(data) {
    const list = document.getElementById('story-list');
    const tpl = document.getElementById('tpl-story');
    if (!list || !tpl) return;

    list.innerHTML = '';
    (data.story || []).forEach((item) => {
      const node = tpl.content.firstElementChild.cloneNode(true);

      const thumb = node.querySelector('.story-thumb');
      if (thumb) {
        thumb.src = item.image || '';
        thumb.alt = item.title || '';
      }

      const date = node.querySelector('.story-date');
      if (date) date.textContent = item.date || '';

      const title = node.querySelector('.story-title');
      if (title) title.textContent = item.title || '';

      const desc = node.querySelector('.story-desc');
      if (desc) desc.textContent = item.description || '';

      list.appendChild(node);
    });
  }

  function renderGallery(data, api) {
    const thumbsWrap = document.getElementById('gallery-thumbs');
    const tpl = document.getElementById('tpl-gallery-thumb');
    const images = (data.gallery || []).filter(Boolean);
    if (!thumbsWrap || !tpl) return;

    api.galleryImages = images.map((item) => (typeof item === 'string' ? item : item.image));

    thumbsWrap.innerHTML = '';
    images.forEach((item, idx) => {
      const node = tpl.content.firstElementChild.cloneNode(true);
      node.src = typeof item === 'string' ? item : item.image;
      node.alt = (typeof item === 'object' && item.alt) ? item.alt : 'Photo ' + (idx + 1);
      node.classList.toggle('active', idx === 0);
      thumbsWrap.appendChild(node);
    });
  }

  function renderFamilies(data, api) {
    const wrap = document.getElementById('families-block');
    const tpl = document.getElementById('tpl-family');
    const dividerTpl = document.getElementById('tpl-divider');
    const families = data.families || {};
    if (!wrap || !tpl) return;

    wrap.innerHTML = '';

    const groups = [];
    if (Array.isArray(families.groomParents) && families.groomParents.length) {
      groups.push({ labelKey: families.groomLabelKey || 'groomFamily', parents: families.groomParents });
    }
    if (Array.isArray(families.brideParents) && families.brideParents.length) {
      groups.push({ labelKey: families.brideLabelKey || 'brideFamily', parents: families.brideParents });
    }

    groups.forEach((group, index) => {
      if (index > 0 && dividerTpl) {
        wrap.appendChild(dividerTpl.content.firstElementChild.cloneNode(true));
      }

      const node = tpl.content.firstElementChild.cloneNode(true);

      const label = node.querySelector('.family-label');
      if (label) label.dataset.i18n = group.labelKey;

      const names = node.querySelectorAll('.family-parent-names');
      group.parents.slice(0, 2).forEach((parent, i) => {
        if (names[i]) names[i].textContent = parent;
      });

      wrap.appendChild(node);
    });

    api.familyLabels = true;
  }

  function renderRsvp(data) {
    const rsvp = data.rsvp || {};

    const select = document.getElementById('guest-count');
    if (select && Array.isArray(rsvp.guestOptions)) {
      select.innerHTML = '';
      rsvp.guestOptions.forEach((opt) => {
        const option = document.createElement('option');
        option.value = opt.value;
        option.textContent = opt.label;
        if (opt.selected) option.selected = true;
        select.appendChild(option);
      });
    }
  }

  function renderLanguages(data) {
    const menu = document.getElementById('lang-menu');
    const current = document.getElementById('lang-current');
    const dropdown = document.getElementById('lang-dropdown');
    if (!menu) return;

    const settings = data.settings || {};
    const all = data.languages || {};
    const enabled = Array.isArray(settings.enabledLanguages) && settings.enabledLanguages.length
      ? settings.enabledLanguages
      : Object.keys(all);
    const defaultLang = (data.meta && data.meta.defaultLanguage) || enabled[0];

    menu.innerHTML = '';
    enabled.forEach((code) => {
      const lang = all[code];
      if (!lang) return;

      const option = document.createElement('div');
      option.className = 'lang-option' + (code === defaultLang ? ' active' : '');
      option.dataset.lang = code;
      option.dataset.name = lang.name || code;

      const span = document.createElement('span');
      span.textContent = lang.label || lang.name || code;
      option.appendChild(span);

      menu.appendChild(option);
    });

    const def = all[defaultLang];
    if (current && def) current.textContent = def.label || def.name || defaultLang;

    if (settings.showLanguageSwitcher === false && dropdown) dropdown.style.display = 'none';
  }

  function applySectionVisibility(data) {
    const settings = data.settings || {};
    const map = {
      countdown: 'showCountdown',
      events: 'showEvents',
      story: 'showStory',
      gallery: 'showGallery',
      families: 'showFamilies',
      rsvp: 'showRSVP'
    };

    document.querySelectorAll('.invitation-card[data-section]').forEach((card) => {
      const key = map[card.dataset.section];
      if (key && settings[key] === false) card.remove();
    });

    if (settings.showMusic === false) {
      const audioBtn = document.getElementById('audio-btn');
      if (audioBtn) audioBtn.style.display = 'none';
    }
  }

  /* =========================================================
     TEMPLATE ENGINE (animations, navigation, audio, particles)
     ========================================================= */
  function initExperience(data) {
    const settings = data.settings || {};
    const wedding = data.wedding || {};
    const rsvpData = data.rsvp || {};

    /* ---------- Elements ---------- */
    const peacockOverlay = document.getElementById('peacock-intro-overlay');
    const peacockStage = document.getElementById('peacock-feather-stage');
    const peacockOpenBtn = document.getElementById('peacock-open-btn');
    const peacockCanvas = document.getElementById('peacock-canvas');
    const audioBtn = document.getElementById('audio-btn');
    const bgAudio = document.getElementById('bg-audio');
    const canvas = document.getElementById('particles-canvas');
    const ctx = canvas.getContext('2d');
    const cards = Array.from(document.querySelectorAll('.invitation-card'));
    const paginationContainer = document.getElementById('side-pagination');
    const langDropdown = document.getElementById('lang-dropdown');
    const langTrigger = document.getElementById('lang-trigger');
    const langCurrent = document.getElementById('lang-current');
    const langOptions = document.querySelectorAll('.lang-option');

    /* ---------- Palace / Haveli transition elements ---------- */
    const staticBgLayer = document.getElementById('static-bg-layer');
    const mahalSwipeLayer = document.getElementById('mahal-swipe-layer');
    const navLeft = document.getElementById('nav-left');
    const navRight = document.getElementById('nav-right');
    const swipeHintBar = document.getElementById('swipe-hint-bar');

    let currentCardIndex = 0;
    let currentPalaceIndex = 0;
    let isTransitioning = false;
    let isPalaceTransitioning = false;
    let isAudioPlaying = false;
    let isIntroOpened = false;
    let peacockAnimFrameId = null;
    let currentLanguage = (data.meta && data.meta.defaultLanguage) || 'en';

    /* ---------- Audio source ---------- */
    if (bgAudio) {
      if (data.media && data.media.backgroundMusic) {
        const source = bgAudio.querySelector('source');
        if (source) source.src = data.media.backgroundMusic;
        bgAudio.src = data.media.backgroundMusic;
        bgAudio.load();
      }
      bgAudio.volume = typeof data.media.musicVolume === 'number' ? data.media.musicVolume : 0.7;
    }

    /* =========================================================
       1. PEACOCK FEATHER AMBIENT PARTICLES
       ========================================================= */
    if (peacockCanvas) {
      const pCtx = peacockCanvas.getContext('2d');
      let pWidth = (peacockCanvas.width = window.innerWidth);
      let pHeight = (peacockCanvas.height = window.innerHeight);

      window.addEventListener('resize', () => {
        pWidth = peacockCanvas.width = window.innerWidth;
        pHeight = peacockCanvas.height = window.innerHeight;
      });

      const motesColors = [
        'rgba(223, 186, 115,', // Gold
        'rgba(0, 229, 255,',   // Cyan / Peacock Blue
        'rgba(16, 185, 129,',  // Emerald Green
        'rgba(255, 235, 150,'  // Shimmering Light
      ];

      const peacockMotes = Array.from({ length: 45 }, () => ({
        x: Math.random() * pWidth,
        y: Math.random() * pHeight,
        r: Math.random() * 2.5 + 0.8,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(Math.random() * 0.6 + 0.25),
        alpha: Math.random() * 0.7 + 0.2,
        pulse: Math.random() * 0.03 + 0.015,
        pulseStep: Math.random() * Math.PI * 2,
        color: motesColors[Math.floor(Math.random() * motesColors.length)]
      }));

      function renderPeacockCanvas() {
        pCtx.clearRect(0, 0, pWidth, pHeight);
        peacockMotes.forEach((m) => {
          m.y += m.vy;
          m.x += m.vx;
          m.pulseStep += m.pulse;
          const currentAlpha = Math.max(0.1, m.alpha + Math.sin(m.pulseStep) * 0.25);
          if (m.y < -10) {
            m.y = pHeight + 10;
            m.x = Math.random() * pWidth;
          }
          if (m.x < -10) m.x = pWidth + 10;
          if (m.x > pWidth + 10) m.x = -10;

          pCtx.save();
          pCtx.beginPath();
          pCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          pCtx.fillStyle = `${m.color} ${currentAlpha})`;
          pCtx.shadowColor = m.color.includes('223') ? '#dfba73' : '#00e5ff';
          pCtx.shadowBlur = 8;
          pCtx.fill();
          pCtx.restore();
        });
        peacockAnimFrameId = requestAnimationFrame(renderPeacockCanvas);
      }
      renderPeacockCanvas();
    }

    /* =========================================================
       2. PEACOCK INTRO OPEN EXPERIENCE
       ========================================================= */
    function openInvitation() {
      if (isIntroOpened) return;
      isIntroOpened = true;

      if (peacockStage) {
        peacockStage.classList.add('unsealing');
        peacockStage.classList.add('opened');
      }

      const rect = peacockStage ? peacockStage.getBoundingClientRect() : null;
      const originX = rect ? (rect.left + rect.width / 2) : (window.innerWidth / 2);
      const originY = rect ? (rect.top + rect.height * 0.42) : (window.innerHeight / 2);

      createConfettiBurst(originX, originY);
      setTimeout(() => {
        createConfettiBurst(originX + 25, originY - 15);
      }, 160);

      if (bgAudio && settings.showMusic !== false) {
        bgAudio.play().then(() => {
          isAudioPlaying = true;
          if (audioBtn) {
            audioBtn.classList.add('playing');
            updateAudioIcon(true);
          }
        }).catch((err) => {
          console.log('Audio autoplay prevented or interaction needed', err);
        });
      }

      setTimeout(() => {
        if (peacockOverlay) {
          peacockOverlay.classList.add('fade-out');
          setTimeout(() => {
            peacockOverlay.style.display = 'none';
            if (peacockAnimFrameId) cancelAnimationFrame(peacockAnimFrameId);
          }, 1300);
        }
      }, 650);
    }

    if (peacockStage) {
      peacockStage.addEventListener('click', openInvitation);
      peacockStage.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openInvitation();
        }
      });
    }
    if (peacockOpenBtn) {
      peacockOpenBtn.addEventListener('click', openInvitation);
    }

    /* ---------- Audio play / mute toggle ---------- */
    function updateAudioIcon(playing) {
      if (!audioBtn) return;
      if (playing) {
        audioBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>`;
        audioBtn.setAttribute('aria-label', 'Mute music');
      } else {
        audioBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <line x1="23" y1="9" x2="17" y2="15"></line>
            <line x1="17" y1="9" x2="23" y2="15"></line>
          </svg>`;
        audioBtn.setAttribute('aria-label', 'Play music');
      }
    }

    if (audioBtn && bgAudio) {
      audioBtn.addEventListener('click', () => {
        if (isAudioPlaying) {
          bgAudio.pause();
          isAudioPlaying = false;
          audioBtn.classList.remove('playing');
          updateAudioIcon(false);
        } else {
          bgAudio.play().then(() => {
            isAudioPlaying = true;
            audioBtn.classList.add('playing');
            updateAudioIcon(true);
          });
        }
      });
    }

    /* =========================================================
       3. LANGUAGE SWITCHER
       ========================================================= */
    if (langTrigger && langDropdown) {
      langTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        langDropdown.classList.toggle('open');
      });

      document.addEventListener('click', () => {
        langDropdown.classList.remove('open');
      });
    }

    langOptions.forEach((opt) => {
      opt.addEventListener('click', () => {
        langOptions.forEach((o) => o.classList.remove('active'));
        opt.classList.add('active');
        const lang = opt.dataset.lang;
        if (langCurrent) langCurrent.textContent = opt.dataset.name;
        if (langDropdown) langDropdown.classList.remove('open');
        applyLanguage(lang);
      });
    });

    function applyLanguage(code) {
      const lang = (data.languages || {})[code];
      if (!lang) return;
      const t = lang.translations || {};
      currentLanguage = code;

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (t[key]) el.textContent = t[key];
      });
    }

    /* Apply the default language (also fills translated labels) */
    applyLanguage(currentLanguage);
    void currentLanguage;

    /* =========================================================
       4. SIDE PAGINATION
       ========================================================= */
    if (paginationContainer) {
      cards.forEach((_, idx) => {
        const dot = document.createElement('div');
        dot.className = `page-dot ${idx === 0 ? 'active' : ''}`;
        dot.setAttribute('title', `Slide ${idx + 1}`);
        dot.addEventListener('click', () => goToCard(idx));
        paginationContainer.appendChild(dot);
      });
    }

    const dots = document.querySelectorAll('.page-dot');

    function updatePagination() {
      dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentCardIndex);
      });
    }

    /* =========================================================
       5. PALACE & ARCH THEMES
       ========================================================= */
    const palaceThemes = (data.palaces && data.palaces.length ? data.palaces : [{
      bg: 'assets/images/base-1-mobile.webp',
      arch: 'assets/images/media_1787051662761.webp',
      archClass: 'mahal-image',
      gradient: 'linear-gradient(135deg, rgba(255, 240, 245, 0.35) 0%, rgba(243, 210, 223, 0.35) 100%)'
    }]);

    palaceThemes.forEach((t) => {
      const bImg = new Image();
      bImg.src = t.bg;
      const aImg = new Image();
      aImg.src = t.arch;
    });

    function switchPalace(direction) {
      if (palaceThemes.length < 2) return;
      if (isPalaceTransitioning || !staticBgLayer || !mahalSwipeLayer) return;
      isPalaceTransitioning = true;

      const nextIndex = (currentPalaceIndex + direction + palaceThemes.length) % palaceThemes.length;
      const nextTheme = palaceThemes[nextIndex];

      const currentBgSlide = staticBgLayer.querySelector('.bg-slide.current-bg');
      const currentArchSlide = mahalSwipeLayer.querySelector('.arch-slide.current-arch');

      const newBgSlide = document.createElement('div');
      newBgSlide.className = `bg-slide ${direction > 0 ? 'bg-slide-in-right' : 'bg-slide-in-left'}`;
      newBgSlide.innerHTML = `
        <img src="${nextTheme.bg}" class="bg-image-full" alt="Palace Backdrop" />
        <div class="bg-gradient-overlay" style="background: ${nextTheme.gradient};"></div>
      `;

      const newArchSlide = document.createElement('div');
      newArchSlide.className = `arch-slide ${direction > 0 ? 'arch-slide-in-right' : 'arch-slide-in-left'}`;
      newArchSlide.innerHTML = `
        <img src="${nextTheme.arch}" class="${nextTheme.archClass || 'mahal-image'}" alt="Haveli Arch" />
      `;

      if (currentBgSlide) {
        currentBgSlide.classList.remove('current-bg');
        currentBgSlide.classList.add(direction > 0 ? 'bg-slide-out-left' : 'bg-slide-out-right');
      }
      if (currentArchSlide) {
        currentArchSlide.classList.remove('current-arch');
        currentArchSlide.classList.add(direction > 0 ? 'arch-slide-out-left' : 'arch-slide-out-right');
      }

      staticBgLayer.appendChild(newBgSlide);
      mahalSwipeLayer.appendChild(newArchSlide);

      currentPalaceIndex = nextIndex;

      if (navigator.vibrate) {
        navigator.vibrate(25);
      }

      setTimeout(() => {
        newBgSlide.className = 'bg-slide current-bg';
        newArchSlide.className = 'arch-slide current-arch';
        if (currentBgSlide && currentBgSlide.parentNode) currentBgSlide.parentNode.removeChild(currentBgSlide);
        if (currentArchSlide && currentArchSlide.parentNode) currentArchSlide.parentNode.removeChild(currentArchSlide);
        isPalaceTransitioning = false;
      }, 720);
    }

    function updateNavControls() {
      if (swipeHintBar) {
        if (currentCardIndex === 0) {
          swipeHintBar.classList.remove('hidden');
          swipeHintBar.classList.remove('dimmed');
        } else {
          swipeHintBar.classList.add('dimmed');
        }
      }
    }

    /* =========================================================
       6. CARD NAVIGATION (VERTICAL SCROLL & SWIPE)
       ========================================================= */
    function goToCard(targetIndex) {
      if (isTransitioning || targetIndex === currentCardIndex) return;
      if (targetIndex < 0 || targetIndex >= cards.length) return;

      isTransitioning = true;
      const direction = targetIndex > currentCardIndex ? 'down' : 'up';
      const oldCard = cards[currentCardIndex];
      const newCard = cards[targetIndex];

      oldCard.className = `invitation-card ${direction === 'down' ? 'prev' : 'next'}`;
      newCard.className = `invitation-card active`;

      currentCardIndex = targetIndex;
      updatePagination();
      updateNavControls();

      setTimeout(() => {
        isTransitioning = false;
      }, 600);
    }

    updateNavControls();

    if (navLeft) navLeft.addEventListener('click', () => switchPalace(-1));
    if (navRight) navRight.addEventListener('click', () => switchPalace(1));
    if (swipeHintBar) swipeHintBar.addEventListener('click', () => switchPalace(1));

    /* ---------- Trackpad & mouse wheel navigation ---------- */
    let accumulatedDeltaY = 0;
    let wheelLock = false;
    let wheelResetTimer = null;

    window.addEventListener('wheel', (e) => {
      if (peacockOverlay && peacockOverlay.style.display !== 'none') return;

      const scrollableEl = e.target.closest('.events-list-scroll, .events-scrollable, .invitation-card');
      if (scrollableEl && scrollableEl.scrollHeight > scrollableEl.clientHeight) {
        const atTop = scrollableEl.scrollTop <= 2 && e.deltaY < 0;
        const atBottom = (scrollableEl.scrollTop + scrollableEl.clientHeight >= scrollableEl.scrollHeight - 2) && e.deltaY > 0;
        if (!atTop && !atBottom) {
          return;
        }
      }

      if (wheelLock || isTransitioning) return;

      accumulatedDeltaY += e.deltaY;
      clearTimeout(wheelResetTimer);
      wheelResetTimer = setTimeout(() => {
        accumulatedDeltaY = 0;
      }, 180);

      const SCROLL_THRESHOLD = 45;
      if (Math.abs(accumulatedDeltaY) >= SCROLL_THRESHOLD) {
        const direction = accumulatedDeltaY > 0 ? 1 : -1;
        accumulatedDeltaY = 0;
        wheelLock = true;
        goToCard(currentCardIndex + direction);

        setTimeout(() => {
          wheelLock = false;
          accumulatedDeltaY = 0;
        }, 700);
      }
    }, { passive: true });

    /* ---------- Touch swipe navigation ---------- */
    let touchStartY = 0;
    let touchStartX = 0;
    let isMouseDragging = false;

    window.addEventListener('touchstart', (e) => {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (peacockOverlay && peacockOverlay.style.display !== 'none') return;
      const touchEndY = e.changedTouches[0].clientY;
      const touchEndX = e.changedTouches[0].clientX;
      const diffY = touchStartY - touchEndY;
      const diffX = touchStartX - touchEndX;

      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 35) {
        if (diffX > 0) {
          switchPalace(1);
        } else {
          switchPalace(-1);
        }
      } else if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 35) {
        const scrollableEl = e.target.closest('.events-list-scroll, .story-scroll-container');
        if (scrollableEl && scrollableEl.scrollHeight > scrollableEl.clientHeight) {
          const atTop = scrollableEl.scrollTop <= 4 && diffY < 0;
          const atBottom = (scrollableEl.scrollTop + scrollableEl.clientHeight >= scrollableEl.scrollHeight - 4) && diffY > 0;
          if (!atTop && !atBottom) {
            return;
          }
        }

        if (diffY > 0) {
          goToCard(currentCardIndex + 1);
        } else {
          goToCard(currentCardIndex - 1);
        }
      }
    }, { passive: true });

    /* ---------- Mouse drag support (desktop) ---------- */
    window.addEventListener('mousedown', (e) => {
      if (peacockOverlay && peacockOverlay.style.display !== 'none') return;
      if (e.target.closest('button') || e.target.closest('a') || e.target.closest('input') ||
          e.target.closest('select') || e.target.closest('textarea') || e.target.closest('.lang-dropdown') ||
          e.target.closest('.nav-indicator') || e.target.closest('.page-dot')) return;

      touchStartX = e.clientX;
      touchStartY = e.clientY;
      isMouseDragging = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (!isMouseDragging) return;
      isMouseDragging = false;
      const diffX = touchStartX - e.clientX;
      const diffY = touchStartY - e.clientY;

      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
        if (diffX > 0) switchPalace(1);
        else switchPalace(-1);
      } else if (Math.abs(diffY) > Math.abs(diffX) && Math.abs(diffY) > 40) {
        const scrollableEl = e.target.closest('.events-list-scroll, .story-scroll-container');
        if (scrollableEl && scrollableEl.scrollHeight > scrollableEl.clientHeight) {
          const atTop = scrollableEl.scrollTop <= 4 && diffY < 0;
          const atBottom = (scrollableEl.scrollTop + scrollableEl.clientHeight >= scrollableEl.scrollHeight - 4) && diffY > 0;
          if (!atTop && !atBottom) {
            return;
          }
        }
        if (diffY > 0) goToCard(currentCardIndex + 1);
        else goToCard(currentCardIndex - 1);
      }
    });

    /* ---------- Keyboard navigation ---------- */
    window.addEventListener('keydown', (e) => {
      if (peacockOverlay && peacockOverlay.style.display !== 'none') return;
      if (e.key === 'ArrowRight') {
        switchPalace(1);
      } else if (e.key === 'ArrowLeft') {
        switchPalace(-1);
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        goToCard(currentCardIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        goToCard(currentCardIndex - 1);
      }
    });

    /* ---------- Prompt buttons ---------- */
    document.querySelectorAll('.scroll-prompt-btn, .scroll-next-btn').forEach((btn) => {
      btn.addEventListener('click', () => goToCard(currentCardIndex + 1));
    });

    document.querySelectorAll('.scroll-top-btn').forEach((btn) => {
      btn.addEventListener('click', () => goToCard(0));
    });

    /* =========================================================
       7. LIVE COUNTDOWN TIMER
       ========================================================= */
    const targetRaw = wedding.countdownTarget || wedding.date;
    const targetDate = targetRaw ? new Date(targetRaw).getTime() : 0;
    const countdownEnabled = wedding.countdownEnabled !== false;
    let countdownTimer = null;

    function updateCountdown() {
      const daysEl = document.getElementById('days-count');
      const hoursEl = document.getElementById('hours-count');
      const minsEl = document.getElementById('minutes-count');
      const secsEl = document.getElementById('seconds-count');
      if (!daysEl) return;

      const distance = targetDate - new Date().getTime();

      if (!countdownEnabled || !targetDate || distance <= 0) {
        daysEl.textContent = '00';
        if (hoursEl) hoursEl.textContent = '00';
        if (minsEl) minsEl.textContent = '00';
        if (secsEl) secsEl.textContent = '00';
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      const pad = (n) => String(n).padStart(2, '0');

      daysEl.textContent = pad(days);
      if (hoursEl) hoursEl.textContent = pad(hours);
      if (minsEl) minsEl.textContent = pad(minutes);
      if (secsEl) secsEl.textContent = pad(seconds);
    }

    if (document.getElementById('days-count')) {
      updateCountdown();
      countdownTimer = setInterval(updateCountdown, 1000);
      void countdownTimer;
    }

    /* =========================================================
       8. PHOTO GALLERY CAROUSEL
       ========================================================= */
    const galleryImages = (data.gallery || []).map((item) => (typeof item === 'string' ? item : item.image));
    const galleryAlts = (data.gallery || []).map((item, idx) => (typeof item === 'object' && item.alt ? item.alt : 'Gallery Photo ' + (idx + 1)));

    let currentGalleryIndex = 0;
    const galleryMainImg = document.getElementById('gallery-main-img');
    const galleryCounter = document.getElementById('gallery-counter');
    const galleryPrevBtn = document.getElementById('gallery-prev');
    const galleryNextBtn = document.getElementById('gallery-next');
    let galleryThumbs = document.querySelectorAll('.gallery-thumb-item');

    function setGalleryImage(idx) {
      if (!galleryImages.length || !galleryMainImg) return;
      if (idx < 0) idx = galleryImages.length - 1;
      if (idx >= galleryImages.length) idx = 0;
      currentGalleryIndex = idx;

      galleryMainImg.style.opacity = '0';
      setTimeout(() => {
        galleryMainImg.src = galleryImages[currentGalleryIndex];
        galleryMainImg.alt = galleryAlts[currentGalleryIndex] || 'Gallery Photo';
        galleryMainImg.style.opacity = '1';
      }, 150);

      if (galleryCounter) {
        galleryCounter.textContent = `${currentGalleryIndex + 1} / ${galleryImages.length}`;
      }

      galleryThumbs.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === currentGalleryIndex);
      });
    }

    if (galleryImages.length && galleryMainImg) {
      galleryMainImg.src = galleryImages[0];
      galleryMainImg.alt = galleryAlts[0] || 'Gallery Photo';
    }

    if (galleryCounter && galleryImages.length) {
      galleryCounter.textContent = `1 / ${galleryImages.length}`;
    }

    if (galleryPrevBtn) {
      galleryPrevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setGalleryImage(currentGalleryIndex - 1);
      });
    }

    if (galleryNextBtn) {
      galleryNextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setGalleryImage(currentGalleryIndex + 1);
      });
    }

    galleryThumbs.forEach((thumb, idx) => {
      thumb.addEventListener('click', (e) => {
        e.stopPropagation();
        setGalleryImage(idx);
      });
    });

    /* =========================================================
       9. RSVP SUBMIT LOGIC
       ========================================================= */
    const rsvpForm = document.getElementById('wedding-rsvp-form');
    const rsvpSuccess = document.getElementById('rsvp-success-msg');

    if (rsvpForm) {
      rsvpForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const payload = {
          name: (document.getElementById('guest-name') || {}).value || '',
          guests: (document.getElementById('guest-count') || {}).value || '',
          attendance: (document.querySelector('input[name="attendance"]:checked') || {}).value || '',
          message: (document.getElementById('guest-msg') || {}).value || ''
        };

        const finish = () => {
          createConfettiBurst(window.innerWidth / 2, window.innerHeight / 2);
          rsvpForm.style.display = 'none';
          if (rsvpSuccess) rsvpSuccess.style.display = 'block';
        };

        if (rsvpData.endpoint) {
          fetch(rsvpData.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).then((res) => {
            if (!res.ok) throw new Error('RSVP failed: ' + res.status);
            finish();
          }).catch((err) => {
            console.error(err);
            alert(rsvpData.errorMessage || 'Something went wrong. Please try again.');
          });
        } else {
          finish();
        }
      });
    }

    /* =========================================================
       10. FALLING ROSE PETALS & PARTICLES CANVAS
       ========================================================= */
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    class Petal {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -30;
        this.size = Math.random() * 12 + 10;
        this.speedY = Math.random() * 1.2 + 0.8;
        this.speedX = Math.random() * 1.5 - 0.75;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = (Math.random() - 0.5) * 2;
        this.oscillation = Math.random() * 0.04 + 0.01;
        this.oscillationStep = Math.random() * Math.PI * 2;
        this.opacity = Math.random() * 0.5 + 0.45;
        this.color = Math.random() > 0.3 ? '#f3a6b8' : '#e67389';
      }

      update() {
        this.y += this.speedY;
        this.oscillationStep += this.oscillation;
        this.x += Math.sin(this.oscillationStep) * 1.2 + this.speedX;
        this.rotation += this.rotationSpeed;

        if (this.y > height + 30 || this.x < -30 || this.x > width + 30) {
          this.reset();
        }
      }

      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.globalAlpha = this.opacity;

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(0, -this.size / 2);
        ctx.bezierCurveTo(this.size / 2, -this.size / 2, this.size / 1.5, this.size / 2, 0, this.size);
        ctx.bezierCurveTo(-this.size / 1.5, this.size / 2, -this.size / 2, -this.size / 2, 0, -this.size / 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      }
    }

    class GoldParticle {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        this.x = Math.random() * width;
        this.y = initial ? Math.random() * height : -10;
        this.size = Math.random() * 3 + 1;
        this.speedY = Math.random() * 0.8 + 0.4;
        this.speedX = Math.random() * 0.8 - 0.4;
        this.opacity = Math.random() * 0.6 + 0.2;
      }

      update() {
        this.y += this.speedY;
        this.x += this.speedX;
        if (this.y > height + 10) this.reset();
      }

      draw() {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(223, 186, 115, ${this.opacity})`;
        ctx.shadowColor = '#dfba73';
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.restore();
      }
    }

    const petals = Array.from({ length: 30 }, () => new Petal());
    const sparkles = Array.from({ length: 25 }, () => new GoldParticle());

    function animateCanvas() {
      ctx.clearRect(0, 0, width, height);
      sparkles.forEach((s) => { s.update(); s.draw(); });
      petals.forEach((p) => { p.update(); p.draw(); });
      requestAnimationFrame(animateCanvas);
    }

    animateCanvas();

    /* =========================================================
       11. CONFETTI BURST EFFECT
       ========================================================= */
    function createConfettiBurst(originX, originY) {
      const burstParticles = [];
      const colors = ['#dfba73', '#ffd700', '#00e5ff', '#10b981', '#0f766e', '#f3a6b8', '#fff4d6', '#7b2d3e'];

      for (let i = 0; i < 60; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 3;
        burstParticles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: Math.random() * 8 + 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
          decay: Math.random() * 0.02 + 0.015,
          rotation: Math.random() * 360,
          rotSpeed: (Math.random() - 0.5) * 10
        });
      }

      function renderBurst() {
        if (burstParticles.length === 0) return;

        burstParticles.forEach((p, idx) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.2;
          p.life -= p.decay;
          p.rotation += p.rotSpeed;

          if (p.life > 0) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
            ctx.restore();
          } else {
            burstParticles.splice(idx, 1);
          }
        });

        if (burstParticles.length > 0) {
          requestAnimationFrame(renderBurst);
        }
      }

      renderBurst();
    }
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function showLoadError(error) {
    console.error('[Invitation] Could not load ' + DATA_URL, error);
    const overlay = document.getElementById('peacock-intro-overlay');
    if (overlay) {
      overlay.innerHTML =
        '<div class="peacock-intro-content" style="text-align:center;padding:32px;">' +
        '<div class="peacock-badge">Invitation data not found</div>' +
        '<h1 class="peacock-couple-title" style="font-size:26px;line-height:1.3;margin-top:18px;">Please open with a local server</h1>' +
        '<p class="peacock-tagline" style="margin-top:14px;line-height:1.6;font-size:15px;">' +
        'This template reads all of its content from <b>data/invitation.json</b>.<br>' +
        'Run <b>python -m http.server 8000</b> in the project folder, then open<br>' +
        '<b>http://localhost:8000</b>' +
        '</p></div>';
    }
    root.classList.remove('is-loading');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const api = { galleryImages: [] };

    fetch(DATA_URL, { cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then((data) => {
        renderMeta(data);
        renderIntro(data);
        renderBackground(data);
        renderCalendar(data);
        renderEvents(data);
        renderStory(data);
        renderGallery(data, api);
        renderFamilies(data, api);
        renderRsvp(data);
        renderLanguages(data);
        applySectionVisibility(data);
        bindAll(document, data);

        initExperience(data);

        requestAnimationFrame(() => root.classList.remove('is-loading'));
      })
      .catch(showLoadError);
  });
})();
