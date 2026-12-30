---
name: kenney-3d-assets-source
description: "Download any 3D props/models the cartoon shorts need from Kenney's CC0 3D catalogue (kenney.nl), into public/<video>/kenney/"
metadata:
  node_type: memory
  type: reference
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-03T10:12:08.274Z
---

When a video needs 3D assets (props, trees, buildings, vehicles), get them from Kenney's 3D catalogue: https://kenney.nl/assets/category:3D?sort=update (all CC0, free).

- Export/copy the `.glb` files into `public/<video>/kenney/` (the bridge template loads `public/bridge/kenney/<name>.glb`; the list is the `KENNEY` array in `src/videos/bridge/world.ts`).
- The bridge names most likely come from the **Nature Kit** (tree_oak, plant_bushLarge, flower_redA, grass_large, lily_large, canoe, …) and the **Fantasy Town Kit** (lantern, cart, stall-red/green, stall-bench, banner-red/green, windmill, tree-high-round, hedge). Check the exact filenames after downloading.
- Downloads are zips: extract each into its own empty folder first, then copy only the `.glb` files needed.
- Big `public/` folders make every Remotion bundle copy larger (see [[remotion-r3f-version-pin]] for the temp-folder note), so only copy the models actually used.
