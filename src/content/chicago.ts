// Chicago from 1920: Prohibition and jazz, the stockyards and the steel mills,
// the Outfit and the machine, the Crash, the Depression and the New Deal, and the
// Second World War. The Great Migration has brought tens of thousands of Black
// families north from the Deep South; the city’s neighbourhoods are each their
// own world, and the lines between them were drawn on purpose. Money: dollars
// and cents. A packinghouse worker earned about $1,100 a year in 1920.

export const USD = (n: number): number => Math.round(n * 100);
export const CHI_START = 1920;
export const CHI_C = 'chicago1920';

export type ChiClass = 'worker' | 'clerk' | 'shopkeeper' | 'professional' | 'rich';
export const CHI_CLASS_NAME: Record<ChiClass, string> = {
  worker: 'A working family — the stockyards, the mills, two rooms and a stove',
  clerk: 'A clerk’s family — a collar and tie, a desk downtown, a flat with a porch',
  shopkeeper: 'A shopkeeping family — a store on the corner and the flat upstairs',
  professional: 'A professional family — a doctor’s house, books and a piano',
  rich: 'A rich family — a mansion on the Gold Coast, a chauffeur and stocks',
};
export type ChiOrigin = 'american' | 'irish' | 'polish' | 'italian' | 'black' | 'jewish';
export const CHI_ORIGIN_NAME: Record<ChiOrigin, string> = {
  american: 'Old-stock American', irish: 'Irish', polish: 'Polish', italian: 'Italian', black: 'Black', jewish: 'Jewish',
};
export const CHI_HOOD: Record<ChiOrigin, string> = {
  american: 'Hyde Park', irish: 'Bridgeport', polish: 'Back of the Yards', italian: 'Little Italy', black: 'Bronzeville', jewish: 'Maxwell Street',
};

export const PRESIDENTS: { name: string; from: number }[] = [
  { name: 'President Wilson', from: 1920 }, { name: 'President Harding', from: 1921 }, { name: 'President Coolidge', from: 1923 }, { name: 'President Hoover', from: 1929 },
  { name: 'President Roosevelt', from: 1933 }, { name: 'President Truman', from: 1945 }, { name: 'President Eisenhower', from: 1953 }, { name: 'President Kennedy', from: 1961 },
  { name: 'President Johnson', from: 1963 }, { name: 'President Nixon', from: 1969 },
];
export function presidentOf(y: number): string { let n = PRESIDENTS[0]!.name; for (const p of PRESIDENTS) if (y >= p.from) n = p.name; return n; }
export const MAYORS: { name: string; from: number }[] = [
  { name: 'Mayor Thompson', from: 1920 }, { name: 'Mayor Dever', from: 1923 }, { name: 'Mayor Thompson', from: 1927 }, { name: 'Mayor Cermak', from: 1931 },
  { name: 'Mayor Kelly', from: 1933 }, { name: 'Mayor Kennelly', from: 1947 }, { name: 'Mayor Daley', from: 1955 },
];
export function mayorOf(y: number): string { let n = MAYORS[0]!.name; for (const p of MAYORS) if (y >= p.from) n = p.name; return n; }
export const isMayoral = (y: number): boolean => (y - 1923) % 4 === 0;
export const isPresidential = (y: number): boolean => y % 4 === 0;

export type ChiFx = 'prohibition' | 'repeal' | 'crash' | 'banks' | 'newdeal' | 'fair' | 'war' | 'peace' | 'gibill';
export interface ChiChronicle { id: string; y: number; text: string; tone: 'good' | 'bad' | 'neutral'; fx?: ChiFx }
export const CHI_CHRONICLE: ChiChronicle[] = [
  { id: 'dry', y: 1920, tone: 'neutral', fx: 'prohibition', text: 'Prohibition: from midnight on January 16th, no beer, wine or liquor may be made, sold or carried anywhere in the United States. The saloons have shut. Within a week there are speakeasies behind half the doors in town.' },
  { id: 'nineteenth', y: 1920, tone: 'good', text: 'The Nineteenth Amendment: women everywhere in the country may vote.' },
  { id: 'blacksox', y: 1920, tone: 'bad', text: 'Eight White Sox players are indicted for throwing the 1919 World Series to the gamblers. “Say it ain’t so, Joe.”' },
  { id: 'riot1919', y: 1920, tone: 'bad', text: 'The city still has not got over last summer: a Black teenager drowned off the 29th Street beach after white men threw stones at him, and a week of rioting left thirty-eight people dead and a thousand families burned out.' },
  { id: 'armstrong', y: 1922, tone: 'good', text: 'A young cornet player from New Orleans, Louis Armstrong, has come up on the train to join King Oliver’s band at the Lincoln Gardens. The South Side has never heard anything like it.' },
  { id: 'defender', y: 1923, tone: 'neutral', text: 'The Chicago Defender, carried south by Pullman porters, is still telling Black families in Mississippi and Alabama to come north — and they are still coming, a train at a time.' },
  { id: 'leopold', y: 1924, tone: 'bad', text: 'Two rich university students, Leopold and Loeb, have murdered a fourteen-year-old boy for the thrill of it. Clarence Darrow has saved them from the rope.' },
  { id: 'capone', y: 1925, tone: 'bad', text: 'Johnny Torrio has been shot outside his home and has gone back to Italy. His man Al Capone runs the Outfit now — beer, brothels and gambling, and half the police.' },
  { id: 'porters', y: 1925, tone: 'good', text: 'The Pullman porters have formed a union, the Brotherhood of Sleeping Car Porters, under A. Philip Randolph. The Pullman Company says it will never recognise it.' },
  { id: 'longcount', y: 1927, tone: 'neutral', text: 'A hundred thousand people at Soldier Field for Dempsey against Tunney: the “long count”, and Tunney gets up to win.' },
  { id: 'depriest', y: 1928, tone: 'good', text: 'Oscar De Priest of the South Side has been elected to Congress — the first Black congressman in the twentieth century, and the first ever from the North.' },
  { id: 'valentine', y: 1929, tone: 'bad', text: 'The St. Valentine’s Day Massacre: seven men of Bugs Moran’s North Side gang lined up against a garage wall on Clark Street and shot by men dressed as policemen.' },
  { id: 'crash', y: 1929, tone: 'bad', fx: 'crash', text: 'Black Tuesday: the stock market has collapsed. Fortunes made on paper over ten years have gone in a week.' },
  { id: 'banks1930', y: 1930, tone: 'bad', fx: 'banks', text: 'Banks are failing across the city. When the rumour goes round, the line at the door is around the block by morning.' },
  { id: 'taxes', y: 1931, tone: 'neutral', text: 'Al Capone has been convicted — not of murder, but of not paying his income tax. Eleven years.' },
  { id: 'cermak', y: 1931, tone: 'neutral', text: 'Anton Cermak, a Bohemian immigrant, has beaten Big Bill Thompson for mayor and built the Democratic machine out of every ethnic ward in the city.' },
  { id: 'scrip', y: 1932, tone: 'bad', fx: 'banks', text: 'The city is broke. Teachers are being paid in scrip, or not at all; a third of the city is out of work, and there are shantytowns on the lakefront.' },
  { id: 'fdr', y: 1932, tone: 'good', text: 'At the convention in Chicago Stadium, Franklin Roosevelt has promised “a new deal for the American people.”' },
  { id: 'cermakshot', y: 1933, tone: 'bad', text: 'Mayor Cermak has been shot in Miami by a man aiming at the new President, and has died. Ed Kelly is mayor.' },
  { id: 'fair', y: 1933, tone: 'good', fx: 'fair', text: 'A Century of Progress: the world’s fair has opened on the lakefront, lit by starlight caught in a telescope. Sally Rand dances with fans.' },
  { id: 'repeal', y: 1933, tone: 'good', fx: 'repeal', text: 'Repeal! Prohibition is over, and you can drink a beer in a tavern again without a password.' },
  { id: 'newdeal', y: 1933, tone: 'good', fx: 'newdeal', text: 'The New Deal: banks reopened with the government standing behind the deposits, and the Civilian Conservation Corps taking young men to plant forests.' },
  { id: 'dillinger', y: 1934, tone: 'neutral', text: 'John Dillinger, Public Enemy Number One, was shot dead by the FBI outside the Biograph Theater on Lincoln Avenue.' },
  { id: 'redline', y: 1934, tone: 'bad', text: 'The new Federal Housing Administration will insure mortgages — but in practice not in neighbourhoods the government’s maps shade red, and every Black neighbourhood in the city is shaded red.' },
  { id: 'wpa', y: 1935, tone: 'good', fx: 'newdeal', text: 'The Works Progress Administration: jobs for the jobless, building roads, schools and parks — and paying artists, writers and musicians too. Social Security is law.' },
  { id: 'memorialday', y: 1937, tone: 'bad', text: 'The Memorial Day Massacre: police fired on striking steelworkers and their families outside Republic Steel and killed ten men.' },
  { id: 'louis', y: 1938, tone: 'good', text: 'Joe Louis knocked out Max Schmeling in the first round. The whole South Side poured into the streets.' },
  { id: 'war1939', y: 1939, tone: 'neutral', text: 'War in Europe: Germany has invaded Poland. In Back of the Yards, families are waiting for letters that do not come.' },
  { id: 'draft', y: 1940, tone: 'neutral', text: 'The first peacetime draft in American history: every man from 21 to 35 must register.' },
  { id: 'pearl', y: 1941, tone: 'bad', fx: 'war', text: 'Pearl Harbor. The United States is at war with Japan, Germany and Italy.' },
  { id: 'subway', y: 1943, tone: 'good', text: 'The State Street subway has opened.' },
  { id: 'peace', y: 1945, tone: 'good', fx: 'peace', text: 'The war is over: Germany in May, Japan in August, after the atomic bombs on Hiroshima and Nagasaki. It comes out that the first nuclear chain reaction was made in 1942 under the football stands at Stagg Field, on the South Side.' },
  { id: 'gibill', y: 1945, tone: 'good', fx: 'gibill', text: 'The GI Bill: veterans can go to college, or buy a house, with the government paying.' },
  { id: 'covenants', y: 1948, tone: 'good', text: 'The Supreme Court says the courts may no longer enforce restrictive covenants — the deeds that kept Black families out of white neighbourhoods.' },
  { id: 'korea', y: 1950, tone: 'bad', fx: 'war', text: 'War in Korea.' },
  { id: 'armistice', y: 1953, tone: 'neutral', fx: 'peace', text: 'An armistice in Korea.' },
  { id: 'till', y: 1955, tone: 'bad', text: 'Emmett Till, fourteen, of the South Side, has been murdered while visiting family in Mississippi. His mother had the coffin left open at the funeral so that the world would see.' },
];

export interface ChiWar { id: string; from: number; to: number; name: string; where: string; card: string; won: boolean; deadly?: number }
export const CHI_WARS: ChiWar[] = [
  { id: 'torch', from: 1942, to: 1942, name: 'The Second World War', where: 'North Africa', card: 'northafrica', won: true },
  { id: 'italy', from: 1943, to: 1943, name: 'The Second World War', where: 'Italy', card: 'italy', won: true, deadly: 1.5 },
  { id: 'normandy', from: 1944, to: 1944, name: 'The Second World War', where: 'Normandy', card: 'normandy', won: true, deadly: 2 },
  { id: 'bulge', from: 1945, to: 1945, name: 'The Second World War', where: 'the Ardennes and the Rhine', card: 'bulge', won: true, deadly: 1.5 },
  { id: 'korea', from: 1950, to: 1953, name: 'The Korean War', where: 'Korea', card: 'korea', won: false, deadly: 1.5 },
];
export function chiWarIn(y: number): ChiWar | undefined { return CHI_WARS.find((w) => y >= w.from && y <= w.to); }

export interface ChiTrade { id: string; name: string; desc: string; pay: number; who: 'men' | 'women' | 'any'; min?: number; from?: number; degree?: boolean; only?: ChiOrigin }
/** Yearly earnings in dollars for an ordinary worker, at 1920s wages. */
export const CHI_TRADES: ChiTrade[] = [
  { id: 'packing', name: 'Packinghouse worker', pay: 1100, who: 'any', desc: 'The killing floor at the Union Stock Yards: “everything but the squeal.”' },
  { id: 'steel', name: 'Steelworker', pay: 1500, who: 'men', desc: 'Twelve-hour shifts at the open hearth in South Chicago.' },
  { id: 'laborer', name: 'Labourer', pay: 1000, who: 'men', desc: 'Digging, hauling, loading — whatever pays by the day.' },
  { id: 'garment', name: 'Garment worker', pay: 800, who: 'any', desc: 'Piecework at a sewing machine in a loft on Market Street.' },
  { id: 'porter', name: 'Pullman porter', pay: 1100, who: 'men', only: 'black', desc: 'Making up the berths, shining the shoes and answering to “George”, for wages and tips across the whole country.' },
  { id: 'streetcar', name: 'Streetcar motorman', pay: 1600, who: 'men', desc: 'The Halsted Street line, end to end, all day.' },
  { id: 'hawthorne', name: 'Factory worker at the Hawthorne Works', pay: 1300, who: 'any', desc: 'Telephones for the whole country, made by forty thousand people in Cicero.' },
  { id: 'shopclerk', name: 'Shop clerk at Marshall Field’s', pay: 900, who: 'any', desc: '“Give the lady what she wants.”' },
  { id: 'clerk', name: 'Office clerk', pay: 1300, who: 'any', min: 45, desc: 'Ledgers, invoices and a desk in the Loop.' },
  { id: 'typist', name: 'Typist', pay: 1100, who: 'women', min: 45, desc: 'Sixty words a minute in a typing pool on LaSalle Street.' },
  { id: 'phone', name: 'Telephone operator', pay: 950, who: 'women', desc: '“Number, please.”' },
  { id: 'shop', name: 'Shopkeeper', pay: 1700, who: 'any', desc: 'A grocery, a bakery or a dry-goods store, and the credit book under the counter.' },
  { id: 'musician', name: 'Jazz musician', pay: 1400, who: 'any', desc: 'The Sunset Café, the Dreamland, the Plantation — till four in the morning.' },
  { id: 'teacher', name: 'Schoolteacher', pay: 1600, who: 'any', min: 50, desc: 'Forty-five children to a room, and in 1932 paid in scrip.' },
  { id: 'nurse', name: 'Nurse', pay: 1300, who: 'women', min: 45, desc: 'Cook County Hospital: the whole city comes through its doors.' },
  { id: 'reporter', name: 'Newspaper reporter', pay: 1800, who: 'any', min: 55, desc: 'The Tribune, the Daily News, the Defender — a scoop before the other papers.' },
  { id: 'lawyer', name: 'Lawyer', pay: 4000, who: 'any', min: 60, degree: true, desc: 'Wills, contracts, the criminal courts at 26th and California.' },
  { id: 'doctor', name: 'Doctor', pay: 5000, who: 'any', min: 65, degree: true, desc: 'House calls, a black bag, and a waiting room on the ground floor.' },
  { id: 'warplant', name: 'War plant worker', pay: 2400, who: 'any', from: 1942, desc: 'Bombers and engines at the Dodge plant on Cicero Avenue, around the clock.' },
];
export const CHI_TRADE_BY_ID: Record<string, ChiTrade> = Object.fromEntries(CHI_TRADES.map((t) => [t.id, t]));

export interface ChiRank { id: string; title: string; female?: string; pay: number; standing: number; smarts?: number }
export const CHI_TRACKS: Record<'police' | 'machine' | 'outfit' | 'army', ChiRank[]> = {
  police: [
    { id: 'patrolman', title: 'Patrolman', female: 'Policewoman', pay: 2000, standing: 0 },
    { id: 'sergeant', title: 'Police sergeant', pay: 2500, standing: 25 },
    { id: 'lieutenant', title: 'Police lieutenant', pay: 3000, standing: 40, smarts: 45 },
    { id: 'captain', title: 'Police captain', pay: 4000, standing: 55, smarts: 50 },
  ],
  machine: [
    { id: 'precinct', title: 'Precinct captain', pay: 1500, standing: 0 },
    { id: 'committeeman', title: 'Ward committeeman', pay: 2500, standing: 40 },
    { id: 'alderman', title: 'Alderman', pay: 3000, standing: 55, smarts: 45 },
    { id: 'mayor', title: 'Mayor of Chicago', pay: 18000, standing: 75, smarts: 50 },
  ],
  outfit: [
    { id: 'lookout', title: 'Lookout for the Outfit', pay: 1500, standing: 0 },
    { id: 'driver', title: 'Beer runner', pay: 3000, standing: 15 },
    { id: 'collector', title: 'Collector', pay: 5000, standing: 30 },
    { id: 'lieutenant', title: 'Lieutenant in the Outfit', pay: 10000, standing: 50 },
    { id: 'boss', title: 'Boss of the Outfit', pay: 40000, standing: 85, smarts: 50 },
  ],
  army: [
    { id: 'private', title: 'Private', female: 'WAC private', pay: 600, standing: 0 },
    { id: 'corporal', title: 'Corporal', female: 'WAC corporal', pay: 800, standing: 10 },
    { id: 'sergeant', title: 'Sergeant', female: 'WAC sergeant', pay: 1000, standing: 25 },
    { id: 'lieutenant', title: 'Lieutenant', female: 'WAC lieutenant', pay: 1800, standing: 40, smarts: 55 },
    { id: 'captain', title: 'Captain', female: 'WAC captain', pay: 2400, standing: 55, smarts: 55 },
  ],
};

/** The stock market, year by year: what a dollar in stocks became over the year. */
export function marketReturn(y: number): number {
  if (y <= 1921) return 0.9;
  if (y <= 1927) return 1.2;
  if (y === 1928) return 1.35;
  const t: Record<number, number> = { 1929: 0.6, 1930: 0.7, 1931: 0.5, 1932: 0.8, 1933: 1.5, 1934: 1, 1935: 1.4, 1936: 1.25, 1937: 0.65, 1938: 1.25, 1939: 0.95, 1940: 0.9, 1941: 0.9 };
  if (t[y] !== undefined) return t[y]!;
  if (y <= 1945) return 1.15;
  return 1.08;
}
/** How likely a working person was to lose their job in a year of the Depression. */
export function layoffRisk(y: number): number {
  const t: Record<number, number> = { 1930: 0.12, 1931: 0.2, 1932: 0.28, 1933: 0.25, 1934: 0.2, 1935: 0.18, 1936: 0.14, 1937: 0.12, 1938: 0.18, 1939: 0.14, 1940: 0.1 };
  return t[y] ?? 0.04;
}
/** Wages and prices against the 1920s: the Depression cut both; the war pushed both up. */
export function wageLevel(y: number): number { return y >= 1931 && y <= 1935 ? 0.7 : y >= 1936 && y <= 1940 ? 0.85 : y >= 1942 && y <= 1945 ? 1.4 : y >= 1946 ? 1.6 + (y - 1946) * 0.04 : 1; }
export function priceLevel(y: number): number { return y >= 1931 && y <= 1940 ? 0.8 : y >= 1942 && y <= 1945 ? 1.1 : y >= 1946 ? 1.35 + (y - 1946) * 0.03 : 1; }

export const KEEP_ADULT = 340;
export const BUNGALOW = 5000;
export const COLLEGE = 1600;
