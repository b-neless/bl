// Character sheet: portrait, personality, statistics, skills and profile.
import { reputationOf, repLabel, repItems } from '../../engine/reputation.js';
import { HABITS, HABIT_KEYS, habitLevel, LEVEL_LABEL } from '../../engine/habits.js';
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, money, netWorth, relLabel } from '../../engine/core.js';
import { highestDegree, degreeText } from '../../engine/education.js';
import { jobTitle } from '../../engine/career.js';
import { sandboxEdit } from '../../engine/sim.js';
import { TRAIT_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, btn, ti, art, meter, yr } from '../dom.js';
import { I, STAT_ICON } from '../icons.js';
import { app, S, P, act, go } from '../app.js';
import { avatarSvg, exprFor, MOOD_BG } from '../avatar.js';
import { flagSvg, skylineArt } from '../art.js';
import { stageFor } from '../classify.js';

const TRAIT_ICONS = [I.heart, I.flame, I.star, I.bulb, I.leaf, I.shield, I.bolt, I.halo, I.smile, I.gem, I.music, I.eye];
const TRAIT_COLS = ['var(--rose-d)', 'var(--coral)', 'var(--sun-d)', 'var(--sky-d)', 'var(--mint-d)', 'var(--violet-d)', 'var(--teal-d)', 'var(--amber-d)'];
function hashN(s: string): number { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; }
export function traitBadge(id: string): HTMLElement {
  const t = TRAIT_BY_ID[id];
  const n = hashN(id);
  return h('span', { class: 'trait', title: t?.desc ?? '' }, ti(TRAIT_ICONS[n % TRAIT_ICONS.length]!, TRAIT_COLS[(n >> 3) % TRAIT_COLS.length]!), t?.name ?? id);
}

export function coreMeters(p: Person): HTMLElement[] {
  const d = app.lastDiff;
  return [
    meter('Happiness', p.stats.happiness, STAT_ICON.happiness!, 'var(--sun-d)', { delta: d.happiness, title: 'How content you feel. Shapes health and relationships.' }),
    meter('Health', p.stats.health, STAT_ICON.health!, 'var(--tomato-d)', { delta: d.health, title: 'Physical health. Reaching zero is fatal.' }),
    meter('Smarts', p.stats.smarts, STAT_ICON.smarts!, 'var(--sky-d)', { delta: d.smarts, title: 'Intelligence. Helps school, careers and many decisions.' }),
    meter('Looks', p.stats.looks, STAT_ICON.looks!, 'var(--rose-d)', { delta: d.looks, title: 'Appearance. Matters in dating and some careers.' }),
  ];
}
export function extMeters(p: Person): HTMLElement[] {
  const d = app.lastDiff;
  return [
    meter('Fitness', p.ext.fitness, STAT_ICON.fitness!, 'var(--mint-d)', { delta: d.fitness, title: 'Physical conditioning. Fades without exercise.' }),
    meter('Stress', p.ext.stress, STAT_ICON.stress!, 'var(--violet-d)', { invert: true, delta: d.stress, title: 'High stress harms health and can cause burnout.' }),
    meter('Confidence', p.ext.confidence, STAT_ICON.confidence!, 'var(--coral)', { delta: d.confidence, title: 'Self-assurance in social and professional situations.' }),
    meter('Discipline', p.ext.discipline, STAT_ICON.discipline!, 'var(--teal-d)', { delta: d.discipline, title: 'Ability to stick at things. Boosts study and work.' }),
    meter('Karma', p.ext.karma, STAT_ICON.karma!, 'var(--sun-d)', { delta: d.karma, title: 'Your moral record.' }),
    meter('Fame', p.ext.fame, STAT_ICON.fame!, 'var(--amber-d)', { delta: d.fame, title: 'How well known you are.' }),
  ];
}

export function characterScreen(): HTMLElement {
  const s = S();
  const p = P();
  const age = ageOf(s, p);
  const c = country(p.country);
  const deg = highestDegree(p);
  const st = stageFor(age);
  const facts: [string, string, string, string][] = [
    [I.cake, 'var(--rose-d)', 'Born', `${yr(p.birthYear)} · age ${age}`],
    [I.home, 'var(--teal-d)', 'Lives in', p.home.label || '—'],
    [I.cap, 'var(--sky-d)', 'Education', p.edu.current ? `Studying at ${p.edu.current.school}` : deg ? degreeText(deg) : 'None yet'],
    [I.work, 'var(--amber-d)', 'Occupation', jobTitle(p) || (p.flags.retired ? 'Retired' : age < 18 ? 'Student' : 'Unemployed')],
    [I.chart, 'var(--sun-d)', 'Net worth', money(s, netWorth(s, p))],
    [I.up, 'var(--slate-d)', 'Height', `${p.look.height} cm`],
    [I.key, 'var(--violet-d)', 'Licences', p.licenses.length ? p.licenses.map((l) => ({ driver: 'Driving', boat: 'Boating', pilot: 'Pilot' } as Record<string, string>)[l] ?? l).join(', ') : 'None'],
    [I.piggy, 'var(--mint-d)', 'Family background', ['Struggling', 'Working class', 'Middle class', 'Affluent', 'Wealthy'][p.wealthClass] ?? '—'],
  ];
  const skills = Object.entries(p.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const sandbox = s.opts.mode === 'sandbox';
  const mood = exprFor(p.stats.happiness, !p.alive);
  const close = Object.entries(p.rels).filter(([, r]) => ['parent', 'spouse', 'partner', 'fiance', 'child', 'bestfriend', 'sibling'].includes(r.kind)).slice(0, 12);
  return h('div', { class: 'screen character' },
    h('div', { class: 'hero', style: `--mood:${MOOD_BG[mood]}` },
      h('span', { class: 'h-art', html: skylineArt(p.country) }),
      h('span', { class: 'h-portrait', html: avatarSvg(p, age, { size: 128, dead: !p.alive }) }),
      h('div', { class: 'h-main' },
        h('h1', null, fullName(p)),
        h('div', { class: 'h-sub row' }, h('span', { html: flagSvg(p.country, 20) }), `${c.demonym} · ${p.gender === 'male' ? 'Male' : p.gender === 'female' ? 'Female' : 'Non-binary'} · ${st.name} · Generation ${s.generation}`),
        h('div', { class: 'chips' }, p.traits.map((t) => traitBadge(t))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.pulse, 'var(--tomato-d)'), h('h3', null, 'Core stats')), coreMeters(p)),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.flame, 'var(--coral)'), h('h3', null, 'Character')), extMeters(p))),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.user, 'var(--sky-d)'), h('h3', null, 'Profile')),
      h('div', { class: 'kv' }, facts.map(([ic, col, k, v]) => h('div', null, ti(ic, col, 's'), h('div', null, h('small', null, k), h('strong', null, v)))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.star, 'var(--sun-d)'), h('h3', null, 'Skills'), h('span', { class: 'muted' }, skills.length ? `${skills.length} learned` : '')),
        skills.length ? skills.map(([k, v]) => h('div', { class: 'skill-row', title: `${v}/100` }, h('b', null, k), h('span', { class: 'pips', 'aria-label': `${k} level ${Math.ceil(v / 20)} of 5` }, [1, 2, 3, 4, 5].map((i) => h('i', { class: v >= i * 20 - 10 ? 'on' : '' }))))) : h('p', { class: 'muted' }, 'Practise hobbies in Activities to build skills.')),
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, 'Closest people')),
        close.length ? h('div', { class: 'people-row' }, close.map(([id, r]) => {
          const o = s.people[id];
          if (!o) return null;
          return h('button', { class: 'mini-person', onclick: () => { app.profileId = id; go('people'); } }, h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 48, dead: !o.alive, mood: o.rels[p.id]?.aff }) }), h('span', null, o.first), h('small', null, relLabel(p, o, r.kind)));
        })) : h('p', { class: 'muted' }, 'Nobody close yet.'))),
    p.justice.record.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.gavel, '#3B5174'), h('h3', null, 'Criminal record')), h('div', { class: 'list' }, p.justice.record.map((r) => h('div', { class: 'list-item' }, h('span', { class: 'li-main' }, h('strong', null, r.crime), h('small', null, `${r.year} · ${r.outcome}`)))))) : null,
    s.era === 'modern' ? lifePanels() : null,
    sandbox ? sandboxPanel() : null,
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.globe, 'var(--sky-d)'), h('h3', null, `${p.city}, ${c.name}`), btn('About this country', () => go('world'), { cls: 'small' })), art(skylineArt(p.country), '')));
}

function sandboxPanel(): HTMLElement {
  const fields: [string, string][] = [['happiness', 'Happiness'], ['health', 'Health'], ['smarts', 'Smarts'], ['looks', 'Looks'], ['fitness', 'Fitness'], ['stress', 'Stress'], ['fame', 'Fame'], ['karma', 'Karma'], ['cash', 'Cash (minor units)']];
  return h('div', { class: 'panel sandbox' }, h('div', { class: 'panel-head' }, ti(I.gear, 'var(--violet-d)'), h('h3', null, 'Sandbox editor'), h('span', { class: 'muted' }, 'Achievements are paused in sandbox lives')),
    h('div', { class: 'grid3' }, fields.map(([k, label]) => {
      const inp = h('input', { type: 'number', 'aria-label': label, value: String(k === 'cash' ? P().cash : (P().stats as unknown as Record<string, number>)[k] ?? (P().ext as unknown as Record<string, number>)[k] ?? 0) });
      return h('label', { class: 'field' }, label, h('div', { class: 'row' }, inp, btn('Set', () => act(() => sandboxEdit(S(), k, Number(inp.value)), { quiet: true }), { cls: 'small' })));
    })),
    h('h4', null, 'Economy'), h('div', { class: 'actions' }, ['Boom', 'Growth', 'Slowdown', 'Recession'].map((x, i) => btn(x, () => act(() => sandboxEdit(S(), 'econ', i === 0 ? 0 : i), { quiet: true }), { cls: 'small' }))));
}

/** Reputation, habits and mental health: what follows you around. */
function lifePanels(): HTMLElement {
  const s = S(); const p = P();
  const rep = reputationOf(s, p);
  const items = repItems(s, p);
  const habits = HABIT_KEYS.map((k) => [k, p.habits?.[k]] as const).filter(([, hb]) => hb && hb.dep >= 5);
  const mental = p.conditions.filter((c) => (c.id === 'depression' || c.id === 'anxiety'));
  return h('div', { class: 'grid2' },
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.megaphone, 'var(--violet-d)'), h('h3', null, 'Reputation'), h('span', { class: `muted rep-label ${rep < -15 ? 'bad' : rep >= 18 ? 'good' : ''}` }, repLabel(rep))),
      h('div', { class: 'rep-bar', title: `${rep}` }, h('i', { style: `left:${(rep + 100) / 2}%` })),
      items.length ? h('ul', { class: 'rep-list' }, items.map((x) => h('li', { class: x.good ? 'good' : 'bad' }, `${x.good ? '👍' : '👎'} People know you ${x.text} (${x.y})`))) : h('p', { class: 'muted' }, 'Nobody is talking about you. Yet.'),
      h('p', { class: 'muted small' }, 'Employers, new people and dates take your reputation into account. Old news fades; fame makes it louder.')),
    h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.pulse, 'var(--tomato-d)'), h('h3', null, 'Habits & mind')),
      habits.length ? h('div', { class: 'habit-list' }, habits.map(([k, hb]) => h('div', { class: `habit ${habitLevel(hb)}` }, h('b', null, HABITS[k].name), h('span', null, LEVEL_LABEL[habitLevel(hb)] + (hb!.recovering !== undefined ? ' · in recovery' : '')), h('div', { class: 'bar' }, h('i', { style: `width:${hb!.dep}%` }))))) : h('p', { class: 'muted' }, 'No habits to speak of.'),
      mental.length ? h('ul', { class: 'rep-list' }, mental.map((c) => h('li', { class: 'bad' }, `${c.id === 'depression' ? 'Depression' : 'Anxiety'}${c.diagnosed ? '' : ' (not diagnosed — see a doctor)'} · ${c.severity >= 50 ? 'severe' : c.severity >= 25 ? 'moderate' : 'mild'}${p.mind?.meds ? ' · on medication' : ''}`))) : null,
      habits.length || mental.length ? btn('Get help', () => go('activities', 'Health'), { cls: 'small' }) : null));
}
