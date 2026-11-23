# Ship v2: East Indiaman c.1800 and HMS Erebus 1814 (look-dev, 2026-11-08)

**The user's review of v1:** "the front doesn't look that good, and the back side looks very boxy." The brief was to do both routes, a download and a rebuild, and let the user choose.

**Sheet:** `out/colachel/lab/ship_v2_compare.jpg`
- Columns: reference look | old procedural (v1) | download re-shaded | procedural v2.
- Rows: bow 3/4, stern 3/4, broadside, wide on the sea, night rain.
- The reference column is the private study short (look only).

## The two routes

### Download, re-shaded: "HMS Bounty" (1784)
- **Source:** by Arkikon, https://sketchfab.com/3d-models/hms-bounty-3a81e56c297a4bf197bca73c4d9704d2. Downloaded without a login from the Objaverse mirror (allenai/objaverse on Hugging Face).
- **Licence: CC BY 4.0.** The video description must credit: `"HMS Bounty" by Arkikon (sketchfab.com/ragnar), CC BY 4.0, modified`.
- **Re-shade** (`ship_glb.ts` `BOUNTY_RESHADE`):
  - Every material gets a flat toon colour: black hull, gold mouldings and stern carving, red inner bulwarks, tan deck, ochre masts.
  - A shader paints the buff chequer band (y 2.35-3.55 m, around the real port openings), plank seams, and a copper bottom with a black boot-top.
- **Changed parts:**
  - Its pink flag is replaced by our animated EIC ensign and a red-white pennant.
  - Its furled sails are hidden. Our CPU-cloth sails hang from its own yards (found as connected components of the spar mesh).
  - For Erebus, rocket scuttles are placed on the hull by raycasting.
- **Pros:**
  - Real modelled detail: a curved transom with carved window frames, small quarter galleries, rails, deck fittings, a counter and a rudder.
  - Right nation and period (British, 1780s-90s).
  - Right size class for Erebus, a 108 ft ship-sloop.
- **Cons:**
  - The bow is a plain wedge: headrails, but no figurehead or carved head.
  - It's small for an East Indiaman (27.7 m deck against about 45 m).
  - Its yards are square and can't be braced, so from abeam our sails are seen edge-on.
  - 150k tris, half of them rigging (on NOINK).
  - Needs a CC BY credit.

**Backup download:** "Aleksandr class archipelago frigate" (1790) by Museovirasto / Finnish Heritage Agency, CC BY 4.0, from the same Objaverse mirror.
- It has the best bow of anything free (bluff, with a carved figurehead, headrails and catheads).
- But its stern is a plain transom, it carries a Baltic rowing-frigate livery, and it is 587k tris. Not rendered.

The Poly Haven Pinnace (CC0) was not re-shaded this round: it is a Dutch ship of the 1660s-1720s, and the Bounty is the right British hull family. **Login-only:** "Ship of the line c.1700" (maritima) and "LA SIRENE 1744" (both CC-BY, Sketchfab).

### Procedural v2 (`src/videos/colachel_lab/ship_v2.ts`): rebuilt from period references
References: the Erebus-class draught (fm_09), Congreve's plate 12 (fm_08), Luny's *Northumberland* (wc_14), and the Amsterdam replica's bow and stern (ship_07 / 09).

**Hull:** lofted from smooth plan outlines at every height, not extrusions.
- A convex, raked transom with round-up, joined to the sides through tangent Bezier quarters.
- Below the counter the transom width shrinks to nothing, so the run fines into the sternpost and the counter curves under.
- A round bilge with tumblehome; a bluff elliptic bow over a rounded forefoot.
- The sheer rises fore and aft, and the raised quarterdeck, poop and forecastle are **curved drifts** of the rail, not boxes.
- Bands, chequer ports, mouldings and the stern windows are painted in arc-length UV space, so they wrap the curved stern. The copper bottom is a height band in the shader.

**Bow:**
- A stem post and the knee of the head (cutwater) with a gilt trailboard and a gilded lion.
- Two curved headrails a side with head timbers, and a head grating.
- Catheads with gilded cat faces, with anchors hanging below.
- A rising bowsprit with jib-boom, cap, dolphin striker and spritsail yard; jib and fore topmast staysail.

**Stern:**
- Rounded quarters with quarter galleries lofted as rounded bays: two tiers of arched gold-framed windows, a domed top and a gilded drop below.
- Arched stern windows in gold frames, carved bead bands, a gilded taffrail with a crest, three lanterns, a rudder on the raked post.

**Rig:**
- Square sails on all three masts, braced for a quartering wind, plus a gaff spanker.
- Shrouds with deadeyes and ratlines; stays, backstays, lifts and braces.
- An EIC ensign (13 red-white stripes, pre-1801 Union canton) or a 1801 red ensign, a red-white pennant, and a jack.

**Variants:**
- `v2`: the East Indiaman.
- `v2erebus`: a smaller ship-sloop with a single gallery tier and no poop.
  - It has a row of 11 rocket scuttles a side in their own buff band, with red-lined lids swung up and rocket heads showing, as in Congreve's plate.
  - In the night shot its sails are furled (anchored off the fort).

**Pros:**
- Matches the reference's chunky toy look and heavy ink.
- The stern now reads round (see the `astern` / `plan` debug stills `out/colachel/lab/w3_v2_astern.jpg`, `w3_v2_plan.jpg`).
- One hull family covers the Indiaman, Erebus and the bomb vessels.
- Our licence; the cloth is ink-safe.

**Cons:**
- The deck is bare (no hatches, capstan, boats or deck guns).
- The knee of the head is a simple slab.
- The galleries still stack a little in the 3/4 view.
- The rigging is simplified (no ratline detail on the topmasts, no running rigging).

## Recommendation
Use **procedural v2** as the hero for both the East Indiaman (shot 14) and HMS Erebus (shot 16). Keep the **re-shaded Bounty** as the second ship type: background squadron and bomb vessels, re-flagged red, about one hour each.

Polish before production, about a day:
- deck furniture
- a carved trailboard scroll and cheeks on the knee
- a slimmer second gallery tier
- bomb-vessel mortars (Terror-class)
- rocket-glare light on the water

## Night rain (`fx_night.ts`)
- Seeded rain streaks follow the lens.
- Rockets launch from the scuttles on the side facing the lens. Each has an HDR head, a tapered trail that faces the lens, a muzzle flash and drifting smoke.
- Their glare lights the hull and sails through the engine's GLOW points.
- The sea is the storm palette at 0.3x amplitude (estuary chop), the coast is hidden, and the ship is anchored with no wake.
- **Still to do:** Fort McHenry itself, the glare on the water and cloud bases, and the camera follow of a rocket.

## Files and commands
- **Code:** `src/videos/colachel_lab/ship_v2.ts` (new), `fx_night.ts` (new), `ship_glb.ts` (re-shade, sails on yards, ensign, scuttles), `labworld.ts` (ships `v2`, `v2erebus`, `bounty`, `bountyErebus`; shots `bow34`, `stern34`, `side`, `sea`, `night`, `plan`, `front`, `astern`), `ColachelLab.tsx`, and `ship_proc.ts` (helpers exported).
- **Assets:** `public/colachel/lab/bounty.glb` (6.6 MB, CC BY 4.0).
- **Render:**
  ```
  node scripts/still.mjs src/sandboxes/colachel_lab/index.tsx ColachelLab out/colachel/lab/x_ '[{"name":"a","frame":45,"props":{"ship":"v2erebus","shot":"night","light":"storm"}}]' 0.5
  ```
- **Stills:** `out/colachel/lab/w1_*` (first pass), `w2_*` (all three ships), `w3_*` (rounded stern), `w4_*` (final v2 and night).
- **Download candidates (scratchpad):** `scratchpad/ships_v2/` (Bounty, Aleksandr frigate, rejected steam frigate).
- **Housekeeping:** the search agent left `D:\Coding\video recording\.playwright-mcp\` (a console log and a page snapshot). Deleting it was blocked, so the user should remove it by hand.
