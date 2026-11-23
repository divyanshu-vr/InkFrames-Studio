# Engine audit for the Tughlaq short (2026-11-04, read-only audit of src/videos/diwali)

Almost everything is procedural. public/diwali/kenney holds only 2 lily GLBs, and every set except jalmandir has `KENNEY: []`.

## Sets
- **Hall: adapt palace.ts (M).**
  - Reuse: the mandapa (`pal_kit.pillar/merlons/friezeTex`), the throne + parasol block (palace.ts:293-320), and `temples.arcadeGeo/kanguraGeo/dome("hemi")`.
  - Change: a dense pillar grid, a flat beamed ceiling, grey stone, no onion dome.
  - Strip the fire, slab and giant: `W()` needs Diwali words and `wi()` throws when a word is missing.
- **Street: adapt goa.ts (L).**
  - Reuse: the street skeleton (Frame houses, road, fields, cartBuild), arch.ts wallGeo/opening, pal_kit mudTex/thatchTex/hut, and the pol.ts gaddi + ledger desk.
  - Change: mud houses; strip `SR()`.
  - New, each S: forge (HDR coals + fxin.fire), bellows, anvil, tongs, pots, sacks, a 3D scale. Copy Kenney stall/cart/barrel.
- **Fort: adapt gwalior.ts (M).**
  - Reuse: the pointed-arch gate (strip the words in gateOpen), `tower()`, the hills, and the sikh.ts:126 walking files for the queue.
  - Change: battered walls (an extruded trapezoid) and bastions as truncated cones.
- **Classroom + canteen: new (M).** Use arch.ts walls and Kenney desk/bench/ceilingFan/kitchenBar. There is no interior light preset yet.

## Characters (toon.ts / dress.ts)
- **Builds:** adult, stout, kid, elder, big, small.
- **Garments:** 11 tops (kurta, angarkha, robe, vest, shirt, frock…) and 11 lowers (dhoti, saree, salwar, shorts, churidar…).
- **Headgear (`dress.ts headFront`):**
  - turbans: pagdi, safa, pheta, turbancrown, dastar, topi, gamcha;
  - crowns: kirita, mukut, tiara, lakshmi, kali, demon, kingcrown, lobed, band.
  - No Persianate turban, no fur cap.
- **Beards:** full, long, short, split.
- **Side-view beard bug:** `bodySide` (~1100) fills a dark wedge and `faceSide` (203) drops line mouths, so the beard reads as a scream. Fix: port faceFront's parting line (183-186).
- **Expressions (25):** neutral, stern, grin, laugh, whistle, nervous, shock, relief, relief_open, dazed, pained, smile, smile_closed, lick, serene, devotion, wink, fierce, sad, awe, proud, smug, doubletake, confident, angry.
- **Front poses (23):** stand, wave, namaste, point, shrug, cheer, kneel_bow, pour, facepalm, hold, lift, aarti, drum, meditate, sit, tassel, raise, flute, cup, bless, stride, hips, offer.
  - Modes: march, stroll, stand, sit, fall.
- **Side view:** walk/march, stand, swing, push, kneel. Arm modes: tassel, hold, wave, namaste. There is no back view.
- **Held props (25):** diya, thali, sparkler, bow, flute, chakra, mace, umbrella, kamandalu, lotus, conch, book, bookOpen, coins, sword, trident, stick, tassel, jhari, kandil, lamp, bless, pen, bell, palm, (hammer).
- **Animals:** only the gods.ts ELEPHANT card. There is no horse.
- **Needs:**
  - Sultan: angarkha + a new `imama` turban (S).
  - Smith: apron + tongs (S).
  - Horse trader: fur cap (S).
  - Money changer: `sit` + gaddi + a scale prop (S).
  - Herald: drum pose, with a bigger dhakDrum minus its plume (S).
  - Kids: tie, bench-sit pose, scissors, paper star (S-M).
  - Crowd: sack prop (S).
  - Teacher and treasurer: outfit data only.
  - Horse: an ELEPHANT-style card with a walk phase (M).

## Motion layer (vs Premium motion rules)
- **(a) Swaps are instant only.** FACE (toon.ts:45) and the layoutFront switch (433) have no transitions; only cast.ts lidAt blinks on swaps.
  - Fix: `FrontOpts.from` + `mix`, lerping the arm points with overshoot, the brows (numeric), the half-lid eye and the `oc` mouth as in-betweens.
- **(b) No mouth flaps.** Add `FrontOpts.talk`, driven by an RMS envelope of the voice.
- **(c) No idle.** Bob/sway (338/377) only run while walking. Add breathing, head bob and a `Place.roll` weight shift by default in kit.ts act() (80).
- **(d)/(f) No gestures or per-word expressions.** Scenes hand-code `after(t, W().word)`. Add `scenes/anim.ts track(t, keys)` with word-anchored keys and nod/brow/hop beats (hub.ts:45 hopAt).
- **(e) Props: partly.** handPos (559) + cardPoint (kit.ts:45) give world hand points; the goa.ts:140-191 chakra throw is the template for a thrown coin.
  - Missing: front-view reach IK (reuse the leg ik(), 841), `cardInv`, and a `release()` helper.
- **Cost:** animating on ones means every card redraws each frame (walkers already do this).

## Coins
- Copy the lamps.ts Diyas instancing pattern: InstancedMesh, `aIgnite/aSeed` attributes, a uTime vertex shader, NOINK layer. lampfield.ts already draws 70k points.
- fxin.coins makes one mesh per coin (fine for a few hundred).
- **Heap:** a painted proxy mound (pal_kit.hill, which gives the inked silhouette) + 20-40k instanced discs on its visible face.
  - instanceColor for copper/silver/gold; an aOn pop-in by height; no shadows.
- **Flying coins:** per-instance aP0/aV0/aT0/aSpin, ballistic flight in the shader.

## Camera
- **Have:** push/dolly/zoom/vp/between, glide and cut keys, kicks, DOF, and crossfades on 2 persistent canvases. Follow moves only as hand-written key functions.
- **Missing:**
  - motion blur / a whip-pan helper;
  - orbits (mixCam is linear);
  - follow with lag;
  - a pushK punch guard;
  - shared rollAt/snapIn (they live only in hub.ts);
  - a working FOREGROUND (its groups are never filled);
  - a cut counter;
  - a fly-through opt-out for the sight-line culler.
- **Following a coin from palace to village:** each canvas shows one set (world.ts useSet:171), so this has to be a match dissolve with the coin locked to the same screen spot in both layers.
  - The incoming shot must already be moving before its start frame; pushK holds still before f0.

## Diwali-specific to generalise
Diwali.tsx (names, voice path, background, FLASH_AT), the world.ts Kenney path (27) and the jalmandir dim hack (20/225 → SetInstance.dim()), the SetName type, the registries, kit.W() words, the caption font, diwali_render.py, diwali_shots.py.

## Work list
| # | Item | Why | Effort |
|---|---|---|---|
| 1 | Blend layer (from/mix) | Biggest px/f lever | M |
| 2 | Idle in act() | Nothing frozen | S |
| 3 | track() + beats | Acting per word | S |
| 4 | talk + voice envelope | Mouth flaps | S |
| 5 | Gestures, reach IK, cardInv, release() | Prop acting | M |
| 6 | coins.ts | Heap and flying coins | M |
| 7 | Whip blur, orbit/follow, punch guard, cut counter | 4-cut budget | M |
| 8 | Generalise, interior preset, strip W() | Reuse | S-M |
| 9 | Wardrobe, beard fix, props | Cast | S-M |
| 10 | Horse card | Cast | M |
| 11 | Sets: hall/fort/classroom M, street L | Locations | L |
| 12 | FX: steam, sweat, confetti | Polish | S |
