# STAGING-YARD hand-off (gate 4, voiced animatic), 2026-11-23
Sandbox `src/videos/queen_yard/`, entry `src/sandboxes/queen_yard/index.tsx`.
## Done
- `scenes/yard.ts`: real cast staging for 1 (via hook.ts -> yardCast), 2-3 (one key list across the join), 10, 11,
  12a, 12b, 13a, 13b. CAMS / DOF / pinInto kept verbatim. Exports `yardCast`, `stage`, `YARD_T` (bubble/pop/lid times).
- `scenes/yard_fx.ts` (new): stacheBubble (10, popped in 11), plantedStick (11 twirl), featherStache (13a),
  sheetLight (13b reflector glow).
- hook.ts unchanged (its stage calls yardCast).
- Gates: typecheck filter clean; camstudy PASS; rhyme ALL MASTER CHECKS PASS.
## Open / weak spots
- 3: "pats camera" is an aim/point at the camera; all eyes go to the throne on "needs" (shot ends 10 f after "queen").
- 11: father stands between the thrones (F_AT), crosses in front of the king's face ~1081-1091; MARKS.father would
  hide the queen/barber faces in the master.
- 12a: one cup (x2.2) on the platform's front edge (bench is under the caption).
- 12b (fixed after CHECK ONCE): father cranks at arm's length from FCR [-0.14,0,3.0] (at MARKS.cameraman his turban
  hid the king's face); hand rides the handle (handle(t)); cup tower on the camera lid (TOWER, x0.95; the platform spot
  is covered by heads); cameraman left out (no clear spot). Last tweak (x/scale) not re-rendered.
- 13a: father F13 [0.1,0.9,-0.2], tin reached low (TIN_AT) - was across her face. 13b: father left out (was a sliver
  at the left edge); barber left out. Sheet tilt faked with lean + reach + glow (set hook requested).
- Phalke's turban touches the wife's cheek in 12a/12b (PB vs WM).
## Traps
- BEATS are seconds, track() adds LEAD; reach amt computed per frame, not in keys.
- Silver: silverRect(camOf(CAMS[id], id, f), PT("yard","rect"), RECT.w, RECT.h); actors inside use step16(t).
## Commands
- `npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_yard/\|sandboxes/queen_yard"`
- `node scripts/queen_camstudy.mjs --dir src/videos/queen_yard`; `node scripts/queen-meta.mjs rhyme --dir src/videos/queen_yard`
- stills: `QUEEN_DIR=src/videos/queen_yard node scripts/queen-still.mjs src/sandboxes/queen_yard/index.tsx QueenShort out/queen/yard/f_ '[{"name":"f64","frame":64,"props":{"preview":true}}]' 0.5`
- sheet: `./.venv/Scripts/python.exe -I shorts/queen/tools/blocking_sheet.py OUT.jpg 3 "label|path" ...`
