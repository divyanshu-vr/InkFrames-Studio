# STAGING-TEA-2 r3 handoff (2026-11-24): shots 4-6 (lane), 7-9 + 20 (tea)
## Done (sandbox src/videos/queen_tea2)
- scenes/lane.ts rewritten: one take 4->5->6. Fixed-pivot orbit 360-480 (turn -1), pan to lane_wife 80 f. Walk, 6 shutter women, curtain, mother pulls girl back, cat, dancers + lead (finger/goldHeap, two fingers/garland, lash bats), refusers walk into the room, wife walks in, door.
- Phalke stops 0.22 m +x of walk1 (else his turban hides the lead at the jamb); in 6 he steps 0.36 m toward the wife.
- world.ts (the one allowed fix): a joined run that holds an ORBIT takes the sun from its first lens, so the world sun holds through the orbit.
- scenes/tea.ts: Phalke 0.17 m to the bench's left end (frame + silver rect now clear his turban). Five coins flicked from his hand (release() at each release frame) into the cook's palm. Cook's catch keyed earlier.
- scenes/tea_fx.ts: the cup NEVER drew (dress.drawHeld does not know registered props). It now draws via props PROPS; CUP_S 1.1 on the table and in the serving hand.
## Times for SOUND (film frames)
- Shutters 346/361/374/385/397/404; curtain ~366; pullback ~371; door shut 628; orbit 360-480; wife in 586.
- Tea (TEA_T): coins land 896/901/906/911/916; bite 919; cup set ~694.
## Open / weak
- Tea: front sit card; the cross-legged legs read as a long bar over the table front. The set wants a profile sit (toon has one).
- The finger-frame TL hand's cuff still grazes the turban edge in 9 (f934) and 20 (f2217).
- Lane: the wife's far side is near the right edge in lane_wife. The refusers' rear view is unchecked in motion.
- Camstudy FAIL is only shots 11 / 12a zoom (not mine).
## Commands
- npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_tea2/\|sandboxes/queen_tea2"
- node scripts/queen_camstudy.mjs --dir src/videos/queen_tea2 ; node scripts/queen-meta.mjs rhyme --dir src/videos/queen_tea2
- QUEEN_DIR=src/videos/queen_tea2 node scripts/queen-still.mjs src/sandboxes/queen_tea2/index.tsx QueenShort out/queen/tea2/chk/f_ '<json>' 0.5
