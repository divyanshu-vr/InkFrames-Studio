// Cast sheet registry (owned by the CHAR agent): every character / pose / expression worth reviewing, drawn into its
// own 600 x 1000 design card (or a custom size). Rendered by the CastSheet composition (props page, cols, rows, only):
//   node scripts/diwali-still.mjs src/sandboxes/char/index.tsx CastSheet out/diwali/char/p0_ '[{"name":"all","props":{"page":0,"cols":5,"rows":2}}]'
// Name prefixes: N narrators, G gods, P poses, E expressions, F folk, K kings, X extras, S specials, V side views.
import { Pen, bodyFront, bodySide, townsfolk, KID, Expr, EXPRS, FrontOpts, SideOpts, Outfit, handPos, rad } from "./toon";
import { NARRATOR, folk, kid, dhaki, priest, courtier, king } from "./people";
import { GOD, ELEPHANT, EFFIGY, FOOT, CLOAK } from "./gods";

export type SheetItem = { name: string; draw: (p: Pen) => void; size?: [number, number] };
const L = rad(-125);
const front = (o: Outfit, opts: FrontOpts = {}) => (p: Pen) => {
  const f: FrontOpts = { mode: "stand", expr: "smile", seed: 3, light: L, showFx: true, ...opts };
  bodyFront(p, o, f);
  if (opts.hold === "diya" || opts.pose === "hold" || opts.pose === "lift") {
    // mark where handPos says the flame goes (sheet check only)
    const h = handPos(o, f);
    if (h.flame) { p.g.strokeStyle = "#00c2ff"; p.g.lineWidth = 3; p.g.beginPath(); p.g.arc(h.flame[0], h.flame[1], 16, 0, Math.PI * 2); p.g.stroke(); }
  }
};
const side = (o: Outfit, opts: SideOpts = {}) => (p: Pen) => bodySide(p, o, { mode: "stand", expr: "smile", seed: 3, light: L, showFx: true, ...opts });
/** head-and-shoulders crop of a front view (expression checks) */
const bust = (o: Outfit, opts: FrontOpts = {}, dy = 120): ((p: Pen) => void) => (p: Pen) => {
  const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 600, 600); g.clip(); g.translate(0, -dy);
  bodyFront(p, o, { mode: "stand", seed: 3, light: L, ...opts }); g.restore();
};

const N = NARRATOR, G = GOD;
const items: SheetItem[] = [];
const add = (name: string, draw: (p: Pen) => void, size?: [number, number]) => items.push({ name, draw, size });

// ---- narrators: standing, then holding the diya at the chest (the courtyard rows) ----
for (const [k, o] of Object.entries(N)) add(`N ${k}`, front(o, { expr: k === "jain" || k === "sikh" ? "serene" : "smile" }));
for (const [k, o] of Object.entries(N)) add(`N ${k} diya`, front(o, { pose: "hold", hold: "diya", expr: k === "goa" ? "grin" : "smile" }));
// ---- gods in their iconic poses ----
add("G rama wave", front(G.rama, { pose: "wave", expr: "smile_closed" }));
add("G rama namaste", front(G.rama, { pose: "namaste", expr: "serene" }));
add("G sita wave", front(G.sita, { pose: "wave", expr: "smile", side: -1 }));
add("G lakshmana", front(G.lakshmana, { pose: "wave", expr: "grin" }));
add("G hanuman", front(G.hanuman, { pose: "wave", expr: "grin", side: 1 }));
add("G krishna flute", front(G.krishna, { pose: "flute", expr: "serene" }));
add("G krishna chakra", front(G.krishna, { pose: "raise", expr: "confident", k: 0.1 }));
add("G narakasura angry", front(G.narakasura, { pose: "point", expr: "angry", side: -1 }));
add("G narakasura defeated", front(G.narakasura, { mode: "fall", expr: "dazed" }));
add("G lakshmi", front(G.lakshmi, { expr: "serene", base: "lotus" }));
add("G lakshmi smile", front(G.lakshmi, { expr: "smile_closed" }));
add("G vamana", front(G.vamana, { hold: "umbrella", hold2: "kamandalu", side: 1, expr: "smile" }));
add("G vamana wink", front(G.vamana, { hold: "umbrella", hold2: "kamandalu", expr: "wink" }));
add("G vamanaBlue", front(G.vamanaBlue, { hold: "umbrella", hold2: "kamandalu", expr: "wink" }));
add("G vamana cup", front(G.vamana, { pose: "cup", expr: "smile" }));
add("G vishnu", front(G.vishnu, { expr: "serene" }));
add("G vishnu stride", front(G.vishnu, { pose: "stride", expr: "confident" }));
add("G bali grin", front(G.bali, { pose: "wave", expr: "grin" }));
add("G bali pour", front(G.bali, { pose: "pour", k: 0.6, expr: "smile_closed" }));
add("G bali kneel", front(G.bali, { pose: "kneel_bow", k: 1, expr: "devotion" }));
add("G bali namaste", front(G.bali, { pose: "namaste", expr: "proud" }));
add("G shukra facepalm", front(G.shukra, { pose: "facepalm", expr: "pained" }));
add("G shukra stern", front(G.shukra, { expr: "stern", pose: "point", side: 1 }));
add("G kali fierce", front(G.kali, { expr: "fierce" }));
add("G kali confident", front(G.kali, { expr: "confident" }));
add("G mahavira", front(G.mahavira, { pose: "meditate", expr: "serene" }));
// ---- poses (FrontOpts.pose) ----
const poses: [string, Outfit, FrontOpts][] = [
  ["stand", N.ayodhya, {}], ["wave", N.goa, { pose: "wave", expr: "grin" }], ["namaste", N.jain, { pose: "namaste", expr: "devotion" }],
  ["point", N.gujarat, { pose: "point", expr: "smug" }], ["shrug", N.maharashtra, { pose: "shrug", expr: "laugh" }], ["cheer", N.goa, { pose: "cheer", expr: "laugh" }],
  ["hold", N.bengal, { pose: "hold", hold: "diya" }], ["lift", N.sikh, { pose: "lift", hold: "diya", expr: "smile_closed" }], ["offer", folk(2, "up"), { pose: "offer", hold: "diya", expr: "serene" }],
  ["aarti", folk(1, "maharashtra"), { pose: "aarti", k: 0.2, expr: "smile_closed", hold2: "bell" }], ["drum", dhaki(0), { pose: "drum", k: 0.25, expr: "grin" }],
  ["sit", N.gujarat, { pose: "sit", expr: "smile", base: "gaddi" }], ["meditate", G.mahavira, { pose: "meditate", expr: "serene" }],
  ["tassel", king(3, "rajput"), { pose: "tassel", expr: "relief" }], ["raise", G.krishna, { pose: "raise", k: 0.3 }], ["facepalm", G.shukra, { pose: "facepalm", expr: "pained" }],
  ["pour", G.bali, { pose: "pour", k: 0.9 }], ["kneel_bow", G.bali, { pose: "kneel_bow", k: 0.6, expr: "devotion" }], ["cup", G.vamana, { pose: "cup" }],
  ["bless", G.vishnu, { pose: "bless", expr: "serene" }], ["hips", N.sikh, { pose: "hips", expr: "confident" }], ["flute", G.krishna, { pose: "flute", expr: "serene" }],
  ["stride", G.vishnu, { pose: "stride" }], ["stroll", folk(4, "up"), { mode: "stroll", phase: 0.2 }],
  ["sparkler", kid(0), { hold: "sparkler", side: 1, expr: "grin" }], ["kandil", G.bali, { hold: "kandil", side: 1, pose: "stand", expr: "grin" }],
  ["chopda", N.gujarat, { pose: "hold", hold: "book", expr: "proud" }],
];
for (const [k, o, f] of poses) add(`P ${k}`, front(o, { expr: "smile", ...f }));
// ---- expressions on a few faces ----
for (const e of EXPRS) add(`E ${e}`, bust(N.maharashtra, { expr: e as Expr }), [600, 600]);
for (const e of ["serene", "wink", "fierce", "sad", "awe", "proud", "smug", "doubletake", "confident", "angry"] as Expr[]) add(`E2 ${e}`, bust(N.sikh, { expr: e }), [600, 600]);
for (const e of ["serene", "wink", "fierce", "sad", "awe", "proud", "smug", "doubletake", "confident", "angry"] as Expr[]) add(`E3 ${e}`, bust(G.krishna, { expr: e }, 60), [600, 600]);
// ---- god face busts (head details: crowns, third eye, muzzle, beards) ----
for (const [k, e] of [["kali", "fierce"], ["kali", "confident"], ["bali", "grin"], ["shukra", "stern"], ["hanuman", "grin"], ["narakasura", "angry"], ["vamana", "wink"], ["lakshmi", "serene"], ["sita", "smile"], ["rama", "smile_closed"], ["vishnu", "serene"], ["mahavira", "serene"]] as [keyof typeof GOD, Expr][]) add(`B ${k} ${e}`, bust(GOD[k], { expr: e, pose: k === "mahavira" ? "meditate" : "stand" }, k === "mahavira" ? 300 : k === "bali" ? 40 : 60), [600, 600]);
// ---- folk / kids / dhakis / priests / courtiers ----
for (const r of ["up", "goa", "gujarat", "maharashtra", "bengal", "punjab"] as const) for (let i = 0; i < 4; i++) add(`F ${r} ${i}`, front(folk(i, r), { expr: i % 2 ? "smile" : "smile_closed", pose: i === 3 ? "hold" : "stand", hold: i === 3 ? "diya" : null }));
for (let i = 0; i < 6; i++) add(`X kid ${i}`, front(kid(i), { expr: "grin", hold: i % 2 ? "sparkler" : null }));
for (let i = 0; i < 3; i++) add(`X dhaki ${i}`, front(dhaki(i), { pose: "drum", k: i * 0.3, expr: "grin" }));
for (let i = 0; i < 3; i++) add(`X priest ${i}`, front(priest(i), { pose: "namaste", expr: "serene" }));
for (let i = 0; i < 3; i++) add(`X courtier ${i}`, front(courtier(i), { expr: "smile" }));
// ---- kings ----
for (let i = 0; i < 18; i++) add(`K ancient ${i}`, front(king(i, "ancient"), { expr: i % 3 ? "serene" : "smile", pose: i % 2 ? "hold" : "stand", hold: i % 2 ? "diya" : null }));
for (let i = 0; i < 52; i++) add(`K rajput ${i}`, front(king(i, "rajput"), { expr: i % 4 === 0 ? "sad" : i % 4 === 1 ? "relief" : i % 4 === 2 ? "awe" : "grin" }));
// ---- side views (walking townsfolk and kings, the tassel walk, the kneel) ----
add("V king tassel", side(king(5, "rajput"), { mode: "march", phase: 0.15, arm: "tassel", expr: "relief", stride: 0.8, stomp: 0.6 }));
add("V king walk", side(king(8, "rajput"), { mode: "walk", phase: 0.6, expr: "sad" }));
add("V ancient", side(king(2, "ancient"), { mode: "stand", arm: "hold", hold: "diya", expr: "serene" }));
add("V folk dhoti", side(folk(0, "up"), { mode: "walk", phase: 0.35 }));
add("V folk saree", side(folk(1, "up"), { mode: "walk", phase: 0.1, arm: "hold", hold: "diya" }));
add("V bali kneel", side(G.bali, { mode: "kneel", k: 1, expr: "devotion" }));
add("V sikh walk", side(N.sikh, { mode: "walk", phase: 0.4, arm: "hold", hold: "diya", expr: "serene" }));
add("V goa kid", side(N.goa, { mode: "walk", phase: 0.25, expr: "grin" }));
add("V hanuman", side(G.hanuman, { mode: "walk", phase: 0.3, expr: "grin" }));
add("V rama", side(G.rama, { mode: "stand", arm: "wave", expr: "smile" }));
// ---- specials ----
const card = (c: [number, number, number, number]): [number, number] => [c[0], c[1]];
add("S elephant 0", (p) => ELEPHANT.draw(p, { trunk: 0, light: L }), card(ELEPHANT.card));
add("S elephant 1", (p) => ELEPHANT.draw(p, { trunk: 1, light: L }), card(ELEPHANT.card));
add("S elephant .6", (p) => ELEPHANT.draw(p, { trunk: 0.6, light: L }), card(ELEPHANT.card));
for (const b of [0, 0.35, 0.65, 1]) add(`S effigy ${b}`, (p) => EFFIGY.draw(p, { burn: b, light: L }), card(EFFIGY.card));
add("S foot side", (p) => FOOT.draw(p, { view: "side", light: L }), card(FOOT.card));
add("S foot sole", (p) => FOOT.draw(p, { view: "sole", light: L }), card(FOOT.cardSole));
add("S cloak", (p) => { p.g.save(); p.g.scale(1, 1); CLOAK.draw(p, { sway: 0.2, light: L }); p.g.restore(); }, card(CLOAK.card));
add("S cloak part", (p) => { const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 2400, 1000); g.clip(); g.translate(-8200, 0); CLOAK.draw(p, { sway: 0.2, light: L }); g.restore(); }, [2400, 1000]);
// ---- legacy (bridge) ----
add("legacy townsfolk", front(townsfolk(1)));
add("legacy kid", front(KID, { expr: "grin" }));

export const SHEET: SheetItem[] = items;
