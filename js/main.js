import { reduced, coarse, state, $ } from './core.js';
import { initSmoothScroll, playIntro, heroIn, titleReveals, scrollMotion, trackSections, headOverPlayground } from './motion.js';
import { initNavigation } from './navigation.js';
import { initPortfolio } from './portfolio.js';
import { initCursor, trackPointer, initMagnetic, initFooter, bindPlayground, initForm } from './interactions.js';
import { initHero, initPlayground } from './playground3d.js';

function boot() {
  window.scrollTo(0, 0);
  history.scrollRestoration = 'manual';
  document.body.classList.add('is-locked');
  initSmoothScroll();
  if (state.lenis) state.lenis.stop();

  trackPointer();
  initCursor();
  initNavigation();
  initPortfolio();
  initFooter();
  initForm();
  titleReveals();
  scrollMotion();
  trackSections();
  headOverPlayground();
  initMagnetic();

  // intro starts immediately; 3D waits for it so the opening stays smooth
  playIntro(() => {
    document.body.classList.remove('is-locked');
    if (state.lenis) state.lenis.start();
    heroIn();
    ScrollTrigger.refresh();
  });

  const startHero = () => { try { initHero($('#heroCanvas')); } catch (e) { console.warn('Hero 3D unavailable', e); $('#heroCanvas').style.display = 'none'; } };
  setTimeout(startHero, reduced ? 0 : 400);

  // playground boots only when it is about to be seen
  let playApi = null;
  const io = new IntersectionObserver((es) => {
    if (!es[0].isIntersecting || playApi) return;
    io.disconnect();
    try {
      playApi = initPlayground($('#playCanvas'), { fps: $('#playFps'), fallback: $('#playStatic') });
      if (playApi) bindPlayground(playApi); else $('#playStatic').hidden = false;
    } catch (e) { console.warn('Playground unavailable', e); $('#playStatic').hidden = false; }
  }, { rootMargin: '100% 0px' });
  io.observe($('#playground'));

  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
}
boot();
