# Ship + ocean look-dev (Colachel, 1741): 2026-11-07

> **Update 2026-11-08:** the ship was rebuilt after the user's review (v1's bow and boxy stern). See `shorts/rockets/research/SHIP_V2.md` and `out/colachel/lab/ship_v2_compare.jpg`.


**Look target:** the reference short in `study/ref_Mz72/analysis/` (private study material: copy the look, never its designs).
- Chunky toy ships with heavy black comic ink.
- Plank seams and bold colour bands, gold-rimmed details, billowed sails, dark rigging.
- An azure-to-turquoise toon sea with soft white streak patches, white foam lines, puffy clouds, and a closed horizon.

**Sheet:** `out/colachel/lab/ship_compare.jpg`. The left column is the reference. The columns are A procedural, B Pinnace, C Quaternius, D Kenney. The rows are wide, low bow, broadside 3/4, then extras (ocean only, night-storm, hull shot, soft-ink A/B).

**Motion:** `out/colachel/lab/motion_seq_broad_f0-60.jpg` shows every 5th frame for 2 s.

## Options

| | A Procedural VOC East Indiaman (ours) | B Poly Haven "Ship Pinnace" | C Quaternius "Sail Ship" | D Kenney "ship-large" |
|---|---|---|---|---|
| Licence | ours | CC0 (polyhaven.com/a/ship_pinnace) | CC0 (poly.pizza/m/cIzO4MBPqI) | CC0 (Pirate Kit, already in assets/) |
| Size | ~25k tris, about 40 meshes | 168k tris in 7 nodes, 21 MB (1k) / 61 MB (2k) | 3.9k tris, 5 nodes | 1.8k tris, 1 texture atlas |
| Sails / flags | separate CPU cloth that billows, flutters and waves | separate node with 8 dense sails (deformable), no flags | 3 sail nodes, 30-vertex sails (too coarse to bend) | 2 sails (36 vertices), 3 flag stubs |
| Period fit (1740 VOC) | **best**, by design. Three masts with a lateen mizzen, square flat transom with 2 window tiers and the Amsterdam arms, quarter galleries, 3 stern lanterns, 20 gun ports with guns, red lion figurehead, red-white-blue ensign with the VOC monogram, masthead pennant | good: a real Dutch ship, roughly 1660-1720 | silhouette only: no ports, stern or figurehead | poor: toy pirate boat, 2 masts |
| Fit to the reference look | **closest**: chunky proportions, flat bold bands with seams, gold rims, ink on every edge | wrong register: realistic grime, grey sails, rigging noise under ink | clean cartoon, but faceted and bare | toy-like, but blocky and empty in close-up |
| Close-up (bow) | holds: planked bow, anchor, lion, bowsprit | holds best on detail, but still realistic | weak (faceted wedge) | weak (big boxes) |

## Recommendation

**Use A, the procedural ship, and build the battle fleet from it.**
- It is the only option that matches both the reference style and a believable 1741 VOC retourschip.
- It gives us colours and flags we control.
- Its cloth is already animated and ink-safe.
- Variants are cheap: different band colours, ensigns and sizes for the fleet, and a damaged or burning version.

**Use B only as a background ship**, if at all: far away, with its rigging hidden.

**Polish still to do on A** (about half a day):
- A proper beakhead and head rails; the knee is currently a black box.
- A shaped lion.
- Carved scroll ends at the deck breaks; the break ramps are currently slopes.
- Reef bands and a little grime on the sails.
- The ship's boat, the capstan and the hatch gratings on deck.
- Braces from the yard ends aft.
- Fleet variants.
- Making the 0.3 m wale steps more visible.

## Ocean approach (`src/videos/colachel_lab/ocean.ts`, `waves.ts`, `shore.ts`)

**Waves**
- 8 Gerstner waves with deep-water dispersion, driven only by `t = frame / 30`: deterministic, no random numbers.
- One table drives both the GPU displacement and the CPU sampler. `heightAt()` inverts the horizontal shift with 4 fixed-point steps.
- The ship samples 10 hull points, 0.35 s behind the wave, and fits heave, pitch and roll to them, plus a 2.5° wind heel.
- Each wave fades out at 14-34 wavelengths from the lens, so the far sea never aliases.

**Mesh:** a polar grid of 360 x 480 rings that follows the lens. It is dense under the camera (0.12 m) and reaches 12 km to the horizon. It is snapped to 2 m and displaced in world space, so the water never swims.

**Colour**
- Azure-to-deep by view depression, turquoise in the crests (fake subsurface) and turquoise shallows near the beach.
- A fresnel reflection of the same 5-stop gradient the sky dome draws.
- **Painted streak patches:** stretched world-space noise, with coverage rising toward the horizon and the glitter direction. This is the reference's soft white sky glare. The glitter direction is camera-relative, so the band sits in frame whatever the key light does.
- Twinkling sparkles.

**Foam**
- Whitecaps where the Gerstner Jacobian folds.
- A hull ring and bow wave measured from the ship's real waterline (24 half-widths).
- A turbulent wake as broken lines along the track, and Kelvin arms at 19.5°.
- Surf lines and swash along the analytic shoreline. The waves die out over the last 160 m before the beach.

**Shadows and fog:** the ship's shadow falls on the water (VSM). The engine's fog and height haze (`LOOK_FOG`) apply.

**Ink:** the ocean sits on NOINK.

**Coast:** a sand beach with a wet band, about 600 instanced Kenney CC0 palms leaning seaward, rolling green groves, and 3 hazy Western Ghats ridges.

**Night-storm bonus:** `light: "storm"` gives a 3-4x sea, an indigo palette and a moonlit key.
- Faceted waves, rain and the curling wave are still to do (see FX).

## Heavy ink: what the film needs

The lab gets the reference's comic outlines by running the engine's `InkPass` with heavy options (`INK.heavy` in `ColachelLab.tsx`): #0d0a0b, 7.5 px near to 5 px far at 1080p, creases x0.62. The `soft` option (the engine's faint LOOK v2 contour) is in the bottom-right cell for A/B. That is fine in the lab, because nearly everything inked is the ship.

**For the film, build a per-object ink class, not an inverted hull.** The plan for a forked `ink.ts`:
1. The world-normal pass already runs `onBeforeRender` per object. Write an ink class (0 = world faint contour, 1 = heavy) from `object.userData.ink` into the normal buffer's alpha.
2. The mask shader picks widths and strength per class.

Why not an inverted hull:
- It only draws silhouettes, not the wale, port or seam creases.
- It fails on single-sided cloth (sails, flags).
- It doubles on thin parts.

## FX list for the battle (estimates for one agent)

| FX | approach | effort |
|---|---|---|
| Cannon muzzle flash | HDR additive star card + point glow (`GLOW` uniforms) for 3-4 f at the port's world position (the guns exist in the model) | 2 h |
| Smoke puffs | billboard puff cards (NOINK) that grow, drift downwind and fade over 2-4 s; seeded per shot; reuse fx2 `registerFx` | 3-4 h |
| Cannonball + splash | a ballistic dot along a parabola; on impact, a crown-splash card sequence + ocean foam ring uniform (add a splash-ring array to `ocean.ts`) | 4 h |
| Gunpowder explosion with debris | white flash → fireball cards → black smoke column; 20-40 instanced debris boxes on seeded ballistic paths with spin; a shock ring on the water; camera kick | 1 day |
| Fire burning for 2 days (time dissolve) | looping flame cards (the fxin fire) + a smoke column + a warm glow on the stores | 4 h |
| Wake | **done** (the ocean shader) | — |
| Rain + storm | screen-space streak layer (seeded, wind-slanted), wet darkening, a faceted wave look (flat-shade the normals in the storm), lightning flash | 6 h |
| Hull damage | a splinter-hole decal + broken rail variant of the procedural hull | 3 h |

## Risks

- **Performance at 1440x2560**
  - The ocean (173k vertices, about 60 noise taps per pixel) plus the 4096 VSM shadow map plus N8AO.
  - Stills took 7-14 s each at 1080x1920, including setup.
  - Expect about 1.5-2.5 s per 2K frame. Render in chunks with a fresh browser per chunk, as `tughlaq_render.py` does.
  - The `X3595` gradient-in-loop shader warnings are harmless on ANGLE.
- **Cloth**
  - Sails and flags are double-sided and deformed on the CPU each frame, so ink, AO and shadows stay consistent.
  - Vertex-shader billowing would not work: the ink and AO normal pass uses an override material that never sees vertex displacement.
  - Do not make the sails transparent; they are opaque with alpha-free canvas.
- **Ropes**
  - The rigging and ratlines are on NOINK, as thick dark tubes plus a cut-out ladder texture.
  - Inked ropes double into black smears. The Pinnace's 66k-tri rigging must stay on NOINK or be hidden.
  - Ropes thinner than about 1 px at 2K will shimmer; keep the radius at 0.045 m or more.
- **Bloom on foam:** foam colours above about 0.9 on screen are untoned into HDR and bloom. Keep foam and glitter at #eef7fd / #e2f5fd.
- **Scale and staging:** the hull is 42 m, the main mast 37 m and the coast at 1.15-1.4 km. Characters on deck need 3.5-head-height cards of about 1.7 m.
- **Remaining look gaps against the reference**
  - Our ink is still a little thinner on the far ships.
  - Our streak patches are softer and larger near the lens.
  - The coast and Ghats read as a thin band; add headlands or rocks so side shots also close the horizon.

## Files

**Code**
- `src/videos/colachel_lab/`:
  - `waves.ts`: the Gerstner table, GLSL and CPU sampler
  - `shore.ts`: the coastline function
  - `ocean.ts`: the ocean mesh and material
  - `sky.ts`: the dome, sun, and crisp toon cumulus
  - `coast.ts`: the beach, palms, groves and Ghats
  - `ship_proc.ts`: the procedural East Indiaman
  - `ship_glb.ts`: the candidate loader and normaliser
  - `labworld.ts`: the light, grade and env presets, ship pose and shots
  - `ColachelLab.tsx`: the composition and post chain
- `src/sandboxes/colachel_lab/index.tsx`: the entry for composition `ColachelLab`
- The `inputProps` are:
  - `ship`: proc, pinnace, quaternius, kenney or none
  - `shot`: wide, bow, broad, hull, ocean, portdbg or bowdbg
  - `light`: day or storm
  - `ink`: heavy, soft or off
  - `t0`

**Render command**

```
node scripts/still.mjs src/sandboxes/colachel_lab/index.tsx ColachelLab out/colachel/lab/x_ '[{"name":"a","frame":0,"props":{"ship":"proc","shot":"wide"}}]' 0.5
```

**Assets:** `public/colachel/lab/` holds `pinnace.glb`, `quaternius_sailship.glb`, `kenney_ship_large.glb`, the four Kenney palms and `Textures/colormap.png`. The downloads, the 2k Pinnace and the other candidates (Dutch Ship Large 01/02, OGA galleon) are in the session scratchpad `colachel_ships/`.

**Stills:** `out/colachel/lab/`
- `f_*`: the final round
- `t5_*`: the candidates
- `t1`-`t4`: the iterations
- `ship_compare.jpg`
- `motion_seq_broad_f0-60.jpg`

**Sketchfab (needs login):** "Stylized Pirate Ship" by c3posw01 (CC-BY, 31k faces, cartoon) is the only one worth a look.
