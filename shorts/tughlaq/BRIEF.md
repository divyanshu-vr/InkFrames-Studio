# Tughlaq short: shared brief for every build agent (read fully before you start)

"The Sultan Who Minted His Own Problem", Ink Frames short #2. Project root: `D:\Coding\video recording` (Windows, Git Bash and PowerShell, everything on D:). There is no deadline; the user asked us to "go all out with the transitions, camera movement, head and mouth movements". The bar is **premium**: the reference channel's motion, not a tech demo. Your role and its acceptance test are in `shorts/tughlaq/ROLES.md`.

## 1. Read first
- **The skill:** `.claude/skills/cartoon-3d-short/SKILL.md`: pipeline, final look values, look targets, gotchas, readability traps, and the **Premium motion rules (MANDATORY)**.
- **Style study:** `.claude/skills/cartoon-3d-short/references/STYLE_BIBLE.md`, the `references/reports/*.md` for your role (sets: textures, lighting, outlines, depth; cast and motion: characters, motion; camera: motion), and 6-10 frames in `references/frames/` before you design anything. Private study material: never copy, upload or name it.
- **The film:**
  - `shorts/tughlaq/VISUAL_PLAN.md`: THE plan (4 sets, cast, every beat 1.1-6.2, transitions, camera).
  - `shorts/tughlaq/SCRIPT.md`: facts and the canonical script v2. `shorts/tughlaq/ROLES.md`: your job.
  - `shorts/tughlaq/research/`: COURT_FORT_COSTUME.md, VILLAGE_MARKET_MODERN.md, FACTCHECK_COINS.md, ENGINE_AUDIT.md.
  - `shorts/tughlaq/refs/{court,fort,costume,coins,market,modern,village}/` (+ SOURCES.md in each): study for the look; never copy them into the film.
- **The engine:** `src/videos/tughlaq/` (this brief, section 4). The Diwali engine it was forked from (`src/videos/diwali/`) stays as reference: palace.ts / goa.ts / gwalior.ts / pol.ts / lanterns.ts / gods.ts (ELEPHANT card) are there. **Never edit `src/videos/diwali/`, `public/diwali/` or any Diwali script.**

## 2. The user's decisions (non-negotiable)
- **Full word-by-word captions** (this channel only) in the lower-middle band, 60-72 % of the frame height. Keep faces and key action above ~58 % or clearly outside the band. The caption TEXT is the canonical script (`script.ts`); the TIMES are the voice's.
- **At most 4 hard cuts per film.** Planned: 1 (the "By lunch" time jump). An optional second on the final "copy". Every place change is a moving match-dissolve on a coin or star in motion (6-8 f, never over a still frame).
- **Premium motion rules** (skill): every character moves every frame (breathing, weight shift, head, blinks), several blended expression changes per sentence, mouths flap on speech, props in hands, heads 20-30 % of the frame width in dialogue shots, background extras idle. Measure with `scripts/study_motion.py`: hard_cuts <= 4, anim_p90 median >= 5 px/f, animated_area >= 40 %.
- **Coins:** abstract calligraphy-like swirls only. **No real Arabic text** (the real legends mention God; the gold coin's Qur'anic legend is out), no faces, no portraits.
- **Period (1330), avoid** (research/*): chillies, maize, tomatoes, potatoes, groundnut, guava, papaya, pineapple, cashew; tobacco / hookah / chillum; marigold, gulmohar, eucalyptus, vilayati kikar (Prosopis); chai in 1330; jute sacks (use cotton or hemp #B9A27C); spectacles (no glasses gag); paper money; firearms; onion domes, chhatris, Taj-style marble inlay, scalloped arches; the angarkha, the flared Mughal jama with patka, the sarpech turban jewel; "rupee" or ₹ in 1330 (Sher Shah, 1540s); sari blouses; the spinning wheel (use a hand spindle). The Qutb Minar on the horizon has **4 storeys** (a 5-storey one is wrong for 1330).
- **Wording:** the recorded voice says "goldsmith" and "inside his fort", as Barani does. The copper hills rise INSIDE the fort walls until they top the battlements. Invented on purpose: the treasurer's comic line (grounded in Barani's copper pots); the modern classroom and the ₹20 coin are analogies, clearly "today".
- English only. Narration and facts are fixed: never change the script.

## 3. The film in numbers (real voice, 2026-11-04)
- Voice: `public/tughlaq/voice.wav`, 70.56 s (trim + PSOLA 1.10x, approved recipe). Transcript: `src/videos/tughlaq/words.json` (faster-whisper, aligned 238/238 to the canonical words). **TOTAL = 2126 frames (70.87 s)** = last word end + 0.6 s.
- Shots (`shots.ts`; numbers move if words.json changes: never hard-code them, anchor to words):

| shot | frames | set | light | sequence |
|---|---|---|---|---|
| 1 | 0-575 | hall | afternoon | SEQ 1 the court, lines 1-5 |
| 2 | 576-1238 | village | day | SEQ 2 the goldsmiths' village, lines 6-9 |
| 3 | 1239-1336 | school | interior | SEQ 3 classroom, line 10 up to "By lunch" |
| 4 | 1337-1400 | school | interior | HARD CUT on "By lunch" (the only planned cut) |
| 5 | 1401-1752 | fort | golden | SEQ 4 the fort, lines 11-12 |
| 6 | 1753-1962 | school | interior | SEQ 5 your pocket (canteen), line 13 |
| 7 | 1963-2125 | fort | sunset | SEQ 6 the punch, line 14 |

  Dissolves (8 f, centred on the shot start) into shots 2, 3, 5, 6, 7. Beat onsets (s) are in `shots.ts BEATS` ("1.1" ... "6.2", VISUAL_PLAN §4 numbering).

## 4. Engine (src/videos/tughlaq/) and owners
Edit ONLY the files you own. Need a change elsewhere? Put it in a new file of your own, or write the request in your final message.

| File | What | Owner |
|---|---|---|
| `Tughlaq.tsx` | composer: post chain ink -> **motion blur hook** -> lens pre -> lens main -> bloom -> NEUTRAL tone map -> grade (MSAA 4); 2 persistent canvases + dissolves; captions; voice; `TughlaqPreview` | main |
| `story.ts`, `shots.ts` | shot list, beats, dissolves, cuts; camera evaluation (`camAt`, `camSeg`, `dofAt`, kicks, `FOREGROUND`) | main |
| `timing.ts`, `align.ts`, `script.ts`, `words.json` | words: canonical script, transcript alignment, all time anchors | main |
| `world.ts`, `stage.ts`, `Captions.tsx` | one World per canvas (sky, sun, fog, sets, cards, coins hook); staging dispatch; captions | main |
| `scenes/index.ts`, `scenes/{court,village,classroom,fort,pocket,punch}.ts` | one module per sequence: camera keys, DOF, kicks, staging (placeholders now) | main |
| `sets/types.ts`, `sets/index.ts`, `sets/standins.ts`, `sets/stub.ts` | the set contract and registry | main |
| `build.ts`, `paint.ts`, `shade.ts`, `ink.ts`, `lensblur.ts`, `lamps.ts`, `water.ts` | Batch / lam / prop / textures / two-tone / ink / lens / instanced lamps / water | main (read-only) |
| `toon.ts`, `toonbase.ts`, `cast.ts`, `cardshade.ts`, `scenes/anim.ts`, `scenes/kit.ts` (act / actOpts / idle; its other helpers are shared, signatures stable) | drawing of bodies and faces, card machinery, the acting layer | **MOTION** |
| `dress.ts`, `people.ts`, `tcast.ts`, `props.ts`, `animals.ts`, `sheet.ts`, `TughlaqCast.tsx` | costumes, the cast, hand props, the horse, the review sheet | **CAST** |
| `coins.ts`, `fx2.ts`, `fxin.ts` | instanced coins, film effects | **COINS** |
| `camkit.ts`, `motionblur.ts`, `transit.ts` | camera grammar, motion blur pass, transitions + cut counter | **CAMERA** |
| `sets/hall.ts`, `sets/fort.ts`, `sets/pal_kit.ts`, `sets/temples.ts` | HALL and FORT and their kits | **SETS-A** |
| `sets/village.ts`, `sets/school.ts`, `sets/arch.ts`, `sets/nature.ts`, `lights.ts`, `grade.ts` | VILLAGE and SCHOOL, their kits, light and grade presets for ALL sets | **SETS-B** |

Kit files are shared reading: school.ts uses `pal_kit.box`, village uses `arch.ts`. Never change an existing kit signature; add new helpers in a new file (`sets/<yourrole>_kit.ts`).

## 5. Extension points (exact names; everything below exists and compiles today)
- **Time anchors** (`timing.ts`; never hard-code frames): `at(line, i)` onset (s) of word i (0-based, negative from the end) of script line 1..14; `atE(line, i)` its end; `atIn(line, "word", occ = 1)` a word inside a line; `atw("word", occ = 1, fb = 0)` the occ-th match in the whole script; `atwE`; `lineStart(n)`, `lineEnd(n)`; `fr(s)` -> frame; `wordAt(t)`, `lineAt(t)`; `CW` (aligned canonical words), `WORDS`, `TOTAL`, `FPS`, the Diwali helpers `wt / wi / wf`, `hh(i, s)` seeded hash, `glide`, `smooth`, `easeOut`, `clamp01`. Lookups never throw (one warning + fallback). `shots.ts`: `BEATS["2.4"]`, `SHOTS`, `XFADE`, `CUTS`, `CUT_LUNCH`, `gapFrame(n)`, `shotById(id)`.
- **Acting (MOTION)** `scenes/anim.ts`:
  - `type Act = { expr?, pose?, k?, side?, hold?, hold2?, turn? (-1..1 yaw), tilt? (deg), nod?, look?, lookAt? (V3 | "cam"), brow?, talk? (true | "mime" | 0..1), lean? (deg), hop? (m), squash?, mode?, phase?, sideView?, sideMode?, from?: Act, mix?: number }`
  - `type ActKey = { t: number; a: Act; dur?: number /*frames, default 6*/; snap?: boolean }`, `type Beat = { t; kind: "nod" | "browLift" | "hop" | "headShake" | "doubletake" | "shrug" | "squash" | "point"; amp?; dur?; target? }`
  - `track(t, keys, base?, beats?) => Act` (STUB: swaps at each key, sets from/mix while a blend runs), `idle(t, i, tier: "hero" | "extra") => Act` (STUB: {}), `addAct(a, b)`.
  - `scenes/kit.ts`: `act(out, cam, t, { who, p, a?, fo?, so?, s?, mirror?, yaw?, shadow?, noBlob?, flames?, swaps?, idle? }) => Place` applies the Act every frame; `actOpts(a) => { fo, so }`. FrontOpts already carries `from?, mix?, talk?, turn?, nod?, brow?` (SideOpts: `from?, mix?, talk?, nod?, brow?, headTilt?`) for toon.ts to draw; `Place.sx / sy` squash and `Place.roll` lean are applied by world.ts. Voice-driven mouths: ROLES.md (visemes.json).
- **Characters (CAST)** `tcast.ts`: `T.sultan | sultanOld | treasurer | herald | whisk | mint | servant | smith | farmer | taxman | scribe | trader | merchant | changer | woman | villageKid | teacher | scissorsKid | uncle`, each a `Char = { id, i, o: Outfit, okey, s? }`; `crowd(i, "court" | "guard" | "village" | "class" | "queue")`; `CAST_LIST`. Keep the ids (scenes use them); replace the placeholder outfits.
- **Hand props (CAST)** `toon.ts`: `registerHold(name, draw: HoldDraw)`, `type HoldDraw = (p: Pen, x, y, u, o: HeldOpt) => Anchors | void` (x, y = the dot hand in the 600 x 1000 design space, u = head width / 100, o.side / o.k / o.light / o.ang), `heldNames()`. `Held` accepts any registered name. Register in `props.ts` (imported by tcast.ts).
- **Animals (CAST)** `animals.ts`: `registerAnimal(name, { card: [w, h, ax, ay], draw(p, o: AnimalOpts) })`, `ANIMALS`; `AnimalOpts = { phase?, view?: "side" | "front", look?, blink?, expr?, light? }`. scenes/village.ts already draws `ANIMALS.horse` at `PT("village", "horse")` once it exists.
- **Coins (COINS)** `coins.ts`: `class Coins { group; build(kit); update(fr: CoinFrame) }`, `CoinFrame = SetFrame & { set: SetName }`, `METAL`. world.ts makes one per canvas, adds `group`, calls `update` every frame after the set and the cast. Expose your own word-anchored API from coins.ts (`flight / rain / pour / avalanche / heap / jingle / deflate`); sets give anchors (`sets/fort.ts HEAPS`, `QUEUE`, `POINTS`).
- **Effects (COINS)** `fx2.ts`: `registerFx(name, fn: FxFn)`, `play(name, { out, cam, t, f }, p: V3, opts?)` (no-op until registered), `hasFx`, `fxNames`. `fxin.ts` (fire, sparkle, glitter, dustPuff, godRays, coins, ...) stays callable.
- **Camera (CAMERA)** `camkit.ts`: `type Cam = { pos, look, fov, roll }`, `Key = { f, dur?, cut?, s: (f) => Shot, sun? }`, `Dof = { f, dur?, cInf, focus? }`, `Kick = [t, gain]`; helpers `pushK(f, f0, rate, punch?, n?)`, `dolly(pos, look, k, rest?)`, `zoom(pos, look, fov, k, rest?)`, `vp(set, view, f0, rate?, punch?, n?, over?)`, `vpv(view, f0, ...)`, `rolled(s, roll)`, `between(a, b, f0, dur)`. Diwali's `rollAt / snapIn / pk` live in `src/videos/diwali/scenes/hub.ts` (yours to bring over). `story.ts`: `camAt(id, f)` (pure; any f), `camSeg`, `keyEnd`, `kickAt`, `dofAt`, `FOREGROUND` (groups never filled yet), `HARD_CUTS`. `transit.ts`: `layersAt(f) => [{ id, alpha }]` (STUB linear crossfade), `shotAt(f)`, `countCuts(cams)`, `CUT_BUDGET = 4`. `motionblur.ts`: `MotionBlurEffect` (CONVOLUTION + DEPTH, its own pass between ink and lens; STUB pass-through) with `setMotion(now: Cam, prev: Cam, heightPx)` (the composer passes `camAt(id, f)` and `camAt(id, f - 1)`) and `strength`. Never name it `update()`: postprocessing calls `Effect.update(renderer, ...)` itself.
- **Sets (SETS-A/B)** `sets/types.ts`: `SetModule = { name, build(ctx) => SetInstance, VIEWS, MARKS (character feet only), POINTS? (props, animals, coin paths), KENNEY, LIGHT? }`; `SetInstance = { root, update(fr), glows?(fr), dim?(fr) => number }` (dim scales the world light this frame; characters by its square root). Scenes read marks with `M(set, name, fb?)` and points with `PT(set, name, fb?)` (scenes/kit.ts). `TughlaqPreview` props: `{ "set", "light"?, "view": name | {pos, look, fov, roll}, "t", "marks": true | [names], "post": { "ink": false, ... } }`.
- **Lights (SETS-B)** `lights.ts`: presets `day golden night dawn cosmic afternoon interior sunset` (the last three ROUGH); `registerLight(name, preset: LightPreset, look: WorldLook)`, `lightOf(name)`, `lookOf(name)` (unknown -> day + warning); `LightPreset.contact? / tail?` (contact shadow colour, sun tails), `WorldLook.clouds?`. `grade.ts`: `GRADES`, `registerGrade(light, params, strength = 1)`, `gradeFor(fx, light)`.

## 6. Engine rules
- **Units and origin:** metres, +y up, ground y = 0, every set around its own origin; one set visible per canvas; dissolves stack the two canvases.
- **Determinism:** everything is a pure function of the frame (Remotion renders out of order in parallel tabs). No `Math.random()`, no state carried between frames: seeded hashes (`hh`), `rng(seed)` in builders.
- **Time:** anchor to words (`at / atIn / atw / BEATS`), never to raw frame numbers; reactions land LEAD = 2 f before their word. A new words.json must re-time everything with no edit. Check with `node scripts/tughlaq-meta.mjs shots` and `scripts/tughlaq_words.py`.
- **Cuts:** a hard cut is a shot boundary without a dissolve (shots.ts, main). Never put `cut: true` keys inside a shot (QA and the cut counter only see shot boundaries).
- **Imports:** sets may import timing.ts but never story.ts / shots.ts / scenes (module cycle); timing.ts / align.ts / script.ts / shots.ts import nothing heavy (node reads them).
- **Materials:** every world material goes through `lam()` / `twoTone()` (two-tone light, lamp GLOW, ink). Self-lit things (flames, forge coals, sky, glints) are unlit HDR colours (> 1 blooms, threshold 1.0) on the `NOINK` layer (`import { NOINK } from "../ink"`). Character and effect cards are always NOINK (they carry their own plum ink).
- **Ink:** the world ink outlines everything not on NOINK; thin or far clutter (thousands of coins, string, grass) goes on NOINK; hero props near the lens keep their ink.
- **Performance:** a set builds in a few seconds and renders a 1080x1920 frame in ~2-4 s. Instance repeated things, merge static geometry with `Batch`, textures <= 2048 px. Pixel-sized post parameters scale with output height / 1920 (stills are 0.5, the final is 1.333).
- **Kenney CC0 models:** packs in `assets/kenney/<pack>/Models/GLB format/`; copy only what you use to `public/tughlaq/kenney/<pack>/<model>.glb` (+ `Textures/colormap.png` when referenced) and list `"<pack>/<model>"` in your set's KENNEY. Other 3D props: kenney.nl 3D category (CC0).
- **Readability traps** (skill list): props closer than ~2 m to a lens, foreground blobs, rails through torsos, grey-blue painted signs, golden rim as an offset copy. Check every new prop and shot.

## 6b. Known quirks of the fork (placeholders and inherited Diwali behaviour)
- `pose: "raise"` draws Vishnu's chakra when nothing is held (toon.ts layoutFront: `held: hold ?? "chakra"`). The scenes pass `hold: "coins"` for now. MOTION: make the default empty.
- Placeholder costumes: `Outfit.dhak` draws the Bengali dhak with its white plume (the herald's drum), `turbancrown` carries a plume, the "robe" stands in for the Sultan's coat, the trader's "cap" for the felt cap. CAST replaces them. The side-view beard bug is still there (audit §2).
- The village houses are the Goan house builder (pilasters, arched windows, tile roofs): wrong for 1330 Delhi, SETS-B replaces them with mud houses. `prop()` trees and `nature.palm` are stand-ins for neem / pipal.
- `pal_kit.box()` leaves out the bottom face. Anything seen from below (roofs, ceilings, lintels) needs `boxGeo(min, max, tile, true)` from build.ts, as hall.ts and school.ts do.
- `TughlaqPreview {"marks": true}` puts a stand-in person on every MARK. Keep non-character anchors in `POINTS`.
- `standIns`, `track()`, `idle()`, `layersAt()`, `Coins`, `play()` and `MotionBlurEffect` are stubs: the film already calls them every frame.

## 7. Your sandbox (never edit src/videos/tughlaq/ itself)
- Create: `./.venv/Scripts/python.exe scripts/tughlaq_sandbox.py create <role>` -> `src/videos/tughlaq_<role>/` + entry `src/sandboxes/tughlaq_<role>/index.tsx` (TughlaqShort, TughlaqPreview, TughlaqCast). Use `./.venv/Scripts/python.exe`; plain `python` is a Store stub.
- Stills (one bundle, then ~4 s per still; temp stays on D:):
  - set: `node scripts/still.mjs src/sandboxes/tughlaq_<role>/index.tsx TughlaqPreview out/tughlaq/<role>/<prefix>_ '[{"name":"a","props":{"set":"fort","view":"heaps_reveal","t":55,"marks":true}}]' 0.5`
  - film frame: `... TughlaqShort out/tughlaq/<role>/f_ '[{"name":"f1440","frame":1440}]' 0.5`
  - cast sheet (PNG, scale 1): `... TughlaqCast out/tughlaq/<role>/c_ '[{"name":"p0","props":{"page":0,"cols":7,"rows":3,"only":["sultan"]}}]'`
- Clip (fresh browser per chunk, voice muxed): `./.venv/Scripts/python.exe scripts/tughlaq_render.py out/tughlaq/<role>/clip test --scale 0.5 --entry src/sandboxes/tughlaq_<role>/index.tsx --range 540-900`, then `./.venv/Scripts/python.exe scripts/study_motion.py out/tughlaq/<role>/clip/test.mp4 out/tughlaq/<role>/study`.
- Typecheck: `npx tsc --noEmit 2>&1 | grep tughlaq_<role>` (must print nothing).
- Compare with the reference: `./.venv/Scripts/python.exe scripts/sbs_sheet.py out.jpg --ours a.jpg b.jpg --ref .claude/skills/cartoon-3d-short/references/frames/<frame>.jpg ...`.
- Look at every still with the Read tool, every round. Keep your sandbox building at all times; main merges with `tughlaq_sandbox.py merge <role> <files>` and re-syncs you with `sync <role> --except <your files>`.
- Disk: `remotion-tmp/` fills with bundles; delete nothing outside your own `out/tughlaq/<role>/`.

## 8. Final message (it is all main sees)
250 words or fewer:
- what is done and where (files)
- every new name: VIEW / MARK / POINT names, registered props / effects / lights, exported functions with one line each
- the best 3-6 still or clip paths to look at
- known issues
- requests for files you do not own (file, exact change, why)
