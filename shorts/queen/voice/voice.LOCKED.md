# Voice LOCKED 2026-11-23
- **Source:** voice.mp3 (the user's ElevenLabs take, 94.28 s, script v3.1, 246 words, with an added cough between "and" and "Sita").
- **Chain (the approved recipe):**
  1. `scripts/voice_trim.py` → voice_trim.wav (85.46 s; pauses only)
  2. `scripts/voice_psola.py --tempo 1.10` → work/voice_psola110.wav (77.69 s)
  3. `scripts/transcribe.py` → work/words_psola110.json; hand fix → work/words_psola110_fix.json ("and" 55.06-55.32, "Sita." 55.92-56.48: the ASR had folded the cough into "Sita")
  4. `scripts/voice_gapcut.py --db -30 --keep "Sita.=0.60;Wait,=0.30;Found=0.40;Phalke=0.36;Shave?=0.30;Over=0.22;One=0.24;Then=0.28;So=0.30;Ever=0.24"` → work/voice_110_tight.wav (74.33 s)
- **Final: voice.wav, 74.33 s (3.31 words/s); words.json** (246 tokens). Under the 75 s cap at the default 1.10 tempo.
- **THE COUGH** (a sound, not a word; no caption): about 52.95-53.42 s in voice.wav, two dry bursts at 52.97 and 53.29, between "and" (52.59-52.85) and "Sita." (53.45-54.01). Picture: the audience coughs/chokes; the actor never coughs.
- **ASR notes** (align to the canonical script text in SCRIPT.md for captions):
  - Years come as digits: "1912.", "1913,".
  - Line 3 is heard as one sentence with commas ("He's got a camera, he's got a king, now he needs a queen.").
  - Line 14 is heard as "...a Ramayana story. And the same cook plays Rama and Sita." The ellipsis in the script is the pause after "Rama".
  - "Wait, what?" and "Indian" overlap in ASR time (57.02/57.18 before the cut); check the caption split there.
  - Low-confidence tokens: "Bombay," "he" "pay" "Slim," "for" "five" "Sita."
