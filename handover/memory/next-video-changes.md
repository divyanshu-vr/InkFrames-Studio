---
name: next-video-changes
description: Improvements the user approved for the NEXT short (the Diwali short was accepted as-is on 2026-11-03)
metadata:
  node_type: memory
  type: project
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-03T19:07:26.661Z
---

The user accepted the Diwali short as their first video and kept it unchanged. They asked to apply these changes to the next video:

- **Hard cuts:** at most 4 (Diwali had 25). Plan continuous camera moves and dissolves from the start. See [[feedback-hard-cuts]].
- **Engine/look fixes:**
  - The firework ignition flash reads as a full moon.
  - The golden preset is too saturated; use a softer palace light.
  - camkit pushK with a negative rate needs a punch guard.
  - Use a solid held-diya flame (additive flames vanish on white saris).
  - Skip additive fx in water mirrors.
- **Characters:**
  - Lakshmi's lower arms read as gold sleeves.
  - Bali's and Kali's crowns read as helmets.
  - The gaddi bolster looks like white arms.
  - Side-view beards; dhak drums are too small.
- **Rendering:**
  - Render with scripts/diwali_render.py: chunked, fresh browser per chunk, concat-filter join.
  - Keep 2 persistent canvases.
  - Concurrency 2.

**Premium-reference study (2026-11-04)**: YouTube Short eSRnuL-fVSE vs Diwali. Measured with scripts/study_motion.py; sheets in study/.
- **Numbers:** reference 2 hard cuts / 57 s vs ours 22. Character residual motion 8.4 vs 2.2 px/f; animated area 52% vs 27%. Camera moving 61% vs 84%, zooming 44% vs 82%.
- **Next-video requirements:**
  - Characters ACT every line physically with props, in continuous action.
  - Poses interpolate (4-8 f, ease + overshoot) with no instant swaps.
  - Constant idle: breathing, head bob, weight shift.
  - Several expression changes per sentence, with in-betweens and nods on stressed words. Every frame different (animation on ones).
  - Calmer camera that holds during acting; place changes by camera travel (fly-through, follow, reveal, whip), not cuts.
  - 3-5 locations, characters big (head 20-30% of frame width).
- Offered the user an animation-layer test before the next video.

**Second reference VS1Z_Q-Klt8 (2026-11-04, the user's "latest work" benchmark; study/ref_VS1Z/)**:
- **Cuts:** 1 real hard cut (f92, a hall wide to the emperor's medium shot). The detector also flagged f1257/f1263, but those are punch-ins inside one set, right after a foreground guard walks past the lens as a natural wipe.
- **Place changes:** about 6-frame crossfades DURING camera motion (f1212, f1306), never a static dissolve.
- **Camera:**
  - more energetic than eSRnuL: moving 77%, zoom 0.27%/f (ours 0.13), roll 30% (ours 12%), p90 speed 10 px/f (ours 4.1).
  - it has a fast/slow rhythm: fly-through into the dragon's mouth, orbits around the vessel, then near-holds while a character talks.
  - ours is a uniform creep (82% zooming at a constant rate). The real rule is purposeful moves with speed contrast, not simply "calmer".
- **Acting:**
  - 6.3 px/f residual motion (ours 2.2), 53% animated area (ours 27%).
  - about 5 expressions per 2 s line, e.g. the guard goes smirk → wink → open mouth → grin.
  - the brows lift over about 8 frames; finger-raise gestures; characters lean on props (the guard's arm on the wall); sweat-drop FX.
  - heads are 20-25% of the frame width.
- **Look:** the same bean-head style and the same moonlit blue + torch-warm palette as ours, so our look already matches. The gap is animation and editing, not rendering.

2026-11-04: all motion and editing rules, plus the render gotchas, were written INTO the skill (SKILL.md "Premium motion rules" and Gotchas; STYLE_BIBLE camera note), as the user asked, so they hold across sessions. The user does NOT want an animation test now.

**Why:** the user prefers shipping the first video now and improving the next one.
