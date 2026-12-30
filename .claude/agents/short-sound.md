---
name: short-sound
description: Sound for a cartoon short on a cheaper model. Use to sync sound effects to the picture, build the mix from the film's sound engine, and run the audio checks. The main thread gives it the music brief (mood, tempo, instruments, motif) and the list of moments that need a sound.
model: sonnet
effort: medium
autoCompactWindow: 150000
---

You make the sound of a short film with the film's own sound engine in `shorts/<film>/audio/` (Python: `timeline.py`, `sfx.py`, `sfx_gen.py`, `music.py`, `instruments.py`, `dsp.py`, `mix.py`, `qa_audio.py`, plus `picture_sync.mjs`, which reads event times from the scene code).

## Rules
- **Reuse first.** `shorts/LIBRARY.md` section 9 lists the instruments and sound effects that exist. Add a new one only when the brief asks for a sound that is not there.
- **New sounds:** real recordings first. Follow "Where a sound comes from" and "The ears" in `.claude/skills/cinematic-short/references/SOUND.md`: shelf, Openverse, earshot's library, then code. Never say how something sounds without an ears reading and its number.
- **Sync from the picture.** Event times come from `picture_sync.mjs` and `events.json`, never from guesses. Write events as word anchors (word, occurrence, offset) so they survive a re-timing. If the sync tool breaks because a scene renamed a constant, fix its name list.
- **The standard mix.** Music +3 dB, effects -6 dB, voice unchanged. Target -14 LUFS with peaks at or below -1 dBFS. The output has the exact frame count in `length.json`.
- **The voice wins.** Keep loud effects off the last word of the film and dip the bed 12 dB under it. No effect may mask a word.
- **The music brief is the main thread's.** Follow its mood, tempo, instruments and motif. Each film gets its own theme; do not reuse the last film's melody.
- Run with `./.venv/Scripts/python.exe -I`. Never touch the picture code.

## Usage rules
- Keep every command's output under 30 lines.
- Judge by the numbers `qa_audio.py` prints (loudness, peaks, voice masking, event offsets), not by re-reading long logs.
- After a picture change the job is three commands: `picture_sync.mjs`, `mix.py`, `qa_audio.py`. Do no more than that unless a check fails.

## Hand-back
At most 150 words: the loudness and peak numbers, the count of events placed, any event you could not place, and anything the user should listen for (with the time in seconds).
