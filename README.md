# RISE UP — Poor to Rich 🥺➜👑

A realistic **orphan-to-billionaire life simulator** with a live 3D scene, built with Three.js. You are an orphan (anath) who leaves Shanti Anathalay at 14 with ₹200. There is no family to fall back on. Life moves month by month: earn, pay your bills, grow up, and try to become an **Arabpati** (₹100 Crore) before your life ends.

## How to play
- Time moves on its own: one month every 6 seconds. Use ⏸ ▶ ⏩ to pause or speed up. The HUD shows your **age** and your **net savings per month**.
- At 18 you become an adult, and the driving license, business, bank, loans, insurance, shares, casino, dating and foreign travel unlock.
- Every field has its own tab:
  - **💼 Kaam:** 14 jobs, from beggar (₹2,500/month) to pilot and CEO (₹25 L/month). Each job has age, education, course or tool requirements. You get an 8% raise each year, and there is overtime.
  - **🎓 Padhai:** degrees (10th → 12th → Graduation → MBA) plus short courses (Driving License, Spoken English, Computer, Coding, Pilot Training).
  - **🏪 Business:** branches, payback period, and double profit at 10/25/50 branches.
  - **🏠 Ghar:** rent or buy. Homes you own but don't live in are **rented out automatically** for monthly income.
  - **🚗 Gaadi:** everything except the cycle needs a license. Vehicles depreciate, cost money to run, and can be resold.
  - **🛍️ Shopping:** tools, gadgets (including a DSLR for YouTube), fashion and luxury.
  - **❤️ Rishte:** visit and donate to the orphanage, dating, marriage, your own kids, **adopting a child from the orphanage**, and a pet dog.
  - **🍛 Khana:** a monthly food plan plus special treats.
  - **🏋️ Gym:** memberships from a desi akhada to a celebrity trainer, workouts, yoga, the doctor, and competitions (marathon, boxing, Mr. India).
  - **✈️ Safar:** from a pilgrimage to Maldives and space tourism.
  - **▶️ YouTube:** start a channel, upload monthly videos (phone, DSLR or studio), go viral, earn play buttons and sponsorships.
  - **🎰 Casino:** slots, roulette, coin toss, horse racing and lottery.
  - **🏦 Bank:** monthly statement, savings (6.5%), FD (7.5%, 12 months), health and car insurance, loans.
  - **📈 Shares:** stocks, gold and crypto with live charts and news.
  - **👤 Profile:** rank, 28 achievements and settings.
- Random life events with choices. When you die, a child (your own or adopted) can carry on the inheritance as the **next generation**.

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
