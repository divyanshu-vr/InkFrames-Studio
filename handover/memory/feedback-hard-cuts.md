---
name: feedback-hard-cuts
description: "User wants at most 4 hard cuts per short; transitions should be continuous camera moves / dissolves (style bible), and they want to watch the full render before changes"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-23T16:04:37.500Z
---

**Hard cuts:** keep them to **4 per video at most**. Transitions should follow the reference style bible: continuous camera moves (follow an object, whip pan, fly-through), and a 6–8 frame dissolve only when the place changes.

**Why:** on 2026-11-03 the user noticed the Diwali verification stills had many hard cuts. They pointed to STYLE_BIBLE.md ("Hard cuts almost never: 0-1 per video") and motion.md. The Diwali timeline then had 20 hard cuts + 12 crossfades. That came from following motion.md's bridge-era advice to turn big reframes into cuts.

**How to apply:**
- Design camera plans as continuous moves through each scene.
- Count hard cuts (in-shot `cut: true` keys + shot boundaries without XFADE/flash) before any render the user sees.
- The user also asked to see the whole video rendered before deciding on changes. Ask before restructuring their edit.
- **Never swap a camera move the user asked for for a cut (2026-11-23, Queen short).** The user asked for the camera to "rotate 180 degrees" to Phalke's back. I made it a reverse-angle hard cut to protect the calm-camera limits, and the user objected: "there should be no cuts, it should smoothly rotate". When the user directs a move (an orbit, a pan, "from their seat to their seat"), build that move. Give it its own speed exception for that shot only, and keep the calm limits everywhere else. If the move looks risky, say so; never quietly substitute something else.

Related: [[diwali-short-project]].
