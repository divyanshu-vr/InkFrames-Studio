// STRIP: shot 16 (strip_black; HARD CUT 2 in): "Wait, what? India's first double role: the husband AND the wife,
// one man". A strip of film on black stepping down one frame at a time (sets/strip.ts STEP). Owner SCENE-STRIP
// (FOUNDATION: final camera). STAGING-HALL (2026-11-23): Sita (the last frame of 15) sits in the top window; on "what?"
// the strip ticks down ONE clean frame and Rama slides in above her: Rama in the top window, Sita in the bottom one,
// one per frame, never together. Each window glows on its word ("husband", "wife"); on "One man" a moustache pops onto
// both faces and both wink.
import type { Key, Dof } from "../camkit";
import { LENS_PX } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";
import { shotByLabel, BEATS } from "../shots";
import { V, hold, HOLD } from "./shotkit";
import { FRAME_W, FRAME_H, PITCH, STEP, stripOffset } from "../sets/strip";
import { camOf, silverRect } from "./qblock";
import { PT, special } from "./kit";
import { Q } from "../qcast";
import type { Char } from "../rcast";
import { bodyFront, rad } from "../toon";
import type { Outfit, Pen, Expr } from "../toon";
import type { TOutfit } from "../dress";
import { glint } from "../fx2";
import { dropDraw } from "./hall_aud";
import type { Drop } from "./hall_aud";
import type { V3 } from "../sets/types";

const S16 = shotByLabel("16");
export const CAMS: Record<number, Key[]> = { 16: [{ f: S16.a, s: hold(V("strip", "strip"), S16.a, HOLD / 10) }] };
export const DOF: Dof[] = [{ f: S16.a, cInf: LENS_PX.master }];

const SU = 0.00216, L2 = 2 / 30, LIGHT = rad(-125);
const CW = 600, CH = 450, CS = FRAME_W / (CW * SU);
/** the cook's moustache back on (the ladder's "small") */
const stache = (c: Char): Outfit => {
  const o = c.o as TOutfit, tx = o.tx ?? {};
  return { ...o, moustache: "#2a2026", tx: { ...tx, b: { ...(tx.b ?? {}), stache: "small", stacheS: 1.7 } } } as Outfit;
};
/** one film frame: the painted backdrop and the actor head-and-shoulders (grey: the window is SILVER) */
const frameDraw = (o: Outfit, drop: Drop, expr: Expr, blink: number) => (p: Pen) => {
  const g = p.g;
  g.save(); g.scale(CW / 1300, CH / 975); dropDraw(p, drop); g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); g.translate(0, -40);
  bodyFront(p, o, { mode: "stand", seed: 3, light: LIGHT, expr, blink }); g.restore();
};
type Who = "rama" | "sita";
const frameCard = (out: Stage, cam: CamInfo, who: Who, c: V3, t: number) => {
  const man = t >= BEATS["16.one"] - L2, ch = who === "rama" ? Q.rama : Q.sita;
  const expr: Expr = man ? "wink" : "serene", blink = !man && Math.floor(t * 30) % 97 < 4 ? 1 : 0;
  const pop = man ? Math.max(0, Math.sin(Math.min(1, (t - BEATS["16.one"] + L2) / 0.18) * Math.PI)) : 0;
  const key = `strip|${who}|${man ? "m" : "c"}|${expr}|${blink}`;
  out.places.push(special(cam, key, [CW, CH, CW / 2, CH], frameDraw(man ? stache(ch) : ch.o, who === "rama" ? "forest" : "tree", expr, blink),
    c[0], c[1] - FRAME_H / 2, c[2] + 0.004, CS, { yaw: 0, shadow: false, headV: 2, sy: 1 + 0.06 * pop, sx: 1 - 0.03 * pop }));
  if (man) glint(out, [c[0] + 0.07, c[1] - FRAME_H / 2 + 0.2, c[2] + 0.03], 0.09, Math.min(1, (t - BEATS["16.one"] + L2) / 0.3));
};
/** the warm glow round a window on its word (add) */
const glowRing = (out: Stage, c: V3, t: number, t0: number) => {
  const u = (t - t0) / 0.65;
  if (u < 0 || u >= 1) return;
  const k = Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u * u);
  out.fx.push({ key: "stripGlow", cw: 160, ch: 128, draw: (p) => {
    const g = p.g; g.strokeStyle = "#ffd88a"; g.lineWidth = 10; g.strokeRect(8, 8, 144, 112); g.lineWidth = 4; g.strokeStyle = "#fff4d8"; g.strokeRect(14, 14, 132, 100);
  }, x: c[0], y: c[1], z: c[2] + 0.012, w: FRAME_W + 0.14, h: FRAME_H + 0.14, mode: "add", gain: 1.6 * k });
};

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => {
  const c = camOf(CAMS[shot.id], shot.id, f), dy = stripOffset(t), done = t >= STEP.t0 + STEP.slide;
  const top = PT("strip", "frameTop"), bot = PT("strip", "frameBottom");
  const at = (p: V3, up = 0): V3 => [p[0], p[1] + dy + up, p[2]];
  // before the tick: Sita in the top window, blank leader below, Rama sliding in from above during the tick
  const slots: [V3, Who | null][] = done ? [[at(top), "rama"], [at(bot), "sita"]]
    : [[at(top), "sita"], [at(bot), null], ...(t >= STEP.t0 ? [[at(top, PITCH), "rama"]] as [V3, Who][] : [])];
  for (const [p, who] of slots) {
    if (who) frameCard(out, cam, who, p, t);
    out.silver.push({ rect: silverRect(c, p, FRAME_W, FRAME_H), k: 1 });
  }
  if (done) { glowRing(out, at(top), t, BEATS["16.husband"] - L2); glowRing(out, at(bot), t, BEATS["16.wife"] - L2); }
};
