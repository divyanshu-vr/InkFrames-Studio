// Our own flat 2D cartoon cast + 2D effects, drawn on a canvas (owned by the CHAR agent).
// Construction v2 (characters.md): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper, seeded side bulge
// + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted away from the light,
// soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// v3 (Diwali): the Indian costume system on top of the same construction: saree / nauvari / dhoti / kurta / angarkha /
// robes, turbans and crowns, jewellery, four arms, monkey and demon heads, 24 expressions, poses with held props
// (handPos() tells the stage where hands and flames are). Costume parts live in dress.ts, base types in toonbase.ts.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export * from "./toonbase";
import {
  Pen, P2, Blob, Outfit, Build, Expr, Held, Pose, FrontOpts, SideOpts, INK, SKIN, WHITE, MOUTH, TONGUE, GOLD, SH_SKIN, SH_CLOTH, SH_FELT, SH_BLUE,
  rad, clamp, mul, shade, mix, luma, rnd, rotPts, rotAbout, lerp2, curve, ellPts, rrect, taper, blobPts, headBlob, thickAngle, DEF_LIGHT, shadowOf, spline,
} from "./toonbase";
import {
  headBehind, headFront, hairBack, beardDraw, stacheDraw, faceMarks, muzzleDraw, lowerFront, sareeFront, palluTail, skirtFront, torsoDetails,
  garlandFront, armJewels, drawHeld, dhakDrum, baseDraw, HeadCtx, BodyCtx, Leg, HeldOpt, Anchors, sheetFlame, halfAt,
} from "./dress";

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

// ---------------- faces ----------------
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral"
  | "closed" | "round" | "roundHalf" | "glare" | "glareHalf" | "sad" | "squint";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "oc" | "O" | "wave" | "teeth" | "lick"
  | "soft" | "snarl" | "flat" | "roar";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), brow2 = front-eye brow when it differs, mouth kind */
type FaceDef = { eye: [EyeK, EyeK]; brow: [number, number]; brow2?: [number, number]; mouth: MouthK };
const FACE: Record<Expr, FaceDef> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  // Diwali additions
  serene: { eye: ["closed", "closed"], brow: [-1, 0], mouth: "soft" },
  devotion: { eye: ["closed", "closed"], brow: [-3, 1], mouth: "soft" },
  wink: { eye: ["dot", "happy"], brow: [-4, -4], brow2: [2, 0], mouth: "smirk" },
  fierce: { eye: ["glare", "glare"], brow: [6, -3], mouth: "roar" },
  sad: { eye: ["sad", "sad"], brow: [-4, 3], mouth: "frown" },
  awe: { eye: ["round", "round"], brow: [-6, -5], mouth: "oc" },
  proud: { eye: ["happy", "happy"], brow: [-3, -5], mouth: "smileWide" },
  smug: { eye: ["slit", "slit"], brow: [-5, -6], brow2: [2, 0], mouth: "smirk" },
  doubletake: { eye: ["round", "round"], brow: [-7, -6], mouth: "flat" },
  confident: { eye: ["lid", "lid"], brow: [2, -2], mouth: "smirk" },
  angry: { eye: ["glare", "glare"], brow: [7, -2], mouth: "snarl" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k === "round" ? "roundHalf" : k === "glare" ? "glareHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" && k !== "closed" && k !== "squint" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "closed": p.arc(x, ey - 2 * u, 7.5 * u, 4.5 * u, 15, 165, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "squint":
      p.stroke([[x - 7.5 * u, ey + 1 * u], [x, ey - 1.6 * u], [x + 7.5 * u, ey + 1 * u]], lw);
      p.stroke([[x + side * 8.5 * u, ey - 3.5 * u], [x + side * 12 * u, ey - 6 * u]], 1.7 * u);
      p.stroke([[x + side * 8.5 * u, ey + 2.5 * u], [x + side * 12 * u, ey + 4 * u]], 1.7 * u);
      break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    case "round": case "roundHalf":
      p.ell(x, ey, 8.5 * u, 9 * u, WHITE, 2.4 * u); p.dot(lx, ey + 1 * u, 2.9 * u);
      if (kind === "roundHalf") { p.ell(x, ey, 8.5 * u, 9 * u, skin, 0, 180, 360); p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], 2.6 * u); }
      break;
    case "glare": case "glareHalf": {
      p.ell(x, ey + 0.5 * u, 9.5 * u, 7.5 * u, WHITE, 2.4 * u); p.dot(lx - side * 1 * u, ey + 2 * u, 3.3 * u);
      const half = kind === "glareHalf", inner: P2 = [x - side * 11.5 * u, ey + (half ? 2.5 : -0.5) * u], outer: P2 = [x + side * 11.5 * u, ey - (half ? 1 : 7.5) * u];
      p.poly([inner, outer, [outer[0], ey - 14 * u], [inner[0], ey - 14 * u]], skin, 0);
      p.stroke([inner, outer], 3.6 * u);
      break;
    }
    case "sad":
      p.ell(lx, ey + 0.5 * u, 6.5 * u, 5.5 * u, INK, 0, 0, 180);
      p.poly([[x - 10 * u, ey + 0.5 * u], [x + 10 * u, ey + 0.5 * u], [x + side * 10 * u, ey + 3.2 * u]], skin, 0);
      p.stroke([[x - side * 9 * u, ey - 1.8 * u], [x + side * 9 * u, ey + 2 * u]], lw);
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1, lineCol = INK) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw, lineCol); break;
    case "flat": p.stroke([[mx - 4 * u * k, my], [mx + 4 * u * k, my]], 3.6 * u, lineCol); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw, lineCol); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw, lineCol); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw, lineCol); break;
    case "soft": p.arc(mx, my - 2.5 * u, 6 * u * k, 3 * u, 25, 155, 3.4 * u, lineCol); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw, lineCol); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "roar": dmouth(p, mx, my - u, 14 * u * k, 11 * u, u); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "oc": p.ell(mx, my + 1 * u, 4.2 * u, 5.4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u, lineCol); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "snarl": {
      const rx = 12 * u * k, ry = 5.5 * u, box = rrect(mx - rx, my - ry, mx + rx, my + ry, 4 * u);
      p.poly(box, MOUTH, 0);
      p.clip(box, () => { p.poly([[mx - rx, my - ry], [mx + rx, my - ry], [mx + rx, my - ry + 3.6 * u], [mx - rx, my - ry + 3.6 * u]], WHITE, 0); p.poly([[mx - rx, my + ry - 3 * u], [mx + rx, my + ry - 3 * u], [mx + rx, my + ry], [mx - rx, my + ry]], WHITE, 0); });
      p.poly(box, null, 3 * u);
      break;
    }
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw, lineCol); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};
const LINE_MOUTHS: MouthK[] = ["dash", "flat", "frown", "smirk", "smile", "soft", "smileWide", "wave", "lick"];

type FaceCfg = { o: Outfit; skin: string; stout: boolean; brow: number; bow: number };
/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. Returns the eye-pair centre x. */
const faceFront = (p: Pen, c: HeadCtx, expr: Expr, look: number, lid: number, f: FaceCfg) => {
  const { cx, W } = c, u = W / 100, F = FACE[expr], facing = c.facing, fx = cx + 7 * u * facing, o = f.o;
  const cy = c.hc + f.bow * 9 * u;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex, front = facing ? side === facing : side > 0;
    let kind = eyeKind(F.eye[front ? 1 : 0], lid);
    if (o.squint && front) kind = "squint";
    if (f.bow > 0.5 && kind !== "happy" && kind !== "squeeze") kind = "closed";
    eye(p, kind, x, ey, u, side, look, f.skin);
    const [dI, dO] = front && F.brow2 ? F.brow2 : F.brow, by = ey - f.brow * u;
    const bcol = o.face === "demon" ? INK : INK;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u, bcol);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], (o.face === "demon" ? 7 : 5) * u, 2.5 * u, bcol);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  const beardDark = !!o.beard && luma(o.beard) < 0.6;
  if (o.beard && LINE_MOUTHS.includes(F.mouth)) {
    // on a beard a line mouth reads as a light parting under the moustache
    if (F.mouth !== "dash" && F.mouth !== "flat") mouth(p, F.mouth, mx, my + 1.5 * u, u, 0.9, beardDark ? mix(o.beard, WHITE, 0.55) : mix(o.beard, INK, 0.55));
  } else mouth(p, F.mouth, mx, my, u);
  if (o.fangs) for (const s of [-1, 1]) p.poly([[mx + s * 9 * u, my - 1 * u], [mx + s * 5 * u, my - 1 * u], [mx + s * 7.4 * u, my + 7 * u]], WHITE, 1.4 * u);
  stacheDraw(c, mx, cy, f.stout);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
  return fx;
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, c: HeadCtx, expr: Expr, lid: number, f: FaceCfg) => {
  const hx = c.cx, hy = c.hc + f.bow * 9 * c.u, u = c.W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy, o = f.o;
  let kind = eyeKind(F.eye[1], lid);
  if (f.bow > 0.5 && kind !== "happy") kind = "closed";
  eye(p, kind, ex, ey, u, 1, 0.6, f.skin);
  const by = ey - f.brow * u, [dI, dO] = F.brow2 ?? F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  if (o.face !== "monkey") p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  if (!(o.beard && LINE_MOUTHS.includes(F.mouth))) mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  const col = o.moustache ?? o.beard;
  if (col) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (f.stout ? 11.5 : 16) * u], f.stout ? 6 * u : 4.5 * u, 1.6 * u, col);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- legacy hats (bridge) ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
const hatBehindLegacy = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOnLegacy = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg);
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg);
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") {
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};
const LEGACY_HATS = ["shako", "shako_tall", "cap", "hair", "tophat", "bonnet"];

// ---------------- builds ----------------
export type Arms = [P2[], P2[]];
/** held prop (bridge); for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | ["hammer", number];

export const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
  elder: { a: 116, torso: 1.06, legs: 1.3, tw: 0.82 },
  big: { a: 122, torso: 1.2, legs: 1.26, tw: 1.06 },
  small: { a: 106, torso: 0.78, legs: 0.86, tw: 0.68 },
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};
/** a do-nothing Pen: runs a drawing only to collect its anchor points (handPos) */
const NULLG: CanvasRenderingContext2D = (() => {
  const f: () => unknown = () => proxy;
  const proxy: unknown = new Proxy(f, { get: () => f, set: () => true, apply: () => proxy });
  return proxy as CanvasRenderingContext2D;
})();

// ---------------- front layout ----------------
type ArmL = { pts: [P2, P2, P2]; layer: "back" | "front" | "over"; held?: Held | null; side: number; hand?: "dot" | "join" | "cup" | "none" | "palm" | "face"; hopt?: HeldOpt; heldAt?: P2 };
type FrontLayout = {
  Bd: { a: number; torso: number; legs: number; tw: number }; skin: string; H: Blob; W: number; HH: number; u: number; sole: number;
  torsoBot: number; chin: number; hc: number; crown: number; hipY: number; legs: Leg[]; A: number; Ah: number; bow: number;
  T: Blob; tcx: number; tp: P2[]; arms: ArmL[]; pose: Pose; seated: boolean; kneel: boolean; bell: boolean; dp: P2[] | null; k: number; main: number;
  legMode: "walk" | "sit" | "kneel" | "fall" | "dress" | "stride";
};

const isBell = (o: Outfit) => o.lower === "saree" || o.lower === "robe" || (!!o.dress && !o.lower);

const layoutFront = (o: Outfit, opts: FrontOpts): FrontLayout => {
  const { phase = 0, mode = "march", lift = 60, prop = null, tilt = 0, headTilt = 0, wave, facing = 0, seed = 1 } = opts;
  let pose: Pose = opts.pose ?? (wave !== undefined ? "wave" : mode === "sit" ? "sit" : "stand");
  const k = opts.k ?? wave ?? 0, main = opts.side ?? 1;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2;
  const sc = o.scale ?? 1;
  const H = headBlob(seed, Bd.a * sc, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  const seated = pose === "sit" || pose === "meditate" || mode === "sit";
  const kneel = pose === "kneel_bow";
  const bell = isBell(o) && mode !== "fall";
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  let hipY: number;
  if (seated) hipY = sole - 0.2 * HH;
  else if (kneel) hipY = sole - 0.62 * HH;
  else hipY = sole - Bd.legs * HH + bob - 0.12 * HH;
  const bow = kneel ? 0.35 + 0.65 * clamp(k, 0, 1) : 0;
  const torsoBot = hipY + 0.12 * HH;
  const chin = torsoBot - Bd.torso * HH * (1 - 0.18 * bow) * (seated ? 0.86 : 1), hc = chin - H.b + bow * 0.18 * HH, crown = hc - H.b;
  // ---- legs (design units, not rotated) ----
  const legs: Leg[] = [];
  let legMode: FrontLayout["legMode"] = "walk";
  if (seated) {
    legMode = "sit";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 0.56 * W, sole - 0.09 * HH], foot: [300 - s * 0.12 * W, sole - 0.03 * HH], up: 0 });
  } else if (kneel) {
    legMode = "kneel";
    for (const s of [-1, 1]) legs.push({ hip: [300 + s * 15 * u, hipY], knee: [300 + s * 26 * u, sole - 0.05 * HH], foot: [300 + s * 34 * u, sole - 0.03 * HH], up: 0 });
  } else if (mode === "fall") {
    legMode = "fall";
    legs.push({ hip: [300 - 15 * u, hipY], knee: [300 - 46 * u, hipY + 0.5 * HH], foot: [300 - 70 * u, hipY + 0.72 * HH], up: 0 });
    legs.push({ hip: [300 + 15 * u, hipY], knee: [300 + 50 * u, hipY + 0.45 * HH], foot: [300 + 76 * u, hipY + 0.22 * HH], up: 0 });
  } else if (pose === "stride") {
    // Trivikrama: one leg planted, the other swung up and out toward the sky (nearly straight, 35 deg off vertical)
    legMode = "stride";
    const s = main, hip: P2 = [300 + s * 15 * u, hipY], Lg = 1.36 * HH, ang = rad(47);
    legs.push({ hip: [300 - s * 15 * u, hipY], knee: [300 - s * 22 * u, hipY + 0.6 * HH], foot: [300 - s * 26 * u, sole - 4 * u], up: 0 });
    legs.push({ hip, knee: [hip[0] + s * Math.sin(ang) * Lg * 0.5 + s * 10 * u, hip[1] - Math.cos(ang) * Lg * 0.5 + 4 * u], foot: [hip[0] + s * Math.sin(ang) * Lg, hip[1] - Math.cos(ang) * Lg], up: 1 });
    if (s < 0) legs.reverse();
  } else {
    legMode = bell ? "dress" : "walk";
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * (bell ? 12 : 22) * u, fy = sole - 4 * u - up;
      const knee: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      legs.push({ hip: [hx, hipY], knee, foot: [fx, fy], up });
    }
  }
  // ---- upper body ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway + (pose === "stride" ? -9 * main : 0);
  const fl = o.top === "kurta" || o.top === "kameez";
  const tBot = fl && !seated && !kneel ? Math.min(sole - 0.5 * HH * (Bd.legs / 1.4), torsoBot + 0.5 * HH) : torsoBot;
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06 * (fl ? 1.02 : 1), b: 0.5 * (tBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: fl ? 3.4 : 2.6,
    egg: o.build === "stout" || o.build === "big" ? 0.17 : fl ? 0.08 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tp = blobPts(tcx, tBot - T.b, T);
  // the bell silhouette of a saree / robe / dress
  let dp: P2[] | null = null;
  if (bell) {
    const robe = o.lower === "robe" || (!!o.dress && !o.lower);
    const top = chin - 0.2 * HH, bot = seated ? hipY + 0.02 * HH : kneel ? sole - 0.03 * HH : sole - (robe ? 0.08 : 0.1) * HH;
    const big = o.build === "stout" || o.build === "big";
    const D: Blob = { a: (robe ? 0.42 : 0.385) * W * (big ? 1.12 : 1), b: 0.5 * (bot - top), nTop: 2.0, nBot: 3.2, egg: robe ? 0.25 : 0.22,
      asym: 0.02 * facing, rot: 0, noise: 0.005, seed: seed + 9 };
    dp = blobPts(tcx, bot - D.b, D);
  }
  const shY = chin + 0.12 * HH;
  const shX = bell && dp ? Math.max(0.6 * T.a, halfAt(dp, shY, tcx) * 0.9) : 0.85 * T.a;
  const sh = (side: number): P2 => [tcx + side * shX, shY];
  const outX = (side: number, y: number) => (bell && dp ? Math.max(1.12 * T.a + 4 * u, halfAt(dp, y, tcx) + 9 * u) : 1.12 * T.a + 4 * u);
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ey2 = S[1] + 0.48 * HH, ex = tcx + side * outX(side, ey2);
    const hy = chin + 1.04 * HH - Math.abs(fwd) * 9 * u, hx = tcx + side * outX(side, hy) + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, ey2], [hx, hy]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  const arms: ArmL[] = [];
  const hold = opts.hold ?? null, hold2 = opts.hold2 ?? null;
  const hangArm = (s: number, held: Held | null = null): ArmL => {
    if (held === "umbrella") {
      // the parasol is held up beside the body, its shaft leaning in so the canopy covers the head
      const S = sh(s), Hd: P2 = [tcx + s * (T.a + 10 * u), chin + 0.26 * HH];
      return { pts: [S, [tcx + s * (T.a + 22 * u), chin + 0.52 * HH], Hd], layer: "back", held, side: s, hopt: { side: s, len: Hd[1] - (crown - 0.2 * HH), ang: -s * 13 } };
    }
    if (held === "kandil" || held === "sparkler" || held === "lotus") {
      const S = sh(s), Hd: P2 = [tcx + s * (T.a + 16 * u), chin + 0.5 * HH];
      return { pts: [S, [tcx + s * (T.a + 24 * u), chin + 0.66 * HH], Hd], layer: "back", held, side: s, hopt: { side: s } };
    }
    return { pts: hang(s, s < 0 ? -sw : sw), layer: "back", held, side: s, hopt: { side: s } };
  };
  // four-armed: the raised back pair holds the attributes
  if (o.arms4) for (const s of [-1, 1]) {
    const S: P2 = [tcx + s * 0.7 * T.a, chin + 0.16 * HH];
    const item = o.upper ? o.upper[s < 0 ? 0 : 1] : null;
    arms.push({ pts: [S, [tcx + s * (T.a + 36 * u), chin + 0.12 * HH], [tcx + s * (T.a + 44 * u), chin - 0.3 * HH]], layer: "back", held: item, side: s, hopt: { side: s } });
  }
  const one = (s: number, a: ArmL) => { arms.push(a); void s; };
  const other = -main;
  const godFront = (s: number): ArmL => {
    const item = o.lowerHands ? o.lowerHands[s < 0 ? 0 : 1] : null;
    if (item === "bless") return { pts: [sh(s), [tcx + s * (T.a + 16 * u), chin + 0.6 * HH], [tcx + s * (T.a + 10 * u), chin + 0.3 * HH]], layer: "front", held: "bless", side: s, hand: "palm", hopt: { side: s, ang: -90 } };
    if (item === "coins") return { pts: [sh(s), [tcx + s * (T.a + 14 * u), chin + 0.55 * HH], [tcx + s * (T.a + 26 * u), chin + 0.66 * HH]], layer: "front", held: "coins", side: s, hand: "palm", hopt: { side: s, ang: 60 * s + 90 } };
    if (item) return { pts: [sh(s), [tcx + s * (T.a + 12 * u), chin + 0.55 * HH], [tcx + s * (T.a + 16 * u), chin + 0.8 * HH]], layer: "front", held: item, side: s, hopt: { side: s } };
    return hangArm(s);
  };
  switch (pose) {
    case "wave": {
      const S = sh(main), sway2 = Math.sin(k * two) * 8 * u;
      one(main, { pts: [S, [tcx + main * (T.a + 20 * u), S[1] - 0.06 * HH], [tcx + main * (T.a + 28 * u) + main * sway2, S[1] - 0.62 * HH]], layer: "back", side: main, held: hold });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "namaste": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.56 * HH], [tcx + s * 2.5 * u, chin + 0.36 * HH]], layer: "front", side: s, hand: s < 0 ? "join" : "none" }); break;
    case "point": {
      const S = sh(main);
      one(main, { pts: [S, [tcx + main * (T.a + 30 * u), S[1] + 0.08 * HH], [tcx + main * (T.a + 62 * u), S[1] + 0.0 * HH]], layer: "back", side: main, held: hold });
      arms.push(hangArm(other, hold2));
      break;
    }
    case "shrug": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 12 * u), chin + 0.6 * HH], [tcx + s * (T.a + 40 * u), chin + 0.42 * HH - 2 * u * Math.sin(k * two)]], layer: "back", side: s, hand: "palm", hopt: { side: s, ang: s > 0 ? -18 : 198 } }); break;
    case "cheer": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 24 * u), shY - 0.25 * HH], [tcx + s * (T.a + 32 * u), shY - 0.78 * HH - 6 * u * Math.abs(Math.sin(k * Math.PI))]], layer: "back", side: s, held: s === main ? hold : hold2 }); break;
    case "hold": case "lift": case "offer": {
      const y = pose === "lift" ? chin + 0.1 * HH : pose === "offer" ? chin + 0.78 * HH : chin + 0.47 * HH;
      const ey2 = pose === "lift" ? chin + 0.42 * HH : pose === "offer" ? chin + 0.7 * HH : chin + 0.62 * HH;
      const lay = pose === "lift" ? "over" : "front";
      arms.push({ pts: [sh(-1), [tcx - (T.a + 8 * u), ey2], [tcx - 9 * u, y]], layer: lay, side: -1, held: hold ?? "diya", heldAt: [tcx + 1 * u, y - 1 * u], hopt: { side: main, k } });
      arms.push({ pts: [sh(1), [tcx + (T.a + 8 * u), ey2], [tcx + 9 * u, y]], layer: lay, side: 1, held: null });
      if (o.arms4) { arms.length = arms.length; }
      break;
    }
    case "aarti": {
      const C: P2 = [tcx + main * 0.16 * W, chin + 0.44 * HH], r = 0.11 * HH, a = k * two;
      const Hd: P2 = [C[0] + Math.cos(a) * r * 1.2, C[1] + Math.sin(a) * r * 0.55];
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 18 * u), chin + 0.66 * HH], Hd], layer: "front", side: main, held: hold ?? "thali", hopt: { side: main, k } });
      if (hold2) arms.push({ pts: [sh(other), [tcx + other * (T.a + 16 * u), chin + 0.6 * HH], [tcx + other * (T.a + 18 * u), chin + 0.36 * HH]], layer: "back", side: other, held: hold2, hopt: { side: other } });
      else arms.push(hangArm(other));
      break;
    }
    case "drum": {
      const hit = Math.sin(k * two), y = chin + 0.42 * HH - hit * 0.12 * HH;
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 22 * u), chin + 0.42 * HH], [tcx + main * (T.a + 12 * u), y]], layer: "front", side: main, held: "stick", hopt: { side: -main, ang: 160 + 25 * hit } });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 6 * u), chin + 0.6 * HH], [tcx + other * 0.05 * W, chin + 0.56 * HH + hit * 0.05 * HH]], layer: "front", side: other, held: "stick", hopt: { side: main, ang: -150 - 20 * hit } });
      break;
    }
    case "pour": {
      const C: P2 = [tcx + main * 0.42 * W, chin + 0.5 * HH];
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 14 * u), chin + 0.62 * HH], [C[0] + main * 4 * u, C[1] - 2 * u]], layer: "front", side: main, held: hold ?? "jhari", heldAt: C, hopt: { side: main, k } });
      arms.push({ pts: [sh(other), [tcx + other * 0.4 * T.a, chin + 0.72 * HH], [C[0] - main * 14 * u, C[1] + 4 * u]], layer: "front", side: other, held: null });
      break;
    }
    case "cup": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.62 * HH], [tcx + s * 3 * u, chin + 0.56 * HH]], layer: "front", side: s, hand: s < 0 ? "cup" : "none" }); break;
    case "facepalm": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 22 * u), chin + 0.2 * HH], [300 + main * 4 * u, hc - 2 * u]], layer: "over", side: main, hand: "face" });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 24 * u), chin + 0.45 * HH], [tcx + other * (T.a - 2 * u), torsoBot - 0.3 * HH]], layer: "front", side: other });
      break;
    }
    case "hips": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 26 * u), chin + 0.45 * HH], [tcx + s * (T.a - 2 * u), torsoBot - 0.3 * HH]], layer: "front", side: s }); break;
    case "tassel": {
      const S = sh(main);
      arms.push({ pts: [S, [tcx + main * (T.a + 22 * u), chin + 0.12 * HH], [tcx + main * (T.a + 6 * u), chin - 0.32 * HH]], layer: "back", side: main, held: "tassel", hopt: { side: main, k, cord: opts.cord ?? -90 } });
      arms.push(hangArm(other, hold2));
      break;
    }
    case "raise": {
      const S = sh(main);
      arms.push({ pts: [S, [tcx + main * (T.a + 22 * u), S[1] - 0.36 * HH], [tcx + main * (T.a + 18 * u), crown + 0.02 * HH]], layer: "back", side: main, held: hold ?? "chakra", hopt: { side: main, k } });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "flute": {
      const my = hc + 0.36 * H.b, fx0 = 300 + main * 12 * u;
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 30 * u), chin + 0.28 * HH], [fx0 + main * 40 * u, my + 6 * u]], layer: "over", side: main, held: hold ?? "flute", heldAt: [fx0, my + 4 * u], hopt: { side: main, ang: -6 } });
      arms.push({ pts: [sh(other), [tcx + other * 0.2 * T.a, chin + 0.5 * HH], [fx0 + main * 14 * u, my + 5 * u]], layer: "over", side: other, held: null });
      break;
    }
    case "bless": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 16 * u), chin + 0.6 * HH], [tcx + main * (T.a + 10 * u), chin + 0.3 * HH]], layer: "front", side: main, held: "bless", hand: "palm", hopt: { side: main, ang: -90 } });
      arms.push(o.arms4 && o.lowerHands ? godFront(other) : hangArm(other, hold2));
      break;
    }
    case "kneel_bow": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 6 * u), chin + 0.56 * HH], [tcx + s * 2.5 * u, chin + 0.38 * HH]], layer: "front", side: s, hand: s < 0 ? "join" : "none" }); break;
    case "meditate": for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (T.a + 10 * u), chin + 0.66 * HH], [tcx + s * 4 * u, hipY - 0.03 * HH]], layer: "front", side: s, hand: s < 0 ? "cup" : "none" }); break;
    case "sit": {
      const bookAt: P2 = [tcx, hipY - 0.02 * HH];
      arms.push({ pts: [sh(-main), [tcx - main * (T.a + 8 * u), chin + 0.66 * HH], [tcx - main * 20 * u, bookAt[1] - 6 * u]], layer: "front", side: -main, held: hold === null && opts.hold !== undefined ? null : (hold ?? "bookOpen"), heldAt: bookAt, hopt: { side: main } });
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 10 * u), chin + 0.6 * HH], [tcx + main * 14 * u, bookAt[1] - 12 * u]], layer: "front", side: main, held: hold2 ?? "pen", hopt: { side: main } });
      break;
    }
    case "stride": {
      arms.push({ pts: [sh(main), [tcx + main * (T.a + 26 * u), shY - 0.15 * HH], [tcx + main * (T.a + 40 * u), shY - 0.55 * HH]], layer: "back", side: main, held: o.arms4 ? (o.lowerHands?.[main < 0 ? 0 : 1] ?? null) : hold, hand: o.lowerHands?.[main < 0 ? 0 : 1] === "bless" ? "palm" : "dot", hopt: { side: main, ang: -90 } });
      arms.push({ pts: [sh(other), [tcx + other * (T.a + 28 * u), chin + 0.3 * HH], [tcx + other * (T.a + 50 * u), chin + 0.45 * HH]], layer: "back", side: other, held: o.arms4 ? (o.lowerHands?.[other < 0 ? 0 : 1] ?? null) : hold2, hopt: { side: other } });
      break;
    }
    default: {
      // stand (and the bridge props)
      if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], layer: "back", side });
      else if (o.arms4 && o.lowerHands) for (const s of [-1, 1]) arms.push(godFront(s));
      else if (prop) {
        arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), layer: "back", side: -1 });
        if (o.rifle && (mode === "march" || mode === "stand" || mode === "stroll")) arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], [0, 0]], layer: "back", side: 1 });
        else if (prop === "icecream") { const S = sh(1); arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], layer: "front", side: 1 }); }
        else if (Array.isArray(prop)) {
          const S = sh(1), kk = clamp(prop[1], 0, 1);
          const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], kk);
          const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], kk);
          arms.push({ pts: [S, E, Hd], layer: "front", side: 1 });
        } else arms.push({ pts: hang(1, sw), layer: "back", side: 1 });
      } else if (seated) for (const s of [-1, 1]) arms.push({ pts: [sh(s), [tcx + s * (1.1 * T.a + 6 * u), sh(s)[1] + 0.4 * HH], [tcx + s * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], layer: "back", side: s });
      else {
        arms.push(hangArm(-1, main < 0 ? hold : hold2));
        arms.push(hangArm(1, main > 0 ? hold : hold2));
      }
    }
  }
  // the rifle hand sits on the stock (bridge)
  if (o.rifle && !prop && (mode === "march" || mode === "stand" || mode === "stroll") && pose === "stand") {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    const i = arms.findIndex((a) => a.side === 1);
    if (i >= 0) arms[i] = { pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], lerp2(R0, R1, 0.1)], layer: "back", side: 1 };
  }
  if (o.rifle && prop && (mode === "march" || mode === "stand" || mode === "stroll")) {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    const i = arms.findIndex((a) => a.side === 1);
    if (i >= 0) arms[i].pts[2] = lerp2(R0, R1, 0.1);
  }
  const Ah = A + headTilt + (pose === "flute" ? 6 * main : pose === "facepalm" ? -5 * main : 0);
  return { Bd, skin, H, W, HH, u, sole, torsoBot, chin, hc, crown, hipY, legs, A, Ah, bow, T, tcx, tp, arms, pose, seated, kneel, bell, dp, k, main, legMode };
};

/** where the hands (and a held flame / sparkler tip) are, in final design units of the 600 x 1000 card (unmirrored).
 *  L / R are the screen-left / screen-right hands; flame = wick tip(s) of a held diya, thali, lamp or kandil. */
export const handPos = (o: Outfit, opts: FrontOpts): { L: P2; R: P2; flame?: P2; flames?: P2[]; tip?: P2 } => {
  const Lt = layoutFront(o, opts), toWorld = (q: P2) => rotAbout(q, rad(Lt.A), [300, Lt.hipY]);
  const front = Lt.arms.filter((a) => !o.arms4 || Lt.arms.indexOf(a) >= 2 || true);
  const byX = front.slice(o.arms4 ? 2 : 0).sort((a, b) => a.pts[2][0] - b.pts[2][0]);
  const Lh = byX.length ? byX[0].pts[2] : [300, 600] as P2, Rh = byX.length ? byX[byX.length - 1].pts[2] : [300, 600] as P2;
  const np = new Pen(NULLG);
  const flames: P2[] = [];
  let tip: P2 | undefined;
  const lightK = opts.light ?? DEF_LIGHT;
  for (const a of Lt.arms) {
    if (!a.held) continue;
    const at = a.heldAt ?? a.pts[2];
    const an: Anchors = drawHeld(np, a.held, at[0], at[1], Lt.u, { ...a.hopt, light: lightK });
    if (an.flame) flames.push(...an.flame);
    if (an.tip && !tip) tip = an.tip;
  }
  const F = flames.map(toWorld);
  return { L: toWorld(Lh), R: toWorld(Rh), flame: F[0], flames: F.length ? F : undefined, tip: tip ? toWorld(tip) : undefined };
};

const drawArmStroke = (p: Pen, o: Outfit, a: ArmL, col: string, u: number) => {
  if (a.pts[2][0] === 0 && a.pts[2][1] === 0) return;
  p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, col);
  armJewels(p, o, a.pts, u);
};
const drawHand = (p: Pen, a: ArmL, u: number, light: number, showFx: boolean) => {
  const [hx, hy] = a.pts[2];
  if (a.held && a.held !== "bless" && a.held !== "palm") {
    const at = a.heldAt ?? a.pts[2];
    const behindHand = a.held === "diya" || a.held === "thali" || a.held === "bookOpen" || a.held === "jhari";
    if (!behindHand) { drawHeld(p, a.held, at[0], at[1], u, { ...a.hopt, light, showFx }); }
    if (behindHand) { drawHeld(p, a.held, at[0], at[1], u, { ...a.hopt, light, showFx }); }
  }
  switch (a.hand ?? "dot") {
    case "none": break;
    case "join": p.ell(hx + 2.5 * u, hy - 3 * u, 5.5 * u, 10 * u, INK, 0); break;
    case "cup": p.ell(hx + 3 * u, hy + 1 * u, 9 * u, 5.5 * u, INK, 0, 0, 180); p.ell(hx + 3 * u, hy, 9 * u, 2 * u, INK, 0); break;
    case "palm": drawHeld(p, a.held === "bless" ? "bless" : "palm", hx, hy, u, { ...a.hopt, light }); if (a.held === "coins") drawHeld(p, "coins", hx, hy, u, { ...a.hopt, light }); break;
    case "face": {
      const palm = ellPts(hx, hy, 12 * u, 9.5 * u, 0, 360, -20 * a.side);
      p.poly(palm, INK, 0);
      for (let i = 0; i < 3; i++) p.ell(hx - a.side * (4 - i * 5) * u, hy - 9 * u, 2.4 * u, 5 * u, INK, 0, 0, 360, -12 * a.side);
      break;
    }
    default: p.dot(hx, hy, 5.5 * u);
  }
  if (a.held === "diya" || a.held === "thali") {
    // the other cupping hand under the lamp
  }
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { expr = "neutral", mode = "march", look = 0, blink = false, prop = null, light = DEF_LIGHT, facing = 0, seed = 1, showFx = false } = opts;
  const L = layoutFront(o, opts);
  const { H, W, HH, u, sole, torsoBot, chin, hc, crown, hipY, legs, A, Ah, T, tcx, tp, skin } = L;
  const lid = lidOf(blink), thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), footCol = o.boots;
  const bare = o.top === "bare";
  const sleeve = bare ? skin : o.lower === "saree" || o.lower === "nauvari" ? (o.blouse ?? o.jacket) : o.jacket;
  const armCol = mix(sleeve, INK, bare ? 0.42 : 0.5);
  const legW = 5.8 * u, footW = 7.5 * u;
  const bc: BodyCtx = { p, o, W, HH, u, light, thick, ow, facing, seed, tcx, T, tp, chin, torsoBot, hipY, sole, legs, pose: L.pose, skin, seated: L.seated, kneel: L.kneel };
  // ---- seat / pedestal behind ----
  if (opts.base) baseDraw(p, opts.base, 300, sole, W, HH, u, light, thick, ow, true);
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (L.legMode === "sit") {
    if (!o.lower || o.lower === "pants" || o.lower === "churidar" || o.lower === "shorts") for (const lg of legs) {
      p.stroke(spline([lg.hip, lg.knee, lg.foot], 6), legW, legCol);
      footStroke(p, [lg.foot[0], lg.foot[1]], [lg.foot[0] + Math.sign(lg.knee[0] - 300) * 12 * u, lg.foot[1] - 4 * u], footW, footCol);
    }
  } else if (L.legMode === "kneel") {
    for (const lg of legs) {
      const s = Math.sign(lg.knee[0] - 300);
      p.stroke(curve(lg.hip, lerp2(lg.hip, lg.knee, 0.5), lg.knee), legW, legCol);
      footStroke(p, [lg.knee[0] + s * 2 * u, sole - 6 * u], [lg.knee[0] + s * 16 * u, sole - 4 * u], footW, footCol);
    }
  } else if (L.legMode === "fall") {
    legs.forEach((lg, i) => {
      p.stroke(curve(lg.hip, lg.knee, lg.foot), legW, legCol);
      footStroke(p, lg.foot, [lg.foot[0] + (i ? 14 : -14) * u, lg.foot[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (L.legMode === "dress") {
    for (const lg of legs) {
      const side = Math.sign(lg.foot[0] - 300), fx = lg.foot[0], fy = lg.foot[1];
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    for (const lg of legs) {
      if (L.legMode === "stride" && lg.up) continue; // drawn over the dhoti below
      const side = Math.sign(lg.foot[0] - 300) || 1;
      p.stroke(curve(lg.hip, lg.knee, lg.foot), legW, legCol);
      footStroke(p, [lg.foot[0] - side * 3 * u, lg.foot[1]], [lg.foot[0] + side * 13 * u, lg.foot[1] + 0.5 * u], footW, footCol);
      if (o.anklets) { p.stroke([[lg.foot[0] - 5 * u, lg.foot[1] - 6 * u], [lg.foot[0] + 5 * u, lg.foot[1] - 6 * u]], 3 * u, INK); p.stroke([[lg.foot[0] - 4.5 * u, lg.foot[1] - 6 * u], [lg.foot[0] + 4.5 * u, lg.foot[1] - 6 * u]], 1.8 * u, GOLD); }
    }
  }
  /** the raised Trivikrama leg: the dhoti wraps the thigh, then the shin and the foot pointing up */
  const strideLeg = () => {
    const lg = legs.find((l) => l.up);
    if (!lg) return;
    const side = Math.sign(lg.foot[0] - 300) || 1, col = o.lowerCol ?? o.pants;
    p.stroke(curve(lg.knee, lerp2(lg.knee, lg.foot, 0.5), lg.foot), legW, legCol);
    footStroke(p, [lg.foot[0] - side * 2 * u, lg.foot[1] + 3 * u], [lg.foot[0] + side * 7 * u, lg.foot[1] - 12 * u], footW, footCol);
    if (o.anklets) p.band([[lg.foot[0] - 6 * u, lg.foot[1] + 9 * u], [lg.foot[0] + 6 * u, lg.foot[1] + 6 * u]], GOLD, 2.4 * u, 0.7 * u);
    const thigh = [lg.hip, lerp2(lg.hip, lg.knee, 0.3), lerp2(lg.hip, lg.knee, 0.62)] as P2[];
    p.band(thigh, col, 0.2 * W, 1.1 * u, "round");
    if (o.border) p.band([lerp2(lg.hip, lg.knee, 0.56), lerp2(lg.hip, lg.knee, 0.66)], o.border, 0.21 * W, 0.9 * u);
  };
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const bodyRot: number[] | null = A ? [rad(A), 300, hipY] : null;
  const [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  const headRot: number[] | null = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  const hp = blobPts(300, hc, H);
  const hctx: HeadCtx = { p, o, H, hp, cx: 300, hc, W, HH, u, crown, chin, light, thick, ow, facing, profile: false, seed, skin };
  // long hair hangs behind everything
  p.rot = headRot; hairBack(hctx);
  p.rot = bodyRot;
  // things on the back: monkey tail, bow + quiver, mace on the shoulder, the pallu end
  if (o.tail) {
    // a thick tail curling up beside the body, ending in a little spiral
    const s = -(facing || L.main), b0: P2 = [tcx + s * 0.3 * T.a, torsoBot - 0.1 * HH], X = (k: number) => tcx + s * (T.a + k * u);
    const pts = spline([b0, [X(34), torsoBot + 0.06 * HH], [X(60), chin + 0.42 * HH], [X(56), chin + 0.02 * HH], [X(40), chin - 0.2 * HH], [X(24), chin - 0.12 * HH], [X(30), chin - 0.02 * HH], [X(40), chin - 0.08 * HH]], 6);
    p.stroke(pts, 13 * u, INK); p.stroke(pts, 9.5 * u, o.tail);
    p.stroke(pts.slice(0, Math.round(pts.length * 0.55)).map(([x, y]) => [x - s * 1.5 * u, y] as P2), 2.2 * u, mix(o.tail, WHITE, 0.25));
  }
  if (o.back === "bow") {
    // quiver behind the left shoulder (screen left), feathers above it
    const qx = tcx - 0.55 * T.a, qy = chin + 0.1 * HH;
    const quiver = [[qx - 9 * u, qy - 0.32 * HH], [qx + 9 * u, qy - 0.36 * HH], [qx + 13 * u, qy + 0.3 * HH], [qx - 5 * u, qy + 0.32 * HH]] as P2[];
    for (let i = 0; i < 3; i++) { const x0 = qx - 4 * u + i * 5 * u, y0 = qy - 0.34 * HH; p.stroke([[x0, y0], [x0 - 2 * u, y0 - 18 * u]], 1.6 * u, "#7a5230"); p.poly([[x0 - 2 * u, y0 - 18 * u], [x0 - 7 * u, y0 - 28 * u], [x0 + 1 * u, y0 - 24 * u]], "#f6f1e6", 1.1 * u); }
    p.gradFill(quiver, "#9a5a2c", mul("#9a5a2c", SH_CLOTH), light); p.poly(quiver, null, 2 * u);
    p.stroke([[qx - 9 * u, qy - 0.25 * HH], [qx + 10 * u, qy - 0.28 * HH]], 2.6 * u, GOLD);
    // the bow slung across the back: upper tip beside the head on the screen right, lower tip by the left hip
    const b1: P2 = [tcx + T.a + 40 * u, crown + 0.1 * HH], b0: P2 = [tcx - T.a - 34 * u, torsoBot + 0.2 * HH];
    const mid = lerp2(b0, b1, 0.5), dx = b1[0] - b0[0], dy = b1[1] - b0[1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l;
    const limb = spline([b0, [mid[0] + nx * 20 * u - dx * 0.3, mid[1] + ny * 20 * u - dy * 0.3], [mid[0] + nx * 26 * u, mid[1] + ny * 26 * u], [mid[0] + nx * 20 * u + dx * 0.3, mid[1] + ny * 20 * u + dy * 0.3], b1], 6);
    p.band(limb, "#c07a34", 6 * u, 1.1 * u, "round");
    p.stroke(limb, 1.4 * u, "#e8b46a");
    for (const q of [b0, b1]) { p.dot(q[0], q[1], 4.6 * u, INK); p.dot(q[0], q[1], 3.6 * u, GOLD); }
  }
  if (o.back === "gada") {
    const s = -(facing || L.main);
    drawHeld(p, "mace", tcx + s * (T.a + 4 * u), chin + 0.3 * HH, u, { ang: -100 + 18 * s, light });
  }
  if (o.lower === "saree" || o.lower === "nauvari") palluTail(bc);
  // rifle / sword behind (bridge)
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll") && L.pose === "stand";
  if (rifle) {
    const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  // back arms (and the raised back pair of a four-armed god)
  for (const a of L.arms) if (a.layer === "back") { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx); }
  // ---- lower garment / skirt, then the torso (or the full bell of a saree / robe / dress) ----
  if (L.bell) {
    if (o.lower === "saree" || o.lower === "robe") sareeFront(bc, L.dp!);
    else {
      // legacy dress (bridge bonnet women)
      const dp = L.dp!;
      p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
      p.inkRing(dp, ow, thick);
      const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
      const sp = blobPts(300, chin + 0.12 * HH, Sw);
      p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
      p.inkRing(sp, ow * 0.9, thick);
    }
  } else {
    if (!L.seated) {
      // the stride hangs the dhoti on the planted leg only (the raised thigh gets its own wrap)
      lowerFront(L.legMode === "stride" ? { ...bc, legs: legs.map((lg) => (lg.up ? { ...lg, knee: [lg.hip[0] + 6 * u, (lg.hip[1] + sole) / 2] as P2, foot: [lg.hip[0] + 10 * u, sole - 4 * u] as P2, up: 0 } : lg)) } : bc);
      if (L.legMode === "stride") strideLeg();
    }
    const tfill = bare ? skin : o.lower === "nauvari" ? (o.lowerCol ?? o.pants) : o.jacket;
    p.gradFill(tp, tfill, bare ? mul(skin, luma(skin) > 0.8 ? [0.9, 0.8, 0.78] : SH_BLUE) : mul(tfill, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash && !o.top) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.rifle || o.belt || (o.sash && !o.top)) for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
      else torsoDetails(bc);
      if (o.lower === "nauvari") {
        // nauvari pallu over the left shoulder, blouse above
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, chin - 0.3 * HH], [tcx + W, chin - 0.3 * HH], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, mul(bl, SH_CLOTH), light);
        p.stroke([[tcx - W, chin + 0.45 * HH], [tcx + W, chin + 0.45 * HH]], 1.3 * u, mul(bl, [0.6, 0.6, 0.66]));
        const pc = o.palluCol ?? o.lowerCol ?? o.jacket, bd = o.border ?? GOLD;
        const a0: P2 = [tcx - 0.62 * T.a, torsoBot - 0.05 * HH], b0: P2 = [tcx + 0.62 * T.a, chin - 0.06 * HH];
        p.band([a0, b0], pc, 0.3 * W, 0.9 * u, "butt");
        const dx = b0[0] - a0[0], dy = b0[1] - a0[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
        for (const sg of [-1, 1]) p.stroke([[a0[0] + nx * sg * 0.12 * W, a0[1] + ny * sg * 0.12 * W], [b0[0] + nx * sg * 0.12 * W, b0[1] + ny * sg * 0.12 * W]], 0.05 * W, bd);
      }
    });
    if (o.sash && !o.top) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
    // angarkha / kediyu / frock skirts hang over the bottom of the bean, the waist band hides the seam
    const seam = skirtFront(bc);
    if (o.patka) {
      const s = -(facing || 1), y = seam ?? torsoBot - 0.14 * HH;
      p.poly(spline([[tcx + s * 0.22 * T.a, y], [tcx + s * 0.42 * T.a, y + 0.4 * HH], [tcx + s * 0.26 * T.a, y + 0.72 * HH], [tcx + s * 0.06 * T.a, y + 0.7 * HH], [tcx + s * 0.06 * T.a, y]], 4, true), o.patka, 1.6 * u);
      p.stroke([[tcx + s * 0.27 * T.a, y + 0.66 * HH], [tcx + s * 0.1 * T.a, y + 0.66 * HH]], 2.6 * u, GOLD);
      if (seam !== undefined) { p.band(curve([tcx - 1.12 * T.a, y], [tcx, y + 0.035 * HH], [tcx + 1.12 * T.a, y], 10), o.patka, 0.09 * HH, 0.9 * u); p.stroke(curve([tcx - 1.1 * T.a, y - 0.025 * HH], [tcx, y + 0.01 * HH], [tcx + 1.1 * T.a, y - 0.025 * HH], 10), 1.1 * u, GOLD); }
    }
    if (L.seated) lowerFront(bc);
  }
  if (L.bell && (o.lower === "saree" || o.lower === "robe")) {
    // jewellery and threads still sit on the chest of a saree / robe
    p.clip(L.dp!, () => { const save = o.top; torsoDetailsMin(bc); void save; });
  }
  garlandFront(bc);
  if (o.dhak) dhakDrum(p, tcx - L.main * 0.38 * W, chin + 0.72 * HH, u, light, L.main);
  if (o.back === "bow") {
    const b0: P2 = [tcx + 0.95 * T.a + 18 * u, torsoBot + 0.25 * HH], b1: P2 = [tcx - 0.7 * T.a - 10 * u, crown - 0.15 * HH];
    p.stroke([b0, b1], 1.3 * u, "#efe6d0");
  }
  // ---- front arms + held props ----
  for (const a of L.arms) if (a.layer === "front") { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx); }
  // bridge props (icecream, hammer, shako)
  if (prop === "icecream") { const a = L.arms.find((x) => x.side === 1)!; const [hx, hy] = a.pts[2]; p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u); p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u); p.dot(hx, hy, 5.5 * u); }
  else if (Array.isArray(prop)) {
    const a = L.arms.find((x) => x.side === 1)!; const [hx, hy] = a.pts[2];
    const ang = rad(-70 + 105 * clamp(prop[1], 0, 1)), Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
    p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
    p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
    p.dot(hx, hy, 5.5 * u);
  } else if (prop === "shako") {
    const [hx, hy] = L.arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  p.rot = headRot;
  hatBehindLegacy(p, o, H, 300, hc, light, thick, ow, false);
  headBehind(hctx);
  const headFill = skin;
  p.shadedFill(hp, headFill, mul(headFill, luma(headFill) > 0.8 ? SH_SKIN : SH_BLUE), light, H.a);
  p.inkRing(hp, ow, thick);
  const fxs = 300 + 7 * u * facing;
  if (o.face === "monkey") muzzleDraw(hctx, fxs);
  beardDraw(hctx, fxs);
  let browY = 20;
  if (o.hat && LEGACY_HATS.includes(o.hat)) {
    hatOnLegacy(p, o, hp, H, 300, hc, light, seed, facing, false);
    if (o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap") browY = 17;
  }
  const hf = headFront(hctx);
  if (hf.brim) browY = hf.brow;
  const ex = faceFront(p, hctx, expr, look, lid, { o, skin, stout: o.build === "stout" || o.build === "big", brow: browY, bow: L.bow });
  faceMarks(hctx, ex, ex);
  // ---- arms over the head (facepalm, flute, lifted lamp) ----
  p.rot = bodyRot;
  for (const a of L.arms) if (a.layer === "over") { drawArmStroke(p, o, a, armCol, u); drawHand(p, a, u, light, showFx); }
  p.rot = null;
  if (opts.base === "lotus") baseDraw(p, "lotus", 300, sole, W, HH, u, light, thick, ow, false);
  if (opts.base === "gaddi") baseDraw(p, "gaddi", 300, sole, W, HH, u, light, thick, ow, false);
};

/** chest jewellery / thread on a saree or robe (the bell has no torso bean) */
const torsoDetailsMin = (c: BodyCtx) => {
  const o = c.o, keep = { top: o.top };
  const tmp: Outfit = { ...o, top: "bare", jacket: o.jacket };
  torsoDetails({ ...c, o: tmp });
  void keep;
};

// =====================================================================================================================
// SIDE VIEW
// =====================================================================================================================
/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;
/** the side-view kneeling bow is drawn shifted back by this many head widths so the bowed head stays on the card */
const KNEEL_SHIFT = 0.32;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export type SideHands = { near: P2; far?: P2; flame?: P2; tip?: P2 };
/** side view facing screen-right (see below); returns where the near / far hands and a held flame end up (design units) */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts): SideHands => {
  const { phase = 0, expr = "neutral", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1, showFx = false } = opts;
  const walk = opts.mode === "walk", mode = walk ? "march" : opts.mode ?? "march";
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a * (o.scale ?? 1), 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  const kneel = mode === "kneel", bell = isBell(o) && !kneel;
  // the kneeling bow reaches forward: draw it shifted back so it stays inside the card
  if (kneel) { p.g.save(); p.g.translate(-KNEEL_SHIFT * W, 0); }
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0, bow = 0;
  let kneeK: P2 = [0, 0];
  if (mode === "march") {
    // long garments take short steps (the feet stay under the hem)
    const S = 370 * stride * (bell ? 0.4 : 1), liftH = Math.max(bell ? 12 : 22, (40 + 70 * ((walk ? 0.55 : stomp) - 1)) * (bell ? 0.45 : 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5;
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = walk ? 2 + 1.5 * Math.cos(2 * two * phase) : 4 + 3 * Math.cos(2 * two * phase);
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else if (kneel) {
    // kneeling, sitting back toward the heels, bowing forward (Bali offering his head): knees down in front, shins back
    bow = clamp(opts.k ?? 1, 0, 1);
    hipY = sole - 0.5 * HH;
    const dy = sole - 6 * u - hipY, kx = Math.sqrt(Math.max(1, l1 * l1 - dy * dy));
    kneeK = [300 + kx, sole - 6 * u];
    legs.push({ ank: [kneeK[0] - l2 * 0.97 - 8 * u, ankY], pitch: 0, near: false }, { ank: [kneeK[0] - l2 * 0.97, ankY], pitch: 0, near: true });
    lean = 8 + 20 * bow;
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  const knees: P2[] = [];
  for (const L of legs) {
    let knee: P2;
    if (mode === "swing") knee = [300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u];
    else if (kneel) knee = [kneeK[0] + (L.near ? 0 : -8 * u), kneeK[1]];
    else knee = ik(hip, L.ank, l1, l2);
    knees.push(knee);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY], col = L.near ? nearCol : farCol;
    if (!bell) p.stroke([hp0, knee, L.ank], 5.8 * u, col);
    else p.stroke([[L.ank[0], Math.min(L.ank[1], sole - 0.3 * HH)], L.ank], 5.8 * u, col);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch), fc = L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82);
    if (kneel) footStroke(p, [L.ank[0] + 2 * u, L.ank[1]], [L.ank[0] - 14 * u, L.ank[1] + 0.5 * u], 7.5 * u, fc);
    else footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u], 7.5 * u, fc);
  }
  const garment = o.lowerCol ?? (o.top === "angarkha" || o.top === "kediyu" ? o.jacket : o.pants);
  if (kneel) {
    // the robe / dhoti over the folded legs: a lap from the waist along the thighs to the knee
    const col = o.lower === "robe" ? (o.lowerCol ?? o.jacket) : o.top === "angarkha" || o.dress ? o.jacket : garment;
    const lap = spline([[300 - 0.32 * W, hipY - 0.2 * HH], [300 + 0.22 * W, hipY - 0.22 * HH], [kneeK[0] + 0.1 * W, kneeK[1] - 0.16 * HH], [kneeK[0] + 0.08 * W, sole], [300 - 0.4 * W, sole], [300 - 0.42 * W, hipY + 0.12 * HH]], 5, true);
    p.gradFill(lap, col, shadowOf(col), light, 0.2);
    const edge = o.trim ?? o.border;
    p.clip(lap, () => { if (edge) p.stroke([[300 - 0.5 * W, sole - 0.03 * HH], [kneeK[0] + 0.2 * W, sole - 0.03 * HH]], 0.06 * HH, edge); p.stroke(curve([300 - 0.1 * W, hipY], [300 + 0.3 * W, hipY + 0.2 * HH], [kneeK[0], sole - 0.05 * HH], 8), 1.3 * u, mul(col, [0.72, 0.72, 0.8])); });
    p.inkRing(lap, ow * 0.9, thick, 0.4);
  } else if (!bell && o.lower && o.lower !== "pants" && o.lower !== "churidar") {
    // lower garment around the legs (dhoti / long dhoti / shorts / nauvari / salwar): a skirt that follows both knees
    const col = o.lowerCol ?? o.pants;
    const hemK = o.lower === "shorts" ? 0.55 : o.lower === "langot" ? 0.25 : o.lower === "longdhoti" || o.lower === "salwar" ? 0.97 : o.lower === "nauvari" ? 0.85 : 0.78;
    const pts: P2[] = [[300 - 0.3 * W, torsoBot - 0.25 * HH], [300 + 0.34 * W, torsoBot - 0.25 * HH]];
    const fr = legs.map((L, i) => { const kn = knees[i]; return hemK <= 0.5 ? lerp2(hip, kn, hemK * 2) : lerp2(kn, L.ank, (hemK - 0.5) * 2); });
    const xs = fr.map((q) => q[0]), maxX = Math.max(...xs), minX = Math.min(...xs), hy = Math.max(...fr.map((q) => q[1]));
    pts.push([maxX + 0.13 * W, hy - 0.2 * HH], [maxX + 0.1 * W, hy], [minX - 0.1 * W, hy + 0.01 * HH], [minX - 0.14 * W, hy - 0.2 * HH]);
    const sp = spline(pts, 5, true);
    p.gradFill(sp, col, shadowOf(col), light, 0.2);
    p.clip(sp, () => { if (o.border) p.stroke([[minX - 0.2 * W, hy - 0.01 * HH], [maxX + 0.2 * W, hy - 0.01 * HH]], 0.06 * HH, o.border); p.stroke(curve([300, torsoBot - 0.1 * HH], [300 + 0.05 * W, (torsoBot + hy) / 2], [300 - 0.02 * W, hy], 8), 1.3 * u, mul(col, [0.72, 0.72, 0.8])); });
    p.inkRing(sp, ow * 0.9, thick, 0.4);
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const fl = (o.top === "kurta" || o.top === "kameez") && !kneel;
  const tBot = fl ? torsoBot + 0.42 * HH : torsoBot;
  const T: Blob = { a: (o.build === "stout" || o.build === "big" ? 0.36 : 0.31) * W, b: 0.5 * (tBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: fl ? 3.2 : 2.5, egg: fl ? 0.22 : 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = tBot - T.b, tp = blobPts(tcx, tcy, T);
  const bare = o.top === "bare";
  const sleeve = bare ? skin : o.lower === "saree" || o.lower === "nauvari" ? (o.blouse ?? o.jacket) : o.jacket;
  const armCol = mix(sleeve, INK, 0.5), farArm = mix(sleeve, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  let nearHeld: Held | null = null, nearHand: "dot" | "join" = "dot";
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (kneel) {
    // hands folded in front of the chest, offering
    near = [S, [S[0] + 0.06 * HH, S[1] + 0.36 * HH], [S[0] + 0.3 * HH, S[1] + 0.18 * HH]];
    far = [S, [S[0] + 0.04 * HH, S[1] + 0.34 * HH], [S[0] + 0.28 * HH, S[1] + 0.17 * HH]];
    nearHand = "join";
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else if (opts.arm === "tassel") {
    near = [S, [S[0] + 0.26 * HH, S[1] + 0.02 * HH], [S[0] + 0.5 * HH, S[1] - 0.24 * HH]];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
    nearHeld = opts.hold === null ? null : "tassel";
  } else if (opts.arm === "hold") {
    near = [S, [S[0] + 0.05 * HH, S[1] + 0.42 * HH], [S[0] + 0.3 * HH, S[1] + 0.3 * HH]];
    far = [S, [S[0] + 0.02 * HH, S[1] + 0.4 * HH], [S[0] + 0.26 * HH, S[1] + 0.32 * HH]];
    nearHeld = opts.hold ?? "diya";
  } else if (opts.arm === "namaste") {
    near = [S, [S[0] + 0.06 * HH, S[1] + 0.38 * HH], [S[0] + 0.3 * HH, S[1] + 0.2 * HH]];
    far = [S, [S[0] + 0.04 * HH, S[1] + 0.36 * HH], [S[0] + 0.28 * HH, S[1] + 0.19 * HH]];
    nearHand = "join";
  } else if (opts.arm === "wave") {
    near = [S, [S[0] + 0.44 * HH, S[1] - 0.06 * HH], [S[0] + 0.8 * HH + Math.sin((opts.k ?? 0) * two) * 6 * u, S[1] - 0.58 * HH]];
    far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0);
  } else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  // things on the back: tail, bow
  if (o.tail) {
    const X = (k: number) => tcx - T.a - k * u;
    const pts = spline([[tcx - 0.7 * T.a, torsoBot - 0.12 * HH], [X(30), torsoBot + 0.02 * HH], [X(60), chin + 0.4 * HH], [X(58), chin], [X(40), chin - 0.2 * HH], [X(24), chin - 0.1 * HH], [X(32), chin - 0.01 * HH], [X(42), chin - 0.07 * HH]], 6);
    p.stroke(pts, 13 * u, INK); p.stroke(pts, 9.5 * u, o.tail);
  }
  if (o.back === "bow") {
    const b0: P2 = [tcx - 0.9 * T.a, torsoBot + 0.25 * HH], b1: P2 = [tcx - 0.5 * T.a, crown + 0.05 * HH];
    p.band(spline([b0, [tcx - T.a - 26 * u, (b0[1] + b1[1]) / 2], b1], 8), "#c07a34", 5.5 * u, 1 * u, "round");
    p.stroke([b0, b1], 1.2 * u, "#efe6d0");
  }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  // body: bell (saree / robe) or bean + clothing
  if (bell) {
    const col = o.lowerCol ?? o.dress ?? o.jacket, top = chin - 0.2 * HH, bot = sole - 0.1 * HH;
    const D: Blob = { a: (o.build === "stout" || o.build === "big" ? 0.4 : 0.35) * W, b: 0.5 * (bot - top), nTop: 2.0, nBot: 3.0, egg: 0.25, asym: 0.08, rot: 0, noise: 0.005, seed: seed + 9 };
    const dp = blobPts(tcx - 2 * u, bot - D.b, D);
    p.gradFill(dp, col, shadowOf(col), light, 0.2);
    p.clip(dp, () => {
      if (o.lower === "saree") {
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, top], [tcx + W, top], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, shadowOf(bl), light);
        if (o.pallu !== "none") {
          const pc = o.palluCol ?? col;
          p.band([[tcx + 0.55 * T.a, chin - 0.12 * HH], [tcx - 0.2 * T.a, chin + 0.6 * HH], [tcx - 0.6 * T.a, chin + 1.2 * HH]], pc, 0.26 * W, 0.8 * u);
          if (o.border) p.stroke([[tcx + 0.55 * T.a + 0.1 * W, chin - 0.1 * HH], [tcx - 0.2 * T.a + 0.1 * W, chin + 0.62 * HH], [tcx - 0.6 * T.a + 0.1 * W, chin + 1.22 * HH]], 0.04 * W, o.border);
        }
      }
      const bc = o.border ?? (o.lower === "saree" ? GOLD : undefined);
      if (bc) { const hem = dp.filter(([, y]) => y > bot - 0.3 * D.b); p.stroke(hem, 0.14 * HH, bc); }
      if (o.pattern === "check") for (let x = tcx - W; x < tcx + W; x += 9 * u) p.stroke([[x, chin + 0.45 * HH], [x, sole]], 1 * u, "#f6efe0");
    });
    p.inkRing(dp, ow, thick);
  } else {
    const tfill = bare ? skin : o.lower === "nauvari" ? (o.lowerCol ?? o.pants) : o.jacket;
    p.gradFill(tp, tfill, bare ? mul(skin, luma(skin) > 0.8 ? [0.9, 0.8, 0.78] : SH_BLUE) : mul(tfill, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
      if (o.sash && !o.top) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      if (o.waist) p.band([[tcx - 1.3 * T.a, torsoBot - 0.1 * HH], [tcx + 1.3 * T.a, torsoBot - 0.1 * HH]], o.waist, 0.07 * HH, 0.9 * u);
      if (o.lower === "nauvari") {
        const bl = o.blouse ?? o.jacket;
        p.gradFill([[tcx - W, chin - 0.3 * HH], [tcx + W, chin - 0.3 * HH], [tcx + W, chin + 0.45 * HH], [tcx - W, chin + 0.45 * HH]], bl, shadowOf(bl), light);
        p.band([[tcx + 0.6 * T.a, chin - 0.1 * HH], [tcx - 0.5 * T.a, torsoBot]], o.palluCol ?? o.lowerCol ?? o.pants, 0.24 * W, 0.8 * u);
      }
      if (o.thread) p.stroke([[tcx - 0.2 * T.a, chin - 0.05 * HH], [tcx + 0.5 * T.a, torsoBot - 0.1 * HH]], 1.5 * u, "#fff7e2");
      if (o.stole && o.stoleK === "cross") p.band([[tcx + 0.4 * T.a, chin - 0.08 * HH], [tcx - 0.2 * T.a, torsoBot - 0.15 * HH]], o.stole, 0.13 * W, 0.8 * u);
      if (o.necklace === "pearl" || o.necklace === "haar" || o.necklace === "gold3") p.stroke(curve([tcx - 0.3 * T.a, chin], [tcx + 0.55 * T.a, chin + 0.2 * HH], [tcx + 0.8 * T.a, chin + 0.02 * HH], 8), 2.4 * u, o.necklace === "pearl" ? "#fbf6ec" : GOLD);
      if (o.top === "kurta" || o.top === "shirt" || (!o.top && !o.lower && !o.dress)) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
    });
    p.inkRing(tp, ow, thick);
    if ((o.top === "angarkha" || o.top === "kediyu" || o.top === "frock") && !kneel) {
      // the skirt of the robe hangs over the bottom of the bean, swinging with the legs
      const col = o.jacket, top = torsoBot - (o.top === "kediyu" ? 0.36 : 0.3) * HH;
      const hem = o.top === "angarkha" ? sole - 0.32 * HH : o.top === "kediyu" ? torsoBot + 0.16 * HH : torsoBot + 0.42 * HH;
      const kx = knees.map((k) => k[0]), fwd = Math.max(...kx, 300 + 0.25 * W), back = Math.min(...kx, 300 - 0.2 * W);
      const sk = spline([[tcx - 0.32 * W, top], [tcx + 0.34 * W, top], [fwd + 0.16 * W, hem - 0.05 * HH], [fwd + 0.12 * W, hem], [back - 0.18 * W, hem + 0.01 * HH], [back - 0.2 * W, hem - 0.06 * HH]], 4, true);
      p.gradFill(sk, col, shadowOf(col), light);
      p.clip(sk, () => { for (let i = -2; i <= 3; i++) p.stroke([[tcx + i * 0.06 * W, top + 0.05 * HH], [tcx + i * 0.12 * W, hem]], 1.2 * u, mul(col, [0.74, 0.72, 0.8])); if (o.trim) p.stroke([[back - 0.3 * W, hem - 0.035 * HH], [fwd + 0.3 * W, hem - 0.035 * HH]], 0.06 * HH, o.trim); });
      p.inkRing(sk, ow * 0.9, thick, 0.4);
      if (o.patka) { p.band([[tcx - 0.34 * W, top + 0.02 * HH], [tcx + 0.36 * W, top + 0.02 * HH]], o.patka, 0.09 * HH, 0.9 * u); p.poly([[tcx + 0.22 * W, top], [tcx + 0.3 * W, top + 0.55 * HH], [tcx + 0.18 * W, top + 0.55 * HH], [tcx + 0.12 * W, top]], o.patka, 1.4 * u); }
    } else if (o.patka) p.clip(tp, () => p.band([[tcx - 1.3 * T.a, torsoBot - 0.14 * HH], [tcx + 1.3 * T.a, torsoBot - 0.14 * HH]], o.patka!, 0.1 * HH, 0.9 * u));
  }
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.dhak) dhakDrum(p, tcx + 0.25 * W, chin + 0.7 * HH, u * 0.9, light, 1);
  if (o.back === "gada") drawHeld(p, "mace", S[0] - 0.05 * HH, S[1] + 0.25 * HH, u, { ang: -112, light });
  let anchors: Anchors = {};
  const drawNear = () => {
    p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
    armJewels(p, o, near, u);
    if (nearHeld) { const an = drawHeld(p, nearHeld, near[2][0], near[2][1], u, { side: 1, k: opts.k ?? 0, cord: opts.cord ?? -60, light, showFx }); anchors = an; }
    if (nearHand === "join") p.ell(near[2][0] + 1 * u, near[2][1] - 3 * u, 5 * u, 9 * u, INK, 0, 0, 360, 20);
    else p.dot(near[2][0], near[2][1], 5.5 * u);
  };
  // a waving hand goes up in front of the face, so that arm is drawn after the head
  const lateArm = opts.arm === "wave" && mode !== "kneel";
  if (!lateArm) drawNear();
  // ---- head (bows forward in the kneel) ----
  const hx = 300 + 4 * u;
  if (kneel) p.rot = [rad(lean + 16 * bow), 300, hipY];
  const hp = blobPts(hx, hc, H);
  const hctx: HeadCtx = { p, o, H, hp, cx: hx, hc, W, HH, u, crown, chin, light, thick, ow, facing: 1, profile: true, seed, skin };
  hatBehindLegacy(p, o, H, hx, hc, light, thick, ow, true);
  if (o.hairK === "long" || (o.lower === "saree" && o.pallu === "head")) {
    // long hair (or the pallu over the head) falls down the back
    const hood = o.pallu === "head";
    const col = hood ? (o.palluCol ?? o.lowerCol ?? CREAM_C) : (o.hair ?? "#2a1d2e");
    const mass = spline([[hx - 0.2 * H.a, crown + (hood ? -0.02 : 0.1) * HH], [hx - 1.12 * H.a, hc], [hx - 0.95 * H.a, chin + 0.55 * HH], [hx - 0.4 * H.a, chin + 0.6 * HH], [hx - 0.3 * H.a, hc + 0.5 * H.b]], 5, true);
    p.gradFill(mass, col, mul(col, SH_CLOTH), light); p.inkLine(mass, ow * 0.85, thick);
  }
  headBehind(hctx);
  p.shadedFill(hp, skin, mul(skin, luma(skin) > 0.8 ? SH_SKIN : SH_BLUE), light, H.a);
  p.inkRing(hp, ow, thick);
  if (o.face === "monkey") {
    const m = spline([[hx + 0.05 * H.a, hc - 0.35 * H.b], [hx + 0.75 * H.a, hc - 0.4 * H.b], [hx + 1.02 * H.a, hc + 0.2 * H.b], [hx + 0.75 * H.a, hc + 0.8 * H.b], [hx + 0.2 * H.a, hc + 0.75 * H.b], [hx - 0.05 * H.a, hc + 0.2 * H.b]], 5, true);
    p.clip(hp, () => { p.gradFill(m, o.muzzle ?? "#fde3c0", mul(o.muzzle ?? "#fde3c0", SH_SKIN), light); p.inkLine(m, 1.6 * u, thick, mix(skin, INK, 0.55)); });
  }
  if (o.beard) {
    const k = o.beardK ?? "full", col = o.beard;
    const bd = spline([[hx + 0.1 * H.a, hc + 0.1 * H.b], [hx + 0.6 * H.a, hc + 0.42 * H.b], [hx + 0.86 * H.a, hc + 0.6 * H.b], [hx + 0.6 * H.a, hc + (k === "long" ? 2.1 : 1.12) * H.b], [hx + 0.05 * H.a, hc + 0.95 * H.b], [hx - 0.3 * H.a, hc + 0.55 * H.b]], 5, true);
    p.gradFill(bd, col, luma(col) > 0.7 ? mul(col, [0.86, 0.84, 0.92]) : mul(col, SH_CLOTH), light); p.inkRing(bd, ow * 0.8, thick, 0.4);
  }
  let browY = 20;
  if (o.hat && LEGACY_HATS.includes(o.hat)) { hatOnLegacy(p, o, hp, H, hx, hc, light, seed, 1, true); if (o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap") browY = 17; }
  const hf = headFront(hctx);
  if (hf.brim) browY = hf.brow;
  faceSide(p, hctx, expr, lid, { o, skin, stout: o.build === "stout" || o.build === "big", brow: browY, bow: kneel ? bow * 0.6 : 0 });
  faceMarks(hctx, hx + 27 * u, hx + 27 * u);
  if (lateArm) drawNear();
  if (kneel) p.g.restore();
  p.rot = null;
  // hands / flame in final card units: undo the lean rotation (and the kneel shift)
  const toCard = (q: P2): P2 => { const r = rotAbout(q, rad(lean), [300, hipY]); return [r[0] - (kneel ? KNEEL_SHIFT * W : 0), r[1]]; };
  return { near: toCard(near[2]), far: far ? toCard(far[2]) : undefined, flame: anchors.flame?.[0] ? toCard(anchors.flame[0]) : undefined, tip: anchors.tip ? toCard(anchors.tip) : undefined };
};
const CREAM_C = "#f6ecd6";
/** side-view hand positions without drawing (same numbers as bodySide): near / far hand, held flame, tassel cord end */
export const handPosSide = (o: Outfit, opts: SideOpts): SideHands => bodySide(new Pen(NULLG), o, opts);


/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** small static flame for the review sheet */
export const fxFlameStatic = (p: Pen, x: number, y: number, u: number) => sheetFlame(p, x, y, u);
void SH_SKIN; void spline;
