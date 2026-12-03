import { reduced, state, $, $$, scrollToTarget, lockScroll } from './core.js';

export function initNavigation() {
  const btn = $('#menuBtn'), menu = $('#menu'), bg = $('.menu__bg'), items = $$('.menu__list li');
  let open = false, tl = null;

  const focusables = () => $$('a, button', menu).filter((e) => !e.hidden);
  function openMenu() {
    if (open) return; open = true; menu.hidden = false; menu.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Close menu'); lockScroll(true);
    tl && tl.kill();
    if (reduced) { gsap.set(bg, { clipPath: 'circle(150% at 100% 0)' }); gsap.set('.menu__list a, .menu__foot', { y: 0, opacity: 1 }); }
    else {
      const r = Math.hypot(innerWidth, innerHeight) * 1.1;
      tl = gsap.timeline();
      tl.fromTo(bg, { clipPath: 'circle(0px at calc(100% - 48px) 38px)' }, { clipPath: `circle(${r}px at calc(100% - 48px) 38px)`, duration: 0.9, ease: 'expo.inOut' })
        .fromTo('.menu__list a', { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0.35)
        .fromTo('.menu__foot', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.8);
    }
    setTimeout(() => focusables()[0] && focusables()[0].focus(), 50);
  }
  function closeMenu(after) {
    if (!open) { after && after(); return; } open = false;
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Open menu');
    tl && tl.kill();
    const done = () => { menu.classList.remove('is-open'); menu.hidden = true; lockScroll(false); after && after(); };
    if (reduced) { done(); return; }
    tl = gsap.timeline({ onComplete: done });
    const r = Math.hypot(innerWidth, innerHeight) * 1.1;
    tl.to('.menu__list a', { yPercent: -110, duration: 0.45, stagger: 0.03, ease: 'power3.in' })
      .to(bg, { clipPath: 'circle(0px at calc(100% - 48px) 38px)', duration: 0.7, ease: 'expo.inOut' }, 0.15);
    btn.focus();
  }
  btn.addEventListener('click', () => (open ? closeMenu() : openMenu()));
  window.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') {
      const f = [btn, ...focusables()]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  // every in-page link goes through the smooth scroller
  $$('a[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (!id || id[0] !== '#') return;
    e.preventDefault();
    const go = () => {
      if (id === '#hero') { if (state.lenis) state.lenis.scrollTo(0, { duration: 1.6 }); else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
      else scrollToTarget(id);
      history.replaceState(null, '', id);
    };
    if (a.closest('.menu')) closeMenu(() => setTimeout(go, 30)); else go();
  }));
  return { closeMenu };
}
