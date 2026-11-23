# Independent review of visual plan v1 (review agent, 2026-11-13)
**Verdict:** strong ideas, but the v1 shot table could not be built under its own camera limits. All of this is applied in VISUAL_PLAN.md v2.

Units: px at 1080 wide, as `scripts/rockets_camstudy.mjs` measures. A capped, eased move travels about 160 px/s; a frame-height tilt would take 12 s.

## 1. Time budget (frames available → needed, the reviewer's estimates)
- 3: 186 → ~270. Cut the drum hit and sun arc; move the finger dip to "ice-cold".
- 4: 144 → ~200. Midnight gets 24 clean frames, so the bonfire plant is lost. Cut the shawl handover and sleeping guards.
- 6: 108 → ~190. Cut the moustache stroke and carry-off; Birbal watches from the frame edge.
- 8-10: 231 → ~305. Cut every walk-in (dissolve in already posed), the shrug and both courtier mimes.
- 16: 150 → ~255. Cut the triple look and the tilt.
- 18: 162 → ~280. Cut the crane, claps and sneeze.
- 19 fits only without the calendar and nest. 12-14 fit if nothing reframes.

## 2. Camera: every travelling move in v1 broke the cap
- Cranes (1, 11, 18): 3 m of bamboo at dialogue scale is 2,700 px, so 38 px/f over 70 f.
- 13 QUICK arc: 400 px in 14 f, so 29 px/f. A legal QUICK covers about 100 px.
- 15 fan follow: about 25°, or 1,200 px, in 60 f.
- 7 push to the cushion (3.75×): 132 f at the zoom cap, 87 available.
- 17 pull-back (2.75×): 1.9 %/f in 54 f; as a track, 2,700 px.
- Also over: the T1 sky pan, 16's moon tilt, T12 (the bonfire is behind the lens).
- Restage as held tall frames, pushes, and pull-back reveals.

## 3. Continuity
- Caption maths: fire at 60 % and pot at 8 % means a 5.9 m frame at true scale: pot 14 % of width, Birbal's head 10 %, cat 9 %, against the plan's own 30 % rule. (v2: cartoon scale, a shorter pole and a 0.85 m pot.)
- Ground-level things (fire, cat, chest) fall under the captions beside any standing face.
- Five angle changes had no transition and no legal move: 2→3, 4→5, inside 5, 11→12, 14→15.
- Shot 5 ("black water") sat between first light and sunrise. Give 5 and 16 one framing and night look, moon included; then 16 needs no caption. Plant the lamp over the wall from shot 11.
- 18: nobody brought the man or the chest to the courtyard. 19: the "double" will not be recognised by face (identity is costume); keep his fan, squat and screen position.

## 4. Card traps
- Only front and profile card views exist (`src/videos/rockets/toonbase.ts`); back views are new art. Stage side-on: a profile head tilted back reads as "looking up".
- Neck-deep over mirror water doubles the head: hide the waterline with mist and ripples.
- A real reflection points at the lens, not at the man: paint the gold thread.

## 5. Minimum sizes (1080 wide)
Lamp: 12 px core, 45 px halo. Spark: 24 px. Nearest tile: 25 % of width. Carpet tiles: 80×24 px, brightness 1, 0.45, 0.15 (not literal). Cat: 15 % when it acts. Plume: 35 % of head height. The mole, a nest, a calendar and pupil sparks will not read.

## 6. Gags
- Strongest: the stirring mime, the dented cushion, the lid on "No gold", the warm guards becoming the bonfire demonstration.
- Cut: drum hit and sun arc; bowl-on-turban and spit mime; pupil sparks; calendar, nest and mixer; torch-bearers.
- Better: courtiers mock with the stirring mime in unison; the spark dies in his cupped palm, not on his nose; the pot lands, the cat sniffs it and walks off.

## 7. Transitions
About 11 dissolves in v1, four within 8 s at the lake. Riskiest: the robe wipe (a card blown up at the lens, needing a back view), then the moon-to-pot match as a tilt.

## 8. Sensitivity
Akbar took six slapstick beats, Birbal none, and only Birbal carried a religious mark. Drop the tilak, trim Akbar to three, mix the courtiers' dress. The poor man was the butt three times (egret, nose, sneeze), against the plan's own rule.

## 9. Build cost, dearest first
- Sets: courtyard plus "today" (really a fourth set), lake, court; 11 light looks.
- Cast: the cat (never audited), Akbar's animated plume, the modern pair.
- FX: tiles, water clipping, spark.
- Rework risks: pole and pot scale, lake axes, water clipping, the matches, the today re-dress.
- Stills first: the tall frame, the lake setups, the courtyard two-shot, the court master, the tile frame.

## 10. Camera calibration (main, same day)
`node scripts/rockets_camstudy.mjs` on the approved rockets film: median 1.3 px/f, p90 5.6, fastest shot peak 11.6 (the hook's pull-back and rise), zoom 0.1-0.5 %/f with 3.3 %/f at the 90th percentile of the hook. These are the limits in VISUAL_PLAN.md v2 section 5.
