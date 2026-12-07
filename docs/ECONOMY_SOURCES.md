# Economy reference data — sources and confidence

BL stores money as integers: cents (or the local minor unit) in modern lives,
farthings in Medieval Life (£1 = 20s = 240d = 960 farthings). Nothing in the
economy is created from nothing: purchases move coin from the buyer to a real
seller (a shop's till, a market's traders, the lord, the miller) and goods
from the seller's stock to the buyer.

## Modern prices (src/content/items.ts)

| What | How it was set | Confidence |
|---|---|---|
| Groceries, drinks, household goods | Typical 2025–26 US retail prices (e.g. bread $3.50, a dozen eggs $3.60, a gallon of milk $4.20, takeaway coffee $4.50, fast-food meal $11, casual restaurant meal $28), in line with the ranges in the Project Infinity brief and the US Bureau of Labor Statistics "Average Price Data" series | Medium — typical values, not live data |
| Clothing, electronics, furniture, sport and hobby goods | Typical US list prices for an ordinary mid-range product of each kind (budget/mid/flagship phones $199/$499/$1,099; budget laptop $450; sofa $900) | Medium |
| Collectibles and art | Indicative dealer prices; each object also has a hidden "true worth" multiplier and may be a replica, so the price on the tag is not the price it will fetch | Low — deliberately uncertain |

Prices are converted per country using each country's existing price level and
exchange rate (src/content/world.ts), so £40,000 and ¥40,000 are never treated as
the same thing. In the Realistic economy general prices follow the simulated
inflation rate; **Stable prices** (an economy option, or the Infinity Mode switch
"Freeze inflation") sets general inflation to zero while booms and recessions
continue. Over very long lives the game performs currency reforms (1 new unit =
1,000 old) and share splits, as real economies do, so numbers stay exact.

## Medieval prices (src/content/items.ts, src/content/medieval.ts)

England, 1340s — a deflationary decade before the Black Death.

| What | In game | Evidence |
|---|---|---|
| Wheat | about 2d a peck (5s a quarter of 32 pecks); dearer before harvest, cheaper after; a bad season raises it | Exeter wheat prices 1326–37 ran between about 3.9s and 8.4s a quarter (Records of Buckinghamshire 20/1, citing the Exeter series); Munro describes the 1340s as deflationary |
| Labourer's day wage | 1½d (3d at harvest); about 1.8× after the pestilence | Munro, "Wage-stickiness" and "Before and after the Black Death": carpenters' rates were unusually low just before the plague and rose far above the statutory rates in the 1360s–70s |
| Lay subsidy (the king's fifteenth) | 1/15 of the value of movable goods, only above 10s | The 1330s–40s subsidies exempted those worth less than 10 shillings (Records of Bucks 20/1) |
| Ale | 1d a gallon; about three pints a day | The National Archives, "Living in the 14th century" (ale consumption around three pints per person per day by the late fourteenth century) |
| Livestock, tools, cloth | cow 10s, ox 13s, sheep 1s 6d, pig 2s 6d, hen 1d; sickle 2d, scythe 7d; russet cloth 8d an ell | Typical values reported in the price series of Thorold Rogers and D. L. Farmer (Agrarian History of England and Wales vol. II) | 
| Food value of stores | 1 point ≈ 36 kcal; an adult doing field work needs ~70 points (≈2,500 kcal) a day; a peck of wheat ≈ 625 points | Standard food-energy values applied to period measures |

Confidence: **medium** for grain prices and wages (well-documented series),
**low–medium** for individual goods (prices varied a great deal by place and
year). These are plausible estimates, not exact conversions, and there is no
exchange rate between medieval pence and modern dollars in the game.

Sources:
- [Records of Buckinghamshire 20/1 — the 1330s lay subsidy and Exeter wheat prices](https://archaeologydataservice.ac.uk/catalogue/adsdata/arch-6172-1/dissemination/Records_20-1/rob_20_1_57.pdf)
- [John Munro, "Before and after the Black Death"](https://www.economics.utoronto.ca/munro5/MunroBlackDeathCopenhagen.pdf)
- [John Munro, TMC12 (wages and price indexes, 1331–1450)](https://www.economics.utoronto.ca/munro5/TMC12-Munro.pdf)
- [LSE, "It's not just about the money: a reappraisal of medieval English agricultural wages"](https://www.lse.ac.uk/research/research-for-the-world/economics/its-not-just-about-the-money-a-reappraisal-of-medieval-english-agricultural-wages)
- [The National Archives, Living in the 14th century](https://www.nationalarchives.gov.uk/currency-converter/living-in-the-14th-century/)
