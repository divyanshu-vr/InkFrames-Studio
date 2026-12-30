---
name: tughlaq-short-project
description: "Second Ink Frames short, about Muhammad bin Tughlaq's copper token currency; the user chose script B on 2026-11-04; status and decisions"
metadata:
  node_type: memory
  type: project
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-04T21:51:19.622Z
---

On 2026-11-04 the user picked script B, "The Sultan Who Printed His Own Problem", from shorts/ideas/SCRIPTS_v1.md. The script is written to the hook formula in study/ricks/STUDY.md.

**Workflow the user asked for:**
1. Plan the visuals first: what we show, backgrounds, characters, camera.
2. Research with subagents.
3. Tell the user what I need from them BEFORE starting production work.

**User decisions 2026-11-04:**
- First said keep "blacksmith"/"outside his fort"; the recorded voice then used "goldsmith"/"inside his fort" (matches Barani), and that is the final wording. Accepted gold and silver, twenty-rupee and "ago".
- Plan approved.
- NO deadline: "go all out with the transitions, camera movement, head and mouth movements".
- The user is recording the ElevenLabs voice into shorts/tughlaq/voice/.

**Production:** step 1 is the FOUNDATION agent. It forks src/videos/diwali into src/videos/tughlaq (Diwali untouched), adds word-anchored timing that aligns to the real words.json, extension hooks, the sandbox tooling, and shorts/tughlaq/BRIEF.md. After it come 6 specialists in sandboxes (MOTION, CAST, COINS/FX, CAMERA, SETS-A hall+fort, SETS-B village+school), then SOUND after the voice.

**DELIVERED v2 FINAL 2026-11-05 03:19:** out/tughlaq/final/tughlaq_final_2k.mp4.
- 1440x2560, 2126 frames, 70.867 s, -14.0 LUFS, QA clean.
- It includes the canteen packet-strip fix (school.ts: the right strips moved off the uncle's face; only chunk 6 re-rendered). The pre-fix copy is out/tughlaq/final/v2_first/tughlaq_final_2k_v2a.mp4.
- No attribution needed: all models are CC0; cart_wheel (CC BY) is unused.
- **Thumbnail + upload kit delivered 2026-11-05:**
  - out/brand/final/Tughlaq_thumbnail_{1080x1920,1440x2560}.jpg: "COPPER / = SILVER? / IT BACKFIRED!" over final frame 1046, the money changer buried in copper.
  - Composition `BrandThumbTughlaq`; specs in src/videos/brand/Brand.tsx.
  - Title, description, sources, hashtags and pinned comment are in shorts/tughlaq/UPLOAD.md.

**User 2026-11-05 ~02:20:** "this much is good enough". After SCENE-A's fix lands: picture_sync + mix, then render v2 straight at final 2K (`tughlaq_render.py out/tughlaq/final tughlaq_final_2k --scale 1.3333333333333333 --crf 14`). Do NOT run another verifier re-check; only the render's built-in QA. Deliver v2.

**REVIEW v1 rendered 2026-11-05 00:30:** out/tughlaq/review/review_v1.mp4 (540x960, 2126 frames, QA clean, old unsynced mix).
- study_motion: 1 hard cut (the planned 1337), char motion p90 14.3 px/f, animated area 61 %. That beats all references (best: 10.8 / 56 %).
- The engine is all merged in src/videos/tughlaq: motion, cast with 3D horse, coins, camera/transit, 4 sets, LOOK v2, 6 scenes, transitions.
- The user was given review_v1 to watch; a combined fix round (user notes + Opus max verifier) comes next.
- Agent IDs and the merge log are in the scratchpad file tughlaq_agents.md.
- Known TODOs: the court caption over the Sultan's mouth (f30-90), coinFan, the flat faint, the facepalm, the chest coins and horse side-eye read small, a farmer clip near f852.

**Voice locked 2026-11-04 ~18:40:**
- Raw: shorts/tughlaq/voice/voice.mp3, 82.6 s, one ElevenLabs take.
- Processed: voice_trim → voice_psola 1.10 → voice.wav (70.56 s, 3.40 w/s), also copied to public/tughlaq/voice.wav.
- Transcript: words.json (medium.en; backup copy words_take1.json).
- The recording says "goldsmith" and "inside his fort", so SCRIPT.md and VISUAL_PLAN.md were switched back to that wording.
- The user said "go full creativity and full power, use as many agents as you want".
- The SOUND agent was launched (shorts/tughlaq/audio/, event table word-anchored, with an events.json override for picture re-sync).

**Foundation done 2026-11-04 ~19:40:**
- src/videos/tughlaq; TughlaqShort/TughlaqPreview/TughlaqCast in Root.tsx.
- 2126 frames; real words aligned 238/238; 1 hard cut at frame 1337.
- shorts/tughlaq/BRIEF.md holds the owner table and hooks; tools are scripts/tughlaq_sandbox.py, still.mjs, tughlaq_render.py and tughlaq_words.py.

**Six specialists launched in sandboxes** src/videos/tughlaq_{motion,cast,coins,camera,setsa,setsb}, with specs in shorts/tughlaq/ROLES.md. After that, main merges the sandboxes and authors the scenes.

**Plan delivered 2026-11-04** (all four research agents done; reports in shorts/tughlaq/research/):
- shorts/tughlaq/SCRIPT.md holds v2 with five fact-check fixes (goldsmith / inside / gold and silver / twenty-rupee / ago) plus the ElevenLabs tagged version.
- shorts/tughlaq/VISUAL_PLAN.md: 4 sets (HALL, VILLAGE, FORT, SCHOOL), 5 moving coin-match dissolves, 1-2 hard cuts, the goldsmith-copy ending gag.
- Waiting on the user for: script OK, plan OK, voice mp3s in shorts/tughlaq/voice/, posting date.

**Status before the plan (2026-11-04):**
- Four research agents ran: court/fort/costume, fact-check + coins, village/market/modern settings, and an engine-reuse audit.
- Reference images go to shorts/tughlaq/refs/.
- The user will voice the script with ElevenLabs only after the fact-check locks the text. They may use audio tags; I am to suggest a few.
- Speed-up per [[voice-speedup-recipe]].

**Constraints:**
- All rules in [[next-video-changes]] and the skill's "Premium motion rules": ≤4 hard cuts, acting on every line, 3-5 locations.
- Full captions per [[user-indian-mythology-shorts]].
- No communal framing: Barani's "house of every Hindu" wording is never used.
- No real Arabic religious text on the coins.

**Cleanup 2026-11-07 (user asked; mirrors the Diwali cleanup), 2.3 GB freed.**
- **Kept:**
  - src/videos/tughlaq and public/tughlaq
  - out/tughlaq/final: the mp4, its QA and shots.json
  - out/tughlaq/characters: cast_page1-37.png, re-rendered from the final code
  - out/tughlaq/backgrounds: hall, village, school, fort_golden and fort_sunset stills
  - the thumbnails in out/brand/final
  - shorts/tughlaq docs, research, refs, voice, and audio (scripts + mix.wav)
- **Deleted:**
  - the 11 sandboxes in src/videos/tughlaq_* and src/sandboxes
  - all review and round renders
  - the render chunks, the raw mp4 and the v2_first copy
  - backups, audio stems and cache
- **Not cleared:** remotion-tmp (344 bundle folders). The safety check blocked the wildcard delete, so it is left to the user.
