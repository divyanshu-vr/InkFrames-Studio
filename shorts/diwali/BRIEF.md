# Diwali short: shared brief for every build agent (read fully before you start)

Project root: `D:\Coding\video recording` (Windows, Git Bash and PowerShell, everything on D:). Deadline: the final 2K render must exist by **Fri 6 Nov 2026**; the user posts Sat 7 Nov. Work fast but the bar is **premium**: it must look like the reference channel's style, not like a tech demo.

## 1. Read first
- **The skill:** `.claude/skills/cartoon-3d-short/SKILL.md`. It has the pipeline, the final look values, the look targets, the gotchas and the readability traps. Follow it tightly.
- **Style study:**
  - `.claude/skills/cartoon-3d-short/references/STYLE_BIBLE.md`.
  - The `references/reports/*.md` that match your role:
    - sets: textures, lighting, outlines, depth
    - characters: characters
    - camera: motion
  - Look at 6-10 frames in `references/frames/` (540x960 jpg) before you design anything.
- **The film:**
  - `shorts/diwali/SCRIPT.md`: facts, script, a visual plan per beat.
  - `src/videos/diwali/story.ts`: `SHOTS` lists every shot with frames (30 fps), set, light and a one-line beat.
  - The voice is 66.3 s (`src/videos/diwali/words.json` has word onsets in seconds, so frame = s × 30).
- **The user's reference photos and drawings** are in `shorts/diwali/refs/small/*.jpg`:
  - `ayodhya_ghats`, `goan_house_streets`, `gujrat_pol_house`, `gwoliar_fort`, `jal_mandir`, `golden_temple`
  - `attires` (regional dress chart) and `kali` (the Kali the user wants)
  - Study them for the look; never copy them into the film.

## 2. The user's decisions (non-negotiable)
- **Character style:** characters use exactly the reference channel's construction (bean heads, simple ink faces, stick limbs with ink-dot hands, bean torsos, plum outline). Indian identity comes from costume, jewellery, crowns, colour and props.
- **Gods** get full faces and full expressions. Krishna, Rama, Vishnu and Vamana have blue skin. Kali is blue, after `refs/small/kali.jpg`.
- **Guru Hargobind is never shown.** Only his cloak (with 52 tassels) and a light ahead of the kings appear. Mahavira is shown only serene and meditating. The Sikh and Jain beats are reverent: no comedy there.
- **Full word-by-word captions** sit in the lower-middle band, about 60-72 % of the frame height. Keep faces and key action above about 58 % of frame height, or clearly outside that band.
- English only. Narration and the facts are fixed; do not change the script.

## 3. Engine (src/videos/diwali/)
| File | What | Owner |
|---|---|---|
| `Diwali.tsx` | composition: post chain (ink → lens → bloom → NEUTRAL tone map → grade), crossfades, flash, captions, `DiwaliPreview` (set preview) | main |
| `world.ts` | one World per canvas: sky (5 stops) + stars, sun/moon key, fog, lamp GLOW uniforms, builds sets lazily, binds cards/fx | main |
| `story.ts` / `timing.ts` | shots, cameras (built from the sets' `VIEWS`), kicks, DOF; words + time helpers (`wt("kings")` = onset in s) | main |
| `stage.ts` | who stands where per shot (reads the sets' `MARKS`) | main |
| `cast.ts` | card machinery: `Place` (character card), `FxPlace` (effect card: `mode` cut/soft/add), `person()`, `blob()`, `lidAt()`, `SU` = 0.00216 m per design unit | main |
| `toon.ts` (+ `sheet.ts`) | Canvas2D character drawing (`Pen`, `bodyFront`, `bodySide`, faces, fx drawings) + the cast review sheet | CHAR agent |
| `sets/types.ts` | **the set contract**: `SetModule { name, build(ctx) → SetInstance, VIEWS, MARKS, KENNEY }`, `SetInstance { root, update(fr), glows?(fr) }` | main |
| `sets/<name>.ts` | one place each (stubs now) | set agents |
| `lamps.ts` | `Diyas` (instanced clay diyas + HDR flames + ground glow pools, per-lamp ignite time), `lampGrid()` | main |
| `water.ts` | `waterMaterial(opacity, flow)` (bridge river look, colours per light from `LOOK[light].water`) | water agent may extend |
| `build.ts` / `paint.ts` / `shade.ts` | `Batch`, `lam()` (two-tone material cache), `boxGeo`, `quad`, `prop()`/`kitClone()` (Kenney), `house()`, `setSight()`; painted Canvas2D textures (`ctex`, `facadeHD`, `stoneHD`, `roofHD`, `cloudHD`...); two-tone + `GLOW` | main (read-only for you) |
| `lights.ts` / `grade.ts` | presets `day`, `golden`, `night` (moonless, lamp-lit), `dawn`, `cosmic` | main (send tuning requests in your report) |

Rules of the engine:
- **Units and origin:** metres, +y up, ground at y = 0, every set built around its own origin. Only one set is visible per canvas.
- **Determinism:** `update()` must be a pure function of the frame/time, because Remotion renders frames out of order in parallel tabs. No `Math.random()`; use seeded hashes (`hh()` in timing.ts).
- **Materials:** every world material goes through `lam()` or `twoTone()` so the two-tone lighting, the night `GLOW` lamp pools and the ink all work. Self-lit things (flames, lantern glass, fire, fireworks, sky dome) are unlit HDR colours (linear > 1 blooms) on the `NOINK` layer (`import { NOINK } from "../ink"`).
- **Ink:** the world ink pass outlines everything not on `NOINK`. Thin or far clutter (thousands of lamp cups, string lights) goes on `NOINK`. Hero props near the lens keep their ink.
- **Night lighting:** `glows(fr)` returns warm points `{p, col, r}`. World keeps the 12 nearest to the focus and they light walls, ground and faces. `Diyas.glows()` does it for lamps.
- **Performance:** a set must build in a few seconds and render a 1080x1920 frame in about 2-4 s. Instance repeated things, merge static geometry with `Batch`, keep textures ≤ 2048 px.
- **Kenney CC0 models:**
  - The packs are in `assets/kenney/<pack>/Models/GLB format/` (or `GLTF format/` for nature-kit).
  - Copy only what you use to `public/diwali/kenney/<pack>/<model>.glb`, plus that pack's `Textures/colormap.png` into `public/diwali/kenney/<pack>/Textures/` when the GLB references it.
  - List them in your `KENNEY` as `"<pack>/<model>"`.
  - `prop()` turns Kenney trees, bushes and hedges into the template's cartoon vegetation, and recolours the nature-kit teal.
- **Captions** sit in frame band 60-72 %, so design your VIEWS with that in mind.

## 4. Your sandbox (never edit `src/videos/diwali/` itself)
- **Where you work:** each agent works in its own copy, `src/videos/diwali_<you>/`, with the entry `src/sandboxes/<you>/index.tsx`.
- **Render stills** (one bundle, many stills, about 40 s + 5 s/still):
  - `node scripts/diwali-still.mjs src/sandboxes/<you>/index.tsx DiwaliPreview out/diwali/<you>/<prefix>_ '[{"name":"a","props":{"set":"ayodhya","light":"night","view":"vimana_arrive","t":5.2}}]' 0.5`
  - `view` is a VIEWS name or an inline `{"pos":[x,y,z],"look":[x,y,z],"fov":40}`.
  - `t` is story seconds; set animation and lamp ignition depend on it.
  - The CHAR agent uses `CastSheet` with props `{"page":0,"cols":5,"rows":2,"only":["rama"]}`.
- **Typecheck** with `npx tsc --noEmit 2>&1 | grep diwali_<you>` from the project root.
- **Compare against the reference:** `python scripts/sbs_sheet.py out.jpg --ours a.jpg b.jpg --ref .claude/skills/cartoon-3d-short/references/frames/short12_0060.jpg ...`. Use `./.venv/Scripts/python.exe`; plain `python` is a Store stub.
- **Look at your stills** with the Read tool, every round. Check them against the skill's readability traps.
- **Edit only the files you own** (listed in your prompt). If you need a change in a file you do not own, create your own helper file or describe the change in your final message.
- **Keep your sandbox building at all times** so main can merge your files mid-way.
- **Disk:** `remotion-tmp/` fills with bundles. Do not delete anything outside your own `out/diwali/<you>/`.

## 5. Final message (it is all main sees)
Keep it to 250 words or fewer:
- what is done and where (files)
- every VIEW and MARK name with one line each
- exported helper functions (dynamic anchors)
- the Kenney files you copied
- the best 3-6 still paths to look at
- known issues and requests for shared files
