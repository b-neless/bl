// A random "player" that exercises as many systems as possible. Used by the
// test-suite and by scripts/simulate.ts to stress-test the simulation.
import type { GameState, Person } from '../src/engine/types.js';
import { Rng, seedState } from '../src/engine/rng.js';
import { player, ageOf } from '../src/engine/core.js';
import { ACTIVITIES, activityLock, runActivity } from '../src/engine/activities.js';
import { interactionsFor, interact, datingCandidates, pursueCandidate } from '../src/engine/relationships.js';
import { listings, applyForJob, workHarder, askPromotion, askRaise, retire } from '../src/engine/career.js';
import { universityOptions, tradeOptions, gradOptions, enroll, studyHarder } from '../src/engine/education.js';
import { homeListings, buyHome, tradeShares, moveSavings, rentHome, buyVehicle, buyItem, sellAsset } from '../src/engine/finance.js';
import { treat, seeDoctor } from '../src/engine/health.js';
import { fameActions, fameAction } from '../src/engine/fame.js';
import { prisonAction } from '../src/engine/justice.js';
import { petAction, myPets } from '../src/engine/pets.js';
import { autoResolve } from '../src/engine/events.js';
import { VEHICLES, ITEMS, RENTALS } from '../src/content/catalog.js';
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
  autoResolve(s, true);
}
