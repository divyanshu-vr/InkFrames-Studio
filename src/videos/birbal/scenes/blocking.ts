// PLACEHOLDER BLOCKING shared by the six scene modules (foundation, main): who stands on which MARK in each master,
// with the plainest acting (idle + one or two word-anchored expressions). It exists so the masters can be judged with
// people in them and so the pipeline renders end to end. The scene agents replace the staging in their own modules
// (SCENE-LAKE: lake.ts + explain.ts; SCENE-COURT: court.ts; SCENE-COURTYARD: hook.ts, argue.ts, payoff.ts) and may
// keep, copy or drop these helpers. Cards have NO back view: people are staged front-on or in profile only.
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import { R, courtier, lakeGuard, crowd, poorManIn, chilled } from "../rcast";
import { catCue } from "../animals";
import type { CatCue } from "../animals";
import { propCard } from "../props";
import { POOR_NIGHT_SCALE } from "../sets/lake";
import type { Char } from "../rcast";
import { BEATS } from "../shots";
import { act, M, PT, along, ramp, special, tipWorld } from "./kit";
import { wader } from "../sets/lake_wader";
import * as FX from "../fx_beats";
import type { Put } from "./kit";
import type { Act } from "./anim";
import { card, drawPotBubble } from "./shotkit";
export { R, courtier, lakeGuard, crowd };

/** front-on */
export const front = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, a: Act = {}, x: Partial<Put> = {}) => act(out, cam, t, { who, p, a, ...x });
/** in profile, facing screen right (dir = 1) or screen left (dir = -1) */
export const profile = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, dir: 1 | -1, a: Act = {}, x: Partial<Put> = {}) =>
  act(out, cam, t, { who, p, a: { sideView: true, ...a }, mirror: dir < 0, ...x });
/** the cat on the woodpile (CAST's animal): it faces the pot and stares up at it unless told otherwise */
export const cat = (out: Stage, cam: CamInfo, t: number, o: Partial<CatCue> = {}) => catCue(out, cam, { p: PT("courtyard", "cat"), t, dir: 1, ...o });
/** the casket as a prop card (CAST's drawing; p = its BASE, lid 0 shut .. 1 open) */
export const casket = (out: Stage, cam: CamInfo, p: V3, open: number) => { const c = propCard("casket", { phase: Math.round(open * 6) / 6 }); out.places.push(special(cam, c.key, c.card, c.draw, p[0], p[1], p[2], c.s)); };
/** the messenger's picture bubble (shot 8): a pot over a fire */
export const potBubble = (out: Stage, p: V3) => card(out, "potBubblePH", drawPotBubble, 512, 512, p, 0.95, 0.95, {});

// ---------------- the masters, peopled ----------------
/** TALL / TALK (courtyard, period): Birbal squats right of the fire in profile, the emperor stands left of it in
 *  profile, the cat watches the pot, the poor man sits on the charpai (from shot 12) */
export const courtyardCast = (out: Stage, cam: CamInfo, t: number, o: { emperor?: V3 | null; emperorAct?: Act; birbalAct?: Act; guest?: boolean } = {}) => {
  // PLACEHOLDER: front-on, squatting on his heels (toon mode "squat"). The plan wants him IN PROFILE; the profile card
  // has no squat yet (CAST / MOTION add it) and its "kneel" is a deep bow, which before a fire would read as worship:
  // never use it here (BRIEF §2: the fire is a cooking fire, nothing shrine-like).
  front(out, cam, t, R.birbal, M("courtyard", "birbal"), { mode: "squat", expr: "serene", lookAt: PT("courtyard", "fire"), ...(o.birbalAct ?? {}) });
  if (o.emperor !== null) profile(out, cam, t, R.akbar, o.emperor ?? M("courtyard", "emperor"), 1, { expr: "stern", ...(o.emperorAct ?? {}) });
  if (o.guest) front(out, cam, t, poorManIn("quilt"), M("courtyard", "poorMan"), { mode: "cross", expr: "relief", hold: "clayCup" }, { idle: "extra", noBlob: true });
  cat(out, cam, t);
};
/** TODAY (19b): the contractor squats where Birbal sat, the house owner stands where the emperor stood */
export const todayCast = (out: Stage, cam: CamInfo, t: number) => {
  const up = t >= BEATS["19.khichdi"] - 2 / 30;
  if (up) front(out, cam, t, R.contractor, M("courtyard", "contractor"), { mode: "squat", expr: "smug", pose: "point", lookAt: "cam" });
  else front(out, cam, t, R.contractor, M("courtyard", "contractor"), { mode: "squat", expr: "neutral", lookAt: PT("courtyard", "fire") });
  front(out, cam, t, R.owner, M("courtyard", "owner"), { pose: "hips", expr: "stern" });
  cat(out, cam, t, { up: 0.2, expr: "sleepy" });
};
/** BANK (lake, dusk / sunrise): the emperor under the canopy, three courtiers, six townsfolk, two bearers by the
 *  casket, Birbal at the frame's edge; `man` = where the poor man is (null: in the crowd). Once his feet are in the
 *  water (below the bank) he is a WADER (sets/lake_wader.ts): front-on, without his shawl (he leaves it on the ghat's
 *  top step), his body faint under the surface, the waterline and the ripples round him. */
export const bankCast = (out: Stage, cam: CamInfo, t: number, o: { man?: V3 | null; manAct?: Act; emperorAct?: Act; courtAct?: Act; lid?: number; cold?: number } = {}) => {
  front(out, cam, t, R.akbar, M("lake", "emperor"), { expr: "stern", ...(o.emperorAct ?? {}) });
  for (let i = 0; i < 3; i++) front(out, cam, t, courtier(i), M("lake", `courtier${i + 1}`), { expr: "smug", ...(o.courtAct ?? {}) }, { idle: "extra" });
  for (let i = 0; i < 6; i++) front(out, cam, t, crowd(i, "town"), M("lake", `crowd${i + 1}`), { expr: i % 2 ? "awe" : "nervous" }, { idle: "extra" });
  for (let i = 0; i < 2; i++) front(out, cam, t, crowd(i, "bearer"), M("lake", `bearer${i + 1}`), { expr: "neutral" }, { idle: "extra" });
  front(out, cam, t, R.birbal, M("lake", "birbalWatch"), { expr: "stern" });
  if (o.man !== null) {
    const mp = o.man ?? M("lake", "poorBank");
    if (mp[1] < -0.05) wader(out, cam, t, chilled(poorManIn("water"), o.cold ?? 0), mp, { a: { sideView: false, expr: "nervous", pose: "fold", ...(o.manAct ?? {}) }, shiver: 0.35 });
    else front(out, cam, t, chilled(R.poorMan, o.cold ?? 0), mp, { expr: "nervous", ...(o.manAct ?? {}) }, { noBlob: true });
  }
  // POINTS.casket is the casket's centre; the stand's top is 0.16 m below it
  if (o.lid !== undefined) { const c = PT("lake", "casket"); casket(out, cam, [c[0], c[1] - 0.16, c[2]], o.lid); }
};
/** NIGHT (lake): the poor man CHEST-DEEP out in the lake (MARKS.poorWaterNight), in profile facing the lamp, hugging
 *  himself, drawn POOR_NIGHT_SCALE x so his face reads at 66 m, as a WADER (sets/lake_wader.ts: his body faint under
 *  the surface, the waterline, ripples that quicken when he shivers); the guards squat by the bonfire (fireside1..3).
 *  `tiles` = the tile view (17b): each guard stands beside his tile patch (guard1..3). `cold` 0..1 = how blue his face
 *  has gone; `shiver` 0..1 (default 0.6). Unless fx is false it also draws everyone's breath (his quicker, fx_beats
 *  breathAll / breathOf) and, in shot 16's window, the travelling spark down the curved thread into his hands
 *  (fx_beats spark): a scene that draws those itself passes fx: false. */
export const nightCast = (out: Stage, cam: CamInfo, t: number, o: { manAct?: Act; guards?: number; tiles?: boolean; cold?: number; shiver?: number; fx?: boolean } = {}) => {
  const man = wader(out, cam, t, chilled(poorManIn("water"), o.cold ?? 0), M("lake", "poorWaterNight"), { s: POOR_NIGHT_SCALE, a: { expr: "nervous", sideArm: "hold", ...(o.manAct ?? {}) }, shiver: o.shiver ?? 0.6 });
  const EX = ["grin", "stern", "nervous"] as const;
  for (let i = 0; i < (o.guards ?? 3); i++) {
    if (o.tiles) front(out, cam, t, lakeGuard(i), M("lake", `guard${i + 1}`), { expr: EX[i] }, { idle: "extra" });
    else front(out, cam, t, lakeGuard(i), M("lake", `fireside${i + 1}`), { mode: "squat", expr: EX[i], lookAt: PT("lake", "bonfire") }, { idle: "extra" });
  }
  if (o.fx === false) return;
  FX.spark(out, cam, t, { palm: tipWorld(cam, man) });
  FX.breathAll(out, cam, t, { skip: (pl) => pl === man });
  FX.breathOf(out, cam, man, t, { period: 2.3, size: 0.26 });
};
/** COURT: the emperor cross-legged on the throne-couch, six standing courtiers, four guards; from shot 8 the
 *  messenger, kneeling just left of the cushion so the emperor stays visible above him and to the right */
export const courtCast = (out: Stage, cam: CamInfo, t: number, o: { emperorAct?: Act; courtAct?: Act; messenger?: Act | null } = {}) => {
  front(out, cam, t, R.akbar, M("court", "emperor"), { mode: "cross", expr: "stern", ...(o.emperorAct ?? {}) }, { noBlob: true });
  for (let i = 0; i < 6; i++) front(out, cam, t, courtier(i), M("court", `courtier${i + 1}`), { expr: "neutral", ...(i < 3 ? o.courtAct ?? {} : {}) }, { idle: "extra" });
  for (let i = 0; i < 4; i++) front(out, cam, t, crowd(i, "guard"), M("court", `guard${i + 1}`), { expr: "stern" }, { idle: "extra" });
  // the messenger kneels (placeholder: toon mode "heels", sitting on his heels; CAST / MOTION add the one-knee kneel)
  if (o.messenger) front(out, cam, t, R.messenger, M("court", "messenger"), { mode: "heels", ...o.messenger });
};
export { along, ramp, M, PT };
