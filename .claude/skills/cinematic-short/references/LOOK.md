# Look: a real world, drawn people

The world is photographed. The people are drawn. Everything in the world has real material, real light and no ink line; every person is a flat drawing with a thick dark outline who is lit, shadowed, blurred and fogged like the things around them.

## The ten picture words

Use these words in shot lists, briefs and notes. Each one names a visible change, so "more volumetric light in shot 4" is a complete instruction. (The list comes from a teaching reel by Mohamed Afsir, 30 December 2026, which switches the words on one after another over the same night train. The last column is what the picture measured before and after each word.)

| Word | What the viewer sees change | How to say it here | Measured in the reel |
|---|---|---|---|
| **Procedural modeling** | a box becomes a thing: rivets, ribs, handles, bevels that catch light | `kit.ts`: `box` (always rounded), `lathe`, `tube`, `cut`, `bolts`, `join`; one builder per object, like `lantern()` or `train()` | edge detail 1.0 → 2.3 |
| **PBR materials** | plastic becomes steel, stone, cloth, by how it answers light | `mat.ts`: `pbr("iron", { tint, rough, metal, grime })`, `gloss()` for brass, glass and enamel | saturation .36 → .25 |
| **Shadow mapping** | things get weight and stand on the ground | always on: the sun, the sky dome and every `Lamp` with `shadow: true`; softness = `sun.soft`, `lamp.r` | black point .12 → .10 |
| **GPU instancing** | an empty stage becomes a street, a platform, a crowd of things | `many(geometry, material, copies)`, with a small random turn and size for each copy | edge detail 2.0 → 2.7 |
| **Emissive materials** | windows, lamps and embers wake up | `glow(colour, I)` on the object **and** a `Lamp` beside it: the first is seen, the second lights | highlights .42 → .77 |
| **Planar reflections** | the ground becomes a mirror with holes in it | `Shot.mirror: <floor height>` and `pbr(..., { wet: 0.4 })` on the floor | saturation .42 → .52 |
| **Volumetric light** | the air becomes visible; lamps get halos, beams get edges | `light.fog.d` (.004 clear, .03 mist, .05 fog), `lamp.fog`, `lamp.cone` | brightness .25 → .42, saturation halves |
| **Rain particles** | the weather enters the shot | `new Drops(RAIN())`, `splashes()`, `Shot.rain`; dust in a light shaft is `DUST()` | small in numbers, large in mood |
| **Motion blur** | speed is felt, not shown | on by itself; `Shot.shutter` .5 = film, .25 = nervous, 1 = dream | |
| **Color grading** | separate good pictures become one film | `light.exp` and `light.grade` (sat, con, lift, gain, vig, bloom); one setup per place and time | saturation .28 → .17 |

**They work in this order.** Modeling and materials before light, light before fog, fog before grade. A grade cannot save a bare box.

## What the picture must measure

From four films of the reference channel (Segment Zero), measured frame by frame. These are averages over a whole film; a single shot may leave them on purpose.

| | brightness | darkest 5 % | brightest 5 % | saturation |
|---|---|---|---|---|
| Reference films | .37 - .47 | .12 - .14 | .65 - .86 | .30 - .43 |
| Our proof film (all night) | .40 | .19 | .72 | .46 |

Dark does not mean black: even at night the darkest areas sit near .12, tinted blue or purple. The proof film is a little too pale and too colourful for the style. **Start the next lamp-lit night from `fogNight` with `sat: .76, con: .6, lift: [-.03, -.028, -.014]`:** on ten frames of the proof film that took the darkest 5 % from .21 to .16 at the same brightness. More contrast alone did half of it, thinner haze hardly anything.

Measure every draft; it prints these four numbers for the film and for each tenth of it:

```
./.venv/Scripts/python.exe scripts/cine_look.py out/cine/draft.mp4
```

## Building a set

1. **Real sizes in metres, from research.** Rail gauge, door height, step height. An adult is 1.65 m with a head of 0.6 m, so doors are 2.5 m or higher.
2. **Three sizes of shape** on everything within 5 m of the lens: the big form, the parts fixed to it, the fixings. Beyond 10 m the big form is enough.
3. **One set, four to six camera stations.** Plan what stands in the foreground, middle and background at each station before modelling. The foreground is a real object of the place (a column, a lantern, a shoulder), and it is what gives the picture depth.
4. **Dirt where dirt collects:** `grime: [amount, y0, height]` on every wall foot and post. `macro` breaks up large even areas.
5. **Leave the actors' path and the lens free.** Every blocked actor in the proof film came from a prop on the line between lens and face.
6. **Weight:** about 1.8 million triangles render at 1.5 s a frame in 2K. Small ground clutter goes through `low()` (no shadow, no mirror); trees and far things cast no shadow.
7. **Textures come from Poly Haven first** (polyhaven.com/textures: photographed, CC0, free for commercial use; the user's rule). In a forked film use its own copy, `scripts/<film>_fetch.py`: it saves into that film. For every surface of a new set, in this order:
   1. `./.venv/Scripts/python.exe scripts/cine_fetch.py search "old red brick wall"`, then **look at** `out/cine/textures.jpg` and pick by eye. Names mislead: `slab_tiles` is black slate. Try two or three wordings.
   2. `./.venv/Scripts/python.exe scripts/cine_fetch.py get <id> <name>`, then `pbr("<name>", { ... })`. The tile is its real size; `tint`, `wet` and `grime` work on it. Add `--loose` for gravel, soil and plaster.
   3. Only when nothing fits: one of the nine baked surfaces (`ballast, slab, brick, plaster, wood, iron, earth, cloth`, and `puff` for smoke), or a new one in `scripts/cine_tex.py`. Write in SHOTS.md what you searched for.

   `iron` with a `tint` is the baked one on purpose: paint that leaves the rust alone. Remove fetched textures the film does not use, from `photos.json` and `public/cine/tex/`; all of them are loaded at the start.

## Lighting a scene

`lights.ts` holds eight setups by name: `golden, dusk, fogDawn, fogNight, stormNight, moonNight, noon, lampRoom`. Only `fogNight` has been through a finished film; look at a bare-set sheet before trusting another.

- **Name the source.** Every light in the picture comes from something the viewer can see or guess: a lantern, a window, the moon, a passing train. Put the **practical** (the lamp itself) in the frame.
- **Key from behind or from the side,** soft, never from the camera. The rim it draws separates people from the background.
- **Warm against cold.** Warm practicals near the people, blue or purple in the distance. That contrast is most of the reference look.
- **Contrast is mood:** `fill` .08-.15 for fear and grief, .2-.3 natural, .4 and above for memory and innocence.
- **Let light act.** A headlight that sweeps over a face, a lamp that goes out, window light that flickers past: change `Lamp.I` over time and the picture tells the story without a word. **A bright thing that comes near must light the people:** give it a second lamp without shadow that rides with it (`trainGlow`), or their faces are black just when we need to read them.
- **Soft light, no hard beams** (the user's standing note). `lamp.r` .02 or more, `cone.pen` .7 or more.
- The number and kind of lamps in a scene stay constant; switch one off with `I: 0`. A `cone` in fog needs `shadow: true`.
- Starting strengths: hand lantern 5, platform lamp 7, headlight 130 at 13 m. A lamp's own body takes `lit: 0.045`, or its flame burns it white.

## Reading a sheet

One pass, in this order, and write down what fails:
1. Can you tell in half a second who and what the shot is about?
2. Is anything between the lens and the face that matters?
3. Do feet stand on the floor, and is there a contact shadow?
4. Is a highlight burnt out, or a face darker than its background with no rim?
5. Does any surface near the lens look like a bare box, or repeat like wallpaper?
6. Do raised brows stay on the forehead under a hat or turban?
