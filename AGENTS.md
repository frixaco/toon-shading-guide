# Toon shading guide

A step-by-step web guide (steps 0–14) that rebuilds SakuraRabbit's ToonRain toon look in Blender 5.3 EEVEE, from a bare mesh to the full shader, lights and compositor, then adds hand-placed shadows (13) and a day look (14). Each step has text, Blender UI screenshots, a downloadable `.blend`, and a three.js 3D view that reproduces that step's math in the browser.

Live: https://toon-guide-production.up.railway.app

## Layout

- `blender/guide_lib.py` is the single source of truth for every step. `STEPS[n]` is a list of `Sub(key, fn, on, shot)`:
  - `on` says what a sub-step edits: `mats` (Skin, then Sweater), `sweater`, `floor` or `scene`.
  - `shot` says what `shots.py` captures after it; see the `Sub` docstring.
  - The constants at the top (`CEL_LO`, `SELF_SHADOW`, `SPOTS`, `RIM`, ...) are SakuraRabbit's Unity material values.
- `blender/build_guide.py` builds `web/public/blend/stepN.blend`, the web assets, the reference renders `web/public/ref/*.png` (the `REFS` dict), and `web/src/generated/scene.json`.
- `blender/shots.py` captures the Blender UI screenshots in `web/public/shots/<sub key>.png`, plus `sN_viewport.png`.
- `web/` is a Vite 8 + TypeScript + three.js app:
  - `src/content/stepN.ts`: page text, built with the helpers in `content/kit.ts`: `sec(viewState, html)`, `shot`, `img`, `box('do'|'why'|'num'|'warn')`, `widget`.
  - `src/viewer.ts`: the 3D view. One ShaderMaterial; `ViewState.mode`/`lv`/`show` pick how far down the node tree to evaluate. The `lv` codes are listed on `ViewState`.
  - `src/widgets.ts`: the 2D explainer canvases.
  - `src/main.ts`: routing (`#/N`), and which section drives the 3D view.

## Inputs outside this repo

These are read from the parent folder `C:\Users\frixa\stuff\unity-sr\` and are not committed:

- `blender/export/` (mesh JSON, `lights_final.json`, `scene.json`) and `blender/textures/`.
- `ToonRain/Assets/Shader/Toon/*.hlsl`: the Unity shader the math follows. `ToonLighting.hlsl` is the main reference.
- `blender/ToonRain.blend`: the full port, used for comparisons.

`web/public/` is generated from the model and is gitignored: the model's license is personal use only. Never commit it, any render, or any texture.

## Commands

The shell is PowerShell. Python exists only inside Blender:

`$B = "C:\Users\frixa\blender-launcher\stable\blender-5.3.1-stable.6dba84d904e6\blender.exe"`

- Build `.blend` files, assets and refs (takes several minutes):
  `& $B -b --factory-startup --python-exit-code 1 --python blender\build_guide.py`
  - `GUIDE_STEPS="4,5"` limits the steps.
  - `GUIDE_ONLY_REF=1` renders refs only.
- Screenshots need a real window, not `-b`:
  `Start-Process $B '--factory-startup','--enable-event-simulate','--window-geometry','0','0','2400','1340','--python','blender\shots.py'`
  - `GUIDE_SHOTS="4,5"` limits the steps.
  - `GUIDE_NO_VIEWPORT=1` skips the 14 s viewport shots.
  - Blender 5.3 needs `--enable-event-simulate` for `window.event_simulate`.
  - The screen is 2560×1440.
  - On a Mac, run Blender from `/Applications/Blender.app/Contents/MacOS/Blender` with `--window-geometry 0 0 1512 945`. The Color Management shots (`s1_viewtransform`, `s12_aces`, `s14_view`) click at Windows coordinates and come out wrong there; keep the existing ones. The repo's `node_modules` is a Windows install, so build the web app from a copy with its own `npm ci`.
- Web, from `web/`:
  - `npm run dev` serves on port 5173.
  - `npm run build` runs `tsc --noEmit` and `vite build`.

## Keeping things in sync

- A change to a step's math goes in `guide_lib.py`. Rebuild that step, and mirror the change in `viewer.ts`'s shader so Compare (browser view vs `ref/*.png`) still lines up.
- Numbers shown on the web come from `scene.json`. Don't hard-code a value that `build_guide.py` exports.
- After changing a sub-step, rerun `shots.py` for that step and look at the new screenshots.

## Writing the content

- The reader is a programmer comfortable with math and physics, and a Blender beginner who knows a few shader nodes.
  - Explain every node from first principles: what question it answers and why this formula. "Just to get the colour we want" is not an explanation.
  - Introduce a concept where it's first used.
- Never give a node a custom label or name, in `guide_lib.py` or in the text. Refer to a node by its Blender title and setting, for example "the Math node set to Multiply Add (0.942, 0.058)", so the reader finds it in the editor. Names of objects, materials, node groups, attributes and AOVs are fine.
- Build node trees in small pieces, one sub-step and one screenshot per piece, so each shot shows a few readable nodes. `shots.py` frames the nodes a sub-step returns (or touches).
- Write plain English: short sentences, one action per "Do this" item, and each wire as "X's Socket output → Y's Socket input".
- Every "add this / wire X to Y" instruction gets a screenshot. Each section's `data-state` should show the value being discussed (`show: ...`).
- Only state Blender or Unity behaviour that has been checked. Otherwise word it as a possibility.
- Page text sits inside template literals. In a single-quoted string inside one, such as a `shot()` caption, an apostrophe must be written `\'`, or the build breaks.

## Verify

1. Run `npm run build`.
2. Open the affected step at `localhost:5173` with `agent-browser`.
3. Scroll each changed section into view, screenshot it with Compare on and off, and look at the result.

## Deploy

Two Railway services in the `main` project (workspace `personal`):

- **`toon-guide`** serves the site. Railway builds it from GitHub (`main`, root `Dockerfile`) on every push, so pushing deploys code and text changes.
  - `web/Caddyfile` serves the built app.
  - Any path that isn't a built file is forwarded to `toon-guide-assets.railway.internal:8080`.
- **`toon-guide-assets`** serves `web/public/` (model, textures, renders, screenshots, `.blend` files), which is not in Git.
  - It uses `web/Dockerfile.assets`, selected by the service variable `RAILWAY_DOCKERFILE_PATH`, with `PORT=8080`.
  - Redeploy it from this machine, from `web/`, only after `build_guide.py` or `shots.py` changed something:

```powershell
railway link -w personal -p main   # once per machine
railway up --no-gitignore --service toon-guide-assets --ci
```

`.railwayignore` keeps `node_modules` and `dist` out of that upload. Pushing is a deploy, so push only when asked.