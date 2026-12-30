---
name: feedback-check-once
description: "Check finished work ONCE; if something still looks below the mark, tell the user instead of redoing it; redo only on their say-so"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 418378aa-cbae-4ca2-974d-bc60c8d64c3a
  modified: 2026-11-23T13:39:44.667Z
---

On 2026-11-23, during the Queen animatic build, the user said: "the self-checking loop is something we don't want to get stuck in". The rule:
- After a piece of work is done, check it ONE time.
- If something still looks below the mark, do not redo it. Tell the user first.
- Redo only if they say so.
- "Just be that good that you don't even need to redo": get it right the first time instead of relying on fix loops.

**Why:** self-review loops (render, look, fix, render again) were the biggest usage cost; see [[usage-cost-findings]].

**How to apply:**
- Put this rule into every agent brief: one check pass, then report the weak spots as a list.
- The main thread does the same with renders and stills it receives: one look, then report to the user.
- Fix only a real breakage on the spot (a crash, a black frame, a missing set). Anything about quality or taste goes to the user as a note.

Related: [[feedback-lean-flow]].
