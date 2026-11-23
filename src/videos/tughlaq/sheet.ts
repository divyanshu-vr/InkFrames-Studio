// Cast sheet registry (owned by CAST): every character / pose / expression / prop / animal worth reviewing, drawn into
// its own 600 x 1000 design card (or a custom size). Rendered by the TughlaqCast composition (props page, cols, rows,
// only = name filter, bg):
//   node scripts/still.mjs src/sandboxes/tughlaq_cast/index.tsx TughlaqCast out/tughlaq/cast/c_ '[{"name":"cast","props":{"page":0,"cols":7,"rows":3,"only":["C "]}}]'
// Name prefixes: C cast (front), V side views, B busts (faces at medium-shot size), P poses, X extras (crowd()),
// H hand props in a hand, Q props alone (big), A animals.
import { Pen, bodyFront, bodySide, FrontOpts, SideOpts, Outfit, Expr, rad, heldNames, INK, drawHat } from "./toon";
import type { Viseme } from "./toonbase";
import { T, crowd, withLoad } from "./tcast";
import { ANIMALS } from "./animals";
import { LOOKS } from "./people";
import { PROPS, coinDraw } from "./props";

export type SheetItem = { name: string; draw: (p: Pen) => void; size?: [number, number] };
const L = rad(-125);
const front = (o: Outfit, opts: FrontOpts = {}) => (p: Pen) => bodyFront(p, o, { mode: "stand", expr: "smile", seed: 3, light: L, showFx: true, ...opts });
const side = (o: Outfit, opts: SideOpts = {}) => (p: Pen) => bodySide(p, o, { mode: "stand", expr: "smile", seed: 3, light: L, showFx: true, ...opts });
/** head-and-shoulders crop of a front view (expression checks at medium-shot size) */
const bust = (o: Outfit, opts: FrontOpts = {}, dy = 60, h = 620): ((p: Pen) => void) => (p: Pen) => {
  const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 600, h); g.clip(); g.translate(0, -dy);
  bodyFront(p, o, { mode: "stand", seed: 3, light: L, ...opts }); g.restore();
};
/** head-and-shoulders crop of a side view */
const bustSide = (o: Outfit, opts: SideOpts = {}, dy = 60, h = 620): ((p: Pen) => void) => (p: Pen) => {
  const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 600, h); g.clip(); g.translate(0, -dy);
  bodySide(p, o, { mode: "stand", seed: 3, light: L, ...opts }); g.restore();
};

const items: SheetItem[] = [];
const add = (name: string, draw: (p: Pen) => void, size?: [number, number]) => items.push({ name, draw, size });

// ---- the cast, front view ----
const DEF_EXPR: Partial<Record<keyof typeof T, Expr>> = { sultan: "smug", sultanOld: "proud", treasurer: "neutral", smith: "grin", changer: "nervous", scissorsKid: "grin", uncle: "neutral", herald: "grin" };
for (const [id, c] of Object.entries(T)) add(`C ${id}`, front(c.o, { expr: DEF_EXPR[id as keyof typeof T] ?? "smile", facing: 0 }));
// ---- side views (walkers and the leads) ----
add("V sultan walk", side(T.sultan.o, { mode: "walk", phase: 0.3, expr: "proud" }));
add("V sultan stand", side(T.sultan.o, { mode: "stand", expr: "smug" }));
add("V sultanOld", side(T.sultanOld.o, { mode: "stand", expr: "sad" }));
add("V treasurer", side(T.treasurer.o, { mode: "stand", expr: "neutral" }));
add("V herald", side(T.herald.o, { mode: "stand", expr: "grin" }));
add("V trader walk", side(T.trader.o, { mode: "walk", phase: 0.6, expr: "smug" }));
add("V smith walk", side(T.smith.o, { mode: "walk", phase: 0.1, expr: "grin" }));
add("V farmer walk", side(T.farmer.o, { mode: "walk", phase: 0.45, expr: "neutral" }));
add("V servant walk", side(T.servant.o, { mode: "walk", phase: 0.2, expr: "neutral" }));
add("V changer", side(T.changer.o, { mode: "stand", expr: "shock" }));
add("V woman walk", side(T.woman.o, { mode: "walk", phase: 0.7, expr: "smile" }));
add("V queue walk", side(crowd(0, "queue").o, { mode: "walk", phase: 0.15, expr: "neutral" }));
add("V scissorsKid walk", side(T.scissorsKid.o, { mode: "walk", phase: 0.5, expr: "grin" }));
add("V teacher", side(T.teacher.o, { mode: "stand", expr: "smile" }));
// ---- busts: faces at medium-shot size ----
const B: [keyof typeof T, Expr[]][] = [
  ["sultan", ["smug", "proud", "shock", "stern", "grin", "nervous"]], ["sultanOld", ["sad", "pained", "proud", "smile_closed"]],
  ["treasurer", ["neutral", "stern", "smug", "doubletake", "dazed"]], ["smith", ["grin", "wink", "smug", "laugh"]],
  ["changer", ["neutral", "shock", "doubletake", "awe", "nervous"]], ["herald", ["grin", "fierce"]], ["trader", ["smug", "neutral"]],
  ["taxman", ["stern", "pained"]], ["farmer", ["smile", "neutral"]], ["teacher", ["smile", "confident", "nervous"]],
  ["scissorsKid", ["grin", "smug", "laugh"]], ["uncle", ["neutral", "smile"]], ["merchant", ["grin"]], ["woman", ["smile"]], ["mint", ["neutral"]], ["whisk", ["smile_closed"]],
];
for (const [id, ex] of B) for (const e of ex) add(`B ${id} ${e}`, bust(T[id].o, { expr: e, facing: 0 }), [600, 620]);
for (const [id, e, f] of [["sultan", "smug", 1], ["treasurer", "neutral", -1], ["smith", "wink", 1], ["changer", "shock", -1], ["trader", "smug", 1], ["herald", "grin", -1]] as [keyof typeof T, Expr, -1 | 1][])
  add(`B ${id} 3q`, bust(T[id].o, { expr: e, facing: f }), [600, 620]);
for (const [id, e] of [["sultan", "smug"], ["sultanOld", "sad"], ["treasurer", "stern"], ["trader", "neutral"], ["smith", "grin"], ["changer", "shock"]] as [keyof typeof T, Expr][])
  add(`B ${id} profile`, bustSide(T[id].o, { expr: e }), [600, 620]);
// ---- poses (MOTION owns the poses; these are the existing ones) ----
const poses: [string, Outfit, FrontOpts][] = [
  ["sultan hold coin", T.sultan.o, { pose: "raise", hold: "coin", expr: "smug" }], ["sultan point", T.sultan.o, { pose: "point", expr: "confident" }],
  ["sultan seal", T.sultan.o, { pose: "hold", hold: "seal", expr: "proud" }], ["sultan decree", T.sultan.o, { pose: "hold", hold: "scrollOpen", expr: "proud" }],
  ["sultan sit", T.sultan.o, { mode: "sit", pose: "sit", hold: null, hold2: null, expr: "smug" }], ["sultanOld facepalm", T.sultanOld.o, { pose: "facepalm", expr: "pained" }],
  ["sultanOld cheer", T.sultanOld.o, { pose: "cheer", expr: "proud" }], ["treasurer ledger", T.treasurer.o, { pose: "hold", hold: "ledger", expr: "stern" }],
  ["treasurer pot", T.treasurer.o, { pose: "hold", hold: "pot", expr: "neutral" }], ["treasurer fall", T.treasurer.o, { mode: "fall", expr: "dazed" }],
  ["herald drum", T.herald.o, { pose: "drum", k: 0.3, expr: "grin" }], ["herald baton", T.herald.o, { pose: "raise", hold: "baton", expr: "grin" }],
  ["whisk wave", T.whisk.o, { pose: "wave", hold: "whisk", k: 0.2, expr: "smile_closed" }], ["mint hammer", T.mint.o, { pose: "raise", hold: "hammer", expr: "neutral" }],
  ["servant pots", T.servant.o, { pose: "lift", hold: "potStack", expr: "nervous" }], ["smith coins", T.smith.o, { pose: "hold", hold: "coinFan", expr: "wink" }],
  ["smith hammer", T.smith.o, { pose: "raise", hold: "hammer", expr: "grin" }], ["farmer pour", T.farmer.o, { pose: "pour", hold: "basket", k: 0.6, expr: "smile" }],
  ["taxman coin", T.taxman.o, { pose: "raise", hold: "coin", expr: "stern" }], ["scribe sit", T.scribe.o, { mode: "sit", pose: "sit", hold: "ledgerOpen", hold2: "reedPen", expr: "neutral" }],
  ["trader whip", T.trader.o, { pose: "point", hold: "whip", expr: "smug" }], ["merchant sack", T.merchant.o, { pose: "offer", hold: "sack", expr: "grin" }],
  ["changer balance", T.changer.o, { pose: "raise", hold: "balance", expr: "neutral" }], ["changer sit", T.changer.o, { mode: "sit", pose: "sit", hold: "touchstone", hold2: "coin", expr: "nervous" }],
  ["woman pot", { ...T.woman.o, tx: { ...(T.woman.o as { tx?: object }).tx, load: "pot" } } as Outfit, { expr: "smile" }],
  ["teacher star", T.teacher.o, { pose: "raise", hold: "paperStar", expr: "confident" }], ["scissors kid", T.scissorsKid.o, { pose: "hold", hold: "scissors", expr: "grin" }],
  ["kid rupee", T.scissorsKid.o, { pose: "offer", hold: "rupee20", expr: "smug" }], ["uncle samosa", T.uncle.o, { pose: "hold", hold: "samosa", expr: "smile" }],
  ["uncle shrug", T.uncle.o, { pose: "shrug", expr: "neutral" }], ["guard shield", crowd(0, "guard").o, { hold: "shield", side: -1, expr: "stern" }],
  ["shovel", crowd(0, "village").o, { pose: "hold", hold: "shovel", expr: "neutral" }],
];
for (const [k, o, f] of poses) add(`P ${k}`, front(o, f));
// ---- MOTION checks: the talking mouth (visemes) through the beards, the acting expressions under the turbans ----
const VIS: [string, Viseme][] = [
  ["MBP", { open: 0, round: 0, wide: 0, fv: 0, mbp: 1, k: 1 }], ["small", { open: 0.35, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["A", { open: 1, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }], ["O", { open: 0.6, round: 1, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["E", { open: 0.3, round: 0, wide: 1, fv: 0, mbp: 0, k: 1 }], ["FV", { open: 0, round: 0, wide: 0, fv: 1, mbp: 0, k: 1 }],
];
const MX: Expr[] = ["side_eye", "scoff", "eyeroll", "deadpan", "frozen_smile", "faint"];
for (const id of ["sultan", "sultanOld", "treasurer"] as const) {
  for (const [n, v] of VIS) add(`M ${id} vis ${n}`, bust(T[id].o, { expr: id === "treasurer" ? "neutral" : "smug", vis: v, talk: true, facing: 0 }), [600, 620]);
  for (const e of MX) add(`M ${id} ${e}`, bust(T[id].o, { expr: e, facing: 0, tw: 0.4 }), [600, 620]);
}
add("M sultan vis A 3q", bust(T.sultan.o, { expr: "smug", vis: VIS[2][1], talk: true, facing: 1 }), [600, 620]);
add("M treasurer vis O 3q", bust(T.treasurer.o, { expr: "neutral", vis: VIS[3][1], talk: true, facing: -1 }), [600, 620]);
add("M treasurer eyeroll 3q", bust(T.treasurer.o, { expr: "eyeroll", facing: -1 }), [600, 620]);
add("M sultan profile A", bustSide(T.sultan.o, { expr: "smug", vis: VIS[2][1], talk: true }), [600, 620]);
// ---- MOTION's new poses with the CAST props ----
const N2: [string, Outfit, FrontOpts][] = [
  ["mint hammer top", T.mint.o, { pose: "hammer", k: 0.7, expr: "neutral" }], ["mint hammer swing", T.mint.o, { pose: "hammer", k: 0.95, expr: "neutral" }],
  ["mint hammer strike", T.mint.o, { pose: "hammer", k: 0, expr: "neutral" }], ["smith squat hammer L", T.smith.o, { mode: "squat", pose: "hammer", k: 0.7, side: -1, expr: "grin" }],
  ["kid scissors", T.scissorsKid.o, { pose: "scissors", k: 0.25, hold2: "paperStar", expr: "grin" }], ["kid scissors L", T.scissorsKid.o, { pose: "scissors", k: 0.6, side: -1, expr: "tongue_out" }],
  ["shovel dig", crowd(0, "village").o, { pose: "shovel", k: 0, expr: "neutral" }], ["shovel lift", crowd(0, "village").o, { pose: "shovel", k: 0.55, expr: "neutral" }],
  ["shovel throw", crowd(0, "village").o, { pose: "shovel", k: 0.72, expr: "neutral" }], ["shovel dig L", crowd(1, "village").o, { pose: "shovel", k: 0, side: -1, expr: "neutral" }],
  ["queue sack shoulder", withLoad(crowd(0, "queue").o, null), { pose: "sack_shoulder", hold: "sackBig", expr: "neutral" }], ["queue sack shoulder L", withLoad(crowd(1, "queue").o, null), { pose: "sack_shoulder", hold: "sackBig", side: -1, expr: "smug" }],
  ["woman pot head", T.woman.o, { pose: "carry_head", hold: "potHead", expr: "smile" }], ["servant tower head", T.servant.o, { pose: "carry_head", hold: "potStackHead", k: 0.3, expr: "nervous" }],
  ["farmer basket head", T.farmer.o, { pose: "carry_head", hold: "basketHead", expr: "smile" }], ["queue sack head", withLoad(crowd(2, "queue").o, null), { pose: "carry_head", hold: "sackHead", expr: "neutral" }],
  ["merchant cradle", T.merchant.o, { pose: "cradle", hold: "coinCradle", expr: "cradle_awe" }], ["sultan coin up", T.sultan.o, { pose: "coin_up", hold: "coin", expr: "smug" }],
  ["changer bite", T.changer.o, { pose: "bite", hold: "coin", expr: "bite" }], ["smith flick cocked", T.smith.o, { pose: "flick", hold: "coin", k: 0.2, expr: "sly_wink" }],
  ["smith flick", T.smith.o, { pose: "flick", hold: "coin", k: 0.6, expr: "smug" }], ["kid slap", T.scissorsKid.o, { pose: "slap", hold: "rupee20", k: 0.7, expr: "smug" }],
  ["changer juggle", T.changer.o, { pose: "juggle", hold: "coin", k: 0.25, expr: "hot_ouch" }], ["herald announce", T.herald.o, { pose: "announce", hold: "baton", expr: "grin" }],
  ["treasurer fold", T.treasurer.o, { pose: "fold", expr: "deadpan" }], ["treasurer stiff", T.treasurer.o, { pose: "stiff", expr: "faint" }],
  ["sultan heels", T.sultan.o, { mode: "heels", pose: "sit_heels", expr: "smug" }], ["farmer squat", T.farmer.o, { mode: "squat", pose: "squat", expr: "neutral" }],
  ["treasurer squat", T.treasurer.o, { mode: "squat", pose: "squat", expr: "eyeroll" }], ["sultanOld heels", T.sultanOld.o, { mode: "heels", pose: "sit_heels", expr: "sad" }],
];
for (const [k, o, f] of N2) add(`N ${k}`, front(o, f));
// ---- FIX ROUND 1 checks: bare torsos (navel dot only), the fan, the degchi, coins, cotton sacks ----
add("F smith", front(T.smith.o, { expr: "grin" }));
add("F smith side", side(T.smith.o, { mode: "stand", expr: "grin" }));
add("F mint", front(T.mint.o, { expr: "neutral" }));
add("F villageKid", front(T.villageKid.o, { expr: "smile" }));
add("F smith fan", front(T.smith.o, { pose: "offer", side: -1, hold: "coinFan", expr: "sly_wink" }));
add("F coinFan alone", (p: Pen) => { PROPS.get("coinFan")!(p, 300, 420, 3.4, { side: 1, light: L }); p.dot(300, 420, 5.5 * 3.4, INK); }, [600, 600]);
add("F servant potStack", front(T.servant.o, { pose: "lift", hold: "potStack", k: 0.3, expr: "nervous" }));
add("F pot head-size", (p: Pen) => { PROPS.get("pot")!(p, 300, 330, 2.3, { side: 1, light: L, scale: 2.6 }); }, [600, 600]);
add("F coins", (p: Pen) => {
  coinDraw(p, 150, 170, 110, "copper", { side: 1, light: L }, -1, 2, true); coinDraw(p, 450, 170, 110, "silver", { side: 1, light: L }, -1, 1, true);
  coinDraw(p, 150, 440, 110, "gold", { side: 1, light: L }, -1, 1, true); coinDraw(p, 450, 440, 110, "copper", { side: 1, light: L }, -1, 5);
}, [600, 600]);
add("F sacks", (p: Pen) => {
  PROPS.get("sack")!(p, 140, 120, 2.6, { side: 1, light: L }); PROPS.get("sackBig")!(p, 400, 100, 2.6, { side: 1, light: L });
  PROPS.get("sackHead")!(p, 300, 560, 2.2, { side: 1, light: L });
}, [600, 600]);
add("F queue sack back", front(crowd(0, "queue").o, { expr: "neutral" }));
// ---- riding (MOTION's ride pose: the hips at the standing height = the saddle) and sitting cross-legged ----
add("R trader ride", front(T.trader.o, { mode: "ride", pose: "ride", expr: "smug" }));
add("R trader ride whip", front(T.trader.o, { mode: "ride", pose: "point", hold: "whip", k: 0.3, expr: "smug" }));
add("R trader ride side", side(T.trader.o, { mode: "ride", expr: "smug" }));
add("R merchant ride", front(T.merchant.o, { mode: "ride", pose: "ride", expr: "nervous" }));
add("R changer cross", front(T.changer.o, { mode: "cross", pose: "sit_cross", expr: "neutral" }));
add("R changer cross balance", front(T.changer.o, { mode: "cross", pose: "raise", hold: "balance", expr: "side_eye" }));
add("R scribe cross", front(T.scribe.o, { mode: "cross", pose: "sit_cross", expr: "neutral" }));
add("R scribe cross write", front(T.scribe.o, { mode: "cross", pose: "sit", hold: "ledgerOpen", hold2: "reedPen", expr: "deadpan" }));
// ---- MOTION's hat gag: the headgear alone (toon.ts drawHat, flying off) and the head left without it (hatOff) ----
for (const [id, ang] of [["sultan", 0], ["treasurer", -18], ["whisk", 14], ["herald", 0], ["taxman", -8], ["trader", 10], ["mint", 0], ["teacher", 0]] as [keyof typeof T, number][])
  add(`Z hat ${id}`, (p: Pen) => drawHat(p, T[id].o, 300, 330, 1, ang, L), [600, 600]);
for (const id of ["sultan", "treasurer", "whisk", "taxman"] as (keyof typeof T)[]) add(`Z hatOff ${id}`, bust(T[id].o, { expr: "shock", hatOff: true, facing: 0 }), [600, 620]);
// ---- extras ----
for (let i = 0; i < LOOKS.court; i++) add(`X court ${i}`, front(crowd(i, "court").o, { expr: i % 2 ? "smile" : "neutral" }));
for (let i = 0; i < LOOKS.guard; i++) add(`X guard ${i}`, front(crowd(i, "guard").o, { expr: "stern" }));
for (let i = 0; i < LOOKS.village; i++) add(`X village ${i}`, front(crowd(i, "village").o, { expr: i % 3 ? "smile" : "neutral" }));
for (let i = 0; i < LOOKS.queue; i++) add(`X queue ${i}`, front(crowd(i, "queue").o, { expr: "neutral", mode: "stroll", phase: i * 0.13 }));
for (let i = 0; i < LOOKS.class; i++) add(`X class ${i}`, front(crowd(i, "class").o, { expr: i % 3 ? "grin" : "smug" }));
// ---- hand props: in the goldsmith's hand (hold pose), and alone at 2.6x on a 600 x 600 card ----
for (const h of heldNames()) add(`H ${h}`, front(T.smith.o, { pose: "hold", hold: h, expr: "smile" }));
for (const [h, draw] of PROPS) add(`Q ${h}`, (p: Pen) => {
  const g = p.g; g.save(); g.translate(300, 330); g.scale(2.6, 2.6); g.translate(-300, -330);
  draw(p, 300, 330, 2.36, { side: 1, light: L, k: 0.5 });
  g.restore();
  p.dot(300, 330, 5.5 * 2.36 * 2.6, INK);
}, [600, 600]);
// ---- the horse (2D card): walk cycle, expressions, the front 3/4 view, the sack ----
const HC = ANIMALS.horse;
if (HC) {
  for (const ph of [0, 0.25, 0.5, 0.75]) add(`A horse walk ${ph}`, (p) => HC.draw(p, { light: L, phase: ph, view: "side" }), [HC.card[0], HC.card[1]]);
  for (const e of ["calm", "sideEye", "shock", "smug"]) add(`A horse ${e}`, (p) => HC.draw(p, { light: L, view: "side", expr: e, sack: e === "sideEye" }), [HC.card[0], HC.card[1]]);
  for (const e of ["calm", "sideEye"]) add(`A horse front ${e}`, (p) => HC.draw(p, { light: L, view: "front", expr: e, phase: 0.2 }), [HC.card[0], HC.card[1]]);
}

export const SHEET: SheetItem[] = items;
