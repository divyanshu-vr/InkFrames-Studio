# STAGING-TEA handoff (shots 4-9, 20)

Done
- lane.ts stage(): the walk walk0 -> walk1 with the tiara cushion; 8 lane events on footfalls (LANE_T for SOUND); the cat
  follows him; the lead dancer chin-on-hand, gold / garland bubbles (moved in from the right wall); the others headShake,
  then turn away; gulp + sweat; the wife strolls in (6), brow on "already"; cushion behind his back (left side) on "married".
- tea.ts stage() (CAMS / DOF untouched): sit + drop, cushion release (stand key now F_REL+1) -> clonk at CUSH_AT x 0.62;
  serve 680-705, then cup + steam; stare; finger-frame + silverRect; cook crowned while silver (step16); 9: coins, bite,
  cloth, frame + silver for MATCH 1 (935-940); 20: next cook, doubletake, cover, silver at 2208. TEA_T for SOUND.
- Phalke's card sits at PH_AT = seat mark z - 0.17, so his knees sit under the table edge, not on the top (f725 checked).
- helpers: scenes/lane_fx.ts, scenes/tea_fx.ts.

Gates (all pass after the fixes): tsc filter empty; queen_camstudy PASS; queen-meta rhyme ALL MASTER CHECKS PASS.

Open / traps
- sets/tea.ts lines 66-68: a static cup box at POINTS.cup is visible before the serve (set owner).
- POINTS.shutter* miss the set windows; the ground claps in 4 barely read; the last shutters in 6 hide behind the wife.
- The TL frame hand and the silver rect lie over Phalke's turban in 8, 9 and 20 (POINTS.frame versus his head); TL hand has no arm.
- Front sit card only (no profile sit); the knee overlaps the left table leg. Coins fall from above frame.
- The next cook in 20 is not visibly bigger or hairier than the cook (a qcast look, not mine).

Commands
- typecheck: npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_tea/\|sandboxes/queen_tea"
- gates: node scripts/queen_camstudy.mjs --dir src/videos/queen_tea ; node scripts/queen-meta.mjs rhyme --dir src/videos/queen_tea
- stills: QUEEN_DIR=src/videos/queen_tea node scripts/queen-still.mjs src/sandboxes/queen_tea/index.tsx QueenShort out/queen/tea/chk/f_ "$(cat out/queen/tea/chk/specs.json)" 0.5
