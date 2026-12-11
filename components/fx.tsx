'use client';
import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';

/*
 * Physical feedback for the whole app, kept in one place so it can be reasoned about and switched off.
 * Everything here is decorative: aria-hidden, pointer-events none, and inert when the visitor asks for
 * reduced motion. No element's meaning depends on any of it.
 */

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * One document-level pointer listener drives three effects through CSS custom properties:
 *  - light: any .btn or [data-light] gets --mx/--my (pointer position inside it) for a moving sheen;
 *  - magnet: [data-magnetic] leans up to 6px toward the pointer (--tx/--ty, applied with `translate`);
 *  - tilt: [data-tilt] turns up to 5deg toward the pointer (--rx/--ry).
 * Mounted once in the root layout.
 */
export function PointerFX() {
  useEffect(() => {
    if (!canHover()) return;
    let raf = 0;
    let last: PointerEvent | null = null;
    let magnet: HTMLElement | null = null;
    let tilt: HTMLElement | null = null;
    const still = reduced();
    const release = (el: HTMLElement | null, a: string, b: string) => { if (el) { el.style.setProperty(a, '0px'); el.style.setProperty(b, '0px'); } };
    const releaseTilt = (el: HTMLElement | null) => { if (el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.removeAttribute('data-tilting'); } };
    const frame = () => {
      raf = 0;
      const e = last;
      if (!e || !(e.target instanceof Element)) return;
      const light = e.target.closest<HTMLElement>('.btn, [data-light]');
      if (light) {
        const r = light.getBoundingClientRect();
        light.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
        light.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
      }
      if (still) return;
      const m = e.target.closest<HTMLElement>('[data-magnetic]');
      if (magnet && magnet !== m) release(magnet, '--tx', '--ty');
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        m.style.setProperty('--tx', `${(dx * 10).toFixed(2)}px`);
        m.style.setProperty('--ty', `${(dy * 8).toFixed(2)}px`);
      }
      const tl = e.target.closest<HTMLElement>('[data-tilt]');
      if (tilt && tilt !== tl) releaseTilt(tilt);
      tilt = tl;
      if (tl) {
        const r = tl.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tl.setAttribute('data-tilting', '');
        tl.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
        tl.style.setProperty('--ry', `${(px * 6).toFixed(2)}deg`);
      }
    };
    const onMove = (e: PointerEvent) => { last = e; if (!raf) raf = requestAnimationFrame(frame); };
    const onLeave = () => { release(magnet, '--tx', '--ty'); releaseTilt(tilt); magnet = null; tilt = null; };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

type Tone = 'light' | 'dark';
const TONES: Record<Tone, { base: [number, number, number]; hot: [number, number, number]; alpha: number }> = {
  light: { base: [23, 33, 31], hot: [40, 103, 93], alpha: 0.11 },
  dark: { base: [255, 255, 255], hot: [143, 214, 196], alpha: 0.12 },
};

/**
 * A dot-matrix field, like the perforated paper bills used to be printed on. Dots near the pointer swell,
 * part and pick up the accent; a slow scanning band passes over them as if a reader were going line by line.
 * Pauses off-screen and in background tabs; with reduced motion it is drawn once and left still.
 */
export function DotField({ tone = 'light', gap = 22, className = '' }: { tone?: Tone; gap?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const T = TONES[tone];
    const still = reduced();
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    let px = -9999, py = -9999, pe = 0; // pointer in canvas space, and its eased presence 0..1
    let target = 0;
    const LEVELS = 6;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (still) draw(0);
    };

    const paths: Path2D[][] = [[], []];
    function draw(now: number) {
      ctx!.clearRect(0, 0, w, h);
      pe += (target - pe) * 0.08;
      const band = still ? -999 : ((now / 7000) % 1) * (h + 240) - 120;
      for (let k = 0; k < 2; k++) for (let l = 0; l < LEVELS; l++) paths[k][l] = new Path2D();
      const R = 150;
      const ox = (w % gap) / 2, oy = (h % gap) / 2;
      for (let y = oy; y < h; y += gap) {
        const sb = Math.max(0, 1 - Math.abs(y - band) / 70);
        for (let x = ox; x < w; x += gap) {
          const dx = x - px, dy = y - py;
          const d = Math.hypot(dx, dy);
          let f = d < R ? 1 - d / R : 0;
          f = f * f * (3 - 2 * f) * pe;
          const push = f * 9;
          const nx = d > 0.01 ? x + (dx / d) * push : x;
          const ny = d > 0.01 ? y + (dy / d) * push : y;
          const heat = Math.max(f, sb * 0.55);
          const rad = 0.9 + f * 1.5 + sb * 0.35;
          const hot = heat > 0.12 ? 1 : 0;
          const lvl = Math.min(LEVELS - 1, Math.floor(heat * LEVELS));
          const p = paths[hot][lvl];
          p.moveTo(nx + rad, ny);
          p.arc(nx, ny, rad, 0, Math.PI * 2);
        }
      }
      for (let k = 0; k < 2; k++) {
        const c = k ? T.hot : T.base;
        for (let l = 0; l < LEVELS; l++) {
          const a = k ? 0.25 + (l / (LEVELS - 1)) * 0.6 : T.alpha + (l / (LEVELS - 1)) * 0.12;
          ctx!.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
          ctx!.fill(paths[k][l]);
        }
      }
    }

    const loop = (now: number) => { draw(now); raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0; };
    const start = () => { if (!raf && !still) raf = requestAnimationFrame(loop); };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    if (still) return () => ro.disconnect();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(canvas);
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
      target = px >= -40 && py >= -40 && px <= r.width + 40 && py <= r.height + 40 ? 1 : 0;
    };
    const onVis = () => { if (!document.hidden) start(); };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    start();
    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [tone, gap]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${className}`} />;
}

/**
 * A money figure whose digits roll like a mechanical counter when the value changes. The real value is
 * in a visually hidden span; the rolling columns are aria-hidden. With reduced motion the columns jump.
 */
export function Odometer({ value, className = '' }: { value: string; className?: string }) {
  const chars = [...value];
  const digitsAfter = (i: number) => chars.slice(i + 1).filter((c) => /\d/.test(c)).length;
  return (
    <span className={`odometer ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((c, i) =>
          /\d/.test(c) ? (
            <span key={chars.length - i} className="odo-col" style={{ ['--d' as string]: c, ['--i' as string]: digitsAfter(i) }}>
              <span className="odo-reel">{'0123456789'.split('').map((n) => <span key={n}>{n}</span>)}</span>
            </span>
          ) : <span key={`s${chars.length - i}`}>{c}</span>,
        )}
      </span>
    </span>
  );
}

/* ---------- Flow particles: value visibly travelling from what you changed to what it changed. ---------- */

type P = { sx: number; sy: number; cx: number; cy: number; ex: number; ey: number; t0: number; dur: number; r: number };
let layer: HTMLCanvasElement | null = null;
let parts: P[] = [];
let running = 0;
let pending: { el: Element; at: number }[] = [];

function ensureLayer() {
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement('canvas');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'fx-layer';
  document.body.appendChild(layer);
  return layer;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function tick(now: number) {
  const c = layer!;
  const ctx = c.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== Math.round(innerWidth * dpr)) { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => now - p.t0 < p.dur);
  for (const p of parts) {
    const raw = (now - p.t0) / p.dur;
    if (raw < 0) continue;
    for (let s = 0; s < 5; s++) {
      const t = ease(Math.max(0, raw - s * 0.025));
      const u = 1 - t;
      const x = u * u * p.sx + 2 * u * t * p.cx + t * t * p.ex;
      const y = u * u * p.sy + 2 * u * t * p.cy + t * t * p.ey;
      const fade = Math.min(1, raw * 6) * Math.min(1, (1 - raw) * 4);
      ctx.fillStyle = `rgba(40,103,93,${(fade * (1 - s / 5) * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, p.r * (1 - s * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  pending = pending.filter(({ el, at }) => {
    if (now < at) return true;
    el.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    return false;
  });
  running = parts.length || pending.length ? requestAnimationFrame(tick) : 0;
  if (!running) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

/** Sends a short stream of particles from one element to another, then gives the target a small pulse. */
export function flow(from: Element | null | undefined, to: Element | null | undefined, count = 22) {
  if (!from || !to || typeof window === 'undefined' || reduced()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  ensureLayer();
  const now = performance.now();
  let last = 0;
  for (let i = 0; i < count; i++) {
    const sx = a.left + a.width * (0.3 + Math.random() * 0.4);
    const sy = a.top + a.height * (0.3 + Math.random() * 0.4);
    const ex = b.left + b.width * (0.2 + Math.random() * 0.6);
    const ey = b.top + b.height * (0.35 + Math.random() * 0.3);
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    const nx = -(ey - sy), ny = ex - sx;
    const len = Math.hypot(nx, ny) || 1;
    const bend = (Math.random() - 0.5) * Math.min(260, len * 0.5);
    const t0 = now + i * 14;
    const dur = 650 + Math.random() * 300;
    last = Math.max(last, t0 + dur);
    parts.push({ sx, sy, cx: mx + (nx / len) * bend, cy: my + (ny / len) * bend - 40, ex, ey, t0, dur, r: 1.6 + Math.random() * 1.6 });
  }
  pending.push({ el: to, at: last - 120 });
  if (!running) running = requestAnimationFrame(tick);
}

/**
 * Text that writes itself as it scrolls into view, the way the letter is drafted from the bill.
 * The whole text is always in the DOM (unwritten characters are transparent), so layout never shifts and
 * assistive technology reads all of it.
 */
export function ScrollWritten({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const [p, setP] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 92%', 'start 25%'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => setP(Math.min(1, v * 1.05)));
  const n = still ? text.length : Math.round(p * text.length);
  const done = n >= text.length;
  return (
    <p ref={ref} className={className}>
      {text.slice(0, n)}
      {!done && <span aria-hidden="true" className="caret" />}
      <span className="text-transparent">{text.slice(n)}</span>
    </p>
  );
}
