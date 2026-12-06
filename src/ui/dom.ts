// Tiny DOM helpers — no framework, no runtime dependencies.
type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, unknown> & { class?: string; style?: string; onclick?: (e: MouseEvent) => void };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs | null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'class') el.className = String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else if (k === 'html') el.innerHTML = String(v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, kids);
  return el;
}

export function append(el: Node, kids: Child[]): void {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(el, k);
    else if (k instanceof Node) el.appendChild(k);
    else el.appendChild(document.createTextNode(String(k)));
  }
}

export function svg(markup: string, cls = 'icon'): HTMLElement {
  const span = document.createElement('span');
  span.className = cls;
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = markup;
  return span;
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function bar(value: number, opts: { label?: string; tone?: string; max?: number } = {}): HTMLElement {
  const max = opts.max ?? 100;
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const tone = opts.tone ?? (pct >= 66 ? 'good' : pct >= 33 ? 'mid' : 'low');
  return h('div', { class: `bar ${tone}`, role: 'progressbar', 'aria-valuenow': Math.round(value), 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-label': opts.label ?? '' },
    h('div', { class: 'bar-fill', style: `width:${pct}%` }));
}

export function btn(label: Child, onclick: () => void, opts: { cls?: string; disabled?: string | boolean; title?: string; icon?: HTMLElement; kbd?: string } = {}): HTMLButtonElement {
  const reason = typeof opts.disabled === 'string' ? opts.disabled : undefined;
  const b = h('button', {
    class: `btn ${opts.cls ?? ''} ${opts.disabled ? 'locked' : ''}`, type: 'button',
    title: reason ?? opts.title, 'aria-disabled': opts.disabled ? 'true' : undefined,
  }, opts.icon ?? null, h('span', { class: 'btn-label' }, label), opts.kbd ? h('kbd', null, opts.kbd) : null, reason ? h('span', { class: 'lock-reason' }, reason) : null);
  b.addEventListener('click', (e) => { e.stopPropagation(); if (opts.disabled) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } onclick(); });
  return b;
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function debounce<T extends (...a: never[]) => void>(fn: T, ms: number): T {
  let t: ReturnType<typeof setTimeout> | undefined;
  return ((...a: never[]) => { if (t) clearTimeout(t); t = setTimeout(() => fn(...a), ms); }) as T;
}

export function plural(n: number, w: string): string {
  return `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
}
