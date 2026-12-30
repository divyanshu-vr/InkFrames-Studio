# STAGING-HALL hand-off (shots 14-19, sandbox queen_hall, 2026-11-23)
DONE (gates: typecheck clean, camstudy PASS, rhyme ALL MASTER CHECKS PASS; sheets 14-19 checked once + one fix sheet)
- scenes/hall_aud.ts (NEW): back-view silhouettes (upper body drawn at 0.7: cast-size heads), look1913 / lookToday,
  poses still/clap/pray/throw/phone, standing variant; film backdrops, splice flash, marigold, notes, footlights
  (flames + soft warm pools), phone glow. seatedLower is now unused (kept, no black block).
- scenes/hall.ts stage(): 14 heads rise in MATCH 2, gasp + claps on "hit", heart man springs up in profile, flower;
  15 splice flash, Rama (hands folded until the cough), THE COUGH (cougher stands in profile facing right, puff per
  burst, neighbour thumps), "Sita" freeze + the boy turns to us; 17 mime, harmonium chord + notes on "voice"; 18 cast
  hidden until ROLL.t0, footlights, appeal on "men", plait on "women"; 19 kids, 4 phone silhouettes, mother (left)
  and father (right) STANDING in profile at the back (seated they fell under the captions), wave / eye wipe.
- scenes/strip.ts: Sita top -> ONE tick on "what?" -> Rama top / Sita bottom; glows; moustache + wink on "One man".
- sets/strip.ts STEP = {t0 54.48, every 99} (FLAGGED shared change). Captions.tsx: "Wait what" one chunk.
OPEN / TRAPS
- Musicians at x -1.19 / -0.82 (left of marks); both wing ladies on the RIGHT wing.
- 15 Sita (f1613): the cougher's face is squeezed between the neighbour and the boy's front card (visible, tight).
- 14 hit (f1382): the heart man's face is half behind a clapping arm for a few frames.
- 16: the hold camera creeps so Rama's crown tip is cut by the picture top late in the shot (camera is FOUNDATION's).
- Footlights read weakly (lamps hide behind the heads; only the left pools show). "loose" turbans read as brown blobs.
- No profile cough arm in CAST (cougher uses sideArm "cup"). ROLL.t0 62.0 starts 0.33 s before "stage".
COMMANDS
- stills: QUEEN_DIR=src/videos/queen_hall node scripts/queen-still.mjs src/sandboxes/queen_hall/index.tsx QueenShort out/queen/hall/s_ '[{"name":"x","frame":1590,"props":{"preview":true}}]' 0.5
- sheet: ./.venv/Scripts/python.exe -I shorts/queen/tools/blocking_sheet.py OUT.jpg 3 "label|path" ...
- gates: npx tsc --noEmit -p . | grep queen_hall; node scripts/queen_camstudy.mjs --dir src/videos/queen_hall;
  node scripts/queen-meta.mjs rhyme --dir src/videos/queen_hall
