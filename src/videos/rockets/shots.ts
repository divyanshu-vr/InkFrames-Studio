// The film's shot list (owned by main): one shot = one stretch of ONE set under ONE light, anchored to the canonical
// script's words (timing.ts), plus the crossfades between shots and the hard cuts. PURE (imports timing.ts and types
// only): scripts/rockets-meta.mjs exports it for QA (shots.json) and the sound pass without a browser.
//
// SHOT IDS = THE VISUAL_PLAN / tools/shots.py NUMBERS (1-18). Two plan shots change place inside, which the engine
// does at a shot boundary, so they are split in two and the second half gets the id + 0.5:
//   14 "14a" Seringapatam 1799, golden            14.5 "14b" the sea: the East Indiaman (HARD CUT 3 into it)
//   17 "17a" Fort McHenry at dawn, the giant flag  17.5 "17b" the modern stadium
// Ids are plain numbers everywhere (CAMS[14.5], shotById(17.5)); never index SHOTS by id.
//
// TRANSITIONS (the user's verdict 2026-11-08: the Tughlaq camera was "a bit too much"; match the storm-oil reference,
// study/ref_Mz72/NOTES.md): FOUR hard cuts at place changes (into 5, 11, 14b, 18: CUTS), 6-8 frame crossfades
// everywhere else, and ONE signature shape-match dissolve (tube end -> pressure-cooker lid, into 12; a second one is
// optional: XKIND). No wipes, no iris, no whip / snap transitions.
// A shot boundary WITHOUT an XFADE entry is a hard cut; a boundary WITH one is a dissolve on the two persistent
// canvases (transit.ts). Never put a hard cut inside a shot (a camera key with cut: true): QA and the cut counter only
// see shot boundaries.
import type { SetName } from "./sets/types";
import type { LightName } from "./lights";
import { FPS, at, atIn, lineStart, lineEnd, TOTAL } from "./timing";

/** the scene module that stages a shot (scenes/<seq>.ts) */
export type Seq = "hook" | "camp" | "battle" | "explain" | "voyage" | "anthem" | "callback";
export type ShotDef = {
  /** plan number (x.5 = the second half of a split plan shot) */
  id: number;
  /** the plan label shown on preview renders: "1" ... "18", "14a" / "14b", "17a" / "17b" */
  label: string;
  /** frames [a, b) */
  a: number; b: number;
  set: SetName; light: LightName; seq: Seq;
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
 *  "<plan shot>.<word>" for the words the plan stages (scenes and sound anchor their keys to these). */
export const BEATS: Record<string, number> = {
  // 1-2 the hook (lines 1-2)
  "1": at(1, 0), "1.indian": atIn(1, "Indian"), "1.tied": atIn(1, "tied"), "1.iron": atIn(1, "iron"), "1.swords": atIn(1, "swords"), "1.lit": atIn(1, "lit"),
  "2": at(2, 0), "2.1780": atIn(2, "1780"), "2.kanchipuram": atIn(2, "Kanchipuram"), "2.mysore": atIn(2, "Mysore"), "2.war": atIn(2, "war"), "2.british": atIn(2, "British"),
  // 3-6 the camp: the doubters, the Diwali bubble, Hyder, the first night (lines 3-8)
  "3": at(3, 0), "3.officers": atIn(3, "officers"), "3.spot": atIn(3, "spot"), "3.rockets": atIn(3, "rockets"), "3.they": atIn(3, "they"), "3.laugh": atIn(3, "laugh"),
  "4": at(4, 0), "4.diwali": atIn(4, "Diwali"), "4.already": atIn(4, "already"),
  "5": at(5, 0), "5.hyder": atIn(5, "Hyder"), "5.look": atIn(5, "look"), "5.light": at(6, 0),
  "6": at(7, 0), "6.right": atIn(7, "right"), "6.night": atIn(7, "night"), "6.wobble": atIn(7, "wobble"), "6.zigzag": atIn(7, "zigzag"),
  "6.barely": atIn(7, "barely"), "6.waste": at(8, 0), "6.cannonball": atIn(8, "cannonball"), "6.firework": atIn(8, "firework"),
  // 7-10 the battle (lines 9-12)
  "7": at(9, 0), "7.pollilur": atIn(9, "Pollilur"), "7.weird": atIn(9, "weird"),
  "8": at(10, 0), "8.fifty": atIn(10, "fifty"), "8.hundreds": atIn(10, "hundreds"), "8.screaming": atIn(10, "screaming"), "8.cannon": atIn(10, "cannon"),
  "8.skipping": atIn(10, "skipping"), "8.stones": atIn(10, "stones"), "8.pond": atIn(10, "pond"),
  "9": at(11, 0), "9.chaos": atIn(11, "chaos"), "9.two": atIn(11, "two"), "9.carts": atIn(11, "carts"), "9.blow": atIn(11, "blow"),
  "10": at(12, 0), "10.commander": atIn(12, "commander"), "10.waving": atIn(12, "waving"), "10.handkerchief": atIn(12, "handkerchief"), "10.wait": atIn(12, "Wait"),
  // 11-13 the explanation (lines 13-15)
  "11": at(13, 0), "11.europe": atIn(13, "Europe"), "11.paper": atIn(13, "paper"), "11.tubes": atIn(13, "tubes"), "11.paper2": atIn(13, "paper", 2), "11.pressure": atIn(13, "pressure"),
  "12": at(14, 0), "12.whistle": atIn(14, "whistle"), "12.blast": atIn(14, "blast"), "12.metal": atIn(14, "metal"), "12.paper": atIn(14, "paper"), "12.burst": atIn(14, "burst"),
  "13": at(15, 0), "13.iron": atIn(15, "iron"), "13.pressure": atIn(15, "pressure"), "13.push": atIn(15, "push"), "13.distance": atIn(15, "distance"),
  // 14-15 the voyage (lines 16-17)
  "14": at(16, 0), "14.later": atIn(16, "later"), "14.take": atIn(16, "take"), "14.capital": atIn(16, "capital"), "14b": atIn(16, "and"), "14.rockets": atIn(16, "rockets"), "14.england": atIn(16, "England"),
  "15": at(17, 0), "15.congreve": atIn(17, "Congreve"), "15.bigger": atIn(17, "bigger"), "15.iron": atIn(17, "iron"), "15.names": atIn(17, "names"), "15.himself": atIn(17, "himself"),
  // 16-17 the anthem (lines 18-20)
  "16": at(18, 0), "16.1814": atIn(18, "1814"), "16.fires": atIn(18, "fires"), "16.fort": atIn(18, "fort"), "16.lawyer": atIn(18, "lawyer"), "16.ship": atIn(18, "ship"), "16.poem": atIn(18, "poem"),
  "17": at(19, 0), "17.american": atIn(19, "American"), "17b": atIn(19, "crowd"), "17.sings": atIn(19, "sings"), "17.rockets": atIn(19, "rockets"), "17.glare": atIn(19, "glare"),
  "17.singing": atIn(20, "singing"), "17.grandchild": atIn(20, "grandchild"), "17.rocket": atIn(20, "rocket"), "17.mysore": atIn(20, "Mysore"),
  // 18 the callback (line 21)
  "18": at(21, 0), "18.diwali": atIn(21, "Diwali"), "18.firework": atIn(21, "firework"),
};

/** HARD CUT 1: the British camp -> the Mysore army (Hyder), 2 f before "But" */
export const CUT_HYDER = cutBefore(BEATS["5"]);
/** HARD CUT 2: the blast smoke (faded to white) -> the chart, 2 f before "You see" */
export const CUT_CHART = cutBefore(BEATS["11"]);
/** HARD CUT 3: Seringapatam -> the ship at sea, 2 f before "and some of those rockets end up in England" */
export const CUT_SEA = cutBefore(BEATS["14b"]);
/** HARD CUT 4: the stadium (today) -> 1780, Hyder finally looks up, 2 f before "Not bad" */
export const CUT_CALLBACK = cutBefore(BEATS["18"]);
// crossfade centres: the pause before a line, or 2 f before the word that starts the new half
// X4 (2026-11-08, the calm-camera pass): the spyglass view of the staffs crossfades straight into the laughing pair on
// "they laugh" (no return move inside shot 3; the in-camera truck back peaked at 48 px/f)
const X2 = gapFrame(2), X3 = gapFrame(3), X4 = cutBefore(BEATS["3.they"]), X6 = gapFrame(7);
const X7 = gapFrame(9), X8 = gapFrame(10), X9 = gapFrame(11), X10 = gapFrame(12), X12 = gapFrame(14), X13 = gapFrame(15);
const X14 = gapFrame(16), X15 = gapFrame(17), X16 = gapFrame(18), X17 = gapFrame(19);
/** "So every time an American | crowd sings": the dawn flag -> the stadium, the crowd arrives on "crowd" */
const X17B = cutBefore(BEATS["17b"]);

const S = (id: number, label: string, a: number, b: number, set: SetName, light: LightName, seq: Seq, beat: string): ShotDef => ({ id, label, a, b, set, light, seq, beat });
export const SHOTS: ShotDef[] = [
  S(1, "1", 0, X2, "plain", "morning", "hook", "HOOK macro: hands lash an iron tube onto a sword, slow-match, SPARK -> one slow continuous pull-back and rise: rocket man, scarlet columns, elephant + crimson parasol, gopuram (India by 2.5 s)"),
  S(2, "2", X2, X3, "plain", "morning", "hook", "the rise eases into a near-hold over the plain: the Mysore army on one side, the British camp (white tents, parked guns) on the other, temple towers; gentle drift toward the camp"),
  S(3, "3", X3, X4, "plain", "morning", "camp", "the British camp: Highland officer + Company officer; he raises the spyglass on 'spot' and ONE slow move past his shoulder ends on 'a thousand flagpoles' (the staffs), no move back"),
  S(4, "4", X4, CUT_HYDER, "plain", "morning", "camp", "6 f crossfade on 'they laugh': the laughing pair, then 'Fireworks? Is it Diwali already?': near-hold on the faces, the Diwali thought bubble (diyas, rangoli, sparklers) pops"),
  S(5, "5", CUT_HYDER, X6, "plain", "morning", "camp", "HARD CUT 1 -> Hyder Ali on his elephant, busy with a letter, never looks up; 'Light them.': a two-finger flick, rocket men touch slow-match to fuses; slow push, hold"),
  S(6, "6", X6, X7, "plain", "night", "camp", "8 f crossfade to NIGHT at the camp, blue signal lights: rockets corkscrew and zigzag; one flops by the officers' cook-pot; the officer sips his tea; slow drift by the fire"),
  S(7, "7", X7, X8, "plain", "dawn", "battle", "8 f crossfade to DAWN behind the palmyras, drums: the British square forms on a rise (red coats, sepoys, blue guns); one slow tracking move; the Highlanders cheer the wrong army"),
  S(8, "8", X8, X9, "plain", "morning", "battle", "RIDE-ALONG: a calm follow of one rocket, easing wider on each beat: fifty trails, then hundreds; a ground rocket skips 3-4 times like a stone on a pond; one small cannon kick"),
  S(9, "9", X9, X10, "plain", "morning", "battle", "inside the square, a steady frame on the carts: smoke and trails, two blue ammunition carts erupt (NO rocket shown hitting them); one short shake"),
  S(10, "10", X10, CUT_CHART, "plain", "morning", "battle", "slow push to Baillie in his green palanquin (bandaged, biting his nails), the handkerchief on his sword; hold on the Highlander for 'Wait, what?'; the smoke fades to white"),
  S(11, "11", CUT_CHART, X12, "chart", "w_chart", "explain", "HARD CUT 2 -> the engraved parchment CHART: a European paper stick-rocket in cutaway bulges and splits, 'pfft', flops; slow push"),
  S(12, "12", X12, X13, "kitchen", "w_kitchen", "explain", "THE shape-match dissolve: the iron tube end -> the round lid of a whistle PRESSURE COOKER on a gas ring; the whistle screams (x3); a paper 'cooker' bursts; near-hold"),
  S(13, "13", X13, X14, "chart", "w_chart", "explain", "short crossfade back to the chart: the iron cutaway holds, the gauge swings to red, it shoots off the chart; range bars; gentle pull-out along the trail"),
  S(14, "14a", X14, CUT_SEA, "seringa", "golden", "voyage", "crossfade to SERINGAPATAM 1799 in golden light: a pine crate with the broad arrow is nailed shut"),
  S(14.5, "14b", CUT_SEA, X15, "sea", "sea_day", "voyage", "HARD CUT 3 -> the ship at sea: the crate on a masula boat in the Madras surf, hoisted onto an EAST INDIAMAN (EIC ensign) heading out; gentle drift with the swell"),
  S(15, "15", X15, X16, "woolwich", "w_overcast", "voyage", "crossfade to WOOLWICH, the brick laboratory by the Thames: Congreve unwraps the Mysore tube like a jewel, poses for his 1807 portrait; slow push, near-hold"),
  S(16, "16", X16, X17, "mchenry", "sea_storm", "anthem", "crossfade to FORT McHENRY, night rain: HMS Erebus's side scuttles spit rockets, red trails over the star fort; calm follow of one rocket, ease down to Key's face; roll only from the swell"),
  S(17, "17a", X17, X17B, "mchenry", "sea_dawn", "anthem", "crossfade to DAWN: the giant 15-stripe flag fills the frame"),
  S(17.5, "17b", X17B, CUT_CALLBACK, "stadium", "w_stadium", "anthem", "crossfade from the dawn flag to the STADIUM's field-sized flag: the crowd, hands on hearts, red pyro rockets; slow rise; one trail turns into a Mysore iron rocket"),
  S(18, "18", CUT_CALLBACK, TOTAL, "plain", "morning", "callback", "HARD CUT 4 back to 1780: Hyder finally looks up at a rocket trail, one faint brow raised, the tiniest smile; hold with a slight push, END on his face"),
];

/** crossfades (frames) INTO a shot, by shot id (centred on the shot start): 6-8 f everywhere (the user's rule). The
 *  four shots without an entry start on a HARD CUT. */
export const XFADE: Record<number, number> = {
  2: 8, 3: 8, 4: 6, 6: 8, 7: 8, 8: 8, 9: 8, 10: 8, 12: 8, 13: 8, 14: 8, 15: 8, 16: 8, 17: 8, 17.5: 8,
};
/** what each dissolve is: "cross" = a plain 6-8 f crossfade on moving cameras; "shape" = the signature shape-match
 *  dissolve (CAMERA builds it with transit.ts matchInto: the tube end on the chart locked onto the cooker lid). At most
 *  ONE more shape match is allowed per film (candidates: 17.5 the flag stripes -> the stadium flag, or 13 the cooker's
 *  steam jet -> the rocket exhaust); until it is built a "shape" entry plays as a plain crossfade. */
export type XKind = "cross" | "shape";
export const XKIND: Record<number, XKind> = Object.fromEntries(Object.keys(XFADE).map((id) => [id, Number(id) === 12 ? "shape" : "cross"]));
/** the planned hard cuts (shot start frames without a dissolve): [CUT_HYDER, CUT_CHART, CUT_SEA, CUT_CALLBACK] */
export const CUTS: number[] = SHOTS.slice(1).filter((s) => !XFADE[s.id]).map((s) => s.a);
const BY_ID = new Map(SHOTS.map((s) => [s.id, s] as const));
const warnedIds = new Set<number>();
/** the shot with this id (ids are plan numbers, 14.5 / 17.5 for the split halves); an unknown id falls back to the
 *  nearest shot (one warning) so a typo never crashes a render */
export const shotById = (id: number): ShotDef => {
  const s = BY_ID.get(id);
  if (s) return s;
  const near = SHOTS.reduce((b, x) => (Math.abs(x.id - id) < Math.abs(b.id - id) ? x : b), SHOTS[0]);
  if (!warnedIds.has(id)) { warnedIds.add(id); console.warn(`shots.ts: no shot ${id}, using shot ${near.id}`); }
  return near;
};
/** a shot by its plan label ("14b" -> the shot with id 14.5) */
export const shotByLabel = (label: string): ShotDef => SHOTS.find((s) => s.label === label) ?? shotById(Number(label));
/** index of a shot in SHOTS (time order) */
export const shotIndex = (id: number) => SHOTS.findIndex((s) => s.id === id);
