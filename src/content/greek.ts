// Classical Athens from 480 BC: the Persian invasion, the empire and the
// Parthenon, the Peloponnesian War and the plague, the Thirty, Socrates, and
// the long fourth century until Macedon ends the democracy in 322 BC.
// Years are astronomical (480 BC is -479). Money is counted in obols:
// 6 obols to the drachma, 100 drachmas to the mina, 6,000 to the talent.

export const DR = (n: number): number => Math.round(n * 6);
export const TALENT = DR(6000);
export const GREEK_START = -479;
export const ATHENS_C = 'athens480';
/** BC/AD label for an astronomical year. */
export function bcLabel(y: number): string { return y > 0 ? `AD ${y}` : `${1 - y} BC`; }
/** Olympic Games every four years (776 BC, 480 BC …); the Great Panathenaia two years later. */
export const olympicYear = (y: number) => (1 - y) % 4 === 0;
export const greatPanathenaia = (y: number) => (1 - y) % 4 === 2;

export type GreekClass = 'thete' | 'zeugite' | 'hippeus' | 'penta' | 'metic';
export const GREEK_CLASS_NAME: Record<GreekClass, string> = {
  thete: 'Thetes — the poorest citizens',
  zeugite: 'Zeugitai — farmers with a yoke of oxen',
  hippeus: 'Hippeis — the horse-owning class',
  penta: 'The richest families (pentakosiomedimnoi)',
  metic: 'Metics — free foreigners living in Athens',
};

/** The men whose age it was. */
export const GREEK_LEADERS: { name: string; from: number; to: number }[] = [
  { name: 'Themistocles', from: -479, to: -472 },
  { name: 'Cimon', from: -471, to: -462 },
  { name: 'Pericles', from: -461, to: -429 },
  { name: 'Cleon', from: -428, to: -422 },
  { name: 'Nicias and Alcibiades', from: -421, to: -412 },
  { name: 'the generals of the war', from: -411, to: -404 },
  { name: 'the Thirty', from: -403, to: -403 },
  { name: 'Thrasybulus', from: -402, to: -389 },
  { name: 'Callistratus', from: -388, to: -360 },
  { name: 'Eubulus', from: -359, to: -347 },
  { name: 'Demosthenes', from: -346, to: -323 },
  { name: 'Antipater and the Macedonians', from: -322, to: -200 },
];
export function leaderIn(y: number): string { return GREEK_LEADERS.find((l) => y >= l.from && y <= l.to)?.name ?? 'the people'; }
/** Ostracism was used from 487 BC until Hyperbolus in 417 BC. */
export const ostracismYear = (y: number) => y >= -486 && y <= -416;
/** Democracy suspended: the Four Hundred (411 BC), the Thirty (404 BC), and Macedonian rule from 322 BC. */
export const oligarchy = (y: number) => y === -410 || y === -403 || y >= -321;

export type GreekFx = 'evacuate' | 'ravage' | 'plague' | 'coup' | 'terror' | 'building' | 'walls' | 'theoric';
export interface GreekChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: GreekFx }
export const GREEK_CHRONICLE: GreekChronicle[] = [
  { id: 'xerxes', y: -479, tone: 'bad', fx: 'evacuate', text: 'King Xerxes of Persia has crossed the Hellespont with the greatest army ever seen. The Spartans died at Thermopylae. Athens has been evacuated to Salamis and Troezen, and the Persians have burned the Acropolis.' },
  { id: 'plataea', y: -478, tone: 'good', text: 'The Persian army has been destroyed at Plataea and their fleet burned at Mycale. Athens is ours again — what is left of it. Themistocles wants walls round the city before Sparta can object.' },
  { id: 'league', y: -477, tone: 'good', text: 'The islands and cities of Ionia have sworn an alliance with Athens on Delos, to fight Persia: ships or money every year. People are calling it the Delian League.' },
  { id: 'persians', y: -471, tone: 'neutral', text: 'Aeschylus has won at the Dionysia with The Persians. The young Pericles paid for the chorus.' },
  { id: 'themistocles', y: -470, tone: 'neutral', text: 'Themistocles, the victor of Salamis, has been ostracised. They say he will end his days at the Persian court.' },
  { id: 'ephialtes', y: -460, tone: 'neutral', text: 'Ephialtes has stripped the old council of the Areopagus of its powers and given them to the people. He was murdered in the night. Pericles leads the democrats now.' },
  { id: 'longwalls', y: -456, tone: 'good', fx: 'walls', text: 'The Long Walls are being built from the city to the Piraeus: as long as Athens holds the sea, she cannot be starved.' },
  { id: 'treasury', y: -453, tone: 'neutral', text: 'The League’s treasury has been moved from Delos to Athens “for safety”. The allies are subjects now, and they pay.' },
  { id: 'citizenship', y: -450, tone: 'neutral', text: 'Pericles’s law: only the children of an Athenian father and an Athenian mother are citizens from now on.' },
  { id: 'parthenon', y: -446, tone: 'good', fx: 'building', text: 'Work has begun on a great new temple of Athena on the Acropolis, paid for with the League’s money. Every stonemason, carpenter and carter in Attica has work.' },
  { id: 'athena', y: -437, tone: 'good', text: 'Pheidias’s statue of Athena — ivory and gold, forty feet high — stands in the new Parthenon.' },
  { id: 'warbegins', y: -430, tone: 'bad', fx: 'ravage', text: 'War with Sparta. Their army is burning the farms of Attica, and Pericles has brought everyone inside the walls. The country people are camping in the temples and along the Long Walls.' },
  { id: 'plague', y: -429, tone: 'bad', fx: 'plague', text: 'A sickness has come in from the Piraeus. People burn with fever, their throats bleed, they cannot stop drinking water. The dead are lying unburied in the temples.' },
  { id: 'periclesdead', y: -428, tone: 'bad', text: 'Pericles is dead of the plague, two of his sons before him. Cleon the tanner speaks loudest in the Assembly now.' },
  { id: 'mytilene', y: -427, tone: 'neutral', text: 'The Assembly voted to put the men of rebel Mytilene to death — and changed its mind the next day. A second ship rowed through the night and arrived just in time.' },
  { id: 'sphacteria', y: -424, tone: 'good', text: 'Cleon and Demosthenes have taken 120 Spartiates prisoner on Sphacteria. Spartans surrendering — nobody believed it possible.' },
  { id: 'delium', y: -423, tone: 'bad', text: 'Defeat at Delium: the Boeotians broke our army. They say the philosopher Socrates walked out of the rout as calmly as he walks through the agora.' },
  { id: 'clouds', y: -422, tone: 'neutral', text: 'Aristophanes’s comedy The Clouds has mocked Socrates, hanging in a basket in the air. It came third.' },
  { id: 'nicias', y: -420, tone: 'good', text: 'Cleon and Brasidas are both dead at Amphipolis, and Nicias has made a peace with Sparta for fifty years.' },
  { id: 'hyperbolus', y: -416, tone: 'neutral', text: 'The last ostracism: Nicias and Alcibiades joined forces, and the demagogue Hyperbolus was sent away instead of either of them.' },
  { id: 'melos', y: -415, tone: 'bad', text: 'The island of Melos refused to join the empire. The Athenians have killed its men and sold its women and children.' },
  { id: 'sicily', y: -414, tone: 'neutral', text: 'The great fleet has sailed for Sicily. On the night before, someone smashed the faces of the Herms all over the city; Alcibiades has been recalled to stand trial — and has fled to Sparta.' },
  { id: 'sicilydisaster', y: -412, tone: 'bad', fx: 'ravage', text: 'The army in Sicily is gone: the fleet destroyed in Syracuse harbour, the generals executed, the survivors dying in the stone quarries. The Spartans have fortified Decelea, in Attica itself, and twenty thousand slaves have fled from the mines.' },
  { id: 'fourhundred', y: -410, tone: 'bad', fx: 'coup', text: 'The democracy has been overthrown by four hundred oligarchs. The fleet at Samos has refused to obey them.' },
  { id: 'restored', y: -409, tone: 'good', text: 'The Four Hundred have fallen, and after the victory at Cyzicus the democracy is back.' },
  { id: 'arginusae', y: -405, tone: 'neutral', text: 'A great victory at sea at Arginusae — but a storm stopped the generals rescuing the men in the water. The Assembly condemned six of them to death in a single vote.' },
  { id: 'aegospotami', y: -404, tone: 'bad', text: 'The fleet has been caught on the beach at Aegospotami and destroyed. Lysander is blockading the Piraeus. There is no more grain.' },
  { id: 'surrender', y: -403, tone: 'bad', fx: 'terror', text: 'Athens has surrendered. The Long Walls were pulled down to the music of flute girls, and thirty men rule the city with Spartan soldiers: fifteen hundred have been put to death, rich metics among them.' },
  { id: 'thrasybulus', y: -402, tone: 'good', text: 'Thrasybulus and the exiles have taken the Piraeus, the Thirty have fallen, and the democracy is restored — with an amnesty for everything that happened.' },
  { id: 'socrates', y: -398, tone: 'bad', text: 'Socrates has been tried for impiety and corrupting the young, and condemned to drink hemlock. He refused to escape.' },
  { id: 'assemblypay', y: -395, tone: 'good', fx: 'theoric', text: 'Citizens are now paid three obols for attending the Assembly — there were not enough coming.' },
  { id: 'conon', y: -393, tone: 'good', fx: 'walls', text: 'Conon has beaten the Spartan fleet at Cnidus with Persian ships, and is rebuilding the Long Walls with Persian gold.' },
  { id: 'academy', y: -386, tone: 'neutral', text: 'Plato, Socrates’s pupil, has opened a school in the grove of the hero Akademos, outside the walls.' },
  { id: 'league2', y: -377, tone: 'good', text: 'A new alliance under Athens — and this time the members have been promised no tribute and no garrisons.' },
  { id: 'leuctra', y: -370, tone: 'neutral', text: 'The Thebans have destroyed the Spartan army at Leuctra. Sparta will never be the same.' },
  { id: 'philip', y: -358, tone: 'neutral', text: 'A new king in Macedon, Philip, has reorganised his army with long pikes.' },
  { id: 'philippic', y: -350, tone: 'neutral', text: 'Demosthenes has made his first speech against Philip in the Assembly. Most people think he is exaggerating.' },
  { id: 'chaeronea', y: -337, tone: 'bad', text: 'Philip has destroyed the armies of Athens and Thebes at Chaeronea. His son Alexander led the cavalry.' },
  { id: 'alexander', y: -335, tone: 'neutral', text: 'Philip has been murdered at his daughter’s wedding. Alexander, twenty years old, is king.' },
  { id: 'lyceum', y: -334, tone: 'neutral', text: 'Aristotle, once Alexander’s tutor, has opened a school at the Lyceum gymnasium.' },
  { id: 'gaugamela', y: -330, tone: 'neutral', text: 'Alexander has defeated the Great King at Gaugamela. Persia — the empire that burned the Acropolis — is his.' },
  { id: 'alexanderdead', y: -322, tone: 'neutral', text: 'Alexander is dead in Babylon, thirty-two years old. The Assembly has voted for war to free Greece.' },
  { id: 'lamian', y: -321, tone: 'bad', fx: 'coup', text: 'The war is lost. Antipater has put a Macedonian garrison in the Piraeus and taken the vote away from every citizen without two thousand drachmas. Demosthenes has taken poison.' },
];

/** A campaign a citizen could be called up for. */
export interface GreekWar { id: string; from: number; to: number; sea: boolean; name: string; where: string; card: string; won: boolean; deadly?: number }
export const GREEK_WARS: GreekWar[] = [
  { id: 'salamis', from: -479, to: -479, sea: true, name: 'The war against Xerxes', where: 'Salamis', card: 'salamis', won: true },
  { id: 'plataea', from: -478, to: -478, sea: false, name: 'The last battle with the Persians', where: 'Plataea', card: 'plataea', won: true },
  { id: 'eurymedon', from: -467, to: -465, sea: true, name: 'Cimon’s campaign against Persia', where: 'the Eurymedon', card: 'eurymedon', won: true },
  { id: 'egypt', from: -458, to: -453, sea: true, name: 'The expedition to Egypt', where: 'the Nile', card: 'egypt', won: false, deadly: 2 },
  { id: 'tanagra', from: -456, to: -456, sea: false, name: 'War with Sparta and Boeotia', where: 'Tanagra', card: 'tanagra', won: false },
  { id: 'coronea', from: -446, to: -446, sea: false, name: 'The Boeotian revolt', where: 'Coronea', card: 'coronea', won: false },
  { id: 'samos', from: -439, to: -439, sea: true, name: 'The revolt of Samos', where: 'Samos', card: 'samos', won: true },
  { id: 'potidaea', from: -431, to: -429, sea: false, name: 'The siege of Potidaea', where: 'Potidaea', card: 'potidaea', won: true },
  { id: 'sphacteria', from: -424, to: -424, sea: false, name: 'Pylos and Sphacteria', where: 'Pylos', card: 'sphacteria', won: true },
  { id: 'delium', from: -423, to: -423, sea: false, name: 'The invasion of Boeotia', where: 'Delium', card: 'delium', won: false },
  { id: 'amphipolis', from: -421, to: -421, sea: false, name: 'Cleon’s campaign in Thrace', where: 'Amphipolis', card: 'amphipolis', won: false },
  { id: 'mantinea', from: -417, to: -417, sea: false, name: 'The Argive alliance against Sparta', where: 'Mantinea', card: 'mantinea', won: false },
  { id: 'sicily', from: -414, to: -412, sea: true, name: 'The Sicilian expedition', where: 'Syracuse', card: 'syracuse', won: false, deadly: 3 },
  { id: 'cyzicus', from: -409, to: -409, sea: true, name: 'The war in the Hellespont', where: 'Cyzicus', card: 'cyzicus', won: true },
  { id: 'arginusae', from: -405, to: -405, sea: true, name: 'The relief of Mytilene', where: 'Arginusae', card: 'arginusae', won: true },
  { id: 'aegospotami', from: -404, to: -404, sea: true, name: 'The last fleet', where: 'Aegospotami', card: 'aegospotami', won: false, deadly: 2 },
  { id: 'nemea', from: -393, to: -393, sea: false, name: 'The Corinthian War', where: 'the Nemea river', card: 'nemea', won: false },
  { id: 'lechaeum', from: -389, to: -389, sea: false, name: 'Iphicrates’s light troops', where: 'Lechaeum', card: 'lechaeum', won: true },
  { id: 'naxos', from: -375, to: -375, sea: true, name: 'The war at sea against Sparta', where: 'Naxos', card: 'naxos', won: true },
  { id: 'mantinea2', from: -361, to: -361, sea: false, name: 'Athens and Sparta against Thebes', where: 'Mantinea', card: 'mantinea2', won: true },
  { id: 'chaeronea', from: -337, to: -337, sea: false, name: 'The war against Philip', where: 'Chaeronea', card: 'chaeronea', won: false, deadly: 2 },
  { id: 'lamian', from: -322, to: -321, sea: false, name: 'The Lamian War', where: 'Crannon', card: 'crannon', won: false },
];
export function warIn(y: number): GreekWar | undefined { return GREEK_WARS.find((w) => y >= w.from && y <= w.to); }

export interface GreekTrade { id: string; name: string; desc: string; pay: number; stat: 'fitness' | 'smarts' | 'looks' | 'discipline'; who: 'men' | 'women' | 'any'; min?: number }
/** Yearly earnings in drachmas for a competent worker (skill 50). A drachma was a good day’s wage. */
export const GREEK_TRADES: GreekTrade[] = [
  { id: 'potter', name: 'Potter', desc: 'Throwing and painting pots in the Kerameikos — the black and red ware all Greece buys.', pay: 300, stat: 'discipline', who: 'any' },
  { id: 'mason', name: 'Stonemason', desc: 'Cutting marble from Pentelikon for temples and walls; a drachma a day on the public works.', pay: 320, stat: 'fitness', who: 'men' },
  { id: 'carpenter', name: 'Carpenter', desc: 'Roof beams, doors, and the timbers of triremes in the shipsheds.', pay: 320, stat: 'fitness', who: 'men' },
  { id: 'smith', name: 'Bronzesmith', desc: 'Helmets, shields and statues in the smithies near the temple of Hephaistos.', pay: 340, stat: 'fitness', who: 'men' },
  { id: 'shoemaker', name: 'Shoemaker', desc: 'Sandals and boots; your shop is where people talk philosophy.', pay: 260, stat: 'discipline', who: 'men' },
  { id: 'fisher', name: 'Fisherman', desc: 'Out of the Piraeus at dawn for tunny, mullet and squid.', pay: 240, stat: 'fitness', who: 'men' },
  { id: 'tanner', name: 'Tanner', desc: 'A stinking trade, and a profitable one — Cleon’s family were tanners.', pay: 380, stat: 'discipline', who: 'men' },
  { id: 'merchant', name: 'Sea trader', desc: 'Grain from the Black Sea, timber from Macedon, wine from Chios — on borrowed money.', pay: 500, stat: 'smarts', who: 'men', min: 45 },
  { id: 'teacher', name: 'Schoolmaster', desc: 'Letters, Homer and the lyre for boys whose fathers can pay.', pay: 300, stat: 'smarts', who: 'men', min: 60 },
  { id: 'doctor', name: 'Doctor', desc: 'Hippocratic medicine: diet, rest, and the occasional knife.', pay: 700, stat: 'smarts', who: 'men', min: 70 },
  { id: 'sculptor', name: 'Sculptor', desc: 'Marble and bronze for the gods and the rich; the best are famous across Greece.', pay: 600, stat: 'looks', who: 'men', min: 55 },
  { id: 'weaver', name: 'Weaver', desc: 'Wool from the distaff to the loom; cloth for the household and for sale.', pay: 180, stat: 'discipline', who: 'women' },
  { id: 'seller', name: 'Market seller', desc: 'Bread, garlands, ribbons or vegetables from a stall in the agora.', pay: 200, stat: 'looks', who: 'any' },
  { id: 'midwife', name: 'Midwife', desc: 'Every birth in the neighbourhood, and the herbs for what comes after.', pay: 260, stat: 'smarts', who: 'women', min: 45 },
];
export const GREEK_TRADE_BY_ID: Record<string, GreekTrade> = Object.fromEntries(GREEK_TRADES.map((t) => [t.id, t]));

export const DEMES = ['Acharnae', 'Marathon', 'Eleusis', 'Piraeus', 'Kerameikos', 'Kollytos', 'Melite', 'Sounion', 'Alopeke', 'Kydathenaion', 'Cholargos', 'Thorikos'];
export const METIC_HOMES = ['Miletus', 'Corinth', 'Syracuse', 'Samos', 'Phoenicia', 'Thrace', 'Chios', 'Megara'];
/** Net yearly yield of a field (about a hectare) of olives, grain and vines, in drachmas. */
export const FIELD_YIELD = 30;
export const FIELD_PRICE = 300;
export const PANOPLY = 90;
export const METIC_TAX = 12;

export interface Oracle { q: string; a: string; fx: 'good' | 'bad' | 'none' }
export const ORACLES: Oracle[] = [
  { q: 'Will my venture prosper?', a: '“The bronze that is struck rings loudest.” You decide this means yes.', fx: 'good' },
  { q: 'Should I marry?', a: '“The swallow returns to the house that does not chase it.” Nobody can agree what it means.', fx: 'none' },
  { q: 'Will my son be well?', a: '“He will see the sea before you do.” You choose to be comforted.', fx: 'good' },
  { q: 'Should I go to war?', a: '“If you cross the river, a great army will be destroyed.” It does not say whose.', fx: 'none' },
  { q: 'Have I offended the gods?', a: '“The god sees the smoke of every altar.” You sacrifice a bull on the way home, to be safe.', fx: 'bad' },
  { q: 'Who is the wisest man in Athens?', a: '“No one is wiser than Socrates.” Socrates, they say, has been trying to prove it wrong ever since.', fx: 'none' },
];
