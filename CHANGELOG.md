# Changelog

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
