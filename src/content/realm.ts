// The realm beyond the village: kings, the French war, and the news that
// reached a Midlands manor in the later fourteenth century. Day numbers are
// 0-based days of the year (1 January = 0), as in the medieval engine.

export interface Campaign {
  id: string;
  /** year the army musters */
  y: number;
  name: string;
  /** where it was fought, for the journal */
  where: string;
  /** day of the year the army sails or marches */
  start: number;
  /** days away from home, door to door */
  days: number;
  /** the decisive card for this campaign (deck war_named) */
  card: string;
  kind: 'battle' | 'siege' | 'raid' | 'naval' | 'border';
  /** did the English side come off best? */
  won: boolean;
}

/** The English campaigns of the Hundred Years’ War and the border wars, 1340–1418. */
export const CAMPAIGNS: Campaign[] = [
  { id: 'sluys', y: 1340, name: 'The Sluys and Tournai campaign', where: 'Sluys and Tournai, in Flanders', start: 165, days: 95, card: 'sluys', kind: 'naval', won: true },
  { id: 'morlaix', y: 1342, name: 'The Breton expedition', where: 'Brittany', start: 225, days: 110, card: 'morlaix', kind: 'battle', won: true },
  { id: 'auberoche', y: 1345, name: 'The Earl of Derby’s expedition to Gascony', where: 'Gascony', start: 160, days: 140, card: 'auberoche', kind: 'battle', won: true },
  { id: 'crecy', y: 1346, name: 'The Crécy campaign', where: 'Normandy and Picardy', start: 180, days: 85, card: 'crecy', kind: 'battle', won: true },
  { id: 'calais', y: 1347, name: 'The siege of Calais', where: 'Calais', start: 90, days: 130, card: 'calais', kind: 'siege', won: true },
  { id: 'espagnols', y: 1350, name: 'The fleet off Winchelsea', where: 'the sea off Winchelsea', start: 220, days: 30, card: 'espagnols', kind: 'naval', won: true },
  { id: 'grande', y: 1355, name: 'The Black Prince’s great chevauchée', where: 'Languedoc', start: 250, days: 110, card: 'grande', kind: 'raid', won: true },
  { id: 'poitiers', y: 1356, name: 'The Poitiers campaign', where: 'Aquitaine and Poitou', start: 185, days: 120, card: 'poitiers', kind: 'battle', won: true },
  { id: 'reims', y: 1359, name: 'The Reims campaign', where: 'Champagne and Burgundy', start: 280, days: 150, card: 'reims', kind: 'siege', won: false },
  { id: 'najera', y: 1367, name: 'The Nájera campaign', where: 'Castile', start: 30, days: 140, card: 'najera', kind: 'battle', won: true },
  { id: 'knolles', y: 1370, name: 'Sir Robert Knolles’s chevauchée', where: 'Picardy and the Île-de-France', start: 200, days: 120, card: 'knolles', kind: 'raid', won: false },
  { id: 'gaunt', y: 1373, name: 'John of Gaunt’s great chevauchée', where: 'from Calais across France to Bordeaux', start: 210, days: 150, card: 'gaunt', kind: 'raid', won: false },
  { id: 'buckingham', y: 1380, name: 'The Earl of Buckingham’s chevauchée', where: 'Champagne and Brittany', start: 200, days: 150, card: 'buckingham', kind: 'raid', won: false },
  { id: 'ypres', y: 1383, name: 'The Bishop of Norwich’s crusade', where: 'Flanders', start: 130, days: 120, card: 'ypres', kind: 'siege', won: false },
  { id: 'scotland', y: 1385, name: 'King Richard’s march into Scotland', where: 'the Lowlands of Scotland', start: 190, days: 40, card: 'scotland', kind: 'border', won: true },
  { id: 'otterburn', y: 1388, name: 'The Otterburn campaign', where: 'Northumberland', start: 210, days: 35, card: 'otterburn', kind: 'border', won: false },
  { id: 'shrewsbury', y: 1403, name: 'The Shrewsbury campaign', where: 'Shrewsbury', start: 190, days: 30, card: 'shrewsbury', kind: 'battle', won: true },
  { id: 'wales', y: 1405, name: 'The war against Glyn Dŵr', where: 'the Welsh March', start: 140, days: 60, card: 'wales', kind: 'border', won: true },
  { id: 'agincourt', y: 1415, name: 'The Agincourt campaign', where: 'Harfleur and Picardy', start: 190, days: 100, card: 'agincourt', kind: 'battle', won: true },
  { id: 'caen', y: 1417, name: 'The conquest of Normandy', where: 'Caen and lower Normandy', start: 210, days: 150, card: 'caen', kind: 'siege', won: true },
  { id: 'rouen', y: 1418, name: 'The siege of Rouen', where: 'Rouen', start: 210, days: 165, card: 'rouen', kind: 'siege', won: true },
];

/** Generic campaigns for Alternate History lives (and the decisive card each draws). */
export const ALT_CAMPAIGNS: Omit<Campaign, 'y' | 'start' | 'won'>[] = [
  { id: 'alt_raid', name: 'A summer chevauchée in France', where: 'northern France', days: 90, card: 'skirmish', kind: 'raid' },
  { id: 'alt_battle', name: 'The king’s great expedition', where: 'France', days: 110, card: 'pitched', kind: 'battle' },
  { id: 'alt_siege', name: 'A siege across the sea', where: 'a French town', days: 120, card: 'mine', kind: 'siege' },
  { id: 'alt_border', name: 'A march against the Scots', where: 'the Scottish border', days: 40, card: 'skirmish', kind: 'border' },
];

export interface King { name: string; from: number; to: number }
export const KINGS: King[] = [
  { name: 'Edward III', from: 1327, to: 1377 },
  { name: 'Richard II', from: 1377, to: 1399 },
  { name: 'Henry IV', from: 1399, to: 1413 },
  { name: 'Henry V', from: 1413, to: 1422 },
  { name: 'Henry VI', from: 1422, to: 1471 },
];
export function kingIn(year: number): King { return KINGS.find((k) => year >= k.from && year < k.to) ?? KINGS[KINGS.length - 1]!; }

/** War or peace with France, year by year (truces counted as peace for the levy). */
export function atWar(year: number): boolean {
  return (year >= 1337 && year <= 1347) || (year >= 1355 && year <= 1360) || (year >= 1369 && year <= 1389) || (year >= 1400 && year <= 1405) || year >= 1415;
}

export type ChronEffect = 'polltax4' | 'polltax12' | 'plague2' | 'rising' | 'labourers' | 'archery' | 'peace' | 'war';
export interface Chronicle { id: string; y: number; doy: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: ChronEffect }

/** News as it reached the village — usually a week or more after the event. */
export const CHRONICLE: Chronicle[] = [
  { id: 'sluys', y: 1340, doy: 186, tone: 'good', text: 'Word came that the king’s fleet has destroyed the French navy at Sluys. The priest gave thanks at Mass.' },
  { id: 'crecy', y: 1346, doy: 250, tone: 'good', text: 'News from France: the king has beaten the French at a place called Crécy. They say English archers cut down the flower of French chivalry.' },
  { id: 'nevilles', y: 1346, doy: 300, tone: 'good', text: 'The Scots invaded while the king was in France and were beaten at Neville’s Cross. King David of Scotland is a prisoner.' },
  { id: 'calais', y: 1347, doy: 226, tone: 'good', text: 'Calais has fallen after a year’s siege. The burghers came out with halters round their necks, and the queen begged their lives.' },
  { id: 'labourers', y: 1349, doy: 170, tone: 'bad', fx: 'labourers', text: 'The king’s Ordinance of Labourers was cried on the green: no one may take more wages than before the pestilence, on pain of prison.' },
  { id: 'statute', y: 1351, doy: 45, tone: 'bad', fx: 'labourers', text: 'Parliament has made the Ordinance a Statute of Labourers. Justices will ride round to punish those who ask for high wages.' },
  { id: 'poitiers', y: 1356, doy: 275, tone: 'good', text: 'A messenger brought great news: the Black Prince has beaten the French at Poitiers and taken King John of France prisoner.' },
  { id: 'bretigny', y: 1360, doy: 140, tone: 'good', fx: 'peace', text: 'A peace has been made with France at Brétigny. King John is to be ransomed for three million crowns, and the levies sent home.' },
  { id: 'plague2', y: 1361, doy: 120, tone: 'bad', fx: 'plague2', text: 'The pestilence has come again. This time it takes the children and the young men most of all.' },
  { id: 'archery', y: 1363, doy: 150, tone: 'neutral', fx: 'archery', text: 'The king commands that every able-bodied man shall practise with the bow on Sundays and holy days, and give up football and other idle games.' },
  { id: 'warback', y: 1369, doy: 160, tone: 'bad', fx: 'war', text: 'The French king has declared the peace broken. The war is begun again, and there is talk of new taxes.' },
  { id: 'blackprince', y: 1376, doy: 168, tone: 'bad', text: 'The Black Prince is dead, worn out by a long sickness. The bells were tolled for him at St Mary’s.' },
  { id: 'polltax77', y: 1377, doy: 60, tone: 'bad', fx: 'polltax4', text: 'A new kind of tax: a groat (fourpence) from every man and woman over fourteen. The collectors will come to the manor.' },
  { id: 'edward', y: 1377, doy: 180, tone: 'neutral', text: 'King Edward is dead after fifty years on the throne. His grandson Richard, a boy of ten, is to be king.' },
  { id: 'polltax79', y: 1379, doy: 130, tone: 'bad', fx: 'polltax4', text: 'Another poll tax, graded by rank. Labourers and husbandmen pay a groat a head again.' },
  { id: 'polltax81', y: 1381, doy: 20, tone: 'bad', fx: 'polltax12', text: 'A third poll tax — a shilling a head this time, three times the last. People are hiding daughters and old parents from the collectors.' },
  { id: 'rising', y: 1381, doy: 152, tone: 'bad', fx: 'rising', text: 'The commons of Essex and Kent have risen against the poll tax. They are burning manor records and marching on London. Men here are talking of joining them.' },
  { id: 'smithfield', y: 1381, doy: 166, tone: 'bad', text: 'At Smithfield the Mayor of London killed Wat Tyler, the rebels’ captain. The young king rode out and promised the commons freedom, and they went home.' },
  { id: 'revoked', y: 1381, doy: 183, tone: 'bad', text: 'The king has revoked every charter of freedom he granted. The justices are hanging rebel leaders up and down the country.' },
  { id: 'pardon', y: 1381, doy: 340, tone: 'good', text: 'Parliament has granted a general pardon for the rising, except for the leaders.' },
  { id: 'deposed', y: 1399, doy: 275, tone: 'neutral', text: 'King Richard has been deposed. His cousin Henry of Lancaster is crowned Henry IV.' },
  { id: 'glyndwr', y: 1400, doy: 270, tone: 'bad', fx: 'war', text: 'Owain Glyn Dŵr has raised Wales in rebellion. Prices of cloth and cattle from the March have doubled.' },
  { id: 'shrewsbury', y: 1403, doy: 210, tone: 'good', text: 'Harry Hotspur rebelled against the king and was killed at Shrewsbury. The king’s son was struck in the face by an arrow and lived.' },
  { id: 'henry5', y: 1413, doy: 85, tone: 'neutral', text: 'King Henry IV is dead. His son, the Prince of Wales, is crowned Henry V.' },
  { id: 'agincourt', y: 1415, doy: 310, tone: 'good', fx: 'war', text: 'A great victory at Agincourt! The king’s small, sick army beat a French host many times its size. The archers carried the day again.' },
  { id: 'troyes', y: 1420, doy: 150, tone: 'good', text: 'By the Treaty of Troyes King Henry is to marry the French princess and be king of France after the mad King Charles.' },
  { id: 'henry6', y: 1422, doy: 250, tone: 'bad', text: 'King Henry V is dead of the flux at Vincennes. His son, a baby of nine months, is king of England and France.' },
];
