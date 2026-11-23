// Gods, epic figures and special cards of the Diwali short (owned by the CHAR agent). Gods get full faces and
// expressions; Krishna, Rama, Vishnu and Vamana (reveal) are blue, Kali is blue after the user's reference.
// Specials are custom-size cards: { card: [w, h, ax, ay] (design units, anchor = the point placed in the world), draw }.
import type { Outfit, P2 } from "./toonbase";
import { Pen, INK, GOLD, GOLD_D, WHITE, SH_GOLD, SH_CLOTH, mul, mix, rnd, rad, clamp, lerp2, curve, spline, ellPts, rrect, taperPath, thickAngle, DEF_LIGHT, shadowOf } from "./toonbase";
import { drawHeld, along } from "./dress";

export const BLUE = { krishna: "#5f97ea", rama: "#6aa8e6", vishnu: "#5a8fe6", vamana: "#6aa0ec", kali: "#86c0ee" } as const;
const PITAMBAR = "#f6c228";

export type God = "rama" | "sita" | "lakshmana" | "hanuman" | "krishna" | "narakasura" | "lakshmi" | "vamana" | "vamanaBlue" | "vishnu" | "bali" | "shukra" | "kali" | "mahavira";
const vamana: Outfit = {
  name: "vamana", build: "small", skin: "#fde4c8", jacket: "#fde4c8", top: "bare", lower: "dhoti", lowerCol: "#f28c28", border: "#c8283a",
  hairK: "tuft", hair: "#231a26", thread: true, tilak: "u", pants: "#f28c28", boots: "#c98e6a",
};
export const GOD: Record<God, Outfit> = {
  /** blue, gold kirita, yellow pitambar, vanamala, the bow over the shoulder with a quiver */
  rama: {
    name: "rama", skin: BLUE.rama, jacket: BLUE.rama, top: "bare", lower: "longdhoti", lowerCol: PITAMBAR, border: "#d4142b", zari: GOLD,
    hat: "kirita", gem: "#d4142b", hairK: "long", hair: "#1e1622", earrings: GOLD, necklace: "haar", garland: "vanamala",
    armlets: true, bangles: GOLD, waist: GOLD, tilak: "u", back: "bow", pants: BLUE.rama, boots: mix(BLUE.rama, INK, 0.35),
  },
  /** red saree with gold, small crown, long hair, maang tikka, jewels */
  sita: {
    name: "sita", skin: "#ffe3c8", jacket: "#f2b33a", blouse: "#f2b33a", lower: "saree", lowerCol: "#d42f3a", border: GOLD, zari: "#fff1b0", pallu: "shoulder",
    hairK: "long", hair: "#1e1622", hat: "tiara", gem: "#d4142b", tikka: true, bindi: "#d4142b", earrings: GOLD, necklace: "haar", bangles: GOLD,
    pants: "#d42f3a", boots: "#c98e6a",
  },
  /** fair, smaller crown, orange dhoti, red uttariya, bow */
  lakshmana: {
    name: "lakshmana", skin: "#fde3c6", jacket: "#fde3c6", top: "bare", lower: "longdhoti", lowerCol: "#f07a1a", border: "#c0392b", zari: GOLD,
    hat: "mukut", gem: "#2e9a63", hairK: "long", hair: "#1e1622", earrings: GOLD, necklace: "haar", stole: "#d4283a", stoleK: "cross",
    armlets: true, bangles: GOLD, waist: GOLD, tilak: "u", back: "bow", pants: "#f07a1a", boots: "#c98e6a",
  },
  /** monkey face (orange-red head, pale muzzle, round ears), gold crown, red dhoti, gada over the shoulder, tail */
  hanuman: {
    name: "hanuman", face: "monkey", skin: "#ee7f42", muzzle: "#fde3c0", jacket: "#ee7f42", top: "bare", lower: "dhoti", lowerCol: "#d4283a", border: GOLD,
    hat: "mukut", gem: "#d4142b", tail: "#ee7f42", back: "gada", necklace: "haar", armlets: true, bangles: GOLD, earrings: GOLD,
    pants: "#c8602e", boots: "#a8552a",
  },
  /** blue, small crown with a peacock feather, yellow dhoti, vanamala, flute; can raise the Sudarshana chakra */
  krishna: {
    name: "krishna", skin: BLUE.krishna, jacket: BLUE.krishna, top: "bare", lower: "longdhoti", lowerCol: PITAMBAR, border: "#d4142b", zari: GOLD,
    hat: "mukut", plume: "peacock", gem: "#d4142b", hairK: "long", hair: "#1e1622", earrings: GOLD, necklace: "haar", garland: "vanamala",
    armlets: true, bangles: GOLD, waist: GOLD, tilak: "u", pants: BLUE.krishna, boots: mix(BLUE.krishna, INK, 0.35),
  },
  /** demon king: green skin, horns, wild hair, spiked crown, curled moustache, fangs */
  narakasura: {
    name: "narakasura", face: "demon", build: "stout", skin: "#7cc46e", jacket: "#7cc46e", top: "bare", lower: "dhoti", lowerCol: "#4a2a6a", border: "#c39a2e",
    hat: "demon", gem: "#d4142b", horns: "#efe2c4", hairK: "wild", hair: "#3b2450", moustache: "#1e1622", stache: "curl", fangs: true,
    armlets: true, earrings: "#c39a2e", waist: "#c39a2e", necklace: "haar", pants: "#4a2a6a", boots: "#4c8a44",
  },
  /** four arms (lotuses up, blessing + pouring gold coins), rani-pink saree, big gold crown, jewels, serene */
  lakshmi: {
    name: "lakshmi", skin: "#ffe2bf", jacket: "#f6c228", blouse: "#f6c228", lower: "saree", lowerCol: "#e23a6e", border: GOLD, zari: "#fff1b0", pallu: "shoulder",
    hairK: "long", hair: "#1e1622", hat: "lakshmi", gem: "#d4142b", tikka: true, bindi: "#d4142b", earrings: GOLD, necklace: "gold3", bangles: GOLD, armlets: true,
    arms4: true, upper: ["lotus", "lotus"], lowerHands: ["bless", "coins"], pants: "#e23a6e", boots: "#c98e6a",
  },
  /** the little brahmin boy: shaved head with a tuft, sacred thread, saffron dhoti (umbrella + kamandalu via hold / hold2) */
  vamana,
  /** the reveal: the same boy, blue */
  vamanaBlue: { ...vamana, name: "vamanaBlue", skin: BLUE.vamana, jacket: BLUE.vamana, boots: mix(BLUE.vamana, INK, 0.35) },
  /** Trivikrama: blue, tall kirita, four arms (conch, chakra / mace, lotus), yellow dhoti, vanamala; scale up for the giant */
  vishnu: {
    name: "vishnu", skin: BLUE.vishnu, jacket: BLUE.vishnu, top: "bare", lower: "longdhoti", lowerCol: PITAMBAR, border: "#d4142b", zari: GOLD,
    hat: "kirita", gem: "#d4142b", hairK: "long", hair: "#1e1622", earrings: GOLD, necklace: "gold3", garland: "vanamala", armlets: true, bangles: GOLD, waist: GOLD, tilak: "u",
    arms4: true, upper: ["conch", "chakra"], lowerHands: ["mace", "lotus"], pants: BLUE.vishnu, boots: mix(BLUE.vishnu, INK, 0.35), anklets: true,
  },
  /** big generous king: purple angarkha with gold, maroon patka, tall Kerala-style gold crown, curled moustache, huge grin */
  bali: {
    name: "bali", build: "big", skin: "#f6d2a8", jacket: "#6a2a7e", top: "angarkha", trim: GOLD, lower: "churidar", pants: "#8e2449", boots: "#5a3b2a",
    hat: "kingcrown", gem: "#d4142b", hair: "#1e1622", moustache: "#1e1622", stache: "curl", earrings: GOLD, necklace: "gold3", patka: "#a0284e",
    armlets: true, bangles: GOLD, tilak: "line",
  },
  /** Shukracharya: white jata and long white beard, saffron robe, rudraksha, ash tilak, one eye squinting */
  shukra: {
    name: "shukra", build: "elder", skin: "#f8dcc0", jacket: "#f28c28", lower: "robe", lowerCol: "#f28c28", trim: "#d0601a",
    hairK: "jata", hair: "#efecf2", beard: "#f4f1f6", beardK: "long", moustache: "#f4f1f6", squint: true, necklace: "rudraksha", tilak: "ash",
    pants: "#e9e2d2", boots: "#7a4a2c",
  },
  /** Kali after the user's drawing: pale blue, third eye with the crescent, tall gold crown, long dark-blue hair, red hibiscus
   *  garland + a small garland of cute skulls, four arms (trident, sword / lamp, blessing), red saree; never a tongue */
  kali: {
    name: "kali", skin: BLUE.kali, jacket: "#c8102e", blouse: "#c8102e", lower: "saree", lowerCol: "#a8102a", border: GOLD, zari: "#fff1b0", pallu: "none",
    hairK: "long", hair: "#1c2a5e", hat: "kali", gem: "#d4142b", thirdEye: true, nath: true, earrings: GOLD, necklace: "haar", garland: "hibiscus", skulls: true,
    bangles: GOLD, armlets: true, arms4: true, upper: ["trident", "sword"], lowerHands: ["lamp", "bless"], pants: "#a8102a", boots: mix(BLUE.kali, INK, 0.35),
  },
  /** Mahavira: seated in meditation (pose "meditate", expr "serene"), golden calm skin, curls, halo, plain white cloth */
  mahavira: {
    name: "mahavira", skin: "#ffe8c4", jacket: "#ffe8c4", top: "bare", lower: "dhoti", lowerCol: "#fbf8f0", hairK: "curls", hair: "#2a2240", halo: "#fff1b8",
    pants: "#efe8da", boots: "#e8c49a",
  },
};

// =====================================================================================================================
// SPECIAL CARDS
// =====================================================================================================================
export type Card = [number, number, number, number];
const LIGHT = DEF_LIGHT;

// ---------------- the white Gaja ----------------
/** white elephant, side / three-quarter view facing screen-right, trunk raising a gold kalash (trunk 0 down .. 1 up and
 *  pouring). Card 1400 x 1150, anchor = ground under the body centre. Mirror the card for the second elephant. */
export const ELEPHANT: { card: Card; draw: (p: Pen, o?: { trunk?: number; light?: number }) => void; pot: (trunk: number) => P2 } = {
  card: [1400, 1150, 640, 1125],
  pot: (trunk: number) => trunkPts(clamp(trunk, 0, 1)).tip,
  draw: (p, o = {}) => {
    const t = clamp(o.trunk ?? 0.6, 0, 1), light = o.light ?? LIGHT, th = thickAngle(light), ow = 13;
    const body = "#f2eff6", sh = "#c9c1dc", G = 1125;
    // far legs (darker)
    for (const x of [470, 800]) leg(p, x + 40, 760, G - 6, 104, mul(body, [0.82, 0.8, 0.9]), sh, light, th, ow);
    // body
    const bp = spline([[250, 640], [330, 470], [560, 410], [800, 440], [930, 560], [920, 760], [760, 860], [430, 870], [270, 790]], 6, true);
    p.gradFill(bp, body, sh, light, 0.25); p.inkRing(bp, ow, th, 0.45);
    // tail
    p.stroke(curve([262, 640], [225, 720], [240, 830], 10), 9, INK); p.stroke(curve([262, 640], [225, 720], [240, 830], 10), 5, body);
    p.poly([[228, 822], [254, 822], [246, 862], [234, 862]], INK, 0);
    // caparison: red cloth with a gold border and tassels over the back
    const cap = spline([[420, 430], [700, 418], [800, 470], [780, 700], [640, 730], [470, 720], [400, 680]], 5, true);
    p.gradFill(cap, "#c8283a", "#8e1a2a", light, 0.25);
    p.clip(cap, () => { p.stroke(spline([[400, 680], [470, 720], [640, 730], [780, 700]], 6), 34, GOLD); for (let i = 0; i < 5; i++) p.dot(470 + i * 70, 580, 12, i % 2 ? GOLD : "#2e9a63"); });
    p.inkRing(cap, ow * 0.8, th, 0.4);
    for (let i = 0; i < 6; i++) { const x = 455 + i * 62, y = 716 + 8 * Math.sin(i); p.stroke([[x, y], [x, y + 40]], 4, GOLD_D); p.ell(x, y + 50, 9, 14, GOLD, 3); }
    // near legs + anklets
    for (const x of [430, 760]) leg(p, x, 780, G, 112, body, sh, light, th, ow);
    // head: a domed forehead, the face front running down into the trunk
    const hp = spline([[860, 470], [940, 360], [1050, 330], [1140, 380], [1175, 480], [1170, 590], [1120, 670], [1030, 700], [920, 680], [858, 590]], 6, true);
    p.gradFill(hp, body, sh, light, 0.3); p.inkRing(hp, ow, th, 0.45);
    const T = trunkPts(t);
    const tw = T.path.map((_, i, a) => 96 - 50 * (i / (a.length - 1)));
    trunkDraw(p, T.path, tw, body, sh, light, th);
    // mouth, tusk
    p.arc(1080, 668, 36, 22, 30, 150, 6);
    p.poly(spline([[1090, 650], [1150, 690], [1215, 680], [1240, 650], [1236, 690], [1180, 726], [1100, 700]], 4, true), "#fbf6e6", 6);
    // netti pattam: a gold plate down the front of the face with gems and small bells
    const hd = spline([[1070, 345], [1135, 370], [1172, 450], [1172, 560], [1148, 640], [1112, 560], [1088, 450]], 4, true);
    p.gradFill(hd, GOLD, mul(GOLD, SH_GOLD), light, 0.3); p.inkRing(hd, 7, th, 0.35);
    for (const [x, y, r, c] of [[1132, 440, 16, "#d4283a"], [1140, 520, 12, "#2e9a63"], [1142, 590, 10, "#d4283a"], [1112, 395, 9, "#2e9a63"]] as [number, number, number, string][]) { p.dot(x, y, r + 4, INK); p.dot(x, y, r, c); }
    // ear: a big flap behind the eye, pink inside
    const ear = spline([[850, 430], [940, 400], [985, 480], [985, 610], [940, 720], [860, 745], [810, 650], [812, 510]], 6, true);
    p.gradFill(ear, mul(body, [0.97, 0.95, 0.99]), sh, light, 0.3);
    p.clip(ear, () => p.ell(880, 590, 60, 110, "#f3cfdc", 0));
    p.inkRing(ear, ow * 0.9, th, 0.45);
    // eye: lidded, calm, with a soft brow
    p.ell(1040, 492, 15, 12, INK, 0, 0, 180); p.stroke([[1020, 492], [1062, 489]], 6);
    p.stroke([[1016, 466], [1062, 458]], 6);
    // the kalash in the trunk tip
    kalash(p, T.tip, t, light, th);
  },
};
const leg = (p: Pen, x: number, y0: number, G: number, w: number, col: string, sh: string, light: number, th: number, ow: number) => {
  const pts = spline([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2 + 6, G - 40], [x + w / 2, G], [x - w / 2, G], [x - w / 2 - 6, G - 40]], 4, true);
  p.gradFill(pts, col, sh, light, 0.3); p.inkRing(pts, ow, th, 0.45);
  for (let i = 0; i < 3; i++) p.arc(x - w / 3 + i * (w / 3), G - 6, 14, 12, 180, 360, 5, "#fbf8f0");
  p.band([[x - w / 2 - 4, G - 70], [x + w / 2 + 4, G - 70]], GOLD, 16, 3);
};
/** trunk path: from the mouth down, curling up and over the head as trunk -> 1 */
const trunkPts = (t: number) => {
  const a: P2 = [1135, 610];
  const down: P2[] = [a, [1185, 740], [1195, 890], [1172, 1010], [1220, 1060]];
  const up: P2[] = [a, [1230, 580], [1280, 440], [1268, 310], [1206, 228]];
  const path = spline(down.map((q, i) => lerp2(q, up[i], t)), 8);
  return { path, tip: path[path.length - 1] };
};
const trunkDraw = (p: Pen, path: P2[], w: number[], col: string, sh: string, light: number, th: number) => {
  const L: P2[] = [], R: P2[] = [];
  path.forEach((q, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    L.push([q[0] - (dy / l) * w[i] / 2, q[1] + (dx / l) * w[i] / 2]); R.push([q[0] + (dy / l) * w[i] / 2, q[1] - (dx / l) * w[i] / 2]);
  });
  const shape = [...L, ...R.reverse()];
  p.gradFill(shape, col, sh, light, 0.3); p.inkRing(shape, 11, th, 0.4);
  for (let i = 4; i < path.length - 3; i += 3) {
    const q = path[i], a = path[i - 1], b = path[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = w[i] * 0.42;
    p.stroke([[q[0] - nx * h, q[1] - ny * h], [q[0] + nx * h * 0.6, q[1] + ny * h * 0.6]], 3.5, mul(col, [0.8, 0.78, 0.88]));
  }
};
const kalash = (p: Pen, at: P2, t: number, light: number, th: number) => {
  const tilt = rad(clamp((t - 0.75) / 0.25, 0, 1) * 70);
  const C: P2 = [at[0] + 10, at[1] - 52];
  const R = (pts: P2[]) => pts.map(([x, y]) => [C[0] + (x - C[0]) * Math.cos(tilt) - (y - C[1]) * Math.sin(tilt), C[1] + (x - C[0]) * Math.sin(tilt) + (y - C[1]) * Math.cos(tilt)] as P2);
  // mango leaves + coconut
  for (const a of [-60, -30, 0, 30, 60]) { const l = R(ellPts(C[0] + Math.sin(rad(a)) * 30, C[1] - 70 - Math.cos(rad(a)) * 12, 14, 34, 0, 360, a)); p.poly(l, "#3f9a3a", 4); }
  const co = R(ellPts(C[0], C[1] - 70, 30, 34)); p.poly(co, "#a0663a", 5);
  const body = R(spline([[C[0] - 20, C[1] - 45], [C[0] + 20, C[1] - 45], [C[0] + 28, C[1] - 35], [C[0] + 58, C[1] + 10], [C[0] + 40, C[1] + 52], [C[0] - 40, C[1] + 52], [C[0] - 58, C[1] + 10], [C[0] - 28, C[1] - 35]], 4, true));
  p.gradFill(body, GOLD, mul(GOLD, SH_GOLD), light, 0.3); p.inkRing(body, 8, th, 0.35);
  p.stroke(R([[C[0] - 52, C[1] + 6], [C[0] + 52, C[1] + 6]]), 8, "#d4283a");
  p.stroke(R([[C[0] - 30, C[1] - 38], [C[0] + 30, C[1] - 38]]), 6, GOLD_D);
};

// ---------------- the Goan Narkasur effigy ----------------
/** a 7-9 m papier-mache demon in bright poster paint on a visible bamboo frame. Card 1000 x 1900 (4.1 m at scale 1:
 *  place it with scale ~2 for 8 m), anchor = ground under the bamboo stand. burn 0..1 chars the paper bottom-up, opens
 *  holes onto the frame and leaves a black skeleton at 1 (flames are fx added by the stage). */
export const EFFIGY: { card: Card; draw: (p: Pen, o?: { burn?: number; light?: number }) => void } = {
  card: [1000, 1900, 500, 1880],
  draw: (p, o = {}) => {
    const b = clamp(o.burn ?? 0, 0, 1), light = o.light ?? LIGHT, th = thickAngle(light);
    const char = (c: string) => mix(c, "#2a1a14", clamp((b - 0.45) * 1.6, 0, 0.85));
    // bamboo stand + frame (drawn first, shows through the burnt holes)
    const bam = char("#c9a25a"), bamD = char("#8f6a2e");
    const pole = (a: P2, c: P2, w: number) => { p.band([a, c], bam, w, 4, "round"); for (const t of [0.2, 0.45, 0.7, 0.9]) { const q = lerp2(a, c, t); p.stroke([[q[0] - w * 0.6, q[1]], [q[0] + w * 0.6, q[1]]], 4, bamD); } };
    for (const x of [250, 750]) pole([x, 1880], [x + (x < 500 ? 40 : -40), 1520], 22);
    pole([200, 1840], [800, 1840], 26); pole([230, 1760], [770, 1760], 18);
    pole([500, 1840], [500, 520], 24);
    pole([330, 1520], [390, 1150], 20); pole([670, 1520], [610, 1150], 20);
    pole([260, 900], [740, 900], 18); pole([180, 760], [820, 760], 16);
    pole([210, 760], [120, 420], 14); pole([790, 760], [880, 380], 14);
    pole([360, 420], [640, 420], 14);
    if (b >= 0.999) return;
    // the paper demon on an offscreen layer so the burn can eat holes into it
    const g = p.g, M = g.getTransform();
    const off = typeof document !== "undefined" ? document.createElement("canvas") : null;
    const og = off ? off.getContext("2d") : null;
    const q = off && og ? new Pen(og) : p;
    if (off && og) { off.width = g.canvas.width; off.height = g.canvas.height; og.setTransform(M); }
    effigyPaper(q, light, th);
    if (b > 0 && off && og) {
      const bl = (i: number, k: number) => rnd(i * 7.13 + 3.1, k);
      for (let i = 0; i < 80; i++) {
        const y = 1700 - 1550 * Math.pow(bl(i, 1), 1.35), x = 140 + 720 * bl(i, 2);
        const t0 = 0.85 * clamp((1700 - y) / 1550 + 0.25 * (bl(i, 3) - 0.5), 0, 1), R0 = 70 + 130 * bl(i, 4);
        const r = R0 * clamp((b - t0) / 0.35, 0, 1.3);
        if (r <= 1) continue;
        og.globalCompositeOperation = "source-atop";
        q.ell(x, y, r * 1.35, r * 1.2, "#2b1b15", 0);
        q.ell(x, y, r * 1.08, r * 0.95, "#140c0a", 0);
        og.globalCompositeOperation = "destination-out";
        if (r > 25) q.ell(x, y, r * 0.8, r * 0.7, "#000000", 0);
        og.globalCompositeOperation = "source-atop";
        if (r > 25) { og.lineWidth = 9; q.arc(x, y, r * 0.82, r * 0.72, 0, 360, 9, "#ff8a2a"); q.arc(x, y, r * 0.86, r * 0.76, 0, 360, 4, "#ffd36a"); }
      }
      og.globalCompositeOperation = "source-over";
    }
    if (off && og) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off, 0, 0); g.restore(); }
  },
};
const effigyPaper = (p: Pen, light: number, th: number) => {
  const GR = "#3fbf5f", RD = "#e8302c", YL = "#ffd23a", PU = "#7a3fbf", BK = "#1e1622", ow = 14;
  const fill = (pts: P2[], c: string, ring = true) => { p.gradFill(pts, c, mul(c, SH_CLOTH), light, 0.25); if (ring) p.inkRing(pts, ow, th, 0.45); else p.inkLine(pts, ow, th); };
  // legs (paper trousers to the knee; the shins are the bare bamboo)
  for (const s of [-1, 1]) fill(spline([[500 + s * 40, 1150], [500 + s * 190, 1160], [500 + s * 200, 1380], [500 + s * 150, 1470], [500 + s * 60, 1460], [500 + s * 30, 1300]], 4, true), PU, false);
  // skirt / dhoti
  fill(spline([[300, 1000], [700, 1000], [760, 1180], [500, 1220], [240, 1180]], 4, true), YL);
  p.clip(spline([[300, 1000], [700, 1000], [760, 1180], [500, 1220], [240, 1180]], 4, true), () => { for (let i = -3; i <= 3; i++) p.stroke([[500 + i * 50, 1010], [500 + i * 80, 1220]], 8, mul(YL, [0.8, 0.7, 0.5])); p.stroke([[220, 1170], [780, 1170]], 30, RD); });
  // arms raised: one with a club, one a claw
  for (const s of [-1, 1]) {
    const sh: P2 = [500 + s * 210, 640], el: P2 = [500 + s * 330, 560], hd: P2 = [500 + s * 360, 380];
    taperPath(p, spline([sh, el, hd], 8), 120, 90, INK);
    taperPath(p, spline([sh, el, hd], 8), 96, 66, GR);
    p.band([[el[0] - 40, el[1] + 10], [el[0] + 40, el[1] - 10]], YL, 22, 4);
    p.ell(hd[0], hd[1] - 20, 58, 52, GR, ow);
    for (let k = -1; k <= 1; k++) p.poly([[hd[0] + k * 30 - 10, hd[1] - 60], [hd[0] + k * 34, hd[1] - 110], [hd[0] + k * 30 + 10, hd[1] - 60]], "#fbf6e6", 5);
  }
  drawHeld(p, "mace", 860, 330, 4.4, { ang: -100, light });
  // torso
  const torso = spline([[300, 600], [500, 560], [700, 600], [740, 800], [680, 1010], [320, 1010], [260, 800]], 6, true);
  fill(torso, GR);
  p.clip(torso, () => {
    p.arc(420, 700, 70, 40, 20, 160, 9, mul(GR, [0.7, 0.75, 0.7])); p.arc(580, 700, 70, 40, 20, 160, 9, mul(GR, [0.7, 0.75, 0.7]));
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) p.ell(500 + s * 45, 800 + r * 62, 38, 26, mul(GR, [0.86, 0.9, 0.86]), 6);
    p.band([[260, 960], [740, 960]], RD, 46, 5);
    p.dot(500, 960, 30, YL);
  });
  // necklace of gold + red
  p.band(curve([330, 620], [500, 720], [670, 620], 14), YL, 26, 5);
  along(curve([330, 620], [500, 720], [670, 620], 14), 7, 0.1, 0.9).forEach((q) => { p.dot(q[0], q[1] + 22, 16, INK); p.dot(q[0], q[1] + 22, 12, RD); });
  // head: wild hair, horns, crown, bulging eyes, fangs, moustache
  const hc: P2 = [500, 400];
  const hair: P2[] = [];
  for (let i = 0; i <= 26; i++) { const a = rad(140 + (260 * i) / 26), r = i % 2 ? 230 : 290; hair.push([hc[0] + Math.cos(a) * r, hc[1] + Math.sin(a) * r * 0.9]); }
  p.poly(hair, BK, ow);
  for (const s of [-1, 1]) {
    const horn = spline([[hc[0] + s * 120, hc[1] - 150], [hc[0] + s * 220, hc[1] - 230], [hc[0] + s * 250, hc[1] - 360], [hc[0] + s * 190, hc[1] - 250], [hc[0] + s * 90, hc[1] - 190]], 4, true);
    fill(horn, "#f4ead2");
  }
  const face = spline([[hc[0], hc[1] - 210], [hc[0] + 190, hc[1] - 150], [hc[0] + 215, hc[1] + 20], [hc[0] + 150, hc[1] + 190], [hc[0], hc[1] + 230], [hc[0] - 150, hc[1] + 190], [hc[0] - 215, hc[1] + 20], [hc[0] - 190, hc[1] - 150]], 6, true);
  fill(face, "#4fd06a");
  // crown
  const cr: P2[] = [[hc[0] - 170, hc[1] - 130], [hc[0] - 150, hc[1] - 250], [hc[0] - 90, hc[1] - 180], [hc[0] - 40, hc[1] - 300], [hc[0], hc[1] - 200], [hc[0] + 40, hc[1] - 300], [hc[0] + 90, hc[1] - 180], [hc[0] + 150, hc[1] - 250], [hc[0] + 170, hc[1] - 130], [hc[0], hc[1] - 160]];
  p.gradFill(cr, YL, mul(YL, SH_GOLD), light, 0.3); p.inkRing(cr, 10, th, 0.35);
  for (const x of [-100, 0, 100]) { p.dot(hc[0] + x, hc[1] - 165, 18, INK); p.dot(hc[0] + x, hc[1] - 165, 13, RD); }
  // eyes: bulging, white with red irises, angry brows
  for (const s of [-1, 1]) {
    p.ell(hc[0] + s * 80, hc[1] - 40, 62, 54, WHITE, 9);
    p.dot(hc[0] + s * 70, hc[1] - 30, 26, RD); p.dot(hc[0] + s * 70, hc[1] - 30, 11, BK);
    p.poly([[hc[0] + s * 10, hc[1] - 70], [hc[0] + s * 160, hc[1] - 130], [hc[0] + s * 170, hc[1] - 100], [hc[0] + s * 20, hc[1] - 40]], BK, 0);
  }
  // mouth with fangs
  const m = spline([[hc[0] - 120, hc[1] + 70], [hc[0], hc[1] + 50], [hc[0] + 120, hc[1] + 70], [hc[0] + 90, hc[1] + 160], [hc[0], hc[1] + 185], [hc[0] - 90, hc[1] + 160]], 5, true);
  p.poly(m, "#7a1020", 10);
  for (const s of [-1, 1]) { p.poly([[hc[0] + s * 95, hc[1] + 66], [hc[0] + s * 60, hc[1] + 62], [hc[0] + s * 80, hc[1] + 140]], WHITE, 6); p.poly([[hc[0] + s * 50, hc[1] + 175], [hc[0] + s * 20, hc[1] + 180], [hc[0] + s * 38, hc[1] + 120]], WHITE, 6); }
  // moustache
  for (const s of [-1, 1]) taperPath(p, spline([[hc[0] + s * 10, hc[1] + 50], [hc[0] + s * 120, hc[1] + 40], [hc[0] + s * 210, hc[1] - 20], [hc[0] + s * 200, hc[1] - 70]], 5), 46, 10, BK);
};

// ---------------- Trivikrama's foot ----------------
/** Trivikrama's giant blue foot with a gold anklet and the yellow dhoti hem above. card = side view (toes to screen right,
 *  sole on the anchor line), cardSole = the sole seen from below (toes up) with lotus and chakra marks. */
export const FOOT: { card: Card; cardSole: Card; draw: (p: Pen, o?: { view?: "side" | "sole"; light?: number }) => void } = {
  card: [1000, 760, 470, 745],
  cardSole: [640, 1100, 320, 1080],
  draw: (p, o = {}) => {
    const light = o.light ?? LIGHT, th = thickAngle(light), sk = BLUE.vishnu, sh = mul(sk, [0.74, 0.8, 0.92]);
    if ((o.view ?? "side") === "side") {
      // a bare foot in profile (toes to the right): slim ankle column, round heel, arched sole, five toes stepping down
      // at the front (the big toe last and largest), pale nails, a red alta line along the sole
      const foot = spline([[372, 120], [512, 120], [522, 330], [550, 432], [640, 522], [760, 592], [830, 628], [862, 640], [884, 634], [906, 648], [930, 646],
        [962, 666], [984, 702], [968, 740], [880, 748], [620, 742], [400, 748], [296, 730], [262, 652], [288, 540], [352, 420], [368, 300]], 6, true);
      p.gradFill(foot, sk, sh, light, 0.3);
      p.clip(foot, () => {
        p.stroke(spline([[280, 726], [420, 742], [620, 738], [820, 746], [975, 734]], 6), 24, "#e0505a");
        p.arc(458, 446, 30, 26, 110, 300, 6, mul(sk, [0.74, 0.78, 0.9]));
        p.stroke(curve([560, 520], [650, 570], [740, 618], 8), 5, mul(sk, [0.8, 0.84, 0.94]));
        // toe divisions, the big toe in front with a pale nail
        for (const x of [846, 884, 922]) p.stroke(curve([x, 744], [x - 6, 716], [x + 4, 690], 6), 6, mul(sk, [0.68, 0.74, 0.88]));
        p.ell(950, 680, 22, 14, "#e6f0ff", 5, 0, 360, 28);
      });
      p.inkRing(foot, 15, th, 0.45);

      // anklet: gold band with little bells
      p.band(spline([[350, 380], [440, 398], [540, 384]], 6), GOLD, 32, 5);
      along(spline([[362, 404], [440, 422], [528, 408]], 6), 5).forEach((q) => { p.ell(q[0], q[1] + 14, 13, 15, GOLD, 4); p.dot(q[0], q[1] + 24, 4, INK); });
      // the dhoti hem around the shin: a draped cloth with a wavy, bordered hem, going up out of the card
      const cloth = spline([[300, 0], [590, 0], [604, 110], [622, 190], [560, 212], [500, 196], [440, 222], [376, 200], [300, 214], [282, 120]], 5, true);
      p.gradFill(cloth, PITAMBAR, mul(PITAMBAR, SH_CLOTH), light, 0.3);
      p.clip(cloth, () => {
        p.stroke(spline([[280, 205], [376, 192], [440, 214], [500, 188], [560, 204], [630, 182]], 6), 40, "#d4142b");
        p.stroke(spline([[280, 176], [376, 163], [440, 185], [500, 159], [560, 175], [630, 153]], 6), 8, GOLD);
        for (let i = 0; i < 4; i++) p.stroke(curve([340 + i * 75, 0], [332 + i * 78, 90], [350 + i * 72, 170], 8), 5, mul(PITAMBAR, [0.8, 0.7, 0.5]));
      });
      p.inkRing(cloth, 12, th, 0.4);
      return;
    }

    // sole view: toes up, heel at the bottom
    const sole = spline([[320, 120], [410, 150], [470, 300], [480, 520], [440, 700], [430, 860], [380, 960], [260, 960], [210, 860], [200, 700], [160, 520], [170, 300], [230, 150]], 6, true);
    p.gradFill(sole, sk, sh, light, 0.3);
    p.clip(sole, () => {
      const inner = spline([[320, 170], [395, 200], [440, 320], [445, 520], [405, 700], [395, 850], [360, 920], [270, 920], [240, 850], [235, 700], [200, 520], [205, 320], [245, 200]], 6, true);
      p.gradFill(inner, "#f6b6c8", "#e48aa6", light, 0.4);
      // chakra on the ball, lotus near the heel
      p.ell(320, 360, 60, 60, null, 6); for (let i = 0; i < 8; i++) { const a = rad(i * 45); p.stroke([[320, 360], [320 + Math.cos(a) * 58, 360 + Math.sin(a) * 58]], 4, "#c8283a"); }
      p.ell(320, 360, 60, 60, null, 5);
      for (const a of [-40, 0, 40]) p.poly(ellPts(320 + Math.sin(rad(a)) * 30, 790 - Math.cos(rad(a)) * 30, 18, 42, 0, 360, a), "#f8d0dc", 4);
      p.stroke([[262, 830], [378, 830]], 5, "#c8283a");
    });
    p.inkRing(sole, 15, th, 0.45);
    // toes on top (five rounded toe pads)
    for (const [x, y, r] of [[262, 112, 36], [325, 70, 44], [390, 96, 34], [440, 150, 28], [470, 214, 24]] as [number, number, number][]) {
      p.ell(x, y, r, r * 1.1, sk, 10); p.ell(x, y - r * 0.1, r * 0.55, r * 0.6, "#f6b6c8", 0);
    }
  },
};

/** cloak geometry (card units): tassel spacing 0.82 m, train centre ~1.62 m up, tassel caps at the height of a
 *  side-view king's raised tassel hand (~1.25 m) */
const CL_X0 = 300, CL_GAP = 380, CL_TOP = 95, CL_BOT = 65, CL_CORD = 110, CL_Y = 228;
// ---------------- the cloak with 52 tassels ----------------
/** Guru Hargobind's long saffron cloak train with 52 tassels and NO wearer: the train enters at the top right (where the
 *  light is) and runs back along the procession at ~1.5 m; 26 tassels hang from the near edge (in front, for the near
 *  file of kings) and 26 from the far edge (behind, darker). sway 0..1 sends a travelling wave along the cloth.
 *  card: 26 pairs at 380 units (0.82 m) spacing; tassels() gives the hand points (tassel caps) in card units. */
export const CLOAK: {
  card: Card; gap: number; n: number;
  draw: (p: Pen, o?: { sway?: number; light?: number; n?: number; tassels?: boolean }) => void;
  tassels: (sway?: number, n?: number) => { near: P2[]; far: P2[] };
} = {
  card: [10600, 1000, 0, 980], gap: CL_GAP, n: 26,
  tassels: (sway = 0, n = 26) => {
    const near: P2[] = [], far: P2[] = [];
    for (let i = 0; i < n; i++) {
      const x = CL_X0 + i * CL_GAP, y = cloakY(x, sway);
      near.push([x + 6 * Math.sin(sway * 6.28 + i), y + CL_BOT + CL_CORD]); far.push([x + 46, y + CL_BOT + CL_CORD - 14]);
    }
    return { near, far };
  },
  draw: (p, o = {}) => {
    const sway = o.sway ?? 0, light = o.light ?? LIGHT, th = thickAngle(light), n = o.n ?? 26, W = 10600, tas = o.tassels ?? true;
    const SAF = "#f39c1f", SAFD = "#c4700f";
    // far-edge tassels first (behind the cloth, a little darker)
    if (tas) for (let i = 0; i < n; i++) { const x = CL_X0 + i * CL_GAP + 46, y = cloakY(x, sway); tasselCord(p, [x, y + CL_BOT - 10], [x + 4, y + CL_BOT + CL_CORD - 14], mix(SAF, "#6a4a7a", 0.3), light, th, sway, i + 7); }
    // the train: a wide saffron panel, held up at each tassel and sagging softly between them, rising to the top
    // right where the (unseen) wearer walks into the light
    const top: P2[] = [], bot: P2[] = [];
    for (let x = 0; x <= W; x += 40) { const y = cloakY(x, sway), lift = clamp((x - 9300) / 1300, 0, 1); top.push([x, y - CL_TOP - 60 * lift]); bot.push([x, y + CL_BOT]); }
    const shape = [...top, ...bot.slice().reverse()];
    p.gradFill(shape, SAF, SAFD, light, 0.3);
    p.clip(shape, () => {
      p.stroke(top.map(([x, y]) => [x, y + 20] as P2), 26, GOLD);
      p.stroke(bot.map(([x, y]) => [x, y - 18] as P2), 22, GOLD);
      p.stroke(top.map(([x, y]) => [x, y + 38] as P2), 4, "#b35d0a");
      // gold buti motifs and soft folds
      for (let x = 120; x < W; x += 190) { const y = cloakY(x, sway); p.dot(x, y - 30, 9, GOLD); p.dot(x + 95, y + 6, 7, mix(GOLD, SAF, 0.4)); }
      for (let i = 0; i < n; i++) { const x = CL_X0 + i * CL_GAP + CL_GAP / 2, y = cloakY(x, sway); p.stroke(curve([x - 60, y - CL_TOP + 40], [x, y - 10], [x + 30, y + CL_BOT - 26], 6), 5, mul(SAF, [0.82, 0.72, 0.62])); }
    });
    p.inkLine(shape, 12, th);
    if (tas) for (let i = 0; i < n; i++) { const x = CL_X0 + i * CL_GAP, y = cloakY(x, sway); tasselCord(p, [x, y + CL_BOT - 8], [x + 6 * Math.sin(sway * 6.28 + i), y + CL_BOT + CL_CORD], SAF, light, th, sway, i); }
  },
};
/** centre line of the train: held up at each tassel (x = CL_X0 + i gap), sagging between, a slow travelling wave, and a
 *  rise over the last 1.3 m toward the shoulders of the unseen wearer (top right, out of the card) */
const cloakY = (x: number, sway: number) => {
  const f = (((x - CL_X0) / CL_GAP) % 1 + 1) % 1;
  const base = CL_Y + 26 * Math.sin(Math.PI * f) ** 2 + 10 * Math.sin(x / 900 - sway * Math.PI * 2);
  const rise = clamp((x - 9300) / 1300, 0, 1);
  return base - rise * rise * 240;
};
const tasselCord = (p: Pen, a: P2, b: P2, col: string, light: number, th: number, sway: number, i: number) => {
  p.stroke(curve(a, [lerp2(a, b, 0.5)[0] + 6 * Math.sin(sway * 6.28 + i), lerp2(a, b, 0.5)[1]], b, 8), 6, "#a8560a");
  p.ell(b[0], b[1] + 6, 16, 14, GOLD, 4);
  const sw = 8 * Math.sin(sway * 6.28 + i * 0.7);
  const tt: P2[] = [[b[0] - 12, b[1] + 15], [b[0] + 12, b[1] + 15], [b[0] + 24 + sw, b[1] + 92], [b[0] - 24 + sw, b[1] + 92]];
  p.gradFill(tt, col, mul(col, [0.75, 0.7, 0.66]), light, 0.3); p.poly(tt, null, 4);
  for (let k = -2; k <= 2; k++) p.stroke([[b[0] + k * 4, b[1] + 22], [b[0] + k * 8 + sw, b[1] + 90]], 2.6, mul(col, [0.7, 0.6, 0.5]));
  void th;
};

export { GOLD, WHITE, rrect, shadowOf };
