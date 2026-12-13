# Toon shading guide

A short web course (steps 0–6) that teaches, from first principles, how to build a toon shader in Blender 5.3 EEVEE. The look is inspired by SakuraRabbit's Unity scene ToonRain: the course copies its design decisions, not its shader code. Each step has text, Blender UI screenshots, a downloadable `.blend`, and a three.js 3D view that runs the same math as the step's node tree, with sliders for the reader's own values.

Live: https://toon-guide-production.up.railway.app

## The design

- Every material ends in an Emission of Strength 1 under View Transform Standard, so a hex code typed in Blender is the pixel.
- A white Diffuse BSDF → Shader to RGB → Vector Math (Scale, π) measures how directly each sun hits a point: 1 = faces it.
- The three suns are pure red, green and blue, so Separate Color gives one measurement per sun.
- In each material, the Key's Color Ramp picks the base colours. Each other sun's Color Ramp is a layer (colour, plus Alpha = cover), stacked with Mix Color.
- The outline is a Solidify shell (Flip, Material Offset 1) painted by an Emission material with Backface Culling for Camera and Shadow.
- The Sweater adds a rim: Layer Weight Facing → Color Ramp → Mix Color.

## Layout

- `blender/guide_lib.py` is the single source of truth for every step. `STEPS[n]` is a list of `Sub(key, fn, on, shot)`:
  - `on` says what a sub-step edits: `mats` (Skin, then Sweater), `skin`, `sweater` or `scene`.
  - `shot` says what `shots.py` captures after it: a node tree, the world's nodes or a Properties tab. See the `Sub` docstring.
  - The constants at the top (`LAMPS`, `MATS`, `OUTLINE`, `BACKGROUND`, the cameras) are the course's art choices. Colours are hex codes as typed into Blender's Hex field.
- `blender/build_guide.py` writes, under `web/public/`: `blend/start.blend` (the model and a camera), `blend/stepN.blend`, `assets/character.glb`, the reference renders `ref/*.png` (the `REFS` dict, plus step 4's close-up outline proofs in `outline_cases`) and `goal/blender_final.png`. It also writes `web/src/generated/scene.json`.
- `blender/shots.py` captures the Blender UI screenshots in `web/public/shots/<sub key>.png`.
- `web/` is a Vite 8 + TypeScript + three.js app:
  - `src/content/stepN.ts`: page text, built with the helpers in `content/kit.ts`: `sec(viewState, html)`, `shot`, `img`, `box('do'|'why'|'num'|'warn')`, `widget`.
  - `src/viewer.ts`: the 3D view. One ShaderMaterial; `ViewState.at` picks how far down the node tree (`STAGES`) to evaluate. `cam`, `turned`, `shell` and `rgb` change what it shows, and `knobs` lists the slider groups a section offers.
  - `src/widgets.ts`: the 2D explainer canvases (`lambert`, `ramp2`, `ramp3`, `hull`).
  - `src/main.ts`: routing (`#/N`), and which section drives the 3D view.

## Inputs outside this repo

These are read from the parent folder `C:\Users\frixa\stuff\unity-sr\` and are not committed:

- `blender/practice/blender/export/`: the original practice mannequin made by `blender/practice/loom.py`, plus `lights_final.json` and `scene.json` for the camera. The same inputs are on the Mac under `~/stuff/3d/unity-sr/`.
- `blender/export/`: the original mesh, pose and camera from the `ToonRain/` Unity project. The private guide uses these inputs.

`web/public/goal/unity_final.png` is a Unity screenshot. No script makes it, so keep it.

`web/public/` is gitignored. Never commit it, any render, or any texture. Railway serves every file in this folder publicly. Keep the paid ToonRain mesh, its textures, and all files built from `blender/export/` outside it. Use only the practice mannequin for public builds.

## Commands

The shell is PowerShell. Python exists only inside Blender:

`$B = "C:\Users\frixa\blender-launcher\stable\blender-5.3.1-stable.6dba84d904e6\blender.exe"`

- Build `.blend` files, assets and refs (about a minute):
  `& $B -b --factory-startup --python-exit-code 1 --python blender\build_guide.py`
  - Run once with `GUIDE_TOONRAIN` unset for practice and once with `$env:GUIDE_TOONRAIN="1"` for `../blender/guide-private/`. Clear the variable before taking shared screenshots.
  - `GUIDE_STEPS="4,5"` limits the steps.
  - `GUIDE_ONLY_REF=1` renders refs only.
- Screenshots need a real window, not `-b`:
  `Start-Process $B '--factory-startup','--enable-event-simulate','--window-geometry','0','0','2400','1340','--python','blender\shots.py'`
  - `GUIDE_SHOTS="4,5"` limits the steps.
  - Blender 5.3 needs `--enable-event-simulate` for `window.event_simulate`.
  - The screen is 2560×1440.
  - On a Mac, run Blender from `/Applications/Blender.app/Contents/MacOS/Blender` with `--window-geometry 0 0 1512 945`. The Color Management shot (`s0_viewtransform`) clicks at Windows coordinates (`GUIDE_CM_Y`) and comes out wrong there; keep the existing one. The repo's `node_modules` is a Windows install, so build the web app from a copy with its own `npm ci`.
- Web, from `web/`:
  - `npm run dev` serves on port 5173.
  - `npm run build` runs `tsc --noEmit` and `vite build`.

## Keeping things in sync

- A change to a step's math goes in `guide_lib.py`. Rebuild that step, and mirror the change in `viewer.ts`'s shader so Compare (browser view vs `ref/*.png`) still lines up.
- Numbers shown on the web come from `scene.json`. Don't hard-code a value that `build_guide.py` exports.
- After changing a sub-step, rerun `shots.py` for that step and look at the new screenshots.
- Every file in `web/public/` must be used by the site. Delete the renders, screenshots and `.blend` files of removed sub-steps and steps.

## Writing the content

- The reader knows programming and some math, and is a Blender beginner. The goal: read the course once, then build their own toon shader without it.
- Teach decisions, not a port. Every number is one of two kinds:
  - The reader's choice. Say what it controls in terms they can see (an angle, a width, how much a colour covers), give mine as a starting point, and offer a slider.
  - Fixed. Say what breaks with another value, and back it with a measurement or a render.
- Every section ends with a visible result in Blender ("Result: ..."), and its 3D view shows that result. When a sub-step changes nothing on screen, say so and keep it in the same section as the sub-step that does.
- Explain every node from first principles: what question it answers and why this formula. "Just to get the colour we want" is not an explanation. Introduce a concept where it's first used.
- Never give a node a custom label or name, in `guide_lib.py` or in the text. Refer to a node by its Blender title and setting, for example "the Vector Math node set to Scale (3.1416)", so the reader finds it in the editor. Names of objects, materials and lamps are fine.
- Build node trees in small pieces, one sub-step and one screenshot per piece, so each shot shows a few readable nodes. `shots.py` frames the nodes a sub-step returns (or touches).
- Write plain English: short sentences, one action per "Do this" item, and each wire as "X's Socket output → Y's Socket input".
- Every "add this / wire X to Y" instruction gets a screenshot. Each section's `data-state` shows the stage being discussed (`at`) and the sliders for its numbers (`knobs`).
- Only state Blender or Unity behaviour that has been checked. Otherwise word it as a possibility.
- Page text sits inside template literals. In a single-quoted string inside one, such as a `shot()` caption, an apostrophe must be written `\'`, or the build breaks.

## Verify

1. Run `npm run build`.
2. Open the affected step at `localhost:5173` with `agent-browser`. After a rebuild, open `about:blank` first: changing only the `#/N` hash keeps the old bundle.
3. Scroll each changed section into view, screenshot it with Compare on and off, and look at the result.

## Deploy

Two Railway services in the `main` project (workspace `personal`):

- **`toon-guide`** serves the site. Railway builds it from GitHub (`main`, root `Dockerfile`) on every push, so pushing deploys code and text changes.
  - Both editions open at `/`. The private link sets a browser cookie and redirects to `/`. Keep the Railway variable `TOONRAIN_LINK` out of Git and the public page. Changing it invalidates existing links and cookies.
- **`toon-guide-assets`** serves practice files on port 8080 and ToonRain files on 8081. Keep both ports internal. The service uses `web/Dockerfile.assets` via `RAILWAY_DOCKERFILE_PATH`.
  - Run `web\deploy-assets.ps1` from the repo after either set of generated files changes. It stages both sets for one Railway upload.
  - Check that `/assets/character.glb` matches the practice mesh in a fresh browser. After opening the private link, check that the same URL matches `../blender/guide-private/assets/character.glb` and still does after reopening `/`.

Pushing is a deploy, so push only when asked.
