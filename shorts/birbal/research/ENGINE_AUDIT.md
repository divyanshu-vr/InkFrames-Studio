# Engine reuse audit for "Birbal's khichdi" (read-only audit agent, 2026-11-13)
All paths are under `src/videos/rockets/` unless stated. Nothing was modified.

## 1. Sets
- **Set contract** (`sets/types.ts`): `SetModule = {name, build(ctx)→SetInstance{root, update, glows?, dim?}, VIEWS, MARKS, POINTS?, KENNEY, LIGHT?, SKY?:"own", FAR?, INK?, T?}`.
  - `SetName` is a closed union at line 22. To register a set, add it to that union and to `SET_MODULES` in `sets/index.ts`.
  - `sets/standin.ts standin()` wraps unused sets; `toward()` and `faceView()` are framing helpers; `sets/stub.ts stubSet()` is a placeholder.
- **Lights:** `lights.ts registerLight` (built-ins: day, midday, golden, night, dawn, afternoon, interior, sunset); `env.ts registerEnvLook`; `grade.ts registerGrade`; `looks.ts film()` / `alias()` register all three at once. Private variants follow `sets/world_looks.ts` (w_chart, w_kitchen, w_overcast, w_stadium).
- **Same-set time change:** rockets shots 5→6→7 are plain crossfades on one set (morning, night, dawn). Tughlaq used `matchInto(6,{kind:"time"})` (`tughlaq/scenes/fort.ts:334`): same set, same camera, the light dissolves. `transit.ts:258` supports it; no rockets shot uses it.
- **Set B, the court:** `sets/hall.ts` + `hallkit.ts` is the best start (dead code now, but it compiles).
  - Pillared hall, dais, parasol, lampstands, censer, brazier, chest (`chestOpen`), jali arcade.
  - MARKS `court1-6`, `guard1-4`, `whisk`; VIEWS `wide`, `reveal`, `sultan_mcu`, `shafts`.
  - Light shafts: `setsa_kit.ts Shafts` (line 228).
  - Re-skin the red lacquer with `fortkit sandstoneTex` and `pal_kit RED_SANDSTONE` / `ashlar` (line 69).
- **Set A, the courtyard:** nothing exists. Build from `pal_kit.ts` (jharokhas, chhatris, cusped arches, kangura, red sandstone), `arch.ts` jali and openings, `organic.ts`, and `plain_camp.ts cookFire()` (line 454: stones, logs, tripod, kettle) as the seed of the pot rig.
  - GLBs in `public/rockets/models`: `pot_clay_round`, `pot_degchi`, `pot_lidded`, `hearth_stones`, `ladder`, `rope_coil`, `water_tub`.
  - Skyline: `backdrop.ts panoramaBand` has only "village" and "hills"; `plain_back.ts TamilBand` (tinted per light) is the pattern for a new palace-city band.
  - The modern bamboo scaffolding is new work.
- **Set C, the lake:** `water.ts MirrorWater` (`chop: 0.3` gives a still pond), used in `seringa.ts:89` and `woolwich.ts`; `sea/mchfort.ts DawnMist` for mist.
  - Diwali's `diwali/sets/jalmandir.ts` (night mirror pond) is the closest look, but uses the older contract and needs porting.
  - `sea.ts` / `mchenry.ts` are ocean stages: wrong for this.

## 2. Cast (`rcast.ts` `R`, `crowd()`, `CAST_LIST`)
- **Akbar:** Hyder's look (white jama, `hyderTurban` with sarpech, patka) is the closest silhouette. Tughlaq's `sultanLook` is at `tughlaq/tcast.ts:46`.
- **Birbal / courtiers:** `people.ts amir(i)` + hats `amirTurban`, `bigTurban`, `turban`, `pagdi`, `safa` (`dress.ts:414-436`).
- **Guards:** `guard(i)`, hat `helmet`. **Washerman:** `villager(i)`, Tughlaq's `farmer`, hat `gamcha`. **Contractor:** needs a hard hat; the `phone` prop exists.
- **Props** (`props.ts reg`): coins, scroll/letter, `pot`, `potHead`, `stick`, `sword`, `palmFan`, `parasol`. No torch: use `flameAt` (`scenes/kit.ts:71`) at `tipWorld()`.
- **Acting:** `scenes/anim.ts` `Act` (expr, pose, k, hold, turn, tilt, nod, lookAt, talk, rate, freeze, laugh), `track()`, `idle`, `visemeAt`, Beats. Expressions `toonbase.ts:297`, poses `:316` (`grip` with a k cycle gives a tremble: good for shivering). `scenes/kit.ts act()` applies it.
- **New characters** plug in through `Outfit` + `tx` (dress.ts) and a hat branch in `headFront`. Faces stay frozen.
- **Animals:** horse (3D `HorseRig` + 2D card), elephant, bullock (`animals.ts`), zebu, egret, camel, kites (`backdrop.ts soaringBirds`); GLBs for donkey, cow, ox. **No crow or frog:** register with `registerAnimal(name,{card,draw})`.

## 3. FX
- **Fire / smoke / sparks:** `fxin.ts fire(out,p,h,t)` (line 129), `dustPuff`; `fx2.ts` `smoke`, `sparks`, `embers`, `steam`, `puffs` (breath), `haze`, `shafts`, `glare`, `pressureArrows`, `counterBadge`, `registerFx` / `play`; `fxin.ts godRays`, `lightColumn`.
- **Lamps:** `lamps.ts Diyas`, `lampGrid`; warm light via `SetInstance.glows()`.
- **Coins:** `coins.ts` `hero`, `rain`, `pour`, `heap`, `burst`; `coinart.ts` faces are ornament only. `chest.glb`, `strongbox.glb`.
- **Diagrams:** `sets/chart.ts` parchment plate with self-animating cues (`CHART_CUE`). Inverse-square ground tiles are new.
- **Captions:** `Captions.tsx` (70.5 %, font from "rockets/fonts").

## 4. Camera and transitions
- **Shots:** `shots.ts` `SHOTS` (via `S()`), `BEATS`, `XFADE`, `XKIND` ("cross" or "shape"). A boundary without `XFADE` is a hard cut.
- **Camera:** `story.ts camAt` runs the scenes' `CAMS` keys (`scenes/index.ts`) through `transit.matchCam`. Shape match: `matchInto(id,{kind:"fill",from,to,…})` (`scenes/explain.ts:55`).
- **Calm helpers:** `scenes/shotkit.ts` `push`, `hold`, `drift`, `move`, `pull`, `reveal`, `rise`, `trail`.
- **Timing:** `timing.ts` `at`, `atIn`, `atw`, `gapBefore` on `align.ts` + `script.ts` (`HEARD` aliases); `BEATS["n.word"]`.
- **Caps today are warnings only:** `camkit.ts:78 CALM.cap = 40` px/f at 1080 wide (about 27 at 720p); `transit.ts:318 CALM_ZOOM_CAP = 12` %/f; `countCuts` only warns; `scripts/rockets_camstudy.mjs` never exits non-zero.
- **Where a hard check can live:** a `CALM_LIMITS {med:1.2, p90:6, cap:10 (720p), zoom:1, shapeExempt}` in camkit; `countCuts` / `story.ts HARD_CUTS` throws in node; camstudy calls `process.exit(1)` on a breach.

## 5. Tooling
- `scripts/rockets_sandbox.py` (create / merge / sync, backups in `backup/`), `still.mjs`, `rockets_render.py`, `rockets-meta.mjs`, `rockets_camstudy.mjs`, `rockets_words.py`, `rockets_shots.py`, `study_motion.py`, `sbs_sheet.py`, `voice_*.py`.
- `shorts/rockets/tools/shots.py` + `storyboard.py`; `shorts/rockets/audio/` (picture_sync.mjs, timeline, sfx_gen, music, mix, qa_audio).
- **"rockets" hard-coded in a fork:** `staticFile("rockets/…")` in `Captions.tsx`, `Rockets.tsx:145`, `animals.ts:310`, `env.ts:230`, `world.ts:40`, `heroprops.ts:36`, `setsa_kit.ts:518`; the visemes import in `scenes/anim.ts:40`; the `SetName` and `Seq` unions; component names and `src/Root.tsx`; default `--dir` in every script; `MAIN` / `ENTRY` in `rockets_sandbox.py`; 73 references in the audio scripts; `picture_sync` reads `CHART_CUE`; `rocketfx.ts` is wired into `world.ts`. Copy `public/rockets` (48 MB) to `public/birbal`.

## 6. Leftovers
- 10 sandbox copies `src/videos/rockets_{camera,cast,fx,motion,plain,scenea,sceneb,scenec,world}` (2.2-3.1 MB each) + 11 entries in `src/sandboxes`; tsconfig includes all of `src`, so every typecheck covers them.
- `public/` is 135 MB and bundled whole: rockets 48, tughlaq 47, colachel 27, diwali 11, brand 1.5 (models 26 MB and hdri 7.5 MB duplicated between rockets and tughlaq).
- `out/` 3.0 GB (rockets 2.5), `remotion-tmp` 202 MB, `assets` 618 MB.

## 7. Recommendation
- **Reuse as-is:** engine, faces, Act, transit, coins, fire/smoke/fx2, Diyas, MirrorWater, DawnMist, people generators (`amir`, `guard`, `villager`), pot / hearth / donkey GLBs.
- **Re-skin:** `hall` → the court; `seringa`'s water and fort layout → the lake, plus a jalmandir-style night look; Hyder / amir → Akbar and Birbal.
- **New:** the courtyard set, the palace-skyline band, the scaffolding, crow and frog cards, hard-hat and torch props, the moon disc and pot shape-match, the inverse-square ground tiles, neck-deep water clipping for character cards.
- **Five biggest risks:**
  1. The sun is camera-relative and frozen per shot or cut segment (`world.ts:197 shotSun`, `story.ts camSeg`). Light shafts cannot sweep inside one shot: morning → noon → sunset must be 2-3 shots joined by `kind:"time"` dissolves, or new per-frame sun code.
  2. Calm limits are warnings, and the units disagree (caps are about 3x and 12x the user's limits, measured at 1080 wide while the brief says 720p).
  3. A body half in the water plane (reflected, water-clipped cards) is untested.
  4. The night lake look needs a port from Diwali's older engine.
  5. Sensitivity: no fake Persian script (`scrollOpen` draws pseudo-script), no Hindu-vs-Muslim framing.
- **In the engine but against the calm-camera rule:** camkit DRAMA helpers (`whip`, `snapZoom`, `orbit`, `dutch`) are still callable; `story.ts kickAt` shakes; the shape-match "fill" 40 f push; Tughlaq hall VIEWS built for orbits (`dais_orbit_b/c`, `fly_out`, `sky_exit`); `CALM.cap 40` allows 30-40 px/f moves.
