// Relationships, person profiles, pets, dating and the family tree.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, relLabel, money, price, memoryWeight, decayed, mod } from '../../engine/core.js';
import { talkDialog } from './world2.js';
import { interactionsFor, interact, relGroups, pursueCandidate, compatibility } from '../../engine/relationships.js';
import { jobTitle } from '../../engine/career.js';
import { myPets, petAction, petBreed } from '../../engine/pets.js';
import { h, bar, btn, svg, ti, art, meter } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';
import { avatarSvg, petSvg } from '../avatar.js';
import { eventArt } from '../art.js';
import { traitBadge } from './character.js';

const GROUP_META: Record<string, [string, string]> = {
  Family: [I.tree, '#D9763A'], Love: [I.heart, 'var(--rose-d)'], Friends: [I.people, 'var(--mint-d)'], School: [I.cap, 'var(--sky-d)'], Work: [I.work, 'var(--amber-d)'], Others: [I.user, 'var(--slate-d)'],
};
const REL_COL: Record<string, string> = { parent: '#D9763A', child: '#D9763A', sibling: '#D9763A', grandparent: '#D9763A', grandchild: '#D9763A', spouse: 'var(--rose-d)', partner: 'var(--rose-d)', fiance: 'var(--rose-d)', ex: 'var(--slate-d)', bestfriend: 'var(--mint-d)', friend: 'var(--mint-d)', classmate: 'var(--sky-d)', coworker: 'var(--amber-d)', boss: 'var(--amber-d)', enemy: 'var(--tomato-d)' };
const INT_ICON: Record<string, [string, string]> = {
  grave: [I.tomb, 'var(--slate-d)'], memories: [I.book, 'var(--sky-d)'], time: [I.sun, 'var(--sun-d)'], talk: [I.chat, 'var(--sky-d)'], compliment: [I.star, 'var(--sun-d)'], gift: [I.gift, 'var(--rose-d)'],
  apologise: [I.hands, 'var(--mint-d)'], argue: [I.storm, 'var(--tomato-d)'], insult: [I.megaphone, 'var(--tomato-d)'], askmoney: [I.coin, 'var(--sun-d)'], lend: [I.coin, 'var(--mint-d)'], bestie: [I.people, 'var(--mint-d)'], befriend: [I.people, 'var(--sky-d)'],
  askout: [I.heart, 'var(--rose-d)'], date: [I.heart, 'var(--rose)'], gesture: [I.gift, 'var(--rose)'], propose: [I.rings, 'var(--sun-d)'], wedding: [I.rings, 'var(--rose-d)'], divorce: [I.close, 'var(--tomato-d)'], baby: [I.baby, 'var(--rose)'], movein: [I.home, 'var(--teal-d)'],
  counselling: [I.chat, 'var(--violet-d)'], play: [I.ball, 'var(--mint-d)'], read: [I.book, 'var(--sky-d)'], homework: [I.cap, 'var(--sky-d)'], advice: [I.bulb, 'var(--sun-d)'], moveout: [I.suitcase, 'var(--amber-d)'], care: [I.hands, 'var(--rose-d)'],
  flatter: [I.star, 'var(--amber-d)'], complain: [I.megaphone, 'var(--amber-d)'], cutoff: [I.close, 'var(--tomato-d)'], breakup: [I.close, 'var(--tomato-d)'],
};

function personCard(o: Person): HTMLElement {
  const s = S(); const p = P();
  const r = p.rels[o.id]!;
  const back = o.rels[p.id];
  const aff = back?.aff ?? r.aff;
  return h('button', { class: `pcard ${o.alive ? '' : 'dead'}`, style: `--c:${REL_COL[r.kind] ?? 'var(--slate-d)'}`, onclick: () => { app.profileId = o.id; app.render(); } },
    h('span', { class: 'rel-tag' }, relLabel(p, o, r.kind)),
    h('span', { html: avatarSvg(o, ageOf(s, o), { size: 76, dead: !o.alive, mood: back?.aff }).replace('<svg ', '<svg class="p" ') }),
    h('b', null, fullName(o)), h('small', null, o.alive ? `${ageOf(s, o)} yrs${jobTitle(o) ? ' · ' + jobTitle(o) : ''}` : `${o.birthYear}–${o.deathYear}`),
    o.alive ? h('span', { class: 'aff', title: `Relationship ${aff}/100` }, svg(I.heart), bar(aff, { label: 'Relationship' })) : null);
}

export function peopleScreen(): HTMLElement {
  const s = S(); const p = P();
  if (app.profileId && s.people[app.profileId] && p.rels[app.profileId]) return profile(s.people[app.profileId]!);
  app.profileId = '';
  const groups = relGroups(s, p);
  const q = (app.query.people ?? '').toLowerCase();
  const pets = myPets(s, p, true).filter((x) => x.alive || (x.deathYear ?? 0) >= s.year - 5);
  const search = h('input', { type: 'search', id: 'people-search', placeholder: 'Search people…', value: app.query.people ?? '', 'aria-label': 'Search people', oninput: (e: Event) => { app.query.people = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('people-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  return h('div', { class: 'screen' },
    h('div', { class: 'toolbar' }, search, btn('Family tree', () => go('tree'), { icon: svg(I.tree) })),
    groups.length ? groups.map((g) => {
      const people = g.people.filter((o) => !q || fullName(o).toLowerCase().includes(q));
      if (!people.length) return null;
      const [ic, col] = GROUP_META[g.title] ?? [I.user, 'var(--slate-d)'];
      return [h('div', { class: 'section-title' }, ti(ic, col, 's'), h('h3', null, g.title), h('span', { class: 'muted' }, String(people.length))), h('div', { class: 'pgrid' }, people.map((o) => personCard(o)))];
    }) : h('div', { class: 'panel empty' }, art(eventArt('social'), 'round'), h('p', null, 'You do not know anyone yet.')),
    pets.length ? [h('div', { class: 'section-title' }, ti(I.paw, 'var(--amber)', 's'), h('h3', null, 'Pets'), h('span', { class: 'muted' }, String(pets.length))),
      h('div', { class: 'pgrid' }, pets.map((pet) => h('button', { class: `pcard ${pet.alive ? '' : 'dead'}`, style: '--c:var(--amber-d)', onclick: () => petModal(pet.id) },
        h('span', { class: 'rel-tag' }, pet.species), h('span', { html: petSvg(pet.species, 76, pet.breed).replace('<svg ', '<svg class="p" ') }), h('b', null, pet.name),
        h('small', null, pet.alive ? `${petBreed(pet)} · ${s.year - pet.birthYear} yrs · ${pet.trait}` : `Died ${pet.deathYear}`),
        pet.alive ? h('span', { class: 'aff' }, svg(I.paw), bar(pet.aff, { label: 'Bond' })) : null)))] : null);
}

function profile(o: Person): HTMLElement {
  const s = S(); const p = P();
  const r = p.rels[o.id]!;
  const back = o.rels[p.id];
  const age = ageOf(s, o);
  const known = (back?.aff ?? 0) > 35 || ['parent', 'child', 'sibling', 'spouse', 'grandparent', 'grandchild', 'partner', 'fiance', 'bestfriend'].includes(r.kind) || s.year - r.since >= 3;
  const ints = interactionsFor(s, p, o);
  const groups = [...new Set(ints.map((i) => i.group))];
  const grudge = memoryWeight(s, o, p.id);
  const mood = back ? (back.aff >= 80 ? 'adores you' : back.aff >= 60 ? 'likes you' : back.aff >= 40 ? 'is neutral toward you' : back.aff >= 20 ? 'is cold toward you' : 'resents you') : '';
  const mems = (back?.mem ?? []).slice().sort((a, b) => Math.abs(decayed(s, b, 1 + mod(o, 'grudgeDecay'))) - Math.abs(decayed(s, a, 1 + mod(o, 'grudgeDecay')))).slice(0, 8);
  const col = REL_COL[r.kind] ?? 'var(--slate-d)';
  return h('div', { class: 'screen profile' },
    h('button', { class: 'back', onclick: () => { app.profileId = ''; app.render(); } }, svg(I.back), 'All relationships'),
    h('div', { class: 'hero tinted', style: `--c:${col}` },
      h('span', { class: 'h-portrait', html: avatarSvg(o, age, { size: 128, dead: !o.alive, mood: back?.aff }) }),
      h('div', { class: 'h-main' }, h('span', { class: 'chip', style: `background:${col};color:#fff` }, relLabel(p, o, r.kind)), h('h1', { style: 'margin-top:6px' }, fullName(o)),
        h('p', { class: 'h-sub' }, `${o.alive ? `Age ${age}` : `Died ${o.deathYear}, aged ${age} — ${o.deathCause ?? ''}`} · ${o.city}`),
        o.alive ? h('p', null, jobTitle(o) ? `${jobTitle(o)}${o.job ? ` at ${o.job.employer}` : ''}` : age < 5 ? 'Toddler' : age < 18 ? 'In school' : o.flags.retired ? 'Retired' : 'Not working') : null,
        known ? h('div', { class: 'chips' }, o.traits.map((t) => traitBadge(t))) : h('p', { class: 'muted small' }, 'Get to know them better to learn their personality.'))),
    h('div', { class: 'split' },
      h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.spark, col), h('h3', null, 'Things to do together')),
        groups.length ? groups.map((g) => h('div', { class: 'int-group' }, h('h4', null, g), h('div', { class: 'act-grid' }, ints.filter((i) => i.group === g).map((i) => {
          const [ic, c] = INT_ICON[i.id] ?? [I.spark, col];
          const danger = ['insult', 'argue', 'divorce', 'breakup', 'cutoff'].includes(i.id);
          const tile = h('button', { class: `act ${i.locked ? 'locked' : ''} ${danger ? 'danger' : ''}`, title: i.locked ?? i.label, style: 'min-height:84px' }, ti(ic, c), h('b', null, i.label), i.locked ? h('small', null, i.locked) : null);
          tile.addEventListener('click', () => { if (i.locked) return; doInteraction(o, i.id); });
          return tile;
        })))) : h('p', { class: 'muted' }, 'Nothing to do right now.')),
      h('div', { class: 'stack' },
        o.alive && back ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.heart, 'var(--rose-d)'), h('h3', null, `How ${o.first} feels`)),
          h('p', { class: 'muted small' }, `${o.first} ${mood}.${grudge < -6 ? ' They still hold a grudge about the past.' : grudge > 10 ? ' They treasure your shared memories.' : ''}`),
          meter('Affection', back.aff, I.heart, 'var(--rose-d)'), meter('Trust', back.trust, I.shield, 'var(--teal-d)'), meter('Respect', back.respect, I.star, 'var(--sun-d)')) : null,
        mems.length ? h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, ti(I.book, 'var(--sky-d)'), h('h3', null, `What ${o.first} remembers`)), h('ul', { class: 'memories' }, mems.map((m) => h('li', { class: m.w > 0 ? 'good' : 'bad' }, h('span', { class: 'yr-tag' }, String(m.y)), `You ${m.t}`)))) : null)));
}

function doInteraction(o: Person, id: string): void {
  const s = S(); const p = P();
  if (id === 'talk') { talkDialog(o.id); return; }
  const amounts = (usd: number[]) => usd.map((u) => price(s, p.country, u));
  if (id === 'gift' || id === 'lend') {
    const opts = amounts(id === 'gift' ? [20, 100, 500, 2500] : [100, 1000, 10000, 100000]);
    modal({ title: id === 'gift' ? `Gift for ${o.first}` : `Give ${o.first} money`, icon: id === 'gift' ? I.gift : I.coin, iconColour: 'var(--rose-d)', body: 'How much?', actions: [...opts.map((a) => ({ label: money(s, a), ...(p.cash < a ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => interact(s, p, o, id, a)) })), { label: 'Cancel' }] });
    return;
  }
  if (id === 'wedding') {
    const tiers = [0, 800, 15000, 60000];
    modal({ title: 'Plan the wedding', icon: I.rings, iconColour: 'var(--rose-d)', hero: { art: eventArt('wedding'), c: 'var(--rose-d)', small: true, tag: 'Wedding', tagIcon: I.rings }, body: `What kind of wedding will you and ${o.first} have?`, actions: [
      ...['Courthouse ceremony', 'Intimate ceremony', 'Traditional wedding', 'Lavish destination wedding'].map((l, i) => { const c = price(s, p.country, tiers[i]!); return { label: `${l}${c ? ` · ${money(s, c)}` : ''}`, ...(p.cash < c ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => interact(s, p, o, 'wedding', i), { icon: I.heart }) }; }),
      { label: 'Not yet' }] });
    return;
  }
  if (['divorce', 'breakup', 'cutoff', 'insult'].includes(id)) { confirmRisky(id === 'insult' ? `Insult ${o.first}? They will remember it.` : `This will end your relationship with ${o.first}.`, () => act(() => interact(s, p, o, id))); return; }
  act(() => interact(s, p, o, id));
}

function petModal(id: string): void {
  const s = S(); const p = P();
  const pet = s.pets[id]!;
  modal({ title: pet.name, icon: I.paw, iconColour: 'var(--amber-d)', body: h('div', null, h('div', { class: 'center', html: petSvg(pet.species, 120, pet.breed) }), h('p', { class: 'center' }, `${petBreed(pet)} ${pet.species.toLowerCase()} · ${s.year - pet.birthYear} years old · ${pet.trait}${pet.tricks ? ` · knows ${pet.tricks} trick${pet.tricks > 1 ? 's' : ''}` : ''}`),
    pet.alive ? [meter('Health', pet.health, I.pulse, 'var(--tomato-d)'), meter('Bond', pet.aff, I.paw, 'var(--amber-d)')] : h('p', { class: 'center muted' }, `Passed away in ${pet.deathYear}.`)),
    actions: pet.alive ? [
      ...[['play', 'Play'], ['walk', 'Walk'], ['groom', 'Groom'], ['train', 'Train'], ['vet', 'Vet visit']].map(([a, l]) => ({ label: l!, onClick: () => act(() => petAction(s, p, id, a!)) })),
      { label: 'Rehome', cls: 'danger', onClick: () => confirmRisky(`Find a new home for ${pet.name}?`, () => act(() => petAction(s, p, id, 'rehome'))) },
    ] : [{ label: 'Close' }] });
}

// ------------------------------------------------------------ dating candidates
export function datingPicker(ids: string[]): void {
  const s = S(); const p = P();
  const cands = ids.map((id) => s.people[id]).filter((x): x is Person => !!x);
  modal({ title: 'Potential matches', icon: I.heart, iconColour: 'var(--rose-d)', wide: true, body: h('div', { class: 'cand-grid' }, cands.map((o) => h('div', { class: 'cand' },
    h('span', { html: avatarSvg(o, ageOf(s, o), { size: 96 }) }), h('h3', null, `${o.first}, ${ageOf(s, o)}`), h('p', { class: 'muted small' }, jobTitle(o) || (ageOf(s, o) < 18 ? 'Student' : 'Between jobs')),
    h('span', { class: 'compat' }, svg(I.heart), `${compatibility(p, o)}%`), h('small', { class: 'muted' }, 'compatibility'),
    h('div', { class: 'row', style: 'justify-content:center' }, h('span', { class: 'chip' }, `Looks ${o.stats.looks}`), h('span', { class: 'chip' }, `Smarts ${o.stats.smarts}`)),
    h('div', { class: 'chips', style: 'justify-content:center' }, o.traits.slice(0, 2).map((t) => traitBadge(t))),
    btn('Ask them out', () => { document.querySelectorAll('.modal-wrap').forEach((w) => w.remove()); act(() => pursueCandidate(s, p, o), { icon: I.heart }); }, { cls: 'primary' })))),
    actions: [{ label: 'Not interested' }] });
}

// ------------------------------------------------------------ family tree
export function treeScreen(): HTMLElement {
  const s = S(); const p = P();
  const ids = new Set<string>();
  const add = (id?: string) => { if (id && s.people[id]) ids.add(id); };
  add(p.id);
  for (const par of p.parents) { add(par); for (const gp of s.people[par]?.parents ?? []) add(gp); for (const sib of s.people[par]?.children ?? []) add(sib); }
  for (const c of p.children) { add(c); for (const g of s.people[c]?.children ?? []) add(g); add(s.people[c]?.spouseId); }
  for (const [id, r] of Object.entries(p.rels)) if (r.kind === 'spouse' || (r.kind === 'ex' && p.children.some((c) => s.people[c]?.parents.includes(id)))) add(id);
  for (const l of s.lineage) add(l.id);
  const gen = (o: Person): number => {
    if (o.id === p.id) return 0;
    if (p.parents.includes(o.id)) return -1;
    if (p.parents.some((x) => s.people[x]?.parents.includes(o.id))) return -2;
    if (p.children.includes(o.id)) return 1;
    if (p.children.some((c) => s.people[c]?.children.includes(o.id))) return 2;
    if (p.children.some((c) => s.people[c]?.spouseId === o.id)) return 1;
    if (o.children.includes(p.id)) return -1;
    if (s.lineage.some((l) => l.id === o.id)) return o.birthYear < p.birthYear ? Math.max(-3, Math.round((o.birthYear - p.birthYear) / 28)) : 0;
    return 0;
  };
  const rows = new Map<number, Person[]>();
  for (const id of ids) { const o = s.people[id]!; const g = gen(o); if (!rows.has(g)) rows.set(g, []); rows.get(g)!.push(o); }
  const keys = [...rows.keys()].sort((a, b) => a - b);
  const label = (g: number) => ({ '-3': 'Ancestors', '-2': 'Grandparents', '-1': 'Parents', '0': 'Your generation', '1': 'Children', '2': 'Grandchildren' } as Record<string, string>)[String(g)] ?? '';
  const canvas = h('div', { class: 'tree-canvas' }, keys.map((g) => h('div', { class: 'tree-row' }, h('div', { class: 'tree-label' }, label(g)),
    h('div', { class: 'tree-nodes' }, rows.get(g)!.sort((a, b) => a.birthYear - b.birthYear).map((o) => {
      const r = p.rels[o.id];
      return h('button', { class: `tree-node ${o.id === p.id ? 'me' : ''} ${o.alive ? '' : 'dead'}`, 'data-pid': o.id, onclick: () => { if (r) { app.profileId = o.id; go('people'); } else modal({ title: fullName(o), body: `${o.alive ? `Age ${ageOf(s, o)}` : `${o.birthYear}–${o.deathYear}`}. ${o.wasPlayer ? 'A previous head of your family line.' : ''}` }); } },
        h('span', { html: avatarSvg(o, ageOf(s, o), { size: 58, dead: !o.alive }) }),
        h('strong', null, o.first), h('small', null, o.id === p.id ? 'You' : r ? relLabel(p, o, r.kind) : o.wasPlayer ? 'Ancestor' : ''),
        h('small', { class: 'muted' }, o.alive ? `${ageOf(s, o)} yrs` : `${o.birthYear}–${o.deathYear}`));
    })))));
  // draw parent→child connectors once laid out
  requestAnimationFrame(() => {
    if (!canvas.isConnected) return;
    const box = canvas.getBoundingClientRect();
    const pos = new Map<string, DOMRect>();
    for (const el of canvas.querySelectorAll<HTMLElement>('.tree-node')) pos.set(el.dataset.pid!, el.getBoundingClientRect());
    let paths = '';
    for (const id of ids) {
      const o = s.people[id]!;
      const cr = pos.get(id);
      if (!cr) continue;
      for (const par of o.parents) {
        const pr = pos.get(par);
        if (!pr || pr.top >= cr.top) continue;
        const x1 = pr.left + pr.width / 2 - box.left + canvas.scrollLeft, y1 = pr.bottom - box.top;
        const x2 = cr.left + cr.width / 2 - box.left + canvas.scrollLeft, y2 = cr.top - box.top;
        const my = (y1 + y2) / 2;
        paths += `<path d="M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}" fill="none" stroke="${o.id === p.id || par === p.id ? 'var(--coral)' : 'var(--line2)'}" stroke-width="3" stroke-linecap="round"/>`;
      }
      const sp = o.spouseId ? pos.get(o.spouseId) : undefined;
      if (sp && sp.top === cr.top && sp.left > cr.left) paths += `<path d="M${cr.right - box.left + canvas.scrollLeft} ${cr.top + cr.height / 2 - box.top} H${sp.left - box.left + canvas.scrollLeft}" stroke="var(--rose)" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>`;
    }
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('class', 'links');
    svgEl.setAttribute('width', String(canvas.scrollWidth)); svgEl.setAttribute('height', String(canvas.scrollHeight));
    svgEl.innerHTML = paths;
    canvas.prepend(svgEl);
  });
  return h('div', { class: 'screen' },
    h('div', { class: 'toolbar' }, btn('Relationships', () => go('people'), { icon: svg(I.back) }), h('span', { class: 'muted small' }, `${ids.size} family members · generation ${s.generation}`)),
    canvas,
    s.lineage.length ? [h('div', { class: 'section-title' }, ti(I.crown, 'var(--sun-d)', 's'), h('h3', null, 'Family line'), h('span', { class: 'muted' }, 'Everyone who carried the story')),
      h('div', { class: 'lineage' }, s.lineage.map((l, i) => h('div', { class: 'lin' }, h('small', null, `Generation ${i + 1}`), h('b', null, l.name), h('small', null, `${l.born}–${l.died} · ${l.job}`), h('small', null, l.legacy))))] : null);
}
