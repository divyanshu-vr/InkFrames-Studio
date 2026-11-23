// Preview-only stand-ins for the lake (owner SETS-LAKE): the foundation's sets/standins.ts with a POSE and a SCALE per
// mark, so a BirbalPreview still with {"marks": true} shows the night master as it is meant to be staged (the guards
// squatting at the fireside marks, the man in the water drawn POOR_NIGHT_SCALE x). Never active in the film (fr.id is
// 0 only in BirbalPreview) and never without the prop. Defensive like the original: toon / cast exports are looked up
// at runtime, so a rename by CAST can only switch the stand-ins off.
import { getInputProps } from "remotion";
import * as cast from "../cast";
import * as toon from "../toon";
import type { Place, Stage, CamInfo } from "../cast";
import type { SetFrame, V3 } from "./types";

type PersonFn = (cam: CamInfo, who: { i: number; o: unknown; okey: string }, x: number, y: number, z: number, view: { side: boolean; mirror: boolean },
  fo: Record<string, unknown>, so: Record<string, unknown>, scale: number) => Place;
const C = cast as unknown as { person?: PersonFn; blob?: (out: Stage, x: number, y: number, z: number, sc?: number) => void; lidAt?: (t: number, i: number) => number };
const T = toon as unknown as { townsfolk?: (i: number) => unknown };
/** a stand-in: the mark's name, its feet, scale (default 1), front pose (default "stand"), no contact blob (in water) */
export type StandIn = { name: string; p: V3; s?: number; mode?: string; noBlob?: boolean };

export const lakeStandIns = (fr: SetFrame, list: StandIn[]) => {
  if (fr.id !== 0) return;
  const want = (getInputProps() as { marks?: boolean | string[] }).marks;
  if (!want || !C.person || !T.townsfolk) return;
  list.forEach((m, i) => {
    if (Array.isArray(want) && !want.includes(m.name)) return;
    const s = m.s ?? 1, blink = C.lidAt ? C.lidAt(fr.t, i) : 0;
    try {
      fr.out.places.push(C.person!(fr.info, { i, o: T.townsfolk!(i), okey: `sf${i % 6}` }, m.p[0], m.p[1], m.p[2], { side: false, mirror: false }, { mode: m.mode ?? "stand", expr: "smile", blink }, {}, s));
      if (!m.noBlob) C.blob?.(fr.out, m.p[0], m.p[1], m.p[2], s);
    } catch { /* stand-ins are a preview nicety only */ }
  });
};
