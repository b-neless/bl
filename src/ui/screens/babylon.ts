// Old Babylon screens: the year’s choices and the people you know.
// Rules live in src/engine/babylon/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { BBS, bbActions, bbAct, bbYear, bbView, newBbGame, yearLabel, placeName, type BbAction } from '../../engine/babylon/life.js';
import { BB_CLASS_NAME, BB_FAITH_NAME, type BbClass, type BbFaith } from '../../content/babylon.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], 'Freedom and debt': [I.key, '#7C2D12'], 'The temple and the town': [I.sun, '#0F766E'], Faith: [I.sun, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: BbAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = bbAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'EDUBBA') { playShift('edubba'); return; }
  if (r === 'HARRANUM') { playShift('harranum'); return; }
  if (r === 'REDUM') { playShift('redum'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'edubba' ? 'edubba' : s.shift?.kind === 'harranum' ? 'harranum' : 'redum'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function bbAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = bbYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🏺',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: BbAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'bb_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function bbScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = bbView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel bab-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🏺'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.slave ? h('span', { class: 'chip bad' }, '⛓️ a slave') : null,
        v.bonded ? h('span', { class: 'chip bad' }, `⛓️ in a creditor’s house until ${v.bonded}`) : null,
        !v.literate && v.edubba ? h('span', { class: 'chip' }, `📜 ${v.edubba} year${v.edubba === 1 ? '' : 's'} at the tablet house`) : null,
        v.literate ? h('span', { class: 'chip' }, '📜 reads and writes cuneiform') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.caravans ? `${v.caravans} caravan${v.caravans === 1 ? '' : 's'}` : '', v.battles ? `${v.battles} campaign${v.battles === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(bbActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the Akitu in spring, the flood, the barley harvest, the canals dredged, and the king’s letters to every governor.'),
      btn(`End ${yearLabel(s.year)}`, () => bbAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function bbPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void BBS(s);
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

export function bbNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'mushkenum' as BbClass, faith: '' as BbFaith | '', start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Babylon, 1792 BC: Hammurabi has just become king of a small city on the Euphrates. Ahead: Uruk and Isin, the war with Elam, the fall of Larsa, Eshnunna and Mari, the stele of the laws, the revolt of the south, the Kassites, the misharum edicts — and the Hittites in 1595 BC.'),
    h('p', { class: 'muted small' }, 'A year at a time: a family of awilum, of mushkenum, of slaves, of merchants or of scribes; go to the tablet house and lead caravans to Mari (both played as cards); go to war for the king (played as cards); rise from soldier to general, or from palace scribe to sukkal. The laws were not the same for the awilum, the mushkenum and the slave; debt could put you in a creditor’s house for three years; a slave could buy freedom; a naditu of Shamash could not marry.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['awilum', 'mushkenum', 'wardum', 'tamkarum', 'scribe'] as BbClass[]).map((c) => [c, BB_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as BbClass; }, 'mushkenum'),
    sel('Family god', [['', 'The family’s own'], ...(['marduk', 'shamash', 'ishtar', 'sin', 'enlil'] as BbFaith[]).map((x) => [x, BB_FAITH_NAME[x]] as [string, string])], (v) => { f.faith = v as BbFaith | ''; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Hammurabi, Larsa, Mari, the laws…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Old Babylon', emoji: '🏺', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newBbGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, ...(f.faith ? { faith: f.faith } : {}), start: f.start, history: f.history });
    startGame(s);
    app.screen = 'babylon';
    app.render();
  } }] });
}

export function bbHeader(): string {
  const s = S();
  const g = BBS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${BB_FAITH_NAME[g.faith].split(',')[0]}`;
}
