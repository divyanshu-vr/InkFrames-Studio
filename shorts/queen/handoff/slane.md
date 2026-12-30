# SETS-LANE r3 handoff (2026-11-23)
## Done
- `sets/lane.ts` (new) + `sets/lane_kit.ts` (new kit): 1912 Girgaum lane, R row x 1.9 / L row x -1.9, 3-storey houses (timber bands, enclosed balconies on brackets, louvred shutters, tile roofs + deep eaves), picture-board shops, washing lines, handcart, bullock cart, trough, matkas, cat ledge, far roofs, palm, neem, clock tower. Dancers' house closes the lane behind the `lane` lens (front z 5.4): carved door, curtain, unlit lantern, garland, otla + steps, jali balcony.
- One take 4->5->6: pivot walk1 = walkRev = [0,0,0]; `lane` [0,1.6,3.6] and `lane_rev` [0,1.6,-3.6] at r 3.6; the -x half disk (the open chowk, z -4..5.4) is clear. Exports ORBIT, laneOrbit(u), SHUTTER_T, DOOR_T.
- SHUTTER_T ~ [11.53, 12.03, 12.47, 12.85, 13.23, 13.47] s (f 346, 361, 374, 385, 397, 404); DOOR_T ~20.93 s (f 628). The set animates its own shutters and door in update().
- Lights in queen_looks.ts: lane_day (az -149), lane_day_up (az -74, for `lane`), lane_day_rev (az 100, for lane_rev / lane_wife): the same world sun.
- Look sheet `out/queen/slane/sheet.jpg` (seen once): no breakage.
## Open
- The rhyme gate in this sandbox fails only on match 13->14 (yard/hall copies here); main passes.
- lane_wife is a 1.46x widen from lane_rev: under the 1 %/f zoom cap the pan needs >= 72 f (main's scene has 36).
- The film light: one alias is camera-relative, so the joined take needs the world sun held through the orbit (main/LOOK).
- `lane`: Phalke at walk1 hides the restaurant. lane_balcony / lane_restaurant are now push-ins from the `lane` lens (unused by the one take).
## Traps
- The orbit must turn -1 (through -x): the +x side is the R facade at 1.9 m.
- R0's ground openings must stay at z < 4.0 (the dancers' otla abuts the facade).
- wife [-1.5,0,-0.9] is only ~0.08 m outside lane_rev's frame; wifeIn [-2.7,0,-0.3] lies inside the orbit ring, so she is off set during 5.
- This sandbox's scenes/lane.ts is the OLD push chain; main's is the one-take version.
## Commands
- `npx tsc --noEmit -p .` filtered on queen_slane; `node scripts/queen-meta.mjs rhyme --dir src/videos/queen_slane`; `node scripts/queen_camstudy.mjs --dir src/videos/queen_slane`
- stills: `node scripts/queen-still.mjs src/sandboxes/queen_slane/index.tsx QueenPreview out/queen/slane/p_ '<json>' 0.5`; sheet: `.venv/Scripts/python.exe -I shorts/queen/tools/blocking_sheet.py`
