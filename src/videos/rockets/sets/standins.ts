// Preview-only stand-ins: when TughlaqPreview gets the input prop `marks: true` (or a list of mark names), the set
// pushes plain townsfolk cards on its MARKS so framings can be judged with people in them. Never active in the
// film (stage.ts places the real cast there) and never without the prop, so main's previews are unaffected.
// Defensive on purpose: toon / cast exports are looked up at runtime, so a rename by the CHAR agent can only switch
// the stand-ins off, never break the build.
import { getInputProps } from "remotion";
import * as cast from "../cast";
import * as toon from "../toon";
import type { Place, Stage, CamInfo } from "../cast";
import type { SetFrame, V3 } from "./types";

type PersonFn = (cam: CamInfo, who: { i: number; o: unknown; okey: string }, x: number, y: number, z: number, view: { side: boolean; mirror: boolean },
  fo: Record<string, unknown>, so: Record<string, unknown>, scale: number) => Place;
const C = cast as unknown as { person?: PersonFn; blob?: (out: Stage, x: number, y: number, z: number, sc?: number) => void; lidAt?: (t: number, i: number) => number };
const T = toon as unknown as { townsfolk?: (i: number) => unknown; KID?: unknown };

export const standIns = (fr: SetFrame, marks: Record<string, V3>, scales: Record<string, number> = {}) => {
  if (fr.id !== 0) return;
  const want = (getInputProps() as { marks?: boolean | string[] }).marks;
  if (!want || !C.person || !T.townsfolk) return;
  const names = Array.isArray(want) ? want : Object.keys(marks);
  names.forEach((n, i) => {
    const p = marks[n];
    if (!p) return;
    const s = scales[n] ?? (/kid/i.test(n) ? 0.72 : 1);
    const o = s < 0.8 && T.KID ? T.KID : T.townsfolk!(i);
    const blink = C.lidAt ? C.lidAt(fr.t, i) : 0;
    try {
      fr.out.places.push(C.person!(fr.info, { i, o, okey: s < 0.8 ? "kid" : `sf${i % 6}` }, p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", expr: "smile", blink }, {}, s));
      C.blob?.(fr.out, p[0], p[1], p[2], s);
    } catch { /* stand-ins are a preview nicety only */ }
  });
};
