# RISE UP — Poor to Rich 🥺➜👑

A realistic **poor-to-rich life simulator** with a live 3D scene, built with Three.js. You start at 18 on a footpath with ₹500. Life moves month by month: earn a salary, pay your bills, grow older, and try to become an **Arabpati** (₹100 Crore) before your life ends.

## How to play
- Time moves on its own: one month every 6 seconds. Use ⏸ ▶ ⏩ to pause or speed up. The HUD shows your **age** and your **net savings per month**.
- Every month salary, business profit and bank interest come in. Food, rent, home maintenance, vehicle running costs, gym, kids, loan interest and **income tax** (slab-based) go out.
- **💼 Kaam:** jobs from beggar (₹2,500/month) to CEO (₹25 L/month). You get an 8% raise for each year in the same job, plus overtime and education (12th, B.Tech, MBA).
- **🏪 Business:** open branches, see the payback period, and double profit at 10/25/50 branches.
- **🏠 Ghar:** rent or buy, from a jhopdi to a private island. Owned homes appreciate and can be sold.
- **🚗 Gaadi:** from a cycle to a helicopter. Vehicles depreciate, cost money to run, and can be resold.
- **🛍️ Shopping:** work tools, gadgets, fashion (looks) and luxury items.
- **❤️ Rishte:** parents, the dating app, dates and gifts, proposal and wedding (court, normal or grand), kids and a pet dog. Your partner, kids and dog appear in 3D.
- **🌴 Life:** health, happiness, smarts and looks; food plan, gym, doctor, library, salon, parties, holidays (Goa to Maldives), casino and lottery.
- **🏦 Paisa:** monthly statement, bank (6.5%/year), loans (12%/year), shares, gold and crypto.
- **👤 Profile:** rank, 20 achievements and settings.
- Random life events with choices (promotion, tax "jugaad", accidents, startup pitch…). Everyone ages: when you die, your child can continue with the inheritance (**next generation**).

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
