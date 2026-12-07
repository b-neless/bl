// Second batch of original events: business, royalty, family drama, later life and the wider world.
import type { EventDef, EvCtx } from '../engine/events.js';
import { returnDisplays } from '../engine/venues.js';
import type { Person, RelKind, StatKey, ExtKey, Business } from '../engine/types.js';
import { stat, ext, feel, remember, price, pay, money, fullName, heShe, hisHer, cap, ageOf, counter } from '../engine/core.js';
import { adoptPet, myPets } from '../engine/pets.js';
import { ownedBusinesses } from '../engine/business.js';

type Fx = Partial<Record<StatKey | ExtKey, number>>;
function fx(c: EvCtx, e: Fx): void {
  for (const [k, v] of Object.entries(e)) {
    if (k === 'happiness' || k === 'health' || k === 'smarts' || k === 'looks') stat(c.p, k, v!);
    else ext(c.p, k as ExtKey, v!);
  }
}
const $ = (c: EvCtx, usd: number) => price(c.s, c.p.country, usd);
const M = (c: EvCtx, cents: number) => money(c.s, cents);
const afford = (usd: number) => (c: EvCtx) => (c.p.cash >= $(c, usd) ? undefined : `You need ${M(c, $(c, usd))}.`);
function rel(c: EvCtx, kinds: RelKind[], f?: (o: Person) => boolean): Person | undefined {
  const opts = Object.entries(c.p.rels).filter(([, r]) => kinds.includes(r.kind)).map(([id]) => c.s.people[id]).filter((o): o is Person => !!o && o.alive && (!f || f(o)));
  return opts.length ? c.rng.pick(opts) : undefined;
}
const O = (c: EvCtx) => c.o!;
const biz = (c: EvCtx): Business | undefined => ownedBusinesses(c.s, c.p)[0];
const hasBiz = (c: EvCtx) => ownedBusinesses(c.s, c.p).length > 0;
const royal = (c: EvCtx) => c.p.fameCareer?.kind === 'royal';
const approval = (c: EvCtx, d: number) => { const fc = c.p.fameCareer; if (fc) fc.extra.approval = Math.max(0, Math.min(100, Math.round(Number(fc.extra.approval ?? 60) + d))); };

export const EVENTS2: EventDef[] = [
  // ---------------------------------------------------------------- business
  { id: 'b_buyout', title: 'An Offer on the Table', cat: 'business', min: 18, cooldown: 5, weight: (c) => (hasBiz(c) ? 4 : 0), when: (c) => hasBiz(c) && biz(c)!.valuation > 0,
    text: (c) => `A rival group wants to buy ${biz(c)!.name} for ${M(c, Math.round(biz(c)!.valuation * 1.25 * biz(c)!.stake / 100))} — 25% above its value.`,
    choices: [
      { label: 'Accept and cash out', run: (c) => { const b = biz(c)!; const amt = Math.round(b.valuation * 1.25 * b.stake / 100); pay(c.s, c.p, Math.round(amt * 0.9), 'Business', `Sale of ${b.name} (after tax)`); returnDisplays(c.s, b); b.closed = c.s.year; b.closedReason = 'Sold to a rival'; counter(c.s, 'businessesSold'); fx(c, { happiness: 8, stress: -10 }); return `I sold ${b.name} for ${M(c, amt)}.`; } },
      { label: 'Decline — it is not for sale', run: (c) => { fx(c, { confidence: 3 }); return `I turned the offer down. ${biz(c)!.name} stays in the family.`; } },
    ] },
  { id: 'b_strike', title: 'Staff Walkout', cat: 'business', min: 18, cooldown: 6, weight: (c) => (hasBiz(c) && biz(c)!.morale < 40 ? 5 : 0), when: (c) => hasBiz(c) && biz(c)!.morale < 40,
    text: (c) => `Staff at ${biz(c)!.name} are threatening to walk out over pay and conditions.`,
    choices: [
      { label: 'Agree to a pay rise', run: (c) => { const b = biz(c)!; b.wageLevel = Math.min(1.2, b.wageLevel + 0.15); b.morale = Math.min(100, b.morale + 25); return 'I agreed a pay rise. The team went back to work happier.'; } },
      { label: 'Negotiate a compromise', run: (c) => { const b = biz(c)!; b.morale = Math.min(100, b.morale + 12); fx(c, { stress: 4 }); return 'After a long meeting we agreed better rotas and a small bonus.'; } },
      { label: 'Refuse', run: (c) => { const b = biz(c)!; b.morale = Math.max(0, b.morale - 15); b.reputation = Math.max(0, b.reputation - 10); b.cash -= Math.round(b.cash * 0.1); return 'I refused. The walkout lasted two weeks and the story hit the local news.'; } },
    ] },
  { id: 'b_supplier', title: 'Supplier Scandal', cat: 'business', min: 18, cooldown: 8, weight: (c) => (hasBiz(c) ? 2 : 0), when: hasBiz,
    text: (c) => `A journalist reveals that one of ${biz(c)!.name}'s suppliers has been cutting corners on safety.`,
    choices: [
      { label: 'Drop the supplier publicly', run: (c) => { const b = biz(c)!; b.reputation = Math.min(100, b.reputation + 6); b.cash -= Math.round(Math.max(0, b.cash) * 0.05); return 'I dropped the supplier and found a better one. Customers respected the decision.'; } },
      { label: 'Quietly switch later', run: (c) => { const b = biz(c)!; if (c.rng.chance(0.4)) { b.reputation = Math.max(0, b.reputation - 15); return 'The press found out I had kept using them. Reputation took a beating.'; } return 'Nobody noticed the delay.'; } },
    ] },
  { id: 'b_investor', title: 'An Angel Investor', cat: 'business', min: 18, cooldown: 10, weight: (c) => (hasBiz(c) && biz(c)!.stake === 100 ? 2 : 0), when: (c) => hasBiz(c) && biz(c)!.stake === 100,
    text: (c) => `An investor offers ${M(c, Math.round(biz(c)!.valuation * 0.2 + $(c, 50000)))} for a 20% stake in ${biz(c)!.name}.`,
    choices: [
      { label: 'Take the investment', run: (c) => { const b = biz(c)!; b.cash += Math.round(b.valuation * 0.2 + $(c, 50000)); b.stake = 80; return `${b.name} raised fresh capital. I now own 80%.`; } },
      { label: 'Keep full control', run: () => 'I kept 100% of the business.' },
    ] },
  // ---------------------------------------------------------------- royalty
  { id: 'r_wedding', title: 'A Royal Engagement', cat: 'royal', min: 22, cooldown: 30, weight: (c) => (royal(c) && rel(c, ['fiance']) ? 6 : 0), when: (c) => royal(c) && !!rel(c, ['fiance']),
    who: (c) => rel(c, ['fiance']),
    text: (c) => `The palace must decide how to celebrate your engagement to ${O(c).first}.`,
    choices: [
      { label: 'A grand state wedding', run: (c) => { approval(c, 10); fx(c, { happiness: 10, fame: 8 }); remember(c.s, O(c), c.p.id, 'planned a grand royal wedding', 6); return 'The nation lined the streets for news of our grand wedding plans.'; } },
      { label: 'A quiet private ceremony', run: (c) => { approval(c, -3); fx(c, { happiness: 6 }); remember(c.s, O(c), c.p.id, 'kept our wedding private', 4); return 'We chose a small private ceremony. Some called it refreshing; others, a snub.'; } },
    ] },
  { id: 'r_paparazzi', title: 'Long Lenses', cat: 'royal', min: 14, cooldown: 4, weight: (c) => (royal(c) ? 4 : 0), when: royal,
    text: () => 'Photographers have been camped outside your holiday villa all week.',
    choices: [
      { label: 'Pose for one official photo', run: (c) => { approval(c, 3); return 'I agreed to one official photocall. The photographers left us alone after that.'; } },
      { label: 'Take legal action', run: (c) => { approval(c, -2); fx(c, { stress: 5 }); return 'The palace lawyers sent warnings to three newspapers.'; } },
      { label: 'Ignore them', run: (c) => { fx(c, { stress: 6 }); return 'I tried to ignore them. The pictures were everywhere by Monday.'; } },
    ] },
  { id: 'r_crisis', title: 'A Nation in Mourning', cat: 'royal', min: 18, cooldown: 12, weight: (c) => (royal(c) ? 2 : 0), when: royal,
    text: () => 'A terrible storm has devastated a coastal region. The country looks to the royal family.',
    choices: [
      { label: 'Visit the affected towns', run: (c) => { approval(c, 8); fx(c, { karma: 4, stress: 4 }); return 'I spent three days meeting families and rescue crews. The visit meant a great deal to people.'; } },
      { label: 'Release a statement', run: (c) => { approval(c, 1); return 'The palace issued a statement of sympathy.'; } },
    ] },
  // ---------------------------------------------------------------- family & relationships
  { id: 'f_secret_sibling', title: 'A Family Secret', cat: 'family', min: 18, once: true, weight: 0.4, when: (c) => c.p.parents.some((id) => c.s.people[id]?.alive),
    who: (c) => rel(c, ['parent']),
    text: (c) => `${O(c).first} sits you down. "There is something I should have told you years ago — you have a half-sibling."`,
    choices: [
      { label: 'Ask to meet them', run: (c) => { feel(c.s, O(c), c.p, 8, 8, 0, { t: 'handled the family secret with grace', w: 7 }); fx(c, { happiness: 3 }); return `I asked ${O(c).first} to put us in touch. We met for coffee and found we laugh the same way.`; } },
      { label: 'Be angry about the secret', run: (c) => { feel(c.s, O(c), c.p, -10, -5, 0, { t: 'was furious about the family secret', w: -6 }); fx(c, { stress: 6 }); return `I was hurt that ${O(c).first} kept it from me for so long.`; } },
    ] },
  { id: 'f_holiday_plans', title: 'Holiday Plans', cat: 'family', min: 25, cooldown: 3, weight: 2, when: (c) => !!rel(c, ['spouse', 'partner']) && c.p.home.kind !== 'prison',
    who: (c) => rel(c, ['spouse', 'partner']),
    text: (c) => `${O(c).first} wants to spend the holidays with ${hisHer(O(c))} family. You wanted a trip away.`,
    choices: [
      { label: 'Go to their family', run: (c) => { feel(c.s, O(c), c.p, 8, 3, 0, { t: 'spent the holidays with my family', w: 4 }); fx(c, { happiness: 1 }); return `We spent the holidays with ${O(c).first}'s family. Lots of board games.`; } },
      { label: 'Book the trip anyway', lock: afford(1500), run: (c) => { pay(c.s, c.p, -$(c, 1500), 'Travel', 'Holiday trip'); feel(c.s, O(c), c.p, -3); fx(c, { happiness: 6 }); return 'We went away. It was lovely, though there was a slight frost on the flight out.'; } },
      { label: 'Split the time', run: (c) => { feel(c.s, O(c), c.p, 4); return 'We split the holidays between both. Everyone was mostly happy.'; } },
    ] },
  { id: 'f_ill_parent_care', title: 'Who Will Care?', cat: 'family', min: 30, cooldown: 8, weight: 2, when: (c) => !!rel(c, ['parent'], (o) => ageOf(c.s, o) >= 75 && o.stats.health < 45),
    who: (c) => rel(c, ['parent'], (o) => ageOf(c.s, o) >= 75 && o.stats.health < 45),
    text: (c) => `${O(c).first} can no longer live safely alone.`,
    choices: [
      { label: 'Move them in with you', run: (c) => { feel(c.s, O(c), c.p, 15, 10, 6, { t: 'took me into their home', w: 12 }); fx(c, { stress: 10, karma: 6 }); O(c).flags.livesWithPlayer = 1; return `${O(c).first} moved in with me. It is hard work, but I am glad we have this time.`; } },
      { label: 'Pay for a good care home', lock: afford(30000), run: (c) => { pay(c.s, c.p, -$(c, 30000), 'Family', `Care home for ${O(c).first}`); feel(c.s, O(c), c.p, 4); stat(O(c), 'health', 6); return `I found ${O(c).first} a place at a well-run care home.`; } },
      { label: 'Leave it to siblings', run: (c) => { feel(c.s, O(c), c.p, -10, -6, 0, { t: 'left my care to others', w: -7 }); for (const [id, r] of Object.entries(c.p.rels)) if (r.kind === 'sibling') { const sib = c.s.people[id]; if (sib) feel(c.s, sib, c.p, -8, -5, 0, { t: 'did not help with our parent', w: -6 }); } return 'I left the caring to my siblings. They have not forgotten.'; } },
    ] },
  { id: 'f_teen_tattoo', title: 'The Tattoo', cat: 'parenting', min: 30, cooldown: 6, weight: 2, when: (c) => !!rel(c, ['child'], (o) => ageOf(c.s, o) >= 15 && ageOf(c.s, o) <= 19),
    who: (c) => rel(c, ['child'], (o) => ageOf(c.s, o) >= 15 && ageOf(c.s, o) <= 19),
    text: (c) => `${O(c).first} came home with a large tattoo of ${c.rng.pick(['a dragon', 'a band logo', 'their own name', 'a cartoon frog'])}.`,
    choices: [
      { label: 'Laugh and admire it', run: (c) => { feel(c.s, O(c), c.p, 8, 4, 0, { t: 'laughed with me about my tattoo', w: 4 }); return `I laughed and asked who designed it. ${O(c).first} was relieved.`; } },
      { label: 'Lecture them', run: (c) => { feel(c.s, O(c), c.p, -6, -2, 2); return `I lectured ${O(c).first} about permanent decisions.`; } },
    ] },
  { id: 'f_kid_talent', title: 'A Natural Talent', cat: 'parenting', min: 25, cooldown: 6, weight: 2, when: (c) => !!rel(c, ['child'], (o) => ageOf(c.s, o) >= 6 && ageOf(c.s, o) <= 15),
    who: (c) => rel(c, ['child'], (o) => ageOf(c.s, o) >= 6 && ageOf(c.s, o) <= 15),
    text: (c) => `${O(c).first}'s teacher says ${heShe(O(c))} has a real gift for ${c.rng.pick(['music', 'maths', 'drawing', 'running', 'chess'])}.`,
    choices: [
      { label: 'Pay for lessons', lock: afford(800), run: (c) => { pay(c.s, c.p, -$(c, 800), 'Children', `Lessons for ${O(c).first}`); stat(O(c), 'smarts', 4); ext(O(c), 'confidence', 6); feel(c.s, O(c), c.p, 8, 0, 3, { t: 'paid for my lessons', w: 6 }); return `I signed ${O(c).first} up for lessons. ${cap(heShe(O(c)))} is flourishing.`; } },
      { label: 'Encourage them at home', run: (c) => { ext(O(c), 'confidence', 3); feel(c.s, O(c), c.p, 4); return `I encouraged ${O(c).first} to practise at home.`; } },
    ] },
  { id: 'n_friend_wedding_speech', title: 'Best Person', cat: 'social', min: 22, cooldown: 6, weight: 2, when: (c) => !!rel(c, ['bestfriend']),
    who: (c) => rel(c, ['bestfriend']),
    text: (c) => `${O(c).first} is getting married and wants you to give the speech.`,
    choices: [
      { label: 'Write a heartfelt speech', run: (c) => { const ok = c.rng.chance(0.5 + c.p.ext.confidence / 200); feel(c.s, O(c), c.p, ok ? 14 : 6, 4, 0, { t: ok ? 'gave a wonderful speech at my wedding' : 'tried their best at my wedding speech', w: ok ? 9 : 3 }); fx(c, ok ? { confidence: 5 } : { confidence: -3 }); return ok ? 'My speech had the whole room in tears — the good kind.' : 'I forgot half my speech, but everyone clapped kindly.'; } },
      { label: 'Tell embarrassing stories', run: (c) => { const ok = c.rng.chance(0.5); feel(c.s, O(c), c.p, ok ? 10 : -8, 0, 0, { t: ok ? 'roasted me hilariously at my wedding' : 'embarrassed me at my wedding', w: ok ? 6 : -6 }); return ok ? 'The roast went down a storm.' : 'The in-laws did not find my stories funny.'; } },
    ] },
  { id: 'n_rival_success', title: 'Your Rival Succeeds', cat: 'social', min: 16, cooldown: 6, weight: 2, when: (c) => !!rel(c, ['rival']),
    who: (c) => rel(c, ['rival']),
    text: (c) => `Your rival ${fullName(O(c))} has just won a major ${c.rng.pick(['award', 'promotion', 'competition', 'contract'])}.`,
    choices: [
      { label: 'Congratulate them sincerely', run: (c) => { feel(c.s, O(c), c.p, 15, 5, 8, { t: 'congratulated me despite our rivalry', w: 8 }); fx(c, { karma: 3 }); return `I congratulated ${O(c).first}. ${cap(heShe(O(c)))} looked genuinely surprised — and grateful.`; } },
      { label: 'Use it as motivation', run: (c) => { fx(c, { discipline: 5, stress: 3 }); return 'I used the news as fuel and worked twice as hard.'; } },
      { label: 'Spread a rumour', run: (c) => { feel(c.s, O(c), c.p, -15, -10, 0, { t: 'spread rumours about me', w: -10 }); fx(c, { karma: -6 }); return 'I spread a nasty rumour. It made me feel worse, not better.'; } },
    ] },
  // ---------------------------------------------------------------- supernatural (optional mode)
  { id: 'v_stranger', title: 'A Stranger in the Dark', cat: 'supernatural', min: 18, once: true, weight: (c) => (c.s.opts.supernatural && c.p.flags.vampire === undefined ? 3 : 0), when: (c) => !!c.s.opts.supernatural && c.p.flags.vampire === undefined,
    text: () => 'Walking home late, a pale stranger with old-fashioned manners offers you something impossible: eternity.',
    choices: [
      { label: 'Accept the gift', run: (c) => { c.p.flags.vampire = ageOf(c.s, c.p); c.p.flags.thirst = 0; counter(c.s, 'turned'); fx(c, { health: 20 }); return 'I accepted. My heart slowed, then stopped. I will never grow a day older.'; } },
      { label: 'Run', run: (c) => { fx(c, { stress: 8 }); return 'I ran all the way home and locked every door. Was it a dream?'; } },
    ] },
  { id: 'v_hunters', title: 'Hunters', cat: 'supernatural', min: 18, cooldown: 12, weight: (c) => (c.p.flags.vampire !== undefined ? 3 : 0), when: (c) => c.p.flags.vampire !== undefined,
    text: () => 'Someone has been asking questions about you. They carry wooden stakes and old books.',
    choices: [
      { label: 'Move to a new city', run: (c) => { const cities = c.p.city; c.p.city = c.rng.pick(['a quiet northern town', 'the old quarter', 'a coastal village']); fx(c, { stress: -4 }); return `I left ${cities} under cover of night and started again somewhere new.`; } },
      { label: 'Lie low', run: (c) => { if (c.rng.chance(0.75)) return 'I stayed indoors for months. The hunters moved on.'; fx(c, { health: -40 }); return 'They found me. I barely escaped with my unlife.'; } },
    ] },
  { id: 'v_old_friend', title: 'They Have Grown Old', cat: 'supernatural', min: 40, cooldown: 15, weight: (c) => (c.p.flags.vampire !== undefined && !!rel(c, ['friend', 'bestfriend', 'sibling'], (o) => ageOf(c.s, o) > 60) ? 3 : 0), when: (c) => c.p.flags.vampire !== undefined,
    who: (c) => rel(c, ['friend', 'bestfriend', 'sibling'], (o) => ageOf(c.s, o) > 60),
    text: (c) => `${O(c).first} is old and frail now. ${cap(heShe(O(c)))} looks at your unchanged face and asks how.`,
    choices: [
      { label: 'Tell the truth', run: (c) => { feel(c.s, O(c), c.p, c.rng.chance(0.5) ? 8 : -12, 0, 0, { t: 'told me their secret', w: 6 }); return `I told ${O(c).first} everything. ${cap(heShe(O(c)))} was quiet for a long time.`; } },
      { label: 'Blame good genes', run: (c) => { fx(c, { happiness: -3 }); return 'I laughed it off as good genes. The loneliness stung.'; } },
    ] },

  // ---------------------------------------------------------------- life & world
  { id: 'w_heatwave', title: 'Heatwave', cat: 'world', min: 5, cooldown: 8, weight: 1,
    text: () => 'A record-breaking heatwave has hit. It is too hot to sleep.',
    choices: [
      { label: 'Buy a fan and stay inside', lock: afford(40), run: (c) => { pay(c.s, c.p, -$(c, 40), 'Shopping', 'Electric fan'); return 'I bought a fan and hid indoors with the curtains closed.'; } },
      { label: 'Head to the coast', run: (c) => { fx(c, { happiness: 5 }); return 'I spent the hottest days at the beach.'; } },
      { label: 'Check on elderly neighbours', run: (c) => { fx(c, { karma: 5, happiness: 2 }); return 'I checked on the elderly neighbours and brought them cold water.'; } },
    ] },
  { id: 'w_power_cut', title: 'Blackout', cat: 'world', min: 5, cooldown: 8, weight: 1,
    text: () => 'A power cut has plunged the whole street into darkness for the evening.',
    choices: [
      { label: 'Candles and board games', run: (c) => { fx(c, { happiness: 4, stress: -3 }); for (const [id, r] of Object.entries(c.p.rels)) if (['parent', 'sibling', 'spouse', 'child', 'partner'].includes(r.kind)) { const o = c.s.people[id]; if (o?.alive && !o.flags.livesWithPlayer && r.kind !== 'parent') continue; if (o) feel(c.s, o, c.p, 3); } return 'We played board games by candlelight. Honestly, one of the best nights in ages.'; } },
      { label: 'Go to bed early', run: (c) => { fx(c, { health: 1 }); return 'I went to bed at 8pm and slept like a baby.'; } },
    ] },
  { id: 'w_lost_dog', title: 'A Lost Dog', cat: 'random', min: 8, cooldown: 10, weight: 1, when: (c) => myPets(c.s, c.p).length < 5,
    text: () => 'A muddy dog with no collar has been following you all the way home.',
    choices: [
      { label: 'Find its owner', run: (c) => { fx(c, { karma: 5, happiness: 3 }); return 'I posted on the community board and reunited the dog with a tearful family.'; } },
      { label: 'Keep it (after checking for a chip)', run: (c) => adoptPet(c.s, c.p, 'Dog', 'free') },
    ] },
  { id: 'w_identity_theft', title: 'Suspicious Activity', cat: 'money', min: 20, cooldown: 12, weight: 1,
    text: (c) => `Your bank flags ${M(c, $(c, 900))} of purchases you did not make.`,
    choices: [
      { label: 'Report it immediately', run: () => 'I reported it straight away. The bank refunded everything and issued a new card.' },
      { label: 'Wait and see', run: (c) => { const loss = Math.min(Math.max(0, c.p.cash), $(c, 900)); pay(c.s, c.p, -loss, 'Other', 'Card fraud (not reported in time)'); fx(c, { stress: 6 }); return `I waited too long. ${M(c, loss)} could not be recovered.`; } },
    ] },
  { id: 'w_bucket_list', title: 'The Bucket List', cat: 'life', min: 60, once: true, weight: 3,
    text: () => 'You find an old notebook with a bucket list you wrote at 20.',
    choices: [
      { label: 'Skydive!', run: (c) => { if (c.p.stats.health < 35) { fx(c, { happiness: -2 }); return 'The doctor said absolutely not. I watched other people skydive instead.'; } fx(c, { happiness: 12, confidence: 6 }); return 'I jumped out of a plane at 4,000 metres. I screamed the whole way down and loved it.'; } },
      { label: 'See the northern lights', lock: afford(3000), run: (c) => { pay(c.s, c.p, -$(c, 3000), 'Travel', 'Northern lights trip'); fx(c, { happiness: 12, stress: -10 }); counter(c.s, 'trips'); return 'I stood under the northern lights and cried a little.'; } },
      { label: 'Learn the piano at last', run: (c) => { c.p.skills.music = Math.min(100, (c.p.skills.music ?? 0) + 15); fx(c, { happiness: 6 }); return 'I finally started piano lessons. Never too late.'; } },
    ] },
  { id: 'w_grandparent_wisdom', title: 'Words of Wisdom', cat: 'family', min: 8, max: 25, cooldown: 6, weight: 2, when: (c) => !!rel(c, ['grandparent']),
    who: (c) => rel(c, ['grandparent']),
    text: (c) => `Your ${O(c).gender === 'female' ? 'grandmother' : 'grandfather'} ${O(c).first} wants to tell you a story about when ${heShe(O(c))} was young.`,
    choices: [
      { label: 'Listen closely', run: (c) => { feel(c.s, O(c), c.p, 10, 4, 0, { t: 'listened to my stories', w: 6 }); fx(c, { smarts: 1, happiness: 2 }); return `${O(c).first} told me about ${c.rng.pick(['the year the river froze', 'how they met their first love', 'running a market stall', 'their first job'])}. I will never forget it.`; } },
      { label: 'Check your phone', run: (c) => { feel(c.s, O(c), c.p, -5); return `I half-listened while scrolling. ${O(c).first} noticed.`; } },
    ] },
  { id: 'w_charity_gala', title: 'Charity Gala', cat: 'social', min: 25, cooldown: 4, weight: (c) => (c.p.ext.fame > 30 || c.p.wealthClass >= 3 ? 3 : 0.5),
    text: () => 'You are invited to a glittering charity gala.',
    choices: [
      { label: 'Bid big in the auction', lock: afford(10000), run: (c) => { pay(c.s, c.p, -$(c, 10000), 'Charity', 'Charity gala auction'); fx(c, { karma: 8, fame: 3, happiness: 4 }); return 'I won a signed guitar and the charity raised a fortune.'; } },
      { label: 'Attend and network', run: (c) => { fx(c, { confidence: 3 }); if (c.p.job) c.p.job.perf = Math.min(100, c.p.job.perf + 4); return 'I spent the night networking. Some useful contacts.'; } },
      { label: 'Send apologies', run: () => 'I sent my apologies and stayed home.' },
    ] },
  { id: 'w_bad_haircut', title: 'Hair Disaster', cat: 'random', min: 10, cooldown: 8, weight: 1,
    text: () => 'Your hairdresser went rogue. The result is… bold.',
    choices: [
      { label: 'Own it', run: (c) => { fx(c, { confidence: 4 }); return 'I decided it was a look. Two people asked where I got it done.'; } },
      { label: 'Wear a hat for a month', run: (c) => { fx(c, { happiness: -2 }); return 'I wore a hat everywhere until it grew out.'; } },
      { label: 'Demand a refund', run: (c) => { const r = $(c, 40); pay(c.s, c.p, r, 'Other', 'Haircut refund'); return 'I got my money back. Small victories.'; } },
    ] },
  { id: 'w_stock_tip', title: 'A Hot Tip', cat: 'money', min: 20, cooldown: 8, weight: 1,
    text: () => 'A colleague swears a little-known company is about to triple in value.',
    choices: [
      { label: 'Invest a chunk of savings', lock: afford(2000), run: (c) => { pay(c.s, c.p, -$(c, 2000), 'Investments', 'Speculative stock tip'); if (c.rng.chance(0.25)) { const w = $(c, 2000 * c.rng.float(2, 4)); pay(c.s, c.p, w, 'Investments', 'Stock tip paid off'); return `It actually worked! I made ${M(c, w)}.`; } return 'The stock collapsed a month later. Lesson learned about hot tips.'; } },
      { label: 'Stick to index funds', run: (c) => { fx(c, { smarts: 1 }); return 'I stuck to boring, diversified investing.'; } },
    ] },
  { id: 'w_community_garden', title: 'Community Garden', cat: 'social', min: 12, cooldown: 8, weight: 1,
    text: () => 'Neighbours are turning an empty lot into a community garden.',
    choices: [
      { label: 'Get stuck in', run: (c) => { fx(c, { happiness: 4, karma: 4, fitness: 2 }); c.p.skills.gardening = Math.min(100, (c.p.skills.gardening ?? 0) + 5); return 'I spent weekends digging beds with neighbours I had never spoken to before.'; } },
      { label: 'Donate seeds and tools', lock: afford(60), run: (c) => { pay(c.s, c.p, -$(c, 60), 'Charity', 'Community garden'); fx(c, { karma: 3 }); return 'I donated seeds and a wheelbarrow.'; } },
    ] },
  { id: 'w_jury_famous', title: 'Recognised in Public', cat: 'fame', min: 14, cooldown: 3, weight: (c) => (c.p.ext.fame > 50 ? 4 : 0), when: (c) => c.p.ext.fame > 50,
    text: () => 'A crowd recognises you in the supermarket and asks for selfies.',
    choices: [
      { label: 'Happily pose for everyone', run: (c) => { fx(c, { happiness: 2, fame: 1 }); if (c.p.fameCareer) c.p.fameCareer.fans += 500; return 'I posed for twenty selfies. My frozen peas melted.'; } },
      { label: 'Politely decline', run: (c) => { fx(c, { stress: -2 }); return 'I smiled and explained I was just buying milk today.'; } },
    ] },
];
