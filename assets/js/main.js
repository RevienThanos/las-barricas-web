/* Las Barricas — interacciones */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGSAP && !reduced;
  if (!motion) root.classList.add('no-motion');

  const yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* =====================================================================
     TEXTOS (es / en según <html lang>)
     ===================================================================== */
  const EN = /^en\b/i.test(root.lang);
  const T = EN ? {
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    openSoon: t => `Open · closes ${t}`,
    openUntil: t => `Open now · until ${t}`,
    at: m => m >= 1440 ? 'at midnight' : `at ${fmt(m)}`,
    until: m => m >= 1440 ? 'midnight' : fmt(m),
    specialNote: 'Christmas hours · until 7 January',
    specialLines: ['Every day · 12:00 – 00:00', 'Christmas hours, until 7 January'],
    regularLines: ['Thursday · 12:00 – 17:00', 'Friday to Monday · 12:00 – 23:30', 'Tuesday and Wednesday · closed'],
    opensToday: t => `Closed · opening today at ${t}`,
    opensNext: (i, d, t) => `Closed · opening ${i === 1 ? 'tomorrow' : `on ${d}`} at ${t}`,
    closed: 'Closed',
    noResults: 'Nothing here. Try «cachopo», «cider» or «cheese».',
    results: n => `${n} result${n > 1 ? 's' : ''}`,
    pickDayFirst: 'Choose a day first', closedDay: 'We are closed that day.',
    pickTime: 'Choose a time', noSlots: 'No times left today', noSlotsErr: 'There are no times left for today. Try another day or call us.',
    needName: 'Please tell us the name for the booking.', needDay: 'Choose a day.', needTime: 'Choose a time.',
    locale: 'en-GB',
    msg: ['Hello, I would like to book a table at Las Barricas:', 'Name', 'Date', 'Time', 'Guests', 'Area', 'Comments', 'Thank you!'],
    mapTitle: 'Map: Sidrería Cachopo Las Barricas in Cartes'
  } : {
    days: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    openSoon: t => `Abierto · cierra ${t}`,
    openUntil: t => `Abierto ahora · hasta ${t}`,
    at: m => m >= 1440 ? 'a medianoche' : `a las ${fmt(m)}`,
    until: m => m >= 1440 ? 'medianoche' : `las ${fmt(m)}`,
    specialNote: 'Horario de Navidad · hasta el 7 de enero',
    specialLines: ['Todos los días · 12:00 – 00:00', 'Horario de Navidad, hasta el 7 de enero'],
    regularLines: ['Jueves · 12:00 – 17:00', 'Viernes a lunes · 12:00 – 23:30', 'Martes y miércoles · cerrado'],
    opensToday: t => `Cerrado · abrimos hoy a las ${t}`,
    opensNext: (i, d, t) => `Cerrado · abrimos ${i === 1 ? 'mañana' : `el ${d}`} a las ${t}`,
    closed: 'Cerrado',
    noResults: 'Nada por aquí. Prueba con «cachopo», «sidra» o «queso».',
    results: n => `${n} resultado${n > 1 ? 's' : ''}`,
    pickDayFirst: 'Elige primero el día', closedDay: 'Ese día cerramos.',
    pickTime: 'Elige hora', noSlots: 'Sin horas disponibles hoy', noSlotsErr: 'Para hoy ya no quedan horas. Prueba otro día o llámanos.',
    needName: 'Dinos a nombre de quién.', needDay: 'Elige un día.', needTime: 'Elige una hora.',
    locale: 'es-ES',
    msg: ['Hola, me gustaría reservar mesa en Las Barricas:', 'Nombre', 'Día', 'Hora', 'Comensales', 'Zona', 'Comentarios', '¡Gracias!'],
    mapTitle: 'Mapa: Sidrería Cachopo Las Barricas en Cartes'
  };

  /* =====================================================================
     HORARIO — hora de Madrid
     ===================================================================== */
  // 0 = domingo … 6 = sábado ; minutos desde medianoche
  // Horario normal (0 = domingo … 6 = sábado)
  const SCHED = { 0: [720, 1410], 1: [720, 1410], 2: null, 3: null, 4: [720, 1020], 5: [720, 1410], 6: [720, 1410] };
  // Horario especial: entre estas fechas (incluidas) manda SPECIAL.hours todos los días.
  // Al pasar "until" la web vuelve sola al horario normal y oculta la sección de Navidad.
  const SPECIAL = { from: '2026-12-01', until: '2027-01-07', hours: [720, 1440] };
  const DAYS = T.days;
  const fmt = m => m >= 1440 ? '00:00' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const isSpecial = iso => iso >= SPECIAL.from && iso <= SPECIAL.until;
  const schedFor = (iso, wd) => isSpecial(iso) ? SPECIAL.hours : SCHED[wd];
  const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return { iso: x.toISOString().slice(0, 10), wd: x.getUTCDay() }; };

  function madridNow() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', weekday: 'short', hour: '2-digit', minute: '2-digit',
      hour12: false, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return { day: wd, min: (+p.hour % 24) * 60 + +p.minute, iso: `${p.year}-${p.month}-${p.day}` };
  }

  function statusInfo() {
    const n = madridNow();
    const t = schedFor(n.iso, n.day);
    if (t && n.min >= t[0] && n.min < t[1]) {
      const left = t[1] - n.min;
      return { open: true, text: left <= 45 ? T.openSoon(T.at(t[1])) : T.openUntil(T.until(t[1])) };
    }
    if (t && n.min < t[0]) return { open: false, text: T.opensToday(fmt(t[0])) };
    for (let i = 1; i <= 7; i++) {
      const x = addDays(n.iso, i), h = schedFor(x.iso, x.wd);
      if (h) {
        return { open: false, text: T.opensNext(i, DAYS[x.wd], fmt(h[0])) };
      }
    }
    return { open: false, text: T.closed };
  }

  function paintStatus() {
    const s = statusInfo();
    $$('[data-status]').forEach(el => {
      el.classList.toggle('is-open', s.open);
      el.classList.toggle('is-closed', !s.open);
      const t = $('[data-status-text]', el);
      if (t) t.textContent = s.text;
    });
    const n = madridNow();
    // Semana en curso (lunes a domingo) con el horario que toca cada fecha
    const toMon = (n.day + 6) % 7;
    let anySpecial = false;
    $$('[data-week] .day').forEach(d => {
      const wd = +d.dataset.day, x = addDays(n.iso, ((wd + 6) % 7) - toMon), h = schedFor(x.iso, wd);
      if (isSpecial(x.iso)) anySpecial = true;
      d.classList.toggle('is-closed', !h);
      const bar = $('.day__bar', d), hrs = $('.day__hours', d);
      let i = $('i', bar);
      if (h) {
        if (!i) { i = document.createElement('i'); bar.prepend(i); }
        i.style.left = `${(h[0] - 600) / 840 * 100}%`; i.style.width = `${(h[1] - h[0]) / 840 * 100}%`;
        hrs.textContent = `${fmt(h[0])} – ${fmt(h[1])}`;
      } else { if (i) i.remove(); hrs.textContent = T.closed; }
    });
    const note = $('[data-week-note]');
    if (note) { note.hidden = !anySpecial; note.textContent = T.specialNote; }
    const list = $('[data-hours-list]');
    if (list) list.innerHTML = (isSpecial(n.iso) ? T.specialLines : T.regularLines).map(l => `<li>${l}</li>`).join('');
    $$('[data-season-until]').forEach(sec => { if (n.iso > sec.dataset.seasonUntil) sec.hidden = true; });
    $$('[data-week] .day').forEach(d => {
      const today = +d.dataset.day === n.day;
      d.classList.toggle('is-today', today);
      const b = $('.day__bar b', d);
      if (b && today) b.style.left = `${Math.min(100, Math.max(0, (n.min - 600) / 840 * 100))}%`;
    });
  }
  paintStatus();
  setInterval(paintStatus, 30000);

  /* =====================================================================
     SMOOTH SCROLL (Lenis) + GSAP
     ===================================================================== */
  let lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  const header = $('.header');
  function scrollToTarget(target) {
    if (!target) return;
    const off = target.id === 'inicio' ? 0 : -70;
    if (lenis) lenis.scrollTo(target, { offset: off, duration: 1.6 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + scrollY + off, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* Anchors */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    closeMenu();
    if (a.dataset.zone) {
      const r = $(`input[name="zona"][value="${a.dataset.zone}"]`);
      if (r) r.checked = true;
    }
    scrollToTarget(t);
    history.replaceState(null, '', id);
  });

  /* =====================================================================
     HEADER, PROGRESO, DOCK
     ===================================================================== */
  const progress = $('.progress');
  const dock = $('.dock');
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    header.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY;
    header.classList.toggle('is-hidden', goingDown && y > innerHeight * 1.2 && !root.classList.contains('menu-open'));
    if (dock) {
      const book = $('#reservar').getBoundingClientRect();
      const inBook = book.top < innerHeight && book.bottom > 0;
      dock.classList.toggle('is-in', y > innerHeight * .7 && !inBook);
    }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Active link */
  const navLinks = $$('.nav a');
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['cachopos', 'carta', 'menus', 'espacios', 'visita', 'reservar'].forEach(id => { const s = $(`#${id}`); if (s) io.observe(s); });

  /* Menú móvil */
  const burger = $('.burger');
  function closeMenu() {
    if (!root.classList.contains('menu-open')) return;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    lenis && lenis.start();
  }
  burger.addEventListener('click', () => {
    const open = root.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* =====================================================================
     REVEALS (sin depender de GSAP)
     ===================================================================== */
  const rio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 90}ms`; rio.observe(el); });

  /* Contadores */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, start = end > 1000 ? end - 40 : 0;
    if (reduced) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(start + (end - start) * k);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* =====================================================================
     PRELOADER + HERO
     ===================================================================== */
  const heroTitle = $('.hero__title .l2');
  if (heroTitle && motion) {
    const txt = heroTitle.textContent;
    heroTitle.innerHTML = `<span class="sr-only">${txt}</span><span aria-hidden="true">${[...txt].map(c => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span>`;
  }

  function heroIntro() {
    if (!motion) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo('.hero__media', { '--r': '0vmax' }, { '--r': innerWidth <= 760 ? '34vmax' : '22vmax', duration: 2.2, ease: 'expo.inOut', clearProps: '--r' }, 0)
      .from('.hero__media img', { scale: 1.6, duration: 2.6, ease: 'expo.out' }, .1)
      .from('.hero__ring', { scale: .6, opacity: 0, duration: 2 }, .5)
      .from('.hero__title .ch', { yPercent: 120, rotate: 6, opacity: 0, duration: 1.6, stagger: .045 }, .6)
      .from('.hero__title .l1', { y: 30, opacity: 0, duration: 1.4 }, .9)
      .from('.hero__top .hero__meta, .hero__bottom .wrap > *', { y: 30, opacity: 0, duration: 1.4, stagger: .1 }, 1.1)
      .from('.header__in', { y: -30, opacity: 0, duration: 1.4 }, 1.1);
  }

  const loader = $('.loader');
  if (root.classList.contains('show-loader') && loader && motion) {
    lenis && lenis.stop();
    const count = $('.loader__count span');
    const obj = { v: 0 };
    const tl = gsap.timeline({
      onComplete() {
        root.classList.remove('show-loader');
        loader.style.display = 'none';
        try { sessionStorage.setItem('lb-seen', '1'); } catch (e) {}
        lenis && lenis.start();
      }
    });
    tl.to('.loader__seal .hoop', { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: .15 }, 0)
      .from('.loader__seal text', { opacity: 0, y: 8, duration: 1 }, .3)
      .to(obj, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { count.textContent = String(Math.round(obj.v)).padStart(3, '0'); } }, 0)
      .to('.loader__inner', { opacity: 0, y: -20, duration: .5, ease: 'power2.in' }, 1.7)
      .to('.loader__curtain', { yPercent: -100, duration: .9, ease: 'expo.inOut' }, 1.75)
      .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, 2.2)
      .add(heroIntro, 2.35);
  } else {
    if (loader) loader.style.display = 'none';
    root.classList.remove('show-loader');
    heroIntro();
  }

  /* =====================================================================
     SCROLL ANIMATIONS
     ===================================================================== */
  if (motion) {
    // Hero: la barrica se abre
    const mm = gsap.matchMedia();
    gsap.timeline({
      scrollTrigger: { trigger: '.hero__stage', start: 'top top', end: '+=110%', scrub: 1, pin: true, pinSpacing: true }
    })
      .to('.hero__media', { '--r': '120vmax', ease: 'none' }, 0)
      .to('.hero__media img', { scale: 1, ease: 'none' }, 0)
      .to('.hero__ring', { scale: 3, opacity: 0, ease: 'none' }, 0)
      .to('.hero__title .ch', { yPercent: i => (i % 2 ? -60 : 60), opacity: 0, ease: 'none', stagger: .02 }, 0)
      .to('.hero__title .l1', { yPercent: -200, opacity: 0, ease: 'none' }, 0)
      .to('.hero__top, .hero__cue, .hero__award', { opacity: 0, ease: 'none' }, 0);

    // Titulares por líneas
    $$('.display').forEach(h => {
      if (h.closest('.hero')) return;
      const spans = $$('.line-mask > span', h);
      if (!spans.length) return;
      gsap.from(spans, {
        yPercent: 115, rotate: 3, duration: 1.4, ease: 'expo.out', stagger: .09,
        scrollTrigger: { trigger: h, start: 'top 88%' }
      });
    });

    // Manifiesto palabra a palabra
    const mt = $('[data-words]');
    if (mt) {
      const walk = node => {
        [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(part => {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
              else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(mt);
      gsap.to($$('.w', mt), {
        opacity: 1, ease: 'none', stagger: .05,
        scrollTrigger: { trigger: mt, start: 'top 80%', end: 'bottom 45%', scrub: 1 }
      });
    }

    // Sello: parallax + rotación
    gsap.to('.seal--big svg', { rotate: 40, ease: 'none', scrollTrigger: { trigger: '.champ', start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.fromTo('.seal--small', { y: 80 }, { y: -60, ease: 'none', scrollTrigger: { trigger: '.champ', start: 'top bottom', end: 'bottom top', scrub: 1 } });

    // Cachopos: scroll horizontal (escritorio)
    mm.add('(min-width: 761px)', () => {
      const track = $('.cachopos__track');
      const bar = $('.cachopos__progress i');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tw = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.cachopos__pin', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true,
          onUpdate: self => { if (bar) bar.style.transform = `scaleX(${self.progress})`; }
        }
      });
      return () => tw.kill();
    });

    // Espacios: tarjetas apiladas
    mm.add('(min-width: 761px)', () => {
      const cards = $$('.space');
      cards.forEach((c, i) => {
        const next = cards[i + 1];
        if (!next) return;
        gsap.to(c, {
          scale: .9, filter: 'brightness(.45)', ease: 'none',
          scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 120px', scrub: true }
        });
      });
      $$('.space__img img').forEach(img => gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.space'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    });

    // Palabra gigante del footer
    gsap.from('.footer__word', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });

    // Recalcular tras cargar fuentes/imágenes
    addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* Cachopos móvil: barra de progreso con scroll nativo */
  const scroller = $('.cachopos__scroller');
  if (scroller) scroller.addEventListener('scroll', () => {
    if (innerWidth > 760) return;
    const max = scroller.scrollWidth - scroller.clientWidth;
    $('.cachopos__progress i').style.transform = `scaleX(${max > 0 ? scroller.scrollLeft / max : 0})`;
  }, { passive: true });

  /* =====================================================================
     CARTA: pestañas + buscador
     ===================================================================== */
  const tabs = $$('.tab');
  const panels = $$('.panel');
  const panelsWrap = $('.panels');
  function activate(tab, focus) {
    tabs.forEach(t => { const on = t === tab; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    panels.forEach(p => p.classList.toggle('is-active', p.id === tab.getAttribute('aria-controls')));
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    const p = $(`#${tab.getAttribute('aria-controls')}`);
    if (motion && p) gsap.from($$('.panel__title, .dish, .group__label', p), { y: 24, opacity: 0, duration: .8, ease: 'expo.out', stagger: .035 });
    if (search && search.value) { search.value = ''; runSearch(''); }
    if (innerWidth <= 1100) {
      const top = $('.carta__body').getBoundingClientRect().top;
      if (top < 0) scrollToTarget($('.carta__body'));
    }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('keydown', e => {
      const k = e.key;
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(k)) return;
      e.preventDefault();
      let j = i;
      if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % tabs.length;
      if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (k === 'Home') j = 0;
      if (k === 'End') j = tabs.length - 1;
      activate(tabs[j], true);
    });
  });

  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const search = $('[data-search]');
  const results = $('.results');
  const allDishes = $$('.panel .dish');
  function runSearch(q) {
    const nq = norm(q.trim());
    if (nq.length < 2) { panelsWrap.classList.remove('is-searching'); results.innerHTML = ''; return; }
    panelsWrap.classList.add('is-searching');
    const hits = allDishes.filter(d => norm(d.textContent).includes(nq));
    if (!hits.length) {
      results.innerHTML = `<p class="results__empty">${T.noResults}</p>`;
      return;
    }
    results.innerHTML = '';
    const rx = new RegExp(nq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    hits.forEach(d => {
      const c = d.cloneNode(true);
      const cat = document.createElement('span');
      cat.className = 'dish__cat'; cat.textContent = d.dataset.cat;
      c.prepend(cat);
      const n = $('.dish__n', c);
      // resalta ignorando acentos
      const raw = n.textContent, idx = norm(raw).search(rx);
      if (idx > -1) n.innerHTML = `${esc(raw.slice(0, idx))}<mark>${esc(raw.slice(idx, idx + nq.length))}</mark>${esc(raw.slice(idx + nq.length))}`;
      results.appendChild(c);
    });
    const label = document.createElement('p');
    label.className = 'group__label';
    label.style.marginTop = '0';
    label.textContent = T.results(hits.length);
    results.prepend(label);
  }
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (search) {
    search.addEventListener('input', () => runSearch(search.value));
    addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        scrollToTarget($('#carta'));
        setTimeout(() => search.focus({ preventScroll: true }), 600);
      }
    });
  }

  /* =====================================================================
     MENÚS: acordeón
     ===================================================================== */
  $$('.mn__head').forEach(b => b.addEventListener('click', () => {
    const mn = b.parentElement;
    const open = !mn.classList.contains('is-open');
    mn.classList.toggle('is-open', open);
    b.setAttribute('aria-expanded', open);
    if (motion) setTimeout(() => ScrollTrigger.refresh(), 750);
  }));

  /* =====================================================================
     RESERVA → WhatsApp
     ===================================================================== */
  const form = $('[data-book]');
  if (form) {
    const date = $('#f-date'), time = $('#f-time'), out = $('output[name="pax"]');
    const now = madridNow();
    date.min = now.iso;
    const maxD = new Date(); maxD.setDate(maxD.getDate() + 90);
    date.max = maxD.toISOString().slice(0, 10);

    $$('[data-step]', form).forEach(b => b.addEventListener('click', () => {
      out.value = Math.min(40, Math.max(1, (+out.value || 2) + +b.dataset.step));
    }));

    const setErr = (input, msg) => {
      const f = input.closest('.field');
      f.classList.toggle('has-error', !!msg);
      const e = $('.field__err', f); if (e) e.textContent = msg || '';
    };
    const parseDate = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };

    function fillSlots() {
      time.innerHTML = '';
      if (!date.value) { time.innerHTML = `<option value="">${T.pickDayFirst}</option>`; return; }
      const d = parseDate(date.value), wd = d.getDay(), t = schedFor(date.value, wd);
      if (!t) {
        setErr(date, T.closedDay);
        time.innerHTML = `<option value="">${T.closed}</option>`;
        return;
      }
      setErr(date, '');
      const n = madridNow();
      const isToday = date.value === n.iso;
      const opts = [`<option value="">${T.pickTime}</option>`];
      for (let m = t[0] + 30; m <= t[1] - 60; m += 30) {
        if (isToday && m < n.min + 30) continue;
        opts.push(`<option>${fmt(m)}</option>`);
      }
      if (opts.length === 1) { opts[0] = `<option value="">${T.noSlots}</option>`; setErr(time, T.noSlotsErr); }
      else setErr(time, '');
      time.innerHTML = opts.join('');
    }
    date.addEventListener('change', fillSlots);

    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#f-name');
      let ok = true;
      if (!name.value.trim()) { setErr(name, T.needName); ok = false; } else setErr(name, '');
      if (!date.value) { setErr(date, T.needDay); ok = false; }
      else if (!schedFor(date.value, parseDate(date.value).getDay())) { setErr(date, T.closedDay); ok = false; }
      if (!time.value) { setErr(time, T.needTime); ok = false; } else setErr(time, '');
      if (!ok) { const f = $('.has-error input, .has-error select', form); f && f.focus(); return; }

      const d = parseDate(date.value).toLocaleDateString(T.locale, { weekday: 'long', day: 'numeric', month: 'long' });
      const zona = $('input[name="zona"]:checked', form).value;
      const notas = $('#f-notes').value.trim();
      const M = T.msg;
      const msg = [
        M[0],
        `• ${M[1]}: ${name.value.trim()}`,
        `• ${M[2]}: ${d}`,
        `• ${M[3]}: ${time.value}`,
        `• ${M[4]}: ${out.value}`,
        `• ${M[5]}: ${zona}`,
        notas ? `• ${M[6]}: ${notas}` : null,
        M[7]
      ].filter(Boolean).join('\n');
      const url = `https://wa.me/34670432639?text=${encodeURIComponent(msg)}`;
      const w = window.open(url, '_blank', 'noopener');
      if (!w) location.href = url;
    });
  }

  /* =====================================================================
     MAPA bajo demanda
     ===================================================================== */
  const mapBtn = $('[data-map-load]');
  if (mapBtn) mapBtn.addEventListener('click', () => {
    const map = $('[data-map]');
    const f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Sidrería Cachopo Las Barricas, C. Cam. Real 34, 39311 Cartes, Cantabria') + '&output=embed';
    f.title = T.mapTitle;
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    map.innerHTML = '';
    map.appendChild(f);
  });

  /* =====================================================================
     LIGHTBOX
     ===================================================================== */
  const lb = $('.lb');
  const items = $$('[data-lightbox]');
  let cur = 0;
  function showLb(i) {
    cur = (i + items.length) % items.length;
    const it = items[cur];
    const img = $('img', lb);
    img.src = it.getAttribute('href');
    img.alt = $('img', it).alt;
    $('[data-lb-cap]', lb).textContent = it.dataset.caption || '';
    $('[data-lb-idx]', lb).textContent = `${String(cur + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  }
  function openLb(i) {
    lb.hidden = false;
    showLb(i);
    requestAnimationFrame(() => lb.classList.add('is-open'));
    lenis && lenis.stop();
    $('.lb__close', lb).focus();
  }
  function closeLb() {
    lb.classList.remove('is-open');
    setTimeout(() => { lb.hidden = true; }, 500);
    lenis && lenis.start();
    items[cur] && items[cur].focus();
  }
  items.forEach((it, i) => it.addEventListener('click', e => { e.preventDefault(); openLb(i); }));
  if (lb) {
    $('.lb__close', lb).addEventListener('click', closeLb);
    $('.lb__prev', lb).addEventListener('click', () => showLb(cur - 1));
    $('.lb__next', lb).addEventListener('click', () => showLb(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') showLb(cur - 1);
      if (e.key === 'ArrowRight') showLb(cur + 1);
    });
  }

  /* =====================================================================
     CURSOR, MAGNÉTICOS, TILT (solo puntero fino)
     ===================================================================== */
  if (finePointer && !reduced) {
    root.classList.add('has-cursor');
    const cur = $('.cursor'), ring = $('.cursor__ring'), dot = $('.cursor__dot');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => { cur.classList.add('is-active'); mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px, ${my}px)`; }, { passive: true });
    const loop = () => {
      rx += (mx - rx) * .16; ry += (my - ry) * .16;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('mouseover', e => {
      const v = e.target.closest('[data-cursor="view"]');
      const l = e.target.closest('a, button, label, [role="tab"]');
      cur.classList.toggle('is-view', !!v);
      cur.classList.toggle('is-link', !v && !!l);
    });
    document.documentElement.addEventListener('mouseleave', () => cur.classList.remove('is-active'));

    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * .22}px, ${y * .3}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1), color .5s'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 600); });
    });

    $$('[data-tilt]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', `${px * 100}%`);
        el.style.setProperty('--my', `${py * 100}%`);
        el.style.transform = `perspective(900px) rotateY(${(px - .5) * 8}deg) rotateX(${(.5 - py) * 8}deg)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }
})();
