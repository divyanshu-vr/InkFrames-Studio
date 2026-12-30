// The film's shot list (owned by main): one shot = one stretch of ONE set under ONE light, anchored to the canonical
// script's words (timing.ts), plus what happens at every shot boundary. PURE (imports timing.ts and types only):
// scripts/queen-meta.mjs exports it for QA (shots.json) and the sound pass without a browser.
//
// SHOT IDS = THE VISUAL_PLAN NUMBERS (shorts/queen/VISUAL_PLAN.md §7, v1.4). Plan shots that change light inside are
// split, and the parts get the plan number + 0.1 / 0.2 for a / b:
//   12.1 "12a" YARD morning (the two sit down on the bench)   12.2 "12b" YARD late afternoon (time dissolve: the cups)
// Ids are plain numbers everywhere (CAMS[12.2], shotById(12.1)); never index SHOTS by id. Use shotByLabel("12b").
//
// v1.4 (the user's animatic notes, 2026-11-23):
//   - 11-13 is ONE continuous take, no crossfade: the father walks straight up to Phalke and talks to his face (11),
//     the two sit down on the bench together (12a), the cups stack up (12b, a time dissolve on the same moving camera),
//     and the camera DRIFTS from the bench to the queen's throne, where the barber and the queen still are, landing on
//     the hook's own framing for the swipe on "Off" (13); on "The camera rolls" it pulls back to the rectangle framing
//     for MATCH 2. The first transition after 10 is MATCH 2 into the hall.
//   - 4-6, the lane, ONE continuous take, NO CUT (the user, 2026-11-23: "there should be no cuts, it should smoothly
//     rotate"): women in the windows close their own shutters as Phalke walks up toward us (4); as he arrives, the
//     camera ORBITS smoothly 180 degrees round him to his back (5, move "orbit"), revealing the dancing girls at their
//     ground-floor doorway on "dancing girls"; on "Phalke is already married" his WIFE WALKS IN beside him, clearly
//     judging him (6).
//
// EVERY BOUNDARY IS ONE OF SIX THINGS (VISUAL_PLAN §6; the user's rules: calm camera, at most 4 hard cuts):
//   cut    a HARD CUT. Exactly 2: into 4 ("But back then", yard -> lane) and into 16 ("Wait, what?", hall -> strip);
//          each lands 2 f before its word. The budget is 4 (camkit CALM_LIMITS.cuts).
//   cross  an 8 f crossfade on two moving cameras, in the pause between lines: 6->7 (lane -> tea), 10->11 (CLOSE ->
//          YARD), 16->17 (strip -> hall).
//   time   a TIME DISSOLVE, 12-20 f, same set, the camera locked: 12a->12b (morning -> late afternoon, the cups stack up),
//          18->19 (the 1913 stage -> the same stage today).
//   match  one of the film's TWO matches, 12 f, plain dissolves on held cameras (MATCH_PAIRS):
//          9->10 "cook": the cook inside Phalke's finger-frame (tea shop) and the cook on the queen's throne (yard)
//          sit at the same screen spot; 13b->14 "screen": the camera's rectangle between the thrones (yard) and the
//          cinema screen (hall) are the same rectangle at the same screen spot.
//   iris   a SILENT-FILM IRIS (new, transit.ts): the outgoing picture closes in a shrinking circle round IRIS[id].close
//          to black, the incoming one opens from IRIS[id].open. 20 f (10 + 10). Two: 1->2 (on the lathered moustache;
//          opens on Phalke at his camera) and 19->20 (on the schoolboy queen; opens on the steaming cup). An iris is not
//          a hard cut (it never counts against the budget).
//   join   NO transition: the next shot continues the same set, the same light and the same camera move (2->3, 4->5->6,
//          7->8->9, 11->12a, 12b->13, 14->15, 17->18). The camera must be continuous across it.
// Never put a hard cut inside a shot (a camera key with cut: true): it counts against the budget.
//
// THE COUGH (the user's addition, voice.LOCKED.md): in line 14 the narrator coughs between "and" and "Sita." (two dry
// bursts, about 52.95-53.42 s). It is a sound, not a word: no caption. COUGH_T gives its window. On screen (shot 15)
// THE AUDIENCE coughs and chokes on it, in shock; the actor on the cinema screen NEVER coughs (calm as Rama; Sita may
// look surprised at most).
import type { SetName } from "./sets/types";
import type { LightName } from "./lights";
import { FPS, at, atE, atIn, gapBefore, lineStart, lineEnd, TOTAL } from "./timing";

/** the scene module that stages a shot (scenes/<seq>.ts) */
export type Seq = "hook" | "yard" | "lane" | "tea" | "hall" | "strip";
/** how a shot starts (see the header) */
export type InKind = "start" | "cut" | "cross" | "time" | "match" | "iris" | "join";
/** the camera move a shot is allowed (camkit CALM_LIMITS): "reveal" shots may pull back at up to 3.3 %/f; "pan" shots
 *  drift sideways from one framing to the next (the user's notes, v1.4) inside the same speed limits; "orbit" (shot 5
 *  ONLY, the user's explicit direction) circles 180 degrees round a pivot (Phalke), slow-in slow-out, the pivot held
 *  steady on screen: its own speed limit (camkit), never used anywhere else */
export type MoveKind = "hold" | "push" | "reveal" | "pan" | "orbit";
export type ShotDef = {
  /** plan number (+ 0.1 / 0.2 for the a / b parts of a split plan shot) */
  id: number;
  /** the plan label shown on preview renders: "1" ... "20" */
  label: string;
  /** frames [a, b) */
  a: number; b: number;
  set: SetName; light: LightName; seq: Seq;
  /** the master frame (VISUAL_PLAN §3) this shot is built on: YARD / YARD-CLOSE / LANE / TEA / HALL / STRIP */
  master: string;
  /** the plan's camera move for this shot */
  move: MoveKind;
  /** what the plan wants here (VISUAL_PLAN "Shot list") */
  beat: string;
};

/** a reaction / cut lands this many frames before its word (cast.ts LEAD) */
const LEADF = 2;
/** frame in the middle of the pause before script line n (where a crossfade is centred) */
export const gapFrame = (n: number) => Math.round(((lineEnd(n - 1) + lineStart(n)) / 2) * FPS);
/** a hard cut lands 2 f before the first word of what follows (reactions lead their word) */
const cutBefore = (s: number) => Math.round(s * FPS) - LEADF;

/** the plan's beats -> onset (s) of the word that starts each one. Keys: "<plan shot>" for the shot's first word and
 *  "<line>.<word>" for the words the plan times things to (scenes and sound anchor their keys to these). */
export const BEATS: Record<string, number> = {
  // 1 the hook (line 1): close on the lathered moustache, the razor a hair away; the reveal starts on "film"
  "1": at(1, 0), "1.film": atIn(1, "film"), "1.heroine": atIn(1, "heroine"), "1.shave": atIn(1, "shave"), "1.his": atIn(1, "his"), "1.moustache": atIn(1, "moustache"),
  // 2-3 the yard, earlier (lines 2-3): the empty throne
  "2": at(2, 0), "2.bombay": atIn(2, "Bombay"), "2.1912": atIn(2, "1912"), "2.phalke": atIn(2, "Phalke"), "2.shooting": atIn(2, "shooting"), "2.feature": atIn(2, "feature"), "2.film": atIn(2, "film"),
  "3": at(3, 0), "3.camera": atIn(3, "camera"), "3.king": atIn(3, "king"), "3.now": atIn(3, "Now"), "3.needs": atIn(3, "needs"), "3.queen": atIn(3, "queen"),
  // 4-6 the lane (lines 4-6): shutters, the balcony, "already married"
  "4": at(4, 0), "4.respectable": atIn(4, "respectable"), "4.family": atIn(4, "family"), "4.woman": atIn(4, "woman"), "4.act": atIn(4, "act"),
  "5": at(5, 0), "5.asks": atIn(5, "asks"), "5.dancing": atIn(5, "dancing"), "5.even": atIn(5, "Even"), "5.refuse": atIn(5, "refuse"), "5.told": atIn(5, "told"),
  "5.pay": atIn(5, "pay"), "5.fortune": atIn(5, "fortune"), "5.or": atIn(5, "or"), "5.marry": atIn(5, "marry"),
  "6": at(6, 0), "6.already": atIn(6, "already"), "6.married": atIn(6, "married"),
  // 7-9 the tea shop (lines 7-9a): the untouched tea, the cook, the finger-frame, five rupees
  "7": at(7, 0), "7.stuck": atIn(7, "Stuck"), "7.stops": atIn(7, "stops"), "7.restaurant": atIn(7, "restaurant"), "7.tea": atIn(7, "tea"),
  "8": at(8, 0), "8.touch": atIn(8, "touch"), "8.staring": atIn(8, "staring"), "8.cook": atIn(8, "cook"), "8.slim": atIn(8, "Slim"), "8.delicate": atIn(8, "Delicate"),
  "8.hands": atIn(8, "hands"), "8.found": atIn(8, "Found"), "8.queen": atIn(8, "queen"),
  "9": at(9, 0), "9.yes": atIn(9, "yes"), "9.five": atIn(9, "five"), "9.rupees": atIn(9, "rupees"), "9.month": atIn(9, "month"),
  // 10-13 the yard (lines 9b-13a): "But he won't shave", the family of moustaches, the father, the bench, the swipe
  "10": atIn(9, "But"), "10.shave": atIn(9, "shave"), "10.because": at(10, 0), "10.son": atIn(10, "son"), "10.shaved": atIn(10, "shaved"),
  "10.moustache": atIn(10, "moustache"), "10.mourn": atIn(10, "mourn"), "10.father": atIn(10, "father"),
  "11": at(11, 0), "11.father": atIn(11, "father"), "11.very": atIn(11, "very"), "11.alive": atIn(11, "alive"), "11.shave": atIn(11, "Shave"),
  "11.over": atIn(11, "Over"), "11.dead": atIn(11, "dead"), "11.body": atIn(11, "body"),
  "12a": at(12, 0), "12.phalke": atIn(12, "Phalke"), "12.sits": atIn(12, "sits"), "12b": atIn(12, "wins"), "12.wins": atIn(12, "wins"), "12.father": atIn(12, "father"), "12.over": atIn(12, "over"),
  "13": at(13, 0), "13a": at(13, 0), "13.off": atIn(13, "Off"), "13.comes": atIn(13, "comes"), "13.moustache": atIn(13, "moustache"),
  "13b": atIn(13, "The", 2), "13.camera": atIn(13, "camera"), "13.rolls": atIn(13, "rolls"),
  // 14-15 the hall (lines 13b-14): the hit, then the Ramayana film, Rama, THE COUGH, Sita
  "14": atIn(13, "And"), "14.1913": atIn(13, "1913"), "14.film": atIn(13, "film"), "14.hit": atIn(13, "hit"),
  "15": at(14, 0), "15.weird": atIn(14, "weird"), "15.happens": atIn(14, "happens"), "15.four": atIn(14, "Four"), "15.years": atIn(14, "years"), "15.later": atIn(14, "later"),
  "15.phalke": atIn(14, "Phalke"), "15.films": atIn(14, "films"), "15.ramayana": atIn(14, "Ramayana"), "15.story": atIn(14, "story"),
  "15.same": atIn(14, "same"), "15.cook": atIn(14, "cook"), "15.plays": atIn(14, "plays"), "15.rama": atIn(14, "Rama"), "15.and": atIn(14, "and", 2), "15.sita": atIn(14, "Sita"),
  // 16 the strip (lines 15-16): Wait, what? Rama above, Sita below; "One man"
  "16": at(15, 0), "16.what": atIn(15, "what"), "16.indian": at(16, 0), "16.first": atIn(16, "first"), "16.double": atIn(16, "double"), "16.role": atIn(16, "role"),
  "16.husband": atIn(16, "husband"), "16.wife": atIn(16, "wife"), "16.one": atIn(16, "One"), "16.man": atIn(16, "man"),
  // 17-19 the explanation (lines 17-18): the silent screen, the stage, the school annual day
  "17": at(17, 0), "17.films": atIn(17, "films"), "17.silent": atIn(17, "silent"), "17.voice": atIn(17, "voice"), "17.away": atIn(17, "away"),
  "18": atIn(17, "And"), "18.stage": atIn(17, "stage"), "18.men": atIn(17, "men"), "18.always": atIn(17, "always"), "18.women": atIn(17, "women"),
  "19": at(18, 0), "19.school": atIn(18, "school"), "19.annual": atIn(18, "annual"), "19.day": atIn(18, "day"), "19.somebody": atIn(18, "Somebody's"), "19.son": atIn(18, "son"),
  "19.queen": atIn(18, "queen"), "19.scene": atIn(18, "scene"), "19.two": atIn(18, "two"), "19.nobody": atIn(18, "nobody's"), "19.laughing": atIn(18, "laughing"),
  // 20 the tea shop again (line 19): the new cook, the finger-frame, "heroine"
  "20": at(19, 0), "20.next": atIn(19, "next"), "20.chai": atIn(19, "chai"), "20.look": atIn(19, "look"), "20.cook": atIn(19, "cook"), "20.might": atIn(19, "might"),
  "20.india": atIn(19, "India's"), "20.heroine": atIn(19, "heroine"),
};

/** THE COUGH (s): between the end of "and" and the onset of "Sita." in line 14 (voice.LOCKED.md: two bursts, about
 *  52.97 and 53.29 s). start/end bracket the whole sound; bursts are the two onsets (SOUND and the audience read them). */
export const COUGH_T = (() => {
  const andEnd = atE(14, -2), sita = atIn(14, "Sita");
  return { start: andEnd + 0.08, end: sita - 0.03, bursts: [andEnd + 0.12, andEnd + 0.44] as const };
})();

// ---------------- boundaries (frames) ----------------
/** HARD CUT 1: the yard -> the lane, 2 f before "But back then" */
export const CUT_LANE = cutBefore(BEATS["4"]);
/** HARD CUT 2: the hall -> the film strip, 2 f before "Wait, what?" */
export const CUT_STRIP = cutBefore(BEATS["16"]);
// dissolves are centred in the pause before the line / word that starts the new shot
const I2 = gapFrame(2), J3 = gapFrame(3), J5 = gapFrame(5), J6 = gapFrame(6), X7 = gapFrame(7), J8 = gapFrame(8), J9 = gapFrame(9);
const M10 = gapBefore(9, "But"), X11 = gapFrame(11), J12A = gapFrame(12), T12B = gapBefore(12, "wins"), J13 = gapFrame(13);
const M14 = gapBefore(13, "And"), J15 = gapFrame(14), X17 = gapFrame(17), J18 = gapBefore(17, "And"), T19 = gapFrame(18), I20 = gapFrame(19);

const S = (id: number, label: string, a: number, b: number, set: SetName, light: LightName, seq: Seq, master: string, move: MoveKind, beat: string): ShotDef =>
  ({ id, label, a, b, set, light, seq, master, move, beat });
export const SHOTS: ShotDef[] = [
  S(1, "1", 0, I2, "yard", "yard_late", "hook", "YARD-CLOSE", "reveal", "close on a face made up as a queen (centre-parted hair, forehead dot, lined eyes, pearl strings, bordered sari, small tiara) with a proud black moustache white with lather; a straight razor slides in from the right and stops a hair away; the eyes go wide, the moustache bristles; ONE pull-back of about 2.2x starting on 'film' reveals the prop throne, the painted palace flat, the barber, Phalke drumming his fingers by the wooden camera, his wife with the sheet, the king yawning; IRIS 1 closes on the moustache"),
  S(2, "2", I2, J3, "yard", "yard_morning", "yard", "YARD", "push", "IRIS 1 opens on Phalke at his camera: the same yard, EARLIER, the queen's throne EMPTY; tiled roofs and palms in sea haze; the cameraman turns the crank, the space between the thrones flickers silver for a moment; Phalke raises a hand: stop. Slow push"),
  S(3, "3", J3, CUT_LANE, "yard", "yard_morning", "yard", "YARD", "push", "the same push, creeping toward the empty throne: Phalke pats the camera ('camera'); the king smiles far too hard ('king'); all eyes to the empty throne (folded sari, pearl choker, tiara on the seat) on 'queen'; Phalke turns hopefully to his wife, she shakes her head without letting go of the sheet"),
  S(4, "4", CUT_LANE, J5, "lane", "lane_day", "lane", "LANE", "hold", "HARD CUT 1: Phalke walks up the lane toward us carrying the tiara on a cushion, hopeful; as he passes each house, a WOMAN in its window sees him, and she herself pulls her pair of shutters shut, left, right, left (v1.4: the women do it, the user's note); one draws a curtain, a mother pulls her daughter back from a sill; the cat on a sill watches. The camera creeps back as he comes"),
  S(5, "5", J5, J6, "lane", "lane_day", "lane", "LANE-REV", "orbit", "NO CUT (the user): as Phalke arrives at the end of his walk, the camera ORBITS smoothly 180 degrees round him ('So he asks'), slow-in slow-out, Phalke held steady at the centre while the lane turns behind him; his card turns front -> profile -> BACK as the camera passes; the orbit lands behind him on 'dancing girls': the tiara cushion in his hands, and in front of him, facing us at the open doorway of their house on the ground floor (not up on a balcony), three elegant dancing girls; two shake their heads and turn away ('refuse'); the lead leans on the door frame, chin on hand, amused; one finger up = a picture bubble of gold ('fortune'), a second finger = a wedding garland bubble ('marry'), and she bats her lashes at him"),
  S(6, "6", J6, X7, "lane", "lane_day", "lane", "LANE-REV", "pan", "his WIFE WALKS IN from the side and stops beside him ('Phalke is already married'), the camera easing over to hold them both: arms crossed, one eyebrow up, she is clearly judging him; Phalke turns to her in profile with a sheepish grin and hides the tiara behind his back (we see it: we are behind him); the lead dancer shrugs and shuts her door"),
  S(7, "7", X7, J8, "tea", "tea_late", "tea", "TEA", "hold", "crossfade to the tea shop, side-on: he drops onto the bench, the tiara lands on the marble table with a clonk ('stops'), a hand sets a steaming cup and saucer in front of him ('tea')"),
  S(8, "8", J8, J9, "tea", "tea_late", "tea", "TEA", "hold", "his hand stops halfway to the cup ('touch'); his eyes fixed past it; focus pull to the cook at the stove ('cook'): slim, little finger out as he sets a cup on a saucer ('Delicate hands'); Phalke's finger-frame rises ('Found'); inside it the cook turns SILVER, in pearls and tiara, the moustache still there ('queen'). Slow push to the finger-frame"),
  S(9, "9", J9, M10, "tea", "tea_late", "tea", "TEA", "hold", "five silver rupees drop into the cook's palm one by one ('five'); he bites the last ('rupees'), nods, pulls the cloth off his shoulder ('month'); the tea stands full, forgotten. The finger-frame (silver cook) is back up at the end, at the spot MATCH 1 needs"),
  S(10, "10", M10, X11, "yard", "yard_morning", "yard", "YARD-CLOSE", "hold", "MATCH 1 ('cook'): the cook keeps his screen spot and the tea shop becomes the yard: he sits on the queen's throne in full costume, arms crossed, chin up; the razor comes in ('shave') and both hands clamp over his moustache; a picture bubble above him ('moustache'): the men of his family in a row, each moustache bigger than the last, his own small one at the end. Slow push to the bubble"),
  S(11, "11", X11, J12A, "yard", "yard_morning", "yard", "YARD", "hold", "crossfade out to YARD: a walking stick pops the bubble; the father steps in from the left ('father'), stout, an enormous white moustache, and WALKS STRAIGHT UP TO PHALKE (v1.4, the user's note), stopping face to face with him (two profiles), and twirls one tip ('alive'); LIP-SYNCED, to Phalke's face: 'Shave? Over my dead body.'; on 'dead body' the stick points at Phalke's own moustache and Phalke covers it; behind them the barber's razor droops and the king covers his false moustache"),
  S(12.1, "12a", J12A, T12B, "yard", "yard_morning", "yard", "YARD", "push", "ONE CONTINUOUS TAKE from 11 (no transition): Phalke gestures to the bench beside them and the TWO SIT DOWN TOGETHER, a proper sit animation ('sits down'); Phalke talks with his hands, the father's arms crossed, one empty cup between them. The camera eases toward the bench two-shot"),
  S(12.2, "12b", T12B, J13, "yard", "yard_late", "yard", "YARD", "pan", "TIME DISSOLVE on the SAME moving camera to late afternoon ('wins'): a tower of cups between them, the father laughing and slapping Phalke's knee; Phalke's own cup still full; the camera has begun its slow drift from the bench toward the queen's throne"),
  S(13, "13", J13, M14, "yard", "yard_late", "yard", "YARD-CLOSE", "reveal", "the drift lands on the HOOK'S OWN FRAMING (the queen's throne, where the barber and the lathered queen have been all along) for the swipe, LIVE, on 'Off': the moustache comes off whole and floats down like a feather, the barber catches it in a little tin ('moustache'); the cook touches his bare lip; on 'The camera rolls' the camera pulls back (a reveal) to the rectangle framing: the crank turns, the wife tilts the sheet, the queen lifts her eyes and holds out both hands (the appeal), and the camera's rectangle lands where MATCH 2 needs it"),
  S(14, "14", M14, J15, "hall", "hall_dark", "hall", "HALL", "hold", "MATCH 2 ('screen'): inside the camera's rectangle the colour drains to silver and stays; around it the yard darkens into the hall: the rectangle is now a cloth screen, heads rise along the bottom, two musicians below; the queen's appeal plays silver on the screen; the audience gasps and claps ('hit'), one man clutches his heart, a flower flies at the screen"),
  S(15, "15", J15, CUT_STRIP, "hall", "hall_dark", "hall", "HALL", "push", "slow push toward the screen: the screen jumps like a splice to a forest backdrop ('Ramayana'); Rama with his bow, calm, facing us ('Rama'); the audience folds its hands; THE COUGH ('and' -> 'Sita'): the audience coughs and splutters in shock, a man thumps his neighbour's back; the actor on screen never coughs; the screen steps once more: Sita under a tree, the same face ('Sita'); in the front row a boy looks at the screen, at us, back at the screen"),
  S(16, "16", CUT_STRIP, X17, "strip", "strip_black", "strip", "STRIP", "hold", "HARD CUT 2 ('Wait, what?'): two frames of film on black, Rama above, Sita below, never in one frame; each glows on its word ('husband', 'wife'); on 'One man' the moustache pops onto both faces for half a second and both wink; the strip ticks down a frame"),
  S(17, "17", X17, J18, "hall", "hall_dark", "hall", "HALL", "hold", "crossfade back to the hall ('You see'): on the screen the queen of 1913 makes her appeal, her mouth moving and no sound coming out ('silent'); below her the harmonium player pumps a big sad chord for her ('voice'). Creep toward the musicians"),
  S(18, "18", J18, T19, "hall", "hall_dark", "hall", "HALL", "hold", "the same frame: the screen cloth rolls up like a blind ('stage'); behind it the hall's own stage with a painted garden curtain; the footlights flicker on; a stage heroine in a splendid sari sings with both hands out, a faint shadow on her jaw ('men'); in the wings two more 'ladies' wait, one straightens his plait ('women')"),
  S(19, "19", T19, I20, "hall", "hall_today", "hall", "HALL", "push", "TIME DISSOLVE to the same stage TODAY ('Ever'): paper bunting, a gold cardboard palace; three small boys in satin (cotton-wool beard king, foil-sword guard, the queen in his mother's sari with a slipping paper crown, scowling); the heads along the bottom hold up phones; a mother waves ('son'); on 'scene two' he says his big line with the appeal and the phones go still; a father wipes his eye ('laughing'). Slow push to the boy; IRIS 2 closes on him"),
  S(20, "20", I20, TOTAL, "tea", "tea_late", "tea", "TEA", "hold", "IRIS 2 opens on the steaming cup: Phalke's table again, the tea untouched; at the stove a NEW cook, big hairy forearms, a huge moustache ('cook'); he feels the stare and looks up; Phalke's finger-frame rises ('might'); the cook's hands fly to his moustache; inside the frame he turns silver, in pearls and tiara, eyes wide at us ('heroine'). Push to the finger-frame; ends on 'heroine' and loops into shot 1"),
];

/** dissolves (frames) INTO a shot, by shot id, centred on the shot start. A shot without an entry starts on a HARD CUT
 *  unless it is in JOIN. */
export const XFADE: Record<number, number> = {
  7: 8, 11: 8, 17: 20,                  // crossfades (17: 20 f, the user: the strip -> hall change was "way too quick")
  12.2: 16, 19: 20,                     // time dissolves (one camera across the dissolve; 12b's camera is moving)
  10: 12, 14: 12,                       // THE TWO MATCHES
  2: 20, 20: 20,                        // THE TWO IRISES (10 f closing + 10 f opening)
};
/** what each dissolve is (see the header) */
export type XKind = "cross" | "time" | "match" | "iris";
export const XKIND: Record<number, XKind> = {
  7: "cross", 11: "cross", 17: "cross",
  12.2: "time", 19: "time", 10: "match", 14: "match", 2: "iris", 20: "iris",
};
/** where each iris closes on the OUTGOING picture and opens on the INCOMING one ([x, y] as fractions of the frame,
 *  from the top left): 2 closes on the hook's lathered moustache and opens on Phalke at the camera; 20 closes on the
 *  schoolboy queen and opens on the steaming cup. The scene owners move these to the real spots of their frames. */
export const IRIS: Record<number, { close: [number, number]; open: [number, number] }> = {
  2: { close: [0.696, 0.452], open: [0.538, 0.523] },   // measured by FOUNDATION (qmasters irisSpot), 2026-11-23
  20: { close: [0.516, 0.507], open: [0.47, 0.546] },
};
/** shots that CONTINUE the shot before them: same set, same light, the same camera move, no transition */
export const JOIN: readonly number[] = [3, 5, 6, 8, 9, 12.1, 13, 15, 18];
const JOINED = new Set(JOIN);
export const isJoin = (id: number) => JOINED.has(id);
/** the planned hard cuts (shot start frames without a dissolve or a join): [CUT_LANE, CUT_STRIP] */
export const CUTS: number[] = SHOTS.slice(1).filter((s) => !XFADE[s.id] && !JOINED.has(s.id)).map((s) => s.a);
/** what each match must keep in place: "cook" = the cook's face (finger-frame in the tea shop / the throne in the
 *  yard); "screen" = the camera's rectangle in the yard / the cinema screen in the hall */
export const MATCH_PAIRS: Record<number, "cook" | "screen"> = { 10: "cook", 14: "screen" };
/** crossfades (shot ids they lead INTO) through which a named thing must keep its screen spot: none in this film */
export const FIRE_KEEP: readonly number[] = [];
/** the match dissolves (shot ids they lead INTO) */
export const MATCHES: number[] = Object.keys(XKIND).map(Number).filter((id) => XKIND[id] === "match").sort((a, b) => a - b);
/** the iris transitions (shot ids they lead INTO) */
export const IRISES: number[] = Object.keys(XKIND).map(Number).filter((id) => XKIND[id] === "iris").sort((a, b) => a - b);
/** the shots whose camera may pull back at the reveal rate (camkit CALM_LIMITS.zoomReveal): only the hook */
export const REVEALS: number[] = SHOTS.filter((s) => s.move === "reveal").map((s) => s.id);
/** how shot `id` starts */
export const inKind = (id: number): InKind => (id === SHOTS[0].id ? "start" : JOINED.has(id) ? "join" : XKIND[id] ?? "cut");

const BY_ID = new Map(SHOTS.map((s) => [s.id, s] as const));
const warnedIds = new Set<number>();
/** the shot with this id; an unknown id falls back to the nearest shot (one warning) so a typo never crashes a render */
export const shotById = (id: number): ShotDef => {
  const s = BY_ID.get(id);
  if (s) return s;
  const near = SHOTS.reduce((b, x) => (Math.abs(x.id - id) < Math.abs(b.id - id) ? x : b), SHOTS[0]);
  if (!warnedIds.has(id)) { warnedIds.add(id); console.warn(`shots.ts: no shot ${id}, using shot ${near.id}`); }
  return near;
};
/** a shot by its plan label ("12b" -> the shot with id 12.2) */
export const shotByLabel = (label: string): ShotDef => SHOTS.find((s) => s.label === label) ?? shotById(Number(label));
/** index of a shot in SHOTS (time order) */
export const shotIndex = (id: number) => SHOTS.findIndex((s) => s.id === id);
/** the joined run a shot belongs to: [first shot, ..., last shot] (a shot with no joins is a run of one). world.ts
 *  freezes the sun over the whole run, so a join never relights. */
export const runOf = (id: number): ShotDef[] => {
  let i = Math.max(0, shotIndex(id)), j = i;
  while (i > 0 && JOINED.has(SHOTS[i].id)) i--;
  while (j + 1 < SHOTS.length && JOINED.has(SHOTS[j + 1].id)) j++;
  return SHOTS.slice(i, j + 1);
};

// ---------------- the list checks itself at load (a broken list must never reach a render) ----------------
const problems: string[] = [];
SHOTS.forEach((s, i) => {
  if (!(s.b > s.a)) problems.push(`shot ${s.label} is empty (${s.a}-${s.b})`);
  if (i > 0 && SHOTS[i - 1].b !== s.a) problems.push(`shot ${s.label} does not start where ${SHOTS[i - 1].label} ends`);
  if (JOINED.has(s.id)) {
    const p = SHOTS[i - 1];
    if (!p || p.set !== s.set || p.light !== s.light) problems.push(`shot ${s.label} is a JOIN but changes set or light (a join continues the same set under the same light)`);
    if (XFADE[s.id]) problems.push(`shot ${s.label} is both a JOIN and a dissolve`);
  }
  if (XKIND[s.id] === "time" && SHOTS[i - 1]?.set !== s.set) problems.push(`shot ${s.label} is a TIME dissolve but changes set`);
  if (!!XFADE[s.id] !== !!XKIND[s.id]) problems.push(`shot ${s.label}: XFADE and XKIND disagree`);
  if (XKIND[s.id] === "iris" && !IRIS[s.id]) problems.push(`shot ${s.label} is an IRIS without an IRIS entry`);
});
if (problems.length) throw new Error("shots.ts: " + problems.join("; "));
