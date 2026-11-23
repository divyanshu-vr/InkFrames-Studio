# Voice LOCKED 2026-11-13
- **Source:** voice.mp3 (the user's ElevenLabs take, 92.68 s, script v1, 244 words).
- **Chain (the approved recipe):**
  1. `scripts/voice_trim.py` → voice_trim.wav (84.69 s; pauses only)
  2. `scripts/voice_psola.py --tempo 1.10` → work/voice_psola110.wav (77.00 s)
  3. `scripts/transcribe.py` → work/words_psola110.json
  4. `scripts/voice_gapcut.py --db -30 --keep "Wait,=0.38;Give=0.28;No=0.26;And=0.34;Aha!=0.26;are=0.22"` → work/voice_110_tight.wav (73.89 s)
- **Final: voice.wav, 73.89 s (3.31 words/s); words.json** (245 tokens, times remapped exactly by the gap cutter). Under the 75 s cap at the default 1.10 tempo, so 1.17 was not needed.
- **Copy for the engine:** public/birbal/voice.wav.
- **ASR notes** (align to the canonical script text in SCRIPT.md for captions):
  - "ten" is heard as "10".
  - "ice-cold" and "far-off" come as two tokens each ("ice", "-cold"; "far", "-off").
  - The last line is heard as "are you cooking Birbal kichdi?": "ki" is swallowed into "Birbal" (0.40 s), and "khichdi" is spelled "kichdi". Earlier, "khichdi" (line 8) is heard correctly.
  - Low-confidence tokens: "10", "and" (line 1), "but", "The", "dal.", "and" (line 18), "are", "Birbal", "kichdi?".
- **Longest pauses left on purpose:** before "And to this day" (0.76 s, the jump to today) and before "Birbal!" (0.53 s, the cut to the argument).
