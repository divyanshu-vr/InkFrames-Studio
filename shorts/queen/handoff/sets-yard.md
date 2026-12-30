# SETS-YARD round 3 hand-off (2026-11-23)
DONE (sandbox src/videos/queen_syard): `sets/yard.ts` rewritten as a real build (no courtyard, no sandstone) +
`sets/yard_kit.ts` (materials, painted backdrop / skirt / dhurrie canvases, throne, hero camera, bungalow, far
houses, clock tower). Lights: the two `yard_*` lines in `sets/queen_looks.ts` (merge by hand at main).
- Set: plank stage + cotton skirt + dhurrie, 2 gilt thrones (all parts behind TZ), barber table, painted palace
  backdrop on bamboo (lashings, ties, guy ropes), muslin on poles (cast off), camera rig (group "yd_camera", crank arm
  on pivot "yd_crank", NOT animated), backless bench, sheet on pole, flagstones, water pot, 3 potted plants, chest,
  rope coil, ladder; behind: bungalow (verandah, teal louvres, Mangalore eaves), mango, washing line, compound wall,
  6 palms, 4 neighbour houses, clock tower (plain dials). Fog from 14 m for the sea haze.
MOVED MARKS: phalke [0.12,0,2.55] -> [0.136,0,1.5] (same lens ray, IRIS 2 ok); cameraman -> [-0.52,0,1.95];
  fatherIn -> [-2.3,0,1.3] (now on the ground); bench1/bench2 -> [0.16/0.76,0.47,0.8]; POINTS camera/crank now
  computed from the rig (lens ~[-0.88,1.24,1.36]); cups -> [0.46,0.9,0.2] (stage lip behind the bench gap).
NEW: MARK fatherTalk [0.76,0,1.5]; POINT lid (camera magazine top, for the 12b cup tower); VIEW yard_bench.
SCENE OWNER MUST: scenes/yard.ts hardcodes the old spots (F_IN, F_AT, PB, FB, CUPS, TOWER, CM2, FCR): switch them to
  MARKS/POINTS. The bench is ~1.3 m from the queen's throne (brief asked about 1.2).
GATES: typecheck clean; rhyme passes except the known 13->14 match (8.37 %, also on main); drift probe
  yard_bench->yard_close over 32 f: peak 10.67 px/f, mean 5.68 (p90 of that curve ~10: needs ~60 f to meet p90 6).
  camstudy in the sandbox: shot 13 BREACH 82.85 px/f = the 13a CLOSE -> 13b YARD switch inside one shot (scene re-key
  pending, not the set). LOOK SHEET out/queen/syard/look_sheet.jpg (16 stills): no breakage seen; weak: yard_late
  reads only a little warmer than morning under the muslin; the far skyline is mostly hidden by the view geometry.
COMMANDS: typecheck `npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_syard/\|sandboxes/queen_syard"`;
  `node scripts/queen-meta.mjs rhyme --dir src/videos/queen_syard`; `node scripts/queen_camstudy.mjs --dir ...`;
  stills `node scripts/queen-still.mjs src/sandboxes/queen_syard/index.tsx QueenPreview out/queen/syard/p_ '[...]' 0.5`.
TRAPS: rbox takes x0,x1,y0,y1,z0,z1; courtyard_kit stoneMat/pave are pink (never use); nature palm/tree/bush take a
  Batch, not an AddFn; only things between 20.6 % and 28 % elevation slope show above the backdrop in `yard`.
