# Changelog

## 0.3.0 — 2026-12-06

### A complete visual overhaul
- New "Pine & Coral" identity: deep pine game table, coral signature action, sun for rewards, mint for good news, tomato for bad. Bundled Montserrat and DM Sans fonts (OFL), chunky tactile buttons, a new logo and a bold icon set.
- **Life timeline** rebuilt as a story: age medallions on a life path, colour-coded event categories with icons, illustrated milestone cards for weddings, babies, graduations, new jobs, promotions, retirements, bereavements, serious diagnoses, bankruptcy, jackpots, prison, new homes, businesses and royal moments, plus life chapters that fold away so long lives stay fast.
- **Character art** redrawn from scratch: layered vector portraits with five face shapes, twelve hairstyles, real eyes, brows and mouths, six expressions driven by mood, beards, glasses, earrings, outfits that follow each job or situation (scrubs, suits, uniforms, hi-vis, lab coats, aprons, royal sashes and crowns, prison overalls), and visible ageing from baby to elder. Pets redrawn too.
- **Illustration library**: homes from caravans to castles, 19 vehicle types, workplaces, schools and hospitals, every business industry, life events, city skylines by region, 35 country flags, possessions and achievement medals.
- **Game shell**: icon rail with a "More" flyout, a HUD with animated stat rings, critical-stat warnings, floating stat and money changes, an age odometer and money counter; a compact HUD on tablets; a native-style bottom tab bar with a raised Age button and a "More" sheet on phones.
- **Age Up button** redesigned as the signature control with press feedback, milestone-birthday banners, confetti, sounds and optional vibration; skip ahead 3/5/10 years without animations getting in the way.
- **Event cards** themed by category (romance, medical, career, money, police, family…) with illustrations; result cards show stat changes as chips.
- **Achievements** have medals and rarity (common, rare, epic, legendary) measured from 2,000 simulated lives; rare unlocks get a brief celebration, others a compact notification that never covers the play area.
- Every screen rebuilt: character sheet, occupation (school, career ladder, job board, special careers, prison), relationships with portrait cards, family tree with connecting lines, activities by illustrated category, health centre, finances with net-worth breakdown and market cards, assets with illustrated property and vehicles, business management, challenges, trophy room, world, settings, title screen, character creation with a live preview of the family you will be born into, and a memorial screen.
- Themes: Pine (default), Daylight, OLED, High contrast; six signature colours; reduced motion also follows the operating-system setting.

### Fixed
- Children living at home were charged for the family pet and could fall into debt; parents now pay.
- Adults living with their parents without any income were charged a household contribution every year, spiralling into debt; it is now waived until they have an income.
- Result dialogs never showed the stat changes they described; they now do.

## 0.2.1 — 2026-12-06

### Fixed
- Windows Defender and some browsers reported "virus detected" when downloading BL. This was a false positive caused by how the old installer worked: it created shortcuts with a hidden PowerShell script and removed itself with a hidden command-prompt trick, which antivirus software associates with malware. The installer now uses the standard Windows Shell and registry APIs directly, the game executables (`BL.exe`, `BL-Portable.exe`) contain no installer code at all, and executables are no longer stripped of symbols.

## 0.2.0 — 6 December 2026
* **Businesses:** found and run companies in 34 industries — including a zoo, museum and casino — with staff, pay, prices, marketing, upgrades, branches, loans, dividends, managers, IPOs, sales and insolvency. Businesses are inherited.
* **Royalty:** be born into a royal family; approval, public duties, state visits, succession and abdication.
* **Challenges:** offline daily and weekly challenges, a permanent archive, 8 classic challenges and a custom builder.
* **Mods:** data-only JSON mods for careers, items, activities and events, with validation and safe mode.
* **Supernatural mode (optional):** a vampire storyline that is off by default.
* 16 new mini-games (23 total), 32 new careers (162 total), 25 new events, 17 new achievements.
* Balance: business wages scale with local prices; royal and political approval drift towards a baseline.

## 0.1.0 — 6 December 2026
First playable release.
* Native Windows launcher (x64 and ARM64): BL.exe, BL-Setup.exe (per-user install), BL-Portable.exe.
* Full life simulation from birth to death across generations, 35 countries, seeded and deterministic.
* Education, 130 career tracks, 5 special careers, finances, investing, property, vehicles, health, crime and justice, pets, emigration.
* 98 events, 73 activities, 7 mini-games, 105 achievements.
* Save slots with autosave, rolling backups, corruption recovery, export/import.
* Themes, accessibility options, keyboard shortcuts, synthesised audio.
