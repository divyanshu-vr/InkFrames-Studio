# InkFrames Studio

Animated explainers and story shorts, rendered with Remotion (React 18) + three.js.
Studio plan (offers, client process, pricing): see the "Ink Frames Studio: launch plan" doc.

## Setup on a new machine

```sh
git lfs install
git clone https://github.com/divyanshu-vr/InkFrames-Studio.git
cd InkFrames-Studio
npm ci
python -m venv .venv && ./.venv/Scripts/pip install -r requirements.txt   # sound, voice and QA tools
npm run dev            # Remotion Studio
```

Keep the React 18 / @react-three/fiber 8 / postprocessing 2 pins: the React 19 stack renders blank.

## One project = its own folders

Every film or client job owns exactly these, named with one lower-case word (`queen`, `acmepromo`):

| Folder | Holds |
| --- | --- |
| `src/videos/<name>/` | the film's engine copy: sets, cast, scenes, shot table, words |
| `src/sandboxes/<name>_main/` | light entry for stills, Studio and renders |
| `public/<name>/` | models, HDRIs, fonts, voice.wav, visemes.json |
| `shorts/<name>/` | script, visual plan, research, storyboards, audio and voice sources, tools |
| `scripts/<name>*` | the film's render, still and check scripts |

Start a new project from the newest finished film, never from scratch:

```sh
./.venv/Scripts/python.exe scripts/short_fork.py birbal <name>
```

Reusable sets, cast, poses, effects and sounds are listed in `shorts/LIBRARY.md`. Look there before building anything.

## Working on several projects at once

Projects don't collide because each one only touches its own folders. The rules:

1. **Stay in your folders.** A session working on `<name>` edits only that project's folders.
2. **Shared files have one editor at a time:** `src/Root.tsx`, `src/index.ts`, `package.json`, `shorts/LIBRARY.md`,
   the shared voice tools in `scripts/`, `.claude/`. Change them in a small commit of their own, and say so to whoever else is working.
3. **Commit only your own paths:** `git add src/videos/<name> src/sandboxes/<name>_main public/<name> shorts/<name> scripts/<name>*`.
   Avoid `git add -A` while another project is mid-work in the same folder.
4. **Commit at every gate** (script, animatic, review, final) with a message like `queen: animatic v2`.
5. **One GPU render queue.** Never run two full renders at once on one machine; queue them or render overnight.
6. **A second person or machine** clones the repo and works on a branch `<name>`; merge to `main` at delivery.

## What is not in git

- `out/`, `remotion-tmp/`: renders and temp. Finals go to the client delivery drive.
- `assets/`: raw downloads (Kenney kits etc.); re-download from the source.
- `study/`, `shorts/*/refs/`: third-party reference videos and images, kept local only.
- `shorts/*/audio/stem_*.wav`, `mix.wav`, `shorts/*/voice/work/`: rebuilt by the sound and voice scripts.

Media that renders need (models, wav, mp3, images, fonts) is stored with Git LFS (see `.gitattributes`).

## Projects

| Project | Kind | Status |
| --- | --- | --- |
| bridge | own channel | delivered |
| diwali | own channel | delivered |
| tughlaq | own channel | delivered |
| rockets | own channel | delivered |
| birbal | own channel | delivered (base engine) |
| colachel | own channel | shelved (ship and ocean lab kept) |
| queen | own channel | in progress |
