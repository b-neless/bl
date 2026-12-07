// The days of a trip: the city's districts and sights, the weather, who you're
// with and what to do with this morning or evening. Rules: src/engine/trip.ts.
import { h, btn } from '../dom.js';
import { app, S, P, act } from '../app.js';
import { money } from '../../engine/core.js';
import { country } from '../../content/world.js';
import { KIND } from '../../content/cityguides.js';
import { tripView, visitSight, wander, restAtHotel, buyHere, autoTrip, finishTrip, eveningOnly } from '../../engine/trip.js';

export function tripScreen(): HTMLElement {
  const s = S(); const p = P();
  const v = tripView(s, p)!;
  const { t, weather: wx } = v;
  const dest = country(t.plan.country);
  const base = v.guide.districts.find((d) => d.id === t.base);
  const openD = app.query.trip_d ?? t.base;
  return h('div', { class: 'screen travel trip' },
    h('div', { class: 'panel trip-head' },
      h('div', { class: 'trip-title' }, h('span', { class: 'trip-pin' }, '📍'), h('div', null, h('h2', null, `${t.plan.city}`), h('span', { class: 'muted small' }, `${dest.name}${v.guide.generic ? '' : ' · city guide'}`))),
      h('div', { class: 'chips' },
        h('span', { class: 'chip on' }, v.over ? 'Last day over' : `Day ${t.day} of ${t.days} · ${t.slot === 'day' ? '☀️ daytime' : '🌙 evening'}`),
        h('span', { class: 'chip' }, `${wx.emoji} ${wx.label}, ${wx.temp}°C`),
        base ? h('span', { class: 'chip' }, `🏨 staying in ${base.name}`) : null,
        v.crew.length ? h('span', { class: 'chip' }, `with ${v.crew.map((o) => o.first).join(', ')}`) : null,
        h('span', { class: 'chip' }, `${t.seen.length} place${t.seen.length === 1 ? '' : 's'} so far`),
        h('span', { class: 'chip' }, `💳 ${money(s, p.cash)}`))),
    v.over
      ? h('div', { class: 'ju-banner' }, h('b', null, '🧳 That’s the trip. Time to go home.'), btn('Fly home', () => act(() => finishTrip(S(), P()), { title: 'Home again' }), { cls: 'primary' }))
      : h('div', { class: 'row wrap trip-actions' },
        btn('🛏️ Take it easy', () => act(() => restAtHotel(S(), P()), { title: t.plan.stay === 'luxury' ? 'By the pool' : 'A lazy day' }), { cls: 'small' }),
        btn('⏩ Let the rest of the trip unfold', () => act(() => { autoTrip(S(), P()); return finishTrip(S(), P()); }, { title: 'Home again' }), { cls: 'small' }),
        btn('✈️ Go home early', () => act(() => finishTrip(S(), P(), true), { title: 'Home early' }), { cls: 'small' })),
    v.goods ? h('div', { class: 'panel trip-shop' }, h('div', { class: 'panel-head' }, h('h3', null, `🛍️ For sale at ${v.goods.sight.name}`)),
      h('div', { class: 'actions' }, v.goods.goods.map((g) => btn(`${g.name} · ${money(s, g.cost)}`, () => act(() => buyHere(S(), P(), g.idx), { title: 'Bought' }), { cls: 'small', disabled: g.lock ?? false })))) : null,
    v.districts.map(({ d, sights }) => h('details', { class: 'panel trip-district', open: d.id === openD || undefined, ontoggle: (e: Event) => { if ((e.target as HTMLDetailsElement).open) app.query.trip_d = d.id; } },
      h('summary', null, h('div', { class: 'trip-dh' }, h('h3', null, d.name), h('span', { class: 'muted small' }, d.vibe)), h('span', { class: 'chip' }, `${sights.length} to see`)),
      v.over ? null : btn(`🚶 Wander around ${d.name}`, () => act(() => wander(S(), P(), d.id), { title: d.name }), { cls: 'small' }),
      h('div', { class: 'sight-grid' }, sights.map(({ x, lock, fee, seen, today }) => {
        const k = KIND[x.kind];
        const tags = [
          x.day ? '🚌 day trip' : eveningOnly(x) ? '🌙 evening' : k.evening === true ? 'day or evening' : null,
          (x.fame ?? 1) >= 3 ? '★ world-famous' : null,
          x.love ? '❤️ romantic' : null,
          x.wonder ? '🌍 New Seven Wonder' : null,
          today ? '✓ done this trip' : seen ? '✓ been before' : null,
        ].filter(Boolean) as string[];
        return h('button', { type: 'button', class: `sight-card ${lock ? 'locked' : ''} ${today ? 'done' : ''}`, disabled: (!!lock || v.over) || undefined, title: lock ?? '', onclick: () => act(() => visitSight(S(), P(), x.id), { title: x.name }) },
          h('span', { class: 'sc-emo' }, k.emoji),
          h('span', { class: 'sc-body' },
            h('b', null, x.name),
            h('span', { class: 'sc-note' }, x.note),
            h('span', { class: 'sc-meta' }, h('span', { class: 'sc-fee' }, fee ? money(s, fee) : 'Free'), ...tags.map((tg) => h('span', { class: 'sc-tag' }, tg))),
            lock ? h('span', { class: 'sc-lock' }, lock) : null));
      })))),
    h('p', { class: 'muted small', style: 'text-align:center' }, 'Travel, your room and meals are paid for. Sights, shows and shopping cost extra.'));
}
