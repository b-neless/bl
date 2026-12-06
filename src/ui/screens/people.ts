// Relationships, person profiles, pets and the family tree.
import type { Person } from '../../engine/types.js';
import { ageOf, fullName, relLabel, money, price, memoryWeight, decayed, mod } from '../../engine/core.js';
import { interactionsFor, interact, relGroups, pursueCandidate, compatibility } from '../../engine/relationships.js';
import { jobTitle } from '../../engine/career.js';
import { myPets, petAction, petBreed } from '../../engine/pets.js';
import { TRAIT_BY_ID } from '../../content/catalog.js';
import { h, bar, btn, svg } from '../dom.js';
import { I } from '../icons.js';
import { app, S, P, act, modal, go, confirmRisky } from '../app.js';
import { avatarSvg, petSvg } from '../avatar.js';

export function peopleScreen(): HTMLElement {
  const s = S(); const p = P();
  if (app.profileId && s.people[app.profileId] && p.rels[app.profileId]) return profile(s.people[app.profileId]!);
  app.profileId = '';
  const groups = relGroups(s, p);
  const q = (app.query.people ?? '').toLowerCase();
  const pets = myPets(s, p, true).filter((x) => x.alive || (x.deathYear ?? 0) >= s.year - 5);
  const search = h('input', { type: 'search', id: 'people-search', placeholder: 'Search people…', value: app.query.people ?? '', 'aria-label': 'Search people', oninput: (e: Event) => { app.query.people = (e.target as HTMLInputElement).value; app.render(); setTimeout(() => { const el = document.getElementById('people-search') as HTMLInputElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); }, 0); } });
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-head' }, h('h1', null, 'Relationships'), btn('Family tree', () => go('tree'), { icon: svg(I.tree) })),
    h('div', { class: 'toolbar' }, search),
    groups.length ? groups.map((g) => {
      const people = g.people.filter((o) => !q || fullName(o).toLowerCase().includes(q));
      if (!people.length) return null;
      return h('div', { class: 'card' }, h('h3', null, g.title), h('div', { class: 'list' }, people.map((o) => personItem(o))));
    }) : h('div', { class: 'card empty' }, svg(I.heart), h('p', null, 'You do not know anyone yet.')),
    pets.length ? h('div', { class: 'card' }, h('h3', null, 'Pets'), h('div', { class: 'list' }, pets.map((pet) => h('button', { class: `list-item ${pet.alive ? '' : 'dead'}`, onclick: () => petModal(pet.id) },
      h('span', { class: 'portrait sm', html: petSvg(pet.species, 44) }),
      h('span', { class: 'li-main' }, h('strong', null, pet.name), h('small', null, `${petBreed(pet)} ${pet.species !== petBreed(pet) ? pet.species.toLowerCase() : ''} · ${pet.alive ? `${s.year - pet.birthYear} yrs · ${pet.trait}` : `Died ${pet.deathYear}`}`)),
      pet.alive ? bar(pet.aff, { label: 'Bond' }) : null)))) : null);
}

function personItem(o: Person): HTMLElement {
  const s = S(); const p = P();
  const r = p.rels[o.id]!;
  const back = o.rels[p.id];
  return h('button', { class: `list-item person ${o.alive ? '' : 'dead'}`, onclick: () => { app.profileId = o.id; app.render(); } },
    h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 44, dead: !o.alive, mood: back?.aff }) }),
    h('span', { class: 'li-main' }, h('strong', null, fullName(o)), h('small', null, `${relLabel(p, o, r.kind)} · ${o.alive ? `${ageOf(s, o)} yrs` : `died ${o.deathYear} aged ${ageOf(s, o)}`}`)),
    o.alive ? bar(back?.aff ?? r.aff, { label: 'Relationship' }) : h('span', { class: 'muted' }, '†'));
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
  return h('div', { class: 'screen profile' },
    h('button', { class: 'back', onclick: () => { app.profileId = ''; app.render(); } }, svg(I.back), 'All relationships'),
    h('div', { class: 'char-head' }, h('div', { class: 'portrait xl', html: avatarSvg(o, age, { size: 128, dead: !o.alive, mood: back?.aff }) }),
      h('div', null, h('h1', null, fullName(o)), h('p', { class: 'muted' }, `${relLabel(p, o, r.kind)} · ${o.alive ? `Age ${age}` : `Died ${o.deathYear}, aged ${age} — ${o.deathCause ?? ''}`} · ${o.city}`),
        o.alive ? h('p', null, jobTitle(o) ? `${jobTitle(o)}${o.job ? ` at ${o.job.employer}` : ''}` : age < 5 ? 'Toddler' : age < 18 ? 'In school' : o.flags.retired ? 'Retired' : 'Not working') : null,
        known ? h('div', { class: 'chips' }, o.traits.map((t) => h('span', { class: 'chip', title: TRAIT_BY_ID[t]?.desc ?? '' }, TRAIT_BY_ID[t]?.name ?? t))) : h('p', { class: 'muted' }, 'Get to know them better to learn their personality.'))),
    o.alive && back ? h('div', { class: 'card' }, h('h3', null, `How ${o.first} feels about you`), h('p', { class: 'muted' }, `${o.first} ${mood}.${grudge < -6 ? ' They still hold a grudge about the past.' : grudge > 10 ? ' They treasure your shared memories.' : ''}`),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Affection'), bar(back.aff), h('span', { class: 'stat-val' }, String(back.aff))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Trust'), bar(back.trust), h('span', { class: 'stat-val' }, String(back.trust))),
      h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Respect'), bar(back.respect), h('span', { class: 'stat-val' }, String(back.respect)))) : null,
    h('div', { class: 'card' }, h('h3', null, 'Interactions'), groups.map((g) => h('div', { class: 'int-group' }, h('h4', null, g), h('div', { class: 'actions' }, ints.filter((i) => i.group === g).map((i) => btn(i.label, () => doInteraction(o, i.id), { disabled: i.locked ?? false, cls: ['insult', 'argue', 'divorce', 'breakup', 'cutoff'].includes(i.id) ? 'danger' : '' })))))),
    mems.length ? h('div', { class: 'card' }, h('h3', null, `What ${o.first} remembers`), h('ul', { class: 'memories' }, mems.map((m) => h('li', { class: m.w > 0 ? 'good' : 'bad' }, h('span', { class: 'yr' }, String(m.y)), ` You ${m.t}`)))) : null);
}

function doInteraction(o: Person, id: string): void {
  const s = S(); const p = P();
  const amounts = (usd: number[]) => usd.map((u) => price(s, p.country, u));
  if (id === 'gift' || id === 'lend') {
    const opts = amounts(id === 'gift' ? [20, 100, 500, 2500] : [100, 1000, 10000, 100000]);
    modal({ title: id === 'gift' ? `Gift for ${o.first}` : `Give ${o.first} money`, body: 'How much?', actions: [...opts.map((a) => ({ label: money(s, a), ...(p.cash < a ? { locked: 'Not enough cash.' } : {}), onClick: () => act(() => interact(s, p, o, id, a)) })), { label: 'Cancel' }] });
    return;
  }
  if (id === 'wedding') {
    const tiers = [0, 800, 15000, 60000];
    modal({ title: 'Plan the wedding', body: `What kind of wedding will you and ${o.first} have?`, actions: [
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
  modal({ title: pet.name, body: h('div', null, h('div', { class: 'center', html: petSvg(pet.species, 96) }), h('p', null, `${petBreed(pet)} ${pet.species.toLowerCase()} · ${s.year - pet.birthYear} years old · ${pet.trait}${pet.tricks ? ` · knows ${pet.tricks} trick${pet.tricks > 1 ? 's' : ''}` : ''}`),
    pet.alive ? [h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Health'), bar(pet.health)), h('div', { class: 'stat-row' }, h('span', { class: 'stat-name' }, 'Bond'), bar(pet.aff))] : h('p', null, `Passed away in ${pet.deathYear}.`)),
    actions: pet.alive ? [
      ...[['play', 'Play'], ['walk', 'Walk'], ['groom', 'Groom'], ['train', 'Train'], ['vet', 'Vet visit']].map(([a, l]) => ({ label: l!, onClick: () => act(() => petAction(s, p, id, a!)) })),
      { label: 'Rehome', cls: 'danger', onClick: () => confirmRisky(`Find a new home for ${pet.name}?`, () => act(() => petAction(s, p, id, 'rehome'))) },
    ] : [{ label: 'Close' }] });
}

// ------------------------------------------------------------ dating candidates
export function datingPicker(ids: string[]): void {
  const s = S(); const p = P();
  const cands = ids.map((id) => s.people[id]).filter((x): x is Person => !!x);
  modal({ title: 'Potential matches', wide: true, body: h('div', { class: 'cand-grid' }, cands.map((o) => h('div', { class: 'card cand' },
    h('div', { class: 'portrait', html: avatarSvg(o, ageOf(s, o), { size: 96 }) }), h('h3', null, `${o.first}, ${ageOf(s, o)}`), h('p', { class: 'muted' }, jobTitle(o) || (ageOf(s, o) < 18 ? 'Student' : 'Between jobs')),
    h('p', null, `Looks ${o.stats.looks} · Smarts ${o.stats.smarts}`), h('p', null, `Compatibility ${compatibility(p, o)}%`), h('div', { class: 'chips' }, o.traits.slice(0, 2).map((t) => h('span', { class: 'chip' }, TRAIT_BY_ID[t]?.name ?? t))),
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
  return h('div', { class: 'screen' },
    h('div', { class: 'screen-head' }, h('h1', null, 'Family tree'), btn('Back to relationships', () => go('people'), { icon: svg(I.back) })),
    h('div', { class: 'tree' }, keys.map((g) => h('div', { class: 'tree-row' }, h('div', { class: 'tree-label' }, label(g)),
      h('div', { class: 'tree-nodes' }, rows.get(g)!.sort((a, b) => a.birthYear - b.birthYear).map((o) => {
        const r = p.rels[o.id];
        return h('button', { class: `tree-node ${o.id === p.id ? 'me' : ''} ${o.alive ? '' : 'dead'}`, onclick: () => { if (r) { app.profileId = o.id; go('people'); } else modal({ title: fullName(o), body: `${o.alive ? `Age ${ageOf(s, o)}` : `${o.birthYear}–${o.deathYear}`}. ${o.wasPlayer ? 'A previous head of your family line.' : ''}` }); } },
          h('span', { class: 'portrait sm', html: avatarSvg(o, ageOf(s, o), { size: 52, dead: !o.alive }) }),
          h('strong', null, o.first), h('small', null, o.id === p.id ? 'You' : r ? relLabel(p, o, r.kind) : o.wasPlayer ? 'Ancestor' : ''),
          h('small', { class: 'muted' }, o.alive ? `${ageOf(s, o)}` : `${o.birthYear}–${o.deathYear}`));
      }))))),
    s.lineage.length ? h('div', { class: 'card' }, h('h3', null, 'Family line'), h('ol', { class: 'plain' }, s.lineage.map((l) => h('li', null, h('strong', null, l.name), ` (${l.born}–${l.died}) · ${l.job} · ${l.legacy}`)))) : null);
}
