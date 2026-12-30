# FOUNDATION hand-off (sandbox src/videos/queen_foundation, entry src/sandboxes/queen_foundation/index.tsx)
DONE
- Lights + sets yard/lane/tea/hall/strip; VIEWS added: yard.yard_rect, lane.lane_restaurant. sets/qmasters.ts: EYE, QUEEN_FACE, COOK_FACE, cookPairs/screenPairs/matchRows, queenReport, IRIS_AT, irisSpot.
- transit.ts: IRIS (10+10 f, IRIS_SOFT 2 px, not a cut), generic matchStudy through MATCH_PAIRS; Birbal matchInto/FIRE_KEEP removed.
- silver.ts (SilverEffect, step16, filmFrame) + cast.ts Stage.silver + world.ts; Queen.tsx composer pass.
- scenes/: hook, yard, lane, tea, hall, strip registered (FINAL cams + DOF, PLACEHOLDER plain cards on marks). Birbal modules unregistered, still on disk (birbal_hook.ts etc.).
- Captions.tsx: caption off through COUGH_T ("and" ends 1588, "Sita" starts 1603). No chunk overlaps; "what?" is 1634-1639 (5 f flash), "Indian" 1639.
- queen-meta.mjs rhyme rewritten (points, matches static + through cameras, IRIS spots, clearance); titles renamed.
GATES (all pass): tsc 0 errors in the sandbox; queen_camstudy CAMERA STUDY: PASS (2 cuts 332, 1625); match 9->10 0.00 %, 13b->14 0.04 %; rhyme ALL MASTER CHECKS PASS.
MAIN MUST: update shots.ts IRIS to the measured spots: 2 close [0.696,0.452] open [0.538,0.523]; 20 close [0.516,0.507] open [0.47,0.546].
TRAPS
- push() to a pulledBack() view measures 1.0x: the A hold must be exact at the push start and B must not creep before it lands (use creep(...) or rate: SLOW/4), else "tighter to wider 0.92x".
- The hall master is anchored at 14's start (the match pin freezes it there); scenes/yard.ts overrides pinInto(14) {hold 1, ease 4, catch 4}.
OPEN (user decides)
- Strip step is a placeholder; hall audience cards face camera (should be seen from behind: CAST/STAGING); Phalke in tea is a front sit card (no side sit pose); shutters static; sandstone house above the yard flat.
CHECKED ONCE: out/queen/foundation/sheet_{yard,yard_close,lane,tea,hall,strip}.jpg (no breakage); clips out/queen/foundation/clip/
COMMANDS
- node scripts/queen_camstudy.mjs --dir src/videos/queen_foundation > out/queen/foundation/camstudy.log 2>&1; tail -30
- node scripts/queen-meta.mjs rhyme|shots --dir src/videos/queen_foundation
- node out/queen/foundation/capcheck.mjs (caption chunks round the cough and "Wait, what?")
- stills: node scripts/queen-still.mjs src/sandboxes/queen_foundation/index.tsx QueenPreview|QueenShort out/queen/foundation/p_ '<specs>' 0.5
