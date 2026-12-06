# Modding BL

Mods are **JSON data files**. BL validates every mod before loading it and never
executes code from a mod.

## Installing
* **In the game:** Settings → Mods → *Install a mod file…* (or *Install the example mod*). Restart BL.
* **By hand:** copy `your-mod.json` into `%APPDATA%\BL\mods` (portable build: `BL-data\mods`) and restart.
* Enable/disable or remove mods in Settings → Mods. **Safe mode** starts BL with every mod disabled.
* Each life records which mods were active when it started.

## Format (`"bl": 1`)
```json
{
  "id": "coffee-culture",            // lowercase letters, digits, - or _
  "name": "Coffee Culture",
  "version": "1.0.0",
  "bl": 1,                           // mod API version
  "author": "You",
  "description": "…",
  "requires": ["another-mod-id"],    // optional dependencies
  "careers":    [ … ],
  "items":      [ … ],
  "activities": [ … ],
  "events":     [ … ]
}
```

### careers
```json
{ "id": "coffee", "name": "Speciality Coffee", "family": "hospitality", "req": "none",
  "minAge": 16, "smarts": 0, "looks": 0, "fitness": 0, "hours": 40, "stress": 4, "partTime": false,
  "levels": [ { "title": "Trainee Barista", "salary": 22000 }, { "title": "Head Barista", "salary": 30000 } ] }
```
Salaries are US-level yearly dollars; BL converts them for each country. `req` uses the same
grammar as the built-in careers, e.g. `none`, `secondary`, `bachelor:cs,math`, `law`, `vocational:culinary`, alternatives separated by `|`.
Families: starter, health, tech, science, business, law, safety, trades, transport, creative, hospitality, outdoors, education, military, care — or a new name.

### items
```json
{ "id": "espresso", "name": "Home Espresso Machine", "cat": "Kitchen", "price": 900, "happy": 4, "dep": 0.1 }
```

### activities
```json
{ "id": "cupping", "cat": "Food & Hobbies", "label": "Go to a coffee cupping", "desc": "Taste single-origin coffees.",
  "min": 14, "max": 90, "cost": 15, "effects": { "happiness": 3, "stress": -2 },
  "results": ["One of these sentences is shown at random."] }
```

### events
```json
{ "id": "free-coffee", "title": "Free Coffee", "min": 16, "max": 80, "weight": 1, "cooldown": 8,
  "text": "A new café is giving away free coffee all morning.",
  "choices": [
    { "label": "Grab one", "effects": { "happiness": 3 }, "result": "I enjoyed a free flat white." },
    { "label": "Buy a pastry too", "cost": 5, "effects": { "happiness": 5 }, "result": "Free coffee and a croissant." } ] }
```

### effects
`happiness, health, smarts, looks, fitness, stress, karma, fame, confidence, discipline` (each −50…50) and
`money` (US-level dollars, −10,000,000…10,000,000).

## Limits
2 MB per file · 1–10 career levels · 1–5 event choices · strings have length limits.
Invalid mods are listed in Settings with the exact reasons they were rejected.

A complete example is in [`mods/coffee-culture.json`](../mods/coffee-culture.json).
