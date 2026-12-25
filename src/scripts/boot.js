/* The KCA terminal: plays once per visit, and any click, key or scroll skips it. */
import { gsap } from 'gsap';

export async function boot() {
  if (sessionStorage.getItem('kca-boot') || location.hash) return;
  sessionStorage.setItem('kca-boot', '1');

  const term = document.createElement('div');
  term.id = 'kca-terminal';
  term.setAttribute('aria-hidden', 'true');
  document.body.append(term);
  document.documentElement.style.overflow = 'hidden';

  const tl = gsap.timeline();
  const line = (text = '', cls = '') => {
    const el = document.createElement('div');
    el.className = 'kbt-line ' + cls;
    el.textContent = text || '\u00a0';
    term.append(el);
    return el;
  };
  const show = (el, at) => tl.from(el, { autoAlpha: 0, duration: 0.01 }, at);
  const type = (text, seconds) => {
    const el = line(text);
    const n = { k: 0 };
    el.style.visibility = 'hidden';
    tl.to(n, {
      k: text.length,
      duration: seconds,
      ease: 'none',
      onStart: () => (el.style.visibility = 'visible'),
      onUpdate: () =>
        (el.textContent =
          text.slice(0, Math.ceil(n.k)) + (n.k < text.length ? '█' : '')),
    });
  };

  tl.fromTo(
    term,
    { '--glow': 0 },
    { '--glow': 1, duration: 0.25, ease: 'rough({strength:2,points:8})' },
  );
  show(line('KCA // Krampus Compliance Authority', 'kbt-title'));
  show(line('TOPS Secure Terminal · Rev.3 · Build 2026.12.07', 'kbt-dim'));
  const rule = line('', 'kbt-rule');
  tl.from(rule, { scaleX: 0, duration: 0.25, ease: 'steps(12)' });
  type('> Init secure process...', 0.18);
  const load = line('> Loading operative files... [░░░░░░░░░░]   0%');
  load.style.visibility = 'hidden';
  const p = { k: 0 };
  tl.to(p, {
    k: 10,
    duration: 0.4,
    ease: 'steps(10)',
    onStart: () => (load.style.visibility = 'visible'),
    onUpdate: () => {
      const k = Math.round(p.k);
      load.textContent = `> Loading operative files... [${'█'.repeat(k)}${'░'.repeat(10 - k)}] ${String(k * 10).padStart(3)}%`;
    },
  });
  type('> Authorization: TOPS/ENFC/RESTRICTED', 0.22);
  type('> Decrypting Roster-77Λ...', 0.18);
  type('> Agents on record: 06', 0.16);
  show(line('Authentication Required', 'kbt-gap'));
  type('User:      █████████████████████████', 0.18);
  type('Clearance: █████████████████████████', 0.18);
  type('Verifying......', 0.4);

  const box = document.createElement('div');
  box.className = 'kbt-box';
  box.innerHTML =
    '<div class="kbt-box-head">▶ Access Granted</div>' +
    '<div class="kbt-box-sub">KCA Terminal Active · All Sessions Are Monitored</div>' +
    '<div class="kbt-box-sub">Document: Roster-77Λ · Classification: Restricted</div>';
  term.append(box);
  tl.from(box, {
    autoAlpha: 0,
    clipPath: 'inset(0 100% 0 0)',
    duration: 0.25,
    ease: 'steps(8)',
  });
  tl.to({}, { duration: 0.5 });

  const skip = () => tl.timeScale(1).progress(1);
  const ways = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  ways.forEach((w) => addEventListener(w, skip, { passive: true }));
  const leave = () => {
    tl.kill();
    done();
  };
  let done;
  const left = new Promise((r) => (done = r));
  document.addEventListener('astro:before-preparation', leave, { once: true });
  await Promise.race([tl.then(), left]);
  ways.forEach((w) => removeEventListener(w, skip));
  document.removeEventListener('astro:before-preparation', leave);
  document.documentElement.style.overflow = '';

  /* The tube switches off: squeezed to a bar, then to a point. The page starts behind it. */
  gsap
    .timeline({ onComplete: () => term.remove() })
    .to(term, {
      clipPath: 'inset(49.6% 0% 49.6% 0%)',
      duration: 0.26,
      ease: 'power3.in',
    })
    .to(term, {
      clipPath: 'inset(49.6% 50% 49.6% 50%)',
      duration: 0.16,
      ease: 'power2.out',
    });
}
