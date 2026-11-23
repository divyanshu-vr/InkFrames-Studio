// Shared staging kit for the scene modules (scenes/*.ts): word times, marks, card helpers, held-diya flames, act().
// Every reaction lands LEAD (2 f) before its word; every voice-tied time comes from the words (wt / wi).
import * as THREE from "three";
import { person, blob, lidAt, Stage, CamInfo, Place, SU, LEAD, q, light2D } from "../cast";
import { Pen, FrontOpts, SideOpts, Outfit, handPos } from "../toon";
import { NARRATOR } from "../people";
import { wt, wi, smooth, hh, WORDS } from "../timing";
import type { V3, SetName } from "../sets/types";
import { SET_MARKS } from "../sets/index";

export type Dyn = Record<string, unknown>;
export const dyn = (m: unknown) => m as Dyn;

// ---------------- words (story seconds), resolved once ----------------
let _W: Record<string, number> | null = null;
export const W = () => {
  if (_W) return _W;
  const ay = wi("Ayodhya"), goa = wi("Goa"), guj = wi("Gujarat"), bali = wi("Maharashtra"), ben = wi("Bengal"), jain = wi("Jains"), sikh = wi("Sikhs"), cb = wi("So", sikh);
  _W = {
    diwali: wt("Diwali"), different: wt("different"), answers: wt("answers"),
    ram: wt("Ram", ay), years: wt("years", ay), lit: wt("lit", ay), lamps: wt("lamps", ay), today: wt("Today", ay), two: wt("two", ay), record: wt("record", ay),
    krishna: wt("Krishna", goa), killed: wt("killed", goa), demon: wt("demon", goa), build: wt("build", goa), giant: wt("giant", goa), burn: wt("burn", goa), sunrise: wt("sunrise", goa),
    merchant: wt("merchant", guj - 4), lakshmis: wt("Lakshmi", guj), rose: wt("rose", guj), churning: wt("churning", guj), worship: wt("worship", guj), brand: wt("brand", guj), books: wt("books", guj),
    kingBali: wt("King", bali), promised: wt("promised", bali), little: wt("little", bali), three: wt("three", bali), luckily: wt("Luckily", bali), promise: wt("promise", wi("Luckily", bali)),
    unluckily: wt("Unluckily", bali), boy: wt("boy", wi("Unluckily", bali)), vishnu: wt("Vishnu", bali), head: wt("head", bali), now: wt("Now", bali), visits: wt("visits", bali), year: wt("year", bali),
    bengal: wt("Bengal", ben - 2), moonless: wt("moonless", ben), kali: wt("Kali", ben), hindu: wt("Hindu", ben), and2: wt("And", ben),
    jains: wt("Jains", jain - 1), mahavira: wt("Mahavira", jain), nirvana: wt("nirvana", jain), light: wt("light", jain), left: wt("left", jain), eighteen: WORDS_AT(wi("kings", jain) - 1), kings18: wt("kings", jain), lit2: wt("lit", wi("kings", jain)), instead: wt("instead", jain),
    sikhs: wt("Sikhs", sikh - 1), bandi: wt("Bandi", sikh), guru: wt("Guru", sikh), freed: wt("freed", sikh), fifty2: WORDS_AT(wi("imprisoned", sikh) - 1), kings52: wt("kings", sikh),
    told: wt("Told", sikh), cloak: wt("cloak", sikh), wore: wt("wore", sikh), tassels: wt("tassels", sikh),
    so: wt("So", sikh), seven: wt("seven", cb), which: wt("Which", cb), family: wt("family", cb), you: wt("you", wi("tell", cb)),
  };
  return _W;
};
export function WORDS_AT(i: number) { return WORDS[Math.max(0, i)].s; }

// ---------------- helpers ----------------
export const tmp = new THREE.Vector3();
export const M = (set: SetName, name: string, fb: V3): V3 => (SET_MARKS[set][name] as V3 | undefined) ?? fb;
/** a reaction that lands LEAD before time t0 */
export const after = (t: number, t0: number) => t >= t0 - LEAD;
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / Math.max(1e-3, b - a));
/** yaw of a camera-facing card at (x, z) */
export const yawTo = (cam: CamInfo, x: number, z: number) => Math.atan2(cam.pos.x - x, cam.pos.z - z);
/** world point of design point (dx, dy) on a placed card (anchor ax, ay; default body card: feet at 300, 975) */
export const cardPoint = (cam: CamInfo, pl: Place, dx: number, dy: number, ax = 300, ay = 975): V3 => {
  const yaw = pl.yaw ?? yawTo(cam, pl.x, pl.z), s = pl.scale ?? 1, m = pl.mirror ? -1 : 1;
  const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const u = (dx - ax) * SU * s * m, v = (ay - dy) * SU * s;
  return [pl.x + rx * u + fx * 0.03, pl.y + v, pl.z + rz * u + fz * 0.03];
};
/** canvas resolution for a custom card of design height dh shown dh*SU*s metres tall at distance d (2K final) */
export const kFor = (cam: CamInfo, x: number, y: number, z: number, card: [number, number, number, number], s: number) => {
  const d = Math.max(0.5, cam.pos.distanceTo(tmp.set(x, y + card[1] * SU * s * 0.5, z)));
  const px = (card[1] * SU * s) / (0.73 * d) * 2560;
  return Math.min(3, Math.max(0.12, (px / card[1]) * 1.1), 4096 / Math.max(card[0], card[1]));
};
export const special = (cam: CamInfo, key: string, card: [number, number, number, number], draw: (p: Pen) => void, x: number, y: number, z: number, s: number, o: Partial<Place> = {}): Place => {
  const k = q(kFor(cam, x, y, z, card, s), 40);
  return { key, draw, x, y, z, scale: s, card, size: [Math.ceil(card[0] * k), Math.ceil(card[1] * k), k], ...o };
};

// ---- held diya flames: tiny HDR teardrops in front of the card + a warm glow on the faces around ----
export const flameDraw = (k: number) => (p: Pen) => {
  const g = p.g, s = 1 + 0.08 * Math.sin(k * 6.283);
  g.save(); g.translate(32, 92); g.scale(1, s);
  const gr = g.createRadialGradient(0, -22, 2, 0, -26, 30);
  gr.addColorStop(0, "rgba(255,255,236,1)"); gr.addColorStop(0.35, "rgba(255,226,120,1)"); gr.addColorStop(0.75, "rgba(255,138,40,0.9)"); gr.addColorStop(1, "rgba(255,90,20,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -86); g.bezierCurveTo(16, -52, 22, -20, 0, -2); g.bezierCurveTo(-22, -20, -16, -52, 0, -86); g.fill();
  g.restore();
};
export const flameAt = (out: Stage, p: V3, t: number, i: number, size = 1, glow = true) => {
  const k = q(((t * 2.3 + hh(i, 4)) % 1), 8);
  out.fx.push({ key: `hflame|${k}`, cw: 64, ch: 96, draw: flameDraw(k), x: p[0], y: p[1] + 0.03 * size, z: p[2], w: 0.045 * size, h: 0.07 * size, mode: "add", gain: 2.6 });
  if (glow) out.glows.push({ p: [p[0], p[1] + 0.06, p[2]], col: [1.0, 0.56, 0.22], r: 1.5 * size });
};

// ---- people ----
export type Pose = NonNullable<FrontOpts["pose"]>;
export type Act = { o: Outfit; okey: string; i: number; p: V3; fo: FrontOpts; s?: number; side?: boolean; so?: SideOpts; mirror?: boolean; noBlob?: boolean; flames?: boolean; swaps?: number[]; yaw?: number; shadow?: boolean };
export const act = (out: Stage, cam: CamInfo, t: number, a: Act) => {
  const s = a.s ?? 1, view = { side: !!a.side, mirror: !!a.mirror };
  const fo: FrontOpts = { mode: "stand", blink: lidAt(t, a.i, a.swaps), ...a.fo };
  const so: SideOpts = { blink: lidAt(t, a.i, a.swaps), ...(a.so ?? {}) };
  const pl = person(cam, { i: a.i, o: a.o, okey: a.okey }, a.p[0], a.p[1], a.p[2], view, fo, so, s);
  if (a.yaw !== undefined) pl.yaw = a.yaw;
  if (a.shadow !== undefined) pl.shadow = a.shadow;
  out.places.push(pl);
  if (!a.noBlob) blob(out, a.p[0], a.p[1], a.p[2], s);
  if (a.flames && !a.side) {
    const hp = handPos(a.o, { ...fo, light: light2D(cam, false), seed: (a.i % 7) + 1 });
    for (const f of hp.flames ?? (hp.flame ? [hp.flame] : [])) flameAt(out, cardPoint(cam, pl, f[0], f[1]), t, a.i, s);
  }
  return pl;
};
export const N = NARRATOR;
export const NKEYS = ["ayodhya", "goa", "gujarat", "maharashtra", "bengal", "jain", "sikh"] as const;

