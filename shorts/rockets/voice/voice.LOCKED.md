# Voice LOCKED 2026-11-08 (user picked version B)
- **Source:** voice.mp3 (ElevenLabs take, 98.8 s, script v3 tagged version).
- **Chain:**
  1. scripts/voice_trim.py → voice_trim.wav (93.2 s)
  2. scripts/voice_psola.py --tempo 1.17 → work/voice_psola117.wav (79.6 s)
  3. transcribe → work/words_psola117.json
  4. scripts/voice_gapcut.py --db -30 --keep "Wait,=0.38;Light=0.28;Hide=0.28;Not=0.3" → voice.wav (= voice_117_tight.wav)
- **Final: voice.wav, 75.01 s; words.json** (252 words, remapped times; 236/252 within one frame of a fresh ASR pass).
- **Copy for the engine:** public/rockets/voice.wav.
- **Rejected alternative A** (PSOLA 1.10 + gapcut, 79.8 s) is in work/.
- **ASR notes:** "Light them." is heard as "Hide them" (p 0.70), "Pollilur" as "Polilur", and numbers come out as digits. Align to the canonical script text (SCRIPT.md v3) for captions.
