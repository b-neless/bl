// Plan a trip: a world map, a destination, how you get there, how long, where
// you stay and who comes. Rules and prices: src/engine/travel.ts.
import { h, btn } from '../dom.js';
import { app, S, P, act } from '../app.js';
import { money } from '../../engine/core.js';
import { country } from '../../content/world.js';
import { travelLock, destinations, quote, MODES, STAYS, LENGTHS, hasPassport, getPassport, passportCost, leaveLeft, type Mode, type Stay, type Who, type TripPlan } from '../../engine/travel.js';
import { worldMapSvg } from '../worldmap.js';
import { startTrip, takeTrip } from '../../engine/trip.js';
import { tripScreen } from './trip.js';
import { hasWrittenGuide } from '../../content/cityguides.js';

const q = (k: string, d: string) => app.query[k] ?? d;
const set = (k: string, v: string) => { app.query[k] = v; app.render(); };

export function travelScreen(): HTMLElement {
  const s = S(); const p = P();
  if (s.trip) return tripScreen();
  const lock = travelLock(s, p);
  const dests = destinations(s, p);
  const dc = q('tr_c', dests.find((d) => d.country !== p.country)?.country ?? p.country);
  const dcountry = country(dc);
  const city = dcountry.cities.includes(q('tr_city', '')) ? q('tr_city', '') : dcountry.cities[0]!;
  const plan: TripPlan = { country: dc, city, mode: q('tr_m', 'flight') as Mode, nights: Number(q('tr_n', '7')), stay: q('tr_s', 'hotel') as Stay, who: q('tr_w', 'alone') as Who };
  const qt = quote(s, p, plan);
  const visited = new Set([p.country, ...Object.keys(p.visited ?? {})]);
  const seg = <T extends string>(key: string, items: [T, string][], cur: T) => h('div', { class: 'seg pa-seg' }, items.map(([id, label]) => h('button', { type: 'button', class: id === cur ? 'on' : '', onclick: () => set(key, id) }, label)));
  return h('div', { class: 'screen travel' },
    h('div', { class: 'tr-map', html: worldMapSvg({ home: [p.country, p.city], visited, dest: [dc, city] }) }),
    h('div', { class: 'tr-stats' },
      h('span', null, h('b', null, String(visited.size)), h('small', null, `of ${dests.length} countries`)),
      h('span', null, h('b', null, hasPassport(s, p) ? `to ${p.flags.passport}` : 'None'), h('small', null, 'Passport')),
      h('span', null, h('b', null, leaveLeft(s, p) >= 99 ? '—' : `${leaveLeft(s, p)} days`), h('small', null, 'Holiday left'))),
    !hasPassport(s, p) ? h('div', { class: 'ju-banner' }, h('b', null, '🛂 You need a passport to leave the country'), btn(`Get a passport (${money(s, passportCost(s, p))})`, () => act(() => getPassport(S(), P()), { title: 'Passport' }), { cls: 'small primary' })) : null,
    lock ? h('p', { class: 'pa-warn' }, lock) : null,
    h('div', { class: 'panel tr-plan' },
      h('div', { class: 'panel-head' }, h('h3', null, '🧳 Plan a trip')),
      h('label', { class: 'field' }, h('span', null, 'Where to?'),
        h('select', { onchange: (e: Event) => { app.query.tr_city = ''; set('tr_c', (e.target as HTMLSelectElement).value); } }, dests.map((d) => h('option', { value: d.country, selected: d.country === dc || undefined }, `${d.visited ? '✓ ' : ''}${d.name} · ${d.km.toLocaleString()} km`)))),
      h('label', { class: 'field' }, h('span', null, 'City'),
        h('select', { onchange: (e: Event) => set('tr_city', (e.target as HTMLSelectElement).value) }, dcountry.cities.filter((c) => !(dc === p.country && c === p.city)).map((c) => h('option', { value: c, selected: c === city || undefined }, `${c}${hasWrittenGuide(dc, c) ? ' 📖' : ''}${p.visited?.[dc]?.cities.includes(c) ? ' ✓' : ''}`)))),
      h('span', { class: 'tr-l' }, 'Getting there'), seg('tr_m', (Object.keys(MODES) as Mode[]).map((m) => [m, `${MODES[m].emoji} ${MODES[m].label}`] as [Mode, string]), plan.mode),
      h('span', { class: 'tr-l' }, 'How long'), seg('tr_n', LENGTHS.map((n) => [String(n), n === 2 ? 'Weekend' : n === 7 ? 'A week' : 'Two weeks'] as [string, string]), String(plan.nights)),
      h('span', { class: 'tr-l' }, 'Where you stay'), seg('tr_s', (Object.keys(STAYS) as Stay[]).map((k) => [k, STAYS[k].label] as [Stay, string]), plan.stay),
      h('span', { class: 'tr-l' }, 'Who’s coming'), seg('tr_w', [['alone', 'Just me'], ['partner', 'Partner'], ['family', 'Family'], ['friends', 'Friends']] as [Who, string][], plan.who),
      h('div', { class: 'tr-quote' },
        h('span', null, h('small', null, 'Distance'), h('b', null, `${qt.km.toLocaleString()} km`)),
        h('span', null, h('small', null, 'Journey'), h('b', null, `${qt.hours} h each way`)),
        h('span', null, h('small', null, 'Time difference'), h('b', null, qt.tz ? `${qt.tz} h` : 'None')),
        h('span', null, h('small', null, 'Travel'), h('b', null, money(s, qt.travel))),
        h('span', null, h('small', null, 'Stay'), h('b', null, money(s, qt.lodging))),
        h('span', null, h('small', null, 'Meals'), h('b', null, money(s, qt.food))),
        h('span', { class: 'tot' }, h('small', null, `Total · ${qt.people} ${qt.people > 1 ? 'people' : 'person'}`), h('b', null, money(s, qt.total)))),
      btn(qt.lock ?? `Book it — ${money(s, qt.total)}`, () => act(() => startTrip(S(), P(), plan), { title: `${plan.city}, ${dcountry.name}` }), { cls: 'primary block', disabled: qt.lock ?? false }),
      qt.lock ? null : btn('Book it and skip to the memories', () => act(() => takeTrip(S(), P(), plan), { title: `${plan.city}, ${dcountry.name}` }), { cls: 'small block' }),
      h('p', { class: 'muted small' }, '📖 cities have a full guide to their districts and sights; every other city has the basics.')),
    p.visited && Object.keys(p.visited).length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, '📍 Places you’ve been')),
      h('ul', { class: 'rep-list' }, Object.entries(p.visited).sort((a, b) => a[1].first - b[1].first).map(([cid, v]) => h('li', null, `${country(cid).name} — first in ${v.first}, ${v.trips} trip${v.trips > 1 ? 's' : ''}: ${v.cities.join(', ')}`)))) : null);
}
