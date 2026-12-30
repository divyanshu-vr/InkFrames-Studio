# CAST hand-off (2026-11-23)
DONE (sandbox src/videos/queen_cast/):
- qcast.ts: Q table (phalke, cook, queen, queenLather, queenShaved, rama, sita, father, wife, king, barber, cameraman, harmonium,
  tabla, heroine, kidKing, kidGuard, kidQueen, nextCook) + dancer(0..2), wingLady(0..1), audience(0..7), parent(0..3), crownSlip(deg),
  QUEEN_LIST. 20-line header = how scenes call roles, poses (with k) and props.
- dress.ts: tx.b.stache small/full/handlebar/huge (+stacheS, lather), wc waistcoat+striped shirt, film loop, jaw shadow, hat "paperCrown" (+slip).
- toon.ts / toonbase.ts: poses fingerframe, crank, swipe, appeal, cover, twirl, cough, splutter (+ existing armsCrossed). FRONT VIEW ONLY.
- props.ts: hand props fingerL razor latherBowl looseStache tin tiara cupSaucer steamCup paperCrown foilSword walkingStick;
  cards looseStacheCard tiaraCushion foldedSari cupTower harmonium tabla goldHeap garland stacheFamily (QUEEN_PROPS / QUEEN_CARDS).
- sheet.ts: sections "Q " (all roles), "Qx " (poses, profiles, moustache busts), "Qp " (props). Renders: out/queen/cast/q_*.png.
OPEN / WEAK:
- New poses have no profile versions; film loop front only; small moustache in profile = toon.ts default taper.
- walkingStick cannot point yet (poleDraw always plants the butt; pointing needs a len/forward mode).
- Lined eyes on the queen not drawn (face frozen). nextCook's hairy forearms not drawn.
- King's long hair in profile falls over the cheek ("Qx side king"). stacheFamily heads are pictograms; fingerL skin fixed.
- Hair fix (hat "hair" on cook/nextCook/parent men, hairT "school" on kidQueen) and stacheS 1.25 on the cook: rendered, not re-viewed.
TRAPS:
- Full sandbox entry does not bundle (old Birbal scenes vs main's new shots.ts); use src/sandboxes/queen_castsheet (cast-only entry).
- faceref `frozen` hash fails by design (toon.ts/toonbase.ts edited); the pixel `check` is the gate. Sheet names must not contain "F ".
- camstudy FAILS on the sandbox's old scenes (FOUNDATION); meta canon passes. tsc errors in shots/story/transit are FOUNDATION's.
COMMANDS:
- tsc: npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_cast/" | grep -v "shots.ts\|story.ts\|transit.ts"
- face: ./.venv/Scripts/python.exe scripts/queen_faceref.py check --dir src/sandboxes/queen_castsheet
- sheet: node scripts/queen-still.mjs src/sandboxes/queen_castsheet/index.tsx QueenCast out/queen/cast/q_ '[{"name":"roles","props":{"cols":9,"rows":4,"only":["Q "]}}]'
