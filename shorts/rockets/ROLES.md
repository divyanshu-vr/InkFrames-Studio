# Mysore rockets short: specialist roles (read with BRIEF.md and VISUAL_PLAN.md)

The bar is the premium reference channel, with the user's two verdicts from the Tughlaq short:
- **Camera: calmer.** Tughlaq's camera was "a bit too much". Slow pushes and drifts, a quick arc or pull-back between subjects, near-holds while characters act; 4 hard cuts, 6-8 f crossfades, ONE shape match (BRIEF §2).
- **Faces: perfect.** The face and acting system stays exactly as it is; new characters plug into it.

Every role owns specific files (BRIEF §4). Never edit files you don't own; write requests in your final report. Work in your sandbox (BRIEF §7). Suggested order: CAST, SETS-PLAIN, SETS-WORLD, FX-ROCKETS and CAMERA in parallel (round 1); MOTION alongside CAST; then the SCENE agents stage the film on the merged result; SOUND last (after the picture's time constants lock).

---------------------------------------------------------------------------------------------------------------------
## CAST: characters, costumes, props, animals
Owns: `dress.ts`, `people.ts`, `rcast.ts`, `props.ts`, `animals.ts`, `sheet.ts`, `RocketsCast.tsx`.

- **Characters** (VISUAL_REFS §4; keep the `R.*` ids):
  - **Hyder Ali** (about 58): stout, CLEAN-SHAVEN (faint brows only), white muslin jama with a fitted bodice and a full skirt (a white triangle silhouette), a big WHITE muslin turban with a gold sarpech and ruby (decided), a rose-crimson patka sash with gold tassels, red slippers. No crown, beard, tiger motif or caricature.
  - **Rocket man** (scarlet jacket, white knee kurta and calf trousers, red-white sash, deep green turban, moustache, BARE FEET) and his crowd variants; **Mysore line infantry** (scarlet, white trousers, turbans in red / blue / white); **mahout and parasol bearer** (red jacket, green turban); cavalry riders for the horse rig.
  - **The doubters:** the sunburnt Highland officer of the 73rd (scarlet jacket, crimson sash, kilt in a Government-sett check, white sporran, diced hose, the black FEATHER BONNET with a white plume, ginger sideburns, brass spyglass) and the Company officer (madder-red long-skirted coat, white turnbacks, black TRICORN with gold edging, gilt gorget, crimson sash, white breeches, black gaiters, powdered queue). New headgear goes through dress.ts (`Outfit.hat` names), never through the face drawing.
  - **The British column:** Madras sepoys (red jacket, white crossbelts, short white drawers, bare legs, a white turban with a blue band), European grenadiers, artillerymen (blue coats), **Col. Baillie** (scarlet coat, one epaulette, powdered hair, a white head bandage, no blood; sits in the green palanquin), bearers and camp-followers (dignified, never the joke).
  - **Later:** William Congreve (clean-shaven, long sideburns, dark coat, white cravat, a long open buff greatcoat, a tan top hat), Woolwich hands (shirtsleeves, leather aprons), Francis Scott Key (dark blue tailcoat, cravat, beaver top hat, rain cloak), RN officers (blue, bicorne athwartships), stadium fans (navy + white, no logos).
- **Props** (`registerHold` in props.ts): the iron-cased rocket on a pennanted bamboo staff (head down when marching, up when firing; pennant saffron #E6C34A with a red border or plain red, NO script or emblems), the hook's sword-tail rocket (tube lashed with coir cord to a straight two-edged sword), slow-match with an ember, the spyglass, the tea cup and saucer, Hyder's letter, the handkerchief on the sword, Key's letter and pencil, Congreve's Mysore tube and rolled plans, the painter's brush. Rocket hardware: NO fins, NO nose cones, iron dull (never chrome).
- **Animals:** the caparisoned ELEPHANT with a gold howdah, green canopy and the crimson parasol (Pollilur mural; the Diwali card in `src/videos/diwali/gods.ts` is a starting point), white Kangayam bullocks, horses (the 3D `HorseRig` is ready). Prefer animated 3D where the reference does.
- **Skin tones (DECIDED by main):** every face in the established cream range (`people.ts SKIN_IN`), as in every earlier Ink Frames short, Indians and Europeans alike. No comparison needed.
- **Acceptance:** RocketsCast sheets of every character (front, side where used, busts with the expressions the plan needs) and every prop, viewed with Read; distinct silhouettes at medium-shot size; a 3-character film still in a sandbox (`RocketsShort` frame 300 or 480).

---------------------------------------------------------------------------------------------------------------------
## MOTION / ACTING: the acting layer (faces frozen)
Owns: `toon.ts`, `toonbase.ts`, `cast.ts`, `cardshade.ts`, `scenes/anim.ts`, `scenes/kit.ts` (act / actOpts / idle).

- **Do not change the faces:** expressions, eyes, brows, visemes, head turns, blinks and in-betweens are approved as they are. Regression check every round: the `B ` and `M ` busts of `RocketsCast` must stay pixel-identical for existing expressions.
- **Add only what the plan needs** (new poses and cycles, no new face styles): lashing cord round a tube (the hook macro's hands), touching slow-match to a fuse (stoop and light), carrying a staff on the shoulder (march) and firing it (stooped, head end low), raising a spyglass to the eye, laughing / knee-slap, sipping tea, Hyder's two-finger flick (exists: `flick`) without looking up, nail-biting (exists: `bite`), waving a handkerchief on a sword, a cheer that freezes (the Highlanders cheering the wrong army), hand on heart, gripping a rail and scribbling on a letter, sitting in a palanquin, riding (exists).
- **Voice:** `public/rockets/visemes.json` was generated from this voice (`scripts/voice_visemes.py public/rockets/voice.wav src/videos/rockets/words.json public/rockets/visemes.json`); lip-synced lines: the officer's "Fireworks? Is it Diwali already?", Hyder's whispered "Light them."
- **Acceptance:** a 10-12 s sandbox clip (scale 0.5) of the doubters laughing and Hyder's flick on the plain stand-in; `study_motion.py` anim_p90 median ≥ 5 and animated_area ≥ 40 %; the face regression sheet unchanged. API changes in ≤ 15 lines.

---------------------------------------------------------------------------------------------------------------------
## SETS-PLAIN: the Pollilur plain, the camps, the British square, and the film's lights
Owns: `sets/plain.ts` (+ new `sets/plain_*.ts` kit files), `looks.ts`, `lights.ts`, `grade.ts`, `env.ts`.

- **One big set, three lights** (morning, night, dawn; VISUAL_REFS §2-3):
  - **The Tamil plain:** palmyras (dominant), a banyan avenue, green paddy and tanks, red laterite earth (wet after the monsoon), euphorbia hedges, the village of Pullalur with a small shrine; the KANCHIPURAM GOPURAMS on the south horizon (telephoto-readable, side-lit), big monsoon cumulus. No empty horizon.
  - **The Mysore army:** the elephant spot with the parasol, columns of scarlet rocket men with pennanted staffs, kettledrum camels, round disc standards (no script, no crescents), bullock carts of rockets, powder kegs, cooking fires.
  - **The British camp** (composed like Hunter's Conjeeveram view, is_01): white ridge tents, parked guns, the officers' cook-fire and tea, blue signal lights at night.
  - **The square on a rise:** red coats + sepoys two or three deep, two blue TUMBRILS (2.0 x 1.0 x 0.9 m, curved lid, Ø1.35 m wheels; blast-ready, debris anchors), two pyramids of round-shot, field guns on blue carriages, Baillie's GREEN PALANQUIN (#2F8A64, cream roof) with four bearers, the ravine and nullah.
- **Contract:** every VIEW / MARK / POINT name in today's `sets/plain.ts` (BRIEF §5); add more freely.
- **The film's lights** (`looks.ts`): tune `morning` (a clear monsoon morning, low sun in the east, sky #4A8AD4 → #BFD8EE), `night`, `dawn` (the sunrise behind the palmyras), and check `chart`, `kitchen`, `golden`, `overcast`, `stadium` render sensibly on the other sets (SETS-WORLD may register private variants). Grade: saturation 0.43-0.48 on golden / sunset scenes (Tughlaq lesson), blue shadows, orange only on hero materials.
- **Premium set look** (skill): modelled, dense, filled to every frame edge; soft GI-style light, AO, glossy metal; no heavy world ink.
- **Acceptance:** preview stills of every VIEW at 0.5 under each light it is used with, side by side with the refs; readability traps checked; the India read (elephant + parasol + gopuram + scarlet columns) in the hook frames by 2.5 s.

---------------------------------------------------------------------------------------------------------------------
## SETS-WORLD: every other place, the sea and the ships
Owns: `sets/chart.ts`, `sets/kitchen.ts`, `sets/seringa.ts`, `sets/sea.ts`, `sets/woolwich.ts`, `sets/mchenry.ts`, `sets/stadium.ts` (+ new `sets/world_*.ts` kits), `sea/*.ts`.

- **Chart stage** (11, 13): engraved parchment (#EFE3C6, ink #3B2A1E), the European paper stick-rocket in cutaway (spiral wrap, choked neck, red paper cap, stick beside the case) that bulges and splits, the Mysore iron rocket in cutaway, pressure arrows, a gauge, range bars (~600 yd paper vs ~1,000 yd iron, Congreve's numbers). POINTS.tubeEnd is the outgoing half of the shape match.
- **Kitchen** (12): white tiles with a teal band, steel shelf and tumblers, masala dabba, a black two-burner gas stove with blue flames, the aluminium WHISTLE COOKER (black bakelite handles, the weight on the vent: it lifts and screams; never a bomb), the paper "cooker" that bursts. No brands, logos or deity calendars. POINTS.cookerLid is the incoming half of the shape match.
- **Seringapatam 1799** (14a, golden): the island fort in the Kaveri, granite walls with lime, bastions, the breach; the Ranganatha gopuram, the twin minarets; the broad-arrow pine crate.
- **The sea** (14b): keep the approved Colachel look (ship v2 + toon ocean + sea sky + heavy ship ink). Re-stage it as the Madras roads: the Indiaman heading OUT to sea, a masula boat with the crate riding the surf, Fort St George low on the flat Coromandel shore instead of the Kerala ghats. Deck furniture, a carved trailboard, a slimmer upper gallery (SHIP_V2.md polish list).
- **Woolwich** (15): the brick Royal Laboratory by the Thames (outside, overcast) and the whitewashed hall inside (trusses, benches, copper tools, iron cases, GR / broad-arrow powder kegs, NO open flame), the Mysore case on velvet, the portrait easel, Congreve's patent drawings on the wall.
- **Fort McHenry** (16 night rain, 17a dawn): the brick star fort with five bastions and the water battery, the bomb vessels (the hull family covers them), HMS Erebus with her rocket scuttles (exists), Key's one-mast truce sloop with a white flag and a deck MARK for Key, the rocket glare on the water and on the cloud bases, lightning; at dawn the 30 x 42 ft GARRISON FLAG (15 stars, 15 stripes, cloth) on its pole, river mist.
- **The stadium** (17b): a generic night stadium, the field-sized flag held by a ring of people, crowd silhouettes with phone lights, hands on hearts; NO logos, teams or identifiable people.
- **Contract:** every VIEW / MARK / POINT name in today's set files (BRIEF §5).
- **Acceptance:** preview stills of every VIEW at 0.5; the sea stills compared with `out/colachel/lab/` (the approved look must survive); readability traps checked.

---------------------------------------------------------------------------------------------------------------------
## FX-ROCKETS: the rocket system and the film's effects
Owns: `rocketfx.ts`, `fx2.ts`, `fxin.ts`.

- **The system** (`class Rockets`, one per canvas, instanced, deterministic): heads (HDR flame core #FFF3C4 → #FFD25A → #FF7A2A), tapered smoke trails as geometry (white #F2EFE8 → grey #A39E95, widening and drifting downwind), spark sprays, launch puffs; hundreds at once for "Then hundreds".
- **Behaviours** (keep the scene API names: `arcPath`, `skipPath`, `rocket`, `volley`, `blast`; add more): the first-night corkscrew / zigzag that "barely hurts anyone" (one flops by the cook-pot and fizzles), long flat arcs, the 3-4 bounce ground SKIP with red-earth dust (#B4643F), the ride-along "One / fifty / hundreds" ladder, the cartoon TUMBRIL BLAST (white flash, fireball #FFD25A / #FF7A2A / #C8352B, black column, white puffs; lids, wheels and round-shot debris; NO rocket shown hitting the cart), the night Congreve salvo with the red glare lighting rain and cloud bases (with SETS-WORLD), the stadium pyro, the final trail that turns into a Mysore iron rocket.
- **Explanation FX:** pressure arrows, the paper tube splitting with a sad "pfft", the iron case holding, the cooker's whistle steam jet (it lines up with a rocket exhaust if CAMERA builds the second match).
- **Acceptance:** a sandbox demo sheet and a short clip (scale 0.5) showing every behaviour at a readable size; performance: a volley of 300 at ≤ 4 s per 1080x1920 frame.

---------------------------------------------------------------------------------------------------------------------
## CAMERA / TRANSIT: the calm camera, the crossfades, the one shape match
Owns: `camkit.ts`, `motionblur.ts`, `transit.ts`, `scenes/shotkit.ts`.

- **Grammar** (the user's verdict, BRIEF §2): slow pushes and drifts (zoom ~0.18 %/f, median ~1.2 px/f at 720p, p90 ~6), quick arcs / pull-backs of 14-30 f between subjects, near-holds while characters act; roll only from the swell (sea) or for drama; whips, snap zooms, orbits and motion-blur smears off by default. Calm object follows for the ride-along rocket (16) and the night rocket (16).
- **Transitions:** keep the 4 hard cuts exactly where shots.ts puts them; 6-8 f crossfades on MOVING cameras (never over a still frame: transit.ts warns); build THE shape-match dissolve 11 → 12 (`matchInto(12, { kind: "fill", from: chart POINTS.tubeEnd, to: kitchen POINTS.cookerLid, ... })`: the tube end fills the frame and becomes the cooker lid); NO second shape match (decided: one only).
- **Helpers** for the scene agents in `scenes/shotkit.ts` (push / drift / move exist): a calm follow of a moving object (rocket, ship) with lag, a crane rise, a pull-back reveal (the hook), a camera that rides a ship with the swell.
- **Acceptance:** a 12-15 s sandbox clip across a same-set crossfade, a place-change crossfade, the shape match and one hard cut; `study_motion.py`: hard_cuts = 4 on a full review render, camera speed median ≈ 1.2 px/f at 720p, zoom median ≈ 0.18 %/f, the crossfades not detected as cuts.

---------------------------------------------------------------------------------------------------------------------
## SCENE agents (round 2, after the merge): staging the film
Owns (per agent): the scene modules. Suggested split: **SCENE-A** `scenes/hook.ts`, `camp.ts`, `callback.ts` (shots 1-6, 18: the India hook, the doubters, Hyder); **SCENE-B** `scenes/battle.ts`, `explain.ts` (7-13: the battle, the chart, the cooker); **SCENE-C** `scenes/voyage.ts`, `anthem.ts` (14a-17b: Seringapatam, the sea, Woolwich, McHenry, the stadium).
- Stage every line literally with acting (several blended expressions per sentence, heads 20-30 % of the frame in dialogue shots, props in hands, extras idle), on the calm camera grammar, anchored to BEATS; keep the gag props ≥ 30 % of the frame width for 15-20 f; eyes at 35-42 %, faces above 62 % (captions at 70.5 %).
- **Acceptance:** a review render of your shots (`rockets_render.py ... --preview --range a-b`) and `study_motion.py` on it.

---------------------------------------------------------------------------------------------------------------------
## SOUND (last, after the picture locks)
Owns: `shorts/rockets/audio/` (fork Tughlaq's timeline.py / sfx_gen.py / sfx.py / music.py / instruments.py / dsp.py / mix.py / picture_sync.mjs / qa_audio.py).
- Sync sound to picture from the scene code (`picture_sync.mjs` reads the scene modules' named timing constants; re-check its name lists after every scene change); events as (word, occurrence, offset) anchors.
- The rocket's ripping hiss with a rising whistle that RHYMES with the pressure-cooker whistle; drums and kettledrums at dawn; the tumbril blast; Hyder's whisper left clean; the anthem moment neutral (no anthem melody quotes unless main clears it).
- Standard mix: music +3 dB, SFX −6 dB, voice unchanged; keep loud SFX off the last word ("firework.") and dip the bed −12 dB under it. `length.json` = 2255 frames (TOTAL; tail 0.25 s).
