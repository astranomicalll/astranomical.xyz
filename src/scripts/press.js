/*
 * KCA and Obol: the printing press.
 * GSAP prints things (entrances, scroll, the wipe between pages).
 * Motion springs whatever a visitor touches (rail, black bars, names, roster).
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { RoughEase } from 'gsap/EasePack';
import { animate, hover, press } from 'motion';
import { boot } from './boot.js';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, RoughEase);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const snap = { type: 'spring', stiffness: 420, damping: 32 };
const loose = { type: 'spring', stiffness: 260, damping: 17 };

let ctx; // everything GSAP made for this page
let undo = []; // everything else
let sheet = null; // the wipe between pages

/* ── The wipe between pages ─────────────────────────────── */

const cutOf = (path) => {
  const files = JSON.parse($('meta[name=press-files]')?.content || '{}');
  return (
    files[path] || [
      root.dataset.faction === 'obol' ? 'Obol' : 'KCA',
      getComputedStyle(root).getPropertyValue('--acid'),
    ]
  );
};

function cover(path) {
  sheet?.remove();
  const [name, colour] = cutOf(path);
  sheet = document.createElement('div');
  sheet.className = 'sheetwipe';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.style.setProperty('--accent', colour);
  sheet.innerHTML = '<i></i>'.repeat(7) + '<b></b>';
  const word = $('b', sheet);
  word.textContent = name;
  document.body.append(sheet);
  gsap.set(word, {
    fontSize: Math.min(
      innerWidth * 0.2,
      (innerWidth * 0.86) / (name.length * 0.46),
    ),
  });
  return gsap
    .timeline()
    .fromTo(
      $$('i', sheet),
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 0.3,
        ease: 'power3.inOut',
        stagger: { each: 0.025, from: 'random' },
      },
    )
    .fromTo(
      word,
      { clipPath: 'inset(-10% 100% -10% 0%)' },
      { clipPath: 'inset(-10% 0% -10% 0%)', duration: 0.22, ease: 'steps(9)' },
      0.2,
    )
    .then();
}

/* The printed name flies to where the page keeps it, while the bars pull away. */
function uncover() {
  const old = sheet;
  sheet = null;
  const word = $('b', old),
    title = $('.dossier__name');
  const tl = gsap.timeline({
    onComplete: () => {
      old.remove();
      title && gsap.set(title, { clearProps: 'visibility' });
    },
  });
  tl.to(
    $$('i', old),
    {
      scaleX: 0,
      transformOrigin: 'right',
      duration: 0.42,
      ease: 'power3.inOut',
      stagger: { each: 0.03, from: 'random' },
    },
    0.1,
  );
  const size = title && parseFloat(getComputedStyle(title).fontSize);
  if (title && title.offsetHeight < size * 1.3 && !$('.redact', title)) {
    const a = word.getBoundingClientRect(),
      b = title.getBoundingClientRect();
    gsap.set(title, { visibility: 'hidden' });
    tl.to(
      word,
      {
        x: b.left - a.left,
        y: b.top - a.top,
        scale: size / parseFloat(getComputedStyle(word).fontSize),
        color: getComputedStyle(title).color,
        transformOrigin: '0 0',
        duration: 0.5,
        ease: 'power3.inOut',
      },
      0.1,
    );
  } else
    tl.to(
      word,
      { clipPath: 'inset(-10% 0% -10% 100%)', duration: 0.2, ease: 'steps(9)' },
      0.05,
    );
}

document.addEventListener('astro:before-preparation', (e) => {
  if (calm || !e.to.pathname.startsWith(`/archive/${root.dataset.faction}/`))
    return;
  const load = e.loader;
  e.loader = async () => {
    await Promise.all([load(), cover(e.to.pathname)]);
  };
});

/* "When its top is this far down the window", or just before the page ends if it can never get there. */
const reach = (part) => (self) =>
  Math.min(self.trigger.getBoundingClientRect().top + scrollY - innerHeight * part, ScrollTrigger.maxScroll(window) - 40);

/* ── Black bars ─────────────────────────────────────────── */

/* Bars lift as you reach them. The Director's stay down. Touching any bar flips it. */
function bars() {
  $$('.redact').forEach((el) => {
    const shut = /REDACTED/.test(el.textContent) ? 1 : 0;
    gsap.set(el, { '--cover': 1 });
    if (!shut)
      gsap.to(el, {
        '--cover': 0,
        duration: 0.45,
        ease: 'steps(9)',
        delay: 0.25,
        scrollTrigger: { trigger: el, start: reach(0.72), once: true },
      });
    const flip = (to) => {
      gsap.killTweensOf(el);
      const from = parseFloat(el.style.getPropertyValue('--cover')) || 0;
      el._bar?.stop();
      el._bar = animate(from, to, {
        ...snap,
        onUpdate: (v) => el.style.setProperty('--cover', v.toFixed(3)),
      });
    };
    undo.push(
      hover(el, () => {
        flip(1 - shut);
        return () => flip(shut);
      }),
    );
    /* fingers have no hover: tap to flip, tap again to put it back */
    let on = false;
    const tap = (e) => {
      if (e.pointerType !== 'mouse') {
        on = !on;
        flip(on ? 1 - shut : shut);
      }
    };
    el.addEventListener('click', tap);
  });
}

/* ── Printing a section ─────────────────────────────────── */

const wipe = { clipPath: 'inset(-12% 100% -12% -2%)' };
const wiped = { clipPath: 'inset(-12% -100% -12% -2%)' };

function stats(tl, plot, at) {
  if (!plot) return;
  tl.from(
    $$('.plot__row', plot),
    { opacity: 0, x: -14, duration: 0.3, ease: 'power2.out', stagger: 0.05 },
    at,
  );
  $$('.plot__txt, .plot__val', plot)
    .filter((el) => !el.children.length)
    .forEach((el, i) => {
      tl.to(
        el,
        {
          duration: 0.6,
          scrambleText: {
            text: el.textContent,
            chars: 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#/%',
            speed: 0.6,
          },
        },
        at + i * 0.05,
      );
    });
  tl.from(
    $$('.meter i', plot),
    {
      scaleY: 0,
      transformOrigin: 'bottom',
      duration: 0.18,
      ease: 'steps(3)',
      stagger: 0.025,
    },
    at + 0.15,
  );
}

function figure(tl, fig, at) {
  if (!fig) return;
  const art = $('.agent__art', fig),
    target = $('.agent__target', fig);
  tl.from(
    $('.agent__slab', fig),
    { scaleY: 0, transformOrigin: 'bottom', duration: 0.7, ease: 'expo.out' },
    at,
  )
    .from($('.agent__halftone', fig), { opacity: 0, duration: 0.5 }, at)
    .from(
      $$('circle, line', target),
      {
        scale: 0,
        transformOrigin: 'center',
        duration: 0.7,
        ease: 'expo.out',
        stagger: 0.04,
      },
      at + 0.1,
    );
  if (!art) return;
  tl.from(
    art,
    { yPercent: 16, opacity: 0, duration: 0.8, ease: 'expo.out' },
    at + 0.12,
  );
  /* a misprint, now and then, only while it is on screen */
  const slip = gsap
    .timeline({ repeat: -1, repeatDelay: 6, delay: 3, paused: true })
    .set(art, { x: 6 })
    .set(art, { x: -5 }, 0.08)
    .set(art, { x: 0 }, 0.16);
  ScrollTrigger.create({
    trigger: fig,
    onToggle: (s) => slip.paused(!s.isActive),
  });
}

function agent(el) {
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: () => el.setAttribute('data-print', ''),
    },
  });
  const no = $('.agent__index-num', el),
    n = no.textContent;
  tl.from(
    $('.agent__chrome', el),
    { ...wipe, duration: 0.35, ease: 'steps(12)' },
    0.1,
  )
    .from(
      $$('.desig-badge, .agent__codes', el),
      { opacity: 0, y: 12, duration: 0.35, ease: 'power2.out', stagger: 0.08 },
      0.2,
    )
    .fromTo(
      $('.agent__name', el),
      wipe,
      { ...wiped, duration: 0.45, ease: 'steps(10)', clearProps: 'clipPath' },
      0.15,
    )
    .from(
      no,
      { scale: 1.5, opacity: 0, duration: 0.3, ease: 'power4.in' },
      0.25,
    )
    .to(
      no,
      {
        duration: 0.35,
        scrambleText: { text: n, chars: '0123456789', speed: 1 },
      },
      0.25,
    )
    .from(
      $$('.agent__role, .agent__held-note', el),
      { opacity: 0, duration: 0.3, stagger: 0.1 },
      0.45,
    );
  figure(tl, $('.agent__figure', el), 0.3);
  /* the giant name is pulled through the press as you scroll past */
  gsap.fromTo(
    $('.agent__name', el),
    { x: () => innerWidth * 0.07 },
    {
      x: () => innerWidth * -0.035,
      ease: 'none',
      scrollTrigger: {
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.4,
        invalidateOnRefresh: true,
      },
    },
  );
  gsap.to($('.agent__target', el), {
    rotation: 120,
    ease: 'none',
    scrollTrigger: {
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      scrub: 0.6,
    },
  });

  const words = gsap.timeline({
    scrollTrigger: {
      trigger: $('.agent__grid', el),
      start: 'top 84%',
      once: true,
    },
  });
  words.from(
    $$('.agent__bio', el),
    { opacity: 0, y: 18, duration: 0.5, ease: 'power3.out', stagger: 0.12 },
    0,
  );
  stats(words, $('.plot', el), 0.1);
  quote($('.agent__quote', el));
}

function quote(el, delay = 0) {
  if (!el) return;
  SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    autoSplit: true,
    onSplit: (s) =>
      gsap.from(s.lines, {
        yPercent: 105,
        duration: 0.6,
        ease: 'expo.out',
        stagger: 0.09,
        delay,
        scrollTrigger: { trigger: el, start: reach(0.88), once: true },
      }),
  });
}

function masthead(el) {
  gsap
    .timeline()
    .from($$('.kca-masthead__classbar > *', el), {
      opacity: 0,
      duration: 0.05,
      stagger: 0.05,
    })
    .from(
      $('.kca-masthead__band', el),
      { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.4, ease: 'steps(12)' },
      0,
    )
    .from(
      $('.kca-masthead__title', el),
      { ...wipe, duration: 0.5, ease: 'steps(14)' },
      0.25,
    )
    .from(
      $$('.kca-masthead__barcode rect:not(:first-child)', el),
      {
        scaleY: 0,
        transformOrigin: 'bottom',
        duration: 0.3,
        ease: 'power3.out',
        stagger: { amount: 0.4, from: 'random' },
      },
      0.35,
    )
    .from($('.kca-masthead__abbrev', el), { opacity: 0, duration: 0.1 }, 0.7)
    .from(
      $('.check-rule', el),
      {
        scaleX: 0,
        transformOrigin: 'left',
        duration: 0.5,
        ease: 'power3.inOut',
      },
      0.3,
    )
    .from(
      $$('.kca-masthead__meta-item', el),
      { opacity: 0, y: 16, duration: 0.4, ease: 'power3.out', stagger: 0.06 },
      0.5,
    );
  /* the hazard tape runs with the scroll */
  gsap.to($$('.check-rule'), {
    backgroundPositionX: 282,
    ease: 'none',
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      scrub: 0.3,
    },
  });
}

function roster(el) {
  gsap
    .timeline({ scrollTrigger: { trigger: el, start: 'top 70%', once: true } })
    .from($('.agent__chrome', el), {
      ...wipe,
      duration: 0.35,
      ease: 'steps(12)',
    })
    .from(
      $('.case-sheet__title', el),
      { ...wipe, duration: 0.4, ease: 'steps(10)' },
      0.1,
    )
    .from(
      $$('tr', el),
      { opacity: 0, x: -24, duration: 0.35, ease: 'power3.out', stagger: 0.06 },
      0.25,
    )
    .from(
      $$('.sheet__status', el),
      {
        scale: 1.8,
        opacity: 0,
        duration: 0.2,
        ease: 'power4.in',
        stagger: 0.06,
      },
      0.5,
    );
}

function dossier(el, delay) {
  const tl = gsap.timeline({ delay });
  if (!delay)
    tl.from(
      $('.dossier__name', el),
      { ...wipe, duration: 0.45, ease: 'steps(10)', clearProps: 'clipPath' },
      0.1,
    );
  tl.from(
    $$('.dossier__back > *', el),
    { opacity: 0, duration: 0.3, stagger: 0.08 },
    0,
  )
    .from(
      $('.desig-badge', el),
      { opacity: 0, x: -16, duration: 0.35, ease: 'power3.out' },
      0.1,
    )
    .from(
      $$('.agent__role, .agent__held-note', el),
      { opacity: 0, duration: 0.3, stagger: 0.08 },
      0.3,
    )
    .from(
      $$('.agent__bio', el),
      { opacity: 0, y: 18, duration: 0.5, ease: 'power3.out', stagger: 0.12 },
      0.35,
    );
  figure(tl, $('.agent__figure', el), 0.1);
  gsap.to($('.agent__target', el), {
    rotation: 90,
    ease: 'none',
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
    },
  });
  const list = gsap.timeline({
    delay,
    scrollTrigger: { trigger: $('.plot', el), start: reach(0.92), once: true },
  });
  stats(list, $('.plot', el), 0.3);
  quote($('.agent__quote', el), delay + 0.3);
}

/* ── Things you touch ───────────────────────────────────── */

function rail() {
  const nav = $('.rail');
  if (!nav) return;
  const cues = $$('.rail__cue', nav),
    marks = cues.map((c) => document.getElementById(c.hash.slice(1)));
  const mark = $('.rail__mark', nav),
    bar = $('.rail__progress', nav);
  let now = -1;
  const place = (jump) => {
    const c = cues[now],
      to = {
        x: c.offsetLeft,
        y: c.offsetTop,
        width: c.offsetWidth,
        height: c.offsetHeight,
      };
    animate(mark, to, jump || calm ? { duration: 0 } : snap);
  };
  const read = () => {
    const line = innerHeight * 0.5;
    let k = 0;
    marks.forEach((m, i) => {
      if (m && m.getBoundingClientRect().top <= line) k = i;
    });
    if (scrollY + innerHeight >= root.scrollHeight - 4) k = cues.length - 1;
    if (k !== now) {
      const first = now < 0;
      now = k;
      cues.forEach((c, i) => c.setAttribute('aria-current', String(i === k)));
      place(first);
      /* phones: keep the current record in view along the bottom */
      nav.scrollTo({
        left: cues[k].offsetLeft - (nav.clientWidth - cues[k].offsetWidth) / 2,
        behavior: first || calm ? 'instant' : 'smooth',
      });
    }
    const p = scrollY / Math.max(1, root.scrollHeight - innerHeight);
    bar.style.transform = innerWidth <= 680 ? `scaleX(${p})` : `scaleY(${p})`;
  };
  let due = false;
  const ask = () => {
    if (!due) {
      due = true;
      requestAnimationFrame(() => {
        due = false;
        if (nav.isConnected) read();
      });
    }
  };
  const size = () => {
    place(true);
    ask();
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', size);
  undo.push(() => {
    removeEventListener('scroll', ask);
    removeEventListener('resize', size);
  });
  cues.forEach((c, i) =>
    c.addEventListener('click', (e) => {
      if (!marks[i] || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.replaceState(history.state, '', c.hash);
      marks[i].scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });
    }),
  );
  root.classList.add('railed');
  read();
}

function touch() {
  /* a name: the portrait steps forward */
  undo.push(
    hover('.namelink', (el) => {
      const art = $('.agent__art', el.closest('.agent')),
        slab = $('.agent__slab', el.closest('.agent'));
      animate(el, { x: 18 }, loose);
      art && animate(art, { scale: 1.07 }, loose);
      animate(slab, { scaleY: 1.22 }, loose);
      return () => {
        animate(el, { x: 0 }, loose);
        art && animate(art, { scale: 1 }, loose);
        animate(slab, { scaleY: 1 }, loose);
      };
    }),
  );
  undo.push(
    press('.namelink, .step, .backlink, .rail__cue', (el) => {
      animate(el, { scale: 0.96 }, snap);
      return () => animate(el, { scale: 1 }, loose);
    }),
  );
  undo.push(
    hover('.step', (el) => {
      const by = el.classList.contains('step--next') ? 12 : -12;
      animate($('.step__name', el), { x: by }, loose);
      return () => animate($('.step__name', el), { x: 0 }, loose);
    }),
  );

  /* the roster: a file card follows the pointer */
  const table = $('.case-sheet__table');
  if (!table || !matchMedia('(hover: hover) and (min-width: 900px)').matches)
    return;
  const card = document.createElement('div');
  card.className = 'filecard';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML = '<i></i><img alt="" />';
  document.body.append(card);
  undo.push(() => card.remove());
  let seen = false;
  table.addEventListener('pointermove', (e) => {
    const to = {
      x: Math.min(innerWidth - 230, e.clientX + 28),
      y: Math.max(12, Math.min(innerHeight - 272, e.clientY - 284)),
    };
    animate(
      card,
      to,
      seen ? { type: 'spring', stiffness: 300, damping: 28 } : { duration: 0 },
    );
    seen = true;
  });
  undo.push(
    hover($$('tbody tr', table), (row) => {
      const a = $$('.agent')[row.sectionRowIndex],
        art = $('.agent__art', a),
        img = $('img', card);
      card.style.setProperty('--accent', a.style.getPropertyValue('--accent'));
      card.classList.toggle('filecard--held', !art);
      if (art) img.src = art.getAttribute('src');
      animate(
        card,
        { opacity: 1, scale: 1 },
        { ...loose, opacity: { duration: 0.1 } },
      );
      animate($('i', card), { scaleY: [0, 1] }, loose);
      animate(img, { y: [50, 0] }, loose);
      return () =>
        animate(card, { opacity: 0, scale: 0.85 }, { duration: 0.15 });
    }),
  );
}

/* ── Running order ──────────────────────────────────────── */

function clear() {
  ctx?.revert();
  ctx = null;
  undo.forEach((f) => f());
  undo = [];
}

async function build() {
  const from = sheet;
  const head = $('.kca-masthead'),
    file = $('.dossier');
  if (!calm) {
    if (from) uncover();
    else if (head)
      await Promise.all([
        root.dataset.faction === 'kca' && boot(),
        document.fonts.ready,
      ]);
    if (!(head || file).isConnected) return; // left during the intro
    ctx = gsap.context(() => {
      if (head) {
        masthead(head);
        $$('.agent').forEach(agent);
        roster($('.case-sheet'));
      } else dossier(file, from ? 0.3 : 0);
      bars();
      touch();
    });
  }
  rail();
  root.classList.add('js', 'ready');
}

document.addEventListener('astro:before-swap', clear);
document.addEventListener('astro:after-swap', () => {
  root.classList.add('js', 'ready');
  if (sheet) document.body.append(sheet);
});
document.addEventListener('astro:page-load', build);
