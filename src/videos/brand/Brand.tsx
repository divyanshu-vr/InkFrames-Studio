// "Ink Frames" (@TheInkFrames) brand art: puffy glossy bubble lettering (Fredoka Bold, OFL) on a cobalt ink-night
// ground with the channel's diya-gold glow, film-strip motifs and ink splashes.
//   BrandPfp    1600 x 1600  bubble "IF" monogram (circle-safe)
//   BrandBanner 2560 x 1440  "INK FRAMES" + tagline inside YouTube's 1546 x 423 all-device safe area
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile } from "remotion";

const INK = "#1a1030";
const FONT = "InkBubble";

/** seeded random */
const R = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

const background = (g: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number) => {
  const bg = g.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.75);
  bg.addColorStop(0, "#2b3aa6"); bg.addColorStop(0.45, "#1a2068"); bg.addColorStop(1, "#090a24");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // stars
  for (let i = 0; i < W * H / 9000; i++) {
    g.fillStyle = `rgba(255,236,205,${0.15 + R(i, 3) * 0.45})`;
    g.beginPath(); g.arc(R(i, 1) * W, R(i, 2) * H, 1.2 + R(i, 4) * 2.4, 0, Math.PI * 2); g.fill();
  }
  // warm diya glow behind the lettering
  const gl = g.createRadialGradient(cx, cy, 10, cx, cy, Math.min(W, H) * 0.55);
  gl.addColorStop(0, "rgba(255,176,80,0.42)"); gl.addColorStop(0.6, "rgba(255,120,90,0.10)"); gl.addColorStop(1, "rgba(255,120,90,0)");
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
};

const splat = (g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, col = INK) => {
  g.fillStyle = col;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 9; i++) {
    const a = R(i, seed) * Math.PI * 2, d = r * (1.2 + R(i, seed + 5) * 1.6), q = r * (0.1 + R(i, seed + 9) * 0.3);
    g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, Math.PI * 2); g.fill();
  }
};

/** a horizontal film strip band (sprocket holes top and bottom), optionally with dim frames */
const filmStrip = (g: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, alpha = 1) => {
  g.save(); g.globalAlpha = alpha;
  g.fillStyle = "#0a0716"; g.fillRect(x0, y - h / 2, x1 - x0, h);
  const hole = h * 0.13, step = hole * 2.1;
  for (let x = x0 + step / 2; x < x1; x += step) for (const yy of [y - h / 2 + h * 0.1, y + h / 2 - h * 0.1 - hole]) {
    g.fillStyle = "rgba(246,231,196,0.85)"; roundRect(g, x, yy, hole * 1.05, hole, hole * 0.25); g.fill();
  }
  const fh = h * 0.56, fw = fh * 0.62;
  for (let x = x0 + 30; x + fw < x1; x += fw + 26) {
    const gr = g.createLinearGradient(0, y - fh / 2, 0, y + fh / 2);
    gr.addColorStop(0, "rgba(255,150,110,0.55)"); gr.addColorStop(1, "rgba(120,92,200,0.55)");
    g.fillStyle = gr; roundRect(g, x, y - fh / 2, fw, fh, 8); g.fill();
  }
  g.restore();
};
const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};

/** body gradients for the bubble lettering (top → bottom) */
export const PALETTES = {
  gold: ["#fff3c8", "#ffd05a", "#ff9a3c", "#ff5f6d"],
  copper: ["#ffd6bd", "#f7965c", "#d35a2a", "#93331a"],
  silver: ["#ffffff", "#eef3f9", "#bcc8d8", "#7f8ca3"],
} as const;
export type Palette = keyof typeof PALETTES;

/** puffy glossy bubble text centred at (x, y): drop shadow, thick ink outline, gradient body, inner rim, gloss, drip.
 *  maxWidth shrinks the size until the outlined text fits. eq draws a bubble "=" before the text (the font's own "="
 *  closes up under the thick outline and reads as a dash). */
const bubbleText = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, opts: { tilt?: number; drip?: number; tracking?: number; palette?: Palette; maxWidth?: number; eq?: boolean } = {}) => {
  g.save(); g.translate(x, y); g.rotate(opts.tilt ?? -0.04);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineCap = "round";
  const fit = (s: number) => { g.font = `700 ${s}px ${FONT}`; (g as unknown as { letterSpacing: string }).letterSpacing = `${(opts.tracking ?? 0.02) * s}px`; return g.measureText(text).width + s * 0.22 + (opts.eq ? s * 0.76 : 0); };
  if (opts.maxWidth) for (let i = 0; i < 4; i++) { const w = fit(size); if (w <= opts.maxWidth) break; size *= opts.maxWidth / w; }
  fit(size);
  const o = size * 0.11;
  const pal = PALETTES[opts.palette ?? "gold"];
  // layout: [=] gap [text], centred as a group
  const mt = g.measureText(text), tw = mt.width;
  const ew = opts.eq ? size * 0.5 : 0, eg = opts.eq ? size * 0.26 : 0, tot = ew + eg + tw;
  const xt = -tot / 2 + ew + eg + tw / 2, xe = -tot / 2 + ew / 2;
  const capMid = (mt.actualBoundingBoxDescent - mt.actualBoundingBoxAscent) / 2;
  const bh = size * 0.16, bg = size * 0.18;
  const rr = (rx: number, ry: number, w: number, h: number, r: number) => { g.moveTo(rx + r, ry); g.arcTo(rx + w, ry, rx + w, ry + h, r); g.arcTo(rx + w, ry + h, rx, ry + h, r); g.arcTo(rx, ry + h, rx, ry, r); g.arcTo(rx, ry, rx + w, ry, r); g.closePath(); };
  const eqPath = (dx: number, dy: number) => { g.beginPath(); rr(xe - ew / 2 + dx, capMid - bg / 2 - bh + dy, ew, bh, bh / 2); rr(xe - ew / 2 + dx, capMid + bg / 2 + dy, ew, bh, bh / 2); };
  const stroke = (dx: number, dy: number) => { g.strokeText(text, xt + dx, dy); if (opts.eq) { eqPath(dx, dy); g.stroke(); } };
  const fill = (dx: number, dy: number) => { g.fillText(text, xt + dx, dy); if (opts.eq) { eqPath(dx, dy); g.fill(); } };
  // soft drop shadow
  g.save(); g.shadowColor = "rgba(0,0,0,0.55)"; g.shadowBlur = size * 0.12; g.shadowOffsetY = size * 0.08;
  g.lineWidth = o * 2; g.strokeStyle = INK; stroke(0, 0); g.restore();
  // 3D extrusion (stacked ink-violet layers)
  for (let i = 8; i >= 1; i--) { g.lineWidth = o * 2; g.strokeStyle = i > 4 ? "#120a26" : "#2a1650"; stroke(0, i * size * 0.012); g.fillStyle = "#3a2070"; fill(0, i * size * 0.012); }
  // ink outline
  g.lineWidth = o * 2; g.strokeStyle = INK; stroke(0, 0);
  // inflated body: a fat inner stroke in the body colours makes the letters puffy
  const body = g.createLinearGradient(0, -size * 0.55, 0, size * 0.55);
  body.addColorStop(0, pal[0]); body.addColorStop(0.35, pal[1]); body.addColorStop(0.7, pal[2]); body.addColorStop(1, pal[3]);
  g.lineWidth = o * 0.42; g.strokeStyle = body; stroke(0, 0);
  g.fillStyle = body; fill(0, 0);
  // gloss: the upper part of the letters (and of each "=" bar), lightened, clipped by a soft band
  g.save();
  g.beginPath(); g.rect(-size * 10, -size * 0.62, size * 20, size * 0.42);
  if (opts.eq) { g.rect(xe - ew, capMid - bg / 2 - bh - o, ew * 2, bh * 0.5 + o); g.rect(xe - ew, capMid + bg / 2 - o, ew * 2, bh * 0.5 + o); }
  g.clip();
  g.globalAlpha = 0.5; g.fillStyle = "#ffffff"; fill(-size * 0.008, -size * 0.022);
  g.restore();
  g.restore();
  // ink drip from the bottom of the lettering
  if (opts.drip) {
    const dx = x + opts.drip, top = y + size * 0.36, len = size * 0.42, w = size * 0.07;
    g.fillStyle = INK;
    g.beginPath(); g.moveTo(dx - w, top); g.lineTo(dx + w, top); g.bezierCurveTo(dx + w * 0.7, top + len * 0.6, dx + w * 0.4, top + len * 0.8, dx, top + len);
    g.bezierCurveTo(dx - w * 0.4, top + len * 0.8, dx - w * 0.7, top + len * 0.6, dx - w, top); g.fill();
    g.beginPath(); g.arc(dx, top + len * 1.32, w * 1.1, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(dx - w * 0.35, top + len * 1.24, w * 0.3, 0, Math.PI * 2); g.fill();
  }
};

const drawPfp = (g: CanvasRenderingContext2D) => {
  const S = 1600, C = S / 2;
  background(g, S, S, C, C * 0.96);
  // a ring of film around the edge (reads as "frames" even at 40 px)
  g.save(); g.lineWidth = 120; g.strokeStyle = "#0a0716"; g.beginPath(); g.arc(C, C, 690, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.save(); g.translate(C + Math.cos(a) * 690, C + Math.sin(a) * 690); g.rotate(a);
    g.fillStyle = "rgba(246,231,196,0.85)"; roundRect(g, -16, -22, 32, 44, 9); g.fill(); g.restore();
  }
  g.restore();
  splat(g, C - 430, C - 380, 34, 1); splat(g, C + 470, C + 330, 26, 2); splat(g, C + 410, C - 440, 16, 3);
  bubbleText(g, "IF", C + 57, C + 10, 860, { tilt: -0.06, tracking: 0.1 });
};

const drawBanner = (g: CanvasRenderingContext2D) => {
  const W = 2560, H = 1440, cx = W / 2, cy = H / 2;
  background(g, W, H, cx, cy);
  // film strips sweeping across the full width (decor outside and behind the safe area)
  g.save(); g.translate(cx, cy); g.rotate(-0.06); g.translate(-cx, -cy);
  filmStrip(g, -200, W + 200, cy - 330, 150, 0.85);
  filmStrip(g, -200, W + 200, cy + 335, 150, 0.85);
  g.restore();
  splat(g, 420, 360, 46, 4); splat(g, 2180, 1080, 52, 5); splat(g, 2240, 330, 22, 6); splat(g, 330, 1100, 26, 7);
  // name + tagline inside the 1546 x 423 safe area (x 507-2053, y 508-931)
  bubbleText(g, "INK FRAMES", cx, cy - 40, 220, { tilt: -0.035, tracking: 0.07 });
  g.save(); g.font = `600 50px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  (g as unknown as { letterSpacing: string }).letterSpacing = "5px";
  g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = INK; g.strokeText("WILD STORIES  •  REAL FACTS  •  FRAME BY FRAME", cx, cy + 150);
  g.fillStyle = "#fff1d6"; g.fillText("WILD STORIES  •  REAL FACTS  •  FRAME BY FRAME", cx, cy + 150);
  g.restore();
};

const useBrandCanvas = (W: number, H: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("brand"));
  useEffect(() => {
    const ff = new FontFace(FONT, `url(${staticFile("brand/Fredoka.ttf")})`, { weight: "300 700" });
    ff.load().then((f) => { document.fonts.add(f); return document.fonts.load(`700 100px ${FONT}`); }).finally(() => {
      draw(ref.current!.getContext("2d")!);
      continueRender(h);
    });
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};
export const BrandPfp: React.FC = () => useBrandCanvas(1600, 1600, drawPfp);
export const BrandBanner: React.FC = () => useBrandCanvas(2560, 1440, drawBanner);

// ---------------- video thumbnails (9:16, 1440 x 2560): film frame + bubble hook text ----------------
// One spec per short. The frame can be scaled and shifted down (bgScale / bgY) to clear room for the top lettering;
// the gap above it is the brand ink-night ground, feathered into the frame.
// Keep the key lettering above ~80 % of the height: the Shorts shelf lays its title over the bottom of the thumbnail.
export type ThumbLine = { text: string; y: number; size: number; dx?: number; tilt?: number; tracking?: number; palette?: Palette; eq?: boolean };
export type ThumbSpec = { bg: string; lines: ThumbLine[]; maxWidth?: number; bgScale?: number; bgY?: number; topBand?: number; topAlpha?: number; botBand?: number; botAlpha?: number };

export const DIWALI_THUMB: ThumbSpec = {
  bg: "brand/thumb_bg.jpg",
  lines: [
    { text: "WHY", y: 300, size: 240, dx: 10, tilt: -0.05, tracking: 0.08 },
    { text: "DIWALI?", y: 560, size: 300, dx: 30, tilt: -0.05, tracking: 0.06 },
    { text: "7 ANSWERS!", y: 2560 - 420, size: 215, dx: 25, tilt: -0.04, tracking: 0.06 },
  ],
};
// "The Sultan Who Minted His Own Problem": the money changer buried in the copper avalanche (final frame 1046, no captions)
export const TUGHLAQ_THUMB: ThumbSpec = {
  bg: "brand/thumb_bg_tughlaq.jpg", maxWidth: 1330, bgScale: 1.06, bgY: 360, topBand: 1000, topAlpha: 0.6, botBand: 1100, botAlpha: 0.88,
  lines: [
    { text: "COPPER", y: 250, size: 290, dx: 0, tilt: -0.05, tracking: 0.07, palette: "copper" },
    { text: "SILVER?", y: 515, size: 250, dx: 10, tilt: -0.05, tracking: 0.05, palette: "silver", eq: true },
    { text: "IT BACKFIRED!", y: 1830, size: 210, dx: 10, tilt: -0.04, tracking: 0.05 },
  ],
};

// "How India's Rockets Ended Up in America's Anthem": the hook's rocket man lighting his iron rocket, the fuse sparking
// (final frame 46, no captions), shifted down under the hook question
export const ROCKETS_THUMB: ThumbSpec = {
  bg: "brand/thumb_bg_rockets.jpg", maxWidth: 1340, bgScale: 1.0, bgY: 430, topBand: 950, topAlpha: 0.55, botBand: 1050, botAlpha: 0.85,
  lines: [
    { text: "ROCKETS", y: 235, size: 285, dx: 0, tilt: -0.05, tracking: 0.07, palette: "copper" },
    { text: "IN THE US ANTHEM?", y: 470, size: 150, dx: 10, tilt: -0.05, tracking: 0.04, palette: "silver" },
    { text: "BORN IN INDIA!", y: 1950, size: 205, dx: 10, tilt: -0.04, tracking: 0.05 },
  ],
};

// "Birbal's Khichdi": the emperor yelling "It'll never cook up there!" under the pot hung high over the tiny twig fire,
// Birbal calm (final frame 1475, no captions), shifted down under the question
export const BIRBAL_THUMB: ThumbSpec = {
  bg: "brand/thumb_bg_birbal.jpg", maxWidth: 1340, bgScale: 1.0, bgY: 430, topBand: 950, topAlpha: 0.55, botBand: 1050, botAlpha: 0.85,
  lines: [
    { text: "10 FEET UP?", y: 240, size: 270, dx: 0, tilt: -0.05, tracking: 0.07, palette: "copper" },
    { text: "IT'LL NEVER COOK!", y: 475, size: 150, dx: 10, tilt: -0.05, tracking: 0.04, palette: "silver" },
    { text: "BIRBAL'S GENIUS!", y: 2035, size: 172, dx: 10, tilt: -0.04, tracking: 0.05 },
  ],
};

// "The Queen Had a Moustache": the hook, the queen's eyes wide over her lathered moustache while Phalke and her father
// sweat on the bench (final frame 30, no captions, rendered at 2160 x 3840), zoomed in on her face
export const QUEEN_THUMB: ThumbSpec = {
  bg: "brand/thumb_bg_queen.jpg", maxWidth: 1340, bgScale: 1.6, bgY: -300, topBand: 900, topAlpha: 0.7, botBand: 1000, botAlpha: 0.85,
  lines: [
    { text: "INDIA'S FIRST", y: 230, size: 160, dx: 0, tilt: -0.05, tracking: 0.05, palette: "silver" },
    { text: "HEROINE", y: 470, size: 290, dx: 10, tilt: -0.05, tracking: 0.07, palette: "copper" },
    { text: "HAD A MOUSTACHE!", y: 1930, size: 168, dx: 10, tilt: -0.04, tracking: 0.05 },
  ],
};

const drawThumb = (g: CanvasRenderingContext2D, img: HTMLImageElement, t: ThumbSpec) => {
  const W = 1440, H = 2560, s = t.bgScale ?? 1, by = t.bgY ?? 0;
  if (by > 0) {
    background(g, W, H, W / 2, by * 0.6);
    // the frame, its top edge feathered into the ground over 260 px
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const o = c.getContext("2d")!;
    o.drawImage(img, (W - W * s) / 2, by, W * s, H * s);
    o.globalCompositeOperation = "destination-in";
    const m = o.createLinearGradient(0, by, 0, by + 260); m.addColorStop(0, "rgba(0,0,0,0)"); m.addColorStop(1, "rgba(0,0,0,1)");
    o.fillStyle = m; o.fillRect(0, 0, W, H);
    g.drawImage(c, 0, 0);
  } else g.drawImage(img, (W - W * s) / 2, by, W * s, H * s);
  // darken the top and bottom bands so the lettering pops even at feed size
  const tb = t.topBand ?? 900, bb = t.botBand ?? 1000;
  const top = g.createLinearGradient(0, 0, 0, tb); top.addColorStop(0, `rgba(9,10,36,${t.topAlpha ?? 0.92})`); top.addColorStop(1, "rgba(9,10,36,0)");
  g.fillStyle = top; g.fillRect(0, 0, W, tb);
  const bot = g.createLinearGradient(0, H - bb, 0, H); bot.addColorStop(0, "rgba(9,10,36,0)"); bot.addColorStop(1, `rgba(9,10,36,${t.botAlpha ?? 0.9})`);
  g.fillStyle = bot; g.fillRect(0, H - bb, W, bb);
  for (const l of t.lines) bubbleText(g, l.text, W / 2 + (l.dx ?? 0), l.y, l.size, { tilt: l.tilt, tracking: l.tracking, palette: l.palette, eq: l.eq, maxWidth: t.maxWidth });
};
const useThumb = (t: ThumbSpec) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("thumb"));
  useEffect(() => {
    const ff = new FontFace(FONT, `url(${staticFile("brand/Fredoka.ttf")})`, { weight: "300 700" });
    const img = new Image(); img.src = staticFile(t.bg);
    Promise.all([ff.load().then((f) => { document.fonts.add(f); return document.fonts.load(`700 100px ${FONT}`); }), img.decode()]).finally(() => {
      drawThumb(ref.current!.getContext("2d")!, img, t); continueRender(h);
    });
  }, []);
  return <AbsoluteFill><canvas ref={ref} width={1440} height={2560} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>;
};
export const BrandThumb: React.FC = () => useThumb(DIWALI_THUMB);
export const BrandThumbTughlaq: React.FC = () => useThumb(TUGHLAQ_THUMB);
export const BrandThumbRockets: React.FC = () => useThumb(ROCKETS_THUMB);
export const BrandThumbBirbal: React.FC = () => useThumb(BIRBAL_THUMB);
export const BrandThumbQueen: React.FC = () => useThumb(QUEEN_THUMB);
