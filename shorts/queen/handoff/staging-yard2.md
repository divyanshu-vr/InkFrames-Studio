# STAGING-YARD-2 round 3 + bench fix (final acting on the real yard set)
Sandbox `src/videos/queen_yard2/`, entry `src/sandboxes/queen_yard2/index.tsx`. Merge: `scenes/yard.ts`, `scenes/yard_crank.ts`, `sets/yard.ts`.

Done
- Round 3: shots 11, 12a, 12b and 13 are one camera take. Hook, 2, 3 and 10 re-keyed. The crank turns from yard_crank.ts.
- Bench fix (sets/yard.ts):
  - new exports RISE 0.32 and RISER: a low deck with a half step in front
  - the bench stands on the riser (seat 0.79). bench1 is [0.32, 0.79, 0.6], bench2 is [1.0, 0.79, 0.6].
  - cups moved to [0.66, PY, 0.2]
  - sheet moved to [1.58, 1.9, 2.2] (+0.15 x). The pole follows at sheet x + 0.19.
  - yard_bench view: pos [0.66, 1.9, 6.0], look [0.66, 1.27, -0.6]
- Unchanged: MARKS.phalke (IRIS 2), POINTS.rect (MATCH 2), yard, yard_close, yard_rect.
- scenes/yard.ts:
  - toBench walks up the step (stepY), then sits from RISE.
  - STICK_B2 sits on the riser. KNEE is at +0.15.
  - The wife stays at WSQ: squatting through 11-12, standing in place in the hook and 13. On her mark, or standing in 11, she covers the father.
  - New grips for WSQ, plus GRIP_WM for 2-3.
- Probe: seated eyes 51-52 % in 12a, at most 61.5 % in the hook, 12b and 13. No sitter is hidden by the sheet.

Gates (pass): typecheck, camstudy PASS (12a p90 5.34, 12b 5.37), meta rhyme ALL MASTER CHECKS PASS.

Open
- In close (hook f0-45, 13 f1249-1275) and in 12b f1244, both turbans touch the queen's chin. Probe clearance is -6 to +1 px. Her eyes and mouth stay clear.
- The moustache drop is diagonal (the tin hand's reach is limited). The hook and shots 2-3 were not rendered after this fix.

Traps: Act has one reach. Do not move DR0 later than S12A.a + 13. Shot 1's camera is in hook.ts.
Commands: typecheck `npx tsc --noEmit -p . 2>&1 | grep -i "videos/queen_yard2/\|sandboxes/queen_yard2"`; `node scripts/queen_camstudy.mjs --dir src/videos/queen_yard2`; `node scripts/queen-meta.mjs rhyme --dir src/videos/queen_yard2`; probe `node <scratchpad>/p/probe.mjs <scratchpad>/p/final.ts`; sheet `blocking_sheet.py out cols "label|path"...`
