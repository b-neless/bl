// Motion primitives: number tweens, floating deltas, confetti, banners,
// celebrations and haptics. Everything animates transform/opacity only and
// collapses to an instant change when motion is reduced.
import { app } from './app.js';

export function reduced(): boolean {
  return app.settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function haptic(pattern: number | number[]): void {
  if (reduced()) return;
  try { (navigator as Navigator & { vibrate?: (p: number | number[]) => boolean }).vibrate?.(pattern); } catch { /* not supported */ }
}

const tweens = new WeakMap<HTMLElement, number>();
/** Tween a number displayed in an element. */
export function countUp(el: HTMLElement, from: number, to: number, fmt: (n: number) => string, ms = 650): void {
  const prev = tweens.get(el);
  if (prev) cancelAnimationFrame(prev);
  if (reduced() || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(from + (to - from) * e));
    if (k < 1) tweens.set(el, requestAnimationFrame(step)); else tweens.delete(el);
  };
  tweens.set(el, requestAnimationFrame(step));
}

export function floatDelta(host: HTMLElement, text: string, up: boolean): void {
  if (reduced()) return;
  const d = document.createElement('span');
  d.className = `float-delta ${up ? 'up' : 'down'}`;
  d.textContent = text;
  host.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

const CONF = ['#FF6B4A', '#FFC53D', '#34D399', '#47BFFF', '#FF7EB6', '#A48BFA', '#FFFFFF'];
export function confetti(x: number, y: number, n = 34, spread = 1): void {
  if (reduced()) return;
  const layer = document.getElementById('fx-layer');
  if (!layer) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2 * spread;
    const v = 120 + Math.random() * 220;
    c.style.cssText = `left:${x}px;top:${y}px;background:${CONF[i % CONF.length]};--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v + 160 + Math.random() * 120}px;--rot:${(Math.random() - 0.5) * 900}deg;--dur:${900 + Math.random() * 700}ms;${i % 3 === 0 ? 'border-radius:50%;width:8px;height:8px;' : ''}`;
    frag.appendChild(c);
  }
  layer.appendChild(frag);
  setTimeout(() => { for (const el of [...layer.querySelectorAll('.confetti')].slice(0, n)) el.remove(); }, 1800);
}

export function confettiFrom(el: Element | null, n = 34): void {
  if (!el) return;
  const r = el.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 3, n);
}

export function banner(title: string, sub = ''): void {
  const b = document.createElement('div');
  b.className = 'milestone-banner';
  b.setAttribute('role', 'status');
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  b.appendChild(document.createTextNode(title));
  document.body.appendChild(b);
  setTimeout(() => b.remove(), reduced() ? 1400 : 2000);
}

/** A large, brief celebration for rare achievements. Never blocks input for long. */
export function celebrate(medal: string, kicker: string, title: string, desc: string, colour: string): void {
  const wrap = document.createElement('div');
  wrap.className = 'celebrate';
  wrap.style.setProperty('--rc', colour);
  wrap.innerHTML = `<div class="cel-card" role="status"><span class="medal">${medal}</span><small></small><b></b><p></p></div>`;
  wrap.querySelector('small')!.textContent = kicker;
  wrap.querySelector('b')!.textContent = title;
  wrap.querySelector('p')!.textContent = desc;
  const close = () => { if (!wrap.isConnected) return; wrap.classList.add('out'); setTimeout(() => wrap.remove(), 240); };
  wrap.querySelector('.cel-card')!.addEventListener('click', close);
  document.body.appendChild(wrap);
  const card = wrap.querySelector('.cel-card')!;
  requestAnimationFrame(() => confettiFrom(card, 60));
  setTimeout(close, 2800);
}

/** Brief press animation for elements activated from the keyboard. */
export function pressFx(el: Element | null): void {
  if (!el) return;
  el.classList.add('press');
  setTimeout(() => el.classList.remove('press'), 110);
  if (el.classList.contains('age-btn')) { el.classList.remove('burst'); void (el as HTMLElement).offsetWidth; el.classList.add('burst'); }
}
