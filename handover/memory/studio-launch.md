---
name: studio-launch
description: "2026-11-23 user is launching InkFrames Studio (client videos + own channel); repo on GitHub (private, LFS); plan doc on claude.ai; parallel-work rules"
metadata:
  node_type: memory
  type: project
  originSessionId: d485af4d-6436-4eb8-a1bd-caa31931171c
  modified: 2026-11-23T12:58:50.692Z
---

On 2026-11-23 the user decided to turn the shorts work into a studio: videos for clients (their scripts, websites), not only the stickman/cartoon style, while the channel's own shorts (queen, in progress) continue in parallel.

- Repo: github.com/divyanshu-vr/InkFrames-Studio (private), the existing `d:\Coding\video recording` folder put under git in place (branch main). Media (glb, wav, mp3, png, jpg, hdr, ttf...) in Git LFS; LF line endings. Not in git: out/, remotion-tmp/, backup/, assets/, study/, shorts/*/refs/, audio stems + mix.wav, voice/work/. README.md has setup, the per-project folders and the parallel rules; requirements.txt = .venv freeze.
- Plan doc: "Ink Frames Studio: launch plan", https://claude.ai/artifact/XrtVM64wnLq8XsRyEEg3HT (offers, 5-gate client process, usage levers, pricing by measured cost, hosting, licences, 30-day checklist, open questions).
- Offers proposed: (1) cartoon story explainer (current style), (2) motion-graphics explainer template for websites/SaaS (cheap once templated). Third style only on client demand.

**Why:** the user's cap is the usage limit (one short = 30-40 % of it), so scale comes from cheaper videos (templates), not more parallel sessions. See [[usage-cost-findings]], [[feedback-lean-flow]].

**How to apply:** one session per project, editing only that project's folders; shared files (src/Root.tsx, package.json, shorts/LIBRARY.md, shared voice scripts, .claude/) one editor at a time; commit only own paths (`git add src/videos/<n> src/sandboxes/<n>_main public/<n> shorts/<n> scripts/<n>*`), never `git add -A` while another project is mid-work; commit at each gate; one GPU render queue. Open questions from the user still unanswered: first client type, what "hosting" means, founder roles, brand name.

**Showreel (offer 1), 2026-11-23:** in `studio/` (git-ignored work area; user asked to keep studio work out of git and not touch the repo). `studio/showreel/` has its README, reel.json cut list, clean caption-free clips rendered from the 4 finals (render entry bundles only the finished films; clips take the queen GPU lock), original music by the sound agent (audio/showreel_music.py), Remotion reel; v1 = studio/showreel/out/inkframes_showreel_v1.mp4 (65 s 9:16). User's steer: rockets + Diwali shorts "blew up" (3M+ views) so they lead; Tughlaq had the most animation work, so it gets a block as "our most animated short". Offer-2 (motion graphics) showreel is a SEPARATE later job, not to be merged in.

**2026-11-23 update:** view counts from the user: Diwali 3.3M, Rockets 1.7M (5M+ combined), Tughlaq 65.8K, Birbal 36.8K. Show counts only for the two hits; user does NOT want tags like "most animated" or "newest" (they go stale) — the reel is a plain showcase. Reel v2 = studio/showreel/out/inkframes_showreel_v2.mp4 (updated music track approved). Client brochure: Slides artifact "Ink Frames Studio brochure" https://claude.ai/artifact/4kiv6ZrUBysSq5Ar1MPcNz (10 slides, both offers; files in studio/brochure/deck). No studio email yet; placeholders in it: [studio email], [number], [link], turnaround days, prices.
