/* ═══════════════════════════════════════════════════════════════════
   THE STAGE CREW

   Two libraries, two jobs:
     · GSAP runs the show: entrances and everything tied to scroll.
     · Motion runs the hardware: springs on things a visitor touches,
       the rail marker and the channel faders.

   Everything is readable with none of it running. Reduced motion gets
   the finished picture straight away.
   ═══════════════════════════════════════════════════════════════════ */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { animate, hover, press } from 'motion';
import { peek } from './cyclorama.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const SOFT = { type: 'spring', stiffness: 260, damping: 26 };

let show = null; // every GSAP animation on this page
let undo = []; // Motion listeners to remove when leaving
let arrived = false; // true once we have moved between pages

/** Letters are cut from the floor up, like light through a stencil. */
const rise = (el) => {
  const { chars } = SplitText.create(el, { type: 'chars' });
  return gsap.from(chars, {
    scaleY: 0,
    transformOrigin: '50% 100%',
    duration: 1.1,
    ease: 'expo.out',
    stagger: { each: 0.045, from: 'start' },
  });
};

const seconds = (t) => t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
const clock = (s) =>
  [s / 3600, (s / 60) % 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':');

/** The timecode runs on from the cue before it. */
const runClock = (el) => {
  const o = { t: seconds(el.dataset.from) },
    end = seconds(el.dataset.time);
  return gsap.to(o, {
    t: end,
    duration: 1.3,
    ease: 'power3.inOut',
    onUpdate: () => {
      el.textContent = clock(Math.round(o.t));
    },
  });
};

/** Channel fader. A held cue is pushed up once and will not stay. */
const fade = (row) => {
  const bar = $('.fader', row);
  if (!bar) return;
  if (row.dataset.held === 'true')
    animate(
      bar,
      { scaleX: [0, 0.32, 0] },
      { duration: 2.6, times: [0, 0.35, 1], ease: 'easeInOut' },
    );
  else
    animate(
      bar,
      { scaleX: [0, 1] },
      { type: 'spring', stiffness: 60, damping: 13 },
    );
};

/** Akivili: the letters take some light, then lose it. */
const tryToLight = (el) =>
  gsap.fromTo(
    el,
    { '--fill': 0 },
    {
      '--fill': 0.42,
      duration: 1.3,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: 1,
      delay: 0.7,
    },
  );

const plotIn = (box) => {
  const rows = $$('.plot__row', box);
  return gsap.from(rows, {
    clipPath: 'inset(0 100% 0 0)',
    duration: 0.9,
    ease: 'power3.inOut',
    stagger: 0.09,
    onComplete: () => rows.forEach(fade),
    clearProps: 'clipPath',
  });
};

/* ── the stack ───────────────────────────────────────────────────── */

function stack() {
  const mast = $('.masthead');
  if (!mast) return;

  const open = gsap.timeline({ delay: 0.15 });
  open
    .add(rise($('.masthead__title')))
    .from(
      '.masthead__lede',
      {
        clipPath: 'inset(0 0 100% 0)',
        duration: 1.1,
        ease: 'power3.inOut',
        clearProps: 'clipPath',
      },
      0.45,
    )
    .from(
      '.masthead__top > *, .masthead__foot > *',
      { opacity: 0, duration: 0.8, stagger: 0.1 },
      0.7,
    );

  /* leaving blackout, the two words slide out of register */
  gsap
    .timeline({
      scrollTrigger: {
        trigger: mast,
        start: 'top top',
        end: 'bottom 25%',
        scrub: 0.6,
      },
    })
    .to(
      '.masthead__title > span:first-child',
      { xPercent: -14, ease: 'none' },
      0,
    )
    .to('.masthead__title > span:last-child', { xPercent: 22, ease: 'none' }, 0)
    .to('.masthead__title', { opacity: 0, ease: 'power2.in' }, 0);

  /* the verdict is read out one word at a time, by scrolling */
  const said = SplitText.create('.manifesto__text', { type: 'words' });
  gsap.fromTo(
    said.words,
    { opacity: 0.14 },
    {
      opacity: 1,
      ease: 'none',
      stagger: 0.12,
      scrollTrigger: {
        trigger: '.manifesto',
        start: 'top 70%',
        end: 'center 45%',
        scrub: 0.4,
      },
    },
  );

  $$('.cue').forEach((cue) => {
    const name = $('.cue__name', cue),
      tl = gsap.timeline({
        scrollTrigger: { trigger: cue, start: 'top 55%', once: true },
      });
    tl.add(runClock($('[data-time]', cue)), 0)
      .add(rise($('a', name)), 0.1)
      .from(
        $$('.cue__role, .cue__held-note', cue),
        {
          opacity: 0,
          x: -24,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.12,
        },
        0.5,
      )
      .from(
        $$('.cue__bio, .cue__quote', cue),
        { opacity: 0, y: 26, duration: 0.9, ease: 'power3.out', stagger: 0.14 },
        0.55,
      )
      .add(plotIn(cue), 0.6);
    if (cue.classList.contains('cue--held')) tl.add(tryToLight(name), 0.4);

    /* names travel a little slower than the page */
    gsap.fromTo(
      name,
      { yPercent: 10 },
      {
        yPercent: -10,
        ease: 'none',
        scrollTrigger: {
          trigger: cue,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      },
    );
  });

  gsap.from('.sheet tbody tr', {
    clipPath: 'inset(0 100% 0 0)',
    duration: 1,
    ease: 'power4.inOut',
    stagger: 0.12,
    clearProps: 'clipPath',
    scrollTrigger: { trigger: '.sheet', start: 'top 60%', once: true },
  });
}

/* ── one cue, and the page that is not there ─────────────────────── */

function dossier() {
  const page = $('.dossier');
  if (!page) return;
  const name = $('.dossier__name', page),
    lost = page.hasAttribute('data-lost'),
    tl = gsap.timeline({ delay: arrived ? 0.25 : 0.1 });

  if (lost) {
    /* letters that belong to no cue: they drop in, and the last one never sits straight */
    const { chars } = SplitText.create(name, { type: 'chars' });
    tl.from(chars, {
      yPercent: -140,
      rotation: () => gsap.utils.random(-28, 28),
      opacity: 0,
      duration: 1.1,
      ease: 'bounce.out',
      stagger: 0.05,
    }).to(
      chars.at(-1),
      {
        rotation: 13,
        transformOrigin: '0% 100%',
        duration: 1.6,
        ease: 'elastic.out(1, 0.35)',
      },
      '-=0.2',
    );
  } else if (!arrived) tl.add(rise(name)); // coming from the stack, the name itself flies across instead

  const time = $('[data-time]', page);
  if (time) tl.add(runClock(time), 0);
  tl.from(
    $$(
      '.dossier__grid .cue__bio, .cue__quote, .cue__role, .cue__held-note',
      page,
    ),
    { opacity: 0, y: 22, duration: 0.8, ease: 'power3.out', stagger: 0.1 },
    0.3,
  );
  if ($('.plot', page)) tl.add(plotIn(page), 0.4);
  if ($('.peers__link', page))
    tl.from(
      $$('.peers__link', page),
      { opacity: 0, x: 24, duration: 0.7, ease: 'power3.out', stagger: 0.07 },
      0.7,
    );
  if (name.classList.contains('dossier__name--held') && !lost)
    tl.add(tryToLight(name), 0.6);
}

/* ── things you touch ────────────────────────────────────────────── */

function hardware() {
  /* one marker for the whole rail, carried on a spring */
  const mark = $('.rail__mark'),
    links = $$('.rail__cue');
  if (mark) {
    let first = true;
    const go = () => {
      const on = links.find((l) => l.getAttribute('aria-current') === 'true');
      if (!on) return;
      const flat = getComputedStyle(mark.parentElement).flexDirection === 'row';
      const to = flat
        ? { x: on.offsetLeft, y: 0, width: on.offsetWidth, height: 2 }
        : { x: 0, y: on.offsetTop, width: 2, height: on.offsetHeight };
      animate(mark, to, calm || first ? { duration: 0 } : SOFT);
      first = false;
    };
    go();
    document.addEventListener('cue:change', go);
    addEventListener('resize', go);
    undo.push(() => {
      document.removeEventListener('cue:change', go);
      removeEventListener('resize', go);
    });
  }

  links.forEach((l) =>
    l.addEventListener('click', (e) => {
      const goal = document.getElementById(l.hash.slice(1));
      if (!goal || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.replaceState(history.state, '', l.hash);
      goal.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' });
    }),
  );

  /* resting on a name in the register runs that member's cue on the backdrop */
  let wait;
  $$('.sheet tbody tr').forEach((row) => {
    const on = () => {
      clearTimeout(wait);
      wait = setTimeout(() => peek(row.dataset.row), 160);
    };
    const off = () => {
      clearTimeout(wait);
      wait = setTimeout(() => peek(null), 160);
    };
    undo.push(
      hover(row, () => {
        on();
        return off;
      }),
    );
    row.addEventListener('focusin', on);
    row.addEventListener('focusout', off);
  });
  undo.push(() => {
    clearTimeout(wait);
    peek(null);
  });

  if (calm) return;
  const nudge = (sel, x) =>
    $$(sel).length &&
    undo.push(
      hover(sel, (el) => {
        animate(el, { x }, SOFT);
        return () => animate(el, { x: 0 }, SOFT);
      }),
    );
  nudge('.step--next .step__name', -14);
  nudge('.step--prev .step__name', 14);
  nudge('.peers__link', 12);
  nudge('.backlink', -6);
  if ($('.namelink'))
    undo.push(
      press('.namelink', (el) => {
        animate(el, { scale: 0.96 }, SOFT);
        return () => animate(el, { scale: 1 }, SOFT);
      }),
    );
}

/* ── curtain up, curtain down ────────────────────────────────────── */

function strike() {
  undo.forEach((f) => f?.());
  undo = [];
  show?.revert();
  show = null;
}

function build() {
  if (show) return;
  show = gsap.context(() => {
    if (!calm) {
      stack();
      dossier();
    }
  });
  hardware();
  document.documentElement.classList.add('ready');
}

/* Wait for the display face, or letters are measured in the wrong font. Never wait long. */
Promise.race([
  document.fonts.load('400 100px "Big Shoulders Stencil Display"'),
  new Promise((r) => setTimeout(r, 1200)),
])
  .catch(() => {})
  .then(() => {
    if (!arrived) build();
  });

document.addEventListener('astro:before-swap', strike);
/* ScrollTrigger measures from the top, so put the visitor back where the link or the back button sent them. */
let spot = 0;
document.addEventListener('astro:after-swap', () => {
  arrived = true;
  spot = scrollY;
  build();
});
document.addEventListener('astro:page-load', () => {
  ScrollTrigger.refresh();
  if (!arrived) return;
  const goal = location.hash && document.getElementById(location.hash.slice(1));
  if (goal) goal.scrollIntoView({ behavior: 'instant' });
  else scrollTo({ top: spot, behavior: 'instant' });
});
