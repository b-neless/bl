// Tenochtitlan screens: the year’s choices and the people you know.
// Rules live in src/engine/aztec/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { AS, azActions, azAct, azYear, azView, newAztecGame, yearLabel, type AzAction } from '../../engine/aztec/life.js';
import { AZ_CLASS_NAME, type AzClass } from '../../content/aztec.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'War, temples and trade': [I.sun, '#0F766E'],
  War: [I.shield, '#B23A2E'], 'The city': [I.leaf, '#15803D'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: AzAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = azAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'YAOYOTL') { playShift('yaoyotl'); return; }
  if (r === 'OLLAMA') { playShift('ollama'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'ollama' ? 'ollama' : 'yaoyotl'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|fell|preferred|bandits/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function azAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = azYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🌽',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: AzAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'a_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function azScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = azView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel az-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, v.spanish ? '⛪' : '🦅'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.city}`), h('div', { class: 'muted small' }, `${v.spanish ? 'Under' : 'The reign of'} ${v.ruler} · ${v.cls.split(' — ')[0]}`))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `📍 ${v.calpulli}`),
        v.land ? h('span', { class: 'chip' }, `🌽 ${v.land} chinampa${v.land === 1 ? '' : 's'}`) : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `👑 ${v.career}`) : null,
        v.captives ? h('span', { class: 'chip' }, `🪢 ${v.captives} captive${v.captives === 1 ? '' : 's'}`) : null,
        v.baptised ? h('span', { class: 'chip' }, '✝️ baptised') : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.famine ? h('span', { class: 'chip bad' }, '🥀 a hungry year') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.games ? `${v.games} ball game${v.games === 1 ? '' : 's'} won` : '', v.songs ? `songs ${v.songs}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(azActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the harvest from the chinampas, the household fed, the tribute paid, and the news from the palace.'),
      btn(`End ${yearLabel(s.year)}`, () => azAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function azPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void AS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Household')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'An elder who looks out for you')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The dead')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function azNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'farmer' as AzClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Tenochtitlan, 1500: the Mexica capital on its island in the lake, joined to the shore by causeways, crossed by canals, ringed with floating gardens. The great market at Tlatelolco, the twin temple of Huitzilopochtli and Tlaloc, and an empire that stretches to both oceans. In nineteen years, strangers will come from the sea.'),
    h('p', { class: 'muted small' }, 'A year at a time: farm the chinampas, fish the lake, work feathers or gold, trade as a pochteca; go to war and take captives — a warrior rose by captives, not by birth; play the ball game; serve in the temples. Women wove, sold in the market, healed and served as priestesses, but did not go to war. Nahua names had no family name; you are known by your calpulli.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['farmer', 'fisher', 'artisan', 'merchant', 'noble'] as AzClass[]).map((c) => [c, AZ_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as AzClass; }, 'farmer'),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Moctezuma, the New Fire, Cortés, the fall of the city…'], ['alternate', 'Alternate history — no strangers come']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'The Aztec empire', emoji: '🦅', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newAztecGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'aztec';
    app.render();
  } }] });
}

export function azHeader(): string {
  const s = S();
  const g = AS(s);
  return `${yearLabel(s.year)} · ${AZ_CLASS_NAME[g.cls].split(' — ')[0]}`;
}
