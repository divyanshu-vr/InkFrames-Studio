---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31) and the multi-set "Why Do We Really Celebrate Diwali?" (2026-11-03, Ink Frames channel). Use for any Ink Frames Indian mythology/history short, or when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

**Cinematic films** (photo-real lit world, film camera, human acting; the style of every series part from 2026-12-30 on) are made with the `cinematic-short` skill. It uses this file only for "Lean production flow" and pipeline step 12.

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

Second proven example: **Why Do We Really Celebrate Diwali?** (Ink Frames channel, 2026-11-03). It runs 72.7 s with 10 sets and about 20 characters.
- Code: `src/videos/diwali/`. It is the **multi-set engine**: a sets/types.ts contract, scenes/*.ts, a World with an LRU of 2 sets, F() voice-retime warp, lamps, mirror water and captions.
- Start a multi-location short from this engine instead of the bridge.
- Final: `out/diwali/final/diwali_final_2k.mp4`. The script and sound engine are in `shorts/diwali/`.
- Its look was accepted, but its motion was not premium enough: read "Premium motion rules" below before planning any shot.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- No captions or labels in the video. Exception: the Ink Frames channel (Indian mythology/history) uses full word-by-word captions.
- English only.
- Max 4 hard cuts per short.
- **Ink Frames: signal INDIA in the first ~3 s.**
  - The hook line says "India"/"Indian" (e.g. "An Indian king captured a Dutch captain…"), and the first frames show an unmistakably Indian, period-correct visual. The setting line repeats it ("at the southern tip of India").
  - This overrides the "no place in the hook" formula rule for the place only. The niche audience swipes away from stories that don't read as Indian.
  - Every script also needs one real "Wait, what?" gotcha fact.
- The user watches the whole render before asking for changes: don't change anything mid-render unless asked.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333333333333333` (`1.3333` gives a non-integer height).
- The user reviews the picture. Agents do not run look-review or verifier rounds (see "Lean production flow").
- Save after every step.
- "Just do it" once the script is approved.

## Lean production flow (MANDATORY from the 5th short on; measured 2026-11-18)
One short used 30-40 % of the user's usage limit. The session logs of Birbal show where it went:
- 66 % was agents re-reading their own history. Every step re-reads everything the agent has seen; agents grew from 40k to 550-800k tokens (mean 414k per step). Writing and thinking was 13 %.
- 56 % went to the polish and acting phase, where agents render stills, look at them and fix in a loop. Building blocks (engine copy, set blocking, cast, effects, poses) took 24.5 %.
- Rendering costs no usage. Three things cost: the number of steps, the size of the context, and agents looking at pictures.

This section overrides older text in this skill wherever they disagree: the verifier and audit agents in steps 9 and 10, the "copy `templates/bridge/`" start in step 4, the per-short engine fork by a foundation agent, and the review round in the Tughlaq workflow.

### 1. Who does what
| Work | Who | Model |
|---|---|---|
| Story, script, visual plan, shot table, title and thumbnail text | main thread | the session's top model |
| Engine, sets, characters, acting, camera, effects | `short-builder` agents | the session's top model |
| Fact-check sourcing, visual references, "what do we already have" audits | `short-research` | sonnet |
| Sound sync, effects, mix, audio checks | `short-sound` | sonnet |
| Typecheck, gates, frame QA script, motion numbers | `short-qa` | sonnet |
| Copies, forks, renders, cleanups | main thread, by script | no agent |

- The agent types live in `.claude/agents/`. If a session does not list them, pass `model: "sonnet"` to the Agent tool for the three cheaper roles and paste the rules from the matching file into the brief.
- The top model still decides. The main thread reads the fact table, and it opens the source itself for any fact the hook, the gotcha or the explanation depends on.
- The main thread writes the music brief (mood, tempo, instruments, motif). `short-sound` carries it out.

### 2. The user is the reviewer
- No verifier agents, no "independent review", no QA agent looking at frames for style. Agents fix exactly what the user's notes say and stop.
- **Live preview.** Start it in the background at every gate and give the user the link:
  `TEMP="$(pwd -W 2>/dev/null || pwd)/remotion-tmp" TMP="$TEMP" npx remotion studio src/sandboxes/<film>_main/index.tsx --no-open --port 3987`
  It is ready in about 30 s at http://localhost:3987, reloads when a file is saved, plays the voice, and shows the shot label and the film frame on screen.
- **Motion with sound.** A half-size review file with the labels burned in:
  `./.venv/Scripts/python.exe scripts/<film>_render.py out/<film>/review r1 --scale 0.5 --preview`
- **Notes.** The user writes "f1234: what is wrong" or "shot 7: what is wrong", one batch per gate. Route each note to the owner of the file and send only that note.
- **What an agent may look at.** One contact sheet per shot per round (`shorts/<film>/tools/blocking_sheet.py`, at most 6 frames on one half-size image), to catch breakage: a missing set, a card cut by a prop or sunk into a floor, a black frame, text over a face. A single still only to chase one named bug. Never the same picture twice.

### 3. Gates (the user approves each one before the next starts)
1. **Script and facts** (text).
2. **Voice**, then `words.json`.
3. **Visual plan with a reuse map** (text): every set, character, prop, pose and effect is marked REUSE, RESKIN or NEW.
4. **Voiced animatic.** The whole film at half size with the real voice and captions, the final shot table and camera, reused sets as they are, new sets as stand-ins (`sets/stub.ts`, `sets/standin.ts`) and characters as blocking cards on their marks. Story-logic notes land here ("why is he cooking in the court?"). Nothing is polished before the user approves this.
5. **Look sheet.** One finished frame per new set and the cast line-up, on one sheet.
6. **Review cut** at half size with sound. The user's notes, one fix round, a new cut; repeat only while there are notes.
7. **Final 2K**, thumbnail and `UPLOAD.md`.

### 4. Reuse first, and make each film its own
- Read `shorts/LIBRARY.md` before writing the visual plan. It lists every set, kit, character, pose, prop, effect, camera helper, sound and tool that exists.
- Start the engine with `./.venv/Scripts/python.exe scripts/short_fork.py <last film> <new film>`, in the main thread. It copies the engine, tools, assets and sound engine under the new name and registers the compositions. The copy renders frame-identical to the old film (tested on Birbal, 2026-11-18): typecheck and compare one frame before changing the story files (`shots.ts`, `script.ts`, `words.json`, `scenes/*`).
- **REUSE** means called as it is. **RESKIN** means the same build with new dressing, palette, costume or time of day. **NEW** is limited per film to:
  - one signature set or set piece, where the hook or the payoff happens;
  - one or two new lead character designs;
  - one signature visual device for the explanation (Birbal: the fading fan of heat rays);
  - one new transition or camera idea;
  - a new music theme and a new palette and time-of-day plan.
- **Sameness check.** The hook picture, the main place, the colours and the signature device must each differ from the last three films in `shorts/LIBRARY.md` section 12. Spend the NEW budget on what the viewer sees in the first 3 s and at the payoff.
- After delivery the main thread adds the film's new items and its section 12 row to `shorts/LIBRARY.md`.

### 5. Agent budget rules (put them in every brief)
- At most 3 shots or one set per agent. Briefs are 60 lines or fewer and point at files; they do not paste them.
- `short-builder` compacts its context at 200k tokens. At about 120 steps it writes `shorts/<film>/handoff/<role>.md` (25 lines or fewer: done, open, traps, commands) and hands back; a fresh agent continues from the note.
- Every command prints 30 lines or fewer (`| tail`, `| grep`, or a log file). Read ranges of large files, never `toon.ts` or `dress.ts` end to end.
- Agents check with the gates (typecheck filter, meta `rhyme` and `shots`, camera study), not with their eyes.
- The main thread starts a new session for each film and compacts between gates. Agent reports are 150 words or fewer.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - For a story in parts (part 1 / part 2), or any attack or tragedy, use the `series-script` skill for this step instead.
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - **New sound effects: real recordings first** (shelf, Openverse, earshot's library, then code), checked by the ears: `cinematic-short/references/SOUND.md`, "Where a sound comes from" and "The ears".
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
   - Better: SYNC SOUND TO PICTURE FROM THE SCENE CODE.
     - Tughlaq's `shorts/tughlaq/audio/picture_sync.mjs` runs the scene modules in node and writes `events.json` (about 200 exact event times).
     - After any picture change: `node .../picture_sync.mjs`, then `mix.py` and `qa_audio.py`. `length.json` sets the exact frame count.
     - Write sound events as (word, occurrence, offset) anchors so they survive re-timing.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Show them to the user (see "Lean production flow"). Do not send them to a verifier agent.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333333333333333`
    - For long or multi-set shorts, use `scripts/diwali_render.py`. It renders in chunks with a fresh browser per chunk, concurrency 2, joins them with a re-encoding concat filter, muxes the audio and runs QA.
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds. No audit agent: the user reviews the cut.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.
12. **Thumbnail and upload text** (Ink Frames; the user asks for these after every short).
    - **Background:** a caption-free 2K still of the strongest gag frame (a big face reacting), then copy it to `public/brand/thumb_bg_<name>.jpg`:
      `node scripts/still.mjs src/index.ts <Short> out/<name>/thumb/clean_ '[{"name":"f1046","frame":1046,"props":{"post":{"captions":false}}}]' 1.3333333333333333`
    - **Spec:** add a `ThumbSpec` next to `DIWALI_THUMB`/`TUGHLAQ_THUMB` in `src/videos/brand/Brand.tsx`, plus a composition in Root.tsx. Render it with still.mjs at scale 1 (1440x2560) and 0.75 (1080x1920) into `out/brand/final/`.
    - **Layout:** two short bubble lines on top and one punch line lower down.
      - Palettes: gold, copper or silver.
      - Use `eq: true` for "=": the font's own "=" closes up into a dash under the thick outline.
      - `maxWidth` auto-fits a line; `bgScale`/`bgY` shift the frame down to clear the top lines.
      - Keep the key text above ~80 % of the height, because the Shorts shelf lays its title over the bottom.
      - Check readability at 180 px wide.
    - **Upload text:** write `shorts/<name>/UPLOAD.md`.
      - Title: ≤45 characters plus one emoji.
      - Description: the hook, a 2-3 line summary, the twist, a comment question, sources, and 6-8 hashtags (the first three show above the title).
      - Also a pinned comment and a fact table for answering comments.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): AT MOST 4 hard cuts per short (see "Premium motion rules"), smootherstep glides 18-40 f,
  every hold creeps (no static hold ≥4 f), flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props
  (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - At most 4 hard cuts per short (the references use 1-2). Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Premium motion rules (MANDATORY; learned on the Diwali short, 2026-11-04)
The Diwali short ("Why Do We Really Celebrate Diwali?") matched the reference LOOK, but it felt less premium than the reference channel.
- Two reference shorts were measured frame by frame with `scripts/study_motion.py <video> <out_dir>`:
  - Farneback optical flow plus a RANSAC similarity fit separates camera motion from character motion.
  - The script also detects cuts and dissolves, and writes 10 fps contact sheets and 30 fps strips.
- The gap was **animation and editing**, not rendering.
- The user's hard rule: **never more than 4 hard cuts per short.** Plan the continuity before writing CAMS.
- **User verdict after Tughlaq (2026-11-08): the camera was "a bit too much"; the faces were "perfect".**
  - Keep the Tughlaq face/acting system unchanged: expressions, visemes, head turns, in-betweens.
  - Calm the camera to the storm-oil reference (study/ref_Mz72/NOTES.md):
    - mostly slow pushes and drifts, median about 1.2 px/f at 720p, p90 about 6;
    - zoom about 0.18 %/f;
    - a quick arc or pull-back to move between subjects, then a near-hold while characters act;
    - roll only from swell or drama.
  - Transitions: plain hard cuts (at most 4) and short crossfades, plus at most 1-2 object/shape-match dissolves per film.
  - No constant whip pans, snap zooms, orbits or motion-blur smears.
  - This overrides the "energetic camera" reading of reference B below.

| measured (30 fps, 1080 wide) | reference A | reference B | reference C | Diwali (ours) |
|---|---|---|---|---|
| hard cuts | 2 | 1 | 1-3 | 22 |
| character motion: p90 px/f after removing the camera | 8.4 | 6.3 | **10.8** | 2.2 |
| frame area that moves on its own | 52 % | 53 % | **56 %** | 27 % |
| camera moving | 61 % | 77 % | 47 % | 84 % |
| zoom rate when zooming | 0.09 %/f | 0.27 %/f | 0.11 %/f | 0.13 %/f (constant creep) |
| roll active | 23 % | 30 % | 30 % | 12 % |
| camera speed p90 | 2.1 px/f | 10.1 px/f | 5.8 px/f | 4.1 px/f |

**Editing: change place without cutting.**
- Budget ≤ 4 hard cuts. Spend them only on true punchlines or big time jumps; the references usually use 1, the wide-to-medium shot after the hook.
- Change place by camera travel:
  - fly-through a window, a mouth or a doorway
  - follow an object from one subject to the next
  - whip pan with motion blur
  - reveal by tilting, or pull out to the next set
- When a crossfade is unavoidable, make it 6-8 frames **during** a camera move, never over a still frame.
- A character or prop walking right past the lens is a free wipe, and it hides a reframe.
- Inside one set, prefer a quick push-in or reframe (4-8 f) to a cut to another angle.
- **Shape-match transitions (reference C):**
  - Zoom into a character's eye until the black pupil fills the frame, and the disc becomes the next scene's round object: a porthole there, a COIN for us.
  - A same-set TIME dissolve: same framing, the light changes (day to night) and the pose changes. Use it for "years later".
- **Horses and animals:** reference C uses animated 3D horse models (legs moving on every frame) with 2D bean-head riders on top. Prefer an animated CC0 GLB, driven by frame, over a stiff card.
- Use 3-5 locations per short. Reuse sets instead of adding new ones; every new place costs a transition.

**Camera: give every move a purpose, and give the moves speed contrast.**
- Do not creep at a constant rate in every shot (ours zoomed in 82 % of frames at the same rate, so everything felt the same speed).
- Alternate fast motivated moves (fly-through, orbit, whip; p90 about 10 px/f) with near-holds while a character delivers a line.
- Use the roll: dutch tilts on drama, rolls on moves, active in about 25-30 % of frames.
- Hold the frame while the character acts. The acting is the show, not the camera.

**Characters: act every line, and animate on ones.** This is the biggest gap.
- Every character on screen moves every frame: breathing, head bob, weight shift, blinks.
  - Target ≥ 6 px/f p90 of character motion and ≥ 45 % of the frame moving.
- Several expression changes per sentence. The guard in reference B goes smirk → wink → open mouth → smug → grin in 2 s, ending in a big grin.
  - Stressed words get a nod, a brow lift or a lean.
- **No instant pose or expression swaps.**
  - Interpolate over 4-8 f with ease and overshoot (brows rise over about 8 f).
  - Mouths flap on speech.
  - Hands gesture: a raised finger, a point, hands on hips.
- Characters touch and use props: they lean an arm on a wall, hold, throw, point at things, eat.
  - Illustrate each sentence literally with a physical action, not a static pose plus a caption.
- Use expressive 2D effects: sweat drops, shock lines, stars, puffs, sparkles.
- Make characters BIG: the head is 20-30 % of the frame width in dialogue shots, and the face is the focal point.
- Background extras idle too (guards shift, crowds sway). Nothing in frame is frozen.

**Check before the final render.**
- Run `study_motion.py` on a review render and compare it with the table above.
  - hard_cuts ≤ 4
  - anim_p90 median ≥ 5
  - animated_area ≥ 40 %
- If the numbers miss, fix the animation layer first; do not touch the look.

## Premium SET look (learned 2026-11-04 on the Tughlaq short; supersedes the old "ink on the 3D world" values)
The user compared our sets with the reference channel's newest videos and called ours unpolished. The side-by-side shows why.
- **The reference world:** made of MODELLED assets.
  - bevelled, rounded forms; carved ornament; cloth with folds
  - DENSELY dressed: throne, velvet patterns, candelabras, banners, lanterns, haystacks, fences, layered distant buildings
  - filled to every frame edge: never an empty void behind the action
- **The reference lighting:** soft, global-illumination style.
  - bounce light, ambient occlusion in corners and under props, soft shadows
  - glossy specular on metals
  - warm practical lights with glow pools, haze, light shafts
- **No heavy black ink on the 3D world.** Only the 2D characters carry ink.
- **What made ours look cheap:** primitive boxes, flat two-tone shading, thick world ink tracing box edges, saturated flat colour, and an empty horizon.
- **Fix (in progress; the LOOK pass will set final values):**
  - N8AO ambient occlusion, soft shadows, image-based environment lighting (Poly Haven CC0 HDRIs), stylised PBR with real metal reflections
  - world ink removed or reduced to a faint silhouette
  - haze and god rays
  - painterly textures with normal maps; bevelled, lathe-profiled geometry
  - modelled GLB hero props (CC0, or the user downloads from Sketchfab) behind `heroProp(name, fallback)` slots
  - layered backgrounds plus painted backdrop cards to the horizon
- **Check every set** against reference frames for density, form quality, lighting softness and an empty-free horizon BEFORE building shots on it.

## Look-match loop (how the bridge look was reached; only when the user asks for a "make it look like X" pass, never as part of a normal short)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- **Version pin:** React 18 + @react-three/fiber 8 + @react-three/postprocessing 2.19.x. The React 19 / fiber 9 stack renders blank frames.
- Fiber 8 `dispose={null}` sets `obj.dispose = null`, and the crossfade then crashes: call `InkPass.prototype.dispose.call(pass)` instead.
- Mounting a new `<Canvas>` per crossfade leaks WebGL contexts: keep 2 persistent canvases and swap their shots.
- GPU memory builds up over long renders and causes white or black frames. Render in chunks with a fresh browser per chunk.
- Join chunks with an ffmpeg concat **filter** (re-encode, `-fps_mode cfr`). A stream-copy concat dropped and reordered frames.
- ffmpeg 8+ removed `-vsync`: use `-fps_mode`.
- **Voice speed-up (the user's approved recipe).** The user's AI voice speaks at about 2.8 words/s, too slow for the format. Rubberband 1.2x sounded mushy and was rejected. Use pause trimming, then PSOLA 1.10x, in this order:
  1. `python scripts/voice_trim.py <raw.mp3> <trim.wav>`
  2. `python -I scripts/voice_psola.py <trim.wav> <voice.wav> --tempo 1.10`. The defaults are the approved recipe (`--drift 12 --ucost 0.003 --scost 0.006`). This reproduces the approved Diwali voice bit for bit.
  - Then run `scripts/transcribe.py` for words.json.
  - Keep reusable tools in `scripts/`, never inside `shorts/<name>/…/work/` (that folder was deleted once and the tool had to be rebuilt from logs).
- Final word masked by an SFX: keep loud SFX off the last word and dip the bed −12 dB under it.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Lessons from the Tughlaq short (2026-11-05, multi-agent production; full log in shorts/tughlaq/)
**Workflow that worked** (the roles still hold; who reviews, how the engine is forked and which model each role uses now follow "Lean production flow"):
1. A foundation agent forks the engine and adds word-anchored timing.
2. Specialists work in sandboxes, one owner per file: MOTION, CAST, COINS, CAMERA, SETS-A, SETS-B, LOOK, SOUND.
3. Three scene agents stage the film.
4. A TRANSITIONS pass builds the moving match-dissolves.
5. An Opus max review, one fix round, then the final 2K render.
- Sync a sandbox from main before every new round. Merge only the files its owner owns.

**What the independent review caught** (avoid these from the start):
- **Gag beats:** the key prop is ≥ 30 % of the frame width and held ≥ 15-20 f. The pot, the gold coin on the scale and the deflating coin were all too small at first.
- **Captions:** centred at 70.5 % of frame height. In close-ups put the eyes at 35-42 % and keep faces and key action above 62 %.
- **Whips:** at most about 8 frames of strong motion blur per whip (motionblur.ts cap), landing on the subject BEFORE its noun is spoken.
- **Billboard cards:** keep hanging or near props (packet strips, awnings, hoods) about 0.5 m clear of a character card at head height, or they draw over the face when the camera moves.
- **Faces:** torso lines can form a "second face" (chest and belly curves); keep a navel dot only. Wink and side-eye gags need round eyes with pupils, not line eyes.
- **Fake script:** pseudo-script on coins reads as garbled Arabic. Use ornament (stars, lotuses, rosettes) and check for accidental symbols: a pinwheel swastika, the Rub el Hizb.
- **Grade:** sunset or golden scenes over-saturate (0.65+). Target saturation 0.43-0.48, a blue-to-peach sky, blue shadows, orange only on hero materials.

**Engine bugs found** (all fixed in src/videos/tughlaq):
- Custom shaders must not reuse uniform names that LOOK injects (`uSH`, …): it fails silently and the coins render black.
- Check triangle winding on generated meshes (the heaps and road were invisible from outside).
- Card texture pools must reuse and dispose textures (long chunks went black, then white).
- The render script rejects chunks with flat white or black frames (`tughlaq_render.py`).

**Sound:** `picture_sync.mjs` reads the scene modules' named timing constants. When a scene renames them the tool breaks; re-check its name lists after every scene change.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
