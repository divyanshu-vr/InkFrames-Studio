---
name: usage-cost-findings
description: Measured where usage goes per short (2026-11-18); 2/3 is agents re-reading huge contexts; polish/acting loop is 56 %; levers ranked
metadata:
  node_type: memory
  type: project
  originSessionId: 11822425-721e-4fd0-9a70-7e150187f8df
  modified: 2026-11-18T14:50:26.406Z
---

On 2026-11-18 the user asked how to cut usage (one short eats 30-40 % of their limit) at the same quality. I measured the session logs (the `usage` fields in the session `.jsonl` and `subagents/*.jsonl`, deduped by message id, weighted input 1 / cache write 2 / cache read 0.1 / output 5).

**Birbal (24 transcripts, 3,747 model calls):**
- 66 % of usage was cache reads, i.e. re-reading the context on every step. Mean context per call was 414k tokens; agents start at about 40k and grow to 550-800k. Output (writing and thinking) was only 13 %.
- By phase: polish and scene acting 56 %; engine fork, sets blocking, cast, FX and motion 24.5 %; main thread 9 %; research and script 6 %; sound 4 %; QA under 1 %.
- Biggest single agent: court set polish, 13.6 % (523 calls). The court (blocking, polish and scenes) was about 26 % and was reworked twice from user notes, then partly cut in v2.4.
- The four earlier shorts show the same pattern (69 % cache reads; scene-staging agents on top).

**Why:** cost is roughly steps × context size, so a long agent costs about the square of its length. Rendering itself costs no usage; the agent looking at stills and re-reading its context does.

**How to apply (adopted 2026-11-18, see [[feedback-lean-flow]]):**
- Keep agents short: 2-3 shots each, hand off to a fresh agent at about 120 steps or 200k context with a short note. Capping context at 150k would have cut context reading to 35 % of actual.
- Let the user review in Remotion Studio (`npm run dev`, live preview, never used so far) and send notes with frame numbers; agents check one contact sheet per shot, not dozens of stills.
- Reuse one engine plus a library of sets and cast across shorts instead of forking and rebuilding per video.
- Get a voiced animatic approved before polish, so story-logic notes (like v2.4) land before the expensive phase.
- Use a cheaper model for research, fact-check, sound sync and QA; keep scripts quiet (Bash returned 8.3M chars).

Videohub (github.com/TensaikunYT/Videohub): a local review studio where a film is a plain web page with `window.renderOut(t)`; not a drop-in for Remotion. Its useful ideas are draw-on-frame notes and re-rendering only changed 2 s chunks. I read only its README and contract, never ran it.

Related: [[feedback-build-turnaround]], [[birbal-short-project]], [[user-indian-mythology-shorts]].
