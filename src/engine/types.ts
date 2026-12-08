import type { Era, World, Cheats, Chrono } from './itypes.js';
import type { MedState } from './medieval/mtypes.js';
import type { RomeState } from './rome/rtypes.js';
import type { NorseState } from './norse/ntypes.js';
export type { Era };

// Core data model. Everything here is plain JSON so the whole world can be
// saved and restored exactly. Money is always an integer number of minor units
// (cents/pence) in the character's local currency.

export type Gender = 'male' | 'female' | 'nonbinary';
export type StatKey = 'happiness' | 'health' | 'smarts' | 'looks';
export type ExtKey = 'fitness' | 'stress' | 'fame' | 'karma' | 'discipline' | 'confidence';
export type Tone = 'good' | 'bad' | 'neutral' | 'big';

export interface Stats {
  happiness: number;
  health: number;
  smarts: number;
  looks: number;
}

export interface Ext {
  fitness: number;
  stress: number;
  fame: number;
  karma: number;
  discipline: number;
  confidence: number;
}

export interface Appearance {
  skin: number;
  hairStyle: number;
  hairColor: number;
  eyes: number;
  face: number;
  glasses: boolean;
  freckles: boolean;
  height: number;
  balding: boolean;
}

export type RelKind =
  | 'parent' | 'child' | 'sibling' | 'grandparent' | 'grandchild'
  | 'spouse' | 'partner' | 'fiance' | 'ex'
  | 'friend' | 'bestfriend' | 'rival'
  | 'coworker' | 'boss' | 'classmate' | 'cellmate';

export interface Memory {
  y: number;
  t: string;
  w: number; // + kind, - hurtful; magnitude = how memorable
}

/** a.rels[b] = how a sees b. kind = what b is to a. */
export interface Rel {
  kind: RelKind;
  aff: number;     // affection 0-100
  trust: number;   // 0-100
  respect: number; // 0-100
  since: number;
  last: number;    // last year of meaningful contact
  mem: Memory[];
}

export type SchoolKind = 'primary' | 'secondary' | 'university' | 'community' | 'trade' | 'grad';

export interface Enrollment {
  kind: SchoolKind;
  degree?: string;     // degree kind for university/grad/community/trade
  major?: string;      // major id
  school: string;
  done: number;        // years completed
  length: number;      // total years
  perf: number;        // 0-100 performance / grades
  loan: number;        // student loan taken for this enrollment (cents)
  scholarship: boolean;
  clubs: string[];
  partTime: boolean;
}

export interface Degree {
  kind: string;        // 'primary','secondary','associate','vocational','bachelor','master','mba','law','medical','dental','vet','pharmacy','phd'
  major?: string;
  school: string;
  year: number;
  gpa: number;         // 0-4 scale *100 (integer)
  honors: boolean;
}

export interface Education {
  current?: Enrollment;
  degrees: Degree[];
  droppedOut: boolean;
}

export interface Job {
  trackId: string;
  level: number;
  salary: number; // annual, cents
  perf: number;
  years: number;      // years at current level
  totalYears: number; // years in this track
  employer: string;
  bossId?: string;
  started: number;
  hours: number;      // weekly hours
  /** job-specific expertise (0-100), grows with shifts you play */
  skill?: number;
  /** shifts played in this job */
  shifts?: number;
}

export interface PastJob {
  title: string;
  employer: string;
  trackId: string;
  level: number;
  from: number;
  to: number;
  reason: string;
}

export interface Tx {
  y: number;
  amt: number;
  cat: string;
  d: string;
}

export type LoanKind = 'student' | 'mortgage' | 'car' | 'personal' | 'debt';

export interface Loan {
  id: string;
  kind: LoanKind;
  desc: string;
  balance: number;   // remaining principal (cents)
  rate: number;      // annual rate, e.g. 0.05
  payment: number;   // scheduled annual payment (cents)
  assetId?: string;
}

export type AssetKind = 'home' | 'vehicle' | 'item';

export interface Asset {
  id: string;
  kind: AssetKind;
  defId: string;
  name: string;
  value: number;
  paid: number;
  year: number;
  condition: number;
  tenant?: { name: string; rent: number; happiness: number };
  upkeep: number; // annual upkeep cents
}

export interface Condition {
  id: string;
  since: number;
  severity: number; // 0-100
  diagnosed: boolean;
}

export interface Prison {
  crime: string;
  sentence: number;
  served: number;
  facility: string;
  behaviour: number;
  escapeTries: number;
  appealed: boolean;
  /** standing among other inmates (0-100) */
  respect?: number;
  /** in a prison gang */
  gang?: boolean;
}

export interface Justice {
  record: { crime: string; year: number; outcome: string }[];
  prison?: Prison;
  heat: number;
  probation: number;
  /** the case against you when you're charged: how strong the evidence is */
  case?: { crime: number; evidence: number; incident?: string };
}

export interface FameCareer {
  kind: 'actor' | 'musician' | 'athlete' | 'politician' | 'creator' | 'royal';
  title: string;
  level: number;     // career rank index
  skill: number;     // craft 0-100
  fans: number;      // follower / fan count
  works: { y: number; name: string; score: number; earned: number }[];
  extra: Record<string, number | string>;
  contractUntil?: number;
}

export interface Person {
  id: string;
  first: string;
  last: string;
  gender: Gender;
  birthYear: number;
  alive: boolean;
  deathYear?: number;
  deathCause?: string;
  country: string;
  city: string;
  stats: Stats;
  ext: Ext;
  traits: string[];
  look: Appearance;
  rels: Record<string, Rel>;
  parents: string[];
  children: string[];
  spouseId?: string;
  partnerId?: string;
  edu: Education;
  job?: Job;
  jobs: PastJob[];
  fameCareer?: FameCareer;
  cash: number;
  savings: number;
  loans: Loan[];
  assets: Asset[];
  shares: Record<string, number>;
  conditions: Condition[];
  justice: Justice;
  /** work consequences waiting to be settled (lawsuits, inquiries, reviews) */
  cases?: WorkCase[];
  /** habits and dependence (drinking, smoking, drugs, gambling, screens) */
  habits?: Partial<Record<HabitKey, Habit>>;
  /** fame in several dimensions, and the fans (see celebrity.ts) */
  celeb?: import('./celebrity.js').Celeb;
  /** mental-health care */
  mind?: { meds?: number };
  /** needs while living day by day */
  dayNeeds?: DayNeeds;
  /** countries you have been to: first visit, trips, cities */
  visited?: Record<string, { first: number; trips: number; cities: string[]; sights?: string[] }>;
  licenses: string[];
  skills: Record<string, number>;
  home: { kind: 'parents' | 'rent' | 'owned' | 'none' | 'prison'; rent: number; label: string; assetId?: string };
  flags: Record<string, number>;
  wealthClass: number; // 0 poor .. 4 rich (family background)
  sig: boolean;        // significant: simulated in detail
  wasPlayer?: boolean;
  will?: { heirs: string[] };
  pregnancy?: { due: number; otherParent?: string; adopted?: boolean };
  /** years of biological ageing skipped (Infinity Mode): biological age = age - bio */
  bio?: number;
  /** medieval/needs-based modes: 0-100 each */
  needs?: { food: number; drink: number; energy: number; warmth: number; clean: number };
  /** occupation label for people outside the modern career system */
  trade?: string;
}

export interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string;
  tricks: number;
  birthYear: number;
  alive: boolean;
  deathYear?: number;
  health: number;
  aff: number;
  trait: string;
  ownerId: string;
  lifespan: number;
}

export interface Company {
  id: string;
  name: string;
  sector: string;
  price: number;     // cents per share
  hist: number[];    // year-end prices
  dividend: number;  // yield
  vol: number;       // volatility
  alive: boolean;
}

export interface Economy {
  phase: 'boom' | 'growth' | 'slowdown' | 'recession';
  phaseYears: number;
  inflation: number;
  rate: number;          // central bank rate
  priceLevel: number;    // cumulative inflation multiplier since start
  housing: number;       // housing multiplier
  index: number[];       // index level history
  companies: Company[];
  headlines: { y: number; t: string }[];
}

export interface JLine { t: string; tone?: Tone }
export interface JournalYear { year: number; age: number; lines: JLine[] }

export interface PendingChoice { label: string; locked?: string }
export interface PendingEvent {
  uid: string;
  tid: string;
  title: string;
  text: string;
  binds: Record<string, string>;
  choices: PendingChoice[];
}

export interface LineageEntry {
  id: string;
  name: string;
  born: number;
  died: number;
  age: number;
  cause: string;
  netWorth: number;
  currency: string;
  job: string;
  legacy: string;
}

export interface GameOptions {
  mode: 'classic' | 'realistic' | 'sandbox';
  difficulty: 'easy' | 'normal' | 'hard';
  gambling: boolean;
  crime: boolean;
  supernatural?: boolean;
  /** 'stable' disables general price inflation */
  economy?: 'realistic' | 'stable';
  /** Content settings (src/engine/content.ts). Undefined means on, as in earlier versions. */
  substances?: boolean;
  violence?: 'full' | 'mild';
  affairs?: boolean;
  hard?: boolean;
}

export interface DeathSummary {
  personId: string;
  age: number;
  cause: string;
  netWorth: number;
  legacy: string;
  medals: string[];
  heirs: string[];
  inheritance: number;
}

export interface Business {
  id: string;
  name: string;
  industry: string;
  founded: number;
  ownerId: string;
  stake: number;        // % owned by the family
  cash: number;         // business bank account (cents)
  debt: number;
  debtRate: number;
  staff: number;
  wageLevel: number;    // 0.85 | 1 | 1.2
  priceLevel: number;   // 0.85 | 1 | 1.2
  marketing: number;    // 0..3
  quality: number;
  reputation: number;
  morale: number;
  branches: number;
  upgrades: string[];
  collection: string[];
  /** zoos: the animals, group by group */
  zoo?: ZooState;
  /** museums: what is on display */
  museum?: MuseumState;
  /** hotels: rooms, amenities, stars and reviews */
  hotel?: HotelState;
  /** airlines: the fleet and the routes */
  airline?: AirlineState;
  invested: number;     // book value of fit-out and upgrades (cents)
  manager: boolean;
  public: boolean;
  valuation: number;
  history: { y: number; revenue: number; profit: number; staff: number; demand: number }[];
  closed?: number;
  closedReason?: string;
}

export interface ZooGroup { sp: string; n: number; welfare: number; enclosure: number; breeding: boolean; since: number; born: number }
export interface ZooState { animals: ZooGroup[]; security: number; vets: boolean; visitors: number; escapes: number; births: number; deaths: number; conservation: number }
export interface MuseumPiece { id: string; name: string; value: number; itemId?: string; since: number; fake?: boolean; exposed?: boolean }
export interface MuseumState { pieces: MuseumPiece[]; security: number; conservation: number; show?: { id: string; y: number }; visitors: number; thefts: number }

export interface HotelState {
  tier: 'budget' | 'mid' | 'luxury';
  rooms: { standard: number; deluxe: number; suite: number };
  amenities: string[];
  housekeeping: 'basic' | 'standard' | 'immaculate';
  stars: number;
  /** guest reviews, 10-50 (= 1.0-5.0) */
  reviews: number;
  /** last year’s occupancy, % */
  occupancy: number;
  guests: number;
}
export interface AirlinePlane { id: string; type: string; since: number }
export interface AirlineRoute { id: string; country: string; city: string; km: number; plane: string; flights: number; pax: number; load: number }
export interface AirlineState {
  hub: { country: string; city: string };
  fleet: AirlinePlane[];
  routes: AirlineRoute[];
  fare: 'lowcost' | 'full';
  maint: 'minimum' | 'standard' | 'gold';
  alliance?: string;
  safety: number;
  incidents: number;
  pax: number;
  onTime: number;
}

export interface ActiveChallenge { id: string; title: string; goals: { text: string; key: string; arg?: number }[]; done: string[]; completed?: number; started: number }

export interface GameState {
  v: number;
  seed: number;
  rng: number[];
  year: number;
  startYear: number;
  playerId: string;
  people: Record<string, Person>;
  pets: Record<string, Pet>;
  journal: JournalYear[];
  pending: PendingEvent[];
  econ: Economy;
  lineage: LineageEntry[];
  achievements: Record<string, number>;
  nextId: number;
  opts: GameOptions;
  yearUse: Record<string, number>;
  cooldowns: Record<string, number>;
  ledger: Tx[];
  death?: DeathSummary;
  headlinesSeen: number;
  sandboxUsed: boolean;
  generation: number;
  businesses: Record<string, Business>;
  challenge?: ActiveChallenge;
  mods: string[];
  // ---- v3 (Project Infinity)
  era: Era;
  world: World;
  cheats: Cheats;
  chrono: Chrono;
  /** achievements earned while Infinity Mode was in use, kept apart from the standard record */
  sandboxAch: Record<string, number>;
  /** total ledger entries ever written (the ledger itself is capped) */
  ledgerCount: number;
  med?: MedState;
  rome?: RomeState;
  norse?: NorseState;
  greek?: import('./greek/gtypes.js').GreekState;
  byz?: import('./byzantine/btypes.js').ByzState;
  abb?: import('./abbasid/atypes.js').AbbState;
  mali?: import('./mali/mtypes.js').MaliState;
  vij?: import('./vijayanagara/vtypes.js').VijState;
  song?: import('./song/stypes.js').SongState;
  edo?: import('./edo/etypes.js').EdoState;
  az?: import('./aztec/atypes.js').AzState;
  inca?: import('./inca/ctypes.js').IncaState;
  vic?: import('./victorian/vtypes.js').VicState;
  west?: import('./frontier/wtypes.js').WestState;
  chi?: import('./chicago/chtypes.js').ChiState;
  meiji?: import('./meiji/mjtypes.js').MjState;
  otto?: import('./ottoman/ottypes.js').OtState;
  qing?: import('./qing/qgtypes.js').QgState;
  rus?: import('./russia/rutypes.js').RuState;
  mug?: import('./mughal/mgtypes.js').MgState;
  flo?: import('./florence/fltypes.js').FlState;
  jos?: import('./joseon/jstypes.js').JsState;
  per?: import('./persia/prtypes.js').PrState;
  tud?: import('./tudor/tdtypes.js').TdState;
  egy?: import('./egypt/egtypes.js').EgState;
  bos?: import('./boston/bstypes.js').BsState;
  par?: import('./paris/patypes.js').PaState;
  rio?: import('./rio/rjtypes.js').RjState;
  mon?: import('./mongol/mntypes.js').MnState;
  ams?: import('./amsterdam/amtypes.js').AmState;
  bab?: import('./babylon/bbtypes.js').BbState;
  maya?: import('./maya/mytypes.js').MyState;
  bom?: import('./bombay/botypes.js').BoState;
  heian?: import('./heian/hntypes.js').HnState;
  /** each person's phone, by person id (messages, feed, channel, dating) */
  phone?: Record<string, PhoneState>;
  /** last year's yearUse counters (yearUse is cleared when the year turns) */
  prevUse?: Record<string, number>;
  /** a shift (or match) in progress */
  shift?: ActiveShift;
  /** A trip in progress: the days you spend at your destination (src/engine/trip.ts). */
  trip?: ActiveTrip;
  /** recently seen shift cards, so shifts don't repeat */
  shiftSeen?: string[];
  /** day of the year (1-365) when living day by day */
  doy?: number;
  /** time slot of the current day (0 morning … 3 night) */
  slot?: number;
  /** what happened today */
  today?: string[];
}

export interface ActiveShift {
  kind: 'job' | 'match' | 'trial' | 'prison' | 'campaign' | 'legion' | 'arena' | 'venue' | 'raid' | 'phalanx' | 'polis' | 'tagma' | 'circus' | 'ghazwa' | 'majlis' | 'kele' | 'audience' | 'yuddha' | 'sabha' | 'zhanyi' | 'keju' | 'hikeshi' | 'butai' | 'yaoyotl' | 'ollama' | 'awqa' | 'chasqui' | 'redcoat' | 'beat' | 'trail' | 'claim' | 'bluecoat' | 'run' | 'gig' | 'gi' | 'mill' | 'rickshaw' | 'heitai' | 'yangin' | 'pazar' | 'asker' | 'kaoshi' | 'chuan' | 'bing' | 'zavod' | 'podpolye' | 'soldat' | 'karkhana' | 'kafila' | 'lashkar' | 'bottega' | 'banco' | 'guerra' | 'jangteo' | 'domang' | 'jeonjaeng' | 'zurkhaneh' | 'abrisham' | 'jang' | 'playhouse' | 'voyage' | 'muster' | 'tomb' | 'barge' | 'mesha' | 'whaler' | 'loom' | 'regiment' | 'barricade' | 'cuisine' | 'grognard' | 'ganho' | 'roda' | 'voluntario' | 'yam' | 'bokh' | 'tumen' | 'retour' | 'schilder' | 'vloot' | 'edubba' | 'harranum' | 'redum' | 'kol' | 'tzib' | 'baak' | 'girni' | 'studio' | 'satyagraha' | 'utaawase' | 'kemari' | 'yumiya';
  /** job track id, or the sport */
  track: string;
  decks: string[];
  cards: string[];
  step: number;
  /** match points */
  score: number;
  /** choices that went well */
  ok: number;
  perf: number;
  earned: number;
  names: Record<string, string>;
  notes: string[];
  last?: { text: string; ok: boolean; fx: string[] };
  opp?: { name: string; rating: number };
  ko?: 'win' | 'loss';
  /** trial: how good your lawyer is (0-100), the charge, remorse shown, a plea deal taken */
  tier?: number;
  crime?: number;
  remorse?: boolean;
  deal?: boolean;
  /** Medieval Life: a campaign in the king’s war */
  camp?: CampaignRun;
}
export interface CampaignRun {
  id: string; name: string; where: string; days: number; kind: string; won: boolean;
  role: 'archer' | 'billman' | 'sutler' | 'knight' | 'legionary' | 'gladiator' | 'viking' | 'trader' | 'varangian' | 'hoplite' | 'rower' | 'cavalry' | 'trierarch' | 'soldier' | 'charioteer';
  how: 'levy' | 'volunteer' | 'forced';
  valour: number; plunder: number; ransom: number; fell?: boolean;
  /** Roman Life: the arena — your opponent and his fighting style */
  opp?: string;
  /** Viking Life: silver put into a trading voyage */
  stake?: number;
  /** Viking Life: sailing as the ship’s captain */
  captain?: boolean;
}
/** Something from work that is decided later: a lawsuit, an inquiry, a review… */
export interface WorkCase { kind: 'suit' | 'inquiry' | 'ethics' | 'inspection' | 'complaint' | 'commendation' | 'review'; y: number; sev: number; track: string; text: string }

export interface PhoneAsk { kind: 'visit' | 'love' | 'invite' | 'neglect' | 'lend' | 'ex' | 'boss' | 'scam'; amt?: number; open: boolean; opts: string[]; chosen?: number; expired?: boolean }
export interface PhoneMsg { y: number; from: 'me' | 'them' | 'sys'; t: string; read?: boolean; ask?: PhoneAsk }
export interface PhonePost { id: string; y: number; who: string; kind: string; t: string; emoji: string; likes: number; liked?: boolean; mine?: boolean; comments: { who: string; t: string }[] }
export interface PhoneVideo { id: string; y: number; title: string; topic: string; q: number; views: number; likes: number; earned: number; viral?: boolean; comments?: { who: string; t: string }[] }
export interface PhoneMatch { y: number; spark: number; msgs: { from: 'me' | 'them' | 'sys'; t: string }[]; ghosted?: boolean; asked?: number }
export interface PhoneState {
  threads: Record<string, PhoneMsg[]>;
  /** display names for unknown numbers (thread ids starting with "x:") */
  names: Record<string, string>;
  unread: number;
  feed: PhonePost[];
  /** last seen life-state of each contact, so the feed only reports real changes */
  seen: Record<string, string>;
  followers: number;
  calls: number;
  channel?: { videos: PhoneVideo[]; lifetime: number; strikes: number; monetised?: number; terminated?: number };
  dating?: { pref: 'male' | 'female' | 'any'; deck: string[]; matches: Record<string, PhoneMatch>; swipes: number };
}

export interface Outcome {
  title?: string;
  text: string;
  tone: Tone;
  minigame?: string;
  sfx?: 'good' | 'bad' | 'money' | 'big' | 'neutral';
}

export type HabitKey = 'alcohol' | 'nicotine' | 'cannabis' | 'stimulants' | 'gambling' | 'screens';
export interface Habit {
  /** dependence 0-100 */
  dep: number;
  /** uses this year */
  uses: number;
  since: number;
  last: number;
  /** years in a row without using */
  clean: number;
  quits: number;
  /** the year you quit (while you're staying clean) */
  recovering?: number;
  relapses?: number;
  rehab?: number;
}
export interface DayNeeds { food: number; energy: number; social: number; fun: number; hygiene: number }

export interface ActiveTrip {
  plan: { country: string; city: string; mode: string; nights: number; stay: string; who: string };
  day: number; days: number; slot: 'day' | 'evening';
  base: string; here?: string;
  seen: string[]; highlights: { name: string; joy: number }[];
  joy: number; first: boolean; newCity: boolean; crew: string[]; tz: number; hours: number;
  notes: string[]; bought: number; hangover?: boolean;
}
