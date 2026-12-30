# Round 3: the QUALITY build (2026-11-23; the user approved the animatic with notes: "proper background, proper 3D quality")
Read with BRIEF.md (contract, ownership, rules, CHECK ONCE, commands) and VISUAL_PLAN.md (v1.4: §2 look, §3 masters + period
rules, §4 cast, §13 the user's notes). Research: research/VISUAL_REFS.md (palettes, avoid list, draw notes) and refs/*/_sheet.jpg.
The bar: the premium Ink Frames look of the last films (bean-head cards with plum ink in soft-lit, DENSELY dressed 3D
sets, lens blur on close shots). Soft light everywhere (no hard beams, no hot spots). Every edge of every frame dressed.
NO Birbal red sandstone may show anywhere: this is Bombay 1912 (the sameness rule, LIBRARY.md §12).

## Who builds what (one sandbox each; parallel)
| role | owns | delivers |
|---|---|---|
| SETS-YARD | `sets/yard.ts` (+ new `sets/yard_*.ts`), its lights in `sets/queen_looks.ts` (yard_* entries only) | Phalke's bungalow yard at Dadar with the open-air film set; the camera hero prop |
| SETS-LANE | `sets/lane.ts` (+ `sets/lane_*.ts`), lane_* lights | THE signature set: a 1912 Bombay lane, both directions |
| SETS-TEA | `sets/tea.ts` (+ `sets/tea_*.ts`), tea_* lights | the small restaurant |
| SETS-HALL | `sets/cinema.ts`, `sets/hall.ts` wrapper if any (+ `sets/hall_*.ts`), hall_* lights | the 1913 cinema hall + its stage + the today re-dress |
| CAST-2 | CAST's files (BRIEF §5) | the new views and poses the notes need (below) |
| LOOK | `silver.ts`, `transit.ts`, `sets/strip.ts`, `scenes/shotkit.ts`, `camkit.ts`, `grade.ts`, post, `scripts/queen_camstudy.mjs` | the silver film look, the iris, the film strip, the `pan` camera move |
`sets/queen_looks.ts` is shared: each set role edits ONLY its own light entries (merge is by hand at main).

## Contract additions (v1.4; names are binding, positions are yours)
- yard: VIEW `yard_bench` (the bench two-shot). The BENCH stands RIGHT BESIDE the queen's throne (within about 1.2 m), so a
  slow drift from `yard_bench` to `yard_close` (the hook's framing) stays inside the calm speed limits (p90 6 px/f, max
  12). MARKS `bench1` (Phalke), `bench2` (father), `fatherIn`, `fatherTalk` (face to face with Phalke's standing mark).
  POINTS `cups` (the cup tower on the bench), `rect` unchanged (MATCH 2).
- lane: VIEW `lane` (up the lane, as now), `lane_rev` (the REVERSE angle: behind Phalke at `walkRev`, looking at the
  dancers' doorway), `lane_wife` (the pan target: Phalke + wife two-shot in that direction). MARKS `walk0`, `walk1`,
  `walkRev` (Phalke, back to the lens), `dancer1`..`dancer3` (at the doorway, ground floor), `wife` (beside `walkRev`,
  out of `lane_rev`'s frame, inside `lane_wife`'s), `win0`..`win5` (a woman's feet-equivalent in each window), `cat`.
  The set ANIMATES its own shutters: export `SHUTTER_T: number[]` (story seconds when window i's shutters close,
  from shots.ts BEATS, as Phalke passes) and close them in update(); the lane scene keys each woman's pull to the same
  table. POINTS `door` (the dancers' door, which shuts on "married"), `restaurant`.
- tea, hall, strip: the BRIEF §3 names stay.

## Set standards (all four set roles)
- Build ONLY what the scene's views see, but dress every edge they see: no bare walls, no empty floor, no flat sky.
- Period: VISUAL_PLAN §3 "Period rules" and VISUAL_REFS "Avoid list" (no Gateway of India, no cars, no Gandhi caps, no
  glass tumblers, no electric lights, no writing: picture boards only).
- Kits first (LIBRARY.md §2): arch.ts walls / openings / shutters / balusters / roof planes, pal_kit jharokha, nature
  palms and trees, backdrop panorama bands, setsa_kit cloth, paint.ts textures, organic. Kenney CC0 models if useful.
- Palettes: VISUAL_REFS "Palettes"; VISUAL_PLAN §2. Soft light; faces must stay in the cream range.
- Keep every existing VIEW / MARK / POINT name (the staging already uses them); move positions only if you report it.
- MATCH 1 (cook) and MATCH 2 (screen) and the IRIS spots are checked by `queen-meta.mjs rhyme`: keep them passing.

## CAST-2 deliverables
- A BACK-VIEW card for Phalke (and the wife if cheap): head and pagdi from behind, waistcoat back, arms able to hold the
  tiara cushion in front (hidden) and behind his back (visible). `back(out, cam, t, Q.phalke, p, {...})` in scenes/kit.
- A SIT-DOWN transition (stand -> bench sit over about 0.6 s, both front and profile) for Phalke and the father.
- `shutter` pose: a woman in a window pulling two shutters shut (front view, half figure: she is seen from the waist up
  in the window). Window-woman looks: Q.windowWoman(i), 6 seeded looks (nine-yard saris, hair knots), one mother + girl.
- Profile `cough` (fist to mouth) for the hall; the father's stick POINTING forward (len / forward mode).
- nextCook visibly BIGGER and HAIRIER (forearm hair strokes, a wider build); turbans that read as turbans on small cards.

## LOOK deliverables
- Silver: orthochromatic black-and-white (VISUAL_REFS "Look of 1913 film": skies burnt white, reds dark, faces mid-grey),
  soft dark vignette, rounded corners, white specks and one hairline scratch, 6-10 % flicker, a thin black film border
  where it helps; inside the finger-frame and on the cinema screen and the strip.
- Iris: a clean soft edge, a faint dark ring like a real iris shutter.
- Strip: real-looking 35 mm film (four perforations per frame, rounded 4:3 frames, a faint amber base), on black.
- `pan` camera move in shotkit (smootherstep drift between two views, speed-limited; also through a time dissolve) and
  camstudy support for shots whose `move` is "pan" (same limits). Re-key nothing else.
- One check: a still of each silver use + the strip + an iris middle frame, on one sheet.

## Gates and the ONE check (BRIEF §6, §7)
Typecheck clean in your sandbox; `queen-meta.mjs rhyme` passes (set roles); LOOK also `queen_camstudy.mjs` PASS.
Set roles render ONE look sheet: each of your views under each of your lights at 0.5, with `"marks": true` once and
once without, on one image; look at it ONE time; fix only breakage; report weak spots. Report: 150 words or fewer.
