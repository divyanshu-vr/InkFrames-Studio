# "Birbal's Khichdi": shared brief for every build agent (read fully before you start)

Ink Frames short #4, 9:16, 30 fps, 73.9 s. Project root: `D:\Coding\video recording` (Windows, Git Bash and PowerShell, everything on D:).
Your role and its acceptance test are in `shorts/birbal/ROLES.md`.
The engine is `src/videos/birbal/`, forked from the approved rockets film on 2026-11-13 by the foundation agent.
Never edit `src/videos/rockets`, `tughlaq`, `diwali`, `bridge`, `brand`, `colachel_lab`, their sandboxes, or `shorts/rockets`.

## 1. Read first
- **The skill:** `.claude/skills/cartoon-3d-short/SKILL.md` (pipeline, version pin React 18 + fiber 8 + postprocessing 2.19, gotchas, readability traps, premium motion rules). Where this brief and the skill differ (the camera), this brief wins.
- **The film:**
  - `shorts/birbal/VISUAL_PLAN.md` v2.2, APPROVED: the five master frames (§3), cast (§4), camera rules (§5), transitions (§6), the shot list (§7), sensitivity (§8).
  - `shorts/birbal/storyboard/storyboard_0_masters.jpg` (composition diagrams; start here), then sheets 1-3.
  - `shorts/birbal/SCRIPT.md` v1 (locked) and `shorts/birbal/voice/voice.LOCKED.md`.
  - `shorts/birbal/research/VISUAL_REFS.md` §2 sets, §3 props, §4 cast, §5 palettes, §6 avoid list; `FACTCHECK.md`; `PLAN_REVIEW.md`; `ENGINE_AUDIT.md`.
  - `shorts/birbal/refs/` (period references): look only, never copy pixels into the film.
- **Private study material** (`.claude/skills/cartoon-3d-short/references/`, `study/`): never copy, upload or name it.

## 2. The user's decisions (not negotiable)
- **Approved:** script v1 and visual script v2.2. The narration and its facts never change. The voice is recorded and locked.
- **Calm camera, with hard limits in the code** (§6). At most 4 hard cuts (3 planned). The two matches are plain dissolves on held cameras.
- **Faces:** the Tughlaq face and acting system exactly. Every face in the usual Ink Frames cream range, for everyone. Characters are staged front-on or in profile only (the cards have no back view).
- **Captions:** full word-by-word captions at 70.5 % of the frame height. Eyes at 35-42 % in close shots. Faces and key action above 62 %.
- **India in the first 3 s:** frame one shows Birbal (turban, shawl, small red tilak) by the fire against red sandstone.
- **Birbal's tilak:** a small red tilak, ONE dot (the user asked for it). Never a U-shape or three lines. No joke rests on it.
- **Period:**
  - Akbar has a moustache and NO beard, a turban with a plume, a knee-length gold-embroidered coat. He sits cross-legged on a low throne-couch. Courtiers STAND.
  - The prize is a small heavy casket.
  - The pot hangs in a rope sling on three rope-lashed bamboos and stays up to the last frame.
  - No Taj, white marble domes, ice, tea, hookah, marigolds, chillies, maize or tomatoes.
  - No real or fake writing anywhere in the period scenes.
  - Nothing shrine-like under the pot. Nobody bows or kneels toward the fire.
  - The poor man has no caste or trade marker and is never the butt of a joke.
  - Akbar is never a villain or a fool.
- **Premium acting:** every character moves every frame. Gag props are at least 30 % of the frame width and held 15-20 frames. Minimum sizes: VISUAL_PLAN §5.
- **Build order:** blocking stills of the five masters go to the user for approval BEFORE any acting or camera polish.

**Main's decisions (2026-11-13, after the foundation):**
1. **The tiles get their own view; MATCH 2 is a fire match.** Shot 16 and 17a ("You see, heat spreads thin.") hold `night`, the full rhyme. An 8 f crossfade in the pause before "Ever" leads to 17b on the new lake view `night_tiles`: higher and steeper, down the tile path, the bonfire at the same screen spot, a big sand strip, then the water's edge, the man's head and the far lamp with its thread near the top. No moon. The reveal inside 17b ends as the hundred tiles light up. MATCH 2 (17b to 18a) keeps only the FIRE in place. MATCH 1 keeps all three points.
2. **COURT:** the messenger salutes, then KNEELS on one knee just left of the cushion to catch his breath. The emperor stays visible above him and to the right.
3. **TALK:** the fire itself may sit in the caption band (it is felt as light from below). All KEY ACTION in TALK (the twig, the fan, the pointing fingers, the cat) sits above 62 %. The emperor may bend down toward the squatting Birbal for the insult, so both heads are large.
4. **One palace ridge only: across the water.** BANK looks from the water at the near bank, so there is NO palace behind the royal canopy: trees, tents, a couple of royal elephants or standards, and the winter sky. In shot 6 the courtiers point across the lake: toward and past the lens.
5. **The laugh has room.** HARD CUT 3 lands 2 f before "Then at the fire." 18a (TALL) carries only "Akbar looks at the pot." 18b (`laugh_cu`) carries "Then at the fire. Then he laughs": his eyes drop to the fire with its glow on his face, a frown, the eyes widen, then the big laugh. He is still chuckling in 18c.

## 3. The film in numbers (the locked voice, 2026-11-13)
- **Voice:** `public/birbal/voice.wav` (= `shorts/birbal/voice/voice.wav`), 73.89 s.
- **Transcript:** `src/videos/birbal/words.json` (= the locked `words.json`, 245 tokens). Never edit it.
- **Alignment:** 244 / 244 caption words matched, 0 substituted, 0 missing, 0 extra. Aliases are in `script.ts HEARD`:
  - "10" is "ten"; "ice" + "-cold" and "far" + "-off" are one caption word each;
  - the last line is heard as "Birbal kichdi?": the 4th "Birbal" token stands for "Birbal ki" ("ki" gets the last quarter of it, 73.17-73.27 s);
  - two zero-length tokens are repaired by the aligner ("Majesty?" now 49.97-50.47 s, "you" 60.56-60.76 s).
- **TOTAL = 2217 frames (73.90 s)** = last word end (73.65 s) + 0.25 s tail.
- **Lip sync:** `public/birbal/visemes.json`, made from the repaired transcript (§8 "Words").
- **Shots:** 26. Ids are the plan numbers; the a / b / c parts of a split plan shot are x.1 / x.2 / x.3 (4b = 4.2, 17b = 17.2, 18c = 18.3). Frames move if words.json changes: never hard-code a frame, anchor to words.

| label | id | frames | in | master | move | set | light | scene |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 0-131 | start | TALL | reveal | courtyard | cy_morning | hook |
| 2 | 2 | 132-186 | cross 8 | BANK | push | lake | lake_dusk | lake |
| 3 | 3 | 187-385 | join | BANK | push | lake | lake_dusk | lake |
| 4a | 4.1 | 386-428 | join | BANK | push | lake | lake_dusk | lake |
| 4b | 4.2 | 429-472 | cross 8 | NIGHT | hold | lake | lake_night | lake |
| 4c | 4.3 | 473-547 | time 14 | NIGHT | hold | lake | lake_first | lake |
| 5 | 5 | 548-660 | join | NIGHT | push | lake | lake_first | lake |
| 6 | 6 | 661-786 | cross 8 | BANK | hold | lake | lake_sunrise | lake |
| 7 | 7 | 787-932 | **CUT 1** | COURT | hold | court | court_morning | court |
| 8 | 8 | 933-979 | join | COURT | hold | court | court_morning | court |
| 9a | 9.1 | 980-1027 | time 12 | COURT | hold | court | court_noon | court |
| 9b | 9.2 | 1028-1074 | time 12 | COURT | hold | court | court_sunset | court |
| 10 | 10 | 1075-1195 | join | COURT | push | court | court_sunset | court |
| 11 | 11 | 1196-1274 | **CUT 2** | TALL | reveal | courtyard | cy_blue | argue |
| 12 | 12 | 1275-1360 | cross 8 | TALK | hold | courtyard | cy_blue | argue |
| 13 | 13 | 1361-1444 | join | TALK | hold | courtyard | cy_blue | argue |
| 14 | 14 | 1445-1484 | join | TALK | hold | courtyard | cy_blue | argue |
| 15 | 15 | 1485-1576 | cross 8 | TALL | hold | courtyard | cy_blue | argue |
| 16 | 16 | 1577-1699 | **MATCH 1**, 12 | NIGHT | hold | lake | lake_night | explain |
| 17a | 17.1 | 1700-1751 | join | NIGHT | hold | lake | lake_night | explain |
| 17b | 17.2 | 1752-1910 | cross 8 | TILES | reveal | lake | lake_night | explain |
| 18a | 18.1 | 1911-1947 | **MATCH 2** (fire), 12 | TALL | hold | courtyard | cy_blue | payoff |
| 18b | 18.2 | 1948-2000 | **CUT 3** | CU | hold | courtyard | cy_blue | payoff |
| 18c | 18.3 | 2001-2056 | cross 8 | PAY | hold | courtyard | cy_blue | payoff |
| 19a | 19.1 | 2057-2094 | cross 8 | TALL | hold | courtyard | cy_blue | payoff |
| 19b | 19.2 | 2095-2216 | time 20 | TALL | hold | courtyard | cy_today | payoff |

- **Every boundary is one of five things** (`shots.ts`):
  - **cut:** 3 hard cuts, each 2 f before its word: "Next" (787), "So" (1196), "Then at the fire." (1948). The budget is 4.
  - **cross:** 8 crossfades of 8 f, in the pause before the line. Through the one into 17b the bonfire keeps its screen spot.
  - **time:** 4 time dissolves of 12-20 f, same set, the camera locked.
  - **match:** 2 matches of 12 f. MATCH 1 (15 to 16) is the full rhyme: fire, pot / moon, lamp. MATCH 2 (17b to 18a) is a fire match.
  - **join:** 8 boundaries with NO transition. The next shot continues the same set, light and camera move. A join is not a cut.
- **Beats:** `shots.ts BEATS["<plan shot>"]` and `BEATS["<plan shot>.<word>"]`, in seconds: `BEATS["1.ten"]`, `BEATS["6.no"]`, `BEATS["17.quarter"]`, `BEATS["17b"]`, `BEATS["18.then2"]`, `BEATS["19.khichdi"]`. 126 keys.

## 4. Engine (`src/videos/birbal/`) and owners
Edit ONLY the files you own. Need a change elsewhere? Put it in a new file of your own, or write the request in your final message.

| File | What | Owner |
|---|---|---|
| `Birbal.tsx` | composer: ink, lens blur, bloom, tone map, grade; 2 persistent canvases; captions; voice; preview HUD; `BirbalShort`, `BirbalPreview` | main |
| `shots.ts`, `story.ts` | the shot list, BEATS, boundaries (XFADE / XKIND / JOIN / CUTS); camera evaluation (`camAt`, `camSeg`, `dofAt`, `HARD_CUTS`) | main |
| `timing.ts`, `align.ts`, `script.ts`, `words.json` | canonical script, transcript alignment, every time anchor | main |
| `world.ts`, `stage.ts`, `Captions.tsx`, `looks.ts`, `sets/types.ts`, `sets/index.ts`, `sets/masters.ts`, `sets/standin.ts`, `sets/standins.ts`, `sets/stub.ts`, `scenes/index.ts`, `scenes/blocking.ts` | one World per canvas; staging dispatch; captions; the ten light names (placeholder aliases); the set contract, registry, the master-frame numbers and checks; placeholder blocking | main |
| `build.ts`, `paint.ts`, `shade.ts`, `ink.ts`, `lensblur.ts`, `lights.ts`, `env.ts`, `grade.ts`, `lamps.ts`, `water.ts`, `coins.ts`, `coinart.ts` | builders, painted textures, shading, post passes, the light / env / grade registries, lamps, MirrorWater, the coin system | main (read-only) |
| `sets/{hall,hallkit,pal_kit,arch,organic,nature,fortkit,setsa_kit,backdrop,heroprops,mist}.ts` | reusable kits (the Tughlaq hall, red sandstone, jali, arches, trees, hero-prop GLB slots, ground mist) | main (read-only: import, never edit; copy into your own kit file to change) |
| `toon.ts`, `toonbase.ts`, `cast.ts`, `cardshade.ts`, `scenes/anim.ts`, `scenes/kit.ts` | bodies, FACES, card machinery, the acting layer | **FROZEN.** Byte-identical to the rockets film (one path line differs in `anim.ts`). Nobody edits them. |
| `dress.ts`, `people.ts`, `rcast.ts`, `props.ts`, `animals.ts`, `sheet.ts`, `BirbalCast.tsx` | costumes, the cast roster, extras, hand props, animals, the review sheet | **CAST** |
| `fx2.ts`, `fxin.ts` (+ new `fx_*.ts`) | fire, smoke, sparks, breath, glows, tiles, the picture bubble | **FX** |
| `camkit.ts`, `transit.ts`, `scenes/shotkit.ts`, `motionblur.ts` | the calm camera and its limits, dissolves, the audit | **CAMERA-TRANSITIONS** |
| `sets/courtyard.ts` (+ new `sets/courtyard_*.ts`) | the courtyard and its lights `cy_*` | **SETS-COURTYARD** |
| `sets/lake.ts` (+ new `sets/lake_*.ts`) | the lake and its lights `lake_*` | **SETS-LAKE** |
| `sets/court.ts` (+ new `sets/court_*.ts`) | the court and its lights `court_*` | **SETS-COURT** |
| `scenes/lake.ts`, `scenes/explain.ts` | shots 2-6, 16-17 | **SCENE-LAKE** |
| `scenes/court.ts` | shots 7-10 | **SCENE-COURT** |
| `scenes/hook.ts`, `scenes/argue.ts`, `scenes/payoff.ts` | shots 1, 11-15, 18a-19b | **SCENE-COURTYARD** |

Audio lives outside the engine: `shorts/birbal/audio/` (SOUND, later).

## 5. Extension points (exact names; all exist and compile today)
### Time (`timing.ts`; never hard-code frames)
- `at(line, i)` onset in seconds of word i (0-based; negative from the end) of script line 1..19; `atE(line, i)` its end.
- `atIn(line, "word", occ = 1)`; `atw("word", occ = 1)`; `gapBefore(line, "word")` = the FRAME in the middle of the pause before a word.
- `lineStart(n)`, `lineEnd(n)`, `fr(s)`, `wordAt(t)`, `lineAt(t)`, `CW`, `WORDS`, `TOTAL`, `FPS`, `TAIL`, `hh(i, s)`, `glide`, `smooth`, `clamp01`.
- Lookups never throw: one warning and a fallback.
- `shots.ts`: `SHOTS`, `BEATS`, `XFADE`, `XKIND`, `JOIN`, `CUTS`, `MATCHES`, `MATCH_PAIRS`, `FIRE_KEEP`, `REVEALS`, `CUT_COURT`, `CUT_COURTYARD`, `CUT_LAUGH`, `gapFrame(n)`, `shotById(id)`, `shotByLabel("4b")`, `shotIndex(id)`, `runOf(id)`, `isJoin(id)`, `inKind(id)`.

### Sets: the CONTRACT (`sets/types.ts`)
`SetModule = { name, build(ctx) => SetInstance, VIEWS, MARKS (feet), POINTS (props, FX spots), KENNEY, LIGHT?, SKY?, FAR?, INK?, T? }`; `SetInstance = { root, update(fr), glows?(fr), dim?(fr) }`.
Scenes read `V(set, view)` (throws on a missing name), `M(set, mark)`, `PT(set, point)`.
**A real set provides every name below. Positions may move; names may not; the rhyme may not.**

| set | VIEWS | MARKS | POINTS |
|---|---|---|---|
| `courtyard` | `tall` `tall_close` `tall_arrive` `talk` `laugh_cu` `pay` | `birbal` `emperor` `emperorEnter` `poorMan` `payEmperor` `payMan` `casketBearer` `owner` `contractor` | `fire` `potHang` `tripodApex` `woodpile` `cat` `lampWindow` `charpai` `casket` `board` |
| `lake` | `bank` `bank_push` `night` `night_lamp` `night_tiles_close` `night_tiles` | `emperor` `courtier1..3` `crowd1..6` `birbalWatch` `bearer1` `bearer2` `poorBank` `poorWade` `poorWater` `guard1` `guard2` `guard3` | `bonfire` `moon` `lampWindow` `tile1` `tile4` `tile100` `threadEnd` `casket` `canopy` |
| `court` | `court` `court_push` | `emperor` `courtier1..6` `messenger` `guard1..4` | `cushion` `shaft` `brazier1` `brazier2` `candles` |

- **`fire` and `bonfire` are the CENTRE of the flames** (the hearth is under them at y = 0). `potHang` and `moon` are centres. `cat` is the top of the woodpile.
- **Axes:** metres, +y up, ground y = 0. Courtyard: the hearth is the origin, the lens looks along -z, +x is screen right. Lake: the bonfire is the origin, the night lens looks along -z across the water at THE palace ridge (the only one); the bank lens looks back along +z at the near bank (trees, tents, standards, sky: no palace). Court: the emperor sits at [0, 0.72, -9.75], the lens looks along -z.
- **The master frames are composed to numbers** (`sets/masters.ts RHYME`, % of the frame, y from the top):

| | ground line | fire / bonfire | pot / moon centre | pot / moon width | lamp dot |
|---|---|---|---|---|---|
| `courtyard.tall`, `lake.night` | 64 (tall) | 50, 60 | 50, 12 | 30 % of the frame width | 82, 35 |
| `lake.night_tiles_close`, `lake.night_tiles` | | 50, 60 | no moon | | near the top (79, 4) |

- **The tile view** (`lake.ts`): `night_tiles` is `night_tiles_close` pulled straight back from the bonfire by `TILE_REVEAL` (1.55x), so the fire holds its spot through the reveal. One tile is `TILE` = 0.9 m wide and 1.0 m deep; the patches lie along `TILE_DIR` at 1.2 m (1 tile), 3.1 m (2 x 2) and 12 m (10 x 10) from the bonfire. Measured today: the nearest tile is 22.6 % of the frame wide when the view opens; a carpet tile is 81 x 23.5 px at 1080 wide when the reveal ends (far row 67 px wide); the carpet fills 99 % of the width; the three patches are clearly apart.

- **Scale cheats** (plan §3): the pot is 0.85 m across; its top hangs at 3.04 m, about 2x a standing figure (the pot's centre at 2.62 m is what puts it at 12 %); the lake's "pace" is a cartoon pace of 1.2 m and "two paces" is 3.1 m, so the patches do not touch (`lake.ts PACE`).
- **Helpers for set owners** (`sets/masters.ts`, pure): `screenOf(view, p)`, `atScreen(view, [x %, y %], depth)`, `widthAt(view, depth)`, `levelView(w, cx, cy, fov)`, `aimedView(pos, yaw, pitch, fov)`, `pulledBack(view, pin, k)`. `sets/standin.ts`: `toward`, `faceView`, `mid`.
- **The check:** `node scripts/birbal-meta.mjs rhyme` (§8): the rhyme, the fire match, the fire's hold into the tile view, the caption clearance and the tile sizes. It must pass before you hand a set in.

### Lights (`looks.ts`)
Ten names: `cy_morning` `cy_blue` `cy_today` `lake_dusk` `lake_night` `lake_first` `lake_sunrise` `court_morning` `court_noon` `court_sunset`.
Today each is an alias of a preset from an earlier film. The set owner replaces its own: write `sets/<set>_looks.ts`, import `film` / `alias` from `../looks`, register the same names again, and import that file from your set file (the later registration wins).
A light is registered with all three registries at once by `film(name, LightPreset, WorldLook, envBase, EnvLook, GradeParams)` or `alias(name, base, light?, look?, env?, grade?)`.
The sun is camera-relative and frozen per joined run of shots. A time of day changes only through a time dissolve.

### Cast (`rcast.ts`, CAST)
- `R.birbal`, `R.akbar`, `R.poorMan`, `R.messenger`, `R.contractor`, `R.owner`: each `Char = { id, i, o: Outfit, okey, s? }`.
- `courtier(i)` (0-5; 0-2 are the rivals), `lakeGuard(i)` (0-2), `crowd(i, "guard" | "bearer" | "town")`, `CAST_LIST`, `KIT` (palette).
- Keep the ids. Replace the placeholder outfits.
- Props: `reg(name, draw)` in `props.ts`; today `palmFan`, `stick`, `pot`, `potHead`, `basket`, `sack`, `scroll`, `coin`, `phone`, `shield`, `sword` exist (the rockets props are still registered too). Animals: `registerAnimal(name, { card, draw })` in `animals.ts` (the cat is not registered yet).
- `Outfit.tilak: "dot"` already draws Birbal's one red dot.

### Acting (frozen; use, do not edit)
`scenes/anim.ts`: `Act` (expr, pose, k, side, hold, hold2, turn, tilt, nod, look, lookY, lookAt, brow, talk, lean, bend, hop, squash, shrug, mode, phase, sideView, sideMode, sideArm, reach, freeze, laugh), `ActKey`, `Beat`, `track(t, keys, base?, beats?)`, `idle`, `addAct`, `visemeAt`.
`scenes/kit.ts`: `act(out, cam, t, Put)`, `M`, `PT`, `handWorld`, `tipWorld`, `cardEyeWorld`, `cardPoint`, `special`, `flameAt`, `along`, `ramp`, `release`, `catchAt`.
Front modes: stand, sit, squat, heels, cross, march, stroll, ride. Profile modes: stand, walk, kneel, stoop.

### Effects (FX)
`fxin.ts`: `fire(out, p, h, t)`, `sparkle`, `dustPuff`, `godRays`, `lightColumn`. `fxin.ts` also has `aura`, `beam`, `glitter`. `fx2.ts`: `registerFx` / `play`, `smoke`, `sparks`, `embers`, `steam`, `puffs` (breath), `haze`, `glare`, `glint`, `goldTrail`, `shafts`, `sweat`, `moth`. `coins.ts` (one per canvas, idle): `hero`, `rain`, `pour`, `heap`, `burst`. `lamps.ts`: `Diyas`, `lampGrid`. `sets/mist.ts`: `Mist`.

### Camera (CAMERA-TRANSITIONS)
- `scenes/shotkit.ts`: `hold(view, f0, rate?, slide?)`, `push(a, b, f0, dur)`, `reveal(a, b, f0, dur, ease?, path?)`, `V`, `F`, `HOLD` (0.002), `SLOW` (0.001), `LEAD_S`.
- `camkit.ts`: `CALM_LIMITS`, `CALM`, `Cam`, `Key`, `Dof`, `rack`, `mixCam`, `mixLog`, `camFlow`, `project`, `screenMotion`.
- `transit.ts`: `matchInto(id, { kind: "time" | "rhyme", release? })`, `layersAt`, `calmStudy`, `matchStudy`, `auditCuts`, `foreground`. Which points a match keeps: `shots.ts MATCH_PAIRS` (16: all three, 18.1: the fire).
- Every other move the older films had (whip, snap zoom, orbit, crane, follow, dutch, kick, arc and turn paths) throws when called.

### Composer inputProps
- `BirbalShort`: `{ "preview": true }` (the HUD and the 62 % line), `{ "post": { "ink": false, "lens": false, "bloom": false, "grade": false, "captions": false, "voice": false, "dpr": 1 } }`.
- `BirbalPreview`: `{ "set", "light"?, "view": name | {pos, look, fov}, "t", "marks": true | [names] }`.
- `BirbalCast`: `{ "page", "cols", "rows", "only": [substrings] }`.

## 6. The calm camera (enforced)
The user found an earlier film's camera "a bit too much". The approved rockets film is the yardstick.
Units: px per frame at 1080 wide, on the plane at 1.8 x the look distance (what `scripts/study_motion.py` reads on a render).

| | rockets (approved) | this film today | HARD LIMIT |
|---|---|---|---|
| camera speed, 90th percentile | 5.6 | 0.9 | 6 |
| fastest frame | 11.6 | 3.5 | 12 |
| zoom rate | 0.1-0.5 %/f | 0.04-0.2 %/f | 1 %/f |
| zoom rate in the reveal shots (1, 11, 17b) | 3.3 | 1.4, 1.3, 0.6 | 3.3 %/f |
| roll | swell only | none | none |
| hard cuts | 4 | 3 | 4 |
| matches | 1 | 2 | 2 |
| MATCH 1 (fire, pot / moon, lamp); MATCH 2 (fire); the bonfire into the tile view | | 0.6 %; 0.1 %; 1.4 % | 2 % of the frame |

- **Three moves exist:** `hold` (a creeping push of about 0.2 %/f; long holds 0.04-0.1), `push` (up to 1.3x, throws beyond) and `reveal` (a pull-back of up to 2.5x, throws beyond).
- **The gate. Run it after every change to a camera key, a VIEW or a shot boundary:**
  `node scripts/birbal_camstudy.mjs --dir src/videos/birbal_<role>`
  It prints the per-shot table and exits non-zero on any breach, naming the shot and the frame. The cut and match counters throw at module load, in the browser too.
- **Matches:** both cameras sit on their master at the dissolve's centre. Anchor both holds on the incoming shot's first frame: `hold(V("courtyard", "tall"), S16.a)` and `hold(V("lake", "night"), S16.a)`; for MATCH 2, `hold(V("lake", "night_tiles"), S18A.a)` and `hold(V("courtyard", "tall"), S18A.a)`.
- **Time dissolves and joins:** give both shots the SAME camera function, as the placeholder scenes do.

## 7. Engine rules
- **Determinism:** everything is a pure function of the frame (Remotion renders out of order, in parallel tabs). No `Math.random()`, no clocks, no state between frames. Use `hh` and seeded builders.
- **Time:** anchor to words. Reactions land 2 f before their word. A new words.json must re-time the film with no edit.
- **Shot ids:** never index `SHOTS` by id. Use `shotByLabel("18b")`.
- **Cuts:** no `cut: true` key inside a shot, and no camera jump: both count against the budget of 4.
- **Imports:** sets may import `timing.ts` and `sets/masters.ts`, never `story.ts`, `shots.ts` or `scenes/*` (module cycle). `timing.ts`, `align.ts`, `script.ts`, `shots.ts`, `sets/masters.ts` import nothing heavy (node reads them).
- **Names:** never name a module `birbal.ts` (Windows is case-insensitive: it collides with `Birbal.tsx`).
- **Materials:** world materials go through `lam()` / `twoTone()`. Self-lit things (flames, the lamp dot, the moon) are unlit HDR colours on the `NOINK` layer; above 1 they bloom. Cards are always NOINK. Custom shaders must not reuse the uniform names LOOK injects (`uSH`, ...).
- **Two canvases share module-level uniforms.** Write per-frame values in `update()`; for anything that differs between two canvases in a dissolve, write it again in the mesh's `onBeforeRender`.
- **Performance:** a set builds in a few seconds and renders a 1080x1920 frame in 2-4 s. Merge static geometry with `Batch`. Textures at most 2048 px. Pixel-sized post parameters scale with output height / 1920.
- **3D assets:** hero GLBs in `public/birbal/models/` (`"../models/<name>"` in your set's KENNEY). Kenney CC0 packs: copy from `assets/kenney/` to `public/birbal/kenney/<pack>/<model>.glb`. More models are in `public/rockets/models/` (copy what you use). A CC BY asset needs a credit line: tell main.
- **Readability traps** (skill list): props nearer than 2 m to a lens, rails through torsos, hanging props within 0.5 m of a face, a "second face" on torsos, bamboo across a face.

## 7b. Known placeholders (what the foundation left for you)
- **All three sets are stand-ins.** Courtyard: flat paving, plain walls, three bamboos, a dark sphere, boxes for the charpai and woodpile; "today" is brick and cement boxes, two bamboo uprights, a green slab and a WORK IN PROGRESS board. Lake: flat sand, MirrorWater, ridge boxes across the water, a moon disc, a painted thread, flat tile patches that glow on their words, mist bands; behind the near bank, sphere trees, cone tents and three plain pennants. Court: the Tughlaq hall MIRRORED in x (its mint corner sits off frame), a teal cushion, two braziers, candle stands, one hard-edged shaft.
- **All ten lights are aliases** of older presets.
- **Every outfit is a placeholder** (`rcast.ts`): Hyder's jama and turban recoloured for Akbar; bearded Tughlaq amirs as courtiers; conical-helmet guards; bare-chested villagers as the poor man, townsfolk and bearers (wrong for winter); a yellow round hat for the contractor's helmet; a skirt and head cloth for the owner's sari.
- **Birbal squats FRONT-ON.** The plan wants him in profile; the profile card has no squat, and its "kneel" is a deep bow that would read as worship of the fire. Never use it there.
- **The cat, the casket and the picture bubble are placeholder cards** (`scenes/shotkit.ts drawCat / drawCasket / drawPotBubble`).
- **Staging is blocking only** (`scenes/blocking.ts`): marks, idle, one or two expressions per shot. No plume, breath, smoke thread, spark, moon glow, light cone, coin glow, stirring mime or salute yet.
- **The messenger "kneels" on his heels** (toon mode `heels`): the one-knee kneel is a new pose for CAST. His picture bubble is a card.
- **The tile view is close to its targets, not on them.** With same-size tiles on real ground, "the nearest tile 25 % wide" and "every carpet tile 80 x 24 px" cannot both be met in full: today 22.6 % and 81 x 23.5 px (far row 67 px wide). The distances are a cartoon (1.2, 3.1 and 12 m). The guard on the first tile hides part of it.
- **In TALK the fire sits in the caption band** (69.7 %): accepted (decision 3). Faces and the cat are clear.
- **The bonfire's logs touch the caption band** in NIGHT (flames at 60 %, logs at about 66 %).
- **`motionblur.ts`** is kept and idle (no camera asks for blur). **`coins.ts`** is wired per canvas and idle.
- **Shot 18a is 37 frames** ("Akbar looks at the pot."), 31 of them clear of MATCH 2. Shot 18b is 53 frames.

## 8. Your sandbox (never edit `src/videos/birbal/` itself)
Use `./.venv/Scripts/python.exe` (plain `python` is a Store stub).
- **Create:** `./.venv/Scripts/python.exe scripts/birbal_sandbox.py create <role>` makes `src/videos/birbal_<role>/` and the entry `src/sandboxes/birbal_<role>/index.tsx`.
- **Stills** (bundle in about 5 s, then 4-7 s per still; they queue for the GPU by themselves):
  - set: `node scripts/birbal-still.mjs src/sandboxes/birbal_<role>/index.tsx BirbalPreview out/birbal/<role>/p_ '[{"name":"tall","props":{"set":"courtyard","view":"tall","light":"cy_blue","t":45,"marks":true}}]' 0.5`
  - film frame with the HUD: `... BirbalShort out/birbal/<role>/f_ '[{"name":"f1318","frame":1318,"props":{"preview":true}}]' 0.5`
  - by plan shot: `BIRBAL_DIR=src/videos/birbal_<role> node scripts/birbal-still.mjs ... BirbalShort out/birbal/<role>/f_ '[{"name":"s12","shot":"12","at":0.5,"props":{"preview":true}}]' 0.5`
  - cast sheet (PNG, scale 1): `... BirbalCast out/birbal/<role>/c_ '[{"name":"p0","props":{"page":0,"cols":7,"rows":3,"only":["C "]}}]'`
- **Clip** (chunked, a fresh browser per chunk, blank frames rejected, voice muxed, GPU queue per chunk):
  `./.venv/Scripts/python.exe scripts/birbal_render.py out/birbal/<role>/clip test --scale 0.5 --preview --entry src/sandboxes/birbal_<role>/index.tsx --range 1485-1700`
  then `./.venv/Scripts/python.exe scripts/study_motion.py out/birbal/<role>/clip/test.mp4 out/birbal/<role>/study`. A 2K render keeps the default `--maxf 180`.
- **ONE GPU queue:** `birbal-still.mjs` and `birbal_render.py` take `remotion-tmp/birbal-gpu.lock` before they render (stale after 120 s). Never render this film with `scripts/still.mjs` or bare `npx remotion`: they skip the queue.
- **Typecheck:** `npx tsc --noEmit -p . 2>&1 | grep -i "videos/birbal_<role>/\|sandboxes/birbal_<role>"` must print nothing.
- **Camera gate:** `node scripts/birbal_camstudy.mjs --dir src/videos/birbal_<role>` must end with `CAMERA STUDY: PASS`.
- **Masters:** `node scripts/birbal-meta.mjs rhyme --dir src/videos/birbal_<role>` must end with `ALL MASTER CHECKS PASS`.
- **Shots:** `node scripts/birbal-meta.mjs shots --dir src/videos/birbal_<role>` (the table; `--json` for data).
- **Words:** `./.venv/Scripts/python.exe scripts/birbal_words.py` (the alignment report; exit 1 below 244 / 244).
  Lip sync after a transcript change: `node scripts/birbal-meta.mjs transcript > shorts/birbal/voice/work/words_repaired.json`, then `./.venv/Scripts/python.exe scripts/voice_visemes.py public/birbal/voice.wav shorts/birbal/voice/work/words_repaired.json public/birbal/visemes.json`.
- **Compare with references:** `./.venv/Scripts/python.exe scripts/sbs_sheet.py out.jpg --ours a.jpg b.jpg --ref <ref frames>`.
- **Look at every still with the Read tool, every round.** Keep your sandbox building at all times.
- **Main merges** with `birbal_sandbox.py merge <role> <files>` (main's copies are backed up to `backup/`) and re-syncs you with `birbal_sandbox.py sync <role> --except <your files>`.
- **Disk:** delete nothing outside your own `out/birbal/<role>/`.

## 9. Final message (it is all main sees)
250 words or fewer:
- what is done and where (files);
- every new name: VIEW / MARK / POINT names, registered props, animals, effects and lights, exported functions, one line each;
- the best 3-6 still or clip paths to look at;
- the result of the camera gate and the master check;
- known issues;
- requests for files you do not own (file, exact change, why).
