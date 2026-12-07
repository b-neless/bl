import { emojiOf, phoneUI } from '../emoji.js';
// Activity library and health centre.
import { ageOf, money } from '../../engine/core.js';
import { ACTIVITIES, activityLock, runActivity, type Activity } from '../../engine/activities.js';
import { treat, treatmentCost } from '../../engine/health.js';
import { CONDITION_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, bar, btn, svg, ti, art, meter } from '../dom.js';
import { I, STAT_ICON } from '../icons.js';
import { app, S, P, act, modal, go } from '../app.js';
import { playMinigame } from '../minigames.js';
import { datingPicker } from './people.js';
import { eventArt, itemArt, placeArt } from '../art.js';

export const CAT_META: Record<string, [string, string, () => string, string]> = {
  'Mind & Body': ['var(--mint-d)', I.dumbbell, () => eventArt('recovery'), 'Train body and mind'],
  Health: ['var(--tomato-d)', I.health, () => eventArt('health'), 'Doctors, dentists, therapy'],
  Appearance: ['var(--rose-d)', I.mirror, () => itemArt('suit', 'Clothing'), 'Hair, style and self-care'],
  Entertainment: ['var(--violet-d)', I.mask, () => eventArt('fame'), 'Shows, games and nights out'],
  Social: ['var(--sky-d)', I.people, () => eventArt('social'), 'Meet people, give back'],
  Love: ['var(--rose)', I.heart, () => eventArt('love'), 'Romance and family'],
  Travel: ['#2B8FD9', I.plane, () => eventArt('travel'), 'Holidays and new countries'],
  'Food & Hobbies': ['var(--amber-d)', I.palette, () => itemArt('easel', 'Hobby'), 'Cook, create and collect'],
  Licences: ['var(--teal-d)', I.key, () => eventArt('school'), 'Drive, sail and fly'],
  Money: ['var(--sun-d)', I.dice, () => eventArt('lottery'), 'Lottery and casino games'],
  Pets: ['var(--amber)', I.paw, () => eventArt('pet'), 'Adopt a companion'],
  Crime: ['#3B5174', I.mask, () => eventArt('crime'), 'Risky and illegal'],
  'Special Careers': ['var(--violet-d)', I.star, () => eventArt('fame'), 'Fame, sport, politics'],
  Supernatural: ['#5B3A8C', I.fang, () => eventArt('vampire'), 'Things that go bump'],
};
const meta = (c: string) => CAT_META[c] ?? ['var(--coral)', I.spark, () => eventArt('party'), ''] as [string, string, () => string, string];

function allowed(cat: string): boolean { const s = S(); return (cat !== 'Crime' || s.opts.crime) && (cat !== 'Supernatural' || !!s.opts.supernatural); }

export function activitiesScreen(): HTMLElement {
  const s = S(); const p = P();
  const q = (app.query.act ?? '').toLowerCase();
  const cat = app.tab.activities ?? '';
  const favs = new Set((app.query.favs ?? '').split(',').filter(Boolean));
  const cats = [...new Set(ACTIVITIES.map((a) => a.cat))].filter(allowed);
  const search = h('input', { type: 'search', id: 'act-search', placeholder: 'Search activities…', value: app.query.act ?? '', 'aria-label': 'Search activities', oninput: (e: Event) => { app.query.act = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('act-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  const grid = (list: Activity[]) => list.length ? h('div', { class: 'act-grid' }, list.map((a) => activityTile(a, favs.has(a.id)))) : h('div', { class: 'panel empty' }, art(eventArt('social'), 'round'), h('p', null, `Nothing matches${ageOf(s, p) < 5 ? ' — most activities unlock as you grow up' : ''}.`));
  if (q) {
    const list = ACTIVITIES.filter((a) => allowed(a.cat) && (a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)));
    return h('div', { class: 'screen' }, h('div', { class: 'toolbar' }, search), grid(list));
  }
  if (cat && cat !== '★') {
    const [c, ic, artFn, blurb] = meta(cat);
    const list = ACTIVITIES.filter((a) => a.cat === cat && allowed(a.cat));
    return h('div', { class: 'screen' },
      h('button', { class: 'back', onclick: () => go('activities', '') }, svg(I.back), 'All activities'),
      h('div', { class: 'hero tinted', style: `--c:${c}` }, h('span', { class: 'art round', style: 'width:96px;height:96px', html: artFn() }), h('div', { class: 'h-main' }, h('h1', null, cat), h('p', { class: 'h-sub' }, `${blurb} · ${list.length} activities`)), ti(ic, c, 'xl')),
      grid(list));
  }
  const favList = ACTIVITIES.filter((a) => favs.has(a.id) && allowed(a.cat));
  return h('div', { class: 'screen' },
    h('div', { class: 'toolbar' }, search),
    favList.length ? [h('div', { class: 'section-title' }, ti(I.star, 'var(--sun-d)', 's'), h('h3', null, 'Favourites')), grid(favList)] : null,
    h('div', { class: 'section-title' }, ti(I.grid, 'var(--violet-d)', 's'), h('h3', null, 'Categories'), h('span', { class: 'muted' }, 'Pick something to do this year')),
    h('div', { class: 'shelf' }, cats.map((c) => {
      const [col, ic, artFn, blurb] = meta(c);
      const n = ACTIVITIES.filter((a) => a.cat === c).length;
      const open = ACTIVITIES.filter((a) => a.cat === c && !activityLock(s, p, a)).length;
      return h('button', { class: 'cat-card', style: `--c:${col}`, onclick: () => go('activities', c) },
        h('span', { class: 'cc-art', html: artFn() }),
        h('span', { class: 'cc-body' }, h('span', { class: 'cc-ic' }, phoneUI() ? h('span', { class: 'cc-emo' }, emojiOf(ic) ?? '✨') : svg(ic)), h('b', null, c), h('small', null, blurb), h('small', null, `${open}/${n} available`)));
    })));
}

function activityTile(a: Activity, fav: boolean): HTMLElement {
  const s = S(); const p = P();
  const lock = activityLock(s, p, a);
  const used = s.yearUse['act:' + a.id] ?? 0;
  const [col, ic] = meta(a.cat);
  const tile = h('div', { class: `act ${lock ? 'locked' : ''}`, role: 'button', tabindex: '0', title: lock ?? a.desc, style: `--c:${col}`, 'aria-disabled': lock ? 'true' : undefined },
    ti(a.minigame ? I.dice : ic, col),
    h('b', null, a.label), h('small', null, lock ?? a.desc),
    h('span', { class: 'row', style: 'gap:4px;margin-top:auto' }, a.minigame ? h('span', { class: 'badge' }, 'Mini-game') : null, used ? h('span', { class: 'chip' }, `×${used} this year`) : null, lock ? h('span', { class: 'chip' }, svg(I.lock), 'Locked') : null),
    h('button', { class: `fav ${fav ? 'on' : ''}`, 'aria-label': fav ? 'Remove favourite' : 'Add favourite', title: 'Favourite', onclick: (e: MouseEvent) => { e.stopPropagation(); const set = new Set((app.query.favs ?? '').split(',').filter(Boolean)); if (set.has(a.id)) set.delete(a.id); else set.add(a.id); app.query.favs = [...set].join(','); try { localStorage.setItem('bl.favs', app.query.favs); } catch { /* ignore */ } app.render(); } }, fav ? '★' : '☆'));
  tile.addEventListener('click', () => startActivity(a));
  tile.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); startActivity(a); } });
  return tile;
}

export function startActivity(a: Activity, arg?: string): void {
  const s = S(); const p = P();
  const lock = activityLock(s, p, a);
  const [col, ic, artFn] = meta(a.cat);
  const theme = { c: col, icon: ic, art: artFn(), tag: a.cat };
  if (lock) { modal({ title: a.label, body: lock, icon: I.lock, iconColour: 'var(--slate-d)' }); return; }
  if (a.options && arg === undefined) {
    const opts = a.options(s, p);
    modal({ title: a.label, icon: ic, iconColour: col, body: h('div', { class: 'list' }, opts.map((o) => h('button', { class: `list-item ${o.locked ? 'locked' : ''}`, onclick: () => { if (o.locked) return; document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); startActivity(a, o.id); } }, h('span', { class: 'li-main' }, h('strong', null, o.label), o.detail || o.locked ? h('small', null, o.locked ?? o.detail ?? '') : null), svg(o.locked ? I.lock : I.next)))), actions: [{ label: 'Cancel' }] });
    return;
  }
  if (a.minigame === 'blackjack' || a.minigame === 'roulette') { playMinigame(a.minigame, () => act(() => runActivity(s, p, a.id, arg, 0))); return; }
  if (a.minigame) { playMinigame(a.minigame, (score) => act(() => runActivity(s, p, a.id, arg, score), { title: a.label, theme })); return; }
  const out = act(() => runActivity(s, p, a.id, arg), { title: a.label, quiet: false, theme });
  if (out?.minigame?.startsWith('dating:')) setTimeout(() => datingPicker(out.minigame!.slice(7).split(',')), 50);
}

// ------------------------------------------------------------ health
export function healthScreen(): HTMLElement {
  const s = S(); const p = P();
  const c = country(p.country);
  const conds = p.conditions;
  const care = c.universalHealth ? 'Universal public healthcare — treatment is heavily subsidised.' : p.flags.insured ? 'Private health insurance covers 80% of treatment.' : 'No universal healthcare and no insurance — treatment is expensive.';
  const d = app.lastDiff;
  return h('div', { class: 'screen' },
    h('div', { class: 'feature', style: 'margin-bottom:14px' }, art(placeArt('hospital')),
      h('div', { class: 'f-body' }, h('h2', null, 'Health centre'), h('p', { class: 'muted' }, `${c.name}: ${care}`),
        meter('Health', p.stats.health, STAT_ICON.health!, 'var(--tomato-d)', { delta: d.health }),
        meter('Happiness', p.stats.happiness, STAT_ICON.happiness!, 'var(--sun-d)', { delta: d.happiness }),
        meter('Fitness', p.ext.fitness, STAT_ICON.fitness!, 'var(--mint-d)', { delta: d.fitness }),
        meter('Stress', p.ext.stress, STAT_ICON.stress!, 'var(--violet-d)', { invert: true, delta: d.stress }))),
    h('div', { class: 'section-title' }, ti(I.health, 'var(--tomato-d)', 's'), h('h3', null, 'Care & treatment')),
    h('div', { class: 'act-grid' }, ACTIVITIES.filter((a) => a.cat === 'Health').map((a) => activityTile(a, false))),
    h('div', { class: 'section-title' }, ti(I.pill, 'var(--violet-d)', 's'), h('h3', null, 'Conditions'), h('span', { class: 'muted' }, conds.length ? `${conds.length} on record` : '')),
    h('div', { class: 'panel' }, conds.length ? conds.map((cd) => {
      const def = CONDITION_BY_ID[cd.id]!;
      if (!cd.diagnosed) return h('div', { class: 'cond' }, h('div', { class: 'cond-head' }, ti(I.warning, 'var(--amber-d)', 's'), h('strong', null, 'Undiagnosed symptoms')), h('p', { class: 'muted' }, 'Something is not right. See a doctor for a diagnosis.'), btn('See a doctor', () => { const a = ACTIVITIES.find((x) => x.id === 'doctor'); if (a) startActivity(a); }, { cls: 'small primary' }));
      const std = treatmentCost(s, p, def.treatCost);
      return h('div', { class: 'cond' }, h('div', { class: 'cond-head' }, ti(I.pill, def.kind === 'acute' ? 'var(--tomato-d)' : def.kind === 'mental' ? 'var(--violet-d)' : 'var(--amber-d)', 's'), h('strong', null, def.name), h('span', { class: `pill ${def.kind}` }, def.kind)),
        h('p', { class: 'muted small' }, `${def.desc} Since ${cd.since}.`),
        h('div', { class: 'row' }, h('span', { class: 'small muted', style: 'width:64px' }, 'Severity'), bar(100 - cd.severity, { tone: cd.severity > 66 ? 'low' : cd.severity > 33 ? 'mid' : 'good', label: 'Severity' }), h('b', { class: 'num' }, String(cd.severity))),
        h('div', { class: 'actions', style: 'margin-top:8px' },
          btn(`Treatment · ${money(s, std)}`, () => act(() => treat(s, p, cd.id, 'standard'), { icon: I.health }), { cls: 'small primary' }),
          btn(`Specialist · ${money(s, treatmentCost(s, p, def.treatCost * 2.5))}`, () => act(() => treat(s, p, cd.id, 'specialist'), { icon: I.health }), { cls: 'small' }),
          btn('Alternative remedy', () => act(() => treat(s, p, cd.id, 'alternative'), { icon: I.health }), { cls: 'small', title: 'Cheap, rarely effective.' })));
    }) : h('div', { class: 'empty' }, art(eventArt('recovery'), 'round'), h('p', null, 'No known health conditions. Regular check-ups catch problems early.')),
      h('p', { class: 'disclaimer' }, 'Medical content in BL is a simplified game model, not real medical advice.')));
}
