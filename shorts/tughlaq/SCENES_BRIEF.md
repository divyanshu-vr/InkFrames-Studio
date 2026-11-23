# Tughlaq short: SCENE STAGING brief (shared by the scene agents)

You turn the plan into the film: every line's acting, camera, coins and FX, inside your sequences.
- **The bar:** the premium reference shorts (study/ref_*/; reference C, study/ref_LC8h/NOTES.md, is the most animated).
- **The user's words:** "go full creativity and full power", "go all out with the transitions, camera movement, head and mouth movements".

## Read first
1. `shorts/tughlaq/BRIEF.md`: the engine, rules, sandbox commands and final-message format. The ownership table there is superseded below.
2. `shorts/tughlaq/VISUAL_PLAN.md` **§4 + §4b**: your beats, shot by shot. That is THE spec.
3. `.claude/skills/cartoon-3d-short/SKILL.md` → "Premium motion rules" and "Premium SET look".
4. `shorts/tughlaq/SCRIPT.md`: the words. Timing comes from the REAL voice through `timing.ts` anchors.
5. Watch-equivalent: `study/ref_LC8h/analysis/overview_1fps.jpg`, `horses.jpg`, `transitions.jpg`.

## Ownership (scene pass)
| agent | owns (merged) | shots |
|---|---|---|
| SCENE-A | `scenes/court.ts`, `scenes/village.ts` | 1 court, 2 village |
| SCENE-B | `scenes/classroom.ts`, `scenes/pocket.ts` | 3 classroom, 4 "By lunch" (after the hard cut), 7 pocket |
| SCENE-C | `scenes/fort.ts`, `scenes/punch.ts` | 5 fort, young Sultan; 6 fort "three years later"; 8 punch |

- Everything else belongs to main.
- In your sandbox you MAY edit anything else to test, but only your scene files get merged. Put requests for other files in your report (sets, cast, props, coins, camkit, transit, shots.ts).
- **Transitions between sequences are NOT yours.** A later TRANSITIONS pass builds the moving match-dissolves. You stage the seam objects and leave clean seam windows (see "Seams" below).

## The film
- **Shots:** in `shots.ts` (main): SHOTS, XFADE, BEATS and CUT_LUNCH, all anchored to words. TOTAL = 2126 frames (70.87 s). Real timings come from `words.json` via `at`, `atIn`, `atE`, `atw`, `lineStart`, `lineEnd`.
- **Sets** (merged, with their VIEWS and MARKS):

| set | VIEWS | MARKS | POINTS / hooks |
|---|---|---|---|
| hall | wide, hook_macro, crane_mid, sultan_mcu, reveal, chest, dais → dais_orbit_b → dais_orbit_c, treasurer_mcu, servant_wipe, sultan_fold, fly_out, sky_exit, shafts, ceiling | sultan, sultanEdge (snatch), whisk, treasurer, herald, mint, servantA → servantB (wipe path), guard1-4, court1-6 | anvil, chestInside, motes, coinGap; `chestOpen`, `COIN_PATH`/`coinPathAt`, `hallShafts()` |
| village | lane_low/default, lane_mid, sky_open, sky_high/wide, descent, smith_land, smith_ms, track → track_end, tax, horse, roofs, roofs_back, changer_high, changer_ms, changer_cu, scale_cu, decree, flick, well, pond | smith, smith2-7, helper1-2, farmer, taxman, scribe, trader, merchant, changer (seated y .43), woman1-3, kid1-2, kidPot, wellman, carter, queue1-8 | anvil1-7, forge1-7, crucible1-7, smoke01-07, coinSky/coinMid/coinLand, railA/B (+railLookA/B), decree, decreeCoin, touchstone, avalanche; `balanceTilt(t)`, `balancePanAt(side, t)` |
| school | wide/default, star_cu, teacher_ms, kids → kids_end, board, lunch_wide, lunch_push, window, pocket, canteen_2s, coin_palm, till, flip, canteen_wide | teacher (y .2), scissorsKid, kid1-17 (seated y .42), uncle, canteenKid | bell, starCatch, starPile, paperSnow, slap, till, palm, flipUp, pocket |
| fort | establishing, wide/gate, terrace, terrace_low, doors, over_shoulder, aerial, queue_low, wall_over, heaps_reveal, heaps_top, punch_low, punch_two | sultan, sultanSlump, treasurer, treasurerSmug, treasurerFaint, herald, smithPop, smithClimb, hands1/2, gateGuard1/2, summit, shovel1-3 | HEAPS (anchors; heap mound drawn by coins.heap), heapY, QUEUE + `queueAt(u)`, groundY, `gateOpen`, rainTop, treasure, tomb; `fortSunAz(dx, dz)`. Shot 5's first key gets `sun:{az: fortSunAz(...)}` (low sun behind the queue). |

- **Lights:** hall afternoon, village day (midday), school interior, fort golden → sunset (shots 6 and 8 sunset).

## APIs, as copy-paste references (read the source for details)
**MOTION** (`scenes/anim.ts`, `scenes/kit.ts`, `toon.ts`)
```ts
track(t, keys: ActKey[], base?: Act, beats?: Beat[]): Act        // ActKey {t, a, dur?, snap?}
// Beat kinds: nod browLift hop headShake doubletake shrug squash point eyeroll popup faint faceplant jolt
speechBeats(t0, t1, amp?) / listenBeats(t0, t1, amp?): Beat[]
idle(t, i, "hero"|"extra"); visemeAt(t, talk, k?)
act(out, cam, t, put): Place; handWorld(cam, pl, side?); cardInv(cam, pl, P); cardEyeWorld(cam, pl, side)
release(cam, put, tRel) / catchAt(cam, put, tCatch): {p, t}       // hand-offs to COINS flights
drawHat(p, o, x, y, k?, ang?)                                      // Act.hatOff
// Act fields include expr, pose, side, hold, talk (true | "mime"), turn, tilt, nod, brow, lookAt, from/mix, hatOff ...
```
- About 60 expressions: side_eye, deadpan, scoff, frozen_smile, faint, cradle_awe, evil_grin, sly_wink, puffed, hot_ouch, hmph, eyeroll, bite, talk_smile, dizzy, tongue_out, and all the old ones.
- Visemes come from `public/tughlaq/visemes.json` (the REAL voice).
- Poses and cycles include squat/heels, hammer, scissors, drum, shovel, juggle, arms_folded, announce, coin_up, bite, cradle, faint, popup, slap. `ride` and `sit_cross` are coming.

Example (the treasurer's line):
```ts
const K: ActKey[] = [
  { t: atIn(4,"Your"), a: { expr:"deadpan", talk:true, turn:-0.4, lookAt:SUL_HEAD } },
  { t: atE(4,7), a: { pose:"coin_up", side:-1, hold:"pot" }, dur:10 },
  { t: atIn(4,"cooking"), a: { expr:"talk_smile", tilt:4 } },
  { t: atE(4,-1), a: { talk:false, expr:"smug" } } ];
act(out, cam, t, { who:T.treasurer, p, a: track(t, K, {}, speechBeats(atIn(4,"Your"), atE(4,-1))) });
```

**CAST** (`tcast.ts`, `props.ts`, `animals.ts`)
- Characters, as `T.<id>`: sultan, sultanOld, treasurer, herald, whisk, mint, servant, smith (THE goldsmith forger), farmer, taxman, scribe, trader, merchant, changer, woman, villageKid, teacher, scissorsKid, uncle.
- Crowds: `crowd(i, "court"|"guard"|"village"|"queue"|"class")`. `withLoad(o, null)` removes a queue extra's own load.
- **Props (hold names):**
  - coins: coin, coinSilver, coinGold, coinFan, rupee20, coinCradle, coinCradleGold
  - money and court: balance, touchstone, sack, sackBig, basket, seal, scroll, scrollOpen, ledger, ledgerOpen, baton, whisk, nagara, stick, shield, sword
  - pots and tools: pot, potStack, hammer, die, dies, tongs, shovel, whip, goad, reedPen
  - school and food: scissors, paperStar, goldStar, notebook, redPen, samosa, schoolBag
  - head loads: potHead, potStackHead, basketHead, sackHead
- **Horse:** `horseCue(out, cam, cue)` places the 3D horse (the world already wires the HorseRig); `HORSE_WALK = {period 1.167, speed 1.3}`.

**CAMERA** (`camkit.ts`)
```ts
Key{f,dur,ease?,path?:"line"|"arc"|"turn",fly?}; runKeys(keys,f)
burst(peak) whipEase(ramp) snapEase glide
pushK(f,f0,rate,punch,n,pre=12)            // moves before f0; punch guard
orbit({pivot,r,az,el,f0,dur}) orbitOf(view)
follow(path,{offset|pos,lag,lookLag,r})
crane(a,b,f0,dur,{lift,roll})  whipKey(f,dur,s)
snapZoom(s,f0,{k,n,over,roll}) dutch(s,deg,a,dur)
rack(a,b,f0,dur)  eyeIn(a,pupil,f0,dur,{out,fill,dist})
```
Examples:
- `{f,dur:26,path:"arc",s:orbit({pivot:P,r:3.4,az:[8,-24],el:[1,7],f0,dur:112})}`
- `follow(coin,{offset:[.3,0,3.2],lag:5,lookLag:3,r:.12})`
- `snapZoom(vp(..),f,{k:.6,roll:.087})`
- `crane(a,HIGH,f,74,{lift:1.4,roll:4})`

Also available:
- motion blur switches on automatically for fast moves
- `transit.foreground({a,b,make|kit,path:wipeLens(cam,mid)})` for near-lens wipes (the servant's pots)
- `countCuts` errors when a camera key jumps. NEVER put a jump inside a shot: use `whipKey` or `follow` instead.

**COINS and FX** (`coins.ts`, `fx2.ts`)
```ts
flight(out,{t0,p0,v0|to+t1,spin,end:"catch"|"land"|"vanish"|"fly",catchFace,follow,bounces,metal,d,asHero,trail:true|"gold",speed,until})
flightFrom(out,{t,p,v},opts)  flightPos(o,t)
hero(out,{p,metal,d,face:"cam"|"up"|V3,tilt,spin,flipDeg,back,stamp:{t0},heat:{t0},shimmer:{t0,hold,fade,energy},sx,sy,glow,slot})
rain(out,{c,size,top,rate,t0,t1,floor,ping:[{p}]})   pour(out,{from,to,t0,t1,count,shift})   avalanche(out,{p,t0,dur,r,h,from})
heap(out,{p,r,h,grow:{t0,t1},glow,feed,paper})  heapTop(o,t)   jingle / burst / deflate / coinAt / shed / paperSnow / motes
play(name,{out,cam,t,f},p,opts)
// FX names: sparks impact steam forge smoke ting glint moth sweat dizzy puff hiss shafts streak halo energy energyBurst
//           goldTrail speedLines embers glare haze debris fallDust imprint paperSnow motes
```
- For flights from a hand, pass `v` explicitly: `flightFrom(out, {...release(cam, put, tRel), v:[...]}, {spin:3, d:.12, trail:"gold"})`.
- Heaps: `HEAPS.forEach((h,i)=>heap(out,{...h, grow:{t0:BEATS["4.4"]+.3*i, t1:atE(12,-1)}, glow:1, feed:true}))`.

## Acceptance (per sequence, before you report)
1. **Literal staging.** Every line of your sequences is staged exactly as VISUAL_PLAN §4/§4b says (or better), and every joke reads.
2. **Acting:**
   - Every character on screen acts all the time: idle, at least 3 expression changes per sentence, nods and brow beats on stressed words, mouths on dialogue.
   - Lip-sync lines use `talk:true`: the treasurer (line 4b), the Sultan (11b), the teacher (10a). Use "mime" where the plan says a character announces or speaks along.
   - Heroes are big in dialogue shots: head width 20-30 % of the frame.
3. **Camera:**
   - Purposeful moves with speed contrast: fast moves at travel moments, near-holds while people act.
   - Rolls on drama.
   - NO hidden jumps inside shots (countCuts must stay quiet for your shots).
4. **Captions:** caption text sits in the 60-72 % band of frame height. Keep faces and key action above about 58 %.
5. **Measure:** render your shots' range at scale 0.5 with `scripts/tughlaq_render.py --range a-b` (see its header) into `out/tughlaq/<you>/`. Run `./.venv/Scripts/python.exe scripts/study_motion.py <mp4> <dir>`. Targets: `anim_p90_px.median ≥ 8`, `animated_area_pct_median ≥ 45`, 0 hard cuts inside shots.
6. **Look:** check sheets and strips with the Read tool. Fix anything stiff, unreadable, off-model, jittery, empty-looking, or with props clipping through bodies or sets. Check the skill's readability traps.
7. **Determinism:** no `Math.random()`.

## Seams (stage the objects; the TRANSITIONS pass does the dissolves later)
For about the first and last 15 frames of each shot next to a dissolve, keep the camera moving smoothly in the stated direction (no holds, no jumps), and stage the seam object exactly as described:

| # | out of → into | seam object staging |
|---|---|---|
| ① | 1 court → 2 village (sky to sky) | **Court end** (line 5b "Then something weird happens"): the Sultan flicks the copper coin up; it flies along `COIN_PATH`/`coinPathAt` out between the pillars into bright sky; the camera follows it up (fly_out → sky_exit). **Village start** (line 6): the coin falls from `coinSky` → `coinMid` → `coinLand` into the goldsmith's palm; camera `sky_open` → `descent` → `smith_land`. |
| ② | 2 village → 3 classroom (EYE MATCH) | **Village end** (line 9b, "...because he said so"): the money changer squints at the dull copper coin; the camera pushes toward his EYE (use `eyeOpen(put)` during the push, keep him unsquashed). **Classroom start** (line 10a): a ROUND gold star sticker spinning between the teacher's fingers at `starCatch`, camera close on it then pulling back. The pass will lock pupil → sticker. |
| ③ | 4 "By lunch" → 5 fort (falling objects) | **Classroom end** (line 10b end): kids throw paper stars up; they flutter DOWN filling the frame (`paperSnow`). **Fort start** (line 11a "Three"): copper coins RAIN down (`rain` from `rainTop`) onto the young Sultan slumped on the terrace (`sultanSlump`); the camera tilts down with the rain. |
| ④ | 6 fort → 7 pocket (fill) | **Fort end** (line 12b "...as tall as hills"): the camera dives INTO a copper heap until coins fill the frame. **Pocket start** (line 13): coins jingle in the scissors kid's hand coming out of his uniform pocket (`pocket` point); the camera pulls back to the canteen two-shot. |
| ⑤ | 7 pocket → 8 punch (lock) | **Pocket end** (line 13b "...of twenty rupees of metal."): the uncle flips the deflated ₹20 coin up at `flipUp`; it spins toward the lens. **Punch start** (line 14a): a copper token spinning down into the Sultan's raised palm at sunset (fort terrace, `punch_low`). |

Inside the fort (SCENE-C), shots 5 → 6 are a same-set TIME dissolve on "years later". The camera holds on the Sultan; shot 5 is the young Sultan in golden light, shot 6 is `T.sultanOld` in sunset light (a cobweb on the bolster, a pigeon on his turban). Keep the same camera path across both shots so the pass can blend them.

## Final message (≤300 words)
- what each shot now does
- the study_motion numbers
- the best strip and sheet paths
- requests for other owners
- known issues
