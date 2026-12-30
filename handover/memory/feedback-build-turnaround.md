---
name: feedback-build-turnaround
description: User flagged the rockets build taking 8+ hours; cut rework by fixing camera limits and set blocking before staging
metadata:
  node_type: memory
  type: feedback
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-08T05:17:48.723Z
---

On 2026-11-08 the user asked why the Mysore rockets short took over 8 hours to build (about 03:30 to 11:10, 75 s, 9 locations).

**Why:** about 1.8 h of it was avoidable rework.
- CAMERA's toolkit allowed "quick moves" up to 40 px/f, so the scene agents legally staged whips and snap zooms. Main measured the whole film against the reference only after staging, so 6 moves went back for a second round.
- Late set and blocking calls each cost a WORLD round plus a scene restage: moving Key's sloop, the ensign canton, the paper-burst framing.
- Up to 6 agents shared one GPU, which slowed every test render.

**How to apply on the next short:**
- Bake the calm limits into the camera toolkit BEFORE staging: hard cap ~10 px/f, p90 ≤ 6, zoom ≤ ~1 %/f outside the one shape match. A fast move should then fail at build time.
- Get one blocking still per shot (set layout plus what's in frame) approved before the scene agents start.
- Agents iterate with stills and the no-GPU rockets_camstudy, and render one clip only at the end. Keep a single GPU render queue.
- Keep the location count low, and reuse the existing sets, cast and FX.

Related: [[feedback-camera-calmer]], [[rockets-short-project]].
