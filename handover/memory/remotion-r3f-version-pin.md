---
name: remotion-r3f-version-pin
description: Cartoon-short Remotion project must stay on React 18 / @react-three/fiber 8 / @react-three/postprocessing 2.x — the React 19 stack renders blank frames
metadata:
  node_type: memory
  type: project
  originSessionId: 6ea80a2d-be8c-43ae-bfc1-a460f8f0b0b1
  modified: 2026-11-03T16:23:12.710Z
---

The Remotion project in D:\Coding\video recording (skill `cartoon-3d-short`, installed project-level in `.claude/skills/`) is pinned to react 18, @react-three/fiber 8, @react-three/postprocessing 2.19.x (remotion 4.0.540, three 0.187).

**Why:** On 2026-11-03, with react 19 + fiber 9 + @react-three/postprocessing 3.x, every BridgeShort frame came out as just the `#cfe3f2` background: EffectComposer drew nothing, with no errors. Plain ThreeCanvas worked. Downgrading fixed it.

**Full-render lessons (2026-11-03):**
- fiber v8 sets `obj.dispose = null` on `<primitive dispose={null}>`. Cleanup must therefore call `Class.prototype.dispose.call(obj)`.
- Mounting a ThreeCanvas per crossfade leaks WebGL contexts. Chrome's limit then kills the render (shader VALIDATE_STATUS false, then `new WebGLRenderer` throws). Keep 2 canvases (base + overlay) permanently mounted.
- Render at `--concurrency=2` on this laptop (about 3 fps at 1080x1920).

**How to apply:** Don't "upgrade" these packages. If frames come out blank, check this first. Render temp: set REMOTION_TMP / TEMP to `D:/Coding/video recording/remotion-tmp` (C: is small). Python: use the project venv `.venv\Scripts\python.exe` (3.12, numpy/scipy/Pillow installed). Bare `python`/`python3` hit the Store "not found" alias; `python3.12` works but has no packages. The Kenney CC0 .glb props in public/bridge/kenney/ were missing at setup.
