// TEA effects for shots 7-9 and 20 (owner STAGING-TEA): Phalke's finger-frame as two L-hand cards at the corners of
// a world rectangle on the POINTS.frame plane (its SILVER box comes from the same rectangle through the shot's camera,
// so hands and silver stay locked through the push), the cup and saucer that a serving hand sets down, the cook's
// shoulder cloth, and the cooks' CROWNED looks (tiara, pearls, gold earrings; the moustache stays).
import type { Stage, CamInfo } from "../cast";
import type { V3 } from "../sets/types";
import type { Cam } from "../camkit";
import type { Pen, Outfit } from "../toon";
import type { Held } from "../toonbase";
import type { Char } from "../rcast";
import type { TOutfit } from "../dress";
import { drawHeld } from "../dress";
import { PROPS } from "../props";
import { GOLD } from "../toonbase";
import { SKIN_IN } from "../people";
import { QK } from "../qcast";
import { special } from "./kit";
import { screenOf } from "../sets/masters";

type P2 = [number, number];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (u: number) => { const k = clamp01(u); return k * k * (3 - 2 * k); };

// ---------------- the crowned looks (inside the finger-frame) ----------------
/** a cook in pearls and the stage tiara, his own clothes and moustache (inside the silver frame only) */
export const crowned = (c: Char, towel = true): Char => {
  const o = c.o as TOutfit, tx = o.tx ?? {};
  return { ...c, o: { ...o, hat: "tiara", gem: "#c8283a", necklace: "pearl", earrings: GOLD, tx: towel ? tx : { ...tx, towel: undefined } } as Outfit, okey: `${c.okey}|crowned${towel ? "" : "|bare"}` };
};
/** the cook without the cloth on his shoulder (he has pulled it off) */
export const noTowel = (c: Char): Char => {
  const o = c.o as TOutfit, tx = o.tx ?? {};
  return { ...c, o: { ...o, tx: { ...tx, towel: undefined } } as Outfit, okey: `${c.okey}|bare` };
};

// ---------------- the finger-frame (TEA-FIX: Phalke's OWN hands, toon.ts pose "fingerframe" rear) ----------------
/** the SILVER box between the two L corners of Phalke's frame (world points of his hands, handWorld L / R) through the
 *  shot's own camera at this frame; inset by 8 card units (the L hands sit 85 x 100 units apart on the card, toon.ts
 *  "fingerframe" rear) so the ink fingers and knuckles frame the box from outside it and stay in full colour */
export const handSilver = (out: Stage, camF: Cam, a: V3, b: V3, k: number) => {
  if (k <= 0.001) return;
  const p = screenOf(camF, a), q = screenOf(camF, b), ix = (Math.abs(q.x - p.x) * 8) / 85 / 100, iy = (Math.abs(q.y - p.y) * 8) / 100 / 100;
  const x0 = Math.min(p.x, q.x) / 100 + ix, x1 = Math.max(p.x, q.x) / 100 - ix, y0 = Math.min(p.y, q.y) / 100 + iy, y1 = Math.max(p.y, q.y) / 100 - iy;
  if (x1 > x0 && y1 > y0) out.silver.push({ rect: [x0, y0, x1, y1], k: clamp01(k) });
};

// ---------------- the cup and saucer, the serving hand ----------------
const CUP_U = 2.3;
/** the cup's card scale (table and serving hand alike, so it does not pop at the hand-off): at 1 the white cup on the
 *  white marble did not read at all */
const CUP_S = 1.1;
// The cup is a REGISTERED prop (props.ts reg): dress.drawHeld's own switch does not know it and drew nothing, so the
// cup never showed (round 2). Draw it through the props registry.
const cupDraw = (p: Pen, kind: "cupSaucer" | "steamCup", x: number, y: number) => { PROPS.get(kind)?.(p, x, y, CUP_U, { side: 1, k: 0 }); };
const drawCup = (p: Pen, steam: boolean) => cupDraw(p, steam ? "steamCup" : "cupSaucer", 70, 74);
/** the cup and saucer standing at p (world, the saucer's foot) */
export const cupSaucer = (out: Stage, cam: CamInfo, p: V3) => {
  out.places.push(special(cam, "teafx|cup", [140, 96, 70, 90], (pp) => drawCup(pp, false), p[0], p[1], p[2] + 0.02, CUP_S, { shadow: false }));
};
const ARM_SKIN = SKIN_IN[2], ARM_SLEEVE = "#f4f0e6";
/** a forearm from screen right holding the cup and saucer by its rim: the saucer's foot at p (world) */
const drawServe = (p: Pen) => {
  // the hand at the left end (fingers under the saucer), the sleeve running off to the right
  p.line([[120, 70], [470, 58]], ARM_SLEEVE, 54);
  p.line([[96, 74], [150, 70]], ARM_SKIN, 34);
  p.ell(92, 80, 26, 14, ARM_SKIN, 6);
  cupDraw(p, "cupSaucer", 70, 74);
  p.stroke([[300, 40], [300, 80]], 6, "#d9cfba");
};
/** the serving hand: u 0 off frame right .. 1 the cup set at p .. back (out = 0..1 withdrawing) */
export const serveCup = (out: Stage, cam: CamInfo, p: V3, uIn: number, uOut: number) => {
  const a = ease(uIn), b = ease(uOut);
  if (a <= 0 || b >= 1) return;
  const x = p[0] + 1.15 * (1 - a) + 1.15 * b, y = p[1] + 0.05 * (1 - a);
  if (b <= 0) out.places.push(special(cam, "teafx|serve", [480, 120, 70, 90], drawServe, x, y, p[2] + 0.04, CUP_S, { shadow: false }));
  else out.places.push(special(cam, "teafx|serveEmpty", [480, 120, 70, 90], (pp) => { pp.line([[120, 70], [470, 58]], ARM_SLEEVE, 54); pp.line([[90, 72], [150, 70]], ARM_SKIN, 34); pp.ell(86, 74, 24, 15, ARM_SKIN, 6); }, x, y + 0.03, p[2] + 0.04, CUP_S, { shadow: false }));
};

// ---------------- the cook's cloth (in his hand once pulled off) ----------------
const drawCloth = (p: Pen) => {
  p.poly([[40, 8], [76, 6], [84, 60], [92, 150], [70, 160], [46, 150], [30, 70]], "#d9cfba", 6);
  p.stroke([[50, 40], [80, 40]], 5, "#b8a98c"); p.stroke([[44, 120], [86, 120]], 5, "#b8a98c");
};
/** the cloth hanging from a hand point h (world) */
export const clothAt = (out: Stage, cam: CamInfo, h: V3) => {
  out.places.push(special(cam, "teafx|cloth", [120, 170, 58, 14], drawCloth, h[0], h[1], h[2] + 0.02, 0.9, { shadow: false }));
};
