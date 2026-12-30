# LOOK round 3: handoff (2026-11-23)
DONE (sandbox src/videos/queen_look):
- silver.ts: ortho B&W (red-blind, skin about 0.69 grey, skies burnt white), soft vignette, rounded gate, +-8 % flicker,
  1 px gate weave (mainUv; silver must never share an EffectPass with a CONVOLUTION effect: postprocessing throws),
  white specks, one wandering hairline scratch. Optional black border: push `silverRectOf(rect, k, px)`.
- transit.ts IRIS: soft edge 2.5 px plus a faint dark ring (IRIS_RING 22 px down to IRIS_RING_A 0.8); layerAlphaAt matches.
- sets/strip.ts: real 35 mm (1.05 m film, 4:3 rounded frames, 4 KS perfs a side, amber base, edge sheen and marks).
  POINTS, STEP, PITCH, FRAME_W/H unchanged.
- shotkit: `pan(a, b, f0, f1, {rate, ease})` and `orbit(pivot, from, to, f0, f1, {turn, rate, ease})`, plus aimed, turned,
  viewOr and markOr. camkit: ORBITS, PANS, CALM_LIMITS.orbit {pivotPx 2, pivotWander 1, easeEnd 0.15}.
- calmStudy: orbit frames are left out of the film p90 and peak and judged on the pivot. Pan rows are reported.
  camstudy prints both.
- lane CAMS: 4 -> 5 -> 6 is one take (orbit 392-452, pan 586-622). yard: 11 -> 12a -> 12b -> 13 is one take
  (push 1145-1201, pan 1187-1249, reveal to yard_rect).
OPEN (other roles):
- Placeholders are in use for yard_bench, lane_rev, lane_wife and MARK walkRev; the code switches to the real names on its own.
- Staging: the lane walk ends at 452 and must end by 392. yardCast dispatches "13a"/"13b", so shot 13 stages nothing
  (frame 1249 has an empty throne). take13b reads CAMS[13.2] (alias kept).
- Set: the dancers are up the lane (-z), but the reverse looks +z, so lane_rev shows no doorways.
  The orbit radius must fit the lane (the stand-in is 3.8 m wide, so it runs at r 1.5).
- The hall and yard owners may opt into silverRectOf for a black border on the screen and the camera rect.
TRAPS: a creep inside an orbit bends the circle (the creep is a share of the look distance), so freeze both ends in it.
  The pan throws above 12 px/f. A placeholder yard_bench at 1.25x keeps the pan zoom under 1 %/f.
CMDS: tsc filter | node scripts/queen_camstudy.mjs --dir src/videos/queen_look | node scripts/queen-meta.mjs rhyme --dir ...
  stills: queen-still.mjs ... out/queen/look/ '<specs>' 0.5. No python here: tile the sheets with ffmpeg xstack.
