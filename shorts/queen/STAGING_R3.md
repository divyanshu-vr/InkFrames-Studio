# STAGING round 3 (the QUALITY staging, on the real sets; 2026-11-23)
Everything in STAGING.md still holds (read it: the standard, CHECK ONCE, the gates, the report). What is new:
- The REAL sets are merged: `sets/yard.ts` + `yard_kit.ts` (the film yard), `sets/tea.ts` + `tea_kit.ts`, `sets/cinema.ts` +
  `hall_kit.ts` + `hall_beam.ts` (the hall), `sets/lane.ts` (when SETS-LANE lands). Their hand-off notes list moved
  marks and new names: `shorts/queen/handoff/sets-yard.md`, `sets-tea.md`, `sets-hall.md`, `sets-lane.md`.
- The new cast is merged (`shorts/queen/handoff/cast2.md`; qcast.ts header): back view, `turnable()`, `back()`,
  sit-down `sitDown(k)` and profile "sit", window women + `shutter` / curtain poses with `cutY`, profile cough /
  splutter, the stick pointing, the big hairy nextCook, bold turbans.
- The new look is merged (`shorts/queen/handoff/look.md`): silver.ts (`silverRectOf(rect, k, px)` for a border), the iris,
  the strip, shotkit `pan(a, b, f0, f1, {rate, ease})` and `orbit(pivot, from, to, f0, f1, {turn, rate, ease})`.
- shots.ts v1.4 (read its header): the user's animatic notes. 11 -> 13 is ONE continuous take, and 4 -> 6 is ONE
  continuous take with a 180-degree orbit. Hard cuts: 2.
- Re-key positions from the sets' MARKS / POINTS (never hardcode spots: the sets moved things). Keep MATCH 1, MATCH 2 and
  the iris spots passing in `queen-meta.mjs rhyme`, and the camera study passing.
- Fix the weak spots the round-2 stagers listed for your act (their hand-off notes in `shorts/queen/handoff/`), as far
  as they are staging. Anything that is a set or a cast problem goes into your report as a note.
- THIS ROUND IS THE FINAL ACTING: timing on the words, clean poses, eyes and blinks alive, no dead holds, props in the
  hands, contact with the floor and the bench. The user reviews the result as the review cut.
