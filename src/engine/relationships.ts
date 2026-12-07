import { repFirstImpression } from './reputation.js';
import { cheatOn } from './cheatflags.js';
// Relationship interactions, romance, family life and NPC social simulation.
import { clamp } from './rng.js';
import type { GameState, Person, RelKind, Gender } from './types.js';
import {
  R, ageOf, log, stat, ext, mod, feel, relate, remember, memoryWeight, fullName, heShe, himHer, hisHer, cap,
  pay, price, money, person, hasTrait, use, diminish, relLabel,
  diffMul,
} from './core.js';
import { makeNPC, makePerson, linkNewbornToFamily, pickName } from './people.js';
import { dropRel } from './education.js';
import { annualDeathChance, deathCause } from './health.js';
import { country } from '../content/world.js';
import { track } from '../content/careers.js';

function jobTitleOf(trackId: string, level: number): string { const t = track(trackId); return t.levels[level]?.title ?? t.name; }

export interface Interaction { id: string; label: string; locked?: string; group: string }

const ROMANTIC: RelKind[] = ['partner', 'fiance', 'spouse'];

export function isRomantic(kind: RelKind | undefined): boolean {
  return !!kind && ROMANTIC.includes(kind);
}

export function interactionsFor(s: GameState, p: Person, o: Person): Interaction[] {
  const r = p.rels[o.id];
  if (!r) return [];
  const age = ageOf(s, p);
  const oAge = ageOf(s, o);
  const out: Interaction[] = [];
  const add = (id: string, label: string, group: string, locked?: string) => out.push({ id, label, group, ...(locked ? { locked } : {}) });
  if (!o.alive) {
    add('grave', 'Visit their grave', 'Remember');
    add('memories', 'Look through old memories', 'Remember');
    return out;
  }
  const prison = p.home.kind === 'prison' ? 'You are in prison.' : undefined;
  const baby = age < 3 ? 'You are too young.' : undefined;
  add('time', 'Spend time together', 'Together', baby ?? prison);
  add('talk', 'Have a conversation', 'Together', age < 4 ? 'You are too young to talk properly.' : undefined);
  add('compliment', 'Compliment', 'Together', age < 4 ? 'You are too young.' : undefined);
  add('gift', 'Give a gift', 'Together', age < 6 ? 'You are too young.' : prison);
  add('apologise', 'Apologise', 'Repair', age < 5 ? 'You are too young.' : r.mem.some((m) => m.w < 0) || r.aff < 40 ? undefined : 'There is nothing you need to apologise for.');
  add('argue', 'Argue', 'Conflict', age < 5 ? 'You are too young.' : undefined);
  add('insult', 'Insult', 'Conflict', age < 6 ? 'You are too young.' : undefined);
  if (['parent', 'grandparent', 'sibling', 'spouse', 'child', 'bestfriend', 'friend'].includes(r.kind)) {
    add('askmoney', 'Ask for money', 'Money', age < 6 ? 'You are too young.' : oAge < 16 ? `${cap(heShe(o))} is too young to have money.` : undefined);
  }
  if (['friend', 'bestfriend', 'sibling', 'child', 'parent', 'grandparent', 'spouse', 'partner', 'fiance'].includes(r.kind)) {
    add('lend', 'Give them money', 'Money', age < 12 ? 'You are too young.' : undefined);
  }
  if (r.kind === 'friend' && r.aff >= 80) add('bestie', 'Ask to be best friends', 'Friendship');
  if (r.kind === 'classmate' || r.kind === 'coworker' || r.kind === 'cellmate') add('befriend', 'Ask to be friends', 'Friendship', r.aff < 45 ? 'You are not close enough yet.' : undefined);
  if (['friend', 'bestfriend', 'classmate', 'coworker', 'ex'].includes(r.kind)) {
    const rom = romanceLock(s, p, o);
    add('askout', 'Ask on a date', 'Romance', rom);
  }
  if (isRomantic(r.kind)) {
    add('date', 'Go on a date', 'Romance', age < 13 ? 'You are too young.' : prison);
    add('gesture', 'Make a romantic gesture', 'Romance');
    if (r.kind === 'partner') add('propose', 'Propose', 'Romance', age < 18 ? 'You must be 18 to get engaged.' : oAge < 18 ? `${cap(heShe(o))} is too young.` : prison);
    if (r.kind === 'fiance') add('wedding', 'Plan the wedding', 'Romance', prison);
    if (r.kind !== 'spouse') add('breakup', r.kind === 'fiance' ? 'Call off the engagement' : 'Break up', 'Romance');
    else add('divorce', 'File for divorce', 'Romance');
    if (age >= 18 && oAge >= 18) add('baby', 'Try for a baby', 'Family', babyLock(s, p, o));
    if ((r.kind === 'partner' || r.kind === 'fiance') && p.home.kind !== 'parents' && age >= 18 && !o.flags.livesWithPlayer) add('movein', 'Ask to move in together', 'Romance', prison);
    add('counselling', 'Go to couples counselling', 'Repair', age < 18 ? 'For adults only.' : prison);
  }
  if (r.kind === 'child' && oAge < 13) {
    add('play', 'Play together', 'Parenting');
    add('read', 'Read a story', 'Parenting', oAge < 1 ? 'Too young for stories.' : undefined);
    add('homework', 'Help with homework', 'Parenting', oAge < 5 ? 'Not in school yet.' : undefined);
  }
  if (r.kind === 'child' && oAge >= 13 && oAge < 18) add('advice', 'Give life advice', 'Parenting');
  if (r.kind === 'child' && oAge >= 18 && o.home.kind === 'parents') add('moveout', 'Encourage them to move out', 'Parenting');
  if ((r.kind === 'parent' || r.kind === 'grandparent') && oAge >= 70 && age >= 18) add('care', 'Help care for them', 'Family', prison);
  if (r.kind === 'boss') { add('flatter', 'Flatter your boss', 'Work'); add('complain', 'Raise a complaint', 'Work'); }
  if (!['parent', 'child', 'grandparent', 'grandchild', 'sibling', 'spouse', 'boss'].includes(r.kind)) add('cutoff', 'End this relationship', 'Conflict');
  return out;
}

export function romanceLock(s: GameState, p: Person, o: Person): string | undefined {
  const a = ageOf(s, p), b = ageOf(s, o);
  if (a < 13 || b < 13) return 'Too young for dating.';
  if ((a < 18) !== (b < 18)) return 'Dating is only possible between people of similar age.';
  if (Math.abs(a - b) > 4 && (a < 22 || b < 22)) return 'The age gap is too large.';
  if (Object.values(p.rels).some((r) => isRomantic(r.kind))) return 'You are already in a relationship.';
  if (Object.values(o.rels).some((r) => isRomantic(r.kind)) || o.spouseId || o.partnerId) return `${cap(heShe(o))} is already in a relationship.`;
  return undefined;
}

function babyLock(s: GameState, p: Person, o: Person): string | undefined {
  if (p.pregnancy || o.pregnancy) return 'A baby is already on the way.';
  const female = [p, o].find((x) => x.gender === 'female');
  if (!female || p.gender === o.gender) return 'Not biologically possible together — consider adoption.';
  if (ageOf(s, female) > 50) return 'Not possible at this age — consider adoption.';
  return undefined;
}

function fertility(s: GameState, a: Person, b: Person): number {
  const f = [a, b].find((x) => x.gender === 'female');
  if (!f) return 0;
  const age = ageOf(s, f);
  return age < 30 ? 0.6 : age < 35 ? 0.45 : age < 40 ? 0.28 : age < 45 ? 0.1 : 0.02;
}

/** Perform an interaction. Returns narrative text. */
export function interact(s: GameState, p: Person, o: Person, id: string, arg?: number): string {
  const rng = R(s);
  const r = p.rels[o.id];
  const back = o.rels[p.id];
  if (!r) return 'You do not know this person.';
  const name = o.first;
  const n = use(s, `int:${o.id}:${id}`);
  const d = diminish(n);
  const grudge = memoryWeight(s, o, p.id);
  const willing = clamp(((back?.aff ?? 50) + grudge * 1.5 + 20) / 100 + mod(o, 'social') * 0.2, 0.05, 0.98);
  const label = relLabel(p, o, r.kind).toLowerCase();
  if (!back && o.alive) relate(s, o, p, inverseKind(r.kind), r.kind, r.aff);
  r.last = s.year;
  switch (id) {
    case 'grave': stat(p, 'happiness', 3 * d); return `I visited ${fullName(o)}'s grave and left fresh flowers. I miss ${himHer(o)}.`;
    case 'memories': {
      const best = [...(back?.mem ?? []), ...r.mem].filter((m) => m.w > 0).sort((a, b) => b.w - a.w)[0];
      stat(p, 'happiness', 2 * d);
      return best ? `I remembered when ${name} and I shared a moment: ${best.t} (${best.y}).` : `I looked through old photos of ${name}.`;
    }
    case 'time': {
      if (!rng.chance(willing)) { feel(s, o, p, -1); return `${name} said ${heShe(o)} was too busy to see me.`; }
      const act = rng.pick(timeActivities(s, p, o));
      const gain = Math.round(rng.int(4, 10) * d);
      feel(s, o, p, gain, 2, 0, rng.chance(0.3) ? { t: act, w: 3 } : undefined);
      r.aff = Math.round(clamp(r.aff + gain));
      stat(p, 'happiness', Math.round(rng.int(1, 4) * d));
      return `My ${label} ${name} and I ${act}.`;
    }
    case 'talk': {
      const good = rng.chance(willing * 0.9 + (p.ext.confidence - 50) / 300);
      const topic = rng.pick(conversationTopics(s, p, o));
      if (good) { feel(s, o, p, Math.round(rng.int(2, 6) * d), 1); r.aff = Math.round(clamp(r.aff + 3 * d)); return `${name} and I had a great conversation about ${topic}.`; }
      feel(s, o, p, -2);
      return `I tried to talk to ${name} about ${topic}, but ${heShe(o)} wasn't in the mood.`;
    }
    case 'compliment': {
      const gain = Math.round(rng.int(2, 7) * d * (hasTrait(o, 'humble') ? 0.7 : 1));
      feel(s, o, p, gain);
      return rng.pick([`I told ${name} how much I admire ${hisHer(o)} work ethic. ${cap(heShe(o))} beamed.`, `I complimented ${name}'s sense of humour.`, `I told ${name} ${heShe(o)} looked great today.`, `I told ${name} how much ${heShe(o)} means to me.`]);
    }
    case 'gift': {
      const amt = arg ?? price(s, p.country, 50);
      if (p.cash < amt) return 'I cannot afford that gift.';
      pay(s, p, -amt, 'Gifts', `Gift for ${fullName(o)}`);
      const rel = amt / Math.max(1, price(s, p.country, 50));
      const gain = Math.round(Math.min(18, 3 + Math.log2(1 + rel) * 3) * d + mod(o, 'romance') * 3);
      feel(s, o, p, gain, 2, 0, rel > 8 ? { t: 'gave me a generous gift', w: 5 } : undefined);
      return `I gave ${name} a gift worth ${money(s, amt)}. ${cap(heShe(o))} ${gain > 10 ? 'was overjoyed' : 'seemed pleased'}.`;
    }
    case 'apologise': {
      if (hasTrait(o, 'proud') && rng.chance(0.3) || !rng.chance(willing + 0.15)) { feel(s, o, p, -1); return `I apologised to ${name}, but ${heShe(o)} wasn't ready to hear it.`; }
      remember(s, o, p.id, 'apologised sincerely', Math.max(4, Math.min(15, -grudge * 0.6)));
      feel(s, o, p, 8, 5);
      return `I apologised to ${name}. ${cap(heShe(o))} accepted — though ${heShe(o)} won't forget what happened.`;
    }
    case 'argue': {
      const topic = rng.pick(['money', 'politics', 'chores', 'how I live my life', 'something that happened years ago', 'family plans', 'who was right last time']);
      const won = rng.chance(0.4 + (p.ext.confidence - 50) / 200);
      feel(s, o, p, -rng.int(5, 12), -4, won ? 2 : -2, { t: `argued about ${topic}`, w: -4 });
      r.aff = Math.round(clamp(r.aff - 6));
      ext(p, 'stress', 3);
      return `${name} and I had a heated argument about ${topic}. ${won ? 'I think I won.' : 'It did not go my way.'}`;
    }
    case 'insult': {
      const insult = rng.pick(['called them boring', 'mocked their haircut', 'made fun of their job', 'said they had terrible taste', 'mocked their laugh']);
      feel(s, o, p, -rng.int(10, 18), -8, -4, { t: `${insult.replace('them', 'me').replace('their', 'my')}`, w: -9 });
      ext(p, 'karma', -2);
      if ((o.rels[p.id]?.aff ?? 50) < 15 && !['parent', 'child', 'sibling', 'spouse', 'grandparent'].includes(r.kind)) { r.kind = 'rival'; if (o.rels[p.id]) o.rels[p.id]!.kind = 'rival'; return `I ${insult}. ${name} is now my sworn rival.`; }
      return `I ${insult}. ${name} looked deeply hurt.`;
    }
    case 'askmoney': {
      if (n > 2) return `${name} told me to stop asking.`;
      const gen = 1 + mod(o, 'generosity');
      const chance = clamp(((back?.aff ?? 40) - 30) / 70 * gen + grudge * 0.01, 0.02, 0.9);
      if (o.cash <= 0 || !rng.chance(chance)) { feel(s, o, p, -3, 0, -2, { t: 'asked me for money', w: -1 }); return `${name} refused to give me money.`; }
      const amt = Math.max(100, Math.round(o.cash * rng.float(0.005, 0.05) * gen));
      o.cash -= amt;
      pay(s, p, amt, 'Gifts received', `Money from ${fullName(o)}`);
      feel(s, o, p, -1);
      return `${name} gave me ${money(s, amt)}.`;
    }
    case 'lend': {
      const amt = arg ?? price(s, p.country, 500);
      if (p.cash < amt) return 'I do not have that much money.';
      pay(s, p, -amt, 'Gifts', `Money given to ${fullName(o)}`);
      o.cash += amt;
      feel(s, o, p, Math.round(Math.min(15, 3 + amt / price(s, p.country, 200))), 4, 2, { t: `gave me ${money(s, amt)} when I needed it`, w: 6 });
      ext(p, 'karma', 2);
      return `I gave ${name} ${money(s, amt)}. ${cap(heShe(o))} was very grateful.`;
    }
    case 'bestie': {
      if (Object.values(p.rels).filter((x) => x.kind === 'bestfriend').length >= 2) return 'You already have two best friends.';
      if (rng.chance(willing)) { r.kind = 'bestfriend'; if (o.rels[p.id]) o.rels[p.id]!.kind = 'bestfriend'; remember(s, o, p.id, 'became best friends', 8); p.flags.bestFriends = (p.flags.bestFriends ?? 0) + 1; return `${name} and I are now best friends!`; }
      feel(s, o, p, -3);
      return `${name} said ${heShe(o)} prefers to keep things as they are.`;
    }
    case 'befriend': {
      if (rng.chance(willing)) { r.kind = 'friend'; if (o.rels[p.id]) o.rels[p.id]!.kind = 'friend'; remember(s, o, p.id, 'became friends', 5); p.flags.friendsMade = (p.flags.friendsMade ?? 0) + 1; return `${name} and I are now friends.`; }
      return `${name} politely declined.`;
    }
    case 'askout': {
      const lock = romanceLock(s, p, o);
      if (lock) return lock;
      const attraction = (p.stats.looks - 50) / 150 + (p.ext.confidence - 50) / 250 + ((back?.aff ?? 40) - 50) / 120 + mod(o, 'romance') * 0.1;
      if (rng.chance(clamp(0.35 + attraction, 0.05, 0.9))) { startDating(s, p, o); return `${name} said yes! We're officially dating.`; }
      feel(s, o, p, -4, 0, 0, { t: 'asked me out', w: -1 });
      stat(p, 'happiness', -5);
      ext(p, 'confidence', -3);
      return `${name} turned me down.`;
    }
    case 'date': {
      const cost = price(s, p.country, ageOf(s, p) < 18 ? 20 : 80);
      if (p.cash < cost && ageOf(s, p) >= 16) return 'I cannot afford a date right now.';
      if (ageOf(s, p) >= 16) pay(s, p, -cost, 'Leisure', `Date with ${o.first}`);
      const place = rng.pick(['a candle-lit dinner', 'the cinema', 'a walk along the river', 'a comedy club', 'a cooking class', 'stargazing', 'a museum', 'a picnic']);
      const gain = Math.round(rng.int(4, 11) * d);
      feel(s, o, p, gain, 2, 0, rng.chance(0.4) ? { t: `our date at ${place}`, w: 4 } : undefined);
      r.aff = Math.round(clamp(r.aff + gain));
      stat(p, 'happiness', 4 * d);
      return `${name} and I went to ${place}. It was ${gain > 8 ? 'magical' : 'lovely'}.`;
    }
    case 'gesture': {
      const g = rng.pick(['wrote a heartfelt letter', 'cooked their favourite meal', 'planned a surprise weekend away', 'left little notes around the house', 'recreated our first date']);
      const gain = Math.round((rng.int(5, 10) + mod(o, 'romance') * 5) * d);
      feel(s, o, p, gain, 3, 0, { t: g.replace('their', 'my'), w: 5 });
      return `I ${g} for ${name}.`;
    }
    case 'propose': return propose(s, p, o);
    case 'wedding': return wedding(s, p, o, arg ?? 1);
    case 'breakup': {
      endRomance(s, p, o, false);
      stat(p, 'happiness', -6);
      return `I ended things with ${name}.`;
    }
    case 'divorce': return divorce(s, p, o);
    case 'baby': {
      const lock = babyLock(s, p, o);
      if (lock) return lock;
      if ((back?.aff ?? 0) < 45) return `${name} doesn't want a baby with me right now.`;
      if (rng.chance(fertility(s, p, o))) {
        p.pregnancy = { due: s.year + 1, otherParent: o.id };
        return p.gender === 'female' ? 'I am pregnant!' : `${name} is pregnant!`;
      }
      return 'We tried for a baby, but no luck this time.';
    }
    case 'movein': {
      if (!rng.chance(willing)) return `${name} isn't ready to move in yet.`;
      o.flags.livesWithPlayer = 1;
      o.home = { kind: 'rent', rent: 0, label: 'With partner' };
      feel(s, o, p, 5, 5, 0, { t: 'moved in together', w: 7 });
      return `${name} moved in with me!`;
    }
    case 'counselling': {
      const cost = price(s, p.country, 900);
      if (p.cash < cost) return `Counselling costs ${money(s, cost)}.`;
      pay(s, p, -cost, 'Healthcare', 'Couples counselling');
      const fix = rng.int(6, 16);
      feel(s, o, p, fix, 6, 2, { t: 'worked through our problems in counselling', w: 6 });
      r.aff = Math.round(clamp(r.aff + fix));
      return `${name} and I went to couples counselling. We understand each other better now.`;
    }
    case 'play': case 'read': case 'homework': {
      const gain = Math.round(rng.int(4, 9) * d);
      feel(s, o, p, gain, 2, 0, rng.chance(0.25) ? { t: id === 'read' ? 'read me stories at bedtime' : id === 'play' ? 'played games with me' : 'helped me with homework', w: 4 } : undefined);
      if (id === 'homework' || id === 'read') stat(o, 'smarts', rng.int(0, 2) * d);
      stat(p, 'happiness', 2 * d);
      return id === 'play' ? `I played ${rng.pick(['hide and seek', 'board games', 'in the garden', 'with building blocks', 'make-believe'])} with ${name}.` : id === 'read' ? `I read ${name} a bedtime story.` : `I helped ${name} with ${hisHer(o)} homework.`;
    }
    case 'advice': {
      const adv = rng.pick(['to always be kind', 'to save money early', 'to follow their dreams', 'to work hard at school', 'to choose friends wisely']);
      if (rng.chance(0.6)) { feel(s, o, p, 4, 2, 3, { t: `told me ${adv.replace('their', 'my')}`, w: 3 }); ext(o, 'discipline', 2); return `I told ${name} ${adv}. ${cap(heShe(o))} actually listened.`; }
      feel(s, o, p, -2);
      return `I told ${name} ${adv}. ${cap(heShe(o))} rolled ${hisHer(o)} eyes.`;
    }
    case 'moveout': {
      o.home = { kind: 'rent', rent: 0, label: 'Own place' };
      feel(s, o, p, -4, 0, 0, { t: 'asked me to move out', w: -2 });
      return `${name} moved out to a place of ${hisHer(o)} own.`;
    }
    case 'care': {
      feel(s, o, p, rng.int(6, 12), 5, 4, { t: 'cared for me in old age', w: 8 });
      stat(o, 'health', rng.int(1, 4));
      stat(o, 'happiness', rng.int(3, 8));
      ext(p, 'stress', 4);
      ext(p, 'karma', 2);
      return `I spent time caring for ${name}. ${cap(heShe(o))} was so grateful.`;
    }
    case 'flatter': {
      if (n > 2) return 'Your boss is starting to find this suspicious.';
      feel(s, o, p, rng.int(2, 6) * d, 0, -1);
      return `I told my boss ${name} that ${heShe(o)} is the best manager I've ever had.`;
    }
    case 'complain': {
      if (rng.chance(0.5)) { feel(s, o, p, -10, -8, 0, { t: 'complained about me to HR', w: -8 }); if (p.job) p.job.perf = Math.round(clamp(p.job.perf - 5)); return `I raised a formal complaint about ${name}. HR investigated, but ${heShe(o)} kept ${hisHer(o)} job — and knows it was me.`; }
      stat(p, 'happiness', 4);
      return `My complaint about ${name} was upheld. The workplace improved.`;
    }
    case 'cutoff': {
      dropRel(s, p, o.id);
      return `I cut ${name} out of my life.`;
    }
  }
  return 'Nothing happened.';
}

function timeActivities(s: GameState, p: Person, o: Person): string[] {
  const a = Math.min(ageOf(s, p), ageOf(s, o));
  if (a < 6) return ['played in the park', 'built a blanket fort', 'fed the ducks', 'watched cartoons'];
  if (a < 13) return ['played video games', 'rode bikes around the neighbourhood', 'went to the cinema', 'built a treehouse', 'went swimming'];
  if (a < 18) return ['hung out at the shopping centre', 'went to a gig', 'played football', 'binge-watched a series', 'went to a fair'];
  return ['went out for dinner', 'went on a hike', 'watched a film', 'went to a concert', 'cooked a meal together', 'went to the theatre', 'played board games', 'went for coffee', 'took a day trip to the coast', 'went to a museum'];
}
function conversationTopics(s: GameState, p: Person, o: Person): string[] {
  const t = ['the meaning of life', 'old times', 'our favourite films', 'travel plans', 'the news', 'music', 'food', 'family gossip', 'sport', 'books', 'our dreams for the future', 'a funny thing that happened'];
  if (o.job) t.push(`${hisHer(o)} work`);
  if (ageOf(s, o) > 65) t.push('how things used to be');
  if (ageOf(s, p) < 13) t.push('dinosaurs', 'outer space', 'cartoons');
  return t;
}

export function inverseKind(k: RelKind): RelKind {
  switch (k) {
    case 'parent': return 'child';
    case 'child': return 'parent';
    case 'grandparent': return 'grandchild';
    case 'grandchild': return 'grandparent';
    case 'boss': return 'coworker';
    default: return k;
  }
}

export function startDating(s: GameState, p: Person, o: Person): void {
  const rng = R(s);
  if (!p.rels[o.id]) relate(s, p, o, 'partner', 'partner', rng.int(55, 75), rng.int(55, 80));
  p.rels[o.id]!.kind = 'partner';
  if (!o.rels[p.id]) o.rels[p.id] = { kind: 'partner', aff: 65, trust: 55, respect: 55, since: s.year, last: s.year, mem: [] };
  o.rels[p.id]!.kind = 'partner';
  p.rels[o.id]!.since = s.year;
  o.rels[p.id]!.since = s.year;
  remember(s, o, p.id, 'started dating', 6);
  p.partnerId = o.id;
  o.partnerId = p.id;
  p.flags.relationships = (p.flags.relationships ?? 0) + 1;
}

export function endRomance(s: GameState, p: Person, o: Person, theyEnded: boolean): void {
  if (p.rels[o.id]) p.rels[o.id]!.kind = 'ex';
  if (o.rels[p.id]) { o.rels[p.id]!.kind = 'ex'; remember(s, o, p.id, theyEnded ? 'I ended our relationship' : 'broke up with me', theyEnded ? -2 : -10); }
  if (p.partnerId === o.id) delete p.partnerId;
  if (o.partnerId === p.id) delete o.partnerId;
  if (p.spouseId === o.id) delete p.spouseId;
  if (o.spouseId === p.id) delete o.spouseId;
  delete o.flags.livesWithPlayer;
  if (p.pregnancy?.otherParent === o.id) { /* baby still arrives */ }
}

function propose(s: GameState, p: Person, o: Person): string {
  const rng = R(s);
  const back = o.rels[p.id];
  const ring = price(s, p.country, 2500);
  if (p.cash < ring) return `A ring costs about ${money(s, ring)}, which you cannot afford.`;
  const years = s.year - (p.rels[o.id]?.since ?? s.year);
  const chance = clamp(((back?.aff ?? 50) - 45) / 50 + years * 0.06 + mod(o, 'romance') * 0.1 + memoryWeight(s, o, p.id) * 0.01, 0.03, 0.95);
  pay(s, p, -ring, 'Gifts', 'Engagement ring');
  if (rng.chance(chance)) {
    p.rels[o.id]!.kind = 'fiance';
    if (back) back.kind = 'fiance';
    remember(s, o, p.id, 'proposed to me', 12);
    stat(p, 'happiness', 12);
    return `I got down on one knee and proposed to ${o.first}. ${cap(heShe(o))} said YES!`;
  }
  feel(s, o, p, -8, 0, 0, { t: 'proposed too soon', w: -4 });
  stat(p, 'happiness', -12);
  return `I proposed to ${o.first}, but ${heShe(o)} said ${heShe(o)} wasn't ready. Ouch.`;
}

function wedding(s: GameState, p: Person, o: Person, tier: number): string {
  const costs = [0, 800, 15000, 60000];
  const names = ['a courthouse ceremony', 'an intimate ceremony', 'a big traditional wedding', 'a lavish destination wedding'];
  const tIdx = Math.max(0, Math.min(3, tier));
  const cost = price(s, p.country, costs[tIdx]!);
  if (p.cash < cost) return `That wedding would cost ${money(s, cost)}.`;
  if (cost) pay(s, p, -cost, 'Wedding', `Wedding — ${names[tIdx]}`);
  p.rels[o.id]!.kind = 'spouse';
  if (o.rels[p.id]) o.rels[p.id]!.kind = 'spouse';
  p.spouseId = o.id;
  o.spouseId = p.id;
  delete p.partnerId;
  delete o.partnerId;
  o.flags.livesWithPlayer = 1;
  remember(s, o, p.id, 'our wedding day', 15);
  feel(s, o, p, 10 + tIdx * 2, 5);
  stat(p, 'happiness', 15 + tIdx * 2);
  p.flags.marriages = (p.flags.marriages ?? 0) + 1;
  return `${o.first} and I got married in ${names[tIdx]}! It was the happiest day of my life.`;
}

function divorce(s: GameState, p: Person, o: Person): string {
  const lawyer = price(s, p.country, 8000);
  pay(s, p, -lawyer, 'Legal', 'Divorce lawyers');
  const settlement = Math.round(Math.max(0, p.cash + p.savings) * (p.flags.prenup ? 0.1 : 0.4));
  if (settlement > 0) {
    const fromSavings = Math.min(p.savings, settlement);
    p.savings -= fromSavings;
    pay(s, p, -(settlement - fromSavings), 'Legal', 'Divorce settlement');
    if (fromSavings) s.ledger.push({ y: s.year, amt: -fromSavings, cat: 'Legal', d: 'Divorce settlement (from savings)' });
    o.cash += settlement;
  }
  endRomance(s, p, o, false);
  stat(p, 'happiness', -15);
  p.flags.divorces = (p.flags.divorces ?? 0) + 1;
  return `${o.first} and I divorced. The settlement cost me ${money(s, settlement + lawyer)}.`;
}

// ------------------------------------------------------------ meeting people
export function datingCandidates(s: GameState, p: Person, pref: 'any' | Gender): Person[] {
  const rng = R(s);
  const age = ageOf(s, p);
  const out: Person[] = [];
  for (let i = 0; i < 3; i++) {
    const g: Gender = pref === 'any' ? (rng.chance(0.5) ? 'male' : 'female') : pref;
    const lo = age < 18 ? Math.max(13, age - 1) : Math.max(18, age - 6);
    const hi = age < 18 ? Math.min(17, age + 1) : age + 6;
    const c = makeNPC(s, { minAge: lo, maxAge: hi, country: p.country, city: p.city, gender: g });
    c.flags.candidate = s.year;
    out.push(c);
  }
  return out;
}

export function compatibility(p: Person, o: Person): number {
  let c = 50;
  for (const t of p.traits) { if (o.traits.includes(t)) c += 10; }
  c -= Math.abs(p.stats.smarts - o.stats.smarts) * 0.2;
  c += (o.stats.looks - 50) * 0.1;
  return Math.round(clamp(c + (hasTrait(o, 'warm') ? 8 : 0) + (hasTrait(o, 'hotheaded') ? -8 : 0)));
}

export function pursueCandidate(s: GameState, p: Person, o: Person): string {
  const rng = R(s);
  const chance = clamp(0.3 + (p.stats.looks - o.stats.looks) / 150 + (p.ext.confidence - 50) / 200 + compatibility(p, o) / 300, 0.05, 0.92);
  if (Object.values(p.rels).some((r) => isRomantic(r.kind))) return 'You are already in a relationship.';
  if (rng.chance(chance)) {
    delete o.flags.candidate;
    startDating(s, p, o);
    return `${o.first} agreed to go out with me. We're now dating!`;
  }
  stat(p, 'happiness', -3);
  return `${o.first} wasn't interested.`;
}

export function cleanupCandidates(s: GameState): void {
  for (const o of Object.values(s.people)) {
    if (o.flags.candidate !== undefined && Object.keys(o.rels).length === 0 && !(o.flags.app !== undefined && o.flags.app >= s.year - 1)) delete s.people[o.id];
  }
}

export function makeFriend(s: GameState, p: Person, where: string): string {
  const rng = R(s);
  const age = ageOf(s, p);
  const o = makeNPC(s, { minAge: Math.max(5, age - 5), maxAge: age + (age > 25 ? 10 : 3), country: p.country, city: p.city });
  const chance = 0.45 + mod(p, 'social') * 0.3 + (p.ext.confidence - 50) / 200;
  if (!rng.chance(chance)) { delete s.people[o.id]; return `I tried to make friends at ${where}, but nobody really clicked.`; }
  relate(s, p, o, 'friend', 'friend', rng.int(45, 65), Math.round(clamp(rng.int(45, 70) + (p.id === s.playerId ? repFirstImpression(s, p) : 0))));
  remember(s, o, p.id, `met at ${where}`, 4);
  p.flags.friendsMade = (p.flags.friendsMade ?? 0) + 1;
  return `I met ${fullName(o)} at ${where} and we hit it off. We're friends now.`;
}

export function adoptChild(s: GameState, p: Person): string {
  const age = ageOf(s, p);
  if (age < 21) return 'You must be at least 21 to adopt.';
  if (p.home.kind === 'prison') return 'Not possible in prison.';
  if (p.justice.record.length > 1) return 'Your criminal record makes adoption impossible.';
  const cost = price(s, p.country, 15000);
  if (p.cash < cost) return `Adoption costs about ${money(s, cost)}.`;
  pay(s, p, -cost, 'Children', 'Adoption fees');
  const rng = R(s);
  const spouse = person(s, p.spouseId);
  const kid = makePerson(s, { birthYear: s.year - rng.int(0, 8), country: p.country, city: p.city, last: p.last, wealthClass: p.wealthClass });
  kid.parents = [p.id, ...(spouse ? [spouse.id] : [])];
  p.children.push(kid.id);
  if (spouse) spouse.children.push(kid.id);
  linkNewbornToFamily(s, kid);
  kid.flags.adopted = 1;
  ensureChildSchool(s, kid);
  p.flags.children = (p.flags.children ?? 0) + 1;
  stat(p, 'happiness', 12);
  return `I adopted ${kid.first}, age ${ageOf(s, kid)}. Welcome to the family!`;
}

let ensureChildSchool: (s: GameState, p: Person) => void = () => {};
export function setChildSchoolHook(fn: (s: GameState, p: Person) => void): void { ensureChildSchool = fn; }

export function birth(s: GameState, p: Person): void {
  const preg = p.pregnancy;
  if (!preg || preg.due > s.year) return;
  delete p.pregnancy;
  const rng = R(s);
  const other = person(s, preg.otherParent);
  const parents = [p, ...(other ? [other] : [])];
  const twins = rng.chance(0.03);
  for (let i = 0; i < (twins ? 2 : 1); i++) {
    const g: Gender = rng.chance(0.5) ? 'male' : 'female';
    const kid = makePerson(s, { gender: g, first: pickName(s, p.country, g), birthYear: s.year, country: p.country, city: p.city, parents, last: p.gender === 'female' && other ? other.last : p.last, wealthClass: p.wealthClass });
    linkNewbornToFamily(s, kid);
    p.flags.children = (p.flags.children ?? 0) + 1;
    log(s, `${p.gender === 'female' ? 'I gave birth to' : `${other?.first ?? 'My partner'} gave birth to`} a baby ${g === 'male' ? 'boy' : 'girl'}: ${kid.first}!${twins ? ' (twins!)' : ''}`, 'big');
  }
  stat(p, 'happiness', 15);
  ext(p, 'stress', 8);
}

// ------------------------------------------------------------ yearly social simulation
export function relationsTick(s: GameState, p: Person): void {
  const rng = R(s);
  const age = ageOf(s, p);
  for (const [id, r] of Object.entries(p.rels)) {
    const o = s.people[id];
    if (!o) { delete p.rels[id]; continue; }
    if (!o.alive) continue;
    const back = o.rels[p.id];
    const gap = Math.max(0, s.year - r.last - 1);
    const together = (age < 18 && r.kind === 'parent') || (r.kind === 'child' && ageOf(s, o) < 18) || !!o.flags.livesWithPlayer;
    const base = ({ parent: 62, child: 66, sibling: 52, grandparent: 60, grandchild: 62, spouse: 60, partner: 54, fiance: 58, bestfriend: 52, friend: 40, classmate: 34, coworker: 36, boss: 40, rival: 12, ex: 22, cellmate: 30 } as Record<string, number>)[r.kind] ?? 40;
    const neglect = together ? 0 : ['friend', 'classmate', 'coworker', 'cellmate', 'bestfriend'].includes(r.kind) ? Math.min(32, gap * 5) : ['partner', 'fiance', 'spouse'].includes(r.kind) ? Math.min(28, gap * 4) : Math.min(15, gap * 1.5);
    const loyal = (1 - mod(o, 'loyalty') * 0.5) * diffMul(s, p, 0.7, 1.35);
    if (back) {
      const target = clamp(base + (together ? 8 : 0) - neglect * loyal + Math.max(-40, Math.min(30, memoryWeight(s, o, p.id) * 1.5)));
      back.aff = Math.round(clamp(back.aff + (target - back.aff) * (back.aff > target ? 0.18 : 0.1)));
    }
    const myTarget = clamp(base + (together ? 8 : 0) - neglect);
    r.aff = Math.round(clamp(r.aff + (myTarget - r.aff) * 0.12));
    const a = back?.aff ?? 50;
    // friends drifting apart
    if ((r.kind === 'friend' || r.kind === 'classmate' || r.kind === 'coworker') && a < 12 && rng.chance(0.5)) {
      log(s, `${fullName(o)} and I drifted apart.`, 'neutral');
      dropRel(s, p, id);
      continue;
    }
    // romantic partners
    if (isRomantic(r.kind) && back) {
      const leave = a < 25 ? 0.45 : a < 40 ? 0.12 : 0.01;
      if (rng.chance(leave * (1 - mod(o, 'loyalty') * 0.6))) {
        const k = r.kind;
        endRomance(s, p, o, true);
        stat(p, 'happiness', -12);
        if (k === 'spouse') {
          const settlement = Math.round(Math.max(0, p.cash) * 0.35);
          if (settlement) { pay(s, p, -settlement, 'Legal', 'Divorce settlement'); o.cash += settlement; }
          p.flags.divorces = (p.flags.divorces ?? 0) + 1;
          log(s, `${o.first} filed for divorce. ${cap(heShe(o))} said we had grown apart.${settlement ? ` The settlement cost me ${money(s, settlement)}.` : ''}`, 'bad');
        } else log(s, `${o.first} broke up with me.`, 'bad');
        continue;
      }
      if (r.kind === 'partner' && a > 80 && age >= 22 && ageOf(s, o) >= 22 && s.year - r.since >= 2 && rng.chance(0.2)) {
        // NPC proposes — handled as an event for player choice
        p.flags.npcProposal = Number(o.id.slice(1)) || 1;
      }
    }
    if (r.kind === 'rival' && a > 60) { r.kind = 'friend'; if (back) back.kind = 'friend'; }
  }
}

/** Simulate a significant NPC's own life for one year. */
export function npcLifeTick(s: GameState, o: Person): void {
  if (!o.alive || o.id === s.playerId) return;
  const rng = R(s);
  const age = ageOf(s, o);
  // death
  if (!familyProtected(s, o) && rng.chance(annualDeathChance(s, o))) { killPerson(s, o, deathCause(s, o)); return; }
  // children of NPCs are born (only for family members, to keep the tree interesting)
  const pl = s.people[s.playerId];
  const isFamily = pl && (pl.rels[o.id] && ['parent', 'sibling', 'child', 'grandchild'].includes(pl.rels[o.id]!.kind));
  if (isFamily && age >= 22 && age <= 40 && !o.spouseId && rng.chance(0.12)) {
    const sp = makeNPC(s, { minAge: Math.max(20, age - 4), maxAge: age + 4, country: o.country, city: o.city, gender: o.gender === 'male' ? 'female' : 'male' });
    relate(s, o, sp, 'spouse', 'spouse', rng.int(60, 90), rng.int(60, 90));
    o.spouseId = sp.id;
    sp.spouseId = o.id;
    if (pl.rels[o.id]) log(s, `My ${relLabel(pl, o, pl.rels[o.id]!.kind).toLowerCase()} ${o.first} married ${fullName(sp)}.`, 'good');
  }
  const sp = person(s, o.spouseId);
  if (isFamily && sp && sp.alive && age >= 22 && age <= 42 && o.children.length < 4 && rng.chance(0.13)) {
    const mother = o.gender === 'female' ? o : sp;
    if (mother.gender === 'female' && ageOf(s, mother) <= 44) {
      const kid = makePerson(s, { birthYear: s.year, country: o.country, city: o.city, parents: [o, sp], last: o.gender === 'male' ? o.last : sp.last });
      kid.sig = true;
      linkNewbornToFamily(s, kid);
      if (pl.rels[o.id]) {
        const rk = pl.rels[o.id]!.kind;
        if (rk === 'child') { relate(s, pl, kid, 'grandchild', 'grandparent', 75, 75); pl.flags.grandchildren = (pl.flags.grandchildren ?? 0) + 1; }
        log(s, `My ${relLabel(pl, o, rk).toLowerCase()} ${o.first} had a baby: ${kid.first}.`, 'good');
      }
    }
  }
  // parents of the player may divorce
  if (sp && sp.alive && (o.rels[sp.id]?.aff ?? 60) < 22 && rng.chance(0.15)) {
    delete o.spouseId; delete sp.spouseId;
    if (o.rels[sp.id]) o.rels[sp.id]!.kind = 'ex';
    if (sp.rels[o.id]) sp.rels[o.id]!.kind = 'ex';
    if (pl && pl.rels[o.id]?.kind === 'parent' && pl.rels[sp.id]?.kind === 'parent') log(s, `My parents ${o.first} and ${sp.first} got divorced.`, 'bad');
  } else if (sp && o.rels[sp.id]) {
    o.rels[sp.id]!.aff = Math.round(clamp(o.rels[sp.id]!.aff + rng.normal(0, 4)));
  }
  // npc stats
  o.stats.health = Math.round(clamp(o.stats.health - (age > 50 ? rng.float(0, 2.2) : rng.float(-1, 1))));
  o.stats.happiness = Math.round(clamp(o.stats.happiness + rng.normal(0, 4)));
  if (age === 18 && o.home.kind === 'parents' && rng.chance(0.5)) o.home = { kind: 'rent', rent: 0, label: 'Own place' };
}

/** Mark someone as dead and handle the consequences for the player. */
/** Infinity Mode: 'Protect my family' keeps close relatives from dying of natural causes. */
export function familyProtected(s: GameState, o: Person): boolean {
  if (!cheatOn(s, 'protectFamily')) return false;
  const pl = s.people[s.playerId];
  const k = pl?.rels[o.id]?.kind;
  return !!k && ['parent', 'child', 'sibling', 'grandparent', 'grandchild', 'spouse', 'partner', 'fiance'].includes(k);
}

export function killPerson(s: GameState, o: Person, cause: string): void {
  o.alive = false;
  o.deathYear = s.year;
  o.deathCause = cause;
  if (o.job) {
    const tr = o.job;
    o.jobs.push({ title: jobTitleOf(tr.trackId, tr.level), employer: tr.employer, trackId: tr.trackId, level: tr.level, from: s.year - tr.years, to: s.year, reason: 'Died in service' });
    o.job = undefined;
  }
  delete o.pregnancy;
  const pl = s.people[s.playerId];
  if (!pl || o.id === s.playerId) return;
  const r = pl.rels[o.id];
  if (r) {
    const close = ['parent', 'child', 'spouse', 'sibling', 'grandparent', 'bestfriend', 'partner', 'fiance', 'grandchild'].includes(r.kind);
    log(s, `My ${relLabel(pl, o, r.kind).toLowerCase()} ${fullName(o)} died at the age of ${ageOf(s, o)}. Cause: ${cause.toLowerCase()}.`, close ? 'bad' : 'neutral');
    if (close) { stat(pl, 'happiness', -rng0(s, 8, 20)); pl.flags.bereavements = (pl.flags.bereavements ?? 0) + 1; }
    if (isRomantic(r.kind)) { delete pl.spouseId; delete pl.partnerId; }
    // inheritance
    if (['parent', 'grandparent', 'spouse'].includes(r.kind) && o.cash > 0) {
      const heirs = [o.spouseId, ...o.children].map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive);
      if (heirs.some((h) => h.id === pl.id)) {
        const share = Math.round(o.cash * (r.kind === 'spouse' ? 1 : 1 / heirs.length) * (r.kind === 'grandparent' ? 0.25 : 1));
        if (share > 0) {
          pay(s, pl, share, 'Inheritance', `Inheritance from ${fullName(o)}`);
          o.cash -= share;
          log(s, `I inherited ${money(s, share)} from ${o.first}'s estate.`, 'good');
          pl.flags.inherited = (pl.flags.inherited ?? 0) + share;
        }
      }
    }
  }
  for (const pet of Object.values(s.pets)) if (pet.ownerId === o.id && pet.alive) pet.ownerId = pl.id;
  // a dead owner's businesses pass to family (the player first, if they are family), or close
  const family = [o.spouseId, ...o.children].map((id) => person(s, id)).filter((x): x is Person => !!x && x.alive);
  const heir = family.find((x) => x.id === pl.id) ?? family[0];
  for (const b of Object.values(s.businesses)) {
    if (b.ownerId !== o.id || b.closed) continue;
    if (heir) {
      b.ownerId = heir.id;
      if (heir.id === pl.id) log(s, `I inherited ${b.name} from ${o.first}.`, 'big');
    } else { b.closed = s.year; b.closedReason = 'Owner died without heirs'; }
  }
  if (pl.spouseId === o.id) delete pl.spouseId;
}
function rng0(s: GameState, a: number, b: number): number { return R(s).int(a, b); }

export function familyMembers(s: GameState, p: Person): Person[] {
  return Object.entries(p.rels).filter(([, r]) => ['parent', 'child', 'sibling', 'grandparent', 'grandchild', 'spouse'].includes(r.kind)).map(([id]) => s.people[id]).filter((x): x is Person => !!x);
}

export function relGroups(s: GameState, p: Person): { title: string; people: Person[] }[] {
  const groups: [string, RelKind[]][] = [
    ['Family', ['parent', 'sibling', 'grandparent', 'spouse', 'child', 'grandchild']],
    ['Love', ['partner', 'fiance']],
    ['Friends', ['bestfriend', 'friend']],
    ['School', ['classmate']],
    ['Work', ['boss', 'coworker']],
    ['Others', ['rival', 'ex', 'cellmate']],
  ];
  return groups.map(([title, kinds]) => ({
    title,
    people: Object.entries(p.rels).filter(([, r]) => kinds.includes(r.kind)).map(([id]) => s.people[id]).filter((x): x is Person => !!x)
      .sort((a, b) => Number(b.alive) - Number(a.alive) || kinds.indexOf(p.rels[a.id]!.kind) - kinds.indexOf(p.rels[b.id]!.kind) || a.birthYear - b.birthYear),
  })).filter((g) => g.people.length);
}

export function countryName(id: string): string { return country(id).name; }
