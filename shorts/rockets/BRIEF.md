# Mysore rockets short: shared brief for every build agent (read fully before you start)

"The Fireworks in America's Anthem" (Mysore rockets → "the rockets' red glare"), Ink Frames short #3, 9:16, 30 fps. Project root: `D:\Coding\video recording` (Windows, Git Bash and PowerShell, everything on D:). Your role and its acceptance test are in `shorts/rockets/ROLES.md`. The engine is a fork of the Tughlaq engine (`src/videos/rockets/`, built 2026-11-08 by the foundation agent); `src/videos/tughlaq/`, `diwali/`, `bridge/`, `brand/` and `colachel_lab/` stay untouched.

## 1. Read first
- **The skill:** `.claude/skills/cartoon-3d-short/SKILL.md`: pipeline, version pin (React 18 + fiber 8 + postprocessing 2.19), gotchas, readability traps, premium motion rules, lessons from the Tughlaq short. Where this brief and the skill differ (the CAMERA), this brief wins: see §2.
- **The camera reference:** `study/ref_Mz72/NOTES.md` (the storm-oil short; its numbers are the camera target).
- **The film:**
  - `shorts/rockets/VISUAL_PLAN.md`: THE plan (sets, cast, the 18 shots, transitions, sensitivity). `shorts/rockets/tools/shots.py` is the same list as data; the storyboard sheets are in `shorts/rockets/storyboard/`.
  - `shorts/rockets/SCRIPT.md`: the canonical script v3 (locked).
  - `shorts/rockets/research/VISUAL_REFS.md` (palettes, costumes, sets, avoid list §7), `FACTCHECK.md` (§11 sensitivity, §12 visual accuracy), `SHIP_V2.md` (the chosen ship).
  - `shorts/rockets/refs/<topic>/` (+ SOURCES.md each): look only, never copy pixels into the film; `rh_12` and `rh_13` are © press photos.
- **Private study material** (`.claude/skills/cartoon-3d-short/references/`, `study/`): never copy, upload or name it.

## 2. The user's decisions (non-negotiable)
- **Camera (the user's verdict on Tughlaq, 2026-11-08: "a bit too much"). Match the storm-oil reference:**
  - mostly slow pushes and drifts: median camera speed about 1.2 px/f at 720p, p90 about 6 px/f, zoom about 0.18 %/f;
  - a quick arc or pull-back to move between subjects, then a NEAR-HOLD while the characters act;
  - roll only from the sea swell (`sea/seaworld.ts swellRoll`) or for real drama;
  - NO whip pans, snap zooms, orbits or motion-blur smears as a habit. camkit still has them; do not use them by default.
- **Transitions:** exactly 4 HARD CUTS, at place changes: into shot 5 (British camp → Hyder), 10 → 11 (the smoke → the chart), 14a → 14b (Seringapatam → the ship at sea), 17b → 18 (stadium → the 1780 callback). Everything else is a 6-8 frame crossfade on moving cameras. ONE signature shape-match dissolve: the iron tube end → the pressure-cooker lid (11 → 12); a second one is optional (candidates: the flag stripes 17a → 17b, or the cooker's steam jet → the rocket exhaust 12 → 13). No spyglass iris, no lid-slam wipe, no snap zooms.
- **Faces:** the Tughlaq face and acting system was "perfect": keep it EXACTLY (expressions, visemes / lip sync, head turns, blinks, in-betweens; toon.ts, toonbase.ts, scenes/anim.ts, scenes/kit.ts act). New characters PLUG INTO it (costume, headgear, hair, props via dress.ts / props.ts); never redraw or restyle the faces.
- **Full word-by-word captions** (this channel only), centred at 70.5 % of the frame height. Eyes at 35-42 % in close-ups; faces and key action above ~62 %. The caption TEXT is the canonical script (`script.ts`); the TIMES are the voice's.
- **India in the first 3 s:** the hook says "An Indian army…"; the first frames must show an unmistakably Indian, period-correct picture: elephant + crimson parasol + Kanchipuram gopuram + scarlet rocket men by 2.5 s.
- **Premium acting** (skill): every character moves every frame, several blended expression changes per sentence, mouths on speech, props in hands, heads 20-30 % of the frame width in dialogue shots, background extras idle. Gag props ≥ 30 % of the frame width, held 15-20 frames. `scripts/study_motion.py` targets: hard_cuts ≤ 4, anim_p90 median ≥ 5 px/f, animated_area ≥ 40 %.
- **Sensitivity** (VISUAL_REFS §7, FACTCHECK §11):
  - Hyder Ali is never caricatured: CLEAN-SHAVEN, no beard, no crown, no sneer, no hooked nose, no tiger motifs; his face in the same cream skin range as every Ink Frames character (see the skin decision below). Tipu is not shown.
  - No tiger stripes, spots or tiger motifs anywhere in 1780 (Tipu-era); no Mysore Palace, no Daria Daulat or minarets before 1799.
  - Never Hindu vs Muslim: no crescents or religious symbols as faction badges, no fake Persian / Arabic script on flags, crates or anything else (the Tughlaq lesson), check ornaments for an accidental swastika or Rub el Hizb. No caste marks as jokes. No "jihad" / "tyrant" language.
  - The British square includes Madras sepoys (the picture never reads white vs brown); the laughing doubters are European officers.
  - No massacre, no heads, no gore: cartoon blasts, a bandage only. Bearers, drivers and camp-followers are never the joke.
  - NOTHING is shown hitting the ammunition carts (the cause is disputed: "somewhere in the chaos").
  - Balanced credit: Congreve "built bigger and named them after himself", never "stole"; no "first rocket / first iron rocket / first Indian win" claims.
  - US ending neutral and celebratory: no teams, leagues, logos, sponsors, identifiable spectators, politics; Key a lawyer on a ship, neither saint nor sailor.
  - Diwali bubble: stylised, respectful women's figures (c. 1760 painting), no deities.
  - Anachronisms to avoid: fins / nose cones / metal rails on Mysore rockets; the 50-star flag in 1814 (15 stars, 15 stripes); St Patrick's saltire before 1801; pith helmets, khaki, shakos on sepoys; Sivakasi cracker boxes and LED lights; the Baltimore skyline and the Key Bridge.
- **Main's decisions on the foundation's open questions (2026-11-08):**
  - **Skin:** every face stays in the established Ink Frames cream range (`people.ts SKIN_IN`), Indians and Europeans alike, exactly as in Diwali and Tughlaq. This keeps continuity with the faces the user loves; no per-ethnicity skin colours. A temporary sunburn flush on the British officers for the heat gag is fine. Identity comes from costume, headgear, hair and props.
  - **Hyder's turban:** WHITE muslin with a gold sarpech and a ruby (de La Tour, eyewitness). Skip the scarlet variant.
  - **Shape match:** ONE only (tube end → cooker lid, 11 → 12). No second match.
  - **The sea (14b):** the Indiaman sails OUT to sea, away from the Coromandel shore.
- English only; the narration and facts are fixed: never change the script or the voice.

## 3. The film in numbers (the LOCKED voice, 2026-11-08)
- Voice: `public/rockets/voice.wav` (= `shorts/rockets/voice/voice.wav`), 75.01 s (ElevenLabs take → trim → PSOLA 1.17 → gap-cut, `voice.LOCKED.md`). Transcript: `src/videos/rockets/words.json` (= the locked `words.json`, 252 tokens). Aligned to the canonical script: **250/250 caption words matched, 0 substituted, 0 missing, 0 extra transcript words** ("ten-foot" and "mid-morning" are one caption word each, two tokens in the transcript; "Hide them" is the known mishearing of "Light them", `script.ts HEARD`; "Polilur" matches "Pollilur"; the years come as digits). Report: `./.venv/Scripts/python.exe scripts/rockets_words.py`.
- **TOTAL = 2255 frames (75.17 s)** = last word end (74.89 s) + 0.25 s tail (`timing.ts TAIL`, set by main 2026-11-08: the film ends on the last word).
- Shots (`shots.ts`; ids are the plan numbers, x.5 = the second half of a split plan shot; numbers move if words.json changes: never hard-code frames, anchor to words):

| id | label | frames | set | light | sequence (scene module) | in |
|---|---|---|---|---|---|---|
| 1 | 1 | 0-123 | plain | morning | hook | start |
| 2 | 2 | 124-240 | plain | morning | hook | 8 f crossfade |
| 3 | 3 | 241-365 | plain | morning | camp | 8 f crossfade |
| 4 | 4 | 366-428 | plain | morning | camp | 6 f crossfade |
| 5 | 5 | 429-529 | plain | morning | camp | **HARD CUT 1** |
| 6 | 6 | 530-740 | plain | night | camp | 8 f crossfade |
| 7 | 7 | 741-833 | plain | dawn | battle | 8 f crossfade |
| 8 | 8 | 834-1022 | plain | morning | battle | 8 f crossfade |
| 9 | 9 | 1023-1108 | plain | morning | battle | 8 f crossfade |
| 10 | 10 | 1109-1211 | plain | morning | battle | 8 f crossfade |
| 11 | 11 | 1212-1364 | chart | chart | explain | **HARD CUT 2** |
| 12 | 12 | 1365-1497 | kitchen | kitchen | explain | **shape match** (8 f; a crossfade until CAMERA builds it) |
| 13 | 13 | 1498-1599 | chart | chart | explain | 8 f crossfade |
| 14 | 14a | 1600-1682 | seringa | golden | voyage | 8 f crossfade |
| 14.5 | 14b | 1683-1734 | sea | sea_day | voyage | **HARD CUT 3** |
| 15 | 15 | 1735-1859 | woolwich | overcast | voyage | 8 f crossfade |
| 16 | 16 | 1860-2009 | mchenry | sea_storm | anthem | 8 f crossfade |
| 17 | 17a | 2010-2048 | mchenry | sea_dawn | anthem | 8 f crossfade |
| 17.5 | 17b | 2049-2202 | stadium | stadium | anthem | 8 f crossfade |
| 18 | 18 | 2203-2264 | plain | morning | callback | **HARD CUT 4** |

  Crossfades are centred on the shot start (the pause between lines; 17b on "crowd" − 2 f); the hard cuts land 2 f before the first word of the new line ("But", "You", "and", "Not"). Beat onsets: `shots.ts BEATS["<shot>"]` and `BEATS["<shot>.<word>"]` (e.g. `BEATS["8.fifty"]`, `BEATS["10.wait"]`, `BEATS["17b"]`).

## 4. Engine (src/videos/rockets/) and owners
Edit ONLY the files you own. Need a change elsewhere? Put it in a new file of your own, or write the request in your final message. The face and acting system is frozen (§2).

| File | What | Owner |
|---|---|---|
| `Rockets.tsx` | composer (InkPass with the per-set preset → motion blur → lens pre → lens main → bloom → NEUTRAL tone map → grade, MSAA 4); 2 persistent canvases + crossfades; captions; voice; preview-mode shot label; `RocketsShort`, `RocketsPreview` | main |
| `shots.ts`, `story.ts` | shot list, BEATS, XFADE / XKIND, CUTS; camera evaluation (`camAt`, `camSeg`, `dofAt`, kicks, `FOREGROUND`, `HARD_CUTS`) | main |
| `timing.ts`, `align.ts`, `script.ts`, `words.json` | words: canonical script, transcript alignment (`HEARD` aliases), every time anchor | main |
| `world.ts`, `stage.ts`, `Captions.tsx`, `sets/types.ts`, `sets/index.ts`, `sets/standin.ts`, `sets/standins.ts`, `sets/stub.ts`, `scenes/index.ts` | one World per canvas (sky / own sky, far plane, fog, sets, cards, rockets + coins hooks); staging dispatch; captions; the set contract, registry and stand-ins | main |
| `scenes/{hook,camp,battle,explain,voyage,anthem,callback}.ts` | one module per sequence: camera keys, DOF, kicks, staging (PLACEHOLDERS now; the scene agents later, ROLES.md) | main |
| `build.ts`, `paint.ts`, `shade.ts`, `ink.ts`, `lensblur.ts`, `lamps.ts`, `water.ts`, `coins.ts`, `coinart.ts` | Batch / lam / prop / painted textures / two-tone + LOOK shading / world ink + AO + shafts / lens / lamps / water / the inherited coin system | main (read-only) |
| `toon.ts`, `toonbase.ts`, `cast.ts`, `cardshade.ts`, `scenes/anim.ts`, `scenes/kit.ts` (act / actOpts / idle; its other helpers are shared, signatures stable) | bodies, FACES (frozen), card machinery, the acting layer | **MOTION** |
| `dress.ts`, `people.ts`, `rcast.ts`, `props.ts`, `animals.ts`, `sheet.ts`, `RocketsCast.tsx` | costumes, the cast roster, crowds, hand props, animals (horse 3D, elephant, bullocks), the review sheet | **CAST** |
| `rocketfx.ts`, `fx2.ts`, `fxin.ts` | the rocket system + scene API, film effects (blast, smoke, sparks, steam, fireworks, dust) | **FX-ROCKETS** |
| `camkit.ts`, `motionblur.ts`, `transit.ts`, `scenes/shotkit.ts` | camera grammar, motion blur pass, crossfades / the shape match / cut counter, the calm-camera helpers | **CAMERA** |
| `sets/plain.ts` (+ new `sets/plain_*.ts`), `looks.ts`, `lights.ts`, `grade.ts`, `env.ts` | the Pollilur plain (camps, the square, the Mysore army), the film's LIGHT NAMES and their light / env / grade presets | **SETS-PLAIN** |
| `sets/{chart,kitchen,seringa,sea,woolwich,mchenry,stadium}.ts` (+ new `sets/world_*.ts`), `sea/*.ts` | every other place; the ocean, the ship, the sea sky, the night rain | **SETS-WORLD** |
| `sets/{hall,hallkit,village,villagekit,villagespots,villagelife,school,schoolkit,fort,fortkit,setsa_kit,pal_kit,arch,nature,organic,backdrop,heroprops,temples}.ts` | the Tughlaq sets kept as STAND-INS and kits (read-only; import helpers, never edit; copy into your own kit file to change) | main |

Audio lives outside the engine: `shorts/rockets/audio/` (SOUND).

## 5. Extension points (exact names; everything below exists and compiles today)
- **Time** (`timing.ts`; never hard-code frames): `at(line, i)` onset (s) of word i (0-based, negative from the end) of script line 1..21; `atE(line, i)` its end; `atIn(line, "word", occ = 1)`; `atw("word", occ = 1, fb = 0)` / `atwE`; `gapBefore(line, "word")` = the FRAME in the middle of the pause before a word; `lineStart(n)`, `lineEnd(n)`; `fr(s)`; `wordAt(t)`, `lineAt(t)`; `CW`, `WORDS`, `TOTAL`, `FPS`, `TAIL`, `hh(i, s)`, `glide`, `smooth`, `easeOut`, `clamp01`. Lookups never throw (one warning + a fallback). `shots.ts`: `BEATS`, `SHOTS`, `XFADE`, `XKIND`, `CUTS`, `CUT_HYDER`, `CUT_CHART`, `CUT_SEA`, `CUT_CALLBACK`, `gapFrame(n)`, `shotById(id)`, `shotByLabel("14b")`, `shotIndex(id)`.
- **Sets** (`sets/types.ts`): `SetModule = { name, build(ctx) => SetInstance, VIEWS, MARKS (character feet only), POINTS? (props, animals, rocket paths, FX spots), KENNEY, LIGHT?, SKY?: "own", FAR?: number, INK?: InkOptions, T?: number (RocketsPreview's default story time) }`; `SetInstance = { root, update(fr), glows?(fr), dim?(fr) }`. Scenes read `M(set, name, fb?)` / `PT(set, name, fb?)` (scenes/kit.ts) and `V(set, view)` (scenes/shotkit.ts). **The VIEW / MARK / POINT names in each set file are the CONTRACT** (the scenes use them): a real set must provide every one (positions may move).
  - `plain`: VIEWS `hook_macro hook_rise plain_high camp_pair camp_faces hyder hyder_cu camp_night square_dawn battle_follow battle_wide carts palanquin highlander_cu`; MARKS `rocketMan column1..6 highlander officer highlanderNight officerNight hyder mahout launcher1..3 baillie bearer1 bearer2 highlander2 square1..8`; POINTS `hookTube elephant cookFire squareCentre tumbril1 tumbril2 palanquin launchA launchB skipStart campTarget gopuram`.
  - `chart`: VIEWS `chart chart_close`; POINTS `chart paperRocket ironRocket gauge tubeEnd`. `kitchen`: VIEWS `cooker cooker_close kitchen_wide`; POINTS `cooker cookerLid whistle paperCooker`. `seringa`: VIEWS `fort_wide crate`; MARKS `soldier1 soldier2`; POINTS `crate`. `woolwich`: VIEWS `lab_wide congreve portrait`; MARKS `congreve painter hand1 hand2`; POINTS `crate easel mysoreTube`. `stadium`: VIEWS `crowd stadium_wide`; MARKS `fan1..12`; POINTS `fieldFlag pyro pyroExt`.
  - `sea` / `mchenry` (`sets/sea.ts seaSet(cfg)`): ship-relative VIEWS `wide bow broad hull bow34 stern34 side night` (static at the set's tRef; a moving ship: `SET.shipView(name, t)`, `SET.shipPose(t)`), MARKS `deckMid deckAft rail` / `key deckMid`, POINTS `ship bow stern crateHoist` / `ship scuttles fort flag`; lights `sea_day sea_storm sea_dawn` (`SEA_LOOKS`, `seaLookOf`); `sea/seaworld.ts`: `SeaStage`, `shipPoseAt`, `onShip`, `swellRoll(t, x, z, right, k)`, `palmSrc`; `sea/ship.ts`: `ShipV2("indiaman" | "erebus", { sails, scuttlesOpen })`, `eicFlagTex`, `redEnsignTex`, `scuttleGeo`; `sea/nightfx.ts`: `NightFx.update(t, cam, muzzles, target, { t0, period })`; `sea/ocean.ts` `Ocean`, `OCEAN_DAY`, `OCEAN_STORM`; `sea/waves.ts` `SEA_DAY`, `SEA_STORM`, `setSea`, `heightAt`, `surfaceAt`; `sea/coast.ts` `Coast`.
- **Lights** (`looks.ts`, SETS-PLAIN): the shots name lights by meaning: `morning`, `night`, `dawn`, `chart`, `kitchen`, `golden`, `overcast`, `stadium` (aliases of the Tughlaq / Diwali presets today), plus the sea set's private `sea_day`, `sea_storm`, `sea_dawn`. Register a light with all three registries: `registerLight(name, preset, look)` (lights.ts), `registerEnvLook(name, look, base)` (env.ts), `registerGrade(name, params)` (grade.ts); `looks.ts alias(name, base, light?, look?)` does all three.
- **Cast** (`rcast.ts`, CAST): `R.hyder | rocketMan | mahout | highlander | officer | baillie | sepoy | congreve | key | labHand | fan`, each a `Char = { id, i, o: Outfit, okey, s? }`; `crowd(i, "mysore" | "rocket" | "sepoy" | "redcoat" | "bearer" | "hand" | "fan")`; `CAST_LIST`; `SKIN`. Keep the ids (the scenes use them); replace the placeholder outfits. Hand props: `registerHold(name, draw)` (props.ts `reg`), `heldNames()`. Animals: `registerAnimal(name, { card, draw })`, `ANIMALS`, the 3D `HorseRig` + `horseCue()`.
- **Acting** (MOTION): `scenes/anim.ts` `Act` (expr, pose, k, side, hold, hold2, turn, tilt, nod, look, lookY, lookAt, brow, talk: true | "mime" | 0..1, lean, bend, hop, squash, shrug, mode, phase, sideView, reach), `ActKey = { t, a, dur?, snap? }`, `Beat` (nod, browLift, hop, headShake, doubletake, shrug, squash, point, eyeroll, popup, faint, faceplant, jolt), `track(t, keys, base?, beats?)`, `idle`, `addAct`, `speechBeats`, `listenBeats`, `visemeAt` (visemes: `public/rockets/visemes.json`, from this voice); `scenes/kit.ts` `act(out, cam, t, Put)`, `handWorld`, `cardEyeWorld`, `release`, `catchAt`, `special`, `cardPoint`, `cardInv`. Poses include `flick` (Hyder's two-finger flick), `bite` (Baillie's nails), `cup` (the tea), `cheer`, `hips`, `wave`, `hammer`, `sit`, `ride`.
- **Rockets** (`rocketfx.ts`, FX-ROCKETS): `class Rockets { group; build(kit); update(fr: RocketFrame) }` (one per canvas, world.ts; STUB); scene API `RocketPath`, `arcPath(a, b, t0, dur, h, wobble, seed)`, `skipPath(a, dir, t0, { hops, len, h, speed })`, `skipBounces`, `skipDust`, `rocket(out, cam, t, path, opts)`, `volley(out, cam, t, { from, to, t0, n, spread, dur, h, wobble, ... })`, `blast(out, cam, p, t, t0, size, seed)` (placeholder drawings: fx cards). Effects: `fx2.ts` `registerFx / play / hasFx`, `sparks`, `puffs`, `smoke`, `steam`, `glare`, `streak`, `debris`, `impact`; `fxin.ts` `fire`, `fireworks`, `sparkle`, `dustPuff`, `dustRing`, `godRays`.
- **Camera** (CAMERA): `camkit.ts` `Cam`, `Key = { f, dur?, s, ease?, path?: "line" | "arc" | "turn", sun? }`, `Dof`, `Kick = [t, gain]`, `pushK`, `vp`, `vpv`, `dolly`, `zoom`, `between`, `crane`, `riseView`, `follow`, `lagged`, `rack`, `rolled` (avoid by default: `whip`, `whipKey`, `snapZoom`, `snapIn`, `orbit`, `dutch`); `scenes/shotkit.ts` `F`, `ZOOM` (0.0018), `V`, `push`, `drift`, `move`; `transit.ts` `matchInto(id, spec)` (kinds sky | fill | fall | lock | eye | time), `layersAt`, `shotAt`, `countCuts`, `CUT_BUDGET = 4`, `foreground()` + `wipeLens` / `wipeLine` (FOREGROUND); `motionblur.ts` `MotionBlurEffect.setMotion(now, prev, heightPx)` (keep `Cam.blur` ≤ 1).
- **Composer inputProps:** `RocketsShort` `{ "preview": true }` (the shot label; on in the Studio unless `false`), `{ "post": { "ink": false, "mblur": false, "lens": false, "bloom": false, "grade": false, "captions": false, "voice": false, "wink": "off" | "classic", "ao": false, "vol": false, "dpr": 1 } }`; `RocketsPreview` `{ "set", "light"?, "view": name | {pos, look, fov, roll}, "t", "marks": true | [names] }`; `RocketsCast` `{ "page", "cols", "rows", "only": [names], "horse3d": {...} }`.

## 6. Engine rules
- **Units and origin:** metres, +y up, ground y = 0, every set around its own origin; one set visible per canvas; crossfades stack the two canvases.
- **Determinism:** everything is a pure function of the frame (Remotion renders out of order in parallel tabs). No `Math.random()`, no clocks, no state carried between frames: seeded hashes (`hh`), `rng(seed)` in builders, closed-form paths. The two canvases share some module-level uniforms (shade.ts TONE / CHAR / GLOW, env.ts LOOKU, the ocean's WAVE_U / OCEAN_U): write per-frame values in update() and, for anything that must differ between the two canvases, again in the mesh's `onBeforeRender` (as `sea/seaworld.ts` does).
- **Time:** anchor to words (`at / atIn / atw / BEATS`), never to raw frame numbers; reactions land 2 f before their word. A new words.json must re-time everything with no edit. Check with `node scripts/rockets-meta.mjs shots` and `scripts/rockets_words.py`.
- **Shot ids** are the plan numbers (14.5 / 17.5 = the second half of a split plan shot). Never index `SHOTS` by id; use `shotById`.
- **Cuts:** the 4 hard cuts are shot boundaries without an XFADE (shots.ts, main). The budget is FULL: no new hard cut anywhere, no `cut: true` key inside a shot, and no camera jump > 600 px/f (transit.ts counts it as a hidden cut). Quick moves between subjects are glides of 14-30 f.
- **Imports:** sets may import timing.ts but never story.ts / shots.ts / scenes (module cycle); timing.ts / align.ts / script.ts / shots.ts import nothing heavy (node reads them). Never name a module `rockets.ts` (Windows is case-insensitive: it collides with `Rockets.tsx`).
- **Materials:** every world material goes through `lam()` / `twoTone()` (LOOK shading, lamp GLOW, ink). Self-lit things (flames, rocket heads, sparks, sky, glints) are unlit HDR colours (> 1 blooms, threshold 1.0) on the `NOINK` layer. Character and effect cards are always NOINK (they carry their own plum ink). Custom shaders must not reuse uniform names LOOK injects (`uSH`, …).
- **Ink:** the world contour is the LOOK v2 soft contour; the sea sets use the heavy ship ink the user approved in the Colachel lab (`SetModule.INK = INK_HEAVY_SHIP`). Thin or far clutter (rigging, rain, grass, crowds of trails) goes on NOINK.
- **Performance:** a set builds in a few seconds and renders a 1080x1920 frame in ~2-4 s. Instance repeated things (volleys of hundreds of rockets: instancing, not hundreds of cards), merge static geometry with `Batch`, textures ≤ 2048 px (the ship hull skin is 4096 x 1280: fine, one per ship). Pixel-sized post parameters scale with output height / 1920 (stills are 0.5, the final is 1.333).
- **3D assets:** Kenney CC0 packs in `assets/kenney/<pack>/Models/GLB format/`, copied to `public/rockets/kenney/<pack>/<model>.glb` and listed in your set's KENNEY; hero GLBs in `public/rockets/models/` (`"../models/<name>"`); the sea palms in `public/rockets/sea/` (`"../sea/<name>"`). Other 3D props: kenney.nl 3D category (CC0). A CC BY asset needs a credit line for the upload text: tell main.
- **Readability traps** (skill list): props closer than ~2 m to a lens, foreground blobs, rails through torsos, grey-blue painted signs, golden rim as an offset copy, hanging props within 0.5 m of a face, a "second face" on torsos. Check every new prop and shot.

## 6b. Known quirks of the fork (placeholders and inherited behaviour)
- **Stand-in sets:** `plain` is the Tughlaq VILLAGE (its Qutb Minar and Delhi walls stand on the horizon), `chart` and `kitchen` the SCHOOL (board / canteen counter), `seringa` and `stadium` the FORT (copper heaps included), `woolwich` the HALL. Their Tughlaq word anchors were switched off (`1e6`); everything else in them is Tughlaq's. The chart, the cooker, the crate, the Diwali bubble and the dawn flag are placeholder CARDS drawn by the scenes (`scenes/shotkit.ts`).
- **Placeholder costumes** (`rcast.ts`): a tall black shako for the feather bonnet, a shako for the tricorn, a white headband for Baillie's bandage, `stick` for the rocket staff, `baton` for the spyglass, `scrollOpen` for the letters, `sword` for the hook's sword rocket, a green skirt for the kilt; no elephant, parasol or palanquin yet. Skin tones are VISUAL_REFS §4's browns (OPEN: the earlier Ink Frames shorts kept every face in the cream range, `people.ts SKIN_IN`; CAST tests both on the face system and main / the user picks).
- **The sea** is the Colachel look-dev exactly: the East Indiaman sails TOWARD the palm coast at 3.2 m/s (the lab's "wide"), not out to sea; the coast is the Kerala coast with the Western Ghats, not Madras; Fort McHenry has no fort, no bomb vessels and no truce sloop yet; Key stands on nothing in shot 16; the night salvo fires from the lens-side scuttles every 3 s from 1.5 s before line 18.
- **Rockets** are fx-card placeholders (`rocketfx.ts`): a glare head, a white streak, soft smoke puffs; volleys of a few dozen, not hundreds.
- `coins.ts` (Tughlaq's coin system) is still wired per canvas but idle: `hero()` / `motes()` remain callable (gold for the 1799 prize chest, dust motes in the Woolwich light).
- **Captions:** the transcript gives "the" in "Then the Battle" a zero length (25.35 s); the caption grouping joins it to "Battle", so nothing flashes.
- `motionblur.ts` is Tughlaq's working pass: the calm camera rarely triggers it; keep it that way.
- The transit MATCH registry is empty: every crossfade is a plain linear one until CAMERA registers specs (`matchInto`); XKIND marks the one shape match (12).

## 7. Your sandbox (never edit src/videos/rockets/ itself)
- Create: `./.venv/Scripts/python.exe scripts/rockets_sandbox.py create <role>` → `src/videos/rockets_<role>/` + entry `src/sandboxes/rockets_<role>/index.tsx` (RocketsShort, RocketsPreview, RocketsCast). Use `./.venv/Scripts/python.exe`; plain `python` is a Store stub.
- Stills (one bundle, then ~4-8 s per still; temp stays on D:):
  - set: `node scripts/still.mjs src/sandboxes/rockets_<role>/index.tsx RocketsPreview out/rockets/<role>/<prefix>_ '[{"name":"a","props":{"set":"plain","view":"camp_pair","light":"morning","t":9,"marks":true}}]' 0.5`
  - film frame (with the shot label): `... RocketsShort out/rockets/<role>/f_ '[{"name":"f1712","frame":1712,"props":{"preview":true}}]' 0.5`
  - cast sheet (PNG, scale 1): `... RocketsCast out/rockets/<role>/c_ '[{"name":"p0","props":{"page":0,"cols":7,"rows":3,"only":["C "]}}]'`
- Clip (fresh browser per chunk, blank-frame rejection, voice muxed): `./.venv/Scripts/python.exe scripts/rockets_render.py out/rockets/<role>/clip test --scale 0.5 --preview --entry src/sandboxes/rockets_<role>/index.tsx --range 834-1022`, then `./.venv/Scripts/python.exe scripts/study_motion.py out/rockets/<role>/clip/test.mp4 out/rockets/<role>/study`.
- Typecheck: `npx tsc --noEmit -p . 2>&1 | grep rockets_<role>` (must print nothing).
- Timing: `node scripts/rockets-meta.mjs shots` (the shot table as JSON), `./.venv/Scripts/python.exe scripts/rockets_words.py` (the alignment report).
- Compare with the reference: `./.venv/Scripts/python.exe scripts/sbs_sheet.py out.jpg --ours a.jpg b.jpg --ref <ref frames> ...`.
- Look at every still with the Read tool, every round. Keep your sandbox building at all times; main merges with `rockets_sandbox.py merge <role> <files>` and re-syncs you with `sync <role> --except <your files>`.
- Disk: `remotion-tmp/` fills with bundles; delete nothing outside your own `out/rockets/<role>/`.

## 8. Final message (it is all main sees)
250 words or fewer:
- what is done and where (files)
- every new name: VIEW / MARK / POINT names, registered props / animals / effects / lights, exported functions with one line each
- the best 3-6 still or clip paths to look at
- known issues
- requests for files you do not own (file, exact change, why)
