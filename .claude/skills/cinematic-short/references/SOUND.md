# Sound: half of the movie, and most of the human

Three voices, in this order of loudness: **the person speaking**, **the bodies on screen**, **the place**. Music comes last.

## The speaking voice

The user makes the voice with their own AI voice in ElevenLabs. What makes it sound like a person is mostly in what we ask for and what we leave in.

- **One storyteller who was there.** Close to the microphone, talking to one person, not announcing.
- **Write breath into the script:** short sentences, a full stop where a person would breathe, a line break before the turn. Commas do not make pauses; full stops do.
- **Uneven speed.** Slow down for the line that matters. A pause of 0.5 to 0.8 s before it is worth more than any emphasis.
- **Keep the breaths.** Trim long gaps with `voice_trim.py` and leave `voice_gapcut.py` alone in this style: it removes breaths, and the voice turns into a machine.
- **Speed-up:** LIGHT stories use the approved recipe (`voice_psola.py --tempo 1.10`). For GRAVE stories start at 1.0 and let the user decide by ear.
- Two or three takes of the hook and the last line, then the user chooses.

Then `words.json` (speech-to-text with word times, spelling corrected by hand) and `scripts/voice_visemes.py voice.wav words.json src/videos/<film>/visemes.json`. Captions appear by themselves, a speaker gets `vis: says`, and every cut and gesture is written with `at("word")` from `voice.ts`.

## Where a sound comes from

Take the first source that passes the ears:

1. **The shelf**, recordings the studio already has: `scripts/sounds.py have`.
2. **Openverse**, real recordings in the public domain (no credit needed):
   `scripts/sounds.py listen "door knob" "a metal door knob turning with a click"`. The first words search, the second say what it must **sound** like. It downloads the best eight, listens, and ranks them; `keep` puts one on the shelf with its source and licence. **Ten searches a day**, so use two or three broad words, and plan all the film's searches as one list first.
3. **earshot's library**, 922 ready designs: `scripts/ears.py sounds --search "gravel step"`, then `scripts/ears.py make "a boot on gravel" -o step.wav`. For something with several parts: `scripts/ears.py build`.
4. **Our own code** in `sound.py`: for a sound that must follow the picture's numbers (the passing train's distance and pitch), and for what the first three do not have.

Openverse does not promise that a licence is right. Open the `page` in `shorts/sounds/sounds.json` once for every recording that goes into a published film. For a real event (`series-script`), never use a recording of the event itself or of its victims.

## The ears

You cannot hear. `earshot` can, so **every sentence about how something sounds carries a reading and its number**; without one, say "not checked".

```
./.venv/Scripts/python.exe shorts/cine/audio/sound.py solo
./.venv/Scripts/python.exe scripts/hear_film.py shorts/cine/audio/solo out/cine/film.mp4 shorts/cine/audio/cues.json out/cine/hear.png
```

- `z` is how well a sound fits its description: 3 and more strong, 2.5 plausible, 2 weak, under 2 it is heard as something else. `real` says recorded (.77 and more) or made by code (under .17).
- Read the recording's title too: a dog panting scored 6.0 as "a child panting".
- Judge each sound **alone**. In a busy mix the names it reports are hints only.
- Write descriptions of the sound ("bare feet running on stone"), never of its job ("the boy arrives").
- `!` means replace it, from the top of the list above. Two tries per sound, then report it.
- The ears know what a sound **is**. Whether it is beautiful, sad or too much is the user's call.

New computer: `./.venv/Scripts/python.exe scripts/ears.py setup`, once.

## Placing a sound

- A hit, a step, a click: its **loudest moment** on the picture's moment, or up to 20 ms later. The loudest moment is rarely the start of a recording.
- A breath, a rustle, a rush of air: the place where it **arrives** (gets loud fast), not its loudest point, which can be late.
- A rise ends **just before** the hit, with 0.15 to 0.25 s of nothing between.
- Two equal recordings in a row sound like a machine: vary the cut, the pitch by a few percent, and the level.
- Under a voice: cut the lows (below about 400 Hz) of a sound that lies on a word, or move it into the pause.
- Give silence a floor. Except at the black, the place is always faintly there; pure digital silence sounds like a fault.

## The bodies: foley

A drawn figure becomes a person when you can hear it. Every one of these exists in `shorts/cine/audio/sound.py`:

| Layer | What it is | When |
|---|---|---|
| `breath` | in and out, moving with the clouds in cold air | effort, fear, relief, and always in a CU without speech |
| `bare`, `boot` | one sound per foot landing, from the skeleton itself | whenever feet can be heard, even off screen |
| `cloth` | sleeve and coat | 3 frames before every big gesture; quiet |
| `handle`, paper, knob | the thing in their hand | at the touch, not after it |
| `gasp` | one short breath in | on the discovery, before the face changes |

`cine-check` writes `cues.json` from the film's own numbers: the frame, the distance and the side of every foot landing, breath and touch, as the camera hears it. Change the picture, run the check, run the sound: they stay together.

## The place

- **Distance is three things:** quieter, duller, more echo. `hear(sound, frame, dist, side)` does all three.
- One quiet bed for the place (wind, insects, water, a far crowd) plus **one sound that stops** just before something bad happens. In the proof film the crickets stop before anyone hears the train.
- A big thing arrives in the ground first: rails sing, glass trembles, dust falls. Then we see it.
- A passing machine bends in pitch as it goes by.

## Music and silence

- Under a voice, music is one held breath: a drone, one instrument, a few notes. A sarangi or a voice carries grief; drums carry time.
- **Silence is the loudest cue.** Cut everything on the frame of the black and leave one low hit with a long tail.
- Before the turn, take sounds away instead of adding them.

## Mix

- Loudness -14 LUFS, peak under -1 dB.
- The quiet scenes really are quieter: in the proof film the train is 12 dB above the reading scene (`sound.py` prints both levels and stops under 9).
- With a voice: voice first, foley 8 to 12 dB under it, place 18 to 24 dB under it, music where it is felt and not noticed. These are starting values; the user's ear decides.
- No cue without a sound: `sound.py` stops with an error if the picture sends one it does not know.
- **The proof film's sound still fails the ears** (2026-12-30, each sound alone): 14 of 16 code-made sounds score under 2.5; only the whistle (5.0) and crickets (3.8) pass. Real recordings scored 5.4 for the train and about 6 for breath. Steps, breath, cloth and paper made by code are placeholders: replace them from the shelf or Openverse. Results and best candidates: `handover/NEXT.md`.
