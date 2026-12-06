// Activity library and health centre.
import { ageOf, money } from '../../engine/core.js';
import { ACTIVITIES, activityLock, runActivity, type Activity } from '../../engine/activities.js';
import { treat, treatmentCost } from '../../engine/health.js';
import { CONDITION_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, bar, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go } from '../app.js';
import { playMinigame } from '../minigames.js';
import { datingPicker } from './people.js';
import { statsPanel } from './life.js';

const CAT_ICON: Record<string, string> = { Supernatural: I.skull, 'Mind & Body': I.bolt, Health: I.health, Appearance: I.star, Entertainment: I.mask, Social: I.coffee, Love: I.heart, Travel: I.plane, 'Food & Hobbies': I.spark, Licences: I.key, Money: I.dice, Pets: I.paw, Crime: I.gavel, 'Special Careers': I.trophy };

export function activitiesScreen(): HTMLElement {
  const s = S(); const p = P();
  const q = (app.query.act ?? '').toLowerCase();
  const cat = app.tab.activities ?? '';
  const cats = [...new Set(ACTIVITIES.map((a) => a.cat))].filter((c) => (c !== 'Crime' || s.opts.crime) && (c !== 'Supernatural' || s.opts.supernatural));
  const favs = new Set((app.query.favs ?? '').split(',').filter(Boolean));
  const list = ACTIVITIES.filter((a) => (a.cat !== 'Crime' || s.opts.crime) && (a.cat !== 'Supernatural' || s.opts.supernatural) && (!q || a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)) && (!cat || a.cat === cat || (cat === '★' && favs.has(a.id))));
  const search = h('input', { type: 'search', id: 'act-search', placeholder: 'Search activities…', value: app.query.act ?? '', 'aria-label': 'Search activities', oninput: (e: Event) => { app.query.act = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('act-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  const byCat = new Map<string, Activity[]>();
  for (const a of list) { if (!byCat.has(a.cat)) byCat.set(a.cat, []); byCat.get(a.cat)!.push(a); }
  return h('div', { class: 'screen' },
    h('h1', null, 'Activities'),
    h('div', { class: 'toolbar' }, search),
    h('div', { class: 'tabs wrap', role: 'tablist' }, [['', 'All'], ['★', '★ Favourites'], ...cats.map((c) => [c, c])].map(([id, label]) => h('button', { class: `tab ${cat === id ? 'active' : ''}`, role: 'tab', onclick: () => go('activities', id!) }, label))),
    list.length ? [...byCat.entries()].map(([c, items]) => h('div', { class: 'card' }, h('h3', null, svg(CAT_ICON[c] ?? I.spark), c), h('div', { class: 'act-grid' }, items.map((a) => activityTile(a, favs.has(a.id)))))) : h('div', { class: 'card empty' }, svg(I.search), h('p', null, `No activities match your search${ageOf(s, p) < 5 ? ' — most activities unlock as you grow up' : ''}.`)));
}

function activityTile(a: Activity, fav: boolean): HTMLElement {
  const s = S(); const p = P();
  const lock = activityLock(s, p, a);
  const used = s.yearUse['act:' + a.id] ?? 0;
  return h('div', { class: `tile ${lock ? 'locked' : ''}` },
    h('button', { class: 'tile-main', title: lock ?? a.desc, onclick: () => startActivity(a) },
      h('strong', null, a.label), h('small', null, lock ?? a.desc), used ? h('span', { class: 'used' }, `×${used} this year`) : null, a.minigame ? h('span', { class: 'badge' }, 'Mini-game') : null),
    h('button', { class: `fav ${fav ? 'on' : ''}`, 'aria-label': fav ? 'Remove favourite' : 'Add favourite', title: 'Favourite', onclick: () => { const set = new Set((app.query.favs ?? '').split(',').filter(Boolean)); if (set.has(a.id)) set.delete(a.id); else set.add(a.id); app.query.favs = [...set].join(','); try { localStorage.setItem('bl.favs', app.query.favs); } catch { /* ignore */ } app.render(); } }, '★'));
}

export function startActivity(a: Activity, arg?: string): void {
  const s = S(); const p = P();
  const lock = activityLock(s, p, a);
  if (lock) { modal({ title: a.label, body: lock, icon: I.lock }); return; }
  if (a.options && arg === undefined) {
    const opts = a.options(s, p);
    modal({ title: a.label, body: h('div', { class: 'list' }, opts.map((o) => h('button', { class: `list-item ${o.locked ? 'locked' : ''}`, onclick: () => { if (o.locked) return; document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); startActivity(a, o.id); } }, h('span', { class: 'li-main' }, h('strong', null, o.label), o.detail || o.locked ? h('small', null, o.locked ?? o.detail ?? '') : null)))), actions: [{ label: 'Cancel' }] });
    return;
  }
  if (a.minigame === 'blackjack' || a.minigame === 'roulette') { playMinigame(a.minigame, () => act(() => runActivity(s, p, a.id, arg, 0))); return; }
  if (a.minigame) { playMinigame(a.minigame, (score) => act(() => runActivity(s, p, a.id, arg, score), { title: a.label })); return; }
  const out = act(() => runActivity(s, p, a.id, arg), { title: a.label, quiet: false });
  if (out?.minigame?.startsWith('dating:')) setTimeout(() => datingPicker(out.minigame!.slice(7).split(',')), 50);
}

// ------------------------------------------------------------ health
export function healthScreen(): HTMLElement {
  const s = S(); const p = P();
  const c = country(p.country);
  const conds = p.conditions;
  return h('div', { class: 'screen' },
    h('h1', null, 'Health'),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Wellbeing'), statsPanel(p),
        h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Fitness'), bar(p.ext.fitness), h('span', { class: 'stat-val' }, String(p.ext.fitness))),
        h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Stress'), bar(100 - p.ext.stress, { tone: p.ext.stress > 66 ? 'low' : p.ext.stress > 33 ? 'mid' : 'good' }), h('span', { class: 'stat-val' }, String(p.ext.stress))),
        h('p', { class: 'muted' }, `${c.name}: ${c.universalHealth ? 'universal public healthcare — treatment is heavily subsidised.' : p.flags.insured ? 'you have private health insurance (covers 80%).' : 'no universal healthcare and you are uninsured — treatment is expensive.'}`),
        h('div', { class: 'actions' }, ['doctor', 'dentist', 'optician', 'therapy', 'insurance', 'diet'].map((id) => { const a = ACTIVITIES.find((x) => x.id === id)!; const l = activityLock(s, p, a); return btn(a.label, () => startActivity(a), { disabled: l ?? false }); }))),
      h('div', { class: 'card' }, h('h3', null, 'Conditions'), conds.length ? h('div', { class: 'list' }, conds.map((cd) => {
        const def = CONDITION_BY_ID[cd.id]!;
        if (!cd.diagnosed) return h('div', { class: 'cond' }, h('strong', null, 'Undiagnosed symptoms'), h('p', { class: 'muted' }, 'Something is not right. See a doctor for a diagnosis.'));
        const std = treatmentCost(s, p, def.treatCost);
        return h('div', { class: 'cond' }, h('div', { class: 'cond-head' }, h('strong', null, def.name), h('span', { class: `pill ${def.kind}` }, def.kind)),
          h('p', { class: 'muted' }, `${def.desc} Since ${cd.since}.`),
          h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Severity'), bar(100 - cd.severity, { tone: cd.severity > 66 ? 'low' : cd.severity > 33 ? 'mid' : 'good' }), h('span', { class: 'stat-val' }, String(cd.severity))),
          h('div', { class: 'actions' },
            btn(`Treatment · ${money(s, std)}`, () => act(() => treat(s, p, cd.id, 'standard'), { icon: I.health })),
            btn(`Specialist · ${money(s, treatmentCost(s, p, def.treatCost * 2.5))}`, () => act(() => treat(s, p, cd.id, 'specialist'), { icon: I.health })),
            btn('Alternative remedy', () => act(() => treat(s, p, cd.id, 'alternative'), { icon: I.health }), { title: 'Cheap, rarely effective.' })));
      })) : h('p', { class: 'muted' }, 'No known health conditions. Regular check-ups catch problems early.'),
        h('p', { class: 'disclaimer' }, 'Medical content in BL is a simplified game model, not real medical advice.'))));
}
