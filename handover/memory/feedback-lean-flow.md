---
name: feedback-lean-flow
description: "User-approved lean flow (2026-11-18): user reviews the picture, cheaper model for research/fact-check/sound/QA, top model for story and code, reuse but each film distinct, voiced animatic before polish"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 11822425-721e-4fd0-9a70-7e150187f8df
  modified: 2026-11-18T15:27:53.857Z
---

On 2026-11-18, after seeing where usage went ([[usage-cost-findings]]), the user chose how the shorts should be made from the 5th short on:
- "I want me to review more": the user reviews the picture; agents must not sit in review loops looking at stills.
- A cheaper model for research, fact-check, sound sync and QA. The top model for "the code, the story, the creativity", the scripts. "I want the quality to be top notch."
- Reuse instead of rebuild ("I actually wanted this"), but "I don't want each and every video to be the same".
- A voiced rough cut before polish.

**Why:** one short was eating 30-40 % of their usage limit, and they want the same or better quality for less.

**How to apply:** follow "Lean production flow" in the cartoon-3d-short skill. The pieces built that day:
- `.claude/agents/short-builder.md` (session model, compacts at 200k), `short-research.md`, `short-sound.md`, `short-qa.md` (all sonnet). They load only in a session started after 2026-11-18.
- `shorts/LIBRARY.md`: the catalog of reusable sets, cast, effects, sounds and tools, with a "used so far" table for the sameness check. Add to it after every delivery.
- `scripts/short_fork.py <from> <to>`: starts a new film without an agent; tested on Birbal (frame-identical copy, gates pass).
- Review path: Remotion Studio on `src/sandboxes/<film>_main/index.tsx` (ready in about 30 s, voice and frame labels) plus half-size `--preview` review renders; the user sends notes as "f1234: ...".

Related: [[feedback-build-turnaround]], [[feedback-hard-cuts]], [[feedback-camera-calmer]], [[feedback-check-once]].
