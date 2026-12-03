import { reduced, coarse, desktopMQ, state, $, $$, lockScroll } from './core.js';

const C = { carbon: '#101010', chalk: '#F1F0EA', orange: '#FF5A1F', silver: '#BFC1C3', acid: '#D9FF00' };
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/* ---------- four art directions, each its own visual system ---------- */
function isoBox(cx, cy, w, h, top, left, right, stroke) {
  const P = (...a) => a.join(' ');
  return `<g stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round">
    <path d="M${P(cx - w, cy - h + w / 2)} L${P(cx, cy - h + w)} L${P(cx, cy + w)} L${P(cx - w, cy + w / 2)}Z" fill="${left}"/>
    <path d="M${P(cx + w, cy - h + w / 2)} L${P(cx, cy - h + w)} L${P(cx, cy + w)} L${P(cx + w, cy + w / 2)}Z" fill="${right}"/>
    <path d="M${P(cx, cy - h)} L${P(cx + w, cy - h + w / 2)} L${P(cx, cy - h + w)} L${P(cx - w, cy - h + w / 2)}Z" fill="${top}"/></g>`;
}
function artForm(v) {
  const dark = v === 2;
  const bg = dark ? C.carbon : C.chalk, ink = dark ? C.chalk : C.carbon, acc = C.orange;
  const vb = v === 1 ? '90 120 220 275' : '0 0 400 500';
  let grid = '';
  for (let i = 0; i <= 400; i += 25) grid += `<line x1="${i}" y1="0" x2="${i}" y2="500" /><line x1="0" y1="${i * 1.25}" x2="400" y2="${i * 1.25}"/>`;
  const boxes = [[200, 370, 70, 40], [130, 330, 46, 120], [270, 300, 46, 190], [200, 250, 38, 60], [215, 160, 30, 170], [140, 215, 26, 60]];
  const rr = rnd(7 + v);
  let bx = '';
  boxes.forEach(([x, y, w, h], i) => { bx += isoBox(x, y, w, h, i % 3 === 0 ? acc : bg, ink, i % 2 ? ink : C.silver, ink); });
  return `<svg class="art-in" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Isometric architectural volumes on a measured grid">
    <rect width="400" height="500" fill="${bg}"/>
    <g class="art-lines" stroke="${ink}" stroke-opacity=".12" stroke-width="1">${grid}</g>
    <g class="art-lines" stroke="${ink}" stroke-width="1.5" fill="none"><path d="M40 440 H360"/><path d="M40 432 V448 M360 432 V448"/><path d="M52 60 V380" stroke-dasharray="4 5"/></g>
    <text x="200" y="462" text-anchor="middle" font-family="JetBrains Mono" font-size="10" fill="${ink}">36.40 M / SECTION A-A</text>
    <text x="40" y="52" font-family="JetBrains Mono" font-size="10" fill="${ink}">FORM—01 / ${v === 2 ? 'NEGATIVE' : 'ELEVATION'}</text>
    ${bx}
    <g stroke="${acc}" stroke-width="2"><path d="M300 90 l40 -16 M300 90 v40" fill="none"/></g>
  </svg>`;
}
function artSonic(v) {
  const r = rnd(33 + v * 5), ink = v === 2 ? C.orange : C.acid;
  let rays = '', bars = '';
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, l = 50 + Math.pow(r(), 1.6) * 140, x1 = 300 + Math.cos(a) * 46, y1 = 190 + Math.sin(a) * 46, x2 = 300 + Math.cos(a) * (46 + l * .8), y2 = 190 + Math.sin(a) * (46 + l * .8);
    rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  for (let i = 0; i < 44; i++) { const h = 20 + r() * 90; bars += `<rect x="${20 + i * 13}" y="${380 - h}" width="8" height="${h}" fill="${i % 9 === 0 ? C.orange : ink}" style="animation-delay:${(-r() * 1.6).toFixed(2)}s"/>`; }
  const vb = v === 1 ? '180 70 240 200' : '0 0 600 400';
  return `<svg class="art-in" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Radial sound waveform with equalizer bars">
    <rect width="600" height="400" fill="#080808"/>
    <g stroke="${ink}" stroke-width="2.4" stroke-linecap="butt">${rays}</g>
    <circle cx="300" cy="190" r="34" fill="none" stroke="${C.chalk}" stroke-width="2"/><circle cx="300" cy="190" r="12" fill="${C.orange}"/>
    <g class="bars">${bars}</g>
    <g stroke="${C.chalk}" stroke-opacity=".3"><line x1="0" y1="382" x2="600" y2="382"/></g>
    <text x="20" y="28" font-family="JetBrains Mono" font-size="10" fill="${C.chalk}">SONIC—02 / 128 BPM / 22:40–06:00</text>
    <text x="580" y="28" text-anchor="end" font-family="JetBrains Mono" font-size="10" fill="${ink}">● LIVE</text>
  </svg>`;
}
function artObject(v) {
  const bg1 = v === 2 ? '#1a1a1a' : '#d9dbdd', bg2 = v === 2 ? '#3a3b3d' : '#8e9194';
  const vb = v === 1 ? '120 120 160 240' : '0 0 400 560';
  return `<svg class="art-in" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A chrome futuristic design object on a plinth">
    <defs>
      <linearGradient id="bg${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
      <linearGradient id="chr${v}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b2b2c"/><stop offset=".12" stop-color="#f4f4f1"/><stop offset=".22" stop-color="#7d8083"/><stop offset=".4" stop-color="#e9eaea"/><stop offset=".52" stop-color="#2a2a2b"/><stop offset=".7" stop-color="#bfc1c3"/><stop offset=".86" stop-color="#fafaf8"/><stop offset="1" stop-color="#3b3c3e"/></linearGradient>
      <linearGradient id="cap${v}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b33a10"/><stop offset=".3" stop-color="#ff8a5a"/><stop offset=".55" stop-color="#FF5A1F"/><stop offset="1" stop-color="#7a2300"/></linearGradient>
    </defs>
    <rect width="400" height="560" fill="url(#bg${v})"/>
    <text x="200" y="250" text-anchor="middle" font-family="Anton" font-size="250" fill="${C.carbon}" fill-opacity=".08">OBJ</text>
    <ellipse cx="200" cy="470" rx="130" ry="22" fill="#000" fill-opacity=".28"/>
    <rect x="60" y="440" width="280" height="34" fill="#1a1a1a"/><ellipse cx="200" cy="440" rx="140" ry="22" fill="#2a2a2a"/><ellipse cx="200" cy="436" rx="140" ry="22" fill="url(#chr${v})"/>
    <path d="M148 440 C140 300 150 170 200 108 C250 170 260 300 252 440Z" fill="url(#chr${v})"/>
    <path d="M200 108 C160 190 156 320 160 436" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>
    <ellipse cx="200" cy="300" rx="57" ry="9" fill="url(#cap${v})"/><rect x="143" y="296" width="114" height="10" fill="url(#cap${v})"/><ellipse cx="200" cy="306" rx="57" ry="9" fill="url(#cap${v})"/>
    <path d="M186 120 L214 120" stroke="${C.carbon}" stroke-width="2"/>
    <text x="24" y="40" font-family="JetBrains Mono" font-size="10" fill="${C.carbon}">OBJECT—03 / PROTOTYPE 07</text>
    <text x="24" y="534" font-family="JetBrains Mono" font-size="10" fill="${C.carbon}">LAUNCH 11.03 / EDITION OF 300</text>
  </svg>`;
}
function artMotion(v) {
  const bg = v === 2 ? C.carbon : C.orange, ink = v === 2 ? C.orange : C.carbon, txt = v === 2 ? C.chalk : C.carbon;
  let rows = '';
  for (let i = 0; i < 6; i++) {
    const fill = i % 2 ? 'none' : txt;
    rows += `<g class="slide" style="animation-duration:${4 + i * 1.3}s;animation-direction:${i % 2 ? 'reverse' : 'normal'}"><text x="${-300 + i * -40}" y="${58 + i * 62}" font-family="Anton" font-size="84" fill="${fill}" stroke="${txt}" stroke-width="1.5" letter-spacing="2">MOTION MOTION MOTION MOTION MOTION</text></g>`;
  }
  let dots = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 14; x++) dots += `<circle cx="${440 + x * 10}" cy="${290 + y * 10}" r="${(0.6 + (x + y) / 14).toFixed(1)}"/>`;
  const vb = v === 1 ? '260 60 220 170' : '0 0 600 400';
  return `<svg class="art-in" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Kinetic typography strips sliding in opposite directions">
    <rect width="600" height="400" fill="${bg}"/>
    ${rows}
    <path d="M0 310 L600 220 L600 400 L0 400Z" fill="${C.carbon}"/>
    <g fill="${C.acid}">${dots}</g>
    <g stroke="${C.acid}" stroke-width="3" fill="none"><path d="M40 360 H220"/><path d="M40 340 H140"/></g>
    <circle cx="400" cy="100" r="5" fill="${C.carbon}"/>
    <text x="40" y="330" font-family="JetBrains Mono" font-size="11" fill="${C.chalk}">MOTION—04 / 24 FPS / EASE: EXPO.OUT</text>
  </svg>`;
}
const ART = [artForm, artSonic, artObject, artMotion];

/* ---------- case study content ---------- */
const CASES = [
  { kicker: 'ARCHITECTURE — 2026', title: 'FORM', lead: 'An experimental visual identity for a contemporary architecture studio.',
    direction: 'We treated the studio\'s drawings as the brand. Isometric volumes, measured grids and one orange marker that points at what matters. The identity behaves like a section cut: you see how it is built.',
    details: [['Role', 'Identity, web, signage'], ['Type', 'Anton + JetBrains Mono'], ['System', '25 unit grid, 3 volumes'], ['Year', '2026']],
    sw: [['#F1F0EA', 'CHALK', C.carbon], ['#101010', 'CARBON', C.chalk], ['#FF5A1F', 'MARKER', C.carbon], ['#BFC1C3', 'STEEL', C.carbon]], spec: 'FORM', specBg: C.chalk, specInk: C.carbon },
  { kicker: 'MUSIC — 2025', title: 'SONIC', lead: 'An immersive visual identity for an electronic music experience.',
    direction: 'The sound is the logo. A radial waveform generated from each set becomes the poster, the stage visual and the ticket. Acid yellow on black, with a single orange pulse for the drop.',
    details: [['Role', 'Identity, visuals, motion'], ['Type', 'Anton, tight tracking'], ['System', 'Generated waveforms'], ['Year', '2025']],
    sw: [['#080808', 'VOID', C.chalk], ['#D9FF00', 'ACID', C.carbon], ['#FF5A1F', 'DROP', C.carbon], ['#F1F0EA', 'CHALK', C.carbon]], spec: 'SONIC', specBg: '#080808', specInk: C.acid },
  { kicker: 'PRODUCT — 2026', title: 'OBJECT', lead: 'A digital launch campaign for a futuristic design product.',
    direction: 'One object, one plinth, no noise. The launch site is a slow reveal of a chrome form, with a single orange band as the only colour. The page is staged like a gallery, with room for the object to breathe.',
    details: [['Role', 'Campaign, 3D, launch site'], ['Type', 'Anton, vertical set'], ['System', 'Chrome + one signal colour'], ['Year', '2026']],
    sw: [['#D9DBDD', 'SILVER', C.carbon], ['#8E9194', 'ALLOY', C.chalk], ['#FF5A1F', 'SIGNAL', C.carbon], ['#101010', 'CARBON', C.chalk]], spec: 'OBJ', specBg: '#c9cbcd', specInk: C.carbon },
  { kicker: 'CULTURE — 2025', title: 'MOTION', lead: 'A dynamic motion identity for a cultural platform.',
    direction: 'A platform that never stands still gets an identity that never does. Type strips slide against each other at different speeds, and the logo is whichever word the strips line up on at that moment.',
    details: [['Role', 'Motion identity, titles'], ['Type', 'Anton, filled and outlined'], ['System', '6 strips, 6 tempos'], ['Year', '2025']],
    sw: [['#FF5A1F', 'ENERGY', C.carbon], ['#101010', 'CARBON', C.chalk], ['#D9FF00', 'SPARK', C.carbon], ['#F1F0EA', 'CHALK', C.carbon]], spec: 'MOVE', specBg: C.orange, specInk: C.carbon }
];

/* ---------- services art ---------- */
const SVC_ART = [
  `<svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid slice"><rect width="620" height="200" fill="${C.orange}"/><g fill="${C.carbon}"><rect x="30" y="30" width="140" height="140"/><circle cx="270" cy="100" r="70" fill="${C.chalk}"/><path d="M370 170 L440 30 L510 170Z" fill="${C.carbon}"/><rect x="540" y="30" width="50" height="140" fill="${C.acid}"/></g><g stroke="${C.carbon}" stroke-width="3"><path d="M200 100h20M330 100h20"/></g><text x="30" y="192" font-family="JetBrains Mono" font-size="10" fill="${C.carbon}">MARK / SYSTEM / VOICE</text></svg>`,
  `<svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid slice"><rect width="620" height="200" fill="#1b1b1b"/><g fill="none" stroke="${C.chalk}" stroke-width="2"><rect x="40" y="24" width="400" height="152"/><path d="M40 52H440"/></g><g fill="${C.acid}"><rect x="58" y="70" width="170" height="86"/></g><g fill="${C.chalk}"><rect x="244" y="70" width="180" height="14"/><rect x="244" y="94" width="130" height="14"/><rect x="244" y="118" width="160" height="14"/></g><path d="M470 150 l0 -70 l48 40 l-24 4 l16 30 l-14 6 l-16 -30 l-16 20Z" fill="${C.orange}" stroke="${C.carbon}" stroke-width="2"/></svg>`,
  `<svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid slice"><rect width="620" height="200" fill="${C.chalk}"/><g stroke="${C.carbon}" stroke-width="1" opacity=".25"><path d="M30 20V180M30 180H590M30 100H590"/></g><path d="M30 180 C230 180 230 20 590 20" fill="none" stroke="${C.carbon}" stroke-width="4"/><g fill="${C.orange}"><rect x="22" y="172" width="16" height="16"/><rect x="582" y="12" width="16" height="16"/></g><circle r="9" fill="${C.carbon}"><animateMotion dur="2.4s" repeatCount="indefinite" path="M30 180 C230 180 230 20 590 20"/></circle><text x="40" y="196" font-family="JetBrains Mono" font-size="10" fill="${C.carbon}">EASE: CUBIC-BEZIER(.77,0,.18,1)</text></svg>`,
  `<svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid slice"><rect width="620" height="200" fill="#0b0b0b"/><g style="transform-origin:310px 100px;animation:spin 12s linear infinite" fill="none" stroke="${C.silver}" stroke-width="1.5"><path d="M310 20 L380 60 L380 140 L310 180 L240 140 L240 60Z"/><path d="M310 20 L310 100 M380 60 L310 100 M240 60 L310 100 M310 180 L310 100 M380 140 L310 100 M240 140 L310 100"/></g><circle cx="310" cy="100" r="6" fill="${C.acid}"/><g stroke="${C.orange}" stroke-width="2"><path d="M80 100H200M420 100H540"/></g></svg>`,
  `<svg viewBox="0 0 620 200" preserveAspectRatio="xMidYMid slice"><rect width="620" height="200" fill="${C.acid}"/><text x="40" y="140" font-family="Anton" font-size="150" fill="${C.carbon}">&lt;/&gt;</text><g fill="${C.carbon}"><rect x="290" y="40" width="200" height="12"/><rect x="310" y="66" width="140" height="12"/><rect x="310" y="92" width="220" height="12"/><rect x="290" y="118" width="100" height="12"/><rect x="290" y="144" width="170" height="12" fill="${C.orange}"/></g></svg>`
];
const GLYPHS = [
  `<svg viewBox="0 0 200 200"><g fill="none" stroke="#101010" stroke-width="4"><circle cx="86" cy="86" r="52"/><path d="M124 124 L184 184"/><path d="M86 56V116M56 86H116" stroke="#FF5A1F"/></g></svg>`,
  `<svg viewBox="0 0 200 200"><g fill="none" stroke="#101010" stroke-width="4"><path d="M20 160 L80 40 L120 120 L150 70 L190 160Z"/><path d="M20 100 L190 100" stroke="#FF5A1F" stroke-dasharray="6 8"/></g></svg>`,
  `<svg viewBox="0 0 200 200"><g stroke="#101010" stroke-width="4"><rect x="20" y="130" width="70" height="50" fill="#101010"/><rect x="100" y="130" width="70" height="50" fill="#F1F0EA"/><rect x="60" y="80" width="70" height="50" fill="#FF5A1F"/><rect x="100" y="30" width="50" height="50" fill="#F1F0EA"/></g></svg>`,
  `<svg viewBox="0 0 200 200"><g fill="none" stroke="#101010" stroke-width="4"><rect x="30" y="100" width="140" height="80"/><path d="M100 20 V110 M66 76 L100 112 L134 76" stroke="#FF5A1F" stroke-width="6"/></g></svg>`
];

export function initPortfolio() {
  const cases = $$('.case');
  cases.forEach((c, i) => { c.querySelector('[data-art]').innerHTML = ART[i](0); });
  $$('.svc__art').forEach((el, i) => { el.innerHTML = SVC_ART[i]; });
  $$('.tl__glyph').forEach((el, i) => { el.innerHTML = GLYPHS[i]; });
  $('.studio__frag--a').innerHTML = artSonic(1).replace('class="art-in"', 'style="width:100%;height:100%"');
  $('.studio__frag--b').innerHTML = artMotion(1).replace('class="art-in"', 'style="width:100%;height:100%"');
  $('.studio__spin').innerHTML = `<svg viewBox="0 0 100 100"><g stroke="${C.carbon}" stroke-width="7"><path d="M50 4V96M4 50H96M17 17L83 83M83 17L17 83"/></g></svg>`;

  hoverEffects(cases);
  horizontalScroll();
  servicesToggle();
  initOverlay(cases);
}

function hoverEffects(cases) {
  cases.forEach((c) => {
    const num = c.querySelector('[data-num]'), art = c.querySelector('.case__art');
    const base = num.textContent;
    // numbering rolls: 01 -> 0X odometer swap
    num.innerHTML = `<span class="r">${base}</span>`;
    const roll = () => gsap.fromTo(num.firstChild, { yPercent: 0 }, { yPercent: -100, duration: .35, ease: 'power3.in', onComplete: () => { num.firstChild.textContent = 'OPEN'.slice(0, 2) === 'OP' ? '→' : base; gsap.fromTo(num.firstChild, { yPercent: 100 }, { yPercent: 0, duration: .45, ease: 'expo.out' }); } });
    const back = () => gsap.fromTo(num.firstChild, { yPercent: 0 }, { yPercent: -100, duration: .3, ease: 'power3.in', onComplete: () => { num.firstChild.textContent = base; gsap.fromTo(num.firstChild, { yPercent: 100 }, { yPercent: 0, duration: .4, ease: 'expo.out' }); } });
    let over = false;
    c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; over = true; if (!reduced) roll(); });
    c.addEventListener('pointerleave', () => { if (!over) return; over = false; if (!reduced) back(); art.style.transform = ''; });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || reduced) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      art.style.transform = `rotateY(${(x * 10).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg) scale(1.03)`;
    });
  });
}

function horizontalScroll() {
  if (reduced) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1101px)', () => {
    const pin = $('#workPin'), track = $('#workTrack');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + 40);
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.7, invalidateOnRefresh: true, anticipatePin: 1 } });
  });
}

function servicesToggle() {
  $$('.svc__row').forEach((row) => {
    const btn = row.querySelector('.svc__btn');
    btn.addEventListener('click', () => {
      if (desktopMQ.matches) return;
      const was = row.classList.contains('is-open');
      $$('.svc__row').forEach((r) => { r.classList.remove('is-open'); r.querySelector('.svc__btn').setAttribute('aria-expanded', 'false'); });
      if (!was) { row.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      setTimeout(() => ScrollTrigger.refresh(), 800);
    });
    const art = row.querySelector('.svc__art');
    const set = (v) => btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    row.addEventListener('pointerenter', () => desktopMQ.matches && set(true));
    row.addEventListener('pointerleave', () => desktopMQ.matches && set(false));
    btn.addEventListener('focus', () => desktopMQ.matches && row.classList.add('is-open'));
    btn.addEventListener('blur', () => desktopMQ.matches && row.classList.remove('is-open'));
  });
}

/* ---------- full-screen case study overlay ---------- */
function initOverlay(cases) {
  const ov = $('#overlay'), body = $('#ovBody'), curtain = $('.overlay__curtain'), close = $('#ovClose');
  let idx = 0, isOpen = false, opener = null;
  body.setAttribute('data-lenis-prevent', '');

  function fill(i) {
    const c = CASES[i], art = ART[i];
    $('#ovKicker').textContent = c.kicker; $('#ovTitle').textContent = c.title; $('#ovLead').textContent = c.lead; $('#ovDirection').textContent = c.direction;
    $('#ovIdx').textContent = String(i + 1).padStart(2, '0') + ' / 04';
    $('#ovDetails').innerHTML = c.details.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#ovSwatches').innerHTML = c.sw.map(([hex, n, fg]) => `<span style="background:${hex};color:${fg}">${n}<br>${hex}</span>`).join('');
    $('#ovAssets').innerHTML = `
      <div class="asset asset--wide">${art(0)}<span class="micro asset__cap">ASSET A / HERO COMPOSITION</span></div>
      <div class="asset-row">
        <div class="asset asset--half">${art(1)}<span class="micro asset__cap">ASSET B / DETAIL CROP</span></div>
        <div class="asset asset--half">${art(2)}<span class="micro asset__cap">ASSET C / ALTERNATE PALETTE</span></div>
      </div>
      <div class="asset asset--type" style="background:${c.specBg};color:${c.specInk};aspect-ratio:16/8"><div class="display" style="position:relative;inset:auto;width:auto;height:auto;font-size:min(22vw,300px)">${c.spec}</div><span class="micro asset__cap">TYPE SPECIMEN / ANTON + JETBRAINS MONO</span></div>`;
    body.scrollTop = 0;
  }
  function open(i, from) {
    idx = i; opener = from || document.activeElement; fill(i); isOpen = true;
    ov.hidden = false; ov.classList.add('is-open'); lockScroll(true);
    if (reduced) { gsap.set(curtain, { clipPath: 'inset(0% 0 0 0)' }); gsap.set(body, { opacity: 1 }); }
    else {
      gsap.fromTo(curtain, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: .85, ease: 'expo.inOut' });
      gsap.set(body, { opacity: 1 });
      gsap.from('.overlay__meta > *', { y: 40, opacity: 0, duration: .9, stagger: .06, ease: 'expo.out', delay: .55 });
      gsap.from('.asset', { clipPath: 'inset(0 0 100% 0)', y: 60, duration: 1.1, stagger: .12, ease: 'expo.out', delay: .6 });
      gsap.from('.overlay__close, .overlay__nav', { opacity: 0, duration: .5, delay: .7 });
    }
    setTimeout(() => close.focus(), 60);
  }
  function shut() {
    if (!isOpen) return; isOpen = false;
    const done = () => { ov.classList.remove('is-open'); ov.hidden = true; lockScroll(false); gsap.set(body, { opacity: 0 }); opener && opener.focus && opener.focus(); };
    if (reduced) return done();
    gsap.to(body, { opacity: 0, duration: .25 });
    gsap.to(curtain, { clipPath: 'inset(0% 0 100% 0)', duration: .7, ease: 'expo.inOut', onComplete: done });
  }
  function go(d) {
    idx = (idx + d + CASES.length) % CASES.length;
    if (reduced) { fill(idx); return; }
    gsap.to(body, { opacity: 0, duration: .2, onComplete: () => { fill(idx); gsap.to(body, { opacity: 1, duration: .4 }); gsap.from('.overlay__meta > *', { y: 24, opacity: 0, duration: .6, stagger: .05, ease: 'expo.out' }); gsap.from('.asset', { y: 40, opacity: 0, duration: .8, stagger: .1, ease: 'expo.out' }); } });
  }
  cases.forEach((c, i) => {
    c.addEventListener('click', () => open(i, c));
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i, c); } });
  });
  close.addEventListener('click', shut);
  $('#ovPrev').addEventListener('click', () => go(-1)); $('#ovNext').addEventListener('click', () => go(1));
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') shut();
    if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Tab') {
      const f = $$('button', ov).filter((b) => !b.hidden); const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  return { open, shut };
}
