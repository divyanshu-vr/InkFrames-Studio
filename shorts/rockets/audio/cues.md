# The Fireworks in America's Anthem (Mysore rockets) - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, mixed by `mix.py`. No samples. The one quotation (two bars of the US anthem's 'the rockets' red glare' phrase, public domain, cleared by main) is played on our own synthesized cornet. Voice = `shorts/rockets/voice/voice.wav` (LOCKED), gain only (no EQ, no compression, no pitch).

**Every time below comes from a WORD of `shorts/rockets/voice/words.json` (word, occurrence, offset in seconds; `timeline.py`).** Re-run after any timing change: `cd shorts/rockets/audio && ../../../.venv/Scripts/python.exe -I mix.py` (`--sheets` adds spectrogram sheets in `_check/`; `qa_audio.py` checks the result and writes `qa.json`). Renders are cached by a hash of the sources + every resolved time.

## Re-sync to the picture without code edits
- **Length:** `length.json` next to this file: `{"frames": 2255}` (30 fps). Current: **75.1667 s = 2255.00 frames = 3,608,000 samples** (length.json (frames)). The mix is always exactly this long.
  - `src/videos/rockets/timing.ts` TOTAL = ceil((last word end + TAIL 0.25) x 30) = 2255 frames for this take.
- **Picture sync:** `node shorts/rockets/audio/picture_sync.mjs` (from the project root) runs the film's own code (`src/videos/rockets/shots.ts`, the set cues, the scene modules) in node and rewrites `events.json` with the exact time of every shot boundary, set cue and staged FX event; then re-run `mix.py` and `qa_audio.py`.
- **Event times:** `events.json` maps any EVENT or MARKER name below to the absolute time of its picture frame (seconds = frame / 30): `{"tumbril_blast": 36.30, "X12": 45.5, "cooker_whistle#3": 47.9}`.
  - A number moves the event's start (its end keeps the same length); `[start, end]` sets both.
  - Moving a MARKER moves everything anchored to it: the music section boundaries, the tempo grids built on it and the SFX referencing it (e.g. `X2`..`X17B` = the crossfade centres, `CUT1`..`CUT4` = the hard cuts, `LIT`, `ONE`, `BLOW`, `MORPH`).
  - Multi-hit events (`cord_lash`, `night_rockets`, `skip`, `tumbril_blast`, `cooker_whistle`, `hammer`, `salvo`, `pyro`...): `name#k` moves hit k; `name#n` caps the number of hits.
- Overrides in use: BLOW_FX, BUBBLE, CANNON, CLINK, COMET_MORPH, CONGREVE, CUT1, CUT2, CUT3, CUT4, FIRES, HIMSELF, HOLD, LAUNCH, LAWYER, LID, LIT, PBURST, PFFT, PRESS, PSWELL, PUSH, SINGS, WHISTLE, X10, X12, X13, X14, X15, X16, X17, X17B, X2, X3, X4, X6, X7, X8, X9, airburst, airburst#1, airburst#2, airburst#n, bubble_pop, cannon, cannon#1, cannon#2, cannon#n, cheer, cooker_whistle, cooker_whistle#1, cooker_whistle#2, cooker_whistle#3, cooker_whistle#n, cord_lash, cord_lash#1, cord_lash#2, cord_lash#n, cord_snap, crate_lid, far_rocket, fifty_spread, flick, flop, fuse_burn, fuse_spark, fuses_lit, fuses_lit#1, fuses_lit#2, fuses_lit#3, fuses_lit#n, gauge, hammer, hammer#1, hammer#2, hammer#3, hammer#4, hammer#5, hammer#6, hammer#n, hat_pop, hero16, hero_land, hoist, hook_launch, hundreds_spread, iron_launch, jewel, kerchief, knee_slap, knee_slap#1, knee_slap#2, knee_slap#n, laugh, lift, match_fizz, morph_rocket, night_rockets, night_rockets#1, night_rockets#2, night_rockets#3, night_rockets#4, night_rockets#5, night_rockets#6, night_rockets#7, night_rockets#n, night_zig, paddy_land, paper_creak, paper_pfft, pcooker_creak, pcooker_puff, pen, pen2, pyro, pyro#1, pyro#2, pyro#3, pyro#4, pyro#5, pyro#6, pyro#n, pyro_bed, pyro_bed_density, rocket_one, rockets_fifty, rockets_hundreds, salvo, salvo#1, salvo#2, salvo#3, salvo#4, salvo#5, salvo#n, salvo_far, salvo_far#1, salvo_far#2, salvo_far#3, salvo_far#4, salvo_far#5, salvo_far#6, salvo_far#n, scribble, sip, skip, skip#1, skip#2, skip#3, skip#n, skip2, skip2#1, skip2#2, skip2#3, skip2#n, skip2_pass, skip_pass, spyglass, stencil, teacup, tumbril_blast, tumbril_blast#1, tumbril_blast#2, tumbril_blast#n, whistle_dur, whiteout, whizz, whizz#1, whizz#2, whizz#3, whizz#n.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,608,000 samples = 75.1667 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |
| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |
| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space) / the synthesis of every effect (one shared whistle core: rocket = cooker) |
| `music.py` / `instruments.py` | the score / the synthesized instruments (nadaswaram, thavil, fife, field drum, cornet...) |
| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA (`qa.json`) / spectrogram sheets |
| `picture_sync.mjs` / `events.json` / `length.json` | picture -> sound sync / the synced times / the exact length |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.3 dBTP**, LRA 3.4 LU, max momentary -8.5 LUFS, max short-term -11.6 LUFS
- Stems: voice -14.3 LUFS, music -25.5 LUFS, sfx -30.6 LUFS (master gain +3.39 dB, the same on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.3 dBTP): max gain reduction 4.25 dB (4.25 dB on speech, >1 dB on 1.72 % of speech), active (>0.1 dB) on 7.34 % of samples
- Key words, voice minus bed (K-weighted over the word): 'firework.' +18.1 dB, 'Light(Hide)' +28.1 dB, 'them#2' +20.4 dB, 'Wait' +33.9 dB, 'what' +36.5 dB, 'lit' +9.9 dB, 'One' +13.4 dB, 'hundreds' +7.3 dB, 'blow' +11.1 dB, 'up#2' +7.8 dB, 'whistle' +13.2 dB, 'blast' +10.3 dB, 'glare' +14.6 dB, 'Mysore#2' +4.3 dB
- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= 4 LU in 300 ms windows; music up to 5 dB, SFX up to 3 dB): music dipped on 46.8 % of the film (mean 2.5 dB when active, max 5.0 dB), SFX on 43.6 % (max 3.0 dB)
- After the last word ends (74.89 s) the voice stem is at -67.7 dBFS RMS; the tiny thavil + jalra button sits there, never on 'firework.'.

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         3.4 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.7 LUFS
    LRA high:  -12.3 LUFS
  True peak:
    Peak:       -1.3 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section | from s | to s | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |
|---|---|---|---|---|---|---|---|---|---|---|
| hook | 0.00 | 8.03 | -13.2 | -23.8 | -32.8 | -23.3 | 10.1 | 10.0 | 5.4 | 0.8 |
| camp | 8.03 | 14.30 | -12.8 | -23.3 | -32.9 | -22.9 | 10.1 | 9.7 | 7.1 | 4.7 |
| hyder | 14.30 | 17.67 | -14.8 | -27.8 | -41.1 | -27.6 | 12.8 | 12.7 | 7.1 | 4.9 |
| night | 17.67 | 24.70 | -16.2 | -28.4 | -33.4 | -27.4 | 11.2 | 11.4 | 7.2 | 3.7 |
| dawn | 24.70 | 27.80 | -14.4 | -24.9 | -34.1 | -24.5 | 10.1 | 9.8 | 5.4 | 3.4 |
| ladder | 27.80 | 34.10 | -13.5 | -24.0 | -25.4 | -21.6 | 8.2 | 7.8 | 4.9 | 0.6 |
| chaos | 34.10 | 36.97 | -13.0 | -24.6 | -28.9 | -23.8 | 10.7 | 10.2 | 6.1 | 0.3 |
| surrender | 36.97 | 39.78 | -12.0 | -23.7 | -34.3 | -23.3 | 11.3 | 11.2 | 6.4 | 2.9 |
| wait | 39.78 | 40.40 | -20.0 | -27.9 | -45.4 | -27.8 | 7.8 | 11.3 | 5.7 | 5.2 |
| chart | 40.40 | 45.50 | -15.2 | -27.5 | -32.1 | -26.9 | 11.7 | 11.6 | 7.3 | 3.8 |
| kitchen | 45.50 | 49.93 | -15.1 | -28.9 | -32.7 | -27.4 | 12.3 | 11.5 | 9.3 | 6.0 |
| iron | 49.93 | 53.33 | -14.7 | -25.1 | -32.9 | -24.6 | 9.9 | 7.1 | 4.8 | 3.5 |
| seringa | 53.33 | 56.10 | -14.8 | -26.1 | -32.5 | -25.2 | 10.4 | 9.5 | 4.9 | 2.6 |
| sea | 56.10 | 57.83 | -14.5 | -25.8 | -31.0 | -24.6 | 10.2 | 9.6 | 6.0 | 5.0 |
| woolwich | 57.83 | 62.00 | -14.9 | -26.7 | -35.7 | -26.3 | 11.4 | 10.3 | 8.3 | 5.2 |
| mchenry | 62.00 | 67.00 | -15.2 | -26.7 | -27.8 | -24.2 | 9.1 | 7.9 | 4.7 | 2.4 |
| dawnflag | 67.00 | 68.30 | -12.1 | -23.5 | -34.7 | -23.1 | 11.0 | 10.5 | 8.5 | 8.0 |
| stadium | 68.30 | 73.43 | -15.1 | -25.9 | -33.6 | -25.3 | 10.2 | 10.9 | 4.8 | 1.5 |
| callback | 73.43 | 75.17 | -14.3 | -31.0 | -37.2 | -30.3 | 16.0 | 15.7 | 14.4 | 13.4 |

Tightest words (voice - bed, 400 ms window): 'fort,' 64.32 s 3.0 LU, 'fire,' 31.42 s 3.1 LU, 'happens.' 27.37 s 3.4 LU, 'begins,' 26.13 s 3.9 LU, 'metal.' 47.98 s 4.0 LU, 'capital,' 55.84 s 4.4 LU, 'pond.' 33.74 s 4.5 LU, 'them.' 3.66 s 4.6 LU, 'at' 63.78 s 4.6 LU, 'more' 52.75 s 4.6 LU, 'Mysore.' 72.75 s 4.7 LU, 'cannon' 31.24 s 4.7 LU, 'anyone.' 22.34 s 4.9 LU, 'iron.' 50.93 s 4.9 LU

## Music map (original score: Sa = D; the Indian motif in raga-flavoured Hamsadhwani S R G P N; the British camp and the explainer in G major; the sea lilt and the anthem quote in D)
Ducking: -3 dB broadband + -2.5 dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks (keyed from words.json + the measured voice energy). Music target per section, LU under the voice (after ducking): hook -9.5, camp -10.0, hyder -12.0, night -11.5, dawn -9.5, ladder -8.5, chaos -10.0, surrender -11.5, chart -11.0, kitchen -11.5, iron -9.5, seringa -10.5, sea -10.5, woolwich -10.5, mchenry -10.0, dawnflag -11.0, stadium -9.5, callback -13.0. Applied section gains (dB): hook -1.5, camp -1.2, hyder -4.8, night -5.3, dawn -3.2, ladder -3.9, chaos -0.6, surrender +1.6, chart -4.1, kitchen -5.4, iron -4.8, seringa -3.8, sea -3.4, woolwich -5.3, mchenry -3.9, dawnflag +1.2, stadium -5.0, callback -0.9.

The rocket motif (8ths): `S R G . P N S' .` rising (the rocket), `N P G R S` coming down. It rises with the lashing in the hook, is Hyder's cool low phrase, the dawn war call, the three ladder steps (S / R / G on 'One' / 'fifty' / 'hundreds', climbing to high Sa on 'cannon'), returns proud on 'Mysore's rockets were iron' (with the same three steps for 'more pressure, more push, more distance'), slow at Seringapatam, and comes home on 'grandchild ... Mysore' when the anthem quote's held A bends into the nadaswaram.

| section | from (anchor) | s | to | s | music |
|---|---|---|---|---|---|
| hook | `start` | 0.00 | `@X3` | 8.03 | NADASWARAM + THAVIL + ottu drone (D Hamsadhwani): the rocket motif rising with the lashing, the band hit on 'lit', the plain |
| camp | `@X3` | 8.03 | `@CUT1` | 14.30 | the British FIFE-AND-DRUM quickstep (G major 120): spyglass peering, 'ha-ha-ha' on 'laugh', a Diwali twinkle; stops dead on the cut |
| hyder | `@CUT1` | 14.30 | `@X6` | 17.67 | Hyder: cool and regal: tanpura + ottu, mridangam, a low nadaswaram phrase; drone only under 'Light them.' |
| night | `@X6` | 17.67 | `@X7` | 24.70 | smug fife 'ta-da' on 'right', then the sly night: pizzicato tiptoe, bassoon wobbles, a deflating 'wah', a dainty tea figure |
| dawn | `@X7` | 24.70 | `@X8` | 27.80 | dawn drums: kettledrums + thavil building, the nadaswaram war call on 'Battle', a weird riser into 'One' |
| ladder | `@X8` | 27.80 | `@X9` | 34.10 | 'One' (Sa) / 'fifty' (Ri) / 'hundreds' (Ga): three tutti steps up, then the battle groove (137 bpm) climbing to high Sa on 'cannon' |
| chaos | `@X9` | 34.10 | `@X10` | 36.97 | the groove darkens into suspense under 'two British ammunition carts', then STOPS for the tumbril blasts |
| surrender | `@X10` | 36.97 | `@WAIT` | 39.78 | the British fife theme DEFLATED (minor, limp drum) for the handkerchief; stop |
| wait | `@WAIT` | 39.78 | `@CUT2` | 40.40 | silence under 'Wait, what?', then a tiny double-take sting after 'what?' |
| chart | `@CUT2` | 40.40 | `@X12` | 45.50 | the EXPLAINER (G major 123): pizzicato, bassoon staccato, glock; tension as the paper swells, a deflating slide on the 'pfft' |
| kitchen | `@X12` | 45.50 | `@X13` | 49.93 | the kitchen: the explainer with a mridangam flavour, holes for the three whistles, a heavy 'thick metal' chord, a sad 'wah' for the paper cooker |
| iron | `@X13` | 49.93 | `@X14` | 53.33 | 'Mysore's rockets were iron': the nadaswaram motif returns proud (D); three steps up 'more pressure, more push, more distance' into the launch |
| seringa | `@X14` | 53.33 | `@CUT3` | 56.10 | Seringapatam: a harp gliss (time), the motif slow and dignified on nadaswaram, a sober British drum and brass on 'take' |
| sea | `@CUT3` | 56.10 | `@X15` | 57.83 | the SEA LILT (6/8): concertina, penny whistle, pizzicato bass |
| woolwich | `@X15` | 57.83 | `@X16` | 62.00 | Woolwich: the lilt as a workshop (bassoon, pizz, glock), a proud flourish on 'Congreve', a POMPOUS fanfare on 'names them after himself' |
| mchenry | `@X16` | 62.00 | `@X17` | 67.00 | dark rain-and-drums: military snare rolls, bass drum, low brass + string tremolo (D minor); softer for the lawyer |
| dawnflag | `@X17` | 67.00 | `@X17B` | 68.30 | the storm clears: a soft bright D-major chord swells (strings, choir, a cornet) |
| stadium | `@X17B` | 68.30 | `@CUT4` | 73.43 | hush; the ANTHEM QUOTE (<= 2 bars, solo cornet) on 'the rockets' red glare'; the held note bends into the nadaswaram motif on 'grandchild', full band to 'Mysore.' |
| callback | `@CUT4` | 73.43 | `end` | 75.17 | the drone + a sly two-note nadaswaram tag; the bed -12 dB under 'firework.'; a tiny button |

Tempo grids (from two word markers each; a new take or a marker override re-times them):

- hook: beat 0 = 0.000 s (frame 0.0), 0.5637 s/beat = 106.4 bpm
- camp: beat 0 = 8.596 s (frame 257.9), 0.5003 s/beat = 119.9 bpm
- hyder: beat 0 = 14.510 s (frame 435.3), 0.6247 s/beat = 96.1 bpm
- night: beat 0 = 19.648 s (frame 589.4), 0.5485 s/beat = 109.4 bpm
- dawn: beat 0 = 25.346 s (frame 760.4), 0.6100 s/beat = 98.4 bpm
- battle: beat 0 = 29.530 s (frame 885.9), 0.4367 s/beat = 137.4 bpm
- surrender: beat 0 = 37.180 s (frame 1115.4), 0.7510 s/beat = 79.9 bpm
- chart: beat 0 = 40.454 s (frame 1213.6), 0.5063 s/beat = 118.5 bpm
- kitchen: beat 0 = 45.604 s (frame 1368.1), 0.4744 s/beat = 126.5 bpm
- iron: beat 0 = 50.028 s (frame 1500.8), 0.5348 s/beat = 112.2 bpm
- seringa: beat 0 = 53.332 s (frame 1600.0), 0.8560 s/beat = 70.1 bpm
- sea: beat 0 = 56.176 s (frame 1685.3), 0.6600 s/beat = 90.9 bpm
- woolwich: beat 0 = 58.048 s (frame 1741.4), 0.7300 s/beat = 82.2 bpm
- mchenry: beat 0 = 62.200 s (frame 1866.0), 0.5300 s/beat = 113.2 bpm
- grand: beat 0 = 71.426 s (frame 2142.8), 0.4400 s/beat = 136.4 bpm

| time s | frame | music event |
|---|---|---|
| 1.13 | 34 | the ROCKET MOTIF rises on nadaswaram with the lashing ('iron tubes of gunpowder to swords'): S R G . P N S' |
| 3.38 | 101 | SPARK on 'lit': the band hits (thavil dhi + nagara + jalra + cymbal), nadaswaram high Sa; the full thavil groove for the reveal |
| 7.33 | 220 | 'with the British': a British field-drum roll creeps in under the last Indian phrase (into the camp) |
| 8.10 | 243 | the BRITISH CAMP (G major 120): fife pickup, quickstep; a nervous trill while they 'spot soldiers carrying', then a slow incredulous slide up for 'ten-foot bamboo rockets' |
| 11.60 | 348 | 'they laugh': the fife's HA-HA-HA (G6 D6 B5) with three rimshots |
| 13.46 | 404 | the Diwali bubble pops: a glock twinkle up the Indian scale (S R G P N S', a wink at the motif) |
| 14.30 | 429 | HARD CUT 1: the British march stops dead on the cut |
| 14.30 | 429 | HYDER (D, 96): tanpura + ottu from the cut, a slow mridangam, veena plucks; a cool low nadaswaram P G R S for 'Hyder Ali, doesn't even look up' |
| 17.16 | 515 | 'Light them.' (the whisper): the drone only, dipped 9 dB; the soft thavil 'dhom' + jalra land AFTER 'them.' |
| 18.96 | 569 | 'the British are right': a smug little fife 'ta-da' + a drum drag |
| 19.65 | 589 | THAT NIGHT (D minor 109): pizzicato tiptoe D-A, off-beat F-A plucks, glock stars (crickets are SFX) |
| 20.34 | 610 | the rockets 'wobble, zigzag': the bassoon wobbles (wide shake, slides), then zigzags A-D-A-D |
| 21.84 | 655 | 'barely hurt anyone': bassoon creeps down F-E-Eb-D, a muted-brass 'wah-wahhh' deflates |
| 22.84 | 685 | 'Why waste a cannonball on a firework?': a dainty tea-time glock + pizz figure (G major); the teacup clink (SFX) is the button |
| 24.70 | 741 | DAWN: ottu + low string tremolo, Mysore's kettledrums (nagara) roll in |
| 25.35 | 760 | 'Then the Battle of Pollilur begins': thavil + nagara + cymbal, the nadaswaram WAR CALL P - S' |
| 27.05 | 811 | 'something weird happens': an Eb-minor string tremolo swell (the weird half-step), a quivering nadaswaram, a timpani roll + reverse cymbal into 'One' |
| 27.74 | 832 | ladder step 'one': tutti on Sa (D) (horns, tuba, strings, timpani, nagara, thavil) |
| 28.81 | 864 | ladder step 'fifty': tutti on Ri (E) (horns, tuba, strings, timpani, nagara, thavil) |
| 29.48 | 884 | ladder step 'hundreds': tutti on Ga (F#) (horns, tuba, strings, timpani, nagara, thavil) |
| 30.40 | 912 | the motif keeps climbing (P, N) to HIGH SA on 'cannon' (battle grid beat 4) |
| 32.15 | 965 | 'skipping across the ground like stones on a pond': the motif tumbles down in bouncing 16ths (glock skips), back up for 'pond' |
| 34.10 | 1023 | 'Somewhere in the chaos': the groove thins to a suspense build (thavil ta-ka, a D/Eb string tremolo, timpani roll)... |
| 36.18 | 1085 | ...and the music STOPS DEAD before 'blow': the tumbril blasts (SFX) play in the clear |
| 37.18 | 1115 | 'By mid-morning... waving his handkerchief': the camp's fife tune DEFLATED (G minor, drooping pitch, limp drum, a sinking tuba) |
| 39.78 | 1193 | STOP: silence under 'Wait, what?' |
| 40.23 | 1207 | the double-take STING right after 'what?': 'ba-DING' (pizz + timpani, then pizz + glock), into the cut |
| 40.45 | 1214 | the EXPLAINER on 'You see' (G major 123): pizz bass + off-beat plucks, bassoon staccato, a glock sparkle for 'fireworks' |
| 43.49 | 1305 | 'And paper can only': repeated pizz creeping up and speeding, a string tremolo swell... the 'pfft' on 'only': a bassoon slide down, then the plucks tiptoe on |
| 47.64 | 1429 | 'THICK metal': a heavy tuba + timpani + low strings G chord (sturdy), before the third whistle on 'metal' |
| 49.22 | 1476 | the paper cooker bursts: a sad muted-brass 'wah-wahhh' (Bb-A, falling) |
| 50.03 | 1501 | 'Mysore's rockets were IRON': the rocket motif returns PROUD on nadaswaram + thavil (D); the iron 'clong' is SFX |
| 51.65 | 1549 | 'more pressure, more push, more distance': the ladder's three steps again (Sa, Ri, Ga), the launch whistle (SFX) keeps climbing |
| 53.33 | 1600 | SERINGAPATAM 1799: a harp gliss (nineteen years pass), golden strings, the motif slow and dignified on nadaswaram (6/8, 70) |
| 55.04 | 1651 | 'the British take Mysore's capital': a field-drum roll + a sober Bb horn chord |
| 56.10 | 1683 | HARD CUT 3 -> the SEA LILT (D major 6/8, 91): concertina oom-pa-pa, pizz bass, penny whistle tune |
| 57.83 | 1735 | WOOLWICH: the lilt as a workshop (pizz, bassoon); a proud cornet arpeggio + glock sparkle on 'Congreve' |
| 60.97 | 1829 | 'and names them after HIMSELF': a POMPOUS fanfare (cornets ta-ta-ta-TAAA, tuba, timpani roll + crash), ringing into the storm |
| 62.00 | 1860 | FORT McHENRY (D minor 113): string tremolo, a tuba pedal, military snare rolls + bass drum; a brass stab + crash on 'fires'; a tuba walk down D-C-Bb-A |
| 65.01 | 1950 | 'a lawyer watching from a ship writes a poem': the drums thin away, F major strings rise gently (D-F-A-D) |
| 67.00 | 2010 | DAWN: the storm clears into a soft D-major chord (strings, choir 'aah', a distant cornet A) |
| 69.06 | 2072 | THE ANTHEM QUOTE (2 bars, solo cornet, D major: F# F# | F# G A | A) sung WITH the narrator's 'the rockets' red glare'; its A is held... |
| 71.43 | 2143 | ...and on 'grandchild' (the pyro trail turns into a Mysore rocket) the held A BECOMES the nadaswaram: the motif comes home P N S' N P G R -> S on 'Mysore' |
| 72.75 | 2182 | 'from MYSORE.': the full band lands on Sa (horns, tuba, nagara, thavil, cymbal), cut by HARD CUT 4 |
| 73.49 | 2205 | CALLBACK (HARD CUT 4): the drone and a sly nadaswaram G-R wink under 'Not bad', a soft Sa with a gamaka on 'Diwali' (-12 dB under 'firework.'), a tiny thavil + jalra button |

## What the picture should align to (frames at 30 fps for this take; every one moves with its word)
- cord wraps (lashing): **frame 0** (0.000 s) -> end 0.700 s (frame 21) hits at frames [0, 8]  `cord_lash`
- the cord yanked tight: **frame 21** (0.700 s)  `cord_snap`
- the fuse catches: **frame 33** (1.090 s)  `fuse_spark`
- THE LAUNCH on 'lit' -> it comes down in the paddy: **frame 100** (3.342 s) -> end 6.742 s (frame 202)  `hook_launch`
- the paddy landing: **frame 202** (6.742 s)  `paddy_land`
- Hyder's reed pen (to the flick): **frame 429** (14.300 s) -> end 16.864 s (frame 506)  `pen`
- spyglass snaps open: **frame 260** (8.666 s)  `spyglass`
- the officers burst out laughing: **frame 344** (11.478 s) -> end 12.410 s (frame 372)  `laugh`
- knee slap: **frame 408** (13.586 s) hits at frames [408, 427]  `knee_slap`
- Diwali bubble pops in: **frame 404** (13.460 s)  `bubble_pop`
- Hyder's two-finger flick (before the whisper): **frame 506** (16.864 s)  `flick`
- the fuses catch (after the whisper): **frame 528** (17.589 s) -> end 18.527 s (frame 556) hits at frames [528, 528, 529]  `fuses_lit`
- first-night rocket launches: **frame 578** (19.274 s) -> end 22.828 s (frame 685) hits at frames [578, 585, 618, 619, 620, 623, 646]  `night_rockets`
- the cook-pot flop (clank): **frame 654** (21.792 s) -> end 23.962 s (frame 719)  `flop`
- teacup on its saucer: **frame 717** (23.905 s)  `teacup`
- dawn kettledrums: **frame 744** (24.794 s) -> end 27.736 s (frame 832)  `war_drums`
- the wrong-army cheer (freezes at the end): **frame 762** (25.416 s) -> end 26.976 s (frame 809)  `cheer`
- hero rocket launch ('One'): **frame 816** (27.186 s) -> end 28.186 s (frame 846)  `rocket_one`
- the hero rocket strikes the ground: **frame 846** (28.186 s)  `hero_land`
- fifty launch: **frame 843** (28.108 s) -> end 31.308 s (frame 939)  `rockets_fifty`
- hundreds launch: **frame 865** (28.830 s) -> end 33.330 s (frame 1000)  `rockets_hundreds`
- the cannon (kick): **frame 936** (31.212 s) hits at frames [936, 949]  `cannon`
- skipper 1: launch -> bounces: **frame 947** (31.567 s) -> end 32.614 s (frame 978) hits at frames [960, 970, 978]  `skip`
- skipper 2: launch -> bounces: **frame 980** (32.681 s) -> end 33.694 s (frame 1011) hits at frames [993, 1003, 1011]  `skip2`
- rockets whizz over the square: **frame 1029** (34.290 s) hits at frames [1029, 1040, 1056]  `whizz`
- TUMBRIL BLASTS (cart 1, cart 2): **frame 1088** (36.268 s) hits at frames [1088, 1097]  `tumbril_blast`
- the gunner's hat pops off: **frame 1090** (36.318 s)  `hat_pop`
- debris: **frame 1095** (36.508 s) -> end 37.960 s (frame 1139)  `debris`
- handkerchief waves: **frame 1147** (38.232 s) -> end 39.872 s (frame 1196)  `kerchief`
- paper tube swells: **frame 1305** (43.492 s) -> end 44.005 s (frame 1320)  `paper_creak`
- paper tube 'pfft': **frame 1320** (44.005 s)  `paper_pfft`
- THE shape match: **frame 1356** (45.200 s) -> end 45.850 s (frame 1376)  `shape_match`
- cooker whistles x3: **frame 1390** (46.344 s) hits at frames [1390, 1412, 1437]  `cooker_whistle`
- paper cooker bursts: **frame 1476** (49.216 s)  `pcooker_puff`
- iron 'clong': **frame 1539** (51.308 s)  `iron_clang`
- gauge swings: **frame 1549** (51.648 s) -> end 52.198 s (frame 1566)  `gauge`
- iron rocket launches: **frame 1580** (52.682 s) -> end 54.233 s (frame 1627)  `iron_launch`
- crate lid drops: **frame 1624** (54.142 s)  `crate_lid`
- hammer strikes: **frame 1634** (54.462 s) -> end 56.100 s (frame 1683) hits at frames [1634, 1643, 1647, 1649, 1660, 1673]  `hammer`
- surf under the masula boat: **frame 1687** (56.220 s)  `surf`
- crate hoisted: **frame 1690** (56.326 s) -> end 57.796 s (frame 1734)  `hoist`
- the tube lifted from its velvet case: **frame 1744** (58.148 s)  `lift`
- the jewel moment: **frame 1751** (58.368 s)  `jewel`
- stencil brush: **frame 1823** (60.781 s) -> end 61.328 s (frame 1840)  `stencil`
- thunder: **frame 1862** (62.050 s) hits at frames [1862, 1934]  `thunder`
- the hero rocket falls over the fort: **frame 1854** (61.800 s) -> end 64.270 s (frame 1928)  `hero16`
- the bombs bursting in air: **frame 1928** (64.270 s) hits at frames [1928, 1956]  `airburst`
- Erebus salvo launches: **frame 1891** (63.030 s) hits at frames [1891, 1897, 1903, 1909, 1915]  `salvo`
- Key's pen ('writes' -> 'poem'): **frame 1982** (66.072 s) -> end 66.672 s (frame 2000)  `scribble`
- the near pyro comets (launches; bursts + 1.25 s): **frame 2077** (69.224 s) hits at frames [2077, 2082, 2087, 2092, 2098, 2103]  `pyro`
- the pyro bed: **frame 2081** (69.352 s) -> end 73.733 s (frame 2212)  `pyro_bed`
- the trail turns into a Mysore rocket: **frame 2120** (70.656 s) -> end 73.433 s (frame 2203)  `morph_rocket`
- Hyder's pen (to the look up): **frame 2203** (73.433 s) -> end 73.766 s (frame 2213)  `pen2`
- callback rocket: **frame 2197** (73.236 s) -> end 74.406 s (frame 2232)  `far_rocket`
- crossfade centres X2..X17B and the hard cuts: X2 124, X3 241, X4 340, CUT1 429, X6 530, X7 741, X8 834, X9 1023, X10 1109, CUT2 1212, X12 1365, X13 1498, X14 1600, CUT3 1683, X15 1735, X16 1860, X17 2010, X17B 2049, CUT4 2203
- the music stops dead for the blasts from 36.18 s and for 'Wait, what?' from 39.72 s; the anthem quote: frames 2072-2143; the music's morph into the nadaswaram: frame 2143 ('grandchild'); the picture's comet morph: frame 2180 ('Mysore', where the motif lands on Sa)

## Markers (music + transitions; overridable by name in events.json)
| marker | s | frame | anchor | words | meaning |
|---|---|---|---|---|---|
| `X2` | 4.133 | 124.0 | `Mid(("them", 1, +0.00 "e"), ("Its", 1, +0.00))` | between and lit [them.] It's 1780 (end) and lit them. [It's] 1780 near | crossfade into shot 2: the macro's rise -> the plain (f 124) |
| `X3` | 8.033 | 241.0 | `Mid(("British", 1, +0.00 "e"), ("When", 1, +0.00))` | between with the [British.] When British (end) and the British. [When] British officers | crossfade into shot 3: the British camp (f 241) |
| `X4` | 11.333 | 340.0 | `("they", 1, +0.00) -2 f` | bamboo rockets, [they] laugh. Fireworks? | 6 f crossfade into shot 4: the laughing faces + the Diwali bubble (2 f before 'they'; f 340) |
| `CUT1` | 14.300 | 429.0 | `("But", 1, +0.00) -2 f` | Diwali already? [But] Mysore's ruler, | HARD CUT 1: the British camp -> Hyder Ali on his elephant (f 429) |
| `X6` | 17.667 | 530.0 | `Mid(("them", 2, +0.00 "e"), ("And", 3, +0.00))` | between up. Hide [them.] And at (end) and Hide them. [And] at first, | crossfade into shot 6: NIGHT at the camp (f 530) |
| `X7` | 24.700 | 741.0 | `Mid(("firework", 1, +0.00 "e"), ("Then", 1, +0.00))` | between on a [firework?] Then, the (end) and a firework? [Then,] the Battle | crossfade into shot 7: DAWN, the square forms (f 741) |
| `X8` | 27.800 | 834.0 | `Mid(("happens", 1, +0.00 "e"), ("One", 1, +0.00))` | between something weird [happens.] One rocket, (end) and weird happens. [One] rocket, then | crossfade into shot 8: the ride-along ladder (f 834) |
| `X9` | 34.100 | 1023.0 | `Mid(("pond", 1, +0.00 "e"), ("Somewhere", 1, +0.00))` | between on a [pond.] Somewhere in (end) and a pond. [Somewhere] in the | crossfade into shot 9: inside the square, the carts (f 1023) |
| `X10` | 36.967 | 1109.0 | `Mid(("up", 2, +0.00 "e"), ("By", 1, +0.00))` | between carts blow [up.] By mid (end) and blow up. [By] mid -morning, | crossfade into shot 10: Baillie's palanquin (f 1109) |
| `CUT2` | 40.400 | 1212.0 | `("You", 1, +0.00) -2 f` | Wait, what? [You] see, in | HARD CUT 2: the white smoke -> the CHART (f 1212) |
| `X12` | 45.500 | 1365.0 | `Mid(("pressure", 1, +0.00 "e"), ("Ever", 1, +0.00))` | between so much [pressure.] Ever heard (end) and much pressure. [Ever] heard a | THE shape-match dissolve: the iron tube end -> the cooker lid (f 1365) |
| `X13` | 49.933 | 1498.0 | `Mid(("first", 2, +0.00 "e"), ("Mysores", 2, +0.00))` | between would burst [first.] Mysore's rockets (end) and burst first. [Mysore's] rockets were | crossfade back to the chart: iron (f 1498) |
| `X14` | 53.333 | 1600.0 | `Mid(("distance", 1, +0.00 "e"), ("Nineteen", 1, +0.00))` | between push, more [distance.] Nineteen years (end) and more distance. [Nineteen] years later, | crossfade into 14a: SERINGAPATAM 1799, golden (f 1600) |
| `CUT3` | 56.100 | 1683.0 | `("and", 7, +0.00) -2 f` | Mysore's capital, [and] some of | HARD CUT 3: Seringapatam -> the ship at sea (f 1683) |
| `X15` | 57.833 | 1735.0 | `Mid(("England", 1, +0.00 "e"), ("An", 2, +0.00))` | between up in [England.] An inventor (end) and in England. [An] inventor named | crossfade into 15: WOOLWICH (f 1735) |
| `X16` | 62.000 | 1860.0 | `Mid(("himself", 1, +0.00 "e"), ("In", 5, +0.00))` | between them after [himself.] In 1814, (end) and after himself. [In] 1814, Britain | crossfade into 16: FORT McHENRY, night rain (f 1860) |
| `X17` | 67.000 | 2010.0 | `Mid(("poem", 1, +0.00 "e"), ("So", 2, +0.00))` | between writes a [poem.] So every (end) and a poem. [So] every time | crossfade into 17a: DAWN, the giant flag (f 2010) |
| `X17B` | 68.300 | 2049.0 | `("crowd", 1, +0.00) -2 f` | an American [crowd] sings about | crossfade into 17b: the STADIUM (on 'crowd' - 2 f; f 2049) |
| `CUT4` | 73.433 | 2203.0 | `("Not", 1, +0.00) -2 f` | from Mysore. [Not] bad for | HARD CUT 4: the stadium -> 1780, Hyder looks up (f 2203) |
| `LIT` | 3.382 | 101.5 | `("lit", 1, -0.04)` | swords, and [lit] them. It's | the rocket man lets go: the LAUNCH on 'lit' (hook TIMES.launch; the hook's band hit) |
| `LAUGH` | 11.598 | 347.9 | `("laugh", 1, +0.00)` | rockets, they [laugh.] Fireworks? Is | the officers burst out laughing (the fife's 'ha-ha-ha') |
| `BUBBLE` | 13.460 | 403.8 | `("Diwali", 1, -0.07)` | Is it [Diwali] already? But | the Diwali thought bubble pops in (camp TIMES.bubble) |
| `HIDE` | 17.164 | 514.9 | `("Hide", 1, +0.00)` | look up. [Hide] them. And | Hyder's whispered 'Light them.' starts (the bed nearly vanishes) |
| `HIDE_E` | 17.584 | 527.5 | `("them", 2, +0.00 "e")` | up. Hide [them.] And at (end) | end of the whisper: the soft 'dhom', the fuses catch |
| `RIGHT` | 18.956 | 568.7 | `("right", 1, +0.00)` | British are [right.] That night, | 'the British are right': the smug fife 'ta-da' |
| `CLINK` | 23.905 | 717.2 | `("cannonball", 1, +0.38)` | waste a [cannonball] on a | the officer's cup back down on its saucer after the sip (his k -> 0.12 key + 10 f) |
| `BATTLE` | 25.346 | 760.4 | `("Battle", 1, +0.00)` | Then, the [Battle] of Polilur | 'Then the Battle of Pollilur begins': drums + nadaswaram war call |
| `WEIRD` | 27.046 | 811.4 | `("weird", 1, +0.00)` | and something [weird] happens. One | 'something weird happens': the riser into the ladder |
| `ONE` | 27.786 | 833.6 | `("One", 1, +0.00)` | weird happens. [One] rocket, then | ladder step 1 ('One rocket.'): Sa |
| `FIFTY` | 28.858 | 865.7 | `("fifty", 1, +0.00)` | rocket, then [fifty,] then hundreds, | ladder step 2 ('Then fifty.'): Ri |
| `HUNDREDS` | 29.530 | 885.9 | `("hundreds", 1, +0.00)` | fifty, then [hundreds,] screaming in | ladder step 3 ('Then hundreds,'): Ga -> the battle groove |
| `CANNON` | 31.212 | 936.4 | `("cannon", 1, -0.04)` | with the [cannon] fire, skipping | the British cannon answers (the camera's small kick) |
| `STONES` | 33.024 | 990.7 | `("stones", 1, +0.00)` | ground like [stones] on a | 'like stones on a pond' (battle grid beat 8) |
| `BLOW` | 36.248 | 1087.4 | `("blow", 1, +0.00)` | ammunition carts [blow] up. By | 'blow up': the music stops for the tumbril blasts |
| `MID` | 37.180 | 1115.4 | `("mid", 1, +0.00)` | up. By [mid] -morning, the | 'By mid-morning': the deflated British fife (surrender grid beat 0) |
| `WAVING` | 38.682 | 1160.5 | `("waving", 1, +0.00)` | commander is [waving] his handkerchief. | the handkerchief waves (surrender grid beat 2) |
| `WAIT` | 39.782 | 1193.5 | `("Wait", 1, +0.00)` | his handkerchief. [Wait,] what? You | 'Wait, what?' (no music under it) |
| `WHAT_E` | 40.214 | 1206.4 | `("what", 1, +0.00 "e")` | handkerchief. Wait, [what?] You see, (end) | end of 'what?': the sting, then the explainer |
| `YOU` | 40.454 | 1213.6 | `("You", 1, +0.00)` | Wait, what? [You] see, in | 'You see': the explainer groove (chart grid beat 0) |
| `HOLD` | 43.492 | 1304.8 | `("paper", 2, -0.12)` | tubes, and [paper] can only | the paper tube starts to strain on 'And paper' (CHART_CUE.swell as explain.ts sets it) |
| `PFFT` | 44.005 | 1320.2 | `("only", 1, -0.07)` | paper can [only] hold so | the paper tube BURSTS on 'only' (CHART_CUE.burst as explain.ts sets it) |
| `EVER` | 45.604 | 1368.1 | `("Ever", 1, +0.00)` | much pressure. [Ever] heard a | kitchen grid beat 0 |
| `WHISTLE` | 46.344 | 1390.3 | `("whistle", 1, -0.06)` | pressure cooker [whistle?] That blast | the cooker whistle lifts and screams (KITCHEN_CUE.whistle) |
| `THICK` | 47.636 | 1429.1 | `("thick", 1, +0.00)` | blast needs [thick] metal. A | 'THICK metal': the heavy chord (before the third whistle on 'metal') |
| `METAL` | 47.976 | 1439.3 | `("metal", 1, +0.00)` | needs thick [metal.] A paper | 'metal.': the third whistle (KITCHEN_CUE.metal; kitchen grid beat 5) |
| `PSWELL` | 48.436 | 1453.1 | `("paper", 3, -0.10)` | metal. A [paper] cooker would | the paper cooker swells (KITCHEN_CUE.swell) |
| `PBURST` | 49.216 | 1476.5 | `("burst", 1, +0.04)` | cooker would [burst] first. Mysore's | the paper cooker bursts (KITCHEN_CUE.burst) |
| `IRON0` | 50.028 | 1500.8 | `("Mysores", 2, +0.00)` | burst first. [Mysore's] rockets were | 'Mysore's rockets were iron': the Indian motif returns (iron grid beat 0) |
| `IRON` | 51.288 | 1538.6 | `("iron", 2, +0.00 "e")` | rockets were [iron.] More pressure, (end) | the iron case 'clong' right after 'iron.' |
| `PRESS` | 51.648 | 1549.4 | `("pressure", 3, +0.00)` | iron. More [pressure,] more push, | step 1 'More pressure' (CHART_CUE.ironPressure: the gauge swings) |
| `PUSH` | 52.310 | 1569.3 | `("push", 1, +0.00)` | pressure, more [push,] more distance. | step 2 'more push' (CHART_CUE.paperBar) |
| `LAUNCH` | 52.702 | 1581.1 | `("more", 3, -0.05)` | more push, [more] distance. Nineteen | step 3: the iron rocket leaps on the last 'more' (CHART_CUE.launch as explain.ts sets it) |
| `LID` | 54.142 | 1624.3 | `("later", 1, -0.15)` | Nineteen years [later,] the British | the crate's lid drops shut (SERINGA_CUE.lid) |
| `TAKE` | 55.044 | 1651.3 | `("take", 1, +0.00)` | the British [take] Mysore's capital, | 'the British take Mysore's capital' (a sober British drum + brass) |
| `CONGREVE` | 58.988 | 1769.6 | `("Congreve", 1, +0.00)` | named William [Congreve] builds bigger | 'William Congreve': his proud flourish |
| `NAMES` | 60.968 | 1829.0 | `("names", 1, +0.00)` | ones, and [names] them after | 'names them after himself': the pompous fanfare starts |
| `HIMSELF` | 61.508 | 1845.2 | `("himself", 1, +0.00)` | them after [himself.] In 1814, | the fanfare's top chord on 'himself' |
| `FIRES` | 63.280 | 1898.4 | `("fires", 1, +0.00)` | 1814, Britain [fires] them at | 'Britain fires them': the drums' accent, the salvo |
| `LAWYER` | 65.012 | 1950.4 | `("lawyer", 1, +0.00)` | and a [lawyer] watching from | 'a lawyer watching from a ship': the storm music softens |
| `SO` | 67.194 | 2015.8 | `("So", 2, +0.00)` | a poem. [So] every time | 'So every time': dawn, the flag |
| `SINGS` | 68.654 | 2059.6 | `("sings", 1, +0.00)` | American crowd [sings] about the | 'sings about': the stadium hushes |
| `Q_THE` | 69.234 | 2077.0 | `("the", 10, +0.00)` | sings about [the] rocket's red | the anthem quote: 'the' (pickup) |
| `Q_ROCK` | 69.574 | 2087.2 | `("rockets", 6, +0.00)` | about the [rocket's] red glare, | the anthem quote: 'rock-' |
| `Q_ETS` | 69.844 | 2095.3 | `("rockets", 6, +0.27)` | about the [rocket's] red glare, | the anthem quote: '-ets'' |
| `Q_RED` | 70.094 | 2102.8 | `("red", 1, +0.00)` | the rocket's [red] glare, it's | the anthem quote: 'red' |
| `Q_GLARE` | 70.194 | 2105.8 | `("glare", 1, +0.00)` | rocket's red [glare,] it's singing | the anthem quote: 'glare' (held) |
| `MORPH` | 71.426 | 2142.8 | `("grandchild", 1, -0.06)` | about the [grandchild] of a | 'grandchild': the music's morph, the held cornet A becomes the nadaswaram |
| `COMET_MORPH` | 72.679 | 2180.4 | `("Mysore", 2, -0.07)` | rocket from [Mysore.] Not bad | the picture's morph: the stadium comet turns into a Mysore iron rocket on 'Mysore' (ANTHEM_T.morph) |
| `MYSORE` | 72.746 | 2182.4 | `("Mysore", 2, +0.00)` | rocket from [Mysore.] Not bad | 'from Mysore.': the motif lands on Sa |
| `NOT` | 73.486 | 2204.6 | `("Not", 1, +0.00)` | from Mysore. [Not] bad for | the callback's first word |
| `DIWALI2` | 74.146 | 2224.4 | `("Diwali", 2, +0.00)` | for a [Diwali] firework. | 'Diwali' in the last line: the last soft musical touch |
| `LAST` | 74.426 | 2232.8 | `("firework", 2, +0.00)` | a Diwali [firework.] | the last word 'firework.' (bed -12 dB under it, no loud SFX) |
| `LAST_E` | 74.886 | 2246.6 | `("firework", 2, +0.00 "e")` | a Diwali [firework.] (end) | end of the last word |

## SFX events (every event name; overridable by name in events.json)
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.0 LUFS integrated).

| # | event | s | frame | end s | anchor | words | what | naive LU | applied LU | mix LUFS | space |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `amb_plain` (bed) | 0.000 | 0 | 8.383 | `start` |  | the Pollilur plain, morning: warm breeze in the palmyras, koel + mynas + parakeets, the Mysore army's far murmur | -30 | -30.0 | -44.0 | plain |
| 2 | `cord_lash` **[events.json]** | 0.000 | 0 | 0.700 | `start` |  | the last turns of coir cord round the iron tube and the sword: rope rasps + creaks (hook.ts lash, rate 1.5) | -12 | -18.0 | -32.0 | plain |
| 3 | `cord_snap` **[events.json]** | 0.700 | 21 |  | `("tied", 1, -0.10)` | Indian army [tied] iron tubes | the cord YANKED tight (hook TIMES.yank): a taut 'thwip' + a fibre creak | -8 | -14.0 | -28.0 | plain |
| 4 | `match_fizz` **[events.json]** | 0.860 | 26 | 1.090 | `("tied", 1, +0.06)` | Indian army [tied] iron tubes | the partner's slow-match ember comes in: a soft glowing fizz | -17 | -23.0 | -37.0 | plain |
| 5 | `pullback` | 1.040 | 31 | 3.310 | `("iron", 1, -0.10)` | army tied [iron] tubes of | the slow continuous pull-back and rise (REV0, 68 f): a long soft airy swell (no whoosh hit) | -19 | -25.0 | -39.0 | sky |
| 6 | `fuse_burn` **[events.json]** | 1.090 | 33 | 3.382 | `("iron", 1, -0.05)` | army tied [iron] tubes of | the fuse sputters in his hands until the launch | -17 | -23.0 | -37.0 | plain |
| 7 | `fuse_spark` **[events.json]** | 1.090 | 33 |  | `("iron", 1, -0.05)` | army tied [iron] tubes of | the fuse CATCHES (TIMES.fuseCatch): a bright crackle burst + a hiss | -8 | -14.0 | -28.0 | plain |
| 8 | `elephant` (bed) | 1.980 | 59 | 8.233 | `("gunpowder", 1, +0.00)` | tubes of [gunpowder] to swords, | Hyder's elephant sways under its parasol: chain bells clink slowly, a low content rumble | -33 | -33.0 | -47.0 | plain |
| 9 | `hook_launch` **[events.json]** | 3.342 | 100 | 6.742 | `("lit", 1, -0.08)` | swords, and [lit] them. It's | THE LAUNCH on 'lit': ignition + the ripping hiss + the RISING WHISTLE (the film's first), flying off over the plain | -6 | -12.0 | -26.0 | sky |
| 10 | `march_far` (bed) | 4.164 | 125 | 8.233 | `("Its", 1, -0.10)` | lit them. [It's] 1780 near | the scarlet columns marching far below: soft footfalls, staff knocks, a far kettledrum | -34 | -34.0 | -48.0 | plain |
| 11 | `paddy_land` **[events.json]** | 6.742 | 202 |  | `("lit", 1, +3.32)` | swords, and [lit] them. It's | it comes down far off in the empty paddy (TIMES.launchEnd): a soft wet thump | -19 | -25.0 | -39.0 | plain |
| 12 | `horse_far` | 7.334 | 220 |  | `("war", 1, +0.25)` | is at [war] with the | the drift toward the British camp: a far horse whinnies | -22 | -28.0 | -42.0 | camp |
| 13 | `amb_camp` (bed) | 7.833 | 235 | 14.300 | `@X3 -0.20` | between with the [British.] When British (end) and the British. [When] British officers | the British camp: canvas tents flapping, a halyard pinging the flagpole, far horses, camp murmur | -31 | -31.0 | -45.0 | camp |
| 14 | `spyglass` **[events.json]** | 8.666 | 260 |  | `("spot", 1, -0.25)` | British officers [spot] soldiers carrying | the brass spyglass rises and snaps open (TIMES.spyglass): two sliding draws + a clink | -10 | -16.0 | -30.0 | camp |
| 15 | `pennants` (bed) | 9.186 | 276 | 10.676 | `("soldiers", 1, -0.03)` | officers spot [soldiers] carrying 10 | the focus racks out to the far columns: pennants fluttering far away | -31 | -31.0 | -45.0 | camp |
| 16 | `laugh` **[events.json]** | 11.478 | 344 | 12.410 | `("laugh", 1, -0.12)` | rockets, they [laugh.] Fireworks? Is | the officers start laughing (TIMES.laugh; soft under 'laugh.'), the HA-HA bursts in the gap after it | -6 | -12.0 | -26.0 | camp |
| 17 | `chuckle` | 12.950 | 388 | 14.370 | `("Fireworks", 1, +0.00 "e")` | they laugh. [Fireworks?] Is it (end) | they keep chuckling under 'Is it Diwali already?' (soft) | -16 | -22.0 | -36.0 | camp |
| 18 | `bubble_pop` **[events.json]** | 13.460 | 404 |  | `@BUBBLE` | Is it [Diwali] already? But | the Diwali thought bubble pops in: a soft 'bloop' + shimmer | -9 | -15.0 | -29.0 | camp |
| 19 | `sparklers` (bed) | 13.580 | 407 | 14.300 | `@BUBBLE +0.12` | Is it [Diwali] already? But | inside the bubble: sparklers fizz and diyas glow (tiny, sweet) | -26 | -26.0 | -40.0 | camp |
| 20 | `knee_slap` **[events.json]** | 13.586 | 408 |  | `("Diwali", 1, +0.06)` | Is it [Diwali] already? But | the officer's knee-slap loop (rate 1.55 / s from TIMES.kneeslap): each SLAP | -8 | -14.0 | -28.0 | camp |
| 21 | `amb_hyder` (bed) | 14.300 | 429 | 17.917 | `@CUT1` | Diwali already? [But] Mysore's ruler, | beside Hyder's elephant: its slow breath, howdah creaks, the parasol fringe in the breeze, the army far off | -31 | -31.0 | -45.0 | plain |
| 22 | `pen` **[events.json]** | 14.300 | 429 | 16.864 | `@CUT1` | Diwali already? [But] Mysore's ruler, | Hyder's reed pen scratching along his letter (TIMES.penRate 1.35 lines / s), until the flick | -19 | -25.0 | -39.0 | plain |
| 23 | `flick` **[events.json]** | 16.864 | 506 |  | `("Hide", 1, -0.30)` | look up. [Hide] them. And | the two-finger flick (TIMES.flick, before the whisper): a tiny dry flick | -19 | -25.0 | -39.0 | plain |
| 24 | `amb_night` (bed) | 17.567 | 527 | 25.000 | `@X6 -0.10` | between up. Hide [them.] And at (end) and Hide them. [And] at first, | night at the camp: crickets, a frog, the cook-fire crackling, a far sentry's cough | -28 | -28.0 | -42.0 | night |
| 25 | `fuses_lit` **[events.json]** | 17.589 | 528 | 18.527 | `@HIDE_E +0.01` | up. Hide [them.] And at (end) | the rocket men's fuses catch in a ripple AFTER the whisper (TIMES.fuseT0 + fuseRipple): sparks + fizzes | -12 | -18.0 | -32.0 | plain |
| 26 | `night_rockets` **[events.json]** | 19.274 | 578 | 22.828 | `("night", 1, -0.50)` | right. That [night,] the rockets | the first night's drunk rockets: launch fizzes + WOBBLY whistles (a cork volley of 6 + one zigzag close by) | -11 | -17.0 | -31.0 | night |
| 27 | `flop` **[events.json]** | 21.792 | 654 | 23.962 | `("barely", 1, -0.05)` | zigzag, and [barely] hurt anyone. | one flops beside the officers' cook-pot (TIMES.flopLand -> flopOut): a clank, a hop, a skid, the SAD FIZZLE | -9 | -15.0 | -29.0 | night |
| 28 | `teacup` **[events.json]** | 23.905 | 717 |  | `@CLINK` | waste a [cannonball] on a | the officer's cup comes back down to its saucer after the sip: a porcelain clink | -10 | -16.0 | -30.0 | night |
| 29 | `amb_dawn` (bed) | 24.500 | 735 | 28.000 | `@X7 -0.20` | between on a [firework?] Then, the (end) and a firework? [Then,] the Battle | dawn behind the palmyras: first birds (a koel), cool wind, the square forming far off | -30 | -30.0 | -44.0 | plain |
| 30 | `war_drums` | 24.794 | 744 | 27.736 | `("Then", 1, +0.00)` | a firework? [Then,] the Battle | Mysore's kettledrum camels roll out at dawn: far nagara strokes ON the dawn grid, growing | -12 | -18.0 | -32.0 | battle |
| 31 | `square_form` (bed) | 25.044 | 751 | 27.046 | `("Then", 1, +0.25)` | a firework? [Then,] the Battle | the British square forms on the rise: kit rattles, boots, a far sergeant's shout | -32 | -32.0 | -46.0 | battle |
| 32 | `cheer` **[events.json]** | 25.416 | 762 | 26.976 | `("Polilur", 1, -0.35)` | Battle of [Polilur] begins, and | the Highlanders cheer Mysore's scarlet columns (the wrong army): a ragged 'hurrah!' that FREEZES (battle SFX.freeze) | -15 | -21.0 | -35.0 | battle |
| 33 | `rocket_one` **[events.json]** | 27.186 | 816 | 28.186 | `("One", 1, -0.60)` | weird happens. [One] rocket, then | ONE rocket (SFX.heroLaunch -> heroLand, a 1 s flight): ignition + the RIPPING HISS + the RISING WHISTLE | -6 | -12.0 | -26.0 | sky |
| 34 | `battle_bed` (bed) | 27.700 | 831 | 37.267 | `@X8 -0.10` | between something weird [happens.] One rocket, (end) and weird happens. [One] rocket, then | the battle: musket crackle, far guns, smoke wind, distant shouts (no screams) | -28 | -28.0 | -42.0 | battle |
| 35 | `rockets_fifty` **[events.json]** | 28.108 | 843 | 31.308 | `("fifty", 1, -0.75)` | rocket, then [fifty,] then hundreds, | THEN FIFTY: two volleys (32 low + 18 high): a ripple of launches + hisses and whistles | -5 | -11.0 | -25.0 | battle |
| 36 | `hero_land` **[events.json]** | 28.186 | 846 |  | `("One", 1, +0.40)` | weird happens. [One] rocket, then | the hero rocket strikes the ground: a thud + red dust | -9 | -15.0 | -29.0 | battle |
| 37 | `rockets_hundreds` **[events.json]** | 28.830 | 865 | 33.330 | `("hundreds", 1, -0.70)` | fifty, then [hundreds,] screaming in | THEN HUNDREDS: two volleys (150 + 110): a massed ripping roar, whistles everywhere, screaming in | -4 | -10.0 | -24.0 | battle |
| 38 | `cannon_far` | 30.382 | 911 |  | `("screaming", 1, +0.10)` | then hundreds, [screaming] in with | more guns far off (low booms in the smoke) | -12 | -18.0 | -32.0 | battle |
| 39 | `cannon` **[events.json]** | 31.212 | 936 |  | `("cannon", 1, -0.03)` | with the [cannon] fire, skipping | the British guns answer (two muzzles, the camera's small kick on the first) | -7 | -13.0 | -27.0 | battle |
| 40 | `skip` **[events.json]** | 31.567 | 947 | 32.614 | `("ground", 1, -1.08)` | across the [ground] like stones | skipper 1 bounds through the rank: hiss, three bounces (thud + red dust), the pass, it fizzles between the Highlander's feet | -6 | -12.0 | -26.0 | battle |
| 41 | `skip2` **[events.json]** | 32.681 | 980 | 33.694 | `("pond", 1, -1.06)` | on a [pond.] Somewhere in | skipper 2 bounds 'like stones on a pond': hiss, three bounces, the pass | -7 | -13.0 | -27.0 | battle |
| 42 | `square_tense` (bed) | 34.000 | 1020 | 36.248 | `@X9 -0.10` | between on a [pond.] Somewhere in (end) and a pond. [Somewhere] in the | inside the square: rattling kit, nervous murmurs, a horse stamping | -31 | -31.0 | -45.0 | battle |
| 43 | `whizz` **[events.json]** | 34.290 | 1029 |  | `("Somewhere", 1, +0.03)` | a pond. [Somewhere] in the | rockets of the square's volley whizz over (passes, left / right) | -10 | -16.0 | -30.0 | battle |
| 44 | `tumbril_blast` **[events.json]** | 36.268 | 1088 |  | `("blow", 1, +0.02)` | ammunition carts [blow] up. By | the TUMBRILS blow (battle SFX.blast1 / blast2: flash + 0.07 s): crack + boom + fireball roar (held down under 'blow up', blooming after) | -2 | -8.0 | -22.0 | battle |
| 45 | `hat_pop` **[events.json]** | 36.318 | 1090 |  | `("blow", 1, +0.07)` | ammunition carts [blow] up. By | the gunner's hat pops off on the blast (SFX.hatPop): a cartoon 'pop' + a little flutter | -12 | -18.0 | -32.0 | battle |
| 46 | `debris` | 36.508 | 1095 | 37.960 | `("up", 2, +0.00)` | carts blow [up.] By mid | debris rains down: a lid clatters, a wheel rolls and falls, round-shot thuds, splinters patter | -10 | -16.0 | -30.0 | battle |
| 47 | `amb_after` (bed) | 36.867 | 1106 | 40.400 | `@X10 -0.10` | between carts blow [up.] By mid (end) and blow up. [By] mid -morning, | after the blast: smoke, crackling embers, a far gun, the square murmuring | -30 | -30.0 | -44.0 | battle |
| 48 | `nail_bite` | 37.230 | 1117 | 38.072 | `("mid", 1, +0.05)` | up. By [mid] -morning, the | Baillie bites his nails in the palanquin: tiny nibble clicks (very soft) | -22 | -28.0 | -42.0 | battle |
| 49 | `kerchief` **[events.json]** | 38.232 | 1147 | 39.872 | `("waving", 1, -0.45)` | commander is [waving] his handkerchief. | the white handkerchief flutters on his sword (SFX.kerchief): cloth flaps | -12 | -18.0 | -32.0 | battle |
| 50 | `whiteout` **[events.json]** | 40.133 | 1204 | 40.400 | `("You", 1, +0.00) -10 f` | Wait, what? [You] see, in | the smoke fades to white (SFX.whiteout, 8 f before the cut): a soft airy swell up into the cut | -15 | -21.0 | -35.0 | sky |
| 51 | `amb_chart` (bed) | 40.400 | 1212 | 45.750 | `@CUT2` | Wait, what? [You] see, in | the chart: a quiet study, parchment, a soft room tone | -38 | -38.0 | -52.0 | room |
| 52 | `chart_rustle` | 40.430 | 1213 |  | `@CUT2 +0.03` | Wait, what? [You] see, in | the parchment settles: a paper rustle on the cut | -16 | -22.0 | -36.0 | room |
| 53 | `paper_creak` **[events.json]** | 43.492 | 1305 | 44.005 | `@HOLD` | tubes, and [paper] can only | the paper tube strains from 'And paper' (CHART_CUE.swell): paper creaks and crackles, tension rising | -12 | -18.0 | -32.0 | room |
| 54 | `paper_pfft` **[events.json]** | 44.005 | 1320 |  | `@PFFT` | paper can [only] hold so | the paper tube BURSTS on 'only' (CHART_CUE.burst): a sad 'pfft' + a tear | -7 | -13.0 | -27.0 | room |
| 55 | `shape_match` | 45.200 | 1356 | 45.850 | `@X12 -0.30` | between so much [pressure.] Ever heard (end) and much pressure. [Ever] heard a | THE shape match (a lock: tube end = cooker lid): a hollow iron 'tunk' rings into the lid's click + steam | -10 | -16.0 | -30.0 | kitchen |
| 56 | `amb_kitchen` (bed) | 45.400 | 1362 | 50.183 | `@X12 -0.10` | between so much [pressure.] Ever heard (end) and much pressure. [Ever] heard a | a modern Indian kitchen: the gas ring's blue roar, the cooker's boil, a ceiling fan, a far street | -31 | -31.0 | -45.0 | kitchen |
| 57 | `cooker_whistle` **[events.json]** | 46.344 | 1390 |  | `@WHISTLE` | pressure cooker [whistle?] That blast | the pressure-cooker WHISTLE x1 x2 x3 on KITCHEN_CUE.whistle / blast / metal: the weight lifts and SCREAMS (the rocket's rising whistle again) | -10 | -16.0 | -30.0 | kitchen |
| 58 | `pcooker_creak` **[events.json]** | 48.436 | 1453 | 49.216 | `@PSWELL` | metal. A [paper] cooker would | the paper cooker swells: paper creaks | -13 | -19.0 | -33.0 | kitchen |
| 59 | `pcooker_puff` **[events.json]** | 49.216 | 1476 |  | `@PBURST` | cooker would [burst] first. Mysore's | the paper cooker bursts: a sad little puff + paper scraps fluttering down | -8 | -14.0 | -28.0 | kitchen |
| 60 | `amb_chart2` (bed) | 49.833 | 1495 | 53.583 | `@X13 -0.10` | between would burst [first.] Mysore's rockets (end) and burst first. [Mysore's] rockets were | back at the chart: the quiet study | -38 | -38.0 | -52.0 | room |
| 61 | `iron_clang` | 51.308 | 1539 |  | `@IRON +0.02` | rockets were [iron.] More pressure, (end) | the iron case: a dull heavy 'clong' (iron, not chrome) as the arrows bounce off its wall | -7 | -13.0 | -27.0 | room |
| 62 | `gauge` **[events.json]** | 51.648 | 1549 | 52.198 | `@PRESS` | iron. More [pressure,] more push, | the gauge needle swings into the red: a ratcheting tick-tick-tick + a ping at the stop | -13 | -19.0 | -33.0 | room |
| 63 | `iron_launch` **[events.json]** | 52.682 | 1580 | 54.233 | `@LAUNCH -0.02` | more push, [more] distance. Nineteen | the iron rocket leaps off the chart on the last 'more': ignition + ripping hiss + the RISING WHISTLE (the cooker rhyme) | -6 | -12.0 | -26.0 | sky |
| 64 | `amb_seringa` (bed) | 53.133 | 1594 | 56.100 | `@X14 -0.20` | between push, more [distance.] Nineteen years (end) and more distance. [Nineteen] years later, | Seringapatam 1799, golden: the Kaveri flowing past the island fort, evening birds, far soldiers | -30 | -30.0 | -44.0 | river |
| 65 | `crate_lid` **[events.json]** | 54.142 | 1624 |  | `@LID` | Nineteen years [later,] the British | the pine crate's lid drops shut: a hollow wooden THUD | -9 | -15.0 | -29.0 | river |
| 66 | `hammer` **[events.json]** | 54.462 | 1634 | 56.100 | `@LID +0.32` | Nineteen years [later,] the British | the artilleryman nails the lid: a blow per stressed word (VOYAGE_T.hammer) | -13 | -19.0 | -33.0 | river |
| 67 | `amb_sea` (bed) | 56.100 | 1683 | 58.133 | `@CUT3` | Mysore's capital, [and] some of | the Madras roads: surf on the beach, the open swell, wind, the Indiaman's timbers, gulls | -27 | -27.0 | -41.0 | sea |
| 68 | `surf` | 56.220 | 1687 |  | `@CUT3 +0.12` | Mysore's capital, [and] some of | a wave breaks under the masula boat carrying the crate | -11 | -17.0 | -31.0 | sea |
| 69 | `hoist` **[events.json]** | 56.326 | 1690 | 57.796 | `("and", 7, +0.15)` | Mysore's capital, [and] some of | the crate clears the boat and is hoisted aboard (VOYAGE_T.pull): rope through a block, the pulley creaking | -12 | -18.0 | -32.0 | sea |
| 70 | `gull` | 57.056 | 1712 |  | `("end", 1, +0.00)` | those rockets [end] up in | a gull cries over the Indiaman | -17 | -23.0 | -37.0 | sea |
| 71 | `amb_lab` (bed) | 57.633 | 1729 | 62.200 | `@X15 -0.20` | between up in [England.] An inventor (end) and in England. [An] inventor named | the Royal Laboratory at Woolwich: a whitewashed hall, far hammering, the Thames muffled outside | -33 | -33.0 | -47.0 | lab |
| 72 | `lift` **[events.json]** | 58.148 | 1744 |  | `("inventor", 1, +0.10)` | England. An [inventor] named William | Congreve lifts the Mysore tube out of its velvet case (VOYAGE_T.lift): the lid, a soft cloth slide, the iron lifted | -14 | -20.0 | -34.0 | lab |
| 73 | `jewel` **[events.json]** | 58.368 | 1751 |  | `("inventor", 1, +0.32)` | England. An [inventor] named William | the jewel moment: a soft shimmer 'ting' as the tube comes up | -12 | -18.0 | -32.0 | lab |
| 74 | `lab_clinks` | 58.858 | 1766 |  | `("William", 1, +0.25)` | inventor named [William] Congreve builds | copper tools and iron cases clink on the benches | -18 | -24.0 | -38.0 | lab |
| 75 | `stencil` **[events.json]** | 60.781 | 1823 | 61.328 | `("and", 8, -0.07)` | iron ones, [and] names them | the painter's brush through the CONGREVE ROCKETS stencil (VOYAGE_T.stencil0 -> stencil1): brush dabs | -15 | -21.0 | -35.0 | lab |
| 76 | `amb_storm` (bed) | 61.750 | 1852 | 67.350 | `@X16 -0.25` | between them after [himself.] In 1814, (end) and after himself. [In] 1814, Britain | Fort McHenry, night storm: heavy rain on the water and the decks, wind, waves slapping the hull | -25 | -25.0 | -39.0 | storm |
| 77 | `hero16` **[events.json]** | 61.800 | 1854 | 64.270 | `@X16 -0.20` | between them after [himself.] In 1814, (end) and after himself. [In] 1814, Britain | the hero rocket arcing down over the fort (ANTHEM_T.hero0 -> hero1): a far falling whistle | -16 | -22.0 | -36.0 | storm |
| 78 | `thunder` | 62.050 | 1862 |  | `@X16 +0.05` | between them after [himself.] In 1814, (end) and after himself. [In] 1814, Britain | thunder rolls over the harbour | -8 | -14.0 | -28.0 | storm |
| 79 | `salvo_far` **[events.json]** | 62.150 | 1864 |  | `@X16 +0.15` | between them after [himself.] In 1814, (end) and after himself. [In] 1814, Britain | more high rounds and the background salvo (far hisses) | -14 | -20.0 | -34.0 | storm |
| 80 | `salvo` **[events.json]** | 63.030 | 1891 |  | `("fires", 1, -0.25)` | 1814, Britain [fires] them at | the 5-round volley rising from behind Erebus's hull on 'fires': launches rippling 0.2 s apart, the Congreve hiss | -8 | -14.0 | -28.0 | storm |
| 81 | `airburst` **[events.json]** | 64.270 | 1928 |  | `("fort", 1, -0.05)` | an American [fort,] and a | the BOMBS BURSTING IN AIR over the fort (fxin firework blooms at launch + 0.55 s: 1.5 f before 'fort' and 'watching'): a deep far BOOM + crackle each | -5 | -11.0 | -25.0 | storm |
| 82 | `scribble` **[events.json]** | 66.072 | 1982 | 66.672 | `("writes", 1, +0.00)` | a ship [writes] a poem. | Key's pen on the back of the letter on 'writes', until his eyes close on 'poem' | -16 | -22.0 | -36.0 | storm |
| 83 | `amb_bay` (bed) | 66.800 | 2004 | 68.600 | `@X17 -0.20` | between writes a [poem.] So every (end) and a poem. [So] every time | dawn after the storm: calm water lapping, light wind, dripping, a far bird | -31 | -31.0 | -45.0 | river |
| 84 | `flag` | 66.950 | 2008 | 68.600 | `@X17 -0.05` | between writes a [poem.] So every (end) and a poem. [So] every time | the huge garrison flag flaps in the breeze (heavy wool) | -17 | -23.0 | -37.0 | river |
| 85 | `crowd` (bed) | 68.200 | 2046 | 73.433 | `@X17B -0.10` | an American [crowd] sings about | the stadium: a huge crowd murmur that HUSHES on 'sings about', then swells with the pyro | -24 | -24.0 | -38.0 | stadium |
| 86 | `pyro` **[events.json]** | 69.224 | 2077 |  | `("rockets", 6, -0.35)` | about the [rocket's] red glare, | the NEAR pyro comets on 'the rockets' red glare': a launch fizz each, a red burst 1.25 s later | -12 | -18.0 | -32.0 | stadium |
| 87 | `pyro_bed` (bed) **[events.json]** | 69.352 | 2081 | 73.733 | `("rockets", 6, -0.22)` | about the [rocket's] red glare, | the set-wide pyro along the barrier and the field: a bed of far launches, crackles and pops | -29 | -29.0 | -43.0 | stadium |
| 88 | `morph_rocket` **[events.json]** | 70.656 | 2120 | 73.433 | `("singing", 1, -0.25)` | glare, it's [singing] about the | the hero comet rises (ANTHEM_T.comet0)... and on 'Mysore' TURNS INTO a Mysore iron rocket (COMET_MORPH): the fizz becomes the Mysore rip + rising whistle | -8 | -14.0 | -28.0 | sky |
| 89 | `far_rocket` **[events.json]** | 73.236 | 2197 | 74.406 | `("Not", 1, -0.25)` | from Mysore. [Not] bad for | the trail Hyder looks up at (TIMES.trailLaunch): ONE distant rocket whistle, gone before 'firework.' | -15 | -21.0 | -35.0 | sky |
| 90 | `amb_callback` (bed) | 73.433 | 2203 | 75.167 | `@CUT4` | from Mysore. [Not] bad for | back on the 1780 plain: the hook's warm breeze and birds, the elephant's breath | -31 | -31.0 | -45.0 | plain |
| 91 | `pen2` **[events.json]** | 73.433 | 2203 | 73.766 | `@CUT4` | from Mysore. [Not] bad for | Hyder's reed pen, until he looks up and it stops (callback TIMES.penStops) | -20 | -26.0 | -40.0 | plain |

Not an SFX event (in the voice): the scoffing 'Fireworks? Is it Diwali already?' (the officer's line, lip-synced), Hyder's whispered 'Light them.' (17.16-17.58 s: only the beds under it, the music dipped 9 dB, the flick before it and the fuses after it), the chuckling 'So every time...'.

## Timeline warnings
- grid chart: 8 beats would be 158.0 bpm, using 6
- grid iron: 6 beats would be 134.6 bpm, using 5
- grid chart: 8 beats would be 158.0 bpm, using 6
- grid iron: 6 beats would be 134.6 bpm, using 5
- grid chart: 8 beats would be 158.0 bpm, using 6
- grid iron: 6 beats would be 134.6 bpm, using 5
- grid chart: 8 beats would be 158.0 bpm, using 6
- grid iron: 6 beats would be 134.6 bpm, using 5
