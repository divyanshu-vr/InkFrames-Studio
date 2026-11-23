// Cast review sheet items of "Birbal's Khichdi" (owned by CAST): every character, view, expression and prop on its own
// 600 x 1000 design card (or a custom size). Rendered by the BirbalCast composition (props page, cols, rows, only):
//   node scripts/birbal-still.mjs src/sandboxes/birbal_cast/index.tsx BirbalCast out/birbal/cast/c_ '[{"name":"cast","props":{"page":0,"cols":7,"rows":4,"only":["C "]}}]'
// Name prefixes (the "only" filter matches substrings):
//   "C "  the cast front-on (and their poses: throne, squat, quilt, water)     "V "  the cast in profile
//   "B "  busts with the expressions the plan needs                             "M "  the talking mouth (visemes)
//   "Pl " the emperor's plume, his mood (rcast.ts plumed())                     "X "  extras
//   "H "  hand props in a hand                                                  "K "  prop cards (props.ts PROP_CARDS)
//   "A "  the cat                                                               "Ln " the hero line-up (one wide card)
//   "F ", "Fm ", "Fe ", "Fc "  THE FACE REGRESSION (faceref.ts; scripts/birbal_faceref.py): never change these cards.
// This film stages people front-on or in profile only (the cards have no back view).
import { Pen, bodyFront, bodySide, FrontOpts, SideOpts, Outfit, Expr, rad, INK, drawHat, handPos, handPosSide, P2 } from "./toon";
import type { Viseme } from "./toonbase";
import { R, courtier, lakeGuard, crowd, plumed, poorManIn, chilled } from "./rcast";
import type { CrowdKind, Char } from "./rcast";
import { ANIMALS, CAT } from "./animals";
import type { AnimalOpts } from "./animals";
import { PROPS, PROP_CARDS, BIRBAL_PROPS, mohurDraw } from "./props";
import { REF, refCourtier, refGuard, refTown } from "./faceref";
import type { RefId } from "./faceref";
import { EXPRS } from "./toonbase";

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
type Id = keyof typeof R;

// ---- C: the cast front-on ----
const DEF_EXPR: Partial<Record<Id, Expr>> = { birbal: "serene", akbar: "stern", poorMan: "nervous", messenger: "nervous", contractor: "smug", owner: "stern" };
for (const [id, c] of Object.entries(R)) add(`C ${id}`, front(c.o, { expr: DEF_EXPR[id as Id] ?? "smile", facing: 0 }));
for (let i = 0; i < 6; i++) add(`C courtier${i + 1}`, front(courtier(i).o, { expr: i < 3 ? "smug" : "smile" }));
for (let i = 0; i < 3; i++) add(`C lakeGuard${i + 1}`, front(lakeGuard(i).o, { expr: ["grin", "stern", "nervous"][i] as Expr }));
add("C akbar throne", front(R.akbar.o, { mode: "cross", expr: "deadpan" }));
add("C birbal squat fan", front(R.birbal.o, { mode: "squat", expr: "serene", pose: "raise", hold: "palmFan", side: -1 }));
add("C poorMan water", front(poorManIn("water").o, { expr: "nervous" }));
add("C poorMan quilt cup", front(poorManIn("quilt").o, { mode: "cross", pose: "hold", hold: "clayCup", expr: "relief" }));
add("C poorMan casket", front(R.poorMan.o, { pose: "cradle", hold: "casket", k: 1, expr: "grin" }));
add("C poorMan cold", front(chilled(poorManIn("water"), 1).o, { expr: "pained" }));
add("C messenger staff", front(R.messenger.o, { hold: "staff", expr: "nervous" }));
add("C messenger heels", front(R.messenger.o, { mode: "heels", expr: "pained" }));
add("C lakeGuard1 spear", front(lakeGuard(0).o, { hold: "spear", expr: "grin" }));
add("C lakeGuard2 fold", front(lakeGuard(1).o, { pose: "fold", expr: "stern" }));
add("C lakeGuard3 cold", front(chilled(lakeGuard(2), 1).o, { pose: "offer", expr: "nervous" }));
add("C contractor squat", front(R.contractor.o, { mode: "squat", pose: "raise", hold: "palmFan", side: -1, expr: "smug" }));
add("C contractor chai", front(R.contractor.o, { mode: "squat", pose: "hold", hold: "chaiGlass", expr: "neutral" }));
add("C owner hips", front(R.owner.o, { pose: "hips", expr: "scoff" }));
add("C owner phone", front(R.owner.o, { pose: "raise", hold: "phone", expr: "stern" }));
add("C akbar head turned up", front(plumed(R.akbar, { lift: 0.3 }).o, { turn: 0.7, nod: -0.7, lookY: -0.8, expr: "doubletake" }));
add("C akbar arms up", front(plumed(R.akbar, { lift: 1.2 }).o, { pose: "cheer", k: 0.3, expr: "angry" }));
add("C birbal looks down", front(R.birbal.o, { mode: "squat", turn: -0.5, nod: 0.7, expr: "serene" }));
add("C lakeGuard1 turned", front(lakeGuard(0).o, { turn: -0.7, expr: "grin", pose: "offer" }));
add("C courtiers point", front(courtier(0).o, { pose: "point", expr: "smug", turn: 0.4 }));
// ---- V: the cast in profile ----
for (const [id, c] of Object.entries(R)) add(`V ${id}`, side(c.o, { expr: DEF_EXPR[id as Id] ?? "smile" }));
for (let i = 0; i < 3; i++) add(`V courtier${i + 1}`, side(courtier(i).o, { expr: "smug" }));
add("V lakeGuard1", side(lakeGuard(0).o, { expr: "grin" }));
add("V lakeGuard2", side(lakeGuard(1).o, { expr: "stern" }));
add("V akbar walk", side(R.akbar.o, { mode: "walk", phase: 0.3, expr: "stern" }));
add("V akbar walk 2", side(R.akbar.o, { mode: "walk", phase: 0.8, expr: "stern" }));
add("V akbar looks up", side(plumed(R.akbar, { lift: 0.2 }).o, { headTilt: -34, lookY: -1, expr: "doubletake" }));
add("V akbar arms up", side(plumed(R.akbar, { lift: 1.1 }).o, { arm: "wave", k: 0.25, expr: "angry" }));
add("V akbar stoops (the cold finger)", side(R.akbar.o, { mode: "stoop", expr: "hot_ouch" }));
add("V courtier1 walk", side(courtier(0).o, { mode: "walk", phase: 0.3, expr: "smug" }));
add("V birbal fan", side(R.birbal.o, { arm: "hold", hold: "palmFan", expr: "serene" }));
add("V birbal fan to the fire", side(R.birbal.o, { arm: "hold", hold: "palmFan", cord: 8, k: 0.25, expr: "serene" }));
add("V birbal bow (never by the fire)", side(R.birbal.o, { mode: "kneel", k: 0.2, expr: "serene" }));
add("V poorMan water", side(poorManIn("water").o, { expr: "nervous" }));
add("V poorMan cold", side(chilled(poorManIn("water"), 1).o, { expr: "pained" }));
add("V messenger staff", side(R.messenger.o, { arm: "hold", hold: "staff", expr: "nervous" }));
add("V contractor fan", side(R.contractor.o, { arm: "hold", hold: "palmFan", expr: "smug" }));
// ---- B: busts with the expressions the plan needs (VISUAL_PLAN §4 "key acting") ----
const BUSTS: [Id, Expr[]][] = [
  ["birbal", ["serene", "smile_closed", "smug", "neutral", "side_eye", "talk_smile"]],
  ["akbar", ["stern", "shock", "deadpan", "angry", "smug", "doubletake", "laugh", "grin", "hot_ouch"]],
  ["poorMan", ["nervous", "pained", "sad", "relief", "awe", "grin"]],
  ["messenger", ["nervous", "pained", "dazed"]],
  ["contractor", ["smug", "smile", "neutral"]], ["owner", ["stern", "scoff", "doubletake"]],
];
for (const [id, list] of BUSTS) for (const e of list) add(`B ${id} ${e}`, bust(R[id].o, { expr: e, facing: 0 }, 20, 620), [600, 620]);
for (const e of ["stern", "laugh", "shock", "smug"] as Expr[]) add(`B akbar side ${e}`, bustSide(R.akbar.o, { expr: e }, 20, 620), [600, 620]);
for (const e of ["serene", "smile_closed", "talk_smile"] as Expr[]) add(`B birbal side ${e}`, bustSide(R.birbal.o, { expr: e }, 20, 620), [600, 620]);
for (const e of ["nervous", "awe"] as Expr[]) add(`B poorMan side ${e}`, bustSide(poorManIn("water").o, { expr: e }, 20, 620), [600, 620]);
add("B poorMan side cold", bustSide(chilled(poorManIn("water"), 1).o, { expr: "pained" }, 20, 620), [600, 620]);
for (let i = 0; i < 3; i++) add(`B courtier${i + 1} smug`, bust(courtier(i).o, { expr: "smug" }, 20, 620), [600, 620]);
for (let i = 0; i < 3; i++) add(`B lakeGuard${i + 1}`, bust((i === 2 ? chilled(lakeGuard(2), 1) : lakeGuard(i)).o, { expr: (["grin", "stern", "nervous"] as Expr[])[i] }, 20, 620), [600, 620]);
// ---- M: the talking mouth (visemes) on the two speakers (lines 12-15) ----
const VIS: [string, Viseme][] = [
  ["MBP", { open: 0, round: 0, wide: 0, fv: 0, mbp: 1, k: 1 }], ["small", { open: 0.35, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["A", { open: 1, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }], ["O", { open: 0.6, round: 1, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["E", { open: 0.3, round: 0, wide: 1, fv: 0, mbp: 0, k: 1 }], ["FV", { open: 0, round: 0, wide: 0, fv: 1, mbp: 0, k: 1 }],
];
for (const id of ["akbar", "birbal"] as const) for (const [n, v] of VIS) add(`M ${id} vis ${n}`, bust(R[id].o, { expr: id === "akbar" ? "stern" : "serene", vis: v, talk: true, facing: 0 }, 20, 620), [600, 620]);
for (const [n, v] of VIS) add(`M akbar side vis ${n}`, bustSide(R.akbar.o, { expr: "angry", vis: v, talk: true }, 20, 620), [600, 620]);
// ---- Pl: the emperor's plume is his mood (rcast.ts plumed) ----
const PLUME: [string, { bend?: number; lift?: number; sway?: number }, Expr][] = [
  ["rest", {}, "stern"], ["puzzled 0.5", { bend: 0.5 }, "doubletake"], ["question mark", { bend: 1 }, "scoff"], ["upright (anger)", { lift: 1.2 }, "angry"],
  ["limp", { lift: 0 }, "sad"], ["shake left", { sway: -14, lift: 0.7 }, "laugh"], ["shake right", { sway: 14, lift: 0.7 }, "laugh"],
];
for (const [n, m, e] of PLUME) add(`Pl front ${n}`, bust(plumed(R.akbar, m).o, { expr: e, facing: 0 }, 0, 560), [600, 560]);
for (const [n, m, e] of PLUME) add(`Pl side ${n}`, bustSide(plumed(R.akbar, m).o, { expr: e }, 0, 560), [600, 560]);
// ---- X: extras ----
const KINDS: [CrowdKind, number][] = [["town", 8], ["bearer", 2], ["guard", 4]];
for (const [k, n] of KINDS) for (let i = 0; i < n; i++) add(`X ${k} ${i}`, front(crowd(i, k).o, { expr: i % 2 ? "smile" : "neutral" }));
for (const [k, i] of [["town", 0], ["town", 1], ["town", 6], ["bearer", 0], ["guard", 0]] as [CrowdKind, number][]) add(`X ${k} ${i} side`, side(crowd(i, k).o, { expr: "neutral" }));
// ---- H: hand props in a hand ----
const HOLDER: Record<string, [Outfit, FrontOpts]> = {
  palmFan: [R.birbal.o, { pose: "raise", hold: "palmFan", k: 0.1 }], palmFanPoint: [R.birbal.o, { mode: "squat", pose: "point", hold: "palmFanPoint", side: -1 }],
  palmFanLow: [R.contractor.o, { mode: "squat", pose: "offer", hold: "palmFanLow", side: -1 }], staff: [R.messenger.o, { hold: "staff" }], spear: [lakeGuard(1).o, { hold: "spear" }],
  clayCup: [poorManIn("quilt").o, { mode: "cross", pose: "sip", hold: "clayCup", k: 0.7 }], chaiGlass: [R.contractor.o, { pose: "sip", hold: "chaiGlass", k: 0.2 }],
  helmet: [R.contractor.o, { pose: "hold", hold: "helmet" }], phone: [R.owner.o, { pose: "raise", hold: "phone" }], casket: [R.akbar.o, { pose: "hold", hold: "casket", k: 0 }],
  mohur: [R.poorMan.o, { pose: "coin_up", hold: "mohur" }], mohurSq: [R.poorMan.o, { pose: "coin_up", hold: "mohurSq" }],
};
for (const h of BIRBAL_PROPS) if (PROPS.has(h)) add(`H ${h}`, front(HOLDER[h][0], { expr: "smile", ...HOLDER[h][1] }));
// ---- K: prop cards (drawn at 1 design unit = 1 unit; their real sizes are props.ts PROP_S) ----
const KARD = (name: string, o: AnimalOpts = {}) => (p: Pen) => PROP_CARDS[name].draw(p, { light: L, ...o });
const kadd = (label: string, name: string, o: AnimalOpts = {}) => add(`K ${label}`, KARD(name, o), [PROP_CARDS[name].card[0], PROP_CARDS[name].card[1]]);
kadd("casket shut", "casket", { phase: 0 }); kadd("casket lid lifting", "casket", { phase: 0.35 }); kadd("casket open", "casket", { phase: 1 });
kadd("casketPole", "casketPole", { phase: 0 }); kadd("casketPole lowered", "casketPole", { trunk: 1 }); kadd("carryPole", "carryPole");
kadd("slungPot", "slungPot"); kadd("slungPot today", "slungPot", { expr: "face" }); kadd("quilt", "quilt"); kadd("helmet", "helmet"); kadd("spearStuck", "spearStuck");
add("K mohur round", (p) => mohurDraw(p, 300, 300, 240, false, { light: L }), [600, 600]);
add("K mohur square", (p) => mohurDraw(p, 300, 300, 240, true, { light: L }), [600, 600]);
// ---- A: the cat (animals.ts registerAnimal("cat"); catCue stages it with its idle) ----
const ANI = (name: string, o: AnimalOpts) => (p: Pen) => ANIMALS[name].draw(p, { light: L, ...o });
const CATS: [string, AnimalOpts][] = [
  ["stares up", {}], ["tail flick", { tail: 1 }], ["ear twitch", { ear: 1 }], ["blink", { blink: 1 }], ["offended look", { turn: 1, expr: "offended", look: -0.9 }],
  ["turning", { turn: 0.5, up: 0.5, expr: "offended", look: -0.6 }], ["ears flat", { flat: 1, expr: "shock", tail: -1 }], ["level", { up: 0, look: 0.6 }],
  ["today: ginger", { cat: "ginger" }], ["today: ginger offended", { cat: "ginger", turn: 1, expr: "offended" }], ["spare: pied", { cat: "pied" }],
];
if (ANIMALS.cat) for (const [n, o] of CATS) add(`A cat ${n}`, ANI("cat", o), [CAT.card[0], CAT.card[1]]);
// ---- Ln: the hero line-up at one scale (out/birbal/cast/lineup.png is cropped from this card) ----
const LINE: [string, Char | null, FrontOpts][] = [
  ["Birbal", R.birbal, { expr: "serene", hold: "palmFan" }], ["Emperor Akbar", R.akbar, { expr: "confident" }], ["the poor man", R.poorMan, { expr: "smile" }], ["the messenger", R.messenger, { expr: "nervous", hold: "staff" }],
  ["courtier 1", courtier(0), { expr: "smug" }], ["courtier 2", courtier(1), { expr: "grin" }], ["courtier 3", courtier(2), { expr: "smug" }], ["a lake guard", lakeGuard(0), { expr: "grin", hold: "spear" }],
  ["the cat", null, {}], ["the contractor|(today)", R.contractor, { expr: "smug", hold: "palmFan" }], ["the house owner|(today)", R.owner, { expr: "scoff", pose: "hips" }],
];
const LW = 330, LCAT = 520, LGY = 1040, LNW = (LINE.length - 1) * LW + LCAT + 80, LNH = 1170, SU0 = 0.00216;
add("Ln lineup", (p) => {
  const g = p.g;
  let x0 = 40;
  LINE.forEach(([label, c, fo]) => {
    const w = c ? LW : LCAT, x = x0 + w / 2;
    x0 += w;
    g.save(); g.translate(x, LGY);
    if (c) { const s = c.s ?? 1; g.scale(s, s); g.translate(-300, -975); bodyFront(p, c.o, { mode: "stand", seed: (c.i % 7) + 1, light: L, facing: 0, ...fo }); }
    else { const s = CAT.h / (CAT.tall * SU0); g.scale(s, s); g.translate(-CAT.card[2], -CAT.card[3]); ANIMALS.cat.draw(p, { light: L }); }
    g.restore();
    if (!c) {
      // the cat again, enlarged in a ring (it is 0.44 m tall: at the line-up's scale its face is too small to judge)
      const k = (2.5 * CAT.h) / (CAT.tall * SU0), cy = LGY - 600;
      g.save(); g.beginPath(); g.arc(x, cy, 250, 0, Math.PI * 2); g.fillStyle = "#ece7f7"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#241726"; g.stroke(); g.clip();
      g.translate(x + 10, cy + 235); g.scale(k, k); g.translate(-CAT.card[2], -CAT.card[3]); ANIMALS.cat.draw(p, { light: L });
      g.restore();
      g.fillStyle = "#241726"; g.font = "bold 24px sans-serif"; g.textAlign = "center"; g.fillText("enlarged x2.5", x, cy + 290);
    }
    g.fillStyle = "#241726"; g.font = "bold 30px sans-serif"; g.textAlign = "center";
    label.split("|").forEach((ln, j) => g.fillText(ln, x, LGY + 62 + j * 36));
  });
}, [LNW, LNH]);

// ---- F: THE FACE REGRESSION (faceref.ts: the foundation's placeholder outfits, frozen). "F " = the foundation's 28 "B "
// busts, "Fm " = its 12 "M " viseme busts, "Fe " = every expression front-on and in profile, "Fc " = the old costume
// paths full-length. These cards must never change by one pixel (scripts/birbal_faceref.py compares them). ----
const FB: [RefId, Expr[]][] = [
  ["birbal", ["serene", "smile_closed", "smug", "neutral"]],
  ["akbar", ["stern", "shock", "angry", "smug", "doubletake", "laugh", "grin"]],
  ["poorMan", ["nervous", "sad", "relief", "awe", "grin"]],
  ["messenger", ["nervous", "pained", "dazed"]],
  ["contractor", ["smug", "smile"]], ["owner", ["stern", "doubletake"]],
];
for (const [id, list] of FB) for (const e of list) add(`F ${id} ${e}`, bust(REF[id], { expr: e, facing: 0 }), [600, 620]);
for (const e of ["stern", "laugh", "shock"] as Expr[]) add(`F akbar side ${e}`, bustSide(REF.akbar, { expr: e }), [600, 620]);
for (const e of ["serene", "smile_closed"] as Expr[]) add(`F birbal side ${e}`, bustSide(REF.birbal, { expr: e }), [600, 620]);
for (const id of ["akbar", "birbal"] as const) for (const [n, v] of VIS) add(`Fm ${id} vis ${n}`, bust(REF[id], { expr: id === "akbar" ? "stern" : "serene", vis: v, talk: true, facing: 0 }), [600, 620]);
for (const e of EXPRS) add(`Fe front ${e}`, bust(REF.messenger, { expr: e, facing: 0, tw: 0.3 }), [600, 620]);
for (const e of EXPRS) add(`Fe side ${e}`, bustSide(REF.akbar, { expr: e, tw: 0.3 }), [600, 620]);
for (const id of Object.keys(REF) as RefId[]) { add(`Fc ${id}`, front(REF[id], { facing: 0 })); add(`Fc ${id} side`, side(REF[id], {})); }
for (let i = 0; i < 6; i++) add(`Fc courtier${i}`, front(refCourtier(i), { expr: "smug" }));
for (let i = 0; i < 4; i++) add(`Fc guard${i}`, front(refGuard(i), { expr: "stern" }));
for (let i = 0; i < 8; i++) add(`Fc town${i}`, front(refTown(i), { expr: "neutral" }));
add("Fc akbar cross", front(REF.akbar, { mode: "cross", expr: "stern" }));
add("Fc birbal squat", front(REF.birbal, { mode: "squat", expr: "serene" }));
add("Fc messenger heels", front(REF.messenger, { mode: "heels", expr: "nervous" }));
add("Fc akbar walk", side(REF.akbar, { mode: "walk", phase: 0.3, expr: "stern" }));
void INK; void drawHat; void handPos; void handPosSide;
export type { P2 };

export const SHEET: SheetItem[] = items;
