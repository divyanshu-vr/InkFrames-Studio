---
name: feedback-polyhaven-first
description: Textures are fetched from polyhaven.com/textures first; generate our own only when nothing there fits
metadata:
  type: feedback
---

User rule (2026-12-30): for textures, first fetch from https://polyhaven.com/textures; only if no fitting texture is found, generate one ourselves.

**Why:** the photographed ones look better and it saves tokens.
**How to apply:** `scripts/cine_fetch.py search|get` (rule written into the `cinematic-short` skill, LOOK.md). Downloads of textures from this site are approved; other sites and models/HDRIs were not mentioned. Related: [[series-shift]], [[feedback-lean-flow]].
