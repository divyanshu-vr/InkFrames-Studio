# Why Do We Really Celebrate Diwali? - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, mixed by `mix.py`. Voice = `shorts/diwali/voice/voice.wav`, gain only (no EQ, no compression, no pitch).

**Every event below is anchored to a word of `src/videos/diwali/words.json` plus a frame offset (`timeline.py`).** After a new voice take or any timing change: `cd shorts/diwali/audio && ../../../.venv/Scripts/python.exe mix.py` (add `--sheets` for spectrogram sheets in `_check/`). Renders are cached by a hash of words.json + sources.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,488,000 samples = 2180 frames = 72.6667 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |
| `timeline.py` | THE event table: word anchors for every SFX event, music section and music hit, tempo grids |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.3 dBTP**, LRA 2.9 LU, max momentary -9.0 LUFS, max short-term -12.3 LUFS
- Stems: voice -14.3 LUFS, music -24.2 LUFS, sfx -30.8 LUFS (voice gain +2.91 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.3 dBTP): max gain reduction 3.76 dB, active (>0.1 dB) on 6.94 % of samples, >0.5 dB on 3.13 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         3.0 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.6 LUFS
    LRA high:  -12.7 LUFS
  True peak:
    Peak:       -1.3 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section | frames | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |
|---|---|---|---|---|---|---|---|---|---|
| hook | 0-133 | -13.5 | -23.0 | -28.6 | -22.0 | 8.5 | 7.5 | 4.1 | 0.6 |
| ayodhya | 133-396 | -13.5 | -22.4 | -32.4 | -22.0 | 8.5 | 9.0 | 4.3 | 0.6 |
| goa | 396-595 | -13.7 | -22.6 | -29.8 | -22.2 | 8.5 | 7.6 | 2.9 | -2.0 |
| gujarat | 595-674 | -13.3 | -23.3 | -37.5 | -23.2 | 9.9 | 9.3 | 6.9 | 2.3 |
| ocean | 674-742 | -14.6 | -25.0 | -30.4 | -23.9 | 9.2 | 7.4 | 5.4 | 2.2 |
| books | 742-800 | -14.6 | -24.7 | -29.9 | -23.6 | 9.0 | 7.9 | 4.0 | 0.6 |
| bali_intro | 800-871 | -12.7 | -23.2 | -50.8 | -23.2 | 10.5 | 10.9 | 3.9 | -2.7 |
| bali | 871-1028 | -15.6 | -25.0 | -31.4 | -24.8 | 9.3 | 10.3 | 4.1 | 1.7 |
| rise | 1028-1087 | -16.8 | -28.3 | -28.5 | -26.3 | 9.5 | 9.6 | 6.9 | -1.2 |
| trivikrama | 1087-1263 | -14.4 | -26.3 | -29.5 | -25.0 | 10.6 | 8.9 | 3.0 | -0.4 |
| doorway | 1263-1304 | -16.8 | -27.7 | -34.8 | -27.0 | 10.2 | 9.4 | 5.5 | 2.2 |
| bengal | 1304-1398 | -14.1 | -23.9 | -31.6 | -23.6 | 9.5 | 7.7 | 3.6 | 0.1 |
| twist | 1398-1449 | -13.1 | -24.7 | -30.3 | -24.3 | 11.2 | 12.2 | 0.2 | -0.3 |
| jain | 1449-1648 | -15.4 | -27.2 | -33.3 | -26.4 | 11.0 | 10.8 | 5.1 | 1.5 |
| sikh | 1648-2004 | -15.3 | -26.9 | -34.7 | -26.5 | 11.3 | 11.0 | 3.9 | -0.7 |
| callback | 2004-2180 | -13.7 | -23.3 | -37.1 | -23.1 | 9.4 | 10.3 | 5.5 | 2.1 |

Tightest words (voice - bed, 400 ms window): 'you?' f2161 -0.9 LU, 'answers.' f1430 0.9 LU, 'night,' f662 1.1 LU, 'Fort,' f1771 1.1 LU, 'world,' f1576 1.2 LU, 'before' f562 1.6 LU, 'For' f1146 2.1 LU, 'King' f871 2.4 LU, 'and' f641 2.5 LU, 'half' f338 2.6 LU, 'with' f1952 2.6 LU, 'Kali.' f1382 2.7 LU

## Music map (original score in D: Khamaj / Bilawal, Bhairavi colour for Kali)
Ducking: -3 dB broadband + -2.5 dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks (keyed from words.json). Music target per section, LU under the voice (after ducking): hook -9.5, ayodhya -9.0, goa -9.5, gujarat -10.0, ocean -10.5, books -10.0, bali_intro -11.0, bali -9.5, rise -9.5, trivikrama -10.5, doorway -11.0, bengal -10.0, jain -12.0, sikh -11.5, callback -9.5. Applied section gains (dB): hook -4.0, ayodhya -5.5, goa -3.8, gujarat -3.1, ocean -4.1, books -3.8, bali_intro +2.1, bali -4.8, rise -3.5, trivikrama -6.0, doorway -8.9, bengal -3.2, jain -6.0, sikh -5.1, callback -6.3.

| section | from (anchor) | frame | to | frame | music |
|---|---|---|---|---|---|
| hook | start | 0 | "[ask] in ayodhya" -4 f | 133 | bright: Sa bell, tanpura, then tabla/dholak groove + sitar riff, rests for the plinks |
| ayodhya | "[ask] in ayodhya" -4 f | 133 | "[ask] in goa" | 396 | grand, rising: shehnai ascending theme, dhol, harmonium, swell to the hit on 'world' |
| goa | "[ask] in goa" | 396 | "[ask] a merchant" | 595 | playful: bansuri (Krishna), staccato sitar, bouncy tabla, fire lift on 'burn' |
| gujarat | "[ask] a merchant" | 595 | "[the] goddess of wealth" | 674 | light, jingling: garba 12/8 with dandiya clicks, manjira, ghungroo |
| ocean | "[the] goddess of wealth" | 674 | "[so] they worship" | 742 | dreamy: choir-like pad, harmonium, swarmandal (harp) gliss |
| books | "[so] they worship" | 742 | "[ask] in maharashtra" | 800 | back to the light garba, button on 'books' |
| bali_intro | "[ask] in maharashtra" | 800 | "its [king] bali" | 871 | dhol-tasha build into the fanfare |
| bali | "its [king] bali" | 871 | "[unluckily]" | 1028 | royal baraat band: karnal fanfare on 'King', tuba-ish bass, shehnai, comic |
| rise | "[unluckily]" | 1028 | "[two] steps covered" | 1087 | stop-time on 'Unluckily', then the magical rise (tremolo, glisses, nagara roll) |
| trivikrama | "[two] steps covered" | 1087 | "[but] visits once" | 1263 | reveal chord on 'Two', giant boom hits on 'earth' and 'sky', then soft and descending |
| doorway | "[but] visits once" | 1263 | "[ask] in bengal" | 1304 | warm: harmonium, bansuri, soft tabla |
| bengal | "[ask] in bengal" | 1304 | "[and] those are only" | 1398 | dhak + kashi driven, Kali (dark Bhairavi colour), accent on 'to Kali' |
| twist | "[and] those are only" | 1398 | "[for] jains" | 1449 | record scratch tape-stop, near silence |
| jain | "[for] jains" | 1449 | "[for] sikhs" | 1648 | serene: tanpura drone + temple bells only, 18 ascending bell plucks |
| sikh | "[for] sikhs" | 1648 | "[so] ask five" | 2004 | reverent kirtan: harmonium + soft tabla, solemn at the fort, hopeful swell + tihai into the callback |
| callback | "[so] ask five" | 2004 | end | 2180 | full festive band, comic fill on 'seven', final hit after the question, ring-out |

Tempo grids (from two word anchors each; a new take re-times them):

- hook: beat 0 = frame 133.0, 18.000 frames/beat = 100.0 bpm
- ayodhya: beat 0 = frame 133.0, 19.750 frames/beat = 91.1 bpm
- goa: beat 0 = frame 396.0, 19.000 frames/beat = 94.7 bpm
- gujarat: beat 0 = frame 595.0, 19.750 frames/beat = 91.1 bpm
- books: beat 0 = frame 742.0, 19.750 frames/beat = 91.1 bpm
- bali: beat 0 = frame 871.0, 19.625 frames/beat = 91.7 bpm
- trivikrama: beat 0 = frame 1108.0, 17.000 frames/beat = 105.9 bpm
- bengal: beat 0 = frame 1304.0, 18.000 frames/beat = 100.0 bpm
- sikh: beat 0 = frame 1648.0, 22.250 frames/beat = 80.9 bpm
- callback: beat 0 = frame 2004.0, 18.222 frames/beat = 98.8 bpm

| time s | frame | music event |
|---|---|---|
| 0.00 | 0 | hook: tanpura (Sa-Pa) fades in under the Sa bell; bright swarmandal gliss up |
| 0.83 | 25 | sitar call S'-P-m, tabla 'tirakita' pickup |
| 2.03 | 61 | groove in on 'Diwali': tabla keherwa, dhol, harmonium D, bass, sitar motif S'-n-D-P |
| 3.23 | 97 | band rests: only drone + harmonium tail under the five plinks (SFX) |
| 3.83 | 115 | tabla fill + swarmandal run into the flash |
| 4.43 | 133 | FLASH hit: dhol both + jhanjh + harmonium D + bass + bell |
| 4.76 | 143 | Ayodhya: vimana glide, harmonium D, shehnai rising theme bar 1 (S R G m) |
| 7.07 | 212 | bar 2: shehnai G m P D, dhol + tabla keherwa, harmonium G - A |
| 9.70 | 291 | bar 3 (crane up): full dhol chaal, shehnai P D N S' R', tabla, dhol roll + reverse cymbal into the hit |
| 12.33 | 370 | HIT on 'world': dhol both + nagara + jhanjh + karnal D-A-D + harmonium D + shehnai high Sa shake |
| 13.20 | 396 | Goa: playful bounce (pizz bass D-A, tabla 'dha na ti na', staccato sitar S'-P-G-m) |
| 14.33 | 430 | Krishna's bansuri flourish (run S'-S'' + shake, falls to P') |
| 14.90 | 447 | band rests around the chakra impact + demon groan (SFX) |
| 15.73 | 472 | 'so Goans build giant demons': walking bass climbs D-E-F#-G (the effigy grows), bansuri answer |
| 18.27 | 548 | FIRE LIFT on 'burn': dhol chaal, jhanjh, harmonium D, shehnai S'-n-D-P-m-P-D-n-S' |
| 19.60 | 588 | button on 'sunrise.' |
| 19.83 | 595 | Gujarat: light garba 12/8 - dandiya clicks, dholak dha-ge, ghungroo, manjira, bass D-A |
| 22.47 | 674 | cosmic ocean: swarmandal gliss up, choir 'aah' D-F#-A-E, harmonium Sa-Pa, tanpura; gliss down on 'churning' |
| 24.73 | 742 | account books: garba back, button on 'books.' |
| 27.07 | 812 | Maharashtra: dhol-tasha build (tasha roll crescendo, dhol on the beats) into the fanfare |
| 29.03 | 871 | ROYAL FANFARE on 'King': karnal D-A-D-A + stabs, shehnai shake, dhol, jhanjh (+ SFX nagara) |
| 31.65 | 950 | baraat-band royal march: tuba oom-pah, horn after-beats, dhol, shehnai tune (rests for the three plinks) |
| 34.27 | 1028 | STOP-TIME on 'Unluckily' (band cut dead, SFX 'uh-oh' sting) |
| 34.97 | 1049 | magical rise: nagara roll crescendo, harmonium swell (D sus), three accelerating swarmandal runs, reverse cymbal |
| 36.23 | 1087 | the rise lands on 'Two': bright reveal stab (harmonium, bell, swarmandal), low held chord + soft nagara roll to the first step |
| 36.93 | 1108 | GIANT BOOM 1 on 'earth': nagara + dhol + jhanjh + low karnal D + harmonium (with SFX footstep) |
| 37.50 | 1125 | GIANT BOOM 2 on 'sky': same, on A (with SFX footstep + cloud whoosh) |
| 38.43 | 1153 | 'For the third...': gentle - harmonium G, tender bansuri, soft tabla (bonk is SFX) |
| 40.67 | 1220 | 'Now he lives below the earth': descending bass D-C-B-A under the slide whistle (SFX) |
| 42.10 | 1263 | doorway visit: warm harmonium D, bansuri G-m-P-G-R-S, soft tabla, tanpura |
| 43.47 | 1304 | Bengal: dhak (dhaa / tak rolls) + kashi on the offbeats, tanpura, harmonium Sa-Pa, shehnai komal re |
| 45.87 | 1376 | accent on 'to Kali' (dhak + jhanjh + bell, Eb colour) with the SFX conch |
| 46.60 | 1398 | TAPE-STOP with the record scratch: music slows to a halt in 0.3 s, then silence |
| 48.30 | 1449 | Jain: tanpura (soft jawari) + deep temple bell on 'For Jains'; bells on 'nirvana' |
| 51.17 | 1535 | the light fades: low bell, drone dims (level ride in mix) |
| 53.07 | 1592 | 18 gentle ascending bell plucks (D4 -> A6), one per lamp, frames [1592, 1594, 1597, 1599, 1602, 1604, 1607, 1609, 1612, 1614, 1617, 1619, 1622, 1624, 1627, 1629, 1632, 1634] |
| 54.93 | 1648 | Sikh: kirtan - harmonium melody S-R-G-m-G-R-S over D, soft tabla keherwa, tanpura |
| 57.23 | 1717 | Gwalior Fort: solemn harmonium Bm-G-A, heartbeat bayan (gate creak / chains are SFX) |
| 62.27 | 1868 | hope: harmonium D-G-A-D, keherwa returns, bansuri S-R-G-P-G |
| 65.27 | 1958 | hopeful swell under the kings walking out: harmonium crescendo, bansuri rising P-D-N-S'-R'-G', soft bells, tabla tihai landing on the callback |
| 66.80 | 2004 | CALLBACK hit: dhol + jhanjh + harmonium + bell; full festive band |
| 67.41 | 2022 | callback groove: hook motif on sitar, dhol + tabla + bass + harmonium D-G-A, shehnai S R G m |
| 69.93 | 2098 | comic drum fill on 'seven' (te-re-ke-te + dhol rims) landing on a tabla 'ghe' swoop on 'answers' |
| 70.97 | 2129 | lighter under 'Which one did your family tell you?' (no dhol) |
| 72.27 | 2168 | FINAL HIT after 'you?': dhol + nagara + jhanjh + karnal D-A-D + harmonium + bass + bell + swarmandal run; ring-out to the end |

## What the picture must match (frames for the current take; all move with their words)
- white flash (music hit + whoosh end): frame **133** ("[ask] in ayodhya" -4 f)
- Ayodhya hit + firework ('world'): frame **370** ("a [world] record")
- fire WHOOSH ('burn'): frame **548** ("[burn] them")
- royal fanfare + nagara ('King'): frame **871** ("its [king] bali")
- stop-time + uh-oh ('Unluckily'): frame **1028** ("[unluckily]")
- magical rise lands / reveal ('Two'): frame **1087** ("[two] steps covered")
- giant step 1 BOOM ('earth' -1 f): frame **1108** ("covered [earth]" -1 f)
- giant step 2 BOOM + clouds ('sky' -2 f): frame **1125** ("and [sky]" -2 f)
- bonk ('head'): frame **1201** ("own [head]")
- conch ('to' +1 f): frame **1377** ("belongs [to] kali" +1 f)
- record scratch ('And'): frame **1398** ("[and] those are only")
- callback hit ('So'): frame **2004** ("[so] ask five")
- final hit ('you?' end +3 f): frame **2168** ("tell [you]" (end) +3 f)
- 18 lamps (bell pluck + fwip each): frames [1592, 1594, 1597, 1599, 1602, 1604, 1607, 1609, 1612, 1614, 1617, 1619, 1622, 1624, 1627, 1629, 1632, 1634]
- five plinks: frames [97, 101, 105, 109, 113]; three plinks: [922, 927, 932]

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.0 LUFS integrated).

| # | frame | time s | cue | anchor | what | naive LU | applied LU | mix LUFS | space |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0.000 | amb_courtyard (bed) | start -> "[ask] in ayodhya" -4 f | courtyard at night: soft air, crickets (hook) | -33 | -33.0 | -47.0 | night |
| 2 | 0 | 0.000 | bell_open | "[ask] five indians" | soft temple bell (tuned to Sa) + shimmer: opens on the diya flame | -6 | -12.0 | -26.0 | temple |
| 3 | 0 | 0.000 | pullback | "[ask] five indians" -> "celebrate [diwali]" | gentle pull-back whoosh off the flame | -14 | -20.0 | -34.0 | night |
| 4 | 97 | 3.233 | plinks5 | "five [different] answers" | five quick comic plinks, five different timbres (five different answers), 4 f apart | -7 | -13.0 | -27.0 | night |
| 5 | 133 | 4.433 | amb_ghats (bed) | "[ask] in ayodhya" -4 f -> "[ask] in goa" | Saryu ghats: river lapping, distant festive murmur (Ayodhya) | -30 | -30.0 | -44.0 | night |
| 6 | 133 | 4.433 | flash_whoosh | "[ask] in ayodhya" -9 f -> "[ask] in ayodhya" -4 f | reverse swell into the white flash | -8 | -14.0 | -28.0 | night |
| 7 | 141 | 4.700 | vimana | "in [ayodhya]" -1 f -> "fourteen [years]" +3 f | Pushpaka vimana: magic chimes + soft glide L->R | -12 | -18.0 | -32.0 | sky |
| 8 | 170 | 5.667 | crowd_cheer | "[ram] came" -> "[after] fourteen" +4 f | festive crowd cheer/murmur on the ghats (distant, tasteful) | -14 | -20.0 | -34.2 | night |
| 9 | 249 | 8.300 | lamp_cascade | "city [lit] lamps" -> "to [guide] him" | lamp-ignite 'fwip' cascade along the ghat | -12 | -18.0 | -32.0 | night |
| 10 | 321 | 10.700 | ignite_mass | "over [two] and a half" -> "[a] world record" | massive ignition shimmer cascade, rising (2.5 million diyas) | -9 | -15.0 | -29.0 | sky |
| 11 | 370 | 12.333 | firework_record | "a [world] record" | firework burst on 'world' | -5 | -11.0 | -25.0 | sky |
| 12 | 376 | 12.533 | crackle_record | "world [record]" -> "[ask] in goa" | firework crackle tail | -18 | -24.0 | -38.0 | sky |
| 13 | 396 | 13.200 | dawn_birds (bed) | "[ask] in goa" -> "[so] goans" | dawn birds: koel calls, mynas/sparrows | -26 | -26.0 | -40.0 | open |
| 14 | 440 | 14.667 | chakra | "krishna [killed]" | Sudarshana chakra spinning whoosh | -7 | -13.0 | -27.0 | open |
| 15 | 456 | 15.200 | impact_groan | "the [demon] narakasura" +3 f | impact thud + comic demon groan | -5 | -11.0 | -25.0 | open |
| 16 | 502 | 16.733 | kids_hammer | "goans [build]" -> "giant [demons]" | kids cheering + bamboo hammering (effigy building) | -13 | -19.0 | -33.1 | open |
| 17 | 548 | 18.267 | fire_whoosh | "[burn] them" -> "[ask] a merchant" | big fire WHOOSH + fire crackle to the next scene | -5 | -11.0 | -25.0 | open |
| 18 | 568 | 18.933 | rooster | "before [sunrise]" -3 f | rooster crow (sunrise), distant | -12 | -18.0 | -32.1 | open |
| 19 | 649 | 21.633 | coin_jingle | "its [lakshmis] night" -> "lakshmis [night]" | coin jingle (Lakshmi) | -18 | -24.0 | -38.0 | night |
| 20 | 674 | 22.467 | ocean (bed) | "[the] goddess of wealth" -> "[so] they worship" | cosmic milk ocean swell | -22 | -22.0 | -36.0 | sky |
| 21 | 700 | 23.333 | lotus | "who [rose] from" | lotus bloom chime | -11 | -17.0 | -31.0 | sky |
| 22 | 719 | 23.967 | churn | "the [churning] ocean" | low churning rumble | -13 | -19.0 | -33.0 | sky |
| 23 | 757 | 25.233 | puja_bell | "they [worship]" | small puja bell | -12 | -18.0 | -32.0 | night |
| 24 | 764 | 25.467 | book_thump | "worship [brand]" | account book thump on the desk | -8 | -14.0 | -28.0 | night |
| 25 | 770 | 25.667 | page_flip | "worship [brand]" +6 f | page flip | -13 | -19.0 | -33.0 | night |
| 26 | 781 | 26.033 | sparkle_books | "[account] books" -> "account [books]" | sparkle on the new books | -15 | -21.0 | -35.0 | night |
| 27 | 871 | 29.033 | nagara | "its [king] bali" | royal nagara drum hit (with the music fanfare) | -5 | -11.0 | -25.0 | night |
| 28 | 910 | 30.333 | tiny_bell | "a [little] boy" | tiny bell (the little boy) | -14 | -20.0 | -34.0 | night |
| 29 | 922 | 30.733 | plinks3 | "boy [three] steps" -> "three [steps] of" | three soft plinks on 'three steps' (evenly spread) | -9 | -15.0 | -29.0 | night |
| 30 | 979 | 32.633 | water_pour | "[bali] never broke" -4 f -> "a [promise]" (end) -1 f | water poured from the kamandalu (promise ritual) | -15 | -21.0 | -35.0 | night |
| 31 | 1009 | 33.633 | ting_promise | "a [promise]" -3 f | 'ting': the promise is sealed | -11 | -17.0 | -31.0 | night |
| 32 | 1028 | 34.267 | uhoh | "[unluckily]" -> "[unluckily]" (end) | comic 'uh-oh' sting: 'uh' on the word, 'oh~' in the gap after it (music stops dead) | -5 | -11.0 | -25.0 | night |
| 33 | 1087 | 36.233 | magic_rise | "[the] boy was vishnu" -> "[two] steps covered" | magical rising whoosh + growing rumble (Vamana grows) | -8 | -14.0 | -28.0 | sky |
| 34 | 1108 | 36.933 | boom1 | "covered [earth]" -1 f | giant footstep BOOM 1 (earth) | -3 | -9.0 | -23.0 | sky |
| 35 | 1125 | 37.500 | boom2 | "and [sky]" -2 f | giant footstep BOOM 2 + cloud whoosh (sky) | -5 | -11.0 | -25.0 | sky |
| 36 | 1125 | 37.500 | cloud_whoosh | "and [sky]" -2 f | cloud whoosh with boom 2 (the second stride parts the clouds) | -13 | -19.0 | -33.0 | sky |
| 37 | 1201 | 40.033 | bonk | "own [head]" | soft bonk: foot on Bali's head (gentle, Bali is honoured) | -18 | -24.0 | -38.0 | night |
| 38 | 1227 | 40.900 | slide_whistle | "[he] lives below" +2 f -> "below the [earth]" +3 f | slide whistle down + little rumble (Bali sinks) | -11 | -17.0 | -31.0 | night |
| 39 | 1265 | 42.167 | aarti | "but [visits]" -2 f -> "[ask] in bengal" | aarti bell ringing + sparkler fizz + small happy cheer | -13 | -19.0 | -33.0 | night |
| 40 | 1377 | 45.900 | conch | "belongs [to] kali" +1 f -> "[and] those are only" | conch (shankh) blast, cut by the record scratch | -7 | -13.0 | -27.0 | night |
| 41 | 1384 | 46.133 | firework_kali | "to [kali]" +2 f | firework over the Kali lane | -12 | -18.0 | -32.0 | sky |
| 42 | 1398 | 46.600 | amb_twist (bed) | "[and] those are only" -> "[for] jains" | courtyard night after the scratch: crickets only (near-silence) | -34 | -34.0 | -48.0 | night |
| 43 | 1398 | 46.600 | scratch | "[and] those are only" | RECORD SCRATCH (the music tape-stops with it) | -4 | -10.0 | -24.0 | night |
| 44 | 1418 | 47.267 | arrivals | "the [hindu] answers" -4 f -> "hindu [answers]" (end) -2 f | two sets of footsteps arriving (Jain woman, Sikh man) | -15 | -21.0 | -35.0 | night |
| 45 | 1449 | 48.300 | amb_pond (bed) | "[for] jains" -> "[for] sikhs" | Jal Mandir lotus pond at night: water, crickets | -32 | -32.0 | -46.0 | temple |
| 46 | 1514 | 50.467 | shimmer_up | "attained [nirvana]" | ethereal rising shimmer (nirvana) | -10 | -16.0 | -30.0 | temple |
| 47 | 1535 | 51.167 | shimmer_down | "[the] light of knowledge" -> "left the [world]" | reverse shimmer down: the light fades | -16 | -22.0 | -36.0 | temple |
| 48 | 1592 | 53.067 | lamps18 | "so [eighteen] kings" -> "lamps [instead]" | 18 gentle lamp ignites (the 18 kings), with the music's 18 bell plucks | -13 | -19.0 | -33.0 | temple |
| 49 | 1680 | 56.000 | fw_distant1 | "its [bandi]" -2 f | distant firework over the Golden Temple (soft) | -15 | -21.0 | -35.0 | sky |
| 50 | 1699 | 56.633 | fw_distant2 | "[divas]" -1 f | distant firework (soft) | -16 | -22.0 | -36.0 | sky |
| 51 | 1742 | 58.067 | gate_creak | "was [freed]" | Gwalior Fort gate creak | -8 | -14.0 | -28.0 | open |
| 52 | 1813 | 60.433 | chains | "without [fiftytwo] imprisoned" -> "imprisoned [kings]" | muted chains | -15 | -21.0 | -35.0 | open |
| 53 | 1902 | 63.400 | cloth_swish | "his [cloak] could" | cloth swish (the cloak) | -13 | -19.0 | -33.0 | night |
| 54 | 1958 | 65.267 | many_steps | "with [fiftytwo] tassels" -> "[so] ask five" | footsteps of many: 52 kings walking out (with the music's hopeful swell) | -14 | -20.0 | -34.0 | open |
| 55 | 2004 | 66.800 | amb_finale (bed) | "[so] ask five" -> end | courtyard night + distant celebrating town (callback) | -32 | -32.0 | -46.0 | night |
| 56 | 2144 | 71.467 | fw_final1 | "your [family]" -2 f | finale firework 1 | -13 | -19.0 | -33.0 | sky |
| 57 | 2166 | 72.200 | fw_final2 | "tell [you]" (end) +1 f | finale firework 2 (after the last word, never on it) | -14 | -20.0 | -34.0 | sky |
| 58 | 2170 | 72.333 | fw_final3 | "tell [you]" (end) +5 f | finale firework 3 (with the final music hit) | -5 | -11.0 | -25.0 | sky |
