# STAGING round (gate 4, the voiced animatic): what every staging agent shares (2026-11-23)
Three agents stage the film's acts in parallel, each in its own sandbox:
- YARD: shots 1, 2, 3, 10, 11, 12a, 12b, 13a, 13b (`scenes/hook.ts`, `scenes/yard.ts`), sandbox `queen_yard`.
- TEA: shots 4, 5, 6, 7, 8, 9, 20 (`scenes/lane.ts`, `scenes/tea.ts`), sandbox `queen_tea`.
- HALL: shots 14, 15, 16, 17, 18, 19 (`scenes/hall.ts`, `scenes/strip.ts`), sandbox `queen_hall`.
Your sandbox is a fresh copy of main with the merged engine, sets, transitions, cameras and cast. Every gate passes in it.

## Read (in this order; ranges, not whole big files)
1. BRIEF.md §1, §2 (THE COUGH), §6 rules (CHECK ONCE), §7 commands. VISUAL_PLAN.md §1 gags, §7 rows of YOUR shots, §8.
2. `src/videos/queen/shots.ts`: your shots' `beat` strings (the spec, word by word), `BEATS` (the word anchors), `COUGH_T`, `IRIS`.
3. `src/videos/queen/qcast.ts` lines 1-24: how to call every role, look, pose and prop. Do not read further unless you must.
4. Your scene module(s) as FOUNDATION left them: FINAL `CAMS` / `DOF` (keep them) and a PLACEHOLDER `stage()` built on
   `scenes/qblock.ts` (front / profile / MK / silverRect). Replace the placeholder cards with the real cast (`Q` from qcast.ts).
5. For HOW acting is keyed (word-anchored `ActKey` tracks, beats, lip sync `talk: true`, holds, props in hands): read
   `scenes/home.ts` (a short Birbal example) and `scenes/anim.ts` lines 1-130 (Act, ActKey, Beat), `scenes/kit.ts`
   `act()` / `stepTo()` / `special()` / `release()`. Effects: `fx2.ts` (puffs, glint, sweat, music notes, speedLines),
   `fx_khichdi.ts` pictureBubble, `coins.ts`, `props.ts` QUEEN_CARDS via `special(propCard(name))`. SILVER: `cast.ts`
   Stage.silver, `silver.ts` (step16 for actors inside a silver rect), `qblock.ts silverRect`.

## The standard (an animatic, not the final film)
- Every word-anchored beat in your shots' `beat` strings happens ON its word (reactions lead their word by 0-3 f) and
  reads at half size on a phone. Clear poses, clear expressions, clear props. No polish of looks, light or sets.
- In-character lines are lip-synced (`talk: true` across the line's words): Phalke "Found my queen" (8); the father
  "Shave? Over my dead body" (11). Everyone else listens with life (idle breath, blinks, small turns).
- Characters front-on or in profile only. Faces and key action above 62 % of the frame height (captions at 70.5 %).
  Nothing sinks into a floor, nothing is cut by a pole or a frame edge by accident, no card overlaps a face.
- Keep the camera keys, the match spots and the iris spots: if your staging must move a face that a MATCH or an IRIS
  is measured on (`node scripts/queen-meta.mjs rhyme --dir ...` checks them), keep it on the spot or report the new one.
- Do not edit files outside your act. Need a pose, prop or set change? Make it locally in a new `scenes/<seq>_*.ts`
  helper if it is small (a drawn card, an extra prop card); otherwise put the request in your report.

## Gates (in your sandbox) and the ONE check
- typecheck clean, `queen_camstudy.mjs` PASS, `queen-meta.mjs rhyme` ALL MASTER CHECKS PASS.
- CHECK ONCE (the user's rule): render ONE contact sheet per shot (`shorts/queen/tools/blocking_sheet.py`, at most 6
  frames on the beat words, half size) and look at each one time. Fix only real breakage (a crash, a black frame, a
  missing set, a card cut / sunk / overlapping a face, a beat that does not happen). Anything about looks or taste goes
  into your report as a note. No render-look-fix loops. Then hand back.
- Budget: compact at 200k tokens; at about 120 steps write `shorts/queen/handoff/<role>.md` (25 lines) and hand back.

## Report (150 words or fewer)
Files to merge (relative to the video folder), any moved match / iris spot, weak spots for the user, requests.
