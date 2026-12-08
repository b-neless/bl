// Classic Maya screens: the year’s choices and the people you know.
// Rules live in src/engine/maya/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { MYS, myActions, myAct, myYear, myView, newMyGame, yearLabel, placeName, type MyAction } from '../../engine/maya/life.js';
import { MY_CLASS_NAME, MY_FAITH_NAME, type MyClass, type MyFaith } from '../../content/maya.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'The gods and the town': [I.sun, '#0F766E'], Faith: [I.sun, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: MyAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = myAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'KOL') { playShift('kol'); return; }
  if (r === 'TZIB') { playShift('tzib'); return; }
  if (r === 'BAAK') { playShift('baak'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'kol' ? 'kol' : s.shift?.kind === 'tzib' ? 'tzib' : 'baak'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function myAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = myYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🌽',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: MyAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'my_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function myScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = myView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel maya-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🌽'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        h('span', { class: 'chip' }, `🗓️ ${v.longCount}`),
        v.katun ? h('span', { class: 'chip' }, `🗿 a katun ends: ${v.katun}`) : null,
        v.drought ? h('span', { class: 'chip bad' }, '☀️ the rains failed') : null,
        v.captives ? h('span', { class: 'chip' }, `🪢 ${v.captives} captive${v.captives === 1 ? '' : 's'}`) : null,
        v.studying ? h('span', { class: 'chip' }, `📜 learning the glyphs until ${v.studying}`) : null,
        v.literate ? h('span', { class: 'chip' }, '📜 reads and writes the glyphs') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.harvests ? `${v.harvests} good harvest${v.harvests === 1 ? '' : 's'}` : '', v.paintings ? `${v.paintings} painted work${v.paintings === 1 ? '' : 's'}` : '', v.battles ? `${v.battles} raid${v.battles === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(myActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the burning in the dry season, the first rains, the green maize, the harvest, and the five nameless days of Wayeb.'),
      btn(`End ${yearLabel(s.year)}`, () => myAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function myPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void MYS(s);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x);
  const fam = known.filter((o) => ['parent', 'child', 'spouse', 'sibling', 'ex'].includes(p.rels[o.id]!.kind));
  const patron = known.filter((o) => p.rels[o.id]!.kind === 'boss');
  const others = known.filter((o) => !fam.includes(o) && !patron.includes(o));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'The house')),
      fam.length ? h('div', { class: 'list' }, fam.filter((o) => o.alive).map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You have no family left.')),
    patron.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'A patron')), h('div', { class: 'list' }, patron.map((o) => personRow(o, 'patron')))) : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--teal-d)'), h('h3', null, 'Neighbours and friends')),
      h('div', { class: 'list' }, others.filter((o) => o.alive).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'The cemetery')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

export function myNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'farmer' as MyClass, faith: '' as MyFaith | '', start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Tikal, AD 682 — 9.12.10.0.0 in the Long Count: Jasaw Chan K’awiil has just taken the throne of a city that Calakmul and its allies have humbled for a hundred years. Ahead: the victory of 695, the great temples rising above the forest, the katun endings and their stelae — and then the droughts, the empty plazas, and the last stela of 869.'),
    h('p', { class: 'muted small' }, 'A year at a time: a noble family of the court, scribe-painters, merchants, milpa farmers, or flint-knappers and potters; work the milpa and paint cups and books for the lords (both played as cards); go raiding for captives (played as cards); rise from warrior to sajal, or from court scribe to lord of the fire. Only the noble lineages held office; writing belonged to the nobles and the scribes; the farmers owed their labour to the king’s temples.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['ajaw', 'tzib', 'ppolom', 'farmer', 'artisan'] as MyClass[]).map((c) => [c, MY_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as MyClass; }, 'farmer'),
    sel('Family god', [['', 'The family’s own'], ...(['maize', 'chaak', 'kawiil', 'itzamnaaj', 'ixchel'] as MyFaith[]).map((x) => [x, MY_FAITH_NAME[x]] as [string, string])], (v) => { f.faith = v as MyFaith | ''; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Jasaw Chan K’awiil, Calakmul, the collapse…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'The Classic Maya', emoji: '🌽', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newMyGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, ...(f.faith ? { faith: f.faith } : {}), start: f.start, history: f.history });
    startGame(s);
    app.screen = 'maya';
    app.render();
  } }] });
}

export function myHeader(): string {
  const s = S();
  const g = MYS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${MY_FAITH_NAME[g.faith].split(',')[0]}`;
}
