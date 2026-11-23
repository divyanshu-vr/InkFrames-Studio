// Character review sheet: a grid of design cards on a lilac ground (inputProps: page, cols, rows, names filter).
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, getInputProps } from "remotion";
import { Pen } from "./toon";
import { SHEET } from "./sheet";

type P = { page?: number; cols?: number; rows?: number; only?: string[]; bg?: string };
export const CastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("cast sheet"));
  const p = getInputProps() as P;
  const cols = p.cols ?? 5, rows = p.rows ?? 2, page = p.page ?? 0;
  const items = (p.only ? SHEET.filter((s) => p.only!.some((o) => s.name.includes(o))) : SHEET).slice(page * cols * rows, (page + 1) * cols * rows);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d")!;
    g.fillStyle = p.bg ?? "#d9d2ee"; g.fillRect(0, 0, cv.width, cv.height);
    const cw = cv.width / cols, ch = cv.height / rows;
    items.forEach((it, i) => {
      const [w, hh] = it.size ?? [600, 1000], k = Math.min(cw / w, (ch - 40) / hh);
      const x = (i % cols) * cw + (cw - w * k) / 2, y = Math.floor(i / cols) * ch + 4;
      g.setTransform(k, 0, 0, k, x, y);
      it.draw(new Pen(g));
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#241726"; g.font = "bold 26px sans-serif"; g.textAlign = "center";
      g.fillText(it.name, (i % cols) * cw + cw / 2, Math.floor(i / cols) * ch + ch - 10);
    });
    continueRender(h);
  }, []);
  return (<AbsoluteFill style={{ background: "#fff" }}><canvas ref={ref} width={3000} height={2400} style={{ width: "100%", height: "100%" }} /></AbsoluteFill>);
};
