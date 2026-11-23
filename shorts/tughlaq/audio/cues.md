# The Sultan Who Minted His Own Problem - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy (`instruments.py`, `sfx_gen.py`), placed by `music.py` / `sfx.py`, mixed by `mix.py`. No samples. Voice = `shorts/tughlaq/voice/voice.wav`, gain only (no EQ, no compression, no pitch).

**Every time below comes from a WORD of `shorts/tughlaq/voice/words.json` (word, occurrence, offset in seconds; `timeline.py`).** Re-run after a new voice take or any timing change: `cd shorts/tughlaq/audio && ../../../.venv/Scripts/python.exe mix.py` (`--sheets` adds spectrogram sheets in `_check/`; `qa_audio.py` checks the result). Renders are cached by a hash of the sources + every resolved time.

## Re-sync to the picture without code edits
- **Length:** `length.json` next to this file: `{"frames": 2126}` (30 fps) or `{"seconds": 70.9}`. Current: **70.8667 s = 2126.00 frames = 3,401,600 samples** (length.json (frames)). The mix is always exactly this long.
  - Note: `src/videos/tughlaq/timing.ts` computes TOTAL = ceil((last word end + 0.6) x 30) = 2126 frames for this take; write that into length.json if the picture keeps it.
- **Picture sync:** `node shorts/tughlaq/audio/picture_sync.mjs` (from the project root) runs the scene code (`src/videos/tughlaq/scenes/*.ts`) in node and rewrites `events.json` with the exact time of every event and marker; then re-run `mix.py` and `qa_audio.py`.
- **Event times:** `events.json` next to this file maps any EVENT or MARKER name below to the absolute time of its picture frame (seconds = frame / 30): `{"seal_slam": 7.533, "X3": 46.7, "ting_copy#2": 68.9}`.
  - A number moves the event's start (its end keeps the same length); `[start, end]` sets both.
  - Moving a MARKER moves everything anchored to it: the music section boundaries, the tempo grids built on it and the SFX referencing it (e.g. `X1`..`X5` = the dissolve centres, `HAMMER0` = the village grid, `HILLS`, `STING`).
  - Multi-hit `ting_copy`: `ting_copy#1/#2/#3` move single tings.
- Overrides in use: BOOM1, BOOM2, CLANG, CLANG2, CRASH, CUT, DEFLATE, DIVE, DIVE_TIP, DREL, EYE, FAINT, FALL, FLICK1, HERALD0, HERO0, LUNCH, SIGH, STAMP, STING, THROW, X1, X2, X3, X4, X5, XT, aerial_whoosh, anvil_clang, anvil_clang2, basket_pour, bite_tink, boing, bonks, bonks#1, bonks#2, bonks#3, changer_bite, chest_creak, coin_bounce, coin_bounce#1, coin_bounce#2, coin_fall, coin_flick, coin_flip, coin_hop_catch, coin_palm, coin_pop, coin_rain, coin_take, coins_slide, counter_slap, court_hmm, court_hmm#1, court_hmm#2, decree_bumps, decree_bumps#1, decree_bumps#2, decree_bumps#3, decree_bumps#4, decree_land, decree_release, decree_unroll, deflate, dig, dizzy, dull_fwip, eye_push, facepalm, faint, final_wink, flipback, fly_back, fly_road, fly_storm, glint, glint#1, glint#2, glint#3, glint#4, glint#5, glint#6, hall_reveal, halo, head_pop, herald_drum, herald_drum#1, herald_drum#2, herald_drum#3, herald_drum#4, herald_drum#5, herald_drum#6, herald_drum#7, herald_roll, hooves, hot_coin, kids_giggle, lap_coins, leap_land, mint_far, mint_far#1, mint_far#2, mint_far#3, mint_far#4, mint_far#5, mint_far#6, mint_far#7, mint_far#8, mint_far#9, moth, nagara_boomboom, palm_land, paper_star, phone_six, pigeon_bolt, pocket_jingle, pot_glint, pot_lift, rise_swish, sack_thud, samosa_munch, samosa_munch#1, samosa_munch#2, samosa_munch#3, samosa_munch#4, samosa_munch#5, samosa_munch#6, scale_crash, scale_creak, scale_gold, scale_pour, school_bell, scissors_shing, seal_slam, servant_pots, shimmer_law, shimmer_near, shimmer_silver, shrug, sigh_drop, sizzle_snatch, snap_zoom, snip_chorus, stars_throw, sticker_pat, sweat_drop, sweat_drop#1, sweat_drop#2, sweat_drop#3, swirls, three_coins, three_coins#1, three_coins#2, three_coins#3, three_coins#4, three_coins#5, three_coins#6, three_coins#7, three_coins#8, three_coins#9, time_swirl, ting_copy, ting_copy#1, ting_copy#2, ting_copy#3, toss, touchstone, treasure_burst, treasury_doors, villagers, weeble, weeble#1, weeble#2, weeble#3, weeble#4, whip_back, whip_doors, whip_horse, whip_north, whip_west, whisk, whisk#1, whisk#2, whisk#3, whisk#4, whisk#5, whoosh_sky, wink, wink_court, x1_sky, x2_class, x3_fort, x4_dive, x5_fort.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,401,600 samples = 70.8667 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain incl. the master limiter's gain curve: voice + music + sfx = mix.wav |
| `timeline.py` | THE event table: word anchors for every SFX event, marker, music section and tempo grid |
| `sfx.py` / `sfx_gen.py` | SFX cue list (levels, reverb space) / the synthesis of every effect |
| `music.py` / `instruments.py` | the score / the synthesized instruments |
| `mix.py` / `qa_audio.py` / `analyze.py` | mix + master + this sheet / QA / spectrogram sheets |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.3 dBTP**, LRA 3.3 LU, max momentary -8.7 LUFS, max short-term -11.4 LUFS
- Stems: voice -14.3 LUFS, music -25.0 LUFS, sfx -30.5 LUFS (master gain +3.94 dB, the same on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.3 dBTP): max gain reduction 4.66 dB (4.66 dB on speech, >1 dB on 1.43 % of speech), active (>0.1 dB) on 5.53 % of samples
- Key words, voice minus bed (K-weighted over the word): 'copy' +26.3 dB, 'Wait' +18.5 dB, 'what' +38.9 dB, 'lunch' +11.7 dB, 'silver#1' +10.4 dB, 'hills' +4.4 dB, 'ago' +6.8 dB
- Margin keeper (the bed dips where the voice is momentarily soft, target voice - bed >= 4 LU in 300 ms windows; music up to 5 dB, SFX up to 3 dB): music dipped on 45.5 % of the film (mean 2.8 dB when active, max 5.0 dB), SFX on 42.1 % (max 3.0 dB)
- After the final sting starts (70.36 s) the voice stem is at -55.5 dBFS RMS (the sting never sits on the last word).

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         3.3 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.7 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.3 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 / min = of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section | from s | to s | voice | music | sfx | bed | margin LU | speech median | speech p10 | speech min |
|---|---|---|---|---|---|---|---|---|---|---|
| hook | 0.00 | 2.97 | -11.6 | -20.9 | -26.9 | -20.2 | 8.6 | 9.6 | 6.4 | 4.7 |
| court | 2.97 | 11.02 | -12.9 | -24.4 | -29.8 | -23.5 | 10.6 | 10.2 | 6.8 | -0.0 |
| treasurer | 11.02 | 15.74 | -15.6 | -28.8 | -37.8 | -28.3 | 12.7 | 12.5 | 7.2 | 5.7 |
| budge | 15.74 | 19.20 | -14.8 | -27.3 | -32.7 | -26.3 | 11.5 | 8.9 | 4.4 | 2.8 |
| village | 19.20 | 28.30 | -13.9 | -24.5 | -30.7 | -23.6 | 9.7 | 8.4 | 5.2 | 3.6 |
| changer | 28.30 | 33.86 | -14.4 | -25.4 | -34.0 | -24.9 | 10.5 | 10.7 | 4.4 | 1.8 |
| wait | 33.86 | 35.18 | -19.7 | -24.1 | -32.6 | -30.3 | 10.6 | 5.4 | 2.7 | 2.4 |
| silver | 35.18 | 38.42 | -14.2 | -26.1 | -37.3 | -26.2 | 12.0 | 10.0 | 6.9 | 5.4 |
| saidso | 38.42 | 41.30 | -14.9 | -26.3 | -33.2 | -25.6 | 10.8 | 10.5 | 6.4 | 5.0 |
| class | 41.30 | 44.57 | -14.8 | -25.4 | -32.7 | -24.7 | 10.0 | 9.9 | 6.8 | 2.0 |
| lunch | 44.57 | 46.70 | -13.9 | -23.9 | -25.2 | -21.5 | 7.6 | 7.5 | 6.2 | 4.5 |
| giveup | 46.70 | 49.04 | -13.9 | -26.7 | -30.2 | -25.1 | 11.2 | 9.7 | 5.3 | 3.0 |
| payout | 49.04 | 52.48 | -13.0 | -24.6 | -28.4 | -23.5 | 10.4 | 8.6 | 4.3 | 1.2 |
| queue | 52.48 | 58.43 | -15.4 | -24.9 | -30.6 | -24.1 | 8.7 | 7.9 | 5.2 | 3.4 |
| pocket | 58.43 | 65.43 | -15.0 | -25.7 | -32.3 | -25.0 | 10.0 | 9.2 | 6.4 | 3.1 |
| heroic | 65.43 | 68.13 | -14.7 | -24.4 | -34.5 | -24.2 | 9.5 | 8.5 | 5.6 | 4.3 |
| punch | 68.13 | 70.87 | -18.1 | -32.6 | -30.3 | -28.6 | 10.6 | 12.8 | 6.4 | 2.8 |

Tightest words (voice - bed, 400 ms window): 'copper.' 25.54 s 1.2 LU, 'up.' 48.58 s 2.8 LU, 'happens.' 18.52 s 2.8 LU, 'a' 32.96 s 2.9 LU, 'budge.' 16.84 s 3.1 LU, 'star.' 44.18 s 3.3 LU, 'the' 47.82 s 3.9 LU, 'ones.' 33.90 s 4.0 LU, 'He' 68.26 s 4.1 LU, 'now.' 10.50 s 4.2 LU, 'silver.' 52.12 s 4.3 LU, 'hills.' 57.78 s 4.4 LU, 'Tuesday.' 27.90 s 4.4 LU, 'coin' 32.32 s 4.6 LU

## Music map (original score: Sa = D; court / fort D Hijaz, village D Khamaj, payout + heroic D major, school G major)
Ducking: -3 dB broadband + -2.5 dB speech-band (0.8-4 kHz) dynamic EQ while the voice speaks (keyed from words.json + the measured voice energy). Music target per section, LU under the voice (after ducking): hook -9.5, court -10.0, treasurer -12.5, budge -10.0, village -9.5, changer -9.5, silver -11.5, saidso -11.0, class -10.0, lunch -9.0, giveup -11.5, payout -9.5, queue -8.5, pocket -10.0, heroic -8.0, punch -12.0. Applied section gains (dB): hook -4.0, court -5.9, treasurer -4.6, budge -5.5, village -4.7, changer -2.7, silver -3.3, saidso -3.9, class -4.4, lunch -5.0, giveup -4.0, payout -2.1, queue -8.7, pocket -3.3, heroic -8.8, punch -6.2.

| section | from (anchor) | s | to | s | music |
|---|---|---|---|---|---|
| hook | `start` | 0.00 | `@COURT0 -0.25` | 2.97 | cheeky court groove from the CLANG: daf, santoor, reed hook; bright flash on 'silver', dull droop back |
| court | `@COURT0 -0.25` | 2.97 | `@TREAS` | 11.02 | the hall: nagara + daf + rubab + shehnai court theme; empty-chest thin-out; SLAM on 'stamps'; stop for BOOM-BOOM; royal cadence |
| treasurer | `@TREAS` | 11.02 | `@BUT` | 15.74 | deadpan: dry rubab tick-tock for the stare, rest for the scoff, a flat descending walk |
| budge | `@BUT` | 15.74 | `@X1` | 19.20 | stubborn 'dum - DUM' on 'doesn't budge', then 'something weird': santoor tremolo + sarangi glide up into the sky |
| village | `@X1` | 19.20 | `@SOON` | 28.30 | village of goldsmiths: airy fall-in, then the busy Khamaj groove with the hammers ON the beat, one layer per sentence |
| changer | `@SOON` | 28.30 | `@CRASH` | 33.86 | money changer: sly detective rubab, then escalation to the crash; music stops dead for 'Wait, what?' |
| wait | `@CRASH` | 33.86 | `@RESUME` | 35.18 | silence (stop-time) for 'Wait, what?' |
| silver | `@RESUME` | 35.18 | `@SAIDSO0` | 38.42 | gentle, angelic: soft choir, santoor harp arpeggios for the cradled silver coin |
| saidso | `@SAIDSO0` | 38.42 | `@X2` | 41.30 | wry: the court hook small and dry, mock-royal 'because he said so', spin up into the classroom |
| class | `@X2` | 41.30 | `@CUT` | 44.57 | modern-cheeky (G major): pizzicato, glockenspiel, whistle, snaps; sneaky figure for the scissors |
| lunch | `@CUT` | 44.57 | `@X3` | 46.70 | chaos: double-time pizzicato, glock runs, whistle trill, claps; stars thrown up on the bell; falling-glock into the fort |
| giveup | `@X3` | 46.70 | `@BRING -0.12` | 49.04 | sunset, sad-comic: drone, sarangi sighing line, deflating two-note on 'gives up' |
| payout | `@BRING -0.12` | 49.04 | `@QUEUE` | 52.48 | royal again: karnal fanfare + march locked to the herald's drum (2.3 strokes/s); stop for the faint |
| queue | `@QUEUE` | 52.48 | `@X4` | 58.43 | the whole country: grand march, swelling with the copper hills to a tutti on 'hills', dive down |
| pocket | `@X4` | 58.43 | `@X5` | 65.43 | modern-cheeky again: pizzicato groove from the slap, whistle quotes the court hook, comic deflate slide |
| heroic | `@X5` | 65.43 | `@SIGH` | 68.13 | heroic statement: karnal brass, choir, nagara, shehnai theme in D major, chord on 'ago' |
| punch | `@SIGH` | 68.13 | `end` | 70.87 | the chord deflates on the sigh, sneaky pizz under the tings, bed -12 dB under 'copy', final comic sting after it |

Tempo grids (from two word markers each; a new take or a marker override re-times them):

- hook: beat 0 = 0.153 s (frame 4.6), 0.5542 s/beat = 108.3 bpm
- court: beat 0 = 3.220 s (frame 96.6), 0.5317 s/beat = 112.9 bpm
- village: beat 0 = 21.000 s (frame 630.0), 0.5615 s/beat = 106.8 bpm
- changer: beat 0 = 28.300 s (frame 849.0), 0.5055 s/beat = 118.7 bpm
- silver: beat 0 = 35.780 s (frame 1073.4), 0.5400 s/beat = 111.1 bpm
- saidso: beat 0 = 38.420 s (frame 1152.6), 0.5650 s/beat = 106.2 bpm
- class: beat 0 = 41.360 s (frame 1240.8), 0.4433 s/beat = 135.3 bpm
- lunch: beat 0 = 44.740 s (frame 1342.2), 0.4450 s/beat = 134.8 bpm
- payout: beat 0 = 49.130 s (frame 1473.9), 0.4348 s/beat = 138.0 bpm
- queue: beat 0 = 52.480 s (frame 1574.4), 0.5300 s/beat = 113.2 bpm
- pocket: beat 0 = 59.780 s (frame 1793.4), 0.4200 s/beat = 142.9 bpm
- heroic: beat 0 = 65.720 s (frame 1971.6), 0.5267 s/beat = 113.9 bpm

| time s | frame | music event |
|---|---|---|
| 0.15 | 5 | CLANG downbeat on strike 1 ('made'): nagara + daf + santoor D-D-A + rubab D2; tanpura drone + reed drone in |
| 0.55 | 17 | strike 2 pops the hot coin up: a light swarmandal run up with it |
| 0.71 | 21 | cheeky court groove: daf 'dum . ka tak', santoor 16ths S-G-P-G, rubab S-P, shehnai HOOK P d P . G m G |
| 2.37 | 71 | 'silver': bright D-major flash (santoor F#-A, swar gliss, shehnai high Sa shake), then droops to komal ni + dull rubab thud (back to copper) |
| 3.22 | 97 | HALL REVEAL on 'It's': nagara + daf + jhanjh + reed D-A-D + low santoor |
| 3.49 | 105 | court theme: shehnai P-S'-n-d-P, nagara half notes, daf, rubab walking S-P, santoor 16ths; accent on 'Tughlaq' (beat 4) |
| 5.67 | 170 | THIN-OUT for 'running out of silver': band drops to the drone (the chest creak, three lonely coins and the moth are SFX) |
| 7.47 | 224 | SLAM on 'stamps': nagara + daf + dhol + santoor Eb-major (the pompous bII) + rubab D2 |
| 7.79 | 234 | the decree tumbles down the steps: santoor run S'' -> S (Hijaz) bump by bump |
| 8.85 | 266 | STOP-TIME from the decree's release: it tumbles down the steps and the herald's BOOM-BOOM (SFX) land in the clear |
| 9.68 | 290 | royal cadence 'This is silver now' (the herald's BOOM-BOOM is its upbeat): shehnai P-d-P-S'(shake), santoor tremolo, nagara, D-major chord on 'now' |
| 11.19 | 336 | deadpan stare: muted rubab tick-tock D-Eb + wood tick, drone only |
| 12.68 | 380 | rest for the treasurer's scoff (in the voice) |
| 13.06 | 392 | 'Your Majesty, we make cooking pots out of this': flat descending rubab walk D-C-Bb-A (deadpan) |
| 15.42 | 463 | santoor run L -> R with the servant's lens wipe |
| 16.40 | 492 | stubborn 'dum' on 'doesn't' and 'DUM' on 'budge' (nagara, daf, D-Eb clash) |
| 17.82 | 535 | 'Then something weird happens': santoor tremolo climbing the Hijaz scale, sarangi glide up, whole-tone swar on 'weird', reverse cymbal into the sky |
| 19.20 | 576 | village sky: airy D-major choir + reed, bansuri falling S''-n'-D'-P', santoor run down with the falling coin, plink as it lands |
| 21.00 | 630 | VILLAGE GROOVE on 'very' (D Khamaj): dhol chaal, daf 8ths, rubab S-P-n-P, santoor 16ths; the hammers (SFX) sit ON these beats |
| 22.68 | 681 | 'Farmers pay their taxes': + shehnai village tune S'-n-D-P-D-P-m-G |
| 24.93 | 748 | 'Merchants buy horses': + wood-block clip-clop gallop, shehnai answer |
| 26.05 | 782 | 'Whole villages pay': full band (nagara on the beats, reed chords D / C), shehnai tune up an octave, dhol roll into 'Soon' |
| 28.55 | 857 | money changer: sly detective rubab S-r-G-m-P (Hijaz, half muted), soft daf, santoor answers |
| 31.80 | 954 | shrug: rubab two-note 'bum-bum' (P S) |
| 32.09 | 963 | 'one gold coin costs a hundred copper ones': santoor tremolo + shehnai climb one Hijaz step per half-beat, dhol roll, nagara, reed swell |
| 33.86 | 1016 | CRASH tutti with the scale crash (SFX), then the band stops DEAD: silence for 'Wait, what?' |
| 35.62 | 1069 | the cradled silver coin: soft choir 'aah' D major, santoor harp arpeggios, glock, cadence + swar gliss on 'rare' |
| 38.42 | 1153 | 'His copper coin was only worth something': the court HOOK again, small and dry (shehnai, daf, rubab) |
| 40.68 | 1220 | mock-royal 'because he SAID SO': nagara dha - DHUM, Eb chord, santoor run up with the push into his eye |
| 41.30 | 1239 | CLASSROOM (G major 135): pizz bass G-D, off-beat pizz double stops, snaps, whistled tune; glock sparkle on 'gold star' |
| 44.24 | 1327 | sneaky chromatic pizz tiptoe under the scissors 'shing' (SFX) |
| 44.74 | 1342 | LUNCH chaos on 'lunch' (with the SFX bell): pizz 16ths, snare 8ths, claps, whistle trill, glock runs |
| 44.90 | 1347 | stars thrown UP right after the bell: glock run up |
| 46.37 | 1391 | the stars flutter DOWN: falling glock turns into a falling Hijaz santoor run into the fort (school -> 1330) |
| 46.70 | 1401 | FORT, sunset: tanpura + reed, sarangi sigh S'-n-d-P (meend) for 'Three years later' |
| 47.42 | 1423 | the TIME dissolve (three years pass): a soft swarmandal swirl up and back down |
| 48.58 | 1457 | 'gives up': deflating sarangi droop G -> r + low rubab 'bum' |
| 49.13 | 1474 | PAYOUT, locked to the herald's on-screen drum (2.3 strokes/s = 138 bpm): karnal fanfare S-P-S', shehnai, dhol + daf march, santoor 8ths |
| 51.40 | 1542 | 'real gold and silver': D-major shimmer chord; band cut at the faint (slide whistle + thud are SFX) |
| 52.48 | 1574 | 'And the whole country shows up': a dhol roll out of the faint, the TUTTI as the lens flies down the road to the queue (nagara, dhol, cymbal, karnal D chord), grand Hijaz march, shehnai theme |
| 54.78 | 1643 | 'The copper piles up': the swell - rising chords D / Eb / D / G / A (horn + reed), choir, nagara roll, reverse cymbal |
| 57.78 | 1733 | TUTTI on 'hills': nagara + dhol + cymbal + karnal / tuba D chord + choir + santoor; santoor dive down into the pocket |
| 59.78 | 1793 | canteen groove from the counter slap (G major 134): pizz bass, off-beat double stops, snaps |
| 60.62 | 1819 | 'works exactly like his': the whistle quotes the Sultan's HOOK note for note (with its Hijaz Eb) |
| 63.56 | 1907 | comic deflate: whistle slides down, chromatic pizz B-Bb-A-Ab-G, low bass drop (with the SFX squeak) |
| 65.72 | 1972 | HEROIC as the coin lands in his palm (D major 114): nagara + dhol + cymbal, karnal chords D / F# / G, choir, shehnai S-G-P-S' |
| 67.30 | 2019 | the heroic chord on 'ago' (karnal + tuba + choir + santoor + nagara + cymbal) |
| 68.13 | 2044 | the chord DEFLATES on the sigh: the whole band's pitch sinks and fades in 0.5 s |
| 68.76 | 2063 | tiptoe: muted rubab D-Eb under 'He just forgot to make it hard to' (tings + boing are SFX); rests under 'copy' |
| 70.36 | 2111 | FINAL COMIC STING after 'copy': nagara + rubab D2 + daf + a deflating muted-brass 'bwaah' (falls a major third) |

## What the picture should align to (frames at 30 fps for this take; every one moves with its word)
- hammer strike 1 (first music downbeat): **frame 5** (0.153 s)  `anvil_clang`
- hammer strike 2: the coin pops up: **frame 17** (0.553 s)  `anvil_clang2`
- snatch + hot juggle: **frame 35** (1.173 s) -> end 1.750 s (frame 52)  `sizzle_snatch`
- silver shimmer 'ting': **frame 71** (2.370 s)  `shimmer_silver`
- the Sultan's wink: **frame 84** (2.790 s)  `wink_court`
- chest lid thump: **frame 174** (5.810 s)  `chest_creak`
- three coins hop (first landing): **frame 185** (6.159 s)  `three_coins`
- moth: **frame 184** (6.140 s) -> end 7.650 s (frame 230)  `moth`
- seal SLAM: **frame 224** (7.473 s)  `seal_slam`
- decree leaves his hand: **frame 266** (8.850 s)  `decree_release`
- decree bumps down the steps: **frame 278** (9.250 s)  `decree_bumps`
- herald BOOM 1 -> BOOM 2: **frame 278** (9.280 s) -> end 9.580 s (frame 287)  `nagara_boomboom`
- courtiers nod 'hmm' (silver / now): **frame 305** (10.160 s)  `court_hmm`
- toss to the treasurer -> catch: **frame 324** (10.800 s) -> end 11.200 s (frame 336)  `toss`
- pot raised: **frame 426** (14.190 s)  `pot_lift`
- coin + pot glint: **frame 445** (14.820 s)  `pot_glint`
- flip back -> catch: **frame 462** (15.400 s) -> end 15.760 s (frame 473)  `flipback`
- servant with pots crosses the lens: **frame 463** (15.423 s) -> end 15.933 s (frame 478)  `servant_pots`
- weeble rocks: **frame 499** (16.617 s)  `weeble`
- 'hmph': **frame 516** (17.215 s)  `hmph`
- coin flick into the sky: **frame 535** (17.820 s)  `coin_flick`
- coin smacks into the goldsmith's palm: **frame 591** (19.700 s)  `coin_palm`
- bite: **frame 622** (20.720 s)  `bite_tink`
- whip to the horse: **frame 720** (24.013 s) -> end 24.580 s (frame 737)  `whip_horse`
- sack changes hands: **frame 746** (24.870 s)  `sack_thud`
- horse snort / side-eye: **frame 776** (25.870 s)  `horse_snort`
- hot coin juggle: **frame 818** (27.260 s) -> end 28.600 s (frame 858)  `hot_coin`
- touchstone rub: **frame 903** (30.100 s) -> end 30.740 s (frame 922)  `touchstone`
- gold coin on the scale: **frame 959** (31.980 s)  `scale_gold`
- scale CRASH + avalanche (on 'ones'): **frame 1016** (33.860 s)  `scale_crash`
- head pops out of the pile: **frame 1034** (34.450 s)  `head_pop`
- snap-zoom: **frame 1041** (34.713 s)  `snap_zoom`
- dig out the silver coin: **frame 1058** (35.280 s)  `dig`
- push into his eye: **frame 1210** (40.347 s) -> end 41.400 s (frame 1242)  `eye_push`
- sticker SLAP: **frame 1258** (41.920 s)  `sticker_pat`
- fly back down the aisle: **frame 1296** (43.213 s) -> end 44.013 s (frame 1320)  `fly_back`
- scissors 'shing' (glint peak): **frame 1328** (44.275 s)  `scissors_shing`
- lunch bell: **frame 1342** (44.740 s) -> end 45.790 s (frame 1374)  `school_bell`
- stars thrown up: **frame 1345** (44.840 s) -> end 45.340 s (frame 1360)  `stars_throw`
- three bonks on the turban: **frame 1424** (47.480 s)  `bonks`
- time-lapse swirl (TIME dissolve): **frame 1423** (47.417 s) -> end 48.267 s (frame 1448)  `time_swirl`
- facepalm: **frame 1460** (48.680 s)  `facepalm`
- the leap: pigeon bolts + lap coins burst: **frame 1469** (48.953 s)  `pigeon_bolt`
- lands at the parapet: **frame 1477** (49.220 s)  `leap_land`
- herald drum strokes (last = 'silver'): **frame 1474** (49.130 s)  `herald_drum`
- treasury doors: creak -> boom at the stops (end): **frame 1540** (51.333 s) -> end 51.953 s (frame 1559)  `treasury_doors`
- gold + silver burst out: **frame 1546** (51.520 s)  `treasure_burst`
- treasurer faints (thud at the end): **frame 1563** (52.090 s) -> end 52.510 s (frame 1575)  `faint`
- dive at the treasurer -> into the coins: **frame 1720** (57.327 s) -> end 58.617 s (frame 1759)  `x4_dive`
- counter slap: **frame 1793** (59.780 s)  `counter_slap`
- cricket SIX on the phone: **frame 1817** (60.560 s) -> end 61.310 s (frame 1839)  `phone_six`
- coin deflates: **frame 1907** (63.560 s) -> end 64.310 s (frame 1929)  `deflate`
- flick toward the lens: **frame 1949** (64.960 s) -> end 65.733 s (frame 1972)  `coin_flip`
- coin lands in the Sultan's palm: **frame 1972** (65.720 s)  `palm_land`
- goldsmith pops up 'boing': **frame 2090** (69.650 s)  `boing`
- final wink sparkle + sting: **frame 2111** (70.360 s)  `final_wink`
- the three identical copies appear ('ting'): frames [2051, 2068, 2081]  `ting_copy#1..3`
- the village hammers hit ON these frames (one per music beat; smiths 3 and 5 also on the off-beats): [630, 647, 664, 681, 697, 714, 731, 748, 765, 782, 798, 815, 832, 849]
- dissolve centres X1..X5: frames [576, 1239, 1401, 1753, 1963]; the hard cut 'By lunch': frame 1337
- music stops dead for 'Wait, what?' from 33.93 s; the heroic chord deflates at 68.13 s (the sigh)

## Markers (music + transitions; overridable by name in events.json)
| marker | s | frame | anchor | words | meaning |
|---|---|---|---|---|---|
| `X1` | 19.200 | 576.0 | `Mid(("happens", 1, +0.00 "e"), ("Every", 1, +0.00))` | between something weird [happens.] Every goldsmith (end) and weird happens. [Every] goldsmith in | dissolve 1 court -> village sky (centre; frames 570-582) |
| `X2` | 41.300 | 1239.0 | `Mid(("so", 2, +0.00 "e"), ("Imagine", 1, +0.00))` | between he said [so.] Imagine your (end) and said so. [Imagine] your teacher | dissolve 2 village -> classroom: the EYE match (frames 1233-1245) |
| `CUT` | 44.567 | 1337.0 | `("By", 1, +0.00) -2 f` | gold star. [By] lunch, the | the one hard cut: 'By lunch' time jump (frame 1337) |
| `X3` | 46.700 | 1401.0 | `Mid(("scissors", 1, +0.00 "e"), ("Three", 1, +0.00))` | between class owns [scissors.] Three years (end) and owns scissors. [Three] years later, | dissolve 3 classroom -> fort: falling stars -> coins (1396-1406) |
| `XT` | 47.867 | 1436.0 | `("later", 1, +0.61)` | Three years [later,] the Sultan | the TIME dissolve young -> old Sultan, 'three years later' (frames 1426-1446) |
| `X4` | 58.433 | 1753.0 | `Mid(("hills", 1, +0.00 "e"), ("Funny", 1, +0.00))` | between tall as [hills.] Funny thing (end) and as hills. [Funny] thing is, | dissolve 4 fort -> canteen: the dive into the coins (1748-1758) |
| `X5` | 65.433 | 1963.0 | `Mid(("metal", 1, +0.00 "e"), ("He", 5, +0.00))` | between rupees of [metal.] He had (end) and of metal. [He] had the | dissolve 5 canteen -> fort: the coin flip to his palm (1958-1968) |
| `CLANG` | 0.153 | 4.6 | `("made", 1, -0.07)` | He [made] a coin | hammer strike 1 on 'made' (music downbeat 0 of the hook) |
| `CLANG2` | 0.553 | 16.6 | `("coin", 1, -0.07)` | made a [coin] out of | hammer strike 2 on 'coin': the hot coin pops up |
| `SILVER1` | 2.370 | 71.1 | `("silver", 1, -0.03)` | it was [silver.] It's 1330 | first silver shimmer |
| `COURT0` | 3.220 | 96.6 | `("It's", 1, +0.00)` | was silver. [It's] 1330 and | court grid beat 0 (hall reveal) |
| `STAMP` | 7.473 | 224.2 | `("stamps", 1, -0.07)` | So he [stamps] his name | the seal SLAM (court grid beat 8) |
| `DREL` | 8.850 | 265.5 | `("makes", 1, -0.05)` | copper and [makes] a law. | the decree leaves his hand (the music stops for the tumble + BOOM-BOOM) |
| `BOOM1` | 9.280 | 278.4 | `("law", 1, +0.02)` | makes a [law.] This is | herald nagara BOOM 1 |
| `BOOM2` | 9.580 | 287.4 | `("law", 1, +0.12 "e")` | makes a [law.] This is (end) | herald nagara BOOM 2 |
| `DECREE` | 9.680 | 290.4 | `("This", 1, +0.00)` | a law. [This] is silver | 'this is silver now': the royal cadence |
| `TREAS` | 11.020 | 330.6 | `("His", 2, +0.00)` | silver now. [His] treasurer stares | the treasurer's deadpan stare |
| `SCOFF` | 12.680 | 380.4 | `("coin", 2, +0.16 "e")` | at the [coin.] Your majesty, (end) | the scoff in the voice (~12.68-12.85 s): the music rests |
| `BUT` | 15.740 | 472.2 | `("But", 1, +0.00)` | of this. [But] the Sultan | 'But the Sultan doesn't budge' |
| `BUDGE1` | 16.400 | 492.0 | `("doesn't", 1, +0.00)` | the Sultan [doesn't] budge. Then | stubborn hit 1 (the weeble starts rocking) |
| `BUDGE2` | 16.840 | 505.2 | `("budge", 1, +0.00)` | Sultan doesn't [budge.] Then something | stubborn hit 2 |
| `FLICK1` | 17.820 | 534.6 | `("something", 1, +0.12)` | budge. Then [something] weird happens. | the coin leaves his thumb into the sky |
| `HAMMER0` | 21.000 | 630.0 | `("very", 1, +0.00)` | empire gets [very,] very busy. | village grid beat 0: the hammers start (one per beat, the truck past the smithies) |
| `SOON` | 28.300 | 849.0 | `("Soon", 1, +0.00)` | last Tuesday. [Soon,] nobody can | money-changer section (village grid end, changer grid beat 0) |
| `CRASH` | 33.860 | 1015.8 | `("ones", 1, -0.04)` | hundred copper [ones.] Wait, what? | the scale crashes down + avalanche (changer grid end); music stops dead |
| `WAIT` | 34.500 | 1035.0 | `("Wait", 1, +0.00)` | copper ones. [Wait,] what? You | 'Wait, what?' (no music, no loud SFX) |
| `RESUME` | 35.180 | 1055.4 | `("You", 1, +0.00)` | Wait, what? [You] see, a | music resumes after 'Wait, what?' |
| `SILVER4` | 35.780 | 1073.4 | `("silver", 4, +0.00)` | see, a [silver] coin is | the cradled silver coin (gentle grid beat 0) |
| `RARE` | 37.940 | 1138.2 | `("rare", 1, +0.00)` | silver is [rare.] His copper | 'rare' (gentle grid beat 4) |
| `SAIDSO0` | 38.420 | 1152.6 | `("His", 3, +0.00)` | is rare. [His] copper coin | 'His copper coin was only worth something' (wry grid beat 0) |
| `SAID` | 40.680 | 1220.4 | `("said", 1, +0.00)` | because he [said] so. Imagine | 'said' (wry grid beat 4) |
| `FLICK2` | 40.900 | 1227.0 | `("so", 2, -0.02)` | he said [so.] Imagine your | 'so': the last mock-royal accent before the eye push |
| `EYE` | 40.347 | 1210.4 | `("said", 1, -0.33)` | because he [said] so. Imagine | the lens pushes into the money changer's eye (into dissolve 2) |
| `CLASS0` | 41.360 | 1240.8 | `("Imagine", 1, +0.00)` | said so. [Imagine] your teacher | classroom grid beat 0 |
| `GOLDSTAR` | 44.020 | 1320.6 | `("gold", 2, +0.00)` | as a [gold] star. By | 'gold star' (classroom grid beat 6) |
| `LUNCH` | 44.740 | 1342.2 | `("lunch", 1, -0.02)` | star. By [lunch,] the whole | the lunch BELL (lunch grid beat 0) |
| `THROW` | 44.900 | 1347.0 | `("lunch", 1, +0.14)` | star. By [lunch,] the whole | everyone throws their stars UP (right after the bell) |
| `LUNCH_END` | 46.520 | 1395.6 | `("scissors", 1, +0.00 "e")` | class owns [scissors.] Three years (end) | end of 'scissors.' (lunch grid beat 4) |
| `FALL` | 46.373 | 1391.2 | `("lunch", 1, +1.61)` | star. By [lunch,] the whole | end of the fly through the storm: the stars flutter down into dissolve 3 |
| `GIVEUP` | 48.580 | 1457.4 | `("up", 1, +0.00)` | Sultan gives [up.] Bring me | 'gives up': the deflating two-note |
| `BRING` | 49.160 | 1474.8 | `("Bring", 1, +0.00)` | gives up. [Bring] me your | 'Bring me your copper' (payout section) |
| `HERALD0` | 49.130 | 1473.9 | `("Bring", 1, -0.03)` | gives up. [Bring] me your | the herald's march stroke nearest 'Bring': payout grid beat 0 (2.3 strokes/s) |
| `REAL` | 51.400 | 1542.0 | `("real", 1, +0.00)` | you in [real] gold and | 'real gold and silver': the herald's roll, the doors |
| `FAINT` | 52.090 | 1562.7 | `("silver", 6, -0.03)` | gold and [silver.] And the | the treasurer faints on 'silver' (music stops; slide whistle + thud are SFX) |
| `QUEUE` | 52.480 | 1574.4 | `("And", 7, +0.00)` | and silver. [And] the whole | the aerial reveal of the queue (queue grid beat 0) |
| `HEAPS` | 54.780 | 1643.4 | `("The", 9, +0.00)` | with sacks. [The] copper piles | 'The copper piles up': the swell starts |
| `DIVE` | 57.327 | 1719.8 | `("tall", 1, +0.07)` | heaps as [tall] as hills. | the lens dives at the treasurer on the summit, then into the coins |
| `DIVE_TIP` | 57.927 | 1737.8 | `("tall", 1, +0.67)` | heaps as [tall] as hills. | the lens tips into the coins at his feet (coin wash into dissolve 4) |
| `HILLS` | 57.780 | 1733.4 | `("hills", 1, +0.00)` | tall as [hills.] Funny thing | the copper hills climax (queue grid beat 10) |
| `SLAP` | 59.780 | 1793.4 | `("is", 5, +0.04 "e")` | Funny thing [is,] every coin (end) | coin slapped on the canteen counter (pocket grid beat 0) |
| `DEFLATE` | 63.560 | 1906.8 | `("isn't", 1, -0.04)` | rupee coin [isn't] made of | the 20-rupee coin deflates on 'isn't' (pocket grid end) |
| `HERO0` | 65.720 | 1971.6 | `("the", 10, -0.02)` | He had [the] right idea | the coin lands in the Sultan's palm: heroic grid beat 0 |
| `AGO` | 67.300 | 2019.0 | `("ago", 1, +0.00)` | hundred years [ago.] He just | the heroic chord (heroic grid beat 3) |
| `SIGH` | 68.127 | 2043.8 | `("He", 6, -0.13)` | years ago. [He] just forgot | the sigh: the lens drifts out, the heroic chord deflates |
| `COPY` | 69.960 | 2098.8 | `("copy", 1, +0.00)` | hard to [copy.] | the last word |
| `STING` | 70.360 | 2110.8 | `("copy", 1, +0.10 "e")` | hard to [copy.] (end) | final comic sting + the goldsmith's wink, AFTER the last word |

## SFX events (every event name; overridable by name in events.json)
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule). BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.0 LUFS integrated).

| # | event | s | frame | end s | anchor | words | what | naive LU | applied LU | mix LUFS | space |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `amb_hall` (bed) | 0.000 | 0 | 19.500 | `start` |  | audience hall room tone: big stone hall air, distant courtiers murmur, birds outside | -31 | -31.0 | -45.0 | hall |
| 2 | `anvil_clang` **[events.json]** | 0.153 | 5 |  | `@CLANG` | He [made] a coin | mint hammer strike 1 on the copper blank: CLANG + spark shower + steam | -5 | -11.0 | -25.0 | hall |
| 3 | `anvil_clang2` **[events.json]** | 0.553 | 17 |  | `@CLANG2` | made a [coin] out of | strike 2 (bigger): CLANG + sparks; the hot coin pops up off the die | -3 | -9.0 | -23.0 | hall |
| 4 | `coin_pop` **[events.json]** | 0.553 | 17 | 1.173 | `@CLANG2` | made a [coin] out of | the hot coin flies up off the die (spinning whirr, the crane follows it) | -12 | -18.0 | -32.0 | hall |
| 5 | `sizzle_snatch` **[events.json]** | 1.173 | 35 | 1.750 | `("copper", 1, -0.07)` | out of [copper] and announced | snatched in mid-air, juggled hot (pats + sizzle + finger shakes) | -13 | -19.0 | -33.0 | hall |
| 6 | `mint_far` **[events.json]** | 1.233 | 37 | 7.300 | `("coin", 1, +0.61)` | made a [coin] out of | the mint worker keeps striking every 0.68 s in the background (far, soft clinks) | -24 | -30.0 | -44.0 | hall |
| 7 | `shimmer_silver` **[events.json]** | 2.370 | 71 |  | `("silver", 1, -0.03)` | it was [silver.] It's 1330 | silver shimmer sweeps the coin with a clear 'ting' (then slowly back to copper) | -8 | -14.0 | -28.0 | hall |
| 8 | `wink_court` **[events.json]** | 2.790 | 84 |  | `("silver", 1, +0.05 "e")` | it was [silver.] It's 1330 (end) | the Sultan's sly wink: tiny sparkle | -16 | -22.0 | -36.0 | hall |
| 9 | `hall_reveal` **[events.json]** | 3.153 | 95 | 4.287 | `("It's", 1, -0.07)` | was silver. [It's] 1330 and | fast crane up and back: airy pull-back whoosh revealing the hall | -14 | -20.0 | -34.0 | hall |
| 10 | `whisk` **[events.json]** | 3.478 | 104 | 6.820 | `("1330", 1, +0.04)` | silver. It's [1330] and Sultan | fly-whisk bearer whisking (horsehair swishes on its 1.15 Hz cycle) | -22 | -28.0 | -42.0 | hall |
| 11 | `chest_creak` **[events.json]** | 5.810 | 174 |  | `("running", 1, -0.25)` | Tughlaq is [running] out of | treasure chest lid creaks open (hinge squeal), the lid thumps back (event = the thump) | -10 | -16.0 | -30.0 | hall |
| 12 | `moth` **[events.json]** | 6.140 | 184 | 7.650 | `("running", 1, +0.08)` | Tughlaq is [running] out of | a moth flutters out of the chest, onto the Sultan's nose (~7.05 s), and away | -15 | -21.0 | -35.0 | hall |
| 13 | `three_coins` **[events.json]** | 6.159 | 185 |  | `("running", 1, +0.10)` | Tughlaq is [running] out of | the three lonely silver coins HOP and rattle at the bottom of the empty chest | -9 | -15.0 | -29.0 | hall |
| 14 | `seal_slam` **[events.json]** | 7.473 | 224 |  | `@STAMP` | So he [stamps] his name | big seal SLAM onto the coin on the mattress (thud + metal chunk + dust) | -4 | -10.0 | -24.0 | hall |
| 15 | `swirls` **[events.json]** | 7.507 | 225 |  | `@STAMP +0.03` | So he [stamps] his name | the stamp flashes onto the coin: swirly chime | -16 | -22.0 | -36.0 | hall |
| 16 | `coin_hop_catch` **[events.json]** | 7.523 | 226 | 7.900 | `@STAMP +0.05` | So he [stamps] his name | the stamped coin bounces up off the mattress, spinning, into his hand | -14 | -20.0 | -34.0 | hall |
| 17 | `decree_unroll` **[events.json]** | 8.540 | 256 | 9.680 | `("makes", 1, -0.36)` | copper and [makes] a law. | decree flung, flies, lands on the mattress and unrolls (paper) | -13 | -19.0 | -33.0 | hall |
| 18 | `decree_release` **[events.json]** | 8.850 | 266 |  | `@DREL` | copper and [makes] a law. | the decree leaves his hand (paper flap) | -15 | -21.0 | -35.0 | hall |
| 19 | `decree_land` **[events.json]** | 9.130 | 274 |  | `("makes", 1, +0.23)` | copper and [makes] a law. | the rolled decree lands on the mattress | -14 | -20.0 | -34.0 | hall |
| 20 | `decree_bumps` **[events.json]** | 9.250 | 278 |  | `("law", 1, -0.01)` | makes a [law.] This is | the roll drops off the dais steps: bump-bump-bump-bump | -11 | -17.0 | -31.0 | hall |
| 21 | `nagara_boomboom` **[events.json]** | 9.280 | 278 | 9.580 | `@BOOM1` | makes a [law.] This is | herald's kettledrum BOOM-BOOM on 'law' (the music stops for it) | -4 | -10.0 | -24.0 | hall |
| 22 | `shimmer_law` **[events.json]** | 10.120 | 304 |  | `("silver", 3, -0.02)` | This is [silver] now. His | the shimmer sweeps the coin again ('this is silver now') | -11 | -17.0 | -31.0 | hall |
| 23 | `court_hmm` **[events.json]** | 10.160 | 305 |  | `("silver", 3, +0.02)` | This is [silver] now. His | the attendants nod in unison: a low closed-mouth 'hmm' on 'silver' and on 'now' | -12 | -18.0 | -32.0 | hall |
| 24 | `toss` **[events.json]** | 10.800 | 324 | 11.200 | `("now", 1, +0.00 "e")` | is silver [now.] His treasurer (end) | he TOSSES the coin to the treasurer: flick ping, spin, the lens whips, catch | -10 | -16.0 | -30.0 | hall |
| 25 | `pot_lift` **[events.json]** | 14.190 | 426 |  | `("make", 1, -0.05)` | majesty, we [make] cooking pots | the treasurer raises a copper cooking pot beside the coin: hollow 'bong' | -14 | -20.0 | -34.0 | hall |
| 26 | `pot_glint` **[events.json]** | 14.820 | 445 |  | `("pots", 1, +0.08)` | make cooking [pots] out of | coin and pot flash the same glint: twin 'ting' | -13 | -19.0 | -33.0 | hall |
| 27 | `flipback` **[events.json]** | 15.400 | 462 | 15.760 | `("this", 2, +0.12)` | out of [this.] But the | he flips the coin back to the Sultan: ping, spin, catch | -11 | -17.0 | -31.0 | hall |
| 28 | `servant_pots` **[events.json]** | 15.423 | 463 | 15.933 | `("this", 2, -0.12 "e")` | out of [this.] But the (end) | servant with a tower of copper pots walks past the lens: clanking wipe L -> R | -9 | -15.0 | -29.0 | hall |
| 29 | `weeble` **[events.json]** | 16.617 | 499 |  | `("doesn't", 1, +0.22)` | the Sultan [doesn't] budge. Then | arms folded he rocks like a weeble and settles: soft wobbles on the extremes | -13 | -19.0 | -33.0 | hall |
| 30 | `hmph` | 17.215 | 516 |  | `("budge", 1, -0.01 "e")` | Sultan doesn't [budge.] Then something (end) | Sultan: 'hmph' (nasal hum + puff), in the gap after 'budge.' | -8 | -14.0 | -28.0 | hall |
| 31 | `coin_flick` **[events.json]** | 17.820 | 535 |  | `@FLICK1` | budge. Then [something] weird happens. | thumb flick 'ping' of the coin | -8 | -14.0 | -28.0 | hall |
| 32 | `whoosh_sky` **[events.json]** | 17.840 | 535 | 19.083 | `@FLICK1 +0.02` | budge. Then [something] weird happens. | the coin flies out between the pillars into the sky: rising whoosh + spinning ring | -10 | -16.0 | -30.0 | sky |
| 33 | `x1_sky` **[events.json]** | 18.650 | 560 | 19.900 | `@X1 -0.55` | between something weird [happens.] Every goldsmith (end) and weird happens. [Every] goldsmith in | TRANSITION 1 court -> village sky: airy riser into a wind gust (sky to sky) | -10 | -16.0 | -30.0 | sky |
| 34 | `amb_sky` (bed) | 19.050 | 572 | 20.420 | `@X1 -0.15` | between something weird [happens.] Every goldsmith (end) and weird happens. [Every] goldsmith in | high above the plain: wind, a distant black kite | -30 | -30.0 | -44.0 | sky |
| 35 | `coin_fall` **[events.json]** | 19.167 | 575 | 19.700 | `@X1 +0.13` | between something weird [happens.] Every goldsmith (end) and weird happens. [Every] goldsmith in | the coin swoops down from the sky into the lane: falling whirr | -16 | -22.0 | -36.0 | sky |
| 36 | `coin_palm` **[events.json]** | 19.700 | 591 |  | `("empire", 1, -0.04)` | in the [empire] gets very, | the coin smacks into the goldsmith's palm (skin pat + tink) | -10 | -16.0 | -30.0 | open |
| 37 | `amb_village` (bed) | 20.020 | 601 | 41.500 | `("in", 1, -0.10)` | Every goldsmith [in] the empire | village lane bed: neighbours, kids, sparrows and mynas, forge crackle | -31 | -31.0 | -45.0 | open |
| 38 | `bite_tink` **[events.json]** | 20.720 | 622 |  | `("gets", 1, +0.00)` | the empire [gets] very, very | he bites the coin: tooth-on-metal 'tink' | -11 | -17.0 | -31.0 | open |
| 39 | `hammers` | 21.000 | 630 | 28.600 | `@HAMMER0` | empire gets [very,] very busy. | goldsmith hammers in RHYTHM along the lane, ON the village grid beats (doorway after doorway joins) | -9 | -15.0 | -29.0 | open |
| 40 | `wink` **[events.json]** | 21.060 | 632 |  | `("very", 1, +0.06)` | empire gets [very,] very busy. | grin + wink: tiny sparkle | -15 | -21.0 | -35.0 | open |
| 41 | `bellows` | 21.300 | 639 | 28.300 | `@HAMMER0 +0.30` | empire gets [very,] very busy. | skin forge bellows puffs, on the off-beats of the village grid | -16 | -22.0 | -36.0 | open |
| 42 | `basket_pour` **[events.json]** | 23.080 | 692 | 24.230 | `("taxes", 1, -0.10)` | pay their [taxes] in copper. | a farmer pours a basket of copper onto the tax official's sheet | -10 | -16.0 | -30.0 | open |
| 43 | `whip_horse` **[events.json]** | 24.013 | 720 | 24.580 | `("copper", 3, +0.03 "e")` | taxes in [copper.] Merchants buy (end) | the lens whips east to the horse trader: fast whoosh | -13 | -19.0 | -33.0 | open |
| 44 | `sack_thud` **[events.json]** | 24.870 | 746 |  | `("horses", 1, -0.05)` | Merchants buy [horses] with copper. | the sack of copper changes hands (heavy thump + coin crunch) | -10 | -16.0 | -30.0 | open |
| 45 | `horse_snort` | 25.870 | 776 |  | `("copper", 4, +0.03 "e")` | horses with [copper.] Whole villages (end) | the horse side-eyes the sack: snort | -11 | -17.0 | -31.0 | open |
| 46 | `villagers` (bed) **[events.json]** | 25.947 | 778 | 28.600 | `("Whole", 1, -0.10)` | with copper. [Whole] villages pay | the crane over the roofs: villagers with baskets, murmur swell | -29 | -29.0 | -43.0 | open |
| 47 | `hot_coin` **[events.json]** | 27.260 | 818 | 28.600 | `("they", 1, -0.06)` | with copper [they] made last | the official juggles a steaming coin: sizzle, pats + tinks, vocal-free 'hot! hot!' chirps | -9 | -15.0 | -29.0 | open |
| 48 | `touchstone` **[events.json]** | 30.100 | 903 | 30.740 | `("Sultan's", 1, +0.00)` | tell the [Sultan's] coins from | money changer rubs a coin on the touchstone (4.5 rubs/s) | -12 | -18.0 | -32.0 | open |
| 49 | `changer_bite` **[events.json]** | 30.740 | 922 |  | `("from", 1, +0.00)` | Sultan's coins [from] the fakes. | bites the other coin: the same 'tink' as the goldsmith's | -11 | -17.0 | -31.0 | open |
| 50 | `shrug` **[events.json]** | 31.800 | 954 |  | `("fakes", 1, +0.36 "e")` | from the [fakes.] And one (end) | shrug: identical (cloth rustle up / down) | -16 | -22.0 | -36.0 | open |
| 51 | `scale_gold` **[events.json]** | 31.980 | 959 |  | `("gold", 1, +0.02)` | And one [gold] coin costs | one gold coin on the brass scale pan: bright ting + pan wobble | -8 | -14.0 | -28.0 | open |
| 52 | `scale_creak` **[events.json]** | 32.520 | 976 | 33.820 | `("costs", 1, -0.08)` | gold coin [costs] a hundred | the scale beam creaks under the rising copper | -14 | -20.0 | -34.0 | open |
| 53 | `scale_pour` **[events.json]** | 32.520 | 976 | 33.830 | `("costs", 1, -0.08)` | gold coin [costs] a hundred | copper pours onto the other pan (two pourers): accelerating | -8 | -14.0 | -28.0 | open |
| 54 | `scale_crash` **[events.json]** | 33.860 | 1016 |  | `@CRASH` | hundred copper [ones.] Wait, what? | the pan crashes down + copper avalanche buries him (on 'ones'; held down under the word) | -3 | -9.0 | -23.0 | open |
| 55 | `head_pop` **[events.json]** | 34.450 | 1034 |  | `("Wait", 1, -0.05)` | copper ones. [Wait,] what? You | his head pops out of the pile: cartoon pop (before 'Wait') | -8 | -14.0 | -28.0 | open |
| 56 | `coins_slide` **[events.json]** | 34.480 | 1034 | 35.450 | `("Wait", 1, -0.02)` | copper ones. [Wait,] what? You | coins slide off his turban: tinks placed in the gaps of 'Wait, what?' | -15 | -21.0 | -35.0 | open |
| 57 | `snap_zoom` **[events.json]** | 34.713 | 1041 |  | `("what", 1, -0.07)` | ones. Wait, [what?] You see, | the snap-zoom onto his face: a short zip (in the gap before 'what?') | -14 | -20.0 | -34.0 | open |
| 58 | `dig` **[events.json]** | 35.280 | 1058 |  | `("You", 1, +0.10)` | Wait, what? [You] see, a | he digs one silver coin out of the copper: coins shift + a silver tink | -12 | -18.0 | -32.0 | open |
| 59 | `halo` **[events.json]** | 35.660 | 1070 | 38.270 | `("silver", 4, -0.12)` | see, a [silver] coin is | soft angelic shimmer on the cradled silver coin | -16 | -22.0 | -36.0 | sky |
| 60 | `shimmer_near` **[events.json]** | 39.590 | 1188 |  | `("worth", 2, -0.05)` | was only [worth] something because | next to the decree the copper coin shimmers silver | -11 | -17.0 | -31.0 | open |
| 61 | `dull_fwip` **[events.json]** | 40.130 | 1204 |  | `("because", 2, -0.05)` | worth something [because] he said | moved away, it goes dull: descending 'fwip' + muted bunk | -10 | -16.0 | -30.0 | open |
| 62 | `eye_push` **[events.json]** | 40.347 | 1210 | 41.400 | `@EYE` | because he [said] so. Imagine | the lens pushes into the money changer's eye: rising zoom whoosh into dissolve 2 | -10 | -16.0 | -30.0 | sky |
| 63 | `x2_class` **[events.json]** | 41.150 | 1234 | 41.920 | `@X2 -0.15` | between he said [so.] Imagine your (end) and said so. [Imagine] your teacher | TRANSITION 2 eye -> the gold-star sticker spinning on the teacher's fingertips (sparkle + paper spin) | -14 | -20.0 | -34.0 | room |
| 64 | `amb_class` (bed) | 41.250 | 1238 | 47.000 | `@X2 -0.05` | between he said [so.] Imagine your (end) and said so. [Imagine] your teacher | classroom: room tone, two ceiling fans, distant playground, a crow outside | -32 | -32.0 | -46.0 | room |
| 65 | `sticker_pat` **[events.json]** | 41.920 | 1258 |  | `("teacher", 1, +0.12)` | Imagine your [teacher] announcing any | she SLAPS the sticker onto her notebook | -8 | -14.0 | -28.0 | room |
| 66 | `paper_star` **[events.json]** | 42.480 | 1274 |  | `("any", 1, +0.02)` | teacher announcing [any] paper star | she waves a paper star (paper rustle) | -17 | -23.0 | -37.0 | room |
| 67 | `fly_back` **[events.json]** | 43.213 | 1296 | 44.013 | `("counts", 1, -0.17)` | paper star [counts] as a | the lens flies back down the aisle: whoosh | -13 | -19.0 | -33.0 | room |
| 68 | `kids_giggle` **[events.json]** | 43.463 | 1304 | 44.375 | `("counts", 1, +0.08)` | paper star [counts] as a | the kids trade sly looks: soft giggles | -18 | -24.0 | -38.0 | room |
| 69 | `scissors_shing` **[events.json]** | 44.275 | 1328 |  | `("gold", 2, +0.26)` | as a [gold] star. By | the sly kid's scissors come out: 'shiiing' peaking with the blade glint | -7 | -13.0 | -27.0 | room |
| 70 | `snip_chorus` **[events.json]** | 44.567 | 1337 | 46.800 | `@CUT` | gold star. [By] lunch, the | after the hard cut: a chorus of snipping scissors + paper flutter (paper blizzard) | -7 | -13.0 | -27.0 | room |
| 71 | `school_bell` **[events.json]** | 44.740 | 1342 | 45.790 | `@LUNCH` | star. By [lunch,] the whole | the modern electric school BELL on 'lunch' (held back under the word, blooms after) | -5 | -11.0 | -25.0 | room |
| 72 | `stars_throw` **[events.json]** | 44.840 | 1345 | 45.340 | `@LUNCH +0.10` | star. By [lunch,] the whole | everyone throws their stars UP right after the bell: whoosh + paper burst | -10 | -16.0 | -30.0 | room |
| 73 | `fly_storm` **[events.json]** | 45.040 | 1351 | 46.373 | `("lunch", 1, +0.28)` | star. By [lunch,] the whole | the lens flies through the paper storm to the buried teacher | -12 | -18.0 | -32.0 | room |
| 74 | `sweat_drop` **[events.json]** | 45.090 | 1353 |  | `("lunch", 1, +0.33)` | star. By [lunch,] the whole | the buried teacher's sweat beads: tiny plips | -16 | -22.0 | -36.0 | room |
| 75 | `x3_fort` **[events.json]** | 46.500 | 1395 | 47.200 | `@X3 -0.20` | between class owns [scissors.] Three years (end) and owns scissors. [Three] years later, | TRANSITION 3 classroom -> fort: falling paper stars become falling copper coins | -11 | -17.0 | -31.0 | fort |
| 76 | `coin_rain` **[events.json]** | 46.567 | 1397 | 48.167 | `@X3 -0.13` | between class owns [scissors.] Three years (end) and owns scissors. [Three] years later, | copper rains onto the young Sultan's terrace (until the time dissolve) | -11 | -17.0 | -31.0 | fort |
| 77 | `amb_fort` (bed) | 46.600 | 1398 | 58.533 | `@X3 -0.10` | between class owns [scissors.] Three years (end) and owns scissors. [Three] years later, | fort terrace at golden hour: warm wind over the battlements, distant town | -32 | -32.0 | -46.0 | fort |
| 78 | `time_swirl` **[events.json]** | 47.417 | 1423 | 48.267 | `@XT -0.45` | Three years [later,] the Sultan | the TIME dissolve (young -> old Sultan): a magical time-lapse swirl | -10 | -16.0 | -30.0 | sky |
| 79 | `bonks` **[events.json]** | 47.480 | 1424 |  | `("later", 1, +0.22)` | Three years [later,] the Sultan | three coins BONK the young Sultan's turban (bonk + ting each) | -9 | -15.0 | -29.0 | fort |
| 80 | `sigh_drop` **[events.json]** | 48.240 | 1447 |  | `("gives", 1, +0.02)` | the Sultan [gives] up. Bring | the old Sultan sighs, shoulders drop (arm bands jingle, cloth): subtle | -17 | -23.0 | -37.0 | fort |
| 81 | `facepalm` **[events.json]** | 48.680 | 1460 |  | `("up", 1, +0.10)` | Sultan gives [up.] Bring me | facepalm: hand-on-face 'pap' | -12 | -18.0 | -32.0 | fort |
| 82 | `rise_swish` **[events.json]** | 48.933 | 1468 |  | `("up", 1, +0.01 "e")` | Sultan gives [up.] Bring me (end) | he leaps up, arms wide: cloth whoosh | -15 | -21.0 | -35.0 | fort |
| 83 | `lap_coins` **[events.json]** | 48.953 | 1469 |  | `("up", 1, +0.03 "e")` | Sultan gives [up.] Bring me (end) | the coins in his lap burst up as he springs off, and scatter on the stone | -11 | -17.0 | -31.0 | fort |
| 84 | `pigeon_bolt` **[events.json]** | 48.953 | 1469 |  | `("up", 1, +0.03 "e")` | Sultan gives [up.] Bring me (end) | the pigeon on his turban bolts as he leaps: wing flaps flying off | -13 | -19.0 | -33.0 | fort |
| 85 | `herald_drum` **[events.json]** | 49.130 | 1474 |  | `@HERALD0` | gives up. [Bring] me your | the herald's nagara march (2.3 strokes/s), then the big hit on 'silver' | -7 | -13.0 | -27.0 | fort |
| 86 | `leap_land` **[events.json]** | 49.220 | 1477 |  | `("up", 1, +0.27 "e")` | Sultan gives [up.] Bring me (end) | he lands at the parapet: thump + dust | -11 | -17.0 | -31.0 | fort |
| 87 | `whip_doors` **[events.json]** | 51.093 | 1533 | 51.360 | `("in", 3, -0.07)` | pay you [in] real gold | whip-tilt down to the treasury doors | -12 | -18.0 | -32.0 | fort |
| 88 | `treasury_doors` **[events.json]** | 51.333 | 1540 | 51.953 | `("real", 1, -0.07)` | you in [real] gold and | the treasury doors swing open: timber creak, hinge squeal, boom at the stops | -9 | -15.0 | -29.0 | fort |
| 89 | `herald_roll` **[events.json]** | 51.400 | 1542 | 52.120 | `("real", 1, +0.00)` | you in [real] gold and | the herald's roll on 'real gold and silver' | -12 | -18.0 | -32.0 | fort |
| 90 | `treasure_burst` **[events.json]** | 51.520 | 1546 |  | `("real", 1, +0.12)` | you in [real] gold and | gold and silver blaze out of the treasury: energy whoosh + a burst of coins | -10 | -16.0 | -30.0 | fort |
| 91 | `glint` **[events.json]** | 51.550 | 1546 |  | `("real", 1, +0.15)` | you in [real] gold and | gold and silver glints (six tings) | -10 | -16.0 | -30.0 | fort |
| 92 | `whip_back` **[events.json]** | 51.720 | 1552 | 52.050 | `("and", 6, -0.20)` | real gold [and] silver. And | whip back up to the treasurer | -12 | -18.0 | -32.0 | fort |
| 93 | `faint` **[events.json]** | 52.090 | 1563 | 52.510 | `@FAINT` | gold and [silver.] And the | the treasurer faints backwards: comic slide whistle down + body thud | -7 | -13.0 | -27.0 | fort |
| 94 | `aerial_whoosh` **[events.json]** | 52.120 | 1564 | 53.053 | `("And", 7, -0.07)` | and silver. [And] the whole | pull back off the balcony: airy whoosh | -11 | -17.0 | -31.0 | sky |
| 95 | `whip_west` **[events.json]** | 52.453 | 1574 | 52.820 | `("And", 7, +0.47)` | and silver. [And] the whole | whip round through the west onto the plain | -11 | -17.0 | -31.0 | sky |
| 96 | `dizzy` **[events.json]** | 52.590 | 1578 | 53.690 | `@FAINT +0.50` | gold and [silver.] And the | dizzy stars circling the fainted treasurer: soft twinkle | -20 | -26.0 | -40.0 | fort |
| 97 | `queue_crowd` (bed) | 52.840 | 1585 | 57.980 | `("whole", 3, +0.00)` | And the [whole] country shows | the queue: crowd murmur and many footsteps with sacks | -27 | -27.0 | -41.0 | fort |
| 98 | `bullock_cart` | 53.080 | 1592 | 54.880 | `("country", 1, +0.00)` | the whole [country] shows up | an overloaded bullock cart: wheel creak, axle groan, neck bells, hooves | -13 | -19.0 | -33.0 | fort |
| 99 | `fly_road` **[events.json]** | 53.260 | 1598 | 54.193 | `("And", 7, +1.00)` | and silver. [And] the whole | fly down the road toward the queue: long whoosh | -12 | -18.0 | -32.0 | sky |
| 100 | `hooves` **[events.json]** | 53.360 | 1601 | 54.493 | `("And", 7, +1.10)` | and silver. [And] the whole | the horse trader rides by: hooves on the dusty road | -17 | -23.0 | -37.0 | fort |
| 101 | `whip_north` **[events.json]** | 54.280 | 1628 | 57.460 | `("The", 9, -0.13)` | with sacks. [The] copper piles | whip back north and crane up over the bastions | -12 | -18.0 | -32.0 | sky |
| 102 | `copper_heaps` | 54.780 | 1643 | 58.233 | `@HEAPS` | with sacks. [The] copper piles | copper heaps grow like hills: a cascading metallic rush building to 'hills', shovels on top | -7 | -13.0 | -27.0 | fort |
| 103 | `evening_birds` (bed) | 56.280 | 1688 | 58.533 | `("heaps", 1, -0.40)` | fort in [heaps] as tall | evening birds over the fort: mynas, parakeets, a distant peacock | -28 | -28.0 | -42.0 | fort |
| 104 | `x4_dive` **[events.json]** | 57.327 | 1720 | 58.617 | `@DIVE` | heaps as [tall] as hills. | TRANSITION 4: the lens dives at the treasurer and tips into the coins (coin wash) -> the pocket | -7 | -13.0 | -27.0 | sky |
| 105 | `pocket_jingle` **[events.json]** | 58.080 | 1742 | 59.340 | `("Funny", 1, -0.62)` | as hills. [Funny] thing is, | coins jingle in the kid's hand out of his uniform pocket | -12 | -18.0 | -32.0 | room |
| 106 | `amb_canteen` (bed) | 58.383 | 1751 | 65.633 | `@X4 -0.05` | between tall as [hills.] Funny thing (end) and as hills. [Funny] thing is, | school canteen: kids' chatter, steel plates and tumblers, a frying kadai | -31 | -31.0 | -45.0 | room |
| 107 | `counter_slap` **[events.json]** | 59.780 | 1793 |  | `@SLAP` | Funny thing [is,] every coin (end) | the scissors kid slaps the 20-rupee coin on the counter (in the gap after 'is,') | -5 | -11.0 | -25.0 | room |
| 108 | `samosa_munch` **[events.json]** | 60.080 | 1802 |  | `("is", 5, +0.34 "e")` | Funny thing [is,] every coin (end) | the kid munches the samosa: crunches | -17 | -23.0 | -37.0 | room |
| 109 | `coin_take` **[events.json]** | 60.200 | 1806 |  | `("is", 5, +0.46 "e")` | Funny thing [is,] every coin (end) | the uncle's hand sweeps the coin off the counter without looking | -15 | -21.0 | -35.0 | room |
| 110 | `phone_six` **[events.json]** | 60.560 | 1817 | 61.310 | `("pocket", 1, -0.18)` | in your [pocket] works exactly | cricket on the uncle's phone: a SIX! tiny tinny crowd cheer | -18 | -24.0 | -38.0 | room |
| 111 | `coin_bounce` **[events.json]** | 63.140 | 1894 |  | `("twenty", 1, +0.45)` | his. A [twenty] rupee coin | he bounces the coin in his palm (two catches) | -12 | -18.0 | -32.0 | room |
| 112 | `deflate` **[events.json]** | 63.560 | 1907 | 64.310 | `@DEFLATE` | rupee coin [isn't] made of | the coin deflates to half its size on 'isn't': squeaky rubber squeal + hiss | -8 | -14.0 | -28.0 | room |
| 113 | `coin_flip` **[events.json]** | 64.960 | 1949 | 65.733 | `("of", 5, +0.04)` | twenty rupees [of] metal. He | he flicks it toward the lens: ping + spinning whoosh into the dissolve | -9 | -15.0 | -29.0 | room |
| 114 | `x5_fort` **[events.json]** | 65.183 | 1955 | 65.720 | `@X5 -0.25` | between rupees of [metal.] He had (end) and of metal. [He] had the | TRANSITION 5: the spinning coin swoops under the eave into the Sultan's palm (warm sunset swell) | -10 | -16.0 | -30.0 | fort |
| 115 | `amb_sunset` (bed) | 65.333 | 1960 | 70.867 | `@X5 -0.10` | between rupees of [metal.] He had (end) and of metal. [He] had the | fort wall at sunset: soft wind, a few far birds (dipped under 'copy') | -33 | -33.0 | -47.0 | fort |
| 116 | `palm_land` **[events.json]** | 65.720 | 1972 |  | `@HERO0` | He had [the] right idea | the coin lands in the Sultan's palm (pat + tink) | -10 | -16.0 | -30.0 | fort |
| 117 | `ting_copy` **[events.json]** | 68.360 | 2051 | 69.380 | `("He", 6, +0.10)` | years ago. [He] just forgot | identical-coin 'ting', ting, ting as the copiers pop up (exactly the same sound 3 x) | -9 | -15.0 | -29.0 | fort |
| 118 | `boing` **[events.json]** | 69.650 | 2090 |  | `("hard", 1, +0.03)` | make it [hard] to copy. | the goldsmith pops up behind the battlement: cartoon 'boing' + a fan of copies | -7 | -13.0 | -27.0 | fort |
| 119 | `final_wink` **[events.json]** | 70.360 | 2111 |  | `@STING` | hard to [copy.] (end) | the goldsmith's wink sparkle, with the music's final sting (after 'copy') | -10 | -16.0 | -30.0 | fort |

Not an SFX event (in the voice): the treasurer's scoff (~12.68-12.85 s, the music rests), the chuckle (~58.35-58.55 s) and the Sultan's sigh (~68.2-68.7 s, the heroic chord deflates under it).

## Timeline warnings
- grid pocket: 10 beats would be 158.7 bpm, using 9
- grid pocket: 10 beats would be 158.7 bpm, using 9
- grid pocket: 10 beats would be 158.7 bpm, using 9
- grid pocket: 10 beats would be 158.7 bpm, using 9
- grid pocket: 10 beats would be 158.7 bpm, using 9
- grid pocket: 10 beats would be 158.7 bpm, using 9
