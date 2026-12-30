---
name: diwali-short-project
description: "Diwali \"five answers\" cartoon-3D short: deadline Nov 7 2026, user's style decisions (gods with full expressions, full captions, user-supplied AI voice), files in shorts/diwali/"
metadata:
  node_type: memory
  type: project
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-04T11:22:06.619Z
---

First short in the channel ([[user-indian-mythology-shorts]]): "Why Do We Really Celebrate Diwali?", built with the cartoon-3d-short skill. Must be **posted by Sat 7 Nov 2026**; Diwali/Lakshmi Puja is Sun 8 Nov 2026.

User decisions (2026-11-03):
- Gods and heroes get **full cartoon faces and expressions**.
- **Full word-by-word captions**, which overrides the skill's "no captions" rule for this channel.
- The voice comes from the user's own AI voice tool. I make words.json (Whisper locally if the tool has no timestamps).
- Script includes my twist ending (Jain: Mahavira's nirvana and 18 kings; Sikh: Bandi Chhor Divas, 52 kings and 52 tassels). The callback is "you might get seven answers".

My call, stated to the user: Guru Hargobind is never depicted (Sikh norm), only his cloak and a light.

Files: `shorts/diwali/SCRIPT.md` (facts, sources, script, visual plan), `shorts/diwali/ASSETS.md`, `refs/`, `voice/`. Kenney packs in `assets/kenney/` (see [[kenney-3d-assets-source]]).

State on 2026-11-03 evening:
- The user's AI voice was tightened 85.8 → 66.3 s (scripts/voice_tighten.py, rubberband 1.2x, pauses 0.2/0.1 s). words.json comes from scripts/transcribe.py (faster-whisper). TOTAL = 2000 frames.
- Engine: src/videos/diwali/. It holds 10 sets (sets/types.ts contract), lamps.ts (instanced diyas with HDR flames), GLOW lamp lighting in shade/cardshade, and night/dawn/cosmic lights.
- The composition is DiwaliShort, plus DiwaliPreview (set preview) and CastSheet.
- 5 build agents run in sandboxes src/videos/diwali_{char,water,street,palace} plus SOUND in shorts/diwali/audio/. Merge with scripts/diwali_sandbox.py; stills with scripts/diwali-still.mjs. The shared brief is shorts/diwali/BRIEF.md.

State on 2026-11-03 ~19:20:
- All 5 build agents finished and merged into main: CHAR, WATER, STREET, PALACE+fxin, SOUND (shorts/diwali/audio/mix.wav, -14 LUFS; re-run `cd shorts/diwali/audio && ../../../.venv/Scripts/python.exe mix.py --sheets` after any voice change).
- The user rejected the 1.2x rubberband voice as "mushy". On 2026-11-03 ~19:50 they CHOSE the PSOLA 1.10x voice (cand/psola_pscut_110.wav, 72.3 s; the voice-restretch workflow's period-deletion PSOLA).
  - It is now voice.wav, public/diwali/voice.wav and words.json; TOTAL = 2180 frames.
  - Fallbacks: voice_trim.wav (pauses only, 79.6 s, words_trim.json); the rejected take is kept as *_rb120_rejected.*.
- To switch voices: put the voice in voice.wav (and public/diwali/voice.wav), write words.json with the canonical text (words_trim.json is ready for voice_trim). story.ts frames warp via F(); TOTAL comes from the last word; then re-run the audio.
- Staging lives in stage.ts. Engine notes: per-cut sun segments with key `sun` overrides, per-card head zone (headV), MAXG 20 with rank fade, set LRU eviction of 2.
- White frames under GPU contention are transient (GL error 1282); short_qa catches them.

DELIVERED 2026-11-03 ~23:25: out/diwali/final/diwali_final_2k.mp4 (1440x2560, 72.7 s, QA clean).
- The user approved it as-is.
- Channel brand: "Ink Frames", handle @TheInkFrames.
- Brand art: src/videos/brand/Brand.tsx (BrandPfp, BrandBanner, Fredoka font); exports in out/brand/final/.
- For 2K renders use `--scale 1.3333333333333333` (1.3333 gives a non-integer height).

**CLEANED UP 2026-11-04 at the user's request.** Only these were kept:
- **Outputs:** out/diwali/final (the mp4, qa sheets, shots.json) and out/brand/final.
- **Sources:**
  - shorts/diwali: SCRIPT, ASSETS, BRIEF, refs, audio scripts plus mix.wav; voice/voice.mp3 (the original), voice.wav (PSOLA) and words.json.
  - Engine code: src/videos/diwali, public/diwali, scripts.
- **Characters:** all of them are kept as code (toon.ts, toonbase.ts, gods.ts, people.ts, dress.ts, cast.ts, sheet.ts).
  - Picture sheets: out/diwali/characters/cast_page1-13.png. Re-render with `npx remotion still src/index.ts CastSheet <png> --props='{"page":N,"cols":5,"rows":4}'`.
  - The user cares about keeping the characters; never delete them.
- **Deleted:** sandboxes, review renders, voice candidates and work files, stems, backups, remotion-tmp bundles. Any paths above that point to them are gone.

**Why:** a fixed festival deadline and a scope much bigger than the bridge template (about 11 sets and 20 characters).
**How to apply:** use the hub-and-spoke set reuse, and drop or merge scenes rather than ship rough ones. Next shorts in line are "I Am Gandiva", then the "Sanjaya Live — Day N" series.
