// A random "player" that exercises as many systems as possible. Used by the
// test-suite and by scripts/simulate.ts to stress-test the simulation.
import type { GameState, Person } from '../src/engine/types.js';
import { Rng, seedState } from '../src/engine/rng.js';
import { player, ageOf } from '../src/engine/core.js';
import { ACTIVITIES, activityLock, runActivity } from '../src/engine/activities.js';
import { interactionsFor, interact, datingCandidates, pursueCandidate } from '../src/engine/relationships.js';
import { listings, applyForJob, workHarder, askPromotion, askRaise, retire } from '../src/engine/career.js';
import { universityOptions, tradeOptions, gradOptions, enroll, studyHarder } from '../src/engine/education.js';
import { homeListings, buyHome, tradeShares, moveSavings, rentHome, buyVehicle, buyItem, sellAsset, moveInto } from '../src/engine/finance.js';
import { treat, seeDoctor } from '../src/engine/health.js';
import { fameActions, fameAction } from '../src/engine/fame.js';
import { celebActions, celebAct } from '../src/engine/celebrity.js';
import { venueActions, venueAct } from '../src/engine/venues.js';
import { prisonAction } from '../src/engine/justice.js';
import { petAction, myPets } from '../src/engine/pets.js';
import { autoResolve } from '../src/engine/events.js';
import { VEHICLES, ITEMS, RENTALS } from '../src/content/catalog.js';
import { dayLock, dayView, dayAction } from '../src/engine/day.js';
import { travelLock, hasPassport, getPassport, destinations, quote } from '../src/engine/travel.js';
import { takeTrip } from '../src/engine/trip.js';
import { buildLock, buildTargets, checkDraft, planRoom, convertRoom, demolishRoom, commitWorks, buyPlot, uninhabitable } from '../src/engine/build.js';
import { ROOM_KINDS } from '../src/content/rooms.js';
import { auctionLock, cityAuctions, appraise, placeBid, sellables, consign } from '../src/engine/auctions.js';
import { shiftLock, matchLock, startShift, startMatch, shiftView, shiftChoose, finishShift, prisonDayLock, startPrisonDay } from '../src/engine/shifts.js';
import { casesAgainst, crimesAgainst, coverLock, coverTracks, reportLock, reportCrime } from '../src/engine/investigations.js';
import { phoneLock, phoneOf, contacts, textOptions, sendText, phoneCall, answerAsk, appLock, postOptions, makePost, likePost, commentPost, channelLock, startChannel, CHANNEL_NICHES, videoLock, makeVideo, channelTopics, datingLock, datingSetup, swipe, sendScamMoney, askOutLock, appDate, matchChat, OPENERS } from '../src/engine/phone.js';
import { ownedBusinesses, bizActions, bizAction, foundBusiness, foundLock, INDUSTRIES } from '../src/engine/business.js';

export function playYear(s: GameState, seed: number): void {
  const rng = new Rng(seedState(seed ^ (s.year * 2654435761)));
  const p: Person = player(s);
  if (!p.alive) return;
  autoResolve(s, true);
  const age = ageOf(s, p);
  const n = rng.int(2, 6);
  for (let i = 0; i < n; i++) {
    const roll = rng.next();
    try {
      if (roll < 0.3) {
        const opts = ACTIVITIES.filter((a) => !activityLock(s, p, a) && !a.minigame?.startsWith('dating'));
        if (opts.length) {
          const a = rng.pick(opts);
          const sub = a.options?.(s, p).filter((o) => !o.locked);
          runActivity(s, p, a.id, sub?.length ? rng.pick(sub).id : undefined, rng.next());
        }
      } else if (roll < 0.55) {
        const ids = Object.keys(p.rels).filter((id) => s.people[id]);
        if (ids.length) {
          const o = s.people[rng.pick(ids)]!;
          const ints = interactionsFor(s, p, o).filter((x) => !x.locked && !['cutoff', 'divorce', 'insult'].includes(x.id));
          if (ints.length) { const it = rng.pick(ints).id; interact(s, p, o, it, it === 'wedding' ? rng.int(0, 1) : rng.chance(0.5) ? Math.max(100, Math.round(p.cash * 0.01)) : undefined); }
        }
      } else if (roll < 0.65 && age >= 13) {
        if (!p.job || rng.chance(0.1)) {
          const open = listings(s, p).filter((l) => !l.locked);
          if (open.length) applyForJob(s, p, rng.pick(open).trackId, rng.next());
        } else if (rng.chance(0.6)) workHarder(s, p, 1);
        else if (rng.chance(0.5)) askPromotion(s, p);
        else askRaise(s, p);
        if (age > 64 && p.job && rng.chance(0.3)) retire(s, p);
      } else if (roll < 0.72 && age >= 17 && !p.edu.current) {
        const opts = [...universityOptions(s, p), ...tradeOptions(s, p), ...gradOptions(s, p)].filter((o) => !o.locked);
        if (opts.length && rng.chance(0.5)) enroll(s, p, rng.pick(opts).id, rng.pick(['loan', 'parents', 'scholarship', 'cash']));
      } else if (roll < 0.76 && p.edu.current) {
        studyHarder(s, p, 1);
      } else if (roll < 0.82 && age >= 18) {
        const r = rng.next();
        if (r < 0.2) { const l = homeListings(s, p)[rng.int(0, 6)]; if (l) buyHome(s, p, l, rng.chance(0.7)); }
        else if (r < 0.4) { const c = s.econ.companies[rng.int(0, s.econ.companies.length - 1)]!; tradeShares(s, p, c.id, rng.chance(0.7) ? rng.int(1, 30) : -rng.int(1, 30)); }
        else if (r < 0.5) moveSavings(s, p, rng.chance(0.5) ? Math.round(p.cash * 0.3) : -Math.round(p.savings * 0.5));
        else if (r < 0.6 && p.home.kind === 'parents') rentHome(s, p, rng.pick(RENTALS).id);
        else if (r < 0.7) buyVehicle(s, p, rng.pick(VEHICLES).id, rng.chance(0.5));
        else if (r < 0.8) buyItem(s, p, rng.pick(ITEMS).id);
        else if (p.assets.length && rng.chance(0.3)) sellAsset(s, p, rng.pick(p.assets).id);
      } else if (roll < 0.88) {
        if (p.conditions.some((c) => !c.diagnosed)) seeDoctor(s, p);
        const c = p.conditions.find((x) => x.diagnosed);
        if (c) treat(s, p, c.id, rng.pick(['standard', 'specialist']));
      } else if (roll < 0.92 && p.fameCareer) {
        const acts = fameActions(s, p).filter((a) => !a.locked && a.id !== 'quit');
        if (acts.length) fameAction(s, p, rng.pick(acts).id, rng.next());
        const ca = celebActions(s, p).filter((a) => !a.locked);
        if (ca.length && rng.chance(0.6)) celebAct(s, p, rng.pick(ca).id);
      } else if (roll < 0.935 && age >= 18) {
        const mine = ownedBusinesses(s, p);
        if (!mine.length || (rng.chance(0.05) && mine.length < 3)) {
          const ind = rng.pick(INDUSTRIES);
          const fin = rng.chance(0.5) ? 'loan' : 'cash';
          if (!foundLock(s, p, ind, fin)) foundBusiness(s, p, ind.id, fin);
        } else {
          const b = rng.pick(mine);
          const acts = bizActions(s, p, b).filter((a) => !a.locked && (a.id !== 'sell' || rng.chance(0.05)) && a.id !== 'ipo');
          if (acts.length) bizAction(s, p, b, rng.pick(acts).id, rng.next());
          const va = venueActions(s, p, b).filter((a) => !a.locked && a.id !== 'v_day');
          if (va.length && rng.chance(0.5)) venueAct(s, p, b, rng.pick(va).id);
        }
      } else if (roll < 0.95 && p.justice.prison) {
        prisonAction(s, p, rng.pick(['behave', 'workout', 'library', 'study', 'job', 'parole', 'appeal']));
      } else if (roll < 0.97) {
        const pets = myPets(s, p);
        if (pets.length) petAction(s, p, rng.pick(pets).id, rng.pick(['play', 'walk', 'groom', 'train', 'vet']));
      } else if (age >= 16 && !Object.values(p.rels).some((r) => ['partner', 'fiance', 'spouse'].includes(r.kind))) {
        const c = datingCandidates(s, p, 'any');
        pursueCandidate(s, p, rng.pick(c));
      }
    } catch (e) {
      throw new Error(`autoplayer action failed at age ${age}, roll ${roll.toFixed(2)}: ${(e as Error).stack}`);
    }
  }
  // court, prison days, investigations and crimes against you
  if (p.alive) {
    try {
      if (s.shift && (s.shift.kind === 'trial' || s.shift.kind === 'prison')) { for (let i = 0; i < 8 && s.shift && s.shift.step < s.shift.cards.length; i++) shiftChoose(s, p, rng.int(0, shiftView(s, p)!.choices.length - 1)); finishShift(s, p); }
      if (p.justice.prison && rng.chance(0.5) && !prisonDayLock(s, p)) { startPrisonDay(s, p); for (let i = 0; i < 4 && s.shift && s.shift.step < s.shift.cards.length; i++) shiftChoose(s, p, rng.int(0, shiftView(s, p)!.choices.length - 1)); if (s.shift) finishShift(s, p); }
      for (const inc of casesAgainst(s, p)) { const w = rng.pick(['laylow', 'destroy', 'witness'] as const); if (!coverLock(s, p, inc.id, w) && rng.chance(0.4)) coverTracks(s, p, inc.id, w); }
      for (const inc of crimesAgainst(s, p)) if (!reportLock(s, p, inc) && rng.chance(0.7)) reportCrime(s, p, inc.id);
    } catch (e) {
      throw new Error(`autoplayer justice failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // building work on a home you own, or a plot
  if (p.alive && age >= 18 && rng.chance(0.15) && !buildLock(s, p)) {
    try {
      const t = rng.pick(buildTargets(s, p));
      if (t) {
        const k = rng.pick(ROOM_KINDS.filter((x) => !x.legacy));
        const w = rng.int(2, 6); const hh = rng.int(2, 6);
        const d = { kind: k.id, f: rng.int(-1, Math.max(0, t.plan.floors)), x: rng.int(0, Math.max(0, t.plan.w - w)), y: rng.int(0, Math.max(0, t.plan.h - hh)), w, h: hh };
        if (!checkDraft(s, p, t, d).lock) planRoom(s, p, t.asset.id, d);
        const built = t.plan.rooms.filter((r) => r.state === 'built');
        if (built.length > 3 && rng.chance(0.2)) convertRoom(s, p, t.asset.id, rng.pick(built).id, rng.pick(ROOM_KINDS.filter((x) => !x.legacy)).id);
        if (built.length > 4 && rng.chance(0.1)) demolishRoom(s, p, t.asset.id, rng.pick(built).id);
        if (rng.chance(0.5)) commitWorks(s, p, t.asset.id);
      }
      if (rng.chance(0.03)) buyPlot(s, p, rng.pick(['plot_s', 'plot_m', 'plot_l']));
      for (const a of p.assets) if (a.defId.startsWith('plot_') && !uninhabitable(s, a) && rng.chance(0.3)) moveInto(s, p, a.id);
    } catch (e) {
      throw new Error(`autoplayer building failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // trips
  if (p.alive && age >= 16 && rng.chance(0.25) && !travelLock(s, p)) {
    try {
      if (!hasPassport(s, p) && rng.chance(0.5)) getPassport(s, p);
      const d = rng.pick(destinations(s, p));
      const cities = d.cities.filter((c) => !(d.country === p.country && c === p.city));
      const plan = { country: d.country, city: cities.length ? rng.pick(cities) : '', mode: rng.pick(['car', 'coach', 'train', 'flight', 'business'] as const), nights: rng.pick([2, 7, 14]), stay: rng.pick(['hostel', 'hotel', 'luxury'] as const), who: rng.pick(['alone', 'partner', 'family', 'friends'] as const) };
      if (plan.city && !quote(s, p, plan).lock) takeTrip(s, p, plan);
    } catch (e) {
      throw new Error(`autoplayer trip failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // the auction rooms
  if (p.alive && age >= 18 && rng.chance(0.15) && !auctionLock(s, p)) {
    try {
      const sale = cityAuctions(s, p).filter((a) => a.state === 'open');
      if (sale.length) { const a = rng.pick(sale); if (a.kind === 'lot' && rng.chance(0.4)) appraise(s, p, a.items[0]!); placeBid(s, p, a.id, Math.round(a.estimate[1] * rng.float(0.3, 1.6))); }
      const mine = sellables(s, p);
      if (mine.length && rng.chance(0.3)) consign(s, p, rng.pick(mine).id);
    } catch (e) {
      throw new Error(`autoplayer auction failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // a few days lived one at a time
  if (p.alive && rng.chance(0.3) && !dayLock(s, p)) {
    try {
      for (let d = 0; d < rng.int(1, 6) && !dayLock(s, p); d++) { const o = dayView(s, p).options.filter((x) => !x.locked); if (!o.length) break; dayAction(s, p, rng.pick(o).id); }
    } catch (e) {
      throw new Error(`autoplayer day failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // doing the job yourself: shifts and matches
  if (p.alive && rng.chance(0.5)) {
    try {
      for (let k = 0; k < 2; k++) {
        const kind = p.fameCareer?.kind === 'athlete' && rng.chance(0.6) ? 'match' : 'job';
        if (kind === 'job' ? shiftLock(s, p) : matchLock(s, p)) continue;
        if (kind === 'job') startShift(s, p); else startMatch(s, p);
        for (let i = 0; i < 6 && s.shift && s.shift.step < s.shift.cards.length; i++) shiftChoose(s, p, rng.int(0, shiftView(s, p)!.choices.length - 1));
        finishShift(s, p, rng.chance(0.03));
      }
    } catch (e) {
      throw new Error(`autoplayer shift failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  // the phone: texts, calls, answers, posts, videos and the dating app
  if (p.alive && !phoneLock(s, p) && rng.chance(0.6)) {
    try {
      const ph = phoneOf(s, p);
      const cs = contacts(s, p);
      if (cs.length) {
        const o = rng.pick(cs);
        const opts = textOptions(s, p, o).filter((x) => !x.locked);
        if (opts.length) sendText(s, p, o, rng.pick(opts).id);
        if (rng.chance(0.4)) phoneCall(s, p, o);
      }
      for (const [id, t] of Object.entries(ph.threads)) t.forEach((m, i) => { if (m.ask?.open && rng.chance(0.7)) answerAsk(s, p, id, i, rng.int(0, 1)); });
      if (!appLock(s, p, 'feed')) {
        const po = postOptions(s, p).filter((x) => !x.locked);
        if (po.length && rng.chance(0.5)) makePost(s, p, rng.pick(po).id);
        const fp = ph.feed.find((x) => x.who !== p.id && !x.liked);
        if (fp) { likePost(s, p, fp.id); if (rng.chance(0.3)) commentPost(s, p, fp.id, rng.pick(['nice', 'funny', 'mean'] as const)); }
      }
      if (!channelLock(s, p) && age >= 15 && rng.chance(0.15)) {
        if (!p.fameCareer) startChannel(s, p, rng.pick(CHANNEL_NICHES));
        else if (p.fameCareer.kind === 'creator') { const e = rng.int(0, 2); if (!videoLock(s, p, e)) makeVideo(s, p, rng.pick(channelTopics(s, p)), e); }
      }
      if (!datingLock(s, p) && rng.chance(0.25)) {
        if (!ph.dating) datingSetup(s, p, rng.pick(['male', 'female', 'any'] as const));
        const d = ph.dating!;
        for (let k = 0; k < 3 && d.deck.length; k++) swipe(s, p, rng.pick(d.deck), rng.chance(0.6));
        for (const id of Object.keys(d.matches)) {
          const mt = d.matches[id]!;
          if (mt.asked) sendScamMoney(s, p, id, rng.chance(0.3));
          else if (!askOutLock(s, p, id)) appDate(s, p, id);
          else matchChat(s, p, id, rng.pick(OPENERS).id);
        }
      }
    } catch (e) {
      throw new Error(`autoplayer phone action failed at age ${age}: ${(e as Error).stack}`);
    }
  }
  autoResolve(s, true);
}
