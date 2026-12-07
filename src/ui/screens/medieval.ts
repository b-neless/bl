// Medieval Life screens: Today, Fields & beasts, Village, People, markets.
import type { Person } from '../../engine/types.js';
import { player, ageOf, fullName, money, person } from '../../engine/core.js';
import { M, ext_, medDate, hourLabel, weatherText, medActions, medAct, travelTo, here, sleep, skipDays, marketGoods, marketBuy, marketSell, currentMarket, buyBeast, sellBeast, beastPrice, household, workers, stock, medSummary, expectedYield, winterField, springField, fallowField, ageOf2, marry, marryLock, newMedievalGame, dateOfDoy, type MedAction } from '../../engine/medieval/life.js';
import { MED_PLACES, MED_PLACE, SPECIES, SPECIES_BY_ID, CROP, CALENDAR } from '../../content/medieval.js';
import { itemDef } from '../../content/items.js';
import { h, btn, svg, ti, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, toast, go, sfx } from '../app.js';
import { talkDialog } from './world2.js';
import { avatarSvg } from '../avatar.js';
import { startGame } from './meta.js';
import { phoneMedHeader } from './phone.js';
import { playShift } from './shift.js';
import { realmView, campaignFor } from '../../engine/medieval/war.js';

const PLACE_ICON: Record<string, [string, string]> = {
  home: [I.home, 'var(--teal-d)'], fields: [I.leaf, '#5E8C31'], green: [I.store, 'var(--amber-d)'], church: [I.halo, 'var(--violet-d)'], mill: [I.gear, 'var(--sky-d)'],
  smithy: [I.hammer, 'var(--tomato-d)'], alehouse: [I.coffee, '#B5651D'], manor: [I.crown, 'var(--sun-d)'], forest: [I.tree, '#2E7D4F'], river: [I.umbrella, 'var(--sky-d)'], town: [I.building, 'var(--slate-d)'],
};

function doAct(a: MedAction): void {
  const s = S(); const p = P();
  const r = medAct(s, p, a.id, a.arg);
  if (r === 'MARKET') return marketDialog();
  if (r === 'BEASTS') return beastsDialog();
  if (r === 'SMITH') return marketDialog(true);
  if (r === 'CHAT') return chatDialog();
  if (r === 'CAMPAIGN') { app.render(); playShift('campaign'); return; }
  act(() => ({ text: r, tone: /died|caught|fined|hungry|empty/i.test(r) ? 'bad' : 'neutral' }), { title: a.label });
}

function needsPanel(p: Person): HTMLElement {
  const n = p.needs ?? { food: 0, drink: 0, energy: 0, warmth: 0, clean: 0 };
  return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.pulse, 'var(--tomato-d)'), h('h3', null, 'How you are')),
    meter('Food', Math.round(n.food), I.chef, 'var(--amber-d)'), meter('Drink', Math.round(n.drink), I.coffee, 'var(--sky-d)'),
    meter('Energy', Math.round(n.energy), I.bolt, 'var(--sun-d)'), meter('Warmth', Math.round(n.warmth), I.fire, 'var(--tomato-d)'), meter('Clean', Math.round(n.clean), I.leaf, 'var(--teal-d)'));
}

function actionGrid(acts: MedAction[]): HTMLElement {
  const groups = [...new Set(acts.map((a) => a.group))];
  return h('div', { class: 'stack' }, groups.map((g) => h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, g)),
    h('div', { class: 'act-grid' }, acts.filter((a) => a.group === g && !a.id.endsWith('_hint')).map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
      btn(h('span', null, a.label, a.hours ? h('small', { class: 'muted' }, ` · ${a.hours < 1 ? Math.round(a.hours * 60) + ' min' : a.hours + ' h'}`) : null), () => doAct(a), { cls: 'small block', disabled: a.locked ?? false, title: a.hint }),
      a.hint && !a.locked ? h('small', { class: 'muted' }, a.hint) : null))))));
}

export function dayScreen(): HTMLElement {
  const s = S(); const p = P();
  if (!p.alive) { go('death'); return h('div'); }
  const m = M(s); const x = ext_(s);
  const d = medDate(s);
  const pl = MED_PLACE[here(s)]!;
  const [ic, c] = PLACE_ICON[pl.id] ?? [I.home, 'var(--teal-d)'];
  const sum = medSummary(s);
  const due = m.obligations.filter((o) => o.state !== 'paid' && o.kind !== 'labour');
  const feast = CALENDAR.filter((f) => f.doy >= m.doy).slice(0, 2);
  const news = m.events.slice(-4).reverse();
  return h('div', { class: 'screen stack' },
    ...(app.settings.ui === 'phone' ? phoneMedHeader() : []),
    realmBanner(),
    h('div', { class: 'panel', style: `--c:${c}` },
      h('div', { class: 'panel-head' }, ti(ic, c), h('div', { style: 'flex:1' }, h('h3', null, pl.name), h('div', { class: 'muted small' }, `${d.label}${d.feast ? ' · ' + d.feast : ''} · ${hourLabel(m.hour)}`)), h('span', { class: 'chip' }, svg(m.weather.kind === 'rain' || m.weather.kind === 'storm' ? I.umbrella : m.weather.kind === 'snow' || m.weather.kind === 'frost' ? I.moon : m.weather.kind === 'cloud' || m.weather.kind === 'fog' ? I.storm : I.sun), weatherText(m.weather))),
      h('p', { class: 'muted' }, pl.desc),
      h('div', { class: 'row wrap' },
        h('span', { class: `chip ${sum.days < 7 ? 'bad' : 'good'}` }, svg(I.chef), `Food for ${sum.days} day${sum.days === 1 ? '' : 's'}`),
        h('span', { class: 'chip' }, svg(I.people), `Household of ${household(s, p).length} · ${workers(s, p)} workers`),
        h('span', { class: `chip ${m.status === 'free' ? 'good' : ''}` }, svg(I.key), m.status === 'free' ? 'Free tenant' : `Villein of ${m.manor}`),
        m.status === 'villein' && x.owed ? h('span', { class: 'chip bad' }, svg(I.hammer), `${x.owed} day${x.owed > 1 ? 's' : ''} of week-work owed`) : null,
        due.length ? h('span', { class: 'chip bad' }, svg(I.coin), `${money(s, due.reduce((t, o) => t + o.amount - o.done, 0))} owed to the manor`) : null,
        x.plague && s.year <= x.plague + 1 ? h('span', { class: 'chip bad' }, svg(I.warning), 'The pestilence') : null)),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.globe, 'var(--sky-d)'), h('h3', null, 'Go somewhere')),
      h('div', { class: 'tile-grid' }, MED_PLACES.map((q) => { const [qi, qc] = PLACE_ICON[q.id] ?? [I.home, 'var(--teal-d)']; return h('button', { class: `tile-btn ${q.id === pl.id ? 'active' : ''}`, style: `--c:${qc}`, title: q.desc, onclick: () => { if (q.id === here(s)) return; act(() => travelTo(s, p, q.id), { quiet: true }); } }, ti(qi, qc), h('span', null, q.name.replace(/^The (.)/, (_m, c: string) => c.toUpperCase())), h('small', { class: 'muted' }, q.travel ? `${q.travel < 1 ? Math.round(q.travel * 60) + ' min' : q.travel + ' h'}` : '')); }))),
    h('div', { class: 'grid2' }, needsPanel(p),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.calendar, 'var(--violet-d)'), h('h3', null, 'Lately')),
        news.length ? news.map((e) => h('p', { class: 'small' }, e.t)) : h('p', { class: 'muted small' }, 'Nothing out of the ordinary.'),
        h('p', { class: 'muted small' }, `Coming up: ${feast.map((f) => `${f.name} (${dateOfDoy(f.doy)})`).join(' · ') || 'Christmas is past.'}`))),
    actionGrid(medActions(s, p).filter((a) => !URGENT.has(a.id))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.forward, 'var(--slate-d)'), h('h3', null, 'Let the days pass')),
      h('p', { class: 'muted small' }, 'Your household follows a sensible routine: meals, water, the beasts, Mass on Sundays, week-work, the season’s fieldwork, threshing and firewood. It stops early if something needs you.'),
      h('div', { class: 'row wrap' }, [[1, 'Sleep (end the day)'], [7, 'A week'], [30, 'A month'], [90, 'A season']].map(([n, l]) => btn(String(l), () => medSkipUI(Number(n)), { cls: n === 1 ? 'primary small' : 'small' })))));
}

/** Decisions that can’t wait: a summons, a campaign under way, the reeve’s oath, the rising. */
const URGENT = new Set(['w_continue', 'w_answer', 'w_substitute', 'w_scutage', 'w_hide', 'w_reeve_yes', 'w_reeve_no', 'w_rise_join', 'w_rise_stay', 'w_rise_warn']);
function realmBanner(): HTMLElement | null {
  const s = S(); const p = P();
  const acts = medActions(s, p).filter((a) => URGENT.has(a.id));
  if (!acts.length) return null;
  const v = realmView(s);
  const sh = s.shift?.kind === 'campaign' ? s.shift.camp : undefined;
  const text = sh ? `You are away with the army — ${sh.name}. Play out the campaign to come home.`
    : v.summons ? `The commission of array has chosen you for ${v.summons}. Decide before the levy marches — answer, pay, or hide.`
    : acts.some((a) => a.id.startsWith('w_reeve')) ? 'The villagers have chosen you as reeve for the coming year.'
    : 'The commons have risen against the poll tax. What will you do?';
  return h('div', { class: 'panel realm-banner', 'data-act': 'realm' },
    h('div', { class: 'panel-head' }, h('span', { class: 'rb-emo' }, sh || v.summons ? '⚔️' : acts.some((a) => a.id.startsWith('w_reeve')) ? '📜' : '🔥'), h('h3', null, sh ? 'On campaign' : v.summons ? 'Summoned to the war' : acts.some((a) => a.id.startsWith('w_reeve')) ? 'Chosen as reeve' : 'The rising')),
    h('p', null, text),
    h('div', { class: 'act-grid' }, acts.map((a) => h('div', { class: `act-row ${a.locked ? 'locked' : ''}` },
      btn(a.label, () => doAct(a), { cls: `small block ${a.id === 'w_continue' || a.id === 'w_answer' ? 'primary' : ''}`, disabled: a.locked ?? false, title: a.locked ?? a.hint }),
      a.locked ? h('small', { class: 'muted' }, a.locked) : a.hint ? h('small', { class: 'muted' }, a.hint) : null))));
}

function realmPanel(): HTMLElement {
  const s = S();
  const v = realmView(s);
  const c = campaignFor(s);
  return h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'The realm'), h('span', { class: `chip ${v.war ? 'bad' : 'good'}` }, v.war ? 'At war with France' : 'At peace')),
    h('p', { class: 'small' }, `King ${v.king} reigns.${c ? ` This year the king is raising an army for ${c.name}.` : ' No army is being raised this year.'}${v.recruiting ? ' Captains are recruiting in Kingsford now.' : ''}`),
    v.knight ? h('p', { class: 'small' }, h('b', null, `Sir ${P().first} ${P().last}`), ` — knighted in ${v.knight.y}, lord of the manor of ${v.knight.manor} (${money(s, v.knight.rent)} a year at Michaelmas).`) : null,
    v.reeve ? h('p', { class: 'small' }, h('b', null, 'You are the reeve this year.'), ' Excused week-work and rent; do your rounds at the manor. The steward audits your account at Michaelmas.') : null,
    v.served.length ? h('div', { class: 'list' }, v.served.slice(-6).reverse().map((q) => h('div', { class: 'li' }, h('span', { class: 'rb-emo' }, q.result === 'paid' ? '🪙' : q.result === 'fell' ? '🕯️' : '🛡️'), h('div', { style: 'flex:1;min-width:0' }, h('b', null, q.name), h('div', { class: 'muted small' }, `${q.y} · ${q.result === 'paid' ? 'paid instead of serving' : `${q.role}${q.result === 'victory' ? ' · victory' : ''}`}`)))))
      : h('p', { class: 'muted small' }, 'You have never been to the wars. Archery at the butts on Sundays would make you an archer if the levy ever takes you.'),
    v.news.length ? h('div', { class: 'stack' }, h('h4', null, 'News of the realm'), ...v.news.map((n) => h('p', { class: 'muted small' }, n))) : null);
}

export function medSkipUI(days: number): void {
  const s = S(); const p = P();
  if (days === 1) { act(() => { if (here(s) !== 'home') travelTo(s, p, 'home'); return { text: sleep(s), tone: 'neutral' }; }, { title: 'A new day' }); return; }
  let r: ReturnType<typeof skipDays> | undefined;
  act(() => { r = skipDays(s, days); return { text: `${r.days} day${r.days === 1 ? '' : 's'} passed. ${r.stopped ? `Stopped early: ${r.stopped}` : ''} ${r.notes.slice(-6).join(' ')}`.trim(), tone: r.stopped ? 'bad' : 'neutral' }; }, { title: `It is now ${medDate(s).label}` });
}

export function farmScreen(): HTMLElement {
  const s = S(); const p = P(); const m = M(s);
  const stageLabel: Record<string, string> = { fallow: 'Resting (fallow)', stubble: 'Stubble — needs ploughing', ploughed: 'Ploughed — ready to sow', sown: 'Growing', ripe: 'RIPE — harvest now', harvested: 'Harvested' };
  const beasts = Object.values(m.beasts).filter((b) => b.owner === p.id);
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.leaf, '#5E8C31'), h('h3', null, 'Your land'), h('span', { class: 'chip' }, `${m.plots.reduce((t, q) => t + q.acres, 0)} acres`)),
      h('p', { class: 'muted small' }, `Village custom this year: winter corn in the ${winterField(s)}, spring crops in the ${springField(s)}, the ${fallowField(s)} rests. Go to the fields to work them.`),
      h('div', { class: 'list' }, m.plots.map((pl) => h('div', { class: 'li' }, ti(pl.stage === 'ripe' ? I.star : I.leaf, pl.stage === 'ripe' ? 'var(--sun-d)' : '#5E8C31'),
        h('div', { style: 'flex:1;min-width:0' }, h('b', null, pl.name), h('div', { class: 'muted small' }, `${pl.acres} ac · ${pl.crop ? CROP[pl.crop]!.name + ' · ' : ''}${stageLabel[pl.stage]}${pl.stage === 'sown' ? ` ${Math.round(pl.growth)}%` : ''} · soil ${Math.round(pl.fert)} · weeds ${Math.round(pl.weeds)}%${pl.tenure === 'leased' ? ` · leased ${money(s, pl.rent)}/yr` : ''}`),
          pl.stage === 'sown' || pl.stage === 'ripe' ? h('div', { class: 'progress-line' }, h('div', { style: `width:${Math.min(100, pl.growth)}%` })) : null),
        pl.crop ? h('span', { class: 'chip' }, `~${Math.round(expectedYield(s, pl))}`) : null)))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.paw, 'var(--amber-d)'), h('h3', null, 'Your beasts'), h('span', { class: 'chip' }, String(beasts.length))),
      beasts.length ? h('div', { class: 'list' }, beasts.sort((a, b) => a.sp.localeCompare(b.sp)).map((b) => h('div', { class: 'li' }, ti(I.paw, b.health < 40 ? 'var(--tomato-d)' : 'var(--amber-d)'),
        h('div', { style: 'flex:1' }, h('b', null, `${b.name}`), h('div', { class: 'muted small' }, `${SPECIES_BY_ID[b.sp]!.name} · ${b.sex === 'f' ? 'female' : 'male'} · ${ageOf2(s, b)} yr · ${b.temper} · health ${Math.round(b.health)} · fed ${Math.round(b.fed)}${b.offspring ? ` · ${b.offspring} young` : ''}`)))))
        : h('p', { class: 'muted' }, 'You have no animals. Buy some at market.')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.home, 'var(--teal-d)'), h('h3', null, 'In the stores')),
      h('div', { class: 'row wrap' }, ['m_wheat', 'm_barley', 'm_oats', 'm_peas', 'm_rye', 'm_flour', 'm_sheaf_wheat', 'm_sheaf_barley', 'm_sheaf_oats', 'm_sheaf_peas', 'm_hay', 'm_straw', 'm_firewood', 'm_manure', 'm_cheese', 'm_eggs', 'm_milk', 'm_fleece'].filter((id) => stock(s, p, id) > 0).map((id) => h('span', { class: 'chip' }, `${stock(s, p, id)} × ${itemDef(id).name}`))),
      btn('Open Possessions', () => go('bag'), { cls: 'small', icon: svg(I.bag) })));
}

export function villageScreen(): HTMLElement {
  const s = S(); const m = M(s);
  const roles: [string, string][] = [[m.lord, 'Lord of the manor'], [m.reeve, 'Reeve'], [m.priest, 'Priest'], [m.miller, 'Miller'], [m.smith, 'Smith'], [m.alewife, 'Alewife']];
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.store, 'var(--amber-d)'), h('h3', null, `${m.village} market`), h('span', { class: 'chip' }, 'Thursdays on the green')),
      h('p', { class: 'muted small' }, 'Prices move with supply: grain is dear before harvest and cheap after it; a bad season makes everything dearer. Kingsford, three hours away, has a bigger daily market.'),
      h('div', { class: 'list' }, ['m_wheat', 'm_oats', 'm_barley', 'm_peas', 'm_bread', 'm_ale', 'm_cheese', 'm_eggs', 'm_hay', 'm_firewood', 'm_fleece', 'm_salt'].map((id) => { const g = m.market.goods[id]; if (!g) return null; return h('div', { class: 'li' }, h('span', { style: 'flex:1' }, itemDef(id).name), h('span', { class: 'muted small' }, `stock ${g.stock}`), h('b', null, money(s, Math.round(goodPriceUI(id))))); }))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.crown, 'var(--sun-d)'), h('h3', null, 'Standing')),
      meter('With the lord', Math.round(m.rep.lord), I.crown, 'var(--sun-d)'), meter('In the village', Math.round(m.rep.village), I.people, 'var(--teal-d)'), meter('With the Church', Math.round(m.rep.church), I.halo, 'var(--violet-d)'),
      h('div', { class: 'list' }, m.obligations.filter((o) => o.state !== 'paid').map((o) => h('div', { class: 'li' }, ti(I.coin, o.state === 'late' ? 'var(--tomato-d)' : 'var(--amber-d)'), h('span', { style: 'flex:1' }, o.label), h('b', null, money(s, o.amount - o.done)), h('small', { class: 'muted' }, o.state === 'late' ? 'LATE' : '')))),
      m.obligations.some((o) => o.state !== 'paid') ? h('p', { class: 'muted small' }, 'Pay at the manor house.') : h('p', { class: 'muted small' }, 'You owe the manor nothing right now.')),
    realmPanel(),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--rose-d)'), h('h3', null, 'Who’s who')),
      h('div', { class: 'list' }, roles.map(([id, role]) => { const o = person(S(), id); if (!o) return null; return personRow(o, role); }))));
}
function goodPriceUI(id: string): number { const s = S(); return marketGoods(s, M(s).market).find((g) => g.id === id)?.buy ?? 0; }

function personRow(o: Person, role?: string): HTMLElement {
  const s = S(); const p = P();
  const r = p.rels[o.id];
  const lock = marryLock(s, p, o);
  return h('div', { class: 'li' }, h('span', { class: 'pf mini', html: avatarSvg(o, ageOf(s, o), { size: 40, dead: !o.alive }) }),
    h('div', { style: 'flex:1;min-width:0' }, h('b', null, fullName(o)), h('div', { class: 'muted small' }, `${role ?? o.trade ?? ''} · ${o.alive ? ageOf(s, o) : `died ${(o.deathYear ?? 0) > 0 ? o.deathYear : `${1 - (o.deathYear ?? 0)} BC`}`}${r ? ` · ${r.kind} · fondness ${r.aff}` : ''}`)),
    o.alive ? btn('Talk', () => talkDialog(o.id), { cls: 'small', icon: svg(I.chat) }) : null,
    o.alive && r && (r.kind === 'partner' || r.aff >= 70) && !lock ? btn('Marry', () => act(() => marry(s, p, o.id), { title: 'A wedding' }), { cls: 'small primary', icon: svg(I.rings) }) : null);
}

export function medPeopleScreen(): HTMLElement {
  const s = S(); const p = P();
  const hh = household(s, p).filter((x) => x !== p);
  const known = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x && !hh.includes(x));
  return h('div', { class: 'screen stack' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.home, 'var(--teal-d)'), h('h3', null, 'Your household')), hh.length ? h('div', { class: 'list' }, hh.map((o) => personRow(o))) : h('p', { class: 'muted' }, 'You live alone.')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.people, 'var(--rose-d)'), h('h3', null, 'People of the village')),
      h('p', { class: 'muted small' }, 'Talk to people to learn the news, court, borrow, make promises — they remember. Marriage needs real affection, and the Church of the time only weds a man and a woman.'),
      h('div', { class: 'list' }, known.filter((o) => o.alive).sort((a, b) => (p.rels[b.id]?.aff ?? 0) - (p.rels[a.id]?.aff ?? 0)).map((o) => personRow(o)))),
    h('details', { class: 'panel collapsible' }, h('summary', { class: 'panel-head', style: 'cursor:pointer;list-style:none' }, ti(I.tomb, 'var(--slate-d)'), h('h3', null, 'In the churchyard')),
      h('div', { class: 'list' }, known.filter((o) => !o.alive).map((o) => personRow(o)))));
}

function marketDialog(smith = false): void {
  const s = S(); const p = P();
  const mk = currentMarket(s);
  if (!mk) { toast('There is no market here today.', 'bad'); return; }
  const name = here(s) === 'town' ? 'town' : 'village';
  const goods = marketGoods(s, mk, smith);
  const body = h('div', { class: 'stack' },
    h('p', { class: 'muted small' }, `Your purse: ${money(s, p.cash)}. You can sell anything you have at home; traders’ coin is limited (${money(s, mk.cash)} today).`),
    h('div', { class: 'list' }, goods.map((g) => { const have = stock(s, p, g.id); return h('div', { class: 'li' }, h('div', { style: 'flex:1;min-width:0' }, h('b', null, g.name), h('div', { class: 'muted small' }, `stock ${g.stock} · you have ${have}`)),
      btn(`Buy ${money(s, g.buy)}`, () => { act(() => marketBuy(s, p, name, g.id, 1), { quiet: true }); sfx('money'); refresh(); }, { cls: 'small', disabled: g.stock < 1 ? 'Sold out' : p.cash < g.buy ? 'Not enough coin' : false }),
      btn(`Sell ${money(s, g.sell)}`, () => { act(() => marketSell(s, p, name, g.id, 1), { quiet: true }); sfx('money'); refresh(); }, { cls: 'small', disabled: have < 1 ? 'You have none' : false })); })));
  let close = () => {};
  const refresh = () => { close(); marketDialog(smith); };
  close = modal({ title: smith ? 'The smith’s wares' : name === 'town' ? 'Kingsford market' : `${M(s).village} market`, icon: I.store, iconColour: 'var(--amber-d)', wide: true, body, actions: [{ label: 'Done' }] });
}

function beastsDialog(): void {
  const s = S(); const p = P();
  const mine = Object.values(M(s).beasts).filter((b) => b.owner === p.id);
  let close = () => {};
  const again = () => { close(); beastsDialog(); };
  const body = h('div', { class: 'stack' },
    h('h4', null, 'Buy'), h('div', { class: 'list' }, SPECIES.map((sp) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, sp.name, h('small', { class: 'muted' }, ` · lives ~${sp.life} yrs${sp.work ? ` · works the ${sp.work}` : ''}`)), btn(`Buy ${money(s, beastPrice(s, sp.id, 'buy'))}`, () => { act(() => buyBeast(s, p, sp.id), { quiet: true }); again(); }, { cls: 'small', disabled: p.cash < beastPrice(s, sp.id, 'buy') ? 'Not enough coin' : false })))),
    h('h4', null, 'Sell'), mine.length ? h('div', { class: 'list' }, mine.map((b) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, `${b.name} (${SPECIES_BY_ID[b.sp]!.name.toLowerCase()}, ${ageOf2(s, b)} yr)`), btn('Sell', () => { act(() => sellBeast(s, p, b.id), { quiet: true }); again(); }, { cls: 'small' })))) : h('p', { class: 'muted' }, 'Nothing to sell.'));
  close = modal({ title: 'Livestock', icon: I.paw, iconColour: 'var(--amber-d)', wide: true, body, actions: [{ label: 'Done' }] });
}

function chatDialog(): void {
  const s = S(); const p = P();
  const people = Object.keys(p.rels).map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive && ageOf(s, x) >= 10 && !household(s, p).includes(x));
  const here2 = people.slice(0, 40).sort(() => 0).filter((_, i) => (i + M(s).doy) % 3 === 0).slice(0, 6);
  modal({ title: 'Who is about', icon: I.chat, body: here2.length ? h('div', { class: 'list' }, here2.map((o) => h('div', { class: 'li' }, h('span', { style: 'flex:1' }, `${fullName(o)} — ${o.trade ?? ''}`), btn('Talk', () => talkDialog(o.id), { cls: 'small', icon: svg(I.chat) })))) : 'Nobody you know is about.', actions: [{ label: 'Leave' }] });
}

export function medNewLifeDialog(): void {
  const f = { first: '', gender: 'male' as 'male' | 'female', start: 'young' as 'young' | 'married' | 'newborn', history: 'historical' as 'historical' | 'alternate' };
  const sel = (label: string, opts: [string, string][], on: (v: string) => void) => h('label', { class: 'field' }, h('span', null, label), (() => { const e = h('select', null, opts.map(([v, t]) => h('option', { value: v }, t))) as HTMLSelectElement; e.onchange = () => on(e.value); return e; })());
  const nameIn = h('input', { type: 'text', placeholder: 'Leave blank for a name of the period', maxlength: '20' }) as HTMLInputElement;
  const body = h('div', { class: 'stack' },
    h('p', null, 'England, Lady Day 1340. A village of the manor of Ashby: three open fields, a mill, a church, a lord who expects his rent and his labour. You hold eight acres, a croft, a cow and a few beasts — and your family depends on you.'),
    h('p', { class: 'muted small' }, 'Days, not years: work takes hours, food must be grown, bought or gathered, rent falls due on the quarter days. A routine can run the days for you. No modern technology, money or jobs exist here.'),
    h('label', { class: 'field' }, h('span', null, 'Name'), nameIn),
    sel('Gender', [['male', 'Man'], ['female', 'Woman']], (v) => { f.gender = v as 'male' | 'female'; }),
    sel('Start', [['young', 'Aged 18, newly inherited the holding'], ['married', 'Aged 25, married'], ['newborn', 'Born into the village (childhood passes quickly)']], (v) => { f.start = v as typeof f.start; }),
    sel('History', [['historical', 'Historical — events follow the record (the Black Death arrives in 1348)'], ['alternate', 'Alternate history — events may unfold differently']], (v) => { f.history = v as typeof f.history; }));
  modal({ title: 'Medieval Life', icon: I.crown, iconColour: 'var(--sun-d)', wide: true, body, actions: [{ label: 'Cancel' }, { label: 'Begin', cls: 'primary', onClick: () => {
    const s = newMedievalGame({ ...(nameIn.value.trim() ? { first: nameIn.value.trim().slice(0, 20) } : {}), gender: f.gender, start: f.start, history: f.history });
    startGame(s);
    app.screen = 'day';
    app.render();
  } }] });
}

export function medHudMeters(): HTMLElement[] {
  const p = P();
  const n = p.needs ?? { food: 0, drink: 0, energy: 0, warmth: 0, clean: 0 };
  return [meter('Food', Math.round(n.food), I.chef, 'var(--amber-d)'), meter('Energy', Math.round(n.energy), I.bolt, 'var(--sun-d)'), meter('Warmth', Math.round(n.warmth), I.fire, 'var(--tomato-d)')];
}
export function medHeader(): string {
  const s = S(); const d = medDate(s);
  return `${d.label} · ${hourLabel(M(s).hour)} · ${weatherText(M(s).weather)}`;
}
export { player };
