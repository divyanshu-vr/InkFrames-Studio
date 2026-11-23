# Tughlaq short: specialist roles (read with BRIEF.md and VISUAL_PLAN.md)

The user has no deadline and asked us to "go all out with the transitions, camera movement, head and mouth movements".
- **The bar:** the premium reference channel. The skill's "Premium motion rules" are acceptance criteria, not suggestions.
- **Our weak spot:** Diwali measured 22 hard cuts, 2.2 px/frame of character motion and 27 % of the frame moving. The references measured 1-2 cuts, 6-8 px/f and 52 %.
- **Ownership:** every role owns specific files (table in BRIEF.md). Never edit files you don't own; write requests in your final report instead.

---------------------------------------------------------------------------------------------------------------------
## MOTION: character animation (the biggest lever)
Owns: toon.ts, toonbase.ts, cast.ts, cardshade.ts, scenes/anim.ts, idle/act code (see BRIEF.md).

1. **Blends.**
   - Every expression or pose change interpolates over 4-8 frames with ease-out and a small overshoot (arms: interpolate the polylines; brows: numeric; eyes: lids as in-betweens; mouth: intermediate shapes).
   - Instant swaps only when a key is flagged `snap` (comic pops).
2. **Head motion** (the user asked for this explicitly):
   - **Nod (pitch):** features shift down and up with slight squash, on a decaying spring.
   - **Tilt (roll):** rotation about the neck pivot.
   - **Turn (yaw -1..1):** a 2.5D head turn. Eyes, nose and mouth slide toward the turn side inside the head silhouette; the far eye narrows; turban and cap details shift. It must read in the bean-head style.
   - **Look-at:** pupils aim at a target (a character, a coin, the camera) with small saccades.
   - Speech beats: small nods on stressed words.
3. **Mouth and lip sync** (the user asked for this explicitly):
   - At least 6 visemes: closed (M/B/P), small open, wide open (A), round (O/U), wide-smile (E/I), and F/V (lip over teeth).
   - Write `scripts/voice_visemes.py`: voice WAV in, `public/tughlaq/visemes.json` out, with per-frame `open`, `round` and `wide` values (0..1) from the RMS envelope plus spectral features. Use word timings to keep the mouth closed between words.
   - Develop on `public/diwali/voice.wav`; it will be re-run on the Tughlaq voice.
   - Characters with `talk: true` lip-sync. `talk: "mime"` makes them mouth along with the narration rhythm.
   - The mouth combines with the expression: smiling-talk uses wider shapes, a scowl uses flatter ones.
4. **Idle (nothing is ever frozen):**
   - breathing (torso about 1.5 %)
   - weight shift (card roll pivoting at the feet)
   - micro head sway and blinks
   - a small fidget every 2-4 s
   - a cheap version for background extras
5. **Word-anchored acting keys.** `track(t, keys)` takes keys anchored with `at()`/`atw()` from timing.ts and blends expression, pose, head, look, hold and talk. Beat helpers:
   - `nod`, `browLift`, `hop`, `headShake`, `doubletake`, `shrug`, `point(target)`, `squash`
6. **New expressions:** side-eye, deadpan (half lids, flat mouth), scoff (one brow up, mouth corner), frozen-smile (forced, twitching), spiral-eyes (faint), cradle-awe, evil-genius grin, sly wink, puffed-cheeks (drummer), hot-ouch.
7. **New poses/cycles** (you own toon.ts):
   - Seated and carrying: sit-on-heels (the Sultan on his dais), squat-on-heels (smith), carry-on-head, sack-on-shoulder, cradle (holding a baby).
   - Repeating cycles: hammer-strike cycle, scissors-cutting cycle, drum-beat cycle, shovel cycle, juggle-hot-coin.
   - Arm poses: arms-folded, arms-wide announce, hold-up-coin beside the face, bite-coin.
   - Comic actions: faint-fall backwards, pop-up from behind a wall, slap-coin-on-counter.
8. **Props in hand:**
   - front-view arm IK to a world point (`reach`)
   - world→card inverse (`cardInv`)
   - `release()`, so a held prop (a coin) becomes a world object handed to COINS for flight
   - catching: the reverse
9. **Squash and stretch** on hops, falls, the faint and pop-ups.
10. **Acceptance:**
    - Render a 10-12 s sandbox test at scale 0.5 (`out/tughlaq/motion/test.mp4`): two characters (stand-ins for the Sultan and treasurer) in medium close-up. One lip-syncs a voice line with head turns, nods, brow lifts and blended expression changes; the other reacts (side-eye, scoff, eye-roll); then a coin flick out of a hand.
    - `./.venv/Scripts/python.exe scripts/study_motion.py out/tughlaq/motion/test.mp4 out/tughlaq/motion/study` must show `anim_p90_px` median ≥ 5 and `animated_area_pct_median` ≥ 40.
    - Look at the contact sheets yourself.
    - Report the API in ≤20 lines.

---------------------------------------------------------------------------------------------------------------------
## CAST: characters, costumes, props, horse
Owns: dress.ts, people.ts, tcast.ts, props.ts, animals.ts, sheet.ts.

- **Characters:** build every character in VISUAL_PLAN §3 with the specs in research/COURT_FORT_COSTUME.md and research/VILLAGE_MARKET_MODERN.md.
  - **Sultan:**
    - crimson #8E1F24 coat, left flap over right, tied under the right arm; tight sleeves, gold upper-arm bands, gold plaque belt
    - a NEW headgear: white turban wrapped round a four-cornered gold cap
    - short dark beard, red boots
    - also a "3 years later" variant with a longer beard
  - **Treasurer:** cream gown, indigo overcoat, big white turban, long grey beard, pen-case in his sash, ledger.
  - **Court and mint:**
    - herald: gilded skullcap, sash, gold baton, kettledrum on a strap
    - fly-whisk bearer
    - guards: knee coat over mail, round shield
    - courtiers/amirs: coats in green, blue or ochre
    - mint worker
    - servant with a tower of copper pots
  - **Blacksmith-forger** (recurring comic foil, needs a strong readable face): bare chest, hitched dhoti, small turban.
  - **Village:**
    - farmer
    - tax official (white side-tied robe) and scribe
    - horse trader: Turkic high felt cap, blue wrap robe, boots, whip
    - merchant
    - money changer: white clothes, shawl, turban, tilak
    - village women (ghagra, choli, tie-dye odhni) and kids with topknots
  - **Modern:**
    - teacher: mustard saree with a maroon border
    - schoolkids: white shirt, navy, striped tie, including the hero "scissors kid"
    - canteen uncle: sweater, apron
- **HORSE** (`animals.ts`): a stocky steppe horse in the card style, with a red felt saddle cloth. It needs a side view with a walk cycle, a front 3/4 view, and an expressive eye: the horse side-eyes the sack of copper.
- **Props** via `registerHold` in props.ts:
  - court: seal stamp, decree scroll (rolled and unrolled), kettledrum and sticks, ledger
  - money: small coin balance, tripod beam balance, touchstone, sacks (cotton/hemp #B9A27C, small and large)
  - smithing: copper cooking pot and pot stack, hammer, dies, tongs
  - school and canteen: scissors, paper star, gold star sticker, the ₹20 coin (12-sided, brass ring with silver centre), samosa, school bag
  - other: shovel, whip, fly-whisk, round shield, sword
- **Side-view beard bug:** fix it (audit §2).
- **Period accuracy:**
  - NO spectacles, jute, chillies, maize, angarkha, onion domes or Mughal jama.
  - Coin faces carry abstract swirls only (no real Arabic text, no faces).
- **Acceptance:** TughlaqCast sheets of every character (front, plus side where used) and every prop, viewed with Read. Characters must be readable at medium-shot size, with distinct silhouettes.

---------------------------------------------------------------------------------------------------------------------
## COINS: coin system and FX
Owns: coins.ts, fx2.ts, fxin.ts.

- **Instanced coin system** (pattern: lamps.ts Diyas; shader-driven, deterministic, 50k+ instances).
- **Coin types:**
  - copper token #B06A3B: chunky, off-centre strike
  - silver tanka #BFBDB6: crisp rim
  - gold tanka #E0B04A
  - ₹20: 12-sided, brass ring and silver centre
  - **Hero coin:** a single high-detail coin with a calligraphy-like SWIRL texture (not real script) on both faces and the rim, and a **shimmer sweep** (copper turning silver, then fading back).
  - Coins are scaled up for readability in hero shots.
- **Behaviours** (scene-callable, word-anchored):
  - `flight(from, to, t0, t1, spin)`: flick, toss, catch
  - `rain(area, rate, t0, t1)`
  - `pour(from, to, t0, t1, count)`: basket onto sheet, sack onto scale pan
  - `avalanche(...)`: burying the money changer to the neck
  - `heap(mound, growth(t))`: hills of copper with pop-in by height, a time-lapse growing to "as tall as hills", and the sunset glow
  - `jingle(handful)`
  - `deflate(coin, t)`: the ₹20 shrinking with a squash bounce
- **FX:**
  - smithing: hammer sparks, steam wisps on fresh coins, forge charcoal glow (HDR), cartoon forge smoke columns (village rooftops)
  - coins: sparkle "ting" star, coin-rain glints
  - characters: moth (flapping, flight path), sweat drops, spiral-eye overlay (or MOTION)
  - air and light: paper-star snowstorm (classroom), dust puffs (sacks, avalanche), dust motes and light shafts in the hall
- **Acceptance:** a sandbox demo still sheet plus a short mp4 (scale 0.5) showing every behaviour and effect at a readable size.

---------------------------------------------------------------------------------------------------------------------
## CAMERA: camera language and transitions (the user asked for this explicitly)
Owns: camkit.ts, motionblur.ts, transit.ts (new).

- **Moves:**
  - ease-out bursts (peak speed at the start, decaying over about 8-10 f, per STYLE_BIBLE)
  - orbit/arc around a pivot (spherical, not linear)
  - follow-with-lag (spring) of a moving target such as a flying coin
  - crane/rise with tilt
  - snap-zoom punch-in (4-6 f with overshoot)
  - dutch roll helpers
  - rack focus (DOF focus pull from coin to face)
  - shared `rollAt`/`snapIn`
  - a punch guard for pushK
- **Whip pans/tilts** with directional MOTION BLUR (motionblur.ts post pass). It is driven by the camera's angular and linear velocity per frame, active only during fast moves, and scales with output resolution.
- **Moving match-dissolves** (`transit.ts`), 6-8 f, with both canvases' cameras in motion:
  - The matched object (coin, star) stays LOCKED to the same screen position and size across the dissolve: solve the incoming camera from the object's projection.
  - Variants: sky-to-sky (light whiteout), fill-the-frame (the object fills the lens), and falling-objects match (paper stars to coins).
  - The incoming shot is already moving before its start frame (no pushK hold at f0).
- **Foreground-wipe helper:** a near-lens prop or character crossing hides a reframe. Make FOREGROUND groups actually work.
- **Cut counter** that warns above 4 hard cuts.
- **Acceptance:** a 12-15 s sandbox demo on the stub sets (scale 0.5 mp4):
  - coin follow, then a whip, then a moving match-dissolve into another set
  - an orbit
  - a snap-zoom with roll
  - a crane reveal
  - a foreground wipe
  - Run study_motion.py on it: the dissolve must not be detected as a cut.

---------------------------------------------------------------------------------------------------------------------
## SETS-A: HALL and FORT
Owns: hall.ts, fort.ts and their kit files. Light-tuning requests go to SETS-B.

- **HALL** (research/COURT_FORT_COSTUME.md §1):
  - **Architecture:** octagonal red-lacquer pillars #8E2B22 (Ø0.35 m, 5-7 m tall, 3-4 m grid) with gold bands #C9A43A and bracket capitals; a beamed ceiling with painted star panels; a lime-plaster floor with cotton rugs.
  - **Light:** open sides between the pillars let warm afternoon sun rake in, with light shafts.
  - **The Sultan's seat:** a white-draped raised dais with a mattress, a GIANT back bolster and side bolsters. A red silk parasol with a gold fringe on a gold pole above it.
  - **Props:** brass oil-lamp stands.
  - **Hero props:**
    - the mint corner: an anvil die block in a log, a punch and a hammer. It must read in an extreme close-up for the hook.
    - a treasure chest whose lid opens to reveal it nearly empty
    - stacks of copper cooking pots
  - **The coin's exit path** between the pillars into the bright sky.
  - **VIEWS/MARKS:** everything SEQ 1 needs (hook macro, Sultan MCU, crane reveal, chest two-shot, dais orbit, treasurer MCU, fly-out path; marks for Sultan, treasurer, herald, whisk-bearer, mint worker, servant path, guard and courtier rows).
- **FORT** (research §2):
  - **Walls:** battered quartzite walls at 75-80° (#8A7862 / #5C4635 / #B3A592) with close-set round bastions, tiers of arrow slits and ROUNDED-TOP merlons.
  - **Sultan's spot:** a pointed-arch gate and a parapet terrace for the Sultan, plus treasury doors that open to a gold and silver glint.
  - **Outside:**
    - thorn scrub (no Prosopis)
    - a queue path from the horizon to the gate (a polyline for walkers)
    - the dammed lake with Ghiyasuddin's tomb on its island: red sandstone battered walls, white marble bands, a white dome on an octagonal drum, and the 27-arch causeway
    - Adilabad on the next hill
  - **Heap mounds OUTSIDE against the walls,** as proxies with a growth parameter for COINS heaps.
  - **Lighting:** golden hour turning to sunset.
  - **VIEWS/MARKS:** everything SEQ 4 and SEQ 6 need, including the blacksmith's pop-up spot behind the parapet.
- **Acceptance:** preview stills of every VIEW at 0.5, compared side by side with refs/ and the skill's reference frames. Readability traps checked.

---------------------------------------------------------------------------------------------------------------------
## SETS-B: VILLAGE and SCHOOL, plus light/grade presets for all sets
Owns: village.ts, school.ts and their kits, lights.ts and grade.ts.

- **VILLAGE** (research/VILLAGE_MARKET_MODERN.md):
  - **The lane:** flat-roofed mud houses #B8976A (2.5-3 m) with parapets, ladders, lime trim and a red-ochre base band.
  - **Workshops:** at least 5 opening onto the lane, each with a squatting-smith mark, a small anvil in a log, skin bellows, a charcoal pit glow, a crucible and copper pots.
  - **Story spots:**
    - the tax point: platform, baskets, tripod balance, scribe
    - the horse trader's hitching post
    - the money changer's takht: white sheet, bolster, balance, touchstone, pouches, and the Sultan's decree nailed to its post
  - **Village life:** a charas well, zebu cattle, a bullock cart, neem and pipal trees.
  - **Rooftop wide:** many forge-smoke columns.
  - **Fields:** wheat, barley, sugarcane. No maize or chillies.
  - **The coin's descent:**
    - a sky path from above the plain into the lane
    - the distant Delhi walls and the **4-storey** Qutb Minar on the horizon
  - **Camera:** a lane tracking rail for the sideways tracking shot.
- **SCHOOL** (modern):
  - **Classroom:** green board, wooden benches (3 rows of kid marks), spinning ceiling fans, barred windows with daylight, charts, and the teacher's desk with notebooks.
  - **Canteen counter:** glass jars, a tray of samosas, kulhad cups and a small till.
  - Use the interior light preset.
- **Light presets for all sets:**
  - hall: afternoon raking light
  - village: midday
  - school: cool interior daylight
  - fort: golden hour and sunset
- **VIEWS/MARKS** for SEQ 2, 3 and 5.
- **Acceptance:** same as SETS-A.

---------------------------------------------------------------------------------------------------------------------
## SOUND (later, after the voice is locked)
Synthesised score and SFX as in Diwali: shorts/tughlaq/audio/ with mix.py. See VISUAL_PLAN §6.
