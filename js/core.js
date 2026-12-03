// Shared flags and state for all modules.
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = window.matchMedia('(pointer: coarse)').matches;
export const desktopMQ = window.matchMedia('(min-width: 1101px)');
export const state = { lenis: null, locked: false, pointer: { x: 0, y: 0, nx: 0, ny: 0 } };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export function scrollToTarget(target, opts = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (state.lenis) state.lenis.scrollTo(el, Object.assign({ offset: 0, duration: 1.4 }, opts));
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}
export function lockScroll(on) {
  state.locked = on;
  if (state.lenis) on ? state.lenis.stop() : state.lenis.start();
  document.body.classList.toggle('is-locked', on);
}
