// Cast review sheet items of "Birbal's Khichdi" (owned by CAST): every character, view, expression and prop on its own
// 600 x 1000 design card (or a custom size). Rendered by the QueenCast composition (props page, cols, rows, only):
//   node scripts/queen-still.mjs src/sandboxes/queen_cast/index.tsx QueenCast out/queen/cast/c_ '[{"name":"cast","props":{"page":0,"cols":7,"rows":4,"only":["C "]}}]'
// Name prefixes (the "only" filter matches substrings):
//   "C "  the cast front-on (and their poses: throne, squat, quilt, water)     "V "  the cast in profile
//   "B "  busts with the expressions the plan needs                             "M "  the talking mouth (visemes)
//   "Pl " the emperor's plume, his mood (rcast.ts plumed())                     "X "  extras
//   "H "  hand props in a hand                                                  "K "  prop cards (props.ts PROP_CARDS)
//   "A "  the cat                                                               "Ln " the hero line-up (one wide card)
//   "F ", "Fm ", "Fe ", "Fc "  THE FACE REGRESSION (faceref.ts; scripts/queen_faceref.py): never change these cards.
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
import { Q, QUEEN_LIST, parent, audience, windowWoman } from "./qcast";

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
// ---- Ln: the hero line-up at one scale (out/queen/cast/lineup.png is cropped from this card) ----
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

// ---- Q: "The Queen Had a Moustache" cast (qcast.ts): every role and look front-on ("Q "), then the poses, profiles
// and the moustache ladder ("Qx "), then the props ("Qp "). Names must never contain the regression prefixes. ----
const QEX: Partial<Record<string, [Expr, FrontOpts?]>> = {
  phalke: ["confident"], cook: ["proud"], queen: ["serene"], queenLather: ["nervous"], queenShaved: ["sad"], rama: ["serene"], sita: ["serene"],
  father: ["stern", { hold: "walkingStick", side: -1 }], wife: ["deadpan"], king: ["frozen_smile", { pose: "raise", hold: "palmFan", k: 0.1 }],
  barber: ["neutral", { pose: "hold", hold: "razor", hold2: "latherBowl" }], cameraman: ["neutral"], harmonium: ["smile", { mode: "cross" }], tabla: ["smile", { mode: "cross" }],
  heroine: ["smile_closed"], kidKing: ["stern"], kidGuard: ["fierce", { hold: "foilSword" }], kidQueen: ["proud"], nextCook: ["neutral"],
};
for (const c of QUEEN_LIST) {
  const [e, fo] = QEX[c.id] ?? [c.id.startsWith("audience") ? "smile" : "smile_closed"];
  add(`Q ${c.id}`, front(c.o, { expr: e, seed: (c.i % 7) + 1, ...(c.id.startsWith("parent") ? { pose: "raise", hold: "phone" } as FrontOpts : {}), ...fo }));
}
const QPOSE: [string, Char, FrontOpts][] = [
  ["fingerframe", Q.phalke, { pose: "fingerframe", k: 1, expr: "confident" }], ["crank", Q.cameraman, { pose: "crank", k: 0.3, expr: "neutral" }],
  ["swipe", Q.barber, { pose: "swipe", k: 0.3, hold2: "latherBowl", expr: "neutral" }], ["appeal", Q.queen, { pose: "appeal", k: 1, lookY: -1, expr: "devotion" }],
  ["cover", Q.phalke, { pose: "cover", k: 1, expr: "nervous" }], ["cover (false)", Q.king, { pose: "cover", k: 1, expr: "nervous" }],
  ["cover (huge)", Q.nextCook, { pose: "cover", k: 1, expr: "shock" }], ["armsCrossed", Q.father, { pose: "armsCrossed", expr: "stern" }],
  ["twirl", Q.father, { pose: "twirl", k: 0.2, expr: "smug" }], ["cough", Q.queen, { pose: "cough", k: 0.05, expr: "pained" }],
  ["splutter", Q.father, { pose: "splutter", k: 0.05, expr: "shock" }], ["appeal (heroine)", Q.heroine, { pose: "appeal", k: 1, lookY: -1, expr: "serene" }],
];
for (const [n, c, fo] of QPOSE) add(`Qx pose ${n}`, front(c.o, { seed: (c.i % 7) + 1, ...fo }));
for (const c of [Q.phalke, Q.cook, Q.queen, Q.father, Q.king, Q.nextCook]) add(`Qx side ${c.id}`, side(c.o, { expr: "neutral" }));
for (const c of [Q.cook, Q.queenLather, Q.phalke, Q.father, Q.nextCook, Q.heroine]) add(`Qx stache ${c.id}`, bust(c.o, { expr: "neutral", facing: 0 }, 20, 620), [600, 620]);
const QHOLD: [string, Char, FrontOpts][] = [
  ["fingerL", Q.phalke, { pose: "fingerframe", k: 1 }], ["razor", Q.barber, { pose: "raise", hold: "razor", k: 0.1 }], ["latherBowl", Q.barber, { pose: "hold", hold: "latherBowl" }],
  ["looseStache", Q.queenShaved, { pose: "raise", hold: "looseStache", k: 0.1 }], ["tin", Q.cook, { pose: "hold", hold: "tin", k: 0.5 }], ["tiara", Q.cook, { pose: "raise", hold: "tiara", k: 0.1 }],
  ["cupSaucer", Q.cook, { pose: "hold", hold: "cupSaucer" }], ["steamCup", Q.cook, { pose: "hold", hold: "steamCup", k: 0.5 }], ["paperCrown", Q.kidQueen, { pose: "raise", hold: "paperCrown", k: 0.1 }],
  ["foilSword", Q.kidGuard, { pose: "raise", hold: "foilSword", k: 0.1 }], ["walkingStick", Q.father, { hold: "walkingStick" }], ["walkingStick points", Q.father, { pose: "point", hold: "walkingStick", side: -1 }],
  ["phone", parent(1), { pose: "raise", hold: "phone" }],
];
for (const [n, c, fo] of QHOLD) add(`Qp ${n}`, front(c.o, { expr: "smile_closed", seed: (c.i % 7) + 1, ...fo }));
const qk = (label: string, name: string, o: AnimalOpts = {}) => PROP_CARDS[name] && add(`Qp ${label}`, KARD(name, o), [PROP_CARDS[name].card[0], PROP_CARDS[name].card[1]]);
qk("looseStacheCard", "looseStacheCard"); qk("looseStacheCard flutter", "looseStacheCard", { phase: 0.5 }); qk("tiaraCushion", "tiaraCushion"); qk("foldedSari", "foldedSari");
qk("cupTower 1", "cupTower", { phase: 1 }); qk("cupTower 6", "cupTower", { phase: 6 }); qk("cupTower 12", "cupTower", { phase: 12 }); qk("harmonium", "harmonium");
qk("tabla", "tabla"); qk("goldHeap", "goldHeap"); qk("garland", "garland"); qk("stacheFamily", "stacheFamily");
// ---- Qn: CAST-2 round 3 (the back view next to its front, the turn views, the sit, the window women, profile coughs,
// the pointed stick, the bigger next cook, bold turbans). ----
{
  const ph = Q.phalke.o, fa = Q.father.o, cu = { pose: "carry", hold: "cushion" } as FrontOpts, sd = (o: Outfit, so: SideOpts) => side(o, { expr: "neutral", ...so });
  add("Qn phalke front carry", front(ph, { ...cu, expr: "confident", seed: 2 }));
  add("Qn phalke back carry", front(ph, { ...cu, rear: true, seed: 2 }));
  add("Qn phalke side carry", sd(ph, { arm: "carry", hold: "cushion" }));
  add("Qn phalke back hide", front(ph, { pose: "hideBack", hold: "cushion", rear: true, seed: 2 }));
  add("Qn phalke back stand", front(ph, { rear: true, seed: 2 }));
  add("Qn wife back", front(Q.wife.o, { rear: true, seed: 3 }));
  add("Qn phalke sit 0.5", front(ph, { mode: "sit", from: { mode: "stand" }, mix: 0.5, seed: 2 }));
  add("Qn phalke sit 1", front(ph, { mode: "sit", seed: 2 }));
  add("Qn phalke side sit 0.5", sd(ph, { mode: "sit", from: { mode: "stand" }, mix: 0.5 }));
  add("Qn phalke side sit 1", sd(ph, { mode: "sit" }));
  add("Qn father sit 0.5", front(fa, { mode: "sit", from: { mode: "stand" }, mix: 0.5, expr: "stern", seed: 1 }));
  add("Qn father side sit 1", sd(fa, { mode: "sit", expr: "stern" }));
  add("Qn father point stick", front(fa, { pose: "point", hold: "stickPoint", side: -1, expr: "stern", seed: 1 }));
  add("Qn father side aim stick", sd(fa, { arm: "aim", k: 0, hold: "stickPoint", expr: "stern" }));
  add("Qn cook side cough", sd(Q.cook.o, { arm: "cough", k: 0.05, expr: "pained" }));
  add("Qn father side splutter", sd(fa, { arm: "splutter", k: 0.05, expr: "shock" }));
  add("Qn nextcook", front(Q.nextCook.o, { expr: "neutral", seed: 1 }));
  add("Qn nextcook cover", front(Q.nextCook.o, { pose: "cover", k: 1, expr: "shock", seed: 1 }));
  add("Qn nextcook side", sd(Q.nextCook.o, {}));
  for (const i of [0, 2, 3, 4]) add(`Qn audience ${i} bold`, front(audience(i).o, { expr: "smile", seed: (audience(i).i % 7) + 1 }));
  add("Qn barber bold", front(Q.barber.o, { expr: "neutral", seed: 6 }));
  add("Qn harmonium bold", front(Q.harmonium.o, { mode: "cross", expr: "smile", seed: 1 }));
  for (let i = 0; i < 6; i++) add(`Qn window ${i} shutter ${[0, 0.5, 1, 0.3, 0.7, 1][i]}`, front(windowWoman(i).o, { pose: "shutter", k: [0, 0.5, 1, 0.3, 0.7, 1][i], cutY: 560, expr: "smile_closed", seed: i + 1 }));
  add("Qn window 6 curtain 0.4", front(windowWoman(6).o, { pose: "curtain", k: 0.4, cutY: 560, expr: "stern", seed: 2 }));
  add("Qn window 7 shutter 0.5", front(windowWoman(7).o, { pose: "shutter", k: 0.5, cutY: 640, expr: "smile", seed: 4 }));
}

// ---- F: THE FACE REGRESSION (faceref.ts: the foundation's placeholder outfits, frozen). "F " = the foundation's 28 "B "
// busts, "Fm " = its 12 "M " viseme busts, "Fe " = every expression front-on and in profile, "Fc " = the old costume
// paths full-length. These cards must never change by one pixel (scripts/queen_faceref.py compares them). ----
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
