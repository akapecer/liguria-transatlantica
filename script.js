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
window.matchMedia('(min-width: 721px)').addEventListener('change', event => {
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
  hint.textContent = 'Seleziona un anno per esplorare il percorso';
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
  if (!document.getElementById(`film-${year}`)) return;
  const link = document.createElement('a');
  link.className = 'timeline-film-link';
  link.href = `#film-${year}`;
  link.textContent = `Guarda l’aftermovie ${year}`;
  panel.append(link);
});



const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncHeroPlayback() {
    if (motionPreference.matches || document.hidden) {
      heroVideo.pause();
      if (motionPreference.matches) heroVideo.removeAttribute('autoplay');
    } else {
      heroVideo.muted = true;
      heroVideo.play().catch(() => { /* Il poster resta visibile se l'avvio è bloccato. */ });
    }
  }
  motionPreference.addEventListener('change', syncHeroPlayback);
  document.addEventListener('visibilitychange', syncHeroPlayback);
  syncHeroPlayback();
}
