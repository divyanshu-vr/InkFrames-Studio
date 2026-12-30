# TEA-FIX (round 4, the user's notes): shots 8, 9 and 20 (sandbox src/videos/queen_tea3, entry src/sandboxes/queen_tea3)
DONE
- 8: on "delicate" Phalke turns round on the bench (front, then side, then the rear card). His OWN hands rise into an L frame: toon.ts rear "fingerframe" plus a new hand "frameL", k = handK. The camera pushes over his shoulder (OVER8, 1.17x) through his hands to the cook. On "queen" the silver comes up inside his hands (tea_fx.handSilver, inset 8 card units so the ink Ls stay in colour), and the cook is crowned.
- 9: hands down at S9.a+2. Normal colour, with no gesture and no silver. The cook's last key is proud at us on "month". cam79 lands on tea_frame at M10, so MATCH 1 is 0.00 %.
- 20: the same turn, hands and push (OVER20), with the silver on "heroine". The new cook holds "cover" k 1 with eyes wide at us. The IRIS 20 open (the cup) is unchanged.
- Gates: typecheck clean, camstudy PASS (8 p90 1.21 / max 1.61, 9 p90 1.62 / max 1.77, 20 p90 3.44 / max 4.33), rhyme ALL PASS, faceref PASS.
FILES TO MERGE (relative to the video folder): scenes/tea.ts, scenes/tea_fx.ts, toon.ts (the rear fingerframe branch, `frameL` in the ArmL hand union with `ta?`, drawHand case "frameL")
OPEN / WEAK
- TEA_T.silver is now [F_SIL8, F_SIL20]; the 9 entry is gone, so sound must drop that cue.
- "Found my queen" is spoken in the back view, so no lip sync shows. Phalke's turban is cut by the left edge in OVER8/OVER20 (over-the-shoulder framing).
- The frame centre FRC [0.35, 1.311, -0.951] is a probed constant. If PH_AT, the fingerframe hand targets or Phalke's scale change, re-probe it (the mid point of the two hands at k 1).
- The black L on the dark wall (top-left corner) is low contrast. The silver beside it carries the read.
TRAPS
- push() k = sizeOf ratio, which depends on the LOOK distance (aimed's last argument). OVER20 uses 5.95 so the hold creep before it does not make a 0.97x "wider" push.
- In a rear card, arms whose layer is not "back" are drawn before the body (hidden behind it). That is correct for hands in front of him.
COMMANDS
- npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_tea3/\|sandboxes/queen_tea3"
- node scripts/queen_camstudy.mjs --dir src/videos/queen_tea3 ; node scripts/queen-meta.mjs rhyme --dir src/videos/queen_tea3
- ./.venv/Scripts/python.exe scripts/queen_faceref.py check --dir src/sandboxes/queen_tea3
- stills: node scripts/queen-still.mjs src/sandboxes/queen_tea3/index.tsx <comp> out/queen/tea3/fix4/f '<json>' ; sheets: shorts/queen/tools/blocking_sheet.py
