---
name: rockets-short-project
description: "Third Ink Frames short (LOCKED 2026-11-08): Mysore iron rockets → Congreve → 'the rockets' red glare' in the US anthem; script v2 to the Ricks formula; research + visual planning stage"
metadata:
  type: project
---

**Locked 2026-11-08.** The user replaced Colachel with this one and called script v2 "actually very interesting". Files are in shorts/rockets/: SCRIPT.md (v2: 250 words, about 73 s, written to the skill formula), ELEVENLABS_TAGS.md.

**User asks:**
- **Length:** at most 75 s. They first said 70 words, then corrected it to SECONDS; 74-75 s is fine.
- **Script:** follow the skill formula strictly (STYLE_BIBLE "Script formula", SCRIPT_example.md, study/ricks/STUDY.md). They noticed when I drifted from it.
- **Steps:** do more research, think through the visuals first (no implementing yet), and SHOW them how the visuals will work.
- **Voice:** make a better script, plus an ElevenLabs-tagged version using their tag list (ELEVENLABS_TAGS.md).

**Sensitivity:** keep the focus on Mysore's rockets, not Tipu Sultan politics. Hyder Ali is the 1780 hero.

**Engine reuse:**
- the Colachel ship/ocean lab (src/videos/colachel_lab) for the 1814 Fort McHenry harbour scene;
- the 3D horse rig and the Tughlaq engine.

Related: [[feedback-story-simplicity]], [[feedback-india-signal-hook]], [[colachel-short-project]].

**2026-11-08 progress:**
- **Research:** research/FACTCHECK.md (9 fixes to v2) and research/VISUAL_REFS.md (126 refs in refs/<topic>/).
- **Script:** SCRIPT.md v3 (252 words, about 75 s) plus the ElevenLabs version with 6 tags.
- **Visual plan + storyboard:** VISUAL_PLAN.md; storyboard/storyboard_{0_look,1_shots01-09,2_shots10-18}.jpg, built by tools/storyboard.py from tools/shots.py.
- **Key visual facts:** Hyder was CLEAN-SHAVEN; Mysore infantry wore scarlet in 1780; no tiger stripes (Tipu-era); Pollilur is near Kanchipuram (Tamil Nadu); Baillie bit his nails in a green palanquin (from Tipu's own mural).
- **Plan:** 1 hard cut, 18 shots.
- **Waiting on the user:** approval of the script and storyboard, then the voice recording.

**Voice LOCKED 2026-11-08 (version B):**
- shorts/rockets/voice/voice.wav, 75.01 s; words.json (252 words); copy at public/rockets/voice.wav. Details in voice/voice.LOCKED.md.
- Ship v2 (better bow, non-boxy stern; download vs rebuild) is being made by the lab ship agent.
- The user hasn't yet said 'start production'; they want the visuals seen first.

**Ship chosen 2026-11-08: Option 1, our procedural v2** (src/videos/colachel_lab/ship_v2.ts: curved hull, gilded lion, round stern with arched windows, EIC livery + Erebus rocket scuttles). The re-shaded HMS Bounty (CC BY, needs a credit) is NOT used unless as a background ship; if it is, credit "HMS Bounty" by Arkikon, CC BY 4.0, modified.

**2026-11-08: user said GO** (full implementation).
- Camera must match the storm-oil reference, calmer than Tughlaq; see [[feedback-camera-calmer]].
- Face animation stays exactly as in Tughlaq.

**Build started 2026-11-08 (user GO):**
- Foundation done: src/videos/rockets, TOTAL 2255 frames (75.17 s, tail 0.25).
- Round 1 is 6 specialists in sandboxes (cast, motion, plain, world, fx, camera); agent IDs are in the scratchpad tughlaq_agents.md.
- Main's decisions:
  - ALL faces cream, as in earlier shorts (no per-ethnicity skin; I offered the user the option to change it);
  - Hyder's turban white;
  - one shape match;
  - the Indiaman sails out to sea.
- CAST merged 2026-11-08: full cast, props, elephant/howdah; backup at backup/rockets_20261108_053045_cast. Follow-up in progress: a ten-foot staff (about 1.8-2x figure height) for the "thousand flagpoles" gag.
- shorts/rockets/ROUND2_NOTES.md collects every specialist's requests for the SCENE agents. Paste it into the SCENE-A/B/C prompts.
- Sandbox sync clobbers everything except the files passed with --except. Never sync a running agent's sandbox: tell the agent to sync itself with --except <its owned files>.
- Merged into main by 06:09 on 2026-11-08: CAST (+ ten-foot staffCard), SETS-PLAIN, MOTION (faces pixel-identical) and SETS-WORLD.
  - shots.ts now uses WORLD's lights (w_chart, w_kitchen, w_overcast, w_stadium).
  - Main-check entry: src/sandboxes/rockets_main/index.tsx.
  - Follow-ups running: CAST (cup/saucer), MOTION (hi-res close-up cards), WORLD 1b (Woolwich exterior, stadium crowd, iron tube end).
  - FX and CAMERA are still on their round 1 work.
- Round 2 launched 2026-11-08 ~06:20: SCENE-A/B/C in sandboxes scenea/sceneb/scenec (agent IDs are in the scratchpad tughlaq_agents.md).
  - Also merged by then: CAMERA, CAST's tea split, MOTION's hi-res close-up cards.
  - rockets_render.py's blank check now masks the caption band and the HUD.
  - FX and WORLD 1b are still running. When each lands, merge it and SendMessage the scene agents to sync.
- 2026-11-08 06:25: all of round 1 is merged (FX last, plus WORLD 1b). The scene agents were told to sync.
  - Overlap rule: WORLD's set cues own the chart and kitchen hardware; FX adds arrows and particles. SCENE-B decides.
  - WORLD is retiring the McHenry set's placeholder salvo.
  - Next: merge SCENE-A/B/C → full review render (rockets_render.py --preview) → study_motion → the user watches.
- SOUND launched 2026-11-08 06:30 in parallel (Phase 1: score + palette; Phase 2 after the scenes merge: picture_sync). Main cleared a ≤2-bar anthem-phrase quote at 'rockets' red glare' (public domain); tell the user, who may veto.
- 2026-11-08 07:31 SOUND Phase 1 DONE (agent a64a885e35f6902e6; resume it with SendMessage for Phase 2):
  - shorts/rockets/audio/mix.wav: exactly 2255 f, -14.0 LUFS, -1.3 dBTP. qa.json reports FAILS none. Stems and cues.md are in the same folder.
  - The user was told about the anthem quote (≤2 bars, cornet). Still awaiting their veto or OK at review.
  - "Light them." is transcribed as "Hide them.": "them." ends at 17.584 s, frame 527.5, and X6 is frame 530. SCENE-A was told to start the fuse ripple at the end of "them." (≤0.2 s), because the mix's fizz starts at frame ~528.
  - Phase 2, after the scenes merge: `node shorts/rockets/audio/picture_sync.mjs --scenes`, re-mix, then run qa_audio. rockets_render.py picks up mix.wav automatically.
- 2026-11-08 08:14 SCENE-C merged (shots 14a-17b). WORLD round 1c (McHenry sloop seaward of Erebus, easel, fan cards, ensign canton) and SCENE-C round 2b (calm 14b/17b to p90 ≤ 6, Key's eyeline) are running. Still waiting on SCENE-A and SCENE-B.
- 2026-11-08 08:43 ALL THREE SCENES merged into main (A/B/C; tsc clean). Calm-camera round 2b is running on the fast moves in shots 3, 10, 11, 12, 14b and 17b.
  - shots.ts X4 moved to "they laugh" (f340).
  - Lesson: measure the camera with BOTH study_motion (image) and rockets_camstudy (geometry), and confirm with frame tiles.
    - study_motion missed a 5x snap zoom on the flat chart (static captions anchor it).
    - camstudy overstated interiors and the swell ride (Woolwich, McHenry).
- 2026-11-08 10:03 picture staging DONE.
  - All rounds are merged: SCENE-A/B/C round 2b, WORLD 1c, FX fixes.
  - The whole-film camera now matches the storm-oil reference (camstudy median 1.33 / p90 5.55 px/f; 4 hard cuts).
  - SOUND Phase 2 is running. Then the review render with the --preview HUD, then the user watches.
- 2026-11-08 10:35 every agent is done and merged; the final mix passes QA (-14 LUFS). The full review render is running (out/rockets/review/review.mp4, --preview). Next: QA the render, show the user, collect notes, then the final 2K render.
- 2026-11-08 ~11:00 REVIEW RENDER delivered to the user: out/rockets/review/review.mp4 (540x960, shot HUD). 3 known 1-2 frame acting glitches (f22, f504-505, f1160-1163) are being fixed in parallel. Waiting for the user's notes.
- 2026-11-08 ~11:42 CLEAN REVIEW: out/rockets/review/review2.mp4 (glitches fixed, QA clean). Next: the user's notes, then the final 2K: rockets_render.py out/rockets/final rockets_final_2k --scale 1.3333333333333333 --crf 14 (no --preview).
- 2026-11-08 11:45 the user approved the review ("LOOKS GOOD", anthem quote kept). The final 2K render is running. UPLOAD.md is done. The thumbnail (BrandThumbRockets, frame 46 + 'ROCKETS / IN THE US ANTHEM? / BORN IN INDIA!') renders after the final.
- 2026-11-08 12:59 FINAL DELIVERED: out/rockets/final/rockets_final_2k.mp4 (1440x2560, 2255 f, -14.0 LUFS; QA clean, 0 flicker).
  - The first 2K try lost the WebGL context at f337-339 (the dissolve at the end of a 340 f chunk). Fixed by rendering with --maxf 180 and an exclusive GPU, and every chunk passed first try. Use --maxf 180 for 2K finals.
  - Thumbnail: out/brand/final/Rockets_thumbnail_{1440x2560,1080x1920}.jpg. Upload kit: shorts/rockets/UPLOAD.md.
