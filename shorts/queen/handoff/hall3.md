# HALL-FIX (round 4) handoff: shots 14, 15, 17 (sandbox src/videos/queen_hall3)

Done (scenes/hall.ts only; hall_aud.ts unchanged)
- No pop-ups: riser(), the splut fist-ups, the 14 head rise and the bench silhouettes hero/nb/boy are gone.
- Standees on the floor between the bench and the stage lip, profile facing left, on their marks 14 -> 18:
  HERO [CX+0.58, 0, -4.4] s 1.04 (dark maroon pagdi; heart on "hit", namaste on Rama, a hack per COUGH_T burst,
  shock + cup frozen on "Sita"); NEIGH [CX+0.86, 0, -4.2] s 1.0 (black topi; waves on "hit", thumps on each hack).
- BOY stands on the bench all along (back view, s 1.05, bareheaded) at [CX+0.02, 0.45, BENCH_Z+0.05]; on "Sita"
  back -> profile 3 f -> front (shock, lookAt cam) -> profile 3 f -> back, frozen to the cut.
- Chair c is a kid silhouette now (so the standees read to the hips); e2 (bench right end) throws the marigold.
- 17 camera: creep(HALL, P19, [[S17.a-12, SLOW], [S17.a+45, SLOW/2]]): moving through the 1757-1777 crossfade.
- RESET() = 17 start - 1.2 s: everyone unfreezes during 16 (hall not on screen).

Traps
- No standing face can be above 62 % in the push AND keep its crown under the screen's bottom edge in the master:
  the SILVER rect has no depth, so crowns cross it; hence dark headgear. Only z ~ -4.4 puts the face above 62 %.
- The boy's back-view head is ~27 % of the frame wide in the push: keep the hero right of ~70 % (dx >= 0.58).
- dress skullcap() is always gold (ignores hatCol): use hat "topi" for a dark cap.
- Probe: node out/queen/hall3/probe.mjs pts "<frames>" '<json {name:[x,y,z]}>'.

Commands
- npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_hall3/\|sandboxes/queen_hall3"
- node scripts/queen_camstudy.mjs --dir src/videos/queen_hall3 ; node scripts/queen-meta.mjs rhyme --dir src/videos/queen_hall3
- stills: QUEEN_DIR=src/videos/queen_hall3 node scripts/queen-still.mjs src/sandboxes/queen_hall3/index.tsx QueenShort
  out/queen/hall3/s_ '[{"name":"f1600","frame":1600}]' 0.5 ; sheet: ./.venv/Scripts/python.exe -I shorts/queen/tools/blocking_sheet.py
