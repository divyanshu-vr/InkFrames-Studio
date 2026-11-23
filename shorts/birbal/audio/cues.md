# Birbal's Khichdi - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, mixed by `mix.py`. No samples, no downloaded music or SFX, no borrowed melodies (no CC0 material is used, so there is nothing to credit). Voice = `public/birbal/voice.wav` (LOCKED), gain only (no EQ, no compression, no pitch).

**Every time below is a WORD of the narration (word, occurrence, offset in seconds; `timeline.py`), pinned to its picture frame by `events.json`** (`picture_sync.mjs` runs the film's own scene code). The canonical words with the picture's times are `words_canon.json` (timing.ts CW: the transcript aligned to the script).

## Re-sync after a picture change (from the project root)
```
node shorts/birbal/audio/picture_sync.mjs
cd shorts/birbal/audio && ../../../.venv/Scripts/python.exe -I mix.py && ../../../.venv/Scripts/python.exe -I qa_audio.py
```
- **Length:** `length.json` = `{"frames": 2217, "fps": 30}` (timing.ts TOTAL = ceil((last word end + TAIL 0.25) x 30)). The mix is always exactly **73.9000 s = 2217.00 frames = 3,547,200 samples** (length.json (frames)).
- **Event times:** `events.json` maps every EVENT or MARKER name below to the absolute time (s) of its picture frame; a number moves the start (the end keeps its length), `[start, end]` sets both; multi-hit events take `name#k` (hit k) and `name#n` (the count). Keys the sound does not use are informational (`fx_*`, `lake_*`, `argue_*`, `payoff_*`, `court_*`: the scenes' raw named times).
- **What picture_sync reads:** shots.ts (SHOTS / XFADE / XKIND / JOIN: every boundary), fx_beats `T` (the spark, the moon, the fading fan, the lids, the bubble), court_act `T7`..`T10`, `MW0` / `MW1`, `FAINT`, `TWITCH`, `BUBBLE_OFF`, court `PUSH_END`, court_fall `ROLL` / `TIP` / `LAND` / `TWITCH_M`, hook `HOOK_T`, argue `ARGUE_T`, payoff `PAYOFF_T`, lake `LAKE_T`; and it runs every scene's `stage()` over every frame with the real camera, recording `act()` (walk phases -> footsteps, pose cycles -> fan strokes / knee slap / finger drums / the tapping foot, `Act.shiver` -> the chattering teeth exactly as anim.ts `chatterVis` draws the jaw), `catCue`, `twigToss` / `twigFlare`, `dipSplash`, `dustPuff` (the casket and the pole), `wader`.
- Overrides in use: 392 keys.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,547,200 samples = 73.9000 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |
| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |
| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space, pan) / the synthesis of every effect |
| `music.py` / `instruments.py` | the score / the synthesized instruments (bansuri, sarangi, tabla, tanpura, pizzicato, santoor, swarmandal, glock, manjira) |
| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA (`qa.json`) / spectrogram sheets (`--sheets`) |
| `picture_sync.mjs` / `events.json` / `length.json` / `words_canon.json` | picture -> sound sync / the synced times / the exact length / the words |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.3 dBTP**, LRA 3.2 LU, max momentary -8.3 LUFS, max short-term -11.7 LUFS
- Stems: voice -14.2 LUFS, music -26.2 LUFS, sfx -35.9 LUFS (master gain +3.02 dB, the same on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.3 dBTP): max gain reduction 3.87 dB (3.87 dB on speech, >1 dB on 1.99 % of speech), active (>0.1 dB) on 6.87 % of samples
- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= 4 LU in 300 ms windows; music up to 5 dB, SFX up to 3 dB): music dipped on 45.8 % of the film (mean 2.6 dB when active, max 5.0 dB), SFX on 42.2 % (max 3.0 dB)
- Stressed-word guard (voice - bed >= 8 dB and voice - SFX >= 12 dB over every stressed word, K-weighted; the bed dips under the word, never the voice): 'ten' 2.06 s music -2.4 sfx +0.0, 'fire#1' 3.16 s music -0.4 sfx +0.0, 'dare' 5.85 s music -2.3 sfx +0.0, 'pounces' 22.67 s music -1.0 sfx +0.0, 'Birbal#1' 29.97 s music -0.7 sfx +0.0, 'cooked' 32.31 s music -4.8 sfx +0.0, 'cooking#3' 35.39 s music -0.9 sfx +0.0, 'beaten' 38.54 s music -2.1 sfx +0.0, 'dal' 39.28 s music -4.5 sfx -1.0, 'marches' 40.54 s music -0.4 sfx +0.0, 'look' 46.64 s music -0.5 sfx +0.0, 'Give' 47.38 s music -1.3 sfx +0.0, 'pot#2' 64.51 s music -2.2 sfx +0.0, 'coin' 67.80 s music -1.6 sfx +0.0
- After the last word ends (73.65 s) the voice stem is at -39.7 dBFS RMS; the small button (tabla dha, pizzicato Sa, bansuri Sa', manjira) sits there, never on 'khichdi?'.

Stressed words, voice minus bed / voice minus SFX alone (K-weighted over the word, dB): 'Indian' +15.1 / +30.4, 'hung' +8.2 / +16.3, 'pot' +10.8 / +27.3, 'ten' +8.0 / +20.0, 'fire#1' +8.0 / +25.5, 'waited' +11.1 / +28.4, 'legend' +15.2 / +36.4, 'dare' +8.1 / +12.7, 'Akbar' +10.5 / +30.7, 'thousand' +11.1 / +22.7, 'gold' +11.1 / +23.2, 'anyone' +9.6 / +25.6, 'ice-cold' +9.4 / +18.7, 'sunrise' +10.4 / +25.3, 'poor' +18.2 / +29.1, 'wades' +14.0 / +19.9, 'midnight' +16.6 / +21.5, 'shivering' +10.9 / +27.0, 'dawn' +16.8 / +21.4, 'blue' +16.3 / +20.4, 'standing' +14.3 / +25.5, 'staring' +15.1 / +18.4, 'lamp#1' +9.5 / +26.1, 'window' +9.6 / +22.9, 'pounces' +7.5 / +31.0, 'Aha' +12.7 / +38.4, 'warm' +15.4 / +29.4, 'No' +15.1 / +15.1, 'gold#2' +14.0 / +22.8, 'Next' +16.3 / +33.1, 'weird' +11.5 / +28.2, 'smartest' +14.3 / +28.3, 'Birbal#1' +7.9 / +23.6, 'skips' +9.1 / +23.1, 'khichdi#1' +8.2 / +24.9, 'cooked' +8.1 / +16.6, 'noon' +17.1 / +28.0, 'cooking#2' +11.1 / +26.4, 'sunset' +18.3 / +31.2, 'cooking#3' +8.0 / +22.3, 'delighted' +8.2 / +23.6, 'cleverest' +15.1 / +24.2, 'beaten' +8.0 / +14.3, 'dal' +7.9 / +12.0, 'marches' +7.9 / +20.1, 'finds' +11.9 / +20.7, 'this' +14.8 / +27.9, 'Birbal!' +11.5 / +31.9, 'cooking#4' +13.4 / +28.1, 'hiding' +16.2 / +34.3, 'cat' +17.3 / +27.5, 'look' +7.9 / +23.3, 'Give' +8.0 / +24.5, 'time' +10.6 / +25.8, 'never' +18.6 / +22.7, 'cook' +12.7 / +24.1, 'there' +9.8 / +22.2, 'Majesty' +9.1 / +24.2, 'fire#2' +11.7 / +27.4, 'closer' +13.3 / +28.6, 'lamp#3' +10.7 / +28.7, 'right' +12.2 / +29.2, 'across' +16.0 / +26.6, 'lamp#4' +16.1 / +22.4, 'less' +14.4 / +18.0, 'moon' +17.9 / +24.5, 'Wait' +25.9 / +25.9, 'what' +29.0 / +29.1, 'heat#1' +11.7 / +14.9, 'thin' +9.3 / +20.7, 'bonfire' +8.6 / +20.0, 'Twice' +14.4 / +22.3, 'quarter' +15.1 / +23.3, 'Ten' +21.2 / +22.7, 'hundredth' +11.2 / +13.1, 'looks' +10.4 / +27.6, 'pot#2' +8.0 / +17.6, 'fire#3' +23.2 / +27.1, 'laughs' +10.9 / +19.0, 'pays' +15.6 / +26.3, 'coin' +8.0 / +18.0, 'day' +15.8 / +29.7, 'job' +15.1 / +29.1, 'drags' +10.0 / +25.8, 'forever' +12.6 / +23.6, 'Hindi' +13.5 / +21.8, 'ask' +8.2 / +19.5, 'cooking#5' +9.3 / +28.3, 'Birbal#4' +10.0 / +28.6, 'khichdi?' +30.8 / +40.4

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         3.3 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.7 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.3 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section | from s | to s | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |
|---|---|---|---|---|---|---|---|---|---|---|
| hook | 0.00 | 4.40 | -13.9 | -24.6 | -37.5 | -24.4 | 10.5 | 9.8 | 7.6 | 2.1 |
| dare | 4.40 | 14.30 | -13.5 | -24.2 | -37.0 | -23.9 | 10.4 | 9.7 | 6.4 | 4.0 |
| midnight | 14.30 | 18.27 | -14.6 | -29.7 | -34.1 | -28.3 | 13.7 | 13.5 | 9.0 | 5.4 |
| lamp | 18.27 | 22.03 | -16.5 | -29.3 | -34.8 | -28.2 | 11.7 | 11.4 | 7.3 | 3.6 |
| pounce | 22.03 | 26.23 | -12.6 | -25.7 | -32.4 | -25.5 | 12.9 | 14.8 | 8.4 | 3.8 |
| court | 26.23 | 31.10 | -14.0 | -25.6 | -40.5 | -25.4 | 11.4 | 10.9 | 7.0 | 4.4 |
| home | 31.10 | 32.67 | -13.9 | -26.0 | -41.4 | -25.9 | 11.9 | 8.7 | 6.6 | 6.0 |
| noon | 32.67 | 34.27 | -13.9 | -26.0 | -39.2 | -25.8 | 12.0 | 11.0 | 7.2 | 5.8 |
| sunset | 34.27 | 35.83 | -13.8 | -27.6 | -42.3 | -27.5 | 13.7 | 13.2 | 6.6 | 5.8 |
| mock | 35.83 | 39.87 | -14.6 | -26.1 | -35.7 | -25.7 | 11.0 | 10.0 | 7.8 | 5.5 |
| march | 39.87 | 42.50 | -13.8 | -24.5 | -36.8 | -24.2 | 10.3 | 10.3 | 5.4 | 1.7 |
| talk | 42.50 | 49.50 | -13.8 | -26.4 | -36.9 | -26.0 | 12.2 | 11.6 | 8.2 | 3.8 |
| answer | 49.50 | 52.57 | -14.8 | -26.3 | -41.1 | -26.1 | 11.3 | 11.2 | 5.6 | 5.0 |
| fact | 52.57 | 56.67 | -15.2 | -30.4 | -36.0 | -29.2 | 14.0 | 14.8 | 12.1 | 10.7 |
| explain | 56.67 | 63.70 | -14.6 | -27.4 | -33.0 | -26.8 | 12.2 | 12.3 | 8.0 | 0.5 |
| look | 63.70 | 64.93 | -14.5 | -27.5 | -42.1 | -27.3 | 12.8 | 12.5 | 9.3 | 8.2 |
| laugh | 64.93 | 68.57 | -15.0 | -27.4 | -34.4 | -26.7 | 11.7 | 10.8 | 5.8 | 3.7 |
| today | 68.57 | 73.90 | -13.2 | -25.3 | -34.0 | -24.8 | 11.6 | 11.7 | 8.3 | 6.3 |

Tightest words (voice - bed, 400 ms window): 'And' 41.26 s 3.3 LU, 'And' 22.17 s 3.8 LU, 'in' 20.47 s 4.0 LU, 'who'll' 10.35 s 4.5 LU, 'up.' 46.82 s 4.5 LU, 'happens:' 27.67 s 4.8 LU, 'to' 9.71 s 5.1 LU, 'coins' 9.41 s 5.2 LU, 'and' 66.42 s 5.5 LU, 'was.' 52.11 s 5.6 LU, 'it's' 33.36 s 5.9 LU, 'a' 8.53 s 5.9 LU, 'when' 69.90 s 6.3 LU, 'but' 17.10 s 6.3 LU

## Music map (original score, D Khamaj: Sa = D; bansuri, sarangi, tabla over a tanpura; Birbal's walking line on pizzicato)
Ducking: -3 dB broadband + -2.5 dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks (keyed from the words + the measured voice energy). Music target per section, LU under the voice (after ducking): hook -9.5, dare -10.0, midnight -14.5, lamp -12.0, pounce -10.0, court -10.5, home -11.0, noon -11.5, sunset -12.0, mock -10.0, march -9.5, talk -10.5, answer -11.0, fact -14.0, explain -10.5, look -11.5, laugh -8.5, today -10.5. Applied section gains (dB): hook -5.5, dare -3.3, midnight -2.9, lamp -4.4, pounce +0.4, court -0.0, home -1.7, noon -1.7, sunset +1.1, mock -4.0, march -3.0, talk -0.3, answer -4.3, fact -5.8, explain -2.3, look -1.2, laugh -6.6, today -2.1.

THE THEME (8ths): `_ P - m G R G m - P D n - D P -` (the question) / `S' - n D P m G R G - R - S - - -` (the answer). BIRBAL'S LICK: `P n D P`. THE WALKING LINE (quarters, pizzicato, D3 down to D2): `.S .G .P .n | .D .P .m .G`. All composed for this film.

| section | from (anchor) | s | to | s | music |
|---|---|---|---|---|---|
| hook | `start` | 0.00 | `@S_2` | 4.40 | THE THEME's first statement (D Khamaj): tanpura, the sly walking line (pizzicato), light tabla, bansuri; the pot's swarmandal glide on 'ten' |
| dare | `@S_2` | 4.40 | `@S_4b` | 14.30 | the lake at dusk: the theme on sarangi over a keherwa tabla; gold shimmer on 'thousand', a tip-toe on 'anyone', a sting on 'ice-cold'; thins as he wades |
| midnight | `@S_4b` | 14.30 | `@S_5` | 18.27 | ONE HELD NOTE over the lake at midnight (bansuri Pa, breathy), the teeth chattering as the rhythm; first light lifts it a step |
| lamp | `@S_5` | 18.27 | `@S_6` | 22.03 | 'one tiny lamp': a tiny ting for the warm dot, the held note blooms into a hopeful bansuri phrase |
| pounce | `@S_6` | 22.03 | `@CUT1` | 26.23 | 'the court pounces': a creeping pizzicato, a stab on 'Aha!', the sarangi deflates on 'No gold.'; cut with the picture |
| court | `@CUT1` | 26.23 | `@S_8` | 31.10 | the court, morning: a quirky pizzicato + tabla; a question bend on 'weird', Birbal's lick on 'Birbal', a tabla run under the messenger |
| home | `@S_8` | 31.10 | `@S_9a` | 32.67 | Birbal at home: his reply in his own theme (bansuri over the walking line), a santoor Pa as the twig lands on 'cooked' |
| noon | `@S_9a` | 32.67 | `@S_9b` | 34.27 | noon (time dissolve, at home): the motif again, slower and lower on sarangi, a sigh on 'still cooking' |
| sunset | `@S_9b` | 34.27 | `@S_10` | 35.83 | sunset (time dissolve, at home): slower still, one tired note a beat, the sigh sinks |
| mock | `@S_10` | 35.83 | `@CUT2` | 39.87 | back in court: the mocking stir in unison, the laughing; it STOPS DEAD on 'dal' |
| march | `@CUT2` | 39.87 | `@S_12` | 42.50 | the march (tabla on every stomp), stop dead on 'And', the reveal swell on 'this' |
| talk | `@S_12` | 42.50 | `@S_15` | 49.50 | TALK: a pompous scoff on 'Birbal!', a hole for the cat, Birbal's sly walking line + a lazy bansuri on 'Give it time', the outburst |
| answer | `@S_15` | 49.50 | `@MATCH1` | 52.57 | 'Why not, Majesty?': the theme, calm, on bansuri; it lifts toward the lamp and holds into MATCH 1 |
| fact | `@MATCH1` | 52.57 | `@WHAT_E` | 56.67 | the rhyme: the held note returns; the spark's descent; the moon's shimmer; NEAR-SILENCE before 'Wait, what?' |
| explain | `@WHAT_E` | 56.67 | `@MATCH2` | 63.70 | the explainer: full and warm on 'bonfire', a quarter of the band on 'Twice', one tiny note on 'hundredth' |
| look | `@MATCH2` | 63.70 | `@CUT3` | 64.93 | 'Akbar looks at the pot.': a slow question (sarangi rising), the tick-tock of thinking |
| laugh | `@CUT3` | 64.93 | `@S_19a` | 68.57 | the laugh: THE THEME BURSTS, full and warm, through the payment; a tabla tihai in the gap after 'coin.' |
| today | `@S_19a` | 68.57 | `end` | 73.90 | 'And to this day': the theme softly, then today; holes for the three cooker whistles; -12 dB under 'khichdi?'; the button |

Tempo grids (from word markers; a new take or an events.json re-sync re-times them):

- hook: beat 0 = 0.000 s (frame 0.0), 0.5629 s/beat = 106.6 bpm
- dare: beat 0 = 4.552 s (frame 136.6), 0.6000 s/beat = 100.0 bpm
- court: beat 0 = 26.310 s (frame 789.3), 0.6100 s/beat = 98.4 bpm
- sunset: beat 0 = 36.566 s (frame 1097.0), 0.5424 s/beat = 110.6 bpm
- march: beat 0 = 39.867 s (frame 1196.0), 0.4638 s/beat = 129.4 bpm
- talk: beat 0 = 45.462 s (frame 1363.9), 0.6400 s/beat = 93.8 bpm
- answer: beat 0 = 49.634 s (frame 1489.0), 0.6000 s/beat = 100.0 bpm
- explain: beat 0 = 56.666 s (frame 1700.0), 0.5935 s/beat = 101.1 bpm
- laugh: beat 0 = 66.076 s (frame 1982.3), 0.6000 s/beat = 100.0 bpm
- today: beat 0 = 69.898 s (frame 2096.9), 0.5620 s/beat = 106.8 bpm

Music rides (dB): 5.80-6.13 s -3.5; 23.38-23.86 s -2.5; 42.73-43.11 s -2.5; 48.44-49.39 s -2.5; 58.99-59.48 s -3.0; 66.03-67.75 s -2.0; 67.75-68.20 s -3.5; 2.01-2.76 s -2.0; 47.33-48.06 s -2.5; 38.49-39.26 s -2.5; 32.26-32.57 s -3.0; 64.46-64.79 s -3.0; 73.19-73.90 s -12.0; 70.53-70.96 s -5.0; 71.45-71.96 s -5.0; 72.14-72.69 s -5.0

| time s | frame | music cue |
|---|---|---|
| 0.00 | 0 | HOOK (D Khamaj, 107 bpm): tanpura, Birbal's sly WALKING LINE (pizzicato), a light tabla, THE THEME on bansuri: P - m G R G m - P D n - D P |
| 1.94 | 58 | 'ten feet above': the pot slides in on a swarmandal glide up |
| 3.94 | 118 | 'and waited.': the sly cadence lands (tabla dhin, the walking line's low Sa, a santoor Pa) |
| 4.55 | 137 | THE DARE (100 bpm): the theme on SARANGI over a keherwa tabla and the walking line |
| 6.98 | 210 | 'winter': a cold swarmandal shiver down |
| 8.83 | 265 | 'a thousand gold coins': a santoor run up with the gold shimmer |
| 9.99 | 300 | 'to anyone': the crowd steps back: a pizzicato tip-toe (G R S), the tabla holds its breath |
| 13.09 | 393 | 'A poor man wades in.': the music thins: the sarangi drops to a low held Pa, the tabla and the walk stop |
| 14.30 | 429 | MIDNIGHT: the band falls away to ONE HELD NOTE (bansuri Pa, breathy); the chattering teeth are the only rhythm |
| 15.77 | 473 | first light: the held note glides up a step (Pa -> Dha) |
| 20.19 | 606 | 'one tiny LAMP': a glock + santoor ting for the warm dot; the held note blooms: D -> S' (lamp) -> R' -> S' (window) |
| 22.18 | 665 | 'the court pounces': a creeping pizzicato (.P .d .D .n), a tabla 'tirakita' run, a STAB on 'Aha!' |
| 25.57 | 767 | 'No gold.': the lid's CLACK in a hole, then the sarangi DEFLATES (a slide down Pa -> low Pa); cut with the picture |
| 26.23 | 787 | THE COURT (98 bpm): a quirky staccato pizzicato (P G P S' P G R G) and a light tabla in the big hall |
| 27.33 | 820 | 'weird': a sarangi QUESTION BEND (the sharp 4th sliding up, then Pa): the plume curls into a question mark |
| 29.97 | 899 | 'Birbal,' (the empty cushion): BIRBAL'S LICK on bansuri: P n D P |
| 30.07 | 902 | the messenger bursts in: a tabla run under his steps, a 'dha!' as he stops dead and salutes |
| 31.10 | 933 | BIRBAL AT HOME (crossfade): 'I'll come when my khichdi is cooked.': HIS theme's first phrase on bansuri over the walking line, unhurried; a santoor Pa as the twig lands on 'cooked' |
| 32.67 | 980 | NOON (time dissolve): a swarmandal glide; the motif again, slower and an octave lower on sarangi (lazy); a sigh on 'still cooking' |
| 34.27 | 1028 | SUNSET (time dissolve): a glide down; one tired pizzicato note a beat (slower still); the last sigh sinks to low Pa |
| 36.04 | 1081 | BACK IN COURT (crossfade), 'The court is delighted.': the MOCKING STIR: bansuri and pizzicato twirling in unison (G m G R), tabla 'dha ge tirakita' |
| 37.40 | 1122 | 'India's cleverest man': they LAUGH (a sarangi 'ha-ha' S' n S' n), thighs slapped (SFX), the emperor's eye twitches |
| 39.28 | 1178 | 'dal.': one stab, then the music STOPS DEAD (he stands, the plume whips, the laughing stops) |
| 39.93 | 1198 | the emperor MARCHES in: a tabla 'dha' + a low pizzicato on every stomp, the sarangi stomping S P S P |
| 41.26 | 1238 | he stops dead (silence); 'finds THIS.': the reveal: a slow swarmandal rise as the pot slides in, a held, puzzled sarangi sharp-4th |
| 42.77 | 1283 | 'Birbal!': a pompous scoff (tabla dha, sarangi S'), pizzicato under the insult; a HOLE for the cat's 'mrrp' after 'cat?' |
| 45.46 | 1364 | 'But Birbal doesn't even look up.': BIRBAL'S WALKING LINE; 'Give it time.': his lick, lazy, on bansuri (P n D . P) |
| 48.27 | 1448 | 'It'll NEVER cook up there!': the OUTBURST: a sarangi run up to a shaking Sa', a tabla flurry, 'dha' on 'there' |
| 49.63 | 1489 | 'Why not, Majesty?': THE THEME, calm, on bansuri; the same santoor + glock ting on 'your LAMP' (the warm dot); a glide into MATCH 1 |
| 52.57 | 1577 | MATCH 1: the midnight note returns (bansuri Pa): the rhyme in sound |
| 53.20 | 1596 | the spark leaves the lamp and drifts down the thread: santoor notes falling one by one; it dies on 'less' (the 'tss'), the held note sags |
| 55.33 | 1660 | 'the full moon': a high swarmandal shimmer, a soft high bansuri Sa |
| 55.97 | 1679 | NEAR-SILENCE: the music stops for a beat before 'Wait, what?' |
| 56.67 | 1700 | THE EXPLAINER (101 bpm): a light pizzicato pulse, a soft bayan; on 'heat' a warm low sarangi swells in |
| 59.04 | 1771 | 'bonfire?': the FULL warm chord (sarangi, bansuri, santoor, pizzicato, tabla, tanpura) |
| 59.68 | 1790 | 'Twice as far': a QUARTER of the band (a soft bansuri, one pizzicato); 'quarter': two small santoor notes |
| 61.94 | 1858 | 'Ten times as far': the band is gone; 'a HUNDREDTH': ONE tiny glock note (with the spark's 'tss') |
| 63.70 | 1911 | 'Akbar looks at the pot.': a slow question (sarangi Pa -> Dha), a pizzicato tick-tock of thinking |
| 66.08 | 1982 | 'laughs': THE THEME BURSTS: a bansuri run down and back up to Sa' on 'coin' (S' n D P m G R G m P D n S'), sarangi, the walking line, keherwa |
| 68.28 | 2048 | the gap after 'coin.': a TABLA TIHAI (dha - dha - dha) lands with the bansuri's Sa' |
| 68.96 | 2069 | 'And to this day,': the theme's first notes, softly, on bansuri |
| 69.83 | 2095 | TODAY (time dissolve): a swarmandal glide; the same theme, a light tabla, the walking line toward 'khichdi' |
| 69.90 | 2097 | today: the theme on bansuri over the walking line; the music dips for each of the neighbour's cooker whistles (SFX) |
| 73.65 | 2210 | after 'khichdi?': THE BUTTON (tabla dha, the walking line's low Sa, a bansuri Sa', a manjira ting) with a soft tail into the loop |

## Shot boundaries and markers (overridable by name in events.json)
| marker | s | frame | default anchor | words | meaning |
|---|---|---|---|---|---|
| `S_2` **[events.json]** | 4.400 | 132.0 | `Mid(("waited", 1, +0.00 "e"), ("The", 2, +0.00))` | between fire... and [waited.] The legend (end) and and waited. [The] legend starts | crossfade 1 -> 2: the courtyard -> the lake at dusk (f 132) |
| `S_3` **[events.json]** | 6.233 | 187.0 | `Mid(("dare", 1, +0.00 "e"), ("One", 1, +0.00))` | between with a [dare.] One North (end) and a dare. [One] North Indian | join: the same BANK push (line 3) |
| `S_4a` **[events.json]** | 12.867 | 386.0 | `Mid(("sunrise", 1, +0.00 "e"), ("poor", 1, -0.12))` | between lake till [sunrise.] A poor (end) and sunrise. A [poor] man wades | join: the poor man steps out (line 4) |
| `S_4b` **[events.json]** | 14.300 | 429.0 | `Mid(("in", 2, +0.00 "e"), ("At", 1, +0.00))` | between man wades [in.] At midnight, (end) and wades in. [At] midnight, he's | crossfade to NIGHT: midnight (f 429) |
| `S_4c` **[events.json]** | 15.767 | 473.0 | `Mid(("shivering", 1, +0.00 "e"), ("By", 1, +0.00))` | between midnight, he's [shivering.] By dawn, (end) and he's shivering. [By] dawn, he's | TIME dissolve: midnight -> first light (f 473) |
| `S_5` **[events.json]** | 18.267 | 548.0 | `Mid(("standing", 1, +0.00 "e"), ("How", 1, +0.00))` | between but still [standing.] How? By (end) and still standing. [How?] By staring | join: the push toward the lamp (line 5) |
| `S_6` **[events.json]** | 22.033 | 661.0 | `Mid(("window", 1, +0.00 "e"), ("And", 2, +0.00))` | between far-off palace [window.] And the (end) and palace window. [And] the court | crossfade to BANK at sunrise (f 661) |
| `CUT1` **[events.json]** | 26.233 | 787.0 | `("Next", 1, +0.00) -2 f` | No gold. [Next] morning, something | HARD CUT 1: the lake -> the COURT, next morning (f 787) |
| `S_8` **[events.json]** | 31.100 | 933.0 | `Mid(("court", 2, +0.00 "e"), ("Ill", 1, +0.00))` | between Birbal, skips [court.] I'll come (end) and skips court. [I'll] come when | join: the messenger's message (line 8) |
| `S_9a` **[events.json]** | 32.667 | 980.0 | `Mid(("cooked", 1, +0.00 "e"), ("At", 3, +0.00))` | between khichdi is [cooked.] At noon, (end) and is cooked. [At] noon, it's | TIME dissolve: noon (f 980) |
| `S_9b` **[events.json]** | 34.267 | 1028.0 | `Mid(("cooking", 2, +0.00 "e"), ("At", 4, +0.00))` | between it's still [cooking.] At sunset, (end) and still cooking. [At] sunset, still | TIME dissolve: sunset (f 1028) |
| `S_10` **[events.json]** | 35.833 | 1075.0 | `Mid(("cooking", 3, +0.00 "e"), ("court", 3, -0.14))` | between sunset, still [cooking.] The court (end) and cooking. The [court] is delighted. | join: the push onto the gloating court (line 10) |
| `CUT2` **[events.json]** | 39.867 | 1196.0 | `("So", 1, +0.00) -2 f` | by dal. [So] the emperor | HARD CUT 2: the court -> the courtyard at blue hour (f 1196) |
| `S_12` **[events.json]** | 42.500 | 1275.0 | `Mid(("this", 1, +0.00 "e"), ("Birbal", 2, +0.00))` | between And finds [this.] Birbal! Are (end) and finds this. [Birbal!] Are you | crossfade TALL -> TALK (f 1275) |
| `S_13` **[events.json]** | 45.367 | 1361.0 | `Mid(("cat", 1, +0.00 "e"), ("But", 2, +0.00))` | between from the [cat?] But Birbal (end) and the cat? [But] Birbal doesn't | join (line 13) |
| `S_14` **[events.json]** | 48.167 | 1445.0 | `Mid(("time", 1, +0.00 "e"), ("Itll", 1, +0.00))` | between Give it [time.] It'll never (end) and it time. [It'll] never cook | join (line 14) |
| `S_15` **[events.json]** | 49.500 | 1485.0 | `Mid(("there", 1, +0.00 "e"), ("Why", 1, +0.00))` | between cook up [there!] Why not, (end) and up there! [Why] not, Majesty? | crossfade TALK -> TALL (f 1485) |
| `MATCH1` **[events.json]** | 52.567 | 1577.0 | `Mid(("was", 1, +0.00 "e"), ("Hes", 3, +0.00))` | between your lamp [was.] He's right. (end) and lamp was. [He's] right. From | MATCH 1 (12 f): TALL -> NIGHT, the rhyme (f 1577) |
| `S_17a` **[events.json]** | 56.667 | 1700.0 | `Mid(("what", 1, +0.00 "e"), ("You", 4, +0.00))` | between moon. Wait, [what?] You see, (end) and Wait, what? [You] see, heat | join (line 17) |
| `S_17b` **[events.json]** | 58.400 | 1752.0 | `Mid(("thin", 1, +0.00 "e"), ("Ever", 1, +0.00))` | between heat spreads [thin.] Ever sat (end) and spreads thin. [Ever] sat by | crossfade to the tile view: THE FADING FAN (f 1752) |
| `MATCH2` **[events.json]** | 63.700 | 1911.0 | `Mid(("hundredth", 1, +0.00 "e"), ("Akbar", 2, +0.00))` | between far, a [hundredth.] Akbar looks (end) and a hundredth. [Akbar] looks at | MATCH 2 (12 f): the bonfire -> the twig fire (f 1911) |
| `CUT3` **[events.json]** | 64.933 | 1948.0 | `("Then", 1, +0.00) -2 f` | the pot. [Then] at the | HARD CUT 3: the emperor's face, the laugh (f 1948) |
| `S_18c` **[events.json]** | 66.700 | 2001.0 | `("pays", 1, +0.00) -2 f` | laughs, and [pays] the man | crossfade to the payment two-shot (f 2001) |
| `S_19a` **[events.json]** | 68.567 | 2057.0 | `Mid(("coin", 1, +0.00 "e"), ("And", 5, +0.00))` | between man every [coin.] And to (end) and every coin. [And] to this | crossfade back to TALL at blue hour (f 2057) |
| `S_19b` **[events.json]** | 69.833 | 2095.0 | `Mid(("day", 1, +0.00 "e"), ("when", 2, +0.00))` | between to this [day,] when a (end) and this day, [when] a job | TIME dissolve (30 f) to TODAY (f 2095) |
| `TEN` | 2.060 | 61.8 | `("ten", 1, +0.00)` | cooking pot [ten] feet above | 'ten feet above the fire': the pot slides in at the top |
| `WAITED` | 3.940 | 118.2 | `("waited", 1, +0.00)` | fire... and [waited.] The legend | 'and waited.': chin on fist, the sly cadence |
| `DARE` | 5.852 | 175.6 | `("dare", 1, +0.00)` | with a [dare.] One North | 'a dare.': the casket lands |
| `WINTER` | 6.984 | 209.5 | `("winter", 1, +0.00)` | North Indian [winter,] Emperor Akbar | 'One North Indian winter': the cold |
| `GOLD` | 8.826 | 264.8 | `("thousand", 1, +0.00)` | offers a [thousand] gold coins | 'a thousand gold coins': the lid lifts, gold light |
| `ANYONE` | 9.906 | 297.2 | `("anyone", 1, +0.00)` | coins to [anyone] who'll stand | 'to anyone': the crowd steps back |
| `ICE` | 11.146 | 334.4 | `("icecold", 1, +0.00)` | in his [ice-cold] lake till | 'ice-cold': the finger, the yelp |
| `POOR` | 13.088 | 392.6 | `("poor", 1, +0.00)` | sunrise. A [poor] man wades | 'A poor man wades in.': the music thins |
| `LAMP5` | 20.186 | 605.6 | `("lamp", 1, +0.00)` | one tiny [lamp] in a | 'one tiny lamp': the warm dot |
| `WINDOW` | 21.926 | 657.8 | `("window", 1, +0.00 "e")` | far-off palace [window.] And the (end) | end of line 5 |
| `POUNCES` | 22.666 | 680.0 | `("pounces", 1, +0.00)` | the court [pounces.] Aha! That | 'the court pounces' |
| `AHA` | 23.418 | 702.5 | `("Aha", 1, +0.00)` | court pounces. [Aha!] That lamp | 'Aha!': the stab |
| `NOGOLD` | 25.570 | 767.1 | `("No", 1, +0.00)` | you warm. [No] gold. Next | 'No gold.': the lid's clack |
| `WEIRD` | 27.330 | 819.9 | `("weird", 1, +0.00)` | morning, something [weird] happens: the | 'something weird happens': the question bend |
| `BIRBAL7` | 29.970 | 899.1 | `("Birbal", 1, +0.00)` | smartest minister, [Birbal,] skips court. | 'Birbal,': his sly lick (the empty cushion) |
| `ILL` | 31.210 | 936.3 | `("Ill", 1, +0.00)` | skips court. [I'll] come when | 'I'll come when my khichdi is cooked.' |
| `NOON` | 32.950 | 988.5 | `("noon", 1, +0.00)` | cooked. At [noon,] it's still | 'At noon' |
| `SUNSET` | 34.582 | 1037.5 | `("sunset", 1, +0.00)` | cooking. At [sunset,] still cooking. | 'At sunset' |
| `DELIGHTED` | 36.566 | 1097.0 | `("delighted", 1, +0.00)` | court is [delighted.] India's cleverest | 'The court is delighted.': the mocking stir |
| `DAL` | 39.278 | 1178.3 | `("dal", 1, +0.00)` | beaten by [dal.] So the | 'dal.': he stands, the music stops dead |
| `AND11` | 41.258 | 1237.7 | `("And", 3, +0.00)` | marches over. [And] finds this. | 'And finds this.': the march stops dead |
| `THIS` | 41.838 | 1255.1 | `("this", 1, +0.00)` | And finds [this.] Birbal! Are | 'this.': the reveal, the pot slides in |
| `BIRBAL12` | 42.770 | 1283.1 | `("Birbal", 2, +0.00)` | finds this. [Birbal!] Are you | 'Birbal!': the emperor's scoff |
| `BUT13` | 45.462 | 1363.9 | `("But", 2, +0.00)` | the cat? [But] Birbal doesn't | 'But Birbal doesn't even look up.': his walking line |
| `GIVE` | 47.382 | 1421.5 | `("Give", 1, +0.00)` | look up. [Give] it time. | 'Give it time.' |
| `NEVER` | 48.274 | 1448.2 | `("Itll", 1, +0.00)` | it time. [It'll] never cook | 'It'll never cook up there!': the outburst |
| `WHY` | 49.634 | 1489.0 | `("Why", 1, +0.00)` | up there! [Why] not, Majesty? | 'Why not, Majesty?': the theme, calm |
| `LAMP15` | 51.914 | 1557.4 | `("lamp", 3, +0.00)` | than your [lamp] was. He's | 'than your lamp was.' |
| `WAS` | 52.114 | 1563.4 | `("was", 1, +0.00)` | your lamp [was.] He's right. | 'was.' |
| `MOON` | 55.726 | 1671.8 | `("moon", 1, +0.00)` | the full [moon.] Wait, what? | 'the full moon.' |
| `MOON_E` | 55.966 | 1679.0 | `("moon", 1, +0.00 "e")` | the full [moon.] Wait, what? (end) | end of 'moon.': the near-silence starts |
| `WAIT` **[events.json]** | 56.246 | 1687.4 | `("Wait", 1, +0.00)` | full moon. [Wait,] what? You | 'Wait, what?' |
| `WHAT_E` **[events.json]** | 56.666 | 1700.0 | `("what", 1, +0.00 "e")` | moon. Wait, [what?] You see, (end) | end of 'what?' |
| `HEAT` | 57.428 | 1722.8 | `("heat", 1, +0.00)` | You see, [heat] spreads thin. | 'heat spreads thin.': the warm lean |
| `BONFIRE` | 59.040 | 1771.2 | `("bonfire", 1, +0.00)` | by a [bonfire?] Twice as | 'bonfire?': the full warm chord |
| `TWICE` | 59.680 | 1790.4 | `("Twice", 1, +0.00)` | a bonfire? [Twice] as far | 'Twice as far': a quarter of the band |
| `QUARTER` | 61.060 | 1831.8 | `("quarter", 1, +0.00)` | get a [quarter] of the | 'a quarter' |
| `TEN17` | 61.940 | 1858.2 | `("Ten", 2, +0.00)` | the heat. [Ten] times as | 'Ten times as far': one instrument |
| `HUNDREDTH` | 63.052 | 1891.6 | `("hundredth", 1, +0.00)` | far, a [hundredth.] Akbar looks | 'a hundredth.': one tiny note |
| `LOOKS` | 64.052 | 1921.6 | `("looks", 1, +0.00)` | hundredth. Akbar [looks] at the | 'Akbar looks at the pot.' |
| `THEN2` | 65.836 | 1975.1 | `("Then", 2, +0.00)` | the fire. [Then] he laughs, | 'Then he': the eyes go wide |
| `LAUGHS` | 66.076 | 1982.3 | `("laughs", 1, +0.00)` | Then he [laughs,] and pays | 'laughs': THE THEME BURSTS |
| `COIN` | 67.796 | 2033.9 | `("coin", 1, +0.00)` | man every [coin.] And to | 'every coin.': the cadence |
| `COIN_E` | 68.196 | 2045.9 | `("coin", 1, +0.00 "e")` | man every [coin.] And to (end) | end of 'coin.': the flourish in the gap |
| `AND19` | 68.958 | 2068.7 | `("And", 5, +0.00)` | every coin. [And] to this | 'And to this day' |
| `WHEN19` | 69.898 | 2096.9 | `("when", 2, +0.00)` | this day, [when] a job | 'when a job drags on forever' |
| `ASK` | 72.190 | 2165.7 | `("ask", 1, +0.00 "e")` | Hindi speakers [ask:] are you (end) | end of 'ask:' |
| `ARE19` | 72.370 | 2171.1 | `("are", 2, +0.00)` | speakers ask: [are] you cooking | 'are you cooking Birbal ki khichdi?' |
| `LAST` | 73.270 | 2198.1 | `("khichdi", 2, +0.00)` | Birbal ki [khichdi?] | the last word 'khichdi?' (bed -12 dB under it, no loud SFX) |
| `LAST_E` | 73.650 | 2209.5 | `("khichdi", 2, +0.00 "e")` | Birbal ki [khichdi?] (end) | end of the last word: the button |

## SFX events (every cue: time, anchor, level)
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.9 LUFS integrated). Hits = the picture's hit list.

| # | event | s | frame | end s | hits | default anchor | words | what | naive LU | applied LU | mix LUFS | space |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `amb_morning` (bed) | 0.000 | 0 | 4.700 |  | `start` |  | the courtyard, winter morning: thin cold air, sparrows and a parakeet on the red stone, a far peacock | -34 | -34.0 | -47.9 | yard |
| 2 | `fire_twig1` (bed) | 0.000 | 0 | 4.700 |  | `start` |  | THE TWIG FIRE's crackle (the warm dot in sound): small, close, never loud | -29 | -29.0 | -42.9 | yard |
| 3 | `twig1_toss` **[events.json]** | 0.833 | 25 |  |  | `("hung", 1, -0.13)` | Indian minister [hung] his cooking | the twig leaves his fingers (hook HOOK_T.twig - 2 f): a tiny dry flick | -24 | -30.0 | -43.9 | yard |
| 4 | `twig1_land` **[events.json]** | 1.013 | 30 |  |  | `("hung", 1, +0.05)` | Indian minister [hung] his cooking | the twig lands in the flame (courtyard_cast twigFlare): a crackle burst, the flames jump | -10 | -16.0 | -29.9 | yard |
| 5 | `pot_in` **[events.json]** | 1.960 | 59 |  |  | `("ten", 1, -0.10)` | cooking pot [ten] feet above | the pot slides in at the top on its rope sling: a slow rope creak, a soft sway | -20 | -26.0 | -39.9 | yard |
| 6 | `amb_dusk` (bed) | 4.200 | 126 | 14.600 |  | `@S_2 -0.20` | between fire... and [waited.] The legend (end) and and waited. [The] legend starts | the lake at dusk: water lapping the ghat, the townsfolk murmuring, evening birds, a cold breeze | -30 | -30.0 | -43.9 | lake |
| 7 | `drum1` **[events.json]** | 4.223 | 127 |  | 1: 4.22 | `("waited", 1, +0.28)` | fire... and [waited.] The legend | 'and waited.': his fingers drum once on his knee (pose chin) | -24 | -30.0 | -43.9 | yard |
| 8 | `casket_lower` **[events.json]** | 5.165 | 155 | 5.785 |  | `("dare", 1, -0.62)` | with a [dare.] One North | the bearers lower the casket on its pole: the rope sling creaks under the weight | -20 | -26.0 | -39.9 | lake |
| 9 | `casket_land` **[events.json]** | 5.785 | 174 |  |  | `("dare", 1, -0.07)` | with a [dare.] One North | the CASKET lands on the stand (dust puff): a heavy wooden thud + the coins inside chink | -10 | -16.0 | -29.9 | lake |
| 10 | `pole_drop` **[events.json]** | 6.605 | 198 |  |  | `("dare", 1, +0.75)` | with a [dare.] One North | the bare carrying pole hits the sand (lake.ts PL_DROP + 0.16 s): a wooden knock, a bounce 0.1 s later | -17 | -23.0 | -36.9 | lake |
| 11 | `emp_walk3` **[events.json]** | 7.201 | 216 |  | 4: 7.20, 7.56, 7.92, 8.29 | `("Emperor", 1, -0.35)` | Indian winter, [Emperor] Akbar offers | the emperor strides down off his platform to the ghat: soft boots on stone | -26 | -32.0 | -45.9 | lake |
| 12 | `lid_lift3` **[events.json]** | 8.759 | 263 |  |  | `("thousand", 1, -0.07)` | offers a [thousand] gold coins | the lid lifts on 'thousand': a hinge creak + THE GOLD SHIMMER as the light spills | -12 | -18.0 | -31.9 | lake |
| 13 | `crowd_step` **[events.json]** | 9.986 | 300 |  |  | `("anyone", 1, +0.08)` | coins to [anyone] who'll stand | on 'anyone' the crowd steps back together: a shuffle of feet on sand | -18 | -24.0 | -37.9 | lake |
| 14 | `emp_stepdown` **[events.json]** | 10.406 | 312 |  | 2: 10.41, 10.64 | `("icecold", 1, -0.74)` | in his [ice-cold] lake till | one step down the ghat (two footfalls on wet stone) | -24 | -30.0 | -43.9 | lake |
| 15 | `dip_touch` **[events.json]** | 11.079 | 332 |  |  | `("icecold", 1, -0.07)` | in his [ice-cold] lake till | his fingertip touches the water: a tiny plip and two rings | -19 | -25.0 | -38.9 | lake |
| 16 | `plume_yelp` **[events.json]** | 11.206 | 336 |  |  | `("icecold", 1, +0.06)` | in his [ice-cold] lake till | THE PLUME SHOOTS UP: the plume's 'boing' spring | -13 | -19.0 | -32.9 | lake |
| 17 | `yelp` **[events.json]** | 11.206 | 336 |  |  | `("icecold", 1, +0.06)` | in his [ice-cold] lake till | the emperor's YELP at the cold: a short high 'yip!' (small, under the word) | -19 | -25.0 | -38.9 | lake |
| 18 | `emp_stepback` **[events.json]** | 11.776 | 353 |  | 2: 11.78, 12.01 | `("lake", 1, +0.05)` | his ice-cold [lake] till sunrise. | he hops back up onto the landing | -25 | -31.0 | -44.9 | lake |
| 19 | `pm_breath` **[events.json]** | 11.966 | 359 |  |  | `("sunrise", 1, -0.32)` | lake till [sunrise.] A poor | the poor man takes ONE deep breath | -21 | -27.0 | -40.9 | lake |
| 20 | `pm_shawl` **[events.json]** | 12.506 | 375 |  |  | `("sunrise", 1, +0.22)` | lake till [sunrise.] A poor | his shawl falls on the top step: a soft cloth flop | -23 | -29.0 | -42.9 | lake |
| 21 | `wade` **[events.json]** | 13.004 | 390 | 14.320 | 7: 13.00, 13.19, 13.38, 13.57, 13.76, 13.95 ... | `("poor", 1, -0.10)` | sunrise. A [poor] man wades | he wades down the ghat, deeper with each step: water sloshing round his legs | -15 | -21.0 | -34.9 | lake |
| 22 | `amb_night` (bed) | 14.000 | 420 | 22.333 |  | `@S_4b -0.30` | between man wades [in.] At midnight, (end) and wades in. [At] midnight, he's | the lake at midnight: crickets, a far frog, still water lapping, the guards' bonfire crackling across the sand | -30 | -30.0 | -43.9 | night |
| 23 | `bonfire1` (bed) **[events.json]** | 14.000 | 420 | 22.333 |  | `@S_4b -0.30` | between man wades [in.] At midnight, (end) and wades in. [At] midnight, he's | the guards' bonfire across the sand at midnight (they toast their hands): a low roar and crackle | -33 | -33.0 | -46.9 | night |
| 24 | `teeth_night` **[events.json]** | 14.300 | 429 |  | 31: 14.30, 14.43, 14.57, 14.70, 14.83, 15.77 ... | `("At", 1, +0.00)` | wades in. [At] midnight, he's | CHATTERING TEETH as a wood-block rhythm: the jaw clapping shut every 4 frames in bursts (anim.ts chatterVis) | -11 | -17.0 | -30.9 | night |
| 25 | `dawn_birds` (bed) | 15.767 | 473 | 22.333 |  | `@S_4c` | between midnight, he's [shivering.] By dawn, (end) and he's shivering. [By] dawn, he's | first light: the crickets thin, two early birds | -36 | -36.0 | -49.9 | night |
| 26 | `guard_wakes` **[events.json]** | 18.354 | 551 |  |  | `("How", 1, -0.02)` | still standing. [How?] By staring | 'How?': the dozing guard wakes with a start: a little snort | -21 | -27.0 | -40.9 | night |
| 27 | `amb_sunrise` (bed) | 21.833 | 655 | 26.233 |  | `@S_6 -0.20` | between far-off palace [window.] And the (end) and palace window. [And] the court | sunrise by the lake: peach fog, morning birds, water lapping, the crowd's low murmur | -31 | -31.0 | -44.9 | lake |
| 28 | `drips6` (bed) **[events.json]** | 22.033 | 661 | 26.233 |  | `@S_6` | between far-off palace [window.] And the (end) and palace window. [And] the court | water dripping off the poor man: small plips onto the stone | -36 | -36.0 | -49.9 | lake |
| 29 | `emp_flick6` **[events.json]** | 25.303 | 759 |  |  | `("No", 1, -0.27)` | you warm. [No] gold. Next | the emperor flicks two fingers: a tiny dry flick | -22 | -28.0 | -41.9 | lake |
| 30 | `lid_shut6` **[events.json]** | 25.603 | 768 |  |  | `("No", 1, +0.03)` | you warm. [No] gold. Next | THE LID's CLACK on 'No gold': it falls from FX.T.shut6 and hits closed 3 f later (wood on wood, a coin chink), bounces, lands again 0.25 s later | -4 | -10.0 | -23.9 | lake |
| 31 | `air_cut1` | 26.233 | 787 |  |  | `@CUT1` | No gold. [Next] morning, something | HARD CUT 1: a soft air puff | -22 | -28.0 | -41.9 | sky |
| 32 | `amb_court7` (bed) | 26.233 | 787 | 31.300 |  | `@CUT1` | No gold. [Next] morning, something | the emperor's hall: big sandstone air, glowing braziers ticking, sparrows in the jali (cut with the picture) | -31 | -31.0 | -44.9 | hall |
| 33 | `murmur7` (bed) **[events.json]** | 26.410 | 792 | 31.300 |  | `("Next", 1, +0.10)` | No gold. [Next] morning, something | the courtiers murmur at the empty cushion (whispering pairs) | -31 | -31.0 | -44.9 | hall |
| 34 | `mess_pant` **[events.json]** | 30.070 | 902 | 31.250 |  | `("Birbal", 1, +0.10)` | smartest minister, [Birbal,] skips court. | the messenger PANTS, winded, until the crossfade | -21 | -27.0 | -40.9 | hall |
| 35 | `mess_run` **[events.json]** | 30.172 | 905 | 30.630 | 3: 30.17, 30.34, 30.52 | `("Birbal", 1, +0.10)` | smartest minister, [Birbal,] skips court. | the messenger bursts in at a run: quick sandal steps on the carpet | -19 | -25.0 | -38.9 | hall |
| 36 | `mess_stop` **[events.json]** | 30.630 | 919 |  |  | `("court", 2, +0.02)` | Birbal, skips [court.] I'll come | he stops DEAD: a sandal skid | -18 | -24.0 | -37.9 | hall |
| 37 | `mess_salute` **[events.json]** | 30.633 | 919 |  |  | `("court", 2, +0.02)` | Birbal, skips [court.] I'll come | the court salute (palm to the forehead, about f 919-925): a quick sleeve swish | -24 | -30.0 | -43.9 | hall |
| 38 | `amb_home8` (bed) | 30.950 | 929 | 32.967 |  | `@S_8 -0.15` | between Birbal, skips [court.] I'll come (end) and skips court. [I'll] come when | Birbal's courtyard, morning: thin cold air, sparrows on the red stone | -34 | -34.0 | -47.9 | yard |
| 39 | `fire_home` (bed) | 30.950 | 929 | 36.033 |  | `@S_8 -0.15` | between Birbal, skips [court.] I'll come (end) and skips court. [I'll] come when | his twig fire, close (the hook's close frame) | -29 | -29.0 | -42.9 | yard |
| 40 | `twig8_toss` **[events.json]** | 32.283 | 968 |  |  | `("cooked", 1, -0.03)` | khichdi is [cooked.] At noon, | on 'cooked' he flicks the twig in (home HOME_T.twig - 2 f) | -24 | -30.0 | -43.9 | yard |
| 41 | `amb_noon9a` (bed) | 32.467 | 974 | 34.567 |  | `@S_9a -0.20` | between khichdi is [cooked.] At noon, (end) and is cooked. [At] noon, it's | a WINTER noon (no cicadas in a North Indian January): a spotted dove's soft coo, a black kite whistling high and far, sparrows | -33 | -33.0 | -46.9 | yard |
| 42 | `twig8_land` **[events.json]** | 32.543 | 976 |  |  | `("cooked", 1, +0.23)` | khichdi is [cooked.] At noon, | it lands: a crackle burst, the flames jump | -10 | -16.0 | -29.9 | yard |
| 43 | `fan9a` **[events.json]** | 33.050 | 991 |  | 1: 33.05 | `("noon", 1, +0.10)` | cooked. At [noon,] it's still | he fans the tiny fire lazily: a slow palm-leaf whoosh | -22 | -28.0 | -41.9 | yard |
| 44 | `amb_eve9b` (bed) | 34.067 | 1022 | 36.133 |  | `@S_9b -0.20` | between it's still [cooking.] At sunset, (end) and still cooking. [At] sunset, still | sunset at home: the evening hush, mynas and parakeets going to roost far off | -33 | -33.0 | -46.9 | yard |
| 45 | `amb_court10` (bed) | 35.633 | 1069 | 39.867 |  | `@S_10 -0.20` | between sunset, still [cooking.] The court (end) and cooking. The [court] is delighted. | the hall at sunset: big sandstone air, braziers, candles (cut with the picture) | -31 | -31.0 | -44.9 | hall |
| 46 | `drum_court` **[events.json]** | 36.000 | 1080 |  | 8: 36.00, 36.19, 36.37, 36.55, 36.74, 36.92 ... | `("delighted", 1, +0.00)` | court is [delighted.] India's cleverest | the emperor's fingers drum on his knee (chin on fist) | -23 | -29.0 | -42.9 | hall |
| 47 | `giggle` **[events.json]** | 36.036 | 1081 | 39.358 |  | `("court", 3, -0.05)` | cooking. The [court] is delighted. | the rivals giggle over their stirring mime, then laugh outright (they stop dead on 'dal') | -17 | -23.0 | -36.9 | hall |
| 48 | `laugh10` **[events.json]** | 37.398 | 1122 |  |  | `("Indias", 1, +0.00)` | is delighted. [India's] cleverest man, | 'India's cleverest man': the rivals burst out laughing (no cue of its own) | | | | |
| 49 | `rival_slaps` **[events.json]** | 37.759 | 1133 |  | 10: 37.76, 37.84, 37.91, 38.02, 38.45, 38.53 ... | `("Indias", 1, +0.35)` | is delighted. [India's] cleverest man, | the laughing rivals slap their thighs (court_act pose kneeslap) | -18 | -24.0 | -37.9 | hall |
| 50 | `twitch` **[events.json]** | 37.918 | 1138 |  | 4: 37.92, 38.30, 38.56, 38.84 | `("cleverest", 1, +0.04)` | delighted. India's [cleverest] man, beaten | the emperor's EYE TWITCH: a tiny comic spring 'dink' on each | -17 | -23.0 | -36.9 | hall |
| 51 | `emp_stand` **[events.json]** | 39.278 | 1178 |  |  | `("dal", 1, +0.00)` | beaten by [dal.] So the | on 'dal' he STANDS so fast: a robe whoosh, the bolster creaks | -14 | -20.0 | -33.9 | hall |
| 52 | `plume_dal` **[events.json]** | 39.308 | 1179 |  |  | `("dal", 1, +0.03)` | beaten by [dal.] So the | the plume WHIPS bolt upright: the big 'boing' | -10 | -16.0 | -29.9 | hall |
| 53 | `air_cut2` | 39.867 | 1196 |  |  | `@CUT2` | by dal. [So] the emperor | HARD CUT 2: a soft air puff | -22 | -28.0 | -41.9 | sky |
| 54 | `amb_blue` (bed) | 39.867 | 1196 | 52.767 |  | `@CUT2` | by dal. [So] the emperor | the courtyard at blue hour: first crickets, a far dog, the city settling, the cold air | -32 | -32.0 | -45.9 | yard |
| 55 | `fire_twig2` (bed) | 39.867 | 1196 | 52.767 |  | `@CUT2` | by dal. [So] the emperor | the twig fire crackling (louder in TALK, where it is close) | -29 | -29.0 | -42.9 | yard |
| 56 | `march` **[events.json]** | 39.928 | 1198 | 41.308 | 4: 39.93, 40.36, 40.80, 41.23 | `("So", 1, +0.00)` | by dal. [So] the emperor | the emperor MARCHES in: boot stomps on stone | -16 | -22.0 | -35.9 | yard |
| 57 | `fan_slow` **[events.json]** | 40.195 | 1206 |  | 9: 40.19, 40.96, 41.73, 42.50, 43.27, 44.04 ... | `("So", 1, +0.30)` | by dal. [So] the emperor | Birbal's palm-leaf fan, slow strokes at the fire | -25 | -31.0 | -44.9 | yard |
| 58 | `march_stop` **[events.json]** | 41.308 | 1239 |  |  | `("And", 3, +0.05)` | marches over. [And] finds this. | he stops DEAD: a stomp, a jangle of his sash | -14 | -20.0 | -33.9 | yard |
| 59 | `mrrp` **[events.json]** | 45.302 | 1359 |  |  | `("cat", 1, +0.00 "e")` | from the [cat?] But Birbal (end) | the cat's one offended 'mrrp' (with its look, ARGUE_T.catLook; just after the word 'cat?') | -11 | -17.0 | -30.9 | yard |
| 60 | `twig13_toss` **[events.json]** | 45.915 | 1377 |  |  | `("doesnt", 1, +0.05)` | But Birbal [doesn't] even look | Birbal flicks one twig into the fire | -24 | -30.0 | -43.9 | yard |
| 61 | `twig13_land` **[events.json]** | 46.215 | 1386 |  |  | `("doesnt", 1, +0.35)` | But Birbal [doesn't] even look | it lands: a crackle burst, the flames jump | -12 | -18.0 | -31.9 | yard |
| 62 | `fan3` **[events.json]** | 46.225 | 1387 |  | 3: 46.23, 46.54, 46.85 | `("even", 1, +0.30)` | Birbal doesn't [even] look up. | quick fan strokes at the flame | -18 | -24.0 | -37.9 | yard |
| 63 | `arms_up14` **[events.json]** | 48.274 | 1448 |  |  | `("Itll", 1, +0.00)` | it time. [It'll] never cook | 'It'll never cook up there!': both arms thrown up (robe whoosh) | -17 | -23.0 | -36.9 | yard |
| 64 | `plume14` **[events.json]** | 48.274 | 1448 | 49.524 |  | `("Itll", 1, +0.00)` | it time. [It'll] never cook | the plume VIBRATES bolt upright: a quivering spring | -15 | -21.0 | -34.9 | yard |
| 65 | `stamp14` **[events.json]** | 48.494 | 1455 |  |  | `("never", 1, +0.00)` | time. It'll [never] cook up | a stamp on 'never' | -14 | -20.0 | -33.9 | yard |
| 66 | `fan_point` **[events.json]** | 50.554 | 1517 |  | 3: 50.55, 51.03, 51.55 | `("My", 2, +0.00)` | not, Majesty? [My] fire is | the fan points: the fire, the pot, the lamp (three soft swishes) | -24 | -30.0 | -43.9 | yard |
| 67 | `amb_night2` (bed) | 52.367 | 1571 | 63.950 |  | `@MATCH1 -0.20` | between your lamp [was.] He's right. (end) and lamp was. [He's] right. From | the lake at night again: crickets, a far frog, still water | -30 | -30.0 | -43.9 | night |
| 68 | `bonfire` (bed) | 52.367 | 1571 | 63.950 |  | `@MATCH1 -0.20` | between your lamp [was.] He's right. (end) and lamp was. [He's] right. From | the guards' BONFIRE: a low roar + crackle (close and big in the tile view) | -27 | -27.0 | -40.9 | night |
| 69 | `air_match1` | 52.567 | 1577 |  |  | `@MATCH1` | between your lamp [was.] He's right. (end) and lamp was. [He's] right. From | MATCH 1: a soft airy swell through the 12 f dissolve | -21 | -27.0 | -40.9 | sky |
| 70 | `teeth_explain` **[events.json]** | 52.567 | 1577 |  | 81: 52.57, 52.70, 53.63, 53.77, 53.90, 54.03 ... | `("Hes", 3, +0.00)` | lamp was. [He's] right. From | chattering teeth (the man in 16 / 17a, guard 3 in 17b) | -12 | -18.0 | -31.9 | night |
| 71 | `spark_leaves` **[events.json]** | 53.204 | 1596 |  |  | `("across", 1, -0.15)` | right. From [across] a lake, | one dim spark leaves the lamp: a tiny crackle | -21 | -27.0 | -40.9 | night |
| 72 | `spark_trail` **[events.json]** | 53.204 | 1596 | 54.879 |  | `("across", 1, -0.15)` | right. From [across] a lake, | the spark drifts down the gold thread: a faint fizzing sparkle | -27 | -33.0 | -46.9 | night |
| 73 | `spark_dies` **[events.json]** | 54.879 | 1646 |  |  | `("less", 1, -0.07)` | warms you [less] than the | it dies in his palm: the small 'tss' | -12 | -18.0 | -31.9 | night |
| 74 | `moon_settles` **[events.json]** | 55.326 | 1660 |  |  | `("moon", 1, -0.40)` | the full [moon.] Wait, what? | the moon's silver glow settles on him: a soft glassy shimmer | -18 | -24.0 | -37.9 | sky |
| 75 | `ray_lean` **[events.json]** | 57.361 | 1721 |  |  | `("heat", 1, -0.07)` | You see, [heat] spreads thin. | 'heat': the first warm strokes lean out of the flames: a warm whoosh | -15 | -21.0 | -34.9 | night |
| 76 | `fan_flutter` **[events.json]** | 59.124 | 1774 |  | 13: 59.12, 59.48, 59.84, 60.20, 60.55, 60.91 ... | `("bonfire", 1, +0.15)` | by a [bonfire?] Twice as | guard 1 fans himself hard: a palm-leaf flutter | -20 | -26.0 | -39.9 | night |
| 77 | `phew` **[events.json]** | 59.480 | 1784 |  |  | `("bonfire", 1, +0.00 "e")` | by a [bonfire?] Twice as (end) | the bundle reaches guard 1 (one pace, fx T.rayReach1): 'phew!', too hot (just after the word 'bonfire?') | -16 | -22.0 | -35.9 | night |
| 78 | `sigh` **[events.json]** | 59.846 | 1795 |  |  | `("away", 1, -0.40)` | as far [away,] you get | the rays reach guard 2 (two paces): a content sigh | -21 | -27.0 | -40.9 | night |
| 79 | `ray_spark0` **[events.json]** | 61.873 | 1856 |  |  | `("Ten", 2, -0.07)` | the heat. [Ten] times as | the lone spark leaves the fire: a tiny crackle | -21 | -27.0 | -40.9 | night |
| 80 | `ray_spark_dies` **[events.json]** | 62.985 | 1890 |  |  | `("hundredth", 1, -0.07)` | far, a [hundredth.] Akbar looks | it dies in guard 3's palm: the same 'tss' as shot 16 | -13 | -19.0 | -32.9 | night |
| 81 | `amb_blue2` (bed) | 63.500 | 1905 | 70.333 |  | `@MATCH2 -0.20` | between far, a [hundredth.] Akbar looks (end) and a hundredth. [Akbar] looks at | the courtyard at blue hour again | -32 | -32.0 | -45.9 | yard |
| 82 | `fire_twig3` (bed) | 63.500 | 1905 | 70.333 |  | `@MATCH2 -0.20` | between far, a [hundredth.] Akbar looks (end) and a hundredth. [Akbar] looks at | the twig fire crackling | -29 | -29.0 | -42.9 | yard |
| 83 | `air_match2` | 63.700 | 1911 |  |  | `@MATCH2` | between far, a [hundredth.] Akbar looks (end) and a hundredth. [Akbar] looks at | MATCH 2: a soft airy swell | -21 | -27.0 | -40.9 | sky |
| 84 | `air_cut3` | 64.933 | 1948 |  |  | `@CUT3` | the pot. [Then] at the | HARD CUT 3: a soft air puff | -22 | -28.0 | -41.9 | sky |
| 85 | `plume_wide` **[events.json]** | 65.769 | 1973 |  |  | `("Then", 2, -0.07)` | the fire. [Then] he laughs, | 'Then he': the eyes go wide, the plume shoots up: boing | -12 | -18.0 | -31.9 | yard |
| 86 | `laugh` **[events.json]** | 66.009 | 1980 | 66.709 |  | `("laughs", 1, -0.07)` | Then he [laughs,] and pays | THE LAUGH: a big belly laugh, held under the narration (it bursts in the cut's first frames) | -12 | -18.0 | -31.9 | yard |
| 87 | `knee_slap` **[events.json]** | 66.423 | 1993 |  | 1: 66.42 | `("laughs", 1, +0.30)` | Then he [laughs,] and pays | the knee slap | -13 | -19.0 | -32.9 | yard |
| 88 | `lid_lift18` **[events.json]** | 66.709 | 2001 |  |  | `("pays", 1, -0.07)` | laughs, and [pays] the man | the lid lifts on 'pays': hinge creak + THE GOLD SHIMMER | -14 | -20.0 | -33.9 | yard |
| 89 | `take` **[events.json]** | 67.356 | 2021 |  |  | `("every", 1, -0.04)` | the man [every] coin. And | the casket into the poor man's arms: the coins shift, a soft 'oof' as he sags | -16 | -22.0 | -35.9 | yard |
| 90 | `guest_coins` (bed) | 68.567 | 2057 | 70.333 |  | `@S_19a` | between man every [coin.] And to (end) and every coin. [And] to this | 19a: the guest hugs his casket and rocks: soft coin jingles | -33 | -33.0 | -46.5 | yard |
| 91 | `amb_today` (bed) | 69.333 | 2080 | 73.900 |  | `@S_19b -0.50` | between to this [day,] when a (end) and this day, [when] a job | TODAY: a far city by day (traffic, a scooter, a crow, a far horn), the scaffolding's net in the breeze | -31 | -31.0 | -44.9 | today |
| 92 | `stove` (bed) | 69.333 | 2080 | 73.900 |  | `@S_19b -0.50` | between to this [day,] when a (end) and this day, [when] a job | the chai stove's soft blue-flame hiss | -34 | -34.0 | -47.9 | today |
| 93 | `fan_today` **[events.json]** | 70.191 | 2106 |  | 4: 70.19, 71.70, 72.41, 73.13 | `("when", 2, +0.30)` | this day, [when] a job | the contractor fans the stove | -27 | -33.0 | -46.9 | today |
| 94 | `foot_tap` **[events.json]** | 70.225 | 2107 |  | 3: 70.22, 70.64, 71.06 | `("job", 1, +0.00)` | when a [job] drags on | the owner's tapping foot | -25 | -31.0 | -44.9 | today |
| 95 | `cooker` | 70.578 | 2117 |  | 3: 70.58, 71.50, 72.19 | `("on", 1, -0.02)` | job drags [on] forever, Hindi | a NEIGHBOUR'S PRESSURE COOKER WHISTLES THREE TIMES (far, through a wall): someone's khichdi is done | -9 | -15.0 | -28.9 | today |
| 96 | `sip19` **[events.json]** | 70.628 | 2119 |  |  | `("drags", 1, +0.35)` | a job [drags] on forever, | the contractor's long slurp of chai (the glass at his lips: PAYOFF_T.sip + 0.35 s) | -21 | -27.0 | -40.9 | today |

Signature sounds: the twig fire's crackle (`fire_twig1..3`, `twig1_land`, `twig13_land`); the chattering teeth as a tuned wood-block rhythm (`teeth_night`, `teeth_explain`: one clack per picture jaw-clap); the lid's clack on 'No gold' (`lid_shut6`); the spark's 'tss' (`spark_dies`, `ray_spark_dies`); the plume's spring (`plume_yelp`, `plume_dal`, `plume14`, `plume_wide`); the cat's one 'mrrp' (`mrrp`); the neighbour's pressure cooker, three whistles (`cooker`).

Not an SFX event (in the voice): every spoken line, including 'Aha!' and the emperor's and Birbal's lines.
