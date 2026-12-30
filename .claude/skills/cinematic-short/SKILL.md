---
name: cinematic-short
description: Produce the picture, camera, acting, light and sound of an Ink Frames film in the cinematic style, where flat ink characters move like real people inside a photo-real lit 3D world, shot with film camera language. Use once a script is approved, for any part of a series (`series-script`), any grave or tragic story, or when the user says cinematic, movie-like, "like Segment Zero", asks for real camera angles, lighting or human movement, or names a picture word (volumetric light, motion blur, PBR, color grading). For the bright painted cartoon look use `cartoon-3d-short`.
---

# Cinematic short

A **photographed world with drawn people in it**. The world has real materials, real light, fog and lens blur, and no ink lines. The people are the channel's flat ink characters, and they move, breathe and look like humans.

The proof film is "The Lantern": 15 seconds, an invented station, a signalman, a telegram boy, a train that does not stop. Watch `out/cine/final/lantern.mp4` and read `src/videos/cine/story.ts` before you plan anything. Every number in this skill comes from that film or from the reference reels.

## Where this skill sits

| Step | Skill |
|---|---|
| Topic, facts, script in parts, rules for grave subjects | `series-script` |
| **Shots, set, cast, acting, camera, light, sound** | **this one** |
| Who does what, the user's gates, agent budgets, thumbnail, upload text | `cartoon-3d-short`: "Lean production flow" and pipeline step 12 |

The Ink Frames rules in `cartoon-3d-short` stay in force: India visible in the first 3 seconds, English, word-by-word captions, 2K delivery, one check per finished piece. This skill replaces its look, its ink on the world, its engine, its camera limits and its cut limit.

Read the reference that fits the step you are on:

- [references/LOOK.md](references/LOOK.md): the ten picture words, sets, light. **Before the shot list**, and again when building a set.
- [references/CAMERA.md](references/CAMERA.md): sizes, angles, lenses, moves, joins, measured rhythm. **Before the shot list.**
- [references/HUMAN.md](references/HUMAN.md): how to write a score so that a drawing reads as a person. **Before any acting.**
- [references/SOUND.md](references/SOUND.md): voice direction, where sounds come from, the ears, foley, place, silence, mix. **Before the voice is recorded.**

## The film in seven steps

Each step ends at its **done** line. Do the check once, fix what fails, and report what still falls short.

### 1. Shot list (text)

`shorts/<film>/SHOTS.md`, one row per shot:

| # | Script words | Size, angle, lens | Move and its reason | Join | What the body does | Light source | Sound that leads |
|---|---|---|---|---|---|---|---|

Then one line per place: which **four to six camera stations** it needs, and one line per picture word the film leans on.

**Done:** every script line has a shot; the first frame has movement and something Indian in it; each move has a reason; neighbouring shots differ in size or angle; the user has said yes.

### 2. Fork

```
./.venv/Scripts/python.exe scripts/short_fork.py cine <film>
```

**Done:** the typecheck is clean and one frame of the copy matches the proof film.

### 3. Grey box: numbers before pictures

Write `story.ts`: the scores, the cut list, the light per shot, the cues. It has no graphics in it, so a whole film can be judged in a second:

```
node scripts/cine-check.mjs
```

It measures cuts, bridges, pan, zoom and roll beside the reference; prints where every face is in every shot; finds sliding feet, impossible hands and props that change hands across a gap; and writes the sound cues.

**Done:** "all checks passed", and every rhythm row is inside the reference range or has a written reason.

### 4. Cast

`cast.ts`: a head from the approved head library, clothes in `Wear`. Heads and faces are the user's favourite part, so keep the drawing and change the costume.

```
node scripts/cine-still.mjs src/sandboxes/cine_main/index.tsx CineCast out/cine/cast_ '[{"name":"a"}]' 1
```

**Done:** every cell reads as a person, brows stay under the hat, costumes match the research.

### 5. Set and light

One set at a time, from the kit first (`kit.ts`, `sets/station.ts`, `loco.ts`), its surfaces from Poly Haven first (LOOK.md, "Building a set", 7). Look at the bare set from all its stations on one sheet:

```
node scripts/cine-still.mjs src/sandboxes/cine_main/index.tsx CineSheet out/cine/set_ '[{"name":"a","props":{"cols":4,"w":360,"N":14,"cells":[{"view":"wide"},{"view":"rail"},{"view":"high"},{"view":"wall"}]}}]' 1
```

**Done:** the "Reading a sheet" list in LOOK.md passes, and the lighting plan names a source for every light.

### 6. First look, draft, user

1. One sheet of about 18 film frames, three per shot (start, middle, end): the same command with `"cells":[{"frame":8},{"frame":58}]`. Fix what the list in LOOK.md finds. Then one sheet with every frame of each whip (CAMERA.md, "Join").
2. Sound: real recordings from Openverse first, then earshot's library, then code (SOUND.md, "Where a sound comes from"). `python shorts/<film>/audio/sound.py` makes the mix from the cues; `scripts/hear_film.py` listens to every sound alone and to the film (SOUND.md, "The ears").
3. A half-size draft with sound:

```
node scripts/cine-render.mjs src/sandboxes/cine_main/index.tsx CineShort out/cine/draft.mp4 --scale 0.5 --props '{"N":16,"res":0.5}'
./.venv/Scripts/python.exe shorts/cine/audio/sound.py out/cine/draft.mp4 out/cine/draft_sound.mp4
```

4. `scripts/cine_look.py <draft>` for brightness and colour beside the reference (LOOK.md).

**Done:** no sound is marked `!` without a written reason, and the user has watched the draft. The user judges the picture; agents bring numbers and a list of weak spots.

### 7. Final

```
node scripts/cine-render.mjs src/sandboxes/cine_main/index.tsx CineShort out/cine/film.mp4 --scale 1.3333333333333333 --props '{"N":48,"res":1.3333333333333333}'
```

**Done:** rendered at N 48, sound laid on, checked once from start to end, delivered with the weak spots named.

**Time on this laptop:** a sheet of 18 frames about 30 s, the 2K final 1.5 s a frame, so a 15 s film takes about 11 minutes and a 70 s part about 50 minutes. Render in the background and work on the sound or the next part meanwhile.

## How the engine makes it look real

Each film frame is the average of `N` small renders, every one at its own moment, lens point, sun point and lamp point. Motion blur, lens blur, soft shadows and light shafts all come out of that average, so there is nothing to fake and nothing to switch on.

- `N` 14-16 for looking, 48 for delivery. Low N shows as stripes in fast moves and dots in fog; that is not a fault of the scene.
- Everything is a pure function of the frame number. Keep it so: no state, no `Math.random()`, no clock.
- `src/videos/cine/`: `film.ts` renderer, `mat.ts` surfaces, `kit.ts` modelling, `fx.ts` smoke and rain, `lights.ts` moods, `camera.ts`, `human.ts` skeleton, `figure.ts` drawing, `card.ts` the actor in the world, `voice.ts` captions and lip sync, `story.ts` the plan, `stage.ts` the scene, `sets/`.

## Traps

- **Import `scripts/cine_gpu.mjs` first in any new render tool.** The laptop has two graphics chips and Chrome takes the slow one by itself; this file switches to the RTX 3050 (about 4 to 10 times faster) and queues renders one at a time.
- More browser tabs do not render faster; the graphics card is the limit.
- After an update of `three`, a guard in `film.ts` or `card.ts` may stop with "three changed its shader text". Re-check that patch; do not delete the guard.
- Anything a hand holds in 3D is placed in `stage.ts` **after** the actor's `update`, or it lags a frame.
- A prop between lens and face is the most common spoiled shot. Move the prop.
- Poly Haven textures are approved by the user: fetch them with `scripts/cine_fetch.py` without asking. The same goes for public-domain sounds through `scripts/sounds.py`. Every other download (models, motion capture, other sites) needs the user's yes first.

## What does not exist yet

Say so when a script needs it, and plan it as new work: crowds of many scored people, animals, water surfaces, fire, fabric that hangs or flies, horses and carts, interiors other than the light setup `lampRoom`, a voice in the proof film. Captions (seen on two test frames) and lip sync (tested on timings only) are built, but no finished film has used them yet.
