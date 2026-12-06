// Life journal and character sheet.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, money, netWorth, relLabel } from '../../engine/core.js';
import { highestDegree, degreeText } from '../../engine/education.js';
import { jobTitle } from '../../engine/career.js';
import { sandboxEdit } from '../../engine/sim.js';
import { TRAIT_BY_ID } from '../../content/catalog.js';
import { country } from '../../content/world.js';
import { h, bar, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, go, modal } from '../app.js';
import { avatarSvg } from '../avatar.js';

let lastLen = 0;
export function journalScreen(): HTMLElement {
  const s = S();
  const p = P();
  const years = s.journal;
  const wrap = h('div', { class: 'journal', role: 'log', 'aria-live': 'polite', 'aria-label': 'Life journal' });
  const fresh = years.length > lastLen;
  lastLen = years.length;
  for (const y of years) {
    if (!y.lines.length && y !== years[years.length - 1]) continue;
    wrap.appendChild(h('section', { class: `year ${fresh && y === years[years.length - 1] ? 'fresh' : ''}` },
      h('header', { class: 'year-head' }, h('span', { class: 'age' }, `Age ${y.age}`), h('span', { class: 'yr' }, String(y.year))),
      y.lines.length ? h('ul', null, y.lines.map((l) => h('li', { class: `line ${l.tone ?? 'neutral'}` }, l.t))) : h('p', { class: 'quiet' }, 'A quiet year.')));
  }
  if (!p.alive) wrap.appendChild(h('div', { class: 'rip' }, svg(I.skull), h('p', null, `${p.first} died at ${ageOf(s, p)}.`), btn('View life summary', () => go('death'), { cls: 'primary' })));
  requestAnimationFrame(() => { const m = document.getElementById('main'); if (m) m.scrollTop = m.scrollHeight; });
  return wrap;
}

function statRow(label: string, value: number, key: string, invert = false, help = ''): HTMLElement {
  const d = app.lastDiff[key];
  return h('div', { class: 'stat-row', title: help },
    h('span', { class: 'stat-name' }, label),
    bar(invert ? 100 - value : value, { label, ...(invert ? { tone: value > 66 ? 'low' : value > 33 ? 'mid' : 'good' } : {}) }),
    h('span', { class: 'stat-val' }, String(value), d ? h('span', { class: `chg ${(d > 0) !== invert ? 'up' : 'down'}` }, `${d > 0 ? '+' : ''}${d}`) : null));
}

export function statsPanel(p: Person): HTMLElement {
  return h('div', { class: 'stats' },
    statRow('Happiness', p.stats.happiness, 'happiness', false, 'How content you feel. Shapes health and relationships.'),
    statRow('Health', p.stats.health, 'health', false, 'Physical health. Reaching zero is fatal.'),
    statRow('Smarts', p.stats.smarts, 'smarts', false, 'Intelligence. Helps school, careers and many decisions.'),
    statRow('Looks', p.stats.looks, 'looks', false, 'Appearance. Matters in dating and some careers.'));
}

export function extStats(p: Person): HTMLElement {
  return h('div', { class: 'stats ext' },
    statRow('Fitness', p.ext.fitness, 'fitness', false, 'Physical conditioning. Fades without exercise.'),
    statRow('Stress', p.ext.stress, 'stress', true, 'High stress harms health and can cause burnout.'),
    statRow('Confidence', p.ext.confidence, 'confidence', false, 'Self-assurance in social and professional situations.'),
    statRow('Discipline', p.ext.discipline, 'discipline', false, 'Ability to stick at things. Boosts study and work.'),
    statRow('Karma', p.ext.karma, 'karma', false, 'Your moral record.'),
    statRow('Fame', p.ext.fame, 'fame', false, 'How well known you are.'));
}

export function characterScreen(): HTMLElement {
  const s = S();
  const p = P();
  const age = ageOf(s, p);
  const c = country(p.country);
  const deg = highestDegree(p);
  const rows: [string, string][] = [
    ['Age', `${age} (born ${p.birthYear})`],
    ['Home', `${p.city}, ${c.name}`],
    ['Lives in', p.home.label],
    ['Education', p.edu.current ? `Studying (${p.edu.current.school})` : deg ? degreeText(deg) : 'None yet'],
    ['Occupation', jobTitle(p) || (p.flags.retired ? 'Retired' : age < 18 ? 'Student' : 'Unemployed')],
    ['Net worth', money(s, netWorth(s, p))],
    ['Height', `${p.look.height} cm`],
    ['Licences', p.licenses.length ? p.licenses.map((l) => ({ driver: 'Driving', boat: 'Boating', pilot: 'Pilot' } as Record<string, string>)[l] ?? l).join(', ') : 'None'],
    ['Family background', ['Struggling', 'Working class', 'Middle class', 'Affluent', 'Wealthy'][p.wealthClass] ?? '—'],
  ];
  const skills = Object.entries(p.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const sandbox = s.opts.mode === 'sandbox';
  return h('div', { class: 'screen character' },
    h('div', { class: 'char-head' }, h('div', { class: 'portrait xl', html: avatarSvg(p, age, { size: 140, dead: !p.alive }) }),
      h('div', null, h('h1', null, fullName(p)), h('p', { class: 'muted' }, `${c.demonym} · ${p.gender === 'male' ? 'Male' : p.gender === 'female' ? 'Female' : 'Non-binary'} · Generation ${s.generation}`),
        h('div', { class: 'chips' }, p.traits.map((t) => h('span', { class: 'chip', title: TRAIT_BY_ID[t]?.desc ?? '' }, TRAIT_BY_ID[t]?.name ?? t))))),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', null, 'Core statistics'), statsPanel(p), h('h3', null, 'Character'), extStats(p)),
      h('div', { class: 'card' }, h('h3', null, 'Profile'), h('dl', { class: 'facts' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])),
        h('h3', null, 'Skills'), skills.length ? h('div', { class: 'skills' }, skills.map(([k, v]) => h('div', { class: 'skill' }, h('span', null, k.charAt(0).toUpperCase() + k.slice(1)), bar(v, { label: k })))) : h('p', { class: 'muted' }, 'Practise hobbies in Activities to build skills.'),
        p.justice.record.length ? [h('h3', null, 'Criminal record'), h('ul', { class: 'plain' }, p.justice.record.map((r) => h('li', null, `${r.year}: ${r.crime} — ${r.outcome}`)))] : null)),
    sandbox ? sandboxPanel() : null,
    h('div', { class: 'card' }, h('h3', null, 'Closest people'),
      h('div', { class: 'people-row' }, Object.entries(p.rels).filter(([, r]) => ['parent', 'spouse', 'partner', 'fiance', 'child', 'bestfriend', 'sibling'].includes(r.kind)).slice(0, 10).map(([id, r]) => {
        const o = s.people[id];
        if (!o) return null;
        return h('button', { class: 'mini-person', onclick: () => { app.profileId = id; go('people'); } }, h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 44, dead: !o.alive }) }), h('span', null, o.first), h('small', null, relLabel(p, o, r.kind)));
      }))));
}

function sandboxPanel(): HTMLElement {
  const fields: [string, string][] = [['happiness', 'Happiness'], ['health', 'Health'], ['smarts', 'Smarts'], ['looks', 'Looks'], ['fitness', 'Fitness'], ['stress', 'Stress'], ['fame', 'Fame'], ['karma', 'Karma'], ['cash', 'Cash (minor units)']];
  return h('div', { class: 'card sandbox' }, h('h3', null, 'Sandbox editor'), h('p', { class: 'muted' }, 'Changes here disable achievements for this run.'),
    h('div', { class: 'sandbox-grid' }, fields.map(([k, label]) => {
      const inp = h('input', { type: 'number', 'aria-label': label, value: String(k === 'cash' ? P().cash : (P().stats as unknown as Record<string, number>)[k] ?? (P().ext as unknown as Record<string, number>)[k] ?? 0) });
      return h('label', null, label, inp, btn('Set', () => act(() => sandboxEdit(S(), k, Number(inp.value)), { quiet: true }), { cls: 'small' }));
    }),
    h('label', null, 'Economy', ...['Boom', 'Growth', 'Slowdown', 'Recession'].map((x, i) => btn(x, () => act(() => sandboxEdit(S(), 'econ', i === 0 ? 0 : i), { quiet: true }), { cls: 'small' })))));
}

export function infoModal(title: string, text: string): void {
  modal({ title, body: text });
}
