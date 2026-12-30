# Where the work stands (2026-12-30)

This folder is personal to the owner (notes and open work). The studio runs without it: leave it out of any copy given to someone else.

## In progress: real sound for the proof film "The Lantern"

Rules: `.claude/skills/cinematic-short/references/SOUND.md`. Goal: replace the sounds that fail the ears, write a NEW film file, leave `lantern.mp4` as it is, check once, report the numbers.

Our code-made sounds, each alone (z; 2.5 is the pass mark): whistle 5.0, crickets 3.8 pass. Fail: crush 2.4, cloth 2.1, rails 1.8, kid_pant 1.8, man_breath 1.6, gasp 1.4, flame 1.4, train 1.3, wind 1.1, kid_run 0.8, paper 0.6, boots 0.3, knob 0.3, handle -1.3.

Best Openverse recordings so far (public domain). Search the same words again first, `keep` needs that search in its cache:

| Sound | Search words | Id | Best part (s) | z |
|---|---|---|---|---|
| train | steam train passing | 43880dff | 25.0-30.0 | 5.4 |
| whistle | steam train whistle | fbe3ffaf | 10.0-15.0 | 5.6 |
| kid_pant | panting breath | ce3fb4be | 2.4-4.3 | 6.3 |
| man_breath | panting breath | 6187128f | 2.1-6.4 | 6.1 |

Not heard yet: `barefoot running`, `paper crumple`, `cloth rustle`, `boots footsteps stone`. Not searched yet: gasp, flame, wind, rails, knob, handle.

`sounds.py keep`, putting shelf sounds into `sound.py`, and `hear_film.py` on a whole film have not been run yet.

## Not on GitHub, only on the old computer

Finished films (`out/<film>/final/*_2k.mp4`, `out/cine/final/lantern.mp4`), `studio/`, `study/`, `assets/`, `shorts/*/refs/`.

## Waiting for the owner

- The verdict on "The Lantern" and whether its blacks should be deeper.
- Which event the first series covers.
- On the new Linux computer: does `bash setup.sh` name the NVIDIA card on the test picture line? This could not be tested before the move (the test system had no access to a card). If it fails, read `out/setup_angle-egl.log` and `out/setup_vulkan.log`.
