/* ═══════════════════════════════════════════════════════════════════
   THE CYCLORAMA ENGINE

   One seamless backdrop lit by a cue stack. Two ways to drive it:

     · The stack (index): scroll is the cue timeline. Sections carry
       [data-cue] and the light interpolates between them.
     · A held cue (member page): the page carries [data-cue-hold] and
       the backdrop fades to that state and stays there.

   The canvas persists across navigation (transition:persist), so moving
   from the register into a member's dossier fades the sky from full day
   down to that member's own cue instead of cutting. Light has fade time;
   that is the form's own grammar.

   Cue states are named, deep-linkable and text-equivalent. Colour is
   never the only signal: every cue carries its name in the rail.
   ═══════════════════════════════════════════════════════════════════ */

import { gsap } from 'gsap';

const CUES = [
  {
    id: '00',
    name: 'Blackout',
    skyTop: '#030304',
    skyMid: '#050506',
    bloom: '#0a0a12',
    ground: '#020203',
    ink: '#e6e6f0',
    inkDim: '#a3a3b8',
    readout: '#8b9bff',
  },
  {
    id: '36',
    name: 'Held',
    skyTop: '#030308',
    skyMid: '#06060e',
    bloom: '#101028',
    ground: '#020204',
    ink: '#d8d8e8',
    inkDim: '#9c9cb4',
    readout: '#8b9bff',
  },
  {
    id: '76',
    name: 'First Light',
    skyTop: '#02030d',
    skyMid: '#061040',
    bloom: '#0a2bff',
    ground: '#03040e',
    ink: '#dfe4ff',
    inkDim: '#c3ccff',
    readout: '#b4c0ff',
  },
  {
    id: '81',
    name: 'Rose Gather',
    skyTop: '#0a0622',
    skyMid: '#3a1070',
    bloom: '#d24bff',
    ground: '#080618',
    ink: '#f4e6ff',
    inkDim: '#e6d0fb',
    readout: '#f3c4ff',
  },
  {
    id: '83',
    name: 'Dawn Wash',
    skyTop: '#2a1038',
    skyMid: '#a03a78',
    bloom: '#ff7bae',
    ground: '#1a0c20',
    ink: '#fff0f6',
    inkDim: '#ffdce9',
    readout: '#ffd7e6',
  },
  {
    id: 'day',
    name: 'Day',
    skyTop: '#ffffff',
    skyMid: '#ffffff',
    bloom: '#ffffff',
    ground: '#f1f1f4',
    ink: '#050506',
    inkDim: '#565662',
    readout: '#0a2bff',
  },
];

const HORIZON = 0.84;
/** Dimmer fade. A cue never snaps — it blends. */
const FADE = 0.085;

/* ── colour helpers ──────────────────────────────────────────────── */

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const mix = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k].map(Math.round);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (t) => t * t * (3 - 2 * t);

/* Pre-parse once; this runs every frame otherwise. */
const PLOT = CUES.map((c) => ({
  id: c.id,
  skyTop: hex(c.skyTop),
  skyMid: hex(c.skyMid),
  bloom: hex(c.bloom),
  ground: hex(c.ground),
  ink: hex(c.ink),
  inkDim: hex(c.inkDim),
  readout: hex(c.readout),
}));

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── engine state (survives navigation with the canvas) ──────────── */

let ctx = null;
let w = 0,
  h = 0,
  dpr = 1;
let grain = null;
let pointerX = 0.5,
  targetX = 0.5;
let cuePos = 0; // eased, what is on screen
let activeRail = -1;
let running = false;
let lastLook = '';
let peeked = null; // a cue being previewed from the register
const lamp = { flare: 0 }; // the horizon swells for a moment when a cue is called

/** Preview a cue by number; null hands the light back to the scroll. */
export function peek(no) {
  const i = PLOT.findIndex((c) => c.id === String(no));
  peeked = no == null || i < 0 ? null : i;
}

/* re-scanned on every page load */
let anchors = [];
let railLinks = [];
let heldIndex = null;

function buildGrain() {
  const size = 128;
  const g = document.createElement('canvas');
  g.width = g.height = size;
  const gx = g.getContext('2d');
  const img = gx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  gx.putImageData(img, 0, 0);
  grain = ctx.createPattern(g, 'repeat');
}

function resize() {
  const canvas = ctx && ctx.canvas;
  if (!canvas) return;
  dpr = 1; // soft light needs no extra pixels, and a full-screen canvas is the costliest thing here
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!grain) buildGrain();
}

/** Where the light wants to be, before the dimmer fade. */
function desiredCue() {
  if (peeked !== null) return peeked;
  if (heldIndex !== null) return heldIndex;
  if (!anchors.length) return 0;

  const y = window.scrollY + window.innerHeight * 0.5;
  const tops = anchors.map((el) => el.offsetTop);
  if (y <= tops[0]) return 0;
  for (let i = 0; i < tops.length - 1; i++) {
    if (y < tops[i + 1]) {
      const span = tops[i + 1] - tops[i] || 1;
      /* Hold each cue while its text is being read; change in the last stretch. */
      return i + clamp(((y - tops[i]) / span - 0.62) / 0.38, 0, 1);
    }
  }
  return tops.length - 1;
}

function paint() {
  const p = clamp(cuePos, 0, PLOT.length - 1);
  const i = Math.floor(p);
  const j = Math.min(i + 1, PLOT.length - 1);
  const t = ease(p - i);
  const a = PLOT[i];
  const b = PLOT[j];

  const skyTop = mix(a.skyTop, b.skyTop, t);
  const skyMid = mix(a.skyMid, b.skyMid, t);
  const bloom = mix(a.bloom, b.bloom, t);
  const ground = mix(a.ground, b.ground, t);
  /* Into day the text turns from light to dark. Do it quickly, so it is never grey on pink. */
  const day = clamp(p - (PLOT.length - 2), 0, 1);
  const k = b.id === 'day' ? clamp((t - 0.42) / 0.12, 0, 1) : t;
  const ink = mix(a.ink, b.ink, k);
  const inkDim = mix(a.inkDim, b.inkDim, k);
  const readout = mix(a.readout, b.readout, k);

  const hy = h * HORIZON;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, rgb(skyTop));
  sky.addColorStop(0.42, rgb(skyMid));
  sky.addColorStop(0.73, rgb(mix(skyMid, bloom, 0.16)));
  sky.addColorStop(0.81, rgb(mix(skyMid, bloom, 0.5)));
  sky.addColorStop(HORIZON - 0.006, rgb(bloom));
  sky.addColorStop(HORIZON, rgb(mix(bloom, [255, 255, 255], 0.16)));
  sky.addColorStop(HORIZON + 0.004, rgb(shade(bloom, 0.42 + day * 0.44)));
  sky.addColorStop(0.92, rgb(mix(ground, bloom, 0.12)));
  sky.addColorStop(1, rgb(ground));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  /* The lamp. Follows the pointer along the horizon — the only place the
     visitor's hand touches the light. */
  const r = Math.max(w, h) * 0.75;
  const glow = ctx.createRadialGradient(
    pointerX * w,
    hy,
    0,
    pointerX * w,
    hy,
    r,
  );
  glow.addColorStop(0, rgba(bloom, 0.2 + lamp.flare * 0.3));
  glow.addColorStop(0.45, rgba(bloom, 0.05 + lamp.flare * 0.08));
  glow.addColorStop(1, rgba(bloom, 0));
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  /* Two followspots, hung out of sight, crossing where the lamp stands.
     They are only as strong as the cue's own colour: none in blackout. */
  const beam = ctx.createLinearGradient(0, 0, 0, hy);
  beam.addColorStop(0, rgba(bloom, 0.13 + lamp.flare * 0.1));
  beam.addColorStop(1, rgba(bloom, 0));
  ctx.fillStyle = beam;
  for (const side of [0.12, 0.88]) {
    const foot = (pointerX + (0.5 - side) * 0.3) * w;
    ctx.beginPath();
    ctx.moveTo(side * w - 14, 0);
    ctx.lineTo(side * w + 14, 0);
    ctx.lineTo(foot + w * 0.11, hy);
    ctx.lineTo(foot - w * 0.11, hy);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  /* Grain: the cyclorama's matte, absorbent surface, and what keeps a
     gradient this wide from banding. */
  if (grain) {
    ctx.globalAlpha = 0.045;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  /* Changing these restyles every line of text, so only when a colour really moved. */
  const look = [ink, inkDim, readout].join();
  if (look !== lastLook) {
    lastLook = look;
    root.style.setProperty('--ink', rgb(ink));
    root.style.setProperty('--ink-dim', rgb(inkDim));
    root.style.setProperty('--readout', rgb(readout));
    root.style.setProperty('--floor', rgb(mix(a.ground, b.ground, k)));
    root.style.setProperty('--rule', rgba(ink, 0.16));
    root.style.setProperty('--rule-faint', rgba(ink, 0.08));
  }

  const near = Math.round(p);
  if (near !== activeRail) {
    activeRail = near;
    railLinks.forEach((el, k) =>
      el.setAttribute('aria-current', String(k === activeRail)),
    );
    document.dispatchEvent(new CustomEvent('cue:change'));
    if (!reduced && CUES[near].id !== '00' && CUES[near].id !== '36')
      gsap.fromTo(
        lamp,
        { flare: 0 },
        {
          flare: 1,
          duration: 0.5,
          ease: 'sine.out',
          yoyo: true,
          repeat: 1,
          overwrite: true,
        },
      );
  }
}

function frame() {
  const want = desiredCue();
  const dc = want - cuePos;
  let dirty = false;

  if (Math.abs(dc) > 0.0008) {
    cuePos += dc * (reduced ? 1 : FADE);
    dirty = true;
  } else if (cuePos !== want) {
    cuePos = want;
    dirty = true;
  }

  if (!reduced) {
    const dx = targetX - pointerX;
    if (Math.abs(dx) > 0.0004) {
      pointerX += dx * 0.06;
      dirty = true;
    }
  }

  if (dirty || lamp.flare > 0) paint();
}

/** Re-read the DOM. Called on first load and after every page swap. */
function scan() {
  const canvas = document.getElementById('cyc');
  if (!canvas) return;

  if (!ctx || ctx.canvas !== canvas) {
    ctx = canvas.getContext('2d', { alpha: false });
    grain = null;
    resize();
  }

  anchors = [...document.querySelectorAll('[data-cue]')];
  railLinks = [...document.querySelectorAll('.rail__cue')];
  activeRail = -1;

  const hold = document.querySelector('[data-cue-hold]');
  heldIndex = hold
    ? PLOT.findIndex((c) => c.id === hold.getAttribute('data-cue-hold'))
    : null;
  if (heldIndex === -1) heldIndex = null;

  paint();

  if (!running) {
    running = true;
    window.addEventListener(
      'resize',
      () => {
        resize();
        paint();
      },
      { passive: true },
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        targetX = e.clientX / window.innerWidth;
      },
      { passive: true },
    );
    gsap.ticker.add(frame);
  }
}

scan();
document.addEventListener('astro:after-swap', scan);
