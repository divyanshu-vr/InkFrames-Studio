# STAGING-HALL-2 round 3 handoff (sandbox src/videos/queen_hall2; shots 14-19) 2026-11-23
DONE (scenes/hall.ts, hall_aud.ts, strip.ts)
- 1913 house on the set's seats: H13 table (CHAIRS_1913 cane chairs at ZF; chair dx -0.6 EMPTY, in front of the band;
  plank bench at ZB = BENCH_Z + 0.18; its left half clear for the band). New silhouette poses low0/low1 (chin clap)
  and cough (back-view fist up). The chair in front of the heart man claps LOW (round-2 arm over his face).
- The heart man IS the cougher (HERO = audience(0), s 1.08, bench dx 0.33): riser() stands him up from a profile
  sit with qcast.sitDown (feet seat top -> floor, bench edge -> ZUP). 14: up on "hit" with hands on heart, sits at
  47.4 s. 15: up on burst 1 with sideArm "cough", k rate 1/(b2-b1): one hack per burst; freeze on "Sita" (shock, "cup").
  The NEIGHBOUR (flower thrower, bench dx 0.66) stands and thumps (bend jolts); c and b1 splutter from behind.
- The boy sits on the BENCH (dx -0.1, swapped with b1, who is now a kid silhouette on chair dx -0.08; SIL_S).
  TRAP: on the camera-side chairs he is the nearest card (standing he hid Rama/Sita/the cougher; seated, his face
  fell under the caption). On "Sita"+0.1 s he hops up on the bench facing us (BOY_UP_S 1.05), back view at +0.45 s.
- Musicians on MK harmonium / tabla. 18: footlights on "stage" - L2, flames on the burners (y STAGE + 0.068),
  stronger pools and glows (hall_aud footlights); wing ladies on MK wing1/wing2. Screen rect has a 3 px border.
- 16: creep HOLD/2 -> HOLD/10 (the top window left the frame from f1700; now 2.0 % at f1766, bottom foot 61.5 %).
- 19: front + back rows on CHAIRS_TODAY_*; parents standing in the back row's gaps (dx +-0.66, z ZT_ROW + 0.07);
  kidKing / kidGuard 0.22 m in from their marks (the parents' heads sat under their faces); the father turns to a
  front-view "salute" with hold2 phone on "laughing". kidQueen on its mark: IRIS 20 unchanged (rhyme ok).
OPEN / REQUESTS
- ROLL.t0 62.0 is f1860, 10 f before "18.stage" (f1869.8): ask SETS for ROLL.t0 = BEATS["18.stage"] - 2/30.
- camstudy FAILS only in shots 11 / 12a (zoom > 1 %/f; not hall files); 14-19 have no breaches.
TOOLS: out/queen/hall2/probe.mjs (beats | pts "<frames>" '<json>' | strip "<frames>" | marks): screen % without pictures.
COMMANDS: npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_hall2/\|sandboxes/queen_hall2"
  node scripts/queen_camstudy.mjs --dir src/videos/queen_hall2 ; node scripts/queen-meta.mjs rhyme --dir src/videos/queen_hall2
  QUEEN_DIR=src/videos/queen_hall2 node scripts/queen-still.mjs src/sandboxes/queen_hall2/index.tsx QueenShort out/queen/hall2/s_ '[..]' 0.5
