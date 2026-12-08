// Imperial Rio de Janeiro screens: the year’s choices and the people you know.
// Rules live in src/engine/rio/life.ts; this only shows them.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, person } from '../../engine/core.js';
import { RJS, rjActions, rjAct, rjYear, rjView, newRjGame, yearLabel, placeName, type RjAction } from '../../engine/rio/life.js';
import { RJ_CLASS_NAME, RJ_FAITH_NAME, type RjClass, type RjFaith } from '../../content/rio.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, showPending } from '../app.js';
import { playShift } from './shift.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneRomeHeader } from './phone.js';

const GROUP_ICON: Record<string, [string, string]> = {
  Now: [I.bolt, 'var(--tomato-d)'], Work: [I.hammer, 'var(--amber-d)'], 'Choose a trade': [I.work, 'var(--amber-d)'], 'Find work': [I.work, 'var(--amber-d)'], Moving: [I.forward, '#0E7490'], Prison: [I.lock, '#475569'], Bondage: [I.lock, '#7C2D12'], 'The city': [I.music, '#047857'], Faith: [I.book, '#0F766E'], Careers: [I.badge, '#065F46'],
  War: [I.shield, '#991B1B'], 'The town': [I.building, '#92400E'], 'Home & family': [I.heart, 'var(--rose-d)'],
};

function doAct(a: RjAction): void {
  const s = S(); const p = P();
  let r = '';
  act(() => { r = rjAct(s, p, a.id); return ''; }, { quiet: true });
  if (r === 'GANHO') { playShift('ganho'); return; }
  if (r === 'RODA') { playShift('roda'); return; }
  if (r === 'VOLUNTARIO') { playShift('voluntario'); return; }
  if (r === 'CONTINUE') { playShift(s.shift?.kind === 'ganho' ? 'ganho' : s.shift?.kind === 'roda' ? 'roda' : 'voluntario'); return; }
  if (!P().alive) { go('death'); return; }
  modal({ title: a.label, body: h('p', { class: 'event-text' }, r), tone: /lost|died|Somebody|chose another/i.test(r) ? 'bad' : 'neutral', actions: [{ label: 'Continue', cls: 'primary' }] });
}

/** The year turns. */
export function rjAgeUI(): void {
  const s = S();
  // the year waits until this year’s choices are made
  if (s.pending.length) { showPending(); return; }
  let news: string[] = [];
  act(() => { news = rjYear(s); return ''; }, { quiet: true });
  if (!P().alive) { go('death'); return; }
  modal({
    title: `${yearLabel(s.year)} · age ${ageOf(s, P())}`,
    emoji: '🌴',
    body: news.length ? h('div', { class: 'stack' }, news.slice(0, 8).map((n) => h('p', { class: 'event-text' }, n))) : h('p', { class: 'event-text' }, 'A quiet year.'),
    actions: [{ label: 'Continue', cls: 'primary', onClick: () => setTimeout(() => { if (S().pending.length) showPending(); }, 80) }],
  });
}

function actionGrid(acts: RjAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => {
    const [ic, c] = GROUP_ICON[g] ?? [I.star, 'var(--slate-d)'];
    return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(ic, c), h('h3', null, g)),
      h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
        btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'rj_continue' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
        a.locked && a.locked !== 'Done this year.' ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
  }));
}

export function rjScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const v = rjView(s);
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneRomeHeader() : []),
    h('div', { class: 'panel rio-hero' },
      h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, '🌴'), h('div', { style: 'flex:1' }, h('h3', null, `${v.year} · ${v.place}`), h('div', { class: 'muted small' }, [v.ruler, v.cls.split(' — ')[0]].filter(Boolean).join(' · ')))),
      h('div', { class: 'row wrap' },
        h('span', { class: 'chip' }, `🙏 ${v.faith}`),
        v.enslaved ? h('span', { class: 'chip bad' }, `⛓️ enslaved · freedom costs ${v.freedom}`) : null,
        v.brotherhood ? h('span', { class: 'chip' }, '📿 brotherhood of the Rosary') : null,
        v.prison ? h('span', { class: 'chip bad' }, '🔒 on the prison island') : null,
        v.baron ? h('span', { class: 'chip' }, '👑 a baron') : null,
        v.learned ? h('span', { class: 'chip' }, '🎓 bacharel') : v.literate ? h('span', { class: 'chip' }, '📖 reads and writes') : null,
        v.studying ? h('span', { class: 'chip' }, `📜 studying until ${v.studying}`) : null,
        v.vote ? h('span', { class: 'chip' }, '🗳️ a voter') : null,
        v.trade ? h('span', { class: 'chip' }, `🔨 ${v.trade.name} · skill ${Math.round(v.trade.skill)}`) : null,
        v.career ? h('span', { class: 'chip' }, `⭐ ${v.career}`) : null,
        v.war ? h('span', { class: 'chip bad' }, `⚔️ ${v.war.name}`) : null,
        v.hard ? h('span', { class: 'chip bad' }, '🥀 hard times') : null),
      meter('Standing', v.standing, I.crown, 'var(--sun-d)'),
      h('p', { class: 'muted small' }, [v.shifts ? `${v.shifts} day${v.shifts === 1 ? '' : 's'} on the streets` : '', v.rodas ? `${v.rodas} roda${v.rodas === 1 ? '' : 's'}` : '', v.campaigns ? `${v.campaigns} campaign${v.campaigns === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))),
    v.news.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'This year')), ...v.news.slice(0, 6).map((n) => h('p', { class: 'small' }, n))) : null,
    actionGrid(rjActions(s, p)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'The year turns')),
      h('p', { class: 'muted small' }, 'When you are ready, let the year turn: the coffee harvest and the summer fevers, Carnival and the feast of the Penha, and the news from the Chamber and the Paço.'),
      btn(`End ${yearLabel(s.year)}`, () => rjAgeUI(), { cls: 'primary', icon: svg(I.forward) })));
}

function personRow(o: Person, role?: string): HTMLElement {
  const s = S();
  const r = P().rels[o.id];
  return h('div', { class: 'li' }, h('span', { html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, [role ?? r?.kind ?? '', o.alive ? `${ageOf(s, o)}` : `died ${yearLabel(o.deathYear ?? s.year)}`, o.trade ?? '', r ? `fondness ${Math.round(r.aff)}` : ''].filter(Boolean).join(' · '))),
    o.alive && ageOf(s, o) >= 4 ? btn('Talk', () => talkDialog(o.id), { cls: 'small dark', icon: svg(I.chat) }) : null);
}

export function rjPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  void RJS(s);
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

export function rjNewLifeDialog(): void {
  const f = { gender: 'male' as 'male' | 'female', cls: 'liberto' as RjClass, faith: 'catholic' as RjFaith, start: 'youth' as 'born' | 'youth' | 'adult', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void, val?: string) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v, selected: v === val || undefined }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the time', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'Rio de Janeiro, 1850: the capital of the Empire of Brazil, where half the people are enslaved or freed, and the Atlantic slave trade has just been ended under British guns. Ahead: yellow fever, the Paraguayan War, the Free Womb, the abolitionists, the Golden Law of 1888, the Republic, the demolitions and the Vaccine Revolt, the Revolt of the Lash, samba, and the Revolution of 1930.'),
    h('p', { class: 'muted small' }, 'A year at a time: enslaved and hired out on the streets, a freed family in the Saúde, a Portuguese shop clerk, a coffee planter’s family, or the Imperial court; work the streets and play capoeira in the roda (both played as cards); go to war (played as cards); rise to Senator, to the Supreme Court, to general or admiral. The enslaved paid their owners for every day’s work and bought their freedom if they could; freed men could vote but not be elected; capoeira was a crime from 1890; and from 1881 only the literate could vote.'),
    h('label', { class: 'field' }, h('span', null, 'First name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Family', (['enslaved', 'liberto', 'portuguese', 'fazendeiro', 'court'] as RjClass[]).map((c) => [c, RJ_CLASS_NAME[c]] as [string, string]), (v) => { f.cls = v as RjClass; }, 'liberto'),
    sel('Faith', (['catholic', 'candomble'] as RjFaith[]).map((x) => [x, RJ_FAITH_NAME[x]] as [string, string]), (v) => { f.faith = v as RjFaith; }),
    sel('Start', [['youth', 'Aged 16'], ['adult', 'Aged 20'], ['born', 'Born this year']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — Paraguay, abolition, the Republic, samba…'], ['alternate', 'Alternate history — your own wars']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Imperial Rio de Janeiro', emoji: '🌴', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newRjGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, cls: f.cls, faith: f.faith, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'rio';
    app.render();
  } }] });
}

export function rjHeader(): string {
  const s = S();
  const g = RJS(s);
  return `${yearLabel(s.year)} · ${placeName(s, g)} · ${RJ_FAITH_NAME[g.faith]}`;
}
