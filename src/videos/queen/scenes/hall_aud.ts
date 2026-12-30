// HALL staging helpers (STAGING-HALL, 2026-11-23). Owner SCENE-HALL.
//   silhouette()   the audience of 1913 SEEN FROM BEHIND: dark head-and-shoulder cards (pagdis and round caps after
//                  qcast audience(k)), a silver rim from the screen; arms up to clap / fold hands / throw; or seated
//                  parents of today from behind (their colours, a phone up, its bright screen)
//   seatedLower()  the seated hips + the shadow under the bench, laid over a profile card's legs (side views cannot sit)
//   backdrop()     the film's grey painted backdrops on the screen (palace 1913, forest, Sita's tree)
//   flash(), marigold(), notes(), footlights()
import type { Stage, CamInfo, Place } from "../cast";
import type { Pen, P2 } from "../toon";
import { fxNote } from "../toon";
import { mix } from "../toonbase";
import { special, flameAt } from "./kit";
import type { V3 } from "../sets/types";

const SU = 0.00216;
export type SilPose = "still" | "clap0" | "clap1" | "low0" | "low1" | "cough" | "pray" | "throw" | "phoneL" | "phoneR";
export type SilHead = "flat" | "peak" | "loose" | "slant" | "cap" | "bare" | "bun" | "braid";
export type SilLook = { head: SilHead; hat: string; skin: string; body: string; rim: string; key: string };

const DARK = "#14111a";
const TURB = ["flat", "peak", "loose", "slant"] as const;
const TCOL = ["#f1ece0", "#c4302e", "#d8a23a", "#2f4a7a", "#e8dcc0"];
/** qcast audience(k) as a back view in the dark (k % 3 === 1 a round cap, else a pagdi of its fold and colour) */
export const look1913 = (k: number): SilLook => {
  const cap = k % 3 === 1;
  return { head: cap ? "cap" : TURB[k % 4], hat: mix(cap ? ["#1d1b20", "#f3efe6", "#6e2a2a"][k % 3] : TCOL[k % 5], DARK, 0.78), skin: "#1c1820", body: DARK, rim: "#b4bcda", key: `a${k}` };
};
/** qcast parent(k) as a back view (house lights half up): 0 sari bun, 1 father, 2 kameez braid, 3 stout father */
export const lookToday = (k: number): SilLook => {
  const kk = ((k % 4) + 4) % 4, top = ["#3c7ab8", "#5a86c0", "#c94a6a", "#e9e4da"][kk];
  return { head: kk === 0 ? "bun" : kk === 2 ? "braid" : "bare", hat: "#1e1a1c", skin: "#1e1a1c", body: mix(top, "#1a1820", 0.4), rim: "#e9dcc0", key: `p${kk}` };
};

const W = 420, C = 210, LEGS = 250, SIL_K = 0.7, SIL_DY = 95;
const mir = (pts: P2[]): P2[] => pts.map(([x, y]) => [2 * C - x, y] as P2);
const drawSil = (p: Pen, L: SilLook, pose: SilPose, stand: boolean, flower: boolean) => {
  const B = 880, ol = 6, HY = B - 318, g = p.g;
  if (stand) p.poly([[C - 86, B - 20], [C - 80, B + LEGS], [C - 18, B + LEGS], [C - 6, B + 40], [C + 6, B + 40], [C + 18, B + LEGS], [C + 80, B + LEGS], [C + 86, B - 20]], mix(L.body, "#000000", 0.3), ol);
  // the lower back, then the upper body at 0.7 about (C, B - SIL_DY): heads match the cast's (about 0.35 m wide)
  p.poly([[C - 105, B], [C - 106, B - 120], [C + 106, B - 120], [C + 105, B]], L.body, ol);
  g.save(); g.translate(C, B - SIL_DY); g.scale(SIL_K, SIL_K); g.translate(-C, -B);
  p.poly([[C - 150, B], [C - 154, B - 140], [C - 142, B - 200], [C - 108, B - 230], [C - 45, B - 240], [C + 45, B - 240], [C + 108, B - 230], [C + 142, B - 200], [C + 154, B - 140], [C + 150, B]], L.body, ol);
  // raised arms (behind the head: drawn first)
  const arm = (pts: P2[], hand: P2) => { p.line(pts, L.body, 44); p.ell(hand[0], hand[1], 28, 30, L.skin, ol); };
  if (pose === "clap0" || pose === "clap1") {
    const a: P2[] = pose === "clap0" ? [[C - 128, B - 205], [C - 172, B - 320], [C - 128, B - 470]] : [[C - 128, B - 205], [C - 160, B - 330], [C - 34, B - 510]];
    arm(a, a[2]); const b = mir(a); arm(b, b[2]);
  } else if (pose === "low0" || pose === "low1") {
    // round 3: a LOW clap (the hands at the chin, never above the head: a raised arm hid the face behind it)
    const a: P2[] = pose === "low0" ? [[C - 128, B - 205], [C - 182, B - 262], [C - 150, B - 336]] : [[C - 128, B - 205], [C - 172, B - 250], [C - 64, B - 318]];
    arm(a, a[2]); const b = mir(a); arm(b, b[2]);
  } else if (pose === "cough") {
    // round 3: a fist to the mouth from behind (the elbow up at the side, the hand hidden by the head)
    const a: P2[] = [[C + 128, B - 205], [C + 184, B - 292], [C + 70, B - 336]];
    arm(a, a[2]);
  } else if (pose === "pray") {
    const a: P2[] = [[C - 125, B - 205], [C - 152, B - 400], [C - 24, B - 560]];
    p.line(a, L.body, 44); p.line(mir(a), L.body, 44);
    p.poly([[C - 26, B - 545], [C - 8, B - 620], [C + 8, B - 620], [C + 26, B - 545]], L.skin, ol);
  } else if (pose === "throw") {
    const a: P2[] = [[C + 128, B - 205], [C + 182, B - 360], [C + 150, B - 545]];
    arm(a, a[2]);
    if (flower) { p.ell(a[2][0] + 6, a[2][1] - 34, 30, 28, "#f09a1c", ol); p.dot(a[2][0] + 6, a[2][1] - 34, 9, "#b85a10"); }
  } else if (pose === "phoneR" || pose === "phoneL") {
    let a: P2[] = [[C + 128, B - 205], [C + 184, B - 262], [C + 150, B - 330]];
    if (pose === "phoneL") a = mir(a);
    p.line(a, L.body, 42);
    const [hx, hy] = a[2];
    p.poly([[hx - 30, hy - 100], [hx + 30, hy - 100], [hx + 30, hy + 4], [hx - 30, hy + 4]], "#202027", ol);
    p.poly([[hx - 22, hy - 92], [hx + 22, hy - 92], [hx + 22, hy - 4], [hx - 22, hy - 4]], "#dcefff", 0);
    p.ell(hx, hy + 6, 26, 24, L.skin, ol);
  }
  // the head from behind, the ears, the hat or the hair
  p.ell(C - 114, HY + 18, 16, 28, L.skin, ol); p.ell(C + 114, HY + 18, 16, 28, L.skin, ol);
  p.ell(C, HY, 116, 124, L.skin, ol);
  const h = L.head;
  let rimR = [116, 124, 0];
  if (h === "flat" || h === "peak") {
    const top: P2[] = h === "flat"
      ? [[C - 100, HY - 160], [C - 40, HY - 176], [C + 40, HY - 176], [C + 100, HY - 160]]
      : [[C - 100, HY - 158], [C - 40, HY - 178], [C + 18, HY - 220], [C + 62, HY - 180], [C + 100, HY - 160]];
    p.poly([[C - 124, HY - 36], [C - 130, HY - 110], ...top, [C + 130, HY - 110], [C + 124, HY - 36]], L.hat, ol);
    p.stroke([[C - 118, HY - 70], [C - 20, HY - 120], [C + 110, HY - 150]], 7, mix(L.hat, "#000000", 0.35));
    rimR = [130, 140, -40];
  } else if (h === "loose") { p.ell(C, HY - 74, 140, 100, L.hat, ol); rimR = [140, 100, -74]; }
  else if (h === "slant") { p.ell(C + 10, HY - 78, 132, 80, L.hat, ol, 0, 360, -14); rimR = [130, 84, -82]; }
  else if (h === "cap") { p.ell(C, HY - 66, 110, 66, L.hat, ol, 180, 360); rimR = [110, 66, -66]; }
  else if (h === "bun") p.ell(C, HY + 92, 54, 44, L.hat, ol);
  else if (h === "braid") { p.line([[C, HY + 100], [C + 4, B - 150], [C + 8, B - 70]], L.hat, 34); p.ell(C + 8, B - 62, 14, 18, "#c94a6a", ol); }
  // the rim of light from the screen along the top edges
  p.arc(C, HY + rimR[2], rimR[0] - 4, rimR[1] - 4, 205, 335, 9, L.rim);
  p.stroke([[C - 140, B - 196], [C - 104, B - 226], [C - 48, B - 236]], 7, L.rim);
  p.stroke(mir([[C - 140, B - 196], [C - 104, B - 226], [C - 48, B - 236]]), 7, L.rim);
  g.restore();
};
export type Sil = { look: SilLook; pose?: SilPose; stand?: boolean; flower?: boolean; s?: number };
/** a back-view audience card; p = the seat (x, seat top, z just behind the bench's middle) or, standing, the feet */
export const silhouette = (out: Stage, cam: CamInfo, p: V3, o: Sil, extra: Partial<Place> = {}): Place => {
  const pose = o.pose ?? "still", stand = !!o.stand, H = stand ? 880 + LEGS : 880;
  const key = `hsil|${o.look.key}|${pose}|${stand ? 1 : 0}|${o.flower ? 1 : 0}`;
  const pl = special(cam, key, [W, H, C, H], (pp) => drawSil(pp, o.look, pose, stand, !!o.flower), p[0], p[1], p[2], o.s ?? 1, { shadow: false, headV: 2, ...extra });
  out.places.push(pl);
  return pl;
};
/** a design point of a silhouette card in the world (u, v as drawn; the card faces the camera, near enough) */
export const silPoint = (p: V3, o: Sil, u: number, v: number): V3 => {
  const s = o.s ?? 1, H = o.stand ? 880 + LEGS : 880;
  if (v < 880) { u = C + (u - C) * SIL_K; v = 880 - SIL_DY - (880 - v) * SIL_K; } // the scaled upper body
  return [p[0] + (u - C) * SU * s, p[1] + (H - v) * SU * s, p[2] + 0.01];
};
/** the hand point of a pose ("throw", "phoneR", "phoneL") */
export const silHand = (p: V3, o: Sil): V3 => o.pose === "throw" ? silPoint(p, o, C + 156, 880 - 580) : o.pose === "phoneL" ? silPoint(p, o, C - 150, 880 - 378) : silPoint(p, o, C + 150, 880 - 378);
/** the bright phone screen as a little glow (add) */
export const phoneGlow = (out: Stage, at: V3, s = 1) =>
  out.fx.push({ key: "hphone", cw: 32, ch: 48, draw: (p) => { p.g.fillStyle = "#cfe6ff"; p.g.fillRect(4, 4, 24, 40); }, x: at[0], y: at[1], z: at[2] + 0.02, w: 0.06 * s, h: 0.09 * s, mode: "add", gain: 0.9 });

/** the seated hips and the shadow under the bench, in front of a profile card whose legs would show (floor point) */
export const seatedLower = (out: Stage, cam: CamInfo, p: V3, col: string, top = 0.74) => {
  const h = Math.round(top / SU);
  const key = `hlow|${col}|${h}`;
  out.places.push(special(cam, key, [300, h, 150, h], (pp) => {
    // the draped lower (to the ankles) and two feet on the floor: no dark block under the bench
    pp.poly([[60, h - 20], [52, h - 150], [248, h - 150], [240, h - 20]], mix(col, "#000000", 0.3), 6);
    pp.ell(96, h - 14, 40, 16, "#2a2224", 6); pp.ell(204, h - 14, 40, 16, "#2a2224", 6);
    pp.poly([[30, h - 139], [22, 60], [56, 12], [150, 2], [244, 12], [278, 60], [270, h - 139]], col, 6);
  }, p[0], p[1], p[2], 1, { shadow: false, headV: 2 }));
};

/** the film's painted backdrop (grey: the SILVER pass makes it a film): c = the bottom centre, w x h metres */
export type Drop = "palace" | "forest" | "tree";
export const dropDraw = (p: Pen, kind: Drop) => {
  const g = p.g, ol = 7, Wd = 1300, Hd = 975;
  g.fillStyle = kind === "palace" ? "#c2bfb8" : "#cfcdc6"; g.fillRect(0, 0, Wd, Hd);
  if (kind === "palace") {
    p.poly([[0, Hd - 170], [Wd, Hd - 170], [Wd, Hd], [0, Hd]], "#8e8a83", ol);
    for (let i = 0; i < 5; i++) {
      const x = 130 + i * 260;
      if (i < 4) { p.poly([[x + 40, Hd - 170], [x + 40, 330], [x + 220, 330], [x + 220, Hd - 170]], "#a6a29a", ol); p.ell(x + 130, 330, 90, 120, "#a6a29a", ol, 180, 360); }
      p.poly([[x - 34, Hd - 170], [x - 28, 230], [x + 28, 230], [x + 34, Hd - 170]], "#e0ddd6", ol);
      p.poly([[x - 50, 230], [x - 50, 196], [x + 50, 196], [x + 50, 230]], "#e8e5de", ol);
    }
    p.poly([[0, 0], [Wd, 0], [Wd, 120], [0, 120]], "#9c978f", ol);
    p.poly([[0, 0], [190, 0], [140, 360], [60, 760], [0, 800]], "#7d786f", ol);
    p.poly([[Wd, 0], [Wd - 190, 0], [Wd - 140, 360], [Wd - 60, 760], [Wd, 800]], "#7d786f", ol);
    return;
  }
  for (let i = 0; i < 7; i++) p.ell(80 + i * 200, 300 + 40 * Math.sin(i * 2.1), 150, 120, "#b2afa8", ol);
  p.poly([[0, Hd - 150], [Wd, Hd - 150], [Wd, Hd], [0, Hd]], "#8f8c85", ol);
  for (const [x, w] of [[120, 40], [330, 34], [980, 38], [1190, 44]] as [number, number][]) {
    p.poly([[x - w, Hd - 150], [x - w * 0.7, 380], [x + w * 0.7, 380], [x + w, Hd - 150]], "#6f6b65", ol);
    p.ell(x, 330, w * 3.6, w * 3.0, "#9a978f", ol);
  }
  if (kind === "tree") {
    p.poly([[1010, Hd - 150], [1040, 300], [960, 170], [990, 150], [1080, 260], [1150, 120], [1180, 140], [1110, 330], [1120, Hd - 150]], "#5c5852", ol);
    for (const [x, y, r] of [[900, 150, 150], [1080, 90, 170], [1220, 200, 140], [760, 120, 110]] as [number, number, number][]) p.ell(x, y, r, r * 0.8, "#86837c", ol);
    p.line([[760, 170], [700, 300], [690, 420]], "#5c5852", 12);
    for (let i = 0; i < 4; i++) p.ell(700 - 6 * i, 320 + 30 * i, 22, 14, "#a3a098", 4);
  } else p.poly([[480, Hd - 150], [520, 560], [640, 470], [760, 560], [800, Hd - 150]], "#a19e96", ol);
};
export const backdrop = (out: Stage, cam: CamInfo, kind: Drop, c: V3, w: number) =>
  out.places.push(special(cam, `hdrop|${kind}`, [1300, 975, 650, 975], (p) => dropDraw(p, kind), c[0], c[1], c[2], w / (1300 * SU), { yaw: 0, shadow: false, headV: 2 }));

/** the splice: a white frame over the screen (add) */
export const flash = (out: Stage, c: V3, w: number, h: number, k = 1) =>
  out.fx.push({ key: "hflash", cw: 32, ch: 24, draw: (p) => { p.g.fillStyle = "#ffffff"; p.g.fillRect(0, 0, 32, 24); }, x: c[0], y: c[1], z: c[2] + 0.04, w, h, mode: "add", gain: 1.4 * k });

/** a thrown marigold (spinning), from a to b over dur s with an arc of `lift` m */
export const marigold = (out: Stage, a: V3, b: V3, t: number, t0: number, dur = 0.7, lift = 0.7) => {
  const u = (t - t0) / dur;
  if (u < 0 || u > 1) return;
  const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + lift * 4 * u * (1 - u), z = a[2] + (b[2] - a[2]) * u;
  out.fx.push({ key: "hmarigold", cw: 96, ch: 96, draw: (p) => {
    for (let i = 0; i < 9; i++) { const ang = (i / 9) * Math.PI * 2; p.ell(48 + 22 * Math.cos(ang), 48 + 22 * Math.sin(ang), 18, 14, "#f39a1a", 4, 0, 360, (ang * 180) / Math.PI); }
    p.ell(48, 48, 18, 18, "#f6b52a", 4); p.dot(48, 48, 7, "#a8520e");
  }, x, y, z, w: 0.14, h: 0.14, rot: u * 9, mode: "cut" });
};

/** music notes rising from p (cream, they read in the dark), n notes staggered from t0 */
export const notes = (out: Stage, p: V3, t: number, t0: number, n = 3, size = 0.2, big = false) => {
  for (let i = 0; i < n; i++) {
    const u = (t - t0 - i * 0.2) / 1.4;
    if (u < 0 || u >= 1) continue;
    const s = size * (big && i === 0 ? 1.5 : 1) * (u < 0.12 ? u / 0.12 : 1) * (1 - 0.35 * u);
    out.fx.push({ key: `hnote|${i % 2}`, cw: 200, ch: 240, draw: (pp) => fxNote(pp, i % 2, "#f3e6c4"),
      x: p[0] + (i - (n - 1) / 2) * 0.16 + 0.06 * Math.sin(u * 6 + i), y: p[1] + 0.8 * u, z: p[2] + 0.05, w: (s * 200) / 240, h: s, rot: 0.25 * Math.sin(u * 5 + i * 2), mode: "cut" });
  }
};

/** the footlights: n oil lamps along the stage edge flicker on one by one from t0 (flames + 3 warm glows) */
export const footlights = (out: Stage, t: number, t0: number, x0: number, y: number, z: number, n = 9, gap = 0.4) => {
  let on = 0;
  for (let i = 0; i < n; i++) {
    const ti = t0 + ((i * 5) % n) * 0.04, d = t - ti;
    if (d < 0 || (d < 0.2 && Math.floor(d * 30) % 3 === 1)) continue;
    flameAt(out, [x0 + i * gap, y, z], t, i, 1.9, false); on++;
    // a soft warm pool on the stage above each lamp (the lamps themselves hide behind the heads)
    const fl = 0.85 + 0.15 * Math.sin(t * 23 + i * 1.7);
    out.fx.push({ key: "hfoot", cw: 64, ch: 64, draw: (p) => {
      const g = p.g, r = g.createRadialGradient(32, 64, 2, 32, 64, 64);
      r.addColorStop(0, "rgba(255,196,110,1)"); r.addColorStop(1, "rgba(255,196,110,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    }, x: x0 + i * gap, y: y + 0.36, z: z - 0.04, w: 0.62, h: 0.72, mode: "add", gain: 0.55 * fl * Math.min(1, d / 0.3) });
  }
  const k = on / n;
  if (k > 0) for (const dx of [0.2, 0.5, 0.8]) out.glows.push({ p: [x0 + dx * (n - 1) * gap, y + 0.25, z + 0.1], col: [1.35 * k, 0.8 * k, 0.34 * k], r: 2.7 });
};
