# BL — Implementation status

> Version 0.41.0 adds Qing Canton from 1840 (src/content/qing.ts, src/engine/qing/, src/ui/screens/qing.ts, the qg_* decks in src/content/shifts.ts, tests/qing.test.ts, the Qing step in tests/ui/phone.mjs). It has taels with prices by year, five kinds of family and three peoples, 38 dated events, the examinations, the river and twelve battles played as cards, bought degrees and offices, the queue, bound feet and the self-combed women, the Taipings and the revolution, Gold Mountain and the Nanyang, 21 kinds of work, the life events of src/content/histevents.ts, and heirs.
> Version 0.40.0 adds Ottoman Istanbul from 1850 (src/content/ottoman.ts, src/engine/ottoman/, src/ui/screens/ottoman.ts, the ot_* decks in src/content/shifts.ts, tests/ottoman.test.ts, the Ottoman step in tests/ui/phone.mjs). It has kuruş and lira with wartime inflation, five kinds of family, four communities with their own rules and fates, 46 dated events, the fire brigades, the bazaar and eleven battles played as cards, wooden and stone houses, the bedel and conscription, the War College, the Porte and parliament, emigration, 21 kinds of work, the life events of src/content/histevents.ts, and heirs.
> Version 0.39.0 adds Meiji Japan from 1868 (src/content/meiji.ts, src/engine/meiji/, src/ui/screens/meiji.ts, the mj_* decks in src/content/shifts.ts, tests/meiji.test.ts, the Meiji step in tests/ui/phone.mjs). It has yen and sen with price levels by year, era-name years, five kinds of family, six homes and two faiths, 53 dated events, the silk mill, the rickshaw and ten battles played as cards, topknots, stipends and bonds, conscription and the Military Academy, the ministries, the Diet and the companies, the tax vote by year, the land tax and the deflation, Hokkaidō, Hawaii, California and picture brides, 19 kinds of work, the life events of src/content/histevents.ts, and heirs.
> Version 0.38.0 adds Chicago from 1920 (src/content/chicago.ts, src/engine/chicago/, src/ui/screens/chicago.ts, the cg_* and gi_* decks in src/content/shifts.ts, tests/chicago.test.ts, the Chicago step in tests/ui/phone.mjs). It has dollars and cents with wage and price levels by year, five kinds of family, six origins with their historical limits, 37 dated events, jazz gigs, Outfit beer runs and five wars played as cards, the police, the machine and the Outfit, stocks and the Crash, bank failures, Depression layoffs, relief, the WPA and the CCC, houses and FHA mortgages (and redlining), the draft and the GI Bill, prison, 19 jobs, the life events of src/content/histevents.ts, and heirs.
> Version 0.37.0 adds the American frontier from 1850 (src/content/frontier.ts, src/engine/frontier/, src/ui/screens/frontier.ts, the fw_* decks in src/content/shifts.ts, tests/frontier.test.ts, the frontier step in tests/ui/phone.mjs). It has dollars and cents, five kinds of family, five origins with their historical limits, 37 dated events, the wagon trail, gold claims and five wars played as cards, land, homesteads and the land run, the army and the law, 13 trades, the life events of src/content/histevents.ts, and heirs.
> Version 0.36.0 brings the life events of src/content/histevents.ts to Rome (both periods) and the Viking Age. `rollEraEvents` is called from romeYear and norseYear, and the Roman and Norse year dialogs wait for pending choices. tests/histevents.test.ts covers all thirteen year-by-year starts.
> Version 0.35.0 adds Victorian London from 1840 (src/content/victorian.ts, src/engine/victorian/, src/ui/screens/victorian.ts, the vc_* and lo_beat decks in src/content/shifts.ts, tests/victorian.test.ts, the Victorian step in tests/ui/phone.mjs). It has £sd in farthings, five kinds of family, four faiths, 44 dated events, the police beat and eleven wars played as cards, six careers including Parliament, the vote by the law of each year, the workhouse, 14 trades, the life events of src/content/histevents.ts, and heirs.
> Version 0.34.0 adds Cusco from 1500 (src/content/inca.ts, src/engine/inca/, src/ui/screens/inca.ts, the ic_* decks in src/content/shifts.ts, tests/inca.test.ts, the Inca step in tests/ui/phone.mjs). It has wealth in cloth and maize, five kinds of family, 22 dated events, five wars and the chasqui relay played as cards, quipu-keepers and aclla, 13 trades, the conquest and the Potosí mita, the life events of src/content/histevents.ts, and heirs.
> Version 0.33.0 adds Tenochtitlan from 1500 (src/content/aztec.ts, src/engine/aztec/, src/ui/screens/aztec.ts, the az_* decks in src/content/shifts.ts, tests/aztec.test.ts, the Aztec step in tests/ui/phone.mjs). It has five kinds of family, 27 dated events, nine wars and the ball game played as cards, warrior rank by captives, the pochteca and the temples, 13 trades, the fall of 1521 and colonial Mexico City, the life events of src/content/histevents.ts, and heirs.
> Version 0.32.0 adds Edo Japan from 1700 (src/content/edo.ts, src/engine/edo/, src/ui/screens/edo.ts, the ed_* decks in src/content/shifts.ts, tests/edo.test.ts, the Edo step in tests/ui/phone.mjs). It has five kinds of family, three faiths, 36 dated events, the fire brigade and the kabuki stage played as cards, careers in the shogun’s service, the merchant houses and the stage, 13 trades, the life events of src/content/histevents.ts, and heirs.
> Version 0.31.0 adds life events with choices to six historical eras (src/content/histevents.ts, rolled by `rollEraEvents` in src/engine/events.ts from each era’s year function, shown by the era screens before the year turns; tests/histevents.test.ts). Events carry an optional `era` field, and events without one belong to modern life.
> Version 0.30.0 adds Song China from AD 1100 (src/content/song.ts, src/engine/song/, src/ui/screens/song.ts, the sg_* decks in src/content/shifts.ts, tests/song.test.ts, the Song step in tests/ui/phone.mjs). It has five kinds of family, three faiths, 37 dated events, 11 wars, the examinations played as cards, the flight south in 1127, careers in the civil service, the army and the monasteries, 13 trades, and heirs. Names carrying the `sf` flag are written family name first (`fullName` in src/engine/core.ts).
> Version 0.29.0 adds Vijayanagara from 1509 (src/content/vijayanagara.ts, src/engine/vijayanagara/, src/ui/screens/vijayanagara.ts, the vj_* decks in src/content/shifts.ts, tests/vijayanagara.test.ts, the Vijayanagara step in tests/ui/phone.mjs). It has five kinds of family, three faiths, 21 dated events, 7 wars, the court of poets played as cards, Talikota and Penukonda, careers in the army, the royal accounts and the temple, 13 trades, and heirs. People born in historical countries now get a plausible range of skin, hair and eye colours (`look` in src/content/world.ts, used by src/engine/people.ts).
> Version 0.28.0 adds the Mali empire from 1312 (src/content/mali.ts, src/engine/mali/, src/ui/screens/mali.ts, the ml_* decks in src/content/shifts.ts, tests/mali.test.ts, the Mali step in tests/ui/phone.mjs). It has five kinds of family with hereditary crafts, two faiths, five cities, 24 dated events, 6 wars, the Mansa’s audience played as cards, gold and salt, the Hajj of 1324, careers in the army, the court and learning, and heirs. Long money amounts shrink to fit the wallet cards (src/ui/shell.ts, web/styles.css).

> Version 0.27.0 adds Abbasid Baghdad from AD 786 (src/content/abbasid.ts, src/engine/abbasid/, src/ui/screens/abbasid.ts, the ab_* decks in src/content/shifts.ts, tests/abbasid.test.ts, the Baghdad step in tests/ui/phone.mjs). It has five kinds of family, three faiths under the rules of the time, 33 dated events, 7 wars, the House of Wisdom, the majlis played as cards, the Mihna as a choice, careers in the diwans, the army and the law, trades, farms, voyages, pilgrimage and heirs.

> Version 0.26.0 adds Constantinople from AD 527 (src/content/byzantine.ts, src/engine/byzantine/, src/ui/screens/byzantine.ts, the bz_* decks in src/content/shifts.ts, tests/byzantine.test.ts, the Constantinople step in tests/ui/phone.mjs). It has five kinds of family, 42 dated events, 11 wars with battle cards, the Hippodrome factions and chariot racing, careers in the imperial service, the army and the Church, trades, estates, marriage and heirs. Era-module shift kinds are listed once, in CAMP_KINDS (src/engine/shifts.ts).

> Version 0.25.0 adds 422 modern items (src/content/items.ts, tests/items2.test.ts), 44 technology dates (src/engine/tech.ts) and eight shop types (src/engine/shops.ts). Older towns gain the new shop types. Alcohol is gated by tag and by the content switch (src/engine/shops.ts, src/engine/items.ts). Unique items are stocked one at a time, and brand-new stock carries no history until it is sold.

> Version 0.24.0 adds 179 career tracks (src/content/careers.ts, tests/careers.test.ts): 341 in all, with 1,038 job titles. `from`/`until` years apply to the job board, applying and other people’s jobs (src/engine/career.ts, src/engine/people.ts). Every new track has a shift deck (src/content/shifts.ts BY_TRACK).

> Version 0.23.0 adds 121 written life events (src/content/events3.ts, tests/events3.test.ts), bringing the total to 247 with 621 choices. Each one is gated by year, the content switches, prison and whether the person it is about exists. A drawn event with nobody to bind now gives its slot to another event (src/engine/events.ts). Savings interest is tiered so centuries of compounding stay bounded (src/engine/finance.ts).

> Version 0.22.0 adds Classical Athens from 480 BC (src/content/greek.ts, src/engine/greek/, src/ui/screens/greek.ts, the gk_* decks in src/content/shifts.ts, tests/greek.test.ts, the Athens step in tests/ui/phone.mjs): five ranks including metics, 43 dated events, 22 wars with battle cards (rower, hoplite, horseman, trierarch), the Assembly, Council, juries, generals, ostracism, oligarchies, the Olympic Games, the Dionysia, the Mysteries, trades, fields, marriage and heirs. BC years now read as BC throughout the UI.

> Version 0.21.0 lets Roman Life begin in the Republic, 133 BC (src/content/rome.ts REPUBLIC_*, src/engine/rome/life.ts, 18 battle cards in src/content/shifts.ts, tests/republic.test.ts): its chronicle, wars, legions, pay, offices, elections, new men, proscriptions and grain laws, running on into the Empire. Not built yet: voting in the assemblies, patricians and plebeians as orders.

> Version 0.20.0 adds content & maturity settings (src/engine/content.ts, the Content & maturity panel in Settings, tests/content.test.ts, tests/ui/content.mjs): Family / Teen / Mature presets and seven switches, per life and for new lives, each gating real engine content. Not built yet: a PIN lock, rewritten (rather than removed) graphic text.

> Version 0.19.0 adds floor plans and building work (src/engine/build.ts, src/content/rooms.ts, src/ui/screens/build.ts, tests/build.test.ts, tests/ui/build.mjs): a grid plan for every owned home, drawing rooms, planning permission, builders, conversions, demolition, basements, value and perks, and self-built houses on empty plots. Not built yet: furniture placement, doors and windows, property development for others.

> Version 0.18.0 adds places below city level abroad (src/content/cityguides.ts, src/engine/trip.ts, src/ui/screens/trip.ts, tests/trip.test.ts, tests/ui/trip.mjs): every city has districts and sights (53 written guides, 482 real places), sights open and close in their real years, and trips are played day and evening, with market goods coming home as items. Not built yet: explorable rooms abroad, district-level emigration, transport within cities.

> Version 0.17.0 makes hotels and airlines businesses you actually run (src/engine/operations.ts, src/content/operations.ts, the hotel_day and airline_day decks, tests/operations.test.ts, tests/ui/operations.mjs): rooms, tiers, amenities, housekeeping, stars, reviews and occupancy; leased aircraft by era, routes at real distances, fares, fuel, maintenance, safety, strikes and alliances. Not built yet: buying aircraft, rival airlines by name, cargo, separate hotel properties.

> Version 0.16.0 adds Viking Life (src/engine/norse/life.ts, src/content/norse.ts, the vik_* decks in src/content/shifts.ts, src/ui/screens/norse.ts, tests/norse.test.ts): Scandinavia from AD 860, a year at a time — farm and winter stores, raids and trading voyages, ships and followers, feuds and the Thing, gods and poetry, Iceland, Greenland, Vinland and the Varangian Guard. Not built yet: towns, ship-to-ship warfare, day-by-day life.

> Version 0.15.0 gives fame dimensions and fans (src/engine/celebrity.ts, src/ui/screens/fame.ts, tests/celebrity.test.ts): reach at home and abroad, image, acclaim, notoriety, fan segments, countries, paparazzi, stalkers, scandals, brand deals and fan clubs. Not built yet: named individual fans, award ceremonies, NPC celebrity profiles.

> Version 0.14.0 makes zoos and museums playable places (src/engine/venues.ts, src/content/venues.ts, the zoo_day and museum_day decks, tests/venues.test.ts): animal groups with welfare and breeding, museum pieces including your own items, exhibitions, escapes, fakes and thefts, and days on the job. Not built yet: floor plans, named individual animals, visiting other venues.

> Version 0.13.0 adds Roman Life (src/engine/rome/life.ts, src/content/rome.ts, the legion and arena decks in src/content/shifts.ts, src/ui/screens/rome.ts, tests/rome.test.ts): Imperial Rome from AD 54, a year at a time, with trades, patrons, the dole, rent and debt, public careers and treason, the legions and the arena, and the city’s history. Not built yet: items and possessions in Rome, the Republic, managing a gladiator school, life outside the city of Rome.

> Version 0.12.0 adds the king’s war to Medieval Life (src/engine/medieval/war.ts, src/content/realm.ts, the war decks in src/content/shifts.ts, tests/war.test.ts): historical and Alternate History campaigns played as cards, the commission of array, sutlers, time away from the holding, field knighthoods, news of the realm with the poll taxes and the rising of 1381, the office of reeve and archery practice. Not built yet: playing as a lord or king, commanding armies, conquest or changing borders.

> Version 0.11.0 adds travel (src/engine/travel.ts, src/content/geo.ts, tests/travel.test.ts): real distances between all cities, a world map, trips by land and air, passports, leave and borders.

> Version 0.10.0 adds investigations, trials in court, prison days and crimes against you (src/engine/investigations.ts, the court and prison decks in src/content/shifts.ts, tests/justice.test.ts). Murder storylines are deliberately not part of the game.

> Version 0.9.0 adds auctions, storage units, appraisals and consignment (src/engine/auctions.ts, tests/auctions.test.ts). Not built yet: live round-by-round bidding (bids are maximums, resolved at once), auctions for vehicles and houses, and selling your storage-unit finds to dealers directly from the unit.

> Version 0.8.0 adds living day by day (src/engine/day.ts), weather & seasons (weather.ts), habits, addiction & mental health (habits.ts) and reputation (reputation.ts), with tests in tests/living.test.ts and the autoplayer using all of them. Not built yet: hour-by-hour time, travelling or holidays inside a day, weather in Medieval Life (it has its own seasons), NPC addictions, and reputation that differs city by city.

> Version 0.7.0 adds playable shifts (src/engine/shifts.ts, src/content/shifts.ts, tests/shifts.test.ts): every job maps to a deck; 167 situation cards; consequences settled yearly; matches and fights for athletes. Not built yet: choosing which shift to work (night/day), shifts in Medieval Life, team-mates as named NPCs inside matches, and per-employer reputations.

> Version 0.6.0 adds the phone (src/engine/phone.ts, tests/phone.test.ts): Messages & calls, Feed, Channel and Dating, all acting on real people, relationships, items and money, exercised by the autoplayer in every mass simulation. Not built yet: group chats, blocking, photos you choose, a separate social network per platform, livestreams or sponsorship deals inside the Channel app (the older Occupation → Special career actions still offer those), dating-app preferences beyond gender.

> Version 0.5.0 is a presentation and balance release: a phone-style interface for every screen (the old dashboard remains as an option), harsh difficulty as the default for new lives with real effects on money, relationships and jobs, and four bug fixes (stale event choices, businesses of dead NPC owners, Infinity stat locks, phone layout). It adds **no** phone apps, playable jobs or day-by-day modern life yet — those are the next stages in [NEXT.md](NEXT.md).

> Version 0.4.0 added the first stage of Project Infinity. Its feature-by-feature ledger — including everything from those briefs that is **not** built yet — is in [INFINITY_LEDGER.md](INFINITY_LEDGER.md). The tables below describe the original 0.2/0.3 game, which is unchanged.

This is an honest checklist of what version 0.2.0 actually contains, measured
against the original master specification. **Done** means implemented, reachable
from the interface and covered by automated tests or the UI test pass. **Partial**
means a working but smaller version than the specification asks for. **Not yet**
means it does not exist in this build.

## Platform & packaging
| Item | Status | Notes |
|---|---|---|
| Native Windows executable | Done | `BL.exe` — a Go program that embeds the game and opens it in its own Edge/Chrome app window. Not a renamed HTML file. |
| x64 + ARM64 builds | Done | Both cross-compiled; resources (icon, version, manifest) verified with `scripts/inspect-pe.py`. |
| Installer | Partial | `BL-Setup.exe` is the game built with the `installer` tag: per-user install, Start Menu shortcut, optional desktop shortcut, Apps & Features uninstall entry, all through the documented Windows Shell (IShellLink) and registry APIs — no scripts or helper processes (since 0.2.1, after the old PowerShell-based version caused antivirus false positives). `BL.exe`/`BL-Portable.exe` contain no installer code. Not an MSI/NSIS package and not code-signed. The install flow has been compile-checked for Windows but not exercised on a real Windows desktop. |
| Portable build | Done | `BL-Portable.exe` keeps saves in a `BL-data` folder next to the exe. |
| Code signing | Not done | No certificate was used. Windows SmartScreen may warn on first launch. |
| Electron / React | Not used | Network access for package installs was unavailable while building, so the UI is dependency-free TypeScript and the shell is Go + the system's Edge (WebView-equivalent). Same separation of engine / UI / platform. |
| GitHub repository & downloads | Done | Source at github.com/b-neless/bl. The tested v0.2.0 executables are committed in `download/` and the README's download button links straight to them (`/raw/main/download/BL.exe`), so they download with one click. CI builds, tests and launch-tests BL.exe on a Windows runner on every push. A GitHub *Release* has not been published: the automated session was not permitted to create releases or push tags. The workflow is ready to attach the executables to one when a release is published on github.com. |
| Offline play, no accounts, no ads, no purchases | Done | The launcher only listens on 127.0.0.1 with a per-session token. |

## Simulation
| System | Status | Notes |
|---|---|---|
| Birth-to-death life, annual ageing | Done | Seeded deterministic RNG stored in the save. |
| Fine time steps (day/week/month) | Not yet | Annual steps plus "skip ahead 3/5/10 years" that stops at the next event. |
| World changes independently | Partial | Economy cycles, market, housing, inflation, NPC births/marriages/divorces/deaths/careers, headlines. No technology eras or governments changing. |
| Character creation | Done | Name, gender, country, city, era (1920–2050), family wealth, traits, start age (0/5/18/30), mode, difficulty, seed. |
| Statistics | Done | 4 core + fitness, stress, confidence, discipline, karma, fame, skills. Temporary states vs traits separated. |
| Personality traits | Done | 40 traits that change reactions, decay of grudges, study, career, stress, loyalty. |
| NPC memory | Done | NPCs remember specific things you did; grudges fade slowly (faster for forgiving people); memories shown on profiles. |
| NPC-initiated behaviour | Partial | Break-ups, divorces, proposals, asking for money/help, drifting apart, NPC marriages and children. No full utility-AI goal planner. |
| Relationships | Done | Parents, siblings, grandparents, children, grandchildren, partners, fiancé(e)s, spouses, exes, friends, best friends, rivals, classmates, coworkers, bosses, cellmates, pets. Affection / trust / respect tracked separately. |
| Romance & family | Done | Dating, proposals, 4 wedding tiers, cohabiting, counselling, divorce with settlements, pregnancy, twins, adoption. Custody and child support: not yet. |
| Education | Done | Primary, secondary, 38 university majors, 15 vocational/associate programmes, 8 graduate schools, grades, clubs, scholarships, student loans, dropping out, repeating years. Country-specific school systems: not yet (one shared model). |
| Careers | Done | 341 career tracks / 1,038 job titles in 15 families, each available only in its own years (incl. astronaut, model, film director, intelligence officer, quant trader), requirements, interviews, negotiation, raises, promotions, firing, redundancy, bonuses, retirement & pensions, coworkers and bosses, case work for investigators. Unions/shift patterns: not yet. |
| Occupation-specific decisions | Partial | Workplace scenario events for every career family (surgery, outages, critics, ethics, emergencies, weather diversions…). |
| Special careers | Done | Acting, music, professional sport (12 sports), politics (elections, approval, policies that move the economy), content creation, and royalty (by birth). Model, astronaut and film director exist as career ladders rather than special modules. |
| Finances | Done | Integer minor-unit money, ledger, taxes by country, savings interest, credit score, loans, mortgages, car finance, overdraft→debt, insolvency, bankruptcy, inheritance, wills. |
| Investing & economy | Done | 16 fictional securities (index, bonds, gold, crypto, stocks) driven by a simulated business cycle, dividends, fees, bankruptcies and IPOs. |
| Business ownership | Done | 35 industries (incl. zoo, museum, hotel, airline, casino, clinics, law firms, tech startups); zoos, museums, hotels and airlines have their own operations (animals, collections, rooms, fleets and routes). Staff, pay, prices, marketing, upgrades, branches, loans, dividends, general managers, awards, inspections, strikes, buyout offers, IPOs, selling (with negotiation), insolvency. Businesses pass to heirs. |
| Property | Done | 16 home types, mortgages, renovation, tenants, rent, moving, foreclosure, rentals; floor plans with extensions, conversions, demolition, planning permission and self-built houses on empty plots. |
| Vehicles & possessions | Done | 269 fictional vehicle models in 19 types, 32 items (instruments, jewellery, art, collectibles), depreciation/appreciation, licences. |
| Health | Done | 40 conditions, diagnosis, treatment tiers, insurance vs universal healthcare, emergencies, mental health, ageing, mortality. |
| Activities | Done | 83 activities in 14 searchable categories with favourites and diminishing returns; many are played as mini-games. |
| Crime & justice | Done (abstract) | 8 abstract crimes, arrests, trials with lawyer choice, sentences, probation, prison life, parole, appeals, escape mini-game, criminal record. |
| Pets | Done | 10 species / 39 breeds, care actions, ageing and death. Farms/zoos: not yet. |
| Travel & emigration | Partial | Trips with real distances, passports and borders, lived day by day in real districts and sights (53 written city guides, generic guides elsewhere); emigration with currency conversion across 35 countries. |
| Politics / royalty | Done | Politics via special career. Royal families in monarchies: titles, approval, engagements, patronages, state visits, succession by birth order, abdication, royal events. |
| Supernatural / fantasy modes | Partial | Optional supernatural mode with a vampire storyline (no ageing, thirst, hunters, cure). Off by default. No magic/fantasy mode. |
| Events | Done | 247 hand-written events, 621 choices, gated by year, content settings and who is in your life, bound to real people and re-validated before resolving. |
| Death, legacy, generations | Done | Life summary, biography, medals, legacy title, estate tax, inheritance, continue as child or grandchild, family line history. |
| Achievements & challenges | Done | 278 achievements (44 hidden), all checked automatically. Daily and weekly challenges generated offline from the date, an archive that never expires, 8 classic challenges and a custom challenge builder (35 goal types). |
| Mini-games | Partial | 23 original mini-games, each skippable with a balanced auto-result: memory, exam, driving theory, timing, escape maze, interview, blackjack, roulette, penalty shoot-out, rhythm, cooking, code sprint, negotiation, debate, language, pattern, pub quiz, whodunnit, photography, gardening, matching pairs, metal detecting, parking. Spec target was 50+. |
| Sandbox | Done | Sandbox mode with stat/money/economy editor; achievements pause when used. |
| Modding | Done | Data-only JSON mods (careers, items, activities, events) with schema validation, dependency checks, API versioning, enable/disable, safe mode and error reporting. See docs/MODDING.md. |

## Interface
| Item | Status |
|---|---|
| Game shell: icon rail + "More" flyout (desktop), compact HUD (tablet), bottom tab bar with raised Age button and "More" sheet (phones) | Done |
| Life timeline: age medallions on a life path, colour-coded categories, illustrated milestone cards (birth, wedding, baby, graduation, new job, promotion, retirement, bereavement, serious diagnosis, bankruptcy, jackpot, prison, new home, business, royal), life chapters that fold away for long lives | Done |
| HUD: animated stat rings with critical warnings, floating stat/money changes, age odometer, money counter | Done |
| Age Up button with press animation, milestone-birthday banner and confetti; skip 3/5/10 years | Done |
| Themed event cards and result cards with illustrations and stat-change chips; notification queue; rare-achievement celebrations | Done |
| Global search (Ctrl+K) | Done |
| Person profiles, family tree, job details, transaction history by category, condition details | Done |
| Locked actions explain why | Done |
| Pine (default), Daylight, OLED and high-contrast themes, 6 signature colours, text scaling, compact layout, reduced motion (also follows the OS setting), optional vibration | Done |
| Keyboard: Space to age, 1–9 choices, Esc, Ctrl+S, Alt+1…0 screens, `/` search | Done |
| Original layered character art that ages (baby → elder), five face shapes, twelve hairstyles, expressions from mood, beards, glasses, job/situation outfits; original illustration library (homes, vehicles, workplaces, events, cities, 35 flags, items, medals); bundled fonts | Done |
| Achievement rarity from 2,000 simulated lives (common/rare/epic/legendary) | Done |
| Visual QA | Partial | Screenshot-checked at 1440×900, 1024×768, 390×844 and 2560×1080 in Chromium on Linux; not yet seen on a real Windows desktop or on physical phones |
| Synthesised sound effects with 5 volume channels, optional ambient music | Done |
| Save slots, autosave, duplicate, export/import, rolling backups, corruption recovery, versioned migration | Done |
| Content settings (Family / Teen / Mature; gambling, crime, alcohol & drugs, graphic violence, affairs, hard life events, supernatural) | Done |
| Localisation / multiple languages | Not yet |

## Content scale vs specification targets
See `scripts/content-audit.ts` (run `npm run audit`). The specification's targets
(e.g. 2,000 occupations, 15,000 events) were **not** met; the counts above are the real ones.
