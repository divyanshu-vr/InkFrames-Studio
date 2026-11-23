// Timeline of "Why Do We Really Celebrate Diwali?": 25 shots timed to the voice (words.json: 237 words, 66.2 s after
// tightening), one set per shot, a light per shot, and the camera grammar measured in the reference study (same as
// the bridge short): smootherstep glides 18-40 f, every hold creeps in (0.15-0.35 %/f, ~0.6 %/f on punch words),
// big reframes are cuts, impacts are 7-frame kicks that flip sign every frame, white 4-frame flash after the hook.
// Framings come from each set's VIEWS (the set owner designed and checked them); this file only sequences them.
import type { SetName, V3 } from "./sets/types";
import type { LightName } from "./lights";
import { CAMS, DOF, KICKS } from "./scenes/index";
import type { Cam, Shot, Key, Dof } from "./camkit";
export type { Cam, Key, Dof };
import { FPS, TOTAL, clamp01, glide, F } from "./timing";
export { FPS, TOTAL, D0, clamp01, smooth, easeOut, glide, WORDS, wf, wi, wt, F } from "./timing";
export type { Word } from "./timing";
export type { V3 };

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: SetName; light: LightName; beat: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: F(0), b: F(125), set: "hub", light: "night", beat: "hook: five narrators, five lamps" },
  { id: 2, a: F(125), b: F(215), set: "ayodhya", light: "night", beat: "Ram comes home in the Pushpaka vimana" },
  { id: 3, a: F(215), b: F(266), set: "ayodhya", light: "night", beat: "the city lights lamps to guide him" },
  { id: 4, a: F(266), b: F(364), set: "ayodhya", light: "night", beat: "crane up: 2.5 million lamps, world record" },
  { id: 5, a: F(364), b: F(445), set: "goa", light: "dawn", beat: "Krishna kills Narakasura" },
  { id: 6, a: F(445), b: F(545), set: "goa", light: "dawn", beat: "Goans build giant demons and burn them before sunrise" },
  { id: 7, a: F(545), b: F(617), set: "pol", light: "night", beat: "a merchant in Gujarat: Lakshmi's night" },
  { id: 8, a: F(617), b: F(680), set: "ocean", light: "cosmic", beat: "Lakshmi rises from the churning ocean" },
  { id: 9, a: F(680), b: F(740), set: "pol", light: "night", beat: "worship brand-new account books" },
  { id: 10, a: F(740), b: F(877), set: "palace", light: "golden", beat: "King Bali promises a little boy three steps" },
  { id: 11, a: F(877), b: F(944), set: "palace", light: "golden", beat: "Luckily, Bali never broke a promise" },
  { id: 12, a: F(944), b: F(997), set: "palace", light: "golden", beat: "Unluckily, the boy was Vishnu" },
  { id: 13, a: F(997), b: F(1051), set: "palace", light: "golden", beat: "two steps covered earth and sky" },
  { id: 14, a: F(1051), b: F(1119), set: "palace", light: "golden", beat: "for the third, Bali offers his head" },
  { id: 15, a: F(1119), b: F(1158), set: "palace", light: "golden", beat: "now he lives below the earth" },
  { id: 16, a: F(1158), b: F(1195), set: "hub", light: "night", beat: "but visits once a year (doorway, aarti)" },
  { id: 17, a: F(1195), b: F(1282), set: "kolkata", light: "night", beat: "Bengal: the moonless night belongs to Kali" },
  { id: 18, a: F(1282), b: F(1328), set: "hub", light: "night", beat: "twist: only the Hindu answers (two more arrive)" },
  { id: 19, a: F(1328), b: F(1408), set: "jalmandir", light: "night", beat: "Mahavira attains nirvana" },
  { id: 20, a: F(1408), b: F(1518), set: "jalmandir", light: "night", beat: "the light left; eighteen kings light lamps" },
  { id: 21, a: F(1518), b: F(1574), set: "golden", light: "night", beat: "Sikhs: Bandi Chhor Divas" },
  { id: 22, a: F(1574), b: F(1706), set: "gwalior", light: "dawn", beat: "freed, but not without 52 imprisoned kings" },
  { id: 23, a: F(1706), b: F(1837), set: "gwalior", light: "dawn", beat: "a cloak with 52 tassels: they walk out" },
  { id: 24, a: F(1837), b: F(1952), set: "hub", light: "night", beat: "callback: seven answers" },
  { id: 25, a: F(1952), b: TOTAL, set: "hub", light: "night", beat: "which one did your family tell you? crane up" },
];
/** crossfades (frames) at place / time changes (reference: 6-8 f dissolves when the place changes) */
export const XFADE: Record<number, number> = { 5: 8, 7: 8, 8: 6, 9: 6, 10: 8, 16: 8, 17: 8, 18: 6, 19: 8, 21: 8, 22: 8, 24: 8 };
/** white flash after the hook (4 frames), right before "Ask in Ayodhya" */
export const FLASH_AT = F(121);

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera (keys, DOF and kicks live in the scene modules: scenes/*.ts) ----------------
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** the lighting segment of a shot at frame f: from the last cut key (or the shot start) to the next cut key. The
 *  camera-relative sun is frozen per segment (a cut may relight; a glide never does). */
export const camSeg = (id: number, f: number) => {
  const s = SHOTS[id - 1], keys = CAMS[id];
  let seg = 0;
  for (let i = 1; i < keys.length; i++) if (keys[i].cut && f >= keys[i].f) seg = i;
  let b = s.b;
  for (let i = seg + 1; i < keys.length; i++) if (keys[i].cut) { b = keys[i].f; break; }
  return { seg, a: seg ? keys[seg].f : s.a, b, sun: keys[seg].sun };
};
/** frame at which the current key's move has finished (billboard views are picked per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
