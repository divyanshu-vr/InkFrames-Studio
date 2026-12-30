# The Queen Had a Moustache - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, mixed by `mix.py`. No samples, no downloaded music or SFX, no borrowed melodies (no CC0 material is used, so there is nothing to credit). Voice = `public/queen/voice.wav` (LOCKED), gain only (no EQ, no compression, no pitch).

**Every time below is a WORD of the narration (word, occurrence, offset in seconds; `timeline.py`), pinned to its picture frame by `events.json`** (`picture_sync.mjs` runs the film's own scene code). The canonical words with the picture's times are `words_canon.json` (timing.ts CW: the transcript aligned to the script).

## Re-sync after a picture change (from the project root)
```
node shorts/queen/audio/picture_sync.mjs
cd shorts/queen/audio && ../../../.venv/Scripts/python.exe -I mix.py && ../../../.venv/Scripts/python.exe -I qa_audio.py
```
- **Length:** `length.json` = `{"frames": 2231, "fps": 30}` (timing.ts TOTAL = ceil((last word end + TAIL 0.25) x 30)). The mix is always exactly **74.3667 s = 2231.00 frames = 3,569,600 samples** (length.json (frames)).
- **Event times:** `events.json` maps every EVENT or MARKER name below to the absolute time (s) of its picture frame; a number moves the start (the end keeps its length), `[start, end]` sets both; multi-hit events take `name#k` (hit k) and `name#n` (the count). Keys the sound does not use are informational (`fx_*`, `lake_*`, `argue_*`, `payoff_*`, `court_*`: the scenes' raw named times).
- **picture_sync:** could not read this film's scene code (shotkit.ts: creep rates must be sorted by frame); the shutter claps, the two iris frames and every shot boundary are word-anchored times here until events.json exists.
- Overrides in use: 27 keys.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,569,600 samples = 74.3667 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |
| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |
| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space, pan) / the synthesis of every effect |
| `music.py` / `instruments.py` | the score / the synthesized instruments (harmonium, clarinet, sarangi, tabla, plucked bass, pizzicato, wood block, manjira, claps) |
| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA (`qa.json`) / spectrogram sheets (`--sheets`) |
| `picture_sync.mjs` / `events.json` / `length.json` / `words_canon.json` | picture -> sound sync / the synced times / the exact length / the words |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.3 dBTP**, LRA 3.7 LU, max momentary -7.6 LUFS, max short-term -11.4 LUFS
- Stems: voice -14.2 LUFS, music -26.1 LUFS, sfx -40.6 LUFS (master gain +2.94 dB, the same on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.3 dBTP): max gain reduction 4.23 dB (4.23 dB on speech, >1 dB on 2.12 % of speech), active (>0.1 dB) on 6.24 % of samples
- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= 4 LU in 300 ms windows; music up to 5 dB, SFX up to 3 dB): music dipped on 54.7 % of the film (mean 2.8 dB when active, max 5.0 dB), SFX on 49.7 % (max 3.0 dB)
- Stressed-word guard (voice - bed >= 8 dB and voice - SFX >= 12 dB over every stressed word, K-weighted; the bed dips under the word, never the voice): 'India' 0.00 s music -3.3 sfx +0.0, 'act' 13.37 s music -1.0 sfx +0.0, 'married' 20.83 s music -6.5 sfx +0.0, 'cook' 25.72 s music -3.7 sfx +0.0, 'delicate' 26.69 s music -0.4 sfx +0.0, 'Found' 27.95 s music -2.8 sfx +0.0, 'queen#2' 28.33 s music -8.0 sfx +0.0, 'yes' 29.22 s music -0.1 sfx +0.0, 'rupees' 30.62 s music -0.7 sfx +0.0, 'alive' 36.95 s music -2.5 sfx +0.0, 'hit' 45.95 s music -6.5 sfx +0.0, 'wife' 57.86 s music -1.2 sfx +0.0, 'stage' 62.33 s music -4.1 sfx +0.0, 'women' 63.80 s music -2.9 sfx +0.0, 'queen#3' 67.27 s music -2.2 sfx +0.0, 'chai' 70.86 s music -0.5 sfx +0.0, 'cook#4' 72.20 s music -5.8 sfx +0.0
- After the last word ends (74.10 s) the voice stem is at -40.9 dBFS RMS; the small button (harmonium G, tabla dha, bass, manjira) sits just after 'heroine.'; the bed is -12 dB under the word.

Stressed words, voice minus bed / voice minus SFX alone (K-weighted over the word, dB): 'India' +7.6 / +183.3, 'shave' +14.6 / +25.5, 'moustache' +10.6 / +28.0, 'Bombay' +15.3 / +29.9, 'Phalke' +9.0 / +37.2, 'camera' +15.9 / +36.0, 'king' +17.1 / +41.3, 'queen' +8.6 / +32.2, 'respectable' +10.2 / +18.9, 'woman' +9.4 / +14.2, 'act' +8.0 / +13.2, 'refuse' +9.5 / +181.9, 'fortune' +12.7 / +186.9, 'marry' +9.5 / +183.3, 'married' +8.8 / +14.1, 'stuck' +17.1 / +73.5, 'tea' +12.3 / +31.1, 'staring' +18.6 / +38.5, 'cook' +8.0 / +25.6, 'delicate' +8.0 / +30.4, 'Found' +8.0 / +129.1, 'queen#2' +7.2 / +166.7, 'yes' +8.0 / +181.0, 'five' +11.3 / +29.1, 'rupees' +8.0 / +29.8, 'son' +14.7 / +185.0, 'mourn' +16.8 / +182.3, 'alive' +8.0 / +28.4, 'Over' +115.2 / +115.2, 'dead' +188.3 / +188.3, 'body' +181.7 / +181.7, 'wins' +11.1 / +30.8, 'Off' +13.5 / +25.3, 'rolls' +20.6 / +37.7, 'hit' +8.0 / +35.1, 'weird' +13.4 / +26.8, 'Ramayana' +15.3 / +35.1, 'Rama' +15.8 / +39.2, 'Sita' +10.0 / +38.0, 'Wait' +13.7 / +45.5, 'what' +17.6 / +26.9, 'Indian' +16.6 / +41.0, 'double' +12.0 / +112.8, 'husband' +15.2 / +34.3, 'wife' +8.0 / +26.5, 'silent' +16.5 / +182.7, 'voice' +16.1 / +184.5, 'stage' +8.0 / +24.1, 'women' +8.0 / +33.4, 'school' +14.9 / +131.7, 'queen#3' +8.0 / +176.9, 'laughing' +39.4 / +176.1, 'chai' +8.0 / +123.6, 'cook#4' +8.0 / +171.9, 'heroine' +19.2 / +182.2

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.2 LUFS
  Loudness range:
    LRA:         3.8 LU
    Threshold: -34.3 LUFS
    LRA low:   -16.2 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.3 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section | from s | to s | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |
|---|---|---|---|---|---|---|---|---|---|---|
| hook | 0.00 | 3.45 | -13.8 | -24.6 | -36.0 | -24.5 | 10.7 | 10.7 | 7.8 | 4.2 |
| walk | 3.45 | 11.07 | -13.2 | -23.7 | -46.3 | -23.7 | 10.5 | 8.5 | 4.7 | 1.9 |
| claps | 11.07 | 13.74 | -13.9 | -27.2 | -32.2 | -26.1 | 12.2 | 11.4 | 8.8 | 3.5 |
| dancers | 13.74 | 21.41 | -13.8 | -25.9 | -38.2 | -25.9 | 12.1 | 10.7 | 6.5 | 1.5 |
| cook | 21.41 | 31.37 | -16.2 | -29.4 | -48.3 | -29.3 | 13.2 | 13.7 | 6.9 | 3.3 |
| moust | 31.37 | 35.44 | -14.6 | -28.3 | - | -28.3 | 13.7 | 12.9 | 9.1 | 6.8 |
| father | 35.44 | 39.27 | -12.6 | -26.5 | -45.1 | -26.5 | 13.8 | 11.1 | 5.3 | 2.3 |
| cups | 39.27 | 41.60 | -14.5 | -24.9 | -40.7 | -24.8 | 10.3 | 10.2 | 6.3 | 2.3 |
| roll | 41.60 | 46.28 | -13.0 | -25.0 | -44.5 | -25.0 | 12.0 | 11.5 | 8.4 | 3.1 |
| hall | 46.28 | 52.95 | -13.9 | -27.8 | -45.0 | -27.7 | 13.8 | 12.9 | 8.6 | 5.4 |
| cough | 52.95 | 53.45 | -16.9 | - | -57.2 | -57.2 | 40.3 | - | - | - |
| strip | 53.45 | 58.95 | -15.0 | -27.5 | -46.4 | -27.5 | 12.5 | 11.3 | 7.3 | 3.9 |
| silent | 58.95 | 61.84 | -15.0 | -27.6 | - | -27.6 | 12.6 | 17.0 | 5.9 | 5.2 |
| stage | 61.84 | 64.18 | -14.3 | -26.0 | -48.1 | -26.0 | 11.7 | 11.3 | 7.2 | 5.5 |
| school | 64.18 | 69.79 | -13.9 | -25.4 | -45.7 | -25.4 | 11.5 | 11.5 | 6.4 | 4.7 |
| finale | 69.79 | 74.37 | -14.9 | -25.7 | -43.8 | -25.6 | 10.7 | 10.9 | 7.2 | 5.8 |

Tightest words (voice - bed, 400 ms window): 'her.' 18.97 s 0.1 LU, 'girls.' 15.37 s 1.6 LU, 'film.' 7.43 s 2.9 LU, 'is' 36.09 s 3.2 LU, 'he's' 8.72 s 4.1 LU, 'He's' 7.94 s 4.4 LU, 'happens.' 47.43 s 4.5 LU, 'queen.' 67.27 s 4.8 LU, 'queen.' 10.70 s 4.8 LU, 'for' 29.60 s 5.0 LU, 'month.' 31.00 s 5.1 LU, 'and' 57.36 s 5.2 LU, 'got' 8.98 s 5.3 LU, 'now' 9.68 s 5.5 LU

## Music map (original score, G major with a bluesy Bb, 110 bpm two-step; harmonium, clarinet, plucked bass, tabla, wood block, manjira)
Ducking: -3 dB broadband + -2.5 dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks (keyed from the words + the measured voice energy). Music target per section, LU under the voice (after ducking): hook -9.0, walk -10.0, claps -12.0, dancers -10.0, cook -11.5, moust -13.0, father -12.5, cups -10.0, roll -9.5, hall -12.5, cough -14.0, strip -11.0, silent -11.5, stage -10.5, school -10.5, finale -8.5. Applied section gains (dB): hook -1.8, walk +0.3, claps +4.8, dancers -2.4, cook -2.0, moust -0.7, father -1.7, cups -1.8, roll +1.7, hall +1.9, cough +0.0, strip -0.4, silent -0.1, stage -0.0, school +2.8, finale -6.3.

THE CASTING MOTIF (16 eighths, 4 bars of 2/4; chords G C D G): `G4 B4 D5 - | E5 D5 B4 - | A4 Bb4 B4 D5 | D5 B4 G4 -`. Hook (harmonium, then clarinet), Found my queen, pizzicato on the film strip, a cheap school keyboard, and in full on the last line. Stops (gates on the whole music bus): the dancers' door, Over my dead body, the cough. All composed for this film.

| section | from (anchor) | s | to | s | music |
|---|---|---|---|---|---|
| hook | `start` | 0.00 | `@S_2` | 3.45 | a stab, then THE CASTING MOTIF (harmonium, clarinet) under the razor |
| walk | `@S_2` | 3.45 | `@S_4` | 11.07 | Bombay: a light walking two-step (plucked bass, block, light tabla), the clarinet lilt |
| claps | `@S_4` | 11.07 | `@S_5` | 13.74 | the shutter claps ARE the rhythm; the band is a thin pulse |
| dancers | `@S_5` | 13.74 | `@S_7` | 21.41 | the orbit swells and settles; the dancers sly sarangi lick; a stop-time sting on married |
| cook | `@S_7` | 21.41 | `@S_10` | 31.37 | soft and warm, steam: harmonium pad; the motif returns on Found my queen; coins |
| moust | `@S_10` | 31.37 | `@S_11` | 35.44 | pensive: the problem of the moustache |
| father | `@S_11` | 35.44 | `@S_12` | 39.27 | the father: a pompous low harmonium bass + tabla dagga; a full STOP for Over my dead body |
| cups | `@S_12` | 39.27 | `@S_13` | 41.60 | the cups montage, quicker: double-time block and tabla |
| roll | `@S_13` | 41.60 | `@S_14` | 46.28 | a shing on the swipe, a lift on The camera rolls, the band swells to hit |
| hall | `@S_14` | 46.28 | `@COUGH0` | 52.95 | the hall: harmonium + tabla as if played live under the screen |
| cough | `@COUGH0` | 52.95 | `@SITA` | 53.45 | THE COUGH: music out; a comic sting lands on Sita |
| strip | `@SITA` | 53.45 | `@S_17` | 58.95 | the pizzicato motif on the film strip, a projector tick |
| silent | `@S_17` | 58.95 | `@S_18` | 61.84 | silent films: gentle; one big sad chord on voice |
| stage | `@S_18` | 61.84 | `@S_19` | 64.18 | the footlights, a stage tune |
| school | `@S_19` | 64.18 | `@S_20` | 69.79 | the motif on a cheap school keyboard, claps |
| finale | `@S_20` | 69.79 | `end` | 74.37 | THE MOTIF IN FULL, a button on heroine; loops into the hook |

Tempo grids (from word markers; a new take or an events.json re-sync re-times them):

- hook: beat 0 = 0.000 s (frame 0.0), 0.5455 s/beat = 110.0 bpm
- walk: beat 0 = 3.452 s (frame 103.6), 0.5455 s/beat = 110.0 bpm
- dancers: beat 0 = 13.736 s (frame 412.1), 0.5455 s/beat = 110.0 bpm
- cook: beat 0 = 21.414 s (frame 642.4), 0.5455 s/beat = 110.0 bpm
- found: beat 0 = 27.898 s (frame 836.9), 0.5455 s/beat = 110.0 bpm
- father: beat 0 = 35.442 s (frame 1063.3), 0.5455 s/beat = 110.0 bpm
- cups: beat 0 = 39.266 s (frame 1178.0), 0.5455 s/beat = 110.0 bpm
- roll: beat 0 = 41.596 s (frame 1247.9), 0.5455 s/beat = 110.0 bpm
- hall: beat 0 = 46.278 s (frame 1388.3), 0.5455 s/beat = 110.0 bpm
- strip: beat 0 = 54.167 s (frame 1625.0), 0.5455 s/beat = 110.0 bpm
- stage: beat 0 = 61.836 s (frame 1855.1), 0.5455 s/beat = 110.0 bpm
- school: beat 0 = 64.180 s (frame 1925.4), 0.5455 s/beat = 110.0 bpm
- finale: beat 0 = 69.794 s (frame 2093.8), 0.5455 s/beat = 110.0 bpm

Music rides (dB): 2.01-3.34 s -2.0; 20.79-21.25 s -3.0; 27.86-28.57 s -2.0; 53.41-54.01 s -3.5; 60.71-61.05 s -4.0; 73.64-74.37 s -12.0

| time s | frame | music cue |
|---|---|---|
| 0.00 | 0 | HOOK (110 bpm, G): a harmonium stab with a tabla dha, then THE CASTING MOTIF: harmonium bars 1-2, clarinet bars 3-4 |
| 3.27 | 98 | BOMBAY (shots 2-3): plucked bass oom-pah, off-beat harmonium, wood block, light tabla; the clarinet's walking tune |
| 11.07 | 332 | SHUTTER CLAPS (shot 4): the claps (SFX) are the rhythm; a bass pulse and one soft harmonium chord per bar |
| 13.74 | 412 | THE ORBIT (shot 5): a swelling harmonium pad, keherwa tabla, two sly sarangi licks; the swell settles |
| 20.83 | 625 | ALREADY MARRIED: a stop-time sting (minor chord, tabla dhin), then a full stop until the restaurant |
| 21.41 | 642 | THE KITCHEN (shot 7): soft and warm, one harmonium chord a bar, a ghosted tabla, the kettle (SFX) steams |
| 27.90 | 837 | FOUND MY QUEEN: THE CASTING MOTIF returns (harmonium, then clarinet) over a light two-step |
| 31.37 | 941 | THE MOUSTACHE PROBLEM (shot 10): pensive, an Em pad with a falling clarinet line |
| 35.44 | 1063 | THE FATHER (shot 11): a pompous low harmonium march and tabla dagga |
| 38.05 | 1141 | OVER MY DEAD BODY: a full STOP on the whole bed until the cups |
| 39.27 | 1178 | THE CUPS MONTAGE (shot 12): quicker, sixteenth tabla, the bass walks |
| 43.00 | 1290 | THE CAMERA ROLLS: a swelling chord and a rising harmonium scale lift to the hit |
| 45.95 | 1378 | THE HIT: a big G stab with tabla dha |
| 46.28 | 1388 | THE HALL (shots 14-15): harmonium and tabla only, as if played live under the screen |
| 52.95 | 1588 | THE COUGH: the whole music bus drops out until the cough ends |
| 53.45 | 1603 | SITA: a comic sting (a clarinet slide down, a pizzicato, a tabla dha); only small splutters (SFX) follow |
| 54.17 | 1625 | THE FILM STRIP (shot 16): the motif, pizzicato, over a soft bass and wood block; the projector ticks (SFX) |
| 58.95 | 1769 | SILENT FILMS (shot 17): gentle, an Em pad |
| 60.75 | 1822 | VOICE: one big sad harmonium chord (G minor, low reed) with a held clarinet Bb |
| 61.84 | 1855 | THE STAGE (shot 18): a perky stage tune on the motif's first half; the footlights fizz (SFX) |
| 64.18 | 1925 | THE BOYS' SCHOOL (shot 19): the motif on a thin school keyboard, backbeat claps; the parents clap (SFX) |
| 69.79 | 2094 | THE FINALE (shot 20): THE MOTIF IN FULL (harmonium and clarinet) over the full band |
| 73.74 | 2212 | 'heroine.': the bed dips 12 dB under the last word (mix.py DIPS) |
| 74.10 | 2223 | THE BUTTON on the last chord (harmonium G, tabla dha, bass, manjira); the film loops into the hook stab |

## Shot boundaries and markers (overridable by name in events.json)
| marker | s | frame | default anchor | words | meaning |
|---|---|---|---|---|---|
| `IRIS1` **[events.json]** | 3.433 | 103.0 | `iris 1` |  | the opening iris (f 103) |
| `S_2` | 3.452 | 103.6 | `("bombay", 1, -0.10)` | his moustache. [Bombay,] 1912. Dadasaheb | shot 2: Bombay 1912 |
| `S_4` **[events.json]** | 11.067 | 332.0 | `("but", 1, -0.05)` | a queen. [But] back then, | shot 4: the shutter claps (line 4) |
| `S_5` | 13.736 | 412.1 | `("so", 1, -0.05)` | woman act. [So] he asks | shot 5: the orbit, the dancing girls |
| `MARRIED` | 20.832 | 625.0 | `("married", 1, +0.00)` | is already [married.] Stuck, he | already married: the door, the stop-time sting |
| `S_7` | 21.414 | 642.4 | `("stuck", 1, -0.05)` | already married. [Stuck,] he stops | shot 7: the restaurant, the cook |
| `FOUND` | 27.898 | 836.9 | `("found", 1, -0.05)` | delicate hands. [Found] my queen. | Found my queen: the motif again |
| `S_9` | 40.726 | 1221.8 | `("the", 3, -0.05)` | and wins [the] father over. | shot 9: the cook says yes |
| `S_10` **[events.json]** | 31.367 | 941.0 | `("but", 3, -0.05)` | a month. [But] he won't | shot 10: the moustache problem |
| `S_11` | 35.442 | 1063.3 | `("and", 1, -0.05)` | his father. [And] his father | shot 11: the father |
| `OVER` | 38.046 | 1141.4 | `("over", 1, -0.05)` | alive. Shave? [Over] my dead | Over my dead body: the full stop |
| `BODY_E` | 39.036 | 1171.1 | `("body", 1, +0.00 "e")` | my dead [body.] So Phalke (end) | end of body. |
| `S_12` | 39.266 | 1178.0 | `("so", 2, -0.05)` | dead body. [So] Phalke sits | shot 12: the cups montage |
| `S_13` | 41.596 | 1247.9 | `("off", 2, -0.10)` | father over. [Off] comes the | shot 13: the swipe |
| `HIT` | 45.948 | 1378.4 | `("hit", 1, +0.00)` | is a [hit.] Then something | a hit: the gasp and claps |
| `S_14` | 46.278 | 1388.3 | `("then", 3, -0.05)` | a hit. [Then] something weird | shot 14: the cinema hall |
| `COUGH0` | 52.950 | 1588.5 | `cough` |  | the cough starts (in the voice): music and effects stop |
| `COUGH1` | 53.420 | 1602.6 | `cough end` |  | the cough ends |
| `SITA` | 53.448 | 1603.4 | `("sita", 1, +0.00)` | Rama and [Sita.] Wait, what? | Sita: the comic sting |
| `S_16` **[events.json]** | 54.167 | 1625.0 | `("indian", 1, -0.05)` | Wait, what? [Indian] cinema's first | shot 16: the film strip |
| `S_17` | 58.954 | 1768.6 | `("you", 1, -0.05)` | One man. [You] see, films | shot 17: silent films |
| `VOICE` | 60.746 | 1822.4 | `("voice", 1, +0.00)` | So no [voice] gave him | voice: one big sad chord |
| `S_18` | 61.836 | 1855.1 | `("on", 1, -0.05)` | away. And [on] India's stage, | shot 18: the stage |
| `S_19` | 64.180 | 1925.4 | `("ever", 1, -0.05)` | the women. [Ever] been to | shot 19: the boys school |
| `IRIS2` **[events.json]** | 69.667 | 2090.0 | `iris 2` |  | the closing iris (f 2090) |
| `S_20` | 69.794 | 2093.8 | `("so", 4, -0.05)` | nobody's laughing. [So] next time | shot 20: the finale |
| `LAST` | 73.736 | 2212.1 | `("heroine", 2, +0.00)` | India's next [heroine.] | the last word heroine. (bed -12 dB under it) |
| `LAST_E` | 74.096 | 2222.9 | `("heroine", 2, +0.00 "e")` | India's next [heroine.] (end) | end of the last word: the button |

## SFX events (every cue: time, anchor, level)
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.8 LUFS integrated). Hits = the picture's hit list.

| # | event | s | frame | end s | hits | default anchor | words | what | naive LU | applied LU | mix LUFS | space |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `razor` | 1.940 | 58 |  |  | `("shave", 1, -0.12)` | had to [shave] off his | the barber razor drawn: a bright metallic shing | -12 | -18.0 | -31.8 | room |
| 2 | `mous_hook` | 3.100 | 93 |  |  | `("moustache", 1, +0.40)` | off his [moustache.] Bombay, 1912. | the moustache soft pop and float away | -22 | -28.0 | -41.8 | room |
| 3 | `amb_street` (bed) | 3.202 | 96 | 14.036 |  | `("bombay", 1, -0.35)` | his moustache. [Bombay,] 1912. Dadasaheb | Bombay 1912: crowd, crows, a far tram bell, bullock-cart bells, a vendor call, a faint sea | -33 | -33.0 | -46.8 | street |
| 4 | `iris1` **[events.json]** | 3.433 | 103 |  |  | `@IRIS1` |  | the opening iris: a soft whup | -17 | -23.0 | -36.8 | room |
| 5 | `crank_a` (bed) | 6.026 | 181 | 7.938 |  | `("shooting", 1, +0.00)` | Phalke is [shooting] India's first | the hand-cranked camera ticks over Phalke first film | -36 | -36.0 | -49.8 | room |
| 6 | `shutters` **[events.json]** | 11.284 | 339 |  | 6: 11.53, 12.03, 12.47, 12.83, 13.23, 13.47 | `("but", 1, +0.15)` | a queen. [But] back then, | six shutter claps, one per woman pull (the rhythm of the shot) | -10 | -16.0 | -29.8 | room |
| 7 | `swish` | 12.200 | 366 |  |  | `curtain` |  | a curtain swish (picture frame 366) | -25 | -31.0 | -44.8 | room |
| 8 | `yank` | 12.367 | 371 |  |  | `girl` |  | the little girl yanked back from a sill (frame 371) | -26 | -32.0 | -45.8 | room |
| 9 | `steps` | 19.533 | 586 | 20.100 |  | `wife steps` |  | the wifes footsteps to the dancers door (picture frames 586-603) | -26 | -32.0 | -45.8 | room |
| 10 | `door` **[events.json]** | 20.933 | 628 |  |  | `("married", 1, +0.12)` | is already [married.] Stuck, he | the dancers door shuts on married | -13 | -19.0 | -32.8 | room |
| 11 | `tin_lid` | 22.376 | 671 |  |  | `("stops", 1, +0.30)` | Stuck, he [stops] at a | the tea tin lid snaps | -22 | -28.0 | -41.8 | room |
| 12 | `kettle` (bed) | 22.816 | 684 | 27.648 |  | `("tea", 1, -0.30)` | restaurant for [tea.] But he | the kettle steam, soft, behind the staring | -38 | -38.0 | -51.8 | room |
| 13 | `coins` **[events.json]** | 29.470 | 884 |  | 5: 29.87, 30.03, 30.20, 30.37, 30.53 | `("yes", 1, +0.25)` | cook says [yes] for five | five coin clinks, 0.15 s apart, on five | -21 | -27.0 | -40.8 | room |
| 14 | `bubble_pop` | 36.767 | 1103 |  |  | `bubble` |  | the fathers stick pops the picture bubble (frame 1103) | -21 | -27.0 | -40.8 | room |
| 15 | `cup_set` | 39.926 | 1198 |  |  | `("sits", 1, +0.15)` | So Phalke [sits] down and | a cup set down | -19 | -25.0 | -38.8 | room |
| 16 | `cups_stack` | 40.186 | 1206 |  | 3: 40.19, 40.74, 40.83 | `("down", 1, +0.15)` | Phalke sits [down] and wins | cups stacking | -19 | -25.0 | -38.8 | room |
| 17 | `knee` | 41.133 | 1234 |  |  | `knee` |  | the fathers knee slap (frames 1232-1240) | -25 | -31.0 | -44.8 | room |
| 18 | `swipe` **[events.json]** | 41.667 | 1250 |  |  | `("off", 2, -0.05)` | father over. [Off] comes the | the razor shing on the swipe | -14 | -20.0 | -33.8 | room |
| 19 | `mous_pop` **[events.json]** | 41.733 | 1252 |  |  | `("comes", 1, +0.20)` | over. Off [comes] the moustache. | the moustache soft pop and float | -23 | -29.0 | -42.8 | room |
| 20 | `crank_b` (bed) **[events.json]** | 42.867 | 1286 | 43.767 |  | `("camera", 2, +0.35)` | moustache. The [camera] rolls. And | The camera rolls: the crank ticks | -36 | -36.0 | -49.8 | room |
| 21 | `gasp` | 45.948 | 1378 |  |  | `("hit", 1, +0.00)` | is a [hit.] Then something | the audience gasp on hit | -22 | -28.0 | -41.8 | hall |
| 22 | `amb_hall` (bed) | 46.028 | 1381 | 52.850 |  | `("then", 3, -0.30)` | a hit. [Then] something weird | the hall: murmurs and the projector whirr, stopping before the cough | -33 | -33.0 | -46.8 | hall |
| 23 | `claps_hit` | 46.248 | 1387 |  |  | `("hit", 1, +0.30)` | is a [hit.] Then something | the audience claps | -20 | -26.0 | -39.8 | hall |
| 24 | `flower` **[events.json]** | 46.450 | 1394 |  |  | `("man", 1, +0.40)` | wife. One [man.] You see, | a flower thud at the screen | -22 | -28.0 | -41.8 | hall |
| 25 | `thumps` | 53.010 | 1590 |  | 3: 53.01, 53.17, 53.33 | `thumps` |  | the neighbours three soft back-thumps after the cough burst | -27 | -33.0 | -46.8 | hall |
| 26 | `amb_hall2` | 53.848 | 1615 | 54.228 |  | `("sita", 1, +0.40)` | Rama and [Sita.] Wait, what? | the hall again after the cough: a few stifled splutters | -26 | -32.0 | -45.8 | hall |
| 27 | `strip` **[events.json]** | 55.988 | 1680 |  | 4: 54.48, 56.65, 57.27, 58.06 | `("first", 3, +0.00)` | Indian cinema's [first] double role. | the film strip ticks | -23 | -29.0 | -42.8 | room |
| 28 | `footlights` (bed) | 61.886 | 1857 | 64.180 |  | `("on", 1, +0.00)` | away. And [on] India's stage, | the footlights soft fizz | -40 | -40.0 | -53.8 | hall |
| 29 | `roller` **[events.json]** | 62.263 | 1868 |  |  | `("stage", 1, -0.10)` | on India's [stage,] men had | the screen roller rattle on stage | -24 | -30.0 | -43.8 | hall |
| 30 | `beep` | 67.770 | 2033 |  |  | `("queen", 3, +0.50)` | plays the [queen.] And by | a parent phone-camera beep | -23 | -29.0 | -42.8 | room |
| 31 | `claps19` | 69.552 | 2087 |  |  | `("laughing", 1, +0.35)` | two, nobody's [laughing.] So next | the parents claps | -22 | -28.0 | -41.8 | room |
| 32 | `iris2` **[events.json]** | 69.667 | 2090 |  |  | `@IRIS2` |  | the closing iris: a soft whup | -17 | -23.0 | -36.8 | room |

Signature sounds: the razor shing and the moustache pop (`razor`, `mous_hook`, `swipe`, `mous_pop`); the camera crank beds (`crank_a`, `crank_b`); the six shutter claps (`shutters`); the iris whups (`iris1`, `iris2`); the splutter after the cough (`amb_hall2`); the projector ticks on the film strip (`strip`); the school beep and the parents' claps (`beep`, `claps19`).

Not an SFX event (in the voice): every spoken line, and the cough itself (the voice's own sound; the music and SFX are out for it).

## Timeline warnings
- words_canon.json missing (run picture_sync.mjs): using the raw transcript
