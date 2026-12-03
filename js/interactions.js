import { reduced, coarse, state, $, $$, scrollToTarget } from './core.js';

/* custom cursor with contextual labels */
export function initCursor() {
  if (coarse || !window.matchMedia('(hover: hover)').matches) return;
  document.documentElement.classList.add('has-cursor');
  const cur = $('#cursor'), label = $('#cursorLabel');
  const x = gsap.quickSetter(cur, 'x', 'px'), y = gsap.quickSetter(cur, 'y', 'px');
  let tx = innerWidth / 2, ty = innerHeight / 2, cx = tx, cy = ty;
  window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
  gsap.ticker.add(() => { cx += (tx - cx) * 0.22; cy += (ty - cy) * 0.22; x(cx); y(cy); });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('[data-cursor]');
    if (t) { label.textContent = t.dataset.cursor; cur.classList.add('is-label'); } else cur.classList.remove('is-label');
  });
  document.addEventListener('pointerdown', () => cur.classList.add('is-down'));
  document.addEventListener('pointerup', () => cur.classList.remove('is-down'));
}

/* pointer state shared with the 3D scenes */
export function trackPointer() {
  window.addEventListener('pointermove', (e) => {
    const p = state.pointer; p.x = e.clientX; p.y = e.clientY; p.nx = (e.clientX / innerWidth) * 2 - 1;
    const hero = document.getElementById('hero').getBoundingClientRect();
    p.ny = -(((e.clientY - hero.top) / hero.height) * 2 - 1);
  }, { passive: true });
}

/* magnetic buttons */
export function initMagnetic() {
  if (coarse || reduced) return;
  $$('[data-magnetic]').forEach((el) => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); mx((e.clientX - (r.left + r.width / 2)) * 0.32); my((e.clientY - (r.top + r.height / 2)) * 0.32); });
    el.addEventListener('pointerleave', () => { mx(0); my(0); });
  });
}

/* footer wordmark: letters rise toward the pointer */
export function initFooter() {
  const word = $('#footWord'); 'PIXELFORGE'.split('').forEach((c) => { const s = document.createElement('span'); s.textContent = c; word.appendChild(s); });
  const letters = $$('span', word);
  $('#year').textContent = new Date().getFullYear();
  if (!coarse && !reduced) {
    const foot = $('#footer');
    foot.addEventListener('pointermove', (e) => {
      letters.forEach((l) => { const r = l.getBoundingClientRect(); const d = Math.abs(e.clientX - (r.left + r.width / 2)) / r.width; l.style.transform = `scaleY(${(1 + 0.32 * Math.exp(-d * d * 0.7)).toFixed(3)}) translateY(${(-6 * Math.exp(-d * d * 0.7)).toFixed(1)}px)`; });
    });
    foot.addEventListener('pointerleave', () => letters.forEach((l) => { l.style.transform = ''; }));
  }
  if (!reduced) gsap.from(letters, { yPercent: 100, duration: 1.2, stagger: 0.05, ease: 'expo.out', scrollTrigger: { trigger: word, start: 'top 95%', once: true } });
  $('#toTop').addEventListener('click', () => { if (state.lenis) state.lenis.scrollTo(0, { duration: 2 }); else window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); });
}

/* playground controls */
export function bindPlayground(api) {
  const chips = $$('[data-shape]');
  chips.forEach((c) => c.addEventListener('click', () => { chips.forEach((x) => x.classList.toggle('is-on', x === c)); api.setShape(Number(c.dataset.shape)); }));
  const names = ['METAL', 'WIRE', 'CHALK']; let i = 0;
  $('#playMode').addEventListener('click', (e) => { api.setMode(); i = (i + 1) % names.length; e.currentTarget.textContent = 'MODE: ' + names[i]; });
  $('#playAmt').addEventListener('input', (e) => api.setAmount(Number(e.target.value) / 100));
}

/* inquiry form: validation, feedback, honest "no backend" */
export function initForm() {
  const form = $('#inquiry'), done = $('#formDone'), wrap = $('#formWrap');
  const cta = $('#ctaStart');
  const f = { name: $('#fName'), email: $('#fEmail'), company: $('#fCompany'), budget: $('#fBudget'), msg: $('#fMsg') };
  const err = (key, msg, el) => { const holder = (el || f[key]).closest('.f'); const out = $('#e' + key[0].toUpperCase() + key.slice(1)); holder.classList.toggle('is-bad', !!msg); out.textContent = msg || ''; if (el || f[key]) (el || f[key]).setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const rules = {
    name: () => err('name', f.name.value.trim().length < 2 ? 'Tell us your name (2+ characters).' : ''),
    email: () => err('email', !f.email.value.trim() ? 'We need an email to reply to.' : !emailOk(f.email.value.trim()) ? 'That email looks off. Try name@company.com.' : ''),
    company: () => err('company', f.company.value.length > 80 ? 'Keep it under 80 characters.' : ''),
    type: () => { const ok = !!form.querySelector('input[name=type]:checked'); const out = $('#eType'); out.textContent = ok ? '' : 'Pick the closest project type.'; return ok; },
    budget: () => err('budget', !f.budget.value ? 'Choose a budget range.' : ''),
    msg: () => err('msg', f.msg.value.trim().length < 20 ? 'Give us at least 20 characters about the problem.' : '')
  };
  const count = $('#msgCount');
  f.msg.addEventListener('input', () => { const n = f.msg.value.trim().length; count.textContent = n < 20 ? n + ' / 20 MIN' : n + ' CHARS'; if (f.msg.closest('.is-bad')) rules.msg(); });
  Object.entries({ name: f.name, email: f.email, budget: f.budget }).forEach(([k, el]) => { el.addEventListener('blur', rules[k]); el.addEventListener('input', () => el.closest('.is-bad') && rules[k]()); });
  f.budget.addEventListener('change', rules.budget);
  f.msg.addEventListener('blur', rules.msg);
  $$('input[name=type]', form).forEach((r) => r.addEventListener('change', rules.type));

  cta.addEventListener('click', () => {
    if (done.hidden === false) return;
    const target = state.lenis ? () => state.lenis.scrollTo(wrap, { offset: -80, duration: 1.2, onComplete: () => f.name.focus({ preventScroll: true }) }) : () => { wrap.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => f.name.focus({ preventScroll: true }), 500); };
    target(); wrap.classList.add('is-hot'); setTimeout(() => wrap.classList.remove('is-hot'), 1800);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const results = Object.keys(rules).map((k) => [k, rules[k]()]);
    const bad = results.find(([, ok]) => !ok);
    if (bad) {
      const first = bad[0] === 'type' ? $('input[name=type]', form) : f[bad[0]];
      first.focus();
      if (!reduced) gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,.3)' });
      return;
    }
    const type = form.querySelector('input[name=type]:checked').value;
    const summary = `PIXELFORGE PROJECT BRIEF\nName: ${f.name.value.trim()}\nEmail: ${f.email.value.trim()}\nCompany: ${f.company.value.trim() || '-'}\nProject type: ${type}\nBudget: ${f.budget.value}\n\n${f.msg.value.trim()}`;
    $('#doneName').textContent = f.name.value.trim().split(/\s+/)[0].toUpperCase();
    $('#donePre').textContent = summary;
    $('#mailBrief').href = 'mailto:hello@pixelforge.example?subject=' + encodeURIComponent('Project brief: ' + type) + '&body=' + encodeURIComponent(summary);
    form.hidden = true; done.hidden = false; done.focus();
    if (!reduced) gsap.from(done.children, { y: 30, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'expo.out' });
  });
  $('#copyBrief').addEventListener('click', async (e) => {
    const b = e.currentTarget; const text = $('#donePre').textContent;
    try { await navigator.clipboard.writeText(text); b.textContent = 'COPIED ✓'; } catch (_) {
      const r = document.createRange(); r.selectNodeContents($('#donePre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'SELECTED, PRESS COPY';
    }
    setTimeout(() => { b.textContent = 'COPY BRIEF'; }, 2200);
  });
  $('#resetForm').addEventListener('click', () => { done.hidden = true; form.hidden = false; f.name.focus(); });
}
