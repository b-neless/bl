// Viking Life screens: the Hall (this year’s choices), and the people you know.
// Rules live in src/engine/norse/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, money, person } from '../../engine/core.js';
import { NS, norseActions, norseAct, norseYear, norseView, newNorseGame, NORSE_CLASS_NAME, type NorseAction } from '../../engine/norse/life.js';
import type { NorseClass } from '../../engine/norse/ntypes.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], 'The farm': [I.leaf, '#5E8C31'], Craft: [I.hammer, 'var(--amber-d)'], 'The sea': [I.plane, 'var(--sky-d)'], Trade: [I.coin, 'var(--sun-d)'],
  'The Thing & feuds': [I.gavel, '#B23A2E'], Family: [I.heart, 'var(--rose-d)'], 'Gods & poetry': [I.star, 'var(--violet-d)'], 'Go west': [I.globe, 'var(--teal-d)'], Miklagard: [I.crown, 'var(--sun-d)'],
};

function doAct(a: NorseAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = norseAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'RAID') { playShift('raid'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /died|against you|ambush|waiting for you|outlaw|yawned|never arrived/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** Winter comes: the year turns. */
export function norseAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = norseYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `The year ${s.year} · ${ageOf(s, P())} winters`,
    emoji: '🛶',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year in the fjord.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: NorseAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'n_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function hallScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = norseView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel norse-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🛶'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.region}`), h('div', { class: 'muted small' }, `In the time of ${v.king} · ${v.cls}`)), h('span', { class: 'chip' }, money(s, v.purse))),
      h('div', { class: 'row wrap' },
        v.farm ? h('span', { class: 'chip' }, `🌾 land for ${v.farm} cows`) : h('span', { class: 'chip' }, '🌾 no land of your own'),
        h('span', { class: 'chip' }, `🐄 ${v.cattle} · 🐑 ${v.sheep}`),
        h('span', { class: `chip ${v.months < 3 ? 'bad' : ''}` }, `🧺 food for ${v.months} months`),
        v.ship ? h('span', { class: 'chip good' }, `⛵ ${v.ship.name} (${v.ship.oars} oars) · ${v.followers} followers`) : null,
        v.craft ? h('span', { class: 'chip' }, `🔨 ${v.craft.name} · skill ${Math.round(v.craft.skill)}`) : null,
        h('span', { class: 'chip' }, `ᚦ ${v.faith}`),
        v.outlaw ? h('span', { class: 'chip bad' }, `⚠️ outlaw until ${v.outlaw}`) : null,
        v.raid ? h('span', { class: 'chip' }, `🪓 ships sail for ${v.raid.target}`) : null),
      meter('Honour', v.honour, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, `${v.raids} raid${v.raids === 1 ? '' : 's'} · ${v.voyages} trading voyage${v.voyages === 1 ? '' : 's'} · ${v.poems} poem${v.poems === 1 ? '' : 's'}${v.feuds.length ? ` · feuds with ${v.feuds.map((f) => f.family).join(', ')}` : ''}`)),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(norseActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'Winter comes')),
      h('p', { class: 'muted small' }, 'When the summer’s work is done, let the year turn: the harvest comes in, the household eats through the winter, and news comes over the sea.'),
      btn(`End the year ${s.year}`, () => norseAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)} winters` : `died ${o.deathYear ?? s.year}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function norsePeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  const n = NS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const chief = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const foes = n.feuds.map((f) => person(s, f.with)).filter((x): x is Person => !!x);
  const others = known.filter((o) => !fam.includes(o) && !chief.includes(o) && !foes.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Kin')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no kin left.')),
    chief.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'Your chieftain')), h('div', { class: 'list' }, chief.map((o) => personRow(o, 'chieftain')))) : null,
    foes.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.warning, 'var(--tomato-d)'), h('h3', null, 'Blood feuds')), h('div', { class: 'list' }, foes.map((o) => personRow(o, 'feud')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The burial mounds')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function norseNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'bondi' as NorseClass, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a Norse name', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Norway, AD 860. Farms strung along the fjords, a long dark winter to get through, and every summer the ships go out — raiding in Ireland and England, trading at Hedeby and Birka, and soon sailing west to lands nobody has farmed before.'),
    h('p', { class: 'muted small' }, 'A year at a time: feed your household, go a-viking or trading, settle feuds with silver, law or axes, keep the old gods or take the new one, serve the Greek emperor in Miklagard, or take ship for Iceland, Greenland and Vinland.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['bondi', 'landless', 'smith', 'jarl'] as NorseClass[]).map((c) => [c, ({ bondi: 'Free farmers — a farm on the fjord, cattle and sheep', landless: 'Landless — you work other people’s land', smith: 'A smith’s family — a forge and a craft', jarl: 'A chieftain’s family — a hall, a ship and followers' } as Record<NorseClass, string>)[c]] as [string, string]), (v) => { f.cls = v as NorseClass; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — the Great Army, Harald Fairhair, Iceland, Greenland, Stamford Bridge…'], ['alternate', 'Alternate history — your own raids and hard winters']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Viking Life', emoji: '🛶', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newNorseGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'hall';
    app.render();
  } }] });
}

export function norseHeader(): string {
  const s = S();
  return `${s.year} · ${NORSE_CLASS_NAME[NS(s).cls]}`;
}
