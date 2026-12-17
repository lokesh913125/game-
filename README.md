# RISE UP 3D — Poor to Rich 👑

**Footpath se Arabpati tak!** A full 3D open-city life simulator that runs in the browser (Three.js, no install).
Start on a city footpath with ₹50 and climb to a **₹100 Crore (1 Arab) net worth**.

## Play
Open `index.html` through any static web server (or deploy the folder to Vercel / GitHub Pages / Netlify):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Features
- **Full 3D city**: downtown skyscrapers, slums, industrial zone, parks, rich villa district, beach, sea, and a private island with a bridge
- **Day/night cycle** with dynamic sky, sunsets, moon & stars, glowing windows, street lights, bloom, real-time shadows, reflections
- **Weather**: rain with sound, darker skies and fog
- **Living city**: AI traffic (cars, taxis, auto-rickshaws, buses) and pedestrians
- **Vehicles you can drive**: Bicycle, Scooty, Hatchback, SUV, Sports Car, Hypercar and a flyable **Helicopter** (land on rooftops!)
- **Jobs**: Kabadiwala, Delivery Rider, Taxi Driver (missions with GPS) and office careers up to CEO with promotions
- **Education**: 12th Pass → B.Tech → MBA at City College
- **Economy**: bank with interest & loans, live **stock market** with news, **9 businesses** with upgrades, **8 properties** (rent income), luxury items that change your look
- **Survival needs**: hunger, energy, health, happiness — eat at the dhaba, free langar at the temple, sleep at home, gym, hospital
- **Casino**: slots & coin toss
- **48 golden coins** hidden around the city (some on rooftops), loose cash pickups, random life events, 16 achievements, ranks
- **Phone** with map (tap to set GPS waypoint), profile, assets, bank & stocks apps, settings
- Procedural music & sound effects, auto-save, PC + mobile touch controls, 4 graphics presets with adaptive quality

## Controls
| PC | Action |
|---|---|
| WASD / Arrows | Move / drive |
| Mouse drag, wheel | Look around, zoom |
| Shift | Sprint / boost |
| Space | Jump / handbrake / heli up |
| C / Ctrl | Heli down |
| E | Interact |
| V | Get in / out of vehicle |
| J | Start a job task |
| P / Tab, M | Phone, Map |

Mobile: joystick on the left, drag the right side to look, on-screen buttons.

Built with [three.js](https://threejs.org) (vendored in `lib/`). All models, textures, music and sounds are generated procedurally in code.
