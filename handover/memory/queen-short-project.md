---
name: queen-short-project
description: "5th short 'The Queen Had a Moustache' (Phalke + cook Anna Salunke); files in shorts/queen/; script v3 draft + visual plan v1 draft, fact-check running 2026-11-23"
metadata:
  node_type: memory
  type: project
  originSessionId: 418378aa-cbae-4ca2-974d-bc60c8d64c3a
  modified: 2026-11-23T12:12:32.269Z
---

5th Ink Frames short, picked by the user on 2026-11-23 ("Lets go with the A"): Dadasaheb Phalke casts a male restaurant cook as the queen of India's first feature film (1913); in 1917 the same man plays Rama and Sita. Folder and engine name: `queen` (shorts/queen/).

**State on 2026-11-23:**
- shorts/queen/SCRIPT.md: v3.1, 246 words, about 74 s, fact-checked (secondary sources; hook, gotcha and explanation read by the main thread). Line 5 is "He's told: pay a fortune... or marry her".
- shorts/queen/VISUAL_PLAN.md: v1.2, period references folded in. 20 shots, 6 masters (YARD, YARD-CLOSE, LANE, TEA, HALL, STRIP). Waiting for the user's OK on script and plan.
- Research done: research/FACTCHECK.md, research/VISUAL_REFS.md, 32 images in refs/. From the stills: the real queen wore pearl strings and no crown (our tiara is a marked invention); her pose is "the appeal" (eyes up, both hands out).

**Design decisions:**
- Signature devices: the "silver world" (whatever Phalke's camera or finger-frame sees turns black-and-white), a vertical film strip, and the iris transition.
- Sets: the lane with the tea shop is the one NEW set; the yard is a RESKIN of Birbal's courtyard; the hall is a RESKIN of Birbal's court. Risk: Birbal's sandstone showing through; check at the look sheet.
- The pea-plant story was dropped from this script and kept as a later short.
- The "biceps as Sita" fact is kept out of the script (risk of jokes about Sita); usable in UPLOAD.md.

**Why:** the user rejected the v1 script for having no continuation; see [[feedback-story-simplicity]] for the chain test.

**2026-11-23 (later):** the user approved script and plan and sent the voice.
- The voice included an added COUGH between "and" and "Sita": the audience coughs in shock; the actor NEVER coughs (the actor may look shocked).
- Voice LOCKED: shorts/queen/voice/voice.LOCKED.md; 74.33 s at PSOLA 1.10 + gapcut; 246/246 words aligned.
- Forked the engine with `short_fork.py birbal queen`. Main wrote shots.ts (22 shots, 2 cuts, 2 matches, 2 irises, COUGH_T) and shorts/queen/BRIEF.md (the set and mark contract).
- Two short-builder agents were launched in sandboxes: FOUNDATION (sets, iris, silver post, camera, placeholder scenes; queen_foundation) and CAST (qcast.ts, props, poses; queen_cast).
- CAST and FOUNDATION merged into main (2026-11-23 19:42). Gates pass: tsc clean, CAMERA STUDY PASS (cuts 332, 1625), rhyme ALL PASS. IRIS spots set from FOUNDATION's measurements. Cook's moustache made bolder (stacheS 1.7).
- STAGING round launched in sandboxes queen_yard, queen_tea, queen_hall. Shared brief: shorts/queen/STAGING.md.
- Hall audience = silhouettes from behind plus profile turns for the cough. "Wait, what?" becomes one caption chunk.
- 2026-11-23 evening: animatic v1 rendered (out/queen/animatic/animatic_v1.mp4). The user: "looks okay", with notes:
  - 11-13 must be one continuous take (the father walks to Phalke, they sit together, the camera drifts bench -> throne, the swipe happens live);
  - the lane: women close their own shutters; a SMOOTH 180-degree ORBIT round Phalke (NO cut; the user objected to my reverse-angle cut); the dancers at a ground-floor doorway; the wife walks in judging.
  - shots.ts v1.4 has 2 hard cuts.
- Round 3 (quality) merged: the real sets for yard, tea and hall; CAST-2 (back view, turnable, sitDown, window women, profile cough); LOOK (silver, iris, strip, pan, orbit).
  - Main's stopgap: the 12a push became a pan.
  - The tea print was swapped from a devotional image to a harbour ship (nothing sacred as dressing).
- 2026-11-24 00:40: ALL of round 3 merged into main (sets yard / lane / tea / hall, cast-2, look, staging yard2 / hall2 / tea2).
  - Gates on main: tsc clean, CAMERA STUDY PASS, rhyme ALL PASS.
  - The orbit is 360-480: peak 2.81 deg/f, background 50 px/f, the pivot steady.
  - Bench faces were under the captions; fixed with a riser.
- picture_sync.mjs is Birbal-specific and crashes on this film. Main sent the sound agent explicit picture frames instead; a remix is pending.
- Next: the review cut at half size WITH mix.wav (queen_render.py out/queen/review r1 --scale 0.5 --preview) -> the user -> the final 2K (--scale 1.3333333333333333) + thumbnail + UPLOAD.md + LIBRARY.md rows.

- 2026-11-24: review cut r1 (out/queen/review/r1.mp4) was watched. The user's notes:
  - remove the black box flash in shot 2 (done by main: the silver flicker is off);
  - finger-frame (8, 20): Phalke's OWN hands animate into the gesture, the camera pushes in, THEN silver; no overlay hands; no gesture pop-up before MATCH 1 (end of 9);
  - hall: NOBODY may pop in or out (the risers were removed; reactions come from people present all along);
  - 16->17 was too quick (main: XFADE 17 = 20 f).
  - The user is fine with the screen content, the strip, the stage and the school transition.
- Fix agents: TEA-FIX (queen_tea3), HALL-FIX (queen_hall3). Then review cut r2, then the final 2K.

- **DELIVERED 2026-11-24:**
  - review cut r2 approved ("everything looks great");
  - final out/queen/final/queen_final_2k.mp4 (1440x2560, 74.37 s, -14 LUFS; only the iris frames are black);
  - thumbnail out/brand/final/Queen_thumbnail_1080x1920.jpg / _1440x2560.jpg (QUEEN_THUMB, frame 30 at 2160x3840, zoomed 1.6x);
  - shorts/queen/UPLOAD.md;
  - shorts/LIBRARY.md: §12 row and §13 new blocks added.

Related: [[fifth-short-ideas]], [[birbal-short-project]], [[feedback-india-signal-hook]].
