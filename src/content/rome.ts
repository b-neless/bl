// Roman Life content: Imperial Rome from AD 54 — emperors, the news of the
// city, the wars the legions fought, trades, homes, offices and the arena.
// Money is in asses (4 to the sestertius); HS() converts sestertii.

export const HS = (n: number): number => Math.round(n * 4);
export const ROME_START = 54;

export interface Emperor { name: string; from: number; to: number; /** treason trials and terror */ terror?: boolean }
export const EMPERORS: Emperor[] = [
  { name: 'Augustus', from: -26, to: 14 },
  { name: 'Tiberius', from: 14, to: 37, terror: true },
  { name: 'Caligula', from: 37, to: 41, terror: true },
  { name: 'Claudius', from: 41, to: 54 },
  { name: 'Nero', from: 54, to: 68, terror: true },
  { name: 'Galba', from: 68, to: 69 },
  { name: 'Vespasian', from: 69, to: 79 },
  { name: 'Titus', from: 79, to: 81 },
  { name: 'Domitian', from: 81, to: 96, terror: true },
  { name: 'Nerva', from: 96, to: 98 },
  { name: 'Trajan', from: 98, to: 117 },
  { name: 'Hadrian', from: 117, to: 138 },
  { name: 'Antoninus Pius', from: 138, to: 161 },
  { name: 'Marcus Aurelius', from: 161, to: 180 },
  { name: 'Commodus', from: 180, to: 192, terror: true },
  { name: 'Septimius Severus', from: 193, to: 211 },
  { name: 'Caracalla', from: 211, to: 217, terror: true },
];
export function emperorIn(year: number): Emperor { return EMPERORS.find((e) => year >= e.from && year < e.to) ?? EMPERORS[EMPERORS.length - 1]!; }
/** Years when the emperor’s suspicion fell hardest on the great families. */
export function terrorYear(year: number): boolean { return year === -81 || year === -80 || year === -42 || (year >= 31 && year <= 37) || (year >= 39 && year <= 41) || (year >= 62 && year <= 68) || (year >= 89 && year <= 96) || (year >= 182 && year <= 192) || (year >= 211 && year <= 217); }

// ------------------------------------------------------------ the Republic (from 133 BC)
// Years are astronomical: 133 BC is -132, 1 BC is 0, AD 1 is 1.
export const REPUBLIC_START = -132;
/** Before Augustus there was no emperor: these are the men whose age it was. */
export const REPUBLIC_LEADERS: { name: string; from: number; to: number }[] = [
  { name: 'the Gracchi', from: -132, to: -121 },
  { name: 'the Senate', from: -120, to: -108 },
  { name: 'Gaius Marius', from: -107, to: -87 },
  { name: 'Sulla', from: -86, to: -79 },
  { name: 'Pompey the Great', from: -78, to: -61 },
  { name: 'Caesar, Pompey and Crassus', from: -60, to: -50 },
  { name: 'Julius Caesar', from: -49, to: -44 },
  { name: 'Antony, Octavian and Lepidus', from: -43, to: -32 },
  { name: 'Octavian', from: -31, to: -27 },
];
/** Who ruled — or dominated — Rome in a year. */
export function rulerIn(year: number): { name: string; emperor: boolean } {
  if (year < -26) return { name: REPUBLIC_LEADERS.find((l) => year >= l.from && year <= l.to)?.name ?? 'the Senate', emperor: false };
  return { name: emperorIn(year).name, emperor: true };
}
export const isRepublic = (year: number) => year < -26;

export const REPUBLIC_CHRONICLE: RomeChronicle[] = [
  { id: 'tgracchus', y: -132, tone: 'bad', text: 'The tribune Tiberius Gracchus passed a law to share out public land among poor citizens. Senators and their slaves clubbed him and three hundred of his followers to death on the Capitol.' },
  { id: 'grainlaw', y: -122, tone: 'good', text: 'Gaius Gracchus, Tiberius’s brother, is tribune. His grain law gives every citizen in Rome a monthly ration of grain at a fixed low price.' },
  { id: 'ggracchus', y: -120, tone: 'bad', text: 'The Senate declared an emergency against Gaius Gracchus. He died on the Aventine, and three thousand of his supporters were executed.' },
  { id: 'jugurtha', y: -111, tone: 'neutral', text: 'Jugurtha of Numidia has massacred the Italian traders at Cirta. Rome has declared war — and Jugurtha is bribing senators.' },
  { id: 'marius', y: -106, tone: 'neutral', text: 'Gaius Marius, a new man from Arpinum, is consul. He is enlisting the landless poor in the legions, with the promise of land when they retire.' },
  { id: 'arausio', y: -104, tone: 'bad', text: 'Disaster at Arausio: the Cimbri and Teutones have destroyed two Roman armies on the Rhône. Tens of thousands are dead. Rome fears the Gauls are coming again.' },
  { id: 'aquae', y: -101, tone: 'good', text: 'Marius has destroyed the Teutones at Aquae Sextiae.' },
  { id: 'vercellae', y: -100, tone: 'good', fx: 'games', text: 'The Cimbri have been wiped out at Vercellae. Marius is hailed as the third founder of Rome, and there are games.' },
  { id: 'social', y: -90, tone: 'bad', fx: 'civilwar', text: 'The tribune Livius Drusus, who wanted to give the Italian allies the citizenship, has been murdered. The allies have risen in revolt: the Social War.' },
  { id: 'sullamarch', y: -87, tone: 'bad', fx: 'civilwar', text: 'Sulla has marched his army on Rome — the first time a Roman army has taken the city. In Asia, King Mithridates has had every Roman and Italian in the province killed in a single day.' },
  { id: 'cinna', y: -86, tone: 'bad', fx: 'purge', text: 'With Sulla in the East, Marius and Cinna have taken Rome. Their men are hunting down Sulla’s friends; heads are displayed on the Rostra.' },
  { id: 'mariusdead', y: -85, tone: 'neutral', text: 'Marius is dead, seventeen days into his seventh consulship.' },
  { id: 'proscription', y: -81, tone: 'bad', fx: 'purge', text: 'Sulla has won at the Colline Gate. Lists of names are posted in the Forum: anyone on them may be killed, and their property is sold at auction.' },
  { id: 'dictator', y: -80, tone: 'neutral', text: 'Sulla is dictator. He has doubled the Senate, given it back the courts and fixed the minimum ages for every office.' },
  { id: 'sullaresigns', y: -78, tone: 'neutral', text: 'Sulla has laid down his powers and retired to Campania. He died a year later.' },
  { id: 'spartacus', y: -72, tone: 'bad', text: 'Seventy gladiators led by a Thracian called Spartacus have broken out of a school at Capua. Runaway slaves are flocking to them, and they have beaten two Roman armies.' },
  { id: 'spartacusend', y: -70, tone: 'neutral', text: 'Crassus has crushed Spartacus’s army in Lucania. Six thousand captives have been crucified along the Appian Way.' },
  { id: 'pompeycrassus', y: -69, tone: 'neutral', text: 'Pompey and Crassus are consuls together, each with an army outside the city.' },
  { id: 'pirates', y: -66, tone: 'good', text: 'Pompey has cleared the pirates from the whole Mediterranean in three months. The grain ships are coming in and bread is cheap again.' },
  { id: 'catiline', y: -62, tone: 'neutral', text: 'The consul Cicero has exposed a conspiracy led by Catiline. Five conspirators were strangled in the Tullianum without trial.' },
  { id: 'triumvirate', y: -59, tone: 'neutral', text: 'Caesar, Pompey and Crassus have agreed to run the state between them. Caesar is consul.' },
  { id: 'freegrain', y: -57, tone: 'good', text: 'The tribune Clodius has made the grain ration free for every citizen in Rome.' },
  { id: 'pompeytheatre', y: -54, tone: 'good', fx: 'games', text: 'Pompey has opened Rome’s first stone theatre, with games in which twenty elephants fought in the Circus.' },
  { id: 'carrhae', y: -52, tone: 'bad', text: 'Crassus is dead in the desert at Carrhae and his son with him. The Parthians have taken the eagles of seven legions.' },
  { id: 'clodius', y: -51, tone: 'bad', text: 'Clodius was killed by Milo’s gang on the Appian Way. At his funeral the mob burned the Senate house. In Gaul, Vercingetorix has surrendered to Caesar at Alesia.' },
  { id: 'rubicon', y: -48, tone: 'bad', fx: 'civilwar', text: 'Caesar has crossed the Rubicon with one legion. Pompey and most of the Senate have fled Italy.' },
  { id: 'pharsalus', y: -47, tone: 'neutral', text: 'Caesar has beaten Pompey at Pharsalus. Pompey fled to Egypt, where he was murdered on the beach.' },
  { id: 'triumphs', y: -45, tone: 'good', fx: 'congiarium', text: 'Caesar has celebrated four triumphs, and every citizen on the grain list has been given 400 sesterces.' },
  { id: 'caesargames', y: -45, tone: 'good', fx: 'games', text: 'Caesar’s triumphal games: a battle staged in the Circus with elephants, and a naval battle on an artificial lake.' },
  { id: 'calendar', y: -44, tone: 'neutral', text: 'Caesar’s new calendar has begun: 365 days, with a leap day every fourth year.' },
  { id: 'ides', y: -43, tone: 'bad', text: 'On the Ides of March, Caesar was stabbed to death in the Senate by men he had pardoned. His will leaves every citizen 300 sesterces.' },
  { id: 'proscription43', y: -42, tone: 'bad', fx: 'purge', text: 'Antony, Octavian and Lepidus have posted their own proscription lists. Cicero’s head and hands have been nailed to the Rostra.' },
  { id: 'philippi', y: -41, tone: 'neutral', text: 'Brutus and Cassius are dead at Philippi.' },
  { id: 'actium', y: -30, tone: 'neutral', text: 'Octavian’s fleet has beaten Antony and Cleopatra at Actium. Within a year both were dead, and Egypt belongs to Rome.' },
  { id: 'augustus', y: -26, tone: 'good', text: 'The Senate has given Octavian the name Augustus. He says he has restored the Republic; everyone knows who rules.' },
  { id: 'varus', y: 9, tone: 'bad', text: 'Three legions under Varus have been wiped out in the Teutoburg forest in Germany. The old emperor is said to beat his head on the door: “Varus, give me back my legions!”' },
  { id: 'augustusdead', y: 14, tone: 'neutral', text: 'Augustus is dead at Nola, aged 75. His stepson Tiberius is emperor.' },
  { id: 'sejanus', y: 31, tone: 'bad', fx: 'purge', text: 'Sejanus, the commander of the Praetorian Guard, has been executed for plotting against Tiberius. The treason trials of his friends go on for years.' },
  { id: 'caligula', y: 37, tone: 'good', fx: 'congiarium', text: 'Tiberius is dead. The young Gaius — “Caligula” — is emperor, and has paid out his predecessor’s bequests to the people.' },
  { id: 'claudius', y: 41, tone: 'neutral', text: 'Caligula has been murdered by his own guards. They found his uncle Claudius hiding behind a curtain and made him emperor.' },
  { id: 'britain', y: 43, tone: 'good', text: 'Claudius has invaded Britain. He rode into Camulodunum on an elephant.' },
];
export const REPUBLIC_WARS: RomeWar[] = [
  { id: 'jugurtha', from: -111, to: -105, province: 'Africa', name: 'The war against Jugurtha', card: 'muthul', won: true },
  { id: 'arausio', from: -104, to: -104, province: 'Gallia', name: 'The Cimbri and Teutones', card: 'arausio', won: false },
  { id: 'cimbri', from: -103, to: -100, province: 'Gallia', name: 'Marius against the Cimbri and Teutones', card: 'aquae', won: true },
  { id: 'social', from: -90, to: -88, province: 'Italia', name: 'The Social War', card: 'asculum', won: true },
  { id: 'mithridates', from: -88, to: -84, province: 'Asia', name: 'Sulla’s war against Mithridates', card: 'chaeronea', won: true },
  { id: 'colline', from: -82, to: -81, province: '*', name: 'Sulla’s civil war', card: 'colline', won: true },
  { id: 'sertorius', from: -79, to: -71, province: 'Hispania', name: 'The war against Sertorius', card: 'sertorius', won: true },
  { id: 'spartacus', from: -72, to: -70, province: 'Italia', name: 'The war against Spartacus', card: 'spartacus', won: true },
  { id: 'lucullus', from: -73, to: -62, province: 'Asia', name: 'Lucullus and Pompey in the East', card: 'lucullus', won: true },
  { id: 'gaul', from: -57, to: -50, province: 'Gallia', name: 'Caesar’s Gallic war', card: 'alesia', won: true },
  { id: 'carrhae', from: -53, to: -52, province: 'Syria', name: 'Crassus’s Parthian war', card: 'carrhae', won: false },
  { id: 'civil49', from: -48, to: -44, province: '*', name: 'Caesar’s civil war', card: 'pharsalus', won: true },
  { id: 'philippi', from: -41, to: -41, province: '*', name: 'The war against Brutus and Cassius', card: 'philippi', won: true },
  { id: 'actium', from: -30, to: -30, province: '*', name: 'The war against Antony and Cleopatra', card: 'actium', won: true },
  { id: 'cantabria', from: -28, to: -18, province: 'Hispania', name: 'The Cantabrian wars', card: 'cantabria', won: true },
  { id: 'varus', from: 9, to: 9, province: 'Germania', name: 'Varus in the Teutoburg forest', card: 'teutoburg', won: false },
  { id: 'germanicus', from: 14, to: 16, province: 'Germania', name: 'Germanicus beyond the Rhine', card: 'idistaviso', won: true },
  { id: 'claudiusbritain', from: 43, to: 47, province: 'Britannia', name: 'The conquest of Britain', card: 'medway', won: true },
];
/** Legions before the imperial titles: numbered armies raised by their generals. */
export const REPUBLIC_LEGIONS: Legion[] = [
  { id: 'r_x', name: 'the Tenth Legion', province: 'Gallia' },
  { id: 'r_vii', name: 'the Seventh Legion', province: 'Gallia' },
  { id: 'r_ix', name: 'the Ninth Legion', province: 'Hispania' },
  { id: 'r_xiii', name: 'the Thirteenth Legion', province: 'Italia' },
  { id: 'r_iv', name: 'the Fourth Legion', province: 'Asia' },
  { id: 'r_iii', name: 'the Third Legion', province: 'Africa' },
  { id: 'r_vi', name: 'the Sixth Legion', province: 'Syria' },
  { id: 'r_i', name: 'the First Legion', province: 'Macedonia' },
];
/** The ladder of offices in the Republic, with Sulla’s minimum ages; elections were won with money. */
export const REPUBLIC_OFFICES: Office[] = [
  { id: 'tribmil', name: 'Military tribune', age: 20, cost: 5000, desc: 'A staff officer in a legion — elected by the people, and the first step for a young man of family.' },
  { id: 'quaestor', name: 'Quaestor', age: 30, after: 'tribmil', cost: 60000, desc: 'Treasury work; since Sulla, a seat in the Senate for life.' },
  { id: 'tribplebs', name: 'Tribune of the plebs', age: 30, after: 'quaestor', cost: 80000, desc: 'Sacred, untouchable, with a veto over everything — the office of the Gracchi.' },
  { id: 'aedile', name: 'Aedile', age: 36, after: 'tribplebs', cost: 250000, desc: 'Streets, markets and the games — which you pay for, lavishly, to win votes for later.' },
  { id: 'praetor', name: 'Praetor', age: 39, after: 'aedile', cost: 300000, desc: 'A judge of the courts, and then a province to govern.' },
  { id: 'governor', name: 'Governor of a province (propraetor)', age: 40, after: 'praetor', cost: 0, desc: 'A year ruling a province — and paying back your election debts.' },
  { id: 'consul', name: 'Consul', age: 42, after: 'governor', cost: 500000, desc: 'One of the two heads of the Republic, giving your name to the year.' },
];

export type RomeFx = 'fire' | 'purge' | 'civilwar' | 'plague' | 'payrise' | 'games' | 'congiarium' | 'famine';
export interface RomeChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: RomeFx }
export const ROME_CHRONICLE: RomeChronicle[] = [
  { id: 'nero', y: 54, tone: 'neutral', text: 'Claudius is dead — of a dish of mushrooms, people whisper, prepared by his wife Agrippina. Her son Nero, sixteen years old, is emperor.' },
  { id: 'congiarium57', y: 57, tone: 'good', fx: 'congiarium', text: 'Nero has given every citizen on the grain list a gift of 400 sesterces.' },
  { id: 'agrippina', y: 59, tone: 'bad', text: 'The emperor’s mother Agrippina is dead. The official story is a plot against Nero; nobody believes it.' },
  { id: 'boudica', y: 61, tone: 'bad', text: 'News from Britain: a queen of the Iceni, Boudica, has burned Camulodunum, Londinium and Verulamium. Tens of thousands are dead before the governor crushed her.' },
  { id: 'pompeii62', y: 62, tone: 'bad', text: 'An earthquake has shaken Pompeii and Herculaneum in Campania. Temples and houses are down.' },
  { id: 'fire', y: 64, tone: 'bad', fx: 'fire', text: 'The Great Fire: for six days Rome burned. Ten of the fourteen districts are damaged, three are gone entirely. The emperor opened his gardens to the homeless — and blamed the Christians.' },
  { id: 'piso', y: 65, tone: 'bad', fx: 'purge', text: 'A conspiracy to kill Nero has been betrayed. Seneca, Lucan and many senators have been ordered to open their veins.' },
  { id: 'judaea', y: 66, tone: 'bad', text: 'Judaea has risen against Rome. The governor of Syria was beaten back from Jerusalem; Vespasian has been sent with three legions.' },
  { id: 'nerodead', y: 68, tone: 'neutral', text: 'Nero is dead by his own hand, declared a public enemy by the Senate. Galba, governor of Spain, is emperor.' },
  { id: 'fouremperors', y: 69, tone: 'bad', fx: 'civilwar', text: 'The Year of the Four Emperors: Galba murdered in the Forum, Otho dead after Bedriacum, Vitellius dragged through the streets — and the Capitol burned. Vespasian is emperor.' },
  { id: 'jerusalem', y: 70, tone: 'neutral', text: 'Titus has taken Jerusalem after a long siege. The Temple is destroyed.' },
  { id: 'triumph', y: 71, tone: 'good', fx: 'games', text: 'Vespasian and Titus held a triumph for Judaea. The spoils of the Temple were carried along the Sacred Way.' },
  { id: 'colosseum', y: 72, tone: 'good', text: 'Work has begun on a vast amphitheatre where Nero’s Golden House had its lake.' },
  { id: 'vesuvius', y: 79, tone: 'bad', text: 'Vesuvius has erupted. Pompeii and Herculaneum are buried; the admiral Pliny died trying to rescue people by sea.' },
  { id: 'games80', y: 80, tone: 'good', fx: 'games', text: 'Titus opened the Flavian Amphitheatre with a hundred days of games. In the same year another great fire burned the Campus Martius.' },
  { id: 'plague80', y: 80, tone: 'bad', fx: 'plague', text: 'A pestilence follows the fire; the death carts are busy.' },
  { id: 'domitian', y: 81, tone: 'neutral', text: 'Titus is dead after two years. His brother Domitian is emperor.' },
  { id: 'payrise', y: 84, tone: 'good', fx: 'payrise', text: 'Domitian has raised the legions’ pay by a third, to 1,200 sesterces a year.' },
  { id: 'terror', y: 93, tone: 'bad', fx: 'purge', text: 'Domitian sees plots everywhere. Senators are being condemned for treason on the word of informers.' },
  { id: 'nerva', y: 96, tone: 'good', text: 'Domitian has been murdered in the palace. The Senate chose old Nerva, and is chiselling Domitian’s name off the monuments.' },
  { id: 'trajan', y: 98, tone: 'good', text: 'Nerva is dead. Trajan, the soldier from Spain, is emperor.' },
  { id: 'congiarium99', y: 99, tone: 'good', fx: 'congiarium', text: 'Trajan entered Rome on foot, and gave a gift of money to the people.' },
  { id: 'dacia', y: 106, tone: 'good', text: 'Dacia is conquered and King Decebalus is dead. The gold of Dacia is pouring into Rome.' },
  { id: 'games107', y: 107, tone: 'good', fx: 'games', text: 'Trajan’s victory games: 123 days, ten thousand gladiators and eleven thousand beasts.' },
  { id: 'column', y: 113, tone: 'neutral', text: 'Trajan’s Forum and his great column, carved with the Dacian wars, have been dedicated.' },
  { id: 'hadrian', y: 117, tone: 'neutral', text: 'Trajan died in Cilicia on his way home from Parthia. Hadrian is emperor and is giving up the new eastern provinces.' },
  { id: 'wall', y: 122, tone: 'neutral', text: 'Hadrian has ordered a wall across Britain, from sea to sea.' },
  { id: 'pantheon', y: 126, tone: 'neutral', text: 'The new Pantheon is finished, with a dome wider than any ever built.' },
  { id: 'pius', y: 138, tone: 'neutral', text: 'Hadrian is dead at Baiae. Antoninus, called Pius, is emperor — and kind to the Senate.' },
  { id: 'marcus', y: 161, tone: 'neutral', text: 'Antoninus Pius is dead. Marcus Aurelius and Lucius Verus rule together.' },
  { id: 'antonine', y: 166, tone: 'bad', fx: 'plague', text: 'The army coming back from the East has brought a terrible pestilence. Whole streets are dying.' },
  { id: 'marcomanni', y: 167, tone: 'bad', text: 'Germanic tribes have crossed the Danube and reached Italy itself. The emperor is selling palace treasures to pay for the war.' },
  { id: 'commodus', y: 180, tone: 'neutral', text: 'Marcus Aurelius is dead on the Danube. His son Commodus is emperor and has made peace with the tribes.' },
  { id: 'commodusterror', y: 182, tone: 'bad', fx: 'purge', text: 'A plot against Commodus, led by his own sister, has failed. The executions have begun.' },
  { id: 'famine190', y: 190, tone: 'bad', fx: 'famine', text: 'The grain ships are late and bread is dear. A mob in the Circus is calling for the head of the prefect Cleander.' },
  { id: 'pertinax', y: 193, tone: 'bad', fx: 'civilwar', text: 'Commodus was strangled by a wrestler. His successor lasted three months; the guard sold the empire at auction. Now Severus is marching on Rome.' },
];

/** A war a legion could be sent to. */
export interface RomeWar { id: string; from: number; to: number; province: string; name: string; card: string; won: boolean }
export const ROME_WARS: RomeWar[] = [
  { id: 'armenia', from: 58, to: 63, province: 'Syria', name: 'Corbulo’s war in Armenia', card: 'tigranocerta', won: true },
  { id: 'boudica', from: 60, to: 61, province: 'Britannia', name: 'The revolt of Boudica', card: 'boudica', won: true },
  { id: 'judaea', from: 66, to: 73, province: 'Syria', name: 'The Jewish War', card: 'jerusalem', won: true },
  { id: 'civil69', from: 69, to: 69, province: '*', name: 'The civil war of 69', card: 'bedriacum', won: true },
  { id: 'batavi', from: 69, to: 70, province: 'Germania', name: 'The revolt of the Batavians', card: 'civilis', won: true },
  { id: 'graupius', from: 83, to: 84, province: 'Britannia', name: 'Agricola’s war in Caledonia', card: 'graupius', won: true },
  { id: 'chatti', from: 83, to: 85, province: 'Germania', name: 'Domitian’s war against the Chatti', card: 'chatti', won: true },
  { id: 'dacia1', from: 86, to: 88, province: 'Moesia', name: 'Domitian’s Dacian war', card: 'tapae', won: false },
  { id: 'dacia2', from: 101, to: 106, province: 'Moesia', name: 'Trajan’s Dacian wars', card: 'sarmizegetusa', won: true },
  { id: 'parthia', from: 114, to: 117, province: 'Syria', name: 'Trajan’s Parthian war', card: 'ctesiphon', won: true },
  { id: 'barkokhba', from: 132, to: 135, province: 'Syria', name: 'The revolt of Bar Kokhba', card: 'betar', won: true },
  { id: 'parthia2', from: 161, to: 166, province: 'Syria', name: 'The Parthian war of Lucius Verus', card: 'ctesiphon', won: true },
  { id: 'marcomanni', from: 166, to: 180, province: 'Moesia', name: 'The Marcomannic wars', card: 'danube', won: true },
];
export const ALT_WAR_CARDS = ['skirmish', 'pitched', 'siege'];

export interface Legion { id: string; name: string; province: string }
export const LEGIONS: Legion[] = [
  { id: 'xx', name: 'Legio XX Valeria Victrix', province: 'Britannia' },
  { id: 'ii', name: 'Legio II Augusta', province: 'Britannia' },
  { id: 'ix', name: 'Legio IX Hispana', province: 'Britannia' },
  { id: 'xxii', name: 'Legio XXII Primigenia', province: 'Germania' },
  { id: 'i', name: 'Legio I Germanica', province: 'Germania' },
  { id: 'v', name: 'Legio V Alaudae', province: 'Moesia' },
  { id: 'vii', name: 'Legio VII Claudia', province: 'Moesia' },
  { id: 'x', name: 'Legio X Fretensis', province: 'Syria' },
  { id: 'vi', name: 'Legio VI Ferrata', province: 'Syria' },
  { id: 'iii', name: 'Legio III Augusta', province: 'Africa' },
  { id: 'viig', name: 'Legio VII Gemina', province: 'Hispania' },
  { id: 'xxiid', name: 'Legio XXII Deiotariana', province: 'Aegyptus' },
];
export const RANKS = ['legionary', 'immunis', 'optio', 'centurion', 'first spear (primus pilus)'];
/** Yearly pay multiples by rank (a centurion drew about fifteen times a legionary’s pay). */
export const RANK_PAY = [1, 1, 2, 15, 30];

export interface Trade { id: string; name: string; desc: string; pay: number; stat: 'fitness' | 'smarts' | 'looks' | 'discipline'; min?: number }
/** Yearly earnings in sestertii for a competent worker (skill 50). */
export const TRADES: Trade[] = [
  { id: 'porter', name: 'Porter', desc: 'Carrying sacks of grain and jars of oil up from the Tiber wharves.', pay: 700, stat: 'fitness' },
  { id: 'baker', name: 'Baker', desc: 'Up before dawn at the mill and the oven; Rome eats bread.', pay: 1000, stat: 'discipline' },
  { id: 'fuller', name: 'Fuller', desc: 'Cleaning togas by trampling them in vats of urine and fuller’s earth.', pay: 900, stat: 'fitness' },
  { id: 'potter', name: 'Potter', desc: 'Lamps, cups and the amphorae that carry everything.', pay: 900, stat: 'discipline' },
  { id: 'carpenter', name: 'Carpenter', desc: 'Timber frames for the insulae that never stop going up.', pay: 1100, stat: 'fitness' },
  { id: 'mason', name: 'Mason', desc: 'Brick, concrete and marble for the emperors’ building works.', pay: 1000, stat: 'fitness' },
  { id: 'cook', name: 'Cook', desc: 'A hot-food counter (popina) on a busy street.', pay: 900, stat: 'discipline' },
  { id: 'barber', name: 'Barber', desc: 'Shaves, haircuts and all the gossip of the street.', pay: 800, stat: 'looks' },
  { id: 'wine', name: 'Wine seller', desc: 'A taberna with amphorae of Falernian for the rich and vinegar for the rest.', pay: 1200, stat: 'looks' },
  { id: 'scribe', name: 'Scribe', desc: 'Copying contracts, letters and books.', pay: 1500, stat: 'smarts', min: 55 },
  { id: 'teacher', name: 'Schoolteacher', desc: 'Reading, writing and arithmetic for other people’s children.', pay: 1400, stat: 'smarts', min: 65 },
  { id: 'doctor', name: 'Doctor', desc: 'Greek medicine for those who can pay.', pay: 2500, stat: 'smarts', min: 72 },
];
export const TRADE_BY_ID: Record<string, Trade> = Object.fromEntries(TRADES.map((t) => [t.id, t]));

export interface Home { id: 'garret' | 'flat' | 'domus'; name: string; desc: string; rent: number; fire: number; collapse: number }
/** Yearly rent (or upkeep) in sestertii; yearly chances of fire and collapse. */
export const HOMES: Home[] = [
  { id: 'garret', name: 'A garret in an insula', desc: 'One room under the roof of a six-storey tenement: cold in winter, an oven in summer, and the last way out in a fire.', rent: 350, fire: 0.04, collapse: 0.015 },
  { id: 'flat', name: 'A first-floor apartment', desc: 'Several rooms above the shops, with real windows. Respectable.', rent: 2000, fire: 0.025, collapse: 0.006 },
  { id: 'domus', name: 'A town house (domus)', desc: 'Your own house with an atrium and garden — and the household to run it.', rent: 30000, fire: 0.01, collapse: 0 },
];

export interface Office { id: string; name: string; age: number; after?: string; cost: number; desc: string }
/** The senatorial career (cursus honorum) as it ran under the emperors. Costs in sestertii. */
export const OFFICES: Office[] = [
  { id: 'vigintivir', name: 'One of the Twenty (vigintivir)', age: 20, cost: 10000, desc: 'A junior post at the mint or the courts — the first rung.' },
  { id: 'quaestor', name: 'Quaestor', age: 25, after: 'vigintivir', cost: 40000, desc: 'Treasury work; it brings a seat in the Senate.' },
  { id: 'aedile', name: 'Aedile', age: 27, after: 'quaestor', cost: 150000, desc: 'Streets, markets and the games — which you pay for.' },
  { id: 'praetor', name: 'Praetor', age: 30, after: 'aedile', cost: 200000, desc: 'A judge of the courts, and the right to govern a province.' },
  { id: 'governor', name: 'Governor of a province (propraetor)', age: 31, after: 'praetor', cost: 0, desc: 'A year ruling a province: a salary, and every temptation.' },
  { id: 'consul', name: 'Consul', age: 38, after: 'governor', cost: 300000, desc: 'The highest honour of the Republic — still, even under an emperor.' },
];
export const OFFICE_BY_ID: Record<string, Office> = Object.fromEntries(OFFICES.map((o) => [o.id, o]));
export const EQUES_CENSUS = HS(400000);
export const SENATOR_CENSUS = HS(1000000);

export const GLADIATOR_STYLES = [
  { id: 'murmillo', name: 'Murmillo', desc: 'Big shield, short sword, crested helmet. Heavy and patient.' },
  { id: 'thraex', name: 'Thraex', desc: 'Small shield and a curved blade. Quick and vicious.' },
  { id: 'retiarius', name: 'Retiarius', desc: 'Net, trident and dagger, no helmet. Fast, and the crowd sees your face.' },
  { id: 'secutor', name: 'Secutor', desc: 'Smooth helmet with tiny eyeholes, made to chase the net-man.' },
  { id: 'hoplomachus', name: 'Hoplomachus', desc: 'Spear and round shield, like the Greeks of old.' },
];
export const LUDI = ['the Ludus Magnus', 'the school of Statilius', 'the ludus at Capua', 'the school of Lentulus'];
