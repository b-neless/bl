// The life timeline — the main gameplay screen.
import type { JournalYear, Person, GameState } from '../../engine/types.js';
import { ageOf, fullName, relLabel } from '../../engine/core.js';
import { jobTitle } from '../../engine/career.js';
import { track } from '../../content/careers.js';
import { RENTALS } from '../../content/catalog.js';
import { h, svg, ti, art, btn, yr } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, go } from '../app.js';
import { avatarSvg } from '../avatar.js';
import { eventArt, homeArt, jobArt, schoolArt } from '../art.js';
import { classifyLine, CAT, STAGES, stageFor, type Stage } from '../classify.js';
import { lastScreen } from '../shell.js';

const RECENT = 14;
let seen = { id: '', n: 0 };
const yearCache = new Map<string, { sig: string; el: HTMLElement }>();

function yearEl(y: JournalYear, idx: number, fresh: boolean, pid: string): HTMLElement {
  const sig = `${y.lines.length}|${y.lines[y.lines.length - 1]?.t ?? ''}|${fresh}`;
  const key = `${pid}:${idx}`;
  const hit = yearCache.get(key);
  if (hit && hit.sig === sig && !fresh) return hit.el;
  const st = stageFor(y.age);
  let hasMs = false;
  const items = y.lines.map((l, k) => {
    const c = classifyLine(l.t, l.tone);
    if (c.ms) {
      hasMs = true;
      const col = c.ms.sad ? 'var(--slate-d)' : CAT[c.ms.cat].c;
      return h('div', { class: `ms ${c.ms.sad ? 'sad' : ''}`, style: `--c:${col};--i:${k}` }, art(eventArt(c.ms.art), 'round'),
        h('div', null, h('span', { class: 'ms-tag' }, svg(CAT[c.ms.cat].icon), c.ms.tag), h('div', { class: 'ms-t' }, l.t)));
    }
    const tone = l.tone ?? 'neutral';
    return h('div', { class: `ev ${tone}`, style: `--c:${CAT[c.cat].c};--i:${k}` }, ti(CAT[c.cat].icon, CAT[c.cat].c),
      h('div', { class: 'ev-t' }, l.t),
      tone === 'good' || tone === 'bad' ? h('span', { class: 'tone', 'aria-label': tone === 'good' ? 'good news' : 'bad news' }, svg(tone === 'good' ? I.up : I.down)) : null);
  });
  const quiet = !y.lines.length;
  const el = h('section', { class: `yr ${quiet ? 'quiet' : ''} ${fresh ? 'fresh' : ''} ${hasMs ? 'milestone-year' : ''}`, 'aria-label': `Age ${y.age}, ${yr(y.year)}` },
    h('div', { class: 'yr-mark' }, h('span', { class: 'yr-medal', style: `--s:${st.c}` }, String(y.age)), h('span', { class: 'yr-year' }, yr(y.year))),
    h('div', { class: 'yr-body' }, quiet ? 'A quiet year.' : items));
  yearCache.set(key, { sig, el });
  if (yearCache.size > 400) { const first = yearCache.keys().next().value; if (first) yearCache.delete(first); }
  return el;
}


function chapterHead(st: Stage, n: number, from: number, to: number): HTMLElement {
  return h('div', { class: 'chapter' }, h('span', { class: 'ch-ic', style: `--c:${st.c}` }, svg(st.icon)),
    h('div', null, h('small', null, `Chapter ${n}`), h('b', null, st.name)), h('span', { class: 'ch-range' }, from === to ? `Age ${from}` : `Ages ${from}–${to}`));
}

function collapsed(st: Stage, n: number, ys: { y: JournalYear; i: number }[], key: string): HTMLElement {
  const events = ys.reduce((a, x) => a + x.y.lines.length, 0);
  const ms = ys.flatMap((x) => x.y.lines.map((l) => classifyLine(l.t, l.tone).ms).filter((m) => !!m));
  return h('button', { class: 'earlier-btn', onclick: () => { app.query[key] = '1'; app.render(); } }, ti(st.icon, st.c),
    h('span', { class: 'eb-main' }, h('b', null, `Chapter ${n} · ${st.name}`), h('small', null, `Ages ${ys[0]!.y.age}–${ys[ys.length - 1]!.y.age} · ${events} moment${events === 1 ? '' : 's'}${ms.length ? ` · ${ms.length} milestone${ms.length > 1 ? 's' : ''}` : ''}`)),
    h('span', { class: 'ms-icons' }, ms.slice(0, 6).map((m) => ti(CAT[m!.cat].icon, m!.sad ? 'var(--slate-d)' : CAT[m!.cat].c))), svg(I.next));
}

export function homeKey(s: GameState, p: Person): string {
  if (p.home.kind === 'prison') return 'prison';
  if (p.home.kind === 'owned') return p.assets.find((a) => a.id === p.home.assetId)?.defId ?? 'detached';
  if (p.home.kind === 'rent') return RENTALS.find((r) => r.name === p.home.label)?.id ?? 'apt1';
  if (p.home.kind === 'parents') return `parents-${Math.max(0, Math.min(4, p.wealthClass))}`;
  void s;
  return 'room';
}

function snapshot(s: GameState, p: Person): HTMLElement {
  const age = ageOf(s, p);
  const people = Object.entries(p.rels).filter(([, r]) => ['spouse', 'partner', 'fiance', 'parent', 'child', 'bestfriend', 'sibling'].includes(r.kind)).map(([id, r]) => ({ o: s.people[id], r })).filter((x) => x.o && x.o.alive).slice(0, 8);
  const occ = p.job ? { a: jobArt(track(p.job.trackId).family), k: 'Work', t: `${jobTitle(p)}`, sub: p.job.employer, go: 'work' }
    : p.edu.current ? { a: schoolArt(p.edu.current.kind), k: 'School', t: p.edu.current.school, sub: 'Currently studying', go: 'work' }
    : null;
  return h('aside', { class: 'snapshot', 'aria-label': 'Life at a glance' },
    h('button', { class: 'snap-card gcard', onclick: () => go('assets') }, art(homeArt(homeKey(s, p))), h('div', { class: 'sc-body' }, h('small', null, 'Home'), h('b', null, p.home.label || 'No fixed home'), h('span', { class: 'muted small' }, p.city))),
    occ ? h('button', { class: 'snap-card gcard', onclick: () => go(occ.go) }, art(occ.a), h('div', { class: 'sc-body' }, h('small', null, occ.k), h('b', null, occ.t), h('span', { class: 'muted small' }, occ.sub))) : null,
    people.length ? h('div', { class: 'snap-card' }, h('div', { class: 'sc-body' }, h('small', null, 'Closest people')), h('div', { class: 'snap-people' }, people.map(({ o, r }) => h('button', { onclick: () => { app.profileId = o!.id; go('people'); }, title: fullName(o!) }, h('span', { html: avatarSvg(o!, ageOf(s, o!), { size: 52, mood: o!.rels[p.id]?.aff }) }), h('span', null, relLabel(p, o!, r.kind)))))) : null,
    age < 2 ? null : null);
}

export function journalScreen(): HTMLElement {
  const s = S();
  const p = P();
  const years = s.journal;
  const firstVisit = lastScreen() !== 'life';
  if (seen.id !== p.id + s.seed) { seen = { id: p.id + s.seed, n: years.length }; yearCache.clear(); }
  const fresh = years.length > seen.n;
  seen.n = years.length;
  const tl = h('div', { class: 'timeline', role: 'log', 'aria-live': 'polite', 'aria-label': 'Life story' });
  const cutoff = Math.max(0, years.length - RECENT);
  // group by life stage
  const groups: { st: Stage; ys: { y: JournalYear; i: number }[] }[] = [];
  years.forEach((y, i) => {
    const st = stageFor(y.age);
    const g = groups[groups.length - 1];
    if (g && g.st === st) g.ys.push({ y, i }); else groups.push({ st, ys: [{ y, i }] });
  });
  const pid = p.id + s.seed;
  groups.forEach((g) => {
    const n = STAGES.indexOf(g.st) + 1;
    const key = `ch:${pid}:${g.st.name}:${g.ys[0]!.i}`;
    const open = app.query[key] === '1';
    const visible = g.ys.filter((x) => x.i >= cutoff || open);
    if (!visible.length) { tl.appendChild(collapsed(g.st, n, g.ys, key)); return; }
    tl.appendChild(chapterHead(g.st, n, g.ys[0]!.y.age, g.ys[g.ys.length - 1]!.y.age));
    const hidden = g.ys.length - visible.length;
    if (hidden > 0) tl.appendChild(h('div', { class: 'earlier' }, h('button', { class: 'earlier-btn', onclick: () => { app.query[key] = '1'; app.render(); } }, ti(I.book, g.st.c), h('span', { class: 'eb-main' }, h('b', null, `Show ${hidden} earlier year${hidden > 1 ? 's' : ''}`), h('small', null, `Ages ${g.ys[0]!.y.age}–${g.ys[hidden - 1]!.y.age}`)), svg(I.down))));
    for (const { y, i } of visible) {
      const last = i === years.length - 1;
      if (!y.lines.length && !last && years.length > 1) { tl.appendChild(yearEl(y, i, false, pid)); continue; }
      tl.appendChild(yearEl(y, i, fresh && last, pid));
    }
  });
  if (!p.alive) tl.appendChild(h('div', { class: 'rip' }, art(eventArt('death'), 'round'), h('h2', null, `${p.first} ${p.last}`), h('p', { class: 'muted' }, `${yr(p.birthYear)} – ${yr(p.deathYear ?? s.year)} · ${p.deathCause ?? ''}`), btn('See how you are remembered', () => go('death'), { cls: 'primary', icon: svg(I.star) })));
  const tip = years.length <= 2 && p.alive ? h('div', { class: 'life-tip' }, ti(I.info, 'var(--sun-d)'), h('span', null, 'Press ', h('b', null, 'AGE UP'), ' (or Space) to live the next year. Between birthdays, explore Activities, People and Work.')) : null;
  const away = s.trip ? h('div', { class: 'ju-banner', style: 'margin-top:12px' }, h('b', null, `🧳 You’re away in ${s.trip.plan.city} — day ${Math.min(s.trip.day, s.trip.days)} of ${s.trip.days}.`), btn('Back to your trip', () => go('travel'), { cls: 'small primary' })) : null;
  const layout = h('div', { class: 'life-layout has-snap' }, h('div', null, tip, tl, away), snapshot(s, p));
  requestAnimationFrame(() => {
    const m = document.getElementById('main');
    if (m && (fresh || firstVisit)) { m.style.scrollBehavior = firstVisit ? 'auto' : ''; m.scrollTop = m.scrollHeight; m.style.scrollBehavior = ''; }
  });
  return layout;
}
