// The film's shot list (owned by main): one shot = one stretch of ONE set under ONE light, anchored to the canonical
// script's words (timing.ts), plus what happens at every shot boundary. PURE (imports timing.ts and types only):
// scripts/birbal-meta.mjs exports it for QA (shots.json) and the sound pass without a browser.
//
// SHOT IDS = THE VISUAL_PLAN NUMBERS (shorts/birbal/VISUAL_PLAN.md §7). Plan shots that change master or light inside
// are split, and the parts get the plan number + 0.1 / 0.2 / 0.3 for a / b / c:
//   4.1 "4a" BANK dusk        4.2 "4b" NIGHT midnight         4.3 "4c" NIGHT first light
//   9.1 "9a" COURT noon       9.2 "9b" COURT sunset
//   17.1 "17a" NIGHT          17.2 "17b" the tile view
//   18.1 "18a" TALL           18.2 "18b" the laugh close-up   18.3 "18c" the payment
//   19.1 "19a" TALL blue hour 19.2 "19b" TALL today
// Ids are plain numbers everywhere (CAMS[4.2], shotById(18.3)); never index SHOTS by id. Use shotByLabel("4b").
//
// EVERY BOUNDARY IS ONE OF FIVE THINGS (VISUAL_PLAN §6; the user's rules: calm camera, at most 4 hard cuts):
//   cut    a HARD CUT. Exactly 3: into 7 ("Next"), into 11 ("So"), into 18b ("Then at the fire. Then he laughs"); each
//          lands 2 f before its word. The budget is 4 (camkit CALM_LIMITS.cuts); a 5th throws.
//   cross  an 8 f crossfade on two moving cameras, in the pause between lines: 1->2, 4a->4b, 5->6, 11->12, 14->15,
//          17a->17b (the bonfire keeps its screen spot through it: FIRE_KEEP), 18b->18c, 18c->19a.
//   time   a TIME DISSOLVE, 12-20 f, same set, the camera locked (the incoming lens IS the outgoing one: transit.ts
//          kind "time"): 4b->4c, 8->9a, 9a->9b, 19a->19b.
//   match  one of the film's TWO matches, 12 f, plain dissolves on held cameras (MATCH_PAIRS):
//          15->16 (TALL -> NIGHT) is THE RHYME: fire / bonfire, pot / moon and lamp / lamp sit at the same screen
//          spots on both sides; 17b->18a (the tile view -> TALL) is a FIRE MATCH: only the bonfire and the twig fire
//          share a spot (main's decision 2026-11-13: the tiles get their own view). Both are checked to 2 % of the
//          frame (scripts/birbal-meta.mjs rhyme, birbal_camstudy.mjs).
//   join   NO transition: the next shot continues the same set, the same light and the same camera move (2->3->4a,
//          4c->5, 7->8, 9b->10, 12->13->14, 16->17a). A join is not a cut: the camera must be continuous across it
//          (birbal_camstudy.mjs measures the boundary like any other frame) and world.ts keeps the sun of the whole
//          joined run frozen as one.
// Never put a hard cut inside a shot (a camera key with cut: true): it counts against the budget.
import type { SetName } from "./sets/types";
import type { LightName } from "./lights";
import { FPS, at, atIn, gapBefore, lineStart, lineEnd, TOTAL } from "./timing";

/** the scene module that stages a shot (scenes/<seq>.ts) */
export type Seq = "hook" | "lake" | "court" | "argue" | "explain" | "payoff";
/** how a shot starts (see the header) */
export type InKind = "start" | "cut" | "cross" | "time" | "match" | "join";
/** the camera move a shot is allowed (camkit CALM_LIMITS): "reveal" shots may pull back at up to 3.3 %/f */
export type MoveKind = "hold" | "push" | "reveal";
export type ShotDef = {
  /** plan number (+ 0.1 / 0.2 / 0.3 for the a / b / c parts of a split plan shot) */
  id: number;
  /** the plan label shown on preview renders: "1" ... "19b" */
  label: string;
  /** frames [a, b) */
  a: number; b: number;
  set: SetName; light: LightName; seq: Seq;
  /** the master frame (VISUAL_PLAN §3) this shot is built on: TALL / TALK / BANK / NIGHT / COURT (+ CU / PAY) */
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
 *  "<plan shot>.<word>" for the words the plan times things to (scenes and sound anchor their keys to these). */
export const BEATS: Record<string, number> = {
  // 1 the hook (line 1): the pot enters on "ten", the tall master is complete by "fire", chin on fist on "waited"
  "1": at(1, 0), "1.indian": atIn(1, "Indian"), "1.minister": atIn(1, "minister"), "1.hung": atIn(1, "hung"), "1.pot": atIn(1, "pot"), "1.ten": atIn(1, "ten"),
  "1.above": atIn(1, "above"), "1.fire": atIn(1, "fire"), "1.waited": atIn(1, "waited"),
  // 2-6 the lake (lines 2-6)
  "2": at(2, 0), "2.legend": atIn(2, "legend"), "2.dare": atIn(2, "dare"),
  "3": at(3, 0), "3.winter": atIn(3, "winter"), "3.akbar": atIn(3, "Akbar"), "3.thousand": atIn(3, "thousand"), "3.gold": atIn(3, "gold"), "3.anyone": atIn(3, "anyone"),
  "3.ice-cold": atIn(3, "ice-cold"), "3.lake": atIn(3, "lake"), "3.sunrise": atIn(3, "sunrise"),
  "4a": at(4, 0), "4.poor": atIn(4, "poor"), "4.wades": atIn(4, "wades"),
  "4b": atIn(4, "At"), "4.midnight": atIn(4, "midnight"), "4.shivering": atIn(4, "shivering"),
  "4c": atIn(4, "By"), "4.dawn": atIn(4, "dawn"), "4.blue": atIn(4, "blue"), "4.standing": atIn(4, "standing"),
  "5": at(5, 0), "5.staring": atIn(5, "staring"), "5.tiny": atIn(5, "tiny"), "5.lamp": atIn(5, "lamp"), "5.far-off": atIn(5, "far-off"), "5.window": atIn(5, "window"),
  "6": at(6, 0), "6.pounces": atIn(6, "pounces"), "6.aha": atIn(6, "Aha"), "6.lamp": atIn(6, "lamp"), "6.warm": atIn(6, "warm"), "6.no": atIn(6, "No"), "6.gold": atIn(6, "gold"),
  // 7-10 the court (lines 7-10)
  "7": at(7, 0), "7.weird": atIn(7, "weird"), "7.smartest": atIn(7, "smartest"), "7.birbal": atIn(7, "Birbal"), "7.skips": atIn(7, "skips"),
  "8": at(8, 0), "8.khichdi": atIn(8, "khichdi"), "8.cooked": atIn(8, "cooked"),
  "9a": at(9, 0), "9.noon": atIn(9, "noon"), "9.cooking": atIn(9, "cooking"),
  "9b": atIn(9, "At", 2), "9.sunset": atIn(9, "sunset"), "9.cooking2": atIn(9, "cooking", 2),
  "10": at(10, 0), "10.delighted": atIn(10, "delighted"), "10.india": atIn(10, "India's"), "10.cleverest": atIn(10, "cleverest"), "10.beaten": atIn(10, "beaten"), "10.dal": atIn(10, "dal"),
  // 11-15 the argument (lines 11-15)
  "11": at(11, 0), "11.marches": atIn(11, "marches"), "11.finds": atIn(11, "finds"), "11.this": atIn(11, "this"),
  "12": at(12, 0), "12.cooking": atIn(12, "cooking"), "12.hiding": atIn(12, "hiding"), "12.cat": atIn(12, "cat"),
  "13": at(13, 0), "13.birbal": atIn(13, "Birbal"), "13.look": atIn(13, "look"), "13.give": atIn(13, "Give"), "13.time": atIn(13, "time"),
  "14": at(14, 0), "14.never": atIn(14, "never"), "14.there": atIn(14, "there"),
  "15": at(15, 0), "15.majesty": atIn(15, "Majesty"), "15.fire": atIn(15, "fire"), "15.closer": atIn(15, "closer"), "15.lamp": atIn(15, "lamp"), "15.was": atIn(15, "was"),
  // 16-17 the explanation (lines 16-17)
  "16": at(16, 0), "16.right": atIn(16, "right"), "16.across": atIn(16, "across"), "16.lamp": atIn(16, "lamp"), "16.less": atIn(16, "less"), "16.moon": atIn(16, "moon"),
  "16.wait": atIn(16, "Wait"), "16.what": atIn(16, "what"),
  "17": at(17, 0), "17a": at(17, 0), "17b": atIn(17, "Ever"), "17.heat": atIn(17, "heat"), "17.thin": atIn(17, "thin"), "17.ever": atIn(17, "Ever"), "17.bonfire": atIn(17, "bonfire"), "17.twice": atIn(17, "Twice"),
  "17.quarter": atIn(17, "quarter"), "17.ten": atIn(17, "Ten"), "17.hundredth": atIn(17, "hundredth"),
  // 18-19 the payoff (lines 18-19)
  "18a": at(18, 0), "18.pot": atIn(18, "pot"), "18.fire": atIn(18, "fire"),
  "18b": atIn(18, "Then"), "18.then2": atIn(18, "Then", 2), "18.laughs": atIn(18, "laughs"),
  "18c": atIn(18, "pays"), "18.pays": atIn(18, "pays"), "18.every": atIn(18, "every"), "18.coin": atIn(18, "coin"),
  "19a": at(19, 0), "19.day": atIn(19, "day"),
  "19b": atIn(19, "when"), "19.job": atIn(19, "job"), "19.forever": atIn(19, "forever"), "19.hindi": atIn(19, "Hindi"), "19.ask": atIn(19, "ask"), "19.cooking": atIn(19, "cooking"),
  "19.birbal": atIn(19, "Birbal"), "19.ki": atIn(19, "ki"), "19.khichdi": atIn(19, "khichdi"),
};

// ---------------- boundaries (frames) ----------------
/** HARD CUT 1: the lake at sunrise -> the court next morning, 2 f before "Next" */
export const CUT_COURT = cutBefore(BEATS["7"]);
/** HARD CUT 2: the court -> the courtyard at blue hour, 2 f before "So" */
export const CUT_COURTYARD = cutBefore(BEATS["11"]);
/** HARD CUT 3: the tall master -> the emperor's face, 2 f before "Then at the fire." (main's decision: the close shot
 *  carries the look down at the fire AND the laugh, so the laugh has room) */
export const CUT_LAUGH = cutBefore(BEATS["18b"]);
// crossfades and dissolves are centred in the pause before the line / word that starts the new shot
const X2 = gapFrame(2), J3 = gapFrame(3), J4A = gapFrame(4), X4B = gapBefore(4, "At"), T4C = gapBefore(4, "By");
const J5 = gapFrame(5), X6 = gapFrame(6), J8 = gapFrame(8), T9A = gapFrame(9), T9B = gapBefore(9, "At", 2), J10 = gapFrame(10);
const X12 = gapFrame(12), J13 = gapFrame(13), J14 = gapFrame(14), X15 = gapFrame(15), M16 = gapFrame(16), J17 = gapFrame(17), X17B = gapBefore(17, "Ever"), M18 = gapFrame(18);
/** "Then he laughs, | and pays": the voice leaves no pause here, so the payment arrives 2 f before "pays" */
const X18C = cutBefore(BEATS["18c"]);
const X19A = gapFrame(19), T19B = gapBefore(19, "when");

const S = (id: number, label: string, a: number, b: number, set: SetName, light: LightName, seq: Seq, master: string, move: MoveKind, beat: string): ShotDef =>
  ({ id, label, a, b, set, light, seq, master, move, beat });
export const SHOTS: ShotDef[] = [
  S(1, "1", 0, X2, "courtyard", "cy_morning", "hook", "TALL", "reveal", "start close on Birbal (turban, shawl, small red tilak) feeding one twig to a tiny fire against red sandstone; ONE pull-back of about 2.3x over about 70 f; the pot slides in at the top on 'ten'; chin on fist on 'waited'"),
  S(2, "2", X2, J3, "lake", "lake_dusk", "lake", "BANK", "push", "the lake at dusk under the palace ridge: canopy, emperor on a carpet, courtiers standing, townsfolk, two bearers lower a small heavy casket onto a waist-high platform; a slow push toward the canopy starts"),
  S(3, "3", J3, J4A, "lake", "lake_dusk", "lake", "BANK", "push", "the same slow push: the lid lifts on 'thousand gold coins' (gold light on faces); on 'anyone' the emperor sweeps a hand and the crowd steps back; on 'ice-cold' he dips a finger, yelps, the plume shoots up"),
  S(4.1, "4a", J4A, X4B, "lake", "lake_dusk", "lake", "BANK", "push", "a thin man steps out, one deep breath, and wades toward us until the water is at his neck; the same push"),
  S(4.2, "4b", X4B, T4C, "lake", "lake_night", "lake", "NIGHT", "hold", "the NIGHT master: full moon, black mirror water, the far lamp dot, him in profile with chattering teeth, mist on the waterline; the guards toast their hands at the bonfire"),
  S(4.3, "4c", T4C, J5, "lake", "lake_first", "lake", "NIGHT", "hold", "time dissolve in the held frame: a rose line on the horizon, the moon a little lower, his face blue; he has not moved"),
  S(5, "5", J5, X6, "lake", "lake_first", "lake", "NIGHT", "push", "the frame eases toward the lamp side: his profile at the left, the tiny warm dot in a palace window, its gold thread on the water; he lifts his chin and manages a small smile"),
  S(6, "6", X6, CUT_COURT, "lake", "lake_sunrise", "lake", "BANK", "hold", "peach fog: he stands dripping, a hand out toward the open casket; three courtiers point across the lake ('Aha!'); the emperor nods, flicks two fingers; the lid drops on 'No gold'; Birbal narrows his eyes at the frame edge"),
  S(7, "7", CUT_COURT, J8, "court", "court_morning", "court", "COURT", "hold", "HARD CUT 1: the sandstone hall, cool shafts; Birbal's floor cushion large in the foreground, empty and dented, in a shaft of light; the emperor's eyes slide to it, the plume bends into a question mark"),
  S(8, "8", J8, T9A, "courtyard", "cy_morning", "court", "TALL", "hold", "v2.4 (the user: the court mime read as Birbal cooking in court): 8 f crossfade to BIRBAL AT HOME, the hook's close frame (tall_close, the pot above the frame): he says his line to the twig fire, calm"),
  S(9.1, "9a", T9A, T9B, "courtyard", "cy_noon", "court", "TALL", "hold", "time dissolve in the same close frame: noon, hard light; he fans the tiny fire, the cat asleep"),
  S(9.2, "9b", T9B, J10, "courtyard", "cy_sunset", "court", "TALL", "hold", "time dissolve: sunset, long warm light; chin on fist, perfectly content; still cooking"),
  S(10, "10", J10, CUT_COURTYARD, "court", "court_sunset", "court", "COURT", "push", "a push of about 1.2x onto the courtiers' row: three rivals do the stirring mime in unison, giggling; the emperor's eye twitches; on 'dal' he stands so fast the plume whips"),
  S(11, "11", CUT_COURTYARD, X12, "courtyard", "cy_blue", "argue", "TALL", "reveal", "HARD CUT 2: the courtyard under a violet sky; the emperor strides in from the left and stops dead; on 'this' his head tips back as the frame widens about 1.5x and the pot slides in at the top; a lamp now burns in the palace window"),
  S(12, "12", X12, J13, "courtyard", "cy_blue", "argue", "TALK", "hold", "the two-shot, faces lit from below: the emperor jabs a finger at the pot, then at the cat on 'cat'; the cat's offended look; the poor man sips from a clay cup on the charpai behind"),
  S(13, "13", J13, J14, "courtyard", "cy_blue", "argue", "TALK", "hold", "the same held frame creeping toward Birbal: one twig, three fan strokes; on 'Give it time' one calm raised finger, eyes still down"),
  S(14, "14", J14, X15, "courtyard", "cy_blue", "argue", "TALK", "hold", "the same held frame: the emperor throws both arms up at the pot, the plume vibrates; Birbal does not react; the cat's ears go flat"),
  S(15, "15", X15, M16, "courtyard", "cy_blue", "argue", "TALL", "hold", "the tall master: Birbal points the fan at his fire and the pot ('my fire'), then swings it across to the tiny lamp ('your lamp'); the emperor's arms sink; the frame settles so the lamp dot sits where MATCH 1 needs it"),
  S(16, "16", M16, J17, "lake", "lake_night", "explain", "NIGHT", "hold", "MATCH 1: the lamp dot stays, the fire swells into the bonfire, the pot brightens into the moon; a dim spark drifts down the gold thread and dies in his cupped palm; then a silver glow from the moon settles on him; he looks at us"),
  S(17.1, "17a", J17, X17B, "lake", "lake_night", "explain", "NIGHT", "hold", "the same held NIGHT frame through 'You see, heat spreads thin.': warm light begins to fan out from the bonfire"),
  S(17.2, "17b", X17B, M18, "lake", "lake_night", "explain", "TILES", "reveal", "8 f crossfade in the pause before 'Ever' to the TILE VIEW (higher and steeper, the bonfire at the same screen spot): one tile lights on 'bonfire' (toasty guard); the frame widens about 1.5x; four tiles on 'quarter' (arms crossed); the reveal ends as the carpet of a hundred lights on 'hundredth' (the blue guard); beyond it the water, the man, the lamp and its gold thread"),
  S(18.1, "18a", M18, CUT_LAUGH, "courtyard", "cy_blue", "payoff", "TALL", "hold", "MATCH 2 (a FIRE match): the bonfire of the tile view becomes the twig fire, the same spot; the emperor in profile tips his head back at the pot ('Akbar looks at the pot.')"),
  S(18.2, "18b", CUT_LAUGH, X18C, "courtyard", "cy_blue", "payoff", "CU", "hold", "HARD CUT 3: close on the emperor: his eyes drop to the fire, its glow on his face ('Then at the fire.'); a frown, the eyes widen, then the big laugh that scrunches his whole face ('Then he laughs')"),
  S(18.3, "18c", X18C, X19A, "courtyard", "cy_blue", "payoff", "PAY", "hold", "the payment two-shot (he is still chuckling): the same casket, the lid lifts, gold light on the poor man's face as the emperor tips it into his arms; he sags under the weight and grins; the pot still hangs high behind them"),
  S(19.1, "19a", X19A, T19B, "courtyard", "cy_blue", "payoff", "TALL", "hold", "back to the tall master at blue hour, through the pause and 'And to this day,'"),
  S(19.2, "19b", T19B, TOTAL, "courtyard", "cy_today", "payoff", "TALL", "hold", "time dissolve to TODAY in the same frame: raw brick, bamboo scaffolding with a green net, a chai stove; the contractor squats where Birbal sat, the house owner stands where the emperor stood; the black pot still hangs; slow push to the contractor, who looks up at us on 'khichdi'"),
];

/** dissolves (frames) INTO a shot, by shot id, centred on the shot start. A shot without an entry starts on a HARD CUT
 *  unless it is in JOIN. */
export const XFADE: Record<number, number> = {
  2: 8, 4.2: 8, 6: 8, 8: 8, 10: 8, 12: 8, 15: 8, 17.2: 8, 18.3: 8, 19.1: 8, // crossfades (8, 10: v2.4, to Birbal at home and back)
  4.3: 18, 9.1: 12, 9.2: 12, 19.2: 30,                 // time dissolves (camera locked)
  16: 12, 18.1: 12,                                    // THE TWO MATCHES
};
/** what each dissolve is (see the header) */
export type XKind = "cross" | "time" | "match";
export const XKIND: Record<number, XKind> = {
  2: "cross", 4.2: "cross", 6: "cross", 8: "cross", 10: "cross", 12: "cross", 15: "cross", 17.2: "cross", 18.3: "cross", 19.1: "cross",
  4.3: "time", 9.1: "time", 9.2: "time", 19.2: "time", 16: "match", 18.1: "match",
};
/** shots that CONTINUE the shot before them: same set, same light, the same camera move, no transition */
export const JOIN: readonly number[] = [3, 4.1, 5, 13, 14, 17.1];
const JOINED = new Set(JOIN);
export const isJoin = (id: number) => JOINED.has(id);
/** the planned hard cuts (shot start frames without a dissolve or a join): [CUT_COURT, CUT_COURTYARD, CUT_LAUGH] */
export const CUTS: number[] = SHOTS.slice(1).filter((s) => !XFADE[s.id] && !JOINED.has(s.id)).map((s) => s.a);
/** what each match must keep in place: "rhyme" = fire / bonfire, pot / moon, lamp / lamp (MATCH 1); "fire" = the
 *  bonfire and the twig fire only (MATCH 2, out of the tile view) */
export const MATCH_PAIRS: Record<number, "rhyme" | "fire"> = { 16: "rhyme", 18.1: "fire" };
/** crossfades (shot ids they lead INTO) through which the lake's bonfire must keep its screen spot */
export const FIRE_KEEP: readonly number[] = [17.2];
/** the match dissolves (shot ids they lead INTO) */
export const MATCHES: number[] = Object.keys(XKIND).map(Number).filter((id) => XKIND[id] === "match").sort((a, b) => a - b);
/** the shots whose camera may pull back at the reveal rate (camkit CALM_LIMITS.zoomReveal): 1, 11 and 17b */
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
/** a shot by its plan label ("4b" -> the shot with id 4.2) */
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
});
if (problems.length) throw new Error("shots.ts: " + problems.join("; "));
