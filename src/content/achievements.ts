// Achievements. Every unlock condition is checked automatically against real state.
import type { GameState, Person } from '../engine/types.js';
import { ageOf, netWorth, toUsd } from '../engine/core.js';
import { track } from './careers.js';

export interface AchDef { id: string; name: string; desc: string; cat: string; hidden?: boolean; check: (s: GameState, p: Person) => boolean }

const f = (p: Person, k: string) => p.flags[k] ?? 0;
// Money is counted in modern USD terms; a medieval purse (farthings) has no sensible conversion.
const usdWorth = (s: GameState, p: Person) => (s.era !== 'modern' ? 0 : toUsd(s, p.country, netWorth(s, p)));
const kids = (s: GameState, p: Person) => p.children.filter((id) => s.people[id]).length;
const relCount = (p: Person, kinds: string[]) => Object.values(p.rels).filter((r) => kinds.includes(r.kind)).length;
const a = (id: string, name: string, desc: string, cat: string, check: AchDef['check'], hidden = false): AchDef => ({ id, name, desc, cat, check, ...(hidden ? { hidden } : {}) });

export const ACHIEVEMENTS: AchDef[] = [
  // life milestones
  a('born', 'Hello, World', 'Begin a life.', 'Milestones', () => true),
  a('age10', 'Double Digits', 'Reach age 10.', 'Milestones', (s, p) => ageOf(s, p) >= 10),
  a('age18', 'Officially an Adult', 'Reach age 18.', 'Milestones', (s, p) => ageOf(s, p) >= 18),
  a('age50', 'Half a Century', 'Reach age 50.', 'Milestones', (s, p) => ageOf(s, p) >= 50),
  a('age80', 'Octogenarian', 'Reach age 80.', 'Milestones', (s, p) => ageOf(s, p) >= 80),
  a('age100', 'Centenarian', 'Reach age 100.', 'Milestones', (s, p) => ageOf(s, p) >= 100),
  a('age110', 'Supercentenarian', 'Reach age 110.', 'Milestones', (s, p) => ageOf(s, p) >= 110, true),
  a('gen2', 'Next Generation', 'Continue a lineage as your child.', 'Legacy', (s) => s.generation >= 2),
  a('gen5', 'Dynasty', 'Reach the fifth generation of a family.', 'Legacy', (s) => s.generation >= 5),
  a('gen10', 'Ancient Bloodline', 'Reach the tenth generation of a family.', 'Legacy', (s) => s.generation >= 10, true),
  // education
  a('graduate_sec', 'Diploma in Hand', 'Graduate from secondary school.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'secondary')),
  a('graduate_uni', 'Cap and Gown', "Earn a bachelor's degree.", 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'bachelor')),
  a('honours', 'First-Class Mind', 'Graduate with honours.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.honors && d.kind !== 'primary')),
  a('doctor', 'Doctor Doctor', 'Earn a medical degree.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'medical')),
  a('lawdeg', 'Called to the Bar', 'Earn a law degree.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'law')),
  a('phd', 'Philosopher', 'Earn a doctorate.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'phd')),
  a('scholar', 'Lifelong Learner', 'Hold four or more qualifications beyond primary school.', 'Education', (_s, p) => p.edu.degrees.filter((d) => d.kind !== 'primary').length >= 4),
  a('tradesman', 'Skilled Hands', 'Earn a vocational certificate.', 'Education', (_s, p) => p.edu.degrees.some((d) => d.kind === 'vocational')),
  a('dropout', 'Who Needs School?', 'Drop out of secondary school.', 'Education', (_s, p) => p.edu.droppedOut, true),
  a('science_fair', 'Young Scientist', 'Win a science fair.', 'Education', (_s, p) => f(p, 'scienceFairWins') >= 1),
  a('genius', 'Genius', 'Reach 100 smarts.', 'Character', (_s, p) => p.stats.smarts >= 100),
  // careers
  a('first_job', 'First Pay Cheque', 'Get your first job.', 'Career', (_s, p) => f(p, 'jobsHeld') >= 1),
  a('promoted', 'Moving Up', 'Get promoted.', 'Career', (_s, p) => f(p, 'promotions') >= 1),
  a('promoted5', 'Ladder Climber', 'Get promoted five times in one life.', 'Career', (_s, p) => f(p, 'promotions') >= 5),
  a('top_job', 'Top of the Ladder', 'Reach the highest level of any career.', 'Career', (_s, p) => !!p.job && p.job.level === track(p.job.trackId).levels.length - 1 && track(p.job.trackId).levels.length > 2),
  a('ceo', 'Chief Executive', 'Become a Chief Executive Officer.', 'Career', (_s, p) => p.job?.trackId === 'executive' && p.job.level === 4),
  a('surgeon_chief', 'Chief of Surgery', 'Lead a surgical department.', 'Career', (_s, p) => p.job?.trackId === 'surgeon' && p.job.level === 3),
  a('judge_supreme', 'Highest Court', 'Become a Supreme Court Justice.', 'Career', (_s, p) => p.job?.trackId === 'judge' && p.job.level === 3),
  a('general', 'Four Stars', 'Become a General.', 'Career', (_s, p) => p.job?.trackId === 'officer' && p.job.level === 4),
  a('chief_pilot', 'Chief Pilot', 'Become a Chief Pilot.', 'Career', (_s, p) => p.job?.trackId === 'pilot' && p.job.level === 3),
  a('fired', "You're Fired", 'Get fired from a job.', 'Career', (_s, p) => f(p, 'fired') >= 1, true),
  a('retired', 'Golden Years', 'Retire from a career.', 'Career', (_s, p) => f(p, 'retired') >= 1),
  a('job_hopper', 'Job Hopper', 'Hold eight different jobs in one life.', 'Career', (_s, p) => f(p, 'jobsHeld') >= 8),
  a('whistle', 'Whistleblower', 'Report wrongdoing at work.', 'Career', (_s, p) => f(p, 'whistleblower') >= 1, true),
  a('hero', 'Commendation', 'Receive a commendation for bravery.', 'Career', (_s, p) => f(p, 'commendations') >= 1),
  // fame
  a('fame_start', 'Dreamer', 'Start a special career.', 'Fame', (_s, p) => f(p, 'fameStarts') >= 1),
  a('role', 'Lights, Camera', 'Land an acting role.', 'Fame', (_s, p) => f(p, 'roles') >= 1),
  a('film_star', 'Film Star', 'Become a Film Star.', 'Fame', (_s, p) => p.fameCareer?.kind === 'actor' && p.fameCareer.level >= 5),
  a('award', 'And the Winner Is…', 'Win an award for your work.', 'Fame', (_s, p) => f(p, 'awards') >= 1),
  a('top10', 'Top Ten', 'Have a release reach the top ten.', 'Fame', (_s, p) => f(p, 'top10') >= 1),
  a('number1', 'Number One', 'Top the charts.', 'Fame', (_s, p) => f(p, 'number1') >= 1),
  a('tour', 'On the Road', 'Go on tour.', 'Fame', (_s, p) => f(p, 'tours') >= 1),
  a('pro', 'Going Pro', 'Sign a professional sports contract.', 'Fame', (_s, p) => f(p, 'proContracts') >= 1),
  a('champion', 'Champion', 'Win a championship.', 'Fame', (_s, p) => f(p, 'championships') >= 1),
  a('elected', 'Elected', 'Win an election.', 'Fame', (_s, p) => f(p, 'electionsWon') >= 1),
  a('leader', 'Head of Government', 'Lead your nation.', 'Fame', (_s, p) => p.fameCareer?.kind === 'politician' && p.fameCareer.level >= 5),
  a('viral', 'Gone Viral', 'Go viral online.', 'Fame', (_s, p) => f(p, 'viral') >= 1),
  a('million', 'Million Followers', 'Reach one million fans or followers.', 'Fame', (_s, p) => (p.fameCareer?.fans ?? 0) >= 1_000_000),
  a('famous', 'Household Name', 'Reach 80 fame.', 'Fame', (_s, p) => p.ext.fame >= 80),
  // money
  a('saver', 'Rainy-Day Fund', 'Have savings worth $10k (USD-equivalent).', 'Money', (s, p) => toUsd(s, p.country, p.savings) >= 10000),
  a('rich', 'Comfortable', 'Reach a net worth of $1 million (USD-equivalent).', 'Money', (s, p) => usdWorth(s, p) >= 1e6),
  a('multi', 'Multi-Millionaire', 'Reach a net worth of $10 million (USD-equivalent).', 'Money', (s, p) => usdWorth(s, p) >= 1e7),
  a('billion', 'Billionaire', 'Reach a net worth of $1 billion (USD-equivalent).', 'Money', (s, p) => usdWorth(s, p) >= 1e9, true),
  a('homeowner', 'Home Sweet Home', 'Buy a home.', 'Money', (_s, p) => f(p, 'homesBought') >= 1),
  a('landlord', 'Landlord', 'Rent out a property to a tenant.', 'Money', (_s, p) => p.assets.some((x) => !!x.tenant)),
  a('portfolio', 'Property Portfolio', 'Own five properties at once.', 'Money', (_s, p) => p.assets.filter((x) => x.kind === 'home').length >= 5),
  a('mansion', 'Living Large', 'Own a mansion, estate or castle.', 'Money', (_s, p) => p.assets.some((x) => x.kind === 'home' && /Mansion|Estate|Castle/.test(x.name))),
  a('debt_free', 'Debt Free', 'Pay off a mortgage.', 'Money', (s, p) => p.assets.some((x) => x.kind === 'home') && !p.loans.some((l) => l.kind === 'mortgage') && f(p, 'homesBought') >= 1 && ageOf(s, p) >= 30),
  a('investor', 'Investor', 'Make ten trades on the stock market.', 'Money', (_s, p) => f(p, 'trades') >= 10),
  a('car', 'Wheels', 'Buy a vehicle.', 'Money', (_s, p) => f(p, 'vehiclesBought') >= 1),
  a('jet', 'Jet Set', 'Own a private jet.', 'Money', (_s, p) => p.assets.some((x) => x.kind === 'vehicle' && /Jet/.test(x.name))),
  a('yacht', 'Sea Legs', 'Own a motor yacht.', 'Money', (_s, p) => p.assets.some((x) => x.kind === 'vehicle' && /Yacht/.test(x.name))),
  a('bankrupt', 'Rock Bottom', 'Declare bankruptcy.', 'Money', (_s, p) => f(p, 'bankrupt') >= 1, true),
  a('lottery', 'Jackpot!', 'Win the lottery jackpot.', 'Money', (_s, p) => f(p, 'lotteryJackpot') >= 1, true),
  a('unicorn', 'Unicorn Backer', 'Back a friend’s startup that becomes a unicorn.', 'Money', (_s, p) => f(p, 'startupJackpot') >= 1, true),
  a('scam_wise', 'Not Today, Scammer', 'Avoid a phone scam.', 'Money', (_s, p) => f(p, 'scamsAvoided') >= 1),
  a('heir', 'Inheritance', 'Receive an inheritance.', 'Money', (_s, p) => f(p, 'inherited') > 0),
  // business
  a('founder', 'Founder', 'Start a business.', 'Business', (_s, p) => f(p, 'businessesFounded') >= 1),
  a('serial_founder', 'Serial Entrepreneur', 'Start three businesses in one life.', 'Business', (_s, p) => f(p, 'businessesFounded') >= 3),
  a('chain', 'Chain Reaction', 'Run a business with five branches.', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.branches >= 5)),
  a('biz_million', 'Seven Figures', 'Own a business valued at $1 million (USD-equivalent).', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && toUsd(s, p.country, b.valuation) >= 1e6)),
  a('tycoon', 'Tycoon', 'Own a business valued at $50 million (USD-equivalent).', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && toUsd(s, p.country, b.valuation) >= 5e7)),
  a('ipo', 'Ring the Bell', 'Take a business public.', 'Business', (_s, p) => f(p, 'ipos') >= 1),
  a('exit', 'The Exit', 'Sell a business.', 'Business', (_s, p) => f(p, 'businessesSold') >= 1),
  a('zoo_owner', 'Zookeeper-in-Chief', 'Own a zoo.', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.industry === 'zoo')),
  a('museum_owner', 'Curator', 'Own a museum.', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.industry === 'museum')),
  a('ark', 'Noah’s Ark', 'Breed an endangered species at your own zoo.', 'Business', (_s, p) => f(p, 'rareBirths') >= 1),
  a('lender', 'Lent by the Owner', 'Put something from your own collection on display in your museum.', 'Business', (_s, p) => f(p, 'museumLoan') >= 1),
  a('casino_owner', 'The House', 'Own a casino.', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.industry === 'casino')),
  a('biz_award', 'Best in Class', 'Win an industry award for your business.', 'Business', (_s, p) => f(p, 'bizAwards') >= 1),
  a('family_firm', 'Family Firm', 'Inherit a business from a parent.', 'Business', (s, p) => Object.values(s.businesses).some((b) => b.ownerId === p.id && !b.closed && b.founded < p.birthYear + 16), true),
  // royalty
  a('royal_born', 'Born to Rule', 'Be born into a royal family.', 'Royalty', (_s, p) => f(p, 'royal') >= 1),
  a('crowned', 'Long May They Reign', 'Become the reigning monarch.', 'Royalty', (_s, p) => p.fameCareer?.kind === 'royal' && p.fameCareer.level === 3),
  a('abdicate', 'For Love, Not the Crown', 'Give up your royal title.', 'Royalty', (_s, p) => f(p, 'abdicated') >= 1, true),
  // supernatural
  a('eternal', 'Eternal', 'Become a vampire (supernatural mode).', 'Supernatural', (_s, p) => p.flags.vampire !== undefined),
  a('centuries', 'Centuries', 'Live to 200 as a vampire.', 'Supernatural', (s, p) => p.flags.vampire !== undefined && ageOf(s, p) >= 200, true),
  // relationships
  a('friend', 'Friendly', 'Make a friend.', 'Relationships', (_s, p) => f(p, 'friendsMade') >= 1 || relCount(p, ['friend', 'bestfriend']) >= 1),
  a('popular', 'Popular', 'Have ten friends at once.', 'Relationships', (_s, p) => relCount(p, ['friend', 'bestfriend']) >= 10),
  a('bff', 'Best Friends Forever', 'Make a best friend.', 'Relationships', (_s, p) => relCount(p, ['bestfriend']) >= 1),
  a('dating', 'In a Relationship', 'Start dating someone.', 'Relationships', (_s, p) => f(p, 'relationships') >= 1),
  a('married', 'Just Married', 'Get married.', 'Relationships', (_s, p) => f(p, 'marriages') >= 1),
  a('divorced', "It's Not You", 'Get divorced.', 'Relationships', (_s, p) => f(p, 'divorces') >= 1, true),
  a('serial', 'Serial Spouse', 'Marry three times.', 'Relationships', (_s, p) => f(p, 'marriages') >= 3, true),
  a('golden', 'Golden Anniversary', 'Stay married to the same person for 50 years.', 'Relationships', (s, p) => !!p.spouseId && s.year - (p.rels[p.spouseId]?.since ?? s.year) >= 50),
  a('parent', 'Parenthood', 'Become a parent.', 'Relationships', (s, p) => kids(s, p) >= 1),
  a('big_family', 'Big Family', 'Have five children.', 'Relationships', (s, p) => kids(s, p) >= 5),
  a('grandparent', 'Grandparent', 'Become a grandparent.', 'Relationships', (_s, p) => relCount(p, ['grandchild']) >= 1),
  a('rival', 'Nemesis', 'Make a sworn rival.', 'Relationships', (_s, p) => relCount(p, ['rival']) >= 1),
  a('adopted', 'Chosen Family', 'Adopt a child.', 'Relationships', (s, p) => p.children.some((id) => s.people[id]?.flags.adopted)),
  a('pet', 'Furry Friend', 'Get a pet.', 'Relationships', (_s, p) => f(p, 'petsAdopted') >= 1),
  a('zoo', 'Menagerie', 'Have adopted five pets in one life.', 'Relationships', (_s, p) => f(p, 'petsAdopted') >= 5),
  // health & character
  a('fit', 'Peak Physique', 'Reach 90 fitness.', 'Character', (_s, p) => p.ext.fitness >= 90),
  a('stunning', 'Stunning', 'Reach 100 looks.', 'Character', (_s, p) => p.stats.looks >= 100),
  a('bliss', 'Pure Bliss', 'Reach 100 happiness as an adult.', 'Character', (s, p) => p.stats.happiness >= 100 && ageOf(s, p) >= 18),
  a('saint', 'Saintly', 'Reach 95 karma.', 'Character', (_s, p) => p.ext.karma >= 95),
  a('villain', 'Villainous', 'Drop to 5 karma.', 'Character', (_s, p) => p.ext.karma <= 5, true),
  a('cured', 'Survivor', 'Recover from an illness through treatment.', 'Character', (_s, p) => f(p, 'cured') >= 1),
  a('marathon', 'Marathoner', 'Finish a marathon.', 'Character', (_s, p) => f(p, 'marathons') >= 1),
  a('volunteer', 'Helping Hand', 'Volunteer in your community.', 'Character', (_s, p) => f(p, 'volunteered') >= 1),
  a('traveller', 'Globetrotter', 'Go on five trips.', 'Character', (_s, p) => f(p, 'trips') >= 5),
  a('emigrant', 'New Horizons', 'Move to another country.', 'Character', (_s, p) => f(p, 'emigrated') >= 1),
  a('driver', 'Licensed to Drive', 'Pass your driving test.', 'Character', (_s, p) => p.licenses.includes('driver')),
  a('aviator', 'Aviator', 'Earn a pilot licence.', 'Character', (_s, p) => p.licenses.includes('pilot')),
  a('memoir', 'Author of a Life', 'Write your memoir.', 'Character', (_s, p) => f(p, 'memoir') >= 1),
  a('novel', 'Published Author', 'Publish a novel.', 'Character', (_s, p) => f(p, 'novels') >= 1),
  a('treasure', 'Hidden Treasure', 'Find something rare and valuable.', 'Character', (_s, p) => f(p, 'rareFinds') >= 1, true),
  // crime
  a('arrested', 'Book ’Em', 'Get arrested.', 'Crime', (_s, p) => f(p, 'arrests') >= 1, true),
  a('acquitted', 'Not Guilty', 'Be found not guilty at trial.', 'Crime', (_s, p) => f(p, 'acquittals') >= 1, true),
  a('jailbird', 'Jailbird', 'Serve time in prison.', 'Crime', (_s, p) => f(p, 'prisonTerms') >= 1, true),
  a('escape', 'Great Escape', 'Escape from prison.', 'Crime', (_s, p) => f(p, 'escapes') >= 1, true),
  a('reformed', 'Reformed', 'Reach age 60 with a criminal record and 80+ karma.', 'Crime', (s, p) => p.justice.record.length > 0 && p.ext.karma >= 80 && ageOf(s, p) >= 60, true),
  // games
  a('blackjack', 'Card Sharp', 'Win a hand of blackjack.', 'Minigames', (_s, p) => f(p, 'bjWins') >= 1),
  // Medieval Life
  a('veteran', 'For King and Country', 'Come home from one of the king’s campaigns in Medieval Life.', 'Medieval', (_s, p) => f(p, 'campaigns') >= 1),
  a('reeve', 'Tally Sticks', 'Serve a year as reeve of your manor in Medieval Life.', 'Medieval', (_s, p) => f(p, 'reeve') >= 1),
  a('knighted', 'Arise, Sir Knight', 'Be knighted on the field of battle in Medieval Life.', 'Medieval', (_s, p) => f(p, 'knight') >= 1, true),
  a('rebel1381', 'When Adam Delved', 'March with the commons in the rising of 1381.', 'Medieval', (_s, p) => f(p, 'rebel1381') >= 1, true),
  // Roman Life
  a('legionVet', 'Honesta Missio', 'Serve your twenty-five years in the legions and retire with honour.', 'Roman', (_s, p) => f(p, 'legionVet') >= 1),
  a('missio', 'Thumbs Up', 'Lose in the arena — and be spared by the crowd.', 'Roman', (_s, p) => f(p, 'missio') >= 1),
  a('rudis', 'The Wooden Sword', 'Win your freedom from the arena.', 'Roman', (_s, p) => f(p, 'rudis') >= 1, true),
  a('consul', 'Consul of Rome', 'Climb the whole ladder of offices to the consulship.', 'Roman', (_s, p) => f(p, 'consul') >= 1, true),
  a('memory', 'Photographic', 'Score perfectly in the memory challenge.', 'Minigames', (_s, p) => f(p, 'memoryPerfect') >= 1),
  a('quiz', 'Quiz Champion', 'Score full marks in an exam challenge.', 'Minigames', (_s, p) => f(p, 'examPerfect') >= 1),
];

export const ACH_BY_ID: Record<string, AchDef> = Object.fromEntries(ACHIEVEMENTS.map((x) => [x.id, x]));
