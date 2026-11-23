// Channel profile picture for "Ink Frames" (@TheInkFrames): the channel's bean-head mascot (same toon.ts construction as
// the shorts) bursting out of a film frame, cobalt night + diya gold palette, ink splashes. Circle-safe composition.
// inputProps: { variant: "icon" | "word" }
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile } from "remotion";
import { Pen, bodyFront, handPos } from "../diwali/toon";
import type { Outfit } from "../diwali/toon";

const S = 1600; // canvas px
const INK = "#241726";

const MASCOT: Outfit = { jacket: "#e8452f", pants: INK, boots: INK, hat: "cap", cap: "#1f2f8a", build: "adult", skin: "#fff4e6" } as Outfit;

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const splat = (g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) => {
  const rnd = (k: number) => { const v = Math.sin(seed * 91.3 + k * 17.7) * 43758.5453; return v - Math.floor(v); };
  g.fillStyle = INK;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 7; i++) {
    const a = rnd(i) * Math.PI * 2, d = r * (1.3 + rnd(i + 9) * 1.4), rr2 = r * (0.12 + rnd(i + 3) * 0.28);
    g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr2, 0, Math.PI * 2); g.fill();
  }
};

const draw = (g: CanvasRenderingContext2D, variant: string) => {
  const C = S / 2;
  // background: cobalt night radial + faint stars
  const bg = g.createRadialGradient(C, C * 0.9, 50, C, C, S * 0.72);
  bg.addColorStop(0, "#2c3fa8"); bg.addColorStop(0.55, "#1a2470"); bg.addColorStop(1, "#0b0d2a");
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * S, y = (Math.sin(i * 78.233) * 43758.5453 % 1 + 1) % 1 * S;
    g.fillStyle = `rgba(255,236,200,${0.25 + (i % 5) * 0.12})`; g.beginPath(); g.arc(x, y, 2 + (i % 3) * 1.5, 0, Math.PI * 2); g.fill();
  }
  // warm glow behind the frame
  const glow = g.createRadialGradient(C, C * 0.95, 20, C, C * 0.95, S * 0.42);
  glow.addColorStop(0, "rgba(255,190,90,0.55)"); glow.addColorStop(1, "rgba(255,190,90,0)");
  g.fillStyle = glow; g.fillRect(0, 0, S, S);

  // film frame (tilted), golden-hour scene inside, sprocket strips on both sides
  const fw = 760, fh = 820, fy = variant === "word" ? 640 : 700;
  g.save(); g.translate(C, fy); g.rotate(-0.07);
  // film strip body
  rr(g, -fw / 2 - 110, -fh / 2 - 40, fw + 220, fh + 80, 36); g.fillStyle = INK; g.fill();
  for (const sx of [-fw / 2 - 72, fw / 2 + 72]) for (let k = 0; k < 7; k++) {
    rr(g, sx - 22, -fh / 2 + 10 + k * (fh - 40) / 6, 44, 52, 10); g.fillStyle = "#f6e7c4"; g.fill();
  }
  // picture inside: sunset sky + hills
  rr(g, -fw / 2, -fh / 2, fw, fh, 18);
  g.save(); g.clip();
  const sky = g.createLinearGradient(0, -fh / 2, 0, fh / 2);
  sky.addColorStop(0, "#ff8f6b"); sky.addColorStop(0.55, "#ffc46e"); sky.addColorStop(1, "#ffe2a3");
  g.fillStyle = sky; g.fillRect(-fw / 2, -fh / 2, fw, fh);
  g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(fw * 0.22, -fh * 0.12, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#7c5cc4"; g.beginPath(); g.moveTo(-fw / 2, fh * 0.2); g.quadraticCurveTo(-fw * 0.1, fh * 0.02, fw * 0.15, fh * 0.2); g.quadraticCurveTo(fw * 0.35, fh * 0.1, fw / 2, fh * 0.22); g.lineTo(fw / 2, fh / 2); g.lineTo(-fw / 2, fh / 2); g.fill();
  g.fillStyle = "#5a3f9c"; g.beginPath(); g.moveTo(-fw / 2, fh * 0.33); g.quadraticCurveTo(0, fh * 0.2, fw / 2, fh * 0.36); g.lineTo(fw / 2, fh / 2); g.lineTo(-fw / 2, fh / 2); g.fill();
  g.restore();
  g.lineWidth = 16; g.strokeStyle = INK; rr(g, -fw / 2, -fh / 2, fw, fh, 18); g.stroke();
  g.restore();

  // the mascot leans out of the frame: drawn big, clipped at the frame's bottom edge so he stands INSIDE the picture
  const k = 2.35, opts = { mode: "stand", pose: "point", hold: null, side: 1, expr: "wink", seed: 3, light: (-120 * Math.PI) / 180 } as Parameters<typeof bodyFront>[2];
  const mx = C - 300 * k - 40, my = fy - 300 * k - 150;
  g.save(); g.translate(C, fy); g.rotate(-0.07);
  g.beginPath(); g.rect(-S, -S, 2 * S, S + fh / 2 - 8); g.restore();
  g.save(); g.translate(C, fy); g.rotate(-0.07); g.beginPath(); g.rect(-S, -S, 2 * S, S + fh / 2 - 8); g.restore();
  g.save();
  g.translate(C, fy); g.rotate(-0.07); g.beginPath(); g.rect(-S, -S, 2 * S, S + fh / 2 - 8); g.rotate(0.07); g.translate(-C, -fy); g.clip();
  g.setTransform(k, 0, 0, k, mx, my);
  bodyFront(new Pen(g), MASCOT, opts);
  g.restore();
  // giant fountain pen in the raised hand, a fat ink drop falling from the nib
  const hp = handPos(MASCOT, opts).R, hx = mx + hp[0] * k, hy = my + hp[1] * k;
  g.save(); g.translate(hx, hy); g.rotate(-0.38);
  g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = INK;
  rr(g, -38, -330, 76, 300, 34); g.fillStyle = "#2a2e66"; g.fill(); g.stroke();
  rr(g, -44, -60, 88, 70, 14); g.fillStyle = "#f2c14e"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-40, 10); g.lineTo(40, 10); g.lineTo(0, 150); g.closePath(); g.fillStyle = "#ffd76a"; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, 40); g.lineTo(0, 120); g.lineWidth = 9; g.stroke();
  g.fillStyle = "#fff3cf"; g.fillRect(-22, -300, 14, 200);
  g.restore();
  g.save(); g.translate(hx, hy); g.rotate(-0.38); g.translate(0, 205); g.rotate(-0.55);
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(30, -6, 34, 20, 0, 34); g.bezierCurveTo(-34, 20, -30, -6, 0, -46); g.fill();
  g.restore();
  // redraw the frame's bottom border over his legs
  g.save(); g.translate(C, fy); g.rotate(-0.07); g.lineWidth = 16; g.strokeStyle = INK; g.beginPath(); g.moveTo(-fw / 2, fh / 2); g.lineTo(fw / 2, fh / 2); g.stroke(); g.restore();

  // ink splashes (brand motif)
  splat(g, C - 470, fy - 360, 30, 1); splat(g, C + 470, fy + 330, 22, 2); splat(g, C - 430, fy + 420, 14, 3);

  // wordmark
  if (variant === "word") {
    g.save(); g.translate(C, S - 300); g.rotate(-0.03);
    g.font = "800 150px InkFramesFont, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = 30; g.strokeStyle = INK; g.strokeText("INK FRAMES", 0, 0);
    const tg = g.createLinearGradient(0, -90, 0, 90); tg.addColorStop(0, "#fff6dc"); tg.addColorStop(1, "#ffc75a");
    g.fillStyle = tg; g.fillText("INK FRAMES", 0, 0);
    g.restore();
  }
};

export const Pfp: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("pfp"));
  const variant = ((getInputProps() as { variant?: string }).variant) ?? "icon";
  useEffect(() => {
    const ff = new FontFace("InkFramesFont", `url(${staticFile("diwali/fonts/Poppins-ExtraBold.ttf")})`, { weight: "800" });
    ff.load().then((f) => { document.fonts.add(f); }).catch(() => {}).finally(() => {
      draw(ref.current!.getContext("2d")!, variant);
      continueRender(h);
    });
  }, []);
  return (<AbsoluteFill><canvas ref={ref} width={S} height={S} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>);
};
