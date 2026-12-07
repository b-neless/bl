// Special careers with their own gameplay: acting, music, sport, politics, content creation.
import { clamp } from './rng.js';
import type { GameState, Person, FameCareer } from './types.js';
import { R, ageOf, log, stat, ext, price, wage, pay, money, counter } from './core.js';
import { track } from '../content/careers.js';

type Kind = FameCareer['kind'];
export interface FameDef { kind: Kind; name: string; ranks: string[]; fansFor: number[]; minAge: number; maxStart: number; blurb: string }

export const FAME: Record<Kind, FameDef> = {
  actor: { kind: 'actor', name: 'Acting', ranks: ['Aspiring Actor', 'Extra', 'Background Actor', 'Supporting Actor', 'Lead Actor', 'Film Star', 'Screen Legend'], fansFor: [0, 200, 2000, 25000, 300000, 3000000, 25000000], minAge: 6, maxStart: 60, blurb: 'Audition for commercials, TV, theatre and films. Build a reputation, hire an agent, win awards.' },
  musician: { kind: 'musician', name: 'Music', ranks: ['Bedroom Musician', 'Open-Mic Performer', 'Unsigned Artist', 'Signed Artist', 'Chart Artist', 'Headliner', 'Music Icon'], fansFor: [0, 300, 3000, 30000, 400000, 4000000, 30000000], minAge: 10, maxStart: 55, blurb: 'Practise, gig, release singles and albums, sign with a label and tour the world.' },
  athlete: { kind: 'athlete', name: 'Professional Sport', ranks: ['Youth Academy', 'Semi-Professional', 'Professional', 'First-Team Starter', 'All-Star', 'Sporting Legend'], fansFor: [0, 1000, 20000, 200000, 2000000, 15000000], minAge: 12, maxStart: 24, blurb: 'Train hard, earn a contract, play seasons, land sponsors — and plan for life after sport.' },
  politician: { kind: 'politician', name: 'Politics', ranks: ['Party Volunteer', 'Local Councillor', 'Mayor', 'Legislator', 'Cabinet Minister', 'Head of Government'], fansFor: [0, 0, 0, 0, 0, 0], minAge: 18, maxStart: 75, blurb: 'Campaign, debate and win elections from local council to head of government. Approval matters.' },
  royal: { kind: 'royal', name: 'Royal Life', ranks: ['Junior Royal', 'Senior Royal', 'Heir to the Throne', 'Monarch'], fansFor: [0, 0, 0, 0], minAge: 0, maxStart: 0, blurb: 'Born into a royal family: public duties, patronages, state visits, approval ratings and the line of succession.' },
  creator: { kind: 'creator', name: 'Content Creation', ranks: ['New Creator', 'Rising Creator', 'Partnered Creator', 'Verified Creator', 'Internet Celebrity', 'Creator Mogul'], fansFor: [0, 1000, 10000, 100000, 1000000, 10000000], minAge: 13, maxStart: 80, blurb: 'Post videos and streams, grow an audience, go viral, land sponsorships and avoid burnout.' },
};

export const SPORTS = ['Football', 'Basketball', 'Tennis', 'Athletics', 'Swimming', 'Cricket', 'Rugby', 'Cycling', 'Boxing', 'MMA', 'Motor Racing', 'Golf', 'Esports'];
export const PARTIES = ['Progressive Alliance', 'Liberty Party', 'Green Union', 'Civic Centre Party', 'Independent'];
export const POLICIES = [
  { id: 'tax', name: 'Cut income taxes', approval: 6, econ: 'boost' },
  { id: 'health', name: 'Invest in public healthcare', approval: 5, econ: 'none' },
  { id: 'schools', name: 'Fund school improvements', approval: 4, econ: 'none' },
  { id: 'green', name: 'Launch a clean-energy programme', approval: 3, econ: 'none' },
  { id: 'wage', name: 'Raise the minimum wage', approval: 5, econ: 'inflate' },
  { id: 'austerity', name: 'Introduce spending cuts', approval: -8, econ: 'cool' },
  { id: 'housing', name: 'Build affordable housing', approval: 6, econ: 'none' },
  { id: 'transport', name: 'Upgrade public transport', approval: 4, econ: 'none' },
];

export function royalTitle(p: Person, level: number): string {
  const m = p.gender === 'male', f = p.gender === 'female';
  return [m ? 'Prince' : f ? 'Princess' : 'Royal Highness', m ? 'Prince' : f ? 'Princess' : 'Royal Highness', m ? 'Crown Prince' : f ? 'Crown Princess' : 'Heir to the Throne', m ? 'King' : f ? 'Queen' : 'Monarch'][level] ?? 'Royal';
}

/** Give a person a royal life. monarchId = the reigning monarch (may be themselves). */
export function startRoyal(s: GameState, p: Person, monarchId: string, level = 0): void {
  p.fameCareer = { kind: 'royal', title: royalTitle(p, level), level, skill: 50, fans: 0, works: [], extra: { monarchId, approval: 65 } };
  p.wealthClass = 4;
  p.flags.royal = 1;
}

/** Eldest living child of the monarch (simple primogeniture). */
export function nextInLine(s: GameState, monarchId: string): Person | undefined {
  const m = s.people[monarchId];
  if (!m) return undefined;
  return m.children.map((id) => s.people[id]).filter((x): x is Person => !!x && x.alive).sort((a, b) => a.birthYear - b.birthYear)[0];
}

export function fameLock(s: GameState, p: Person, kind: Kind): string | undefined {
  const d = FAME[kind];
  if (kind === 'royal') return 'Royalty is by birth only. Choose "Born into the royal family" when creating a life in a monarchy.';
  const age = ageOf(s, p);
  if (p.home.kind === 'prison') return 'You are in prison.';
  if (age < d.minAge) return `Available from age ${d.minAge}.`;
  if (age > d.maxStart) return 'You are too old to start this career.';
  if (p.fameCareer) return p.fameCareer.kind === kind ? 'You are already pursuing this career.' : `Leave your ${FAME[p.fameCareer.kind].name.toLowerCase()} career first.`;
  if (kind !== 'creator' && p.job && !track(p.job.trackId).partTime) return 'Quit your full-time job first.'; // a channel can be a side hustle
  if (kind === 'athlete' && p.ext.fitness < 45) return 'You need fitness of at least 45 to join an academy.';
  if (kind === 'politician' && p.justice.prison) return 'Not possible.';
  return undefined;
}

export function startFame(s: GameState, p: Person, kind: Kind, choice?: string): string {
  const lock = fameLock(s, p, kind);
  if (lock) return lock;
  const rng = R(s);
  const fc: FameCareer = { kind, title: FAME[kind].ranks[0]!, level: 0, skill: 15 + (p.skills[kind === 'musician' ? 'music' : kind === 'actor' ? 'acting' : 'sport'] ?? 0) / 2, fans: 0, works: [], extra: {} };
  if (kind === 'athlete') fc.extra.sport = choice && SPORTS.includes(choice) ? choice : rng.pick(SPORTS);
  if (kind === 'politician') { fc.extra.party = choice && PARTIES.includes(choice) ? choice : rng.pick(PARTIES); fc.extra.approval = 50; fc.extra.campaign = 0; }
  if (kind === 'musician') fc.extra.genre = choice ?? rng.pick(['Pop', 'Rock', 'Hip-Hop', 'Jazz', 'Electronic', 'Folk', 'R&B', 'Classical', 'Country', 'Metal']);
  if (kind === 'creator') fc.extra.niche = choice ?? rng.pick(['Gaming', 'Comedy', 'Education', 'Cooking', 'Fitness', 'Travel', 'Music', 'Tech Reviews', 'Lifestyle']);
  if (kind === 'athlete') fc.skill = Math.round(clamp(p.ext.fitness * 0.5 + rng.int(0, 20)));
  p.fameCareer = fc;
  counter(s, 'fameStarts');
  const what = kind === 'athlete' ? `${fc.extra.sport} academy` : kind === 'politician' ? `${fc.extra.party} as a volunteer` : kind === 'musician' ? `${fc.extra.genre} music` : kind === 'creator' ? `${fc.extra.niche} content` : 'acting';
  return kind === 'politician' ? `I joined the ${what}.` : kind === 'athlete' ? `I joined a ${what}.` : `I started pursuing ${what}.`;
}

export function leaveFame(s: GameState, p: Person): string {
  const fc = p.fameCareer;
  if (!fc) return 'You are not pursuing a special career.';
  p.jobs.push({ title: fc.title, employer: FAME[fc.kind].name, trackId: 'fame:' + fc.kind, level: fc.level, from: s.year - (fc.works.length || 1), to: s.year, reason: 'Retired' });
  delete p.fameCareer;
  return `I stepped away from my ${FAME[fc.kind].name.toLowerCase()} career as a ${fc.title}.`;
}

function updateRank(s: GameState, p: Person, fc: FameCareer): void {
  const d = FAME[fc.kind];
  if (fc.kind === 'politician') return;
  let lvl = 0;
  for (let i = 0; i < d.fansFor.length; i++) if (fc.fans >= d.fansFor[i]!) lvl = i;
  if (fc.kind === 'athlete') lvl = Math.min(lvl, fc.level + 1);
  if (lvl > fc.level) {
    fc.level = lvl;
    fc.title = d.ranks[lvl]!;
    if (p.id === s.playerId) log(s, `My ${d.name.toLowerCase()} career reached a new level: ${fc.title}!`, 'big');
  }
  ext(p, 'fame', Math.round(clamp(Math.log10(fc.fans + 1) * 13)) - p.ext.fame);
}

export interface FameAction { id: string; label: string; locked?: string; detail?: string }

export function fameActions(s: GameState, p: Person): FameAction[] {
  const fc = p.fameCareer;
  if (!fc) return [];
  const a: FameAction[] = [];
  const once = (k: string) => ((s.yearUse['fame:' + k] ?? 0) >= 1 ? 'Already done this year.' : undefined);
  const twice = (k: string) => ((s.yearUse['fame:' + k] ?? 0) >= 2 ? 'You have done this enough this year.' : undefined);
  switch (fc.kind) {
    case 'actor':
      a.push({ id: 'classes', label: 'Take acting classes', detail: money(s, price(s, p.country, 600)), ...(twice('classes') ? { locked: twice('classes')! } : {}) });
      for (const [id, label, lvl] of [['commercial', 'Audition: TV commercial', 0], ['theatre', 'Audition: theatre production', 1], ['tv', 'Audition: TV series', 2], ['indie', 'Audition: independent film', 2], ['film', 'Audition: studio film', 3], ['blockbuster', 'Audition: blockbuster franchise', 4]] as [string, string, number][]) {
        a.push({ id: 'aud:' + id, label, ...(fc.level < lvl ? { locked: `Requires rank ${FAME.actor.ranks[lvl]}.` } : twice('aud') ? { locked: 'Your agent says two auditions a year is enough.' } : {}) });
      }
      a.push({ id: 'agent', label: fc.extra.agent ? 'Fire your agent' : 'Hire an agent (10% commission)', ...(fc.fans < 1000 && !fc.extra.agent ? { locked: 'Agents only sign actors with at least 1,000 fans.' } : {}) });
      a.push({ id: 'publicity', label: 'Do a publicity tour', ...(once('publicity') ? { locked: once('publicity')! } : fc.level < 2 ? { locked: 'Nobody wants to interview you yet.' } : {}) });
      break;
    case 'musician':
      a.push({ id: 'practice', label: 'Practise', ...(twice('practice') ? { locked: twice('practice')! } : {}) });
      a.push({ id: 'gig', label: 'Play a gig', ...(twice('gig') ? { locked: twice('gig')! } : {}) });
      a.push({ id: 'single', label: 'Record & release a single', detail: money(s, price(s, p.country, fc.extra.label ? 0 : 1500)), ...(twice('single') ? { locked: twice('single')! } : {}) });
      a.push({ id: 'album', label: 'Record & release an album', detail: money(s, price(s, p.country, fc.extra.label ? 0 : 12000)), ...(once('album') ? { locked: once('album')! } : fc.works.length < 2 ? { locked: 'Release at least two singles first.' } : {}) });
      a.push({ id: 'tour', label: 'Go on tour', ...(once('tour') ? { locked: once('tour')! } : fc.fans < 5000 ? { locked: 'You need 5,000 fans to fill venues.' } : {}) });
      a.push({ id: 'label', label: fc.extra.label ? `Signed to ${fc.extra.label}` : 'Pitch to a record label', ...(fc.extra.label ? { locked: 'You already have a record deal.' } : fc.fans < 20000 ? { locked: 'Labels want to see 20,000 fans first.' } : once('label') ? { locked: once('label')! } : {}) });
      break;
    case 'athlete':
      a.push({ id: 'train', label: 'Train intensively', ...(twice('train') ? { locked: twice('train')! } : {}) });
      a.push({ id: 'tryout', label: 'Try out for a professional team', ...(fc.level >= 2 ? { locked: 'You are already a professional.' } : once('tryout') ? { locked: once('tryout')! } : ageOf(s, p) < 16 ? { locked: 'Trials start at 16.' } : {}), detail: 'Timing challenge' });
      a.push({ id: 'contract', label: 'Negotiate a new contract', ...(fc.level < 2 ? { locked: 'Only professionals have contracts.' } : once('contract') ? { locked: once('contract')! } : {}) });
      a.push({ id: 'sponsor', label: 'Seek a sponsorship deal', ...(fc.fans < 50000 ? { locked: 'Sponsors want 50,000 fans.' } : once('sponsor') ? { locked: once('sponsor')! } : {}) });
      break;
    case 'politician': {
      const camp = Number(fc.extra.campaign ?? 0) > 0;
      a.push({ id: 'run', label: camp ? 'Campaign in progress' : `Run for ${FAME.politician.ranks[fc.level + 1] ?? 're-election'}`, ...(camp ? { locked: 'The election happens when you age up.' } : fc.level >= 5 ? { locked: 'You hold the highest office.' } : (s.year - Number(fc.extra.since ?? 0)) < 2 && fc.level > 0 ? { locked: 'Serve at least two years before seeking higher office.' } : {}) });
      for (const [id, label] of [['speech', 'Give a campaign speech'], ['debate', 'Take part in a televised debate'], ['fundraise', 'Hold a fundraiser'], ['ads', 'Run campaign adverts']] as [string, string][]) a.push({ id, label, ...(!camp ? { locked: 'Only during a campaign.' } : twice(id) ? { locked: twice(id)! } : {}) });
      if (fc.level >= 1) a.push({ id: 'policy', label: 'Champion a policy', ...(once('policy') ? { locked: once('policy')! } : {}) });
      if (fc.level >= 1) a.push({ id: 'meet', label: 'Hold a town-hall meeting', ...(twice('meet') ? { locked: twice('meet')! } : {}) });
      break;
    }
    case 'royal': {
      a.push({ id: 'engagement', label: 'Carry out public engagements', ...(twice('engagement') ? { locked: twice('engagement')! } : ageOf(s, p) < 12 ? { locked: 'From age 12.' } : {}) });
      a.push({ id: 'patronage', label: 'Become patron of a charity', ...(once('patronage') ? { locked: once('patronage')! } : ageOf(s, p) < 16 ? { locked: 'From age 16.' } : {}) });
      a.push({ id: 'statevisit', label: 'Make a state visit abroad', ...(once('statevisit') ? { locked: once('statevisit')! } : ageOf(s, p) < 18 ? { locked: 'From age 18.' } : {}) });
      a.push({ id: 'interview', label: 'Give a candid TV interview', ...(once('interview') ? { locked: once('interview')! } : ageOf(s, p) < 18 ? { locked: 'From age 18.' } : {}) });
      a.push({ id: 'abdicate', label: fc.level === 3 ? 'Abdicate the throne' : 'Renounce your royal title' });
      break;
    }
    case 'creator':
      a.push({ id: 'post', label: 'Make and post a video', ...((s.yearUse['fame:post'] ?? 0) >= 4 ? { locked: 'You are out of ideas this year.' } : {}) });
      a.push({ id: 'stream', label: 'Do a live stream', ...(twice('stream') ? { locked: twice('stream')! } : {}) });
      a.push({ id: 'collab', label: 'Collaborate with another creator', ...(once('collab') ? { locked: once('collab')! } : fc.fans < 5000 ? { locked: 'Other creators ignore channels under 5,000 followers.' } : {}) });
      a.push({ id: 'brand', label: 'Sign a brand sponsorship', ...(fc.fans < 50000 ? { locked: 'Brands want 50,000 followers.' } : once('brand') ? { locked: once('brand')! } : {}) });
      a.push({ id: 'merch', label: 'Launch merchandise', ...(fc.fans < 100000 ? { locked: 'You need 100,000 followers.' } : once('merch') ? { locked: once('merch')! } : {}) });
      break;
  }
  if (fc.kind !== 'royal') a.push({ id: 'quit', label: `Leave ${FAME[fc.kind].name.toLowerCase()}` });
  return a;
}

export function fameAction(s: GameState, p: Person, id: string, arg?: number | string): string {
  const fc = p.fameCareer;
  if (!fc) return 'You are not pursuing a special career.';
  const act = fameActions(s, p).find((x) => x.id === id);
  if (!act) return 'Not available.';
  if (act.locked) return act.locked;
  const rng = R(s);
  const key = 'fame:' + (id.startsWith('aud:') ? 'aud' : id);
  s.yearUse[key] = (s.yearUse[key] ?? 0) + 1;
  const name = (pre: string[], post: string[]) => `${rng.pick(pre)} ${rng.pick(post)}`;
  const finish = (txt: string) => { updateRank(s, p, fc); return txt; };
  if (id === 'quit') return leaveFame(s, p);
  if (fc.kind === 'royal') {
    const appr = (d: number) => { fc.extra.approval = Math.round(clamp(Number(fc.extra.approval ?? 60) + d)); };
    switch (id) {
      case 'engagement': appr(rng.int(1, 4)); ext(p, 'stress', 2); return `I ${rng.pick(['opened a new hospital wing', 'visited a primary school', 'met flood volunteers', 'launched a lifeboat', 'presented honours at the palace', 'toured a factory'])}. Approval: ${fc.extra.approval}%.`;
      case 'patronage': { const ch = rng.pick(['a children’s hospice', 'a wildlife trust', 'a mental-health charity', 'a veterans’ association', 'a literacy campaign', 'an ocean clean-up fund']); appr(rng.int(3, 7)); ext(p, 'karma', 4); fc.works.push({ y: s.year, name: `Patron of ${ch}`, score: Number(fc.extra.approval), earned: 0 }); return `I became the royal patron of ${ch}.`; }
      case 'statevisit': { const where = rng.pick(['Japan', 'Brazil', 'Canada', 'Kenya', 'India', 'Norway', 'Mexico', 'Australia']); ext(p, 'fame', 4); appr(rng.chance(0.85) ? rng.int(2, 6) : -rng.int(4, 10)); stat(p, 'happiness', 4); return `I made a state visit to ${where}. Approval: ${fc.extra.approval}%.`; }
      case 'interview': { if (rng.chance(0.55)) { appr(rng.int(5, 12)); return 'My candid interview won the public over.'; } appr(-rng.int(8, 18)); return 'My interview caused a storm of criticism.'; }
      case 'abdicate': {
        const wasMonarch = fc.level === 3;
        const heir = wasMonarch ? nextInLine(s, p.id) : undefined;
        delete p.fameCareer;
        delete p.flags.royal;
        p.flags.abdicated = 1;
        if (heir) heir.flags.monarch = 1;
        return wasMonarch ? `I abdicated the throne${heir ? `. ${heir.first} is now the monarch` : ''}. I am a private citizen.` : 'I renounced my royal title and left public life.';
      }
    }
  }
  switch (id) {
    case 'classes': { const c = price(s, p.country, 600); if (p.cash < c && ageOf(s, p) >= 16) return `Classes cost ${money(s, c)}.`; if (ageOf(s, p) >= 16) pay(s, p, -c, 'Education', 'Acting classes'); fc.skill = Math.round(clamp(fc.skill + rng.int(3, 8))); return 'I took acting classes. My craft is improving.'; }
    case 'agent': { if (fc.extra.agent) { delete fc.extra.agent; return 'I parted ways with my agent.'; } fc.extra.agent = name(['Gold', 'Star', 'Silver', 'Prime'], ['Talent', 'Artists', 'Management']); return `I signed with ${fc.extra.agent}.`; }
    case 'publicity': { const g = Math.round(fc.fans * rng.float(0.05, 0.2) + 500); fc.fans += g; ext(p, 'stress', 4); return finish(`I did the rounds of talk shows and magazines. I gained ${g.toLocaleString()} fans.`); }
    case 'practice': case 'train': {
      fc.skill = Math.round(clamp(fc.skill + rng.int(3, 7)));
      if (id === 'train') { ext(p, 'fitness', 4); stat(p, 'health', 1); }
      return id === 'train' ? 'I trained until my legs gave out.' : `I practised my ${fc.extra.genre ?? ''} songs for hours.`;
    }
    case 'gig': {
      const fans = Math.round(rng.int(20, 200) * (1 + fc.skill / 50) + fc.fans * 0.02);
      const pay0 = price(s, p.country, rng.int(50, 400) * (1 + fc.level));
      fc.fans += fans;
      pay(s, p, pay0, 'Fame', 'Gig fee');
      return finish(`I played a gig at ${rng.pick(['a packed pub', 'a student union', 'a café open mic', 'a summer fete', 'a club downtown'])}. +${fans} fans, ${money(s, pay0)}.`);
    }
    case 'single': case 'album': case 'post': case 'stream': case 'collab': {
      const isAlbum = id === 'album';
      if (fc.kind === 'musician' && !fc.extra.label) { const c = price(s, p.country, isAlbum ? 12000 : 1500); if (p.cash < c) return `Studio time costs ${money(s, c)}.`; pay(s, p, -c, 'Fame', 'Studio time'); }
      const viral = rng.chance(0.04 + fc.skill / 1500);
      const score = Math.round(clamp(fc.skill * 0.6 + rng.int(0, 40) + (viral ? 25 : 0)));
      const reach = Math.max(200, fc.fans) * (score / 50) * (isAlbum ? 2.2 : 1) * (fc.extra.label ? 1.6 : 1) * (viral ? 12 : 1) * (id === 'collab' ? 1.8 : 1);
      const gained = Math.round(reach * rng.float(0.04, 0.12) + rng.int(10, 120));
      fc.fans += gained;
      const earn = fc.kind === 'creator' ? (fc.fans >= 1000 ? price(s, p.country, reach * 0.002) : 0) : price(s, p.country, reach * (isAlbum ? 0.05 : 0.01));
      const title = fc.kind === 'creator' ? name(['I Tried', 'Why I', '24 Hours', 'Ranking', 'The Truth About', 'Reacting To'], ['Everything', 'Old Videos', 'My Setup', 'Street Food', 'Speedrun', 'Challenge']) : name(['Midnight', 'Paper', 'Golden', 'Neon', 'Quiet', 'Wild', 'Electric', 'Broken'], ['Hearts', 'Skyline', 'Summer', 'Rivers', 'Echoes', 'Signals', 'Roads', 'Light']);
      fc.works.push({ y: s.year, name: title, score, earned: earn });
      if (fc.works.length > 60) fc.works.shift();
      if (earn) pay(s, p, earn, 'Fame', `${title} — earnings`);
      if (fc.kind === 'creator') ext(p, 'stress', 3);
      const chart = fc.kind === 'musician' && score > 55 ? Math.max(1, Math.round(100 - score - Math.log10(fc.fans + 1) * 6 + rng.int(-5, 10))) : 0;
      if (chart && chart <= 10) counter(s, 'top10');
      if (chart === 1) counter(s, 'number1');
      if (viral) counter(s, 'viral');
      return finish(fc.kind === 'creator'
        ? `I posted "${title}"${viral ? ' — and it went VIRAL' : ''}. +${gained.toLocaleString()} followers${earn ? `, ${money(s, earn)} in ad revenue` : ''}.`
        : `I released the ${isAlbum ? 'album' : 'single'} "${title}" (critics: ${score}/100)${chart && chart <= 100 ? `, peaking at #${chart} in the charts` : ''}. +${gained.toLocaleString()} fans.`);
    }
    case 'tour': {
      const gross = price(s, p.country, fc.fans * rng.float(0.5, 2));
      fc.fans += Math.round(fc.fans * rng.float(0.05, 0.25));
      pay(s, p, gross, 'Fame', 'Tour revenue');
      ext(p, 'stress', 12);
      stat(p, 'health', -3);
      counter(s, 'tours');
      return finish(`I went on a ${rng.int(10, 60)}-date tour. Net revenue: ${money(s, gross)}.`);
    }
    case 'label': {
      if (rng.chance(clamp(0.2 + fc.skill / 200 + Math.log10(fc.fans + 1) / 20, 0.1, 0.85))) {
        fc.extra.label = name(['Northstar', 'Velvet', 'Iron Lung', 'Bluebird', 'Atlas', 'Paper Moon'], ['Records', 'Music', 'Recordings']);
        const adv = price(s, p.country, 20000 + fc.fans * 0.3);
        pay(s, p, adv, 'Fame', 'Record deal advance');
        return finish(`I signed a record deal with ${fc.extra.label}! Advance: ${money(s, adv)}.`);
      }
      return 'The labels passed — for now.';
    }
    case 'tryout': {
      const score = typeof arg === 'number' ? arg : rng.float(0.2, 0.9);
      const chance = clamp(fc.skill / 120 + p.ext.fitness / 250 + (score - 0.5) * 0.6, 0.03, 0.9);
      if (rng.chance(chance)) {
        fc.level = Math.max(fc.level, 2); fc.title = FAME.athlete.ranks[2]!; fc.fans += 5000;
        fc.extra.team = name(['Riverside', 'Northfield', 'Kingsport', 'Eastgate', 'Harbour City', 'Westvale'], ['Rovers', 'United', 'Falcons', 'Titans', 'Wolves', 'Comets']);
        fc.extra.salary = wage(s, p.country, 60000 + fc.skill * 2000);
        fc.contractUntil = s.year + 3;
        counter(s, 'proContracts');
        return finish(`The ${fc.extra.team} offered me a professional contract worth ${money(s, Number(fc.extra.salary))} a year!`);
      }
      fc.level = Math.max(fc.level, 1); fc.title = FAME.athlete.ranks[fc.level]!;
      return 'I impressed the scouts but did not get a contract this time.';
    }
    case 'contract': {
      const ask = Math.round(Number(fc.extra.salary ?? 0) * rng.float(1.05, 1.6));
      if (rng.chance(clamp(fc.skill / 120 + fc.level * 0.05, 0.1, 0.85))) { fc.extra.salary = ask; fc.contractUntil = s.year + 4; return `I signed a new four-year deal worth ${money(s, ask)} a year.`; }
      return 'Talks broke down. The club refused to improve my contract.';
    }
    case 'sponsor': case 'brand': case 'merch': {
      const amt = price(s, p.country, fc.fans * rng.float(0.02, 0.1) * (id === 'merch' ? 2 : 1));
      pay(s, p, amt, 'Fame', id === 'merch' ? 'Merchandise sales' : 'Sponsorship');
      return `I ${id === 'merch' ? 'launched a merch line' : `signed a sponsorship with ${name(['Volt', 'Peak', 'Nova', 'Swift', 'Crest'], ['Energy', 'Sportswear', 'Mobile', 'Drinks', 'Gear'])}`}, earning ${money(s, amt)}.`;
    }
    case 'run': {
      fc.extra.campaign = 1;
      fc.extra.campaignScore = 0;
      return `I announced my candidacy for ${FAME.politician.ranks[fc.level + 1]}. The election will be decided at the end of the year.`;
    }
    case 'speech': case 'debate': case 'fundraise': case 'ads': {
      const base = { speech: 6, debate: 10, fundraise: 5, ads: 8 }[id];
      let gain = Math.round(base * (0.5 + p.ext.confidence / 100 + p.stats.smarts / 200) + rng.int(-4, 4));
      if (id === 'debate') gain = typeof arg === 'number' ? Math.round((arg - 0.45) * 30) : rng.chance(0.25) ? -rng.int(2, 8) : gain;
      if (id === 'ads') { const c = price(s, p.country, 3000 * (fc.level + 1)); if (p.cash < c) return `Adverts cost ${money(s, c)}.`; pay(s, p, -c, 'Fame', 'Campaign adverts'); }
      if (id === 'fundraise') pay(s, p, price(s, p.country, 1000 * (fc.level + 1)), 'Fame', 'Campaign donations');
      fc.extra.campaignScore = Number(fc.extra.campaignScore ?? 0) + gain;
      return gain >= 0 ? `${id === 'debate' ? 'I won the debate on points.' : id === 'speech' ? 'My speech drew a big, enthusiastic crowd.' : id === 'fundraise' ? 'The fundraiser was a success.' : 'My adverts landed well with voters.'} (+${gain} momentum)` : `I stumbled badly in the debate. (${gain} momentum)`;
    }
    case 'policy': {
      const pol = POLICIES.find((x) => x.id === arg) ?? rng.pick(POLICIES);
      const appr = clamp(Number(fc.extra.approval ?? 50) + pol.approval + rng.int(-4, 4));
      fc.extra.approval = Math.round(appr);
      if (fc.level >= 5) {
        if (pol.econ === 'boost') s.econ.rate = Math.max(0.001, s.econ.rate - 0.005);
        if (pol.econ === 'cool') s.econ.inflation = Math.max(-0.02, s.econ.inflation - 0.01);
        if (pol.econ === 'inflate') s.econ.inflation += 0.005;
        s.econ.headlines.push({ y: s.year, t: `${p.first} ${p.last}'s government announced a plan to ${pol.name.toLowerCase()}.` });
      }
      fc.works.push({ y: s.year, name: pol.name, score: Math.round(appr), earned: 0 });
      return `I championed a plan to ${pol.name.toLowerCase()}. Approval is now ${fc.extra.approval}%.`;
    }
    case 'meet': { fc.extra.approval = Math.round(clamp(Number(fc.extra.approval ?? 50) + rng.int(-1, 5))); return `I held a town-hall meeting and listened to residents. Approval: ${fc.extra.approval}%.`; }
    case 'aud:commercial': case 'aud:theatre': case 'aud:tv': case 'aud:indie': case 'aud:film': case 'aud:blockbuster': {
      const kind = id.split(':')[1]!;
      const diff = { commercial: 20, theatre: 35, tv: 45, indie: 40, film: 60, blockbuster: 75 }[kind]!;
      const chance = clamp((fc.skill * 0.6 + p.stats.looks * 0.25 + Math.log10(fc.fans + 1) * 4 + (fc.extra.agent ? 10 : 0) - diff + 30) / 100, 0.05, 0.92);
      if (!rng.chance(chance)) return `The casting director thanked me for coming in. I did not get the ${kind === 'tv' ? 'TV' : kind} role.`;
      const score = Math.round(clamp(fc.skill * 0.7 + rng.int(0, 35)));
      const payUsd = { commercial: 2500, theatre: 12000, tv: 60000, indie: 25000, film: 250000, blockbuster: 3000000 }[kind]! * (1 + fc.level * 0.3) * (score / 70);
      let earn = price(s, p.country, payUsd);
      if (fc.extra.agent) earn = Math.round(earn * 0.9);
      const gained = Math.round({ commercial: 300, theatre: 1500, tv: 30000, indie: 8000, film: 150000, blockbuster: 1500000 }[kind]! * (score / 60) * rng.float(0.6, 1.4));
      fc.fans += gained;
      fc.skill = Math.round(clamp(fc.skill + 2));
      const title = name(['The Last', 'Midnight', 'Silent', 'A Quiet', 'Broken', 'Golden', 'The Second', 'Northern'], ['Harbour', 'Kingdom', 'Promise', 'Frontier', 'Summer', 'Witness', 'Affair', 'Lights']);
      fc.works.push({ y: s.year, name: title, score, earned: earn });
      pay(s, p, earn, 'Fame', `Role in "${title}"`);
      counter(s, 'roles');
      return finish(`I landed a role in the ${kind === 'tv' ? 'TV series' : kind === 'blockbuster' ? 'blockbuster' : kind} "${title}". Critics gave it ${score}/100. Fee: ${money(s, earn)}.`);
    }
  }
  return 'Nothing happened.';
}

/** Yearly fame career simulation: income, decay, elections, seasons, awards. */
export function fameTick(s: GameState, p: Person): void {
  const fc = p.fameCareer;
  if (!fc) return;
  const rng = R(s);
  const age = ageOf(s, p);
  if (fc.kind !== 'politician') fc.fans = Math.max(0, Math.round(fc.fans * ((s.prevUse ?? s.yearUse)[`fame:${fc.kind === 'creator' ? 'post' : fc.kind === 'athlete' ? 'train' : fc.kind === 'actor' ? 'aud' : 'single'}`] ? 0.97 : 0.85)));
  // royalties from past works
  const recent = fc.works.filter((w) => s.year - w.y <= 6 && w.y < s.year);
  const roy = recent.reduce((a, w) => a + Math.round(w.earned * 0.08 * Math.pow(0.6, s.year - w.y)), 0);
  if (roy > 0) pay(s, p, roy, 'Royalties', 'Royalties & residuals');
  if (fc.kind === 'athlete') {
    if (fc.level >= 2) {
      const perf = Math.round(clamp(fc.skill * 0.6 + p.ext.fitness * 0.4 + Number(fc.extra.form ?? 0) * 0.4 + rng.normal(0, 10)));
      fc.extra.form = 0; // match form counts for one season
      pay(s, p, Number(fc.extra.salary ?? 0), 'Fame', `${fc.extra.team} contract`);
      fc.fans += Math.round(perf * perf * rng.float(5, 30));
      fc.works.push({ y: s.year, name: `${s.year} season — ${fc.extra.team}`, score: perf, earned: Number(fc.extra.salary ?? 0) });
      if (perf >= 88 && rng.chance(0.4)) { counter(s, 'championships'); log(s, `Season review: we won the championship! I was named player of the season.`, 'big'); fc.fans = Math.round(fc.fans * 1.3); }
      else log(s, `Season review: I rated ${perf}/100 across the season for the ${fc.extra.team}.`, perf > 70 ? 'good' : 'neutral');
      if (perf > 80 && fc.level < 5 && rng.chance(0.4)) { fc.level += 1; fc.title = FAME.athlete.ranks[fc.level]!; log(s, `I was promoted to ${fc.title} status.`, 'big'); }
      if (fc.contractUntil && s.year >= fc.contractUntil) {
        if (perf > 55 && age < 34) { fc.contractUntil = s.year + 2; fc.extra.salary = Math.round(Number(fc.extra.salary) * rng.float(0.95, 1.3)); log(s, 'My contract was renewed for two more seasons.', 'good'); }
        else { log(s, 'My contract expired and was not renewed.', 'bad'); fc.level = Math.min(fc.level, 1); fc.title = FAME.athlete.ranks[1]!; }
      }
      if (rng.chance(0.1 + (age > 30 ? 0.1 : 0))) { stat(p, 'health', -12); fc.skill = Math.round(clamp(fc.skill - rng.int(3, 12))); log(s, `I suffered a ${rng.pick(['hamstring', 'knee ligament', 'shoulder', 'ankle'])} injury and missed part of the season.`, 'bad'); }
    }
    if (age >= 36 && rng.chance(0.5)) { log(s, 'My body told me it was time. I retired from professional sport.', 'big'); leaveFame(s, p); return; }
    fc.skill = Math.round(clamp(fc.skill - (age > 30 ? (age - 30) : 0)));
  }
  if (fc.kind === 'politician') {
    if (fc.level >= 1) {
      pay(s, p, wage(s, p.country, [0, 25000, 90000, 150000, 210000, 280000][fc.level]!), 'Salary', `${fc.title} salary`);
      fc.extra.approval = Math.round(clamp(Number(fc.extra.approval ?? 50) + (48 - Number(fc.extra.approval ?? 50)) * 0.1 + rng.normal(-1, 5) + (s.econ.phase === 'recession' && fc.level >= 4 ? -8 : 0)));
      if (Number(fc.extra.approval) < 20 && rng.chance(0.4)) { log(s, `My approval collapsed to ${fc.extra.approval}%. I was forced to resign as ${fc.title}.`, 'bad'); fc.level -= 1; fc.title = FAME.politician.ranks[fc.level]!; fc.extra.approval = 40; }
      if (rng.chance(0.04 + p.ext.fame / 1000)) { fc.extra.approval = Math.round(clamp(Number(fc.extra.approval) - rng.int(8, 20))); log(s, `A scandal about my ${rng.pick(['expenses', 'old social media posts', 'donors', 'voting record'])} dominated the headlines.`, 'bad'); }
    }
    if (Number(fc.extra.campaign) > 0) {
      fc.extra.campaign = 0;
      const target = fc.level + 1;
      const score = Number(fc.extra.campaignScore ?? 0) + Number(fc.extra.approval ?? 50) * 0.4 + p.stats.smarts * 0.15 + p.ext.confidence * 0.15 + rng.normal(0, 12);
      const opp = 30 + target * 9 + rng.normal(0, 10);
      if (score > opp) {
        fc.level = target; fc.title = FAME.politician.ranks[target]!; fc.extra.since = s.year; fc.extra.approval = Math.round(clamp(50 + (score - opp) / 2));
        counter(s, 'electionsWon');
        ext(p, 'fame', 10 + target * 6);
        log(s, `ELECTION NIGHT: I won! I am now ${fc.title}.`, 'big');
        s.econ.headlines.push({ y: s.year, t: `${p.first} ${p.last} (${fc.extra.party}) elected ${fc.title}.` });
      } else {
        counter(s, 'electionsLost');
        log(s, `ELECTION NIGHT: I lost the race for ${FAME.politician.ranks[target]}.`, 'bad');
        stat(p, 'happiness', -8);
      }
    }
  }
  if (fc.kind === 'royal') {
    const allowance = wage(s, p.country, [40000, 150000, 400000, 2500000][fc.level] ?? 40000);
    if (age >= 18) pay(s, p, allowance, 'Fame', fc.level === 3 ? 'Sovereign grant' : 'Royal household allowance');
    fc.extra.approval = Math.round(clamp(Number(fc.extra.approval ?? 60) + (58 - Number(fc.extra.approval ?? 60)) * 0.12 + rng.normal(0, 3)));
    ext(p, 'fame', Math.max(0, 40 + fc.level * 15 - p.ext.fame) > 0 ? 3 : 0);
    if (age >= 16 && rng.chance(0.05)) { fc.extra.approval = Math.round(clamp(Number(fc.extra.approval) - rng.int(6, 15))); log(s, `Tabloids published a story about my ${rng.pick(['spending', 'love life', 'friends', 'holiday', 'remarks at a dinner'])}.`, 'bad'); }
    const monarch = s.people[String(fc.extra.monarchId)];
    if (fc.level < 3) {
      if (monarch && !monarch.alive) {
        const next = nextInLine(s, monarch.id);
        if (next?.id === p.id) { fc.level = 3; fc.title = royalTitle(p, 3); fc.extra.monarchId = p.id; counter(s, 'crowned'); log(s, `Following the death of ${monarch.first}, I acceded to the throne. Long live the ${fc.title}!`, 'big'); }
        else if (next) { fc.extra.monarchId = next.id; next.flags.monarch = 1; log(s, `${next.first} acceded to the throne.`, 'neutral'); }
      } else if (monarch && nextInLine(s, monarch.id)?.id === p.id && age >= 18 && fc.level < 2) { fc.level = 2; fc.title = royalTitle(p, 2); log(s, `I was formally recognised as heir to the throne.`, 'big'); }
      else if (age >= 18 && fc.level < 1) { fc.level = 1; fc.title = royalTitle(p, 1); }
    }
    return;
  }
  if (fc.kind === 'actor' && fc.works.some((w) => w.y === s.year - 0 && w.score >= 88) && rng.chance(0.5)) {
    counter(s, 'awards');
    fc.fans = Math.round(fc.fans * 1.25);
    log(s, `I won a Golden Laurel award for my performance in "${fc.works.filter((w) => w.y === s.year).sort((a, b) => b.score - a.score)[0]!.name}"!`, 'big');
  }
  if (fc.kind === 'musician' && fc.works.some((w) => w.y === s.year && w.score >= 90) && rng.chance(0.4)) {
    counter(s, 'awards');
    log(s, `I won a Silver Note music award!`, 'big');
  }
  if (fc.kind === 'creator' && p.ext.stress > 75 && rng.chance(0.3)) { fc.fans = Math.round(fc.fans * 0.9); log(s, 'I took a break from posting after burning out. Some followers drifted away.', 'neutral'); }
  updateRank(s, p, fc);
}
