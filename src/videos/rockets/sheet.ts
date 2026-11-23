// Cast sheet registry (owned by CAST): every character / pose / expression / prop / animal worth reviewing, drawn into
// its own 600 x 1000 design card (or a custom size). Rendered by the RocketsCast composition (props page, cols, rows,
// only = name filter, bg):
//   node scripts/still.mjs src/sandboxes/rockets_cast/index.tsx RocketsCast out/rockets/cast/c_ '[{"name":"cast","props":{"page":0,"cols":7,"rows":3,"only":["C "]}}]'
// Name prefixes: C cast (front), V side views, B busts (faces at medium-shot size), P poses with this film's props,
// M mouth / acting checks, Z headgear alone, X extras (crowd()), H hand props in a hand, Q props alone (big),
// A animals, E the elephant with its riders (the composite elephantCue stages in 3D).
import { Pen, bodyFront, bodySide, FrontOpts, SideOpts, Outfit, Expr, rad, INK, drawHat, handPos, handPosSide, P2 } from "./toon";
import type { Viseme } from "./toonbase";
import { R, crowd, CrowdKind, flushed } from "./rcast";
import { ANIMALS, ELE } from "./animals";
import type { AnimalOpts } from "./animals";
import { PROPS, ROCKET_PROPS, STAFF_ROOM, withStaffRoom } from "./props";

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

// ---- the cast, front view ----
const DEF_EXPR: Partial<Record<Id, Expr>> = { hyder: "deadpan", highlander: "laugh", officer: "laugh", baillie: "nervous", congreve: "smug", key: "awe", rocketMan: "fierce" };
for (const [id, c] of Object.entries(R)) add(`C ${id}`, front(c.o, { expr: DEF_EXPR[id as Id] ?? "smile", facing: 0 }));
add("C highlander flushed", front(flushed(R.highlander, 1).o, { expr: "hot_ouch" }));
// ---- side views (the marching columns, riders, profiles) ----
for (const id of ["hyder", "rocketMan", "infantry", "highlander", "officer", "baillie", "sepoy", "grenadier", "congreve", "key", "rnOfficer", "fan"] as Id[]) add(`V ${id}`, side(R[id].o, { mode: "stand", expr: DEF_EXPR[id] ?? "smile" }));
add("V rocketMan march", side(R.rocketMan.o, { mode: "walk", phase: 0.3, expr: "neutral" }));
add("V sepoy march", side(R.sepoy.o, { mode: "walk", phase: 0.6, expr: "neutral" }));
add("V highlander march", side(R.highlander.o, { mode: "walk", phase: 0.1, expr: "grin" }));
// ---- busts: faces at medium-shot size (the acting the plan needs) ----
const B: [Id, Expr[]][] = [
  ["hyder", ["deadpan", "serene", "smug", "side_eye", "smile_closed"]], ["highlander", ["laugh", "grin", "shock", "doubletake", "frozen_smile"]],
  ["officer", ["laugh", "smug", "scoff", "deadpan", "shock"]], ["baillie", ["nervous", "bite", "pained", "shock"]], ["rocketMan", ["fierce", "grin", "neutral"]],
  ["sepoy", ["neutral", "shock"]], ["congreve", ["smug", "proud", "awe"]], ["key", ["awe", "shock", "confident"]], ["fan", ["smile", "proud"]],
  ["grenadier", ["shock"]], ["gunner", ["neutral"]], ["rnOfficer", ["confident"]], ["mahout", ["smile"]], ["infantry", ["fierce"]], ["labHand", ["grin"]],
];
for (const [id, ex] of B) for (const e of ex) add(`B ${id} ${e}`, bust(R[id].o, { expr: e, facing: 0 }), [600, 620]);
for (const [id, e, f] of [["hyder", "deadpan", 1], ["highlander", "laugh", -1], ["officer", "smug", 1], ["congreve", "smug", -1], ["key", "awe", 1], ["baillie", "nervous", -1], ["sepoy", "neutral", 1]] as [Id, Expr, -1 | 1][])
  add(`B ${id} 3q`, bust(R[id].o, { expr: e, facing: f }), [600, 620]);
for (const [id, e] of [["hyder", "deadpan"], ["highlander", "laugh"], ["officer", "smug"], ["baillie", "nervous"], ["sepoy", "neutral"], ["key", "awe"], ["congreve", "smug"], ["rnOfficer", "confident"]] as [Id, Expr][])
  add(`B ${id} profile`, bustSide(R[id].o, { expr: e }), [600, 620]);
// ---- poses with this film's props ----
const poses: [string, Outfit, FrontOpts][] = [
  ["hyder letter", R.hyder.o, { pose: "hold", hold: "letter", expr: "deadpan", lookY: 0.7 }], ["hyder flick", R.hyder.o, { pose: "flick", k: 0.6, expr: "deadpan" }],
  ["hyder howdah", R.hyder.o, { mode: "cross", pose: "hold", hold: "letter", expr: "deadpan", lookY: 0.7 }],
  ["rocketMan staff", R.rocketMan.o, { hold: "rocketStaff", expr: "fierce", k: 0.2 }], ["rocketMan march", R.rocketMan.o, { mode: "march", phase: 0.3, hold: "rocketStaff", expr: "neutral", k: 0.6 }],
  ["rocketMan fire", R.rocketMan.o, { pose: "hold", hold: "rocketFire", expr: "fierce" }], ["rocketMan sword", R.rocketMan.o, { pose: "hold", hold: "swordRocket", expr: "grin", k: 0.55 }],
  ["rocketMan match", R.rocketMan.o, { hold: "slowMatch", expr: "smile", k: 0.3 }],
  ["highlander spyglass", R.highlander.o, { pose: "raise", hold: "spyglass", expr: "laugh" }], ["highlander cheer", R.highlander.o, { pose: "cheer", expr: "frozen_smile" }],
  ["officer tea", R.officer.o, { pose: "hold", hold: "teaSet", expr: "smug", k: 0.3 }], ["officer laugh", R.officer.o, { pose: "hips", expr: "laugh" }],
  ["baillie kerchief", R.baillie.o, { pose: "wave", hold: "kerchiefSword", expr: "nervous", k: 0.3 }], ["baillie bite", R.baillie.o, { pose: "bite", hold: null, expr: "bite" }],
  ["baillie sit", R.baillie.o, { mode: "sit", pose: "sit", hold: null, hold2: null, expr: "nervous" }],
  ["parasolBearer parasol", R.parasolBearer.o, { pose: "raise", hold: "parasol", expr: "smile" }], ["mahout ankus", R.mahout.o, { hold: "ankus", expr: "smile" }],
  ["infantry matchlock", R.infantry.o, { hold: "matchlock", expr: "fierce" }], ["sepoy brownBess", R.sepoy.o, { hold: "brownBess", expr: "neutral" }],
  ["cavalry sword", R.cavalry.o, { pose: "raise", hold: "sword", hold2: "shield", expr: "fierce" }],
  ["congreve tube", R.congreve.o, { pose: "cradle", hold: "mysoreTube", expr: "cradle_awe" }], ["congreve plans", R.congreve.o, { hold: "plans", expr: "proud" }],
  ["key letter", R.keyRain.o, { pose: "hold", hold: "letterPencil", expr: "awe", k: 0.4 }], ["painter brush", R.painter.o, { pose: "point", hold: "brush", expr: "smile" }],
  ["fan phone", R.fan.o, { pose: "raise", hold: "phone", expr: "proud" }], ["highlander fan", flushed(R.highlander, 0.8).o, { pose: "raise", hold: "palmFan", expr: "hot_ouch", k: 0.2 }],
];
for (const [k, o, f] of poses) add(`P ${k}`, front(o, f));
// ---- the talking mouth (visemes) on the two speakers ----
const VIS: [string, Viseme][] = [
  ["MBP", { open: 0, round: 0, wide: 0, fv: 0, mbp: 1, k: 1 }], ["small", { open: 0.35, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["A", { open: 1, round: 0, wide: 0, fv: 0, mbp: 0, k: 1 }], ["O", { open: 0.6, round: 1, wide: 0, fv: 0, mbp: 0, k: 1 }],
  ["E", { open: 0.3, round: 0, wide: 1, fv: 0, mbp: 0, k: 1 }], ["FV", { open: 0, round: 0, wide: 0, fv: 1, mbp: 0, k: 1 }],
];
for (const id of ["hyder", "officer"] as const) for (const [n, v] of VIS) add(`M ${id} vis ${n}`, bust(R[id].o, { expr: id === "hyder" ? "deadpan" : "scoff", vis: v, talk: true, facing: 0 }), [600, 620]);
// ---- the headgear alone (MOTION's hat-off machinery draws them on their own card) ----
for (const [id, ang] of [["hyder", 0], ["highlander", -10], ["officer", 8], ["baillie", 0], ["sepoy", 0], ["rocketMan", 0], ["congreve", 0], ["key", 0], ["rnOfficer", 0], ["gunner", 0]] as [Id, number][])
  add(`Z hat ${id}`, (p: Pen) => drawHat(p, R[id].o, 300, 360, 1, ang, L), [600, 600]);
// ---- extras ----
const KINDS: [CrowdKind, number][] = [["mysore", 6], ["rocket", 4], ["cavalry", 4], ["sepoy", 4], ["redcoat", 4], ["gunner", 2], ["bearer", 4], ["hand", 3], ["rn", 2], ["fan", 8]];
for (const [k, n] of KINDS) for (let i = 0; i < n; i++) add(`X ${k} ${i}`, front(crowd(i, k).o, { expr: i % 2 ? "smile" : "neutral" }));
for (let i = 0; i < 3; i++) add(`X lady ${i}`, front(crowd(i, "lady").o, { pose: "raise", hold: "sparkler", side: i % 2 ? -1 : 1, expr: i === 1 ? "smile_closed" : "smile", showFx: true }));
// ---- hand props: in the rocket man's hand (hold pose), and the small ones alone at 2.6x on a 600 x 600 card ----
for (const h of ROCKET_PROPS) add(`H ${h}`, front(R.rocketMan.o, { pose: "hold", hold: h, expr: "smile", k: 0.4 }));
for (const h of ["swordRocket", "slowMatch", "spyglass", "teaCup", "saucer", "teaSet", "letter", "letterPencil", "kerchiefSword", "plans", "mysoreTube", "brush", "phone", "ankus", "palmFan"]) add(`Q ${h}`, (p: Pen) => {
  const draw = PROPS.get(h)!, g = p.g, big = h === "swordRocket" || h === "kerchiefSword";
  g.save(); g.translate(300, 330); g.scale(big ? 1.4 : 2.6, big ? 1.4 : 2.6); g.translate(-300, -330);
  draw(p, big ? 160 : 300, big ? 420 : 330, 2.36, { side: 1, light: L, k: big ? 0.6 : 0.4, ang: h === "swordRocket" ? -40 : undefined });
  g.restore();
}, [600, 600]);
// ---- the ten-foot staff (props.ts staffCard): before / after beside a Highlander, a marching file of six, firing ----
// (S cards are drawn like staffCard's tall card: the figures' design space shifted down by the room, the feet aligned)
const RT = STAFF_ROOM.top, FIG = 832;
const figure = (p: Pen, x0: number, room: { top: number; left: number; right: number } | null, draw: (p: Pen) => void) => {
  const g = p.g; g.save(); g.translate(x0 - 300, RT);
  if (room) withStaffRoom(room, () => draw(p)); else draw(p);
  g.restore();
};
const ruler = (p: Pen, x0: number, x1: number) => {
  const g = p.g, sole = 975 + RT;
  for (const [k, lab] of [[0, "soles"], [1, "1x figure"], [1.8, "1.8x"], [2, "2x"]] as [number, string][]) {
    const y = sole - k * FIG;
    p.stroke([[x0, y], [x1, y]], k === 1.8 || k === 2 ? 4 : 3, k >= 1.8 ? "#c8283a" : "#8a80a8");
    g.save(); g.fillStyle = "#3a3050"; g.font = "bold 34px sans-serif"; g.textAlign = "right"; g.fillText(lab, x1 - 6, y - 10); g.restore();
  }
};
const RM = R.rocketMan.o, HL = R.highlander.o;
add("S before (staff 1.25x)", (p) => {
  ruler(p, 20, 1280);
  figure(p, 360, null, front(RM, { hold: "rocketStaff", expr: "fierce", k: 0.2 }));
  figure(p, 900, null, front(HL, { pose: "raise", hold: "spyglass", expr: "laugh" }));
}, [1300, 1000 + RT]);
add("S after staffCard (1.9x)", (p) => {
  ruler(p, 20, 1280);
  figure(p, 360, { top: RT, left: 0, right: 0 }, front(RM, { hold: "rocketStaff", expr: "fierce", k: 0.2 }));
  figure(p, 900, null, front(HL, { pose: "raise", hold: "spyglass", expr: "laugh" }));
}, [1300, 1000 + RT]);
add("S file of six (march)", (p) => {
  ruler(p, 20, 2280);
  for (let i = 5; i >= 0; i--) figure(p, 330 + i * 330, { top: RT, left: 0, right: 0 }, side(crowd(i, "rocket").o, { mode: "walk", phase: (i * 0.37) % 1, arm: "hold", hold: "rocketStaff", k: i * 0.21, expr: "neutral" }));
}, [2300, 1000 + RT]);
add("S file of six (front)", (p) => {
  ruler(p, 20, 2280);
  for (let i = 0; i < 6; i++) figure(p, 330 + i * 330, { top: RT, left: 0, right: 0 }, front(crowd(i, "rocket").o, { mode: "march", phase: (i * 0.37) % 1, hold: "rocketStaff", k: i * 0.21, expr: "neutral" }));
}, [2300, 1000 + RT]);
// the firing rocket on staffCard's trail room (left of the figure): front and profile. The red bar beside each rocket
// runs from its spike back along it, 1.8x his height (handPos tip = the nozzle; the hold pose's hands are 18 u apart)
const TR = STAFF_ROOM.trail, FIRE: FrontOpts = { pose: "hold", hold: "rocketFire", expr: "fierce" }, FIRE_S: SideOpts = { arm: "hold", hold: "rocketFire", expr: "fierce" };
const fireBar = (p: Pen, nozzle: P2 | undefined, u: number) => {
  if (!nozzle) return;
  const fw: P2 = [Math.cos(rad(-18)), Math.sin(rad(-18))], n: P2 = [-fw[1], fw[0]], off = 44, red = "#c8283a";
  const S: P2 = [nozzle[0] + 67.84 * u * fw[0] + off * n[0], nozzle[1] + 67.84 * u * fw[1] + off * n[1]];
  const E: P2 = [S[0] - 1.8 * FIG * fw[0], S[1] - 1.8 * FIG * fw[1]];
  p.stroke([S, E], 4, red);
  for (const q of [S, E]) p.stroke([[q[0] - 14 * n[0], q[1] - 14 * n[1]], [q[0] + 14 * n[0], q[1] + 14 * n[1]]], 4, red);
  const g = p.g; g.save(); g.fillStyle = red; g.font = "bold 34px sans-serif"; g.textAlign = "center"; g.fillText("1.8x his height", (S[0] + E[0]) / 2, (S[1] + E[1]) / 2 + 80); g.restore();
};
add("S fire (trail room)", (p) => {
  const g = p.g, room = { top: 0, left: TR, right: 0 }, base: FrontOpts = { mode: "stand", seed: 3, light: L, showFx: true };
  const hp = handPos(RM, { ...base, ...FIRE }), u = (hp.R[0] - hp.L[0]) / 18;
  g.save(); g.translate(TR, 0); withStaffRoom(room, () => front(RM, FIRE)(p)); fireBar(p, hp.tip, u); g.restore();
  const hs = handPosSide(RM, { mode: "stand", seed: 3, light: L, showFx: true, ...FIRE_S });
  g.save(); g.translate(2 * TR + 600, 0); withStaffRoom(room, () => side(RM, FIRE_S)(p)); fireBar(p, hs.tip, u); g.restore();
}, [2 * (600 + TR), 1000]);
add("S fire before (no room)", front(RM, FIRE), [600, 1000]);
// ---- the calm sip (shot 6): MOTION's "sip" pose with the split tea, cup in the main hand, saucer in the other ----
const SIP = (k: number, more: FrontOpts = {}): FrontOpts => ({ pose: "sip", hold: "teaCup", hold2: "saucer", k, expr: "smug", ...more });
for (const [n, k] of [["start", 0], ["mid", 0.5], ["lips", 1]] as [string, number][]) add(`T sip ${n}`, front(R.officer.o, SIP(k)));
add("T teaSet one hand", front(R.officer.o, { pose: "hold", hold: "teaSet", expr: "smug", k: 0.3 }));
for (const [n, k] of [["start", 0], ["mid", 0.5], ["lips", 1]] as [string, number][]) add(`T bust sip ${n}`, bust(R.officer.o, SIP(k)));
add("T bust sip lips left hand", bust(R.officer.o, SIP(1, { side: -1, expr: "deadpan" })));
// ---- animals ----
const ANI = (name: string, o: AnimalOpts) => (p: Pen) => ANIMALS[name].draw(p, { light: L, ...o });
const E = ANIMALS.elephant, BU = ANIMALS.bullock, HC = ANIMALS.horse;
for (const ph of [0, 0.25, 0.5, 0.75]) add(`A elephant walk ${ph}`, ANI("elephant", { phase: ph, ear: ph, trunk: Math.sin(ph * 6.28) * 0.7, tail: ph }), [E.card[0], E.card[1]]);
add("A elephant canopy sideEye", ANI("elephant", { canopy: true, parasol: false, expr: "sideEye", look: 1 }), [E.card[0], E.card[1]]);
add("A elephant front layer", ANI("elephant", { layer: "front" }), [E.card[0], E.card[1]]);
for (const [n, o] of [["walk", { phase: 0.1 }], ["walk2", { phase: 0.6 }], ["yoke", { yoke: true, phase: 0.3 }], ["blanket", { blanket: "#26232a", phase: 0.8 }]] as [string, AnimalOpts][])
  add(`A bullock ${n}`, ANI("bullock", o), [BU.card[0], BU.card[1]]);
for (const coat of ["bay", "white", "dark"] as const) add(`A horse ${coat}`, ANI("horse", { coat, cloth: coat === "white" ? "#2f4a8c" : "#b3302e", phase: 0.3 }), [HC.card[0], HC.card[1]]);
// ---- the elephant with its riders (the 2D composite of what elephantCue stages in depth) ----
const howdahComposite = (hyderFo: FrontOpts, mahoutFo: FrontOpts, eo: AnimalOpts = {}) => (p: Pen) => {
  const g = p.g, o: AnimalOpts = { light: L, phase: 0.2, ...eo };
  E.draw(p, { ...o, layer: "body" });
  // the mahout astride the neck (his hips on the seat point), Hyder cross-legged on the howdah floor
  const mb = 975 - 1.4 * 2 * 118 * 0.94 - 0.12 * 2 * 118 * 0.94;
  g.save(); g.translate(ELE.neck[0] - 300, ELE.neck[1] - mb); bodyFront(p, R.mahout.o, { mode: "ride", pose: "ride", expr: "neutral", seed: 3, light: L, ...mahoutFo }); g.restore();
  g.save(); g.translate(ELE.seat[0] - 300, ELE.seat[1] - 975); bodyFront(p, R.hyder.o, { mode: "cross", expr: "deadpan", seed: 2, light: L, ...hyderFo }); g.restore();
  E.draw(p, { ...o, layer: "front" });
};
add("E howdah letter", howdahComposite({ pose: "hold", hold: "letter", lookY: 0.7 }, {}), [E.card[0], E.card[1]]);
add("E howdah flick", howdahComposite({ pose: "flick", k: 0.6, expr: "deadpan", lookY: 0.6 }, { expr: "smile" }), [E.card[0], E.card[1]]);
add("E howdah look up", howdahComposite({ pose: "hold", hold: "letter", expr: "smug", lookY: -0.8, brow: 3 }, {}, { canopy: false }), [E.card[0], E.card[1]]);
void INK;

export const SHEET: SheetItem[] = items;
