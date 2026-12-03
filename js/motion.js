import { reduced, desktopMQ, state, $, $$, scrollToTarget } from './core.js';

gsap.registerPlugin(ScrollTrigger);

/* ---- smooth scroll (Lenis) bridged to ScrollTrigger ---- */
export function initSmoothScroll() {
  if (reduced || typeof Lenis === 'undefined') return;
  const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, smoothTouch: false });
  state.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---- text splitting: words (nowrap, clipped) > chars ---- */
export function splitChars(el) {
  if (el.dataset.split) return $$('.ch', el);
  el.dataset.split = '1';
  const walk = (node) => {
    Array.from(node.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'wd'; w.style.cssText = 'display:inline-block;white-space:nowrap;overflow:hidden;padding:.08em .02em .04em;margin:-.08em -.02em -.04em;vertical-align:top';
          tok.split('').forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.style.display = 'inline-block'; s.textContent = c; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
  return $$('.ch', el);
}

/* ---- intro ---- */
export function playIntro(onDone) {
  const intro = $('#intro'), word = $('#introWord');
  if (reduced) { intro.remove(); onDone(); return; }
  const letters = 'PIXELFORGE'.split('');
  word.textContent = '';
  letters.forEach((c, i) => { const s = document.createElement('span'); s.className = 'c' + (i >= 5 ? ' o' : ''); s.textContent = c; word.appendChild(s); });
  const cs = $$('.c', word), cnt = $('#introCount'), bar = $('#introBar');
  let finished = false;
  const finish = () => { if (finished) return; finished = true; tl.kill(); gsap.to(intro, { yPercent: -100, duration: 0.9, ease: 'expo.inOut', onComplete: () => intro.remove() }); onDone(); };
  const prog = { v: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(prog, { v: 100, duration: 2.3, ease: 'power2.inOut', onUpdate: () => { cnt.textContent = String(Math.round(prog.v)).padStart(3, '0'); } }, 0)
    .to(bar, { scaleX: 1, duration: 2.3, ease: 'power2.inOut' }, 0)
    .to(cs, { y: 0, yPercent: 0, skewY: 0, duration: 1.1, stagger: { each: 0.07, from: 'start' }, ease: 'expo.out' }, 0.25)
    // controlled distortion: letters stretch and snap
    .to(cs, { scaleY: 1.5, duration: 0.25, stagger: { each: 0.04, from: 'center' }, ease: 'power2.in', transformOrigin: '50% 100%' }, 1.5)
    .to(cs, { scaleY: 1, duration: 0.5, stagger: { each: 0.04, from: 'center' }, ease: 'elastic.out(1,.5)' }, 1.72)
    .to(word, { scale: 1.08, duration: 0.9, ease: 'power2.inOut' }, 1.5)
    .add(finish, 2.8);
  intro.addEventListener('click', finish);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') finish(); }, { once: true });
}

/* ---- hero entrance ---- */
export function heroIn() {
  const lines = $$('[data-hero-line]');
  if (reduced) { gsap.set('[data-fade]', { opacity: 1 }); return; }
  lines.forEach((l) => {
    const chars = splitChars(l);
    gsap.fromTo(chars, { yPercent: 115, rotate: 7, opacity: 1 }, { yPercent: 0, rotate: 0, duration: 1.15, stagger: 0.045, ease: 'expo.out', delay: 0.15 + lines.indexOf(l) * 0.12 });
  });
  gsap.to('[data-fade]', { opacity: 1, duration: 0.8, stagger: 0.12, delay: 0.9, ease: 'power2.out' });
}

/* ---- every title splits and rises on entry ---- */
export function titleReveals() {
  $$('[data-split-title]').forEach((el) => {
    if (reduced) return;
    const chars = splitChars(el);
    gsap.fromTo(chars, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1, stagger: { each: 0.025, from: 'start' }, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
}

/* ---- scroll behaviours ---- */
export function scrollMotion() {
  // progress bar + readout
  const bar = $('#progressBar'), num = $('#progressNum');
  const p = $('.progress i');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { p.style.backgroundSize = '100% ' + (s.progress * 100).toFixed(1) + '%'; num.textContent = String(Math.round(s.progress * 100)).padStart(3, '0'); } });

  // animated section boundaries
  $$('.boundary__line').forEach((l) => gsap.to(l, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: l, start: 'top 95%', end: 'top 60%', scrub: true } }));

  if (reduced) { $$('.svc__sep').forEach((s) => gsap.set(s, { scaleX: 1 })); gsap.set('.tl__item', { opacity: 1 }); gsap.set('#tlFill', { scaleX: 1, scaleY: 1 }); counters(true); return; }

  // hero lines drift apart as you leave (scroll text transformation)
  gsap.to('.hero__line--1', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__line--2', { xPercent: 10, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__line--3', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });

  // marquee band reacts to scroll velocity
  const track = $('#bandTrack');
  const half = () => track.scrollWidth / 2;
  const sx = gsap.quickSetter(track, 'x', 'px');
  let bx = 0, dir = -1, vel = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { vel = s.getVelocity(); dir = s.direction === 1 ? -1 : 1; } });
  gsap.ticker.add(() => {
    const boost = Math.min(Math.abs(vel) / 220, 18);
    bx += dir * (0.9 + boost);
    if (bx <= -half()) bx += half(); if (bx > 0) bx -= half();
    sx(bx);
    vel *= 0.9;
  });

  // services: separators draw in
  $$('.svc__sep').forEach((s) => gsap.to(s, { scaleX: 1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 92%', once: true } }));
  gsap.from('.svc__btn', { y: 40, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '#svcList', start: 'top 80%', once: true } });

  // studio: lines slide against each other
  $$('.sl').forEach((l) => { const d = Number(l.dataset.shift); gsap.fromTo(l, { xPercent: -d * 7 }, { xPercent: d * 7, ease: 'none', scrollTrigger: { trigger: '.studio__stage', start: 'top bottom', end: 'bottom top', scrub: 0.5 } }); });
  gsap.fromTo('.studio__frag--a', { yPercent: 18, rotate: -4 }, { yPercent: -14, rotate: 3, ease: 'none', scrollTrigger: { trigger: '.studio__stage', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.studio__frag--b', { yPercent: -30, xPercent: 12 }, { yPercent: 24, xPercent: -10, ease: 'none', scrollTrigger: { trigger: '.studio__stage', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.studio__note', { opacity: 0, y: 30, duration: 1, scrollTrigger: { trigger: '.studio__note', start: 'top 92%', once: true } });

  counters(false);
  timeline();
}

function counters(instant) {
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count), pad = Number(el.dataset.pad || 0);
    const set = (v) => { el.textContent = String(Math.round(v)).padStart(pad, '0'); };
    if (instant) { set(target); return; }
    set(0);
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: target, duration: 2.2, ease: 'power3.out', onUpdate: () => set(o.v) }) });
  });
  if (!instant) gsap.from('.m__i', { y: 50, opacity: 0, stagger: 0.12, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.m', start: 'top 85%', once: true } });
}

function timeline() {
  const fill = $('#tlFill'), items = $$('.tl__item');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px) and (max-width: 1100px)', () => {
    items.forEach((it) => ScrollTrigger.create({ trigger: it, start: 'top 75%', onEnter: () => it.classList.add('is-on'), onLeaveBack: () => it.classList.remove('is-on') }));
  });
  mm.add('(min-width: 1101px)', () => {
    gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 70%', end: 'bottom 55%', scrub: true,
      onUpdate: (s) => items.forEach((it, i) => it.classList.toggle('is-on', s.progress >= i / items.length - 0.02)) } });
  });
  mm.add('(max-width: 760px)', () => {
    gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.tl', start: 'top 65%', end: 'bottom 60%', scrub: true } });
    items.forEach((it) => ScrollTrigger.create({ trigger: it, start: 'top 68%', onEnter: () => it.classList.add('is-on'), onLeaveBack: () => it.classList.remove('is-on') }));
  });
}

/* ---- active nav by section ---- */
export function trackSections() {
  const links = $$('.head__nav a');
  const map = { hero: 'INDEX', work: 'WORK', services: 'SERVICES', playground: 'SERVICES', process: 'STUDIO', studio: 'STUDIO', metrics: 'STUDIO', contact: 'CONTACT' };
  $$('main section[id]').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', onToggle: (self) => { if (!self.isActive) return; links.forEach((a) => a.classList.toggle('is-active', a.textContent.trim() === map[s.id])); } }));
}

/* header turns solid over the playground so nav stays legible over the particle field */
export function headOverPlayground() {
  const head = $('#head');
  ScrollTrigger.create({ trigger: '#playground', start: 'top 56px', end: 'bottom 56px', onToggle: (s) => head.classList.toggle('is-solid', s.isActive) });
}
