# Round 2 notes: requests from the round 1 specialists to the SCENE agents
Read with BRIEF.md, ROLES.md and VISUAL_PLAN.md. Main adds to this file as each specialist reports back.

## From CAST (merged 2026-11-08, backup/rockets_20261108_053045_cast)
Evidence: out/rockets/cast/final_{C1,P1,B1,B2,X2,E}.png (C = full figures, P = poses with props, B = face busts, X = crowd kinds, E = elephant).
- **Replace the foundation placeholders** with the real props (registerHold in props.ts):
  - stick/baton → rocketStaff (marching, head down) or rocketFire (firing, head up);
  - sword → swordRocket (the hook's tube lashed to a sword; k = lashing progress);
  - scrollOpen → letter (Hyder), letterPencil (Key), plans (Congreve). scrollOpen shows fake script, so never use it.
- **Other props:** slowMatch (ember), spyglass, teaCup, kerchiefSword (Baillie's surrender), parasol, mysoreTube (Congreve's jewel), brush (painter), matchlock, brownBess, phone, ankus, palmFan.
- **Baillie's bite pose needs `hold: null`**: otherwise the held coin reads as a monocle.
- **Stage Hyder through `elephantCue`**: elephant, howdah and crimson parasol, with Hyder layered between the body and the near wall and the mahout on the neck. The elephant is a 2D side-view card only, so keep it broadside to the camera (the calm camera's pushes and drifts suit this).
- **Hats** (Outfit.hat): hyderTurban, featherBonnet, tricorn, bicorne, bandage, sepoyTurban, topper, roundHat.
- **New ids:** infantry, parasolBearer, cavalry, grenadier, gunner, bearer, rnOfficer, painter, keyRain.
- **Gag helper:** flushed(c, k) is a temporary sunburn.
- **Crowd kinds:** cavalry, gunner, rn, lady (the women for the Diwali thought bubble).
- **Animals:** bullockCue (gun teams), HorseCue (coat/cloth: bay/white/dark).
- **Faces:** all cream, drawing frozen. Hyder keeps the standard brows (the face system is frozen).
- **Ten-foot staffs (merged 2026-11-08, backup/rockets_20261108_055804_cast):**
  - Wrap every rocket man in `staffCard(act(...))`. The card grows taller (and wider behind the man for rocketFire), so the staff stands about 1.95x the figure height and the firing rocket is about 1.8x long. Non-holders are unchanged.
  - `hook.ts` still uses `hold: "stick"` (spear length): switch it to rocketStaff.
  - Without staffCard, rocketFire is short (but it no longer clips).
  - Pennants stream backward in profile.
  - Evidence: out/rockets/cast/staff_{sheet,file,fire}.png and staff_w_*_crop.png (3D).

## From SETS-PLAIN (merged 2026-11-08, backup/rockets_20261108_060217_plain)
Evidence: out/rockets/plain/best_sheet_a.jpg, f7_f075.jpg (hook at 2.5 s: gopuram, parasol elephant and scarlet columns on screen), f6_*.jpg, L_*.jpg (other lights). Sandbox stills show brown faces only because that sandbox predated the CAST merge; main renders cream (out/rockets/main/m1_*.jpg).
- **New VIEWS:** spyglass, gopuram_tele, camp_wide, avenue, village, square_wide, army_wide.
- **New MARKS:** parasol, bearer3, bearer4.
- **New POINTS:** elephant2, drumElephant, standardElephant, camel1-2, teaTable, followersFire, nightLaunchA/B, gopuram2-3, shamiana, shrine, village, tank, rise, avenueN/S, campCentre, army, tumbril{1,2}{Body,Lid,WheelA,WheelB}, gun1-4.
- **Hyder's elephant:** the plain's stand-in elephant switches OFF in main, because CAST registers ANIMALS.elephant. SCENE-A MUST draw `elephantCue` at POINTS.elephant in shots 1-5 and 18. It faces east (−x) and the howdah seat is 3.1 m above the point. Seat Hyder; the hyder_cu view frames his seated eyes.
- **Shot 6 night volley:** launches from POINTS.nightLaunchA/B.
- **Tumbrils:** they swap to wrecks at "blow" +0.05 s (cart 1) and +0.35 s (cart 2). FX was told to line up its blasts.
- **Far soldiers** pick rocketStaff and brownBess automatically (heldNames()).
- **Lights:** morning, night, dawn and stadium were re-tuned. If a still comes out white under GPU load, re-render it; it is not a scene bug.

## From MOTION (merged 2026-11-08, backup/rockets_20261108_060609_motion)
Evidence: out/rockets/motion/p3_page0-2.png (poses), clip4/test.mp4. Face sheets are pixel-identical to the baseline, and visemes.json is bit-identical.
- **Poses** (API in the scenes/anim.ts header):
  - lash, light, fire, shoulder, spyglass, kneeslap, sip, flag, heart, grip, scribble;
  - profile: sideMode "stoop", sideArm "shoulder"/"fire";
  - `bite` with no prop is nail-biting; `flick` with no prop shows two fingers.
  - Poses read each prop's tip, so the ember lands on the fuse and the hand follows the pencil.
- **Act:** rate (cycles/s), freeze (the cheer that freezes), laugh (a laughing face shakes the body). Keys that change only k now ease instead of jumping.
- **Kit:** Put.pad for long props; tipWorld() gives a prop tip's world position (FX can spawn sparks there).
- **SCENE-A:** restage camp.ts on MotionLab's `stageTest` pattern (src/videos/rockets_motion/MotionLab.tsx; a review tool that is not merged, so read it there). The placeholder camp.ts measured anim p90 2.24 / area 25.8 %; MotionLab reached 6.79 / 44.3 %.
- **SCENE-B:** Baillie uses pose `flag` + prop `kerchiefSword` + Put.pad 160.
- **Follow-ups in progress:** hi-res cards for close-ups (the hook macro was soft at 1.6 m; MOTION) and the cup/saucer split for `sip` (CAST).

## From SETS-WORLD (merged 2026-11-08, backup/rockets_20261108_060858_world)
Evidence: out/rockets/world/fin_*.jpg (every VIEW), fin_sheet_*.jpg, fin2_*.jpg, sea_vs_lab.jpg (the approved sea look is intact).
- **Lights:** shots.ts (main) already uses w_chart (11, 13), w_kitchen (12), w_overcast (15) and w_stadium (17b).
- **New VIEWS:**
  - chart: paper_close, tube_end, study
  - kitchen: lid, paper
  - seringa: breach
  - sea: boat, hoist, roads
  - woolwich: lab_ext
  - mchenry: key, fort_night, flag, fort_dawn
  - stadium: flag_close
- **MARKS:** sea boat1-4, boatSteer.
- **POINTS:**
  - chart: gauges, bars, cap, nozzle
  - kitchen: steam, paperBurst
  - sea: masula, fortStGeorge
  - mchenry: flagTop, sloop, keyFace
- **Exports:** CHART_CUE, KITCHEN_CUE and SERINGA_CUE (the sets animate themselves on words), ironRocketAt, masulaPoseAt / masulaPoint, keyAt.
- **Scenes:** DROP the placeholder cards drawChart, drawCooker, drawCrate and drawFlag15.
- **Shape match:** chart VIEWS.tube_end → kitchen VIEWS.lid (both seen from 35° above). A WORLD fix to make the tube end read as iron is in progress.
- **Framing:**
  - 17a: frame with mchenry VIEWS.flag.
  - 14b: the `hoist` view reads the crate best.
- **SCENE-B decides:** the paper rocket currently bursts on "pressure", just as the shape-match push starts; CHART_CUE.burst can move earlier.
- **FX:** the McHenry salvo in sea/nightfx.ts is a placeholder; FX's salvo replaces it.
- **WORLD round 1b in progress:** the Woolwich lab_ext (a giant flat sail blocks it), the stadium crowd (flat silhouettes → CAST fan cards in the `heart` pose) and the iron tube end.
- **Render time:** sea and McHenry stills take 10-30 s each at 0.5.

## From CAST, the tea split (merged 2026-11-08, backup/rockets_20261108_061530_cast)
- The officer's sip: `a: { pose: "sip", hold: "teaCup", hold2: "saucer", k: 0..1 }`. The hand grips the handle, the cup tilts at the lips and the pinky lifts on the way up; the saucer stays at the chest.
- For one-handed poses use `"teaSet"` (cup on saucer).
- Evidence: out/rockets/cast/sip_sheet.png and sip_w_*_crop.png.

## From CAMERA (merged 2026-11-08, backup/rockets_20261108_061413_camera)
Evidence: out/rockets/camera/{clip/accept.mp4, shape_match_sheet.jpg, review/review.mp4, study_*}. Tool: `node scripts/rockets_camstudy.mjs` gives study_motion's camera numbers from camAt in node, with no GPU, calibrated against a real render.
- **Rates mean what study_motion measures:** hold .04, zoom .18, push .35 %/f.
- **Motion blur** is off unless Cam.blur is set.
- **DRAMA warnings:** whip, snap, orbit and dutch log one; don't use them.
- **countCuts** warns past 40 px/f or 12 %/f.
- **shotkit:**
  - push(v, f0, rate, slide): dolly + lens zoom, with a 1.2 px/f wander that alternates side per shot
  - hold, drift, move / pull keys
  - reveal(a, b, f0, dur): the hook's pull-back
  - rise(a, b, f0, dur, lift): the crane
  - trail(path, {from|chase, k}): a calm follow
  - ride(SEA, view, f0) / float(view, f0, sea): swell roll + heave from the PURE swellAt sampler
- **SHAPE MATCH** is registered into shot 12. Its lens lands within 3 mm of WORLD's chart tube_end and kitchen lid views. CAMERA's stand-in props switch themselves off when the real sets are present (they are, in main).
- **SCENE-B:**
  - Shot 10's 14-frame move peaks at 115 px/f: use pull(…, 26) (a 26-frame glide).
  - The chart's approach into the tube end starts at about f1321 ("can only"); the dissolve is f1361-1367 and the cooker whistle is about f1400. The paper rocket's burst must stay VISIBLE and land on a word: either finish it before the approach (CHART_CUE.burst earlier, e.g. on "hold so much") or start the approach after it, keeping peaks ≤ 25 px/f. SCENE-B decides with WORLD's CHART_CUE.
- **SCENE-C:** scenes/voyage.ts still calls sea/seaworld.ts `swellRoll`, which reads the ocean's shared per-frame wave state, so the camera would depend on render order (chunk boundaries in parallel renders). Use shotkit's `ride` / `float` instead.
- **FX** was told to ramp every light pop over 3 or more frames. CAMERA's review counted 5 extra "cuts" at 715, 1088, 2095, 2111 and 2133, all placeholder-FX flashes.
- **Main:** rockets_render.py's blank check now skips the caption band and the HUD (white frames under captions used to slip through). Done 2026-11-08.
- **Numbers so far** (flat stand-in sets): 0.87 px/f, zoom 0.104 %/f, against the reference's 1.19 / 0.18. Camera only: 0.95 / 0.145. Real sets and acting raise the measured motion; recheck at review.

## SETS-WORLD round 1b (merged 2026-11-08 06:23, backup/rockets_20261108_062300_world)
- **chart tube_end:** a dull iron cap with lip and boss, coir lashing. It matches the kitchen lid's angle, size and position (out/rockets/world/shape_match.jpg).
- **Stadium:** the north stand's near and mid rows are CAST fan cards (about 74 % `heart`, some with phones up); far rows are a dense instanced crowd; the stands are front-lit.
- **Woolwich lab_ext:** the barge is gone; the brick lab sits on a grey-green Thames (wherries, posts, river stairs).
- SCENE-B and SCENE-C were told to sync.

## From FX-ROCKETS (merged 2026-11-08 06:25, backup/rockets_20261108_062530_fx)
Evidence: out/rockets/fx/FX_best8.jpg, FX_demo_sheet.jpg, demo_clip.mp4, perf/perf.txt (a 300-rocket volley takes 1.04 s per frame at 1080x1920), cutcheck_*/study (the flagged light pops now measure 0 cuts).
- **Paths:** arcPath(a,b,t0,dur,h,wobble,seed), corkPath(a,b,t0,dur,{kind,short}), skipPath(a,dir,t0,{hops,len,speed}), flopPath(from,land,t0), customPath(f,{t0,t1}); target(path) feeds the camera follow.
- **Draw:** rocket(out,cam,t,path,{style: mysore|pyro|congreve, morph:{t0}, body}), volley, ladder({one,fifty,hundreds}), flop, salvo({from,dir,t0,period}), glareSky/glareRain, pyro, whiteout, whistle({t0,n,count}), paperBurst.
- **Plain set:** tumbrilBlast(out,cam,t,{p,swap,body,lid,wheels}) with swap = "blow" +0.05 / +0.35 (the flash covers the wreck swap); muzzle(…,gunN,…,{from:squareCentre}); shot 6 volley from [nightLaunchA, nightLaunchB]; fuse() at MOTION's tipWorld().
- **fx2:** cutaway(out,p,t,{kind: paper|iron, t0, tSplit, tGo}), gauge.
- **OVERLAP rule (main):** WORLD's CHART_CUE and KITCHEN_CUE animate the chart and kitchen hardware themselves, and FX's cutaway/gauge/whistle/paperBurst can draw the same beats. Use ONE source per element. Prefer WORLD's 3D stage and props; FX adds the arrows, particles and the ×3 counter. SCENE-B decides and reports.
- **Whiteout (10 → 11):** keep peak luma at about 245 or below, or keep some texture. rockets_render.py rejects flat white frames (mean > 250, std < 1.5) as lost-GPU frames.
- **Smoke puffs** are opaque and shrink within about 1.6 m of the lens: keep trails to one side of chase cameras.
- **McHenry salvo:** WORLD is retiring the set's built-in placeholder salvo in sea/nightfx.ts (the rain stays), so only FX's salvo fires.
- All three scene agents were told to sync on 2026-11-08 06:27.
