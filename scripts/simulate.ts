// Large-scale seeded stress test: simulates N complete lives with a random
// player, checks invariants every year and reports statistics.
// Usage: tsx scripts/simulate.ts [lives=2000]
import { newGame, advanceYear } from '../src/engine/sim.js';
import { player, ageOf, toUsd, netWorth } from '../src/engine/core.js';
import { ACHIEVEMENTS } from '../src/content/achievements.js';
import { playYear } from '../tests/autoplayer.js';
import { checkInvariants } from '../tests/invariants.js';

const N = Number(process.argv[2] ?? 2000);
const t0 = Date.now();
const ages: number[] = [];
const worth: number[] = [];
const unlocked = new Map<string, number>();
const causes = new Map<string, number>();
let years = 0, failures = 0, maxPeople = 0, maxSave = 0;
const jobs = new Map<string, number>();
for (let seed = 1; seed <= N; seed++) {
  const s = newGame({ seed: 100000 + seed });
  try {
    for (let y = 0; y < 130; y++) {
      playYear(s, seed * 7919 + y);
      if (!player(s).alive) break;
      advanceYear(s);
      years++;
      const errs = checkInvariants(s);
      if (errs.length) throw new Error(errs.slice(0, 3).join('; '));
    }
  } catch (e) {
    failures++;
    if (failures <= 5) console.error(`seed ${100000 + seed}:`, (e as Error).message.split('\n')[0]);
    continue;
  }
  const p = player(s);
  ages.push(ageOf(s, p));
  worth.push(toUsd(s, p.country, netWorth(s, p)));
  for (const id of Object.keys(s.achievements)) unlocked.set(id, (unlocked.get(id) ?? 0) + 1);
  const cause = (p.deathCause ?? 'alive').replace(/^Complications of /, '');
  causes.set(cause, (causes.get(cause) ?? 0) + 1);
  for (const j of p.jobs) jobs.set(j.trackId, (jobs.get(j.trackId) ?? 0) + 1);
  maxPeople = Math.max(maxPeople, Object.keys(s.people).length);
  if (seed % 50 === 0) maxSave = Math.max(maxSave, JSON.stringify(s).length);
}
const sorted = [...ages].sort((a, b) => a - b);
const q = (x: number) => sorted[Math.floor(x * (sorted.length - 1))] ?? 0;
const w = [...worth].sort((a, b) => a - b);
const never = ACHIEVEMENTS.filter((a) => !unlocked.has(a.id));
const secs = (Date.now() - t0) / 1000;
console.log(JSON.stringify({
  lives: N, failures, simulatedYears: years, seconds: secs, yearsPerSecond: Math.round(years / secs),
  lifespan: { p10: q(0.1), median: q(0.5), p90: q(0.9), max: sorted[sorted.length - 1] },
  netWorthUsd: { p10: Math.round(w[Math.floor(w.length * 0.1)] ?? 0), median: Math.round(w[Math.floor(w.length / 2)] ?? 0), p90: Math.round(w[Math.floor(w.length * 0.9)] ?? 0) },
  achievementsReached: `${unlocked.size}/${ACHIEVEMENTS.length}`,
  achievementsNeverReachedByRandomPlay: never.map((a) => a.id),
  distinctCareerTracksWorked: jobs.size,
  maxPeopleInOneWorld: maxPeople, largestSaveBytes: maxSave,
  topCausesOfDeath: [...causes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
}, null, 1));
if (failures) process.exit(1);
