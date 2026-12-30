# SETS-HALL round 3 handoff (2026-11-23)
DONE (sandbox src/videos/queen_shall):
- sets/cinema.ts rewritten: no court base. Plank hall shell, painted proscenium (cream, maroon reveal, gilt bead), velvet
  pelmet with fringe and 10 tassels, stage with painted front and footlight trough, 9 oil footlights (brass font, tin
  reflector), garden drop + 3 cut-out wings + ground row, durrie, cane chairs (front row) + plank bench (back row),
  steps, chappals, peanut cone. Screen: roller fattens as the cloth rolls up (ROLL), weighted lath, unlit cloth.
  Soft beam + dust (sets/hall_beam.ts). TODAY: blue curtain, gold cardboard palace, blank banner, bunting x4, tube
  battens, 2 tripod stage lamps, potted plants, plastic chairs, a bottle. glows() for both looks.
- sets/hall_kit.ts: textures (drop, wings, pelmet, floor, cane, durrie, palace, banner, proscenium, stage front, ground
  row, cloth) and furniture (caneChair, bench, monobloc, bunting, tassel, along).
- sets/queen_looks.ts hall_dark (az 0 el 18 silver key, plum shade, own grade) and hall_today (az 180) only.
GATES: typecheck filter clean for queen_shall (errors exist only in queen_cast). rhyme: static MATCH 2 ok, IRIS 2/20 ok,
  captions ok; "13 -> 14 through the real cameras" FAILS 8.37 % in this sandbox but passes (0.04 %) on main: the
  sandbox's transit.ts/camkit.ts are stale (19:12 vs main 22:05). Not caused by cinema.ts (VIEWS/POINTS unchanged).
CONTRACT: wing1 -> [CX+0.85, 0.6, -5.9], wing2 -> [CX+1.36, 0.6, -5.75] (were -1.75/1.55, -5.7). New exports
  CHAIRS_1913 / CHAIRS_TODAY_FRONT / CHAIRS_TODAY_BACK must stay in step with scenes/hall*.ts seat dx lists.
OPEN / WEAK: footlight reflectors sit in front of the harmonium's base; bench at z -3.78 (just behind ZB -3.6 cards);
  today: the pelmet's gold rail reads as a pale strip at the frame top; beam/motes only seen in stills, not in motion.
Look sheet: out/queen/shall/sheet_r3.jpg (seen once; no breakage found).
COMMANDS: npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_shall/\|sandboxes/queen_shall"
  node scripts/queen-meta.mjs rhyme --dir src/videos/queen_shall
  QUEEN_DIR=src/videos/queen_shall node scripts/queen-still.mjs src/sandboxes/queen_shall/index.tsx QueenPreview out/queen/shall/p_ '[...]' 0.5
  ./.venv/Scripts/python.exe -I shorts/queen/tools/blocking_sheet.py OUT.jpg 3 "label|path" ...
