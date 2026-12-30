# CAST-2 round 3 handoff (sandbox src/videos/queen_cast2/, sheet entry src/sandboxes/queen_cast2sheet/)
DONE
- Back view: FrontOpts.rear (toon.ts bodyFront0; dress.ts HeadCtx/BodyCtx.back): hair cap, pagdi back (X at the nape),
  waistcoat back + half-belt, film band, dhoti kaccha tuck. kit.back(); wife back works too (bun, sari).
- kit.viewOf() + kit.turnable(out, cam, t, who, p, facingYaw, act): front <60 deg, profile 60..120 (dir from cam.right), back >120.
- Poses: front carry / hideBack / shutter / curtain; profile sideArm carry / hideBack / cough / splutter; profile mode "sit".
- qcast.sitDown(k) -> { front, side, lift } (stand -> cross-legged bench sit; feet y = lift * 0.47).
- qcast.windowWoman(0..7) (6 mother, 7 girl) in QUEEN_LIST; fo.cutY clips below the sill (bodyFront wrapper).
- Props: stickPoint (front pose "point" gets side; profile sideArm "aim"), cushion (tiara on velvet), curtain.
- nextCook: tx.b wide 1.2 + hairy (toon.ts txB(): rolled sleeves, forearm hair; dress.ts chestHair), s 1.1.
- BTurban.bold on audience, barber, harmonium.
GATES: tsc filter clean; queen_faceref.py check PASS (pixel-identical). camstudy not run (fails on FOUNDATION scenes).
OPEN / UNVERIFIED (fixed after the one look, not re-rendered)
- Back-view hair now reaches 0.66 H.b (was a face-like skin band below a hair strip); splutter lean cut 24 -> 12 deg
  (the father's head left the card); chest-hair V made bigger (was hidden under the chin).
- Profile sit reads as a lap mound (kneel-style lap), not crossed shins. Fine at card size; refine if the user asks.
- Back view is NOT mirrored: his right hand stays screen left; keep two-handed poses from behind.
- No blend at the turn thresholds (clean swap). Card yaw stays facing the camera.
TRAPS: sheet names must not contain "F "; full sandbox entry does not bundle (use the sheet entry); faceref "frozen" fails by design.
COMMANDS
- npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_cast2/\|sandboxes/queen_cast2" | tail -20
- node scripts/queen-still.mjs src/sandboxes/queen_cast2sheet/index.tsx QueenCast out/queen/cast2/q_ '[{"name":"new","props":{"cols":9,"rows":4,"only":["Qn "]}}]'
- ./.venv/Scripts/python.exe scripts/queen_faceref.py check --dir src/sandboxes/queen_cast2sheet
