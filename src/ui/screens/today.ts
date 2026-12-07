// Living today: the day-by-day view of modern life. The engine (src/engine/day.ts)
// decides everything; this shows the date, the weather, your needs and choices.
import { h, btn } from '../dom.js';
import { S, P, act, modal, ageUp, go, toast } from '../app.js';
import { dayView, dayAction, dayLock, endDay, SLOTS } from '../../engine/day.js';
import type { DayNeeds } from '../../engine/types.js';

const NEED: [keyof DayNeeds, string, string][] = [['food', 'Food', '🍞'], ['energy', 'Energy', '⚡'], ['social', 'Social', '💬'], ['fun', 'Fun', '🎉'], ['hygiene', 'Hygiene', '🧼']];

function afterDay(yearOver: boolean): void {
  if (!yearOver) return;
  modal({ title: 'Happy New Year! 🎆', body: 'You lived the whole year day by day. Time to turn the year.', dismissible: false, actions: [{ label: 'Turn the year', cls: 'primary', onClick: () => ageUp() }] });
}

export function todayScreen(): HTMLElement {
  const s = S(); const p = P();
  const lock = dayLock(s, p);
  if (lock) {
    return h('div', { class: 'screen today' }, h('div', { class: 'pa-locked' }, h('div', { class: 'pa-big' }, '📅'), h('h3', null, 'Live today'), h('p', null, lock),
      /events/.test(lock) ? btn('Respond to events', () => go('life'), { cls: 'primary' }) : null));
  }
  const v = dayView(s, p);
  const w = v.weather;
  return h('div', { class: 'screen today' },
    h('div', { class: 'td-head' },
      h('div', { class: 'td-date' }, h('b', null, v.date), h('small', null, `${v.weekday} · day ${v.doy} of 365 · ${w.season}`)),
      h('div', { class: 'td-wx', title: w.label }, h('span', { class: 'td-wx-e' }, w.emoji), h('span', null, h('b', null, `${w.temp}°C`), h('small', null, w.label)))),
    h('div', { class: 'td-needs' }, NEED.map(([k, label, e]) => {
      const val = v.needs[k];
      return h('div', { class: `td-need ${val < 25 ? 'low' : val < 50 ? 'mid' : ''}` }, h('span', null, `${e} ${label}`), h('div', { class: 'bar' }, h('i', { style: `width:${val}%` })), h('small', null, `${val}`));
    })),
    h('div', { class: 'td-slots' }, SLOTS.map((x, i) => h('span', { class: i < v.slotIndex ? 'done' : i === v.slotIndex ? 'here' : '' }, x))),
    h('h3', { class: 'td-q' }, `${v.slot}: what will you do?`),
    h('div', { class: 'td-opts' }, v.options.map((o) => h('button', {
      type: 'button', class: `td-opt ${o.locked ? 'locked' : ''}`, 'data-day': o.id, title: o.locked ?? o.desc,
      onclick: () => {
        if (o.locked) { modal({ title: o.label, body: o.locked, actions: [{ label: 'OK', cls: 'primary' }] }); return; }
        let r: ReturnType<typeof dayAction> | undefined;
        act(() => { r = dayAction(S(), P(), o.id); return ''; }, { quiet: true });
        if (r?.dayOver && r.text) toast(`🌙 ${r.text}`, 'neutral');
        afterDay(!!r?.yearOver);
      },
    }, h('span', { class: 'td-e' }, o.emoji), h('span', { class: 'td-t' }, h('b', null, o.label), h('small', null, o.locked ?? o.desc)), o.slots && o.slots > 1 ? h('i', { class: 'td-len' }, `${o.slots} parts`) : null))),
    v.today.length ? h('div', { class: 'td-log' }, h('h4', null, 'Today'), h('ul', null, v.today.map((t) => h('li', null, t)))) : null,
    h('div', { class: 'td-foot' },
      btn('🌙 Skip to bedtime', () => { let y = false; act(() => { const r = endDay(S(), P(), 7.5); y = r.yearOver; return ''; }, { quiet: true }); afterDay(y); }, { cls: 'small' }),
      h('small', { class: 'muted' }, 'Living day by day is optional — the + Age button still turns the whole year.')));
}
