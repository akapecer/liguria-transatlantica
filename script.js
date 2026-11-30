const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
function closeMenu() {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Apri menu');
}
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.topbar')) closeMenu();
});
window.matchMedia('(min-width: 981px)').addEventListener('change', event => {
  if (event.matches) closeMenu();
});
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js-motion');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}

// I valori originali restano disponibili senza JavaScript e con movimento ridotto.
const counterMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !counterMotion.matches) {
  const numberFormat = new Intl.NumberFormat('it-IT');
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      counterObserver.unobserve(entry.target);
      const original = entry.target.textContent.trim();
      const match = original.match(/^([\d.]+)(.*)$/);
      if (!match) return;
      const target = Number(match[1].replace(/\./g, ''));
      const suffix = match[2];
      const accessible = document.createElement('span');
      accessible.className = 'sr-only';
      accessible.textContent = original;
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      entry.target.replaceChildren(accessible, visual);
      let start;
      function tick(now) {
        if (start === undefined) start = now;
        const progress = Math.min((now - start) / 1400, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        visual.textContent = counterMotion.matches || progress === 1
          ? original
          : numberFormat.format(Math.floor(target * eased)) + suffix;
        if (progress < 1 && !counterMotion.matches) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.metric strong').forEach(value => counterObserver.observe(value));
}

// Timeline progressivamente migliorata: senza JS resta leggibile per intero.
const timeline = document.querySelector('.timeline');
if (timeline) {
  const years = timeline.querySelector('.years');
  const panels = Array.from(years.querySelectorAll('.year'));
  const controls = document.createElement('div');
  controls.className = 'timeline-controls';
  controls.setAttribute('role', 'tablist');
  controls.setAttribute('aria-label', 'Esplora le annualità del progetto');
  const hint = document.createElement('p');
  hint.className = 'timeline-hint';
  hint.textContent = 'Il nostro itinerario. Scegli una tappa.';
  const tabs = panels.map((panel, index) => {
    const year = panel.querySelector('b').textContent;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'timeline-tab';
    button.id = `timeline-tab-${year}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `timeline-panel-${year}`);
    button.textContent = year;
    panel.id = `timeline-panel-${year}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    panel.tabIndex = 0;
    panel.classList.remove('reveal');
    const journeyPhotos = [
      ['fronte_bossa.svg', 'Bossa Figgeu: la ricerca discografica da cui nasce il progetto'],
      ['assets/photos/live-villa-bombrini-2023.webp', 'Weekender 2023 a Villa Bombrini'],
      ['assets/extracted/03_1f342738.webp', 'Festival sulla costa ligure'],
      ['assets/photos/live-festival-2025.webp', 'Il palco del Festival 2025'],
      ['assets/extracted/17_05804f27.webp', 'La cultura abita gli spazi pubblici della città']
    ];
    const copy = document.createElement('div');
    copy.className = 'journey-copy';
    copy.append(panel.querySelector('h3'), panel.querySelector('p'));
    const photo = document.createElement('img');
    photo.className = 'journey-photo';
    photo.src = journeyPhotos[index][0];
    photo.alt = journeyPhotos[index][1];
    photo.loading = 'lazy';
    photo.decoding = 'async';
    panel.append(copy, photo);
    button.addEventListener('click', () => selectYear(index));
    button.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % panels.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + panels.length) % panels.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = panels.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        selectYear(next);
        tabs[next].focus();
      }
    });
    controls.append(button);
    return button;
  });
  function selectYear(index) {
    timeline.style.setProperty('--timeline-progress', String(index / (panels.length - 1)));
    panels.forEach((panel, position) => {
      panel.hidden = position !== index;
      tabs[position].setAttribute('aria-selected', String(position === index));
      tabs[position].tabIndex = position === index ? 0 : -1;
      tabs[position].classList.toggle('is-past', position < index);
    });
  }
  years.before(hint, controls);
  timeline.classList.add('is-interactive');
  selectYear(0);
}


// Il lettore viene caricato solo dopo una scelta esplicita del visitatore.
document.querySelectorAll('.film-play').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Ferma eventuali altri video quando viene aperto un nuovo lettore.
    document.querySelectorAll('.film-frame').forEach(frame => {
      if (frame.originalPoster) frame.replaceWith(frame.originalPoster);
    });
    const frame = document.createElement('iframe');
    frame.className = 'film-frame';
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?rel=0`;
    frame.title = link.getAttribute('aria-label').replace('Riproduci ', 'Aftermovie: ');
    frame.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.originalPoster = link;
    link.replaceWith(frame);
    frame.focus();
  });
});
document.querySelectorAll('.timeline .year').forEach(panel => {
  const year = panel.querySelector('b').textContent;
  if (!document.getElementById(`film-${year}`) && !["2022", "2023", "2024", "2025"].includes(year)) return;
  const link = document.createElement('a');
  link.className = 'timeline-film-link';
  link.href = document.getElementById(`film-${year}`) ? `#film-${year}` : `festival.html#film-${year}`;
  link.textContent = `Guarda l’aftermovie ${year}`;
  (panel.querySelector('.journey-copy') || panel).append(link);
});



const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playButton = document.querySelector('.hero-play');
  // Safari richiede anche le proprietà, oltre agli attributi HTML.
  heroVideo.defaultMuted = true;
  heroVideo.muted = true;
  heroVideo.playsInline = true;
  let heroInView = true;
  function startHeroVideo(explicit = false) {
    if (!heroInView || document.hidden || (motionPreference.matches && !explicit)) return;
    heroVideo.muted = true;
    const attempt = heroVideo.play();
    if (attempt) attempt.catch(error => {
      if (error.name === 'NotAllowedError' && !motionPreference.matches) playButton.hidden = false;
    });
  }
  function syncHeroPlayback() {
    if (!heroInView || motionPreference.matches || document.hidden) {
      heroVideo.pause();
      playButton.hidden = true;
    } else {
      heroVideo.autoplay = true;
      startHeroVideo();
    }
  }
  heroVideo.addEventListener('playing', () => { playButton.hidden = true; });
  heroVideo.addEventListener('loadeddata', () => startHeroVideo());
  heroVideo.addEventListener('canplay', () => startHeroVideo());
  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(entries => {
      heroInView = entries[0].isIntersecting;
      syncHeroPlayback();
    }, {threshold: 0});
    heroObserver.observe(document.querySelector('.hero'));
  }
  window.addEventListener('pageshow', syncHeroPlayback);
  motionPreference.addEventListener('change', syncHeroPlayback);
  document.addEventListener('visibilitychange', syncHeroPlayback);
  document.addEventListener('pointerdown', () => {
    if (heroVideo.paused) startHeroVideo();
  }, { once: true, passive: true });
  playButton.addEventListener('click', () => startHeroVideo(true));
  syncHeroPlayback();
}
// Evidenzia la sezione corrente durante lo scorrimento, nell'ordine reale della pagina.
const sectionLinks = Array.from(nav.querySelectorAll('a[href^="#"], a[data-section]'));
const navigationTargets = sectionLinks.map(link => ({link, section: document.querySelector(link.dataset.section ? `#${link.dataset.section}` : link.getAttribute('href'))})).filter(item => item.section);
let navigationFramePending = false;
function updateCurrentSection() {
  navigationFramePending = false;
  const cutoff = document.querySelector('.topbar').getBoundingClientRect().bottom + 80;
  const ordered = navigationTargets.slice().sort((a,b) => a.section.offsetTop - b.section.offsetTop);
  let active = null;
  ordered.forEach(item => { if (item.section.getBoundingClientRect().top <= cutoff) active = item.link; });
  sectionLinks.forEach(link => {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleNavigationUpdate() {
  if (!navigationFramePending) {
    navigationFramePending = true;
    requestAnimationFrame(updateCurrentSection);
  }
}
window.addEventListener('scroll', scheduleNavigationUpdate, {passive:true});
window.addEventListener('resize', scheduleNavigationUpdate);
window.addEventListener('load', scheduleNavigationUpdate);
updateCurrentSection();



const photoHand = document.querySelector('.moments-fan');
if (photoHand) {
  const cards = Array.from(photoHand.querySelectorAll('.moment-card'));
  const dealer = document.querySelector('.deal-button');
  const status = document.querySelector('.deal-status');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hands = [
    [
        [
            "nu-genea",
            "Nu Genea",
            "Nu Genea"
        ],
        [
            "moodymann",
            "Moodymann",
            "Moodymann"
        ],
        [
            "seun-kuti",
            "Seun Kuti & Egypt 80",
            "Seun Kuti & Egypt 80"
        ],
        [
            "cosmo",
            "Cosmo",
            "Cosmo"
        ],
        [
            "modeselektor",
            "Modeselektor",
            "Modeselektor"
        ]
    ],
    [
        [
            "folamour",
            "Folamour",
            "Folamour"
        ],
        [
            "venerus",
            "Venerus",
            "Venerus"
        ],
        [
            "quantic",
            "Quantic",
            "Quantic"
        ],
        [
            "nicky-siano",
            "Nicky Siano",
            "Nicky Siano"
        ],
        [
            "mad-professor",
            "Mad Professor",
            "Mad Professor"
        ]
    ]
];
  let currentHand = 0;
  let dealing = false;
  function selectMoment(selected) {
    cards.forEach(card => {
      const active = card === selected;
      card.classList.toggle('is-active', active);
      card.querySelector('button').setAttribute('aria-pressed', String(active));
    });
  }
  cards.forEach(card => card.querySelector('button').addEventListener('click', () => {
    if (!dealing) selectMoment(card.classList.contains('is-active') ? null : card);
  }));
  photoHand.addEventListener('keydown', event => {
    if (event.key === 'Escape') selectMoment(null);
  });
  document.addEventListener('click', event => {
    if (!photoHand.contains(event.target)) selectMoment(null);
  });
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  dealer.addEventListener('click', async () => {
    if (dealing) return;
    dealing = true;
    dealer.disabled = true;
    photoHand.setAttribute('aria-busy', 'true');
    const next = (currentHand + 1) % hands.length;
    try {
      // Carica la nuova mano prima di sostituire le immagini già visibili.
      await Promise.all(hands[next].map(async photo => {
        const image = new Image();
        image.src = `assets/artists/${photo[0]}.webp`;
        await image.decode();
      }));
      selectMoment(null);
      photoHand.classList.add('is-dealing');
      if (!motion.matches) await delay(420);
      cards.forEach((card, index) => {
        const [file, alt, caption] = hands[next][index];
        const image = card.querySelector('.photo-card-front img');
        image.removeAttribute("srcset");
        image.src = `assets/artists/${file}.webp`;
        image.dataset.artist = file;
        image.alt = alt;
        card.querySelector('.moment-caption').textContent = caption;
        card.querySelector('button').setAttribute('aria-label', `Metti in primo piano: ${caption}`);
      });
      await Promise.all(cards.map(card => card.querySelector('.photo-card-front img').decode()));
      photoHand.classList.remove('is-dealing');
      if (!motion.matches) await delay(420);
      currentHand = next;
      status.textContent = `Mano ${currentHand + 1} di ${hands.length}`;
    } catch {
      status.textContent = 'Foto non disponibili. Riprova a distribuire.';
    } finally {
      photoHand.classList.remove('is-dealing');
      photoHand.removeAttribute('aria-busy');
      dealing = false;
      dealer.disabled = false;
    }
  });
}

// Montecatini resta un font locale finché non è disponibile la licenza web.
if (document.fonts) {
  document.fonts.load('16px "Montecatini Pro"').then(faces => {
    document.documentElement.classList.toggle('font-fallback', faces.length === 0);
  }).catch(() => document.documentElement.classList.add('font-fallback'));
} else {
  document.documentElement.classList.add('font-fallback');
}


// Distacco reversibile, legato direttamente alla posizione dello scroll.
const lowerDirectionTicket = document.querySelector('.directions .direction:last-child');
if (lowerDirectionTicket) {
  const ticketContainer = lowerDirectionTicket.closest('.directions');
  const mobileTicket = window.matchMedia('(max-width: 720px)');
  const ticketMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ticketFrame = false;
  function updateTicketPosition() {
    ticketFrame = false;
    let progress = 0;
    const mobile = mobileTicket.matches;
    if (!ticketMotion.matches) {
      // Misura la cucitura nel layout originale, senza includere la rotazione.
      const seamY = ticketContainer.getBoundingClientRect().top + lowerDirectionTicket.offsetTop;
      const start = window.innerHeight * (mobile ? .55 : .45);
      const distance = mobile ? window.innerHeight * .5 : ticketContainer.offsetHeight - lowerDirectionTicket.offsetTop + window.innerHeight * .05;
      const fraction = Math.max(0, Math.min(1, (start - seamY) / distance));
      progress = fraction * fraction * (3 - 2 * fraction);
    }
    const departure = mobile ? 0 : Math.pow(progress, 2.2);
    const desktopTravel = Math.max(42, window.innerWidth - (ticketContainer.getBoundingClientRect().left + lowerDirectionTicket.offsetLeft) - lowerDirectionTicket.offsetWidth * .08);
    lowerDirectionTicket.style.setProperty('--ticket-x', `${mobile ? -8 * progress : 42 * progress + (desktopTravel - 42) * departure}px`);
    lowerDirectionTicket.style.setProperty('--ticket-y', `${mobile ? 110 * progress : 12 * progress + 18 * departure}px`);
    lowerDirectionTicket.style.setProperty('--ticket-angle', `${mobile ? -4 * progress : 1.5 * progress + 4 * departure}deg`);
    lowerDirectionTicket.style.setProperty('--ticket-shadow', `${5 * progress}px ${10 * progress}px ${14 * progress}px rgba(32,47,66,${.16 * progress})`);
  }
  function scheduleTicketPosition() {
    if (!ticketFrame) {
      ticketFrame = true;
      requestAnimationFrame(updateTicketPosition);
    }
  }
  window.addEventListener('scroll', scheduleTicketPosition, {passive:true});
  window.addEventListener('resize', scheduleTicketPosition);
  window.addEventListener('load', scheduleTicketPosition);
  mobileTicket.addEventListener('change', scheduleTicketPosition);
  ticketMotion.addEventListener('change', scheduleTicketPosition);
  if (document.fonts) document.fonts.ready.then(scheduleTicketPosition);
  updateTicketPosition();
}


// Su mobile le icone si muovono da sole soltanto quando sono visibili.
const mobileFormatSymbols = document.querySelectorAll('.format-symbol');
if ('IntersectionObserver' in window) {
  const mobileFormatObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.target.classList.toggle('is-mobile-visible', entry.isIntersecting));
  }, {threshold: .3});
  mobileFormatSymbols.forEach(symbol => mobileFormatObserver.observe(symbol));
} else {
  mobileFormatSymbols.forEach(symbol => symbol.classList.add('is-mobile-visible'));
}

const dossierTicket = document.querySelector('.boarding-pass');
if (dossierTicket) {
  dossierTicket.querySelector('.boarding-download').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    dossierTicket.classList.add('is-detached');
    // Il comportamento nativo del link continua ad avviare il download del PDF.
  });
}


// Conserva i vecchi collegamenti diretti agli aftermovie della home.
if (/^#(?:aftermovie|film-202[2-5])$/.test(window.location.hash) && /(?:\/|\/index\.html)$/.test(window.location.pathname)) {
  window.location.replace(`festival.html${window.location.hash}`);
}

// Galleria Festival: avanzamento automatico, comandi laterali, tastiera e swipe.
const festivalGallery = document.querySelector('.festival-gallery');
if (festivalGallery) {
  const slides = Array.from(festivalGallery.querySelectorAll('.gallery-slide'));
  const toggle = festivalGallery.querySelector('.gallery-toggle');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stage = festivalGallery.querySelector('.gallery-stage');
  let current = 0, requested = 0, requestId = 0, timer = null;
  let userPaused = motion.matches, inView = false, dealing = false;
  let postcardOrder = slides.map((_, i) => i);
  function rotatePostcards(next) {
    postcardOrder = [next, ...postcardOrder.filter(i => i !== next && i !== current), current];
    current = next;
    arrangePostcards();
  }
  function arrangePostcards() {
    slides.forEach((slide, i) => {
      const depth = postcardOrder.indexOf(i);
      slide.hidden = false;
      slide.setAttribute("aria-hidden", String(depth !== 0));
      slide.classList.toggle("is-active", depth === 0);
      slide.style.zIndex = String(slides.length - depth);
      const angles = [-1.1, 2.6, -3.2, 1.8, -2];
      slide.style.transform = `translate(${depth ? (depth % 2 ? 1 : -1) * (8 + depth * 3) : 0}px, ${depth * 5}px) rotate(${angles[depth]}deg)`;
    });
  }
  arrangePostcards();
  function scheduleGallery() {
    clearTimeout(timer);
    const paused = userPaused;
    toggle.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L19 12L8 19Z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5H10V19H7ZM14 5H17V19H14Z" fill="currentColor"/></svg>';
    toggle.setAttribute('aria-label', paused ? 'Avvia lo scorrimento automatico' : 'Metti in pausa lo scorrimento automatico');
    if (!paused && inView && !document.hidden) timer = setTimeout(() => showSlide(current + 1, false), 3500);
  }
  async function showSlide(index, manual = true) {
    clearTimeout(timer);
    if (manual) userPaused = true;
    if (dealing) { scheduleGallery(); return; }
    requested = (index + slides.length) % slides.length;
    const next = requested, token = ++requestId;
    const image = slides[next].querySelector('img');
    image.loading = 'eager';
    try { await image.decode(); } catch { scheduleGallery(); return; }
    if (token !== requestId) return;
    if (next === current) { scheduleGallery(); return; }
    dealing = true;
    const direction = index > current ? 1 : -1;
    const outgoing = slides[current], incoming = slides[next];
    if (!motion.matches) {
      const previousTransforms = slides.map(slide => slide.style.transform);
      const outgoingIndex = slides.indexOf(outgoing);
      rotatePostcards(next);
      outgoing.style.zIndex = '10';
      incoming.style.zIndex = '9';
      const distance = stage.clientWidth * 1.12;
      const departure = 'translate(' + (-direction * distance) + 'px,-24px) rotate(' + (-direction * 10) + 'deg)';
      const stackAnimations = slides.filter(slide => slide !== outgoing).map(slide => slide.animate([
        {transform:previousTransforms[slides.indexOf(slide)]}, {transform:slide.style.transform}
      ], {duration:650,easing:'cubic-bezier(.22,.65,.3,1)',fill:'forwards'}));
      const exit = outgoing.animate([{transform:previousTransforms[outgoingIndex]},{transform:departure}], {duration:650,easing:'cubic-bezier(.45,0,.55,1)',fill:'forwards'});
      await Promise.all([exit, ...stackAnimations].map(animation => animation.finished.catch(() => {})));
      outgoing.style.zIndex = '1';
      exit.cancel();
      stackAnimations.forEach(animation => animation.cancel());
      const settle = outgoing.animate([{transform:departure},{transform:outgoing.style.transform}], {duration:520,easing:'cubic-bezier(.22,.65,.3,1)',fill:'forwards'});
      await settle.finished.catch(() => {});
      settle.cancel();
      arrangePostcards();
    } else {
      rotatePostcards(next);
    }
    dealing = false;
    festivalGallery.querySelector('.gallery-caption').textContent = slides[next].dataset.caption;
    festivalGallery.querySelector('.gallery-position').textContent = `${next + 1} / ${slides.length}`;
    if (manual) festivalGallery.querySelector('.gallery-announcement').textContent = `Foto ${next + 1} di ${slides.length}. ${slides[next].dataset.caption}`;
    scheduleGallery();
  }
  let suppressSideClickUntil = 0, centerDirection = 1;
  stage.addEventListener('click', event => {
    if (event.target.closest('button') || Date.now() <= suppressSideClickUntil || dealing) return;
    showSlide(requested + centerDirection);
    centerDirection *= -1;
  });
  festivalGallery.querySelector('.gallery-prev').addEventListener('click', () => { if (Date.now() > suppressSideClickUntil) showSlide(requested - 1); });
  festivalGallery.querySelector('.gallery-next').addEventListener('click', () => { if (Date.now() > suppressSideClickUntil) showSlide(requested + 1); });
  toggle.addEventListener('click', () => { userPaused = !userPaused; scheduleGallery(); });
  festivalGallery.addEventListener('focusin', event => {
    if (event.target !== toggle) { userPaused = true; scheduleGallery(); }
  });
  document.addEventListener('keydown', event => {
    if (!inView || event.altKey || event.metaKey || event.ctrlKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    const focused = document.activeElement;
    if (focused !== document.body && !festivalGallery.contains(focused)) return;
    if (focused && /INPUT|TEXTAREA|SELECT/.test(focused.tagName)) return;
    event.preventDefault();
    showSlide(requested + (event.key === 'ArrowRight' ? 1 : -1));
  });
  let startPoint = null;
  stage.addEventListener('pointerdown', event => {
    if (event.target.closest('button:not(.gallery-side)')) return;
    startPoint = {x:event.clientX, y:event.clientY};
  });
  stage.addEventListener('pointerup', event => {
    if (!startPoint) return;
    const x = event.clientX - startPoint.x, y = event.clientY - startPoint.y;
    startPoint = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.3) {
      suppressSideClickUntil = Date.now() + 500;
      showSlide(requested + (x < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel', () => { startPoint = null; });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => { inView = entries[0].isIntersecting; scheduleGallery(); }, {threshold:.2});
    observer.observe(festivalGallery);
  } else { inView = true; }
  document.addEventListener('visibilitychange', scheduleGallery);
  motion.addEventListener('change', () => { if (motion.matches) userPaused = true; scheduleGallery(); });
  scheduleGallery();
}


// Mantiene circolari gli incavi del biglietto anche quando i link cambiano larghezza.
function fitNavigationTicket(link) {
  const {width, height} = link.getBoundingClientRect();
  if (!width || !height) return;
  const radius = 7, top = height / 2 - radius, bottom = height / 2 + radius;
  const outline = `M1 1H${width-1}V${top}A${radius} ${radius} 0 0 0 ${width-1} ${bottom}V${height-1}H1V${bottom}A${radius} ${radius} 0 0 0 1 ${top}Z`;
  function shape(fill, stroke) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path d="${outline}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }
  link.style.setProperty('--ticket-profile', shape('black', 'none'));
  link.style.setProperty('--ticket-border', shape('none', '#202f42'));
}
if ('ResizeObserver' in window) {
  const ticketSizeObserver = new ResizeObserver(entries => entries.forEach(entry => fitNavigationTicket(entry.target)));
  nav.querySelectorAll('a').forEach(link => ticketSizeObserver.observe(link));
}

// Incavi semicircolari della stessa famiglia della navbar, senza deformazioni.
const directionPanels = Array.from(document.querySelectorAll('.directions .direction'));
function fitDirectionProfile(panel) {
  const width = panel.offsetWidth, height = panel.offsetHeight;
  if (!width || !height) return;
  const vertical = window.matchMedia('(max-width:720px)').matches;
  const radius = vertical ? 56 : 58;
  const top = height / 2 - radius, bottom = height / 2 + radius;
  const outline = vertical
    ? 'M1 1H' + (width/2-radius) + 'A' + radius + ' ' + radius + ' 0 0 0 ' + (width/2+radius) + ' 1H' + (width-1) + 'V' + (height-1) + 'H' + (width/2+radius) + 'A' + radius + ' ' + radius + ' 0 0 0 ' + (width/2-radius) + ' ' + (height-1) + 'H1Z'
    : 'M1 1H' + (width-1) + 'V' + top + 'A' + radius + ' ' + radius + ' 0 0 0 ' + (width-1) + ' ' + bottom + 'V' + (height-1) + 'H1V' + bottom + 'A' + radius + ' ' + radius + ' 0 0 0 1 ' + top + 'Z';
  function svg(fill, stroke) {
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '"><path d="' + outline + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/></svg>') + '")';
  }
  panel.style.setProperty('--direction-profile', svg('black','none'));
  panel.style.setProperty('--direction-outline', svg('none','#202f42'));
  const first = directionPanels[0];
  first.parentElement.style.setProperty('--direction-seam-y', (first.offsetTop + first.offsetHeight + (parseFloat(getComputedStyle(first.parentElement).rowGap) || 0) / 2) + 'px');
}
if ('ResizeObserver' in window && directionPanels.length) {
  const directionProfileObserver = new ResizeObserver(entries => entries.forEach(entry => fitDirectionProfile(entry.target)));
  directionPanels.forEach(panel => directionProfileObserver.observe(panel));
}

// Applica gli stessi incavi della navbar ai pulsanti, senza ritagliare foto o carte.
const actionTickets = Array.from(document.querySelectorAll('.menu-toggle,.hero-play,.round-link,.page-ticket-link,.boarding-download,.boarding-email,.back-top,.deal-label,.gallery-toggle,.play-icon'));
function fitActionTicket(element) {
  if (getComputedStyle(element).position === 'static') element.style.position = 'relative';
  element.classList.add('action-ticket');
  const width = element.offsetWidth, height = element.offsetHeight;
  if (!width || !height) return;
  const radius = Math.min(7, height * .16, width * .12);
  const top = height / 2 - radius, bottom = height / 2 + radius;
  const outline = 'M1 1H' + (width-1) + 'V' + top + 'A' + radius + ' ' + radius + ' 0 0 0 ' + (width-1) + ' ' + bottom + 'V' + (height-1) + 'H1V' + bottom + 'A' + radius + ' ' + radius + ' 0 0 0 1 ' + top + 'Z';
  function svg(fill, stroke) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '"><path d="' + outline + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/></svg>') + '")'; }
  element.style.setProperty('--ticket-profile', svg('black','none'));
  element.style.setProperty('--action-outline', svg('none','black'));
}
if ('ResizeObserver' in window) {
  const actionTicketObserver = new ResizeObserver(entries => entries.forEach(entry => fitActionTicket(entry.target)));
  actionTickets.forEach(element => { fitActionTicket(element); actionTicketObserver.observe(element); });
} else { actionTickets.forEach(fitActionTicket); }

// Un errore di caricamento del titolo non deve lasciare uno spazio vuoto.
document.querySelectorAll('.title-artwork .title-art').forEach(image => {
  function showTitleFallback() { image.closest('.title-artwork').classList.add('title-artwork--fallback'); }
  image.addEventListener('error', showTitleFallback);
  if (image.complete && image.naturalWidth === 0 && image.currentSrc) showTitleFallback();
});
