---
name: fast-gpu-chrome
description: Remotion's Chrome renders on the slow Intel graphics chip unless started with --force_high_performance_gpu; only the cine tools do this so far
metadata:
  node_type: memory
  type: reference
  originSessionId: 252b7ab3-e289-4e24-80ee-c8c44de9ac5f
---

Found 2026-12-30 on the user's laptop (Intel UHD + RTX 3050 6 GB): every Remotion render had been running on the Intel chip. The start switch `--force_high_performance_gpu`, added by patching `child_process.spawn` in `scripts/cine_gpu.mjs`, moves it to the RTX (stills 4-10x faster). No Windows setting was changed.

- The older films' tools (queen, birbal, rockets, ...) still use the slow chip. The user has been told / not yet decided whether to switch them.
- Check which chip is used with the `WEBGL_debug_renderer_info` renderer string (CineSheet prints it).
- A 2D canvas that feeds a WebGL texture needs `getContext("2d", { willReadFrequently: true })`; otherwise each upload costs about 100 ms (draw on GPU, read back, upload again).
- More Remotion tabs do not help the cinematic engine.

Related: [[feedback-build-turnaround]], [[usage-cost-findings]].
