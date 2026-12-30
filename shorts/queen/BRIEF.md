# "The Queen Had a Moustache": build brief (gate 4, the VOICED ANIMATIC; 2026-11-23)
Read with VISUAL_PLAN.md (v1.2, the picture) and SCRIPT.md (v3.1, the words). Engine: `src/videos/queen/` (a fork of
Birbal, `scripts/short_fork.py`). Everything else of Birbal's engine (faces, acting, captions, calm camera, lens,
word timing) is REUSED as it is.

## 1. What gate 4 is
The whole film, 2231 frames (74.37 s), at half size, with the real voice and captions, the FINAL shot table
(`shots.ts`, owned by main) and camera, reused sets as they are, new sets as stand-ins, and characters as blocking cards
on their marks doing the plan's key beats. The user judges STORY LOGIC here ("does this read?"), not looks. Nothing is
polished before the user approves it. Rough is fine; unreadable is not: every beat named in `shots.ts` `beat` must be
visible at half size on a phone.

## 2. Locked inputs (never edit)
- `shorts/queen/voice/voice.wav` = `public/queen/voice.wav` (74.33 s), `src/videos/queen/words.json`, `public/queen/visemes.json`.
- `src/videos/queen/script.ts` (19 lines, 246 words, 246 / 246 aligned: `./.venv/Scripts/python.exe scripts/queen_words.py`).
- `src/videos/queen/shots.ts` (main): 22 shots, `BEATS` (word anchors), `COUGH_T`, `IRIS`, `MATCH_PAIRS`. Ask main for changes.
- THE COUGH: in line 14 the narrator coughs between "and" and "Sita." (`COUGH_T`, about 52.95-53.42 s). No caption.
  On screen the AUDIENCE coughs / splutters in shock; the actor on the cinema screen NEVER coughs.

## 3. Places (the CONTRACT: these names are what the scenes read; positions may move, names may not)
| set | build for the animatic | VIEWS | MARKS (feet) | POINTS |
|---|---|---|---|---|
| `yard` | Birbal's `courtyard` build as it is, plus stand-in set pieces: a painted palace flat on a bamboo frame, two prop thrones on a carpet (king left, queen right-centre), the wooden camera on its tripod (left foreground), a bench (left foreground), white muslin overhead, a sheet on a pole | `yard` (master), `yard_close` (the queen's throne, one face 30 % of the frame wide) | `queen` (seated on the queen's throne), `king` (seated), `phalke` (by the camera), `cameraman` (at the crank), `barber` (right of the queen's throne), `wife` (right edge, holding the sheet), `fatherIn` (off left), `father` (between the razor and his son), `bench1`, `bench2` (Phalke, father on the bench) | `camera` (lens), `crank`, `rect` (centre of the rectangle between the thrones the camera films: MATCH 2 lands it on the hall's `screen`), `bubble` (above the queen), `sheet`, `cups` (the bench's cup spot) |
| `lane` | STAND-IN (`sets/standin.ts` / `stub.ts`): two rows of 3-storey house blocks up a narrow lane, balconies, shutter pairs, washing lines, one balcony upper right, the restaurant front at the bend lower right | `lane` (tall, looking up the lane), `lane_balcony` (the push target) | `walk0` (far, up the lane) → `walk1` (near), `wife` (beside `walk1`), `dancer1`..`dancer3` (on the balcony), `cat` (a sill) | `shutters` (an ordered list is fine as `shutter0`..`shutter5`, left/right alternating), `balcony`, `restaurant` |
| `tea` | STAND-IN: a narrow shop front side-on: a marble table and bench left, a stove with a kettle right and deeper, the bright lane behind | `tea` (side-on master), `tea_frame` (the push to the finger-frame) | `phalke` (seated at the table), `cook` (at the stove) | `cup`, `table`, `stove`, `frame` (the finger-frame's centre in world space, between the lens and the cook) |
| `hall` | Birbal's `court` build as it is, dark; a white cloth screen on its raised platform; benches | `hall` (master), `hall_screen` (the push target) | `aud0`..`aud9` (heads along the bottom), `harmonium`, `tabla`, `heroine` (stage centre), `wing1`, `wing2`, today: `kidKing`, `kidQueen`, `kidGuard`, `parent0`..`parent5` | `screen` (centre; its size as `screenW`, `screenH` in the module), `stage`, `footlights` |
| `strip` | STAND-IN: black void | `strip` | none | `frameTop`, `frameBottom` (centres of the two film frames: 4-31 % and 34-61 % of the frame height) |

Lights (register in the set's `*_looks.ts`; for the animatic aliases of existing presets are fine): `yard_morning`
(≈ `cy_morning`), `yard_late` (≈ `cy_sunset`, soft), `lane_day`, `tea_late`, `hall_dark` (dark plum, never black; faces
lit by the screen), `hall_today` (flat tube light), `strip_black`.

## 4. New engine pieces (the foundation owns them; the scenes call them)
- **SILVER**: a post treatment inside up to 3 screen-space rectangles per frame: greyscale, a soft dark vignette, rounded
  corners, a 6-10 % flicker, specks. Scenes request it per frame through the Stage (e.g. `out.silver.push({rect, k})`,
  rect in frame fractions, k 0..1 for fades). Inside a silver rect, on-screen actors move in steps (quantise their t to
  16 fps). Used by: the finger-frame (8, 9, 20), the flicker between the thrones (2), the camera rectangle (13b → 14),
  the cinema screen (14, 15, 17), the two strip frames (16).
- **IRIS**: transit.ts kind "iris" (`XKIND`): the outgoing layer closes in a circle round `IRIS[id].close` to black,
  the incoming one opens from `IRIS[id].open`; 10 + 10 f; a soft 2 px edge. Not a hard cut for `auditCuts`.
- **Screen content**: what plays on the cinema screen is staged as character cards standing flat against the screen
  plane in front of a painted grey backdrop card, covered by a silver rect at the screen's projected box.

## 5. Ownership (one owner per file; ask main for anything else)
- main: `shots.ts`, `script.ts`, `words.json`, BRIEF.md, VISUAL_PLAN.md.
- FOUNDATION: `sets/*`, `lights.ts`, `looks.ts`, `transit.ts`, `camkit.ts`, `world.ts`, `Queen.tsx`, `grade.ts`, post
  files, `story.ts`, `stage.ts`, `scenes/index.ts`, `scenes/shotkit.ts`, `scenes/kit.ts`, the new scene modules'
  CAMS / DOF (one module per `Seq`: `scenes/hook.ts`, `yard.ts`, `lane.ts`, `tea.ts`, `hall.ts`, `strip.ts`) with
  PLACEHOLDER staging, the old Birbal scene modules (retire them), `scripts/queen-meta.mjs`, `scripts/queen_camstudy.mjs`.
- CAST: `qcast.ts` (new, the film's cast table), `people.ts`, `dress.ts`, `toon.ts`, `toonbase.ts`, `props.ts`,
  `QueenCast.tsx`, `sheet.ts`, `faceref.ts` (faces must not move: regression sheet).
- STAGING (round 2, three agents): the `stage()` bodies of the scene modules of their act, plus new `scenes/<seq>_*.ts`.

## 6. Rules for every agent
- Camera: the Birbal calm grammar and its build-failing limits (camkit `CALM_LIMITS`): HOLD, PUSH ≤ 1.3x, REVEAL
  (shot 1 only) ≤ 2.5x; p90 speed ≤ 6 px/f; no roll, cranes, arcs, whips, snap zooms. Hard cuts: exactly the 2 in shots.ts.
- Characters front-on or in profile only (no back views). Faces and key action above 62 % of the frame height
  (captions at 70.5 %). Nothing sinks into a floor or is cut by a pole (the user's rule).
- No writing anywhere in the period scenes (picture boards only). No brands or logos today.
- Sensitivity (VISUAL_PLAN §8): Rama and Sita only as a film on the screen or strip frames, with dignity, never in one
  frame together; the dancers elegant and fully dressed; men playing women shown with affection.
- Usage: every command prints 30 lines or fewer (`| tail`, `| grep`, a log file). Read ranges of big files, never
  `toon.ts` or `dress.ts` end to end. Compact your context at 200k tokens. At about 120 steps write
  `shorts/queen/handoff/<role>.md` (25 lines or fewer: done, open, traps, commands) and hand back.
- CHECK ONCE (the user, 2026-11-23): look at ONE contact sheet per shot (at most 6 frames on one half-size image) to catch
  breakage, fix only real breakage (crash, black frame, missing set, a card cut or sunk), and REPORT anything else that
  looks below the mark as a note instead of redoing it. No render-look-fix loops. Never the
  same picture twice. You do not judge style: the user does.
- Final report: 150 words or fewer.

## 7. Your sandbox (never edit `src/videos/queen/` itself)
- Create: `./.venv/Scripts/python.exe scripts/queen_sandbox.py create <role>` (main has made yours already).
- Stills: `node scripts/queen-still.mjs src/sandboxes/queen_<role>/index.tsx QueenPreview out/queen/<role>/p_ '[{"name":"yard","props":{"set":"yard","view":"yard","light":"yard_morning","t":5,"marks":true}}]' 0.5`
  Film frame: `... QueenShort out/queen/<role>/f_ '[{"name":"f1500","frame":1500,"props":{"preview":true}}]' 0.5`
  By shot: `QUEEN_DIR=src/videos/queen_<role> node scripts/queen-still.mjs ... QueenShort out/queen/<role>/f_ '[{"name":"s15","shot":"15","at":0.5,"props":{"preview":true}}]' 0.5`
  Contact sheet: `./.venv/Scripts/python.exe shorts/queen/tools/blocking_sheet.py` (read its header).
- Clip: `./.venv/Scripts/python.exe scripts/queen_render.py out/queen/<role>/clip test --scale 0.5 --preview --entry src/sandboxes/queen_<role>/index.tsx --range 1387-1624`
- ONE GPU queue: queen-still.mjs and queen_render.py take the lock themselves. Never render with bare `npx remotion`.
- Typecheck: `npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_<role>/\|sandboxes/queen_<role>"` prints nothing.
- Camera gate: `node scripts/queen_camstudy.mjs --dir src/videos/queen_<role>` ends with `CAMERA STUDY: PASS`.
- Shots: `node scripts/queen-meta.mjs shots --dir src/videos/queen_<role>`.
- Main merges with `queen_sandbox.py merge <role> <files>` and re-syncs you with `queen_sandbox.py sync <role> --except <your files>`.
- Disk: delete nothing outside your own `out/queen/<role>/`.
