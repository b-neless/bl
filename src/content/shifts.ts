// Shift cards: the situations you handle when you do the job yourself.
// {name} is a stranger (patient, customer, client, suspect), {co} a coworker,
// {boss} your manager, {city} where you work. Effects are applied by
// src/engine/shifts.ts; cash is in US dollars at US price levels.

export type StatUse = 'smarts' | 'fitness' | 'looks' | 'confidence' | 'discipline' | 'skill' | 'none';
export type CaseKind = 'suit' | 'inquiry' | 'ethics' | 'inspection' | 'complaint' | 'commendation' | 'review';
export interface Fx {
  perf?: number; st?: number; hap?: number; hp?: number; cash?: number; boss?: number; co?: number; karma?: number; skill?: number; fame?: number;
  /** a counter on your record: saved, lost, arrests, wins, losses, sales, complaints… */
  n?: string;
  /** something that will be decided later (a lawsuit, an inquiry, a review) */
  case?: CaseKind; sev?: number;
  injury?: 'brokenarm' | 'brokenleg' | 'concussion' | 'sprain' | 'backpain';
  /** match points (sport) */
  pts?: number;
  /** ends a fight on the spot */
  ko?: 'win' | 'loss';
  /** prison: behaviour, respect, gang, years added */
  beh?: number; resp?: number; gang?: 'join' | 'leave'; years?: number;
  /** court: you showed remorse */
  remorse?: boolean;
  /** Medieval war: deeds noticed, loot taken, a prisoner for ransom, a chance of being killed outright */
  valour?: number; plunder?: number; ransom?: boolean; slain?: number;
  /** a day running your zoo or museum: its reputation, the animals’ welfare, its bank account (USD) */
  rep?: number; welfare?: number; bizCash?: number;
}
export interface ShiftChoice { label: string; use: StatUse; dc: number; ok: [string, Fx]; fail?: [string, Fx] }
export interface ShiftCard { id: string; deck: string; title: string; text: string; minLevel?: number; choices: ShiftChoice[] }

const ALL: ShiftCard[] = [];
function c(deck: string, id: string, title: string, text: string, choices: ShiftChoice[], minLevel?: number): void {
  ALL.push({ id: `${deck}.${id}`, deck, title, text, choices, ...(minLevel ? { minLevel } : {}) });
}
function ch(label: string, use: StatUse, dc: number, okT: string, ok: Fx, failT?: string, fail?: Fx): ShiftChoice {
  return { label, use, dc, ok: [okT, ok], ...(failT ? { fail: [failT, fail ?? { perf: -3 }] as [string, Fx] } : {}) };
}
const safe = (label: string, t: string, fx: Fx) => ch(label, 'none', 0, t, fx);

// ============================================================ MEDICINE (doctors, nurses, paramedics, midwives)
c('med', 'triage', 'Triage', 'Three patients arrive at once: a feverish child, a man clutching his chest, and a woman with a deep cut on her arm.', [
  ch('Chest pain first', 'smarts', 40, 'The ECG showed a heart attack in progress. Getting to him first saved his life.', { perf: 7, n: 'saved', hap: 4 }, 'You were right to prioritise him, but you misread the ECG and lost precious minutes.', { perf: -5, st: 6 }),
  ch('The child first', 'smarts', 60, 'The fever was meningitis. Catching it early saved the child — and the man’s heart attack was caught just in time by a colleague.', { perf: 6, n: 'saved' }, 'The child just had a virus. Meanwhile the man in bay 3 deteriorated badly.', { perf: -8, st: 8, case: 'suit', sev: 0.4 }),
  safe('Ask a senior to help triage', 'It took longer, but everyone was seen safely. Your senior noted you were cautious.', { perf: 1, boss: 1 }),
]);
c('med', 'dose', 'The Prescription', '{name}’s chart says 50 mg, but the handwriting is a mess — it could be 5 mg. The ward is slammed.', [
  ch('Check with the prescriber', 'discipline', 30, 'It was 5 mg. A tenfold overdose avoided. The prescriber thanked you, a little embarrassed.', { perf: 6, karma: 2, skill: 2 }, 'You couldn’t get hold of anyone for an hour. {name} missed a dose.', { perf: -2, st: 4 }),
  ch('Give 50 mg — it’s probably right', 'skill', 85, 'It really was 50 mg. You saved time, this once.', { perf: 1 }, 'It was 5 mg. {name} crashed and needed resuscitation. There will be an investigation.', { perf: -18, st: 15, hap: -10, case: 'suit', sev: 0.8, n: 'errors' }),
]);
c('med', 'abusive', 'Aggressive Patient', '{name} is drunk, bleeding from a head wound and screaming at the staff. He just threw a cup at {co}.', [
  ch('Calm him down', 'confidence', 50, 'You got down to his level and talked him round. He let you stitch him up and even apologised.', { perf: 5, co: 4 }, 'He lashed out. You took a fist to the face before security arrived.', { hp: -6, st: 8, perf: 1 }),
  safe('Call security first', 'Security restrained him and you treated him safely. Slower, but no one else got hurt.', { perf: 2 }),
]);
c('med', 'diagnose', 'The Puzzle', '{name}, 34, has had headaches, blurred vision and fatigue for weeks. Two doctors have already sent her home.', [
  ch('Order a scan', 'smarts', 55, 'The scan showed a tumour pressing on the optic nerve. Caught early, it’s operable. She cried and hugged you.', { perf: 8, n: 'saved', hap: 6, skill: 3 }, 'The scan was clear and expensive. Your consultant asked why you wasted the budget.', { perf: -3, boss: -2 }),
  ch('Bloods and observation', 'skill', 50, 'Her sodium was dangerously low — a rare hormone problem. A brilliant catch.', { perf: 7, skill: 3 }, 'Normal bloods. She was sent home again… and came back a week later much worse.', { perf: -6, case: 'suit', sev: 0.3 }),
  safe('Send her home with painkillers', 'She left unhappy. You’ll never know what it was.', { perf: -2, karma: -2 }),
]);
c('med', 'arrest', 'Cardiac Arrest', 'Alarms blare in bay 6. {name} has gone into cardiac arrest and you are first on the scene.', [
  ch('Lead the resuscitation', 'skill', 55, 'Twenty minutes of CPR and two shocks — and a pulse came back. The team looked at you differently afterwards.', { perf: 9, n: 'saved', hap: 8, skill: 3 }, 'You did everything right, but after forty minutes the team called it. It still stays with you.', { perf: 0, hap: -8, st: 10, n: 'lost' }),
  ch('Start CPR and wait for the crash team', 'fitness', 35, 'You kept the blood flowing until the crash team took over. He made it.', { perf: 5, n: 'saved' }, 'Your arms gave out before the team arrived. He didn’t make it.', { perf: -3, hap: -10, st: 8, n: 'lost' }),
]);
c('med', 'family', 'Bad News', 'You have to tell {name}’s family that she won’t survive the night.', [
  ch('Sit with them and explain gently', 'confidence', 40, 'They thanked you for your honesty and kindness. Her daughter wrote to the hospital about you.', { perf: 4, karma: 4, st: 4, case: 'commendation', sev: 0.2 }, 'You stumbled over the words. Her son shouted at you. You went home shaking.', { st: 10, hap: -5 }),
  safe('Ask a nurse to do it', 'The nurse did it beautifully. You felt like a coward.', { hap: -3, co: -2 }),
]);
c('med', 'double', 'Double Shift', 'Two colleagues called in sick. {boss} asks if you can stay for another twelve hours.', [
  ch('Stay', 'fitness', 45, 'You got through it on coffee and adrenaline. {boss} won’t forget it.', { perf: 6, boss: 5, st: 10, hp: -3, cash: 300 }, 'By hour twenty you made a careless mistake — caught by a colleague, thankfully. You were sent home.', { perf: -2, st: 14, hp: -5 }),
  safe('Say no — you’re exhausted', '{boss} sighed but understood. You slept for eleven hours.', { boss: -3, st: -4 }),
]);
c('med', 'vip', 'The VIP', 'A local celebrity has come in with a minor injury and demands to skip the queue of thirty people.', [
  ch('Treat him in turn', 'confidence', 35, 'He fumed, then waited like everyone else. The nurses gave you a round of applause.', { perf: 3, co: 4, karma: 2 }, 'He complained to management and posted about it online.', { perf: -4, case: 'complaint', sev: 0.3 }),
  safe('See him first', 'He was charming and gave you a signed photo. The waiting room was not impressed.', { perf: 1, karma: -3, co: -3 }),
]);
c('med', 'needle', 'Needlestick', 'Rushing between patients, you jab yourself with a used needle.', [
  ch('Report it and get tested', 'discipline', 20, 'You reported it immediately. Preventive treatment for a month — and the tests came back clear.', { st: 6, perf: 1 }, 'Weeks of anxiety waiting for results. Clear in the end, thank God.', { st: 14, hap: -6 }),
  safe('Ignore it, you’re too busy', 'You never found out if it mattered. It keeps you awake sometimes.', { st: 8, hp: -2 }),
]);
c('med', 'student', 'The Student', 'A nervous medical student is shadowing you today and keeps getting in the way.', [
  ch('Teach as you go', 'smarts', 35, 'By the end of the day she placed her first cannula. She said you were the best teacher she’d had.', { perf: 3, karma: 3, skill: 1 }, 'Teaching slowed you down and you fell behind all day.', { st: 6, perf: -1 }),
  safe('Send her to the canteen', 'Peace and quiet. Her supervisor heard about it.', { perf: -1 }),
]);
c('med', 'surgery', 'Complication', 'Halfway through an operation, {name} starts bleeding heavily from somewhere you can’t see.', [
  ch('Stay calm and find it', 'skill', 60, 'Steady hands. You found the bleeder and tied it off. The anaesthetist exhaled for the first time in ten minutes.', { perf: 10, n: 'saved', skill: 4 }, 'You found it, but too late. {name} needed six units of blood and a week in intensive care.', { perf: -8, st: 12, case: 'suit', sev: 0.5 }),
  safe('Call for the consultant', 'The consultant scrubbed in and fixed it. Safe — though your confidence took a knock.', { perf: 2, boss: 1 }),
], 2);
c('med', 'lead', 'Running the Ward', 'You’re in charge tonight. A junior colleague asks you to sign off notes she clearly hasn’t written properly.', [
  ch('Make her redo them', 'confidence', 40, 'She grumbled, then did them properly. A month later those notes protected her in a complaint.', { perf: 5, co: 2 }, 'She burst into tears and went home. You covered her patients alone.', { st: 10, co: -4 }),
  safe('Sign them — it’s late', 'Nothing happened. This time.', { karma: -2, case: 'suit', sev: 0.15 }),
], 2);
c('med', 'home', 'House Call', 'You’re sent to an elderly man, {name}, who lives alone. His house is freezing and the fridge is empty.', [
  ch('Arrange social care', 'discipline', 35, 'Three phone calls and a lot of persistence later, he has daily visits and meals. His neighbour called you a saint.', { perf: 3, karma: 5 }, 'The system bounced you between departments for hours. Nothing changed today.', { st: 6, hap: -3 }),
  safe('Treat him and move on', 'You patched him up. You couldn’t stop thinking about the empty fridge.', { hap: -2 }),
]);

// ============================================================ POLICE (police, detectives, corrections, security)
c('police', 'pursuit', 'Foot Pursuit', 'A man snatches a bag from {name} and sprints into an alley.', [
  ch('Chase him', 'fitness', 50, 'You caught him over a fence and cuffed him. {name} got her bag back and cried with relief.', { perf: 6, n: 'arrests', hap: 4 }, 'He was faster. You twisted your ankle on the kerb.', { perf: -1, injury: 'sprain', hp: -4 }),
  ch('Radio ahead and cut him off', 'smarts', 45, 'You knew the streets. He ran straight into your colleague’s arms.', { perf: 6, n: 'arrests', co: 3 }, 'He doubled back. Gone.', { perf: -2 }),
]);
c('police', 'domestic', 'Domestic Call', 'Screaming from a flat. A woman answers with a split lip and says everything is fine. A man looms behind her.', [
  ch('Separate them and talk to her alone', 'confidence', 45, 'Away from him, she told you everything. He was arrested and she went to a refuge that night.', { perf: 7, n: 'arrests', karma: 5 }, 'She was too frightened to talk. You had to leave. You put in a safeguarding report.', { st: 8, hap: -5 }),
  safe('Take her word and leave', 'Two weeks later you were called back to the same flat. It was much worse.', { karma: -6, hap: -8, st: 10, case: 'inquiry', sev: 0.3 }),
]);
c('police', 'force', 'Resisting Arrest', '{name} refuses to get in the car and shoves you hard. A crowd is filming on their phones.', [
  ch('De-escalate', 'confidence', 50, 'You kept your voice low and your hands visible. He got in the car. The video online praised you.', { perf: 6, fame: 1, case: 'commendation', sev: 0.2 }, 'He kept fighting. You and your partner had to restrain him — by the book, but it looks ugly on video.', { perf: 0, st: 8 }),
  ch('Take him down hard', 'fitness', 40, 'He hit the ground and stopped struggling. The video went viral — and not in a good way.', { perf: -4, n: 'arrests', case: 'inquiry', sev: 0.6, karma: -4 }, 'He was stronger than he looked. You both went down — you landed badly.', { injury: 'brokenarm', hp: -10, case: 'inquiry', sev: 0.4 }),
]);
c('police', 'bribe', 'The Envelope', 'You pull over a sports car doing 70 in a 30. The driver slides an envelope of cash across with his licence.', [
  safe('Arrest him for bribery', 'He went white. Bribing an officer is a lot worse than speeding.', { perf: 6, n: 'arrests', karma: 6 }),
  ch('Take it and let him go', 'smarts', 70, 'Nobody saw. The cash is in your pocket. So is the guilt.', { cash: 800, karma: -10 }, 'His dashcam recorded everything. Professional Standards want a word.', { cash: 800, karma: -10, case: 'inquiry', sev: 0.9 }),
  safe('Hand it back and write the ticket', 'He took his ticket and his envelope and drove off, sulking.', { perf: 2, karma: 2 }),
]);
c('police', 'missing', 'Missing Child', 'A seven-year-old has gone missing from a park. The mother is hysterical.', [
  ch('Organise a search grid', 'smarts', 45, 'Your grid found her in forty minutes, asleep in a play tunnel. The mother wouldn’t let go of you.', { perf: 8, karma: 4, hap: 8, case: 'commendation', sev: 0.3 }, 'Hours of searching. She was found at a friend’s house — she’d wandered off. Your grid hadn’t helped.', { perf: 1, st: 10 }),
  ch('Check the CCTV', 'skill', 45, 'The cameras showed her following a dog towards the river. You got there just in time.', { perf: 9, n: 'saved', hap: 8 }, 'The footage was useless. Precious time lost.', { st: 8, perf: -1 }),
]);
c('police', 'interview', 'The Interview', 'Your suspect, {name}, sits back with folded arms. You have circumstantial evidence and twelve hours left to charge or release.', [
  ch('Build rapport', 'confidence', 55, 'You talked football for an hour, then he talked. A full confession.', { perf: 9, n: 'arrests', skill: 3 }, '“No comment.” Twelve hours of it. He walked.', { perf: -4 }),
  ch('Confront him with the evidence', 'smarts', 55, 'One detail he didn’t know you had broke his story wide open.', { perf: 8, n: 'arrests', skill: 2 }, 'His lawyer picked your evidence apart. Released without charge.', { perf: -4, boss: -2 }),
  ch('Lean on him hard', 'none', 0, 'He confessed — but his lawyer is already talking about oppressive questioning.', { perf: 3, n: 'arrests', case: 'inquiry', sev: 0.4, karma: -3 }),
], 1);
c('police', 'crash', 'Road Traffic Collision', 'A car has hit a motorcyclist on a busy road. Traffic is backing up and the rider isn’t moving.', [
  ch('First aid and close the road', 'skill', 40, 'You kept his airway clear until the paramedics arrived. They said you saved his life.', { perf: 6, n: 'saved', hap: 5 }, 'You did your best. He died before the ambulance came.', { hap: -10, st: 12, n: 'lost' }),
]);
c('police', 'protest', 'Protest Line', 'A protest outside the town hall is turning tense. Someone throws a bottle that smashes at your feet.', [
  ch('Hold the line calmly', 'discipline', 45, 'You kept your nerve. The crowd cooled and dispersed peacefully.', { perf: 5, st: 6 }, 'You flinched and the line broke. It took an hour to restore order.', { perf: -3, st: 10, hp: -3 }),
  ch('Grab the bottle thrower', 'fitness', 55, 'You pulled him out of the crowd cleanly. Arrested.', { perf: 4, n: 'arrests' }, 'The crowd surged. You took a beating before backup arrived.', { hp: -14, injury: 'concussion', st: 12 }),
]);
c('police', 'informant', 'The Informant', 'A small-time dealer, {name}, offers you the name of a major supplier — if you let him keep his own stash.', [
  ch('Register him as an informant properly', 'discipline', 40, 'By the book. His tip led to the biggest drugs seizure in the city this year.', { perf: 10, n: 'arrests', boss: 4 }, 'The paperwork took weeks and he got cold feet.', { perf: 0 }),
  safe('Do the deal off the books', 'The tip was gold — but now he has something on you.', { perf: 6, karma: -6, case: 'inquiry', sev: 0.5 }),
  safe('Arrest him', 'One more small-timer off the streets. The supplier carries on.', { perf: 2, n: 'arrests' }),
], 1);
c('police', 'night', 'Night Patrol', 'A quiet night shift. Your partner {co} suggests parking up behind the supermarket for a nap.', [
  safe('Keep patrolling', 'You spotted a break-in at a jeweller’s at 3 a.m. and caught them in the act.', { perf: 5, n: 'arrests', co: -1 }),
  ch('Grab forty winks', 'smarts', 60, 'Nothing happened. You both felt human again.', { st: -6, co: 3 }, 'You missed a call. Control noticed you didn’t respond for half an hour.', { perf: -8, boss: -4, case: 'complaint', sev: 0.3 }),
]);
c('police', 'cover', 'Code of Silence', 'You saw {co} kick a handcuffed suspect. Now {co} wants you to back up the report that says the suspect fell.', [
  safe('Report what you saw', 'Professional Standards took it seriously. Half the station stopped talking to you.', { karma: 8, co: -25, st: 12, perf: -2 }),
  safe('Back up the story', 'The report went through. You know what you did.', { karma: -10, co: 8, case: 'inquiry', sev: 0.5 }),
], 1);
c('police', 'cell', 'Custody Suite', '{name} in cell 4 says he has diabetes and needs food, but he looks fine and has been abusive all night.', [
  ch('Call the custody nurse', 'discipline', 20, 'His blood sugar was dangerously low. The nurse got to him just in time.', { perf: 6, n: 'saved' }, 'The nurse was busy for an hour, but he was all right.', { perf: 1 }),
  safe('Ignore him till morning', 'He collapsed at 4 a.m. He survived — but there will be an inquiry.', { perf: -10, case: 'inquiry', sev: 0.7, karma: -5 }),
]);
c('police', 'raid', 'Dawn Raid', 'You’re first through the door on a drugs raid. A man inside is reaching for something under the sofa.', [
  ch('Shout a clear warning', 'confidence', 45, 'He froze and raised his hands. It was a phone. Everyone went home safe.', { perf: 6, n: 'arrests' }, 'He kept reaching. You tackled him — it was a knife. A cut to your arm, but you got him.', { hp: -8, n: 'arrests', perf: 4 }),
  ch('Tackle him', 'fitness', 50, 'You pinned him before he got to it. A loaded gun.', { perf: 8, n: 'arrests', case: 'commendation', sev: 0.3 }, 'You crashed into the coffee table. Broken ribs and a lot of embarrassment.', { hp: -12, injury: 'backpain', perf: -1 }),
], 1);

// ============================================================ LAW (lawyers, prosecutors, defenders, judges, paralegals)
c('law', 'witness', 'Cross-Examination', 'The prosecution’s key witness, {name}, swears she saw your client at the scene. Her story is a little too rehearsed.', [
  ch('Pick apart the timeline', 'smarts', 55, 'She couldn’t explain how she saw him at 9:15 when her own receipts put her across town. The jury noticed.', { perf: 9, n: 'wins', skill: 3 }, 'Her timeline held up. You looked like you were bullying an honest witness.', { perf: -5 }),
  ch('Go after her credibility', 'confidence', 50, 'Her grudge against your client came tumbling out. Reasonable doubt.', { perf: 7, n: 'wins' }, 'The judge stopped you for badgering the witness. The jury was not impressed.', { perf: -6, boss: -2 }),
  safe('No questions', 'Safe, but her testimony stands unchallenged.', { perf: -1 }),
]);
c('law', 'evidence', 'The Document', 'Late at night you find an email in discovery that would destroy your own client’s case. The other side hasn’t noticed it.', [
  safe('Disclose it as required', 'Your client was furious. Your reputation for integrity grew.', { perf: -2, karma: 6, boss: 1 }),
  ch('Bury it', 'smarts', 75, 'Nobody noticed. You won. You feel sick about it.', { perf: 6, n: 'wins', karma: -10 }, 'The other side found it. The judge referred you to the bar regulator.', { perf: -15, karma: -10, case: 'ethics', sev: 0.9 }),
]);
c('law', 'client', 'The Difficult Client', '{name}, your client, insists on testifying even though it will almost certainly sink his case.', [
  ch('Talk him out of it', 'confidence', 45, 'After an hour he agreed. Your closing argument carried the day.', { perf: 6, n: 'wins' }, 'He testified anyway and fell apart under cross. You lost.', { perf: -3, n: 'losses' }),
  ch('Prepare him properly', 'skill', 55, 'Two nights of preparation. He was calm, credible and convincing.', { perf: 8, n: 'wins', st: 6 }, 'He lost his temper on the stand.', { perf: -4, n: 'losses' }),
]);
c('law', 'settle', 'Settlement Offer', 'Opposing counsel offers a settlement worth about half what you think the case is worth. Trial is risky.', [
  ch('Push for more', 'confidence', 55, 'They folded and doubled the offer. Your client called you a genius.', { perf: 8, cash: 400, n: 'wins' }, 'They withdrew the offer. Now you’re going to trial with a weak hand.', { perf: -5, st: 8 }),
  safe('Advise your client to accept', 'A sensible result. Not glamorous, but your client sleeps at night.', { perf: 3 }),
  ch('Go to trial', 'skill', 65, 'A full verdict in your client’s favour — triple the offer.', { perf: 12, n: 'wins', fame: 1, cash: 800 }, 'The jury found against you. Your client got nothing.', { perf: -8, n: 'losses', hap: -6 }),
]);
c('law', 'billing', 'Billable Hours', 'You’re 40 hours short of your billing target. {co} suggests “rounding up” a few timesheets.', [
  safe('Bill honestly', 'You missed your target. The partners noticed. So did your conscience.', { perf: -3, karma: 3 }),
  ch('Pad the hours', 'smarts', 60, 'Target met. Nobody checks. Yet.', { perf: 4, karma: -6 }, 'A client audit caught it. Disciplinary hearing.', { perf: -12, case: 'ethics', sev: 0.6 }),
  ch('Work all weekend', 'fitness', 35, 'You hit the target honestly. You also missed your friend’s birthday.', { perf: 4, st: 8, hap: -3 }, 'You hit the target and then got ill for a week.', { perf: 2, st: 10, hp: -5 }),
]);
c('law', 'jury', 'Closing Argument', 'Everything comes down to your closing speech. The jury looks tired.', [
  ch('Tell them a story', 'confidence', 50, 'You had two jurors in tears. Not guilty.', { perf: 10, n: 'wins', skill: 3 }, 'You rambled. You could see them glazing over.', { perf: -4, n: 'losses' }),
  ch('Stick to the facts', 'smarts', 50, 'Clear, logical, devastating. They were out for under an hour.', { perf: 9, n: 'wins' }, 'Dry and forgettable. The prosecution’s emotion won.', { perf: -3, n: 'losses' }),
]);
c('law', 'pro_bono', 'Pro Bono', 'A family facing eviction can’t afford a lawyer. It would eat a week of your time.', [
  ch('Take the case for free', 'skill', 45, 'You found a defect in the landlord’s notice. The family kept their home.', { karma: 8, hap: 6, perf: 1, st: 5 }, 'You lost. The family was evicted. You did everything you could.', { karma: 4, hap: -6 }),
  safe('Refer them to legal aid', 'The waiting list was six months. You heard they lost the house.', { hap: -2 }),
]);
c('law', 'leak', 'The Journalist', 'A journalist calls asking about your high-profile client. A juicy quote would make your name.', [
  safe('No comment', 'Professional and dull. Your client appreciated your discretion.', { perf: 2, boss: 1 }),
  ch('Give a carefully worded statement', 'smarts', 60, 'Your statement led the evening news. Clients started calling.', { perf: 5, fame: 3 }, 'They twisted your words. The judge warned you about prejudicing the trial.', { perf: -8, case: 'ethics', sev: 0.4 }),
]);
c('law', 'judge', 'The Bench', 'As the judge, you must sentence {name}, a young first offender, for a serious burglary. The guidelines say prison.', [
  ch('Follow the guidelines', 'none', 0, 'Prison. The victims’ family nodded. {name}’s mother sobbed in the gallery.', { perf: 3 }),
  ch('Suspended sentence and rehabilitation', 'smarts', 50, 'Your reasoning was airtight. Two years later he wrote to thank you from his apprenticeship.', { perf: 4, karma: 5 }, 'The prosecution appealed and the newspapers called you soft on crime.', { perf: -6, fame: 1 }),
]);
c('law', 'research', 'Precedent Hunt', 'Your argument needs a precedent. It’s 11 p.m. and the brief is due at 9.', [
  ch('Dig through old case law', 'smarts', 45, 'At 2 a.m. you found it: a 1974 ruling that fits perfectly. The partner was delighted.', { perf: 7, skill: 3, st: 6 }, 'Nothing. You filed a weaker brief at 8:59.', { perf: -3, st: 8 }),
  safe('Ask {co} for help', '{co} knew exactly where to look. You owe them one.', { perf: 4, co: 3 }),
]);
c('law', 'conflict', 'Conflict of Interest', 'A lucrative new client turns out to be suing a company your firm already represents.', [
  safe('Declare the conflict', 'The firm turned the client away. The partners respected your honesty.', { perf: 2, karma: 3 }),
  safe('Keep quiet and take the case', 'The fees were great — until the other client found out.', { perf: 4, cash: 500, case: 'ethics', sev: 0.7 }),
], 1);
c('law', 'partner', 'Making Partner', 'The partners ask you to lead a bet-the-firm case for their biggest client.', [
  ch('Lead from the front', 'skill', 60, 'You won. They’re talking about your name on the door.', { perf: 14, fame: 2, cash: 1500, n: 'wins' }, 'You lost, narrowly. The client moved to another firm.', { perf: -10, boss: -5, n: 'losses' }),
  safe('Ask a senior partner to co-lead', 'A shared win. Safe, sensible, less glory.', { perf: 6, n: 'wins' }),
], 2);

// ============================================================ KITCHEN (chefs, bakers, line cooks)
c('kitchen', 'rush', 'Dinner Rush', 'Eighty covers, two cooks down and a printer spitting out tickets faster than you can read them.', [
  ch('Run the pass yourself', 'discipline', 50, 'You called every ticket like a conductor. Not one dish sent back.', { perf: 8, skill: 3, st: 8 }, 'Tickets got lost. Tables waited ninety minutes. The manager comped half the room.', { perf: -6, st: 12, boss: -3 }),
  ch('Simplify the menu on the fly', 'smarts', 45, 'You cut it to the six dishes you could do perfectly. Smooth service.', { perf: 6 }, 'Customers were annoyed their dishes were “off”. Complaints piled up.', { perf: -3, case: 'complaint', sev: 0.3 }),
]);
c('kitchen', 'burn', 'Hot Pan', 'Rushing, you grab a pan handle that’s been in the oven.', [
  ch('Keep cooking through it', 'fitness', 50, 'You ran your hand under cold water for ten seconds and finished the service. Kitchen legend.', { perf: 3, hp: -4 }, 'The burn blistered badly. You had to go to A&E mid-service.', { hp: -10, perf: -2 }),
  safe('Stop and treat it properly', 'Twenty minutes under cold water. It hurt, but it healed.', { hp: -2, perf: -1 }),
]);
c('kitchen', 'critic', 'The Critic', 'Word from the front: the city’s most feared food critic is at table 9.', [
  ch('Cook her something special', 'skill', 60, 'Off-menu, from the heart. Her review called it “the best plate in {city}.”', { perf: 10, fame: 3, case: 'review', sev: 0.9 }, 'Trying too hard. She called it “fussy and confused.”', { perf: -6, case: 'review', sev: 0.2 }),
  ch('Stick to the menu, perfectly', 'discipline', 45, 'Flawless execution of the classics. A solid four stars.', { perf: 7, case: 'review', sev: 0.7 }, 'A tiny slip — overcooked fish. Three stars and a sharp line about it.', { perf: -3, case: 'review', sev: 0.4 }),
]);
c('kitchen', 'hygiene', 'The Walk-In', 'The walk-in fridge is reading 9°C. It’s been like that since the morning. There’s £2,000 of meat and dairy inside.', [
  safe('Bin anything at risk', 'Expensive, but right. {boss} grumbled about the cost.', { perf: 1, boss: -2, karma: 3 }),
  ch('Use it today — it’s probably fine', 'skill', 75, 'Nobody got sick. You got away with it.', { perf: 2 }, 'Six customers came down with food poisoning. The council is sending an inspector.', { perf: -14, case: 'inspection', sev: 0.8, karma: -5 }),
]);
c('kitchen', 'allergy', 'Allergy Ticket', 'A ticket says “severe nut allergy” — but the dish’s sauce is made with almond butter.', [
  ch('Make a separate nut-free sauce', 'skill', 35, 'You made a new sauce from scratch in eight minutes. The guest never knew how close it was.', { perf: 5, karma: 2 }, 'It took twenty minutes. The table was furious about the wait, but safe.', { perf: -1 }),
  safe('Tell the waiter to warn them', 'The guest ordered something else. Sensible.', { perf: 2 }),
  ch('Scrape off the sauce and send it', 'none', 0, 'The guest went into anaphylactic shock. An ambulance came. Lawyers will follow.', { perf: -20, st: 16, case: 'suit', sev: 0.9, karma: -8 }),
]);
c('kitchen', 'newdish', 'Special of the Day', '{boss} wants a new special on tonight’s menu.', [
  ch('Try something bold', 'skill', 55, 'It sold out by 8 p.m. It’s on the permanent menu now.', { perf: 8, skill: 4, hap: 5 }, 'Three plates came back. One customer asked what it was meant to be.', { perf: -4, hap: -3 }),
  safe('Do a safe classic', 'It sold fine. Nobody mentioned it.', { perf: 2 }),
]);
c('kitchen', 'fight', 'Kitchen Brawl', 'Two cooks start screaming at each other over a missing knife. One picks up a cleaver.', [
  ch('Step between them', 'confidence', 50, 'One word from you and they backed off. Respect.', { perf: 5, co: 4 }, 'You got shoved into the fryer station. A nasty burn.', { hp: -8, st: 10 }),
  safe('Call {boss}', 'The manager sent one home. Service carried on, a cook down.', { perf: 1 }),
]);
c('kitchen', 'inspector', 'Surprise Inspection', 'A health inspector walks in unannounced at the start of lunch service.', [
  ch('Show her round confidently', 'discipline', 45, 'Clean, labelled and logged. Five stars on the door.', { perf: 8, boss: 3 }, 'She found an unlabelled tub and grime behind the oven. A lower rating.', { perf: -6, case: 'inspection', sev: 0.4 }),
]);
c('kitchen', 'waste', 'Leftovers', 'At closing there are trays of perfectly good food going in the bin. A homeless shelter is two streets away.', [
  safe('Take it to the shelter', 'They were overjoyed. You do it every week now.', { karma: 6, hap: 4, st: -2 }),
  safe('Take some home', 'Dinner sorted for three days.', { cash: 30, karma: -1 }),
  safe('Bin it — rules are rules', 'Rules are rules.', {}),
]);
c('kitchen', 'grill', 'The Steak', 'A customer sends back a steak for the third time: “It’s still not medium-rare.” It is.', [
  ch('Go out and talk to him', 'confidence', 50, 'You explained the cut and cooked one at his table side. He left a huge tip and a glowing review.', { perf: 5, cash: 60 }, 'He shouted at you in front of the whole restaurant.', { st: 8, hap: -4, case: 'complaint', sev: 0.3 }),
  safe('Cook another one, well done', 'He ate it happily. Your soul died a little.', { perf: 1 }),
]);
c('kitchen', 'headchef', 'Running the Kitchen', 'As head chef, your food costs are 8% over budget. The owner wants them down by next month.', [
  ch('Renegotiate with suppliers', 'smarts', 50, 'Better prices and better produce. Margins up, quality up.', { perf: 9, boss: 4 }, 'Your main supplier walked away. You had to scramble.', { perf: -5, st: 10 }),
  safe('Shrink the portions', 'Margins up. Reviews mention “stingy portions”.', { perf: 3, case: 'review', sev: 0.35 }),
], 2);
c('kitchen', 'bake', 'Wedding Cake', 'A five-tier wedding cake has to be delivered across town in an hour. It’s 30°C outside.', [
  ch('Drive it yourself, carefully', 'discipline', 50, 'Not a crumb out of place. The bride cried. Five-star review.', { perf: 7, cash: 80 }, 'A speed bump. Tier four slid. You patched it in the car park with a palette knife.', { perf: -3, st: 10 }),
]);

// ============================================================ SHOP (retail, grocers, cashiers, cinema)
c('shop', 'thief', 'Shoplifter', 'You see a teenager slip a bottle of perfume into his jacket.', [
  ch('Stop him at the door', 'confidence', 45, 'He handed it over without a fuss. {boss} was pleased.', { perf: 5, n: 'stops' }, 'He shoved past you and ran. You fell into a display.', { hp: -3, perf: -1 }),
  safe('Tell security', 'Security caught him outside. Procedure followed.', { perf: 3 }),
  safe('Pretend you didn’t see', 'Stock check is going to be short. Again.', { perf: -2, karma: -1 }),
]);
c('shop', 'angry', 'The Angry Customer', '{name} wants a refund on a clearly used blender with no receipt. She’s getting louder.', [
  ch('Stay calm and explain the policy', 'confidence', 45, 'She calmed down and took store credit. The queue behind her applauded quietly.', { perf: 5 }, 'She demanded your manager and wrote a complaint.', { perf: -3, case: 'complaint', sev: 0.3 }),
  safe('Just give her the refund', 'She left happy. Your till will be short at cashing up.', { perf: -1, boss: -2 }),
  ch('Call {boss}', 'none', 0, '{boss} handled it — and asked why you couldn’t.', { perf: -1 }),
]);
c('shop', 'till', 'Cashing Up', 'Your till is £40 short at the end of the day. You have no idea why.', [
  ch('Recount everything', 'discipline', 40, 'A £50 note stuck to the back of the drawer. Balanced.', { perf: 3 }, 'Still short. It goes on your record.', { perf: -4, boss: -2 }),
  safe('Cover it from your own pocket', 'Problem gone. Your wallet is lighter.', { cash: -40 }),
]);
c('shop', 'sale', 'The Big Sale', 'A couple is browsing the most expensive item in the shop but can’t decide.', [
  ch('Make the pitch', 'confidence', 50, 'They bought it — plus the extended warranty. Commission!', { perf: 6, cash: 70, n: 'sales' }, 'You pushed too hard. They left.', { perf: -1 }),
  ch('Know your product inside out', 'smarts', 45, 'Your knowledge won them over. Sold.', { perf: 6, cash: 70, n: 'sales', skill: 2 }, 'They asked a question you couldn’t answer.', { perf: -1 }),
  safe('Leave them to it', 'They said they’d think about it.', {}),
]);
c('shop', 'blackfriday', 'Black Friday', 'The doors open in two minutes. Three hundred people are pressed against the glass.', [
  ch('Manage the queue', 'confidence', 50, 'Orderly, safe and a record day of sales.', { perf: 8, st: 8, n: 'sales' }, 'A stampede. Someone got hurt. Chaos.', { perf: -6, st: 14, hp: -4 }),
  ch('Work the tills flat out', 'fitness', 45, 'Twelve hours on your feet. You sold a mountain.', { perf: 6, st: 10, hp: -2 }, 'You were dead on your feet by noon and kept making mistakes.', { perf: -2, st: 12 }),
]);
c('shop', 'stock', 'Stock Room', '{boss} wants the whole delivery unpacked and on the shelves before opening.', [
  ch('Graft hard', 'fitness', 40, 'Done with ten minutes to spare.', { perf: 5, boss: 3 }, 'You pulled your back lifting a box.', { injury: 'backpain', hp: -6 }),
  safe('Do what you can', 'Half done. {boss} wasn’t thrilled.', { perf: -1, boss: -1 }),
]);
c('shop', 'mystery', 'Mystery Shopper', 'A customer is asking unusually specific questions and keeps glancing at a notebook.', [
  ch('Give perfect service', 'discipline', 40, 'It was a mystery shopper — you scored 100%. Employee of the month.', { perf: 8, case: 'commendation', sev: 0.15 }, 'You forgot to offer the loyalty card. 70%.', { perf: -2 }),
]);
c('shop', 'elderly', 'Lost Customer', 'An elderly man, {name}, is confused and can’t remember where he lives.', [
  ch('Look after him', 'smarts', 30, 'You found an address in his wallet and called his daughter. She came and thanked you in tears.', { karma: 6, hap: 4, perf: 1 }, 'It took two hours and the police, but he got home safely.', { karma: 4, perf: -1 }),
  safe('Call the police', 'The police took him home. Good outcome.', { karma: 2 }),
]);
c('shop', 'discount', 'Staff Discount', '{co} keeps giving their mates the staff discount at the till.', [
  safe('Report it', '{co} got a final warning and won’t look at you.', { perf: 2, co: -12, karma: 1 }),
  safe('Have a quiet word', '{co} stopped. Mostly.', { co: -2 }),
  safe('Ignore it', 'An audit caught it a month later. Your name came up too.', { perf: -4 }),
]);
c('shop', 'opening', 'Opening Up', 'You’ve been trusted with the keys. You arrive and the shutter has been forced open.', [
  ch('Check inside carefully', 'confidence', 40, 'They were gone. You called the police and preserved the scene. {boss} was impressed.', { perf: 5, boss: 3 }, 'Someone was still inside. They pushed past you and ran.', { st: 12, hp: -4 }),
  safe('Wait outside for the police', 'Sensible. The police praised you for not going in.', { perf: 3 }),
]);
c('shop', 'manager', 'Rota Trouble', 'As manager, you have to cut 20 staff hours this week. Everyone needs the money.', [
  ch('Spread the cuts fairly', 'smarts', 40, 'Nobody was happy, but nobody felt singled out.', { perf: 4, co: 1 }, 'Your spreadsheet was a mess. Two people were left with no shifts at all.', { perf: -3, co: -6 }),
  safe('Cut the newest staff', 'Quick and simple. Morale dipped.', { perf: 2, co: -3, karma: -2 }),
], 2);
c('shop', 'phone', 'Phone Scam', 'A caller claiming to be head office asks you to buy £500 of gift cards from the till “for an audit”.', [
  ch('Verify it first', 'smarts', 30, 'Head office had never heard of it. You avoided a classic scam.', { perf: 5 }, 'You couldn’t get through to anyone, so you refused. Correctly, as it turned out.', { perf: 2 }),
  safe('Do as they say', 'It was a scam. £500 gone from the till.', { perf: -12, boss: -8, case: 'complaint', sev: 0.5 }),
]);

// ============================================================ OFFICE (business, finance, government, desk jobs)
c('office', 'deadline', 'The Deadline', 'A major report is due at 5 p.m. It’s 1 p.m. and it’s half written.', [
  ch('Focus mode — phone off', 'discipline', 50, 'Finished at 4:52. It was good, too.', { perf: 6, skill: 2 }, 'You missed it by an hour. {boss} was not happy.', { perf: -5, boss: -3, st: 8 }),
  ch('Ask for an extension', 'confidence', 40, '{boss} gave you until tomorrow. You nailed it.', { perf: 3 }, '{boss} said no — and asked why you’d left it so late.', { perf: -3, st: 6 }),
]);
c('office', 'replyall', 'Reply All', 'You just sent a sarcastic comment about {boss} to {co}… except you hit Reply All. To 200 people.', [
  ch('Own it with a graceful apology', 'confidence', 50, 'Your apology was so funny and humble that {boss} laughed it off.', { perf: 1, boss: -1 }, 'The apology made it worse. HR wants a meeting.', { perf: -8, boss: -12, st: 10 }),
  ch('Try to recall the email', 'smarts', 75, 'It recalled before most people opened it. Lucky.', { st: 6 }, 'The recall notice just made everyone open it.', { perf: -6, boss: -10, st: 10 }),
]);
c('office', 'meeting', 'The Pitch Meeting', 'You’re presenting your idea to the directors. {co} has been quietly taking credit for your work.', [
  ch('Present with confidence', 'confidence', 50, 'The directors loved it. Your name is on it now — clearly.', { perf: 8, co: -2, skill: 2 }, 'You froze on slide four. {co} jumped in and “saved” it.', { perf: -4, hap: -4 }),
  ch('Win them with data', 'smarts', 50, 'Every question answered. Approved on the spot.', { perf: 8 }, 'A director found a hole in your numbers.', { perf: -4 }),
]);
c('office', 'expenses', 'Expenses', 'You could claim last weekend’s family dinner as a “client meeting”. Everyone does it.', [
  safe('Don’t', 'Honest. Slightly poorer.', { karma: 2 }),
  ch('Claim it', 'smarts', 65, 'Approved. Nobody checks.', { cash: 150, karma: -4 }, 'Finance flagged it. A formal warning on your file.', { cash: 0, perf: -10, karma: -4, boss: -4 }),
]);
c('office', 'mistake', 'The Spreadsheet', 'You spot an error in last month’s figures — your error. It overstated profit by a lot.', [
  safe('Flag it immediately', 'Painful conversation. {boss} respected the honesty and the fix.', { perf: -2, boss: 2, karma: 4 }),
  ch('Quietly fix it in this month’s numbers', 'smarts', 70, 'It washed through. Nobody noticed.', { karma: -4 }, 'The auditors noticed. Serious questions were asked.', { perf: -14, boss: -8, case: 'complaint', sev: 0.6 }),
]);
c('office', 'newbie', 'The New Starter', 'A nervous new graduate has been put next to you and has no idea what they’re doing.', [
  ch('Take them under your wing', 'smarts', 30, 'A month later they’re flying — and they tell everyone you’re why.', { perf: 3, co: 6, karma: 3 }, 'Training them put you behind on your own work.', { st: 6 }),
  safe('Leave them to sink or swim', 'They sank. {boss} asked why nobody helped.', { perf: -1 }),
]);
c('office', 'politics', 'Office Politics', '{co} is spreading rumours that you’re after {boss}’s job.', [
  ch('Confront {co} privately', 'confidence', 50, 'They backed down, embarrassed. Rumours stopped.', { co: -4, perf: 1 }, 'It turned into a shouting match. Now HR is involved.', { co: -10, perf: -4, st: 8 }),
  ch('Win {boss} over directly', 'smarts', 45, 'You talked to {boss} first. Your loyalty was never in doubt.', { boss: 6, perf: 2 }, '{boss} started treating you with suspicion.', { boss: -6 }),
  safe('Rise above it', 'It blew over eventually.', { st: 4 }),
]);
c('office', 'client', 'Client Call', 'A major client is threatening to leave over a billing mistake that wasn’t your fault.', [
  ch('Turn it around', 'confidence', 55, 'By the end of the call they were signing a bigger contract.', { perf: 9, cash: 300, n: 'sales' }, 'They left. {boss} wants to know what happened.', { perf: -6 }),
  ch('Dig into the numbers', 'smarts', 45, 'You found the mistake and fixed it within the hour. Client saved.', { perf: 6 }, 'You couldn’t untangle it in time.', { perf: -3 }),
]);
c('office', 'overtime', 'Friday at Six', '{boss} drops a “quick task” on your desk at 5:55 on a Friday.', [
  ch('Do it tonight', 'discipline', 30, 'Done by eight. {boss} noticed on Monday.', { perf: 4, boss: 3, st: 4, hap: -2 }, 'Done by eleven. It wasn’t that quick.', { perf: 3, st: 8, hap: -4 }),
  safe('Leave it till Monday', 'Your weekend was yours. {boss}’s face on Monday was not.', { boss: -3, st: -3 }),
]);
c('office', 'leak', 'Confidential', 'You find a confidential document on the printer: layoffs, and {co}’s name is on the list.', [
  safe('Put it in {boss}’s tray', 'Professional. {co} found out the hard way a week later.', { perf: 1 }),
  safe('Warn {co} quietly', '{co} started job-hunting early and left on their own terms. If anyone finds out…', { co: 15, karma: 3, case: 'complaint', sev: 0.3 }),
]);
c('office', 'interview', 'Hiring Panel', 'You’re on an interview panel. Your friend’s child is one of the candidates — and not the best one.', [
  safe('Score fairly', 'The best candidate got the job. Your friend is a bit cool with you now.', { karma: 4, perf: 2 }),
  safe('Give them a boost', 'They got the job. They’re struggling.', { karma: -4, perf: -3 }),
], 1);
c('office', 'budget', 'Budget Cuts', 'You manage a team and must cut 15% of your budget.', [
  ch('Find savings without layoffs', 'smarts', 55, 'You renegotiated contracts and cut waste. Nobody lost their job.', { perf: 10, co: 5 }, 'You couldn’t make the numbers work. Two people had to go.', { perf: -2, co: -6, hap: -5 }),
  safe('Lay off the weakest performers', 'Numbers met. The team is quieter now.', { perf: 4, co: -4, karma: -2 }),
], 2);

// ============================================================ TECH
c('tech', 'outage', 'Production Is Down', 'At 2 a.m. your phone explodes: the site is down and every minute costs thousands.', [
  ch('Debug it live', 'skill', 55, 'A bad config push. Rolled back in 14 minutes. The CTO sent you a thank-you.', { perf: 9, skill: 3, st: 8 }, 'Three hours of panic. Someone else found it.', { perf: -4, st: 12 }),
  safe('Wake up the senior engineer', 'Fixed in an hour. You learned a lot watching.', { perf: 1, skill: 2 }),
]);
c('tech', 'review', 'Code Review', '{co} submitted code with an obvious security hole. They’re senior to you.', [
  ch('Flag it diplomatically', 'confidence', 40, 'They thanked you and fixed it. Respect earned.', { perf: 5, co: 3 }, 'They took it personally.', { co: -6, perf: 2 }),
  safe('Approve it', 'It shipped. Six months later it was exploited.', { perf: -8, karma: -3 }),
]);
c('tech', 'estimate', 'How Long Will It Take?', '{boss} wants a feature by Friday. It’s at least two weeks of work.', [
  ch('Push back with a realistic plan', 'confidence', 45, '{boss} agreed to cut scope. Shipped on time.', { perf: 6 }, '{boss} insisted. You worked nights and still missed it.', { perf: -3, st: 12 }),
  ch('Crunch and make it happen', 'fitness', 55, 'You did it. Barely. With bugs.', { perf: 4, st: 14, hp: -3 }, 'Burnt out and late.', { perf: -4, st: 16, hp: -4 }),
]);
c('tech', 'ai', 'Shortcut', 'You could paste the company’s private code into an online tool to finish faster.', [
  safe('Don’t', 'Slower, but safe.', { perf: 1 }),
  ch('Do it', 'smarts', 70, 'Done in an hour. Nobody knows.', { perf: 3, karma: -2 }, 'Security flagged the data leak. Disciplinary.', { perf: -12, boss: -6 }),
]);
c('tech', 'hack', 'Hackathon', 'There’s a 24-hour company hackathon. The prize is a trip and a lot of visibility.', [
  ch('Build something ambitious', 'skill', 60, 'Your team won. The CEO wants it in the product.', { perf: 10, fame: 1, skill: 4, cash: 500 }, 'It didn’t work in the demo. Fun though.', { st: 6, skill: 2 }),
  safe('Skip it', 'A quiet weekend.', { st: -4 }),
]);
c('tech', 'user', 'The Angry User', 'A user emails your personal address, furious that the update deleted their files.', [
  ch('Help them recover the files', 'skill', 45, 'You found the backup. They wrote a glowing review.', { perf: 4, karma: 3 }, 'The files were gone for good.', { perf: -1, hap: -3 }),
  safe('Forward it to support', 'Support handled it. Eventually.', {}),
]);

// ============================================================ TRADES
c('trades', 'quote', 'The Quote', 'A homeowner wants a quote for a job that’s bigger than it looks.', [
  ch('Quote honestly, with contingency', 'smarts', 40, 'They accepted. When the hidden damage turned up, you were covered.', { perf: 5, cash: 200 }, 'You under-quoted. You lost money on the job.', { cash: -150, st: 6 }),
  safe('Quote low to win it', 'You won the job and lost your shirt on it.', { cash: -250, st: 8 }),
]);
c('trades', 'ladder', 'High Work', 'The job is two storeys up. The scaffolding hasn’t arrived; there’s only an old ladder.', [
  safe('Wait for the scaffolding', 'Lost half a day. Kept both legs.', { perf: -1 }),
  ch('Use the ladder', 'fitness', 55, 'Done by lunch.', { perf: 4 }, 'The ladder slipped. You fell.', { injury: 'brokenleg', hp: -20, perf: -4, st: 10 }),
]);
c('trades', 'customer', 'Cash in Hand', 'The customer offers you 20% extra if you’ll take cash and skip the invoice.', [
  safe('Invoice it properly', 'Legit. The tax office will never bother you.', { karma: 2 }),
  ch('Take the cash', 'smarts', 60, 'Extra in your pocket.', { cash: 250, karma: -3 }, 'Tax inspection. Fine plus back tax.', { cash: -600, karma: -3, st: 10 }),
]);
c('trades', 'fault', 'Hidden Fault', 'Halfway through, you find dangerous old wiring that isn’t part of the job.', [
  safe('Tell the customer and make it safe', 'They were grateful. Paid extra, too.', { perf: 4, cash: 150, karma: 3 }),
  safe('Not my job — carry on', 'Six months later there was a fire. Your name was on the paperwork.', { karma: -5, case: 'suit', sev: 0.5 }),
]);
c('trades', 'apprentice', 'The Apprentice', 'Your apprentice, {co}, keeps cutting corners when you’re not looking.', [
  ch('Teach them properly', 'discipline', 40, 'Two months of patience. They’re turning into a proper tradesperson.', { perf: 3, co: 6 }, 'They didn’t listen. You redid half their work.', { st: 6 }),
  safe('Let them go', 'Quicker on your own.', { co: -10 }),
]);
c('trades', 'tough', 'The Tough Job', 'A job that should take a day turns into a nightmare of seized bolts and rotten timber.', [
  ch('Graft through it', 'fitness', 50, 'Twelve hours later, it’s done and it’s good.', { perf: 5, skill: 3, st: 6 }, 'You put your back out.', { injury: 'backpain', hp: -6 }),
  ch('Think it through', 'skill', 45, 'A clever workaround saved hours.', { perf: 6, skill: 3 }, 'Your workaround didn’t work.', { perf: -2, st: 6 }),
]);

// ============================================================ TRANSPORT
c('transport', 'weather', 'Bad Weather', 'Heavy fog rolls in halfway through your route.', [
  ch('Carry on carefully', 'discipline', 45, 'Slow and steady. Everyone arrived safe.', { perf: 4 }, 'A near miss shook you badly.', { st: 12 }),
  safe('Stop and wait it out', 'An hour late, but safe. Dispatch grumbled.', { perf: -1 }),
]);
c('transport', 'passenger', 'The Passenger', 'A drunk passenger is harassing a young woman.', [
  ch('Intervene', 'confidence', 50, 'He backed down and got off at the next stop. She thanked you.', { karma: 5, perf: 3 }, 'He turned on you.', { hp: -6, st: 10 }),
  safe('Call the police', 'They met you at the next stop.', { perf: 2, karma: 2 }),
]);
c('transport', 'tired', 'Long Haul', 'You’re hours over your safe driving time and you can feel your eyes closing.', [
  safe('Stop and rest', 'Late delivery. You’re alive.', { perf: -2, st: -2 }),
  ch('Push on', 'fitness', 65, 'You made it. Barely.', { perf: 3 }, 'You drifted off for a second and clipped a barrier.', { perf: -12, hp: -10, case: 'suit', sev: 0.4 }),
]);
c('transport', 'shortcut', 'The Shortcut', 'Traffic is gridlocked. A back road would save forty minutes but it’s not on your approved route.', [
  ch('Take it', 'smarts', 50, 'Clear road. Back on schedule.', { perf: 4 }, 'Low bridge. You had to reverse half a mile.', { perf: -4, st: 10 }),
  safe('Sit in traffic', 'Late, by the book.', { perf: -1 }),
]);
c('transport', 'lost', 'Lost Property', 'You find a wallet with £300 in it left behind.', [
  safe('Hand it in', 'The owner left you a reward.', { karma: 4, cash: 50 }),
  safe('Keep the cash', 'Nobody will know.', { cash: 300, karma: -8 }),
]);
c('transport', 'emergency', 'Medical Emergency', 'A passenger collapses mid-journey.', [
  ch('Give first aid', 'smarts', 45, 'You kept him stable until the paramedics arrived.', { perf: 5, n: 'saved', karma: 4 }, 'You froze. A nurse on board took over.', { st: 8 }),
  safe('Divert to the nearest hospital', 'He got help fast. The other passengers were understanding.', { perf: 4 }),
]);

// ============================================================ CREATIVE
c('creative', 'brief', 'The Brief', 'A client wants something “edgy but safe, bold but subtle”.', [
  ch('Pitch something brave', 'skill', 55, 'They loved it. It’s going to be everywhere.', { perf: 8, fame: 1, skill: 3 }, 'They hated it. Back to the drawing board.', { perf: -4, hap: -3 }),
  safe('Give them exactly what they asked for', 'Approved. Forgettable.', { perf: 2 }),
]);
c('creative', 'block', 'Creative Block', 'The deadline is tomorrow and you have nothing.', [
  ch('Pull an all-nighter', 'discipline', 45, 'Inspiration struck at 3 a.m. Some of your best work.', { perf: 6, st: 8 }, 'Nothing came. You handed in something you hate.', { perf: -4, hap: -5 }),
  safe('Go for a long walk', 'Somewhere on the walk, the idea arrived.', { perf: 4, st: -3 }),
]);
c('creative', 'credit', 'Stolen Credit', '{co} presented your idea as theirs.', [
  ch('Call it out', 'confidence', 50, 'You had the drafts with timestamps. Credit restored.', { perf: 5, co: -8 }, 'It looked petty. Nobody believed you.', { co: -8, hap: -5 }),
  safe('Let it go', 'It still stings.', { hap: -4 }),
]);
c('creative', 'feedback', 'Notes', 'The client sends 47 pages of contradictory feedback.', [
  ch('Find what they really want', 'smarts', 45, 'You saw the one thing behind all the notes. They signed off.', { perf: 6 }, 'Round six of revisions.', { st: 10, perf: -2 }),
]);
c('creative', 'showcase', 'Showcase', 'You’re invited to show your work at an industry event.', [
  ch('Network hard', 'confidence', 50, 'Three new clients and an agent’s card.', { perf: 5, fame: 2, cash: 300 }, 'You spent the night in a corner.', { hap: -3 }),
  safe('Just show the work', 'Someone important stopped and looked for a long time.', { fame: 1 }),
]);
c('creative', 'free', 'Work for Exposure', 'A big brand offers you “exposure” instead of payment.', [
  safe('Decline', 'Your bills don’t take exposure.', {}),
  ch('Do it', 'skill', 60, 'It actually went viral. Paid work followed.', { fame: 3, perf: 3 }, 'Nobody saw it. You worked for free.', { hap: -4, st: 4 }),
]);

// ============================================================ SCIENCE / ENGINEERING
c('science', 'experiment', 'The Experiment', 'Your results contradict the theory your boss has built a career on.', [
  ch('Repeat it carefully', 'discipline', 45, 'Same result. Your paper caused a stir.', { perf: 8, fame: 1, skill: 3 }, 'A contaminated sample. Your boss was relieved.', { perf: -2 }),
  safe('Bury the result', 'Someone else published the same finding a year later.', { karma: -3, perf: -2 }),
]);
c('science', 'safety', 'Safety Margin', 'The design is behind schedule. You could reduce the safety margin to save weeks.', [
  safe('Keep the margin', 'Late, but safe.', { perf: -1, karma: 2 }),
  ch('Cut it', 'skill', 75, 'It held up. You shipped on time.', { perf: 4 }, 'It failed in testing. Questions are being asked.', { perf: -12, case: 'suit', sev: 0.5 }),
]);
c('science', 'grant', 'Grant Application', 'Funding for your project runs out next year.', [
  ch('Write a brilliant application', 'smarts', 55, 'Funded for three more years.', { perf: 9, hap: 5 }, 'Rejected. Back to the drawing board.', { perf: -3, hap: -5, st: 6 }),
]);
c('science', 'spill', 'Lab Accident', 'A colleague knocks over a beaker of something toxic.', [
  ch('Follow the emergency procedure', 'discipline', 35, 'Contained in minutes. Nobody hurt.', { perf: 4 }, 'You inhaled some fumes before you got out.', { hp: -8 }),
]);
c('science', 'conference', 'Conference Talk', 'You’re presenting at an international conference. A famous professor asks a hostile question.', [
  ch('Answer with confidence', 'confidence', 50, 'You held your ground. He bought you a drink afterwards.', { perf: 6, fame: 1 }, 'You stumbled. Your answer didn’t hold up.', { perf: -3, hap: -4 }),
  ch('Answer with data', 'smarts', 50, 'Your backup slides covered it.', { perf: 6 }, 'You didn’t have the data with you.', { perf: -3 }),
]);
c('science', 'site', 'Site Visit', 'On a site visit you notice the contractor isn’t following your design.', [
  ch('Stop the work', 'confidence', 45, 'They fixed it. It would have failed.', { perf: 6, karma: 3 }, 'The contractor complained about the delay to your boss.', { perf: -2, boss: -3 }),
  safe('Note it for later', 'It got built wrong. Expensive fix.', { perf: -4 }),
]);

// ============================================================ TEACHING
c('teach', 'class', 'Rowdy Class', 'Year 9 last period on a Friday. Nobody is listening.', [
  ch('Win them over', 'confidence', 50, 'A story about your own school days had them hooked. They actually learned something.', { perf: 6, skill: 3 }, 'Chaos. The head walked past and looked in.', { perf: -4, st: 10 }),
  ch('Lay down the law', 'discipline', 45, 'Silence. Work got done.', { perf: 4 }, 'They pushed back harder.', { st: 10 }),
]);
c('teach', 'pupil', 'The Struggling Pupil', 'A quiet pupil, {name}, has stopped handing in homework and looks exhausted.', [
  ch('Talk to them privately', 'smarts', 40, 'Things were hard at home. You got them support. Their grades recovered.', { karma: 6, perf: 3, hap: 4 }, 'They shut down. You referred them on.', { st: 4 }),
  safe('Give a detention', 'They stopped coming to school.', { karma: -4, hap: -3 }),
]);
c('teach', 'parent', 'Parents’ Evening', 'A parent is furious about their child’s grade and threatens to complain.', [
  ch('Show the evidence calmly', 'confidence', 45, 'They calmed down and agreed a plan.', { perf: 4 }, 'They complained to the governors.', { perf: -3, case: 'complaint', sev: 0.3 }),
]);
c('teach', 'marking', 'Marking Mountain', 'Ninety essays to mark by Monday.', [
  ch('Mark properly all weekend', 'discipline', 40, 'Detailed feedback. Results improved.', { perf: 5, st: 8, hap: -3 }, 'Sunday night, still forty to go.', { st: 12 }),
  safe('Skim them', 'Done in an evening. The pupils noticed.', { perf: -2 }),
]);
c('teach', 'inspection', 'Inspection', 'The inspectors are coming to watch your lesson.', [
  ch('Plan an outstanding lesson', 'skill', 50, 'Rated outstanding.', { perf: 9, case: 'commendation', sev: 0.15 }, 'Technology failed. “Requires improvement.”', { perf: -5, st: 10 }),
]);
c('teach', 'trip', 'School Trip', 'You’re leading a school trip. Two pupils have gone missing at the museum.', [
  ch('Organise a calm search', 'smarts', 40, 'Found them in the gift shop in ten minutes.', { perf: 3 }, 'Forty minutes of terror. Found, eventually.', { st: 14 }),
]);

// ============================================================ MILITARY
c('military', 'drill', 'Exercise', 'A gruelling 30 km exercise in full kit.', [
  ch('Push to the front', 'fitness', 55, 'First across the line. Your sergeant noticed.', { perf: 7, skill: 2 }, 'You collapsed with heat exhaustion.', { hp: -8, perf: -2 }),
  ch('Help a struggling comrade', 'fitness', 45, 'You carried his pack the last 5 km. The unit won’t forget it.', { perf: 4, co: 8, karma: 3 }, 'You both finished last.', { perf: -2, co: 4 }),
]);
c('military', 'order', 'The Order', 'Your officer gives an order you think is unsafe for your section.', [
  ch('Raise it through the chain of command', 'confidence', 50, 'The order was changed. Your section is grateful.', { perf: 4, co: 6 }, 'Overruled — and marked as insubordinate.', { perf: -6, boss: -6 }),
  safe('Follow the order', 'It went wrong. Someone got hurt.', { hap: -6, st: 10 }),
]);
c('military', 'deploy', 'On Patrol', 'On patrol overseas, you spot a wire across the road ahead.', [
  ch('Stop the patrol and report it', 'smarts', 40, 'An improvised device. You saved lives.', { perf: 10, n: 'saved', case: 'commendation', sev: 0.4 }, 'A false alarm. Better safe than sorry.', { perf: 1 }),
]);
c('military', 'mates', 'Barracks', 'Some of your unit are bullying a new recruit.', [
  safe('Stand up for the recruit', 'It stopped. You lost some friends and gained one.', { karma: 6, co: -4 }),
  safe('Stay out of it', 'The recruit left the army.', { karma: -4, hap: -3 }),
]);
c('military', 'promotion', 'Leadership Course', 'You’re put forward for a leadership course.', [
  ch('Give it everything', 'discipline', 50, 'Top of the course.', { perf: 9, skill: 3 }, 'You passed, just.', { perf: 2 }),
]);
c('military', 'injury', 'Training Accident', 'A live-fire exercise goes wrong.', [
  ch('Keep your head', 'discipline', 45, 'You got everyone down and out of danger.', { perf: 6, case: 'commendation', sev: 0.3 }, 'Shrapnel in the leg.', { hp: -15, injury: 'brokenleg' }),
]);

// ============================================================ CARE & COMMUNITY
c('care', 'client', 'A Hard Visit', '{name}, a client you support, refuses to let you in today.', [
  ch('Talk through the door patiently', 'confidence', 40, 'Eventually she let you in. She’d had a bad fall and was scared to admit it.', { perf: 6, karma: 4, n: 'saved' }, 'She wouldn’t open up. You raised a concern.', { st: 6 }),
]);
c('care', 'burnout', 'Caseload', 'Your caseload is double what it should be.', [
  ch('Prioritise ruthlessly', 'smarts', 45, 'Everyone safe, nobody missed.', { perf: 5 }, 'Something slipped through the cracks.', { perf: -4, st: 10 }),
  safe('Tell your manager it’s unsafe', 'They found you some help. For now.', { st: -4, boss: -1 }),
]);
c('care', 'gift', 'A Gift', 'A grateful elderly client tries to give you £200 “for being so kind”.', [
  safe('Politely refuse', 'Rules are there for a reason. She was touched you cared.', { karma: 3 }),
  safe('Accept it', 'Her son found out and complained.', { cash: 200, karma: -3, case: 'complaint', sev: 0.4 }),
]);
c('care', 'crisis', 'Crisis Call', 'Someone you support calls in a terrible state late at night.', [
  ch('Stay on the line', 'confidence', 45, 'You talked for two hours and got them through the night.', { karma: 8, perf: 4, st: 8, n: 'saved' }, 'You did what you could and called emergency services.', { st: 12 }),
]);
c('care', 'fund', 'Fundraiser', 'You’re running a fundraiser. Turnout is poor.', [
  ch('Rally people on social media', 'looks', 45, 'It took off. Record total.', { perf: 6, fame: 1 }, 'A handful of likes.', { hap: -3 }),
  ch('Knock on doors', 'fitness', 40, 'Slow, but it worked.', { perf: 4 }, 'Sore feet, little money.', { st: 4 }),
]);
c('care', 'session', 'The Session', 'A client says something that suggests someone else may be in danger.', [
  safe('Follow safeguarding procedure', 'You did the right thing. It mattered.', { perf: 4, karma: 4 }),
  safe('Keep their confidence', 'You lie awake wondering.', { st: 10, case: 'complaint', sev: 0.3 }),
]);

// ============================================================ OUTDOORS (farming, rangers, zoos, landscaping)
c('outdoors', 'storm', 'Storm Coming', 'A storm is forecast tonight and the work isn’t finished.', [
  ch('Race to finish', 'fitness', 50, 'Done just as the rain hit.', { perf: 6 }, 'Soaked and freezing, and you twisted an ankle in the mud.', { injury: 'sprain', hp: -4 }),
  safe('Secure everything and go home', 'Safe. Tomorrow will be a long day.', { perf: 1 }),
]);
c('outdoors', 'animal', 'Animal in Trouble', 'An animal is injured and frightened.', [
  ch('Handle it yourself', 'skill', 50, 'Calm hands. It’s going to be fine.', { perf: 5, karma: 3 }, 'It bit you. Hard.', { hp: -6 }),
  safe('Call the vet', 'The vet took over.', { perf: 2 }),
]);
c('outdoors', 'visitor', 'Visitors', 'A group of visitors ignore the signs and go off the path near a cliff edge.', [
  ch('Call them back firmly', 'confidence', 40, 'They came back, embarrassed.', { perf: 4 }, 'They ignored you. One slipped and broke a wrist.', { st: 10 }),
]);
c('outdoors', 'heat', 'Heatwave', 'It’s 35°C and the work is heavy.', [
  ch('Keep going', 'fitness', 55, 'You got it done, with litres of water.', { perf: 5, hp: -2 }, 'Heatstroke.', { hp: -10, perf: -2 }),
  safe('Work early and late, rest at midday', 'Smart. Done by evening.', { perf: 3 }),
]);
c('outdoors', 'machine', 'Machinery', 'The machine jams. Unjamming it properly means stopping for an hour.', [
  safe('Shut it down and do it properly', 'An hour lost. All fingers intact.', { perf: -1 }),
  ch('Clear it while it’s running', 'skill', 70, 'Quick fix.', { perf: 3 }, 'It caught your hand.', { injury: 'brokenarm', hp: -18 }),
]);
c('outdoors', 'harvest', 'Big Day', 'Everything depends on getting the job done before the weather turns.', [
  ch('Work dawn to dusk', 'fitness', 45, 'Done. Exhausted and proud.', { perf: 7, st: 6 }, 'Your body gave out halfway.', { hp: -6, perf: -2 }),
]);

// ============================================================ EMERGENCY (firefighters, dispatchers, lifeguards)
c('fire', 'blaze', 'House Fire', 'A house is on fire and a neighbour says a child is still inside.', [
  ch('Go in', 'fitness', 55, 'You found her under a bed and carried her out. The street cheered.', { perf: 10, n: 'saved', case: 'commendation', sev: 0.5, hp: -4 }, 'The ceiling came down. Your crew pulled you out. The child was rescued by another team.', { hp: -18, injury: 'concussion', st: 14 }),
  ch('Coordinate the crew', 'smarts', 45, 'Your plan got two teams in from both sides. Found and saved.', { perf: 8, n: 'saved' }, 'Too slow. The child was badly hurt.', { st: 12, hap: -8 }),
]);
c('fire', 'call', '999 Call', 'A caller is panicking and can’t say where they are.', [
  ch('Keep them calm and find clues', 'smarts', 45, 'A church bell in the background. You found them.', { perf: 8, n: 'saved' }, 'The line went dead.', { st: 14, hap: -6 }),
]);
c('fire', 'water', 'Rip Current', 'A swimmer is being dragged out by a rip current.', [
  ch('Swim out', 'fitness', 55, 'You got him back to shore.', { perf: 8, n: 'saved' }, 'You both nearly drowned before the boat arrived.', { hp: -10, st: 14 }),
  safe('Throw a float and call the boat', 'The boat reached him. Safe.', { perf: 4 }),
]);
c('fire', 'false', 'False Alarm', 'The third false alarm at the same building this week.', [
  safe('Treat it like it’s real', 'This time it was real — a small fire caught early.', { perf: 5 }),
  safe('Send one crew', 'It was nothing. Again.', {}),
]);
c('fire', 'crash', 'Motorway Crash', 'A car is upside down with the driver trapped and fuel leaking.', [
  ch('Cut them out fast', 'skill', 50, 'Out in eleven minutes. They’ll live.', { perf: 9, n: 'saved' }, 'It took too long. They died in hospital.', { hap: -10, st: 12, n: 'lost' }),
]);
c('fire', 'chemical', 'Chemical Leak', 'A warehouse is leaking something you can’t identify.', [
  ch('Evacuate and contain', 'discipline', 45, 'Everyone out, leak contained.', { perf: 7 }, 'You breathed some in.', { hp: -10 }),
]);

// ============================================================ SERVICE (waiters, bartenders, baristas, hotels, hair)
c('service', 'tip', 'The Big Table', 'A table of twelve, celebrating. Get this right and the tip could be huge.', [
  ch('Charm them', 'looks', 45, 'They loved you. A 25% tip.', { perf: 4, cash: 120 }, 'You got the order wrong twice.', { perf: -2, cash: 10 }),
  ch('Flawless service', 'discipline', 45, 'Not a single thing out of place.', { perf: 5, cash: 90 }, 'A dropped plate. Ouch.', { perf: -2, cash: 20 }),
]);
c('service', 'drunk', 'Last Orders', 'A customer is very drunk and demanding another drink.', [
  ch('Refuse politely', 'confidence', 45, 'He grumbled and left. Your manager nodded approvingly.', { perf: 4 }, 'He kicked off. Security had to remove him.', { st: 8 }),
  safe('Serve him', 'He started a fight. The bar could lose its licence.', { perf: -8, case: 'complaint', sev: 0.5 }),
]);
c('service', 'rude', 'Rude Customer', 'A customer clicks their fingers at you and calls you “oi”.', [
  ch('Kill them with kindness', 'confidence', 40, 'They softened. Even said sorry.', { perf: 3 }, 'They complained anyway.', { case: 'complaint', sev: 0.2, st: 4 }),
  safe('Give it back', 'It felt amazing. Your manager did not agree.', { perf: -6, hap: 3 }),
]);
c('service', 'rush', 'Morning Rush', 'The queue is out the door and the machine is playing up.', [
  ch('Keep it moving', 'discipline', 45, 'Fastest morning on record.', { perf: 5, cash: 30 }, 'Orders mixed up. Complaints.', { perf: -3, st: 8 }),
]);
c('service', 'review', 'Online Review', 'A guest threatens a one-star review unless you upgrade their room for free.', [
  ch('Find a reasonable gesture', 'smarts', 40, 'A free breakfast. Five stars.', { perf: 4 }, 'One star, and a long rant.', { perf: -3 }),
  safe('Upgrade them', 'Five stars. Your manager wanted to know why there was a free suite.', { perf: -2 }),
]);
c('service', 'regular', 'The Regular', 'A lonely regular, {name}, wants to chat during your busiest hour.', [
  safe('Make time for a minute', 'It made her week. She told everyone about you.', { karma: 4, perf: 1 }),
  safe('Politely excuse yourself', 'She understood.', {}),
]);
c('service', 'disaster', 'Disaster Cut', 'A client’s hair colour has come out bright orange instead of honey blonde.', [
  ch('Fix it on the spot', 'skill', 55, 'Two hours of careful work. She left delighted.', { perf: 5 }, 'Worse. She left in tears.', { perf: -6, case: 'complaint', sev: 0.4 }),
  safe('Offer a full refund', 'She took it and never came back.', { perf: -2 }),
]);

// ============================================================ FIGHT SPORTS (boxing, MMA): three rounds
c('combat', 'r1', 'Round 1', '{name} comes out fast, throwing heavy hooks.', [
  ch('Box from range with the jab', 'skill', 50, 'You kept him at the end of your jab and won the round clearly.', { pts: 2 }, 'He walked through your jab and landed a big right.', { pts: -2, hp: -3 }),
  ch('Weather the storm on the ropes', 'fitness', 45, 'He punched himself out. You took the round on counters.', { pts: 1 }, 'Too many shots got through.', { pts: -2, hp: -5 }),
  ch('Meet fire with fire', 'fitness', 60, 'You rocked him with a hook. He’s wobbling!', { pts: 3 }, 'You walked onto one. You’re down — up at eight.', { pts: -3, hp: -8, injury: 'concussion' }),
]);
c('combat', 'r2', 'Round 2', 'You’re cut above the eye. Your corner says the doctor is watching it.', [
  ch('Protect the cut and outwork him', 'discipline', 50, 'Busy, clever, and the cut held.', { pts: 2 }, 'He targeted the cut. Blood everywhere.', { pts: -2, hp: -4 }),
  ch('Go for the body', 'skill', 55, 'Body shots took his legs. He’s slowing badly.', { pts: 2 }, 'He countered over the top.', { pts: -2, hp: -4 }),
  ch('Go for broke', 'fitness', 70, 'A perfect combination. He’s down and he’s not getting up!', { ko: 'win' }, 'You left yourself open. The lights went out.', { ko: 'loss', hp: -15, injury: 'concussion' }),
]);
c('combat', 'r3', 'Final Round', 'Last round. It’s close on the scorecards. Both of you are exhausted.', [
  ch('Empty the tank', 'fitness', 55, 'You won the last round big. The crowd is on its feet.', { pts: 3 }, 'Nothing left in your legs.', { pts: -2, hp: -4 }),
  ch('Stick and move', 'skill', 50, 'Clean, smart boxing to close the show.', { pts: 2 }, 'He cut off the ring and finished stronger.', { pts: -2 }),
  ch('Hunt the knockout', 'fitness', 70, 'With ten seconds left — a crunching uppercut. KO!', { ko: 'win' }, 'You got caught coming in.', { ko: 'loss', hp: -14, injury: 'concussion' }),
]);
c('combat', 'clinch', 'In the Clinch', '{name} ties you up and leans his weight on you.', [
  ch('Dirty boxing on the inside', 'fitness', 50, 'Short shots on the inside. The judges noticed.', { pts: 2 }, 'He was stronger in there.', { pts: -1 }),
  ch('Spin out and land a combination', 'skill', 55, 'Beautiful footwork — and a three-punch combo.', { pts: 2 }, 'He anticipated it.', { pts: -1 }),
]);

// ============================================================ TEAM SPORTS: three key moments
c('football', 'penalty', 'Penalty!', 'You’re fouled in the box. You step up to take the penalty against {name}.', [
  ch('Power, top corner', 'skill', 55, 'Unstoppable. GOAL!', { pts: 3 }, 'Over the bar.', { pts: -2 }),
  ch('Place it low and calm', 'discipline', 45, 'Keeper went the wrong way. GOAL!', { pts: 3 }, 'Saved.', { pts: -2 }),
  ch('Chip it down the middle', 'confidence', 65, 'The cheekiest penalty of the season. GOAL!', { pts: 3, fame: 1 }, 'The keeper stood still and caught it. Humiliating.', { pts: -3, hap: -4 }),
]);
c('football', 'counter', 'Counter-Attack', 'You break with the ball at your feet and a teammate running alongside.', [
  ch('Square it for a tap-in', 'smarts', 40, 'Perfect pass. Assist!', { pts: 2, co: 3 }, 'Intercepted.', { pts: -1 }),
  ch('Shoot from distance', 'skill', 60, 'An absolute screamer. Goal of the season contender!', { pts: 3, fame: 1 }, 'Row Z.', { pts: -1 }),
  ch('Take on the defender', 'fitness', 50, 'Skinned him and scored.', { pts: 3 }, 'Tackled cleanly.', { pts: -1 }),
]);
c('football', 'defend', 'Last Line', 'Their striker is clean through. You’re the last defender.', [
  ch('Slide tackle', 'skill', 55, 'Perfectly timed. Ball won.', { pts: 2 }, 'You took the man. Red card and a penalty.', { pts: -3, hap: -5 }),
  ch('Track back and block', 'fitness', 50, 'A heroic block on the line.', { pts: 2 }, 'He scored.', { pts: -2 }),
]);
c('football', 'injury', 'Heavy Challenge', 'An opponent goes in high on your knee.', [
  ch('Ride the tackle', 'fitness', 45, 'You hurdled it and carried on.', { pts: 1 }, 'You went down hard.', { pts: -1, injury: 'sprain', hp: -6 }),
]);
c('basketball', 'clutch', 'Clutch Shot', 'Two seconds left, down by two. The ball comes to you.', [
  ch('Pull up for three', 'skill', 60, 'Nothing but net. Buzzer-beater!', { pts: 4, fame: 2 }, 'Off the rim.', { pts: -2 }),
  ch('Drive and draw the foul', 'fitness', 50, 'Fouled. Both free throws in. Overtime — and you won it.', { pts: 3 }, 'Charge called.', { pts: -2 }),
]);
c('basketball', 'defence', 'Lockdown', 'You’re guarding their best scorer.', [
  ch('Stay in front of him', 'fitness', 50, 'He went 2 for 15. Shutdown.', { pts: 2 }, 'He cooked you.', { pts: -2 }),
  ch('Read the passing lanes', 'smarts', 50, 'Three steals.', { pts: 2 }, 'You gambled and he scored.', { pts: -1 }),
]);
c('basketball', 'rebound', 'On the Glass', 'A missed shot is coming off the rim.', [
  ch('Box out and rebound', 'fitness', 45, 'Fourteen rebounds tonight.', { pts: 2 }, 'Outmuscled.', { pts: -1 }),
]);
c('cricket', 'bat', 'At the Crease', 'Fast bowler, short ball, aimed at your body.', [
  ch('Hook it', 'skill', 60, 'Six!', { pts: 3 }, 'Top edge, caught.', { pts: -3 }),
  ch('Duck and wait for your ball', 'discipline', 45, 'Patience paid. A gritty fifty.', { pts: 2 }, 'Hit on the helmet.', { pts: -1, injury: 'concussion', hp: -6 }),
]);
c('cricket', 'bowl', 'Your Over', 'Their best batter is set and scoring freely.', [
  ch('Bowl a yorker', 'skill', 55, 'Stumps everywhere!', { pts: 3 }, 'Full toss, smashed for four.', { pts: -2 }),
  ch('Bowl tight and build pressure', 'discipline', 45, 'Three dot balls, then he slogged and was caught.', { pts: 2 }, 'He picked you off.', { pts: -1 }),
]);
c('cricket', 'field', 'In the Field', 'A skied catch heads your way.', [
  ch('Call it and take it', 'fitness', 45, 'Safe hands. Out!', { pts: 2 }, 'Dropped.', { pts: -2 }),
]);

// ============================================================ INDIVIDUAL SPORTS
c('tennis', 'break', 'Break Point', 'Break point down in the deciding set.', [
  ch('Big first serve', 'skill', 55, 'Ace!', { pts: 3 }, 'Double fault.', { pts: -3 }),
  ch('Serve and volley', 'fitness', 55, 'A stretched volley winner.', { pts: 2 }, 'Passed.', { pts: -2 }),
]);
c('tennis', 'rally', 'The Rally', 'A 30-shot rally. Your legs are burning.', [
  ch('Grind it out', 'fitness', 50, 'He blinked first.', { pts: 2 }, 'You netted it.', { pts: -2 }),
  ch('Go for a drop shot', 'skill', 60, 'Perfect touch. Winner.', { pts: 3 }, 'Into the net.', { pts: -2 }),
]);
c('tennis', 'nerves', 'Serving for It', 'You’re serving for the match. The crowd goes quiet.', [
  ch('Breathe and trust it', 'confidence', 50, 'Held to love. Game, set and match.', { pts: 3 }, 'Nerves. Broken.', { pts: -3 }),
]);
c('race', 'start', 'The Start', 'On your marks…', [
  ch('Explosive start', 'fitness', 55, 'Best start of your life.', { pts: 2 }, 'False start warning. You held back.', { pts: -2 }),
  ch('Steady start, strong finish', 'discipline', 45, 'You paced it perfectly.', { pts: 2 }, 'You left too much to do.', { pts: -1 }),
]);
c('race', 'mid', 'Halfway', 'You’re boxed in with the leaders pulling away.', [
  ch('Make a move now', 'fitness', 55, 'You surged clear.', { pts: 2 }, 'You blew up.', { pts: -2 }),
  ch('Wait for a gap', 'smarts', 50, 'The gap came. You took it.', { pts: 2 }, 'It never came.', { pts: -2 }),
]);
c('race', 'finish', 'The Finish', 'The line is in sight and it’s neck and neck.', [
  ch('Everything you’ve got', 'fitness', 55, 'You won it by a hair. Photo finish!', { pts: 3 }, 'Pipped on the line.', { pts: -2 }),
]);
c('golf', 'drive', 'The 18th Tee', 'One shot behind. A dogleg with water down the left.', [
  ch('Cut the corner', 'skill', 60, 'Over the water, perfect position.', { pts: 3 }, 'Splash.', { pts: -3 }),
  ch('Play it safe', 'discipline', 40, 'Fairway. Solid.', { pts: 1 }, 'Into the rough.', { pts: -1 }),
]);
c('golf', 'putt', 'The Putt', 'A twelve-footer to win.', [
  ch('Trust your read', 'confidence', 55, 'In the hole. You win!', { pts: 3 }, 'Lipped out.', { pts: -2 }),
]);
c('golf', 'bunker', 'In the Sand', 'Your approach plugs in a deep bunker.', [
  ch('Splash it out close', 'skill', 55, 'Two feet away.', { pts: 2 }, 'Still in the bunker.', { pts: -2 }),
]);
c('esports', 'clutch', '1 versus 3', 'Your team is dead. It’s you against three.', [
  ch('Play the angles', 'smarts', 55, 'Ace! The crowd erupts.', { pts: 4, fame: 1 }, 'Traded out.', { pts: -2 }),
  ch('Raw aim', 'skill', 60, 'Three headshots.', { pts: 4 }, 'Missed the first shot.', { pts: -2 }),
]);
c('esports', 'call', 'Shotcalling', 'You have to call the strategy for the deciding round.', [
  ch('Something unexpected', 'smarts', 55, 'They never saw it coming.', { pts: 3 }, 'They read it perfectly.', { pts: -2 }),
  ch('Default and adapt', 'discipline', 45, 'Solid round won.', { pts: 2 }, 'Lost the round.', { pts: -1 }),
]);
c('esports', 'tilt', 'Tilted', 'You lost the first map badly and chat is roasting you.', [
  ch('Reset your head', 'confidence', 50, 'You came back and carried map two.', { pts: 2 }, 'Still tilted.', { pts: -2 }),
]);

// ============================================================ COURT (your own trial)
c('court', 'bail', 'The Bail Hearing', 'The prosecution says you’re a flight risk and should be held until trial.', [
  ch('Let your lawyer argue for bail', 'skill', 45, 'Bail granted. You go home to prepare — and to see your family.', { pts: 1, hap: 4 }, 'Bail refused. You wait for trial in a cell.', { pts: 0, hap: -8, st: 8 }),
  ch('Speak for yourself', 'confidence', 60, 'The judge was moved by your ties to the community. Bail granted.', { pts: 1 }, 'You interrupted the judge. Remanded in custody.', { pts: -1, st: 10 }),
]);
c('court', 'evidence', 'The Evidence', 'The prosecution lays out its case against you, piece by piece.', [
  ch('Challenge how it was gathered', 'skill', 55, 'Your lawyer showed the search was unlawful. Key evidence was thrown out!', { pts: 3 }, 'The judge ruled the evidence admissible.', { pts: -1 }),
  ch('Offer an alternative explanation', 'smarts', 55, 'Your account fits the facts better than theirs. The jury looks doubtful.', { pts: 2 }, 'Your story has holes. The prosecutor pounced.', { pts: -2 }),
  safe('Say nothing, let your lawyer handle it', 'Your lawyer did what they could.', { pts: 0 }),
]);
c('court', 'witness', 'The Witness', 'A witness, {name}, swears they saw you there.', [
  ch('Have your lawyer cross-examine', 'skill', 50, 'Under cross-examination the witness admitted the lighting was poor and they’d been drinking.', { pts: 3 }, 'The witness held firm. The jury believed them.', { pts: -2 }),
  ch('Glare at them across the court', 'none', 0, 'The judge warned you about intimidation. The jury noticed.', { pts: -2 }),
]);
c('court', 'testify', 'Take the Stand?', 'Your lawyer asks whether you want to give evidence yourself.', [
  ch('Testify — tell your side', 'confidence', 55, 'You were calm and credible. Two jurors nodded along.', { pts: 3 }, 'The prosecutor tied you in knots on cross-examination.', { pts: -3, st: 8 }),
  ch('Testify and show remorse', 'confidence', 45, 'You admitted mistakes and showed real remorse. Even if convicted, the judge will remember it.', { pts: 1, remorse: true }, 'It came across as rehearsed.', { pts: -1, remorse: true }),
  safe('Stay silent', 'You exercised your right to silence. The jury can’t hold it against you — officially.', { pts: 0 }),
]);
c('court', 'character', 'Character Witnesses', 'Your lawyer asks if anyone will speak for your character.', [
  ch('Ask family and friends to speak', 'skill', 40, 'Your old teacher and a neighbour described someone the jury didn’t recognise from the charges.', { pts: 2 }, 'Your character witness got the dates wrong. Awkward.', { pts: -1 }),
  safe('Don’t drag anyone into it', 'You kept your family out of it.', { pts: 0 }),
]);
c('court', 'deal', 'The Plea Deal', 'Mid-trial, the prosecutor offers a deal: plead guilty to a lesser charge for a lighter sentence.', [
  safe('Take the deal', 'You pleaded guilty to the lesser charge. Certainty, at a price.', { pts: -10, remorse: true }),
  ch('Refuse and fight on', 'confidence', 50, 'You held your nerve. The prosecutor looked rattled.', { pts: 1 }, 'You turned it down — and the next witness was devastating.', { pts: -2 }),
], 0);
c('court', 'closing', 'Closing Speeches', 'Everything comes down to the closing arguments.', [
  ch('Your lawyer goes for reasonable doubt', 'skill', 50, 'A masterful closing. “If you have any doubt, you must acquit.”', { pts: 3 }, 'Your lawyer’s closing fell flat.', { pts: -1 }),
  ch('Appeal to the jury’s sympathy', 'looks', 55, 'Several jurors looked moved.', { pts: 2 }, 'The jury looked unmoved.', { pts: -1 }),
]);

// ============================================================ PRISON (a day inside)
c('prison', 'yard', 'The Yard', 'In the yard, a big inmate called {name} knocks your tray out of your hands. Everyone is watching.', [
  ch('Stand your ground', 'fitness', 55, 'You stood up to him. Nobody tries it again.', { resp: 12, beh: -4 }, 'You lost the fight, badly — in front of everyone.', { resp: -6, hp: -12, beh: -6 }),
  ch('Talk your way out', 'confidence', 50, 'You made him laugh. Crisis over — and he even nods at you now.', { resp: 4 }, 'He took it as weakness.', { resp: -8 }),
  safe('Walk away', 'You let it go. Some respect lost, but no trouble.', { resp: -4, beh: 3 }),
]);
c('prison', 'gang', 'Recruitment', 'A gang leader offers you protection. Joining means doing favours.', [
  safe('Join', 'You’re in. Nobody touches you now — but you owe them.', { gang: 'join', resp: 10, beh: -6 }),
  safe('Politely decline', 'He shrugged. You’re on your own.', { resp: -2 }),
]);
c('prison', 'favour', 'A Favour', 'Your gang needs you to hold a package in your cell during the next search.', [
  ch('Do it', 'smarts', 60, 'The guards missed it. The gang won’t forget it.', { resp: 8 }, 'Found. Six months added and a stretch in solitary.', { years: 1, beh: -20, hap: -8 }),
  safe('Refuse', 'They were furious. You’ll need to watch your back.', { resp: -10, gang: 'leave', hp: -5 }),
]);
c('prison', 'contraband', 'Contraband', 'Someone offers to sell you a smuggled phone so you can call home.', [
  ch('Buy it', 'smarts', 55, 'You call home every night under your blanket. Worth every penny.', { cash: -150, hap: 8 }, 'Confiscated in a cell search. Disciplinary.', { cash: -150, beh: -15 }),
  safe('No thanks', 'Not worth the risk.', { beh: 2 }),
]);
c('prison', 'class', 'Education Class', 'There’s a place on a course — maths, English or a trade.', [
  ch('Sign up and work hard', 'discipline', 40, 'You passed the course. A certificate and a better parole report.', { beh: 8, skill: 2 }, 'You struggled to concentrate in here.', { beh: 2 }),
  safe('Skip it', 'Another day staring at the wall.', { hap: -2 }),
]);
c('prison', 'visit', 'Visiting Day', 'Your name is called for a visit.', [
  safe('Go to the visit', 'Seeing a familiar face across the table made you feel human again.', { hap: 8, st: -6, beh: 2 }),
  safe('Refuse — you can’t face them', 'You lay on your bunk wondering who it was.', { hap: -5 }),
]);
c('prison', 'guard', 'The Guard', 'A guard hints that for the right price, your paperwork could look better before the parole board.', [
  ch('Pay', 'smarts', 60, 'Your file got a glowing note.', { cash: -500, beh: 15 }, 'It was a sting. Corruption charges added.', { cash: -500, years: 1, beh: -25 }),
  safe('Report him', 'He was moved on. Some inmates respect it; others call you a grass.', { beh: 8, resp: -8 }),
  safe('Ignore it', 'Nothing changes.', {}),
]);
c('prison', 'riot', 'Trouble Brewing', 'The wing is tense. Someone is planning a riot tonight.', [
  safe('Stay in your cell', 'The riot was put down. You stayed out of it.', { beh: 6 }),
  ch('Join in', 'fitness', 60, 'Chaos. You got away with it — and earned some respect.', { resp: 10, beh: -15 }, 'Caught on camera. Extra time.', { years: 2, beh: -30, hp: -8 }),
  safe('Warn the guards', 'Lives were probably saved. Some people know it was you.', { beh: 12, resp: -12 }),
]);
c('prison', 'work', 'Prison Work', 'There’s a job going in the laundry, kitchen or workshop.', [
  ch('Take it and work hard', 'discipline', 35, 'A good worker. It’s noticed.', { beh: 6, cash: 40 }, 'You burned your hand in the kitchen.', { hp: -4, beh: 2 }),
]);
c('prison', 'letter', 'A Letter', 'A letter arrives. It’s from someone you hurt.', [
  ch('Write back and apologise', 'smarts', 35, 'Writing it was the hardest thing you’ve done. Their reply, weeks later, was kind.', { karma: 6, hap: 4, beh: 4 }, 'You couldn’t find the words.', { hap: -3 }),
  safe('Tear it up', 'You threw it away. It stays with you.', { hap: -4 }),
]);
c('prison', 'cellmate', 'The New Cellmate', 'Your new cellmate is a scared kid on his first sentence.', [
  safe('Look out for him', 'You showed him the ropes. He’ll survive.', { karma: 5, resp: 3 }),
  safe('Keep to yourself', 'Not your problem.', {}),
]);
c('prison', 'gym', 'The Weights', 'The gym is the one place you feel in control.', [
  ch('Train hard', 'fitness', 40, 'Stronger every week. People notice.', { resp: 4, hp: 2 }, 'You pulled something.', { hp: -4 }),
]);

// ---------------------------------------------------------------- Medieval Life: the king’s war
// Cash on these cards is in pence; {boss} is your captain, {co} a comrade from the village.
c('war_march', 'muster', 'Muster at the Shire Town', 'The commissioners of array inspect every man before the march. Captain {boss} walks down the line looking at bows, bills and boots.', [
  ch('String your bow and loose a shaft at the mark', 'skill', 40, 'The arrow thumped into the mark. {boss} nodded and put you with the archers at the front.', { hap: 3, valour: 1 }, 'The string slipped and the arrow skittered along the grass. Laughter all down the line.', { hap: -4 }),
  safe('Stand in line and say nothing', 'You were counted, given a white tunic with the red cross, and told to be ready at dawn.', {}),
]);
c('war_march', 'crossing', 'The Crossing', 'The army is packed into cogs with the horses, hundreds of men to a ship. The sea is getting up.', [
  ch('Stay on deck and help calm the horses', 'fitness', 45, 'You held a terrified destrier through the worst of it. The knight who owned it remembered your face.', { valour: 1, hap: 2 }, 'A hoof caught you in the ribs.', { hp: -6 }),
  safe('Lie in the hold and pray', 'Three days of misery and vomit. You kissed the sand when you landed.', { st: 5, hp: -2 }),
]);
c('war_march', 'ordinance', 'The Captain’s Ordinances', 'The ordinances are cried through the camp: any man who robs a church or harms a woman will hang. That night {co} comes back with a stolen hen.', [
  ch('Cover for {co}', 'confidence', 50, 'You swore {co} bought it. Nobody asked twice.', { co: 6 }, 'The provost didn’t believe you. You were both flogged.', { hp: -6, co: 4, karma: -2 }),
  safe('Make {co} take it back', 'Grumbling, {co} returned the hen to the old woman. She gave you both an egg.', { karma: 4, co: -3 }),
  safe('Eat your share and say nothing', 'It was a very good hen.', { hp: 2, karma: -2 }),
]);
c('war_march', 'road', 'The Long March', 'Twenty miles a day under a summer sun. Your shoes are worn through and men are falling out of the column.', [
  ch('Keep the pace at the front', 'fitness', 50, 'You never fell back once. {boss} noticed.', { valour: 1 }, 'Your feet bled into your shoes. You limped for a week.', { hp: -5, st: 4 }),
  safe('Pay the carter twopence to ride in the baggage', 'A day on the carts saved your feet.', { cash: -2 }),
]);

c('war_raid', 'village', 'A Village in Flames', 'The order is to burn everything the French might eat. An old woman kneels in front of her cottage, begging you to spare it.', [
  safe('Spare it and move on', 'You walked past. Behind you the rest of the village burned.', { karma: 6, hap: 1 }),
  ch('Search it for coin before it burns', 'smarts', 40, 'Under the hearthstone: a purse and a silver spoon.', { plunder: 1, karma: -5 }, 'Nothing but onions. She cursed you in French.', { karma: -4 }),
  safe('Burn it as ordered', 'The thatch went up in a moment. You will remember her face.', { karma: -6, hap: -3 }),
]);
c('war_raid', 'church', 'Silver in the Church', 'The villagers have hidden their valuables in the church. The ordinances forbid sacrilege on pain of hanging — but nobody is watching.', [
  ch('Take the chalice from the altar', 'discipline', 55, 'It went under your jack and nobody saw.', { plunder: 2, karma: -12 }, 'The provost caught you at the door. Flogged within an inch of your life, and the chalice put back.', { hp: -12, karma: -8 }),
  safe('Leave the church alone', 'You crossed yourself and left. Some of the others did not.', { karma: 4 }),
]);
c('war_raid', 'grain', 'The Hidden Grain', 'The army is hungry. A farmer has buried his grain in a pit behind his barn.', [
  ch('Dig it out', 'fitness', 40, 'Two sacks of good wheat. Your company ate well that night.', { hp: 4, hap: 2, co: 3 }, 'The farmer came at you with a pitchfork.', { hp: -8 }),
  safe('Take half and leave him the rest', 'He wept, but he and his children will live.', { karma: 4, hp: 2 }),
]);
c('war_raid', 'castle', 'The Little Castle', 'A small castle refuses to surrender. {boss} calls for volunteers to carry the scaling ladders.', [
  ch('Climb the first ladder', 'fitness', 60, 'You were first over the wall. The garrison threw down their arms, and the castle’s strongroom was opened.', { valour: 2, plunder: 1 }, 'A stone from the wall knocked you off the ladder.', { hp: -20, slain: 0.12 }),
  ch('Shoot to keep their heads down', 'skill', 45, 'Your arrows kept the walls clear while others climbed.', { valour: 1 }, 'A crossbow bolt grazed your arm.', { hp: -5 }),
  safe('Hang back with the carts', 'Others took the risk and the praise.', { hap: -2 }),
]);
c('war_raid', 'ambush', 'Ambush in the Wood', 'French men-at-arms burst out of the trees onto the foragers.', [
  ch('Stand and fight', 'skill', 55, 'You held them until the column came up. A dead Frenchman’s purse was yours.', { valour: 2, plunder: 1 }, 'A lance took you in the side.', { hp: -18, slain: 0.08 }),
  ch('Run for the main column', 'fitness', 45, 'You got away and raised the alarm.', {}, 'You were ridden down and left for dead.', { hp: -12 }),
]);

c('war_camp', 'flux', 'The Bloody Flux', 'Dysentery is running through the camp. Men are dying in their own filth.', [
  ch('Drink only ale and keep yourself clean', 'discipline', 45, 'You stayed well while others sickened.', {}, 'It found you anyway. A week of agony.', { hp: -15 }),
  ch('Trust in God', 'confidence', 70, 'You were spared. You lit a candle at the next church.', { hap: 2 }, 'You were not spared. You nearly died in the camp.', { hp: -22 }),
]);
c('war_camp', 'dice', 'Dice in the Tents', 'Dice and stolen wine by the fire. {co} seems to win every throw.', [
  ch('Play for a penny a throw', 'confidence', 50, 'Luck was with you tonight.', { cash: 8, hap: 2 }, 'You lost a fortnight’s wages.', { cash: -12, hap: -3 }),
  ch('Accuse {co} of loaded dice', 'confidence', 60, 'The dice were loaded. {co} paid everyone back, red-faced.', { cash: 4, co: -8 }, 'It came to blows.', { hp: -6, co: -10 }),
  safe('Go to sleep', 'You slept. Some of the others were flogged in the morning.', {}),
]);
c('war_camp', 'pay', 'Wages in Arrears', 'The paymaster is weeks late. The men are muttering about going home.', [
  safe('Wait patiently', 'Eventually some of it came.', { hap: -3 }),
  ch('Speak for the men to {boss}', 'confidence', 55, '{boss} paid the arrears out of his own chest — and remembered who asked.', { cash: 20, valour: 1 }, '{boss} had you put in the stocks for insolence.', { hap: -6, hp: -2 }),
]);
c('war_camp', 'letter', 'A Letter Home', 'A friar is writing letters home for the men at a penny each.', [
  safe('Send word to your family', 'You told them you were alive and would be home by harvest, God willing.', { cash: -1, hap: 5 }),
  safe('Save the penny', 'They will hear soon enough.', {}),
]);
c('war_camp', 'cow', 'The Disputed Cow', 'Welsh spearmen and your company are about to fight over a captured cow.', [
  ch('Make peace and share the beef', 'smarts', 50, 'Both sides ate. The Welsh sang half the night.', { co: 4, hap: 3 }, 'Nobody listened, and you got a black eye for trying.', { hp: -4 }),
  ch('Take the cow and sell it to the cooks', 'fitness', 55, 'Sixpence from the cooks.', { cash: 6 }, 'The Welsh took it back, with interest.', { hp: -8 }),
]);

c('war_after', 'prisoner', 'A Prisoner', 'After the fighting a wounded French knight holds out his gauntlet to you — he wants to surrender to someone who will keep him alive for ransom.', [
  ch('Take him prisoner and guard him', 'skill', 50, 'You kept him alive and kept him yours. His family will pay a ransom.', { ransom: true, valour: 1 }, 'A man-at-arms knocked you aside and claimed him.', { hap: -4 }),
  safe('Strip him of his rings and go', 'Two gold rings. He cursed you through his visor.', { plunder: 1, karma: -4 }),
  safe('Help him to the surgeons and let him go', 'He gave you his name and blessed you.', { karma: 8 }),
]);
c('war_after', 'spoils', 'Sharing the Spoils', 'The spoils are shared out: the captain takes a third, the king a third of his third.', [
  safe('Take your fair share', 'A bundle of cloth and a few coins.', { plunder: 1 }),
  ch('Hide some of your takings first', 'discipline', 50, 'Nobody checked your pack.', { plunder: 2, karma: -2 }, 'Found out. Flogged, and your share forfeit.', { hp: -6, karma: -3 }),
]);
c('war_after', 'wounded', 'The Field After', 'The wounded lie among the dead. {co}, from your own village, is calling for help.', [
  ch('Carry {co} to the surgeons', 'fitness', 45, 'You carried {co} a mile on your back. {co} lived.', { co: 15, karma: 6, hap: 4 }, '{co} died on the way. You buried him yourself.', { hap: -8 }),
  safe('Search the dead for coin', 'You came away with a purse — and something you can’t unsee.', { plunder: 1, karma: -5, hap: -3 }),
]);

c('war_sutler', 'ale', 'Thirsty Archers', 'A crowd of thirsty archers is round your cart. Ale is scarce; you could charge double.', [
  ch('Charge double', 'confidence', 45, 'They paid, grumbling.', { cash: 24 }, 'They overturned your cart and drank it for free.', { cash: -10 }),
  safe('Sell at a fair price', 'Steady trade and no trouble.', { cash: 10, karma: 2 }),
]);
c('war_sutler', 'thief', 'A Thief Among the Carts', 'You wake to find a boy rummaging in your stores.', [
  ch('Chase him', 'fitness', 50, 'You caught him and got your goods back.', { cash: 4 }, 'You tripped on a guy rope. He got away with your purse.', { hp: -4, cash: -15 }),
  safe('Let him go — he looks starved', 'He took a loaf and a cheese. You hope he lived.', { cash: -6, karma: 4 }),
]);
c('war_sutler', 'wounded', 'A Wounded Archer', 'A wounded archer stumbles to your fire with an arrowhead in his shoulder.', [
  ch('Cut it out and bind it', 'smarts', 40, 'You cut the head out and bound it with moss and linen. He paid you from his wages.', { karma: 6, hap: 4, cash: 6 }, 'He died by your fire.', { hap: -6 }),
  safe('Send him to the surgeons', 'He staggered off towards the surgeons’ tent.', {}),
]);
c('war_sutler', 'sergeant', 'A Sergeant’s Offer', '{name}, a sergeant with a heavy purse, offers you a share of his loot if you will be his woman for the campaign.', [
  ch('Take the loot, not the man', 'looks', 55, 'You charmed a silver brooch out of him and kept him at arm’s length.', { plunder: 1 }, 'He took it badly and told the provost your prices were robbery.', { cash: -10, hap: -3 }),
  safe('Refuse him', 'He shrugged and went off to try his luck elsewhere.', {}),
]);
c('war_sutler', 'market', 'A Captured Town', 'The army has taken a town. Its market is chaos: soldiers selling plunder for a song.', [
  ch('Buy plunder cheap to sell at home', 'smarts', 50, 'A cart-load of good cloth and plate for a few shillings.', { plunder: 2, cash: -20 }, 'Half of it was brass painted to look like silver.', { cash: -20 }),
  safe('Sell everything you carry', 'Every loaf and barrel gone by noon.', { cash: 30 }),
]);
c('war_baggage', 'raid', 'Battle Day at the Baggage', 'While the armies fight, French riders fall on the baggage train where you are waiting.', [
  ch('Hide under the carts', 'discipline', 40, 'They rode past.', {}, 'They dragged you out.', { hp: -12, cash: -10 }),
  ch('Fight with a cooking knife', 'confidence', 60, 'You and the cooks drove them off. The captain heard about it.', { valour: 1 }, 'A rider cut you down.', { hp: -20, slain: 0.12 }),
  ch('Run for the woods', 'fitness', 45, 'You escaped with your life, if not your stock.', { cash: -15 }, 'You were caught in the open.', { hp: -8, cash: -15 }),
]);

// the decisive day of each campaign
const named = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('war_named', id, title, text, choices);
const back = safe('Keep your head down in the rear ranks', 'You lived through it. Others did the fighting.', { hap: -2 });
named('sluys', 'Sluys, 24 June 1340', 'The French fleet is chained together in the harbour mouth. Your cog grapples a French ship and the archers climb into the castles fore and aft.', [
  ch('Shoot from the fore-castle', 'skill', 45, 'Your arrows swept their decks clear.', { valour: 2 }, 'A crossbow bolt found you.', { hp: -10 }),
  ch('Board the French ship', 'fitness', 55, 'Over the side and onto their deck. The French jumped into the sea.', { valour: 2, plunder: 1 }, 'You fell between the hulls.', { hp: -18, slain: 0.15 }),
  back,
]);
named('morlaix', 'Morlaix, 30 September 1342', 'The English have dug pits across the field and covered them with grass. The French cavalry is forming up.', [
  ch('Dig the pits through the night', 'fitness', 40, 'The French horses plunged into your pits.', { valour: 1 }, 'You were worn out before the battle began.', { hp: -4 }),
  ch('Shoot from behind the pits', 'skill', 45, 'The charge broke on the pits and your arrows.', { valour: 2 }, 'You were too slow to fall back.', { hp: -10 }),
  back,
]);
named('auberoche', 'Auberoche, October 1345', 'The Earl of Derby has crept up on the French camp at suppertime. They are eating, unarmoured.', [
  ch('Charge into the camp', 'fitness', 50, 'The French fled from their suppers. You came away with a silver dish.', { valour: 2, plunder: 1 }, 'A Frenchman with a spit got you first.', { hp: -12, slain: 0.06 }),
  ch('Shoot from the woods', 'skill', 45, 'Arrows rained into the camp from nowhere.', { valour: 1 }, 'You wasted your arrows on shadows.', { hap: -2 }),
  back,
]);
named('crecy', 'Crécy, 26 August 1346', 'You stand on a slope behind pits and stakes. The Genoese crossbowmen come on in a thunderstorm, and behind them wave after wave of French knights.', [
  ch('Loose volley after volley into the knights', 'skill', 45, 'The French charged sixteen times and broke every time.', { valour: 2 }, 'Your hands were torn bloody on the string.', { hp: -8 }),
  ch('Go forward with a knife among the fallen knights', 'confidence', 50, 'Brutal work. A dead count’s rings and purse were yours.', { valour: 1, plunder: 2, karma: -4 }, 'A knight on the ground was not as hurt as he looked.', { hp: -15, slain: 0.08 }),
  back,
]);
named('calais', 'Before Calais', 'Months in the siege lines in the marsh. The town is starving, and a French army has come to relieve it.', [
  ch('Guard the dunes against the relief army', 'discipline', 50, 'The French looked at the lines and went away without a fight.', { valour: 1 }, 'The marsh fever took you.', { hp: -12 }),
  ch('Work on the blockade ships', 'fitness', 50, 'Hard, wet work, paid extra.', { cash: 12 }, 'You were washed overboard and fished out half-drowned.', { hp: -8 }),
  ch('Trade with the Flemish merchants in the camp town', 'smarts', 45, 'You bought cheap and sold dear to the men.', { cash: 20 }, 'You were cheated.', { cash: -10 }),
]);
named('espagnols', 'The Spaniards on the Sea, 1350', 'Castilian ships tower over the English cogs off Winchelsea. The king’s own ship is sinking under him.', [
  ch('Shoot up at the Castilian decks', 'skill', 50, 'You cleared their rigging of crossbowmen.', { valour: 2 }, 'Stones rained down from their tops.', { hp: -12 }),
  ch('Climb aboard the Castilian ship', 'fitness', 60, 'Up the side and onto their deck. The ship was taken.', { valour: 3, plunder: 1 }, 'You fell into the sea in your jack.', { hp: -20, slain: 0.15 }),
  back,
]);
named('grande', 'The Great Chevauchée, 1355', 'Six hundred miles through Languedoc, burning as you go. The lower town of Carcassonne is full of rich houses.', [
  safe('Load a cart with plunder', 'Silver, cloth, spices. The carts groaned all the way back to Bordeaux.', { plunder: 2, karma: -5 }),
  ch('Keep watch for the Count of Armagnac’s army', 'discipline', 45, 'You saw them first. They never dared attack.', { valour: 1 }, 'You fell asleep on watch and were flogged.', { hp: -5 }),
]);
named('poitiers', 'Poitiers, 19 September 1356', 'The Prince’s army is trapped and outnumbered. The French come on foot through the vineyards towards your hedge.', [
  ch('Hold the hedge', 'skill', 50, 'Line after line of French men-at-arms died at the hedge.', { valour: 2 }, 'A French axe came over the hedge.', { hp: -15, slain: 0.08 }),
  ch('Ride round the flank with the Captal de Buch', 'fitness', 60, 'You fell on the French rear. The French king himself was taken.', { valour: 3, plunder: 1 }, 'Your horse was killed under you.', { hp: -20, slain: 0.12 }),
  back,
]);
named('reims', 'Before Reims, Winter 1359', 'Reims will not open its gates. It is winter, the forage is gone, and on the road to Chartres a storm of hail breaks over the army.', [
  ch('Huddle with the horses through the storm', 'fitness', 55, 'You lived through Black Monday. Many did not.', {}, 'Hailstones the size of eggs. You were badly hurt.', { hp: -15, slain: 0.05 }),
  ch('Forage in the frozen countryside', 'fitness', 45, 'You found a hidden store of salt pork.', { hp: 3, plunder: 1 }, 'Peasants ambushed the foragers.', { hp: -8 }),
]);
named('najera', 'Nájera, 3 April 1367', 'The Black Prince has crossed the mountains into Castile. The Castilian army is drawn up with slingers in front.', [
  ch('Shoot down the slingers', 'skill', 45, 'The slingers broke and ran.', { valour: 2 }, 'A sling stone cracked your helmet.', { hp: -10 }),
  ch('Pursue the fleeing army to the river', 'fitness', 55, 'Hundreds were taken at the river. So was their baggage.', { valour: 1, plunder: 2 }, 'You were swept off your feet in the river.', { hp: -12 }),
  back,
]);
named('knolles', 'Knolles’s Chevauchée, 1370', 'The French shadow the army and refuse battle. The captains are quarrelling and talk of splitting up.', [
  ch('Stay with the main army', 'discipline', 50, 'You stayed together and got home.', {}, 'The rearguard was cut to pieces at Pontvallain.', { hp: -12, slain: 0.06 }),
  ch('Join a free company raiding on its own', 'confidence', 55, 'Rich pickings — and nobody to share with.', { plunder: 2, karma: -4 }, 'Du Guesclin’s men caught the company.', { hp: -18, slain: 0.1 }),
]);
named('gaunt', 'Gaunt’s March, Winter 1373', 'A thousand miles from Calais to Bordeaux. The horses are dead, the men are starving in the mountains of the Auvergne.', [
  ch('Eat the horses and keep marching', 'discipline', 50, 'You reached Bordeaux alive. Half the army did not.', {}, 'You arrived a skeleton.', { hp: -15 }),
  ch('Trade your kit for bread in a village', 'smarts', 45, 'You ate, and you lived.', { hp: 3 }, 'The villagers took your kit and gave you nothing.', { hp: -10 }),
]);
named('buckingham', 'Before Nantes, 1380', 'Buckingham’s army has marched through Champagne to Brittany. Now it sits before Nantes in the winter rain.', [
  ch('Dig the siege works', 'fitness', 45, 'Your trench reached the walls before anyone else’s.', { valour: 1 }, 'The cold and wet laid you low.', { hp: -10 }),
  ch('Forage for the company', 'skill', 45, 'You came back with a pig and a purse.', { plunder: 1, hp: 2 }, 'Breton peasants drove you off with flails.', { hp: -6 }),
]);
named('ypres', 'The Siege of Ypres, 1383', 'The Bishop of Norwich’s “crusade” has stalled before the walls of Ypres. Disease is spreading in the camp.', [
  ch('Storm the walls', 'fitness', 60, 'You were on the wall before you were thrown back. The Bishop knew your name.', { valour: 2 }, 'Boiling pitch.', { hp: -18, slain: 0.1 }),
  safe('Sack the suburbs instead', 'Easy pickings in the suburbs.', { plunder: 1, karma: -6 }),
]);
named('scotland', 'Into Scotland, August 1385', 'The Scots burn their own land and vanish into the hills. The king orders the abbeys burned.', [
  safe('Fire Melrose Abbey as ordered', 'The monks fled. You took a silver candlestick on the way out.', { plunder: 1, karma: -8 }),
  ch('Guard the column against border raiders', 'skill', 45, 'You beat off a night raid on the horse lines.', { valour: 1 }, 'A raider’s spear in the dark.', { hp: -8 }),
]);
named('otterburn', 'Otterburn, 19 August 1388', 'Harry Hotspur attacks the Scots camp at dusk. The battle goes on by moonlight.', [
  ch('Fight on in the moonlight', 'skill', 55, 'You held your ground in the dark. The Earl of Douglas died that night.', { valour: 2 }, 'You were struck down in the dark.', { hp: -18, slain: 0.1 }),
  ch('Fall back to guard the baggage', 'fitness', 40, 'You saved the carts while the English were beaten.', {}, 'Scottish riders overran the baggage.', { hp: -8 }),
]);
named('shrewsbury', 'Shrewsbury, 21 July 1403', 'Hotspur’s Cheshire archers face the king’s. The arrows come down like snow.', [
  ch('Shoot back into the Cheshire bowmen', 'skill', 55, 'The duel of archers turned your way.', { valour: 2 }, 'An arrow through the shoulder.', { hp: -15, slain: 0.1 }),
  ch('Shelter behind your pavise and advance', 'discipline', 50, 'Step by step to the rebel line. Hotspur fell.', { valour: 1 }, 'The pavise split.', { hp: -12 }),
]);
named('wales', 'In the Welsh Hills, 1405', 'Glyn Dŵr’s men vanish into the mist and fall on the supply carts.', [
  ch('Hunt the rebels in the hills', 'fitness', 55, 'You caught a band of them in a valley.', { valour: 1, plunder: 1 }, 'An ambush in the mist.', { hp: -12 }),
  ch('Guard the supply carts', 'discipline', 45, 'Not a cart lost on your watch.', {}, 'The carts were taken and you were blamed.', { hp: -8 }),
]);
named('agincourt', 'Agincourt, 25 October 1415', 'A ploughed field turned to mud. Your stake is driven in before you. The French men-at-arms come on, slithering in their heavy armour.', [
  ch('Plant your stake and shoot', 'skill', 45, 'They never reached the stakes alive.', { valour: 2 }, 'A wave of them reached your line.', { hp: -10 }),
  ch('Go in with mallet and knife among the fallen', 'confidence', 50, 'You took a prisoner worth a fortune — if the king does not order the prisoners killed.', { valour: 2, ransom: true, karma: -3 }, 'A knight rose from the mud with his sword.', { hp: -15, slain: 0.06 }),
  back,
]);
named('caen', 'Storming Caen, 4 September 1417', 'The guns have breached the walls of Caen. The assault goes in at dawn.', [
  ch('Through the breach', 'fitness', 60, 'You were among the first into the town. The houses were rich.', { valour: 3, plunder: 2 }, 'The breach was a killing ground.', { hp: -20, slain: 0.12 }),
  ch('Shoot down the defenders on the walls', 'skill', 50, 'You cleared the walls for the assault.', { valour: 1 }, 'A gunstone burst near you.', { hp: -8 }),
]);
named('rouen', 'Before Rouen, Winter 1418', 'Rouen is starving. The town has driven twelve thousand of its poor out into the ditch, and the king will not let them through.', [
  safe('Share your bread with the starving in the ditch', 'A few lived because of you. It was not enough.', { karma: 10, hp: -3, hap: -5 }),
  ch('Do your duty on the siege lines', 'discipline', 45, 'Rouen surrendered in January.', { valour: 1 }, 'The flux took you in the lines.', { hp: -10 }),
]);
named('skirmish', 'A Fight at a River Crossing', 'The enemy are trying to force the ford. You are posted on the bank.', [
  ch('Hold the ford', 'skill', 50, 'They never got across.', { valour: 2 }, 'They got across, and over you.', { hp: -15, slain: 0.08 }),
  ch('Shoot from the bank', 'skill', 40, 'Your arrows thinned them in the water.', { valour: 1 }, 'You ran out of arrows.', { hap: -2 }),
  back,
]);
named('pitched', 'A Pitched Battle', 'Two armies drawn up on open ground. The banners are unfurled.', [
  ch('Stand firm in the line', 'discipline', 50, 'The line held and the enemy broke.', { valour: 2, plunder: 1 }, 'The line bent and you were caught in the press.', { hp: -15, slain: 0.08 }),
  ch('Charge with the men-at-arms', 'fitness', 60, 'You broke into their ranks. Their standard fell.', { valour: 3, plunder: 1 }, 'You were caught alone.', { hp: -20, slain: 0.12 }),
  back,
]);
named('mine', 'Under the Walls', 'The miners are digging under the walls of the town. They need men to carry the spoil and guard the tunnel.', [
  ch('Dig in the mine', 'fitness', 55, 'The mine was fired and the wall came down. The town surrendered.', { valour: 2, plunder: 1 }, 'The tunnel collapsed.', { hp: -15, slain: 0.1 }),
  ch('Guard the mouth of the tunnel', 'discipline', 45, 'You beat off a sally from the town.', { valour: 1 }, 'The sally caught you unready.', { hp: -8 }),
]);

// ---------------------------------------------------------------- Roman Life: the legions and the arena
// Cash on these cards is in sestertii; {boss} is your centurion (or the lanista), {co} a tent-mate.
c('leg_march', 'road', 'Thirty Miles a Day', 'Full kit — armour, shield, two stakes, a spade, a saw, rations for three days — and twenty Roman miles before the camp is dug.', [
  ch('Set the pace for your contubernium', 'fitness', 50, 'Your eight finished together. {boss} noticed.', { valour: 1 }, 'Your feet were raw by the third day.', { hp: -5 }),
  safe('Keep in the middle and save your strength', 'You arrived, which is all the army asks.', {}),
]);
c('leg_march', 'camp', 'Digging the Camp', 'Every night the legion digs a ditch and builds a rampart, whatever the weather. Tonight it is raining.', [
  ch('Dig like a man possessed', 'fitness', 45, 'The rampart was up before dark. Your section ate first.', { co: 3 }, 'You twisted your back.', { hp: -5 }),
  ch('Bribe the optio to put you on the easy work', 'confidence', 50, 'You carried water while others dug.', { cash: -10 }, 'He took the money and gave you latrine duty.', { cash: -10, hap: -3 }),
]);
c('leg_march', 'river', 'The River Crossing', 'The bridge is out. The engineers want swimmers to carry a rope across.', [
  ch('Strip and swim', 'fitness', 55, 'You got the rope across. The tribune asked your name.', { valour: 2 }, 'The current took you half a mile downstream.', { hp: -10, slain: 0.05 }),
  safe('Wait for the boats', 'The crossing took two days. Nobody drowned.', {}),
]);
c('leg_march', 'decimation', 'A Cohort Broke', 'Another cohort ran in yesterday’s skirmish. The legate is talking about decimation — one man in ten, chosen by lot, beaten to death by his comrades.', [
  ch('Speak up for them to the centurion', 'confidence', 60, 'The legate settled for barley rations and tents outside the rampart. Men will remember who spoke.', { co: 6, karma: 4 }, 'You were told to hold your tongue — with the vine stick.', { hp: -4 }),
  safe('Keep your head down', 'Barley rations for the cohort, in the end. You said nothing.', {}),
]);

c('leg_camp', 'vine', 'The Vine Stick', 'Your centurion — the men call him “Bring Me Another” because he breaks his vine stick on their backs — has picked you out.', [
  ch('Take it without a sound', 'discipline', 50, 'He moved on to someone else. Respect, of a kind.', { valour: 1 }, 'You flinched. He broke a second stick.', { hp: -6, hap: -3 }),
  ch('Slip him a few sesterces for lighter duties', 'confidence', 45, 'Money talks, even in the legions.', { cash: -20 }, 'He took it and doubled your duties anyway.', { cash: -20, hap: -4 }),
]);
c('leg_camp', 'dice', 'Dice in the Barracks', 'Knucklebones and dice by lamplight. {co} has been winning all week.', [
  ch('Play for your pay', 'confidence', 50, 'A good night.', { cash: 40 }, 'There goes a month’s pay.', { cash: -60 }),
  safe('Write a letter home instead', 'You wrote to your mother. Someone else will read it to her.', { hap: 3 }),
]);
c('leg_camp', 'fever', 'Camp Fever', 'Fever is going through the barracks. The medicus is overworked.', [
  ch('Keep clean and drink only boiled water', 'discipline', 45, 'You stayed well.', {}, 'It caught you anyway.', { hp: -14 }),
  safe('Pray to Aesculapius', 'Whether it was the god or luck, you lived.', { hp: -6 }),
]);
c('leg_camp', 'local', 'A Local Woman', 'Soldiers may not marry, but half the men have a woman and children in the town outside the fort. One has caught your eye.', [
  ch('Court her', 'looks', 50, 'You have someone waiting for you now, whatever the law says.', { hap: 8 }, 'Her brothers made it very clear you were not welcome.', { hp: -5 }),
  safe('Stay in the barracks', 'Twenty-five years is a long time.', {}),
]);
c('leg_camp', 'theft', 'Thief in the Barracks', 'Someone has been stealing from the men’s savings, kept with the standards.', [
  ch('Find the thief', 'smarts', 55, 'You caught him. The centurion was pleased.', { valour: 1 }, 'You accused the wrong man. Nobody will forget it.', { co: -8 }),
  safe('Leave it to the officers', 'They hanged someone. You hope it was the right man.', {}),
]);

c('leg_after', 'spoils', 'The Spoils', 'The enemy camp is taken. By custom the soldiers get a share of the plunder.', [
  safe('Take your share', 'Coins, a silver cup and a fine cloak, sold to the traders who follow the army.', { plunder: 1 }),
  ch('Grab more before the officers arrive', 'fitness', 55, 'You came away heavy.', { plunder: 2, karma: -3 }, 'Caught and flogged.', { hp: -8 }),
]);
c('leg_after', 'wounded', 'The Wounded', '{co}, your tent-mate, is lying in the field with a spear through the thigh.', [
  ch('Carry him to the surgeons', 'fitness', 45, 'The surgeons saved him. He swore he’d never forget it.', { co: 15, karma: 5, valour: 1 }, 'He died in your arms.', { hap: -10 }),
  safe('Leave him for the stretcher-bearers', 'They found him in the end.', { co: -5 }),
]);
c('leg_after', 'prisoners', 'The Prisoners', 'Hundreds of prisoners will be sold as slaves; the soldiers get a share of the price. One of them is a boy no older than twelve.', [
  safe('Take your share and say nothing', 'The dealers paid well.', { cash: 80, karma: -4 }),
  ch('Persuade the tribune to let the boy go', 'confidence', 60, 'The tribune shrugged and let him run. You will never know what became of him.', { karma: 8 }, 'The tribune laughed at you.', { hap: -3 }),
]);

const lnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('leg_named', id, title, text, choices);
const holdLine = safe('Hold your place in the line', 'You did your duty and lived.', {});
lnamed('tigranocerta', 'Before Tigranocerta, 59', 'Corbulo’s army has marched across Armenia. The capital’s walls are high and the defenders are watching from them.', [
  ch('Volunteer for the storming party', 'fitness', 60, 'The town surrendered after your cohort took the first gate.', { valour: 3, plunder: 1 }, 'Arrows from the walls.', { hp: -16, slain: 0.08 }),
  holdLine,
]);
lnamed('boudica', 'The Battle against Boudica, 61', 'Ten thousand Romans in a defile with a forest behind them; the Britons, many times as many, with their wagons and families watching from behind.', [
  ch('Throw your pila and push forward in the wedge', 'discipline', 50, 'The Britons broke against the wedge and were trapped by their own wagons.', { valour: 2, plunder: 1 }, 'A war-band reached your line.', { hp: -14, slain: 0.07 }),
  holdLine,
]);
lnamed('jerusalem', 'The Siege of Jerusalem, 70', 'Three walls, the fortress Antonia and the Temple itself. The defenders fight for every street.', [
  ch('Be first over the wall', 'fitness', 65, 'You won the mural crown — the gold crown for the first man over an enemy wall.', { valour: 4, plunder: 2 }, 'You were thrown back off the wall.', { hp: -20, slain: 0.12 }),
  ch('Work the siege engines', 'smarts', 45, 'Your ram brought down the second wall.', { valour: 1 }, 'A sally burned the engines.', { hp: -8 }),
  holdLine,
]);
lnamed('bedriacum', 'Bedriacum, 69', 'Romans against Romans in the vineyards near Cremona — legion against legion, the same armour, the same shouts.', [
  ch('Fight hard for your emperor', 'skill', 55, 'Your side won. Cremona was sacked for four days afterwards.', { valour: 2, plunder: 2, karma: -3 }, 'You were cut down by a man who might have been your cousin.', { hp: -16, slain: 0.08 }),
  safe('Fight just enough to live', 'You came through. You will not talk about it.', { hap: -5 }),
]);
lnamed('civilis', 'The Batavian Revolt, 70', 'The Batavian auxiliaries have turned on Rome. Their leader Civilis knows every Roman trick — he learned them in the legions.', [
  ch('Hold the causeway through the marsh', 'discipline', 55, 'The causeway held and the revolt broke.', { valour: 2 }, 'You were driven into the marsh.', { hp: -12, slain: 0.06 }),
  holdLine,
]);
lnamed('graupius', 'Mons Graupius, 83', 'Agricola has brought the Caledonians to battle at last, far in the north. Their chariots race across the plain.', [
  ch('Watch the auxiliaries do the fighting — and be ready', 'discipline', 45, 'The auxiliaries won it without the legions even being needed.', { valour: 1 }, 'A chariot broke through.', { hp: -10 }),
  ch('Push forward to the hillside', 'fitness', 55, 'You chased them into the forests.', { valour: 2, plunder: 1 }, 'They ambushed the pursuers in the trees.', { hp: -14, slain: 0.06 }),
]);
lnamed('chatti', 'Against the Chatti, 83', 'The emperor is building roads and forts deep into the Chatti’s forests. They strike from the trees and vanish.', [
  ch('Hunt them through the forest', 'skill', 55, 'You caught a war-band at a ford.', { valour: 2, plunder: 1 }, 'An ambush.', { hp: -14, slain: 0.06 }),
  ch('Guard the road-builders', 'discipline', 45, 'The road went through.', {}, 'Night raids.', { hp: -8 }),
]);
lnamed('tapae', 'Tapae, 88', 'The Iron Gates of Transylvania. The Dacians hold the pass.', [
  ch('Storm the pass', 'fitness', 60, 'The pass was forced; the Dacians fell back.', { valour: 3 }, 'Rocks rolled down from above.', { hp: -18, slain: 0.1 }),
  holdLine,
]);
lnamed('sarmizegetusa', 'Sarmizegetusa, 106', 'The Dacian capital in the mountains, behind walls of cut stone. Decebalus is inside.', [
  ch('Assault the walls', 'fitness', 60, 'The capital fell. The Dacian treasure was found hidden under a river.', { valour: 3, plunder: 2 }, 'Boiling oil.', { hp: -20, slain: 0.1 }),
  ch('Cut off the water supply', 'smarts', 50, 'Thirst opened the gates.', { valour: 2 }, 'A sally caught your work party.', { hp: -10 }),
  holdLine,
]);
lnamed('ctesiphon', 'Ctesiphon', 'The Parthian capital on the Tigris. Trajan’s fleet came down the Euphrates by canal.', [
  ch('Board the river boats for the assault', 'fitness', 55, 'Ctesiphon fell. The Parthian king’s golden throne was taken.', { valour: 2, plunder: 2 }, 'Horse archers caught the boats in the shallows.', { hp: -14, slain: 0.08 }),
  holdLine,
]);
lnamed('betar', 'Betar, 135', 'The last fortress of Bar Kokhba’s revolt, high in the Judaean hills.', [
  ch('Climb the ramp with the assault', 'fitness', 60, 'The fortress fell and the war ended.', { valour: 3 }, 'Stones from the walls.', { hp: -18, slain: 0.1 }),
  holdLine,
]);
lnamed('danube', 'On the Frozen Danube', 'The Iazyges ride across the frozen river. The legion forms up on the ice.', [
  ch('Stand on your shield and hold their charge', 'discipline', 55, 'The ice was your friend: their horses slid and fell.', { valour: 2, plunder: 1 }, 'The ice cracked under the fighting.', { hp: -16, slain: 0.08 }),
  holdLine,
]);
// ---- the Republic’s wars (Roman Life from 133 BC)
lnamed('muthul', 'The Muthul, 109 BC', 'Jugurtha’s Numidians have ambushed the column on a dry plain, their horsemen darting in and out of the scrub.', [
  ch('Close ranks and march for the river', 'discipline', 50, 'The column held together and reached water. Jugurtha’s men melted away.', { valour: 2 }, 'The horsemen cut off your maniple.', { hp: -12, slain: 0.05 }),
  holdLine,
]);
lnamed('arausio', 'Arausio, 105 BC', 'Two Roman armies on the Rhône, their generals refusing to speak to each other. The Cimbri and Teutones are coming on in their hundreds of thousands.', [
  ch('Fight your way to the river', 'fitness', 65, 'You swam the Rhône in your armour and lived. Very few did.', { valour: 1 }, 'The river took you.', { hp: -25, slain: 0.25 }),
  safe('Stand with the eagle', 'The army was destroyed around you. You were dragged clear, half dead.', { hp: -18 }),
]);
lnamed('aquae', 'Aquae Sextiae, 102 BC', 'Marius has kept you on the hill and made you watch the Teutones for days, to get used to the size of them. Now they are coming up the slope.', [
  ch('Throw your pila and charge downhill on the order', 'discipline', 50, 'They broke, and an ambush fell on their rear. The Teutones are no more.', { valour: 3, plunder: 2 }, 'You charged too soon.', { hp: -12, slain: 0.05 }),
  holdLine,
]);
lnamed('asculum', 'The Siege of Asculum, 89 BC', 'Romans and Italians who served side by side in the same armies are fighting each other in the hills of Picenum.', [
  ch('Go over the wall with the assault', 'fitness', 60, 'Asculum fell. You recognised a man you had marched with against the Cimbri.', { valour: 2, hap: -4 }, 'Thrown back from the wall.', { hp: -14, slain: 0.06 }),
  safe('Guard the siege lines', 'A long winter in the trenches.', { hp: -3 }),
]);
lnamed('chaeronea', 'Chaeronea, 86 BC', 'Mithridates’s great army fills the plain in Boeotia, with scythed chariots in front. Sulla has had you dig ditches on the flanks and plant stakes.', [
  ch('Stand behind the stakes and let the chariots come', 'discipline', 50, 'The chariots broke on the stakes and the men behind them ran.', { valour: 3, plunder: 2 }, 'A chariot got through.', { hp: -16, slain: 0.06 }),
  holdLine,
]);
lnamed('colline', 'The Colline Gate, 82 BC', 'Night is falling at the gates of Rome itself. Sulla’s left wing is breaking under the Samnites.', [
  ch('Rally to Sulla on his white horse', 'confidence', 55, 'The line held through the night. By morning it was over — and the proscriptions began.', { valour: 2, karma: -2 }, 'You were caught in the rout against the walls.', { hp: -18, slain: 0.1 }),
  safe('Fight to stay alive until dawn', 'You lived. Many did not.', { hap: -5 }),
]);
lnamed('sertorius', 'Against Sertorius in Spain', 'Sertorius, a Roman general gone over to the Spanish tribes, fights from the mountains. He never stands where you expect him.', [
  ch('Pursue his raiders into the hills', 'skill', 55, 'You caught a war band in a gorge.', { valour: 2, plunder: 1 }, 'It was a trap.', { hp: -14, slain: 0.06 }),
  ch('Guard the supply train', 'discipline', 45, 'The grain got through.', {}, 'Raiders burned the wagons.', { hp: -8 }),
]);
lnamed('spartacus', 'Against Spartacus, 71 BC', 'Crassus has dug a ditch and wall across the toe of Italy to trap the slave army. They are trying to break out in a winter storm.', [
  ch('Hold the wall in the snow', 'discipline', 55, 'The break-out failed. The war ended in Lucania that spring.', { valour: 2 }, 'They filled the ditch with brushwood and corpses and came over.', { hp: -14, slain: 0.06 }),
  holdLine,
]);
lnamed('lucullus', 'Tigranocerta, 69 BC', 'Lucullus has followed King Tigranes deep into Armenia. The king laughed at your army: “Too many for ambassadors, too few for soldiers.”', [
  ch('Climb the hill and take the cataphracts in the rear', 'fitness', 55, 'The armoured horsemen panicked; the king fled without his crown.', { valour: 3, plunder: 3 }, 'You were ridden down.', { hp: -16, slain: 0.07 }),
  holdLine,
]);
lnamed('alesia', 'Alesia, 52 BC', 'Vercingetorix is trapped on his hill behind your ten miles of ditches, walls and towers. Now a vast Gallic relief army is attacking you from the outside.', [
  ch('Hold the weakest part of the outer wall', 'discipline', 55, 'Caesar himself came up in his red cloak, and the Gauls broke. Vercingetorix surrendered the next day.', { valour: 3, plunder: 3 }, 'They broke through your stretch of wall.', { hp: -16, slain: 0.07 }),
  ch('Work the artillery on the towers', 'smarts', 45, 'Your bolts kept them off the wall all day.', { valour: 1, plunder: 1 }, 'Fire arrows set your tower alight.', { hp: -10 }),
]);
lnamed('carrhae', 'Carrhae, 53 BC', 'A flat desert, no shade, and Parthian horse archers circling you with camels bringing them fresh arrows. Crassus’s son has ridden out after them.', [
  ch('Form the testudo and wait for night', 'discipline', 55, 'In the dark you got away to Carrhae with a handful of men. Crassus did not.', { valour: 1 }, 'The arrows never stopped.', { hp: -22, slain: 0.2 }),
  safe('Run for the hills in the night', 'You reached Syria weeks later, starving.', { hp: -14, hap: -6 }),
]);
lnamed('pharsalus', 'Pharsalus, 48 BC', 'Pompey’s army is twice the size of yours, his cavalry seven times. Caesar has put a fourth line of cohorts behind the horse.', [
  ch('Stand in the fourth line and stab upwards at the riders', 'discipline', 55, 'Pompey’s cavalry fled; his army followed. Caesar pardoned the prisoners.', { valour: 3, plunder: 2 }, 'You were ridden over.', { hp: -14, slain: 0.06 }),
  safe('Fight in the main line', 'Romans against Romans all morning. You came through.', { hap: -4 }),
]);
lnamed('philippi', 'Philippi, 42 BC', 'Two battles in three weeks in the marshes of Macedonia. Brutus’s men are the same men you served beside under Caesar.', [
  ch('Storm Brutus’s camp', 'fitness', 55, 'The camp fell. Brutus died by his own hand that night.', { valour: 2, plunder: 2 }, 'You were driven back into the marsh.', { hp: -14, slain: 0.06 }),
  holdLine,
]);
lnamed('actium', 'Actium, 31 BC', 'The two fleets face each other off the coast of Greece. You are a marine on one of Agrippa’s light ships; Antony’s are huge and slow.', [
  ch('Board one of Antony’s great ships', 'fitness', 55, 'You took her. Cleopatra’s squadron hoisted sail and fled, and Antony followed her.', { valour: 3, plunder: 2 }, 'You fell between the hulls.', { hp: -16, slain: 0.08 }),
  ch('Throw fire pots from the deck', 'skill', 50, 'The great ships burned.', { valour: 2 }, 'The wind blew the fire back on you.', { hp: -10 }),
]);
lnamed('cantabria', 'In the Cantabrian Mountains', 'Twenty years of war in the north of Spain. The hill tribes would rather die than surrender.', [
  ch('Climb to the hill fort', 'fitness', 60, 'The fort fell after a long siege.', { valour: 2, plunder: 1 }, 'Rocks and javelins from above.', { hp: -14, slain: 0.06 }),
  holdLine,
]);
lnamed('teutoburg', 'The Teutoburg Forest, AD 9', 'Three legions strung out along a muddy track through the forest in a storm, with the baggage and the families. Arminius, the German prince who was Varus’s friend, has disappeared.', [
  ch('Break out through the trees in the night', 'fitness', 65, 'A handful of you reached the Rhine. The three legions were never seen again.', { valour: 1 }, 'The Germans were waiting in the trees.', { hp: -30, slain: 0.35 }),
  safe('Stay with the eagle', 'You were taken prisoner. Years later Germanicus’s army found the bones on the field — and you were freed.', { hp: -20, hap: -10 }),
]);
lnamed('idistaviso', 'Idistaviso, AD 16', 'Germanicus has brought the Germans to battle on the Weser, under Arminius himself.', [
  ch('Push them into the river', 'fitness', 55, 'The Germans broke. One of Varus’s lost eagles was found that year.', { valour: 3, plunder: 2 }, 'A charge from the woods.', { hp: -14, slain: 0.06 }),
  holdLine,
]);
lnamed('medway', 'The Medway, AD 43', 'The Britons hold the far bank of a wide river. The general has sent Batavian auxiliaries to swim across in their armour.', [
  ch('Cross with the second wave', 'fitness', 55, 'After two days the Britons broke. Claudius came to lead the march on Camulodunum.', { valour: 2, plunder: 2 }, 'The current took you.', { hp: -14, slain: 0.05 }),
  holdLine,
]);
lnamed('skirmish', 'Skirmish on the Frontier', 'Raiders have crossed the frontier and burned a village. Your century is sent after them.', [
  ch('Lead the pursuit', 'skill', 50, 'You caught them before they reached the river.', { valour: 2, plunder: 1 }, 'They turned and fought.', { hp: -12, slain: 0.05 }),
  holdLine,
]);
lnamed('pitched', 'A Pitched Battle', 'The enemy have gathered every warrior they have. The legions form three lines.', [
  ch('Fight in the front line', 'skill', 55, 'Rome won the day.', { valour: 2, plunder: 1 }, 'You fell in the press.', { hp: -16, slain: 0.08 }),
  holdLine,
]);
lnamed('siege', 'A Siege', 'A walled town in the hills refuses to submit. The legion builds a ramp.', [
  ch('Work on the ramp under fire', 'fitness', 55, 'The ramp reached the wall and the town fell.', { valour: 2, plunder: 1 }, 'Slingers on the walls.', { hp: -12, slain: 0.05 }),
  holdLine,
]);

// the arena: three moments of a bout
c('arena_r1', 'entrance', 'The Parade', 'The procession into the arena: the crowd roars, the editor of the games watches from his box. Your opponent, {name}, is a {opp}.', [
  ch('Play to the crowd', 'looks', 50, 'They liked you. Some are already chanting your name.', { pts: 1, fame: 1 }, 'They laughed at you.', { pts: -1 }),
  safe('Ignore them and study your man', 'You watched how he moved. He favours his left.', { pts: 0 }),
]);
c('arena_r1', 'beasts', 'Morning Beasts', 'Before the gladiators, the beast hunts. A leopard has escaped its handlers and is loose near the gate where you wait.', [
  ch('Help drive it back', 'confidence', 55, 'The crowd saw you do it.', { pts: 1, fame: 1 }, 'Claws across your arm.', { hp: -8 }),
  safe('Stay behind the gate', 'The handlers dealt with it.', {}),
]);
c('arena_r1', 'oath', 'The Salute', 'Before the fight you face the editor’s box. Your lanista {boss} has bet on you.', [
  ch('Salute boldly and promise blood', 'confidence', 50, 'A roar went up.', { pts: 1 }, 'Your voice cracked.', { pts: -1 }),
  safe('Salute and keep your mouth shut', 'You saved your breath.', {}),
]);
c('arena_r2', 'clash', 'The First Clash', '{name} comes at you fast, testing your guard.', [
  ch('Meet him head on', 'skill', 50, 'You drove him back and drew blood.', { pts: 2 }, 'He got under your shield.', { pts: -2, hp: -10 }),
  ch('Give ground and tire him', 'discipline', 50, 'He wore himself out chasing you.', { pts: 1 }, 'The crowd jeered at your caution.', { pts: -1 }),
]);
c('arena_r2', 'wound', 'First Blood', 'His blade opens a cut above your knee. The crowd shouts “Habet!” — he’s got him!', [
  ch('Fight through the pain', 'discipline', 55, 'You kept your feet and struck back.', { pts: 2, hp: -4 }, 'You stumbled.', { pts: -2, hp: -8 }),
  ch('Feint a fall and counter', 'smarts', 55, 'He fell for it. The crowd loved it.', { pts: 3 }, 'He didn’t fall for it.', { pts: -2, hp: -10 }),
]);
c('arena_r2', 'net', 'The Net', 'A net or a shield edge — he has you tangled and off balance.', [
  ch('Cut yourself free', 'fitness', 55, 'Free, and angry.', { pts: 1 }, 'You went down.', { pts: -3, hp: -8 }),
  ch('Pull him in close', 'skill', 55, 'Close in, where you are stronger.', { pts: 2 }, 'His dagger found you.', { pts: -2, hp: -12 }),
]);
c('arena_r2', 'tired', 'The Long Middle', 'Both of you are tiring. The referee separates you for water.', [
  ch('Press him before he recovers', 'fitness', 55, 'You caught him still drinking.', { pts: 2 }, 'You were the one who ran out of breath.', { pts: -2 }),
  safe('Take the water and wait', 'A breath, then back to it.', {}),
]);
c('arena_r3', 'finish', 'The Moment', 'One of you is going to fall. The crowd is on its feet.', [
  ch('Go for the decisive blow', 'skill', 55, 'He went down and raised a finger to ask for mercy. You won.', { pts: 2, ko: 'win' }, 'He was faster. You are on the sand.', { pts: -2, ko: 'loss', hp: -12, slain: 0.08 }),
  ch('Disarm him — a clean win', 'smarts', 60, 'His sword went flying. The crowd went mad.', { pts: 3, ko: 'win', fame: 2 }, 'He kept hold and you overreached.', { pts: -2, hp: -8 }),
  safe('Fight on, carefully', 'Neither of you could finish it.', {}),
]);
c('arena_r3', 'crowd', 'The Crowd Decides', 'You stand over him. The editor looks to the crowd before deciding his fate — but the fight is not over until he yields.', [
  ch('Press until he yields', 'discipline', 50, 'He laid down his shield. You won.', { pts: 1, ko: 'win' }, 'He came up off the sand at you.', { pts: -2, hp: -10 }),
  ch('Show off for the crowd first', 'looks', 55, 'They adored it. He yielded.', { pts: 2, ko: 'win', fame: 2 }, 'He used the moment to strike.', { pts: -3, hp: -12, slain: 0.05 }),
]);
c('arena_r3', 'desperate', 'Desperate', 'You are bleeding and he knows it.', [
  ch('One last attack', 'fitness', 60, 'Somehow it landed. He yielded.', { pts: 3, ko: 'win', fame: 2 }, 'It didn’t. You are down.', { ko: 'loss', hp: -14, slain: 0.1 }),
  safe('Raise your finger and ask for mercy', 'You yielded. Now the crowd will decide.', { ko: 'loss', pts: 1 }),
]);

// ---------------------------------------------------------------- a day running your zoo or museum
// rep = the venue's reputation, welfare = the animals' welfare, bizCash = the venue's bank account (USD)
c('zoo_day', 'escape', 'Escape!', 'A keeper left a gate unlatched. One of the {opp} is loose among the visitors.', [
  ch('Clear the area and talk the keepers through a calm recapture', 'discipline', 55, 'Back in the enclosure in twenty minutes. Nobody hurt; the papers called it “textbook”.', { rep: 4 }, 'Panic, a stampede, a broken arm — and it’s on the news.', { rep: -10, bizCash: -20000 }),
  ch('Call the police firearms team', 'none', 0, 'Safe — but the animal was shot, and the public mourned it.', { rep: -6, welfare: -6, karma: -3 }),
]);
c('zoo_day', 'sick', 'A Sick Animal', 'The vets think one of the {opp} has a serious infection. Treatment means flying in a specialist.', [
  safe('Pay for the specialist', 'Expensive, but the animal pulled through.', { bizCash: -15000, welfare: 6, karma: 2 }),
  ch('Let the staff vet try first', 'smarts', 55, 'It worked. Your vet is better than you knew.', { welfare: 3 }, 'Too late. The animal died.', { welfare: -6, rep: -3, hap: -4 }),
]);
c('zoo_day', 'birth', 'A Birth', 'One of the {opp} has given birth overnight. The keepers want to keep it quiet for a few weeks.', [
  safe('Let mother and baby settle in peace', 'Six weeks later you announced it. Visitors queued.', { welfare: 4, rep: 4 }),
  ch('Announce it now with a naming competition', 'confidence', 50, 'A national news story — and the mother coped fine.', { rep: 8, bizCash: 30000 }, 'The crowds stressed the mother; the keepers are furious.', { welfare: -8, rep: 2 }),
]);
c('zoo_day', 'protest', 'Protesters at the Gate', 'Animal-rights activists are blocking the entrance with banners about captivity.', [
  ch('Invite their leaders in to see your conservation work', 'smarts', 55, 'They left with grudging respect — and one asked about volunteering.', { rep: 5 }, 'They filmed everything they didn’t like.', { rep: -6 }),
  safe('Let them protest and keep the side gate open', 'A quiet day for takings.', { bizCash: -8000 }),
]);
c('zoo_day', 'school', 'A School Visit', 'Sixty seven-year-olds, four teachers and one child who has climbed onto the wall of the {opp} enclosure.', [
  ch('Get him down with a fish and a joke', 'looks', 45, 'He got down. His teachers applauded, more or less.', { rep: 3 }, 'He fell — luckily onto the grass on your side. He’s fine; the teacher is not.', { rep: -4 }),
  safe('Shout for a keeper', 'A keeper lifted him down. Lecture delivered.', {}),
]);
c('zoo_day', 'inspection', 'The Licensing Inspector', 'An unannounced inspection. She is looking hard at enclosure sizes and records.', [
  ch('Walk her round yourself', 'confidence', 50, 'A clean report.', { rep: 3 }, 'A list of improvements, with deadlines.', { rep: -4, bizCash: -25000 }),
  ch('Show her the records first', 'discipline', 55, 'Your paperwork was immaculate. She left early.', { rep: 4 }, 'The records had gaps. She noticed.', { rep: -5 }),
]);
c('zoo_day', 'keeper', 'A Keeper Is Hurt', 'A keeper was bitten while cleaning the {opp} enclosure. Not badly — this time.', [
  safe('Close the enclosure and review procedures', 'The new two-person rule slowed things down and kept everyone safe.', { bizCash: -5000, rep: 1 }),
  ch('Keep things running and talk to the keeper later', 'discipline', 60, 'It was a one-off.', {}, 'It happened again a month later. The union got involved.', { rep: -6, bizCash: -15000 }),
]);
c('zoo_day', 'sponsor', 'A Sponsor', 'An oil company wants to sponsor the new conservation centre — with its name on the door.', [
  safe('Take the money', 'The centre was built. Some visitors grumbled about the logo.', { bizCash: 80000, rep: -3 }),
  safe('Decline politely', 'You found a smaller, quieter donor.', { bizCash: 20000, rep: 2 }),
]);

c('museum_day', 'forgery', 'A Doubtful Piece', 'A visiting professor has quietly told you she thinks {opp} is not what the label says.', [
  ch('Commission an independent analysis', 'smarts', 50, 'It was genuine. Her paper about it brought visitors.', { rep: 4 }, 'It was a fake. You took it down before anyone else noticed.', { rep: -3 }),
  safe('Thank her and do nothing', 'You hope she doesn’t publish.', { rep: -1 }),
]);
c('museum_day', 'loan', 'A Loan Request', 'A famous museum abroad wants to borrow {opp} for a blockbuster exhibition.', [
  safe('Lend it for a fee', 'Your piece toured the world with your museum’s name on the label.', { bizCash: 40000, rep: 5 }),
  safe('Keep it here', 'Your visitors still get to see it.', {}),
]);
c('museum_day', 'donor', 'A Bequest', 'An elderly collector wants to leave you her collection — on condition it is never split up or stored away.', [
  ch('Accept and promise a permanent gallery', 'confidence', 45, 'A whole new gallery. The papers loved her story.', { rep: 6, bizCash: -20000 }, 'Her family contested the will. Lawyers’ fees.', { bizCash: -30000 }),
  safe('Decline the conditions', 'She left it to a rival museum.', {}),
]);
c('museum_day', 'child', 'A Small Hand', 'A child has touched a 400-year-old painting. Now an alarm is ringing and a parent is shouting at a guard.', [
  ch('Calm everyone down and check the painting yourself', 'discipline', 50, 'No harm done. The family left with free membership.', { rep: 2 }, 'A smudge — the conservators will need weeks.', { bizCash: -12000 }),
  safe('Leave it to security', 'Security handled it. Briskly.', { rep: -1 }),
]);
c('museum_day', 'gala', 'The Gala Dinner', 'Your annual fundraising dinner: millionaires, a minister and canapés under the dinosaur.', [
  ch('Give a speech about the museum’s future', 'confidence', 55, 'Pledges flooded in.', { bizCash: 120000, rep: 3 }, 'The minister left early. So did the money.', { bizCash: 20000 }),
  safe('Let the director speak', 'A pleasant evening and some useful pledges.', { bizCash: 50000 }),
]);
c('museum_day', 'leak', 'Water in the Gallery', 'A pipe has burst above the textiles gallery.', [
  ch('Lead the evacuation of the collection yourself', 'fitness', 50, 'Every piece out before the ceiling came down.', { rep: 3 }, 'Two pieces were damaged.', { rep: -3, bizCash: -40000 }),
  safe('Close the gallery and call the insurers', 'The insurers paid out. Slowly.', { bizCash: -10000 }),
]);
c('museum_day', 'return', 'A Return Request', 'A community overseas has formally asked for one of your pieces to be returned to them.', [
  safe('Open talks and offer to return it', 'A ceremony, a partnership, and a lot of goodwill.', { rep: 6, karma: 6 }),
  ch('Refuse, citing your legal title', 'confidence', 55, 'The story faded.', {}, 'The story did not fade.', { rep: -8 }),
]);
c('museum_day', 'night', 'Late Opening', 'You could open late on Fridays with music and a bar.', [
  ch('Try it', 'looks', 45, 'Queues of twenty-somethings who had never been before.', { bizCash: 25000, rep: 3 }, 'A wine glass met a vitrine.', { bizCash: -8000 }),
  safe('Keep to normal hours', 'Quiet, and fine.', {}),
]);

// ---------------------------------------------------------------- Viking Life: raids, voyages, the Varangian Guard
// Cash on these cards is grams of silver; {boss} is the ship’s captain, {co} a shipmate from home.
c('vik_sea', 'storm', 'Storm on the Open Sea', 'Three days out the sky turns green. The waves are higher than the mast and the ship is taking water.', [
  ch('Bail until your arms give out', 'fitness', 50, 'You bailed all night. The ship lived; so did you.', { valour: 1 }, 'A wave took you over the side. {co} caught your belt.', { hp: -10, slain: 0.04 }),
  ch('Help the steersman read the swell', 'smarts', 55, 'You kept her head to the waves. {boss} gave you his own cloak.', { valour: 1 }, 'You read it wrong and the yard cracked.', { hp: -6 }),
]);
c('vik_sea', 'becalmed', 'Becalmed', 'No wind for six days. The water is going green in the casks and men are quarrelling.', [
  ch('Row in shifts and keep the men singing', 'confidence', 50, 'You rowed into a breeze on the seventh day.', { co: 4 }, 'A fight broke out over the water. Knives.', { hp: -8 }),
  safe('Sit it out and ration the water', 'Thirsty, sullen, alive.', { hp: -3 }),
]);
c('vik_sea', 'landfall', 'Landfall', 'Land in the fog — but whose? The captain wants someone to go ashore and look.', [
  ch('Go ashore alone', 'discipline', 50, 'A friendly harbour. You came back with fresh water and news.', { valour: 1 }, 'Locals with spears. You ran for it.', { hp: -6 }),
  safe('Wait for the fog to lift', 'It lifted. It was the coast you wanted.', {}),
]);
c('vik_sea', 'rival', 'Another Ship', 'A longship is closing fast with shields along her side. They are not from your fjord.', [
  ch('Turn and fight them', 'skill', 55, 'You took their ship and their silver.', { valour: 2, plunder: 1 }, 'They were better than you.', { hp: -14, slain: 0.08 }),
  ch('Out-row them', 'fitness', 50, 'You left them behind by nightfall.', {}, 'They caught you and took a toll in silver.', { cash: -60 }),
]);
c('vik_sea', 'omen', 'An Omen', 'A raven has landed on the stern-post. The men are muttering about Odin.', [
  ch('Shout that Odin is with us', 'confidence', 45, 'The men cheered and rowed like madmen.', { co: 3, hap: 3 }, 'The raven flew off the wrong way. Nobody spoke for a day.', { hap: -4 }),
  safe('Throw it a scrap of fish', 'It ate, and flew off towards land. Good enough.', {}),
]);

c('vik_raid', 'church', 'The Church on the Shore', 'A stone church by the sea. The monks are running with the altar silver.', [
  ch('Run them down', 'fitness', 50, 'Silver, gold and a jewelled book-cover.', { plunder: 2, karma: -5 }, 'They got into the round tower and pulled the ladder up.', {}),
  safe('Take what is left in the church', 'Candlesticks and a bell. Better than nothing.', { plunder: 1, karma: -3 }),
]);
c('vik_raid', 'village', 'The Village', 'The village men are forming up with spears and farm tools in front of their houses.', [
  ch('Charge them in a shield wall', 'skill', 50, 'They broke and ran. The village was yours.', { valour: 2, plunder: 1 }, 'A farmer’s spear found the gap in your shield.', { hp: -14, slain: 0.06 }),
  ch('Demand a ransom to leave them alone', 'confidence', 55, 'They paid in silver and cattle to see you go.', { plunder: 1, karma: 2 }, 'They called your bluff.', { hp: -6 }),
]);
c('vik_raid', 'berserk', 'The Berserks', 'Two of the crew are working themselves into a frenzy, biting their shields.', [
  ch('Go in with them', 'confidence', 60, 'Nobody stood against you. The skalds will remember it.', { valour: 3, fame: 2 }, 'You took a wound you never felt until afterwards.', { hp: -18, slain: 0.08 }),
  safe('Let them go first', 'They cleared the way. You followed.', { valour: 1 }),
]);
c('vik_raid', 'captives', 'The Captives', 'The crew have rounded up villagers to sell at the slave market in Dublin. A girl is screaming for her mother.', [
  ch('Talk the captain into letting them go', 'confidence', 60, 'He laughed — then let them go. “Your share is smaller, then.”', { karma: 8, cash: -40 }, 'He laughed and didn’t.', { hap: -6, karma: 2 }),
  safe('Say nothing', 'It is the way of the world. It doesn’t feel like it.', { karma: -6, hap: -3 }),
]);
c('vik_raid', 'horses', 'Horses', 'The army needs horses to move inland. There is a stud farm a day’s ride away.', [
  ch('Lead the horse raid', 'fitness', 50, 'Forty horses. You ride now, like a lord.', { valour: 1, plunder: 1 }, 'You were kicked by a stallion.', { hp: -8 }),
  safe('Stay with the ships', 'Someone has to guard the ships.', {}),
]);
c('vik_raid', 'winter', 'Wintering Over', 'The army will winter here in a fortified camp instead of going home.', [
  ch('Stay the winter', 'discipline', 50, 'A hard winter, but you were there for the spring campaign.', { valour: 1, plunder: 1 }, 'Fever in the camp.', { hp: -12 }),
  safe('Go home with the autumn ships', 'Home for Yule with what you had.', {}),
]);

const vnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('vik_named', id, title, text, choices);
const shieldWall = safe('Stay in the shield wall', 'You held your place and lived.', {});
vnamed('monastery', 'The Monastery', 'A great monastery in Ireland: high crosses, a round tower, and the treasures of three counties hidden inside.', [
  ch('Storm the round tower', 'fitness', 55, 'You burned them out. The shrine was solid silver.', { valour: 2, plunder: 2, karma: -4 }, 'Stones from the tower.', { hp: -14, slain: 0.06 }),
  ch('Take the abbot for ransom', 'smarts', 50, 'His people paid a fortune in silver to get him back.', { plunder: 2 }, 'The Irish king arrived first.', { hp: -10 }),
  shieldWall,
]);
vnamed('york', 'Jorvik, 867', 'The Northumbrians have patched up their quarrel and are storming the walls the army took from them.', [
  ch('Hold the broken wall', 'skill', 55, 'They died in the breach. Both their kings fell.', { valour: 3, plunder: 2 }, 'You were dragged down in the press.', { hp: -16, slain: 0.08 }),
  shieldWall,
]);
vnamed('paris', 'Before Paris, 885', 'Two fortified bridges block the Seine. The Franks are fighting hard from the towers.', [
  ch('Burn the bridge tower', 'confidence', 55, 'The tower burned — but Paris held. The Franks paid silver to see you leave.', { valour: 2, plunder: 2 }, 'Burning pitch from the walls.', { hp: -16, slain: 0.08 }),
  ch('Drag the ships overland past the bridges', 'fitness', 50, 'You took the ships on rollers and raided Burgundy instead.', { plunder: 2 }, 'A ship rolled onto your leg.', { hp: -10 }),
]);
vnamed('isles', 'The Western Isles', 'The Isles are full of Norse settlers now. The richest of them has not paid what he owes your chieftain.', [
  ch('Burn him in his hall', 'confidence', 50, 'He came out and paid, twice over.', { plunder: 2, karma: -4 }, 'His men were waiting.', { hp: -14, slain: 0.06 }),
  ch('Talk him into paying', 'smarts', 55, 'Silver, and a feast besides.', { plunder: 1, karma: 3 }, 'He laughed you out of the hall.', { hap: -4 }),
]);
vnamed('wends', 'The Wendish Coast', 'A trading town of the Wends behind a palisade, with a temple of their many-headed god.', [
  ch('Storm the palisade', 'fitness', 55, 'The town fell. The temple treasure was yours.', { valour: 2, plunder: 2 }, 'The Wends fought like wolves.', { hp: -16, slain: 0.08 }),
  shieldWall,
]);
vnamed('maldon', 'Maldon, 991', 'The English ealdorman Byrhtnoth has let your army cross the causeway to fight fairly on the mainland — a proud mistake.', [
  ch('Cut your way to Byrhtnoth', 'skill', 60, 'He fell, and his hearth-troop died around him. Then the English king paid the Danegeld.', { valour: 3, plunder: 3 }, 'His hearth-troop fought to the last man — and you nearly did.', { hp: -16, slain: 0.08 }),
  shieldWall,
]);
vnamed('stamford', 'Stamford Bridge, 1066', 'You left your mail on the ships in the summer heat. Now the English king’s army is coming over the hill.', [
  ch('Hold the bridge alone like the giant of the sagas', 'fitness', 70, 'You held them for an hour. The English needed a spear from below the bridge to get past you — and you lived.', { valour: 4 }, 'They came under the bridge.', { hp: -22, slain: 0.3 }),
  ch('Run for the ships and your mail', 'fitness', 50, 'You came back armoured — too late to save the king, in time to save yourself.', {}, 'They caught you on the road.', { hp: -16, slain: 0.15 }),
  ch('Form the shield ring around the king', 'discipline', 55, 'The king fell with an arrow in his throat. You carried his body to the ships.', { valour: 2 }, 'The ring broke.', { hp: -18, slain: 0.2 }),
]);
vnamed('vinland', 'Vinland', 'A land of tall trees, wild grapes and salmon — and the Skrælings, who came in skin boats to trade, and then came back to fight.', [
  ch('Trade red cloth for furs', 'smarts', 50, 'A cargo of furs and timber worth a fortune in Greenland.', { plunder: 2 }, 'A bull charged out of the woods and the Skrælings fled — then came back angry.', { hp: -8 }),
  ch('Explore further south', 'fitness', 55, 'You found the grapes Leif spoke of.', { valour: 1, plunder: 1 }, 'An arrow from the trees.', { hp: -14, slain: 0.08 }),
]);
vnamed('kleidion', 'Kleidion, 1014', 'The emperor Basil is fighting the Bulgarians in a mountain pass. The Guard is sent round the mountain to take them from behind.', [
  ch('Lead the climb', 'fitness', 60, 'The Bulgarian army broke. The emperor gave the Guard gold by the handful.', { valour: 3, plunder: 3 }, 'You fell on the mountainside.', { hp: -16, slain: 0.06 }),
  shieldWall,
]);
vnamed('sicily', 'Sicily, 1038', 'With George Maniakes and Harald Sigurdsson against the Saracens. A town will not surrender.', [
  ch('Try Harald’s trick: fake a funeral to get inside', 'smarts', 55, 'The gates opened for a coffin. The town was taken.', { valour: 2, plunder: 3 }, 'They didn’t fall for it.', { hp: -10 }),
  shieldWall,
]);

c('vik_after', 'share', 'The Share-Out', 'On the beach the plunder is heaped up and divided: the captain first, then shares by the oar.', [
  safe('Take your share', 'Hack-silver, an arm-ring, a good cloak.', { plunder: 1 }),
  ch('Argue for a bigger share', 'confidence', 55, 'You got it. Nobody wanted to argue back.', { plunder: 2 }, 'You lost the argument and some teeth.', { hp: -6 }),
]);
c('vik_after', 'wounded', 'The Wounded', '{co} has a gash in the thigh that won’t stop bleeding.', [
  ch('Bind it and get him to the ship', 'smarts', 45, '{co} lived and swore brotherhood with you.', { co: 15, karma: 5 }, '{co} died on the beach.', { hap: -10 }),
  safe('Leave him to the others', 'They got him to the ship, barely.', { co: -6 }),
]);
c('vik_after', 'drink', 'The Victory Feast', 'The ale is flowing and the boasting has started.', [
  ch('Make a boast you will have to keep', 'confidence', 50, 'The hall roared. You’re known now.', { fame: 2, valour: 1 }, 'You boasted too much. Now you have to do it.', { hap: -3 }),
  safe('Drink and listen', 'A good night. A bad morning.', { hp: -2, hap: 4 }),
]);

c('vik_trade', 'haggle', 'The Haggle', 'A Frisian merchant wants your furs, and is pretending he doesn’t.', [
  ch('Hold out for a good price', 'smarts', 50, 'He paid your price in the end — with a sigh you didn’t believe.', { cash: 120 }, 'He walked away and you sold to someone else for less.', { cash: -30 }),
  safe('Take his first offer', 'A fair enough trade.', { cash: 40 }),
]);
c('vik_trade', 'scales', 'The Scales', 'You weigh his silver on your folding scales. His weights look… light.', [
  ch('Use your own weights and say so', 'confidence', 50, 'He laughed, and paid in full.', { cash: 60 }, 'He took offence. Knives came out.', { hp: -8 }),
  safe('Say nothing', 'You were short by a few grams. You will remember his face.', { cash: -20 }),
]);
c('vik_trade', 'pirates', 'Pirates', 'Wendish pirates on the way home, with more men than you.', [
  ch('Fight', 'skill', 55, 'You beat them off and took their ship’s cargo.', { valour: 2, cash: 100 }, 'They took half your cargo.', { hp: -10, cash: -120 }),
  safe('Pay them off', 'They took a tenth of your silver and let you go.', { cash: -80 }),
]);
c('vik_trade', 'silk', 'Silk from Serkland', 'A Rus trader has silk from the lands of the Arabs, and a sword from the Franks. You can afford one.', [
  ch('Buy the silk to sell at home', 'smarts', 50, 'Your wife — or your rival’s wife — will pay anything for it.', { cash: 160 }, 'The colour ran in the first rain.', { cash: -60 }),
  ch('Buy the Ulfberht sword', 'smarts', 55, 'A real Ulfberht. You could cut through mail with it.', { cash: -120, valour: 1 }, 'A fake, with the name spelled wrong.', { cash: -120 }),
]);
c('vik_trade', 'toll', 'The King’s Toll', 'The king’s reeve at the market wants a toll on everything you sell.', [
  safe('Pay it', 'Honest, and poorer.', { cash: -30 }),
  ch('Sell outside the town at night', 'discipline', 55, 'No toll, no trouble.', { cash: 20 }, 'Caught. Fined double.', { cash: -70 }),
]);

c('vik_guard', 'palace', 'The Great Palace', 'You stand guard in halls of gold and marble. The empress’s chamberlain is plotting something, and you have heard it.', [
  ch('Tell the captain of the Guard', 'confidence', 55, 'The plot was stopped. The emperor sent you a purse of gold.', { valour: 2, cash: 300 }, 'The chamberlain had friends. You were posted to the frontier.', { hp: -6 }),
  safe('Keep your mouth shut', 'Guardsmen who know nothing live longer.', {}),
]);
c('vik_guard', 'hippodrome', 'The Hippodrome', 'The Blues and the Greens are rioting after the races and the Guard is sent in.', [
  ch('Clear the stands with your axe', 'skill', 50, 'Order restored. The emperor noticed.', { valour: 1, cash: 80 }, 'A thrown stone.', { hp: -10 }),
  safe('Hold the gate', 'The riot burned itself out.', {}),
]);
c('vik_guard', 'polutasvarf', 'Palace-Plundering', 'The emperor has died. By custom the Guard may take what it can carry from the treasury before the new emperor arrives.', [
  ch('Fill your shirt with gold', 'fitness', 45, 'You came out clinking.', { cash: 600, plunder: 1 }, 'Someone bigger got there first.', { cash: 80 }),
  safe('Take only a little', 'Enough, and no enemies.', { cash: 200 }),
]);

// ---------------------------------------------------------------- a day running your hotel or airline
c('hotel_day', 'complaint', 'The Complaint', 'The guest in {opp} says the room is noisy, the shower is cold and the minibar was empty. He wants a refund — and he writes reviews.', [
  ch('Upgrade him to a suite yourself', 'looks', 45, 'He left a five-star review mentioning you by name.', { rep: 4, bizCash: -800 }, 'He took the suite and still wrote a one-star review.', { rep: -3, bizCash: -800 }),
  safe('Offer a free breakfast', 'He grumbled and ate three croissants.', { bizCash: -60 }),
]);
c('hotel_day', 'wedding', 'The Wedding', 'A three-hundred-guest wedding in the ballroom tonight. The cake has arrived — on its side.', [
  ch('Rescue it with the pastry chef', 'smarts', 50, 'Nobody ever knew. The bride cried happy tears.', { rep: 5, bizCash: 2000 }, 'The bride cried unhappy tears.', { rep: -6, bizCash: -5000 }),
  safe('Confess and order an emergency replacement', 'Honest, expensive, forgiven.', { bizCash: -3000, rep: 1 }),
]);
c('hotel_day', 'inspector', 'The Star Inspector', 'You suspect the quiet woman at table six is from the hotel rating guide.', [
  ch('Make sure everything is perfect without letting on', 'discipline', 55, 'Your rating went up.', { rep: 6 }, 'The waiter dropped soup in her lap.', { rep: -6 }),
  safe('Treat her like any other guest', 'A fair report: no better, no worse.', {}),
]);
c('hotel_day', 'celebrity', 'A Famous Guest', 'A pop star has checked in under a fake name. Photographers are gathering outside.', [
  ch('Smuggle her out through the kitchens', 'discipline', 50, 'She tweeted that it was the best hotel in the country.', { rep: 8 }, 'A photographer was waiting by the bins.', { rep: -2 }),
  safe('Tip off a friendly journalist', 'Great publicity. She will never come back.', { rep: 2, karma: -4 }),
]);
c('hotel_day', 'leak', 'The Flood', 'A bath overflowed on the fourth floor. Water is coming through the ceiling of the restaurant.', [
  ch('Move dinner service to the lobby with candles', 'confidence', 50, 'Guests loved it. “So romantic.”', { rep: 3 }, 'Chaos. Several guests left without paying.', { bizCash: -2500 }),
  safe('Close the restaurant for the night', 'Lost takings, but no disasters.', { bizCash: -1500 }),
]);
c('hotel_day', 'staff', 'Short-Staffed', 'Half the housekeepers are off sick and a coach party arrives at two.', [
  ch('Make beds yourself alongside the staff', 'fitness', 45, 'Every room was ready at two. The staff will remember.', { rep: 2 }, 'Room 312 was missed. The coach party noticed.', { rep: -2 }),
  safe('Pay agency staff double', 'Expensive, and done.', { bizCash: -1200 }),
]);

c('airline_day', 'ash', 'The Ash Cloud', 'A volcano has erupted and an ash cloud is drifting across the route to {opp}. The authorities have not closed the airspace — yet.', [
  safe('Cancel the flights', 'Thousands stranded, angry, and safe.', { bizCash: -400000, rep: 1 }),
  ch('Fly round the edge of the cloud', 'smarts', 60, 'Your planes got through while rivals stayed on the ground.', { bizCash: 300000, rep: 3 }, 'An engine ingested ash and flamed out; the crew restarted it. The regulators were furious.', { rep: -12, bizCash: -800000 }),
]);
c('airline_day', 'delay', 'The Delay', 'The evening flight to {opp} is six hours late and a passenger is filming the queue at the desk.', [
  ch('Go to the gate yourself and apologise', 'looks', 50, 'The video of you handing out pizzas went viral — in a good way.', { rep: 5, bizCash: -3000 }, 'You were filmed being shouted at.', { rep: -4 }),
  safe('Issue meal vouchers', 'Standard, forgettable.', { bizCash: -6000 }),
]);
c('airline_day', 'strike', 'Strike Ballot', 'The pilots’ union has balloted for a strike over rosters. Talks are at the airport hotel.', [
  ch('Sit in on the talks yourself', 'confidence', 55, 'A deal by midnight. No strike.', { rep: 2, bizCash: -150000 }, 'You said the wrong thing. The strike went ahead.', { rep: -8, bizCash: -900000 }),
  safe('Give them what they want', 'Expensive, and peace for a year.', { bizCash: -500000 }),
]);
c('airline_day', 'fault', 'A Fault', 'An engineer reports a hydraulic warning on the first flight to {opp}. It is probably a sensor.', [
  safe('Ground the plane until it’s fixed', 'It was a sensor. You were right to check.', { bizCash: -60000, rep: 1 }),
  ch('Let it fly after a quick check', 'smarts', 70, 'It was a sensor.', {}, 'It was not a sensor. The plane turned back with smoke in the cabin. Nobody was hurt.', { rep: -15, bizCash: -500000, karma: -4 }),
]);
c('airline_day', 'slots', 'Airport Slots', 'A failing rival is selling its take-off slots at the busiest airport in the region.', [
  ch('Bid hard', 'smarts', 50, 'You got the slots. They are worth a fortune.', { bizCash: -2000000, rep: 4 }, 'You overpaid badly.', { bizCash: -4000000 }),
  safe('Stay out of it', 'A rival got them.', {}),
]);
c('airline_day', 'passenger', 'The Unruly Passenger', 'A drunk passenger on the flight to {opp} is trying to open the door. The captain wants to divert.', [
  safe('Back the captain', 'Diverted, removed, banned for life.', { bizCash: -40000, rep: 2 }),
  ch('Let the crew restrain him and carry on', 'discipline', 55, 'The crew handled it perfectly.', { rep: 3 }, 'Footage of the struggle was all over the news.', { rep: -6 }),
]);

// ============================================================ CLASSICAL ATHENS (from 480 BC)
// ---- the fleet: 170 rowers to a trireme, three banks of oars
c('gk_sea', 'stroke', 'The Stroke', 'The flute-player sets the beat and 170 men pull together. The ram needs speed — and you are on the lowest bank, in the dark, with the man above you sweating onto your head.', [
  ch('Keep perfect time', 'discipline', 45, 'The ship flew. The trierarch praised the whole bank.', { valour: 1 }, 'You caught a crab and the oar hit your ribs.', { hp: -6 }),
  safe('Pull and pray', 'A long day. Your hands are raw.', { hp: -2 }),
]);
c('gk_sea', 'beach', 'Beaching for the Night', 'Triremes have no room to sleep or cook. Every evening the fleet runs up on a beach — and tonight the beach belongs to someone else.', [
  ch('Go ashore first with the marines', 'fitness', 50, 'You cleared the beach; dinner was stolen goats.', { valour: 1, plunder: 1 }, 'Slingers in the rocks.', { hp: -10 }),
  safe('Stay with the ship', 'You slept on the shingle under the hull.', {}),
]);
c('gk_sea', 'storm', 'A Storm off the Cape', 'The wind has got up off the headland and the steersman cannot hold her. Waves are coming over the outrigger.', [
  ch('Bail and row for the lee', 'fitness', 55, 'You made the shelter of the bay as the mast went over the side.', { valour: 1 }, 'The ship broached. You clung to the wreckage until morning.', { hp: -14, slain: 0.05 }),
  safe('Do what the steersman shouts', 'You came through, soaked and sick.', { hp: -3 }),
]);
c('gk_sea', 'diekplous', 'The Breakthrough', 'The enemy line is drawn up in front of you. The trierarch wants to dash through a gap, turn, and ram them from behind.', [
  ch('Give everything on the sprint', 'fitness', 55, 'Through the gap, round, and the ram went into her stern. The enemy ship began to sink.', { valour: 2, plunder: 1 }, 'They closed the gap and sheared your oars.', { hp: -10 }),
  safe('Hold the stroke steady', 'Your ship held its place in the line.', {}),
]);
// ---- the phalanx: bronze, eight deep
c('gk_land', 'march', 'The March to the Border', 'Three days’ food in your bag, your shield carried by a slave or on your own back, along the road to the frontier forts.', [
  ch('Carry your own shield all the way', 'fitness', 40, 'Your file-leader noticed.', { valour: 1 }, 'Blisters, and a twisted ankle.', { hp: -4 }),
  safe('March and grumble with the rest', 'A long dusty road.', {}),
]);
c('gk_land', 'omens', 'The Omens', 'The army is drawn up but the seer says the sacrifices are not good. The enemy is in plain sight.', [
  safe('Wait for good omens', 'The third goat’s liver was perfect. Everyone breathed again.', {}),
  ch('Grumble that the seer is in the enemy’s pay', 'confidence', 50, 'The men laughed; the general ordered another sacrifice.', {}, 'The general had you flogged for impiety.', { hp: -6 }),
]);
c('gk_land', 'othismos', 'The Push', 'The two phalanxes have met shield to shield. It is a shoving match now, eight ranks deep, and the man behind has his shield in your back.', [
  ch('Drive forward with your shield', 'fitness', 55, 'Their line bent, then broke.', { valour: 2, plunder: 1 }, 'You went down under the feet.', { hp: -14, slain: 0.05 }),
  ch('Keep your shield over the man on your left', 'discipline', 45, 'Your line held together, and that is what wins.', { valour: 1 }, 'A gap opened beside you.', { hp: -10 }),
]);
c('gk_land', 'rout', 'The Rout', 'The line on your right has broken and men are running. Running is how most hoplites die.', [
  ch('Walk back slowly, shield up, facing them', 'confidence', 55, 'Nobody chased a man who looked that dangerous — Socrates did the same at Delium.', { valour: 2 }, 'Their cavalry caught you in the open.', { hp: -16, slain: 0.08 }),
  safe('Throw away your shield and run', 'You lived. The comic poets have a word for men who throw away their shields.', { hap: -6 }),
]);
// ---- the named battles of Athens
const gnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('gk_named', id, title, text, choices);
const holdShield = safe('Hold your place', 'You did your duty and lived.', {});
gnamed('salamis', 'Salamis, 480 BC', 'Dawn in the narrows. Themistocles tricked the Persian king into attacking here, where his huge fleet has no room. The Persian ships come on in a crowd; Xerxes is watching from a golden throne on the shore.', [
  ch('Row for the Persian line and ram', 'fitness', 55, 'Their ships fouled each other in the narrows. By evening the sea was covered in wreckage, and Greece was saved.', { valour: 3, plunder: 2 }, 'A Phoenician ram struck your ship amidships.', { hp: -16, slain: 0.06 }),
  holdShield,
]);
gnamed('plataea', 'Plataea, 479 BC', 'The Persian army and its Greek allies, under Mardonius. The Spartans hold the right; you hold the left against the Thebans who went over to Persia.', [
  ch('Push into the Theban line', 'fitness', 55, 'The Thebans broke; the Spartans killed Mardonius. The Persians will never come back.', { valour: 3, plunder: 3 }, 'Theban spears.', { hp: -14, slain: 0.05 }),
  holdShield,
]);
gnamed('eurymedon', 'The Eurymedon, 466 BC', 'Cimon has caught the Persian fleet at the mouth of a river in Pamphylia. He means to win at sea and on land on the same day.', [
  ch('Land and charge the Persian camp', 'fitness', 55, 'Two victories in one day. Cimon’s name is everywhere.', { valour: 3, plunder: 3 }, 'You were wounded on the beach.', { hp: -12 }),
  holdShield,
]);
gnamed('egypt', 'Prosopitis, 454 BC', 'Six years in Egypt helping a rebel against Persia. Now the Persians have drained the river channel around your island and your ships are stranded in the mud.', [
  ch('Break out across the desert to Cyrene', 'fitness', 65, 'A handful of you reached the Greek cities of Libya. Most of the expedition is gone.', { valour: 1 }, 'The desert.', { hp: -24, slain: 0.25 }),
  safe('Burn the ships and fight on', 'Eighteen months besieged. You were among the few allowed to leave.', { hp: -16, hap: -8 }),
]);
gnamed('tanagra', 'Tanagra, 457 BC', 'A Spartan army is on its way home through Boeotia. Athens has marched out to stop it. Cimon, ostracised, asked to fight in the ranks and was refused.', [
  ch('Stand firm against the Spartans', 'discipline', 55, 'Hard fighting all day. The Spartans won, but only just — and went home.', { valour: 2 }, 'The Thessalian cavalry changed sides in the middle of the battle.', { hp: -14, slain: 0.06 }),
  holdShield,
]);
gnamed('coronea', 'Coronea, 447 BC', 'The army is marching home from Boeotia when the exiles ambush it near Coronea.', [
  ch('Fight your way out', 'fitness', 55, 'You got away. Many were captured — and Athens gave up Boeotia to get them back.', { valour: 1 }, 'Captured.', { hp: -10, hap: -8 }),
  holdShield,
]);
gnamed('samos', 'Before Samos, 440 BC', 'Pericles himself commands the fleet against rebel Samos. The siege drags on for nine months.', [
  ch('Board the Samian flagship', 'fitness', 55, 'Samos surrendered, pulled down its walls and paid for the war.', { valour: 2, plunder: 2 }, 'Thrown into the sea.', { hp: -10 }),
  holdShield,
]);
gnamed('potidaea', 'The Siege of Potidaea, 432 BC', 'A cold winter in the siege lines in Thrace. Alcibiades was wounded in the battle; a short, ugly soldier called Socrates stood over him and saved his life.', [
  ch('Stand guard through the snow', 'discipline', 50, 'Two years later the starving town surrendered.', { valour: 1, plunder: 1 }, 'Frostbite.', { hp: -10 }),
  holdShield,
]);
gnamed('sphacteria', 'Sphacteria, 425 BC', 'Four hundred Spartans trapped on an island off Pylos. Light troops will shower them from the high ground; hoplites will press them from the front.', [
  ch('Climb to the high ground behind them', 'fitness', 55, 'The Spartans surrendered — 120 of them true Spartiates. All Greece is amazed.', { valour: 3, plunder: 1 }, 'They held the old fort for a whole day.', { hp: -12 }),
  holdShield,
]);
gnamed('delium', 'Delium, 424 BC', 'The Boeotians have caught the army on its way home from the temple it fortified. Their right wing is twenty-five shields deep.', [
  ch('Retreat in good order, facing them', 'confidence', 55, 'You walked away from the rout the way Socrates did. Nobody touched you.', { valour: 2 }, 'Their cavalry came over the hill.', { hp: -16, slain: 0.08 }),
  safe('Run for the hills', 'You reached Athens by night, shield and all.', { hap: -4 }),
]);
gnamed('amphipolis', 'Amphipolis, 422 BC', 'Cleon is outside Amphipolis, waiting for reinforcements. Brasidas is inside. The army starts to pull back along the road — side-on to the gates.', [
  ch('Turn and form up when the gates open', 'discipline', 60, 'Your company held. Cleon died running; Brasidas died winning.', { valour: 2 }, 'The sally caught you in column.', { hp: -14, slain: 0.07 }),
  holdShield,
]);
gnamed('mantinea', 'Mantinea, 418 BC', 'Athens and Argos against Sparta, in the plain of Mantinea. The Spartans advance slowly, to the sound of flutes.', [
  ch('Hold against the Spartan advance', 'discipline', 60, 'You held for a time. The day was lost, but you came home.', { valour: 2 }, 'The Spartan line rolled over yours.', { hp: -16, slain: 0.08 }),
  holdShield,
]);
gnamed('syracuse', 'Syracuse, 413 BC', 'The great harbour is blocked, the last sea battle lost. Forty thousand men are trying to march out overland, hunted by Syracusan cavalry, desperate for water.', [
  ch('Keep with Demosthenes’s column and fight', 'fitness', 65, 'You were among the few who slipped away to the Greek cities of the coast — and the very few who ever saw Athens again.', { valour: 2 }, 'At the river Assinarus.', { hp: -28, slain: 0.3 }),
  safe('Surrender with Nicias', 'Months in the stone quarries of Syracuse on half a pint of water a day. Some captives were freed for reciting Euripides. You were one of them.', { hp: -20, hap: -12 }),
]);
gnamed('cyzicus', 'Cyzicus, 410 BC', 'Alcibiades, back on the Athenian side, has lured the Spartan fleet out with a few ships while the rest wait behind the headland in the rain.', [
  ch('Spring the trap', 'fitness', 55, 'The whole Spartan fleet taken or sunk. Their dispatch home read: “Ships lost. Mindarus dead. Men starving. Don’t know what to do.”', { valour: 3, plunder: 3 }, 'Rammed in the confusion.', { hp: -12 }),
  holdShield,
]);
gnamed('arginusae', 'Arginusae, 406 BC', 'Athens melted down the golden statues of Victory and freed slaves to crew this fleet. Now it meets the Spartans off the islands.', [
  ch('Ram the Spartan admiral’s ship', 'fitness', 55, 'The greatest sea battle of the war — and won. Then the storm came, and the men in the water were left to drown.', { valour: 3, plunder: 2 }, 'Your ship was holed; you were in the water when the storm came.', { hp: -18, slain: 0.12 }),
  holdShield,
]);
gnamed('aegospotami', 'Aegospotami, 405 BC', 'The fleet has beached for its midday meal on an open shore, the men scattered looking for food. Lysander’s ships are coming across the straits at full speed.', [
  ch('Race back to your ship and launch', 'fitness', 60, 'Yours was one of the nine ships that got away with Konon.', { valour: 1 }, 'Captured on the beach. Lysander had the Athenian prisoners put to death.', { hp: -30, slain: 0.4 }),
  safe('Run inland', 'You walked for weeks to reach a friendly city.', { hp: -12, hap: -8 }),
]);
gnamed('nemea', 'The Nemea River, 394 BC', 'Athens, Thebes, Argos and Corinth against Sparta. As always, the Spartans drift to the right as they advance.', [
  ch('Wheel to meet their flank', 'discipline', 55, 'The allies won on their wing — and the Spartans won the battle.', { valour: 2 }, 'Caught by the Spartan wheel.', { hp: -14, slain: 0.06 }),
  holdShield,
]);
gnamed('lechaeum', 'Lechaeum, 390 BC', 'Iphicrates’s light troops — javelins and wicker shields — have caught a Spartan regiment marching in the open.', [
  ch('Throw and fall back, throw and fall back', 'fitness', 50, 'The Spartans could not catch you. Half the regiment fell. Nobody thought light troops could beat Spartans.', { valour: 3, plunder: 1 }, 'They caught you at the run.', { hp: -12 }),
  holdShield,
]);
gnamed('naxos', 'Naxos, 376 BC', 'Chabrias has brought the Spartan fleet to battle off Naxos — the first great Athenian victory at sea since the war.', [
  ch('Ram and back water, ram again', 'fitness', 55, 'Victory. The grain ships can come home safely.', { valour: 2, plunder: 2 }, 'Your ship was caught between two Spartans.', { hp: -12 }),
  holdShield,
]);
gnamed('mantinea2', 'Mantinea, 362 BC', 'Athens fights beside Sparta now, against the Thebans under Epaminondas. His deep column is coming straight for the line.', [
  ch('Hold the line against the column', 'discipline', 60, 'Epaminondas fell, and with him Theban greatness. Nobody really won.', { valour: 2 }, 'The column went through.', { hp: -16, slain: 0.07 }),
  holdShield,
]);
gnamed('chaeronea', 'Chaeronea, 338 BC', 'Philip of Macedon’s phalanx of long pikes. The Athenians charge — and the Macedonian right gives way before them. Too easily.', [
  ch('Stop the pursuit and hold the line', 'discipline', 60, 'You kept your company together when the trap closed. A thousand Athenians fell; you were not among them.', { valour: 2 }, 'The Macedonians turned and the cavalry came in from the flank.', { hp: -22, slain: 0.15 }),
  safe('Chase the fleeing Macedonians', 'Straight into the trap. You were taken prisoner — Philip sent the Athenian prisoners home without ransom.', { hp: -10, hap: -10 }),
]);
gnamed('crannon', 'Crannon, 322 BC', 'The last army of free Greece against Antipater’s Macedonians in Thessaly.', [
  ch('Fight to the end', 'fitness', 55, 'The battle was a draw; the war was lost anyway.', { valour: 2 }, 'Macedonian cavalry.', { hp: -16, slain: 0.07 }),
  holdShield,
]);
gnamed('altsea', 'A Sea Battle', 'The enemy fleet is in sight.', [
  ch('Row for their line', 'fitness', 55, 'Two of their ships sunk.', { valour: 2, plunder: 1 }, 'Rammed.', { hp: -12, slain: 0.05 }),
  holdShield,
]);
gnamed('altland', 'A Battle on the Frontier', 'Their phalanx is forming up across the plain.', [
  ch('Push hard when the lines meet', 'fitness', 55, 'They broke.', { valour: 2, plunder: 1 }, 'You went down in the push.', { hp: -12, slain: 0.05 }),
  holdShield,
]);
c('gk_after', 'trophy', 'The Trophy', 'Captured armour is hung on a post where the enemy turned and fled: a trophy for the gods. The dead are collected under truce.', [
  safe('Help gather the dead', 'Hard work, and right.', { karma: 3 }),
  ch('Strip a fine helmet for yourself', 'none', 0, 'A Corinthian helmet with a horsehair crest.', { plunder: 1, karma: -1 }),
]);
c('gk_after', 'funeral', 'The Public Funeral', 'Back in Athens, the bones of the dead lie in cypress coffins, one for each tribe, and an empty bier for the missing. A great speech will be given in the Kerameikos.', [
  safe('Listen to the funeral speech', '“The whole earth is the tomb of famous men.” You will remember it.', { hap: -2, karma: 2 }),
  safe('Go home to your family', 'Your mother held you for a long time.', { hap: 3 }),
]);
c('gk_after', 'pay', 'Pay Day', 'The treasurers are paying off the crews on the quay at the Piraeus.', [
  ch('Argue for back pay you are owed', 'confidence', 50, 'They found the money.', { cash: 20 }, 'The treasurer had you thrown off the quay.', { hap: -3 }),
  safe('Take what you are given', 'Enough for the winter.', { cash: 8 }),
]);
// ---- a day on an Athenian jury: hundreds of citizens, no judge, a vote by bronze ballots
c('gk_jury', 'impiety', 'A Charge of Impiety', 'An old man is accused of not believing in the city’s gods and of corrupting the young with his questions. He refuses to beg for mercy.', [
  ch('Vote to acquit', 'smarts', 45, 'Acquitted by a handful of votes. You feel the city has done something it can be proud of.', { karma: 4 }, 'You voted to acquit; the majority did not.', { hap: -4 }),
  safe('Vote with the majority', 'Condemned. You are not sure how you feel about it.', { karma: -2 }),
]);
c('gk_jury', 'will', 'A Disputed Inheritance', 'Two cousins claim the same estate. One has a will; the other says the will is forged. Both have brought weeping children.', [
  ch('Study the will and the witnesses carefully', 'smarts', 50, 'You spotted the forged seal. Justice was done.', { karma: 3 }, 'You were taken in by the better speaker.', {}),
  safe('Vote for whoever made you cry', 'The better speaker won.', {}),
]);
c('gk_jury', 'general', 'A General on Trial', 'A general is accused of treason after losing a city in Thrace. His defence: the reinforcements never came.', [
  ch('Weigh the evidence, not the anger', 'discipline', 50, 'He was exiled rather than executed. He says he will write a history of the war.', { karma: 3 }, 'The jury was furious and you went with it.', { karma: -2 }),
  safe('Vote to condemn', 'The people wanted someone to blame.', {}),
]);
c('gk_jury', 'loan', 'A Shipping Loan', 'A metic banker says a merchant borrowed against a cargo of grain and then claimed the ship sank. The merchant’s witnesses saw it go down.', [
  ch('Ask how the cargo was insured', 'smarts', 55, 'The ship sank empty — the grain had been sold in another port. Fraud.', { karma: 2 }, 'Lost in the accounts.', {}),
  safe('Side with the citizen against the foreigner', 'The banker lost. Bankers will lend less now.', { karma: -2 }),
]);
c('gk_jury', 'sycophant', 'A Sycophant', 'A professional prosecutor is suing a rich man — again. Everyone knows he drops cases when he is paid off.', [
  ch('Speak up in the jury room against him', 'confidence', 50, 'He failed to get a fifth of the votes and was fined a thousand drachmas himself.', { karma: 3 }, 'Nobody listened.', {}),
  safe('Vote quietly', 'The rich man was acquitted.', {}),
]);
c('gk_jury', 'assault', 'Hubris', 'A rich young man is accused of beating a poorer neighbour at a drinking party, to show that he could.', [
  ch('Vote to make an example of him', 'discipline', 40, 'Heavily fined. The poor man’s friends carried him out on their shoulders.', { karma: 3 }, 'He had too many friends on the jury.', {}),
  safe('Accept his apology', 'He was let off with a small fine.', {}),
]);
// ---- the Olympic Games: five days in high summer, a sacred truce across Greece
c('gk_games', 'oath', 'The Oath before Zeus', 'Over the bleeding boar at the statue of Zeus of Oaths, every athlete swears he has trained for ten months and will not cheat. Bronze statues of cheats line the path to the stadium.', [
  safe('Swear honestly', 'You have trained for this all your life.', { karma: 1 }),
  ch('Study your rivals at the oath', 'smarts', 40, 'You saw {opp} favour his left leg.', { perf: 2 }, 'You learned nothing.', {}),
]);
c('gk_games', 'heat', 'The Heats', 'Forty thousand spectators packed on the bank, the sun beating down. Your heat is against {opp}.', [
  ch('Give everything now', 'fitness', 55, 'Through to the final.', { perf: 3 }, 'You came second. Only the winner goes on.', { hap: -4 }),
  ch('Save something for the final', 'discipline', 60, 'You won the heat easily.', { perf: 3 }, 'Too cautious — knocked out.', { hap: -4 }),
]);
c('gk_games', 'final', 'The Final', 'The trumpet. The crowd falls silent. Then the roar.', [
  ch('Win it', 'fitness', 65, 'You crossed the line first. The herald calls your name, your father’s and your city’s.', { perf: 5, fame: 5 }, 'A hand’s breadth short.', { hap: -6 }),
  ch('Outthink them', 'smarts', 60, 'You found the gap at the last moment.', { perf: 5, fame: 5 }, 'Boxed in.', { hap: -6 }),
]);
c('gk_games', 'crowd', 'The Crowd', 'Between events the crowd is drinking, betting and listening to Herodotus read his history aloud in the temple porch.', [
  safe('Listen to the historian', 'Wonders of Egypt and Babylon. You stayed all afternoon.', { hap: 3 }),
  safe('Rest in the shade', 'You slept well.', { hp: 2 }),
]);

// ------------------------------------------------------------ Constantinople, 6th–7th century (0.26.0)
c('bz_march', 'roads', 'The Military Road', 'The army strings out for miles on the old Roman road east — cavalry in front, the baggage train behind, and dust over everything.', [
  ch('Keep your unit together', 'discipline', 45, 'Your men arrived in order; the general noticed.', { valour: 1 }, 'Half your file wandered off to a village. You spent the night rounding them up.', { hp: -3 }),
  safe('Ride at the back, out of the dust', 'A slow, dull day.', {}),
]);
c('bz_march', 'pay', 'Pay Is Late', 'The pay chests have not come from the capital. The men are muttering about going home — or going over to the enemy.', [
  ch('Talk them round', 'confidence', 50, 'You promised them a share of the plunder. They stayed.', { valour: 1 }, 'They jeered you. Three men deserted in the night.', {}),
  safe('Keep your head down', 'The pay came a month late. Nobody was punished.', {}),
  ch('Sell some of the baggage', 'smarts', 40, 'You found a merchant who paid well for the spare harness.', { cash: 3 }, 'The quartermaster caught you.', { hp: -4, karma: -2 }),
]);
c('bz_march', 'huns', 'The Allied Huns', 'A troop of Hun horse-archers rides with the army. They are better than anyone at war and worse than anyone at keeping their hands off the villages.', [
  ch('Ride out scouting with them', 'fitness', 50, 'They taught you to shoot backwards from the saddle.', { valour: 1 }, 'You fell off. They laughed for a week.', { hp: -5 }),
  safe('Stay with your own men', 'You kept your distance.', {}),
]);
c('bz_march', 'fever', 'Camp Fever', 'The camp is in a marsh and the water is bad. Men are going down with fever all along the lines.', [
  ch('Boil your water and keep clean', 'discipline', 40, 'You stayed well when half your tent were sick.', { hp: 2 }, 'The fever got you anyway.', { hp: -14, slain: 0.02 }),
  safe('Pray to Saint Sergius', 'You were sick for a week but lived.', { hp: -6 }),
]);
c('bz_battle', 'cataphracts', 'The Charge', 'The enemy line is wavering. The general raises his hand: the armoured horsemen go in with the lance.', [
  ch('Ride in the first rank', 'fitness', 55, 'You hit their line like a hammer. It broke.', { valour: 2, slain: 0.03 }, 'A spear caught your horse. You went down in the crush.', { hp: -18, slain: 0.08 }),
  safe('Follow in the second rank', 'The charge carried you through the gap.', { valour: 1 }),
]);
c('bz_battle', 'archers', 'Arrow Storm', 'The enemy archers shoot faster than you can believe. The air is full of arrows.', [
  ch('Shoot back from horseback', 'skill', 50, 'Your arrows found their mark; their archers broke first.', { valour: 1 }, 'An arrow went through your arm.', { hp: -12 }),
  safe('Lock shields and wait', 'The arrows thudded into your shield for an hour.', { hp: -3 }),
]);
c('bz_battle', 'elephants', 'The Elephants', 'The Persians have sent their war elephants forward. The horses will not face them.', [
  ch('Go for the drivers with the spear', 'confidence', 55, 'You brought down a driver; the beast turned and ran through its own lines.', { valour: 2 }, 'The elephant came straight at you.', { hp: -20, slain: 0.06 }),
  safe('Open ranks and let them through', 'The beasts lumbered past and were dealt with behind the lines.', {}),
]);
c('bz_battle', 'wall', 'The Shield Wall', 'Infantry against infantry: shields locked, the long spears out, the enemy pushing.', [
  ch('Hold your place in the line', 'discipline', 50, 'The line held, and then it pushed.', { valour: 1 }, 'The man next to you went down and you were wounded closing the gap.', { hp: -12, slain: 0.03 }),
  safe('Shout and stamp with the others', 'You held, as part of something bigger than you.', { hp: -4 }),
]);
const bnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('bz_named', id, title, text, choices);
bnamed('dara', 'Dara, 530', 'Belisarius has dug a ditch in front of the city with gaps for the cavalry to charge out. Fifty thousand Persians are coming on in waves, the Immortals among them.', [
  ch('Ride out with the Huns from behind the hill', 'fitness', 50, 'You came down on their flank. The Persian left collapsed.', { valour: 2, plunder: 2 }, 'You were caught by the Immortals.', { hp: -15, slain: 0.04 }),
  safe('Hold the ditch', 'They could not cross it. Dara stood.', { valour: 1, plunder: 1 }),
]);
bnamed('callinicum', 'Callinicum, 531', 'Easter Saturday on the Euphrates. The men insisted on fighting while fasting. The allied Arabs on your right are wavering.', [
  ch('Stand with Belisarius at the river', 'confidence', 55, 'You fought with your back to the river until night. You were ferried across in the dark.', { valour: 2 }, 'The line broke. You swam the Euphrates in your mail.', { hp: -18, slain: 0.07 }),
  safe('Retreat when the right breaks', 'You got away along the bank.', { hp: -6 }),
]);
bnamed('decimum', 'Ad Decimum, 533', 'Ten miles from Carthage. The Vandal king’s brother has attacked the vanguard; the army is scattered across the plain and nobody knows where anybody is.', [
  ch('Find Belisarius and rally to him', 'smarts', 45, 'You found the standard; the army re-formed and swept the Vandals away. Carthage is open.', { valour: 2, plunder: 3 }, 'You rode the wrong way into a Vandal troop.', { hp: -14, slain: 0.04 }),
  safe('Stay with the baggage', 'You entered Carthage the next day with everyone else.', { plunder: 2 }),
]);
bnamed('romesiege', 'The Siege of Rome, 537', 'A year inside the walls of Rome with five thousand men against the whole Gothic nation. They have cut the aqueducts; the mills on the Tiber are turned by boats.', [
  ch('Sally out with the cavalry', 'fitness', 55, 'Hit and back through the gate before they could react — again and again.', { valour: 2, plunder: 1 }, 'You were cut off outside the walls.', { hp: -16, slain: 0.05 }),
  safe('Stand guard on the Aurelian Wall', 'Months on the wall. The Goths gave up and left.', { hp: -6 }),
]);
bnamed('persia540', 'The Persian Frontier, 541', 'Khosrow has sacked Antioch and carried its people away. You are sent east to stop him taking more.', [
  ch('Raid across the frontier', 'confidence', 50, 'You burned his forage and came back with prisoners.', { valour: 1, plunder: 2 }, 'They were waiting for you.', { hp: -14, slain: 0.04 }),
  safe('Hold the fortress', 'The Persians passed you by.', {}),
]);
bnamed('taginae', 'Busta Gallorum, 552', 'Narses has drawn up the army in a crescent with archers on both wings. Totila has come out in golden armour and is riding up and down before his men, throwing his spear in the air and catching it.', [
  ch('Hold firm in the centre', 'discipline', 50, 'The Gothic charge died in the arrows. Totila fell in the rout.', { valour: 2, plunder: 2 }, 'The charge reached you.', { hp: -14, slain: 0.04 }),
  safe('Shoot from the wings', 'Your arrows did the work.', { valour: 1, plunder: 1 }),
]);
bnamed('melantias', 'Melantias, 559', 'Old Belisarius has three hundred veterans and a crowd of peasants with farm tools. Two thousand Kutrigur horsemen are coming. He has had the peasants drag branches behind them to raise dust.', [
  ch('Charge with the veterans from the wood', 'confidence', 50, 'The Huns thought they were facing an army. They fled.', { valour: 2, plunder: 1 }, 'You were wounded in the first clash.', { hp: -12, slain: 0.02 }),
  safe('Shout and bang shields with the peasants', 'The noise was terrifying. The Huns turned.', { valour: 1 }),
]);
bnamed('persia572', 'The Eastern War', 'Years of sieges, raids and marching across Mesopotamia. Pay is late and morale is low.', [
  ch('Volunteer for the assault on the fortress', 'fitness', 55, 'You were first up the ladder.', { valour: 2, plunder: 2 }, 'The ladder fell.', { hp: -16, slain: 0.05 }),
  safe('Do your duty in the siege lines', 'Another year in the dust.', { hp: -5 }),
]);
bnamed('danube', 'Beyond the Danube, 590s', 'Maurice’s army has crossed the Danube to carry the war to the Slavs in their forests and swamps.', [
  ch('Lead the ambush in the woods', 'smarts', 50, 'You caught them crossing a river.', { valour: 2, plunder: 2 }, 'They caught you instead.', { hp: -14, slain: 0.04 }),
  safe('Guard the camp', 'A cold winter in a stockade. The men want to go home.', { hp: -5 }),
]);
bnamed('nineveh', 'The War with Persia', 'The Persians are in Syria, Egypt and Anatolia. Heraclius is striking back deep into their lands.', [
  ch('Ride with Heraclius into Persia', 'fitness', 55, 'You were at Nineveh when the Persian army broke.', { valour: 2, plunder: 3 }, 'A wound in the mountains.', { hp: -14, slain: 0.04 }),
  safe('Garrison a city in Anatolia', 'You held the walls. The Persians went round.', {}),
]);
bnamed('yarmuk', 'The Yarmuk, 636', 'Six days of battle in a dust storm against the Arab armies. On the last day the Arab horsemen have got behind you.', [
  ch('Break out across the ravine', 'fitness', 60, 'You got across. Most did not.', { valour: 1 }, 'You went over the edge in the press.', { hp: -20, slain: 0.1 }),
  safe('Surrender', 'You were stripped and let go. The war in Syria is lost.', { hp: -6 }),
]);
bnamed('alt', 'Battle', 'Two armies in the field.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won without you.', { plunder: 1 }),
]);
c('bz_after', 'loot', 'After the Battle', 'The enemy camp is open: tents, horses and their officers’ baggage.', [
  ch('Grab the best of it before the officers', 'fitness', 40, 'A silver belt and a good horse.', { plunder: 2, karma: -1 }, 'An officer caught you. You lost the lot.', {}),
  safe('Wait for the general’s share-out', 'Fair shares for everyone.', { plunder: 1 }),
]);
c('bz_after', 'captives', 'The Captives', 'Hundreds of prisoners. Some officers are selling them as slaves on the spot.', [
  safe('Let them go home', 'They thanked you in a language you didn’t know.', { karma: 3 }),
  ch('Hold the officers for ransom', 'smarts', 45, 'Their families paid well.', { cash: 8 }, 'Nobody came to ransom them.', {}),
]);
c('bz_after', 'wounded', 'The Wounded', 'Your friend from the next tent has a spear wound in the thigh and the surgeons are busy.', [
  ch('Bind it yourself', 'smarts', 40, 'He’ll walk again.', { karma: 2 }, 'You did your best.', {}),
  safe('Pray with him', 'You stayed until the surgeon came.', { karma: 1 }),
]);
c('bz_race', 'start', 'The Start', 'Four chariots in the starting gates under the Kathisma, where the emperor sits. The white cloth drops.', [
  ch('Burst out and take the inside', 'fitness', 50, 'You were in front by the first turn.', { valour: 1 }, 'You were boxed in by {opp}.', {}),
  safe('Settle in behind and wait', 'Plenty of race left.', {}),
]);
c('bz_race', 'turn', 'The Turning Post', 'The bronze turning post at the end of the spina, where most crashes happen. You are coming in fast.', [
  ch('Take it tight', 'skill', 55, 'You scraped round it with a hand’s breadth to spare and came out ahead.', { valour: 2 }, 'Your wheel hit the post.', { hp: -20, slain: 0.03 }),
  safe('Swing wide', 'Safe, but you lost a length.', {}),
]);
c('bz_race', 'rival', 'The Other Faction', '{opp} is alongside you, and his whip is not only for his horses.', [
  ch('Give as good as you get', 'confidence', 50, 'He backed off.', { valour: 1 }, 'He hooked your wheel and you nearly went over.', { hp: -8 }),
  safe('Pull away on the straight', 'You kept clear of him.', {}),
]);
c('bz_race', 'horses', 'The Horses', 'Your lead horse is tiring on the sixth lap. The crowd of your faction is on its feet.', [
  ch('Ask for one more burst', 'skill', 50, 'He gave it to you.', { valour: 2 }, 'He stumbled.', {}),
  safe('Save him for the last lap', 'Steady does it.', { valour: 1 }),
]);
c('bz_race', 'curse', 'A Curse Tablet', 'Someone has buried a lead curse tablet under your starting gate, with your horses’ names on it.', [
  safe('Take it to a priest', 'Holy water on the gate. You felt better.', { karma: 1 }),
  ch('Find out who did it', 'smarts', 45, 'It was a stable boy paid by the other faction. He has been dismissed.', { valour: 1 }, 'Nobody knows anything.', {}),
]);
c('bz_race', 'crowd', 'The Crowd', 'Between races the factions chant at the emperor — demands, insults, verses. Your faction’s leaders want you to lead the chant.', [
  ch('Lead it', 'confidence', 45, 'Forty thousand voices with yours. The emperor smiled.', { fame: 2 }, 'The emperor did not smile.', {}),
  safe('Stay with the horses', 'You fed them dates and waited.', {}),
]);

// ------------------------------------------------------------ Abbasid Baghdad, 786–945 (0.27.0)
c('ab_march', 'desert', 'The Desert Road', 'Days of marching between wells. The water skins are getting light.', [
  ch('Ration your water', 'discipline', 45, 'You arrived with water to spare and shared it.', { valour: 1, karma: 1 }, 'You ran dry a day before the well.', { hp: -8 }),
  safe('Trust the guides', 'The guides knew every well.', {}),
]);
c('ab_march', 'passes', 'The Cilician Gates', 'The army is going through the passes of the Taurus into Byzantine land. The heights could hide anything.', [
  ch('Scout the heights', 'fitness', 50, 'You found the ambush before it found the army.', { valour: 2 }, 'You were shot at from the rocks.', { hp: -10 }),
  safe('Keep to the column', 'You went through without trouble.', {}),
]);
c('ab_march', 'pay', 'Where Is Our Pay?', 'The troops have not been paid for four months. The Turkish guards are talking about marching on the treasury.', [
  ch('Talk them down', 'confidence', 50, 'You persuaded them to wait one more week. The pay came.', { valour: 1 }, 'They shouted you down.', {}),
  safe('Stay out of it', 'The pay came in the end.', {}),
]);
c('ab_battle', 'archers', 'Horse Archers', 'The enemy cavalry wheels round your flank, shooting as they go.', [
  ch('Shoot back from the saddle', 'skill', 50, 'Your arrows emptied saddles.', { valour: 1 }, 'An arrow in the shoulder.', { hp: -12 }),
  safe('Close up behind the shields', 'The arrows stuck in the shields.', { hp: -3 }),
]);
c('ab_battle', 'charge', 'The Charge', 'The commander gives the signal. The heavy cavalry goes in with the lance.', [
  ch('Ride in the first rank', 'fitness', 55, 'The enemy line broke.', { valour: 2, slain: 0.03 }, 'Your horse went down in the crush.', { hp: -16, slain: 0.07 }),
  safe('Follow in the second rank', 'You went through the gap after them.', { valour: 1 }),
]);
c('ab_battle', 'walls', 'The Walls', 'Siege engines are throwing stones at the walls. The ladders are going up.', [
  ch('Climb with the first wave', 'fitness', 55, 'You were on the wall and through.', { valour: 2, plunder: 1 }, 'You fell from the ladder.', { hp: -18, slain: 0.05 }),
  safe('Man the siege engines', 'Your stones cracked the tower.', { valour: 1 }),
]);
c('ab_battle', 'naphtha', 'Naphtha', 'The engineers are throwing pots of burning naphtha at the enemy’s wooden defences.', [
  ch('Carry the pots forward', 'confidence', 50, 'The palisade went up in flames.', { valour: 2 }, 'One cracked near you.', { hp: -12 }),
  safe('Keep well back', 'The fire did its work.', {}),
]);
const anamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('ab_named', id, title, text, choices);
anamed('heraclea', 'Heraclea, 806', 'Harun al-Rashid himself leads the army — a hundred and thirty-five thousand men, they say — into Byzantine Anatolia. Heraclea is under siege.', [
  ch('Join the assault on the walls', 'fitness', 50, 'The city surrendered. The emperor will pay tribute.', { valour: 2, plunder: 2 }, 'You were wounded at the gate.', { hp: -14, slain: 0.04 }),
  safe('Guard the caliph’s camp', 'You saw the caliph ride past in his pilgrim’s cap and warrior’s helmet.', { plunder: 1 }),
]);
anamed('brothers', 'The War between the Brothers', 'Tahir’s army from Khurasan is closing on Baghdad. You hold a street barricade with the ayyarun — city toughs with no armour and stones in their sleeves.', [
  ch('Hold the barricade', 'confidence', 50, 'You held the street for a week.', { valour: 2 }, 'The barricade fell.', { hp: -16, slain: 0.06 }),
  safe('Fall back to the Round City', 'The walls held a little longer.', { hp: -6 }),
]);
anamed('babak', 'The Mountains of Azerbaijan', 'Babak and his red-clad Khurramites have held the mountains for twenty years. Al-Afshin is building forts one valley at a time.', [
  ch('Lead the patrol into the gorge', 'smarts', 50, 'You caught a supply train.', { valour: 2, plunder: 1 }, 'An ambush in the gorge.', { hp: -14, slain: 0.04 }),
  safe('Build the fort', 'Another wall. Another winter.', { hp: -4 }),
]);
anamed('amorium', 'Amorium, 838', 'The caliph al-Mu’tasim has marched on Amorium because the emperor Theophilos sacked his own birthplace. A weak stretch of the wall has been betrayed to you.', [
  ch('Storm the breach', 'fitness', 55, 'You were among the first in. The city fell.', { valour: 2, plunder: 3 }, 'You were wounded in the breach.', { hp: -16, slain: 0.05 }),
  safe('Hold the line outside', 'The city fell; you saw the gates open.', { plunder: 2 }),
]);
anamed('siege865', 'The Siege of 865', 'The Turks of Samarra are besieging Baghdad to bring back the caliph. Your company holds a gate on the east bank.', [
  ch('Sally out against their engines', 'fitness', 50, 'You burned two of their catapults.', { valour: 2 }, 'You were cut off outside the gate.', { hp: -16, slain: 0.05 }),
  safe('Hold the gate', 'Months of siege. The city held.', { hp: -6 }),
]);
anamed('zanj', 'The Marshes of Basra', 'The Zanj fight from reed islands and canals that only they know. Al-Muwaffaq’s boats are pushing into the marshes.', [
  ch('Lead the boats in', 'confidence', 55, 'You took a fortified island.', { valour: 2, plunder: 1 }, 'Your boat was holed in a narrow channel.', { hp: -14, slain: 0.05 }),
  safe('Guard the camp at al-Muwaffaqiyya', 'Fever and mosquitoes, but you lived.', { hp: -6 }),
]);
anamed('qarmatians', 'The Desert Road', 'The Qarmatians have attacked the pilgrim caravan. Your troop is sent to escort the next one.', [
  ch('Ride out to meet them', 'fitness', 55, 'You drove them off before they reached the caravan.', { valour: 2 }, 'They were too many.', { hp: -14, slain: 0.05 }),
  safe('Stay with the caravan', 'You brought the pilgrims home safe.', { karma: 2 }),
]);
anamed('alt', 'Battle', 'Two armies in the field.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('ab_after', 'spoils', 'The Spoils', 'The enemy camp has been taken. Silver cups, silks and horses.', [
  ch('Take your share before the officers come', 'fitness', 40, 'A silver cup and a good horse.', { plunder: 2, karma: -1 }, 'An officer took it back.', {}),
  safe('Wait for the fifth to be set aside and the rest shared', 'Fair shares.', { plunder: 1 }),
]);
c('ab_after', 'prisoners', 'The Prisoners', 'Byzantine prisoners are waiting to be exchanged on the river Lamos.', [
  safe('Treat them kindly', 'One of them taught you a few words of Greek.', { karma: 3 }),
  ch('Hold an officer for ransom', 'smarts', 45, 'His family paid well.', { cash: 10 }, 'Nobody came for him.', {}),
]);
c('ab_after', 'wounded', 'The Field Hospital', 'The army’s physicians are working through the night.', [
  ch('Help them', 'smarts', 40, 'You held the lamp and learned something.', { karma: 2 }, 'You fainted.', {}),
  safe('Sleep', 'You slept like the dead.', {}),
]);
c('ab_majlis', 'opening', 'The Opening Verse', 'The room is full of poets, scholars and wits. {boss} nods to you.', [
  ch('Open with a bold boast', 'confidence', 50, 'They laughed and called for more.', { valour: 1 }, 'It fell flat.', {}),
  safe('Begin with praise of your host', 'A safe start.', {}),
]);
c('ab_majlis', 'riposte', 'The Riposte', '{opp} has answered your verse with a clever insult, in the same metre and rhyme.', [
  ch('Cap it on the spot', 'smarts', 55, 'The room roared. {opp} bowed.', { valour: 2 }, 'Your answer limped.', {}),
  safe('Laugh it off', 'Gracious, if not brilliant.', {}),
]);
c('ab_majlis', 'riddle', 'The Riddle', '{boss} poses a riddle in verse, with a purse for whoever answers first.', [
  ch('Answer it', 'smarts', 50, 'You had it first.', { valour: 1, cash: 5 }, 'Wrong. Everyone laughed.', {}),
  safe('Wait for someone else', 'Someone else won the purse.', {}),
]);
c('ab_majlis', 'debate', 'The Debate', 'A theologian, a philosopher and a grammarian are arguing about whether language was given by God or invented by men. {boss} asks your opinion.', [
  ch('Argue it brilliantly', 'smarts', 60, 'You won the room.', { valour: 2 }, 'The grammarian took you apart.', {}),
  safe('Agree with your host', 'Prudent.', {}),
]);
c('ab_majlis', 'singer', 'The Singer', 'A famous singer is to perform your verses to the oud.', [
  ch('Give her your best lines', 'skill', 45, 'The song was the hit of the evening; it will be sung in the markets tomorrow.', { valour: 2, fame: 2 }, 'The song was forgettable.', {}),
  safe('Give her something safe', 'A pleasant song.', {}),
]);
c('ab_majlis', 'wine', 'Late in the Evening', 'The cups are going round and the guests are getting louder. Your host is in a dangerous mood.', [
  ch('Keep your wits about you', 'discipline', 45, 'You said nothing you would regret.', { valour: 1 }, 'You said something about the vizier you will regret.', {}),
  safe('Slip away early', 'You were home before the trouble started.', {}),
]);

// ------------------------------------------------------------ the Mali empire, 1312–1470 (0.28.0)
c('ml_march', 'river', 'Along the River', 'The army moves along the Niger: archers on foot, horsemen ahead, canoes carrying the grain.', [
  ch('Keep up with the horsemen', 'fitness', 50, 'You were first into camp.', { valour: 1 }, 'Your feet are bleeding.', { hp: -5 }),
  safe('March with your village’s men', 'A long, hot day. Songs to keep the pace.', {}),
]);
c('ml_march', 'water', 'The Dry Stretch', 'Two days between wells on the edge of the desert.', [
  ch('Ration your water', 'discipline', 45, 'You had water to share at the end.', { valour: 1, karma: 1 }, 'You ran dry.', { hp: -8 }),
  safe('Trust the Tuareg guides', 'They knew every well.', {}),
]);
c('ml_march', 'griot', 'The Griot’s Song', 'At night the griots sing of Sundiata and the battle of Kirina, to put courage into the men.', [
  ch('Stand and boast of what you will do', 'confidence', 45, 'The men cheered. Now you must do it.', { valour: 1 }, 'They laughed.', {}),
  safe('Listen', 'You fell asleep to the kora.', {}),
]);
c('ml_battle', 'arrows', 'Poisoned Arrows', 'The archers of Mali are feared for their poisoned arrows. The enemy is charging your line.', [
  ch('Shoot steadily into the charge', 'skill', 50, 'The charge broke on your arrows.', { valour: 2 }, 'They reached you.', { hp: -12, slain: 0.03 }),
  safe('Shoot and fall back', 'You lived to shoot again.', {}),
]);
c('ml_battle', 'horse', 'The Horsemen', 'The Mansa’s heavy horsemen, in quilted armour, are going in.', [
  ch('Ride with them', 'fitness', 55, 'You rode through them.', { valour: 2, slain: 0.03 }, 'Your horse was speared.', { hp: -16, slain: 0.06 }),
  safe('Guard the flank', 'The flank held.', { valour: 1 }),
]);
c('ml_battle', 'walls', 'The Town Walls', 'A walled town of mud brick. The gates are shut.', [
  ch('Climb the walls at night', 'fitness', 55, 'You opened the gate from inside.', { valour: 2, plunder: 2 }, 'You were seen.', { hp: -14, slain: 0.04 }),
  safe('Starve them out', 'After a month they opened the gates.', { plunder: 1 }),
]);
const mnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('ml_named', id, title, text, choices);
mnamed('gao', 'Gao, 1325', 'Sagmandia has brought the army to Gao, the Songhai capital on the river. The Songhai fight from canoes as well as on land.', [
  ch('Attack from the canoes', 'fitness', 50, 'You took the river front. Gao surrendered.', { valour: 2, plunder: 2 }, 'Your canoe was overturned.', { hp: -14, slain: 0.04 }),
  safe('Hold the landward side', 'The city fell.', { plunder: 1 }),
]);
mnamed('mossi', 'The Mossi Raiders', 'The Mossi horsemen strike fast and are gone before the army can catch them. Timbuktu is burning.', [
  ch('Chase them into the bush', 'fitness', 55, 'You caught their rearguard.', { valour: 2 }, 'They turned on you.', { hp: -14, slain: 0.05 }),
  safe('Help put out the fires', 'You saved a street.', { karma: 2 }),
]);
mnamed('succession', 'The Fight for the Throne', 'Two princes, two armies, and the same people on both sides. Your captain has chosen Mari Djata.', [
  ch('Fight hard for your captain', 'confidence', 50, 'Mari Djata won. Your captain will remember you.', { valour: 2 }, 'You were wounded fighting your own cousins.', { hp: -12, slain: 0.03 }),
  safe('Keep your head down', 'You were on the winning side, as it turned out.', {}),
]);
mnamed('takedda', 'Takedda, 1370s', 'The minister Mari Djata has marched east to win back Takedda and its copper mines.', [
  ch('Lead the storming party', 'fitness', 55, 'The copper town is the Mansa’s again.', { valour: 2, plunder: 2 }, 'A spear in the thigh.', { hp: -14, slain: 0.04 }),
  safe('Guard the baggage', 'The town fell without you.', { plunder: 1 }),
]);
mnamed('tuareg', 'The Desert Edge', 'Tuareg raiders on camels strike the caravans and the towns along the desert edge, then vanish into the sand.', [
  ch('Ride out after them', 'fitness', 55, 'You recovered the stolen camels.', { valour: 2, plunder: 1 }, 'They led you into an ambush.', { hp: -14, slain: 0.05 }),
  safe('Guard the town', 'The raiders went elsewhere.', {}),
]);
mnamed('songhai', 'Sunni Ali’s Army', 'Sunni Ali’s Songhai army is the fastest in the land; he has never lost a battle.', [
  ch('Stand and fight', 'confidence', 60, 'You held them for a day.', { valour: 2 }, 'The line broke.', { hp: -18, slain: 0.08 }),
  safe('Fall back to the south', 'You lived. The north is lost.', { hp: -6 }),
]);
mnamed('alt', 'Battle', 'Two armies in the field.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('ml_after', 'spoils', 'The Spoils', 'Horses, cloth and copper from the enemy camp.', [
  ch('Grab what you can', 'fitness', 40, 'A good horse.', { plunder: 2, karma: -1 }, 'Your captain took it.', {}),
  safe('Wait for the Mansa’s share to be taken first', 'Fair shares.', { plunder: 1 }),
]);
c('ml_after', 'captives', 'The Captives', 'Prisoners are being led away. Some captains will sell them north across the desert.', [
  safe('Speak for letting them go home', 'Your captain listened, this time.', { karma: 4 }),
  safe('Say nothing', 'It is not your place.', { karma: -2 }),
]);
c('ml_after', 'praise', 'Praise', 'Back in camp, the griots are singing the deeds of the day.', [
  ch('Make sure they sing about you', 'confidence', 45, 'Your name was in the song.', { fame: 2 }, 'They sang about someone else.', {}),
  safe('Let them sing', 'A fine song.', {}),
]);
c('ml_court', 'dust', 'Before the Mansa', 'The Mansa sits under a silk dome with a golden bird on top. Everyone who speaks to him must first throw dust on their head.', [
  ch('Throw the dust with perfect grace', 'discipline', 45, 'The Mansa’s eyes rested on you approvingly.', { valour: 1 }, 'You got dust in your eyes and sneezed.', {}),
  safe('Do it as the others do', 'Nobody noticed you.', {}),
]);
c('ml_court', 'spokesman', 'The Spokesman', 'The Mansa does not speak directly; everything goes through his griot. {opp} is twisting your words.', [
  ch('Correct him politely', 'smarts', 55, 'The Mansa heard your true meaning.', { valour: 2 }, 'You made an enemy.', {}),
  safe('Let it pass', 'Safer.', {}),
]);
c('ml_court', 'gift', 'The Gift', 'You have brought a gift for the Mansa. Everyone is watching to see how he receives it.', [
  ch('Present it with a speech', 'confidence', 50, 'He accepted it and the griots praised your family.', { valour: 2 }, 'It looked small next to the others.', {}),
  safe('Hand it to the servant', 'Received.', {}),
]);
c('ml_court', 'question', 'A Question', 'The Mansa asks your opinion about the salt prices at Walata.', [
  ch('Give a clear and honest answer', 'smarts', 55, 'He nodded and asked another.', { valour: 2 }, 'Your answer wandered.', {}),
  safe('Agree with what the farba said', 'Prudent.', {}),
]);
c('ml_court', 'praise', 'The Praise Song', 'The griots are singing the Mansa’s ancestors back to Sundiata. You know the song.', [
  ch('Join the chorus at the right moment', 'skill', 45, 'The Mansa smiled.', { valour: 1, fame: 1 }, 'You came in at the wrong moment.', {}),
  safe('Listen respectfully', 'Respectful.', {}),
]);
c('ml_court', 'envoy', 'The Envoy', 'An envoy from the Sultan of Morocco has arrived. The court is showing off its gold.', [
  ch('Talk with the envoy', 'smarts', 50, 'He was impressed. So was the Mansa.', { valour: 2 }, 'You said too much about the gold fields.', {}),
  safe('Stand in your place', 'The envoy was dazzled anyway.', {}),
]);

// ------------------------------------------------------------ Vijayanagara, 1509–1610 (0.29.0)
c('vj_march', 'column', 'The Great Column', 'The army stretches for miles: foot soldiers, horsemen, elephants with towers, and behind them the camp followers, the merchants and the bazaars that move with the army.', [
  ch('Keep your company together', 'discipline', 45, 'Your captain noticed.', { valour: 1 }, 'Half your men were found in the camp bazaar.', {}),
  safe('March and sing', 'A long day in the dust.', {}),
]);
c('vj_march', 'river', 'The River Crossing', 'The Krishna is in flood. Basket boats are carrying the army across a few dozen men at a time.', [
  ch('Swim the horses across', 'fitness', 55, 'You were across first.', { valour: 2 }, 'The current took you downstream.', { hp: -12, slain: 0.02 }),
  safe('Wait for the boats', 'A day’s wait on the bank.', {}),
]);
c('vj_march', 'camp', 'The Camp at Night', 'Fires as far as you can see. Somewhere a wrestler is challenging all comers.', [
  ch('Take him on', 'fitness', 50, 'You threw him. The camp cheered.', { valour: 1 }, 'He threw you.', { hp: -4 }),
  safe('Sleep', 'You slept well.', {}),
]);
c('vj_battle', 'elephants', 'The Elephants', 'The war elephants go forward with swords tied to their trunks. The enemy is shooting at their drivers.', [
  ch('Run beside them and protect the drivers', 'confidence', 55, 'Your elephant broke their line.', { valour: 2 }, 'An elephant turned in panic.', { hp: -16, slain: 0.05 }),
  safe('Follow behind', 'You went in through the gap they made.', { valour: 1 }),
]);
c('vj_battle', 'guns', 'The Guns', 'The enemy has cannon and Turkish gunners. Their first volley tore through the front ranks.', [
  ch('Charge before they reload', 'fitness', 55, 'You were on the guns before they could fire again.', { valour: 2 }, 'They fired again.', { hp: -18, slain: 0.06 }),
  safe('Take cover behind the bank', 'The guns fell silent in the end.', {}),
]);
c('vj_battle', 'horse', 'The Cavalry', 'The Deccani horse archers wheel and shoot.', [
  ch('Ride them down', 'skill', 50, 'You scattered them.', { valour: 2, slain: 0.02 }, 'An arrow found you.', { hp: -12 }),
  safe('Hold with the infantry', 'The line held.', { hp: -3 }),
]);
const vjnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('vj_named', id, title, text, choices);
vjnamed('ummattur', 'Sivasamudram', 'The rebellious chief of Ummattur has shut himself in the island fortress of Sivasamudram, between the arms of the Kaveri.', [
  ch('Cross to the island at night', 'fitness', 55, 'You were inside the walls by dawn.', { valour: 2, plunder: 2 }, 'The river was faster than it looked.', { hp: -12, slain: 0.03 }),
  safe('Hold the siege lines', 'After a year the fort surrendered.', { plunder: 1 }),
]);
vjnamed('kondavidu', 'Kondavidu', 'The hill fort of Kondavidu, held for the Gajapati king. The Raya has had stairs cut into the rock.', [
  ch('Climb with the assault party', 'fitness', 55, 'The fort fell. The Gajapati prince was captured.', { valour: 2, plunder: 2 }, 'Rocks came down on you.', { hp: -14, slain: 0.04 }),
  safe('Bring up the supplies', 'The fort fell after months.', { plunder: 1 }),
]);
vjnamed('raichur', 'Raichur, 1520', 'The Sultan of Bijapur has come with cannon and horsemen. The Raya’s first line has broken. He has taken off his ring and given it to a servant, and is riding forward himself.', [
  ch('Ride with the Raya', 'confidence', 55, 'The army rallied behind him. The Sultan fled on an elephant. Raichur is ours.', { valour: 3, plunder: 3 }, 'You were wounded in the rally.', { hp: -14, slain: 0.04 }),
  safe('Rally your own company', 'Your men held; the day was won.', { valour: 1, plunder: 2 }),
]);
vjnamed('doab', 'The Raichur Doab', 'Bijapur wants the rich land between the rivers back.', [
  ch('Lead the raid across the river', 'fitness', 50, 'You burned their supply camp.', { valour: 2, plunder: 1 }, 'You were caught crossing.', { hp: -12, slain: 0.03 }),
  safe('Guard the fort', 'They did not come.', {}),
]);
vjnamed('deccan', 'Rama Raya’s Wars', 'Rama Raya is fighting one sultan with another’s help. Your army is plundering the country around Ahmadnagar.', [
  ch('Stop your men from plundering the temples and mosques', 'confidence', 50, 'They listened to you.', { karma: 4 }, 'They did not listen.', { karma: -2 }),
  safe('Take your share', 'Rich pickings.', { plunder: 2, karma: -2 }),
]);
vjnamed('talikota', 'Talikota, 1565', 'The armies of four sultans against Vijayanagara. The battle was going well — until two of the Raya’s own generals, with their men, turned against him. Rama Raya has been dragged from his litter. The army is breaking.', [
  ch('Fight your way out', 'fitness', 60, 'You got clear of the rout and made it south.', { valour: 1 }, 'You were cut down in the rout.', { hp: -20, slain: 0.15 }),
  safe('Hide among the baggage', 'You lived. Many did not.', { hp: -8 }),
]);
vjnamed('penukonda', 'Penukonda', 'Bijapur is besieging the new capital at Penukonda.', [
  ch('Sally out against the siege lines', 'fitness', 55, 'You broke the siege.', { valour: 2, plunder: 1 }, 'Wounded in the sally.', { hp: -14, slain: 0.04 }),
  safe('Hold the walls', 'The siege was lifted.', {}),
]);
vjnamed('alt', 'Battle', 'Two armies in the field.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('vj_after', 'spoils', 'The Spoils', 'The enemy camp is full of horses, tents and silver.', [
  ch('Take a horse', 'fitness', 40, 'A fine Deccani horse.', { plunder: 2 }, 'Your captain took it.', {}),
  safe('Wait for the Raya’s share-out', 'Fair shares.', { plunder: 1 }),
]);
c('vj_after', 'hero', 'The Hero Stone', 'One of your company fell. His family will set up a hero stone in his village, carved with his last fight.', [
  safe('Carry word to his family yourself', 'They thanked you and fed you for three days.', { karma: 3 }),
  safe('Send word with the messengers', 'Word was sent.', {}),
]);
c('vj_after', 'prisoners', 'The Prisoners', 'Prisoners from the enemy army are waiting to be ransomed.', [
  ch('Hold an officer for ransom', 'smarts', 45, 'His family paid well.', { cash: 10 }, 'Nobody came.', {}),
  safe('Let the poor ones go home', 'They blessed you.', { karma: 3 }),
]);
c('vj_sabha', 'samasya', 'The Challenge Line', '{boss} gives a line of verse and asks the poets to complete the stanza around it.', [
  ch('Complete it brilliantly', 'smarts', 55, 'The hall applauded.', { valour: 2 }, 'Your lines limped.', {}),
  safe('Let the masters go first', 'Wise.', {}),
]);
c('vj_sabha', 'tenali', 'The Jester', '{opp} has made the whole hall laugh at your expense.', [
  ch('Answer with a better joke', 'smarts', 55, 'Even he laughed.', { valour: 2 }, 'He topped it.', {}),
  safe('Laugh with them', 'Gracious.', {}),
]);
c('vj_sabha', 'languages', 'In Three Languages', 'The Raya asks for a verse in Telugu, then the same in Kannada, then Sanskrit.', [
  ch('Do it', 'smarts', 60, 'Astonishing. The Raya clapped.', { valour: 3 }, 'You stumbled in Sanskrit.', {}),
  safe('Offer it in one', 'Accepted.', {}),
]);
c('vj_sabha', 'praise', 'Praise of the Raya', 'Every poet praises the king. How will you make yours different?', [
  ch('Praise his poetry, not his wars', 'confidence', 50, 'He was touched — he thinks of himself as a poet first.', { valour: 2 }, 'He looked bored.', {}),
  safe('Praise his victories', 'Conventional.', {}),
]);
c('vj_sabha', 'debate', 'The Philosophers', 'Scholars of the Dvaita and Advaita schools are debating before the Raya, and one turns to you.', [
  ch('Make a clever point', 'smarts', 60, 'Both sides claimed you.', { valour: 2 }, 'Both sides attacked you.', {}),
  safe('Defer to the elders', 'Safe.', {}),
]);
c('vj_sabha', 'gift', 'The Gift', 'You have brought a palm-leaf manuscript of your poems, bound in silk, as a gift.', [
  ch('Present it with a short speech', 'confidence', 45, 'It was received warmly.', { valour: 1 }, 'The Raya passed it to a servant without looking.', {}),
  safe('Leave it with the chamberlain', 'Delivered.', {}),
]);

// ------------------------------------------------------------ Song China, 1100–1368 (0.30.0)
c('sg_march', 'barges', 'The Grain Barges', 'The army’s rice comes up the canal, and the canal is low. The barges are stuck on the mud.', [
  ch('Haul them through yourselves', 'fitness', 50, 'The rice arrived. Your commander noticed who pulled.', { valour: 1 }, 'You strained your back for nothing.', { hp: -6 }),
  safe('Wait for the water', 'Three days of short rations.', {}),
]);
c('sg_march', 'deserters', 'The Deserters', 'Two men in your unit are going to run. With the unit’s name tattooed on their faces, they will be caught anywhere.', [
  ch('Talk them round', 'confidence', 45, 'They stayed.', { valour: 1, karma: 2 }, 'They ran — and were brought back in chains.', {}),
  safe('Keep out of it', 'You heard them go in the night.', {}),
]);
c('sg_march', 'rain', 'The Rains', 'Weeks of rain. Crossbow strings go slack in the wet.', [
  ch('Keep your section’s strings dry inside your clothes', 'discipline', 45, 'Your section was the only one that could still shoot.', { valour: 2 }, 'The strings were ruined anyway.', {}),
  safe('Trust the waxed covers', 'Most of them held.', {}),
]);
c('sg_battle', 'crossbows', 'The Crossbows', 'The enemy’s armoured horsemen are coming on at a trot. Your company stands in three ranks: one shooting, one drawing, one loading.', [
  ch('Hold the volley until they are close', 'discipline', 55, 'The volley emptied their saddles.', { valour: 2 }, 'You loosed too soon, and they came on.', { hp: -14, slain: 0.04 }),
  safe('Shoot with the rest', 'The ranks kept shooting. The charge broke.', { valour: 1, hp: -3 }),
]);
c('sg_battle', 'firelance', 'The Fire Lances', 'Bamboo tubes packed with gunpowder, tied to spears, that spit flame for as long as it takes to say a prayer.', [
  ch('Lead the fire-lance charge', 'confidence', 55, 'Their horses bolted from the flames.', { valour: 2, slain: 0.02 }, 'Your lance burst in your hands.', { hp: -14 }),
  safe('Stay with the spearmen', 'The line held.', { hp: -3 }),
]);
c('sg_battle', 'ladders', 'The Ladders', 'Ladders against the wall, and the enemy coming up them.', [
  ch('Push the ladders back with a forked pole', 'fitness', 50, 'The ladder went over with six men on it.', { valour: 2 }, 'A spear caught you over the parapet.', { hp: -14, slain: 0.04 }),
  safe('Drop stones from the wall', 'They gave up the climb.', { valour: 1 }),
]);
const sgnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('sg_named', id, title, text, choices);
sgnamed('xixia', 'The North-West Frontier', 'Tong Guan, the eunuch general, is building forts deeper into Tangut land. The Xia horsemen come out of the dust to attack the work parties.', [
  ch('Ride out after them', 'fitness', 55, 'You caught them in a gully.', { valour: 2, plunder: 2 }, 'They led you into an ambush.', { hp: -14, slain: 0.04 }),
  safe('Guard the builders', 'The fort went up.', { plunder: 1 }),
]);
sgnamed('fangla', 'Fang La’s Rebels', 'The rebels hold the hill towns of Zhejiang. Most of them are farmers ruined by the Flower and Rock Network.', [
  ch('Offer pardons to the ones who surrender', 'confidence', 50, 'Whole villages came down from the hills.', { valour: 2, karma: 3 }, 'They did not trust you.', {}),
  safe('Follow orders and storm the towns', 'The towns fell. It was ugly.', { plunder: 2, karma: -3 }),
]);
sgnamed('yanjing', 'Yanjing, 1122', 'The plan was to take Yanjing while the Liao were collapsing. But the Liao have turned and are fighting like men with nothing to lose.', [
  ch('Hold your ground while the others retreat', 'confidence', 55, 'Your company got out in good order.', { valour: 2 }, 'You were caught in the rout.', { hp: -16, slain: 0.05 }),
  safe('Fall back with the army', 'A long, shameful retreat.', {}),
]);
sgnamed('kaifeng', 'The Walls of Kaifeng', 'The Jurchens are at the walls of the capital. Inside, a quack who says he can summon an army of spirit soldiers has been given command of a gate.', [
  ch('Hold your stretch of the wall', 'fitness', 60, 'Your stretch held. Not all of them did.', { valour: 2 }, 'The wall was breached beside you.', { hp: -18, slain: 0.08 }),
  safe('Get your family out through the south gate', 'You got them out.', { karma: 2 }),
]);
sgnamed('yancheng', 'Yancheng, 1140', 'Wuzhu’s armoured cavalry is charging with the horses chained together in threes. Yue Fei has told his infantry to go in low with long axes.', [
  ch('Go in under the horses and cut their legs', 'fitness', 60, 'One horse fell and dragged down the other two. The charge broke. Yue Fei saw you.', { valour: 3, plunder: 2 }, 'A hoof caught you.', { hp: -16, slain: 0.05 }),
  safe('Shoot from the second rank', 'The Jin fell back.', { valour: 1, plunder: 1 }),
]);
sgnamed('caishi', 'Caishi, 1161', 'The Jin emperor is crossing the Yangtze with hundreds of boats. Our paddle-wheel warships, turned by men on treadmills inside, are going out to meet them, and the catapults are loaded with thunderclap bombs.', [
  ch('Work the treadmill on the lead ship', 'fitness', 55, 'Your ship rammed straight through their boats. The river was full of Jin soldiers.', { valour: 3, plunder: 2 }, 'A grapple dragged your ship against theirs, and they boarded.', { hp: -14, slain: 0.04 }),
  safe('Light the bombs on the bank', 'The smoke and the bangs threw their boats into panic.', { valour: 1, plunder: 1 }),
]);
sgnamed('huai', 'The Huai River', 'Han Tuozhou’s war has gone wrong. The Jin are counter-attacking along the Huai, and our commanders are blaming each other.', [
  ch('Cover the retreat across the river', 'confidence', 55, 'You got your men across.', { valour: 2 }, 'You were caught on the wrong bank.', { hp: -14, slain: 0.05 }),
  safe('Retreat with the army', 'Back over the river.', {}),
]);
sgnamed('luoyang', 'Luoyang, 1234', 'We have marched into the old capitals, empty and burned. The grain has not come. The Mongols are breaking the dykes of the Yellow River.', [
  ch('Hold the army together as the water rises', 'discipline', 55, 'Your unit got out.', { valour: 2 }, 'The flood took half your company.', { hp: -16, slain: 0.06 }),
  safe('Run for the south', 'You ran with everyone else.', {}),
]);
sgnamed('diaoyu', 'Diaoyu Fortress', 'The fortress sits on a mountain between two rivers. The Great Khan Möngke himself is besieging it.', [
  ch('Join the night sally', 'fitness', 55, 'You burned their siege towers.', { valour: 3, plunder: 1 }, 'You were caught outside the gate.', { hp: -14, slain: 0.05 }),
  safe('Hold the walls', 'The Mongols could not take it.', { valour: 1 }),
]);
sgnamed('xiangyang', 'Xiangyang', 'The fifth year of the siege. The relief fleet broke through with salt and cloth, and its commanders died doing it. Now the Persian engines are throwing stones that crash through the walls.', [
  ch('Rebuild the wall under fire', 'fitness', 60, 'The wall stood another day.', { valour: 2 }, 'A stone hit the wall beside you.', { hp: -18, slain: 0.07 }),
  safe('Keep watch on the river', 'You watched the city surrender.', {}),
]);
sgnamed('dingjiazhou', 'Dingjiazhou, 1275', 'Jia Sidao has brought the last great army down the Yangtze. The Mongol guns have opened up, and the commander of the van has already run.', [
  ch('Rally your men', 'confidence', 60, 'Your men held long enough to get away.', { valour: 2 }, 'You went down in the panic.', { hp: -18, slain: 0.07 }),
  safe('Run', 'Everyone ran.', {}),
]);
sgnamed('alt', 'Battle', 'Two armies in the field.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('sg_after', 'rewards', 'The Rewards', 'The commander is giving out silver and bolts of silk to those who fought well.', [
  ch('Speak up for your section', 'confidence', 45, 'Extra silver for all of you.', { plunder: 2 }, 'Ignored.', {}),
  safe('Take what you are given', 'Fair shares.', { plunder: 1 }),
]);
c('sg_after', 'surgeon', 'The Surgeon', 'An army doctor with a printed manual of wounds is working his way through the wounded.', [
  safe('Help him', 'You held men down while he worked. He thanked you.', { karma: 3 }),
  safe('Rest', 'You slept for a day.', { hp: 4 }),
]);
c('sg_after', 'letter', 'The Letter Home', 'A scribe in the camp writes letters for soldiers who cannot.', [
  ch('Pay him to write home, and send money with it', 'none', 0, 'Your family will know you are alive.', { karma: 2, cash: -3 }, '', {}),
  safe('Send word with a man going home', 'Word went.', {}),
]);
c('sg_exam', 'cell', 'The Cell', 'Each candidate is locked into a cell with a board for a desk and a pot for a toilet, for three days. The man in the next cell is groaning.', [
  ch('Shut it out and write', 'discipline', 50, 'You wrote steadily until the candle went out.', { valour: 2 }, 'You lost half a day.', {}),
  safe('Write slowly and carefully', 'Neat, if not inspired.', { valour: 1 }),
]);
c('sg_exam', 'classics', 'The Classics', 'A passage from the Spring and Autumn Annals, with three commentaries on it. Explain what it means.', [
  ch('Quote all three and reconcile them', 'skill', 50, 'A masterly answer.', { valour: 2 }, 'You mixed up two of the commentaries.', {}),
  safe('Follow the commentary everyone follows', 'Correct, if ordinary.', { valour: 1 }),
]);
c('sg_exam', 'policy', 'The Policy Question', 'How should the state pay for the frontier armies without ruining the farmers?', [
  ch('Argue boldly for reform', 'smarts', 60, 'A brilliant essay — and the examiner agrees with you.', { valour: 3 }, 'Too bold. The examiner is of the other party.', {}),
  safe('Echo the classics and the chief councillor', 'Safe, and dull.', { valour: 1 }),
]);
c('sg_exam', 'poem', 'The Poem', 'A poem in the regulated form, on the theme “Spring rain on the palace gate”.', [
  ch('Write something fresh', 'confidence', 55, 'The examiner read it twice.', { valour: 2 }, 'Fresh, but you broke a tone rule.', {}),
  safe('A correct poem with the right rhymes', 'Correct.', { valour: 1 }),
]);
c('sg_exam', 'crib', 'The Crib Book', 'In the latrine you find a tiny printed book of model essays, small enough to hide in a sleeve.', [
  safe('Leave it where it is', 'You went back to your cell with nothing.', { karma: 2 }),
  ch('Take it', 'confidence', 50, 'Nobody saw. One of the essays is almost the same question.', { valour: 2, karma: -5 }, 'A guard saw, and took it. He wrote down your seat number.', { karma: -5 }),
]);
c('sg_exam', 'taboo', 'The Forbidden Character', 'Halfway down the page you realise you have written a character from the emperor’s personal name. It is forbidden.', [
  ch('Rewrite the whole page', 'discipline', 55, 'Rewritten in time.', { valour: 1 }, 'You ran out of time.', {}),
  safe('Leave it, and hope', 'You hoped.', {}),
]);
c('sg_exam', 'throne', 'The Final Question', '{boss} has set the final question: what makes a good minister?', [
  ch('Answer frankly: one who tells the ruler what he does not want to hear', 'smarts', 60, 'Frank and elegant. It was noticed.', { valour: 3 }, 'Frank, and not elegant.', {}),
  safe('Answer with the classics', 'Learned.', { valour: 1 }),
]);
c('sg_exam', 'candle', 'The Last Candle', 'Night has fallen. You have one candle and two essays to finish.', [
  ch('Write fast', 'skill', 50, 'Both finished, and both good.', { valour: 2 }, 'Both finished, both rushed.', {}),
  safe('Finish one well', 'One good essay, one half-done.', { valour: 1 }),
]);

// ------------------------------------------------------------ Edo Japan, 1700–1877 (0.32.0)
c('ed_fire', 'matoi', 'The Standard', 'The brigade’s standard — a great white tassel on a pole — has to go up on the roof next to the fire, to show where the firebreak will be. Whoever holds it stays until the brigade is done.', [
  ch('Take the standard up onto the roof', 'confidence', 60, 'You danced the standard on the ridge with the fire roaring beside you. The whole ward saw.', { valour: 3, fame: 1 }, 'The roof gave way under you.', { hp: -16, slain: 0.03 }),
  safe('Hold the ladder for the bearer', 'He came down singed and grinning.', { valour: 1 }),
]);
c('ed_fire', 'firebreak', 'The Firebreak', 'Water will not stop this one. The only way is to pull the houses down ahead of it with hooks and ropes.', [
  ch('Climb up and hook the beams', 'fitness', 55, 'The house came down in a cloud of dust, and the fire had nowhere to go.', { valour: 2 }, 'A beam fell on your shoulder.', { hp: -14, slain: 0.02 }),
  safe('Haul on the ropes', 'It came down.', { valour: 1 }),
]);
c('ed_fire', 'rival', 'The Rival Brigade', 'The brigade from the next ward has arrived and wants the honour of this fire. Their men are squaring up to yours with fire hooks.', [
  ch('Talk them into working together', 'confidence', 50, 'Both standards went up side by side.', { valour: 2 }, 'It turned into a brawl while the fire spread.', { hp: -8 }),
  safe('Leave the brawling to the hotheads', 'You kept working while they fought.', { valour: 1 }),
]);
c('ed_fire', 'child', 'The Child', 'A woman is screaming that her child is still inside a burning row-house.', [
  ch('Wrap yourself in a wet blanket and go in', 'fitness', 60, 'You came out with the child under your arm. The mother fell at your feet.', { valour: 3, karma: 4 }, 'The smoke drove you back, and you were burned.', { hp: -18, slain: 0.03 }),
  safe('Break through the back wall with a hook', 'The child came out through the hole, black with soot and alive.', { valour: 2, karma: 3 }),
]);
c('ed_fire', 'wind', 'The Wind Changes', 'The wind has swung round. Sparks are flying over your heads to the street behind.', [
  ch('Run ahead and soak the roofs', 'fitness', 50, 'The sparks fell on wet thatch and died.', { valour: 2 }, 'Too late — the street behind is burning.', { hp: -6 }),
  safe('Fall back with the brigade', 'You lived to fight it at the canal.', {}),
]);
c('ed_fire', 'storehouse', 'The Storehouse', 'A merchant is begging you to save his fireproof storehouse. The clay walls are cracking in the heat.', [
  ch('Seal the doors with wet mud', 'discipline', 50, 'The storehouse stood, black and steaming, with everything inside it safe. The merchant has promised you a reward.', { valour: 1, cash: 4 }, 'The doors burst open with the heat.', { hp: -6 }),
  safe('Tell him it is gone', 'It was.', {}),
]);
c('ed_stage', 'mie', 'The Pose', 'The climax of the scene: you must freeze in a great mie, eyes crossed, while the wooden clappers crack.', [
  ch('Hold it a breath longer than anyone dares', 'confidence', 55, 'The gallery roared your house name.', { valour: 2 }, 'You wobbled. Someone laughed.', {}),
  safe('Hold it as you were taught', 'Correct, and forgotten.', { valour: 1 }),
]);
c('ed_stage', 'onnagata', 'The Woman’s Role', 'You are playing a court lady tonight. Every movement — the walk, the turn of the wrist, the voice — must be more womanly than any woman.', [
  ch('Play her with real grief', 'skill', 55, 'Women in the audience wept, and copied your hairstyle the next day.', { valour: 3 }, 'Stiff. The critics were cruel.', {}),
  safe('Play her by the book', 'Graceful enough.', { valour: 1 }),
]);
c('ed_stage', 'hanamichi', 'The Flower Path', 'Your exit is down the hanamichi, the walkway through the audience, close enough to touch.', [
  ch('Stop halfway and turn back with a look', 'confidence', 50, 'The whole house held its breath.', { valour: 2 }, 'You stopped, and forgot why.', {}),
  safe('Walk off with dignity', 'Dignified.', { valour: 1 }),
]);
c('ed_stage', 'rival', 'The Rival', '{opp} has been changing the blocking so that you end up behind a screen.', [
  ch('Outplay him in front of the audience', 'skill', 55, 'The audience followed you, screen or no screen.', { valour: 2 }, 'He won that round.', {}),
  safe('Complain to {boss}', 'He promised to sort it out.', {}),
]);
c('ed_stage', 'quickchange', 'The Quick Change', 'In the middle of a dance your costume is to be pulled away by the stagehands to reveal another underneath, in one movement.', [
  ch('Trust them and spin', 'discipline', 50, 'A flash of new colour, and the gasp of a thousand people.', { valour: 2 }, 'A thread caught. You finished the dance in half of each costume.', {}),
  safe('Do the slow version', 'It worked.', { valour: 1 }),
]);
c('ed_stage', 'ghost', 'The Ghost', 'You are playing a ghost tonight, rising through the trapdoor in the smoke.', [
  ch('Make it truly frightening', 'skill', 55, 'A woman in the front row fainted. It will be in all the guidebooks.', { valour: 3 }, 'The trapdoor stuck halfway.', {}),
  safe('Play it as the old actors did', 'Spooky enough.', { valour: 1 }),
]);

// ------------------------------------------------------------ Tenochtitlan, 1500–1521 (0.33.0)
c('az_march', 'road', 'The Road', 'Twenty days’ march, each calpulli’s company behind its banner, the porters behind with toasted maize and bean cakes. Every town on the way must feed the army.', [
  ch('Keep your young men in line', 'discipline', 50, 'Your company arrived together and fit to fight.', { valour: 1 }, 'Two of them were caught stealing turkeys. The commander was not pleased.', {}),
  safe('March and keep quiet', 'Sore feet.', {}),
]);
c('az_march', 'scouts', 'The Scouts', 'The scouts have gone ahead in the night to count the enemy’s fires.', [
  ch('Go with them', 'fitness', 50, 'You crept close enough to hear them talk, and came back with their numbers.', { valour: 2 }, 'A dog barked. You ran.', { hp: -4 }),
  safe('Stay in camp', 'You slept.', {}),
]);
c('az_march', 'veteran', 'The Veteran', 'An old warrior with a jaguar skin is showing the young men how to take a man alive: strike the legs, never the head.', [
  ch('Practise with him until dark', 'discipline', 45, 'He nodded at you once. That was enough.', { valour: 1 }, 'You were too tired to learn anything.', {}),
  safe('Listen from the back', 'You heard most of it.', {}),
]);
c('az_battle', 'charge', 'The Charge', 'The conch shells sound. The two armies run at each other shouting, and the slings and darts come first.', [
  ch('Run ahead to find a man of your own', 'confidence', 55, 'You picked your man, and he was yours.', { valour: 2 }, 'A sling stone caught you on the head.', { hp: -14, slain: 0.03 }),
  safe('Stay with your company', 'The line held, and you held with it.', { valour: 1, hp: -3 }),
]);
c('az_battle', 'capture', 'The Captive', 'You have beaten a warrior to his knees. He still has his club, and he is looking at you.', [
  ch('Take him alive', 'fitness', 55, 'You twisted the club out of his hand and tied him with your sash. Your captive.', { valour: 3 }, 'He fought you off and was gone in the crowd.', { hp: -8 }),
  safe('Leave him and keep going', 'You let him go.', {}),
]);
c('az_battle', 'outnumbered', 'Outnumbered', 'Three of them have cut you off from your company.', [
  ch('Fight your way back', 'fitness', 55, 'You broke through.', { valour: 2 }, 'They nearly had you.', { hp: -16, slain: 0.05 }),
  safe('Run for it', 'You ran. Nobody saw — you hope.', { hp: -4 }),
]);
const aznamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('az_named', id, title, text, choices);
aznamed('soconusco', 'Xoconochco', 'Hot coast country, cacao trees, and towns that will not pay tribute. Ahuitzotl wants their quetzal feathers and their cacao.', [
  ch('Go over the palisade first', 'confidence', 55, 'The town fell, and you were the first in.', { valour: 3 }, 'You were wounded on the stakes.', { hp: -14, slain: 0.03 }),
  safe('Hold the road behind', 'The town surrendered and agreed to pay.', { valour: 1 }),
]);
aznamed('mixteca', 'The Mountain Towns', 'Mixtec towns on steep hills, with walls. Their warriors are good, and they know the paths.', [
  ch('Climb the back path at night', 'fitness', 55, 'You were inside the walls before they woke.', { valour: 3 }, 'You fell on the rocks.', { hp: -14, slain: 0.03 }),
  safe('Wait for the siege to work', 'They came out to talk in the end.', { valour: 1 }),
]);
aznamed('flower', 'The Flower War', 'A war arranged by both sides, on a set day, on an open field — not to conquer, but to take captives and show courage.', [
  ch('Seek out the best warrior on their side', 'confidence', 60, 'You fought him in front of both armies, and took him.', { valour: 4 }, 'He was better than you.', { hp: -16, slain: 0.04 }),
  safe('Take what comes to you', 'A long day of fighting.', { valour: 2 }),
]);
aznamed('tlaxcala', 'Tlaxcala', 'The Tlaxcalans have never been conquered, and they are fighting on their own ground with everything they have.', [
  ch('Stand your ground', 'discipline', 60, 'You held, while others broke.', { valour: 2 }, 'The rout swept you away.', { hp: -18, slain: 0.07 }),
  safe('Fall back in good order', 'A hard retreat.', {}),
]);
aznamed('triste', 'The Night of Sorrows', 'Rain at midnight, and the Spaniards are slipping out along the Tlacopan causeway with a portable bridge and their gold. A woman fetching water has seen them and raised the cry.', [
  ch('Go after them in a war canoe', 'confidence', 55, 'The canal was full of drowned men and horses and gold. They are gone from the city.', { valour: 3 }, 'A crossbow bolt found you in the dark.', { hp: -16, slain: 0.05 }),
  safe('Hold the causeway gap', 'They could not cross. Not many did.', { valour: 2 }),
]);
aznamed('siege', 'The Siege', 'The Spaniards’ boats with sails and cannon are on the lake, and their Tlaxcalan allies are filling the canals with the rubble of our houses. There is no water but the salt lake, and no food.', [
  ch('Fight at the barricade in Tlatelolco', 'confidence', 60, 'You held the barricade another day.', { valour: 2 }, 'The cannon fired into the barricade.', { hp: -20, slain: 0.1 }),
  safe('Get the old and the children across in canoes', 'You got some of them out.', { karma: 4 }),
]);
aznamed('alt', 'Battle', 'Two armies on the plain.', [
  ch('Find a man of your own', 'confidence', 55, 'You took him.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.03 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
c('az_after', 'insignia', 'The Insignia', 'Back in the city, the tlatoani gives out cloaks and insignia to the warriors who took captives.', [
  safe('Stand in line with the others', 'The cloaks were painted with the designs only brave men may wear.', {}),
]);
c('az_after', 'wounded', 'The Wounded', 'The healers are cleaning wounds with herbs and binding them with maguey fibre.', [
  safe('Help them', 'You held men while the healers worked.', { karma: 3 }),
  safe('Rest', 'You slept two days.', { hp: 4 }),
]);
c('az_after', 'songs', 'The Songs', 'The men of your company are singing the songs of war around the fire.', [
  ch('Sing your own song', 'confidence', 45, 'They took it up. It will be sung in the house of youth.', { fame: 1 }, 'Your voice cracked.', {}),
  safe('Listen', 'The fire burned down.', {}),
]);
c('az_ball', 'serve', 'The Serve', 'The heavy rubber ball comes at you fast and low. Hands and feet are forbidden: hips, thighs and elbows only.', [
  ch('Throw yourself down and hip it back', 'fitness', 55, 'A perfect return, skidding across the court.', { valour: 2 }, 'It got past you. Your hip is skinned raw.', { hp: -4 }),
  safe('Let your partner take it', 'He took it.', { valour: 1 }),
]);
c('az_ball', 'ring', 'The Stone Ring', 'The ball is high and coming towards you — and above you, the stone ring set in the wall. Nobody has put it through in years.', [
  ch('Go for the ring', 'confidence', 65, 'Through the ring! The game is over, and by custom you may take the cloaks of every spectator.', { valour: 4 }, 'It hit the stone and bounced away.', {}),
  safe('Play it safe', 'A good point.', { valour: 1 }),
]);
c('az_ball', 'bets', 'The Bets', 'Lords in the gallery are betting jade, slaves and houses on the game. One of them catches your eye and nods.', [
  safe('Ignore him and play to win', 'You played your game.', { valour: 1 }),
  ch('Play a little worse, for a gift', 'discipline', 50, 'Your side lost by one point. A bundle of fine cloaks arrived at your house.', { cash: 6, karma: -4 }, 'You lost by too much. People noticed.', { karma: -4 }),
]);
c('az_ball', 'tired', 'The Long Game', 'The game has gone on all afternoon. Your legs are shaking.', [
  ch('Find one more effort', 'discipline', 55, 'You outlasted them.', { valour: 2 }, 'You collapsed on the court.', { hp: -6 }),
  safe('Slow the game down', 'You got your breath back.', { valour: 1 }),
]);
c('az_ball', 'elbow', 'The Elbow', 'A rival player keeps catching you with his elbow when the judges are not looking.', [
  ch('Pay him back', 'fitness', 50, 'He stopped.', { valour: 1 }, 'The judges saw you, not him.', {}),
  safe('Play around him', 'You went round him all day.', { valour: 1 }),
]);
c('az_ball', 'crowd', 'The Crowd', 'The gallery is chanting your name.', [
  ch('Play to them', 'confidence', 50, 'A spectacular save, right under the gallery.', { valour: 2, fame: 1 }, 'You showed off and lost the point.', {}),
  safe('Keep your mind on the ball', 'Steady.', { valour: 1 }),
]);

// ------------------------------------------------------------ Cusco, 1500–1536 (0.34.0)
c('ic_march', 'road', 'The Royal Road', 'Stone steps up the mountainside, rope bridges over the gorges, and a storehouse full of food every day’s march. The army moves like a river.', [
  ch('Keep your ten together on the climb', 'discipline', 45, 'Not one of them fell behind.', { valour: 1 }, 'Two fell sick with the height and had to be left at a way station.', {}),
  safe('Walk and chew coca', 'The coca kept the cold and the hunger away.', {}),
]);
c('ic_march', 'bridge', 'The Bridge', 'A rope bridge over a gorge so deep you cannot hear the river. It sways with every step.', [
  ch('Cross it carrying a load for a man who is afraid', 'confidence', 50, 'You crossed twice. He will not forget it.', { valour: 2, karma: 2 }, 'Halfway across you froze.', {}),
  safe('Cross without looking down', 'You crossed.', {}),
]);
c('ic_march', 'storehouse', 'The Storehouse', 'At the way station, the storehouse-keeper counts out maize, dried llama meat and new sandals for every man, checking each against his quipu.', [
  safe('Take your share', 'Fed and shod.', { hp: 3 }),
  ch('Talk him into a little extra for your ten', 'confidence', 45, 'He gave it, and wrote it down.', { valour: 1 }, 'He reported you.', {}),
]);
c('ic_battle', 'slings', 'The Slings', 'The two armies face each other across a valley. The slingers go first: stones the size of eggs, hard enough to break a shield.', [
  ch('Stand in the front rank of slingers', 'discipline', 55, 'Your stones broke their line before the clubs met.', { valour: 2 }, 'A stone caught you on the head.', { hp: -14, slain: 0.03 }),
  safe('Keep behind your shield', 'The stones rattled off.', { valour: 1, hp: -2 }),
]);
c('ic_battle', 'mace', 'The Mace', 'The lines have met. It is clubs and star-headed maces now.', [
  ch('Push forward through the press', 'fitness', 55, 'Their line broke where you pushed.', { valour: 2 }, 'A mace caught your shoulder.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The line held.', { valour: 1, hp: -3 }),
]);
c('ic_battle', 'fortress', 'The Fortress', 'They are holding a hilltop fortress with three walls.', [
  ch('Climb the wall under the stones', 'confidence', 60, 'You were over the first wall.', { valour: 3, plunder: 1 }, 'A stone knocked you off the wall.', { hp: -16, slain: 0.05 }),
  safe('Wait for their water to run out', 'It ran out.', { valour: 1 }),
]);
const icnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('ic_named', id, title, text, choices);
icnamed('forest', 'The Cloud Forest', 'The Chachapoyas fight from the trees and the mists, and know every path. Men from the mountains sicken in the wet heat.', [
  ch('Hunt them through the forest', 'fitness', 55, 'You found their village before they found you.', { valour: 2, plunder: 2 }, 'An ambush in the mist.', { hp: -14, slain: 0.04 }),
  safe('Hold the road', 'The road held.', { plunder: 1 }),
]);
icnamed('north', 'Pasto', 'Cold, wet, rough country at the edge of the world, and people who will not stay conquered.', [
  ch('Lead the night attack', 'confidence', 55, 'Their fortress fell before dawn.', { valour: 3, plunder: 2 }, 'They were waiting.', { hp: -16, slain: 0.05 }),
  safe('Build the new fort', 'The fort went up.', { plunder: 1 }),
]);
icnamed('carangui', 'Yahuarcocha', 'The Carangui have been driven down to the lake shore. Huayna Capac has ordered no mercy.', [
  ch('Spare the ones who surrender', 'confidence', 50, 'You sent a few dozen away alive, and nobody stopped you.', { valour: 1, karma: 5 }, 'Your captain saw.', { karma: 3 }),
  safe('Follow orders', 'The lake ran red.', { valour: 2, plunder: 2, karma: -5 }),
]);
icnamed('brothers', 'The Apurímac', 'Inca against Inca: Huáscar’s army against Atahualpa’s veterans from the north, at the crossing of the great river.', [
  ch('Hold the bridge', 'discipline', 60, 'You held it while your army crossed.', { valour: 2 }, 'They broke through.', { hp: -18, slain: 0.06 }),
  safe('Fall back towards Cusco', 'A long retreat.', {}),
]);
icnamed('siege', 'Sacsayhuamán', 'The great fortress above Cusco is ours, and the Spaniards are trapped in the city below. Their horsemen are coming up the slope to take it back.', [
  ch('Hold the walls against the horses', 'confidence', 60, 'They broke against the zigzag walls, and their captain fell.', { valour: 3 }, 'They took the tower.', { hp: -18, slain: 0.07 }),
  safe('Sling red-hot stones onto the roofs below', 'The thatch of the city burned.', { valour: 1 }),
]);
icnamed('alt', 'Battle', 'Two armies in a high valley.', [
  ch('Fight in the front rank', 'fitness', 50, 'The enemy broke.', { valour: 2, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('ic_after', 'feast', 'The Victory Feast', 'The Sapa Inca gives a feast for the army: chicha, meat, and bolts of fine cloth for the brave.', [
  safe('Drink with your ten', 'The best night of the campaign.', {}),
]);
c('ic_after', 'wounded', 'The Wounded', 'The healers are setting bones and packing wounds with herbs. One is drilling a hole in a man’s skull to let out the pressure.', [
  safe('Help them', 'The man with the hole in his head lived.', { karma: 3 }),
  safe('Rest', 'You slept two days.', { hp: 4 }),
]);
c('ic_after', 'colonists', 'The Colonists', 'The conquered land is being resettled with loyal families from elsewhere. Your captain asks if you want to stay as a colonist, with land.', [
  safe('Go home', 'Home to your ayllu.', {}),
  safe('Ask for land here, but go home first', 'He wrote it on a quipu.', { plunder: 1 }),
]);
c('ic_chasqui', 'handoff', 'The Handoff', 'You hear the conch shell of the runner coming up the path. He will shout the message once, and you must have it word for word, with the quipu.', [
  ch('Run alongside and take it at full speed', 'confidence', 55, 'Word for word, without breaking stride.', { valour: 2 }, 'You mixed up two words, and had to run back to ask.', {}),
  safe('Stop him and hear it twice', 'Slower, but right.', { valour: 1 }),
]);
c('ic_chasqui', 'pass', 'The High Pass', 'Your stretch crosses a pass above the clouds. The air is thin and the wind is full of ice.', [
  ch('Run it without stopping', 'fitness', 60, 'You came over the pass like a deer.', { valour: 2 }, 'You had to stop, gasping, behind a rock.', { hp: -4 }),
  safe('Walk the steepest part', 'Steady.', { valour: 1 }),
]);
c('ic_chasqui', 'fish', 'Fresh Fish', 'The bundle you are carrying is fish from the sea, for the Sapa Inca’s table in Cusco. It must arrive in two days or it will spoil.', [
  ch('Run faster than you have ever run', 'fitness', 55, 'It reached Cusco with the eyes still bright.', { valour: 3 }, 'You twisted an ankle.', { hp: -6 }),
  safe('Keep a steady pace', 'It arrived. Fresh enough.', { valour: 1 }),
]);
c('ic_chasqui', 'bridge', 'The Bridge in the Storm', 'The rope bridge on your stretch is swinging wildly in a storm.', [
  ch('Cross anyway', 'confidence', 55, 'You crossed, soaked and shaking.', { valour: 2 }, 'You slipped, and hung on by your hands.', { hp: -8 }),
  safe('Wait for a lull', 'You lost a little time.', { valour: 1 }),
]);
c('ic_chasqui', 'stranger', 'A Traveller', 'A man on the road with no sign of permission from the Inca’s officials. Nobody travels the royal road without leave.', [
  safe('Report him at the next post', 'The road wardens took him.', { valour: 1 }),
  safe('Let him be', 'Not your business.', { karma: 1 }),
]);
c('ic_chasqui', 'night', 'The Night Run', 'An urgent message: the relay is running through the night by torchlight.', [
  ch('Run your stretch in the dark', 'discipline', 55, 'The torch never went out.', { valour: 2 }, 'You lost the path and wasted an hour.', {}),
  safe('Run with a second man', 'Slower, but safe.', { valour: 1 }),
]);

// ------------------------------------------------------------ Victorian London, 1840–1918 (0.35.0)
c('vc_march', 'troopship', 'The Troopship', 'Weeks at sea, packed below decks, seasick and bored, with the sergeant-major finding work for idle hands.', [
  ch('Keep your section fit with drill on deck', 'discipline', 45, 'Your men landed fit to march.', { valour: 1 }, 'Half of them were too sick to stand.', {}),
  safe('Play cards and wait', 'You lost your pay at crown and anchor.', {}),
]);
c('vc_march', 'fever', 'The Fever Camp', 'More men are dying of fever and cholera in camp than the enemy will ever kill.', [
  ch('Boil your water, whatever the others say', 'discipline', 50, 'You stayed well while the tents emptied around you.', { valour: 1 }, 'You caught it anyway.', { hp: -14, slain: 0.03 }),
  safe('Trust to luck', 'Luck held.', { hp: -4 }),
]);
c('vc_march', 'inspection', 'The Inspection', 'The colonel is inspecting the battalion: buttons, pipeclay, rifles.', [
  ch('Turn out perfectly', 'discipline', 45, 'The colonel stopped in front of you and nodded.', { valour: 1 }, 'A speck of rust. Extra fatigues.', {}),
  safe('Turn out well enough', 'Passed.', {}),
]);
c('vc_battle', 'line', 'The Thin Red Line', 'Enemy cavalry is coming on at the charge. The order is to stand in two ranks and fire volleys.', [
  ch('Hold your fire until the order', 'discipline', 55, 'The volley stopped them dead twenty yards off.', { valour: 2 }, 'You fired too soon, and they came on.', { hp: -14, slain: 0.04 }),
  safe('Fire with the rest', 'The line held.', { valour: 1, hp: -3 }),
]);
c('vc_battle', 'square', 'The Square', 'Form square! The enemy is coming at you from every side.', [
  ch('Close the gap in the corner', 'fitness', 55, 'The square held, because you held.', { valour: 3 }, 'They broke into the corner.', { hp: -16, slain: 0.05 }),
  safe('Keep your place in the rank', 'The square held.', { valour: 1 }),
]);
c('vc_battle', 'wounded', 'The Wounded Officer', 'Your officer is down between the lines, under fire.', [
  ch('Go out and bring him in', 'confidence', 60, 'You carried him back through the fire. Men are already saying you should have the Cross.', { valour: 4 }, 'You were hit going out.', { hp: -18, slain: 0.06 }),
  safe('Stay in cover', 'The stretcher-bearers got him after dark.', {}),
]);
const vcnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('vc_named', id, title, text, choices);
vcnamed('crimea', 'The Crimea', 'The heights above the Alma; then the winter before Sevastopol, in summer uniforms, in the mud and the snow, with the supplies rotting in the harbour at Balaclava.', [
  ch('Storm the Russian redoubt at the Alma', 'confidence', 60, 'Over the earthworks and into the guns.', { valour: 3, plunder: 1 }, 'The grapeshot swept the slope.', { hp: -18, slain: 0.06 }),
  safe('Dig in for the winter', 'You survived the winter. Many did not.', { hp: -8 }),
]);
vcnamed('lucknow', 'Lucknow', 'The relief column is fighting its way through the streets to the Residency, where the garrison has held out for months.', [
  ch('Go through the breach in the Secundra Bagh', 'confidence', 60, 'Through, and on to the Residency.', { valour: 3, plunder: 2 }, 'Shot in the breach.', { hp: -18, slain: 0.06 }),
  safe('Hold the street behind', 'The column got through.', { valour: 1 }),
]);
vcnamed('china', 'The Taku Forts', 'Mud flats, ditches full of spikes, and the forts at the mouth of the river to Peking.', [
  ch('Wade the ditches under fire', 'fitness', 55, 'Into the fort.', { valour: 2, plunder: 2 }, 'Stuck in the mud under the guns.', { hp: -14, slain: 0.04 }),
  safe('Cover the assault', 'The forts fell.', { plunder: 1 }),
]);
vcnamed('abyssinia', 'Magdala', 'Four hundred miles of mountains, with elephants carrying the guns, to free the prisoners of the Emperor Tewodros.', [
  ch('Lead the climb up to the fortress gate', 'fitness', 55, 'You were first through the gate.', { valour: 3, plunder: 2 }, 'You fell on the rocks.', { hp: -12 }),
  safe('Bring up the guns', 'Magdala fell.', { plunder: 1 }),
]);
vcnamed('zulu', 'Zululand', 'The Zulu army moves faster than horses, in the shape of a bull’s horns. Isandlwana was lost; at Rorke’s Drift a hundred and fifty men behind mealie bags held off four thousand.', [
  ch('Hold the mealie-bag wall', 'discipline', 60, 'You held through the night. At dawn they were gone.', { valour: 4 }, 'They came over the wall.', { hp: -18, slain: 0.06 }),
  safe('Pass ammunition from the store', 'The rounds never ran out.', { valour: 2 }),
]);
vcnamed('afghan', 'The March to Kandahar', 'Three hundred miles in twenty days, in the Afghan summer, to relieve Kandahar.', [
  ch('Keep up the pace', 'fitness', 55, 'You arrived in time.', { valour: 2, plunder: 1 }, 'You collapsed with heat.', { hp: -10 }),
  safe('March and endure', 'You arrived.', { plunder: 1 }),
]);
vcnamed('egypt', 'Tel el-Kebir', 'A night march across the desert, guided by the stars, to attack the Egyptian trenches at dawn.', [
  ch('Go over the trench with the bayonet', 'confidence', 55, 'It was over in an hour.', { valour: 3, plunder: 2 }, 'A bullet in the first rush.', { hp: -14, slain: 0.04 }),
  safe('Follow the second line', 'The trenches fell.', { plunder: 1 }),
]);
vcnamed('sudan', 'Up the Nile', 'Whaleboats and camels up the cataracts of the Nile to save General Gordon in Khartoum.', [
  ch('Push the boats up the rapids', 'fitness', 55, 'You reached Khartoum two days too late. Gordon was dead.', { valour: 2 }, 'Your boat overturned.', { hp: -12 }),
  safe('Ride with the Camel Corps', 'Too late.', {}),
]);
vcnamed('omdurman', 'Omdurman', 'Fifty thousand Dervishes charging across the open plain into Maxim guns.', [
  ch('Ride with the Lancers', 'confidence', 60, 'The charge went into a hidden gully full of men, and came out the other side.', { valour: 3, plunder: 1 }, 'Unhorsed in the gully.', { hp: -16, slain: 0.05 }),
  safe('Stay in the zariba and fire', 'It was not a battle. It was an execution.', { valour: 1, karma: -2 }),
]);
vcnamed('boer', 'South Africa', 'Boer farmers on horseback with Mauser rifles, who shoot from cover at a mile and are gone before you can reach them.', [
  ch('Rush the kopje', 'confidence', 60, 'You took the hill. They were already gone.', { valour: 3 }, 'Cut down on the open veldt.', { hp: -16, slain: 0.05 }),
  safe('Advance by rushes, the new way', 'Slow, and alive.', { valour: 1 }),
]);
vcnamed('flanders', 'The Western Front', 'The whistle blows. Over the top, across no man’s land, towards the wire.', [
  ch('Go forward to the wire', 'confidence', 65, 'You reached their trench and held it until night.', { valour: 4 }, 'The machine guns.', { hp: -22, slain: 0.12 }),
  safe('Go to ground in a shell hole', 'You crawled back after dark.', { hp: -6 }),
]);
vcnamed('alt', 'Battle', 'A frontier battle at the edge of the empire.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 2 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { plunder: 1 }),
]);
c('vc_after', 'letter', 'The Letter Home', 'A quiet evening, a stub of pencil, and a page to send home.', [
  safe('Write it all down', 'Your mother kept that letter all her life.', { karma: 1 }),
  safe('Write that everything is fine', 'She did not believe you.', {}),
]);
c('vc_after', 'hospital', 'The Field Hospital', 'Nurses in grey, carbolic and clean sheets — not like the old days.', [
  safe('Rest', 'Two weeks between clean sheets.', { hp: 6 }),
]);
c('vc_after', 'medal', 'The Medal Parade', 'The campaign medal, with a clasp for each battle.', [
  safe('Polish it for the parade', 'It shines.', {}),
]);
c('lo_beat', 'fog', 'The Fog', 'A pea-souper: you cannot see your own hand. Somewhere ahead, someone is running.', [
  ch('Go after the footsteps', 'fitness', 50, 'You caught a burglar with a bag of silver.', { valour: 2 }, 'You ran into a lamp-post.', { hp: -4 }),
  safe('Spring your rattle and stay put', 'Help came. The footsteps were gone.', { valour: 1 }),
]);
c('lo_beat', 'pickpocket', 'The Pickpocket', 'A boy in a man’s coat lifts a gentleman’s watch on the Strand.', [
  ch('Collar him', 'fitness', 50, 'Caught. The magistrate gave him a month.', { valour: 2 }, 'Gone into the crowd.', {}),
  ch('Follow him back to his den', 'discipline', 55, 'You found a room full of stolen handkerchiefs and an old man teaching boys.', { valour: 3 }, 'They spotted you.', { hp: -4 }),
]);
c('lo_beat', 'drunk', 'Saturday Night', 'A drunk is fighting everyone outside the gin palace, and the crowd is cheering him on.', [
  ch('Talk him down', 'confidence', 50, 'He went home quietly. The crowd booed you.', { valour: 1 }, 'He hit you.', { hp: -6 }),
  safe('Take him in on a wheelbarrow', 'The traditional method.', { valour: 1 }),
]);
c('lo_beat', 'river', 'The River', 'A body in the Thames at Wapping Stairs, caught on a mooring rope.', [
  ch('Ask questions along the wharves', 'discipline', 50, 'You found out who she was, and who had last seen her.', { valour: 2 }, 'Nobody saw anything.', {}),
  safe('Report it to the station', 'Another unknown, buried by the parish.', {}),
]);
c('lo_beat', 'bribe', 'The Publican', 'The publican on your beat offers you a little something to forget his late hours.', [
  safe('Refuse', 'He looked at you like you were mad.', { karma: 2 }),
  ch('Take it', 'confidence', 50, 'A few shillings a week. Nobody knows.', { cash: 2, karma: -4 }, 'The sergeant saw.', { karma: -4 }),
]);
c('lo_beat', 'crowd', 'The Crowd', 'A crowd has gathered outside a baker’s accused of selling short weight. Stones are being picked up.', [
  ch('Stand in front of the shop and talk', 'confidence', 55, 'You got them to send for the inspector of weights instead.', { valour: 2 }, 'A stone hit you.', { hp: -8 }),
  safe('Send for more constables', 'They came, and the crowd broke up.', { valour: 1 }),
]);

// ------------------------------------------------------------ The American frontier, 1850– (0.37.0)
c('fw_trail', 'river', 'The River Crossing', 'The Platte is a mile wide and an inch deep, they say — except where it is not. The wagons ahead are fording; a ferryman on the bank wants five dollars a wagon.', [
  ch('Caulk the wagon box and float it across', 'smarts', 50, 'It floated. Your oxen swam, and you came out on the far bank soaked and whole.', { valour: 2 }, 'The current took the wagon broadside. You saved the oxen and lost half the flour.', { hp: -6, cash: -15 }),
  safe('Pay the ferryman', 'Five dollars, and dry feet.', { cash: -5, valour: 1 }),
]);
c('fw_trail', 'cholera', 'Cholera Camp', 'Fresh graves by the trail, and a wagon ahead flying a rag to say there is sickness aboard.', [
  ch('Camp upstream and boil every drop', 'discipline', 50, 'Your wagon passed through the sickness untouched.', { valour: 2 }, 'You were doubled over for four days, and lived.', { hp: -14, slain: 0.03 }),
  safe('Push on fast past the sick wagons', 'You kept moving and kept your distance.', { hp: -3, valour: 1 }),
]);
c('fw_trail', 'buffalo', 'The Herd', 'Buffalo — more than anyone can count — crossing the trail ahead for most of a day. The ground shakes.', [
  ch('Wait it out, oxen calm and wagons circled', 'discipline', 45, 'The herd passed. Nobody stampeded.', { valour: 2 }, 'Your oxen bolted, and it took a day to round them up.', { hp: -4 }),
  safe('Swing wide around them', 'Two days lost, but no trouble.', { valour: 1 }),
]);
c('fw_trail', 'pass', 'South Pass', 'The Continental Divide. Beyond it every creek runs to the Pacific — and the grass is thin and the oxen thinner.', [
  ch('Lighten the wagon: leave the furniture by the trail', 'smarts', 45, 'Grandmother’s dresser stays in Wyoming. The oxen thank you.', { valour: 2 }, 'You kept too much, and an ox died in the traces.', { cash: -20 }),
  safe('Rest the stock for two days at the springs', 'Fat oxen, and you are behind the others.', { valour: 1 }),
]);
c('fw_trail', 'trade', 'The Shoshone Camp', 'A Shoshone band has come to the trail to trade — fresh salmon and buffalo robes for cloth, knives and coffee.', [
  ch('Trade fairly and learn the way ahead', 'confidence', 45, 'They told you where the grass was and how to cross the Snake. You traded well.', { valour: 2, karma: 2 }, 'You could not make yourself understood.', {}),
  safe('Keep to the wagons', 'The trade went on without you.', {}),
]);
c('fw_trail', 'snow', 'The Sierra', 'Late October, the last mountains, and snow on the peaks. Everyone has heard what happened to the Donner party.', [
  ch('Drive through the night for the summit', 'fitness', 55, 'Over the pass with the first snow falling behind you.', { valour: 3 }, 'Snow to your waist. You lost the wagon and walked out with the oxen.', { hp: -14, cash: -30, slain: 0.03 }),
  safe('Take the longer, lower route', 'Two weeks more, and safe.', { hp: -4, valour: 1 }),
]);
c('fw_trail', 'desert', 'The Forty-Mile Desert', 'No grass, no water, alkali dust, and the bones of oxen all along the way.', [
  ch('Cross at night and save the water', 'discipline', 50, 'Across by dawn, every animal alive.', { valour: 2 }, 'You ran dry at noon. The oxen staggered in, two short.', { hp: -10 }),
  safe('Follow the wagons ahead', 'Slow and thirsty.', { hp: -5 }),
]);
c('fw_claim', 'pan', 'The Pan', 'Ice-cold water to your knees, and the gravel swirling in the pan.', [
  ch('Work the bend where the current slows', 'smarts', 45, 'Colour in every pan.', { valour: 2 }, 'Sand, sand and sand.', {}),
  safe('Pan steady all day', 'An ounce, maybe.', { valour: 1, hp: -2 }),
]);
c('fw_claim', 'jumper', 'The Claim Jumper', 'A man has moved your stakes in the night and is digging on your ground with a shotgun leaning on the rocks.', [
  ch('Take it to the miners’ meeting', 'confidence', 50, 'The camp voted for you. He was told to be gone by sundown.', { valour: 2 }, 'He had more friends at the meeting than you.', { cash: -10 }),
  ch('Face him down', 'confidence', 60, 'He picked up his pan and left.', { valour: 3 }, 'He fired. The shot went wide, and you went for the sheriff.', { hp: -10, slain: 0.02 }),
  safe('Find another claim', 'There is always another creek.', {}),
]);
c('fw_claim', 'rocker', 'The Long Tom', 'Three men with a long tom can wash ten times the dirt of one man with a pan.', [
  ch('Go in as partners', 'confidence', 45, 'Honest partners, and a good season.', { valour: 2 }, 'Your partner left in the night with the poke.', { cash: -20 }),
  safe('Work alone', 'Slow and honest.', { valour: 1 }),
]);
c('fw_claim', 'flood', 'The Spring Flood', 'Snowmelt. The creek is rising by the hour, and your sluice is in the bed.', [
  ch('Save the sluice', 'fitness', 50, 'Dragged it clear as the water came over the bank.', { valour: 1 }, 'The flood took it, and nearly you.', { hp: -10, cash: -15 }),
  safe('Climb out and let it go', 'You built another.', { cash: -10 }),
]);
c('fw_claim', 'town', 'Saturday in Town', 'A week’s dust in your poke. In town: whiskey at a dollar a glass, faro tables, and a bath for the first time in a month.', [
  ch('One bath, one meal, and back to the creek', 'discipline', 50, 'Clean, fed, and the dust still in your poke.', { valour: 1 }, 'You meant to stop after one game of faro.', { cash: -25 }),
  safe('Spend the night in town', 'A grand night, and an empty poke.', { cash: -15, hap: 4 }),
]);
c('fw_march', 'camp', 'The Camp', 'Tents in rows, mud everywhere, and more men sick with measles and dysentery than fit for duty.', [
  ch('Keep your tent clean and your water boiled', 'discipline', 50, 'You stayed well when half the company was in the sick tent.', { valour: 1 }, 'Camp fever had you for a month.', { hp: -14, slain: 0.03 }),
  safe('Do as the others do', 'You were sick for a week.', { hp: -5 }),
]);
c('fw_march', 'march', 'The March', 'Twenty miles a day in brogans that do not fit, with forty pounds on your back and the dust of the regiment ahead in your teeth.', [
  ch('Keep up and keep your kit', 'fitness', 50, 'You marched into camp with the colours.', { valour: 1 }, 'Your feet gave out. The wagons picked you up.', { hp: -6 }),
  safe('Throw away the extra blanket', 'Lighter now. Colder later.', {}),
]);
c('fw_march', 'picket', 'Picket Duty', 'A night on picket. Across the creek the other side’s pickets are calling over, offering tobacco for coffee.', [
  ch('Trade — and keep your eyes open', 'confidence', 45, 'Good tobacco, and you learned which regiment was across the creek.', { valour: 2 }, 'The sergeant caught you.', {}),
  safe('Stay quiet and watch', 'A long, cold night.', {}),
]);
c('fw_battle', 'volley', 'Stand and Fire', 'The enemy line is coming across the field, a hundred yards and closing. The colonel says hold your fire.', [
  ch('Hold until the order, then fire low', 'discipline', 55, 'The volley staggered them. They fell back.', { valour: 2 }, 'You fired too soon, and they came on through the smoke.', { hp: -14, slain: 0.05 }),
  safe('Load and fire with the rest', 'The line held.', { valour: 1, hp: -3 }),
]);
c('fw_battle', 'colours', 'The Colours', 'The colour-bearer is down, and the flag is in the dirt. Every rifle on the other side is aimed at it.', [
  ch('Pick up the flag', 'confidence', 60, 'You carried the colours to the end of the day. They will put that in the regimental history.', { valour: 4 }, 'You were hit the moment you raised it.', { hp: -18, slain: 0.07 }),
  safe('Keep firing', 'Someone else picked it up.', { valour: 1 }),
]);
c('fw_battle', 'charge', 'The Charge', 'Fix bayonets! The order is to cross the open field to the stone wall.', [
  ch('Go forward with the first rank', 'fitness', 55, 'You reached the wall, and the enemy broke.', { valour: 3 }, 'You fell halfway across.', { hp: -16, slain: 0.06 }),
  safe('Go forward with the second', 'The first rank took the worst of it.', { valour: 1, hp: -4 }),
]);
const fwnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('fw_named', id, title, text, choices);
fwnamed('missouri', 'Wilson’s Creek', 'August heat, a cornfield and a hill they will call Bloody Hill. Missouri’s own war, brother against brother.', [
  ch('Hold the crest of the hill', 'discipline', 55, 'Six hours on the hill, and you were still there at the end.', { valour: 3 }, 'Hit on the crest.', { hp: -16, slain: 0.05 }),
  safe('Cover the retreat to Springfield', 'You fell back in good order.', { valour: 1 }),
]);
fwnamed('shiloh', 'Shiloh', 'A Sunday morning surprise in the woods by the church at Shiloh. By evening the Union army is backed up against the Tennessee river.', [
  ch('Hold the sunken road — the Hornet’s Nest', 'discipline', 60, 'You held for six hours, long enough for Grant to form his last line.', { valour: 4 }, 'Overrun in the Hornet’s Nest.', { hp: -18, slain: 0.07 }),
  safe('Fall back to the landing', 'Grant held at the landing, and the next day the gunboats and Buell’s army came.', { valour: 1 }),
]);
fwnamed('gettysburg', 'Gettysburg', 'The third day. Fifteen thousand Confederates are coming across a mile of open ground towards the ridge — towards you.', [
  ch('Stand at the wall by the copse of trees', 'confidence', 60, 'They reached the wall, and no further. You were there.', { valour: 4 }, 'Hit at the wall.', { hp: -20, slain: 0.08 }),
  safe('Fire from the ridge behind', 'The charge broke on the wall below.', { valour: 2 }),
]);
fwnamed('atlanta', 'Atlanta', 'The trenches around Atlanta, then the march to the sea — sixty miles wide, living off the country, burning as you go.', [
  ch('Lead a foraging party', 'smarts', 50, 'Hams, sweet potatoes and a mule, and nobody hurt.', { valour: 2, plunder: 2 }, 'Bushwhacked by cavalry.', { hp: -12 }),
  safe('Tear up rail line', 'Heat the rails, twist them round a tree — “Sherman’s neckties”.', { valour: 1, karma: -1 }),
]);
fwnamed('cuba', 'San Juan Heights', 'Rough Riders and the regulars — the Black troopers of the Ninth and Tenth Cavalry beside them — at the bottom of a hill, under Spanish Mausers.', [
  ch('Charge up Kettle Hill', 'fitness', 55, 'To the top, with Roosevelt waving his hat.', { valour: 3 }, 'A Mauser bullet in the long grass.', { hp: -14, slain: 0.04 }),
  safe('Bring up the Gatling guns', 'The Gatlings swept the crest, and the hill was taken.', { valour: 2 }),
]);
fwnamed('alt', 'Battle', 'A battle somewhere in the West.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
c('fw_after', 'letter', 'The Letter Home', 'A stub of pencil and a sheet of paper on your knee by the fire.', [
  safe('Write the truth', 'Your mother kept that letter all her life.', { karma: 1 }),
  safe('Write that everything is fine', 'She did not believe you.', {}),
]);
c('fw_after', 'hospital', 'The Field Hospital', 'A barn full of wounded, and the surgeons sawing. A woman from the Sanitary Commission is bringing water down the rows.', [
  safe('Help carry water', 'You stayed until the last man had a drink.', { karma: 2 }),
  safe('Rest while you can', 'You slept on the straw for a day.', { hp: 6 }),
]);
c('fw_after', 'payday', 'Payday', 'The paymaster has come, four months late.', [
  safe('Send it home', 'The family will eat this winter.', { karma: 1 }),
  safe('Spend it at the sutler’s', 'Canned peaches and tobacco.', { cash: 5, hap: 3 }),
]);

// ------------------------------------------------------------ Chicago, 1920– (0.38.0)
c('cg_run', 'load', 'The Brewery in Cicero', 'Midnight at a “closed” brewery. Forty barrels of beer to load onto a truck marked FRESH PRODUCE before the shift change at the police station.', [
  ch('Load fast and quiet', 'fitness', 45, 'Forty barrels in twenty minutes, and nobody on the street saw a thing.', { valour: 2 }, 'A barrel got away from you and burst all over the alley.', { hp: -3 }),
  safe('Keep watch at the corner', 'Nobody came.', { valour: 1 }),
]);
c('cg_run', 'hijack', 'The North Siders', 'A sedan is pulling alongside on Ogden Avenue. The men in it are not from your outfit, and they are not smiling.', [
  ch('Floor it through the red light', 'confidence', 55, 'You lost them under the El.', { valour: 3 }, 'They shot out a tyre. You got away on foot, without the beer.', { hp: -10, slain: 0.04 }),
  safe('Pull over and let them take it', 'They took the truck. The boss will not be pleased.', { valour: 0 }),
]);
c('cg_run', 'copper', 'The Copper', 'A patrolman has stepped into the street with his hand up.', [
  ch('Hand him an envelope and a smile', 'confidence', 45, 'He touched his cap and waved you on.', { valour: 2, cash: -20 }, 'He was honest. You spent the night in the lockup until the lawyer came.', { hp: -2 }),
  safe('Tell him it is fresh produce', 'He did not believe you, but he let you go.', { valour: 1 }),
]);
c('cg_run', 'raid', 'The Raid', 'You are carrying the last barrel into the speakeasy when somebody shouts “Feds!” and the back door bursts open.', [
  ch('Out through the coal chute', 'fitness', 50, 'Over the back fence and gone.', { valour: 2 }, 'Collared in the alley.', { hp: -4 }),
  safe('Sit down at a table and order a coffee', 'They looked at you a long time, and moved on.', { valour: 1 }),
]);
c('cg_run', 'tail', 'The Tail', 'The same Ford has been three cars behind you since Roosevelt Road.', [
  ch('Lead him on a tour of the West Side', 'smarts', 50, 'He gave up at the stockyards.', { valour: 2 }, 'He followed you all the way to the drop. The boss had to move the warehouse.', {}),
  safe('Pull into a diner and wait him out', 'An hour and two pieces of pie later, he was gone.', { valour: 1 }),
]);
c('cg_run', 'boss', 'The Boss Wants a Word', 'A back booth in a restaurant on 22nd Street. The boss is cutting his steak and asking about a man in your crew who talks too much.', [
  ch('Vouch for him', 'confidence', 55, 'The boss nodded. Your man will never know how close it was.', { valour: 3, karma: 2 }, 'The boss did not like your answer.', { valour: 0 }),
  safe('Say you don’t know anything', 'The boss smiled. That was the right answer, here.', { valour: 1, karma: -2 }),
]);
c('cg_gig', 'cutting', 'The Cutting Contest', 'Three in the morning, and a horn player from New York has climbed onto the bandstand to cut every man in Chicago.', [
  ch('Take him on, chorus for chorus', 'skill', 55, 'Twelve choruses, and on the last one the room was on its feet for you.', { valour: 3 }, 'He cut you. Badly.', { hap: -4 }),
  safe('Let the older men handle him', 'They handled him.', { valour: 1 }),
]);
c('cg_gig', 'record', 'The Record Date', 'A scout from OKeh Records wants the band in a studio on Michigan Avenue. One take, into a horn, no second chances.', [
  ch('Play it like the club at four in the morning', 'skill', 55, 'The record is in the window of every music store on the Stroll.', { valour: 3, cash: 50 }, 'You split a note on the take. It is on the record for ever.', {}),
  safe('Play it safe', 'A clean take, and a check for twenty-five dollars.', { valour: 1, cash: 25 }),
]);
c('cg_gig', 'raid', 'The Raid', 'The house lights come up in the middle of the set. Prohibition agents in the doorway.', [
  ch('Keep playing', 'confidence', 50, 'The band played on while the agents emptied the bar. The crowd sang along.', { valour: 2 }, 'They took your horn as evidence.', { cash: -30 }),
  safe('Pack up and slip out the back', 'Gone before the wagon came.', { valour: 1 }),
]);
c('cg_gig', 'crowd', 'The Dance Floor', 'The floor is packed and the dancers want something hotter.', [
  ch('Kick the tempo up and take a break', 'skill', 45, 'The floor went wild.', { valour: 2 }, 'The rhythm section could not keep up.', {}),
  safe('Give them the waltz the owner likes', 'The owner was happy. The dancers were not.', { valour: 1 }),
]);
c('cg_gig', 'sitin', 'The Visitor', 'A young cornet player just off the train from New Orleans asks if he can sit in for a number.', [
  ch('Hand him the solo', 'confidence', 40, 'Nobody in the room had ever heard anything like it. You will tell people you were there.', { valour: 3, karma: 2 }, 'He blew you off the stand. You laughed about it later.', {}),
  safe('Tell him to come back tomorrow', 'He came back tomorrow, and was hired somewhere else.', {}),
]);
c('cg_gig', 'owner', 'Payday', 'The club owner says the take was light tonight and he can only pay half.', [
  ch('Stand up for the band', 'confidence', 55, 'He paid in full.', { valour: 2, cash: 15 }, 'You are not playing that club again.', {}),
  safe('Take the half', 'Half is better than nothing.', { cash: 5 }),
]);
c('gi_march', 'ship', 'The Troopship', 'Two weeks across the Atlantic in a converted liner, fifteen thousand men aboard, watching for U-boats.', [
  ch('Keep your squad sharp with drills on deck', 'discipline', 45, 'Your squad came ashore ready.', { valour: 1 }, 'Seasick the whole way.', { hp: -4 }),
  safe('Play cards in the hold', 'You won forty dollars, and lost it again.', {}),
]);
c('gi_march', 'rain', 'Foxholes in the Rain', 'Cold rain, a foxhole with a foot of water in it, and trench foot going around the company.', [
  ch('Change your socks every night, whatever it takes', 'discipline', 50, 'Your feet stayed sound when men were being carried off.', { valour: 1 }, 'Trench foot. You limped for weeks.', { hp: -10 }),
  safe('Endure it', 'It was miserable.', { hp: -4 }),
]);
c('gi_march', 'mail', 'Mail Call', 'Mail call, the first in six weeks.', [
  safe('Read the letters from home twice', 'Everyone on the block sends their best.', { hap: 4 }),
  safe('Share your package from home', 'Cookies, crushed to crumbs, and gone in a minute.', { karma: 1 }),
]);
c('gi_battle', 'hedgerow', 'The Machine Gun', 'A German machine gun in a stone farmhouse has your platoon pinned in a ditch.', [
  ch('Crawl up the ditch with grenades', 'fitness', 55, 'The gun went quiet.', { valour: 3 }, 'Hit crawling up the ditch.', { hp: -16, slain: 0.06 }),
  safe('Call for the mortars', 'The mortars took the farmhouse apart.', { valour: 1 }),
]);
c('gi_battle', 'medic', 'Medic!', 'A man in your squad is down in the open, calling out.', [
  ch('Go out and drag him back', 'confidence', 60, 'You got him back to the aid station alive.', { valour: 4 }, 'You were hit going out.', { hp: -18, slain: 0.06 }),
  safe('Cover the medic', 'The medic got him.', { valour: 1 }),
]);
c('gi_battle', 'shelling', 'The Barrage', 'Artillery coming in, walking towards your line.', [
  ch('Stay put in your hole', 'discipline', 50, 'The barrage passed over you.', { valour: 2 }, 'A near miss. Your ears rang for a week.', { hp: -10, slain: 0.03 }),
  safe('Run for the cellar', 'You made the cellar.', { hp: -3 }),
]);
const ginamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('gi_named', id, title, text, choices);
ginamed('northafrica', 'Kasserine Pass', 'Your first battle: green troops, German panzers coming through a pass in the Tunisian mountains.', [
  ch('Hold your ground as the line breaks', 'discipline', 60, 'You held, and helped stop them at Thala.', { valour: 3 }, 'Overrun in the pass.', { hp: -16, slain: 0.05 }),
  safe('Fall back with your company', 'A hard lesson. The army learned it.', { valour: 1 }),
]);
ginamed('italy', 'Salerno', 'The beaches at Salerno, and German guns on the hills above them.', [
  ch('Push up off the beach to the high ground', 'fitness', 55, 'You took the ridge by nightfall.', { valour: 3 }, 'Hit on the beach.', { hp: -16, slain: 0.05 }),
  safe('Dig in behind the dunes', 'The navy’s guns saved the beachhead.', { valour: 1 }),
]);
ginamed('normandy', 'Omaha Beach', 'Six-thirty in the morning, June the sixth. The ramp goes down and the water is full of bullets.', [
  ch('Get off the beach and up the bluff', 'confidence', 65, 'Up through the wire and the minefield to the top of the bluff. By nightfall the beach was held.', { valour: 4 }, 'Hit in the surf.', { hp: -22, slain: 0.1 }),
  safe('Take cover behind the seawall', 'You lived. Many did not.', { hp: -6, valour: 1 }),
]);
ginamed('bulge', 'The Ardennes', 'Snow, fog, and the German army coming out of the forest in the last great attack of the war.', [
  ch('Hold the crossroads', 'discipline', 60, 'You held until the armour came up.', { valour: 4 }, 'Frostbite, and a bullet.', { hp: -18, slain: 0.06 }),
  safe('Fall back to the next town', 'You fell back, and held there.', { valour: 1, hp: -6 }),
]);
ginamed('korea', 'The Chosin Reservoir', 'Thirty below zero, and the Chinese army in the hills on every side.', [
  ch('Fight your way out to the sea', 'fitness', 60, 'Seventy-eight miles, and you brought your wounded with you.', { valour: 4 }, 'Frostbite, and worse.', { hp: -20, slain: 0.07 }),
  safe('Ride out on the trucks', 'You made it to the ships at Hungnam.', { hp: -8, valour: 1 }),
]);
ginamed('alt', 'Battle', 'A battle, far from home.', [
  ch('Lead the attack', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your position', 'The day was won.', { valour: 1 }),
]);
c('gi_after', 'letter', 'The Letter Home', 'A V-mail form and a stub of pencil.', [
  safe('Write the truth', 'The censor blacked out half of it.', { karma: 1 }),
  safe('Write that everything is fine', 'Your mother read it to the whole block.', {}),
]);
c('gi_after', 'leave', 'A Pass', 'Two days’ leave in a town behind the lines.', [
  safe('Find a hot bath and a real bed', 'The best sleep of your life.', { hp: 6 }),
  safe('Find a bar and a dance', 'A night to forget the war.', { hap: 4, cash: -10 }),
]);
c('gi_after', 'buddy', 'Your Buddy', 'Your foxhole buddy is from Brooklyn, and he will not shut up about the Dodgers.', [
  safe('Argue the Cubs with him all night', 'You will be friends for life.', { hap: 3 }),
  safe('Share the last of your cigarettes', 'He would do the same for you.', { karma: 1 }),
]);

// ------------------------------------------------------------ Meiji Japan, 1868– (0.39.0)
c('mj_mill', 'whistle', 'The Whistle', 'Half past four in the morning, and the whistle. Two hundred girls out of the dormitory and down to the reeling room.', [
  ch('Be first at your basin', 'discipline', 45, 'The overseer marked you down as a model worker.', { valour: 2 }, 'You were late, and lost half a day’s pay.', { cash: -1 }),
  safe('Go down with the others', 'Another day.', { valour: 1 }),
]);
c('mj_mill', 'basin', 'The Basin', 'Your fingers in water near boiling, finding the ends of the threads on the floating cocoons, all day long.', [
  ch('Keep the thread even, whatever the pain', 'skill', 50, 'An even thread: first grade, for the American market.', { valour: 3 }, 'Your thread broke again and again. Second grade.', { hp: -3 }),
  safe('Work steadily', 'Ordinary thread.', { valour: 1, hp: -2 }),
]);
c('mj_mill', 'overseer', 'The Overseer', 'The overseer is docking pay for “poor thread” from every girl on your row.', [
  ch('Ask him, politely, to show you the faults', 'confidence', 55, 'He could not, and he let it go — this time.', { valour: 2 }, 'He docked you double for talking back.', { cash: -2 }),
  safe('Bow and say nothing', 'You will send home less this month.', { cash: -1 }),
]);
c('mj_mill', 'faint', 'The Girl Beside You', 'The girl at the next basin is coughing blood into her sleeve and swaying on her feet.', [
  ch('Cover her basin as well as yours until the break', 'fitness', 50, 'She made it to the break. You did twice the work.', { valour: 2, karma: 3 }, 'You both fell behind, and both were docked.', { cash: -1, karma: 2 }),
  safe('Call the overseer', 'They sent her home to her village. Everyone knows what the cough means.', {}),
]);
c('mj_mill', 'letter', 'The Letter', 'A letter from home: your father needs more money for the land tax, and asks if you can ask the mill for another advance.', [
  ch('Ask the office for an advance', 'confidence', 50, 'They gave it — against another year’s contract.', { valour: 1, cash: 3 }, 'They refused.', {}),
  safe('Write back that you are already sending everything', 'Your mother wrote back to say she understood.', {}),
]);
c('mj_mill', 'fire', 'Fire in the Dormitory', 'Fire! The dormitory, where the doors are locked at night to stop girls running away.', [
  ch('Break the window shutters and get the girls out', 'fitness', 55, 'Every girl on your floor got out.', { valour: 4, karma: 3 }, 'You got out, burned.', { hp: -12 }),
  safe('Get yourself out', 'You got out.', { hp: -3 }),
]);
c('mj_rick', 'foreigner', 'The Foreigner', 'A tall foreigner with a guidebook wants to go to Asakusa, and is waving a silver coin.', [
  ch('Take the long way, past the sights, and tell him about them', 'confidence', 45, 'He gave you double, and wrote your name in his notebook.', { valour: 3, cash: 1 }, 'He thought you were cheating him.', {}),
  safe('Run him straight there', 'A fair fare.', { valour: 1 }),
]);
c('mj_rick', 'hill', 'Kudanzaka', 'A fat merchant wants to go up Kudan hill, and will not get out and walk.', [
  ch('Run it all the way up', 'fitness', 55, 'To the top without stopping. The merchant tipped you.', { valour: 3 }, 'Your legs gave out halfway.', { hp: -4 }),
  safe('Hire a boy to push from behind', 'You paid the boy from the fare.', { valour: 1 }),
]);
c('mj_rick', 'rain', 'The Downpour', 'Rain like a waterfall, and everybody in the city wants a rickshaw.', [
  ch('Raise your price and keep running', 'fitness', 45, 'The best day of the month.', { valour: 3, cash: 1 }, 'You slipped in the mud and broke a shaft.', { hp: -3, cash: -1 }),
  safe('Shelter under the eaves', 'The rain stopped at dusk.', {}),
]);
c('mj_rick', 'geisha', 'The Geisha', 'A geisha must be at a teahouse in Shimbashi before the gentlemen arrive, and she is late.', [
  ch('Run as you have never run', 'fitness', 50, 'She arrived as the first guest stepped in. She will ask for you again.', { valour: 3 }, 'She was late. She did not ask for you again.', {}),
  safe('Run at your usual pace', 'She was a little late.', { valour: 1 }),
]);
c('mj_rick', 'drunk', 'The Drunk', 'A drunk ex-samurai at the end of the ride says he does not pay coolies.', [
  ch('Stand your ground and call for a policeman', 'confidence', 55, 'The policeman made him pay, and then some.', { valour: 2 }, 'He swung at you.', { hp: -5 }),
  safe('Let it go', 'One fare lost.', {}),
]);
c('mj_rick', 'race', 'The Race', 'Another puller is racing you for a fare at Shimbashi station.', [
  ch('Sprint for it', 'fitness', 50, 'Yours.', { valour: 2 }, 'He was faster.', {}),
  safe('Wait for the next train', 'The next train brought three fares.', { valour: 1 }),
]);
c('mj_march', 'march', 'The March', 'Thirty kilometres a day in new leather boots that do not fit, when you grew up in straw sandals.', [
  ch('Keep your place in the column', 'fitness', 50, 'You marched into camp with your section.', { valour: 1 }, 'Your feet bled through the boots.', { hp: -6 }),
  safe('Change back into sandals when the sergeant is not looking', 'Your feet thanked you.', {}),
]);
c('mj_march', 'beriberi', 'The White Rice', 'The army feeds you polished white rice — the first time in your life you have had all you can eat — and men are falling sick with beriberi.', [
  ch('Eat the barley and beans when you can get them', 'smarts', 50, 'You stayed well when half the company had swollen legs.', { valour: 1 }, 'Beriberi: your legs would not hold you.', { hp: -12 }),
  safe('Eat the white rice', 'Your legs feel heavy.', { hp: -4 }),
]);
c('mj_march', 'cold', 'The Cold', 'A Manchurian winter, thirty below, and summer uniforms because the winter ones have not come.', [
  ch('Wrap your feet in newspaper and keep moving', 'discipline', 50, 'You kept all your toes.', { valour: 1 }, 'Frostbite.', { hp: -10 }),
  safe('Huddle by the fire', 'You lived.', { hp: -4 }),
]);
c('mj_battle', 'charge', 'Banzai', 'The order is to charge with the bayonet across open ground into the enemy’s rifles.', [
  ch('Go forward with the first wave', 'confidence', 60, 'You reached their line.', { valour: 3 }, 'You fell in the open.', { hp: -18, slain: 0.07 }),
  safe('Go forward with the second', 'The first wave took the worst of it.', { valour: 1, hp: -4 }),
]);
c('mj_battle', 'shells', 'The Guns', 'Shells bursting overhead, and the trench walls collapsing.', [
  ch('Dig out the men who were buried', 'fitness', 50, 'You dug out three men alive.', { valour: 3 }, 'A shell burst over you.', { hp: -14, slain: 0.04 }),
  safe('Keep your head down', 'The barrage passed.', { hp: -3 }),
]);
c('mj_battle', 'flag', 'The Regimental Colours', 'The regiment’s colours, given by the Emperor himself, are in danger of being taken.', [
  ch('Fight your way to the colours', 'confidence', 60, 'The colours were saved.', { valour: 4 }, 'You were cut down.', { hp: -18, slain: 0.07 }),
  safe('Hold your place in the line', 'Others saved the colours.', { valour: 1 }),
]);
const mjnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('mj_named', id, title, text, choices);
mjnamed('boshin', 'The Northern Campaign', 'North through the mountains against the domains still loyal to the shogun, under the imperial brocade banner.', [
  ch('Lead the attack up the pass', 'confidence', 55, 'The pass was taken.', { valour: 3 }, 'A ball in the shoulder.', { hp: -14, slain: 0.04 }),
  safe('Bring up the guns', 'The guns did the work.', { valour: 1 }),
]);
mjnamed('aizu', 'Tsuruga Castle', 'The imperial army has the castle surrounded, and is shelling it day and night. Inside, the women of Aizu are fighting beside the men.', [
  ch('Hold the walls', 'discipline', 60, 'You held for a month. Then the lord surrendered.', { valour: 3 }, 'A shell burst on the wall.', { hp: -18, slain: 0.07 }),
  safe('Carry the wounded to shelter', 'You saved who you could.', { valour: 1, karma: 2 }),
]);
mjnamed('tabaruzaka', 'Tabaruzaka', 'Seventeen days of rain and swordsmen in the hills. Satsuma’s samurai are cutting down the conscripts at close quarters.', [
  ch('Hold your rifle steady as they come', 'discipline', 60, 'Farmers’ sons with rifles stopped the samurai. Nobody will laugh at the conscript army again.', { valour: 3 }, 'A sword stroke.', { hp: -16, slain: 0.06 }),
  safe('Volunteer for the police sword unit', 'The ex-samurai of the police fought the Satsuma men sword to sword.', { valour: 2, hp: -6 }),
]);
mjnamed('shiroyama', 'Shiroyama', 'The last few hundred, on the hill above Kagoshima, surrounded by thirty thousand. At dawn, Saigō leads them down the hill.', [
  ch('Go down the hill with Saigō', 'confidence', 70, 'You lived. How, you will never know.', { valour: 4 }, 'You fell on the hillside.', { hp: -22, slain: 0.2 }),
  safe('Stay with the wounded and surrender', 'You were taken prisoner.', { valour: 0 }),
]);
mjnamed('pyongyang', 'Pyongyang', 'The Chinese army is behind the walls of Pyongyang. The attack goes in at dawn from three sides.', [
  ch('Go over the wall at the Peony Peak', 'fitness', 55, 'The city fell by evening.', { valour: 3 }, 'Hit on the wall.', { hp: -14, slain: 0.04 }),
  safe('Hold the river crossing', 'The Chinese retreated north in the night.', { valour: 1 }),
]);
mjnamed('portarthur', '203 Metre Hill', 'Port Arthur: Russian machine guns behind concrete, and General Nogi sending in attack after attack up the bare hillside.', [
  ch('Go up the hill', 'confidence', 65, 'In December, you were among the men who took the summit. Below, the Russian fleet lay in range of the guns.', { valour: 4 }, 'The machine guns.', { hp: -22, slain: 0.12 }),
  safe('Dig saps towards the forts', 'Months of digging under fire.', { valour: 2, hp: -6 }),
]);
mjnamed('mukden', 'Mukden', 'The greatest battle the world has seen: half a million men, a hundred miles of front, three weeks in the frozen fields.', [
  ch('Push through the Russian line', 'fitness', 60, 'The Russians fell back. Mukden is taken.', { valour: 3 }, 'Hit in the frozen kaoliang.', { hp: -18, slain: 0.06 }),
  safe('Hold the line', 'You held.', { valour: 1, hp: -6 }),
]);
mjnamed('tsingtao', 'Tsingtao', 'The German fortress on the China coast, besieged with British allies and the new aeroplanes overhead.', [
  ch('Storm the redoubt', 'confidence', 55, 'The Germans surrendered the next day.', { valour: 3 }, 'Wounded at the wire.', { hp: -12, slain: 0.03 }),
  safe('Dig the siege trenches', 'The guns did the rest.', { valour: 1 }),
]);
mjnamed('siberia', 'Siberia', 'Guarding a railway in Siberia against Red partisans, in a war nobody at home can explain.', [
  ch('Hold the blockhouse through the winter', 'discipline', 55, 'You held, and came home.', { valour: 2 }, 'Partisans attacked in the night.', { hp: -14, slain: 0.04 }),
  safe('Keep to the train', 'You came home.', { hp: -4 }),
]);
mjnamed('alt', 'Battle', 'A battle, far from home.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your position', 'The day was won.', { valour: 1 }),
]);
c('mj_after', 'letter', 'The Letter Home', 'A brush, a sheet of paper and a quiet hour.', [
  safe('Write the truth', 'Your mother kept it in the family altar.', { karma: 1 }),
  safe('Write that the army feeds you well', 'It does, at least.', {}),
]);
c('mj_after', 'lantern', 'The Victory Parade', 'Lanterns and flags in every street at home, and banzai for the soldiers.', [
  safe('March in the parade', 'The whole town cheered.', { hap: 4 }),
  safe('Visit the families of the dead', 'They thanked you, and asked how he died.', { karma: 2 }),
]);
c('mj_after', 'shrine', 'The Shrine at Kudan', 'The names of the dead are enshrined at the Shōkonsha in Kudan.', [
  safe('Pray for your friends', 'You stood a long time before the shrine.', { karma: 1 }),
]);

// ------------------------------------------------------------ Ottoman Istanbul, 1850– (0.40.0)
c('ot_fire', 'drum', 'Yangın Var!', 'The watchman on the Beyazıt tower is beating his drum and hanging out the red lantern: fire, towards Aksaray.', [
  ch('Shoulder the pump and run', 'fitness', 50, 'Your brigade was first to the fire, shouting all the way.', { valour: 2 }, 'You ran the wrong way in the dark alleys.', {}),
  safe('Run with the crowd behind the pump', 'You got there.', { valour: 1 }),
]);
c('ot_fire', 'rivals', 'The Rival Brigade', 'Another brigade got to the fire first and is blocking the street — they want the householders’ money for themselves.', [
  ch('Push through', 'confidence', 55, 'You pushed through, and your brigade put out the fire.', { valour: 3 }, 'A brawl in the street while the house burned.', { hp: -8 }),
  safe('Fight the fire next door instead', 'You saved the next house.', { valour: 1 }),
]);
c('ot_fire', 'haggle', 'Payment First', 'The brigade chief is haggling with the householder before he will let you pump. The flames are at the window.', [
  ch('Start pumping anyway', 'confidence', 50, 'The house was saved, and the owner paid anyway — gratefully.', { valour: 3, karma: 3 }, 'The chief fined you a week’s share.', { cash: -1 }),
  safe('Wait for the deal', 'He paid. You pumped. Half the house was gone.', { karma: -1 }),
]);
c('ot_fire', 'child', 'The Child on the Roof', 'A child is on the roof of the burning house, crying for her mother.', [
  ch('Climb the latticework and get her', 'fitness', 60, 'You brought her down. The whole street cheered.', { valour: 4 }, 'You fell through the burning floor.', { hp: -16, slain: 0.04 }),
  safe('Hold the ladder for the brigade chief', 'He brought her down.', { valour: 1 }),
]);
c('ot_fire', 'water', 'The Dry Cistern', 'The neighbourhood cistern is dry, and the nearest water is the Golden Horn, three hundred paces downhill.', [
  ch('Make a bucket chain down to the water', 'discipline', 50, 'Every man in the street on the chain, and the fire was stopped at the corner.', { valour: 3 }, 'The chain broke up in panic.', {}),
  safe('Pull down the next house to make a firebreak', 'The firebreak held.', { valour: 1 }),
]);
c('ot_fire', 'loot', 'The Looters', 'In the smoke, men are carrying things out of houses that are not on fire.', [
  ch('Stop them', 'confidence', 55, 'They dropped everything and ran.', { valour: 2, karma: 2 }, 'One of them had a knife.', { hp: -8 }),
  safe('Keep fighting the fire', 'The fire mattered more.', { valour: 1 }),
]);
c('ot_bazaar', 'lady', 'The English Lady', 'An English lady with a guidebook wants a carpet, and has decided in advance that everyone in the bazaar is a thief.', [
  ch('Serve her tea and tell her the story of the carpet', 'confidence', 50, 'Two hours, three glasses of tea, and she bought two.', { valour: 3, cash: 2 }, 'She walked out to the next shop.', {}),
  safe('Name a fair price', 'She bought a small one.', { valour: 1 }),
]);
c('ot_bazaar', 'silk', 'Silk from Bursa', 'A caravan of raw silk is in from Bursa, and three merchants are bidding for it.', [
  ch('Outbid them, on credit', 'smarts', 55, 'You cornered the silk, and sold it on to Lyon at a fine profit.', { valour: 3, cash: 3 }, 'The price of silk fell the next week.', { cash: -3 }),
  safe('Buy a modest lot', 'A modest profit.', { valour: 1 }),
]);
c('ot_bazaar', 'rival', 'The Shop Across the Way', 'The shop across the passage is selling the same goods for less.', [
  ch('Find out where he buys', 'smarts', 50, 'Now you buy there too.', { valour: 2 }, 'He would not say.', {}),
  safe('Lower your prices to match', 'Thinner profits.', { cash: -1 }),
]);
c('ot_bazaar', 'credit', 'The Pasha’s Debt', 'A pasha’s steward wants more goods on credit. The pasha has not paid for the last three years.', [
  ch('Politely ask for something on account first', 'confidence', 55, 'The steward paid half the debt. You will see the rest one day.', { valour: 2, cash: 2 }, 'The pasha took his custom elsewhere — and his friends with him.', {}),
  safe('Give the credit', 'A pasha’s favour is worth something. Probably.', { cash: -1 }),
]);
c('ot_bazaar', 'coin', 'The Bad Coin', 'The silver mecidiye in your palm is too light. A counterfeit.', [
  ch('Hand it back, smiling, and ask for another', 'confidence', 45, 'The customer apologised, and paid in good coin.', { valour: 2 }, 'A shouting match, and no sale.', {}),
  safe('Keep it and say nothing', 'You will pass it on to someone else. Or not.', { karma: -1 }),
]);
c('ot_bazaar', 'guild', 'The Guild', 'The guild steward says your prices are breaking the guild’s rules.', [
  ch('Argue your case before the guild elders', 'smarts', 55, 'The elders agreed with you.', { valour: 2 }, 'Fined by the guild.', { cash: -2 }),
  safe('Bring your prices back into line', 'The steward is satisfied.', { valour: 1 }),
]);
c('ot_march', 'march', 'The March', 'Weeks on foot across Anatolia or Thrace, eating bread and onions, sleeping in the mud.', [
  ch('Keep your section together', 'discipline', 50, 'Your section arrived whole.', { valour: 1 }, 'Half your section fell out sick.', { hp: -6 }),
  safe('March and endure', 'You arrived.', { hp: -3 }),
]);
c('ot_march', 'typhus', 'Typhus', 'Typhus and dysentery are killing more men than the enemy. The field hospitals have no medicine.', [
  ch('Boil the water, burn the lice', 'discipline', 55, 'You stayed well.', { valour: 1 }, 'Typhus. You lay delirious for two weeks.', { hp: -16, slain: 0.04 }),
  safe('Trust in God', 'You came through, thinner.', { hp: -6 }),
]);
c('ot_march', 'pay', 'No Pay', 'The army has not been paid for six months. Men are selling their boots.', [
  ch('Hold your men together', 'confidence', 50, 'Your company stayed.', { valour: 2 }, 'Three men deserted in the night.', {}),
  safe('Keep your head down', 'You kept your boots.', {}),
]);
c('ot_battle', 'redoubt', 'The Redoubt', 'Behind earthworks, with Peabody-Martini rifles, as the enemy comes on in close columns.', [
  ch('Hold your fire until the order', 'discipline', 55, 'The column broke in front of your earthwork.', { valour: 3 }, 'They reached the parapet.', { hp: -14, slain: 0.05 }),
  safe('Fire as fast as you can', 'The line held.', { valour: 1, hp: -3 }),
]);
c('ot_battle', 'bayonet', 'The Bayonet Charge', 'Fix bayonets: the order is to retake the trench. “Allah, Allah!”', [
  ch('Go over with the first wave', 'confidence', 60, 'The trench was retaken.', { valour: 3 }, 'You fell in the open.', { hp: -18, slain: 0.07 }),
  safe('Go with the second wave', 'The trench was retaken.', { valour: 1, hp: -4 }),
]);
c('ot_battle', 'wounded', 'The Wounded', 'Your comrade is lying in the open, calling for water.', [
  ch('Crawl out and drag him back', 'fitness', 55, 'You got him back.', { valour: 3, karma: 2 }, 'You were hit too.', { hp: -14, slain: 0.04 }),
  safe('Throw him your water bottle', 'He caught it.', { karma: 1 }),
]);
const otnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('ot_named', id, title, text, choices);
otnamed('silistra', 'Silistra', 'The fortress on the Danube, besieged by the Russians for six weeks.', [
  ch('Hold the Arab Tabia redoubt', 'discipline', 60, 'The Russians gave up the siege.', { valour: 3 }, 'A mine went up under the redoubt.', { hp: -16, slain: 0.05 }),
  safe('Carry ammunition to the walls', 'The fortress held.', { valour: 1 }),
]);
otnamed('kars', 'Kars', 'Months of siege in the eastern mountains, cholera in the town, and the Russians attacking at dawn.', [
  ch('Hold the heights of Tahmasp', 'discipline', 60, 'The Russian assault was thrown back with terrible losses.', { valour: 4 }, 'Wounded on the heights.', { hp: -16, slain: 0.05 }),
  safe('Hold the town walls', 'The assault failed. Hunger did not.', { hp: -8 }),
]);
otnamed('plevna', 'Plevna', 'Osman Pasha’s earthworks around Plevna: three Russian assaults beaten off, then the long winter siege.', [
  ch('Hold the Grivitsa redoubt', 'discipline', 60, 'The Russians came three times, and three times fell back. Europe is talking about Osman Pasha.', { valour: 4 }, 'The redoubt fell.', { hp: -18, slain: 0.06 }),
  safe('Break out with the army in December', 'The breakout failed, and Osman Pasha surrendered — with full honours.', { hp: -8 }),
]);
otnamed('domokos', 'Domokos', 'The Greek army dug in on the hills of Thessaly.', [
  ch('Storm the ridge', 'fitness', 55, 'The Greeks fell back towards Lamia.', { valour: 3 }, 'Wounded on the ridge.', { hp: -12, slain: 0.03 }),
  safe('Bring up the guns', 'The guns did it.', { valour: 1 }),
]);
otnamed('catalca', 'Çatalca', 'The last line before the capital, forty kilometres from the walls. The Bulgarians are attacking, and cholera is in the trenches.', [
  ch('Hold the line', 'discipline', 60, 'The Bulgarian assault broke on the lines. Istanbul is safe.', { valour: 4 }, 'A shell burst over your trench.', { hp: -16, slain: 0.05 }),
  safe('Help carry the cholera cases to the rear', 'You saved who you could, and stayed well.', { karma: 2 }),
]);
otnamed('sarikamis', 'Sarıkamış', 'Enver Pasha’s winter offensive over the mountains, in summer uniforms, through snow to the waist.', [
  ch('Keep moving, whatever it takes', 'fitness', 65, 'You lived. Most of the men who marched with you did not.', { valour: 3 }, 'Frostbite, and then the cold took you.', { hp: -24, slain: 0.15 }),
  safe('Shelter in a village', 'You lost your toes, and lived.', { hp: -12 }),
]);
otnamed('gallipoli', 'Çanakkale', 'The ridges above the beaches at Arıburnu. The order is: “I do not order you to attack. I order you to die.”', [
  ch('Go forward', 'confidence', 65, 'The ridge was held. The landing will never get further.', { valour: 4 }, 'You fell on the ridge.', { hp: -22, slain: 0.12 }),
  safe('Hold the trench through the summer', 'Flies, heat, dysentery, and the enemy thirty yards away.', { hp: -10, valour: 1 }),
]);
otnamed('kut', 'Kut', 'The British army is besieged in Kut on the Tigris, and the relief columns are coming up the river.', [
  ch('Hold the line against the relief force', 'discipline', 55, 'The relief failed. Townshend surrendered.', { valour: 3 }, 'Wounded in the marshes.', { hp: -14, slain: 0.04 }),
  safe('Hold the siege lines', 'Kut surrendered in April.', { valour: 1 }),
]);
otnamed('gaza', 'Gaza and Beersheba', 'The British are coming out of Egypt across the desert, with Australian cavalry.', [
  ch('Hold the wells at Beersheba', 'discipline', 60, 'You held for a day.', { valour: 3 }, 'The horsemen came over the trenches.', { hp: -16, slain: 0.05 }),
  safe('Fall back to Jerusalem', 'Jerusalem fell in December.', { hp: -6 }),
]);
otnamed('sakarya', 'Sakarya', 'Three weeks on the bare hills above the Sakarya river, fifty kilometres from Ankara. There is no line to fall back to.', [
  ch('Hold the hill', 'discipline', 60, 'The Greek army turned back. The tide has turned.', { valour: 4 }, 'Wounded on the hill.', { hp: -18, slain: 0.06 }),
  safe('Carry shells up from the ox-carts', 'Women and old men brought them up the road on their backs.', { valour: 2 }),
]);
otnamed('dumlupinar', 'Dumlupınar', 'Dawn, the guns open, and the whole army attacks: “Armies, your first goal is the Mediterranean. Forward!”', [
  ch('Go with the first wave', 'confidence', 55, 'The Greek line broke in hours.', { valour: 4 }, 'Hit in the first wave.', { hp: -14, slain: 0.04 }),
  safe('Follow the cavalry west', 'Nine days to the sea.', { valour: 2 }),
]);
otnamed('alt', 'Battle', 'A battle at the edge of the empire.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your position', 'The day was won.', { valour: 1 }),
]);
c('ot_after', 'letter', 'The Letter Home', 'A scribe in the camp will write a letter for a few kuruş.', [
  safe('Tell them the truth', 'Your mother had it read to her three times.', { karma: 1 }),
  safe('Tell them you are well', 'You are alive, at least.', {}),
]);
c('ot_after', 'refugees', 'The Refugees', 'On the road home, carts of refugees driven out of their villages.', [
  safe('Share your bread', 'A family from Rumelia blessed you.', { karma: 2 }),
  safe('Keep moving', 'There were too many.', {}),
]);
c('ot_after', 'home', 'Home', 'The ferry to the city, and the domes and minarets coming out of the mist.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Qing Canton, 1840– (0.41.0)
c('qg_exam', 'cell', 'The Cell', 'A brick cell a metre wide, open to the alley, with two planks for a desk and a bed. You will not leave it for three days.', [
  ch('Pace yourself: sleep the first night, write by day', 'discipline', 50, 'You were fresh when the others were wilting.', { valour: 2 }, 'You could not sleep for the coughing all around you.', { hp: -3 }),
  safe('Write through the night', 'You finished early, exhausted.', { valour: 1, hp: -2 }),
]);
c('qg_exam', 'theme', 'The Theme', 'The theme is posted: a line from Mencius. The essay must be in eight parts, balanced like a pair of scales.', [
  ch('Write the eight legs perfectly', 'smarts', 60, 'Every leg balanced, every allusion in its place.', { valour: 3 }, 'Your fourth leg wandered.', {}),
  safe('Write a safe, correct essay', 'Correct, and dull.', { valour: 1 }),
]);
c('qg_exam', 'crib', 'The Crib', 'The man in the next cell whispers that he has the whole commentary written on the lining of his robe, and will share it for ten taels.', [
  ch('Refuse, and write from memory', 'smarts', 55, 'You remembered it all.', { valour: 2, karma: 2 }, 'You remembered half.', {}),
  safe('Pay him', 'The guards searched his cell an hour later. You burned your copy in the candle just in time.', { cash: -10, karma: -2 }),
]);
c('qg_exam', 'candle', 'The Candle', 'Your last candle is guttering, and the essay is only half copied out in fair hand.', [
  ch('Finish by feel in the dark', 'discipline', 55, 'Not one blot.', { valour: 2 }, 'A blot on the fair copy: disqualification for untidiness.', {}),
  safe('Beg a candle from a neighbour', 'He gave you a stub.', { valour: 1 }),
]);
c('qg_exam', 'ghost', 'The Scream', 'In the night a candidate in your row screams — they say the ghosts of those he wronged come for a man in the examination cells.', [
  ch('Keep writing', 'discipline', 50, 'You never looked up.', { valour: 2 }, 'You could not get the sound out of your head.', { hap: -3 }),
  safe('Go and see', 'They carried him out raving.', {}),
]);
c('qg_exam', 'rain', 'The Rain', 'A downpour, and the roof of your cell leaks onto the paper.', [
  ch('Shelter the paper with your own body', 'fitness', 45, 'The paper stayed dry; you did not.', { valour: 2, hp: -3 }, 'The ink ran.', {}),
  safe('Stretch your oilcloth across the cell', 'It held.', { valour: 1 }),
]);
c('qg_river', 'typhoon', 'The Typhoon', 'The typhoon signal has gone up, and the sky over the estuary is yellow.', [
  ch('Run for the typhoon shelter at Shamian', 'fitness', 55, 'You made it in before the wind.', { valour: 3 }, 'The wind caught you on the open river.', { hp: -14, slain: 0.03 }),
  safe('Lash the boat to the others and pray', 'The boats rode it out together.', { valour: 1, hp: -3 }),
]);
c('qg_river', 'pirates', 'Pirates', 'A long boat with too many oars is coming up the channel at dusk.', [
  ch('Pull for the shallows where they cannot follow', 'fitness', 55, 'They gave up.', { valour: 3 }, 'They took your catch and your cooking pot.', { cash: -2 }),
  safe('Hand over what you have', 'They took the fish and left you the boat.', { cash: -1 }),
]);
c('qg_river', 'flowerboat', 'The Flower Boats', 'A party of young gentlemen want rowing out to the flower boats, and back again before the city gates close.', [
  ch('Row hard and make the gates', 'fitness', 45, 'They made the gates, and tipped you well.', { valour: 2, cash: 1 }, 'They missed the gates and blamed you.', {}),
  safe('Row at your own pace', 'A fair fare.', { valour: 1 }),
]);
c('qg_river', 'smugglers', 'The Smugglers', 'Men from a fast opium boat want you to carry six chests up a side creek tonight. They are offering more than you make in a month.', [
  ch('Refuse politely', 'confidence', 50, 'They found someone else.', { valour: 1, karma: 2 }, 'They were not pleased.', { hp: -5 }),
  safe('Do it', 'The customs cruiser passed you by in the dark.', { cash: 3, karma: -3 }),
]);
c('qg_river', 'ship', 'The Foreign Ship', 'A foreign steamer is coming up the river and not slowing down for the sampans.', [
  ch('Scull clear of its wake', 'skill', 50, 'You rode the wake like a duck.', { valour: 2 }, 'You were swamped.', { hp: -6, cash: -1 }),
  safe('Pull hard for the bank', 'You got clear.', { valour: 1 }),
]);
c('qg_river', 'catch', 'The Catch', 'The shad are running in the estuary.', [
  ch('Go out before dawn with the whole family', 'discipline', 45, 'The best catch of the year.', { valour: 3, cash: 2 }, 'The tide turned against you.', {}),
  safe('Fish the usual places', 'An ordinary catch.', { valour: 1 }),
]);
c('qg_march', 'march', 'The March', 'Weeks on foot along the paths between the paddies, with the baggage on carrying poles.', [
  ch('Keep your squad together', 'discipline', 50, 'Your squad arrived whole.', { valour: 1 }, 'Three men slipped away in the night.', {}),
  safe('March and endure', 'You arrived.', { hp: -3 }),
]);
c('qg_march', 'pay', 'The Pay', 'The officers have kept the men’s pay again. The men are talking of looting the next town.', [
  ch('Talk them out of it', 'confidence', 55, 'The town was spared.', { valour: 2, karma: 3 }, 'They looted it anyway.', { karma: -2 }),
  safe('Keep out of it', 'You took nothing.', {}),
]);
c('qg_march', 'fever', 'Fever', 'Malaria in the southern hills, and no quinine.', [
  ch('Sleep under a net, and boil everything', 'discipline', 50, 'You stayed well.', { valour: 1 }, 'The fever came every third day for a month.', { hp: -12 }),
  safe('Trust to luck', 'You were sick for a week.', { hp: -5 }),
]);
c('qg_battle', 'cannon', 'The Guns', 'The enemy’s guns outrange yours by half a mile.', [
  ch('Rush the guns through the dead ground', 'fitness', 60, 'You reached the battery.', { valour: 3 }, 'Grapeshot.', { hp: -16, slain: 0.06 }),
  safe('Lie in the paddy and wait for dark', 'You crawled back after dark.', { hp: -4 }),
]);
c('qg_battle', 'wall', 'The Wall', 'Scaling ladders against the town wall.', [
  ch('Be first up the ladder', 'confidence', 60, 'Over the wall.', { valour: 4 }, 'Thrown down from the ladder.', { hp: -16, slain: 0.06 }),
  safe('Hold the ladder', 'Others went up.', { valour: 1 }),
]);
c('qg_battle', 'rout', 'The Rout', 'The line has broken and men are running.', [
  ch('Rally them around the banner', 'confidence', 60, 'They stopped, and turned.', { valour: 4 }, 'You were swept away with them.', { hp: -8 }),
  safe('Run', 'You lived.', {}),
]);
const qgnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('qg_named', id, title, text, choices);
qgnamed('humen', 'The Bogue Forts', 'The British warships are anchored off the forts at the mouth of the river, and their guns can reach you when yours cannot reach them.', [
  ch('Stand by your gun', 'discipline', 60, 'You fired until the gun burst. The forts fell, but not to you.', { valour: 3 }, 'A shell burst in the battery.', { hp: -18, slain: 0.07 }),
  safe('Fall back to the second line', 'The forts fell.', { hp: -4 }),
]);
qgnamed('sanyuanli', 'Sanyuanli', 'Thousands of villagers from a hundred villages, with hoes, spears and the banner of the Sanyuanli temple, surrounding a British column in a downpour that has soaked their muskets.', [
  ch('Close in while their guns will not fire', 'confidence', 55, 'The British had to send for marines to get their men out.', { valour: 4 }, 'A bayonet.', { hp: -12, slain: 0.03 }),
  safe('Beat the gongs and hold the ring', 'The column was trapped until nightfall.', { valour: 2 }),
]);
qgnamed('taiping', 'The Taiping War', 'Long-haired rebels by the tens of thousands, fighting as if they cannot die — they believe they will go to Heaven if they do.', [
  ch('Hold the line', 'discipline', 60, 'The rebels fell back.', { valour: 3 }, 'You were overrun.', { hp: -16, slain: 0.06 }),
  safe('Garrison the city walls', 'The walls held.', { valour: 1 }),
]);
qgnamed('canton1857', 'The Fall of Canton', 'British and French guns are shelling the city from the river, and their infantry are climbing the walls.', [
  ch('Defend the north gate', 'discipline', 60, 'You held the gate for an hour.', { valour: 3 }, 'Wounded on the wall.', { hp: -14, slain: 0.05 }),
  safe('Get your family out through the back streets', 'You got them out.', { karma: 2 }),
]);
qgnamed('jinling', 'The Siege of Nanjing', 'Two years of siege around the Heavenly Capital. In July the sappers blow the wall.', [
  ch('Go through the breach', 'confidence', 60, 'The city fell. What came after, you will not speak of.', { valour: 3, karma: -2 }, 'Killed in the breach.', { hp: -18, slain: 0.07 }),
  safe('Hold the siege lines', 'The city fell.', { valour: 1 }),
]);
qgnamed('tianjing', 'The Heavenly Capital', 'The imperial armies are closing on Nanjing. Inside the walls, the Heavenly King promises that God will send angels.', [
  ch('Hold the wall', 'discipline', 60, 'You held — this time.', { valour: 3 }, 'Wounded on the wall.', { hp: -16, slain: 0.06 }),
  safe('Forage outside the walls', 'There is less food every month.', { hp: -6 }),
]);
qgnamed('zhennan', 'Zhennan Pass', 'Old General Feng Zicai, nearly seventy, draws his sword and leads the charge on foot against the French.', [
  ch('Follow him over the wall', 'confidence', 60, 'The French broke and ran back to Lang Son.', { valour: 4 }, 'Hit in the charge.', { hp: -14, slain: 0.05 }),
  safe('Hold the wall', 'The pass was held.', { valour: 1 }),
]);
qgnamed('pyongyang', 'Pyongyang', 'The Japanese are attacking the city from three sides, and the general has fled.', [
  ch('Hold the walls', 'discipline', 60, 'You held until the order to retreat.', { valour: 3 }, 'Wounded on the walls.', { hp: -16, slain: 0.05 }),
  safe('Retreat with the army in the rain', 'A rout, all the way to the Yalu.', { hp: -8 }),
]);
qgnamed('huanghuagang', 'The Viceroy’s Yamen', 'A hundred and thirty men with bombs and pistols, charging the viceroy’s headquarters in broad daylight.', [
  ch('Throw your bomb at the gate', 'confidence', 65, 'The gate went up — but the viceroy had escaped over the back wall.', { valour: 4 }, 'The guards’ volley.', { hp: -20, slain: 0.15 }),
  safe('Cover the retreat', 'You held the street for the others.', { valour: 2, hp: -8 }),
]);
qgnamed('northern', 'The Northern Expedition', 'The National Revolutionary Army, marching north through Hunan towards the Yangzi.', [
  ch('Lead the attack on Wuchang’s walls', 'confidence', 60, 'Wuchang fell.', { valour: 3 }, 'Wounded at the wall.', { hp: -14, slain: 0.04 }),
  safe('March with the column', 'The warlords fled before you.', { valour: 1 }),
]);
qgnamed('shanghai', 'Shanghai', 'Three months in the rubble of Shanghai, against Japanese naval guns, tanks and aircraft.', [
  ch('Hold the warehouse', 'discipline', 65, 'You held to the last order.', { valour: 4 }, 'Killed in the rubble.', { hp: -22, slain: 0.12 }),
  safe('Fall back to the next line', 'The city fell in November.', { hp: -8 }),
]);
qgnamed('kunlun', 'Kunlun Pass', 'The mountain pass in Guangxi: Chinese troops against a Japanese brigade.', [
  ch('Storm the pass', 'fitness', 60, 'The pass was taken.', { valour: 3 }, 'Wounded in the assault.', { hp: -16, slain: 0.05 }),
  safe('Hold the flank', 'The pass was taken.', { valour: 1 }),
]);
qgnamed('alt', 'Battle', 'A battle in the south.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your position', 'The day was won.', { valour: 1 }),
]);
c('qg_after', 'letter', 'The Letter Home', 'A letter-writer in the camp will write home for you.', [
  safe('Tell them the truth', 'Your mother had it read to her three times.', { karma: 1 }),
  safe('Tell them you are well', 'You are alive, at least.', {}),
]);
c('qg_after', 'dead', 'The Dead', 'The dead must be sent home to be buried with their ancestors.', [
  safe('Carry a friend’s bones home', 'His family bowed to you.', { karma: 3 }),
  safe('Burn paper money for them', 'The smoke went up.', { karma: 1 }),
]);
c('qg_after', 'home', 'Home', 'The river, and the city’s smoke on the horizon.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ St Petersburg, 1861– (0.42.0)
c('ru_factory', 'whistle', 'The Whistle', 'Six in the morning, black outside, and the Putilov whistle howling over the Narva gate.', [
  ch('Be at your bench before the gate shuts', 'discipline', 45, 'On time, every day this month.', { valour: 2 }, 'The gate shut in your face: a fine of half a day’s pay.', { cash: -1 }),
  safe('Run for it with the rest', 'Just in time.', { valour: 1 }),
]);
c('ru_factory', 'fines', 'The Fines Book', 'The foreman is writing in the fines book again: for talking, for lateness, for a spoiled part, for not taking your cap off.', [
  ch('Argue the fine', 'confidence', 55, 'He crossed it out — this time.', { valour: 2 }, 'He doubled it.', { cash: -2 }),
  safe('Take your cap off and say nothing', 'Fined anyway.', { cash: -1 }),
]);
c('ru_factory', 'accident', 'The Belt', 'The drive belt has caught the sleeve of the boy at the next lathe.', [
  ch('Throw the lever', 'fitness', 55, 'You stopped it in time. The boy kept his arm.', { valour: 4, karma: 3 }, 'You were too late, and nearly lost your own hand.', { hp: -12, slain: 0.02 }),
  safe('Shout for the foreman', 'The boy lost his arm. The company paid him twenty rubles.', {}),
]);
c('ru_factory', 'leaflet', 'The Leaflet', 'Someone has left a leaflet in your locker: “Workers of the Putilov works! Eight hours! A ruble a day!”', [
  ch('Read it and pass it on', 'confidence', 50, 'It went round the whole shop by dinner.', { valour: 2 }, 'A police spy saw you.', {}),
  safe('Burn it in the stove', 'Safer.', {}),
]);
c('ru_factory', 'payday', 'Payday', 'Saturday, pay, and the tavern by the gate open and waiting.', [
  ch('Take the money straight home', 'discipline', 50, 'Your wife counted it twice and smiled.', { valour: 2 }, 'You stopped for one.', { cash: -2 }),
  safe('One glass with the men', 'It was not one.', { cash: -1, hap: 3 }),
]);
c('ru_factory', 'strike', 'The Strike Vote', 'The men of your shop are voting to strike over the four men sacked yesterday.', [
  ch('Speak for the strike', 'confidence', 55, 'The shop came out, and the four men were taken back.', { valour: 3 }, 'You were marked down as a ringleader.', {}),
  safe('Vote with the majority', 'The strike lasted a week.', { valour: 1, cash: -1 }),
]);
c('ru_underground', 'press', 'The Press', 'A hectograph in a cellar: gelatine, purple ink, a hundred copies an hour, and the smell gives you away.', [
  ch('Print through the night', 'discipline', 50, 'Two thousand leaflets by dawn.', { valour: 3 }, 'The ink ran; half are unreadable.', {}),
  safe('Print what you can and clear away', 'Five hundred, and no trace.', { valour: 1 }),
]);
c('ru_underground', 'tail', 'The Tail', 'A man in a bowler hat has been behind you since the Liteiny bridge.', [
  ch('Lose him through the passage-courtyards', 'smarts', 55, 'In one courtyard and out of another street. He is gone.', { valour: 3 }, 'He knows where you live now.', {}),
  safe('Go home and stay there', 'The meeting went on without you.', {}),
]);
c('ru_underground', 'trunk', 'The Trunk', 'A trunk with a false bottom, full of newspapers printed abroad, to bring across the border from Finland.', [
  ch('Carry it yourself', 'confidence', 60, 'The customs man waved you through.', { valour: 4 }, 'The customs man knocked on the bottom of the trunk.', { hp: -2 }),
  safe('Give it to a courier', 'It arrived.', { valour: 1 }),
]);
c('ru_underground', 'mayovka', 'The Mayovka', 'A May Day meeting in the woods outside the city: red flags, speeches, a hundred workers.', [
  ch('Make the speech', 'confidence', 55, 'They cheered you in the clearing.', { valour: 3 }, 'Cossacks came through the trees.', { hp: -8 }),
  safe('Stand lookout', 'You whistled in time; everyone scattered.', { valour: 2 }),
]);
c('ru_underground', 'provocateur', 'The Provocateur', 'Somebody in the circle is working for the Okhrana. Arrests have followed every meeting he knew about.', [
  ch('Set a trap with a false meeting', 'smarts', 60, 'The police raided an empty flat. Now you know who it is.', { valour: 4 }, 'You suspected the wrong man.', { karma: -2 }),
  safe('Break up the circle and start again', 'Safer, and slower.', { valour: 1 }),
]);
c('ru_underground', 'search', 'The Search', 'Three in the morning: boots on the stairs, and a gendarme officer with a warrant.', [
  ch('Get the papers into the stove before the door gives', 'fitness', 55, 'They found nothing but ash.', { valour: 3 }, 'They found a pamphlet under the mattress.', { hp: -3 }),
  safe('Open the door calmly', 'They tore up the floorboards, and left.', { valour: 1 }),
]);
c('ru_march', 'mud', 'The Mud', 'The roads of the western front are rivers of mud. The guns sink to the axles.', [
  ch('Keep your section moving', 'discipline', 50, 'You arrived with your section.', { valour: 1 }, 'You lost two men to the hospital and one to the woods.', {}),
  safe('Endure', 'You arrived.', { hp: -3 }),
]);
c('ru_march', 'lice', 'The Lice', 'Lice, and typhus behind them.', [
  ch('Boil your shirt in the field kitchen', 'discipline', 50, 'You stayed well.', { valour: 1 }, 'Typhus. Three weeks of fever.', { hp: -16, slain: 0.04 }),
  safe('Scratch and endure', 'A week of fever.', { hp: -6 }),
]);
c('ru_march', 'rifles', 'One Rifle for Three', 'There are not enough rifles. You are told to pick one up from a dead man.', [
  ch('Find one before the attack', 'fitness', 55, 'You found one.', { valour: 2 }, 'You went into the attack with a bayonet tied to a stick.', { hp: -8 }),
  safe('Wait at the back', 'You were given one by evening.', {}),
]);
c('ru_battle', 'bayonet', 'The Bayonet', '“The bullet is a fool, the bayonet a fine fellow,” the old soldiers say. The order is to charge.', [
  ch('Go with the first wave, shouting “Ura!”', 'confidence', 60, 'The enemy trench was taken.', { valour: 3 }, 'You fell in the wire.', { hp: -18, slain: 0.07 }),
  safe('Go with the second', 'The trench was taken.', { valour: 1, hp: -4 }),
]);
c('ru_battle', 'guns', 'The Barrage', 'Heavy shells, and the trench caving in around you.', [
  ch('Dig out the buried men', 'fitness', 55, 'You dug out four men alive.', { valour: 3 }, 'A shell burst over you.', { hp: -14, slain: 0.05 }),
  safe('Keep your head down', 'The barrage passed.', { hp: -3 }),
]);
c('ru_battle', 'wounded', 'The Wounded Officer', 'Your officer is down in the open.', [
  ch('Go out and get him', 'confidence', 60, 'You carried him back on your shoulders.', { valour: 4 }, 'You were hit too.', { hp: -16, slain: 0.05 }),
  safe('Cover the stretcher-bearers', 'They got him.', { valour: 1 }),
]);
const runamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('ru_named', id, title, text, choices);
runamed('shipka', 'The Shipka Pass', 'A handful of Russians and Bulgarian volunteers on the Eagle’s Nest, against Suleiman Pasha’s army. When the cartridges run out, they throw rocks.', [
  ch('Hold the Eagle’s Nest', 'discipline', 60, 'The pass held. Then came the winter on the summit, in summer boots.', { valour: 4 }, 'Hit on the rocks.', { hp: -18, slain: 0.06 }),
  safe('Carry ammunition up the mountain', 'The pass held.', { valour: 2, hp: -6 }),
]);
runamed('liaoyang', 'Liaoyang', 'Fields of tall kaoliang in Manchuria, and the Japanese in it, attacking for ten days.', [
  ch('Hold the redoubt', 'discipline', 55, 'You held — and then General Kuropatkin ordered the retreat.', { valour: 3 }, 'Hit in the kaoliang.', { hp: -14, slain: 0.04 }),
  safe('Retreat in good order', 'North to Mukden.', { hp: -4 }),
]);
runamed('mukden', 'Mukden', 'Three weeks of battle in the frozen fields, the biggest the world has ever seen.', [
  ch('Hold the line', 'discipline', 60, 'You held, until the order to retreat came.', { valour: 3 }, 'Wounded in the snow.', { hp: -16, slain: 0.05 }),
  safe('Get out of the encirclement', 'You got out.', { hp: -6 }),
]);
runamed('tannenberg', 'Tannenberg', 'East Prussia: General Samsonov’s army is marching blind into the forests, and the Germans can read its radio messages.', [
  ch('Fight your way out of the ring', 'fitness', 60, 'You got out through the forest. Most of the army did not; General Samsonov shot himself.', { valour: 3 }, 'Wounded in the forest.', { hp: -18, slain: 0.07 }),
  safe('Surrender with your company', 'Prisoner of war in Germany until 1918.', { hp: -10 }),
]);
runamed('retreat', 'The Great Retreat', 'No shells for the guns, not enough rifles, and the Germans advancing through Poland.', [
  ch('Hold the rearguard', 'discipline', 60, 'The rearguard held long enough.', { valour: 3 }, 'The rearguard was overrun.', { hp: -16, slain: 0.06 }),
  safe('March east', 'Hundreds of miles, burning the villages behind you.', { hp: -6, karma: -1 }),
]);
runamed('brusilov', 'The Brusilov Offensive', 'General Brusilov’s new way: short barrages, everywhere at once, and the Austrians cannot tell where the blow will fall.', [
  ch('Go over with the storm group', 'confidence', 60, 'The Austrian line broke for sixty miles.', { valour: 4 }, 'The machine guns.', { hp: -18, slain: 0.06 }),
  safe('Follow up', 'Thousands of prisoners came back past you.', { valour: 1 }),
]);
runamed('perekop', 'Perekop', 'November: the Whites hold the Perekop isthmus into the Crimea. The Red Army wades across the freezing Sivash lagoon at night to take them from behind.', [
  ch('Wade the Sivash', 'fitness', 60, 'Across, waist-deep in icy water, and onto the Whites’ flank. The Crimea is taken.', { valour: 4 }, 'The water rose.', { hp: -16, slain: 0.05 }),
  safe('Attack the wall head on', 'The wall fell when the flank turned.', { valour: 1, hp: -8 }),
]);
runamed('winterwar', 'The Mannerheim Line', 'Forty below, and Finnish ski troops in white appearing from the forest and vanishing again.', [
  ch('Storm the bunkers', 'confidence', 60, 'The line broke in February.', { valour: 3 }, 'Hit in the snow.', { hp: -18, slain: 0.07 }),
  safe('Dig in and keep the fire going', 'Many froze. You did not.', { hp: -8 }),
]);
runamed('leningrad', 'The Neva Bridgehead', 'A patch of riverbank on the far side of the Neva, a mile wide, held for months to break the blockade. They call it the Nevsky Patch.', [
  ch('Cross the river to the bridgehead', 'confidence', 65, 'You held it. Few who crossed came back.', { valour: 4 }, 'Killed on the ice.', { hp: -22, slain: 0.12 }),
  safe('Hold the line on the near bank', 'Shelled day and night.', { hp: -10, valour: 1 }),
]);
runamed('bagration', 'Operation Bagration', 'June: the great summer offensive in Belorussia, through the marshes the Germans thought impassable.', [
  ch('Lead the way through the marsh', 'fitness', 55, 'The German front collapsed.', { valour: 3 }, 'Hit in the marsh.', { hp: -14, slain: 0.04 }),
  safe('Follow the tanks', 'Three hundred miles in five weeks.', { valour: 1 }),
]);
runamed('berlin', 'Berlin', 'Street by street to the Reichstag.', [
  ch('Climb to the roof with the flag', 'confidence', 60, 'The red flag over the Reichstag.', { valour: 4 }, 'A sniper on the stairs.', { hp: -16, slain: 0.05 }),
  safe('Clear the cellars', 'The garrison surrendered.', { valour: 1 }),
]);
runamed('alt', 'Battle', 'A battle at the edge of the empire.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your position', 'The day was won.', { valour: 1 }),
]);
c('ru_after', 'letter', 'The Letter Home', 'A field post card and a stub of pencil.', [
  safe('Write the truth', 'The censor blacked out half of it.', { karma: 1 }),
  safe('Write that you are well and fed', 'Your mother kept it behind the icon.', {}),
]);
c('ru_after', 'hospital', 'The Field Hospital', 'A hospital train, nurses in white headscarves, and carbolic.', [
  safe('Rest', 'Two weeks between sheets.', { hp: 6 }),
]);
c('ru_after', 'home', 'Home', 'The Warsaw station, and the city in the fog.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Mughal Agra, 1600– (0.43.0)
c('mg_karkhana', 'eye', 'The Daroga’s Eye', 'The daroga of the workshop is walking slowly down the rows, looking at every piece.', [
  ch('Keep working, and let the work speak', 'discipline', 50, 'He stopped at your bench, said nothing, and nodded.', { valour: 2 }, 'He found a flaw, and held it up for everyone to see.', {}),
  safe('Bow low as he passes', 'He did not look at you.', {}),
]);
c('mg_karkhana', 'lapis', 'The Missing Lapis', 'A piece of lapis the size of a walnut has gone from the stores, and the daroga is searching everyone.', [
  ch('Help him find it', 'smarts', 55, 'You found it fallen behind a sack of cornelians. He will not forget it.', { valour: 3 }, 'He thinks you were too eager to help.', {}),
  safe('Turn out your sash and wait', 'They found it on someone else.', {}),
]);
c('mg_karkhana', 'visit', 'The Emperor Comes', 'Drums: the Emperor himself is coming to see the work, with his nobles and a painter to record it.', [
  ch('Show him your best piece', 'confidence', 60, 'He picked it up, turned it in the light, and ordered a gift of gold for you.', { valour: 4, cash: 4 }, 'You dropped it. The whole workshop went silent.', {}),
  safe('Keep your eyes on the floor', 'The procession passed.', { valour: 1 }),
]);
c('mg_karkhana', 'flower', 'The Flower', 'A design for a flower in marble: forty petals, each to be cut from a different stone so the colours shade like a real one.', [
  ch('Cut the hardest petals yourself', 'discipline', 60, 'When it was set, the master called the others to look at it.', { valour: 3 }, 'A petal cracked at the last cut.', { cash: -1 }),
  safe('Do your part, carefully', 'The flower came out well.', { valour: 1 }),
]);
c('mg_karkhana', 'pay', 'The Treasury Pays Late', 'Three months, and no pay from the treasury. The men are muttering.', [
  ch('Speak to the daroga for all of you', 'confidence', 55, 'The pay came within the week.', { valour: 3 }, 'He wrote your name down as a troublemaker.', {}),
  safe('Borrow from the moneylender and wait', 'The pay came eventually; the interest did not wait.', { cash: -1 }),
]);
c('mg_karkhana', 'heat', 'The Heat', 'May: a hot wind off the desert, the marble too hot to touch at noon.', [
  ch('Work through the afternoon', 'fitness', 55, 'You finished a week’s work in four days.', { valour: 2 }, 'You fainted at your bench.', { hp: -8 }),
  safe('Rest in the shade until evening', 'You worked by lamplight.', {}),
]);
c('mg_kafila', 'toll', 'The Toll Post', 'A toll post on the road, and a petty official who wants far more than the rate.', [
  ch('Show him the Emperor’s order against illegal tolls', 'smarts', 55, 'He grumbled and let you through for the proper rate.', { valour: 2 }, 'He held the whole caravan for three days.', { cash: -2 }),
  safe('Pay and move on', 'The roads cost what they cost.', { cash: -1 }),
]);
c('mg_kafila', 'dacoits', 'The Ravines', 'The road runs through the ravines of the Chambal, and the guards say there are dacoits ahead.', [
  ch('Push through before dark with the guards in front', 'confidence', 60, 'Shots from the ravine — and then they melted away. Not a bale lost.', { valour: 3 }, 'They came down on the rear of the caravan.', { hp: -10, cash: -3, slain: 0.03 }),
  safe('Wait for a bigger caravan to join', 'Two days lost, but safe.', { valour: 1 }),
]);
c('mg_kafila', 'river', 'The Crossing', 'The river is in flood, and the ferrymen want a fortune to take the bullock carts over.', [
  ch('Swim the bullocks across', 'fitness', 55, 'Every cart over by evening.', { valour: 2 }, 'A cart went over in the current, with a bale of indigo.', { cash: -2 }),
  safe('Pay the ferrymen', 'Dear, but dry.', { cash: -1 }),
]);
c('mg_kafila', 'sarai', 'The Sarai', 'A night in a great walled sarai: camels, horses, merchants from Kabul and Isfahan, and a man selling news.', [
  ch('Listen for prices in the cities ahead', 'smarts', 50, 'Indigo is up in Surat. You know what to buy.', { valour: 3 }, 'The news was a lie, put about by a rival.', {}),
  safe('Sleep beside your goods', 'Nothing stolen.', {}),
]);
c('mg_kafila', 'hundi', 'The Hundi', 'You are carrying a hundi — a banker’s note — for a great sum, payable in Surat. A stranger offers to buy it at a discount.', [
  ch('Hold it to Surat', 'discipline', 50, 'The Surat banker honoured it on sight.', { valour: 2 }, 'The Surat banker had failed; you waited weeks for your money.', { cash: -1 }),
  safe('Sell it now, at a loss', 'A small loss, and no worry.', { valour: 1 }),
]);
c('mg_kafila', 'factor', 'The English Factor', 'At Surat, the English factor wants your indigo, but at a price that would ruin you.', [
  ch('Go to the Dutch instead, and let him hear of it', 'confidence', 60, 'He came after you with a better price by evening.', { valour: 4 }, 'Neither of them would buy.', { cash: -2 }),
  safe('Sell through a broker', 'A fair price, less the broker’s share.', { valour: 1 }),
]);
c('mg_march', 'camp', 'The Moving City', 'The army on the march is a city on the move: elephants, camels, the bazaar, tents, wives, cooks — a hundred thousand people, ten miles a day.', [
  ch('Keep your men together in the crush', 'discipline', 50, 'You made camp in good order.', { valour: 1 }, 'You lost half your men in the bazaar until dark.', {}),
  safe('Go with the flow', 'You arrived.', { hp: -2 }),
]);
c('mg_march', 'water', 'Water', 'The wells along the road have been fouled by the enemy, and the heat is terrible.', [
  ch('Find a hidden spring with a local guide', 'smarts', 55, 'Clean water for your men.', { valour: 2 }, 'Bad water: dysentery.', { hp: -12, slain: 0.03 }),
  safe('Ration what you have', 'Thirsty, but alive.', { hp: -4 }),
]);
c('mg_march', 'rains', 'The Rains', 'The monsoon has come in the middle of the campaign. The rivers are uncrossable and the tents are swamped.', [
  ch('Build rafts and get the guns across', 'fitness', 55, 'Across before the enemy expected it.', { valour: 2 }, 'A raft overturned.', { hp: -10, slain: 0.02 }),
  safe('Wait for the water to fall', 'Weeks of mud and fever.', { hp: -5 }),
]);
c('mg_battle', 'elephants', 'The Elephants', 'The enemy’s war elephants are coming: armoured, with swords tied to their tusks, and archers on their backs.', [
  ch('Stand and fire at the drivers', 'confidence', 60, 'A driver fell, and the elephant turned and trampled its own side.', { valour: 4 }, 'The elephant came through your line.', { hp: -18, slain: 0.06 }),
  safe('Open ranks and let them pass', 'They passed through, and the men behind you dealt with them.', { valour: 1 }),
]);
c('mg_battle', 'guns', 'The Guns', 'The great guns open fire, chained together in a line, the way Babur’s gunners did at Panipat.', [
  ch('Charge before they can reload', 'fitness', 60, 'You were among the guns before the second volley.', { valour: 3 }, 'The second volley.', { hp: -16, slain: 0.05 }),
  safe('Take cover in a fold of the ground', 'The guns fell silent at last.', { hp: -3 }),
]);
c('mg_battle', 'charge', 'The Cavalry Charge', 'The horsemen are forming up for a charge: lances, swords, and kettledrums on camels behind.', [
  ch('Ride in the front rank', 'confidence', 60, 'The enemy broke and fled.', { valour: 3 }, 'Your horse went down.', { hp: -16, slain: 0.05 }),
  safe('Ride in the second', 'The enemy broke.', { valour: 1, hp: -3 }),
]);
const mgnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('mg_named', id, title, text, choices);
mgnamed('ahmadnagar', 'Ahmadnagar', 'The fortress of Ahmadnagar in the Deccan, which Chand Bibi held against the Mughals five years ago. The miners have dug under the walls.', [
  ch('Go in through the breach', 'confidence', 60, 'The mine went up, and you were through the breach with the first men. Ahmadnagar is taken.', { valour: 4, plunder: 1 }, 'The defenders were waiting behind the breach.', { hp: -18, slain: 0.06 }),
  safe('Guard the trenches', 'The fortress fell.', { valour: 1 }),
]);
mgnamed('mewar', 'The Hills of Mewar', 'The Rana’s men strike from the Aravalli hills and vanish. Prince Khurram means to burn them out.', [
  ch('Hunt the Rajputs in the hills', 'fitness', 55, 'The Rana has asked for terms.', { valour: 3 }, 'An ambush in a pass.', { hp: -14, slain: 0.04 }),
  safe('Hold the outposts', 'Hot, dull and safe — mostly.', { hp: -3 }),
]);
mgnamed('balkh', 'Over the Hindu Kush', 'Balkh is taken, but the Uzbeks will not fight in the open, and winter is coming in the passes.', [
  ch('Bring your men home over the passes', 'discipline', 60, 'You brought every man home over the snow.', { valour: 4 }, 'The snow in the passes.', { hp: -20, slain: 0.08 }),
  safe('Follow the baggage', 'Thousands froze on the way home. You did not.', { hp: -10 }),
]);
mgnamed('kandahar', 'Kandahar', 'The Persians hold Kandahar, and the Mughal guns are too small to breach its walls.', [
  ch('Storm the walls', 'confidence', 60, 'You reached the top of the wall, and held it an hour — but the siege failed.', { valour: 3 }, 'Thrown back from the walls.', { hp: -16, slain: 0.05 }),
  safe('Dig the trenches', 'Months in the trenches, and then the order to go home.', { hp: -5 }),
]);
mgnamed('samugarh', 'Samugarh', 'June, on the plain near Agra: Dara Shikoh against his brother Aurangzeb, in heat that kills men in their armour.', [
  ch('Stand firm around the prince’s elephant', 'discipline', 60, 'At the crisis, Dara got down from his elephant — and his army, seeing the howdah empty, thought him dead and ran.', { valour: 4 }, 'Struck down in the press.', { hp: -18, slain: 0.07 }),
  safe('Fight where you are put', 'By evening, it was over. Aurangzeb had won.', { valour: 1 }),
]);
mgnamed('bijapur', 'Bijapur', 'The great city of the Adil Shahs, with walls six miles round and the biggest gun in the world on the bastion.', [
  ch('Hold the trenches under the guns', 'discipline', 55, 'Hunger did the rest. Bijapur has surrendered.', { valour: 3 }, 'A shell from the Malik-i-Maidan.', { hp: -16, slain: 0.05 }),
  safe('Guard the supply road', 'Bijapur has fallen.', { valour: 1 }),
]);
mgnamed('golconda', 'Golconda', 'The fortress on its granite hill, where a clap of the hands at the gate can be heard at the top. Eight months of siege.', [
  ch('Climb the walls by night with ladders', 'confidence', 60, 'A dog barked, and you were thrown back. But a bribed gatekeeper opened the gate a week later.', { valour: 3 }, 'The ladder fell.', { hp: -16, slain: 0.05 }),
  safe('Wait for the gate to open', 'It opened, with gold.', { valour: 1 }),
]);
mgnamed('forts', 'The Hill Forts', 'Another Maratha fort on another cliff. Take it, and they take back the last one.', [
  ch('Climb the cliff at night', 'fitness', 60, 'You were over the wall at dawn. The fort is the Emperor’s — for now.', { valour: 4 }, 'The rocks gave way.', { hp: -16, slain: 0.05 }),
  safe('Besiege and wait', 'A year, and the fort surrendered for a bribe.', { hp: -4 }),
]);
mgnamed('karnal', 'Karnal', 'Nadir Shah’s veterans, with muskets and swivel guns on camels, against an army of a hundred thousand that has not fought in a generation.', [
  ch('Charge with the Emperor’s horse', 'confidence', 60, 'The charge broke on the Persian musketry. You got out alive.', { valour: 3 }, 'The swivel guns.', { hp: -18, slain: 0.07 }),
  safe('Hold the camp', 'In three hours it was over.', { hp: -6 }),
]);
mgnamed('buxar', 'Buxar', 'The Emperor, the Nawabs, and fifty thousand men against the Company’s sepoys in their red coats.', [
  ch('Charge the English line', 'confidence', 60, 'You broke into their square before the volley drove you out.', { valour: 3 }, 'The volleys never stopped.', { hp: -18, slain: 0.06 }),
  safe('Stay with the Emperor’s guard', 'The Emperor went over to the English the next day.', { valour: 1 }),
]);
mgnamed('laswari', 'Laswari', 'The Company against the Maratha army trained by French officers, south of Delhi: the hardest fight the sepoys have known.', [
  ch('Go in with the bayonet', 'confidence', 60, 'The Maratha guns were taken, one by one.', { valour: 4 }, 'Grapeshot.', { hp: -18, slain: 0.06 }),
  safe('Hold the line', 'By evening the Marathas had broken.', { valour: 1 }),
]);
mgnamed('kabul', 'The Retreat from Kabul', 'January: the army is leaving Kabul under a safe-conduct the Afghans will not keep, through passes deep in snow.', [
  ch('Fight your way through the Khurd Kabul pass', 'fitness', 65, 'Of sixteen thousand, a handful lived. You were one.', { valour: 4 }, 'The jezails from the heights.', { hp: -22, slain: 0.12 }),
  safe('Surrender to the Afghans', 'Months as a prisoner, then sold as a slave, then freed when the Company’s army came back.', { hp: -12 }),
]);
mgnamed('sobraon', 'Sobraon', 'The Sikh army of the Khalsa behind earthworks on the Sutlej, fighting as no one has ever fought the Company.', [
  ch('Storm the entrenchments', 'confidence', 60, 'Over the earthworks; the bridge of boats behind the Sikhs broke.', { valour: 4 }, 'The Sikh gunners fought to the last.', { hp: -18, slain: 0.07 }),
  safe('Follow the second line', 'The battle was won.', { valour: 1 }),
]);
mgnamed('chillianwala', 'Chillianwala', 'Jungle, dusk, and the Sikh guns hidden in it.', [
  ch('Hold your company together in the jungle', 'discipline', 60, 'Your company held when others broke.', { valour: 3 }, 'Lost in the thorn bushes, and the Sikh horse found you.', { hp: -16, slain: 0.06 }),
  safe('Fall back to the guns', 'Both sides claimed the victory.', { hp: -4 }),
]);
mgnamed('delhi', 'The Walls of Delhi', 'September: the siege guns have opened a breach by the Kashmir Gate, and the assault is coming.', [
  ch('Fight in the breach', 'confidence', 60, 'Five days of street fighting, house by house. You lived.', { valour: 4 }, 'Killed in the streets.', { hp: -20, slain: 0.08 }),
  safe('Hold a house and wait', 'When it was over, the city was a ruin.', { hp: -6 }),
]);
mgnamed('alt', 'Battle', 'A battle at the edge of the empire.', [
  ch('Charge with the horse', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('mg_after', 'letter', 'The Letter Home', 'A letter-writer in the camp bazaar will write home for you, for a coin.', [
  safe('Tell them everything', 'He wrote it in flowery Persian. Your mother will need someone to read it to her.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and true enough.', {}),
]);
c('mg_after', 'hakim', 'The Hakim’s Tent', 'A hakim with ointments, poultices and a very sharp knife.', [
  safe('Rest', 'Two weeks on a charpoy.', { hp: 6 }),
]);
c('mg_after', 'home', 'Home', 'The road home, and the dome of the mosque above the trees.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Florence, 1490– (0.44.0)
c('fl_bottega', 'pigments', 'Ultramarine', 'Lapis from Afghanistan, worth more than gold, to be ground and washed for the Virgin’s robe — and the contract says exactly how many florins’ worth must go on.', [
  ch('Grind it fine and wash it three times', 'discipline', 55, 'A blue like the sky at evening. The master looked at it a long time.', { valour: 3 }, 'You ground it too fine, and it went grey.', { cash: -2 }),
  safe('Do as you are told', 'Good enough blue.', { valour: 1 }),
]);
c('fl_bottega', 'fresco', 'The Giornata', 'Fresh plaster on the wall this morning: whatever is not painted before it dries must be cut out and done again.', [
  ch('Paint the whole face before the light goes', 'confidence', 55, 'Done at dusk, and the face looks back at you.', { valour: 3 }, 'The plaster dried under your brush.', {}),
  safe('Paint the drapery, which is easier', 'Steady work.', { valour: 1 }),
]);
c('fl_bottega', 'patron', 'The Patron', 'The patron has come to see the altarpiece, and wants his whole family put in, kneeling — and more gold.', [
  ch('Talk him into something better', 'smarts', 55, 'He left pleased, and has ordered a second panel.', { valour: 4, cash: 3 }, 'He left angry, and the master blamed you.', {}),
  safe('Agree to everything', 'More gold, more relatives, same price.', {}),
]);
c('fl_bottega', 'rival', 'The Rival', 'Another apprentice has been saying your drawings are his.', [
  ch('Draw against him in front of the master', 'confidence', 55, 'The master tore up his drawing and pinned yours on the wall.', { valour: 3 }, 'His was better.', {}),
  safe('Ignore him', 'He found someone else to bother.', {}),
]);
c('fl_bottega', 'drawing', 'The Master’s Drawing', 'The master has left you his drawing of a hand to copy, again and again, until you understand it.', [
  ch('Draw until midnight by the lamp', 'discipline', 50, 'By morning your hand was his hand.', { valour: 2 }, 'You fell asleep on the paper.', {}),
  safe('Copy it carefully once', 'A fair copy.', { valour: 1 }),
]);
c('fl_bottega', 'marble', 'The Flaw', 'Deep in the block of Carrara marble, a vein of grey, where the shoulder should be.', [
  ch('Change the pose to go around it', 'smarts', 60, 'The figure turns now, as if it had always meant to.', { valour: 4 }, 'The vein cracked under the chisel.', { cash: -3 }),
  safe('Ask the master', 'He knew what to do. You watched.', { valour: 1 }),
]);
c('fl_banco', 'exchange', 'The Letter of Exchange', 'A letter of exchange from Bruges, payable in Florence at sight, and the exchange rate has moved since it was written.', [
  ch('Hold it until the rate turns', 'smarts', 55, 'The rate turned. A handsome difference.', { valour: 3 }, 'The rate went the other way.', { cash: -2 }),
  safe('Pay it out at once', 'A small, honest profit.', { valour: 1 }),
]);
c('fl_banco', 'cardinal', 'The Cardinal’s Debt', 'A cardinal’s steward is asking for a loan — the third — against revenues from a bishopric in France.', [
  ch('Lend, at a good rate, with a pledge of plate', 'confidence', 60, 'The pledge was worth twice the loan, and the cardinal paid.', { valour: 4 }, 'The cardinal died, and his heirs dispute everything.', { cash: -3 }),
  safe('Politely decline', 'He went to the Strozzi.', {}),
]);
c('fl_banco', 'usury', 'The Confessor', 'Your confessor asks whether your “exchange” contracts are really loans at interest, which is usury, which is a sin.', [
  ch('Explain the risk of the exchange', 'smarts', 55, 'He was satisfied — and asked for a donation to the friars.', { valour: 2, cash: -1 }, 'He refused you absolution until you make restitution.', { cash: -2 }),
  safe('Promise a chapel in your will', 'That is what everyone does.', { karma: 1 }),
]);
c('fl_banco', 'galley', 'The Galley from Alexandria', 'The galleys from Alexandria are a month late, with your pepper aboard.', [
  ch('Buy insurance from a Genoese underwriter, now', 'smarts', 55, 'The galleys came in, and the premium was cheap.', { valour: 2 }, 'The underwriter has gone bankrupt.', { cash: -2 }),
  safe('Wait and pray', 'They came in.', {}),
]);
c('fl_banco', 'run', 'The Run', 'Rumour in the Mercato Nuovo: your bank has lost a fortune in Lyon. Depositors are queuing at the counter.', [
  ch('Pay everyone at once, in gold, from the strongbox', 'confidence', 60, 'The queue melted away when they saw the gold.', { valour: 4 }, 'The strongbox was not full enough.', { cash: -4 }),
  safe('Close the shutters for the day', 'The rumour grew overnight.', { cash: -1 }),
]);
c('fl_banco', 'ledger', 'The Ledger', 'The books do not balance: debit and credit, a hundred florins apart.', [
  ch('Go through every entry yourself', 'discipline', 55, 'A clerk had written a 7 for a 1. Found.', { valour: 2 }, 'You never found it.', { cash: -1 }),
  safe('Leave it to the clerk', 'He found it, eventually.', {}),
]);
c('fl_march', 'roads', 'The Roads', 'Mud, mountains and a supply train that never arrives.', [
  ch('Forage ahead of the column', 'fitness', 50, 'Bread and wine for your company.', { valour: 1 }, 'The peasants had hidden everything.', {}),
  safe('Endure', 'You arrived, hungry.', { hp: -3 }),
]);
c('fl_march', 'pay', 'No Pay', 'Four months without pay. The men are talking about going over to the other side.', [
  ch('Keep them together until the money comes', 'confidence', 55, 'The paymaster came, late, and you still had a company.', { valour: 2 }, 'Half of them deserted in the night.', {}),
  safe('Say nothing', 'The money came in the end.', {}),
]);
c('fl_march', 'fever', 'Fever', 'Fever in the camp, from the marshes.', [
  ch('Camp on high ground', 'smarts', 50, 'You stayed well.', { valour: 1 }, 'Three weeks of fever.', { hp: -14, slain: 0.03 }),
  safe('Endure', 'A week of fever.', { hp: -6 }),
]);
c('fl_battle', 'pikes', 'Push of Pike', 'The pike squares close, eighteen feet of ash and steel, and the front ranks push.', [
  ch('Hold the front rank', 'fitness', 60, 'Their square broke first.', { valour: 3 }, 'A pike-head in the shoulder.', { hp: -16, slain: 0.05 }),
  safe('Hold the third rank', 'Your square held.', { valour: 1, hp: -3 }),
]);
c('fl_battle', 'guns', 'The Guns', 'Artillery: the new way of war, iron balls skipping through the ranks.', [
  ch('Rush the guns before they reload', 'confidence', 60, 'The gunners ran, and you spiked the guns.', { valour: 4 }, 'They had reloaded.', { hp: -18, slain: 0.06 }),
  safe('Lie flat', 'The guns fell silent.', { hp: -3 }),
]);
c('fl_battle', 'horse', 'The Men-at-Arms', 'Armoured horsemen, coming at the gallop.', [
  ch('Set your pike and stand', 'discipline', 60, 'The horses would not face the pikes.', { valour: 3 }, 'You were ridden down.', { hp: -16, slain: 0.05 }),
  safe('Run for the hedge', 'You lived. Others did not.', { hp: -2, karma: -1 }),
]);
const flnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('fl_named', id, title, text, choices);
flnamed('pisa', 'The Walls of Pisa', 'The breach is made, and the order is to storm — but the Pisans, men and women both, have built a second wall behind it.', [
  ch('Go into the breach', 'confidence', 60, 'You held the breach an hour before the order came to fall back. Pisa will be starved out instead.', { valour: 3 }, 'Stones and boiling oil from the second wall.', { hp: -16, slain: 0.05 }),
  safe('Hold the siege lines', 'Months in the trenches.', { hp: -4 }),
]);
flnamed('prato', 'The Sack of Prato', 'Spanish veterans against the militia, at the walls of Prato.', [
  ch('Stand on the wall', 'discipline', 60, 'You held your stretch of wall, until the Spanish came through somewhere else. You got out.', { valour: 3 }, 'The Spanish came through the breach.', { hp: -20, slain: 0.08 }),
  safe('Run with the others', 'Prato was sacked for three weeks. You were not there to see it.', { hp: -4, karma: -1 }),
]);
flnamed('siege', 'San Miniato', 'The hill of San Miniato, with Michelangelo’s bastions, and the Emperor’s guns firing at the bell tower — which he has hung with mattresses.', [
  ch('Make a night sortie against the camp', 'confidence', 60, 'In white shirts over your armour so you would know each other in the dark, you burned their tents and came back.', { valour: 4 }, 'Caught in the open at dawn.', { hp: -18, slain: 0.06 }),
  safe('Man the bastion', 'Ten months on the walls.', { hp: -6 }),
]);
flnamed('montemurlo', 'Montemurlo', 'Dawn: the exiles’ army, led by the Strozzi, is camped at Montemurlo, not expecting the Duke’s men.', [
  ch('Storm the castle', 'confidence', 55, 'The exiles were captured to a man. Filippo Strozzi among them.', { valour: 3 }, 'Wounded at the gate.', { hp: -14, slain: 0.04 }),
  safe('Cut off the road', 'The fleeing exiles ran into you.', { valour: 1 }),
]);
flnamed('marciano', 'Marciano', 'The Sienese and the French under Piero Strozzi, in the valley of the Chiana.', [
  ch('Charge with the Duke’s horse', 'confidence', 60, 'The French cavalry fled, and the Sienese infantry was cut to pieces.', { valour: 4 }, 'Unhorsed in the charge.', { hp: -16, slain: 0.05 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
flnamed('lepanto', 'Lepanto', 'Two hundred galleys on each side, line abreast, in the gulf at dawn — the greatest battle at sea since antiquity.', [
  ch('Board the Turkish galley', 'confidence', 60, 'Across the bows and onto their deck. The Turkish line broke by afternoon.', { valour: 4 }, 'Hit by an arrow as you jumped.', { hp: -18, slain: 0.06 }),
  safe('Work the bow gun', 'The gun did terrible work.', { valour: 2 }),
]);
flnamed('bona', 'Bona', 'A night landing at Bona on the Barbary coast, to storm the fortress and free the Christian slaves.', [
  ch('Blow in the gate with a petard', 'confidence', 60, 'The gate went in, and the fortress fell before dawn. Fifteen hundred captives.', { valour: 4 }, 'The petard went off early.', { hp: -18, slain: 0.06 }),
  safe('Guard the boats', 'The galleys came back loaded.', { valour: 1 }),
]);
flnamed('corsairs', 'The Corsairs', 'A cruise along the Barbary coast, hunting the corsairs who raid the Tuscan shore for slaves.', [
  ch('Chase the corsair galliot', 'fitness', 55, 'Caught, boarded and taken, with Christian slaves at the oars set free.', { valour: 3 }, 'They turned and fought.', { hp: -14, slain: 0.04 }),
  safe('Escort the merchant ships', 'An uneventful cruise.', { valour: 1 }),
]);
flnamed('russia', 'The Retreat from Moscow', 'November: Moscow is burnt, and the Grand Army is walking home through the snow, with the Cossacks behind.', [
  ch('Keep your section together, whatever it takes', 'discipline', 65, 'A handful of you crossed the Berezina, and lived.', { valour: 4 }, 'The cold.', { hp: -24, slain: 0.15 }),
  safe('March, and do not stop', 'You walked home to Florence in the spring.', { hp: -14 }),
]);
flnamed('curtatone', 'Curtatone and Montanara', 'May: a few thousand Tuscan volunteers — students and professors among them — against the Austrian army, to hold it while the Piedmontese come up.', [
  ch('Hold the barricade', 'discipline', 60, 'You held for six hours, long enough. Then the Austrians took the position.', { valour: 4 }, 'Hit at the barricade.', { hp: -18, slain: 0.06 }),
  safe('Fall back in order', 'You lived to fight another day.', { hp: -4 }),
]);
flnamed('solferino', 'Solferino', 'June: three hundred thousand men in the hills south of Lake Garda, French, Italians and Austrians, all day in the heat.', [
  ch('Storm the heights of San Martino', 'confidence', 60, 'The Austrians fell back. The day is won.', { valour: 4 }, 'Wounded on the slope.', { hp: -18, slain: 0.06 }),
  safe('Carry the wounded', 'There were thousands.', { valour: 1 }),
]);
flnamed('custoza', 'Custoza', 'The army has crossed the Mincio in confusion, and the Austrians are on the hills.', [
  ch('Hold your hill', 'discipline', 55, 'You held, until the order to retreat.', { valour: 3 }, 'Wounded on the hill.', { hp: -14, slain: 0.04 }),
  safe('Retreat in order', 'Back over the river.', { hp: -4 }),
]);
flnamed('alt', 'Battle', 'A battle in the hills of Tuscany.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('fl_after', 'letter', 'The Letter Home', 'A letter home, carried by a friar going your way.', [
  safe('Tell them everything', 'Your mother read it aloud to the whole street.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('fl_after', 'surgeon', 'The Barber-Surgeon', 'A barber-surgeon with a saw and a pot of hot oil.', [
  safe('Rest', 'Two weeks in a hospital run by nuns.', { hp: 6 }),
]);
c('fl_after', 'home', 'Home', 'The road home, and Brunelleschi’s dome over the hills.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Joseon, 1592– (0.45.0)
c('js_market', 'guild', 'The Peddlers’ Guild', 'The guild’s officer is checking every peddler’s licence and taking dues.', [
  ch('Show your licence and stand your ground on the dues', 'confidence', 55, 'He let you off the extra.', { valour: 2 }, 'He fined you for arguing.', { cash: -2 }),
  safe('Pay up', 'The guild protects its own, they say.', { cash: -1 }),
]);
c('js_market', 'yangban', 'The Yangban’s Servant', 'A yangban’s servant is taking your best goods “on credit” — which means never.', [
  ch('Politely ask for the money', 'smarts', 60, 'He paid, to avoid a scene in the market.', { valour: 3 }, 'He had you beaten for insolence.', { hp: -6 }),
  safe('Let it go', 'There is nothing else to do.', { cash: -2 }),
]);
c('js_market', 'rain', 'The Rains', 'The monsoon came early: the road between markets is a river.', [
  ch('Wade through to the next market anyway', 'fitness', 55, 'You were the only peddler there. You sold everything.', { valour: 3 }, 'Your pack went into the stream.', { cash: -2 }),
  safe('Wait at a jumak', 'Two days of rain and rice wine.', { cash: -1 }),
]);
c('js_market', 'ginseng', 'Wild Ginseng', 'A mountain man has a wild ginseng root, shaped like a little man, worth a fortune if it is real.', [
  ch('Judge it and buy it', 'smarts', 60, 'Real — and a rich man in Hanseong paid ten times what you paid.', { valour: 4, cash: 3 }, 'Cultivated root, dressed up. You were cheated.', { cash: -3 }),
  safe('Pass', 'Probably wise.', {}),
]);
c('js_market', 'storyteller', 'The Storyteller', 'A crowd has gathered round a storyteller by your stall, and they are blocking your customers.', [
  ch('Sell rice cakes to the crowd', 'confidence', 50, 'You sold out.', { valour: 2 }, 'The storyteller wanted a cut.', {}),
  safe('Listen too', 'It was a good story.', { hap: 2 }),
]);
c('js_market', 'scales', 'The Scales', 'A customer says your weights are light.', [
  ch('Weigh it again in front of everyone', 'discipline', 50, 'They were honest, and everyone saw it.', { valour: 2 }, 'They were light — by a hair.', {}),
  safe('Give a little extra', 'He went away happy.', { cash: -1 }),
]);
c('js_flight', 'night', 'The First Night', 'Out through the back gate after the evening bell, with a bundle of rice and straw sandals.', [
  ch('Walk all night, off the roads', 'fitness', 55, 'Thirty li by dawn, and nobody behind you.', { valour: 2 }, 'You got lost in the hills, and walked in a circle.', { hp: -4 }),
  safe('Hide in a barn until the hue and cry dies down', 'Two days in the straw.', { valour: 1 }),
]);
c('js_flight', 'hunter', 'The Slave Hunter', 'A man with a rope and a description of you is asking questions at the jumak.', [
  ch('Slip out through the kitchen', 'smarts', 60, 'Out the back, over the wall, and gone.', { valour: 3 }, 'He saw you go.', { hp: -6 }),
  safe('Sit still and keep your face down', 'He looked at you, and moved on.', { valour: 1 }),
]);
c('js_flight', 'ferry', 'The Ferry', 'The ferryman wants to see your tag — the wooden name tag every man must carry.', [
  ch('Talk your way across', 'confidence', 60, 'You said you were a monk’s servant. He believed you.', { valour: 3 }, 'He called for the guard.', { hp: -8 }),
  safe('Wait for night and swim', 'Cold, but across.', { hp: -4, valour: 1 }),
]);
c('js_flight', 'monk', 'The Mountain Temple', 'A temple in the hills. Monks ask no questions — sometimes.', [
  ch('Ask the abbot for shelter', 'smarts', 55, 'He gave you a week of rice and a road north.', { valour: 3 }, 'A novice ran to the village.', {}),
  safe('Sleep in the woods behind it', 'A cold night.', { hp: -3 }),
]);
c('js_flight', 'name', 'A New Name', 'A village where nobody knows you. The headman wants to know who you are.', [
  ch('Tell him a story he can believe', 'smarts', 60, 'A commoner from the south, whose family died in the famine. He wrote you into the register.', { valour: 4 }, 'He did not believe you.', {}),
  safe('Offer to work his fields for nothing', 'He took you on, and asked no more.', { valour: 1 }),
]);
c('js_flight', 'hunger', 'Hunger', 'The rice ran out three days ago.', [
  ch('Steal from a field', 'fitness', 50, 'Raw barley and a cucumber, and away.', { valour: 1 }, 'The farmer’s dog.', { hp: -5 }),
  safe('Beg at a house', 'A woman gave you a bowl of rice and did not ask.', { karma: 1 }),
]);
c('js_march', 'roads', 'The Roads', 'Mountains, rivers and paths that are not roads.', [
  ch('Keep your men moving', 'discipline', 50, 'You arrived with your company.', { valour: 1 }, 'Stragglers everywhere.', {}),
  safe('Endure', 'You arrived.', { hp: -3 }),
]);
c('js_march', 'refugees', 'The Refugees', 'The road is full of families fleeing south with everything they own on their backs.', [
  ch('Share your rations', 'discipline', 50, 'A child lived because of you.', { karma: 3 }, 'You went hungry for it.', { hp: -4 }),
  safe('March past', 'You did not look.', {}),
]);
c('js_march', 'winter', 'The Winter', 'Snow, and thin cotton uniforms.', [
  ch('Build a fire-heated floor in the camp', 'smarts', 55, 'Your company slept warm.', { valour: 2 }, 'Frostbite in two toes.', { hp: -8 }),
  safe('Huddle together', 'Cold, but alive.', { hp: -4 }),
]);
c('js_battle', 'arquebus', 'The Arquebuses', 'The enemy fire in volleys, three ranks taking turns, and the smoke hides everything.', [
  ch('Charge through the smoke', 'confidence', 60, 'You were among them before they could reload.', { valour: 3 }, 'The next volley.', { hp: -16, slain: 0.05 }),
  safe('Shoot back with your bow from cover', 'Arrow for ball, all afternoon.', { valour: 1, hp: -3 }),
]);
c('js_battle', 'walls', 'The Walls', 'Ladders against the wall, and the enemy coming up them.', [
  ch('Push the ladders off', 'fitness', 55, 'Over they went.', { valour: 3 }, 'A spear from below.', { hp: -14, slain: 0.04 }),
  safe('Drop stones', 'The wall held.', { valour: 1 }),
]);
c('js_battle', 'cannon', 'The Cannon', 'The great guns, and the “flying thunder” bombs that burst after they land.', [
  ch('Load and fire as fast as you can', 'discipline', 55, 'The gun did terrible work.', { valour: 3 }, 'The barrel burst.', { hp: -14, slain: 0.04 }),
  safe('Carry the powder', 'Dangerous enough.', { valour: 1 }),
]);
const jsnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('js_named', id, title, text, choices);
jsnamed('jinju', 'Jinju', 'Twenty thousand Japanese against the walls of Jinju, held by four thousand men under Kim Si-min.', [
  ch('Hold the wall through the night assault', 'discipline', 60, 'Six days, and the Japanese gave up. Kim Si-min was shot on the last day.', { valour: 4 }, 'Hit on the wall.', { hp: -16, slain: 0.05 }),
  safe('Carry arrows and stones', 'The walls held.', { valour: 1 }),
]);
jsnamed('haengju', 'Haengju', 'The hill fortress above the Han, with wooden palisades, and thirty thousand Japanese coming up the slope in seven waves.', [
  ch('Hold the palisade', 'discipline', 60, 'The seventh wave broke. The Japanese carried their dead away on stretchers.', { valour: 4 }, 'An arrow in the shoulder.', { hp: -14, slain: 0.04 }),
  safe('Work the fire-arrow carts', 'A hundred arrows at a time, rockets in a box.', { valour: 2 }),
]);
jsnamed('myeongnyang', 'Myeongnyang', 'Thirteen ships against more than a hundred, in a strait where the tide runs like a river.', [
  ch('Stay with Admiral Yi’s flagship in the front', 'confidence', 65, 'The tide turned, and so did the battle. Thirty Japanese ships sunk; not one of ours.', { valour: 5 }, 'Hit on deck.', { hp: -16, slain: 0.05 }),
  safe('Row', 'You rowed until your hands bled.', { valour: 2 }),
]);
jsnamed('noryang', 'Noryang', 'Night, the last battle: the Japanese are trying to break out of the strait to go home.', [
  ch('Board their flagship', 'confidence', 60, 'By dawn the strait was full of burning ships. The admiral was dead; nobody was told until the battle was over.', { valour: 4 }, 'Killed in the boarding.', { hp: -20, slain: 0.08 }),
  safe('Fire the cannon', 'The guns did not stop all night.', { valour: 2 }),
]);
jsnamed('sarhu', 'Sarhu', 'Ten thousand Korean soldiers sent to help the Ming against the Jurchen horsemen, in the hills beyond the Yalu.', [
  ch('Hold the line against the cavalry', 'discipline', 60, 'You held — and then your general surrendered. You walked home months later.', { valour: 3 }, 'Ridden down.', { hp: -18, slain: 0.07 }),
  safe('Surrender with your general', 'Prisoners, then home.', { hp: -6 }),
]);
jsnamed('jeongmyo', 'Anju', 'The Jurchen horsemen are at the walls of Anju, and the commander has sworn not to surrender.', [
  ch('Fight to the last on the wall', 'confidence', 60, 'The city fell, but you got out through the river gate.', { valour: 3 }, 'Killed on the wall.', { hp: -18, slain: 0.08 }),
  safe('Slip out before the end', 'You lived.', { hp: -4, karma: -1 }),
]);
jsnamed('namhansan', 'Namhansan', 'Forty-seven days in the mountain fortress with the King, in the snow, with rations for a month.', [
  ch('Raid the Qing camp at night', 'confidence', 60, 'You came back with rice and horses — and the siege went on.', { valour: 3 }, 'Caught outside the walls.', { hp: -16, slain: 0.06 }),
  safe('Hold the wall', 'In the end the King walked out to surrender.', { hp: -8 }),
]);
jsnamed('amur', 'The Amur', 'Korean musketeers on the Amur, against the Russians in their stockade and their boats.', [
  ch('Fire from the riverbank as the boats come in', 'discipline', 55, 'The Russian boats burned. Their commander is dead.', { valour: 4 }, 'Hit by a ball from the boats.', { hp: -14, slain: 0.04 }),
  safe('Hold the baggage', 'The battle was won.', { valour: 1 }),
]);
jsnamed('hong', 'Jeongju', 'The rebels hold the walled town of Jeongju, and the government army has besieged it for months.', [
  ch('Help dig the mine under the north wall', 'fitness', 55, 'The mine went up, and the wall came down.', { valour: 3 }, 'The tunnel collapsed.', { hp: -14, slain: 0.04 }),
  safe('Hold the siege lines', 'Months of cold.', { hp: -4 }),
]);
jsnamed('ganghwa', 'Jeongjoksan', 'The French marines are marching on the mountain fortress of Jeongjoksan on Ganghwa, and General Yang Heon-su’s tiger hunters are waiting inside.', [
  ch('Fire from the walls as they come up', 'discipline', 55, 'The French went back down the hill, and back to their ships.', { valour: 4 }, 'Hit by a rifle ball.', { hp: -14, slain: 0.04 }),
  safe('Guard the gate', 'The French left Korea.', { valour: 1 }),
]);
jsnamed('gwangseong', 'Gwangseong', 'The Americans have landed with rifles and cannon against the fort at Gwangseong. General Eo Jae-yeon’s men have sworn not to retreat.', [
  ch('Fight in the fort to the end', 'confidence', 65, 'Wounded, you were left for dead, and lived. The Americans sailed away.', { valour: 4 }, 'Killed in the fort, with the general.', { hp: -22, slain: 0.12 }),
  safe('Throw sand at the enemy when the ammunition runs out', 'The fort fell. You were taken prisoner, and released.', { hp: -8 }),
]);
jsnamed('redrobe', 'The Red-Robed General', 'A scholar called Gwak Jae-u, in a red robe, leading his righteous army against the Japanese supply lines along the Nakdong.', [
  ch('Ambush the supply column in the reeds', 'smarts', 55, 'Rice, arrows and horses — and the Japanese garrison went hungry.', { valour: 4 }, 'The column was ready for you.', { hp: -14, slain: 0.04 }),
  safe('Scout the river', 'You brought back word of a crossing.', { valour: 1 }),
]);
jsnamed('ugeumchi', 'Ugeumchi', 'December: the peasant army must take the Ugeumchi pass to reach Gongju. On the ridge, Japanese soldiers with rifles — and a Gatling gun.', [
  ch('Charge up the ridge with the others', 'confidence', 65, 'You reached the top, and lived. Of twenty thousand, a few hundred came back.', { valour: 4 }, 'Cut down on the slope.', { hp: -22, slain: 0.15 }),
  safe('Fall back to the village', 'The army broke. You walked home through the snow.', { hp: -8 }),
]);
jsnamed('eulmi', 'The Righteous Armies', 'Scholars and peasants with matchlocks in the mountains, to avenge the Queen and save their topknots.', [
  ch('Raid the Japanese telegraph post', 'confidence', 55, 'You cut the wire and burned the post.', { valour: 3 }, 'They were waiting.', { hp: -14, slain: 0.04 }),
  safe('Carry messages through the hills', 'You were not caught.', { valour: 1 }),
]);
jsnamed('jeongmi', 'The Last Righteous Armies', 'Disbanded soldiers and tiger hunters, against Japanese troops with modern rifles, in the mountains of Gangwon and Jeolla.', [
  ch('Ambush the patrol in the pass', 'confidence', 60, 'They lost twenty men; you lost none.', { valour: 4 }, 'The patrol had a machine gun.', { hp: -18, slain: 0.07 }),
  safe('Hide in the villages', 'The villages fed you, and paid for it.', { hp: -4 }),
]);
jsnamed('alt', 'Battle', 'A battle in the hills of Joseon.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('js_after', 'letter', 'The Letter Home', 'A letter in hangul, the people’s script, that your wife can read herself.', [
  safe('Write the truth', 'She kept it in a lacquer box for the rest of her life.', { karma: 1 }),
  safe('Write that you are well', 'Short and kind.', {}),
]);
c('js_after', 'physician', 'The Physician', 'Needles, moxa, and a bitter tea.', [
  safe('Rest', 'Two weeks on a warm floor.', { hp: 6 }),
]);
c('js_after', 'home', 'Home', 'The road home, and the village gate with its carved guardian posts.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Safavid Isfahan, 1598– (0.46.0)
c('pr_zurkhaneh', 'clubs', 'The Clubs', 'The morshed beats the drum and chants from the Shahnameh; the men in the pit swing the heavy wooden clubs over their shoulders in time.', [
  ch('Take the heaviest pair', 'fitness', 55, 'You kept the rhythm to the end. The old pahlavans nodded.', { valour: 3 }, 'Your shoulder gave out halfway.', { hp: -4 }),
  safe('Swing a lighter pair', 'Steady work.', { valour: 1 }),
]);
c('pr_zurkhaneh', 'spin', 'The Spinning', 'One by one, the men spin in the middle of the pit, faster and faster, arms out, like dervishes.', [
  ch('Spin until the drum stops', 'discipline', 55, 'Two hundred turns, and you walked straight afterwards.', { valour: 3 }, 'You fell over, and everyone laughed.', {}),
  safe('Spin a little, and step back', 'Respectable.', { valour: 1 }),
]);
c('pr_zurkhaneh', 'bout', 'The Bout', 'A wrestler from another zurkhaneh has come to challenge your best man — and your best man is ill.', [
  ch('Wrestle him yourself', 'fitness', 60, 'You threw him on his back, and the whole pit cheered.', { valour: 4 }, 'He threw you, hard.', { hp: -6 }),
  safe('Let someone else go', 'Your side lost.', {}),
]);
c('pr_zurkhaneh', 'humble', 'The Bow', 'In the zurkhaneh, the champion bows to the youngest and the poorest. A rich man’s son has come in and expects to go first.', [
  ch('Remind him of the rules, politely', 'confidence', 55, 'He waited his turn. The morshed rang the bell for you.', { valour: 3, karma: 2 }, 'His father is your landlord.', {}),
  safe('Let it go', 'Peace in the pit.', {}),
]);
c('pr_zurkhaneh', 'shena', 'The Push-ups', 'Shena: the long wooden boards, and push-ups to the drum until the morshed says stop.', [
  ch('Keep going to the end', 'discipline', 50, 'Your arms were jelly. Your pride was not.', { valour: 2 }, 'You collapsed on the board.', {}),
  safe('Rest when you need to', 'No shame in it.', { valour: 1 }),
]);
c('pr_zurkhaneh', 'champion', 'The Champion', 'A famous pahlavan from Tehran is visiting, and offers to wrestle anyone.', [
  ch('Step into the pit', 'confidence', 65, 'You lasted the whole bout. He kissed your forehead afterwards.', { valour: 5 }, 'Three seconds, flat on your back.', { hp: -5 }),
  safe('Watch and learn', 'You learned a lot.', { valour: 1 }),
]);
c('pr_silk', 'bales', 'The Bales', 'Raw silk from Gilan, to be weighed, graded and baled for the road.', [
  ch('Grade it yourself, bale by bale', 'smarts', 55, 'The best silk, at the best price.', { valour: 3 }, 'The Gilan dealer slipped in wet silk to add weight.', { cash: -2 }),
  safe('Trust the dealer', 'Good enough.', { valour: 1 }),
]);
c('pr_silk', 'kurds', 'The Mountain Road', 'The road through the Kurdish mountains to Erzurum. The guards say there are raiders ahead.', [
  ch('Pay the local chief for safe passage', 'smarts', 55, 'His men rode with you through the passes.', { valour: 3, cash: -1 }, 'He took the money and the raiders came anyway.', { cash: -3, hp: -6 }),
  safe('Wait at the caravanserai for a bigger caravan', 'Three weeks lost.', { valour: 1 }),
]);
c('pr_silk', 'customs', 'The Ottoman Customs', 'The customs house at the Ottoman border, and an official who wants to weigh every bale twice.', [
  ch('Show him your firman from the Sultan', 'confidence', 55, 'He waved you through.', { valour: 2 }, 'He wanted a gift as well as the firman.', { cash: -2 }),
  safe('Pay the gift', 'It is always the same.', { cash: -1 }),
]);
c('pr_silk', 'aleppo', 'Aleppo', 'The khans of Aleppo: Venetians, English, French and Dutch, all wanting your silk.', [
  ch('Play them against each other', 'smarts', 60, 'The Venetian paid in gold, and paid well.', { valour: 4 }, 'They agreed among themselves, and offered you less.', { cash: -2 }),
  safe('Sell to your usual buyer', 'A fair price.', { valour: 1 }),
]);
c('pr_silk', 'partner', 'The Partner', 'Your partner in Smyrna writes that he needs more capital — and you have heard he gambles.', [
  ch('Go and look at his books', 'discipline', 55, 'He was honest. The business is growing.', { valour: 3 }, 'He had lost half of it.', { cash: -3 }),
  safe('Send what he asks', 'You hope for the best.', { cash: -1 }),
]);
c('pr_silk', 'letter', 'The Letter of Credit', 'A letter of credit drawn on a house in Venice, in your pocket for six months.', [
  ch('Have it cashed in Aleppo, at a discount', 'smarts', 50, 'A small loss, and the money in hand.', { valour: 2 }, 'The house in Venice had failed.', { cash: -2 }),
  safe('Hold it', 'It was honoured, eventually.', { valour: 1 }),
]);
c('pr_march', 'heat', 'The Heat', 'The salt desert, and the wells far apart.', [
  ch('March at night', 'smarts', 50, 'You lost no men to the sun.', { valour: 2 }, 'You lost the road in the dark.', { hp: -4 }),
  safe('Endure', 'You arrived, burnt and thirsty.', { hp: -4 }),
]);
c('pr_march', 'mountains', 'The Mountains', 'Snow on the passes of Azerbaijan.', [
  ch('Keep your men moving through the drifts', 'discipline', 55, 'Over the pass before the storm.', { valour: 2 }, 'Frostbite.', { hp: -8 }),
  safe('Wait out the storm', 'Two days in the snow.', { hp: -4 }),
]);
c('pr_march', 'pay', 'The Pay', 'The treasury is late again. The men are grumbling.', [
  ch('Keep them together until it comes', 'confidence', 55, 'It came, and you still had your company.', { valour: 2 }, 'Half deserted.', {}),
  safe('Say nothing', 'It came, late.', {}),
]);
c('pr_battle', 'zamburak', 'The Camel Guns', 'The zamburaks — swivel guns on the backs of kneeling camels — are opening fire beside you.', [
  ch('Advance under their cover', 'confidence', 60, 'The enemy line broke.', { valour: 3 }, 'A camel bolted through your ranks.', { hp: -12, slain: 0.03 }),
  safe('Hold your ground', 'The guns did the work.', { valour: 1 }),
]);
c('pr_battle', 'cavalry', 'The Charge', 'The horsemen form up for a charge, lances down.', [
  ch('Ride in the front rank', 'confidence', 60, 'The enemy broke.', { valour: 3 }, 'Your horse went down.', { hp: -16, slain: 0.05 }),
  safe('Ride in the second', 'The enemy broke.', { valour: 1, hp: -3 }),
]);
c('pr_battle', 'volley', 'The Volley', 'Musketeers in three ranks, kneeling, firing in turn.', [
  ch('Keep your rank firing steady', 'discipline', 55, 'Volley after volley; they could not close.', { valour: 3 }, 'A ball in the leg.', { hp: -14, slain: 0.04 }),
  safe('Fire when you can', 'Smoke everywhere.', { valour: 1 }),
]);
const prnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('pr_named', id, title, text, choices);
prnamed('tabriz', 'Tabriz', 'The Ottoman garrison of Tabriz, and the Shah’s new army of musketeers and cannon outside the walls.', [
  ch('Storm the breach', 'confidence', 60, 'Tabriz is Persian again, after twenty years.', { valour: 4 }, 'Hit in the breach.', { hp: -16, slain: 0.05 }),
  safe('Work the guns', 'The walls came down.', { valour: 1 }),
]);
prnamed('kakheti', 'Kakheti', 'The vineyards and forests of eastern Georgia, and the Georgians fighting from every hill.', [
  ch('Chase the Georgian horsemen into the hills', 'fitness', 55, 'They scattered.', { valour: 3 }, 'An ambush in the forest.', { hp: -14, slain: 0.04 }),
  safe('Guard the captives', 'Long lines of them, going south.', { karma: -2 }),
]);
prnamed('hormuz', 'Hormuz', 'The Portuguese fortress on its island, and English ships in the strait bombarding it.', [
  ch('Go in with the first wave across the beach', 'confidence', 60, 'The Portuguese surrendered after ten weeks. Hormuz is Persian.', { valour: 4 }, 'Hit on the beach.', { hp: -14, slain: 0.04 }),
  safe('Dig the trenches', 'The heat was worse than the guns.', { hp: -6 }),
]);
prnamed('baghdad', 'Baghdad', 'The walls of Baghdad, with the shrines of the Imams beyond them.', [
  ch('Go over the wall at night', 'confidence', 60, 'A gate opened from inside. Baghdad is the Shah’s.', { valour: 4 }, 'Hit on the wall.', { hp: -16, slain: 0.05 }),
  safe('Hold the siege lines', 'The city fell.', { valour: 1 }),
]);
prnamed('baghdad1638', 'Baghdad Lost', 'Sultan Murad IV himself is outside the walls with a hundred thousand men and the great guns.', [
  ch('Hold the breach', 'discipline', 65, 'You held for a day. Then the city fell, and you got out by the river.', { valour: 3 }, 'The breach was stormed.', { hp: -20, slain: 0.08 }),
  safe('Fall back to the citadel', 'The garrison surrendered.', { hp: -8 }),
]);
prnamed('kandahar', 'Kandahar', 'The Mughal garrison of Kandahar, in winter, before the Mughal relief can come over the passes.', [
  ch('Storm the walls', 'confidence', 60, 'Kandahar is Persian.', { valour: 4 }, 'Hit on the walls.', { hp: -14, slain: 0.04 }),
  safe('Hold the passes against the Mughals', 'They never came.', { valour: 1 }),
]);
prnamed('gulnabad', 'Gulnabad', 'The Shah’s great army — gilded, slow, and quarrelling — against twenty thousand hungry Afghans.', [
  ch('Stand with the Georgian guard', 'discipline', 65, 'Your flank held while the rest broke. You got back to the city.', { valour: 4 }, 'The Afghans broke through.', { hp: -20, slain: 0.08 }),
  safe('Run with the rest', 'You reached the city walls, and the siege began.', { hp: -6, karma: -1 }),
]);
prnamed('damghan', 'Damghan', 'Nader’s drilled musketeers against the Afghan army.', [
  ch('Hold the square against the Afghan charge', 'discipline', 60, 'The Afghans broke, and ran all the way to Isfahan.', { valour: 4 }, 'Cut down in the charge.', { hp: -16, slain: 0.05 }),
  safe('Fire from the second rank', 'Volley after volley.', { valour: 2 }),
]);
prnamed('karnal', 'Karnal', 'Nader Shah’s army against the Mughal host — elephants, guns and a hundred thousand men who have not fought in a generation.', [
  ch('Charge with Nader’s horse', 'confidence', 60, 'In three hours, the Mughal army was gone.', { valour: 4 }, 'An elephant’s tusk.', { hp: -16, slain: 0.05 }),
  safe('Fire from the camel guns', 'The elephants panicked.', { valour: 2 }),
]);
prnamed('ganja', 'Ganja', 'The Russians are storming the citadel of Ganja with bayonets.', [
  ch('Defend the citadel to the end', 'discipline', 65, 'The citadel fell; you got out over the wall at night.', { valour: 4 }, 'Killed in the citadel.', { hp: -20, slain: 0.08 }),
  safe('Retreat with the cavalry', 'The Caucasus is being lost.', { hp: -4 }),
]);
prnamed('erivan', 'Erivan', 'The Crown Prince’s new-model army, trained by Europeans, against General Paskevich.', [
  ch('Hold the fortress walls', 'discipline', 60, 'You held for weeks, until the walls came down.', { valour: 3 }, 'Hit by a shell.', { hp: -16, slain: 0.05 }),
  safe('Fall back to Tabriz', 'Erivan has fallen.', { hp: -4 }),
]);
prnamed('herat', 'Herat', 'The walls of Herat, and an Afghan garrison waiting for the British to save it.', [
  ch('Go into the breach', 'confidence', 60, 'Herat surrendered — and then the British landed in the Gulf.', { valour: 3 }, 'Hit in the breach.', { hp: -14, slain: 0.04 }),
  safe('Hold the siege lines', 'The city fell, and was given back.', { hp: -4 }),
]);
prnamed('sattarkhan', 'The Barricades of Tabriz', 'Sattar Khan and his fighters hold the Amirkhiz quarter of Tabriz, street by street, against the Shah’s army.', [
  ch('Hold the barricade on your street', 'confidence', 60, 'They came three times, and three times fell back. Tabriz held out.', { valour: 4 }, 'A bullet over the barricade.', { hp: -16, slain: 0.05 }),
  safe('Carry bread and bullets', 'The city ate grass by the end. It held.', { valour: 2 }),
]);
prnamed('alt', 'Battle', 'A battle on the frontier of the empire.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('pr_after', 'letter', 'The Letter Home', 'A scribe in the camp bazaar writes home for you, in flowery Persian.', [
  safe('Tell them everything', 'Your mother kept it in the Qur’an by her bed.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('pr_after', 'hakim', 'The Hakim', 'A hakim with ointments, cupping glasses and a very sharp knife.', [
  safe('Rest', 'Two weeks in a tent.', { hp: 6 }),
]);
c('pr_after', 'home', 'Home', 'The road home, and the blue domes over the plane trees.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Tudor London, 1530– (0.47.0)
c('td_playhouse', 'groundlings', 'The Groundlings', 'A penny to stand in the yard, and the groundlings are cracking nuts, drinking, and shouting at the stage.', [
  ch('Play straight to them', 'confidence', 55, 'You had them silent by the second act.', { valour: 3 }, 'An apple hit you in the middle of your speech.', {}),
  safe('Play to the gentlemen in the galleries', 'Polite applause.', { valour: 1 }),
]);
c('td_playhouse', 'lines', 'The Lines', 'You were given your part — only your own lines and cues, on a roll — two days ago, and the play is new.', [
  ch('Learn every word', 'discipline', 55, 'Word-perfect. The book-keeper had nothing to do.', { valour: 3 }, 'You dried in the third act, and made up a speech in blank verse.', {}),
  safe('Trust the prompter', 'He earned his pay.', { valour: 1 }),
]);
c('td_playhouse', 'boy', 'The Boy Player', 'The boy who plays the heroine’s voice has broken this week, in the middle of a run.', [
  ch('Coach the new boy yourself', 'smarts', 55, 'He was a better Juliet than the last.', { valour: 3 }, 'He squeaked through the balcony scene. The yard howled.', {}),
  safe('Cut the part down', 'Nobody noticed.', {}),
]);
c('td_playhouse', 'revels', 'The Master of the Revels', 'The Master of the Revels has crossed out half a scene: it mentions the Queen’s marriage.', [
  ch('Rewrite it so it says the same thing more cleverly', 'smarts', 60, 'He passed it, and the audience understood perfectly.', { valour: 4 }, 'He noticed. The company was fined.', { cash: -2 }),
  safe('Cut it', 'Safer.', {}),
]);
c('td_playhouse', 'cannon', 'The Cannon', 'Your play needs a cannon fired from the roof, for a king’s entrance.', [
  ch('Fire it yourself, carefully', 'discipline', 55, 'A great bang, a cloud of smoke, and the thatch did not catch.', { valour: 2 }, 'A wad of burning paper landed in the thatch.', { hp: -6 }),
  safe('Use a drum instead', 'Less exciting.', {}),
]);
c('td_playhouse', 'rival', 'The Rival Company', 'The Admiral’s Men across the river are playing the same story, and drawing bigger crowds.', [
  ch('Put in a jig and a clown', 'confidence', 55, 'The crowds came back.', { valour: 3 }, 'The critics called it vulgar. The crowds stayed away anyway.', {}),
  safe('Play it as written', 'Half a house.', {}),
]);
c('td_voyage', 'storm', 'The Storm', 'A gale off the Lizard, and the ship is taking water.', [
  ch('Go aloft and take in the topsail', 'fitness', 60, 'The ship rode it out.', { valour: 3 }, 'You fell to the deck.', { hp: -12, slain: 0.03 }),
  safe('Man the pumps', 'Pumping for two days and nights.', { hp: -3 }),
]);
c('td_voyage', 'scurvy', 'The Scurvy', 'Gums bleeding, old wounds opening: the scurvy.', [
  ch('Trade for oranges at the first island', 'smarts', 55, 'The men recovered within a week.', { valour: 2 }, 'No fruit to be had.', { hp: -10, slain: 0.02 }),
  safe('Endure', 'A dozen men went over the side.', { hp: -6 }),
]);
c('td_voyage', 'galleon', 'The Spanish Galleon', 'A Spanish treasure ship, low in the water, alone.', [
  ch('Board her', 'confidence', 60, 'Silver bars, chests of coin and a captain who surrendered his sword.', { valour: 4, cash: 10 }, 'She had more guns than she showed.', { hp: -14, slain: 0.04 }),
  safe('Shadow her and wait for darkness', 'She slipped away in the night.', {}),
]);
c('td_voyage', 'mutiny', 'The Murmuring', 'The men are muttering that the captain will kill them all with his voyage.', [
  ch('Stand with the captain', 'confidence', 55, 'The ringleaders backed down.', { valour: 3 }, 'They put you in irons for a week.', { hp: -3 }),
  safe('Keep your head down', 'It blew over.', {}),
]);
c('td_voyage', 'spice', 'The Spice Islands', 'Ternate: cloves, nutmeg and a Sultan who wants guns.', [
  ch('Strike a bargain with the Sultan', 'smarts', 60, 'Six tons of cloves, for some cloth and a few muskets.', { valour: 4, cash: 6 }, 'The Portuguese got there first.', {}),
  safe('Buy what you can in the market', 'A few sacks.', { valour: 1 }),
]);
c('td_voyage', 'pirates', 'The Pirates', 'Barbary corsairs out of Sallee, off the coast of Portugal.', [
  ch('Fight them off', 'confidence', 60, 'They sheered off after the second broadside.', { valour: 3 }, 'Boarded and plundered.', { cash: -4, hp: -8 }),
  safe('Run for it', 'Your ship was faster.', {}),
]);
c('td_march', 'mud', 'The Mud', 'Rain, mud, and a baggage train stuck to the axles.', [
  ch('Keep your men moving', 'discipline', 50, 'You arrived in order.', { valour: 1 }, 'Stragglers everywhere.', {}),
  safe('Endure', 'You arrived.', { hp: -3 }),
]);
c('td_march', 'quarter', 'Free Quarter', 'Billeted on a farmhouse whose owner does not want you.', [
  ch('Pay for what you eat', 'discipline', 50, 'The farmer was grateful, and fed you well.', { karma: 2, cash: -1 }, 'Your men did not.', { karma: -1 }),
  safe('Take what is offered', 'Thin pottage.', {}),
]);
c('td_march', 'flux', 'The Bloody Flux', 'Dysentery in the camp.', [
  ch('Boil the water', 'smarts', 55, 'You stayed well.', { valour: 1 }, 'You did not.', { hp: -12, slain: 0.02 }),
  safe('Endure', 'A week of misery.', { hp: -5 }),
]);
c('td_battle', 'pike', 'Push of Pike', 'The pike blocks meet, eighteen feet of ash, and the front ranks heave.', [
  ch('Hold the front rank', 'fitness', 60, 'Their block broke first.', { valour: 3 }, 'A pike-head in the thigh.', { hp: -16, slain: 0.05 }),
  safe('Push from the third rank', 'Your block held.', { valour: 1, hp: -3 }),
]);
c('td_battle', 'horse', 'The Horse', 'Cavalry, coming at the gallop with pistols.', [
  ch('Stand firm and give fire', 'discipline', 60, 'The horses swerved away.', { valour: 3 }, 'Ridden down.', { hp: -16, slain: 0.05 }),
  safe('Close up behind the pikes', 'The charge broke on the hedge of pikes.', { valour: 1 }),
]);
c('td_battle', 'broadside', 'The Broadside', 'Yardarm to yardarm, and the enemy’s guns run out.', [
  ch('Serve your gun as fast as you can', 'discipline', 55, 'Three broadsides to their two.', { valour: 3 }, 'A ball came through the port.', { hp: -14, slain: 0.04 }),
  safe('Carry powder from the magazine', 'Barefoot, running, all afternoon.', { valour: 1 }),
]);
const tdnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('td_named', id, title, text, choices);
tdnamed('boulogne', 'Boulogne', 'The King’s great siege of Boulogne, with mines under the walls.', [
  ch('Go in when the mine is fired', 'confidence', 55, 'The breach was carried. Boulogne is the King’s.', { valour: 3 }, 'The defenders were waiting.', { hp: -14, slain: 0.04 }),
  safe('Dig in the trenches', 'Weeks of digging.', { hp: -4 }),
]);
tdnamed('pinkie', 'Pinkie Cleugh', 'The Scots pikemen in great blocks by the Esk, and the English fleet firing into their flank.', [
  ch('Charge with the horse', 'confidence', 55, 'The Scots broke and ran for Edinburgh.', { valour: 3 }, 'The pikes held the first charge.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
tdnamed('calais', 'Calais', 'January: the Duke of Guise has crossed the frozen marshes to Calais.', [
  ch('Hold the Rysbank fort', 'discipline', 60, 'You held for a day. Calais fell anyway.', { valour: 3 }, 'The fort was stormed.', { hp: -16, slain: 0.05 }),
  safe('Take ship for Dover', 'England’s last town in France is gone.', { hp: -4 }),
]);
tdnamed('armada', 'The Armada', 'Off Gravelines: the Armada broken out of its crescent by fireships in the night, and the English guns closing in.', [
  ch('Close to pistol shot and pound them', 'confidence', 60, 'The galleons were driven north, to wreck on Scotland and Ireland.', { valour: 4 }, 'A Spanish ball across the deck.', { hp: -14, slain: 0.04 }),
  safe('Keep the range and fire', 'The wind did the rest.', { valour: 2 }),
]);
tdnamed('cadiz', 'Cadiz', 'Essex and Raleigh’s fleet in the bay of Cadiz, and the Spanish galleons burning.', [
  ch('Storm the town with Essex', 'confidence', 60, 'Cadiz is taken, and sacked.', { valour: 4, plunder: 1 }, 'Hit at the walls.', { hp: -14, slain: 0.04 }),
  safe('Guard the boats', 'The plunder came back past you.', { valour: 1 }),
]);
tdnamed('kinsale', 'Kinsale', 'A Spanish army landed at Kinsale, and O’Neill’s Irish coming to relieve it in the winter dark.', [
  ch('Ride against O’Neill’s army', 'confidence', 60, 'The Irish broke. The Spanish have surrendered.', { valour: 4 }, 'Cut down in the bog.', { hp: -16, slain: 0.05 }),
  safe('Hold the siege lines', 'Rain, fever, and a winter of it.', { hp: -8 }),
]);
tdnamed('rhe', 'The Île de Ré', 'Buckingham’s army, retreating across a causeway to the boats, with the French on top of it.', [
  ch('Hold the causeway', 'discipline', 65, 'You held long enough for some of them to get away.', { valour: 4 }, 'Cut down on the causeway.', { hp: -20, slain: 0.1 }),
  safe('Run for the boats', 'You got off. Thousands did not.', { hp: -6 }),
]);
tdnamed('edgehill', 'Edgehill', 'The first great battle: Prince Rupert’s horse, the King’s infantry, and Parliament’s raw recruits under the escarpment.', [
  ch('Hold your ground', 'discipline', 60, 'Nightfall, and nobody had won. Your regiment had held.', { valour: 3 }, 'Rupert’s horse broke through.', { hp: -16, slain: 0.05 }),
  safe('Follow your colours', 'A long, cold night on the field.', { hp: -4 }),
]);
tdnamed('marston', 'Marston Moor', 'Evening, a thunderstorm, and forty thousand men on the moor.', [
  ch('Charge with Cromwell’s Ironsides', 'confidence', 60, 'The North is lost to the King.', { valour: 4 }, 'Hit in the charge.', { hp: -16, slain: 0.05 }),
  safe('Hold the centre', 'The centre held.', { valour: 1 }),
]);
tdnamed('naseby', 'Naseby', 'The New Model Army and the King’s last field army.', [
  ch('Go forward with the infantry', 'confidence', 60, 'The King’s army was destroyed, and his letters captured.', { valour: 4 }, 'Hit in the advance.', { hp: -16, slain: 0.05 }),
  safe('Guard the baggage', 'Rupert’s horse came to the baggage and found you waiting.', { valour: 2 }),
]);
tdnamed('dunbar', 'Dunbar', 'Cromwell’s army trapped against the sea, and the Scots coming down from the hill.', [
  ch('Attack at dawn', 'confidence', 60, '“Let God arise, let his enemies be scattered!” — and they were.', { valour: 4 }, 'Hit in the dawn attack.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The Scots broke.', { valour: 1 }),
]);
tdnamed('lowestoft', 'Lowestoft', 'A hundred ships a side off the Suffolk coast, and the Dutch flagship blown up.', [
  ch('Close and board', 'confidence', 60, 'The Dutch fleet fled for home.', { valour: 4 }, 'A splinter through your arm.', { hp: -12, slain: 0.04 }),
  safe('Serve the guns', 'The noise lasted all day.', { valour: 2 }),
]);
tdnamed('medway', 'The Medway', 'The Dutch have broken the chain across the Medway, and fireships are coming up the river.', [
  ch('Row out and tow the fireships away', 'fitness', 60, 'You saved one ship. The Royal Charles was lost.', { valour: 4 }, 'The fireship caught.', { hp: -14, slain: 0.05 }),
  safe('Man the shore batteries', 'The fleet burned.', { hp: -4 }),
]);
tdnamed('boyne', 'The Boyne', 'King William’s army wading the Boyne under fire.', [
  ch('Cross with the Dutch Guards', 'fitness', 55, 'Across, and James’s army in retreat.', { valour: 3 }, 'Hit in the river.', { hp: -14, slain: 0.04 }),
  safe('Follow across', 'The day was won.', { valour: 1 }),
]);
tdnamed('blenheim', 'Blenheim', 'Marlborough’s army against the French and Bavarians on the Danube.', [
  ch('Storm the village of Blenheim', 'confidence', 60, 'Eleven thousand French surrendered in the village.', { valour: 4 }, 'Hit at the barricades.', { hp: -16, slain: 0.05 }),
  safe('Hold the line in the centre', 'The French centre broke.', { valour: 1 }),
]);
tdnamed('alt', 'Battle', 'A battle somewhere in the King’s wars.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('td_after', 'letter', 'The Letter Home', 'A letter home, written for you by a sergeant who can write.', [
  safe('Tell them everything', 'Your mother had the parson read it twice.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('td_after', 'surgeon', 'The Surgeon', 'A barber-surgeon, a saw, and hot pitch.', [
  safe('Rest', 'Two weeks in a barn.', { hp: 6 }),
]);
c('td_after', 'home', 'Home', 'The road home, and the spire of St Paul’s over the river.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ New Kingdom Egypt, 1350 BC– (0.48.0)
c('eg_tomb', 'corridor', 'The Corridor', 'Cutting the corridor deeper into the hill with copper chisels and stone pounders, by the light of lamps with salt in the oil so they do not smoke.', [
  ch('Keep the line true', 'discipline', 55, 'The scribe of the tomb measured it and wrote “straight” on his ostracon.', { valour: 3 }, 'The corridor wandered a cubit to the left.', {}),
  safe('Clear the chips', 'Baskets of limestone chips up the slope all day.', { valour: 1 }),
]);
c('eg_tomb', 'crack', 'The Bad Rock', 'The chisel has hit a seam of shale. The ceiling is cracking.', [
  ch('Shore it and cut round it', 'smarts', 60, 'The draughtsman changed the plan, and the tomb turned a corner.', { valour: 3 }, 'A slab came down beside you.', { hp: -10, slain: 0.02 }),
  safe('Tell the foreman and wait', 'Two days lost.', {}),
]);
c('eg_tomb', 'plaster', 'The Plaster', 'The walls must be plastered before the draughtsmen can outline the Book of Gates.', [
  ch('Plaster it smooth as linen', 'discipline', 55, 'The draughtsman ran his hand along it and said nothing — the highest praise.', { valour: 3 }, 'It cracked as it dried.', {}),
  safe('Do it well enough', 'Well enough.', { valour: 1 }),
]);
c('eg_tomb', 'scorpion', 'The Scorpion', 'A scorpion in the basket of chips.', [
  ch('Kill it with the pounder', 'fitness', 55, 'Squashed.', { valour: 1 }, 'It stung you on the hand.', { hp: -8 }),
  safe('Leave the basket', 'Somebody else will find it.', {}),
]);
c('eg_tomb', 'vizier', 'The Vizier’s Inspection', 'The vizier himself has come up to the Valley to see how the king’s tomb is going.', [
  ch('Show him the finished chamber', 'confidence', 55, 'He praised the gang, and promised extra rations.', { valour: 4, cash: 2 }, 'He found a fault, and the foreman took it out on you.', {}),
  safe('Keep your head down and work', 'He walked past.', {}),
]);
c('eg_tomb', 'absent', 'The Absence Register', 'The scribe of the tomb keeps a register of who is absent and why: “brewing beer”, “stung by a scorpion”, “his wife was bleeding”, “embalming his brother”.', [
  ch('Ask for a day off to brew beer', 'confidence', 50, 'He wrote it down: “brewing beer”. A day in the shade.', { hap: 4 }, 'He wrote “lazy” instead.', {}),
  safe('Turn up', 'Another day in the hill.', { valour: 1 }),
]);
c('eg_barge', 'sandbank', 'The Sandbank', 'The river is falling, and there is a sandbank where there was water last month.', [
  ch('Read the water and steer round it', 'smarts', 55, 'Through the channel by a hand’s breadth.', { valour: 3 }, 'Aground, for two days, with the cargo going off.', { cash: -1 }),
  safe('Unload and drag her over', 'Hard work, but you got through.', { hp: -3 }),
]);
c('eg_barge', 'wind', 'The North Wind', 'Going south, the wind is behind you; going north, you row against it. Today it is a gale.', [
  ch('Put up the sail and run with it', 'confidence', 55, 'Three days’ journey in one.', { valour: 3 }, 'The mast cracked.', { cash: -1, hp: -4 }),
  safe('Tie up and wait', 'A day lost.', {}),
]);
c('eg_barge', 'toll', 'The Toll Station', 'Officials of the fortress at the river bend want a share of the cargo for the king.', [
  ch('Show them the temple’s decree of exemption', 'smarts', 55, 'They read it, grumbled, and waved you through.', { valour: 3 }, 'They took a jar of oil anyway.', { cash: -1 }),
  safe('Pay up', 'A jar of oil and a sack of grain.', { cash: -1 }),
]);
c('eg_barge', 'hippo', 'The Hippopotamus', 'A hippopotamus surfaces beside the boat, and opens its mouth.', [
  ch('Beat the water with the poles', 'confidence', 55, 'It sank away.', { valour: 2 }, 'It overturned the stern.', { hp: -10, slain: 0.02 }),
  safe('Row hard for the bank', 'You got away.', {}),
]);
c('eg_barge', 'bargain', 'The Bargain', 'At the market by the quay: your cargo of grain for oil, linen and copper — all valued in deben.', [
  ch('Haggle', 'smarts', 55, 'A deben of copper more than you hoped.', { valour: 3, cash: 1 }, 'The buyer was sharper than you.', {}),
  safe('Take the first fair offer', 'Fair enough.', { valour: 1 }),
]);
c('eg_barge', 'myrrh', 'The Myrrh Terraces', 'Punt: houses on stilts, and the chief and his wife coming down to the shore to see the ships.', [
  ch('Trade for living myrrh trees, roots and all', 'smarts', 60, 'Thirty-one trees in baskets, to plant before the temple of Amun.', { valour: 4, cash: 2 }, 'They died on the voyage.', {}),
  safe('Buy resin and ebony', 'A good cargo.', { valour: 1 }),
]);
c('eg_march', 'desert', 'The Desert Road', 'The Ways of Horus across Sinai: wells a day apart, and the sun.', [
  ch('Keep your men to the water ration', 'discipline', 50, 'Everyone reached Gaza.', { valour: 1 }, 'Men fell out on the road.', {}),
  safe('Endure', 'You arrived.', { hp: -3 }),
]);
c('eg_march', 'bread', 'The Bread', 'The baggage train is behind, and there is no bread.', [
  ch('Forage in the villages', 'confidence', 50, 'Grain, onions and a goat.', { valour: 1, plunder: 0.5 }, 'The villagers had hidden everything.', {}),
  safe('Go hungry', 'One hungry night.', { hp: -2 }),
]);
c('eg_march', 'fever', 'The Fever', 'Fever in the camp, from the marsh water.', [
  ch('Drink only from the wells', 'smarts', 55, 'You stayed well.', { valour: 1 }, 'You did not.', { hp: -12, slain: 0.02 }),
  safe('Endure', 'A week of shivering.', { hp: -5 }),
]);
c('eg_battle', 'chariots', 'The Chariots', 'The enemy’s chariots, coming at the gallop.', [
  ch('Stand with your shield and spear', 'discipline', 60, 'The horses swerved away from the spears.', { valour: 3 }, 'Ridden down.', { hp: -16, slain: 0.05 }),
  safe('Run for the infantry square', 'You made it.', { valour: 1 }),
]);
c('eg_battle', 'arrows', 'The Arrows', 'The archers loose in volleys: composite bows, and the sky goes dark.', [
  ch('Shoot back from the chariot', 'fitness', 55, 'Their line broke.', { valour: 3 }, 'An arrow in the shoulder.', { hp: -14, slain: 0.04 }),
  safe('Shelter behind your shield', 'You lived.', { valour: 1 }),
]);
c('eg_battle', 'hands', 'The Count of Hands', 'After the battle, the scribes count the enemy dead by their cut-off right hands.', [
  ch('Bring your hands to the scribe', 'confidence', 50, 'Your name was written in the list, with your count.', { valour: 3, plunder: 1 }, 'Someone claimed yours.', {}),
  safe('Leave it', 'You were too tired.', {}),
]);
const egnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('eg_named', id, title, text, choices);
egnamed('ikayta', 'Ikayta', 'A rebellion of desert people in the gold lands of Nubia, east of the river.', [
  ch('Chase them into the hills', 'fitness', 55, 'Rounded up, and marched to Egypt as captives.', { valour: 3, plunder: 1 }, 'An ambush in a wadi.', { hp: -12, slain: 0.03 }),
  safe('Guard the wells', 'They came to the wells in the end.', { valour: 1 }),
]);
egnamed('amurru', 'The Lands of Amurru', 'Horemheb’s army in Syria, testing the Hittites at Kadesh.', [
  ch('Assault the walls', 'confidence', 60, 'You got in, and got out again with plunder.', { valour: 3, plunder: 1 }, 'Hit on the wall.', { hp: -14, slain: 0.04 }),
  safe('Hold the camp', 'The army went home without the town.', {}),
]);
egnamed('betshean', 'Beth-Shean', 'Seti’s army, divided into three, against the rebel princes of Canaan.', [
  ch('Storm the town with the division of Amun', 'confidence', 55, 'Beth-Shean is taken in a single day.', { valour: 3, plunder: 1 }, 'Hit at the gate.', { hp: -14, slain: 0.04 }),
  safe('Hold the road', 'The rebels never reached it.', { valour: 1 }),
]);
egnamed('setikadesh', 'Kadesh, under Seti', 'Seti has marched to Kadesh on the Orontes, and taken it.', [
  ch('Climb the walls', 'fitness', 60, 'Kadesh is Egypt’s — for now.', { valour: 4, plunder: 1 }, 'Thrown from the ladder.', { hp: -14, slain: 0.04 }),
  safe('Guard the prisoners', 'A long march home with them.', { valour: 1 }),
]);
egnamed('kadesh', 'Kadesh', 'Two Bedouin told the king the Hittites were far away. They were behind the city: two thousand five hundred chariots, falling on the division of Ra as it marched.', [
  ch('Rally round the king', 'confidence', 65, 'The king charged, the Ne’arin came up from the coast, and the Hittites were driven into the river.', { valour: 4 }, 'The chariots went straight through.', { hp: -20, slain: 0.08 }),
  safe('Run for the camp of Amun', 'You got to the camp. Half the division did not.', { hp: -6 }),
]);
egnamed('dapur', 'Dapur', 'A Hittite fortress in the land of Amurru, and the king’s sons at the ladders.', [
  ch('Up the ladders with the princes', 'fitness', 60, 'Dapur is taken.', { valour: 4, plunder: 1 }, 'Speared at the top.', { hp: -16, slain: 0.05 }),
  safe('Hold the shields over the sappers', 'The wall came down.', { valour: 1 }),
]);
egnamed('irem', 'Irem', 'A rising in Irem, south of the fourth cataract.', [
  ch('March through the night and surprise them', 'discipline', 55, 'Seven thousand captives and their cattle.', { valour: 3, plunder: 1 }, 'They were waiting.', { hp: -12, slain: 0.03 }),
  safe('Follow the column', 'Hot, long, and over.', {}),
]);
egnamed('perire', 'Perire', 'The Libyans of Meryey, with their wives and children and herds, and the northerners from the sea with them, have invaded the Western Delta.', [
  ch('Stand with the archers', 'discipline', 60, 'Six hours of shooting, and Meryey fled barefoot, leaving his bow.', { valour: 4, plunder: 1 }, 'Hit in the press.', { hp: -14, slain: 0.04 }),
  safe('Guard the baggage', 'The plunder came past you: swords, cattle, silver.', { valour: 1 }),
]);
egnamed('libya1', 'The Libyan War', 'The Libyans again, in the Western Delta, to settle by force.', [
  ch('Charge with the chariots', 'confidence', 55, 'They broke.', { valour: 3, plunder: 1 }, 'Your horse went down.', { hp: -14, slain: 0.04 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
egnamed('djahy', 'Djahy', 'The land army of the sea peoples, coming down the coast of Canaan in ox-carts, with their families.', [
  ch('Hold the frontier', 'discipline', 60, 'The carts and the warriors in horned helmets broke on the Egyptian line.', { valour: 4 }, 'A long sword through your shield.', { hp: -16, slain: 0.05 }),
  safe('Shoot from the flanks', 'They never reached you.', { valour: 1 }),
]);
egnamed('delta', 'The Mouths of the Nile', 'The ships of the sea peoples in the river mouths, and the Egyptian fleet closing in with archers lining the banks.', [
  ch('Throw grappling hooks and capsize them', 'fitness', 60, 'Their ships overturned, and they were dragged ashore and counted.', { valour: 4 }, 'Over the side, in armour.', { hp: -16, slain: 0.06 }),
  safe('Row and keep the line', 'The archers did the rest.', { valour: 1 }),
]);
egnamed('meshwesh', 'The Meshwesh', 'The Meshwesh Libyans, a whole people on the move, against Egypt’s western forts.', [
  ch('Pursue them into the desert', 'fitness', 55, 'Two thousand captured, and their cattle.', { valour: 3, plunder: 1 }, 'The desert took your water.', { hp: -12, slain: 0.03 }),
  safe('Hold the fort', 'They went round.', {}),
]);
egnamed('panehsy', 'The Streets of Thebes', 'Nubian troops under Panehsy against the High Priest’s men, in the streets around Karnak.', [
  ch('Hold the temple gate', 'confidence', 60, 'Panehsy was driven south, out of Thebes.', { valour: 4 }, 'Hit at the gate.', { hp: -16, slain: 0.05 }),
  safe('Protect your street', 'Your street was spared.', { valour: 1 }),
]);
egnamed('alt', 'Battle', 'A battle somewhere in the king’s wars.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('eg_after', 'letter', 'The Letter Home', 'A letter home, written by an army scribe on a scrap of papyrus.', [
  safe('Tell them everything', 'Your mother had the village scribe read it twice.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('eg_after', 'physician', 'The Army Physician', 'Raw meat on the wound the first day, then honey and grease.', [
  safe('Rest', 'Two weeks in a tent.', { hp: 6 }),
]);
c('eg_after', 'home', 'Home', 'The boat upriver, and the pylons of Karnak on the horizon.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Colonial Boston, 1760– (0.49.0)
c('bs_whaler', 'blows', 'There She Blows', 'From the masthead: a spout, low and bushy, leaning forward — a sperm whale.', [
  ch('Pull for her first', 'fitness', 55, 'Your boat was on her before the others, and the harpooner struck.', { valour: 3 }, 'Another boat got there first.', {}),
  safe('Pull with the others', 'You were in at the kill.', { valour: 1 }),
]);
c('bs_whaler', 'sleighride', 'The Nantucket Sleighride', 'The harpoon is fast, and the whale has run, towing the boat through the waves faster than a horse.', [
  ch('Hold on and let her run', 'confidence', 55, 'She tired at last, and the mate lanced her.', { valour: 3 }, 'The line fouled and the boat went over.', { hp: -10, slain: 0.03 }),
  safe('Cut the line', 'You lost her, and your harpoon.', {}),
]);
c('bs_whaler', 'stove', 'The Stove Boat', 'The whale has turned, and is coming at the boat with its jaw open.', [
  ch('Back water, hard', 'fitness', 60, 'The jaw closed on empty sea.', { valour: 3 }, 'The boat was smashed to kindling.', { hp: -14, slain: 0.05 }),
  safe('Jump', 'Into the sea, and hauled out by the next boat.', { hp: -4 }),
]);
c('bs_whaler', 'cuttingin', 'Cutting In', 'The whale alongside, and the blubber coming off in great strips, hoisted by the windlass.', [
  ch('Work on the cutting stage', 'discipline', 55, 'Fast, clean work, and the sharks kept their distance.', { valour: 2 }, 'You slipped on the blubber and went in among the sharks.', { hp: -10 }),
  safe('Work the windlass', 'Hours of heaving.', { valour: 1 }),
]);
c('bs_whaler', 'tryworks', 'The Try-Works', 'The try-pots boiling all night, the smoke black and greasy, and the oil running into the casks.', [
  ch('Tend the fires right through', 'discipline', 55, 'A hundred barrels, and not one scorched.', { valour: 2 }, 'You were burned by spitting oil.', { hp: -6 }),
  safe('Take your watch', 'Sleep, greasy, and back to it.', { valour: 1 }),
]);
c('bs_whaler', 'gam', 'The Gam', 'Another whaler, homeward bound, heaves to for a gam: news, letters, and a swap of books.', [
  ch('Trade for news of the whaling grounds', 'smarts', 50, 'They told you where the whales were thick. They were right.', { valour: 3 }, 'They lied, to keep the grounds to themselves.', {}),
  safe('Write a letter home for them to carry', 'Your letter will be home in six months.', { hap: 4 }),
]);
c('bs_loom', 'bell', 'The Bell', 'The bell at a quarter to five. Ten minutes to dress, and the gates shut at five sharp.', [
  ch('Run for it', 'fitness', 50, 'In through the gate as it swung.', { valour: 2 }, 'Locked out, and docked a quarter-day.', { cash: -1 }),
  safe('Get up earlier', 'Tired, but on time.', { valour: 1 }),
]);
c('bs_loom', 'speedup', 'The Speed-Up', 'The overseer has speeded up the machinery, and given you a fourth loom.', [
  ch('Keep all four running', 'discipline', 60, 'Not one broken thread all day.', { valour: 3 }, 'A shuttle flew out and struck your temple.', { hp: -8 }),
  safe('Do what you can', 'Two looms stood idle half the day.', {}),
]);
c('bs_loom', 'overseer', 'The Overseer', 'The overseer is watching you. He likes girls who are quick — and not too quick to complain.', [
  ch('Be quick and say nothing', 'discipline', 55, 'A premium for good cloth.', { valour: 3, cash: 1 }, 'He found a fault anyway.', {}),
  safe('Keep your head down', 'Another day.', { valour: 1 }),
]);
c('bs_loom', 'boardinghouse', 'The Boarding House', 'Six girls to a bedroom, two to a bed, a curfew at ten, and church compulsory on Sunday.', [
  ch('Start a reading circle', 'smarts', 50, 'Shakespeare and Byron by candlelight, after the bell.', { valour: 2, hap: 4 }, 'The keeper reported you for the candles.', {}),
  safe('Sleep', 'Sleep is what you need.', { hp: 2 }),
]);
c('bs_loom', 'kiss', 'The Shuttle Kiss', 'To thread the shuttle you suck the thread through the eye — and a mouthful of cotton dust and dye with it.', [
  ch('Rig a hook to thread it instead', 'smarts', 55, 'The other girls copied it.', { valour: 3 }, 'The overseer said it was too slow.', {}),
  safe('Do it the usual way', 'The cough is getting worse.', { hp: -3 }),
]);
c('bs_loom', 'letter', 'The Letter Home', 'Your wages are going home: to pay off the farm’s mortgage, or send a brother to college.', [
  safe('Send it all home', 'Your mother wrote back in tears.', { karma: 2 }),
  safe('Keep some for a new bonnet', 'A bonnet from Boston, and the other girls’ envy.', { hap: 4 }),
]);
c('bs_march', 'snow', 'The Snow', 'Winter quarters: no shoes, no blankets, and the snow on the road marked with blood.', [
  ch('Keep your men together', 'discipline', 55, 'Your company came through.', { valour: 2 }, 'Half your men deserted.', {}),
  safe('Endure', 'You came through.', { hp: -5 }),
]);
c('bs_march', 'pay', 'The Pay', 'Pay in Continental paper — “not worth a Continental”.', [
  ch('Spend it at once, before it is worth less', 'smarts', 50, 'Boots and a blanket.', { valour: 1 }, 'The sutler would not take it.', {}),
  safe('Send it home', 'Your family will make what they can of it.', { karma: 1 }),
]);
c('bs_march', 'fever', 'Camp Fever', 'Typhus in the camp.', [
  ch('Keep clean and sleep apart', 'smarts', 55, 'You stayed well.', { valour: 1 }, 'You did not.', { hp: -12, slain: 0.03 }),
  safe('Endure', 'A week of fever.', { hp: -5 }),
]);
c('bs_battle', 'volley', 'The Volley', 'The enemy’s line, fifty yards off, levelling their muskets.', [
  ch('Hold your fire, then give it to them', 'discipline', 60, 'Your volley broke their line.', { valour: 3 }, 'A ball in the shoulder.', { hp: -14, slain: 0.04 }),
  safe('Fire and load, fire and load', 'You came through the smoke.', { valour: 1 }),
]);
c('bs_battle', 'bayonet', 'The Bayonets', 'The redcoats are coming on with the bayonet, and half your men have none.', [
  ch('Stand and club your musket', 'confidence', 60, 'They fell back.', { valour: 3 }, 'A bayonet in the thigh.', { hp: -16, slain: 0.05 }),
  safe('Fall back to the next wall', 'You lived to fight again.', {}),
]);
c('bs_battle', 'broadside', 'The Broadside', 'Yardarm to yardarm, and the enemy’s guns run out.', [
  ch('Serve your gun as fast as you can', 'discipline', 55, 'Three broadsides to their two.', { valour: 3 }, 'A splinter the size of your arm.', { hp: -14, slain: 0.04 }),
  safe('Carry powder from the magazine', 'Barefoot, running, all afternoon.', { valour: 1 }),
]);
const bsnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('bs_named', id, title, text, choices);
bsnamed('bunker', 'Bunker Hill', 'A redoubt dug in one night on Breed’s Hill, and the regulars coming up the slope in lines. “Don’t fire until you see the whites of their eyes.”', [
  ch('Hold your fire until they are close', 'discipline', 60, 'Two assaults broken. On the third your powder was gone, and you fell back over Charlestown Neck — but the King has paid dear for one hill.', { valour: 4 }, 'Shot at the redoubt.', { hp: -18, slain: 0.06 }),
  safe('Fire from the rail fence', 'The fence held, and covered the retreat.', { valour: 2 }),
]);
bsnamed('longisland', 'Long Island', 'Outflanked on Long Island, the army trapped against the East River — and Glover’s Marblehead fishermen rowing it across in the fog, all night.', [
  ch('Row the boats', 'fitness', 55, 'By dawn the whole army was across, and the fog lifted on empty trenches.', { valour: 4 }, 'Your boat was swamped.', { hp: -10, slain: 0.02 }),
  safe('Wait your turn in silence', 'The fog saved you.', { valour: 1 }),
]);
bsnamed('saratoga', 'Saratoga', 'Burgoyne’s army in the woods by the Hudson, trying to break through.', [
  ch('Charge Breymann’s redoubt with Arnold', 'confidence', 60, 'The redoubt fell, and a week later Burgoyne surrendered his whole army.', { valour: 4 }, 'Hit at the redoubt.', { hp: -16, slain: 0.05 }),
  safe('Shoot from the trees', 'The riflemen thinned their ranks.', { valour: 2 }),
]);
bsnamed('rhodeisland', 'Rhode Island', 'The army retreating from Newport, and the Hessians attacking — and the 1st Rhode Island Regiment of Black and Indian soldiers holding the line.', [
  ch('Hold beside the Rhode Island regiment', 'discipline', 60, 'Three Hessian charges, three times thrown back.', { valour: 4 }, 'Hit in the third charge.', { hp: -14, slain: 0.04 }),
  safe('Cover the retreat', 'The army got away to the mainland.', { valour: 1 }),
]);
bsnamed('penobscot', 'Penobscot Bay', 'Forty ships against a half-built British fort — and now a British squadron coming up the bay.', [
  ch('Fight your ship', 'confidence', 60, 'You held them off long enough for the boats to get away.', { valour: 4 }, 'Hit on the quarterdeck.', { hp: -16, slain: 0.05 }),
  safe('Run her up the river and burn her', 'You walked home through the Maine woods.', { hp: -8 }),
]);
bsnamed('yorktown', 'Yorktown', 'The siege lines, the French guns, and a night assault on Redoubt No. 10.', [
  ch('Go in with Hamilton, bayonets only', 'confidence', 60, 'The redoubt fell in ten minutes. Two days later, Cornwallis asked for terms.', { valour: 4 }, 'Hit on the abatis.', { hp: -14, slain: 0.04 }),
  safe('Dig the second parallel', 'All night with a spade.', { valour: 1 }),
]);
bsnamed('springfield', 'The Springfield Arsenal', 'Shays’ Regulators, farmers and old soldiers, marching on the federal arsenal through the snow.', [
  ch('Fire the warning shots over their heads', 'discipline', 55, 'The grapeshot came next. They broke and ran, and the rebellion with them.', { valour: 2 }, 'One of them was a man from your own town.', { karma: -2 }),
  safe('Stand in the ranks', 'It was over in minutes.', {}),
]);
bsnamed('queenston', 'Queenston Heights', 'Across the Niagara into Canada — and the New York militia on the far bank refusing to follow.', [
  ch('Hold the heights', 'confidence', 60, 'You held until your ammunition ran out, and surrendered with your honour.', { valour: 3 }, 'Hit on the heights.', { hp: -16, slain: 0.05 }),
  safe('Get back across the river', 'Some of the boats made it.', { hp: -6 }),
]);
bsnamed('guerriere', 'The Guerriere', 'HMS Guerriere off Nova Scotia, and the Constitution closing.', [
  ch('Hold fire until we are close', 'discipline', 60, 'At half pistol-shot, in half an hour, the Guerriere was a hulk. The British shot bounced off our sides: “Old Ironsides”!', { valour: 4 }, 'A splinter through your arm.', { hp: -12, slain: 0.03 }),
  safe('Work your gun', 'Thunder, smoke, and victory.', { valour: 2 }),
]);
bsnamed('chesapeake', 'The Shannon', 'The Chesapeake out of Boston to meet HMS Shannon, with a raw crew, in sight of the crowds on the headlands.', [
  ch('Repel the boarders', 'confidence', 65, 'You fought on the deck to the last. Captain Lawrence, dying: “Don’t give up the ship!”', { valour: 4 }, 'Cut down on the deck.', { hp: -18, slain: 0.07 }),
  safe('Fight from below', 'In fifteen minutes it was over, and you were a prisoner.', { hp: -4 }),
]);
bsnamed('thames', 'The Thames', 'Harrison’s Kentucky riders against the British and Tecumseh’s warriors in Upper Canada.', [
  ch('Charge with the mounted men', 'confidence', 55, 'The British line broke at the first charge. Tecumseh is dead.', { valour: 3 }, 'Thrown from your horse.', { hp: -12, slain: 0.03 }),
  safe('Hold the line', 'The day was won.', { valour: 1 }),
]);
bsnamed('lundy', 'Lundy’s Lane', 'Near Niagara Falls, fighting in the dark until midnight, and the guns taken and retaken.', [
  ch('Take the British guns on the hill', 'confidence', 65, 'You took them. In the dark, nobody could say who had won.', { valour: 4 }, 'Hit in the dark.', { hp: -18, slain: 0.06 }),
  safe('Hold the line', 'A long, terrible night.', { hp: -6 }),
]);
bsnamed('cyane', 'The Cyane and the Levant', 'Off Madeira, at dusk, two British ships against the Constitution — and the peace already signed, though nobody here knows it.', [
  ch('Rake them both by moonlight', 'smarts', 60, 'Both struck their colours. Old Ironsides again.', { valour: 4 }, 'Hit at your gun.', { hp: -12, slain: 0.03 }),
  safe('Work your gun', 'Both ships taken.', { valour: 2 }),
]);
bsnamed('alt', 'Battle', 'A battle somewhere in the country’s wars.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('bs_after', 'letter', 'The Letter Home', 'A letter home, in your own hand or a friend’s.', [
  safe('Tell them everything', 'Your mother read it aloud at meeting.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('bs_after', 'surgeon', 'The Surgeon', 'A surgeon with his sleeves rolled up, a saw, and a bullet to bite.', [
  safe('Rest', 'Two weeks in a barn.', { hp: 6 }),
]);
c('bs_after', 'home', 'Home', 'The road home, and the steeples of Boston across the Back Bay.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Revolutionary Paris, 1780– (0.50.0)
c('pa_barricade', 'paving', 'The Paving Stones', 'Prising up the cobbles with crowbars, passing them hand to hand, and piling them across the street with an overturned cart.', [
  ch('Build it high and solid', 'fitness', 55, 'Head-high, two carts thick, and a gap at the side for retreat.', { valour: 3 }, 'A cobble on your foot.', { hp: -5 }),
  safe('Carry stones', 'Hours of it.', { valour: 1 }),
]);
c('pa_barricade', 'guard', 'The National Guard', 'A company of the National Guard at the end of the street, muskets loaded — men from your own quarter.', [
  ch('Call to them to come over to the people', 'confidence', 60, 'They lowered their muskets, and came over with their cartridges.', { valour: 4 }, 'Their officer gave the order to fire.', { hp: -14, slain: 0.04 }),
  safe('Keep your head down behind the stones', 'They fired over your heads.', {}),
]);
c('pa_barricade', 'cannon', 'The Cannon', 'The troops have brought up a cannon to the end of the street.', [
  ch('Rush it before they can load', 'confidence', 65, 'The gunners ran. You have a cannon now.', { valour: 4 }, 'Grapeshot.', { hp: -20, slain: 0.08 }),
  safe('Fall back to the next barricade', 'The barricade went up in splinters behind you.', { hp: -4 }),
]);
c('pa_barricade', 'windows', 'The Windows', 'Women at the upper windows, with paving stones, furniture and boiling water, waiting for the troops.', [
  ch('Organise them, floor by floor', 'smarts', 55, 'The troops came down the street, and did not come back up it.', { valour: 3 }, 'A chair fell on the wrong side.', {}),
  safe('Let them do as they like', 'They did.', { valour: 1 }),
]);
c('pa_barricade', 'flag', 'The Flag', 'Someone must climb to the top of the barricade with the flag.', [
  ch('Climb up with it', 'confidence', 60, 'The whole street cheered. Somebody will paint this.', { valour: 4 }, 'A sharpshooter.', { hp: -16, slain: 0.06 }),
  safe('Hold the ladder', 'Someone braver went up.', {}),
]);
c('pa_barricade', 'night', 'The Night', 'Night on the barricade: fires in braziers, wine passed round, songs, and the sound of troops moving in the next street.', [
  ch('Keep watch until dawn', 'discipline', 55, 'You saw them coming, and raised the alarm in time.', { valour: 3 }, 'You fell asleep.', {}),
  safe('Sleep in a doorway', 'Two hours, and a cold dawn.', { hp: 2 }),
]);
c('pa_cuisine', 'menu', 'The Menu', 'A printed menu: a hundred dishes, every price marked, and a diner who wants what is not on it.', [
  ch('Make it anyway', 'smarts', 55, 'He sent his compliments, and came back the next night with friends.', { valour: 3 }, 'It was not what he meant.', {}),
  safe('Recommend the turbot', 'He had the turbot.', { valour: 1 }),
]);
c('pa_cuisine', 'sauce', 'The Sauce', 'The espagnole has been reducing since dawn. One minute too long and it is glue.', [
  ch('Judge it by eye', 'discipline', 60, 'Glossy, deep, perfect.', { valour: 3 }, 'Glue.', {}),
  safe('Start a quicker sauce', 'Adequate.', { valour: 1 }),
]);
c('pa_cuisine', 'critic', 'The Gourmand', 'A fat man with a napkin tucked into his collar, eating alone, writing notes between courses.', [
  ch('Send out your best, course by course', 'confidence', 60, 'He ate everything, and asked to see you.', { valour: 4 }, 'He sent back the soup.', {}),
  safe('Treat him like anyone else', 'He paid and left.', {}),
]);
c('pa_cuisine', 'fire', 'The Fire', 'A pan of goose fat has caught on the range.', [
  ch('Smother it with a lid', 'discipline', 55, 'Out, in a second.', { valour: 2 }, 'You burned your arm.', { hp: -8 }),
  safe('Shout for sand', 'The kitchen boy had it ready.', {}),
]);
c('pa_cuisine', 'market', 'Les Halles at Dawn', 'The market at four in the morning: the best fish go to whoever gets there first.', [
  ch('Beat the other cooks to the turbot', 'fitness', 50, 'The finest turbot in Paris.', { valour: 3 }, 'Beaten by the cook from the Rocher de Cancale.', {}),
  safe('Buy what is left', 'Mackerel. Mackerel can be good.', { valour: 1 }),
]);
c('pa_cuisine', 'rush', 'The Rush', 'Eight o’clock, every table full, and the waiters shouting orders.', [
  ch('Run the stove like a general', 'discipline', 60, 'Not a plate late all night.', { valour: 3, cash: 1 }, 'Chaos. Two tables walked out.', {}),
  safe('Do one table at a time', 'Slow, but nothing burned.', { valour: 1 }),
]);
c('pa_march', 'boots', 'The Boots', 'Thirty miles a day, and boots made by a contractor who should be shot.', [
  ch('Steal a pair from the supply wagon', 'confidence', 50, 'Good leather, and they fit.', { valour: 1 }, 'The sergeant caught you.', {}),
  safe('Wrap your feet in rags', 'You kept up. Just.', { hp: -3 }),
]);
c('pa_march', 'forage', 'Living off the Country', 'No supply train: the army eats what it finds.', [
  ch('Forage the farms ahead of the column', 'smarts', 50, 'Chickens, bread and a cask of wine.', { valour: 1, plunder: 0.5 }, 'The peasants had hidden everything — or fought back.', { hp: -4 }),
  safe('Share what the squad has', 'Thin soup.', {}),
]);
c('pa_march', 'typhus', 'The Typhus', 'Lice, and the fever that comes with them.', [
  ch('Boil your shirt', 'smarts', 55, 'You stayed well.', { valour: 1 }, 'You did not.', { hp: -12, slain: 0.03 }),
  safe('Endure', 'A week of fever.', { hp: -5 }),
]);
c('pa_battle', 'square', 'The Square', 'Cavalry — cuirassiers, coming at the trot. “Form square!”', [
  ch('Hold your place in the front rank', 'discipline', 60, 'The horses would not face the bayonets.', { valour: 3 }, 'A sabre cut across your shoulder.', { hp: -14, slain: 0.04 }),
  safe('Load and pass muskets forward', 'The square held.', { valour: 1 }),
]);
c('pa_battle', 'column', 'The Column', 'The attack in column, drums beating the pas de charge, and the enemy line ahead.', [
  ch('March at the head of the column', 'confidence', 60, 'Their line broke before you reached it.', { valour: 3 }, 'A volley at fifty paces.', { hp: -16, slain: 0.05 }),
  safe('Keep in the ranks', 'Forward, and through.', { valour: 1 }),
]);
c('pa_battle', 'guns', 'The Guns', 'The enemy battery on the ridge, and the order to take it.', [
  ch('Charge the guns', 'confidence', 65, 'The battery is yours.', { valour: 4, plunder: 1 }, 'Canister.', { hp: -18, slain: 0.06 }),
  safe('Advance with the skirmishers', 'You picked off the gunners.', { valour: 2 }),
]);
const panamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('pa_named', id, title, text, choices);
panamed('valmy', 'Valmy', 'The Prussians in the fog on the heights of Valmy, the finest army in Europe, against volunteers in clogs.', [
  ch('Shout “Vive la Nation!” with Kellermann, hat on his sword', 'confidence', 55, 'The Prussians halted, and turned back. Goethe was there, and said a new era began.', { valour: 3 }, 'A Prussian round shot.', { hp: -12, slain: 0.03 }),
  safe('Stand in the ranks', 'They never charged.', { valour: 1 }),
]);
panamed('vendee', 'The Vendée', 'The Catholic and Royal Army in the bocage: hedges, sunken lanes, and peasants with scythes.', [
  ch('Clear the hedgerows ahead of the column', 'smarts', 60, 'Through the bocage without an ambush.', { valour: 3 }, 'Ambushed in a sunken lane.', { hp: -16, slain: 0.05 }),
  safe('Stay with the column', 'The infernal columns burned their way through. You will not forget it.', { karma: -2 }),
]);
panamed('fleurus', 'Fleurus', 'Jourdan’s army against the Austrians, and a balloon over the battlefield to watch them.', [
  ch('Hold the line through the fourth attack', 'discipline', 60, 'The Austrians withdrew. Belgium is French.', { valour: 3 }, 'Hit in the fourth attack.', { hp: -14, slain: 0.04 }),
  safe('Keep your place', 'The day was won.', { valour: 1 }),
]);
panamed('arcole', 'Arcole', 'A narrow bridge over the Alpone, swept by Austrian fire, and General Bonaparte with a flag in his hand.', [
  ch('Follow him onto the bridge', 'confidence', 65, 'On the third day the bridge was taken, and the Army of Italy has a legend.', { valour: 4 }, 'Hit on the bridge.', { hp: -18, slain: 0.06 }),
  safe('Cross the marsh below', 'Waist-deep, and round the flank.', { valour: 2 }),
]);
panamed('pyramids', 'The Pyramids', 'The Mamluk cavalry, glittering, coming at the gallop across the sand. “Soldiers, forty centuries look down upon you.”', [
  ch('Hold the divisional square', 'discipline', 60, 'The Mamluks broke on the squares. Cairo is taken.', { valour: 3, plunder: 1 }, 'A scimitar.', { hp: -14, slain: 0.04 }),
  safe('Fire from the square’s corner', 'The square held.', { valour: 1 }),
]);
panamed('marengo', 'Marengo', 'Beaten by three o’clock, and then Desaix arriving with fresh troops at five.', [
  ch('Turn and attack with Desaix', 'confidence', 60, 'A defeat became a victory in an hour. Desaix is dead.', { valour: 4 }, 'Hit in the counter-attack.', { hp: -16, slain: 0.05 }),
  safe('Retreat in good order', 'The day was saved anyway.', { valour: 1 }),
]);
panamed('austerlitz', 'Austerlitz', 'December 2nd, the anniversary of the coronation. The fog lifts off the Pratzen Heights, and the sun comes out.', [
  ch('Storm the Pratzen with Soult', 'confidence', 60, 'The allied centre broke in two. The Emperor says it is enough to say “I was at Austerlitz” to be called a brave man.', { valour: 4, plunder: 1 }, 'Hit on the heights.', { hp: -16, slain: 0.05 }),
  safe('Hold the line at Telnitz', 'You held, all morning.', { valour: 2 }),
]);
panamed('jena', 'Jena', 'The Prussian army, still drilling like Frederick the Great, on the plateau above Jena.', [
  ch('Advance through the fog', 'discipline', 55, 'The Prussian army was destroyed in a day. Berlin in two weeks.', { valour: 3, plunder: 1 }, 'Hit in the fog.', { hp: -12, slain: 0.03 }),
  safe('Keep in step', 'The day was won.', { valour: 1 }),
]);
panamed('eylau', 'Eylau', 'A snowstorm in East Prussia, the Russians in front, and the corps of Augereau lost in the blizzard.', [
  ch('Ride with Murat’s great cavalry charge', 'confidence', 65, 'Eighty squadrons through the Russian centre. The field was ours — and the dead lay in heaps in the snow.', { valour: 4 }, 'Hit in the charge.', { hp: -20, slain: 0.08 }),
  safe('Hold the churchyard', 'All day, in the snow, under fire.', { hp: -8 }),
]);
panamed('spain', 'Spain', 'The Spanish war: guerrillas in the mountains, the siege of Saragossa, and the English under Wellington.', [
  ch('Escort the convoy through the pass', 'discipline', 60, 'Through, with every wagon.', { valour: 3 }, 'Ambushed by guerrillas.', { hp: -16, slain: 0.05 }),
  safe('Garrison the town', 'A year of sentry duty, and nobody to trust.', { hp: -4 }),
]);
panamed('wagram', 'Wagram', 'Across the Danube by night, and the biggest battle the world has seen: three hundred thousand men, and Macdonald’s great column.', [
  ch('March in Macdonald’s column', 'discipline', 65, 'The Austrian centre broke.', { valour: 4 }, 'The column was cut to pieces around you.', { hp: -18, slain: 0.07 }),
  safe('Hold the island', 'You held.', { valour: 1 }),
]);
panamed('borodino', 'Borodino and the Retreat', 'Borodino: the great redoubt, eighty thousand dead in a day. Then Moscow burning, and the long road back in the snow, with the Cossacks behind.', [
  ch('Keep your musket and your discipline to the Berezina', 'discipline', 70, 'Across the Berezina on the engineers’ bridges, before they burned. One of the few.', { valour: 4 }, 'Frostbite, hunger and Cossacks.', { hp: -25, slain: 0.15 }),
  safe('Every man for himself', 'You staggered into Vilnius in a woman’s fur coat, alive.', { hp: -20, slain: 0.05 }),
]);
panamed('leipzig', 'Leipzig', 'The Battle of the Nations: all Europe against the Emperor, and one bridge over the Elster to retreat across.', [
  ch('Hold the rearguard at the bridge', 'confidence', 65, 'You held long enough. Then the bridge was blown — with Poniatowski still on the far side.', { valour: 4 }, 'Trapped when the bridge went up.', { hp: -18, slain: 0.08 }),
  safe('Cross early', 'You got over.', { hp: -4 }),
]);
panamed('waterloo', 'Waterloo', 'The Old Guard, going up the slope at the end of the day, and the British rising from the corn.', [
  ch('Go up with the Guard', 'confidence', 70, '“The Guard dies, it does not surrender.” You did not die. You did not surrender either.', { valour: 4 }, 'A volley at thirty paces.', { hp: -22, slain: 0.1 }),
  safe('Fall back with the army', 'The road to Paris, and the end of everything.', { hp: -6 }),
]);
panamed('algiers', 'Algiers', 'The landing at Sidi Ferruch, and the march on the Dey’s city.', [
  ch('Storm the fort of the Emperor', 'confidence', 55, 'Algiers has surrendered.', { valour: 3, plunder: 1 }, 'Hit at the walls.', { hp: -12, slain: 0.03 }),
  safe('Hold the beachhead', 'Heat, flies and dysentery.', { hp: -5 }),
]);
panamed('sebastopol', 'The Malakoff', 'The Crimea: a year in the trenches before Sebastopol, and then the assault on the Malakoff at noon.', [
  ch('Go in with MacMahon’s Zouaves', 'confidence', 65, '“J’y suis, j’y reste.” The Malakoff is taken, and Sebastopol with it.', { valour: 4 }, 'Hit in the ditch.', { hp: -18, slain: 0.06 }),
  safe('Dig in the trenches', 'Cholera, cold and mud — but alive.', { hp: -8 }),
]);
panamed('solferino', 'Solferino', 'The Austrians on the hills of Lombardy, and a Swiss businessman watching the wounded die in their thousands.', [
  ch('Storm the tower of Solferino', 'confidence', 60, 'The Austrians are falling back to Venice.', { valour: 3 }, 'Hit on the hill.', { hp: -14, slain: 0.04 }),
  safe('Hold the plain', 'A thunderstorm ended it.', { valour: 1 }),
]);
panamed('sedan', 'Sedan', 'The army trapped in a bowl of hills by the Meuse, and the Prussian guns on every side.', [
  ch('Charge with Margueritte’s cavalry', 'confidence', 65, '“Ah, the brave men!” said the King of Prussia, watching. It changed nothing.', { valour: 4 }, 'Cut down in the charge.', { hp: -20, slain: 0.08 }),
  safe('Hold the village of Bazeilles', 'The marines held to the last cartridge. The Emperor surrendered.', { hp: -8 }),
]);
panamed('alt', 'Battle', 'A battle somewhere in France’s wars.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('pa_after', 'letter', 'The Letter Home', 'A letter home, in pencil, on the back of an order.', [
  safe('Tell them everything', 'Your mother had the curé read it twice.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('pa_after', 'larrey', 'The Surgeon', 'Baron Larrey’s flying ambulances: the wounded taken off the field during the battle, and amputations in under a minute.', [
  safe('Rest', 'Two weeks in a convent hospital.', { hp: 6 }),
]);
c('pa_after', 'home', 'Home', 'The road home, and the dome of the Invalides over the rooftops.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ Imperial Rio de Janeiro, 1850– (0.51.0)
c('rj_ganho', 'piano', 'The Piano', 'A piano to carry from the docks to a house in Botafogo, on the heads of six men, singing to keep step.', [
  ch('Lead the song and set the pace', 'fitness', 55, 'Not a scratch on it. The lady of the house gave you a coin each.', { valour: 3 }, 'Someone stumbled on the cobbles.', { hp: -6 }),
  safe('Take your corner and keep step', 'A long morning.', { valour: 1 }),
]);
c('rj_ganho', 'customs', 'The Customs House', 'A ship in from Lisbon, and the porters’ gangs fighting for the cargo at the customs house.', [
  ch('Get your gang there first', 'confidence', 55, 'Your gang carried the whole cargo.', { valour: 3 }, 'The Mina gang got there first.', {}),
  safe('Wait for what is left', 'A few sacks.', { valour: 1 }),
]);
c('rj_ganho', 'police', 'The Police', 'A policeman wants to see your owner’s licence — or your papers of freedom.', [
  ch('Talk your way past him', 'smarts', 55, 'He waved you on.', { valour: 2 }, 'A night in the cells at the Calabouço.', { hp: -4 }),
  safe('Show what you have and wait', 'He kept you an hour.', {}),
]);
c('rj_ganho', 'rain', 'The Rain', 'A tropical downpour: the streets are rivers, and the gentlemen need carrying across them.', [
  ch('Carry them across, one by one', 'fitness', 50, 'A coin for every crossing.', { valour: 3, cash: 1 }, 'You dropped one in the gutter.', {}),
  safe('Shelter in a doorway', 'It stopped in an hour.', {}),
]);
c('rj_ganho', 'customer', 'The Customer Who Will Not Pay', 'A customer has eaten half your tray and says he has no change.', [
  ch('Follow him home and wait at his door', 'confidence', 50, 'He paid, to be rid of you.', { valour: 2 }, 'He called the police.', {}),
  safe('Let it go', 'A bad day.', {}),
]);
c('rj_ganho', 'fountain', 'The Fountain', 'The queue at the Carioca fountain, the water carriers, the washerwomen — and all the news of the city.', [
  ch('Trade news for a better corner', 'smarts', 50, 'A new corner by the theatre, and good custom.', { valour: 3 }, 'The corner was someone else’s.', {}),
  safe('Fill your jars and go', 'Back to work.', { valour: 1 }),
]);
c('rj_roda', 'berimbau', 'The Berimbau', 'The berimbau calls the game: slow, then fast. Your turn to enter the roda.', [
  ch('Play with the ginga, low and tricky', 'fitness', 55, 'A rabo de arraia over his head, and the roda roared.', { valour: 3 }, 'A sweep, and you went down in the dust.', { hp: -3 }),
  safe('Play it safe', 'A fair game.', { valour: 1 }),
]);
c('rj_roda', 'malta', 'The Malta', 'The Nagoas against the Guaiamuns: two gangs of capoeiras, two parishes, and an old grudge.', [
  ch('Stand with your malta', 'confidence', 60, 'The other side ran.', { valour: 3 }, 'A cudgel on the head.', { hp: -10, slain: 0.02 }),
  safe('Slip away down an alley', 'Nobody saw you go.', {}),
]);
c('rj_roda', 'razor', 'The Razor', 'A man in the roda has a razor between his toes.', [
  ch('Keep your distance and wait for him to overreach', 'smarts', 60, 'He overreached. You took the razor.', { valour: 4 }, 'A cut across the arm.', { hp: -8 }),
  safe('Leave the roda', 'Wise.', {}),
]);
c('rj_roda', 'cops', 'The Patrol', 'A police patrol, coming round the corner with sabres.', [
  ch('Scatter over the rooftops', 'fitness', 55, 'Gone, all of you.', { valour: 2 }, 'You were caught.', { hp: -6 }),
  safe('Stop playing and stand still', 'They took names.', {}),
]);
c('rj_roda', 'mestre', 'The Mestre', 'The old mestre is watching, and says nothing.', [
  ch('Show him everything you know', 'discipline', 55, 'He nodded, once.', { valour: 3 }, 'He laughed.', {}),
  safe('Play humbly', 'He nodded at that too.', { valour: 1 }),
]);
c('rj_roda', 'festa', 'The Festa', 'The feast of Our Lady of the Penha: drink, music, and every malta in the city on the hill.', [
  ch('Play in the big roda in front of the church', 'confidence', 60, 'They are still talking about it.', { valour: 4 }, 'Too much cachaça.', { hp: -4 }),
  safe('Watch', 'A fine day.', { hap: 4 }),
]);
c('rj_march', 'mud', 'The Chaco', 'Swamps, heat, and the mud of the Chaco to the knees.', [
  ch('Keep your men moving', 'discipline', 55, 'You reached the river.', { valour: 2 }, 'Half the column lost its boots.', {}),
  safe('Endure', 'You got there.', { hp: -4 }),
]);
c('rj_march', 'cholera', 'The Cholera', 'Cholera in the camp at Tuiuti.', [
  ch('Drink only boiled water', 'smarts', 55, 'You stayed well.', { valour: 1 }, 'You did not.', { hp: -14, slain: 0.04 }),
  safe('Endure', 'A terrible week.', { hp: -6 }),
]);
c('rj_march', 'mate', 'The Mate', 'Gaucho cavalrymen sharing their mate gourd by the fire.', [
  safe('Drink and listen to their stories', 'You learned three songs and a lot of Spanish.', { hap: 3 }),
  safe('Sleep', 'Sleep is precious.', { hp: 3 }),
]);
c('rj_battle', 'charge', 'The Charge', 'The enemy charging out of the forest with machetes and bayonets.', [
  ch('Hold the square', 'discipline', 60, 'They broke on the bayonets.', { valour: 3 }, 'A bayonet in the side.', { hp: -16, slain: 0.05 }),
  safe('Fall back to the guns', 'The artillery stopped them.', { valour: 1 }),
]);
c('rj_battle', 'trench', 'The Trench', 'The enemy trenches, and the order to go over.', [
  ch('Go over with the first wave', 'confidence', 65, 'The trench is taken.', { valour: 4 }, 'Machine-gunned in the open.', { hp: -18, slain: 0.07 }),
  safe('Go with the second wave', 'The first wave did the dying.', { valour: 1 }),
]);
c('rj_battle', 'broadside', 'The Broadside', 'The enemy ship alongside, and the guns run out.', [
  ch('Serve your gun as fast as you can', 'discipline', 55, 'Three broadsides to their two.', { valour: 3 }, 'A splinter through your leg.', { hp: -14, slain: 0.04 }),
  safe('Carry powder', 'Running all day.', { valour: 1 }),
]);
const rjnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('rj_named', id, title, text, choices);
rjnamed('riachuelo', 'Riachuelo', 'The Paraguayan fleet and the shore batteries, and Admiral Barroso’s signal: “Brazil expects every man to do his duty.”', [
  ch('Ram them with the Amazonas', 'confidence', 60, 'The Amazonas rammed and sank them one after another. The Paraguayan navy is finished.', { valour: 4 }, 'Boarders on the deck.', { hp: -16, slain: 0.05 }),
  safe('Serve the guns', 'The day was won.', { valour: 2 }),
]);
rjnamed('uruguaiana', 'Uruguaiana', 'The Paraguayan army besieged in Uruguaiana, and the Emperor himself in the camp.', [
  ch('Man the siege lines', 'discipline', 50, 'They surrendered without a fight, starving.', { valour: 2 }, 'Fever in the trenches.', { hp: -6 }),
  safe('Guard the prisoners', 'Thin, barefoot boys, most of them.', {}),
]);
rjnamed('tuiuti', 'Tuiuti', 'The Paraguayans pouring out of the forest on the allied camp at dawn: the greatest battle South America has seen.', [
  ch('Stand with Osório’s infantry', 'discipline', 65, 'By evening the Paraguayan army was broken. The dead lay in thousands.', { valour: 4 }, 'Hit in the first charge.', { hp: -18, slain: 0.07 }),
  safe('Hold the artillery line', 'Mallet’s guns did the work.', { valour: 2 }),
]);
rjnamed('curupayty', 'Curupayty', 'The assault on the trenches of Curupayty, across open ground, under fifty guns.', [
  ch('Go forward with the flag', 'confidence', 70, 'You reached the abatis, and came back alive. Most did not.', { valour: 4 }, 'Cut down in the open.', { hp: -20, slain: 0.1 }),
  safe('Go to ground in a ditch', 'You lived.', { hp: -6 }),
]);
rjnamed('humaita', 'Humaitá', 'The ironclads running past the fortress of Humaitá at night, under every gun on the river.', [
  ch('Keep the engine room going', 'discipline', 60, 'Past the fortress, and up the river to Asunción.', { valour: 4 }, 'A shell through the deck.', { hp: -16, slain: 0.05 }),
  safe('Lie flat on the deck', 'Through the fire, somehow.', { valour: 1 }),
]);
rjnamed('itororo', 'Itororó', 'A narrow bridge over a stream, held by Paraguayan guns, and Caxias riding forward: “Follow me, those who are Brazilians!”', [
  ch('Follow Caxias across the bridge', 'confidence', 65, 'Over, and the guns taken.', { valour: 4 }, 'Hit on the bridge.', { hp: -18, slain: 0.06 }),
  safe('Cross with the second wave', 'The bridge was yours.', { valour: 1 }),
]);
rjnamed('cerracora', 'Cerro Corá', 'The last of López’s army in the hills of the north, a few hundred starving men.', [
  ch('Ride with the cavalry into the camp', 'confidence', 55, 'López is dead in the stream. The war is over.', { valour: 3 }, 'A last volley.', { hp: -10, slain: 0.02 }),
  safe('Hold the road', 'It was over in minutes.', {}),
]);
rjnamed('armada', 'The Revolt of the Navy', 'The rebel warships shelling the city from the bay, and the forts firing back.', [
  ch('Man the guns of Fort Santa Cruz', 'discipline', 55, 'The rebels gave up in March and fled to Argentina.', { valour: 3 }, 'A shell on the battery.', { hp: -14, slain: 0.04 }),
  safe('Guard the waterfront', 'Six months of it.', {}),
]);
rjnamed('canudos', 'Canudos', 'The fourth expedition against Antônio Conselheiro’s city in the backlands: thirst, thorn scrub, and people who will not surrender.', [
  ch('Go into the town with the assault', 'confidence', 60, 'Canudos was taken house by house, and burned. You will not forget what was done to the prisoners.', { valour: 3, karma: -2 }, 'Shot from a window.', { hp: -18, slain: 0.06 }),
  safe('Hold the lines around it', 'Weeks of thirst.', { hp: -6 }),
]);
rjnamed('dnog', 'Dakar', 'The navy’s squadron sent to the Great War, anchored at Dakar — and the Spanish flu coming aboard.', [
  ch('Nurse your shipmates', 'discipline', 60, 'You lived, and so did some of them.', { valour: 4 }, 'You caught it.', { hp: -20, slain: 0.08 }),
  safe('Keep to yourself', 'You lived.', { hp: -6 }),
]);
rjnamed('forte', 'The Eighteen of the Fort', 'The Copacabana fort in revolt. The government’s battleships shelling it. Eighteen men walking out along the beach to fight the army.', [
  ch('March out along the beach with them', 'confidence', 70, 'Two of you lived. The tenentes will be heard of again.', { valour: 4 }, 'Shot on the sand.', { hp: -22, slain: 0.12 }),
  safe('Hold the line against them', 'You were on the other side of the beach.', {}),
]);
rjnamed('revolution', 'Itararé', 'Vargas’s army coming up from the south, and the government’s army waiting at Itararé for the greatest battle in Brazilian history.', [
  ch('Hold your position', 'discipline', 50, 'The battle never happened: the generals deposed the president in Rio first.', { valour: 2 }, 'You caught a chill in the rain.', { hp: -3 }),
  safe('Wait', 'Nothing happened. Then everything changed.', {}),
]);
rjnamed('alt', 'Battle', 'A battle somewhere in Brazil’s wars.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('rj_after', 'letter', 'The Letter Home', 'A letter home, written for you by a comrade who can write.', [
  safe('Tell them everything', 'Your mother had the priest read it twice.', { karma: 1 }),
  safe('Say you are well and fed', 'Short and kind.', {}),
]);
c('rj_after', 'hospital', 'The Hospital', 'A field hospital in a church, and nuns.', [
  safe('Rest', 'Two weeks on a straw mattress.', { hp: 6 }),
]);
c('rj_after', 'home', 'Home', 'The ship into the bay, the Sugarloaf, and the city.', [
  safe('Go straight home', 'Your mother wept.', { hap: 5 }),
]);

// ------------------------------------------------------------ The Mongol Empire, 1206– (0.52.0)
c('mn_yam', 'horses', 'The Change of Horses', 'The station ahead: fresh horses saddled and waiting, if they heard your bells.', [
  ch('Leap from one horse to the next without stopping', 'fitness', 55, 'You were gone before the dust settled.', { valour: 3 }, 'You missed the stirrup and lost a quarter of an hour.', {}),
  safe('Stop, drink, change', 'A short rest.', { valour: 1 }),
]);
c('mn_yam', 'night', 'The Night Ride', 'Night on the steppe, no moon, and the message cannot wait.', [
  ch('Ride on by the stars', 'smarts', 55, 'Dawn found you at the next station.', { valour: 3 }, 'You rode in a circle until morning.', {}),
  safe('Sleep at the station', 'Slower, but safe.', {}),
]);
c('mn_yam', 'snow', 'The Blizzard', 'A blizzard on the pass, and the paiza at your neck says no one may stop you.', [
  ch('Push through', 'fitness', 60, 'Through, half frozen.', { valour: 3 }, 'Frostbite in two fingers.', { hp: -8 }),
  safe('Wait it out in a herder’s ger', 'They fed you, and the blizzard passed.', {}),
]);
c('mn_yam', 'robbers', 'The Robbers', 'Men on the road, without a tamgha, looking at your saddlebags.', [
  ch('Show the golden paiza and ride straight at them', 'confidence', 55, 'They scattered: robbing a yam rider means death for their whole tribe.', { valour: 3 }, 'An arrow in your shoulder, but you got away.', { hp: -10 }),
  safe('Outride them', 'Your horse was fresher.', { valour: 1 }),
]);
c('mn_yam', 'river', 'The River', 'A river in flood, and no ferry.', [
  ch('Swim the horse across', 'fitness', 55, 'Across, soaked.', { valour: 2 }, 'The current took you a mile downstream.', { hp: -6 }),
  safe('Ride upstream to the ford', 'Half a day lost.', {}),
]);
c('mn_yam', 'envoy', 'The Envoy', 'Escorting a Frankish envoy who complains about everything — the food, the horses, the kumis.', [
  ch('Make him ride at your pace', 'confidence', 50, 'He arrived exhausted, and on time.', { valour: 3 }, 'He fell off.', {}),
  safe('Go at his pace', 'Slow, but he will write well of you.', { valour: 1 }),
]);
c('mn_bokh', 'grip', 'The Grip', 'Your opponent: a broad man from the Khongirad, with arms like a camel’s neck.', [
  ch('Go for his belt', 'fitness', 60, 'A heave, a twist, and his back touched the grass.', { valour: 3 }, 'He threw you.', { hp: -3 }),
  safe('Circle and wait', 'The bout went on and on.', { valour: 1 }),
]);
c('mn_bokh', 'eagle', 'The Eagle Dance', 'Before the bout, the eagle dance: arms spread, slow and proud, around the standard.', [
  ch('Dance it like a falcon', 'confidence', 50, 'The crowd roared before you had touched him.', { valour: 2 }, 'You stumbled.', {}),
  safe('Do it plainly', 'Proper and correct.', { valour: 1 }),
]);
c('mn_bokh', 'trick', 'The Trick', 'He is stronger. But his weight is on his front foot.', [
  ch('Sweep his foot', 'smarts', 55, 'Down he went.', { valour: 4 }, 'He saw it coming.', { hp: -3 }),
  safe('Hold on and tire him', 'A draw, in the end.', { valour: 1 }),
]);
c('mn_bokh', 'archery', 'The Archery', 'Leather targets at sixty paces, and a judge who sings out every hit.', [
  ch('Shoot for the centre', 'discipline', 55, 'Nine hits in ten.', { valour: 3 }, 'The wind took two.', {}),
  safe('Shoot steadily', 'A respectable score.', { valour: 1 }),
]);
c('mn_bokh', 'race', 'The Race', 'The horse race: twenty miles across the steppe, ridden by children.', [
  ch('Send your youngest on your fastest horse', 'smarts', 55, 'Your horse came in first, and the poets sang its praise.', { valour: 3 }, 'Your horse came in lame.', {}),
  safe('Let the horse run its own race', 'Fifth.', { valour: 1 }),
]);
c('mn_bokh', 'kumis', 'The Kumis', 'Between bouts, the kumis is going round.', [
  ch('Drink with the old champions, and learn', 'smarts', 50, 'They told you every trick they know.', { valour: 2 }, 'You drank too much.', { hp: -3 }),
  safe('Stay sober', 'Wise.', {}),
]);
c('mn_march', 'remounts', 'The Remounts', 'Five horses each, changing every few hours: ninety miles in a day.', [
  ch('Keep your ten together', 'discipline', 50, 'No one fell behind.', { valour: 1 }, 'A man of your ten fell behind.', {}),
  safe('Ride on', 'You arrived.', { hp: -2 }),
]);
c('mn_march', 'food', 'The Rations', 'Dried curd, dried meat, and the blood of your horse when there is nothing else.', [
  ch('Hunt along the way', 'fitness', 50, 'Antelope for your ten.', { valour: 1 }, 'Nothing.', {}),
  safe('Make it last', 'Hungry, but fine.', { hp: -2 }),
]);
c('mn_march', 'feigned', 'The Feigned Retreat', 'The order: ride at them, turn, and flee as if beaten.', [
  ch('Make it look real', 'discipline', 55, 'They followed you straight into the ambush.', { valour: 2 }, 'You fled too well, and got lost.', {}),
  safe('Follow the man in front', 'It worked.', { valour: 1 }),
]);
c('mn_battle', 'arrows', 'The Arrow Storm', 'Ride, shoot, wheel away; ride, shoot, wheel away — until their line breaks.', [
  ch('Ride closer to shoot better', 'confidence', 60, 'Your arrows emptied their saddles.', { valour: 3 }, 'A crossbow bolt.', { hp: -14, slain: 0.04 }),
  safe('Shoot from the usual distance', 'Their line broke in the end.', { valour: 1 }),
]);
c('mn_battle', 'siege', 'The Siege Engines', 'Chinese engineers and Persian counterweight trebuchets, and the city walls ahead.', [
  ch('Drive the prisoners forward to fill the moat', 'confidence', 50, 'The moat is filled.', { valour: 2, karma: -2 }, 'Arrows from the walls.', { hp: -10 }),
  safe('Guard the engines', 'The walls came down on the fifth day.', { valour: 1 }),
]);
c('mn_battle', 'heavy', 'The Heavy Horse', 'The armoured lancers, waiting for the light horse to break the enemy line.', [
  ch('Charge home', 'confidence', 65, 'Through them, and the rout began.', { valour: 4, plunder: 1 }, 'Unhorsed in the press.', { hp: -16, slain: 0.05 }),
  safe('Follow the charge', 'Into the pursuit.', { valour: 1, plunder: 1 }),
]);
const mnnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('mn_named', id, title, text, choices);
mnnamed('xixia', 'Xi Xia', 'The Tangut kingdom of the Yellow River, its walled cities, and the Mongols’ first siege.', [
  ch('Dam the river to flood the city', 'smarts', 55, 'The Tangut king submitted, and sent his daughter and camels.', { valour: 3, plunder: 1 }, 'The dam broke and flooded your own camp.', { hp: -6 }),
  safe('Raid the countryside', 'Camels, cloth and falcons.', { plunder: 1 }),
]);
mnnamed('badger', 'The Badger’s Mouth', 'The Jin army in the pass at Yehuling — three hundred thousand men behind the Great Wall.', [
  ch('Charge with Mukhali into the pass', 'confidence', 60, 'The Jin army broke. The road to Zhongdu is open.', { valour: 4, plunder: 1 }, 'Hit in the charge.', { hp: -16, slain: 0.05 }),
  safe('Shoot from the flanks', 'The pass was cleared.', { valour: 1 }),
]);
mnnamed('zhongdu', 'Zhongdu', 'The great city of the Jin, besieged for a year, starving.', [
  ch('Go in when the gates open', 'confidence', 55, 'The city is yours. It burned for a month.', { valour: 3, plunder: 2, karma: -1 }, 'Fighting in the streets.', { hp: -12, slain: 0.03 }),
  safe('Hold the siege lines', 'A year of waiting.', { hp: -4 }),
]);
mnnamed('bukhara', 'Bukhara and Samarkand', 'Out of the desert behind the Shah’s lines: Bukhara, then Samarkand, with its hundred thousand defenders.', [
  ch('Storm the citadel', 'confidence', 60, 'The Khan rode into the great mosque at Bukhara and told the people he was the punishment of God. Samarkand fell in five days.', { valour: 4, plunder: 2 }, 'Hit at the citadel.', { hp: -16, slain: 0.05 }),
  safe('Herd the prisoners', 'They went in front of the army at the next city.', { karma: -2 }),
]);
mnnamed('urgench', 'Urgench', 'The old capital of Khwarazm, defended street by street.', [
  ch('Fight through the streets', 'confidence', 65, 'Urgench is taken. They opened the dams on the Oxus, and the river drowned what was left.', { valour: 4, plunder: 1 }, 'Hit from a rooftop.', { hp: -18, slain: 0.06 }),
  safe('Hold the perimeter', 'Months of it.', { hp: -4 }),
]);
mnnamed('kalka', 'The Kalka River', 'Jebe and Subutai, retreating for nine days with the Rus princes in pursuit — then turning.', [
  ch('Turn and charge on the signal', 'discipline', 60, 'The Rus broke. Their princes were crushed beneath the boards of the victory feast.', { valour: 4, plunder: 1 }, 'Hit in the charge.', { hp: -14, slain: 0.04 }),
  safe('Keep retreating until ordered', 'Then the order came.', { valour: 1 }),
]);
mnnamed('yinchuan', 'Yinchuan', 'The last war with the Tanguts, who broke their word. The Khan is ill, and has said: “Kill them all.”', [
  ch('Take the capital', 'confidence', 55, 'The Tangut kingdom is gone. The Khan did not live to see it.', { valour: 3, karma: -3 }, 'Hit at the walls.', { hp: -14, slain: 0.04 }),
  safe('Guard the Khan’s tent', 'You heard the women weeping when he died.', {}),
]);
mnnamed('sanfeng', 'Sanfeng Mountain', 'The last Jin field army, in the snow, starving.', [
  ch('Let them through a gap, and ride them down', 'smarts', 55, 'The Jin army ceased to exist.', { valour: 3, plunder: 1 }, 'Cut off in the snow.', { hp: -12, slain: 0.03 }),
  safe('Hold the ring', 'Three days in the snow.', { hp: -4 }),
]);
mnnamed('kiev', 'Ryazan and Kiev', 'A winter campaign on the frozen rivers of the Rus: Ryazan, Vladimir, and at last Kiev, the mother of cities.', [
  ch('Storm the walls with the siege engines', 'confidence', 60, 'Kiev has fallen. Only a few churches are left standing.', { valour: 4, plunder: 2 }, 'Hit at the Golden Gate.', { hp: -16, slain: 0.05 }),
  safe('Ride the frozen river roads', 'The cold was the enemy.', { hp: -6 }),
]);
mnnamed('mohi', 'Mohi', 'The Hungarian army in its wagon fort by the Sajó river, and Subutai crossing downstream at night.', [
  ch('Cross with Subutai and take them in the rear', 'confidence', 60, 'They broke out through a gap left open on purpose, and were ridden down for two days.', { valour: 4, plunder: 2 }, 'Hit at the bridge.', { hp: -16, slain: 0.05 }),
  safe('Shoot into the wagon fort', 'The fire arrows did the work.', { valour: 2 }),
]);
mnnamed('baghdad', 'Baghdad', 'The city of the caliphs, its walls breached by the engines of Hülegü.', [
  ch('Go in with the assault', 'confidence', 55, 'Baghdad is taken. For a week the city was sacked, and the libraries thrown into the Tigris.', { valour: 3, plunder: 3, karma: -2 }, 'Hit on the wall.', { hp: -14, slain: 0.04 }),
  safe('Guard the engines', 'You saw the smoke for days.', { plunder: 1 }),
]);
mnnamed('ainjalut', 'Ain Jalut', 'The Mamluks of Egypt, who fight as you do — feigned retreat, ambush, and the hills full of horsemen.', [
  ch('Stand with Kitbuqa to the end', 'confidence', 70, 'You fought your way out. Kitbuqa did not.', { valour: 4 }, 'Cut down in the ambush.', { hp: -20, slain: 0.1 }),
  safe('Ride for the Euphrates', 'You lived. The Mongols had never lost before.', { hp: -6 }),
]);
mnnamed('xiangyang', 'Xiangyang', 'Five years’ siege of the twin cities on the Han river — until Persian engineers built trebuchets that threw stones the weight of a man.', [
  ch('Build and work the counterweight engines', 'smarts', 60, 'One stone through the tower, and the city surrendered.', { valour: 4, plunder: 1 }, 'A beam snapped.', { hp: -12, slain: 0.03 }),
  safe('Hold the river blockade', 'Years of it.', { hp: -6 }),
]);
mnnamed('yamen', 'Yamen', 'The last Song fleet, chained together in the bay, a thousand ships.', [
  ch('Board them at high tide', 'confidence', 60, 'The fleet is taken. The last Song minister jumped into the sea with the boy emperor.', { valour: 4, plunder: 1 }, 'Into the sea in armour.', { hp: -16, slain: 0.05 }),
  safe('Shoot fire arrows', 'The fleet burned.', { valour: 2 }),
]);
mnnamed('koan', 'The Divine Wind', 'Four thousand ships off Hakata bay, the Japanese wall along the beach — and the sky turning black.', [
  ch('Cut the ship free and run for open sea', 'smarts', 70, 'Your ship survived the typhoon. Most did not.', { valour: 4 }, 'The ship broke up.', { hp: -25, slain: 0.15 }),
  safe('Hold on and pray', 'You were washed ashore — and the samurai were waiting.', { hp: -16, slain: 0.08 }),
]);
mnnamed('bachdang', 'The Bach Dang River', 'The Yuan fleet sailing out on the ebb tide — and iron-tipped stakes rising out of the water.', [
  ch('Abandon ship and wade ashore', 'fitness', 65, 'You reached the bank and fought your way out.', { valour: 3 }, 'Caught on the stakes.', { hp: -20, slain: 0.08 }),
  safe('Stay on board', 'The ship was burned. You were taken prisoner.', { hp: -10 }),
]);
mnnamed('redturbans', 'The Red Turbans', 'The rebels of the Huai valley, with red headbands, waiting for the Buddha to come.', [
  ch('Ride against their camp', 'confidence', 55, 'You scattered them. There were more the next day.', { valour: 3 }, 'Hit in the ambush.', { hp: -14, slain: 0.04 }),
  safe('Garrison the city', 'They came anyway.', {}),
]);
mnnamed('dadu', 'Khanbaliq', 'The Ming army at the gates, and the Khan already gone.', [
  ch('Hold the gate while the court escapes', 'confidence', 65, 'You held long enough. Then you rode north after them.', { valour: 4 }, 'Cut down at the gate.', { hp: -20, slain: 0.08 }),
  safe('Ride north with the court', 'The steppe again.', {}),
]);
mnnamed('alt', 'Battle', 'A battle somewhere on the edge of the world.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('mn_after', 'loot', 'The Division of the Plunder', 'The plunder heaped up and divided: a share for the khan, a share for every ten, by the Yassa.', [
  safe('Take your share honestly', 'Silver, silk, and a captive’s gratitude.', { karma: 1 }),
  safe('Give part of it to the shaman', 'For the spirits.', {}),
]);
c('mn_after', 'wounds', 'The Wound', 'A shaman, an Uighur doctor and a Chinese one, all arguing over your arm.', [
  safe('Rest', 'Two weeks in a ger.', { hp: 6 }),
]);
c('mn_after', 'home', 'Home', 'The long ride home, and the smoke of your own camp on the horizon.', [
  safe('Ride straight home', 'Your mother ran out of the ger.', { hap: 5 }),
]);

// Golden Age Amsterdam: the voyage to Batavia, the easel, and the fleet
c('am_retour', 'texel', 'The Texel Roads', 'Weeks at anchor off Texel waiting for an east wind, the beer already going sour.', [
  ch('Keep yourself busy and sober', 'discipline', 45, 'The bosun noticed. When the wind came you were made a topman.', { valour: 2 }, 'You drank with the soldiers and woke up in irons.', { hp: -3 }),
  safe('Play cards below decks', 'You lost a month’s advance to a gunner from Emden.', { valour: 0 }),
]);
c('am_retour', 'scurvy', 'The Scurvy', 'Four months out: gums swelling, old wounds opening, and men dying every day.', [
  ch('Trade your tobacco for the surgeon’s lemon juice', 'smarts', 50, 'Your teeth stayed in your head.', { valour: 2 }, 'He drank it himself, or sold it twice.', { hp: -10 }),
  safe('Pray, and eat what you are given', 'You were sick, and lived.', { hp: -6 }),
]);
c('am_retour', 'cape', 'The Cape of Good Hope', 'Table Mountain, fresh water, cabbages from the Company’s garden, and a stone under which the ships leave letters.', [
  ch('Swim ashore for the fresh greens first', 'fitness', 50, 'A whole cabbage to yourself.', { valour: 1, hp: 6 }, 'The surf nearly had you.', { hp: -6 }),
  safe('Wait for the boats', 'Water and mutton, and you were glad of it.', { hp: 3 }),
]);
c('am_retour', 'storm', 'The Roaring Forties', 'The new route: due east from the Cape on the westerlies, then north for Java — and the unknown Southland somewhere in the dark to starboard.', [
  ch('Go aloft to reef in the gale', 'fitness', 60, 'You held on, and the ship held together.', { valour: 3 }, 'You fell to the deck and broke your arm.', { hp: -14, injury: 'brokenarm', slain: 0.03 }),
  safe('Work the pumps', 'Eighteen hours at the pumps.', { valour: 1, hp: -3 }),
]);
c('am_retour', 'batavia', 'Batavia', 'The castle, the canals the Company dug to remind itself of home, the fever, and the arrack.', [
  ch('Buy pepper and porcelain for your sea-chest', 'smarts', 50, 'A good bargain — if you can get it past the Company’s searchers at home.', { plunder: 2 }, 'You were cheated by a Chinese trader, who laughed at you.', { cash: -1 }),
  safe('Stay off the arrack and out of the fever', 'You stayed well.', { valour: 1 }),
]);
c('am_retour', 'return', 'The Return Fleet', 'Eight ships home together, deep with pepper, nutmeg, cloves, silk and saltpetre.', [
  ch('Hide a bag of nutmeg in your hammock', 'confidence', 55, 'Nobody looked.', { plunder: 1 }, 'The searchers found it: a flogging and your wages docked.', { hp: -6, cash: -1 }),
  safe('Bring home only what is allowed', 'Your chest was searched, and passed.', { valour: 1 }),
]);
c('am_schilder', 'commission', 'The Commission', 'A cloth merchant wants a portrait of his family — all eleven of them, and the dog.', [
  ch('Make them look natural, not stiff', 'skill', 55, 'They look as if they were caught laughing.', { valour: 3 }, 'They look as if they were caught by surprise. He paid half.', { cash: -1 }),
  safe('Paint them in a row, in their best clothes', 'Exactly what he wanted.', { valour: 1 }),
]);
c('am_schilder', 'light', 'The Light', 'The north window, the late afternoon, and the light going gold across the wall.', [
  ch('Work fast, before it goes', 'skill', 60, 'You caught it — the light on a brass jug, on a girl’s cheek.', { valour: 4 }, 'Too fast. Muddy.', {}),
  safe('Come back tomorrow at the same hour', 'Slowly, layer by layer.', { valour: 1 }),
]);
c('am_schilder', 'pigment', 'The Ultramarine', 'Lapis lazuli from Afghanistan, ground to powder: dearer than gold, and the only true blue.', [
  ch('Use it for the robe — the colourman can wait for his money', 'confidence', 50, 'It glows.', { valour: 3, cash: -1 }, 'The colourman would not wait.', { cash: -2 }),
  safe('Use smalt and indigo instead', 'Good enough, and it will fade.', { valour: 1 }),
]);
c('am_schilder', 'dealer', 'The Dealer', 'A dealer who buys still lifes by the yard wants twenty herrings-and-a-glass-of-beer by Michaelmas.', [
  ch('Turn them out: a pupil for the backgrounds, you for the fish', 'discipline', 50, 'Twenty pictures and the rent paid.', { valour: 2, cash: 1 }, 'They all look the same, because they are.', {}),
  safe('Tell him you paint one picture at a time', 'He went to someone in Haarlem.', {}),
]);
c('am_schilder', 'lottery', 'The Lottery', 'A painters’ lottery at the guild: tickets at a guilder each, and your pictures as the prizes.', [
  ch('Put in your best picture', 'confidence', 50, 'The winner was a burgomaster’s wife, who has asked for another.', { valour: 3 }, 'Nobody wanted it.', {}),
  safe('Put in a small one', 'It went to a baker.', { valour: 1 }),
]);
c('am_schilder', 'pupil', 'The Pupil', 'A boy from Leiden, sent by his father with a hundred guilders a year for his keep and teaching.', [
  ch('Teach him properly — the drawing, the grinding, the glazes', 'smarts', 50, 'He has a hand. One day people will say he was your pupil.', { valour: 2 }, 'He drew on the walls and left.', {}),
  safe('Put him to grinding colours', 'Useful, and quiet.', { valour: 1 }),
]);
c('am_sail', 'texel', 'Out of the Texel', 'A hundred ships of the line working out through the channel past Texel, the yachts carrying orders between them.', [
  ch('Keep the ship in her station', 'discipline', 50, 'Not a cable’s length out of line.', { valour: 1 }, 'You fouled the next ship astern.', {}),
  safe('Follow the ship ahead', 'Out into the North Sea.', { hp: -1 }),
]);
c('am_sail', 'beer', 'The Beer', 'Weeks at sea: the beer gone sour, the water green, and the bread full of weevils.', [
  ch('Ration it out fairly among your mess', 'discipline', 50, 'Nobody grumbled — much.', { valour: 1 }, 'A fight over the last cask.', { hp: -4 }),
  safe('Drink the sour beer', 'Your stomach did not thank you.', { hp: -3 }),
]);
c('am_sail', 'fireship', 'The Fireships', 'Small ships packed with tar, powder and brimstone, waiting to be steered into the enemy and set alight.', [
  ch('Volunteer to steer one', 'confidence', 60, 'You lit the fuse, jumped into the boat, and the enemy ship went up like a torch.', { valour: 3 }, 'It went up too early.', { hp: -14, slain: 0.04 }),
  safe('Fend them off with long poles', 'None got close to you.', { valour: 1 }),
]);
c('am_fight', 'broadside', 'The Broadside', 'Yardarm to yardarm, and the guns run out.', [
  ch('Fire low into the hull, the Dutch way', 'skill', 55, 'The enemy’s gun-deck was a slaughterhouse.', { valour: 3 }, 'Their broadside came first.', { hp: -14, slain: 0.04 }),
  safe('Fire high at the rigging', 'Their masts came down.', { valour: 1 }),
]);
c('am_fight', 'board', 'Boarding', 'The grappling irons are over, and the enemy’s deck is a yard away.', [
  ch('Be first over the side', 'confidence', 60, 'Their colours are yours.', { valour: 4, plunder: 1 }, 'A pike in the side.', { hp: -16, slain: 0.05 }),
  safe('Fire muskets from the tops', 'You picked off their officers.', { valour: 1 }),
]);
c('am_fight', 'fire', 'Fire on Board', 'A fire on the orlop deck — and the powder room below it.', [
  ch('Go down with buckets and wet sails', 'confidence', 55, 'You put it out, with the powder a yard away.', { valour: 3 }, 'Burned, but alive.', { hp: -12 }),
  safe('Flood the magazine', 'The powder is ruined, and the ship is saved.', { valour: 1 }),
]);
const amnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('am_named', id, title, text, choices);
amnamed('matanzas', 'The Silver Fleet', 'Piet Heyn’s fleet off Cuba: the Spanish treasure ships have run into the bay of Matanzas and aground.', [
  ch('Go in after them in the boats', 'confidence', 50, 'They surrendered without a fight: silver, gold, indigo, cochineal.', { valour: 3, plunder: 3 }, 'A Spaniard fired one shot, and it hit you.', { hp: -10 }),
  safe('Guard the prizes', 'The whole fleet is rich.', { plunder: 2 }),
]);
amnamed('slaak', 'The Slaak', 'Spanish troops crossing the shallows of the Zeeland waters in flat-bottomed boats, at night.', [
  ch('Row in among them', 'confidence', 55, 'Thousands taken prisoner in the mud.', { valour: 3, plunder: 1 }, 'Stuck on a sandbank under fire.', { hp: -10 }),
  safe('Block the channel', 'Not one boat got through.', { valour: 1 }),
]);
amnamed('downs', 'The Downs', 'Tromp has a Spanish armada of seventy ships trapped in the Downs, under the noses of an English squadron that is supposed to be neutral.', [
  ch('Go in with the fireships', 'confidence', 60, 'The armada is burning on the English beach.', { valour: 4, plunder: 1 }, 'A Spanish galleon’s guns.', { hp: -14, slain: 0.05 }),
  safe('Keep the line outside', 'The Spaniards came out, and Tromp destroyed them.', { valour: 1 }),
]);
amnamed('dungeness', 'Dungeness', 'Tromp with eighty ships against Blake’s forty, off Dungeness in a December gale.', [
  ch('Board the English flagship', 'confidence', 60, 'Blake got away, but two of his ships did not.', { valour: 4, plunder: 1 }, 'Beaten back.', { hp: -14, slain: 0.04 }),
  safe('Fire from the line', 'Blake ran for the Thames. Tromp, they say, tied a broom to his mast.', { valour: 1 }),
]);
amnamed('scheveningen', 'Scheveningen', 'Tromp attacks the English fleet blockading the coast, in sight of the dunes, with half of The Hague watching.', [
  ch('Stand by the admiral’s ship', 'confidence', 60, 'Tromp was shot through the heart by a sharpshooter. You fought on.', { valour: 4 }, 'The English line was too strong.', { hp: -16, slain: 0.06 }),
  safe('Keep the line', 'The fleet broke, and ran for the Texel.', { valour: 1 }),
]);
amnamed('sound', 'The Sound', 'The Swedes are besieging Copenhagen, and the Republic will not have the Baltic shut. Through the Sound, between the guns of Kronborg and Helsingborg.', [
  ch('Close with the Swedish flagship', 'confidence', 55, 'Copenhagen is relieved.', { valour: 3, plunder: 1 }, 'Wounded in the smoke.', { hp: -12, slain: 0.03 }),
  safe('Hold the line through the narrows', 'Through, and the Swedes withdrew.', { valour: 1 }),
]);
amnamed('lowestoft', 'Lowestoft', 'The Duke of York’s fleet off Lowestoft, and Admiral van Wassenaer van Obdam on the Eendracht.', [
  ch('Stay alongside the Eendracht', 'confidence', 60, 'She blew up with the admiral and four hundred men. You were close enough to be thrown off your feet.', { valour: 3 }, 'Burning wreckage everywhere.', { hp: -16, slain: 0.07 }),
  safe('Cover the retreat', 'You brought your ship home. Seventeen did not come.', { valour: 1 }),
]);
amnamed('fourdays', 'The Four Days’ Battle', 'Four days off the Flemish coast in June: De Ruyter against Monck and Prince Rupert, eighty ships a side.', [
  ch('Fight through every day', 'fitness', 60, 'On the fourth day the English ran. You could not stand up for a week.', { valour: 4, plunder: 1 }, 'Wounded on the third day.', { hp: -16, slain: 0.05 }),
  safe('Fight while your ship can', 'A victory — the greatest anyone remembers.', { valour: 1 }),
]);
amnamed('medway', 'The Medway', 'Up the Thames and into the Medway: the chain at Gillingham, and the English fleet laid up without crews.', [
  ch('Board the Royal Charles', 'confidence', 50, 'You towed the English flagship home to Hellevoetsluis. Its stern will hang in the Rijksmuseum one day.', { valour: 4, plunder: 2 }, 'A shot from the fort at Upnor.', { hp: -10 }),
  safe('Burn the ships at their moorings', 'The smoke could be seen from London.', { valour: 2, plunder: 1 }),
]);
amnamed('solebay', 'Solebay', 'The disaster year: De Ruyter catches the English and French fleets at anchor in Solebay at dawn.', [
  ch('Go for the English flagship', 'confidence', 60, 'The Royal James is burning, and the invasion from the sea is off.', { valour: 4 }, 'Hit in the hard fighting.', { hp: -16, slain: 0.05 }),
  safe('Keep the French at a distance', 'The French barely fought.', { valour: 1 }),
]);
amnamed('texel', 'Kijkduin', 'The last chance for the English and French to land an army on the coast of Holland, with the dunes of Kijkduin in sight.', [
  ch('Follow Tromp into the thick of it', 'confidence', 60, 'The landing never came.', { valour: 4 }, 'A splinter the length of your arm.', { hp: -14, slain: 0.04 }),
  safe('Hold your station', 'The coast is safe.', { valour: 1 }),
]);
amnamed('agosta', 'Agosta', 'Off Sicily, against the French, with a fleet too small for the job.', [
  ch('Stand by De Ruyter', 'confidence', 60, 'A cannonball took off his leg. He died a week later in Syracuse, and the whole fleet wept.', { valour: 3 }, 'You were hit too.', { hp: -14, slain: 0.04 }),
  safe('Fight from the line', 'Neither side won.', { valour: 1 }),
]);
amnamed('torbay', 'Torbay', 'The Stadtholder’s fleet down the Channel on a Protestant wind, and the English fleet stuck in the Thames by the same wind.', [
  ch('Lead the landing boats in', 'confidence', 45, 'Not one shot fired. The King has fled.', { valour: 2, plunder: 1 }, 'You fell in the sea.', { hp: -4 }),
  safe('Stay with the transports', 'Fifteen thousand men ashore in a day.', { valour: 1 }),
]);
amnamed('beachy', 'Beachy Head', 'The Dutch in the van of an Anglo-Dutch fleet, the English holding back behind them.', [
  ch('Hold on against the whole French line', 'confidence', 60, 'You held, and lost half the squadron.', { valour: 3 }, 'Your ship was a wreck.', { hp: -16, slain: 0.06 }),
  safe('Anchor and let the tide carry the French away', 'It worked, just.', { valour: 1 }),
]);
amnamed('barfleur', 'Barfleur and La Hougue', 'The French fleet that was to carry King James back to England, caught off the Cotentin.', [
  ch('Burn their ships on the beach at La Hougue', 'confidence', 55, 'Twelve French ships of the line, burning in sight of James himself.', { valour: 4, plunder: 1 }, 'Fire from the shore.', { hp: -12, slain: 0.03 }),
  safe('Chase them down the Channel', 'The French scattered.', { valour: 1 }),
]);
amnamed('vigo', 'Vigo Bay', 'The Spanish silver fleet and its French escort behind a boom across the bay of Vigo.', [
  ch('Break the boom', 'confidence', 55, 'Through — and the treasure ships are ours, or burning.', { valour: 4, plunder: 2 }, 'The boom held long enough for the forts to find you.', { hp: -12, slain: 0.03 }),
  safe('Take the forts from the land side', 'The forts fell.', { valour: 1, plunder: 1 }),
]);
amnamed('malaga', 'Málaga', 'Off Málaga, the whole French fleet come to retake Gibraltar.', [
  ch('Fight until the powder runs out', 'discipline', 55, 'Then fight with what was left. The French went home.', { valour: 3 }, 'Hit.', { hp: -14, slain: 0.04 }),
  safe('Fight from the line', 'A long, bloody day, and no one won.', { valour: 1 }),
]);
amnamed('dogger', 'The Dogger Bank', 'An old Dutch squadron escorting a convoy meets an old English one on the Dogger Bank. Neither side will give way.', [
  ch('Lay your ship alongside the English', 'confidence', 60, 'Three and a half hours of it. The English left first.', { valour: 4 }, 'Hit in the slaughter.', { hp: -16, slain: 0.05 }),
  safe('Keep the line', 'The convoy got home. The whole Republic is celebrating.', { valour: 1 }),
]);
amnamed('alt', 'Battle at Sea', 'An enemy fleet on the horizon, and the signal to engage.', [
  ch('Close with the enemy', 'confidence', 55, 'Victory.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your station', 'The day was won.', { valour: 1 }),
]);
c('am_after', 'prize', 'The Prize Court', 'Your captured ship brought into the Texel, and the Admiralty’s commissioners counting.', [
  safe('Take your share and say thank you', 'Prize money, in time.', { karma: 1 }),
  safe('Sell your share at a discount to a broker', 'Money now.', { cash: 1 }),
]);
c('am_after', 'wounds', 'The Surgeon', 'The surgeon’s cockpit below the waterline: a saw, a bucket, and a bottle of brandy.', [
  ch('Let him clean and stitch it', 'fitness', 45, 'Clean, and it healed.', { hp: 8 }, 'It festered.', { hp: -8 }),
  safe('Pour brandy on it yourself', 'It hurt, and it healed.', { hp: 2 }),
]);
c('am_after', 'home', 'Home', 'The Texel, the Zuiderzee, the IJ, and the city’s towers coming up out of the water.', [
  safe('Straight home', 'Your family were on the quay.', { hap: 5 }),
  safe('To the tavern on the Zeedijk first', 'You told the story twenty times.', { hap: 3 }),
]);

// Old Babylon: the tablet house, the caravan, and the king's wars
c('bb_edubba', 'signs', 'The Signs', 'Six hundred signs, and every one with three readings. The big brother checks your tablet before the master sees it.', [
  ch('Copy them again and again until they are right', 'discipline', 50, 'Your wedges are straight and deep.', { valour: 2 }, 'Crooked. The big brother rubbed it out.', {}),
  safe('Copy them once and hope', 'Passable.', { valour: 1 }),
]);
c('bb_edubba', 'sumerian', 'The Dead Language', 'Proverbs in Sumerian — a language nobody has spoken for three hundred years, and the language of the gods.', [
  ch('Learn the proverbs by heart', 'smarts', 55, '“A scribe who does not know Sumerian — what kind of scribe is he?” Not you.', { valour: 3 }, 'You mixed up the words, and everyone laughed.', {}),
  safe('Learn the ones you need', 'Enough.', { valour: 1 }),
]);
c('bb_edubba', 'sums', 'The Sums', 'Base sixty: the area of a field shaped like a trapezium, the bricks for a ramp, the barley for forty workers for nine days.', [
  ch('Work it out from the tables of reciprocals', 'smarts', 60, 'Right to the last sixtieth.', { valour: 3 }, 'Wrong, and you had used all your clay.', {}),
  safe('Copy your neighbour’s answer', 'The master noticed. He always notices.', { hp: -2 }),
]);
c('bb_edubba', 'stick', 'The Stick', '“Who told you to speak?” — the man in charge of quiet. “Who told you to stand up?” — the man in charge of the gate.', [
  ch('Keep quiet and keep your head down', 'discipline', 55, 'Not beaten today.', { valour: 2 }, 'Beaten anyway.', { hp: -3 }),
  safe('Answer back', 'Beaten.', { hp: -4 }),
]);
c('bb_edubba', 'gift', 'The Gift', 'Your father has invited the master home, sat him in the place of honour, given him a new garment and a ring.', [
  ch('Recite your best tablet for him', 'confidence', 50, '“May your pen be a good pen,” he said, and kissed you.', { valour: 3 }, 'You forgot the middle.', {}),
  safe('Serve the beer and stay quiet', 'He drank a great deal of it.', { valour: 1 }),
]);
c('bb_edubba', 'letter', 'The Model Letter', 'A letter to copy: “To my lord, say: thus says your servant…” — the forms every scribe must know by heart.', [
  ch('Write it as if it were real', 'smarts', 50, 'It could be sent to the king.', { valour: 2 }, 'You forgot the greeting to the gods.', {}),
  safe('Copy it sign by sign', 'Neat, at least.', { valour: 1 }),
]);
c('bb_harranum', 'partner', 'The Partner', 'Your partner will travel; you put up the silver. Profit halved, losses halved — unless he lies about them.', [
  ch('Write everything down and seal it', 'smarts', 50, 'Every shekel on the tablet, and witnesses.', { valour: 2 }, 'He found a gap in the wording.', { cash: -1 }),
  safe('Trust him — he is your cousin', 'He was honest. This time.', { valour: 1 }),
]);
c('bb_harranum', 'tin', 'The Tin', 'Tin from Elam, by way of Eshnunna, for the bronze-smiths of Mari and the coast.', [
  ch('Buy all of it before the others hear', 'confidence', 55, 'The price at Mari doubled.', { valour: 2, plunder: 2 }, 'The price at Mari halved.', { cash: -2 }),
  safe('Buy what you can sell', 'A fair profit.', { plunder: 1 }),
]);
c('bb_harranum', 'toll', 'The Toll', 'A city on the river wants a tenth at the quay — and the king’s letter says you pay nothing.', [
  ch('Show the king’s letter and argue', 'confidence', 50, 'They let you through, with bad grace.', { valour: 2 }, 'They kept a tenth and the letter.', { cash: -1 }),
  safe('Pay it', 'Cheaper than a quarrel.', { cash: -1 }),
]);
c('bb_harranum', 'robbers', 'The Suteans', 'Nomads on the steppe road: forty of them, and your donkeys are slow.', [
  ch('Fight them off with the drivers', 'fitness', 55, 'They wanted easy pickings.', { valour: 3 }, 'They took two donkeys and a man.', { hp: -10, slain: 0.03 }),
  safe('Pay them to escort you', 'The best guards on the road are the robbers.', { cash: -1 }),
]);
c('bb_harranum', 'market', 'The Market at Mari', 'Cloth from Babylon is fashionable this year, and the palace’s buyer is in the market himself.', [
  ch('Sell to the palace, at the palace’s price', 'smarts', 50, 'The king’s steward paid in silver, at once.', { plunder: 2 }, 'The palace pays when the palace pleases.', {}),
  safe('Sell in the market, by the piece', 'Slow, and sure.', { plunder: 1 }),
]);
c('bb_harranum', 'river', 'The River', 'The boats coming down the Euphrates with the spring flood, loaded to the gunwales.', [
  ch('Run the rapids to be home first', 'confidence', 55, 'First home, and the best prices.', { valour: 2, plunder: 1 }, 'A boat overturned.', { hp: -6, cash: -1 }),
  safe('Wait for the water to fall', 'Late, and whole.', { valour: 1 }),
]);
c('bb_march', 'list', 'The List of the Troops', 'Your name read out from the tablet, your field checked against it, and the laputtum counting heads.', [
  ch('Answer smartly, armour on', 'discipline', 45, 'The laputtum noticed.', { valour: 1 }, 'Your spear was missing its point.', {}),
  safe('Answer', 'Present.', {}),
]);
c('bb_march', 'rations', 'The Rations', 'Bread and beer for the march, carried by donkeys — and the donkeys are behind.', [
  ch('Make your rations last', 'discipline', 50, 'You were never hungry.', { valour: 1 }, 'Hungry for three days.', { hp: -4 }),
  safe('Eat when you can', 'Some days more, some days less.', { hp: -2 }),
]);
c('bb_march', 'canal', 'The Canals', 'Every field cut by canals, every canal a moat, and the enemy has broken the dikes behind you.', [
  ch('Find a ford by night', 'smarts', 55, 'Over before dawn.', { valour: 2 }, 'Into the mud up to your waist.', { hp: -5 }),
  safe('Wait for the engineers to bridge it', 'Slow, but dry.', {}),
]);
c('bb_battle', 'siege', 'The Siege Ramp', 'Earth heaped against the wall, and a battering ram with a roof of hides being pushed up it.', [
  ch('Push the ram', 'fitness', 60, 'The wall cracked.', { valour: 3, plunder: 1 }, 'Boiling oil, or stones — you did not see which.', { hp: -14, slain: 0.05 }),
  safe('Carry earth for the ramp', 'Basket after basket.', { valour: 1 }),
]);
c('bb_battle', 'archers', 'The Archers', 'Arrows from the wall, and your shield-bearer beside you.', [
  ch('Shoot back from behind the big shields', 'skill', 55, 'The wall went quiet.', { valour: 2 }, 'An arrow in the arm.', { hp: -10 }),
  safe('Keep your head down', 'Nobody hit you.', {}),
]);
c('bb_battle', 'field', 'The Open Field', 'Spearmen in a line, axes, and the enemy king’s chariot coming at you behind its asses.', [
  ch('Hold the line', 'discipline', 60, 'They broke against you.', { valour: 3, plunder: 1 }, 'A wheel went over you.', { hp: -16, slain: 0.05 }),
  safe('Let the line hold you', 'You held.', { valour: 1 }),
]);
const bbnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('bb_named', id, title, text, choices);
bbnamed('uruk', 'Uruk and Isin', 'The great old cities of the south, held by Rim-Sin of Larsa.', [
  ch('Scale the walls of Uruk', 'confidence', 55, 'Uruk, the city of Gilgamesh, is the king’s.', { valour: 3, plunder: 2 }, 'Thrown down from the wall.', { hp: -12, slain: 0.03 }),
  safe('Take the villages around', 'The cities opened their gates.', { plunder: 1 }),
]);
bbnamed('rapiqum', 'Rapiqum', 'Up the Euphrates, a fortress between Babylon and the lands of Eshnunna.', [
  ch('Storm the gate', 'confidence', 55, 'Rapiqum is taken.', { valour: 3, plunder: 1 }, 'Wounded at the gate.', { hp: -12, slain: 0.03 }),
  safe('Blockade it', 'It surrendered.', { valour: 1 }),
]);
bbnamed('elam', 'The Army of Elam', 'The Elamites and their allies from Subartu, Gutium and Eshnunna, with Zimri-Lim’s men from Mari on your flank.', [
  ch('Break the Elamite centre', 'confidence', 60, 'The sukkalmah’s army is running for the mountains.', { valour: 4, plunder: 1 }, 'The Elamite archers found you.', { hp: -14, slain: 0.05 }),
  safe('Guard the baggage', 'The Elamites went home.', { valour: 1 }),
]);
bbnamed('larsa', 'Larsa', 'The siege of Larsa: six months, and old Rim-Sin behind the walls.', [
  ch('Dam the river to cut off the city’s water', 'smarts', 55, 'Larsa surrendered, and Rim-Sin was led out.', { valour: 4, plunder: 2 }, 'The dam broke and flooded the camp.', { hp: -6 }),
  safe('Hold the siege lines', 'Larsa fell.', { valour: 1, plunder: 1 }),
]);
bbnamed('eshnunna', 'Eshnunna', 'The armies of Eshnunna, Subartu and Gutium on the Tigris.', [
  ch('Ford the Tigris and attack', 'confidence', 60, 'They broke.', { valour: 3, plunder: 1 }, 'The river was deeper than it looked.', { hp: -12, slain: 0.04 }),
  safe('Hold the river line', 'They never crossed.', { valour: 1 }),
]);
bbnamed('mari', 'Mari', 'Mari: Zimri-Lim, who fought beside us against Elam, and his palace of three hundred rooms.', [
  ch('Be first into the palace', 'confidence', 55, 'You walked through the court of the palms, past the painted walls, into the archive.', { valour: 3, plunder: 2 }, 'His guard fought to the last.', { hp: -12, slain: 0.04 }),
  safe('Guard the prisoners', 'The scribes counted the tablets for the king.', { plunder: 1 }),
]);
bbnamed('subartu', 'Subartu', 'North into the hills, against the kings of Subartu and their mountain forts.', [
  ch('Climb to the fort by night', 'fitness', 60, 'The fort is taken.', { valour: 3, plunder: 1 }, 'You fell in the dark.', { hp: -12, slain: 0.03 }),
  safe('Burn the villages below', 'The kings submitted.', { plunder: 1 }),
]);
bbnamed('kassites', 'The Kassites', 'A people from the mountains of the east, with horses — and the king has sent you to drive them back.', [
  ch('Stand against their chariots', 'confidence', 60, 'They went back to the mountains. For now.', { valour: 3 }, 'A horse is faster than a man.', { hp: -14, slain: 0.04 }),
  safe('Hold the walls', 'They took the cattle and left.', { valour: 1 }),
]);
bbnamed('rimsin', 'The Revolt of the South', 'A new Rim-Sin in Larsa, and Ur, Uruk and Isin with him.', [
  ch('Storm Ur', 'confidence', 60, 'The walls of Ur are down.', { valour: 3, plunder: 2 }, 'Hit by a sling-stone.', { hp: -12, slain: 0.04 }),
  safe('Cut the canals that feed the cities', 'The cities starved into submission.', { valour: 1, plunder: 1 }),
]);
bbnamed('sealand', 'The Sealand', 'Into the marshes after Iluma-ilum: reeds taller than a man, and boats that know every channel.', [
  ch('Pursue them into the reeds', 'fitness', 60, 'You caught a raiding party, and lost the rest.', { valour: 3 }, 'They were waiting.', { hp: -14, slain: 0.05 }),
  safe('Hold the dry ground', 'The Sealanders melted away.', { valour: 1 }),
]);
bbnamed('tigris', 'The Dam on the Tigris', 'The king has dammed the Tigris to trap Iluma-ilum.', [
  ch('Hold the dam while the water rises', 'discipline', 55, 'The water rose. Iluma-ilum was not there.', { valour: 2 }, 'The dam gave way under you.', { hp: -12, slain: 0.03 }),
  safe('Watch the riverbank', 'Nothing came.', {}),
]);
bbnamed('hittites', 'The Hittites', 'Mursili’s army at the walls: iron-hard soldiers from the north, and the city gate not strong enough.', [
  ch('Hold the gate', 'confidence', 65, 'You held it for a day. Then they came over the wall behind you.', { valour: 4 }, 'You fell at the gate.', { hp: -18, slain: 0.08 }),
  safe('Get your family out through the canal gate', 'You lived. The city did not.', {}),
]);
bbnamed('alt', 'Battle', 'An enemy army across the canal, and the king’s order to attack.', [
  ch('Lead the charge', 'confidence', 55, 'The enemy broke.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Hold your place', 'The day was won.', { valour: 1 }),
]);
c('bb_after', 'booty', 'The Booty', 'Silver, cattle, captives and the enemy’s gods, counted by the scribes for the king.', [
  safe('Take your share', 'The king’s scribes counted it out.', { karma: 1 }),
  safe('Give a share to Marduk', 'The priests were grateful.', { karma: 2 }),
]);
c('bb_after', 'wounds', 'The Physician', 'An asu with a bronze lancet and a jar of salve — and a diviner who says it is the hand of a god.', [
  ch('Let the physician clean and bind it', 'fitness', 45, 'It healed.', { hp: 8 }, 'It festered.', { hp: -8 }),
  safe('Pray to Gula, the healer', 'It healed slowly.', { hp: 2 }),
]);
c('bb_after', 'home', 'Home', 'Back to your field and your house, and the barley ready to cut.', [
  safe('Straight home', 'Your family ran out to the gate.', { hap: 5 }),
  safe('To the tavern first', 'You told the story twenty times.', { hap: 3 }),
]);

// The Classic Maya: the milpa year, the painter's brush, and the raids for captives
c('my_kol', 'clear', 'Clearing the Forest', 'A new field: the big trees girdled and left to die, the small ones cut with a stone axe.', [
  ch('Clear a bigger field this year', 'fitness', 55, 'A field big enough for a good year and some to sell.', { valour: 2 }, 'Your axe broke, and so did your back.', { hp: -6 }),
  safe('Clear what you need', 'Enough.', { valour: 1 }),
]);
c('my_kol', 'burn', 'The Burning', 'The end of the dry season: the cut forest must burn hot and clean, or the weeds will win.', [
  ch('Wait for the right wind', 'smarts', 55, 'It burned to white ash — good soil.', { valour: 2 }, 'The wind turned and the fire got into the forest.', { hp: -4 }),
  safe('Burn it now', 'Patchy, but done.', { valour: 1 }),
]);
c('my_kol', 'plant', 'The First Rains', 'The daykeeper says plant on the day 8 Kawak. The clouds say tomorrow.', [
  ch('Trust the clouds', 'smarts', 50, 'The rain came that night, and the seed with it.', { valour: 3 }, 'Dry for another week; the birds ate the seed.', {}),
  safe('Trust the daykeeper', 'You planted on the right day, and hoped.', { valour: 1 }),
]);
c('my_kol', 'weeds', 'The Weeds', 'The second year of a field: the weeds come back twice as fast.', [
  ch('Weed every day before the heat', 'discipline', 55, 'The maize stood clean and tall.', { valour: 2 }, 'You fell behind, and the weeds took a row.', {}),
  safe('Weed when you can', 'A fair crop.', { valour: 1 }),
]);
c('my_kol', 'harvest', 'The Harvest', 'The maize bent over on the stalk to dry, and the parrots, the raccoons and the neighbours all watching it.', [
  ch('Sleep in the field to guard it', 'fitness', 50, 'Nothing stolen. The crib is full.', { valour: 3 }, 'The raccoons came anyway.', {}),
  safe('Bring it in quickly', 'Most of it, and dry.', { valour: 1 }),
]);
c('my_kol', 'rain', 'The Rain Ceremony', 'The old men want a ceremony for Chaak: a boy on each corner croaking like frogs, and balche to drink.', [
  ch('Give your best turkey for it', 'confidence', 45, 'It rained three days later. You are sure it was the turkey.', { valour: 2 }, 'It did not rain. They blamed your turkey.', {}),
  safe('Give some maize', 'You did your part.', { valour: 1 }),
]);
c('my_tzib', 'cup', 'The Cup', 'A drinking cup for cacao, for a lord’s feast: a cream slip, and a scene of the court in red and black.', [
  ch('Paint the lord himself on his throne', 'skill', 55, 'He saw himself and laughed, and gave you a second cup to paint.', { valour: 3 }, 'He did not like his nose.', {}),
  safe('Paint the gods instead', 'Safe, and beautiful.', { valour: 1 }),
]);
c('my_tzib', 'rim', 'The Rim Text', 'Around the rim: the dedication — “his drinking cup for cacao” — and the lord’s titles, all of them.', [
  ch('Write every title, and the lord’s ancestors too', 'smarts', 55, 'Every glyph perfect.', { valour: 3 }, 'You left out a title. He noticed.', {}),
  safe('Write the short form', 'Correct, and quick.', { valour: 1 }),
]);
c('my_tzib', 'book', 'The Book', 'A book of bark paper folded like a screen, coated with plaster: the movements of Venus, the days for the rains, the old prophecies.', [
  ch('Recalculate the Venus table yourself', 'smarts', 60, 'Out by less than a day in a hundred years.', { valour: 4 }, 'Out by a month. Start again.', {}),
  safe('Copy the old book exactly', 'Errors and all.', { valour: 1 }),
]);
c('my_tzib', 'colours', 'The Colours', 'Black from soot, red from hematite — and Maya blue, made from indigo and a white clay, burned together with copal.', [
  ch('Make the blue yourself', 'skill', 55, 'It will never fade.', { valour: 3 }, 'Grey. Wasted.', {}),
  safe('Use the blue you have', 'Enough for the sky.', { valour: 1 }),
]);
c('my_tzib', 'rival', 'The Rival', 'A painter from Naranjo’s workshops is at court, and the lords are comparing.', [
  ch('Paint against him, the same scene', 'confidence', 60, 'The lords chose yours.', { valour: 3 }, 'They chose his.', { hap: -3 }),
  safe('Paint something else', 'Nobody compared.', { valour: 1 }),
]);
c('my_tzib', 'signature', 'The Signature', 'The best painters sign: “the writing of…” — but only the best, and only with the lord’s leave.', [
  ch('Ask the lord for leave to sign', 'confidence', 50, 'He said yes.', { valour: 2 }, 'He said a scribe signs nothing.', {}),
  safe('Leave it unsigned', 'Like most.', { valour: 1 }),
]);
c('my_march', 'night', 'The Night March', 'Through the forest by trails you know, to reach their fields by dawn.', [
  ch('Lead the way in the dark', 'smarts', 50, 'At their fields by first light.', { valour: 2 }, 'Lost until noon.', {}),
  safe('Follow', 'You arrived.', { hp: -1 }),
]);
c('my_march', 'days', 'The Right Day', 'The daykeepers have chosen the day to attack — when the evening star rises, they say.', [
  ch('Wait for the sign', 'discipline', 50, 'The star rose, and you went in.', { valour: 1 }, 'You moved too soon.', {}),
  safe('Do as you are told', 'The day came.', {}),
]);
c('my_march', 'drums', 'The War Drums', 'Trumpets of conch and gourd, drums of turtle shell, and everyone painted for war.', [
  ch('Paint yourself as a jaguar', 'confidence', 50, 'You felt like one.', { valour: 1 }, 'You looked like a cat.', {}),
  safe('Paint yourself black', 'Like everyone.', {}),
]);
c('my_battle', 'capture', 'The Captive', 'The enemy line is breaking. A lord in a jade necklace is trying to get away.', [
  ch('Go after him, alone', 'fitness', 60, 'You have him by the hair.', { valour: 4, plunder: 1 }, 'He turned and fought.', { hp: -14, slain: 0.05 }),
  safe('Hold the line', 'The others ran.', { valour: 1 }),
]);
c('my_battle', 'atlatl', 'The Darts', 'A storm of atlatl darts, and your cotton armour soaked in brine to stop them.', [
  ch('Charge through them', 'confidence', 60, 'Through, and into them with the spear.', { valour: 3 }, 'A dart in the thigh.', { hp: -12, slain: 0.03 }),
  safe('Keep your shield up', 'You were not hit.', { valour: 1 }),
]);
c('my_battle', 'god', 'The War God', 'The enemy’s god is carried into battle on a litter — a giant jaguar, or a serpent — and if it falls, they will run.', [
  ch('Fight your way to the litter', 'confidence', 65, 'It fell. They ran.', { valour: 4, plunder: 2 }, 'Its bearers fought like jaguars.', { hp: -16, slain: 0.06 }),
  safe('Fight the men in front of you', 'You held.', { valour: 1 }),
]);
const mynamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('my_named', id, title, text, choices);
mynamed('calakmul', 'The Snake', 'The army of Calakmul and its king, Yuknoom Yich’aak K’ahk’, carried on his litter with its giant god.', [
  ch('Fight for the litter', 'confidence', 60, 'The litter and its god are ours. Tikal is Tikal again.', { valour: 4, plunder: 2 }, 'Calakmul’s guards were their best men.', { hp: -16, slain: 0.06 }),
  safe('Hold your place in the line', 'The Snake’s army broke.', { valour: 1, plunder: 1 }),
]);
mynamed('dospilas', 'Dos Pilas', 'The king’s rebel kinsmen of Dos Pilas, on ground they know.', [
  ch('Press the attack', 'confidence', 60, 'You held your ground, at least.', { valour: 3 }, 'They were waiting.', { hp: -14, slain: 0.05 }),
  safe('Cover the retreat', 'You brought your men home.', { valour: 1 }),
]);
mynamed('elperu', 'El Perú', 'Waka’, El Perú, on the river to the west — the Snake’s ally, and its war palanquin.', [
  ch('Storm the palace', 'confidence', 60, 'The palanquin is ours.', { valour: 4, plunder: 2 }, 'Spears from the palace roof.', { hp: -14, slain: 0.05 }),
  safe('Take the market', 'Salt, cloth and captives.', { plunder: 1 }),
]);
mynamed('naranjo', 'Naranjo', 'Naranjo, the Snake’s last ally near us, and its king in his jaguar litter.', [
  ch('Go for the king himself', 'confidence', 65, 'The king of Naranjo is a captive. His litter will be carved in the king’s new temple.', { valour: 4, plunder: 2 }, 'His guard cut you down.', { hp: -16, slain: 0.06 }),
  safe('Burn the outlying houses', 'The city surrendered.', { valour: 1, plunder: 1 }),
]);
mynamed('alt', 'The Raid', 'A neighbouring city, its fields at dawn, and its warriors coming out to meet you.', [
  ch('Go for a captive', 'confidence', 55, 'A good morning’s work.', { valour: 3, plunder: 1 }, 'They were more than you expected.', { hp: -14, slain: 0.04 }),
  safe('Burn the fields and go', 'They will be hungry this year.', { valour: 1 }),
]);
c('my_after', 'captives', 'The Captives', 'The captives led home naked, paper in their ears, to be shown in the plaza.', [
  safe('Give your captive to the king', 'The king was pleased.', { karma: -1 }),
  safe('Keep your captive as a servant', 'He works in your milpa now.', {}),
]);
c('my_after', 'wounds', 'The Healer', 'A healer with herbs, a sweat-bath, and prayers to the old gods.', [
  ch('Let her cut and clean it', 'fitness', 45, 'It healed.', { hp: 8 }, 'It festered.', { hp: -8 }),
  safe('The sweat-bath and herbs', 'It healed slowly.', { hp: 2 }),
]);
c('my_after', 'home', 'Home', 'Back through the forest, and the temples standing up out of it like mountains.', [
  safe('Straight home', 'Your family was in the doorway.', { hap: 5 }),
  safe('To the plaza first, to be seen', 'Everyone saw.', { hap: 3 }),
]);

// Bombay: the mill shift, the film studio, and the movement
c('bo_girni', 'siren', 'The Siren', 'Half past five: the mill sirens across Parel, one after another, and the lanes full of people running.', [
  ch('Run, and be through the gate before it shuts', 'fitness', 50, 'Through, with a second to spare.', { valour: 2 }, 'The gate shut in your face: a day’s wage lost, and a fine.', { cash: -1 }),
  safe('Walk — the jobber knows you', 'He let you in, and will remember it.', { valour: 1 }),
]);
c('bo_girni', 'jobber', 'The Jobber', 'The jobber wants his cut this month — and a little extra for his daughter’s wedding.', [
  ch('Refuse, and dare him to replace you', 'confidence', 55, 'He backed down. Your looms are your looms.', { valour: 3 }, 'You are a badli now — a substitute, waiting at the gate each morning.', { cash: -2 }),
  safe('Pay it', 'Everyone pays.', { cash: -1 }),
]);
c('bo_girni', 'dust', 'The Dust', 'Cotton fluff in the air so thick you can see it, the windows shut to keep the humidity in, and a hundred degrees.', [
  ch('Keep working at full speed', 'fitness', 55, 'A full day’s pieces.', { valour: 2, hp: -3 }, 'You fainted by the frame.', { hp: -8 }),
  safe('Tie a cloth over your mouth and slow down', 'Fewer pieces, and you can still breathe.', { valour: 1 }),
]);
c('bo_girni', 'speedup', 'The Efficiency Scheme', 'The new manager wants each weaver to work three looms instead of two — for the same pay.', [
  ch('Speak up for the shed', 'confidence', 55, 'The shed stood with you, and the scheme was dropped — for now.', { valour: 3 }, 'You are marked as a troublemaker.', {}),
  safe('Work the three looms', 'Exhausting.', { hp: -4, valour: 1 }),
]);
c('bo_girni', 'belt', 'The Belting', 'A drive belt has come off its pulley overhead, flapping like a whip.', [
  ch('Stop the shaft and refit it', 'skill', 55, 'Fixed, and the mistri nodded at you.', { valour: 3 }, 'It caught your arm.', { hp: -12, injury: 'brokenarm' }),
  safe('Shout for the mistri', 'He fixed it, slowly.', { valour: 1 }),
]);
c('bo_girni', 'gymkhana', 'After the Shift', 'The akhada for wrestling, the bhajan mandal, the toddy shop — or the union meeting in the chawl courtyard.', [
  ch('Go to the union meeting', 'confidence', 45, 'You spoke, and people listened.', { valour: 2 }, 'Somebody told the jobber you were there.', {}),
  safe('The akhada', 'An hour of wrestling, and a good sleep.', { hap: 3 }),
]);
c('bo_studio', 'stunt', 'The Stunt', 'The director wants you on the roof of a moving train, fighting a man in a mask.', [
  ch('Do it yourself', 'fitness', 60, 'The audience will scream. The director kissed you.', { valour: 4 }, 'You fell off the train.', { hp: -14, injury: 'brokenleg' }),
  safe('Use a double', 'Nobody will know. Probably.', { valour: 1 }),
]);
c('bo_studio', 'song', 'The Song', 'Seven songs in this picture, and you must sing — or mime to someone who can.', [
  ch('Sing it yourself', 'confidence', 55, 'Everyone in Girgaum is humming it.', { valour: 3 }, 'They dubbed you, and everyone knew.', {}),
  safe('Mime to the playback', 'It sounds lovely. Not your voice, but lovely.', { valour: 1 }),
]);
c('bo_studio', 'censor', 'The Censor', 'The Board of Film Censors does not like the scene where the hero tears down a British flag.', [
  ch('Make it a pirate flag instead, and keep the meaning', 'smarts', 55, 'The censors passed it. The audience understood.', { valour: 3 }, 'They cut the whole reel.', {}),
  safe('Cut the scene', 'Safer.', {}),
]);
c('bo_studio', 'director', 'The Director', 'A temper, a cane, and a vision — and a scene he has shot fourteen times.', [
  ch('Give him what he wants on the fifteenth', 'discipline', 55, 'He shouted “OK!” and walked off.', { valour: 2 }, 'Twenty-two takes.', { hp: -2 }),
  safe('Argue', 'He fired you, then rehired you after lunch.', {}),
]);
c('bo_studio', 'premiere', 'The Premiere', 'Opening night: garlands, a band, and the hall full.', [
  ch('Stand in the lobby and greet them', 'looks', 50, 'They mobbed you.', { valour: 3, fame: 1 }, 'They did not recognise you.', {}),
  safe('Watch from the back', 'They laughed and cried in the right places.', { valour: 1 }),
]);
c('bo_studio', 'talkie', 'The Microphone', 'Sound has come. The microphone is hidden in a flower pot, and every word you say must be heard.', [
  ch('Learn to speak for the microphone', 'smarts', 55, 'Your voice was made for it.', { valour: 3 }, 'You mumbled, and the sound man despaired.', {}),
  safe('Shout', 'Loud, at least.', { valour: 1 }),
]);
c('bo_march', 'procession', 'The Procession', 'Khadi caps, the tricolour, and a song — down Girgaum Road to Chowpatty.', [
  ch('Carry the flag at the front', 'confidence', 55, 'The crowd cheered all the way.', { valour: 2 }, 'A policeman took the flag, and your name.', {}),
  safe('March in the middle', 'Ten thousand strong.', { valour: 1 }),
]);
c('bo_march', 'picket', 'The Picket', 'A foreign-cloth shop in Kalbadevi, and a line of volunteers at its door, politely asking customers not to go in.', [
  ch('Stand at the door all day', 'discipline', 55, 'Not one customer went in.', { valour: 3 }, 'The shopkeeper called the police.', {}),
  safe('Hand out leaflets in the street', 'People took them.', { valour: 1 }),
]);
c('bo_march', 'charkha', 'The Spinning Wheel', 'Every volunteer spins: a little cotton every day, for khadi.', [
  ch('Spin your quota before dawn', 'discipline', 50, 'Your yarn was even and fine.', { valour: 1 }, 'Knots.', {}),
  safe('Buy khadi instead', 'Still swadeshi.', {}),
]);
c('bo_clash', 'lathi', 'The Lathi Charge', 'The police in a line, bamboo lathis shod with brass, and the order to disperse.', [
  ch('Sit down and do not move', 'confidence', 60, 'They beat you, and you did not move. The photographers were there.', { valour: 4, hp: -8 }, 'Your skull was split.', { hp: -16, slain: 0.03 }),
  safe('Fall back in order', 'Nobody ran.', { valour: 1 }),
]);
c('bo_clash', 'arrest', 'The Arrest', 'A police van at the end of the lane, and an inspector with a list.', [
  ch('Court arrest — offer your wrists', 'confidence', 50, 'You went to jail singing.', { valour: 3 }, 'They beat you first.', { hp: -6, valour: 2 }),
  safe('Slip away through the chawl', 'You will be needed tomorrow.', {}),
]);
c('bo_clash', 'firing', 'The Firing', 'Stones thrown at the police, and the police reaching for their rifles.', [
  ch('Stand in front of the crowd and calm it', 'confidence', 60, 'The crowd sat down. The rifles were lowered.', { valour: 4 }, 'They fired.', { hp: -18, slain: 0.06 }),
  safe('Get the women and children out', 'Everyone you could reach was safe.', { valour: 2 }),
]);
const bonamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('bo_named', id, title, text, choices);
bonamed('swadeshi', 'Swadeshi', 'Bengal partitioned, and the answer is to buy Indian: Bombay cloth, Bombay matches, Bombay soap.', [
  ch('Organise a boycott of your street’s foreign-cloth shop', 'smarts', 50, 'The shopkeeper has switched to mill cloth from Parel.', { valour: 3 }, 'He called you a hooligan.', {}),
  safe('Buy swadeshi yourself', 'Coarse, and proud of it.', { valour: 1 }),
]);
bonamed('tilak', 'The Tilak Strike', 'Tilak sentenced to Mandalay, and the mills of Girangaon walking out — six days, and the army in the streets.', [
  ch('Keep your mill out', 'confidence', 60, 'Not one loom turned for six days.', { valour: 4 }, 'The soldiers fired in Parel.', { hp: -14, slain: 0.04 }),
  safe('Stay out, and stay home', 'Six days without a wage.', { valour: 1 }),
]);
bonamed('rowlatt', 'The Hartal', 'Gandhi’s first all-India hartal: shops shut, mills idle, and a meeting at Chowpatty at dawn.', [
  ch('Speak at the meeting', 'confidence', 55, 'They heard you at the back.', { valour: 3 }, 'Nobody heard you over the sea.', {}),
  safe('Fast and pray, as Gandhi asked', 'The whole city was silent.', { valour: 1 }),
]);
bonamed('noncoop', 'Non-cooperation', 'Leave the government schools, the courts, the councils; burn foreign cloth; spin.', [
  ch('Throw your foreign clothes on the bonfire', 'confidence', 45, 'Your best English suit, on the pile.', { valour: 3, cash: -1 }, 'Your mother pulled it out.', {}),
  safe('Picket a liquor shop', 'They closed early.', { valour: 1 }),
]);
bonamed('salt', 'The Salt Pans', 'At Wadala, thousands of volunteers walking into the government salt pans to scoop up salt in their hands — and the police waiting.', [
  ch('Walk into the pans', 'confidence', 60, 'A handful of salt, and you were beaten for it. It was worth it.', { valour: 4, hp: -6 }, 'Beaten down before you reached the salt.', { hp: -14, slain: 0.03 }),
  safe('Sell the contraband salt in the streets', 'Everyone bought a pinch.', { valour: 2 }),
]);
bonamed('civil', 'Civil Disobedience', 'Gandhi back in jail, the Congress banned, and flags hoisted on the Esplanade every morning for the police to tear down.', [
  ch('Hoist the flag at dawn', 'confidence', 55, 'It flew for an hour.', { valour: 3 }, 'Arrested at the pole.', {}),
  safe('Print the banned bulletin', 'A cyclostyle machine in a back room.', { valour: 2 }),
]);
bonamed('quit', 'Quit India', 'The leaders arrested in the night, and the city answering: trams stopped, telegraph wires cut, the mills shut.', [
  ch('Hoist the flag at Gowalia Tank', 'confidence', 60, 'Aruna Asaf Ali raised it, and you were beside her.', { valour: 4 }, 'Tear gas, and the lathis.', { hp: -14, slain: 0.04 }),
  safe('Carry messages for the underground', 'The secret Congress Radio was broadcasting from a flat somewhere in the city.', { valour: 2 }),
]);
bonamed('mutiny', 'The Naval Mutiny', 'The ratings of HMIS Talwar and the ships in the harbour, and the whole of Girangaon out in support.', [
  ch('Take food to the sailors at the docks', 'confidence', 55, 'They waved the tricolour back at you.', { valour: 3 }, 'The army had orders to fire.', { hp: -14, slain: 0.05 }),
  safe('Keep the mills shut in solidarity', 'Not a loom turned.', { valour: 1 }),
]);
bonamed('alt', 'The Campaign', 'A procession, a picket and a meeting — and the police at the end of the road.', [
  ch('Lead from the front', 'confidence', 55, 'The government backed down.', { valour: 3 }, 'Arrested.', { hp: -4 }),
  safe('March with the others', 'You were counted.', { valour: 1 }),
]);
c('bo_after', 'jail', 'Yerawada', 'Prison clothes, a cell with twenty others, and political classes every evening.', [
  safe('Learn to spin, and read', 'You came out better read than you went in.', { karma: 1 }),
  safe('Go on hunger strike for better food', 'The food improved.', { hp: -4, karma: 1 }),
]);
c('bo_after', 'hospital', 'The Hospital', 'A volunteer first-aid post in a school, the doctors working for nothing.', [
  ch('Let them stitch it', 'fitness', 45, 'It healed.', { hp: 8 }, 'It took weeks.', { hp: -4 }),
  safe('Rest at home', 'Slowly.', { hp: 2 }),
]);
c('bo_after', 'home', 'Home', 'Back to the chawl, and the neighbours all wanting to hear.', [
  safe('Tell them everything', 'The whole gallery listened.', { hap: 5 }),
  safe('Sleep', 'Twelve hours.', { hap: 3 }),
]);

// Heian-kyō: the poetry contest, kemari, and the warriors' wars
c('hn_utaawase', 'topic', 'The Topic', 'The topic is announced: “The cuckoo heard at dawn.” You have until the incense burns down.', [
  ch('Allude to an old poem in the Kokinshū', 'smarts', 55, 'The judge caught the allusion and smiled.', { valour: 3 }, 'Nobody caught it. Or they caught it and thought it clumsy.', {}),
  safe('Write what you hear', 'Plain, and true.', { valour: 1 }),
]);
c('hn_utaawase', 'opponent', 'The Opponent', 'Your opponent on the Right is a Major Counsellor’s son, and his poem is very good.', [
  ch('Answer his image with a better one', 'smarts', 60, 'The Left cheered.', { valour: 3 }, 'The Right cheered louder.', {}),
  safe('Praise his poem graciously', 'Everyone noticed your manners.', { valour: 1 }),
]);
c('hn_utaawase', 'judge', 'The Judge', 'The judge is reading his verdict aloud, and he does not like your third line.', [
  ch('Defend it with a precedent', 'confidence', 55, 'He conceded. A draw.', { valour: 2 }, 'He did not concede.', { hap: -2 }),
  safe('Bow', 'A gentleman does not argue.', { valour: 1 }),
]);
c('hn_utaawase', 'hand', 'The Hand', 'The poems are copied out to be judged — and your calligraphy will be seen by everyone.', [
  ch('Write it in a flowing grass hand', 'skill', 55, 'Ladies asked to keep the paper.', { valour: 2 }, 'A blot.', {}),
  safe('Write it carefully', 'Neat.', { valour: 1 }),
]);
c('hn_utaawase', 'sleeves', 'The Sleeves', 'The ladies are watching from behind the blinds, their sleeves arranged to show under the hem — twelve colours, layered.', [
  ch('Address a poem to the blinds', 'confidence', 50, 'A sleeve moved. A reply came out on a fan.', { valour: 2 }, 'Silence behind the blinds. Then laughter.', {}),
  safe('Keep to the contest', 'Proper.', {}),
]);
c('hn_utaawase', 'moon', 'The Moon', 'Late in the evening, the moon over the garden pond, and one more round: “Love never spoken.”', [
  ch('Write a poem that could be about the moon or about someone', 'smarts', 60, 'Everyone wondered who it was about.', { valour: 4 }, 'Everyone knew who it was about.', { hap: -3 }),
  safe('Write about the moon', 'Lovely, and safe.', { valour: 1 }),
]);
c('hn_kemari', 'ball', 'The Ball', 'The deerskin ball, the four trees — cherry, willow, maple, pine — and eight players in a circle.', [
  ch('Kick it high and true', 'fitness', 55, 'It rose straight up and fell to the next man’s foot.', { valour: 2 }, 'Into the pond.', {}),
  safe('Keep it low and safe', 'Not pretty, but it stayed up.', { valour: 1 }),
]);
c('hn_kemari', 'cry', 'The Cry', 'Each kick with a cry — “ari!”, “ya!”, “ō!” — and the rhythm must never break.', [
  ch('Keep the rhythm for the whole circle', 'discipline', 55, 'Forty kicks, perfect time.', { valour: 2 }, 'You shouted on the wrong beat.', {}),
  safe('Just kick', 'Fine.', { valour: 1 }),
]);
c('hn_kemari', 'wind', 'The Wind', 'A gust off the eastern hills, and the ball drifting toward the cherry tree.', [
  ch('Chase it into the branches', 'fitness', 60, 'You saved it with your heel. The host applauded.', { valour: 3 }, 'You tore your trousers and the ball fell.', {}),
  safe('Let the man by the tree take it', 'He did.', { valour: 1 }),
]);
c('hn_kemari', 'rank', 'The Great Man', 'A Minister has joined the game. He is not very good.', [
  ch('Pass to him so gently he cannot miss', 'smarts', 55, 'He kicked it well. He was delighted. He will remember you.', { valour: 3 }, 'He missed anyway, and looked at you.', {}),
  safe('Play as usual', 'He missed. Nobody said anything.', {}),
]);
c('hn_kemari', 'robes', 'The Robes', 'You are playing in court robes, with sleeves to the ground and a tall hat.', [
  ch('Play with your sleeves tied back', 'fitness', 50, 'Free to move.', { valour: 2 }, 'Your hat fell off.', { hap: -2 }),
  safe('Play as you are', 'Dignified, and slow.', { valour: 1 }),
]);
c('hn_kemari', 'count', 'The Count', 'The host is counting aloud: eighty, eighty-one…', [
  ch('Take every hard ball yourself', 'confidence', 60, 'A hundred! The ball never touched the ground.', { valour: 4 }, 'You lunged and it fell at ninety.', {}),
  safe('Trust the others', 'It fell at eighty-five.', { valour: 1 }),
]);
c('hn_march', 'road', 'The Road North', 'The Tōsandō road, a month on horseback, and the mountains closing in.', [
  ch('Ride ahead with the scouts', 'fitness', 50, 'You found the river crossing.', { valour: 2 }, 'You found an ambush.', { hp: -8 }),
  safe('Keep with the column', 'Long days.', { hp: -2 }),
]);
c('hn_march', 'snow', 'The Snow', 'Winter in the north: snow to the horses’ bellies, and no rice coming up from the south.', [
  ch('Keep your men together', 'discipline', 55, 'Not one lost.', { valour: 2 }, 'Two men froze in the night.', { hp: -4 }),
  safe('Huddle in the stockade', 'Cold, and alive.', { hp: -3 }),
]);
c('hn_march', 'oath', 'The Oath', 'Your lord asks the warriors to swear on their swords.', [
  ch('Swear first, and loudest', 'confidence', 45, 'Your lord noticed.', { valour: 1 }, 'You fumbled the words.', {}),
  safe('Swear with the others', 'Done.', {}),
]);
c('hn_battle', 'archery', 'The Archery Duel', 'An enemy warrior rides out and calls his name and his ancestors’ names, and challenges any man to shoot with him.', [
  ch('Ride out and answer him', 'skill', 60, 'Your arrow found the gap in his armour.', { valour: 4, plunder: 1 }, 'His found yours.', { hp: -14, slain: 0.05 }),
  safe('Let an older man answer', 'He won.', { valour: 1 }),
]);
c('hn_battle', 'stockade', 'The Stockade', 'A palisade on a hill, a ditch, and arrows from the towers.', [
  ch('Fire the palisade', 'confidence', 60, 'It burned, and they came out.', { valour: 3, plunder: 1 }, 'Rocks from the tower.', { hp: -12, slain: 0.04 }),
  safe('Shoot at the towers', 'They kept their heads down.', { valour: 1 }),
]);
c('hn_battle', 'charge', 'The Charge', 'Mounted bowmen against mounted bowmen, wheeling and shooting.', [
  ch('Close and grapple', 'fitness', 60, 'You took his head.', { valour: 4, plunder: 1 }, 'Pulled from your horse.', { hp: -16, slain: 0.05 }),
  safe('Shoot from a distance', 'Arrows, and more arrows.', { valour: 1 }),
]);
const hnnamed = (id: string, title: string, text: string, choices: ShiftChoice[]) => c('hn_named', id, title, text, choices);
hnnamed('toi', 'The Pirates', 'Fifty ships of the Toi off the coast of Chikuzen, and the warriors of Dazaifu on the shore.', [
  ch('Shoot into the landing boats', 'skill', 55, 'They turned back to their ships.', { valour: 3, plunder: 1 }, 'They came ashore anyway.', { hp: -12, slain: 0.03 }),
  safe('Guard the villages', 'The captives you could save, you saved.', { valour: 1 }),
]);
hnnamed('tadatsune', 'Tadatsune', 'Taira no Tadatsune in the marshes of the Bōsō peninsula, where no army can follow.', [
  ch('Ride into the marshes after him', 'confidence', 60, 'You found his camp, empty.', { valour: 2 }, 'The marsh took your horse.', { hp: -10 }),
  safe('Burn the rice he needs', 'The province starved. So did he.', { valour: 1, karma: -1 }),
]);
hnnamed('kawasaki', 'Kawasaki', 'Yoriyoshi’s army against the Abe in a blizzard, at Kawasaki.', [
  ch('Stand by Yoriyoshi and his son Yoshiie', 'confidence', 65, 'Six men brought them out alive. You were one.', { valour: 4 }, 'The snow, and the Abe archers.', { hp: -18, slain: 0.08 }),
  safe('Fall back in order', 'Most of the army was lost. You were not.', { valour: 1 }),
]);
hnnamed('kuriyagawa', 'Kuriyagawa', 'The Abe stockade at Kuriyagawa, on its river, and the Kiyohara riding with you.', [
  ch('Dam the river and fire the stockade', 'smarts', 55, 'The stockade burned. The Abe are finished.', { valour: 4, plunder: 2 }, 'The defenders sallied out.', { hp: -14, slain: 0.05 }),
  safe('Hold the river bank', 'Nobody escaped your way.', { valour: 1, plunder: 1 }),
]);
hnnamed('numa', 'Numa', 'Yoshiie’s first attempt on the Kiyohara at Numa, as winter comes.', [
  ch('Assault the stockade', 'confidence', 60, 'You reached the wall, and had to fall back.', { valour: 3 }, 'The cold was worse than the arrows.', { hp: -14, slain: 0.04 }),
  safe('Hold the siege lines', 'The army withdrew in the snow.', { hp: -4 }),
]);
hnnamed('kanazawa', 'Kanazawa', 'The Kiyohara stockade at Kanazawa: a long siege, and Yoshiie reading the flight of wild geese for an ambush.', [
  ch('Spring the ambush the geese warned of', 'smarts', 60, 'The ambushers were taken. Kanazawa fell.', { valour: 4, plunder: 2 }, 'You walked into it.', { hp: -14, slain: 0.05 }),
  safe('Starve the stockade out', 'It fell in the snow.', { valour: 1, plunder: 1 }),
]);
hnnamed('alt', 'Battle', 'An enemy band, and your lord’s order to ride.', [
  ch('Ride at their leader', 'confidence', 55, 'Their leader fell.', { valour: 3, plunder: 1 }, 'You were wounded.', { hp: -14, slain: 0.04 }),
  safe('Shoot from your place', 'The day was won.', { valour: 1 }),
]);
c('hn_after', 'heads', 'The Heads', 'The enemy’s heads displayed for your lord, each with a label of who took it.', [
  safe('Claim only what you took', 'Your lord trusts you.', { karma: 1 }),
  safe('Claim a head you did not take', 'Nobody argued. Yet.', { karma: -2 }),
]);
c('hn_after', 'wounds', 'The Wound', 'An arrow wound, and a priest who says a spirit is keeping it from healing.', [
  ch('Have it cleaned and dressed', 'fitness', 45, 'It healed.', { hp: 8 }, 'It festered.', { hp: -8 }),
  safe('Pay for a rite', 'It healed slowly.', { hp: 2 }),
]);
c('hn_after', 'home', 'Home', 'Back east, to your own house and your own horses.', [
  safe('Straight home', 'Your family met you at the gate.', { hap: 5 }),
  safe('Stop at the capital to see the sights', 'The capital people laughed at your accent.', { hap: 2 }),
]);

export const SHIFT_CARDS: readonly ShiftCard[] = ALL;
const BY_ID = new Map(ALL.map((x) => [x.id, x]));
export function shiftCard(id: string): ShiftCard | undefined { return BY_ID.get(id); }
export function deckCards(deck: string): ShiftCard[] { return ALL.filter((x) => x.deck === deck); }

/** Which decks a job draws from (the first deck is the main one). */
const BY_TRACK: Record<string, string[]> = {
  physician: ['med'], surgeon: ['med'], nurse: ['med'], midwife: ['med'], paramedic: ['med', 'fire'], careworker: ['med', 'care'], psychiatrist: ['med', 'care'],
  dentist: ['med', 'service'], vet: ['outdoors', 'med'], pharmacist: ['med', 'shop'], physio: ['med', 'care'], radiographer: ['med', 'office'], optometrist: ['med', 'shop'],
  hygienist: ['med', 'service'], dietitian: ['care', 'office'], ot: ['care', 'med'], psychologist: ['care', 'office'], medresearch: ['science', 'med'],
  police: ['police'], detective: ['police'], corrections: ['police'], security: ['police', 'shop'], firefighter: ['fire'], dispatcher: ['fire', 'office'],
  forensic: ['science', 'police'], intel: ['office', 'police'], spy: ['police', 'office'], lifeguard: ['fire'],
  lawyer: ['law'], defender: ['law'], prosecutor: ['law'], judge: ['law'], paralegal: ['law', 'office'], civilservant: ['office'], diplomat: ['office'], urbanplanner: ['office', 'science'],
  chef: ['kitchen'], chefceleb: ['kitchen'], baker: ['kitchen'], fastfood: ['kitchen', 'service'], barista: ['service', 'kitchen'], waiter: ['service', 'kitchen'], bartender: ['service'],
  sommelier: ['service'], hotel: ['service', 'office'], hairdresser: ['service'], tourguide: ['service', 'outdoors'], eventplanner: ['office', 'service'], cleaner: ['service', 'trades'],
  retail: ['shop'], grocer: ['shop'], cinema: ['shop', 'service'], carwash: ['trades', 'service'], courier: ['transport'], newspaper: ['transport'], dogwalker: ['outdoors'],
  babysitter: ['care'], tutor: ['teach'], esports: ['esports'],
  kitchenporter: ['kitchen'], caddie: ['outdoors'], farmhand: ['outdoors'], callcentre: ['office', 'shop'], petsitter: ['outdoors', 'care'], swimteacher: ['teach', 'fire'], referee: ['outdoors'],
  rideshare: ['transport'], fooddelivery: ['transport'], invigilator: ['teach'], lunchsupervisor: ['teach', 'care'],
  hospitaladmin: ['office', 'med'], massage: ['service'], vetnurse: ['outdoors', 'med'], labscientist: ['science', 'med'], pharmtech: ['med', 'shop'],
  archaeologist: ['science', 'outdoors'], surveyor: ['outdoors', 'science'], receptionist: ['office', 'service'], customerservice: ['office', 'shop'],
  immigration: ['office', 'police'], customs: ['police', 'office'], bailiff: ['police'], probation: ['care', 'law'], councilofficer: ['office'],
  coastguard: ['fire'], fireinvestigator: ['fire', 'science'], emergencyplanner: ['office', 'fire'],
  jeweller: ['trades', 'shop'], watchmaker: ['trades', 'shop'], tailor: ['trades', 'shop'], cobbler: ['trades', 'shop'], pianotuner: ['trades', 'service'],
  deckhand: ['transport', 'outdoors'], florist: ['creative', 'shop'],
  butcher: ['kitchen', 'shop'], fishmonger: ['shop', 'kitchen'], housekeeper: ['service'], concierge: ['service'], barber: ['service'], nailtech: ['service'], spa: ['service'],
  personalshopper: ['shop'], merchandiser: ['shop', 'creative'], pastry: ['kitchen'], catering: ['kitchen', 'service'], travelagent: ['shop', 'office'],
  drivinginstructor: ['teach', 'transport'], funeral: ['care', 'office'],
  teacher: ['teach'], ta: ['teach'], nursery: ['teach', 'care'], professor: ['teach', 'science'], librarian: ['office', 'teach'],
  streamer: ['creative'], model: ['creative'], newsanchor: ['creative', 'office'], journalist: ['creative', 'office'],
};
const BY_FAMILY: Record<string, string[]> = {
  health: ['med'], safety: ['police'], law: ['law', 'office'], hospitality: ['service', 'kitchen'], business: ['office'], tech: ['tech', 'office'], science: ['science', 'office'],
  trades: ['trades'], transport: ['transport'], creative: ['creative'], outdoors: ['outdoors'], education: ['teach'], military: ['military'], care: ['care'], starter: ['service', 'shop'],
};
export function decksFor(trackId: string, family: string): string[] {
  return BY_TRACK[trackId] ?? BY_FAMILY[family] ?? ['office'];
}
export const DECK_EMOJI: Record<string, string> = {
  hn_utaawase: '🖌️', hn_kemari: '⚽', hn_march: '🏹', hn_battle: '🐎', hn_named: '⛩️', hn_after: '🔥',
  bo_girni: '🏭', bo_studio: '🎬', bo_march: '🇮🇳', bo_clash: '🛡️', bo_named: '✊', bo_after: '🕊️',
  my_kol: '🌽', my_tzib: '🖌️', my_march: '🐆', my_battle: '🗡️', my_named: '🛡️', my_after: '🔥',
  bb_edubba: '📜', bb_harranum: '⚖️', bb_march: '🏺', bb_battle: '🏹', bb_named: '🛡️', bb_after: '🔥',
  am_retour: '⛵', am_schilder: '🎨', am_sail: '⛵', am_fight: '💥', am_named: '🚢', am_after: '⚓',
  mn_yam: '🐎', mn_bokh: '🤼', mn_march: '🐎', mn_battle: '🏹', mn_named: '🛡️', mn_after: '🔥',
  rj_ganho: '🧺', rj_roda: '🪘', rj_march: '🥾', rj_battle: '⚔️', rj_named: '🎖️', rj_after: '✉️',
  pa_barricade: '🚩', pa_cuisine: '🍳', pa_march: '🥾', pa_battle: '🎖️', pa_named: '🦅', pa_after: '✉️',
  bs_whaler: '🐋', bs_loom: '🧵', bs_march: '🥾', bs_battle: '🎖️', bs_named: '🦅', bs_after: '✉️',
  eg_tomb: '⛏️', eg_barge: '⛵', eg_march: '🏜️', eg_battle: '🏹', eg_named: '🛡️', eg_after: '✉️',
  td_playhouse: '🎭', td_voyage: '⛵', td_march: '🥾', td_battle: '⚔️', td_named: '🏰', td_after: '✉️',
  pr_zurkhaneh: '💪', pr_silk: '🐪', pr_march: '🥾', pr_battle: '⚔️', pr_named: '🏰', pr_after: '✉️',
  js_market: '🧺', js_flight: '🏃', js_march: '🥾', js_battle: '🏹', js_named: '🐢', js_after: '✉️',
  fl_bottega: '🎨', fl_banco: '💰', fl_march: '🥾', fl_battle: '⚔️', fl_named: '🏰', fl_after: '✉️',
  mg_karkhana: '🏛️', mg_kafila: '🐫', mg_march: '🐘', mg_battle: '⚔️', mg_named: '🏰', mg_after: '✉️',
  ru_factory: '🏭', ru_underground: '🕯️', ru_march: '🥾', ru_battle: '🪖', ru_named: '⚔️', ru_after: '✉️',
  qg_exam: '📜', qg_river: '🛶', qg_march: '🥾', qg_battle: '🏯', qg_named: '⚔️', qg_after: '🏮',
  ot_fire: '🔥', ot_bazaar: '🧿', ot_march: '🥾', ot_battle: '🛡️', ot_named: '🌙', ot_after: '✉️',
  mj_mill: '🧵', mj_rick: '🏃', mj_march: '🥾', mj_battle: '🎌', mj_named: '⚔️', mj_after: '🏮',
  cg_run: '🚚', cg_gig: '🎺', gi_march: '🥾', gi_battle: '🪖', gi_named: '⚔️', gi_after: '✉️',
  fw_trail: '🐂', fw_claim: '⛏️', fw_march: '🥾', fw_battle: '🎖️', fw_named: '⚔️', fw_after: '✉️',
  vc_march: '🚢', vc_battle: '🎖️', vc_named: '⚔️', vc_after: '✉️', lo_beat: '🔦',
  ic_march: '🏔️', ic_battle: '🪨', ic_named: '⚔️', ic_after: '🎉', ic_chasqui: '🏃',
  az_march: '🥾', az_battle: '🛡️', az_named: '🦅', az_after: '🔥', az_ball: '⚫',
  ed_fire: '🔥', ed_stage: '🎭',
  sg_march: '🥾', sg_battle: '🏹', sg_named: '⚔️', sg_after: '🏮', sg_exam: '📜',
  med: '🩺', police: '🚓', law: '⚖️', kitchen: '🍳', shop: '🛒', office: '💼', tech: '💻', trades: '🔧', transport: '🚚', creative: '🎨', science: '🔬', teach: '📚',
  military: '🎖️', care: '🤝', outdoors: '🌳', fire: '🚒', service: '🍽️', court: '⚖️', prison: '🔒', war_march: '🛡️', war_raid: '🔥', war_camp: '⛺', war_after: '🏴', war_sutler: '🍲', war_baggage: '🛒', war_named: '⚔️', leg_march: '🦅', leg_camp: '⛺', leg_named: '🦅', leg_after: '🏺', arena_r1: '🏟️', arena_r2: '🗡️', arena_r3: '🏟️', zoo_day: '🦒', museum_day: '🏛️', vik_sea: '🌊', vik_raid: '🪓', vik_named: '⚔️', vik_after: '🍺', vik_trade: '⚖️', vik_guard: '🛡️', hotel_day: '🛎️', airline_day: '✈️', gk_sea: '🚣', gk_land: '🛡️', gk_named: '🏺', gk_after: '🏛️', gk_jury: '⚖️', gk_games: '🏅', bz_march: '🛡️', bz_battle: '⚔️', bz_named: '☦️', bz_after: '🏺', bz_race: '🏇', ab_march: '🐪', ab_battle: '⚔️', ab_named: '🌙', ab_after: '🏺', ab_majlis: '📜', ml_march: '🏹', ml_battle: '⚔️', ml_named: '🐎', ml_after: '🥁', ml_court: '👑', vj_march: '🐘', vj_battle: '⚔️', vj_named: '🛕', vj_after: '🪨', vj_sabha: '📜', combat: '🥊', football: '⚽', basketball: '🏀', cricket: '🏏', tennis: '🎾', race: '🏃', golf: '⛳', esports: '🎮',
};
export function sportDeck(sport: string): string {
  if (sport === 'Boxing' || sport === 'MMA') return 'combat';
  if (sport === 'Football' || sport === 'Rugby') return 'football';
  if (sport === 'Basketball') return 'basketball';
  if (sport === 'Cricket') return 'cricket';
  if (sport === 'Tennis') return 'tennis';
  if (sport === 'Golf') return 'golf';
  if (sport === 'Esports') return 'esports';
  return 'race';
}
