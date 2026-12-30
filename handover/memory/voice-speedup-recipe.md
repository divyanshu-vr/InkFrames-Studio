---
name: voice-speedup-recipe
description: "The user's approved way to speed up their ElevenLabs AI voice (pause trim + PSOLA 1.10x), with the exact scripts"
metadata:
  node_type: memory
  type: project
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-04T11:43:34.208Z
---

The user generates narration with ElevenLabs. They can use v3 audio tags such as [playful], [scoffing], [chuckling], [pause], [whispering] and [excited]. The raw voice speaks at about 2.8 words/s, slower than the 3.4-3.8 the format needs.

**Approved recipe** (the user picked it as "PSOLA 1.10x" on 2026-11-03 and asked for it again for the next short):
1. `python scripts/voice_trim.py raw.mp3 trim.wav` trims pauses only.
2. `python -I scripts/voice_psola.py trim.wav voice.wav --tempo 1.10` runs period-deletion PSOLA via Praat/parselmouth. Its defaults are the approved recipe.
3. `scripts/transcribe.py` then makes words.json.

On 2026-11-04 I rebuilt `scripts/voice_psola.py` from the workflow logs; it reproduces the approved Diwali voice bit for bit. The original was deleted with shorts/diwali/voice/work in the cleanup.

**Why:** rubberband at 1.2x sounded "mushy" and the user rejected it.

**How to apply:**
- Use this recipe for every short.
- Ask the user to record only after the script is locked, because re-voicing forces the timing and sound to be redone.

Related: [[diwali-short-project]], [[tughlaq-short-project]].

**Over the time cap? (2026-11-08, rockets short):** the ElevenLabs take came out slow (98.8 s raw → 84.7 s after the recipe).
- `scripts/voice_gapcut.py` (new) trims pauses and breaths AFTER PSOLA, using words.json plus a -30 dB envelope with 50 ms margins. It never touches speech, and it writes remapped words.json. Reference narrators leave under 1 s of gaps longer than 0.25 s per video.
- Tested: PSOLA 1.10 + gapcut = 79.8 s; PSOLA 1.17 + gapcut = 75.0 s (3.35 w/s overall).
- The user picks by ear; 1.10 stays the approved default until they say otherwise.
- **2026-11-08: the user picked B** (PSOLA 1.17 + voice_gapcut, 75.0 s) over A (1.10 + gapcut, 79.8 s) for the rockets short.
- So they accept 1.17x when the cap needs it, and the tight gaps (reference-style) suit them.
- Default from now on: recipe → voice_gapcut. If still over the cap, raise the PSOLA tempo (≤1.17 tested and liked) and let them pick by ear.
