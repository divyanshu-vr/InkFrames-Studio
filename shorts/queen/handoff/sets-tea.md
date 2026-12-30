# SETS-TEA round 3 (quality build) - 2026-11-23
Files: src/videos/queen_stea/sets/tea.ts (rewritten), sets/tea_kit.ts (NEW: TM materials, marble/jar/picture textures,
kettle, degchi, brassPot, thaliStack, cupDown, saucers, brass tumbler, sweetJar, pail, stool, coalBasket, toran,
framedPicture, drawWalker), sets/queen_looks.ts tea_late entry only (lines 17-26).
DONE: a narrow Grant Road eating house, open to the lane. Teak lintel with dentils and a toran, a red-cream awning,
a whitewashed wall with a blue-green dado, a coal stove (firebox glow, iron plate, brass kettle with steam), shelves
of cups, saucers and five unlabelled sweet jars, a devotional print (no writing), a rust check cloth, pail, coal
basket, stool, water pot, a teak partition with balusters, a marble table and bench (stand-in footprints kept).
Across the lane: an opposite shop with a green awning, brass pots and grain sacks. Two walker silhouettes (fx cards).
Names and positions unchanged: views tea, tea_frame; marks phalke, cook; points cup, table, stove, frame.
Light tea_late: sun az 128 el 30 behind the lens; the roof and right wall shade the inside, the lane is sunlit, and
the stove GlowPoint (1.11, 0.34, -2.9) is warm on the cook's side.
GATES: the typecheck filter prints nothing. Rhyme: 9->10 0.00 %, IRIS 20 0.0 % off. Camstudy: 9->10 0.00 %.
The only FAILs are shot 13 and 13->14 (yard/hall), not tea.
Sheet: out/queen/stea/tealook_sheet.jpg (looked at once, no breakage found).
OPEN / weak spots: the lane reads dim (the opposite shop's dark recess #7a6450 fills the opening; the street is a
thin strip); the sacks read as cream blocks; the firebox is a bright flat orange square; the stove glow on the
cook is faint; the floor under the caption band is plain slabs; no walker is in frame at t 22 (WALKERS timing);
in tea_frame the table hides the cook below the chest (staging position).
TRAPS: keep stove/kettle/firebox fronts behind the cook card plane z -3.0 (platform -3.06, firebox -3.05, fire
-3.044). The cross beam bottom 2.48 sits just above tea_frame's top edge. Python: use ./.venv/Scripts/python.exe.
CMDS: npx tsc --noEmit -p . | grep -i "videos/queen_stea/\|sandboxes/queen_stea";
node scripts/queen-meta.mjs rhyme --dir src/videos/queen_stea; node scripts/queen_camstudy.mjs --dir src/videos/queen_stea;
node scripts/queen-still.mjs src/sandboxes/queen_stea/index.tsx QueenPreview out/queen/stea/tealook_ '<specs>' 0.5
