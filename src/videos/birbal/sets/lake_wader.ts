// THE WADER (owner SETS-LAKE): a man standing IN the lake, chest-deep. A STAGING helper for the scene modules
// (scenes/blocking.ts nightCast / bankCast, scenes/lake.ts, scenes/explain.ts):
//   wader(out, cam, t, who, p, opts)  ->  the character card (scenes/kit.ts act())
//                                        + his SUBMERGED BODY faintly under the surface (dark blue-green, wobbly, fading
//                                          with depth) instead of a hard cut
//                                        + a drawn WATERLINE: a light foam ring hugging his body
//                                        + slow concentric RIPPLES spreading from him (stronger and quicker when he shivers)
//   His broken, wobbly REFLECTION is the lake's water (water.ts MirrorWater wader zone, set by sets/lake.ts round
//   MARKS.poorWaterNight); his breath is fx_beats breathAll / breathOf.
// p = his FEET (the marks in the water are below the surface: MARKS.poorWaterNight is chest-deep for a man drawn
// POOR_NIGHT_SCALE x). Everything is a pure function of (t, camera).
// HOW THE UNDERWATER PART SHOWS: the water is opaque, so a card under it is depth-culled. The submerged body and the
// ripple arcs are cards slid toward the lens along the line of sight (scaled by the same factor, so they look exactly
// the same on screen) until they sit just above the surface: they draw over the water, never over the sand in front.
// NEVER IMPORT THIS FILE FROM A SET MODULE (it imports scenes/kit.ts: a module cycle). Scenes only.
import type { Stage, CamInfo, Place } from "../cast";
import { SU } from "../cast";
import { Pen } from "../toon";
import type { Char } from "../rcast";
import type { Act } from "../scenes/anim";
import { act } from "../scenes/kit";
import type { Put } from "../scenes/kit";
import { WATER_Y } from "./lake";
import type { V3 } from "./types";

export type WaderOpts = {
  /** what he does (scenes/anim.ts Act). A profile unless a.sideView === false */
  a?: Act;
  /** profile facing screen right (1, default) or left (-1) */
  dir?: 1 | -1;
  /** card scale (default who.s ?? 1) */
  s?: number;
  /** the water surface (default the lake's WATER_Y) */
  water?: number;
  /** 0..1: how hard he shivers: the ripples come quicker and stronger, the waterline trembles */
  shiver?: number;
  /** strength of the submerged body (0 = none, default 1), of the waterline (default 1) and of the ripples (default 1) */
  ghost?: number; line?: number; rings?: number;
  /** raw act() options laid over (idle tier, res, ...) */
  put?: Partial<Put>;
};

const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const frac = (x: number) => x - Math.floor(x);
const hash = (i: number, s = 0) => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);
/** how deep (design units under the waterline) the submerged body stays visible before it fades out */
const FADE = 300;

/** p slid toward the lens along the line of sight by factor k (k < 1): same screen spot, k x the distance */
const slide = (cam: CamInfo, p: V3, k: number): V3 => [cam.pos.x + (p[0] - cam.pos.x) * k, cam.pos.y + (p[1] - cam.pos.y) * k, cam.pos.z + (p[2] - cam.pos.z) * k];
/** the factor that lifts a point `below` metres under the surface just above it, seen from the lens */
const liftK = (cam: CamInfo, water: number, low: number) => clamp01((cam.pos.y - water - 0.015) / Math.max(1e-3, cam.pos.y - low));

// ---------------- the submerged body ----------------
let SCRATCH: HTMLCanvasElement | null = null;
const scratch = (w: number, h: number) => {
  if (!SCRATCH) SCRATCH = document.createElement("canvas");
  if (SCRATCH.width < w || SCRATCH.height < h) { SCRATCH.width = Math.max(SCRATCH.width, w); SCRATCH.height = Math.max(SCRATCH.height, h); }
  return SCRATCH;
};
/** the part of a placed card under the waterline (design rows y0..y1), drawn dark blue-green, sliced into wobbly
 *  bands, fading out with depth */
const drawGhost = (pl: Place, y0: number, y1: number, kk: number, cw: number, ch: number, ph: number, k: number) => (pen: Pen) => {
  const g = pen.g, sc = scratch(cw, ch), g2 = sc.getContext("2d")!;
  g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, sc.width, sc.height);
  // the card's own drawing, mirrored like the card, row y0 at the top
  g2.setTransform(pl.mirror ? -kk : kk, 0, 0, kk, pl.mirror ? cw : 0, -y0 * kk);
  pl.draw(new Pen(g2));
  g2.setTransform(1, 0, 0, 1, 0, 0);
  // wobbly slices: the deeper, the more it sways (on twos: ph changes every other frame)
  const step = Math.max(2, Math.round(3 * kk));
  for (let y = 0; y < ch; y += step) {
    const d = y / ch, off = kk * (2.5 + 9 * d) * Math.sin((y0 + y / kk) * 0.075 + ph) + kk * 2 * Math.sin((y0 + y / kk) * 0.21 - 1.7 * ph);
    g.drawImage(sc, 0, y, cw, step, off, y, cw, step);
  }
  // under water: dark blue-green, its own lines faintly through
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = "rgba(96,150,160,0.82)"; g.fillRect(0, 0, cw, ch);
  // fading with depth
  g.globalCompositeOperation = "destination-in";
  const gr = g.createLinearGradient(0, 0, 0, ch);
  gr.addColorStop(0, `rgba(0,0,0,${(0.7 * k).toFixed(3)})`); gr.addColorStop(0.3, `rgba(0,0,0,${(0.48 * k).toFixed(3)})`); gr.addColorStop(0.7, `rgba(0,0,0,${(0.16 * k).toFixed(3)})`); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  g.globalCompositeOperation = "source-over";
};

// ---------------- the waterline and the ripples ----------------
/** the FRONT half of a flat ring on the water as the lens sees it (an ellipse arc): the canvas top row is the ring's
 *  horizontal diameter. kind: "foam" = the waterline hugging his body (thick, broken into little foam lumps); "ring" =
 *  a ripple (thin, a few gaps). v = the drawing (it changes on twos). */
const drawArc = (kind: "foam" | "ring", v: number) => (p: Pen) => {
  const g = p.g, W = g.canvas.width, H = g.canvas.height, cx = W / 2;
  const foam = kind === "foam", lw = foam ? Math.max(2.4, H * 0.32) : Math.max(1.5, H * 0.16), rx = W / 2 - lw, ry = H - lw * 0.9;
  g.lineCap = "round";
  // the arc is drawn as short strokes, so the brush skips here and there (different on every drawing)
  const n = foam ? 40 : 30;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
    if (!foam && hash(i, v + 3) < 0.22) continue;
    const w = lw * (foam ? 0.75 + 0.5 * hash(i, v + 1) : 0.7 + 0.6 * hash(i, v + 2)), a = foam ? 0.9 : 0.55 + 0.45 * Math.sin(a0 + 0.2);
    g.strokeStyle = `rgba(226,236,252,${a.toFixed(3)})`; g.lineWidth = w;
    g.beginPath(); g.ellipse(cx, 0, rx, ry, 0, a0, a1 + 0.02); g.stroke();
  }
  if (foam) for (let i = 0; i < 7; i++) { // little lumps of foam along the line
    const a = (0.08 + 0.84 * hash(i, v + 9)) * Math.PI, x = cx + Math.cos(a) * rx, y = Math.sin(a) * ry, r = lw * (0.55 + 0.5 * hash(i, v + 10));
    g.fillStyle = "rgba(240,246,255,0.9)"; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill();
  }
};
/** push the front arc of a ring of radius r (m) round the ground point c on the water; gain = its light */
/** the thinnest a drawn arc may look (radians of view): a long lens sees the water at 2-4 deg, where the true ellipse
 *  of a ripple is a pixel tall. It is a DRAWN waterline: it keeps a cartoon thickness (about 4-5 px at 1080 wide in
 *  NIGHT; foam 7 px) */
const MIN_ARC = { foam: 0.0019, ring: 0.0011 };
const arc = (out: Stage, cam: CamInfo, c: V3, r: number, kind: "foam" | "ring", v: number, gain: number) => {
  if (gain < 0.02 || r <= 0) return;
  const dx = c[0] - cam.pos.x, dz = c[2] - cam.pos.z, dh = Math.hypot(dx, dz), tanD = (cam.pos.y - c[1]) / Math.max(0.5, dh);
  const hh = Math.max(r * tanD, MIN_ARC[kind] * Math.hypot(dh, cam.pos.y - c[1]));   // the half-height of the whole ellipse (m)
  // the canvas has the arc's own aspect (quantised), so the line keeps its thickness however flat the ellipse is
  const asp = Math.max(1 / 64, Math.min(1, hh / r / 2)), aq = Math.pow(2, Math.round(Math.log2(asp) * 3) / 3);
  const cw = kind === "foam" ? 256 : 512, ch = Math.max(6, Math.round(cw * aq));
  const k = liftK(cam, c[1], c[1] - hh), q = slide(cam, [c[0], c[1] - hh / 2, c[2]], k);
  out.fx.push({ key: `lkArc|${kind}|${v}|${ch}`, cw, ch, draw: drawArc(kind, v), x: q[0], y: q[1], z: q[2], w: 2 * r * k, h: Math.max(hh, r / 64) * k, yawOnly: true, mode: "add", gain });
};

/** A MAN STANDING IN THE WATER: his card, his submerged body, the waterline and the ripples. Returns the card's Place
 *  (for handWorld / tipWorld / breathOf). */
export const wader = (out: Stage, cam: CamInfo, t: number, who: Char, p: V3, o: WaderOpts = {}): Place => {
  const s = o.s ?? who.s ?? 1, water = o.water ?? WATER_Y, dir = o.dir ?? 1, shiver = clamp01(o.shiver ?? 0);
  const a: Act = { sideView: true, ...(o.a ?? {}) };
  const pl = act(out, cam, t, { who, p, a, s, mirror: a.sideView ? dir < 0 : false, noBlob: true, ...(o.put ?? {}) });
  const sy = pl.sy ?? 1, scale = pl.scale ?? s;
  // the waterline on the card (design units; the soles are at 975)
  const yd = 975 - (water - pl.y) / (SU * scale * sy);
  const tw = Math.floor(t * 15 + 1e-4), ph = (tw % 64) * 0.9;           // a new drawing on twos
  // ---- the submerged body ----
  const gk = clamp01(o.ghost ?? 1);
  if (gk > 0.02 && yd > 80 && yd < 960) {
    const y1 = Math.min(990, yd + FADE), kk = Math.max(0.4, Math.min(1.8, pl.size?.[2] ?? 0.8));
    const cw = Math.ceil(600 * kk), ch = Math.max(8, Math.ceil((y1 - yd) * kk));
    // the card's middle column, from the waterline down (world), then slid toward the lens above the surface
    const top = pointOn(cam, pl, 300, yd), bot = pointOn(cam, pl, 300, y1), mid: V3 = [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2];
    const k = liftK(cam, water, bot[1]), q = slide(cam, mid, k), hm = (y1 - yd) * SU * scale * sy;
    const key = `lkGhost|${pl.key}|${Math.round(yd)}|${tw % 64}|${pl.mirror ? 1 : 0}|${Math.round(gk * 8)}`;
    out.fx.push({ key, cw, ch, draw: drawGhost(pl, yd, y1, kk, cw, ch, ph, gk), x: q[0], y: q[1], z: q[2], w: 600 * SU * scale * k * (pl.sx ?? 1), h: hm * k, yawOnly: true, mode: "soft" });
  }
  // ---- the waterline (a foam ring hugging him) and the ripples spreading from him ----
  const c: V3 = [pl.x, water + 0.004, pl.z], body = (a.sideView ? 0.21 : 0.27) * scale;
  const lk = clamp01(o.line ?? 1);
  if (lk > 0.02) arc(out, cam, c, body * (1.12 + 0.05 * Math.sin(t * (6 + 18 * shiver))), "foam", tw % 4, 0.95 * lk);
  const rk = clamp01(o.rings ?? 1);
  if (rk > 0.02) {
    const n = 3, per = 3.6 - 1.4 * shiver;
    for (let i = 0; i < n; i++) {
      const u = frac(t / per + i / n), r = body * (1.15 + 6.5 * u);
      arc(out, cam, c, r, "ring", (tw + i * 5) % 4, rk * (0.75 + 0.45 * shiver) * Math.sin(Math.PI * Math.min(1, u * 4)) ** 0.5 * (1 - u) ** 1.2);
    }
  }
  return pl;
};
/** world point of design point (dx, dy) on a placed card (kit.ts cardPoint without the import cycle risk) */
const pointOn = (cam: CamInfo, pl: Place, dx: number, dy: number): V3 => {
  const yaw = pl.yaw ?? Math.atan2(cam.pos.x - pl.x, cam.pos.z - pl.z), s = pl.scale ?? 1, m = pl.mirror ? -1 : 1;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const u = (dx - 300) * SU * s * m * (pl.sx ?? 1), v = (975 - dy) * SU * s * (pl.sy ?? 1);
  return [pl.x + rx * u + fx * 0.03, pl.y + v, pl.z + rz * u + fz * 0.03];
};
