# RISE UP — Poor to Rich 🥺➜👑

A Play Store–style **idle tap tycoon** with a live 3D scene, built with Three.js. You start on a footpath with ₹20. Tap, hustle, study, start businesses and become an **Arabpati** (₹1 billion).

## How to play
- **Tap the 3D scene** to earn money. Coins fly out and your character works.
- **💼 Kaam** — switch jobs (beggar → kabadiwala → chaiwala → … → CEO), level up your Hustle, study (12th, B.Tech, MBA).
- **🏪 Business** — 9 businesses from a chai stall to an airline. Buy x1/x10/MAX. Income doubles at levels 10/25/50/100.
- **🏠 Assets** — homes (footpath → jhopdi → chawl → 2BHK → villa → penthouse → mansion → private island), vehicles (cycle → helicopter) and shopping. The 3D scene changes to match.
- **🍛 Life** — food, sleep, and a casino (slots and coin toss).
- **🏦 Paisa** — bank (1% daily interest), loans, and a share market with live charts and news (needs a smartphone).
- **👤 Profile** — rank, 16 achievements, graphics quality, sound and music.
- 🎁 Free gift every 2.5 min (2x earnings boost), random life events with choices, and offline earnings (up to 8 hours).

## Run
It's a static site, so any web server works:
```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Files
- `js/main.js` — renderer, quality presets, tap input, loop
- `js/scene.js` — 3D diorama (homes, city, day/night, coins)
- `js/models.js` — character and vehicle models
- `js/game.js` — economy, save/load, events
- `js/ui.js` — HUD and tab panels
- `js/data.js` — jobs, businesses, homes, items, stocks
- `js/audio.js` — procedural sound and music
- `lib/three.bundle.js` — Three.js with postprocessing (bundled)
