# Wild Shot

A static first-person range and hunting game for WebGL 2 browsers. Serve the project root with `python -m http.server 8000` and open http://localhost:8000/. All runtime paths are relative and the project works under a GitHub Pages subdirectory. No build step, network service or account is required.

Pick a location and open the weapon card to change equipment. Free shoot lasts until you finish from the pause menu. Challenge gives you 60 seconds to score. Best scores are stored per location and mode on this device. A single trigger pull can score multiple hits with pellets or a blast. Accuracy counts successful trigger pulls.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Mouse, or drag if pointer lock is unavailable | Drag open space |
| Fire | Left click, hold for automatic rifle | Fire |
| Draw bow | Hold left button and release | Hold Draw and release |
| Aim | Right click | Aim |
| Magnification | Wheel | + and − |
| Steady | Hold Shift | Hold Steady |
| Reload | R | Reload |
| Switch | Q or 1–9 | Tap Weapons |
| Reposition | WASD within station | Fixed station |
| Pause | Escape | Pause icon |
| Skip long shot replay | Space or click | Skip |

The HUD reports the distance to the target nearest your sight line and crosswind in m/s. Aim assist compensates for wind and drop near a target. With assist off, put the small amber prediction ring over your intended impact point. Scope ticks are milliradians, with longer ticks every five. For distant gongs, try the Atlas rifle, zoom in and steady your aim. Bow power rises while you draw. Optional device orientation requires a supported browser on HTTPS and may prompt for permission.

## Locations

- Pine Ridge has paper, swinging steel, a moving plate, falling target and flying clay from 10 to 320 m.
- Mount Everest has six gongs at horizontal distances of 300 to 1,500 m and strong crosswind.
- Red Basin has bottles, explosive barrels, a truck, steel and deer.
- Rainforest has deer and wild boar along a stream.
- Amber Woods overlooks a deer herd from a raised dawn stand.

## Armory

Field AR-15, Classic .45, Striker 9, Frontier .357, Titan .50, Match .22, Summit .308, Atlas .50 BMG, Pump 12 GA, Trail .30-30, Raven crossbow, compound bow, yew recurve and bazooka. The game loads the equipped model on demand. Each location has its own environment, vegetation and prop set. Low and Medium use smaller scenery textures and fewer nearby meshes.

## Verification

Run `node --test tests/ballistics.cjs` for the physics checks. The browser suite needs Chrome and Playwright. Set PLAYWRIGHT_PATH to the installed Playwright module when using another checkout. On the development machine use `bash ../dad-saved-work/gpu.sh node tests/smoke.cjs`. Run only one suite at a time. The script serves the current directory locally or accepts a URL ending in a slash. It writes ignored screenshots under tests/shots. Set CARDS=1 only to regenerate the five scene thumbnails.

The smoke suite uses real mouse, keyboard and touch events plus window.GAME and deterministic aim and timer helpers. Touch emulation checks layouts and input on desktop Chrome. Test on physical phones before drawing mobile performance conclusions.

To profile both graphics tiers run the same wrapped smoke command with the environment variable PROFILE=1. This records Low and Ultra wide and zoomed views, render calls, triangles and an estimate of texture, geometry and render-target sizes for each location. This is an estimate of active resources, excluding driver overhead and browser caches. QUICK=1 skips the all-weapon loop in a normal smoke run.

Two additional Chrome checks use the same GPU wrapper. Run them sequentially.

- `node tests/portrait.cjs` checks 390 × 844 at DPR 3 on all five maps, with right- and left-handed controls. It fails when a button is off-screen or covers the center sight area.
- `node tests/playthrough.cjs` runs for at least one minute per location. It reads game positions to steer the mouse, then uses browser input to move, aim, fire, skip replays and reload. The saved screenshots include live targets and impacts.

## Files

- `js/assets.js` loads compressed GLB models, rig weights, terrain and HDR lighting. The bundled Three.js build includes GLTFLoader, MeshoptDecoder, RGBELoader and BufferGeometryUtils.
- `js/world.js`, `js/vegetation.js`, `js/nature.js` and `js/post.js` build and render the five environments.
- `js/arms.js`, `js/targets.js` and `js/wildlife.js` pose the weapons, range props and wildlife. The .rig files contain nine bytes of weights per vertex in decoded model order.
- `js/core.js`, `js/ui.js`, `js/play.js`, `js/physics.js` and `js/sound.js` handle the game state, HUD, input, projectiles and spatial effects.
- `credits.json` provides attribution for the in-game Credits panel.

See [credits](CREDITS.md) for sources. The optional tests/assets.py downloader requires Python, Pillow and requests. The game runs entirely from the files already here.
