# "Birbal's Khichdi": specialist roles (read with BRIEF.md and VISUAL_PLAN.md)

The bar is the premium reference channel, with the user's two verdicts:
- **Camera: calm, and enforced.** Three moves only (hold, push, reveal). The limits are build failures (BRIEF §6).
- **Faces: perfect.** The face and acting system is frozen. New characters plug into it.

Rules for every role:
- Edit only the files you own (BRIEF §4). Work in your sandbox (BRIEF §8). Write requests for other files in your final report.
- Keep every VIEW / MARK / POINT name and every cast id. The scenes read them by name.
- Before you report, all three must pass in your sandbox: the typecheck filter, `node scripts/birbal_camstudy.mjs --dir ...`, `node scripts/birbal-meta.mjs rhyme --dir ...`.
- Look at every still with the Read tool.

**Order of work**
1. Round 1, in parallel: SETS-COURTYARD, SETS-LAKE, SETS-COURT, CAST, FX, CAMERA-TRANSITIONS.
2. **Gate: blocking stills of the five masters go to the user for approval** (TALL in the morning and at blue hour, TALK, BANK, NIGHT, the tile view, COURT, and the today re-dress). No acting or camera polish before the user says yes.
3. Round 2: SCENE-LAKE, SCENE-COURT, SCENE-COURTYARD stage the film; CAMERA-TRANSITIONS finishes the dissolves and the lens.
4. SOUND, after the picture's time constants lock.

---------------------------------------------------------------------------------------------------------------------
## SETS-COURTYARD: Birbal's courtyard (masters TALL and TALK), three looks, and its lights
Owns: `sets/courtyard.ts` (+ new `sets/courtyard_*.ts`, including `sets/courtyard_looks.ts` for `cy_morning`, `cy_blue`, `cy_today`).

- **The place** (VISUAL_REFS §2a): the paved inner court of a nobleman's house. Akbar-period red sandstone: pillars with stacked brackets, flat roofs, deep eaves, a small domed kiosk. It copies no real building.
- **TALL is composed to numbers** (BRIEF §5): ground line 64 %, fire 60 %, pot centre 12 % and 30 % of the frame wide, lamp dot at (82 %, 35 %). The lens is level and side-on. Keep the back wall LOW on the right, so the palace ridge and its lamp window show over it.
- **The rig** (VISUAL_REFS §3.1-3.3): three rope-lashed bamboos, the knot with its crown of tips, a knotted rope sling, the sooty round pot (0.85 m, black belly, terracotta neck, a chalk ring at the lip). Three hearth stones and twigs: never a square pit. Nothing stands under the pot but the fire. The legs must not cross a face in `tall`, `talk`, `laugh_cu` or `pay`.
- **Dressing** (fill every edge): the charpai with a quilt (the poor man's seat, clear of the lamp line in `tall`), the woodpile (the cat's seat, at face height), a bamboo ladder, water jars, baskets of rice and dal, a brass lota, the unused proper hearth in the corner, lamp niches, a neem branch, a peacock on the roofline, parakeets. A tulsi pedestal in the background only.
- **Closing the horizon:** the palace on the ridge (Panch Mahal, flat-roofed ranges) in winter haze, with the lamp window.
- **Three looks:**
  - `cy_morning` (shot 1): a low cool sun, long soft shadows, thin mist beyond the wall, pale blue sky. The twig fire is the only orange. The lamp is not lit.
  - `cy_blue` (11-19a): violet sky and first stars, firelight from below on faces and bamboo, the pot a black disc, the lamp dot lit (12 px core, 45 px halo at 1080 wide).
  - `cy_today` (19b): the SAME frame today. Raw brick, bare concrete columns, rope-lashed bamboo scaffolding with a green net, a chai stove where the fire was, cement bags where the woodpile was, the builders' black pot with a simple white face painted on it, the board WORK IN PROGRESS (real modern words are fine here). No brands, logos or signage. The pot does not move.
- **Do not show:** the Taj, white marble domes, rows of cusped arches, marigolds, any writing in the period looks.
- **Acceptance:**
  - preview stills at 0.5 of `tall` under all three lights, `tall_close`, `tall_arrive`, `talk`, `laugh_cu`, `pay`, with `"marks": true`;
  - a still of the time dissolve `cy_blue` to `cy_today` at its middle (film frame 2095): the pot, the fire spot and the two figures line up;
  - `birbal-meta.mjs rhyme` passes; saturation 0.43-0.48 at blue hour; side by side with the refs.

---------------------------------------------------------------------------------------------------------------------
## SETS-LAKE: the lake below the palace ridge (masters BANK and NIGHT, and the tile view), four lights
Owns: `sets/lake.ts` (+ new `sets/lake_*.ts`, including `sets/lake_looks.ts` for `lake_dusk`, `lake_night`, `lake_first`, `lake_sunrise`).

- **The place** (VISUAL_REFS §2c): pale sand and dried mud, a few stone steps into the water, reed clumps. Across the water, the lake side of Fatehpur Sikri: a long scarp, the pavilion with the lamp window, the elephant gate with its two stone elephants, the tusk-studded tower at the water's edge. No ice, snow or frost.
- **ONE palace ridge, across the water** (main's decision). Behind the near bank there is NO palace: trees, tents, a couple of royal elephants or standards (plain pennants, no emblem, no writing) and the winter sky close that horizon.
- **NIGHT rhymes with TALL** (BRIEF §5): the bonfire at (50 %, 60 %), the full moon at (50 %, 12 %) and 30 % of the frame wide, the lamp dot at (82 %, 35 %). Place the moon and the lamp window with `atScreen(VIEWS.night, RHYME.pot / RHYME.lamp, depth)`, as the stand-in does.
- **The tile view** (shot 17b; main's decision): `night_tiles_close` and `night_tiles`, higher and steeper, down the tile path. The bonfire stays at (50 %, 60 %) in both: it must not jump through the crossfade from `night`, and MATCH 2 is a fire match into TALL. Above it a big strip of sand for the three patches (`POINTS.tile1 / tile4 / tile100`, tile size `TILE`, path `TILE_DIR`), then the water's edge, the man's head, the far lamp and its gold thread near the top. No moon. Targets: the nearest tile about 25 % of the frame wide when the view opens, every carpet tile about 80 x 24 px at 1080 wide when the reveal ends, the three patches clearly apart. `birbal-meta.mjs rhyme` prints and checks them (today 22.6 % and 81 x 23.5 px: improve them if you can, e.g. a bank that rises toward the water).
- **Mirror water:** `water.ts MirrorWater` with `chop` about 0.3. A man stands neck-deep in it: ground mist and ripples hide his waterline (`sets/mist.ts Mist` is a start). Check that the mirrored head does not read as a second head.
- **The painted gold thread:** from under the lamp to `POINTS.threadEnd`, painted on the water (a true reflection would point at the lens).
- **The moon:** a soft disc with a halo; at first light it sits 3 % lower.
- **The bonfire sand:** a cone of logs, a warm pool of light about 3 m across that visibly STOPS well before the water, a spare woodpile, spears stuck upright, shields.
- **BANK** (dusk and sunrise): the royal canopy on four poles, a carpet and bolster, the small heavy casket on a waist-high draped stand, torches. Behind it trees, tents and standards under the sky (no palace: in this view the ridge is behind the lens). At sunrise: peach fog, the dead bonfire grey.
- **Four lights:** `lake_dusk` (last sun on the ridge only, the bank in blue shade), `lake_night` (full moon, indigo and silver, stars), `lake_first` (a rose line on the horizon), `lake_sunrise` (a low peach sun through fog, lilac shadows).
- **Acceptance:**
  - preview stills at 0.5 of `bank` (dusk, sunrise), `bank_push`, `night` (night, first light), `night_lamp`, `night_tiles_close`, `night_tiles`, with `"marks": true`;
  - a still of a man at `poorWater` in `night` and in `bank`: head and shoulders only, no visible waterline cut;
  - `birbal-meta.mjs rhyme` passes; the lamp dot is a 12 px core with a 45 px halo; the moon and the pot overlap in a still of film frame 1577; the two fires overlap in a still of frame 1911.

---------------------------------------------------------------------------------------------------------------------
## SETS-COURT: the emperor's hall (master COURT), three light states
Owns: `sets/court.ts` (+ new `sets/court_*.ts`, including `sets/court_looks.ts` for `court_morning`, `court_noon`, `court_sunset`).

- **The place** (VISUAL_REFS §2b): an audience hall in red sandstone, re-skinned from the Tughlaq hall (`sets/hall.ts` + `hallkit.ts`; copy what you change into `court_*.ts`; `fortkit sandstoneTex`, `pal_kit RED_SANDSTONE` and `ashlar` are ready). Carved bands, jali screens of hexagons and six-point stars, pillars and stacked brackets. Remove the Tughlaq mint corner, the lacquer and the chest.
- **The COURT master:** Birbal's floor cushion LARGE in the foreground at the left (about 40 % of the frame wide, its top near 57 % of the height), empty and still dented. The emperor behind it at the right, cross-legged on a low throne-couch (a platform about 1.6 m square and 35 cm high, a scarlet rug, a big bolster, a cloth canopy on four thin poles). Never a chair. Courtiers STAND in a row between them. Two low trays of glowing coals. A carpet in indigo and crimson.
- **Three light-shaft states,** one shaft that crosses the cushion in all three (it is the clock):
  - morning: cool white, low, from screen left; braziers bright; breath shows;
  - noon: nearly white, steep and short; braziers dimmer;
  - sunset: orange and long from screen right, climbing the far wall; tall candles carried in and lit.
  Use `setsa_kit Shafts` with dust motes, not the stand-in's flat slab.
- **Do not show:** writing on anything, a hookah, a chair, a crown.
- **Acceptance:**
  - preview stills at 0.5 of `court` under the three lights and of `court_push`, with `"marks": true`;
  - stills of film frames 980 and 1028 (the middles of the two time dissolves): only the light, the candles and the guard change;
  - the cushion reads as empty and important at 180 px wide.

---------------------------------------------------------------------------------------------------------------------
## CAST: characters, costumes, props, the cat
Owns: `dress.ts`, `people.ts`, `rcast.ts`, `props.ts`, `animals.ts`, `sheet.ts`, `BirbalCast.tsx`.

All from VISUAL_REFS §4 and VISUAL_PLAN §4. Keep the ids in `rcast.ts`. New costume parts go through `dress.ts` (`Outfit.tx`, hat names), never through the face drawing. Every face stays in the cream range (`people.ts SKIN_IN`): nobody is drawn darker than the court.

- **Birbal:** lean, about 52, a head shorter than Akbar. A small flat madder-red turban worn low, a plain cream jama, a thick camel shawl with a narrow border, a neat moustache with some grey, ONE small red tilak dot (`tilak: "dot"`; never a U or three lines). He needs a **profile squat on his heels** (the plan stages him in profile; today he is front-on because the profile card has none). Prop: the palm-leaf fan.
- **Emperor Akbar:** broad shoulders, a thick drooping moustache and NO beard, the small orange-red turban with a jewelled pin and one upright plume, a knee-length saffron coat with gold sprigs, a green sash, pearls, ankle boots. **The plume is his mood:** it bends into a question mark, stands up, shakes when he laughs (35 % of head height at least). Seated cross-legged on the throne-couch; walking in profile.
- **The poor man:** thin, a plain undyed dhoti, a thin shawl, a simple pale head wrap. No sacred thread, no bundle, no cap. In the water only head and shoulders; later under a quilt on the charpai with a clay cup.
- **The messenger:** a knee-length quilted coat in burnt orange, a blue sash, a tight small turban, a plain staff. The court salute (right palm to the forehead, head bent). A new pose: kneeling on ONE knee, upright (today he sits on his heels).
- **Six courtiers (they stand):** jama, sash and shawl, small turbans in different windings, jewel colours, mixed dress: nobody is marked by religion. One tall and thin, one round, one tiny in the front three.
- **Three lake guards:** padded coats, quilts, shawls over turban and ears, spears. **Two casket bearers** with a carrying pole. **Townsfolk** in winter cloth, men and women, no trade or caste markers.
- **Today:** the contractor (Birbal's moustache, squat and fan; a checked shirt, grey trousers, a yellow helmet) and the house owner (a saffron sari with a green border, a phone, hands on hips).
- **The cat:** a lean street tabby, sitting, head tilted up. `registerAnimal("cat", ...)`: tail flick, ear twitch, ears flat, one offended look. 15 % of the frame width when it acts. A second one for today.
- **Props** (`reg(name, draw)` in `props.ts`): the palm-leaf fan; the casket (dark wood, brass straps, a ring handle) shut and open, with coins (ornament only: a beaded border, a four-petal knot, a lozenge with dots); the rope-slung pot (for a close view); the quilt; the clay cup; the chai glass; the helmet; the messenger's staff; the phone.
- **No writing** on coins, casket or cloth. Check ornaments for accidental symbols.
- **Acceptance:** `BirbalCast` sheets (`C `, `V `, `B `, `M `, `X `, `H `, `A `) viewed with Read: every character front-on and in profile, the busts of the expressions the plan needs, every prop. Distinct silhouettes at medium-shot size. The `B ` and `M ` busts of existing expressions stay pixel-identical to today's (face regression). One 3-character film still (frame 1318).

---------------------------------------------------------------------------------------------------------------------
## FX: fire, breath and the pictures that explain
Owns: `fx2.ts`, `fxin.ts` (+ new `fx_*.ts`).

- **The twig fire:** a tiny flame (cartoon 0.3 m), embers, a single grey-white **smoke thread that rises straight and gives up halfway** up the rig. Never steam, bubbles or a rattling lid at the pot.
- **The bonfire:** flames to a man's waist, sparks that die within a metre, a warm pool on the sand that stops.
- **Breath puffs** for everyone in the cold (`fx2 puffs`), on a slow rhythm, never over a face.
- **The travelling spark** (shot 16): a dim orange spark, at least 24 px at 1080 wide, leaves the lamp, drifts down the gold thread and dies in the man's cupped palm.
- **The moon glow** (16): a soft silver glow that settles over his head and shoulders, plainly bigger than the spark was.
- **The tiles** (17), no numbers or labels: one bright orange tile at one pace, four dimmer at two paces, a carpet of a hundred that barely glow at ten paces (brightness about 1, 0.45, 0.15), and the **light cone** fanning out from the bonfire. They light on "bonfire", "quarter", "hundredth" (`BEATS["17.bonfire"]`, `["17.quarter"]`, `["17.hundredth"]`), at `lake POINTS.tile1 / tile4 / tile100`, in the tile view (shot 17b): sizes `lake.ts TILE`, path `TILE_DIR`. The stand-in's flat patches show the layout. In 17a, still on `night`, the warm light only begins to fan out.
- **Coin glow:** gold light spilling on the faces round the casket when the lid lifts (`BEATS["3.thousand"]`, `["18.pays"]`); `coins.ts` and `fx2 glint` are ready.
- **The picture bubble** (shot 8): a pot over a fire, no writing.
- **The lamp dot's flicker** and the thread's shimmer, with the set owners.
- **Acceptance:** a sandbox demo sheet and a short clip (scale 0.5) showing every effect at its minimum size (VISUAL_PLAN §5); the tiles readable at 180 px wide; nothing shrine-like.

---------------------------------------------------------------------------------------------------------------------
## CAMERA-TRANSITIONS: the calm camera, every dissolve, the lens
Owns: `camkit.ts`, `transit.ts`, `scenes/shotkit.ts`, `motionblur.ts`.

- **Keep the limits green.** `CALM_LIMITS` are the user's numbers: change them only if main says so. `node scripts/birbal_camstudy.mjs` must pass on main after every merge.
- **Time dissolves** (4b-4c, 8-9a, 9a-9b, 19a-19b): the camera is one camera on both sides; only light, props and poses change. Tune the lengths (12-20 f) and curves with the set owners; make the today dissolve the film's best.
- **The two matches:** plain 12 f dissolves on held cameras. MATCH 1 (15-16) is the full rhyme: tune the curve and, if it helps, the order in which fire, pot and lamp arrive; the lamp dot must not move at all. MATCH 2 (17b-18a) is a FIRE match: only the bonfire and the twig fire share a spot.
- **The crossfade into the tile view** (17a-17b): the bonfire keeps its screen spot through it (the gate checks 2 %).
- **Depth of field per shot** (`Dof` in the scene modules, with the scene agents): close shots 12-14 px at 1080 wide, TALK 8-10, masters 0. The focus pull in shot 7 from the cushion to the emperor's face on "Birbal" (`rack`).
- **Helpers:** if the scene agents need one more helper (a hold that eases its rate, a push with a given end frame), add it inside the three moves. Never bring back a banned move.
- **Motion check on a render:** `scripts/study_motion.py` on the review render: hard cuts 3, no dissolve detected as a cut, camera p90 at most 6.
- **Acceptance:** a 15 s sandbox clip across a crossfade, a time dissolve, MATCH 1 and a hard cut; the gate passes; a still of frame 1577 (three pairs overlapping) and one of 1911 (the two fires overlapping).

---------------------------------------------------------------------------------------------------------------------
## SCENE agents (round 2, after the user approves the masters)
Stage every line literally with acting: several blended expressions per sentence, mouths on speech (lines 12-15 are lip-synced), props in hands, every extra idling. Heads 20-30 % of the frame width in TALK and the close shots, about 17 % in the tall master. Gag props at least 30 % of the frame width for 15-20 f. Eyes at 35-42 % in close shots; faces and key action above 62 %. Anchor everything to `BEATS`. People front-on or in profile only.

### SCENE-LAKE
Owns: `scenes/lake.ts` (shots 2, 3, 4a, 4b, 4c, 5, 6), `scenes/explain.ts` (16, 17a, 17b).
- 2-3: the casket lowered from its pole; the lid lifts on "thousand gold coins"; on "anyone" the emperor sweeps a hand and the crowd steps back together; on "ice-cold" he dips one finger, yelps, tucks the hand under his arm, the plume shoots up.
- 4a-4c: one deep breath, the wade until the water is at his neck; chattering teeth; the guards toast their hands; at first light his face is blue and he has not moved.
- 5: he lifts his chin toward the lamp and manages a small smile.
- 6: his hand out toward the open casket; three courtiers point across the lake, toward and past the lens ("Aha!"); the emperor nods and flicks two fingers; the lid drops an inch from his hand on "No gold"; hope, then the drop; Birbal narrows his eyes at the frame's edge.
- 16: the spark, the cupped palm, the moon glow; he looks at us on "Wait, what?".
- 17a: still on `night`; the guards toast their hands, warm light begins to fan out from the bonfire.
- 17b (the tile view): the toasty guard on the one tile, the guard with crossed arms on the four, the blue guard with a drip on his nose and his hands held out on the hundred; beyond them the water, the man, the lamp.
- **Acceptance:** a review render of your shots (`birbal_render.py ... --preview --range 132-786`, then `1577-1910`) and `study_motion.py` on it; the gate passes.

### SCENE-COURT
Owns: `scenes/court.ts` (shots 7, 8, 9a, 9b, 10).
- 7: the emperor's eyes slide to the empty cushion; one eyebrow up; the plume bends into a question mark.
- 8: the messenger steps in, panting; the court salute; then he KNEELS on one knee just left of the cushion to catch his breath (main's decision: the emperor stays visible above him and to the right); the stirring mime with both hands; the picture bubble; the emperor's flat stare.
- 9a-9b: the mime slower each time; sweating; sagging on his knee. He is already in place after each dissolve. The emperor goes from upright to chin on fist, fingers drumming.
- 10: the three rivals do the stirring mime in unison, giggling behind their sleeves; the emperor's eye twitches; on "dal" he stands so fast the plume whips.
- **Acceptance:** a review render of 787-1195 and `study_motion.py`; the gate passes.

### SCENE-COURTYARD
Owns: `scenes/hook.ts` (shot 1), `scenes/argue.ts` (11-15), `scenes/payoff.ts` (18a, 18b, 18c, 19a, 19b).
- 1: Birbal feeds one twig; the pot enters on "ten"; the cat stares up; chin on fist on "and waited". India must read in frame one.
- 11: the emperor strides in from the left and stops dead; on "this" his head tips back, and back.
- 12-14 (TALK): all key action (the twig, the fan, the pointing fingers, the cat) above 62 %; the fire itself may sit in the caption band. The emperor may bend down toward the squatting Birbal for the insult, so both heads are large. The finger jabbed at the pot, then at the cat; the cat's offended look; the smirk; Birbal's one twig, three fan strokes, one calm raised finger, eyes down; both arms thrown up, the plume vibrating, the cat's ears flat. The poor man sips from a clay cup behind.
- 15: Birbal points the fan at his fire and the pot, then swings it to the lamp; a small smile; the emperor's arms sink.
- 18a (TALL, 37 f): head back at the pot. 18b (close, 53 f): his eyes drop to the fire, its glow on his face; a frown; the eyes widen; the laugh that scrunches his whole face on "laughs". 18c: he is still chuckling; the lid lifts, gold light on the poor man's face, he sags under the weight and grins.
- 19a-19b: the contractor fans the stove, eyes on his chai; the owner taps her foot; on "khichdi" he looks up at us with a tiny smile and one raised finger. Birbal himself never looks up, anywhere.
- **Acceptance:** a review render of 0-131, 1196-1576 and 1911-2216 and `study_motion.py`; the gate passes.

---------------------------------------------------------------------------------------------------------------------
## SOUND (last, after the picture locks)
Owns: `shorts/birbal/audio/` (fork `shorts/rockets/audio/`: timeline, sfx_gen, music, mix, picture_sync, qa_audio).
- Sync sound to picture from the scene code (`picture_sync.mjs` reads the scene modules' named timing constants); events as (word, occurrence, offset) anchors.
- **Score:** an original winter-evening theme on bansuri, sarangi and tabla, with a sly walking line for Birbal; it thins to one held note over the lake at midnight.
- **Signature sounds:** the twig fire's crackle; chattering teeth as a wood-block rhythm; the lid's clack on "No gold"; the spark's small "tss" in his palm; the plume's spring; one "mrrp" from the cat; a neighbour's pressure cooker whistling three times in the last shot.
- **Mix:** music +3 dB, SFX -6 dB, voice unchanged. Keep loud SFX off the last word ("khichdi?") and dip the bed 12 dB under it. `length.json` = 2217 frames.
