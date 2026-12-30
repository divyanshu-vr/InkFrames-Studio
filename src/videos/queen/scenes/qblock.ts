// THE QUEEN'S PLACEHOLDER BLOCKING (owner FOUNDATION; the scene agents replace every call with the real cast and
// acting). Plain reused cards from rcast.ts standing, sitting or squatting on the sets' MARKS: no acting, no props.
// front(): a front-on card; profile(): a side card facing dir (+1 = screen right). silverRect(): the SILVER rectangle
// (silver.ts) of a world rectangle seen through a shot's own camera (bounding box of its corners, frame fractions).
import type { Stage, CamInfo } from "../cast";
import type { V3, AnySet } from "../sets/types";
import type { Cam } from "../camkit";
import { runKeys } from "../camkit";
import { camTime } from "../transit";
import { screenOf } from "../sets/masters";
import { act, M } from "./kit";
import type { Put } from "./kit";
import { R, courtier, crowd } from "../rcast";

type Who = Put["who"];
type Mode = "stand" | "sit" | "cross" | "squat";
export const front = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, mode: Mode = "stand", s?: number) =>
  act(out, cam, t, { who, p, a: { mode }, idle: "extra", ...(s ? { s } : {}) });
export const profile = (out: Stage, cam: CamInfo, t: number, who: Who, p: V3, dir: 1 | -1, s?: number) =>
  act(out, cam, t, { who, p, a: { sideView: true }, mirror: dir < 0, idle: "extra", ...(s ? { s } : {}) });
/** a mark of a set (throws on a missing name: the MARKS are the contract) */
export const MK = (set: AnySet, name: string): V3 => {
  const p = M(set, name, [NaN, NaN, NaN]);
  if (Number.isNaN(p[0])) throw new Error(`qblock.ts: set "${set}" has no MARK "${name}"`);
  return p;
};
/** the placeholder cast (plain existing cards; CAST builds the real ones in src/videos/queen_cast) */
export const Q = {
  phalke: R.birbal, cook: R.poorMan, queen: R.poorMan, king: R.akbar, cameraman: courtier(0), barber: courtier(1),
  wife: crowd(0, "town"), father: courtier(2), fatherIn: courtier(3), newCook: R.messenger,
  extra: (i: number) => crowd(i, "town"),
};
/** the camera of shot `id` at film frame f from a scene's own keys (with the match pins' re-timing) */
export const camOf = (keys: Parameters<typeof runKeys>[0], id: number, f: number): Cam => runKeys(keys, camTime(id, f));
/** SILVER: the frame-fraction box of a world rectangle (centre c, w x h m, facing +z) through camera `cam` */
export const silverRect = (cam: Cam, c: V3, w: number, h: number): [number, number, number, number] => {
  const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => screenOf(cam, [c[0] + (sx * w) / 2, c[1] + (sy * h) / 2, c[2]]));
  const xs = q.map((p) => p.x / 100), ys = q.map((p) => p.y / 100);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
