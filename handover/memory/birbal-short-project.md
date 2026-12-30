---
name: birbal-short-project
description: DELIVERED 2026-11-14; "4th Ink Frames short (picked 2026-11-13): Birbal's khichdi (Akbar-Birbal folk tale); script + visual script APPROVED 2026-11-13, voice locked (73.89 s), build started with the foundation fork"
metadata:
  node_type: memory
  type: project
  originSessionId: 11822425-721e-4fd0-9a70-7e150187f8df
  modified: 2026-11-13T11:55:43.553Z
---

**Picked 2026-11-13** from shorts/ideas/IDEAS_v2.md (16 new ideas; the user chose #1, Birbal's khichdi). Files are in shorts/birbal/ (research/, refs/, voice/, storyboard/, tools/).

**User asks (2026-11-13):**
- "Go full creative", use as many agents as needed.
- A great SCRIPT and a great VISUAL SCRIPT, written down for everything we do.
- Use the cartoon-3d-short skill; good camera movement and transitions.
- Read the memory before working on code.
- **Show them the script and visual script first.** No engine code until they have seen both.

**APPROVED by the user 2026-11-13** ("I like the visual script. I like the script as well."), with one change: bring Birbal's tilak back. They recorded the voice and said to begin the implementation.

**Delivered 2026-11-13:**
- **SCRIPT.md v1:** 244 words, about 73 s, 19 lines, fact-checked, with the ElevenLabs version (6 tags).
  - Order: the pot hook, then the tale in order (dare, lake night, "No gold", Birbal skips court, the emperor finds the pot, Birbal's line, "Wait, what?" on the moon fact, bonfire analogy, payoff, Hindi idiom).
  - A script doctor rejected my first order (told from the emperor's side with a flashback): Birbal's line landed before the viewer knew about the lamp.
- **VISUAL_PLAN.md v2:** five held master frames (TALL, TALK, BANK, NIGHT, COURT), 19 shots, 3 hard cuts, 2 matches, 4 time dissolves, 6 crossfades.
  - The key idea: TALL (courtyard) and NIGHT (lake) share one skeleton (fire low, round thing on top, lamp dot at the right), so both matches are plain dissolves.
  - v1 was rejected by an independent reviewer (research/PLAN_REVIEW.md): its cranes ran about 3x over the camera limit and 7 shots were overloaded.
- **Storyboard:** storyboard/storyboard_0_masters.jpg (composition diagrams, tools/masters.py) and three reference sheets (tools/storyboard.py + tools/shots.py).
- **Research:** research/FACTCHECK.md (19 versions compared), VISUAL_REFS.md (85 refs in 9 topics, set and costume specs, palettes in section 5, an avoid list), ENGINE_AUDIT.md, PLAN_REVIEW.md.
- **VISUAL_PLAN.md is now v2.1:** period corrections from VISUAL_REFS, listed in its section 12.
  - Courtiers STAND; the one floor cushion at the foot of the throne is Birbal's (our invention, marked as one).
  - The prize is a small heavy casket (1,000 mohurs weigh about 11 kg). Its lid drops on "No gold" and lifts on "every coin".
  - The pot hangs in a rope sling on three lashed bamboos. The lake ridge has the elephant gate and the tusk-studded tower.
  - The modern pot is the builders' black evil-eye pot, plus a WORK IN PROGRESS board.
  - No marigolds, hookah or tea; nothing shrine-like under the pot.

**Facts that bind the script (from the fact-check):**
- It is a folk tale, not history: no Akbar-era source; first print found is Gujarati 1928 / Hindi 1937. Line 2 says "legend".
- Say "a poor man" (not washerman, not Brahmin). "Ice-cold", never "frozen": Agra's January nights average 7.4 °C.
- The physics holds: a lamp beyond about 20-60 m warms you less than a FULL moon (draw the moon). "Never cook", not "never get warm".
- The idiom is Hindi (in print by 1931): say "Hindi speakers", not "all of India".
- Akbar: moustache, no beard. Birbal: a small red tilak, ONE dot (the user asked for it back on 2026-11-13); never a U-shape or three lines, which name a sect.

**Camera limits, calibrated on the approved rockets film** with scripts/rockets_camstudy.mjs (px/frame at 1080 wide): median 1.3, p90 5.6, peak 11.6, zoom 0.1-0.5 %/f and 3.3 in the hook pull-back. Birbal's limits: p90 ≤ 6, peak ≤ 12, zoom ≤ 1 %/f (3.3 for the three reveals). They must become build failures in the foundation step (today they are warnings).

**Voice LOCKED 2026-11-13:** shorts/birbal/voice/voice.wav, 73.89 s, 3.31 w/s; words.json 245 tokens (details and ASR quirks in voice/voice.LOCKED.md).
- Chain: voice.mp3 (92.68 s) → voice_trim (84.69) → PSOLA 1.10 (77.00) → voice_gapcut with --keep pauses (73.89). 1.17 was not needed.
- A fresh ASR pass agrees within one frame on 236 of 245 tokens.

**VISUAL_PLAN.md is v2.2:** the tilak is back, and the pot stays UP to the last frame (the time dissolve to today needs a pot to dissolve from). Shot 19 is 19a (TALL at blue hour) then a time dissolve to 19b (TALL today).

**Build (started 2026-11-13):**
1. FOUNDATION agent: forks src/videos/rockets into src/videos/birbal; word-anchored shots; three stand-in sets with the final contract (courtyard, lake, court); calm-camera limits as build failures (scripts/birbal_camstudy.mjs); one GPU render queue; shorts/birbal/BRIEF.md and ROLES.md.
2. Then specialists in sandboxes (sets x3, cast, FX), and BLOCKING STILLS of the five masters go to the user for an OK before any acting or camera polish.
3. Then staging (lake, court, courtyard), the two matches, sound, a review render, one fix round, the final 2K, thumbnail and upload text.

**Build log:**
- 2026-11-13 FOUNDATION done: src/videos/birbal (70 files), BirbalShort / BirbalPreview / BirbalCast, public/birbal, src/sandboxes/birbal_main; TOTAL 2217 frames (73.90 s), 26 shots, 244/244 words; 3 hard cuts (787, 1196, 1948), 2 matches, 8 crossfades, 4 time dissolves.
  - Tools: scripts/birbal-meta.mjs (shots, rhyme), birbal_camstudy.mjs (exits non-zero on a limit breach), birbal-still.mjs (the GPU queue wrapper: always use it, never plain still.mjs), birbal_render.py, birbal_sandbox.py, birbal_words.py.
  - Docs: shorts/birbal/BRIEF.md (shared brief, contract names in section 5) and ROLES.md.
  - Stills: out/birbal/foundation/.
- My decisions after the foundation's questions (in BRIEF section 2, "Main's decisions"):
  - The tiles get their own lake view (night_tiles_close, night_tiles; shot 17 is 17a + 17b), and MATCH 2 is a FIRE match only (bonfire to twig fire). MATCH 1 keeps the full three-point rhyme.
  - The messenger kneels on one knee left of the cushion. One palace ridge only, across the water (none behind BANK).
  - HARD CUT 3 moved earlier, before "Then at the fire", so the laugh close-up has 53 frames.
  - In TALK the fire may sit in the caption band; key action stays above 62 %.
- 2026-11-13 ROUND 1 launched in sandboxes: SETS-COURTYARD, SETS-LAKE, SETS-COURT (phase A = blocking only), CAST and FX (full roles). Agent ids are in the scratchpad file birbal_agents.md.
- 2026-11-13 20:15 ROUND 1 sets merged into main (lake, courtyard, court + cast); main's blocking.ts uses the real cat, casket, quilt guest, poorWaterNight at 1.5x, fireside guards. All gates pass. Blocking sheets: shorts/birbal/storyboard/blocking_1.jpg, blocking_2.jpg (shown to the user). FX and MOTION still running in sandboxes.
- **Models (user, 2026-11-13, Fable usage limit near):** the main session moves to Opus 5.5 at extra-high effort; every NEW agent from round 2 on is launched with model opus + effort xhigh. Running Fable agents finish as they are; if one is cut off, relaunch on Opus from its sandbox files.
- 2026-11-13 the user APPROVED the blocking, with lake notes (VISUAL_PLAN v2.3): the lamp's light must be a hand-drawn curve, not a straight line (a ruler line 'feels AI-generated'); the man must read as standing IN water (chest-deep, waterline, ripples), not buried; the night shore was bland: dress it. The tiles explanation is replaced by THE FADING FAN (user's choice): hand-drawn rays from the bonfire that spread apart and fade; one lone spark at ten paces. The user confirmed the voice's last line is clear.
- 2026-11-13/14 build: all sets polished, CAMERA-TRANSITIONS (staged today dissolve, pinned matches, lensAt), MOTION poses, the three SCENE agents and SOUND (shorts/birbal/audio, original Khamaj score, picture_sync) merged into main.
  - User notes acted on: the court light was too harsh (softened: it was the final engine, not the preview); the messenger's faint clipped into the floor (now a physical fall); the peacock's tail was cut by a bamboo (moved, scale 0.6).
  - review1 (out/birbal/review/review1_sound.mp4) went to an independent Opus QA agent; ~19 findings fixed (pops, 'surgical mask' giggle, straight rays/thread, smoke rod, breath at chest, WORK IN ROGRESS, cat cradled, lamp colour across MATCH 1...). review2 rendered 2026-11-14 (out/birbal/review/review2_sound.mp4); one pop left at 1064-65 (messenger), being fixed, then a range re-render + splice.
  - Motion numbers stay low by design (anim p90 ~1.9 px/f, area ~19 %; wide calm masters, small figures); told the user plainly.
  - Render: scripts/birbal_render.py out/birbal/review <name> --scale 1 --audio public/birbal/voice.wav (~23 min full film), then mux shorts/birbal/audio/mix.wav. Sound re-sync: node shorts/birbal/audio/picture_sync.mjs; then mix.py and qa_audio.py from shorts/birbal/audio.

**Other ideas the user has not used yet** (IDEAS_v2.md): Dean Mahomed/shampoo, Barbarik, Ganesha's tusk, the jackfruit letter, the water carrier who ruled for half a day, wootz steel; non-India: Xerxes whipping the sea, the Gimli Glider.

Related: [[rockets-short-project]], [[tughlaq-short-project]], [[voice-speedup-recipe]], [[feedback-build-turnaround]], [[feedback-camera-calmer]], [[feedback-hard-cuts]], [[feedback-india-signal-hook]], [[feedback-story-simplicity]].

- 2026-11-14 DELIVERED. v2.4: the user saw the court mime as 'Birbal cooking in court', so shots 8-9b became Birbal at home (tall_close; cy_noon / cy_sunset time dissolves); the court is shots 7 + 10.
  - The user skipped another QA-agent round ('send, I'll review'), approved review3 and asked for the 2K.
  - Final: out/birbal/final/birbal_final_2k.mp4 (1440x2560, 73.9 s, -14 LUFS, QA clean).
  - Thumbnail: out/brand/final/Birbal_thumbnail_*.jpg (BIRBAL_THUMB, frame 1475). Upload text: shorts/birbal/UPLOAD.md.
