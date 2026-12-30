// THE QUEEN'S MASTER CHECKS (owner FOUNDATION; read by transit.ts matchStudy and `node scripts/queen-meta.mjs rhyme`).
// Pure geometry on the sets' VIEWS / MARKS / POINTS (no three, no render):
//  - MATCH 1 "cook" (9 -> 10): the cook's face in `tea_frame` and the queen's face in `yard_close`: eyes, mouth and
//    face width within RHYME_TOL (2 %) of the frame.
//  - MATCH 2 "screen" (13b -> 14): the yard camera's rectangle (yard POINTS.rect +- RECT) in `yard_rect` and the hall's
//    cloth screen (hall POINTS.screen +- screenW / screenH) in `hall`: centre and four corners within 2 %.
//  - the key points of every master in % of the frame, and the caption clearance (key action above ACTION_MAX_Y).
//  - the IRIS spots: where the two irises should close and open, measured through the film's own cameras.
import type { V3 } from "./types";
import { screenOf, widthPct, ACTION_MAX_Y, RHYME_TOL } from "./masters";
import type { RhymeRow } from "./masters";
import { SET as yard, RECT } from "./yard";
import { SET as tea } from "./tea";
import { SET as hall, screenW, screenH } from "./cinema";
import { SET as lane } from "./lane";
import { SET as strip } from "./strip";

type Cam0 = { pos: V3; look: V3; fov?: number };
const up = (p: V3, h: number, dx = 0): V3 => [p[0] + dx, p[1] + h, p[2]];
/** eye heights above a mark (m, scale 1): standing, seated (the SIT mark is the seat top), a child standing */
export const EYE = { stand: 1.42, sit: 0.68, kid: 1.02 } as const;
/** the cook's eyes stand 1.39 above his mark (tea.ts EYE); a head is about 0.55 m wide; the mouth 0.2 m below the eyes */
const COOK_EYE = 1.39, HEAD_W = 0.55, MOUTH = 0.2;
export const QUEEN_FACE: V3 = up(yard.MARKS.queen, EYE.sit), COOK_FACE: V3 = up(tea.MARKS.cook, COOK_EYE);

const rowOf = (pair: string, a: string, b: string, A: { x: number; y: number; z: number }, B: { x: number; y: number; z: number }, tol: number): RhymeRow => {
  const d = Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y));
  return { pair, a, b, ax: A.x, ay: A.y, bx: B.x, by: B.y, d, ok: d <= tol && A.z > 0 && B.z > 0 };
};
/** MATCH 1: [the tea-shop camera, the yard camera] */
export const cookPairs = (teaCam: Cam0, yardCam: Cam0, names: [string, string] = ["tea_frame", "yard_close"], tol = RHYME_TOL): RhymeRow[] => {
  const mouthC = up(COOK_FACE, -MOUTH), mouthQ = up(QUEEN_FACE, -MOUTH);
  const wA = widthPct(teaCam, COOK_FACE, HEAD_W), wB = widthPct(yardCam, QUEEN_FACE, HEAD_W);
  return [
    rowOf("eyes", `tea.${names[0]} cook`, `yard.${names[1]} queen`, screenOf(teaCam, COOK_FACE), screenOf(yardCam, QUEEN_FACE), tol),
    rowOf("mouth", `tea.${names[0]} cook`, `yard.${names[1]} queen`, screenOf(teaCam, mouthC), screenOf(yardCam, mouthQ), tol),
    rowOf("face width", `tea.${names[0]} (% wide)`, `yard.${names[1]} (% wide)`, { x: wA, y: 0, z: 1 }, { x: wB, y: 0, z: 1 }, tol),
  ];
};
/** MATCH 2: [the yard camera, the hall camera] */
export const screenPairs = (yardCam: Cam0, hallCam: Cam0, names: [string, string] = ["yard_rect", "hall"], tol = RHYME_TOL): RhymeRow[] => {
  const r = yard.POINTS!.rect, s = hall.POINTS!.screen;
  const corners: [string, number, number][] = [["centre", 0, 0], ["top left", -1, 1], ["top right", 1, 1], ["bottom left", -1, -1], ["bottom right", 1, -1]];
  return corners.map(([n, sx, sy]) => rowOf(`rect ${n}`, `yard.${names[0]} rect`, `hall.${names[1]} screen`,
    screenOf(yardCam, [r[0] + (sx * RECT.w) / 2, r[1] + (sy * RECT.h) / 2, r[2]]), screenOf(hallCam, [s[0] + (sx * screenW) / 2, s[1] + (sy * screenH) / 2, s[2]]), tol));
};
/** the pairs of a match by its shots.ts MATCH_PAIRS kind: cameras [outgoing, incoming] */
export const matchRows = (kind: "cook" | "screen" | undefined, a: Cam0, b: Cam0, names: [string, string], tol = RHYME_TOL): RhymeRow[] =>
  kind === "cook" ? cookPairs(a, b, names, tol) : kind === "screen" ? screenPairs(a, b, names, tol) : [];

// ---------------- the master report ----------------
type SetLike = { VIEWS: Record<string, { pos: V3; look: V3; fov?: number }>; MARKS: Record<string, V3>; POINTS?: Record<string, V3> };
const SETS: Record<string, SetLike> = { yard, lane, tea, hall, strip };
/** the key things of each set: [name, world point, width (m) for a width readout or 0] */
const KEY: Record<string, [string, V3, number][]> = {
  yard: [["queen face", QUEEN_FACE, HEAD_W], ["king face", up(yard.MARKS.king, EYE.sit), 0], ["phalke face", up(yard.MARKS.phalke, EYE.stand), 0],
    ["cameraman face", up(yard.MARKS.cameraman, EYE.stand), 0], ["barber face", up(yard.MARKS.barber, EYE.stand), 0], ["wife face", up(yard.MARKS.wife, EYE.stand), 0],
    ["bench1 face", up(yard.MARKS.bench1, EYE.sit), 0], ["camera", yard.POINTS!.camera, 0], ["rect", yard.POINTS!.rect, 0], ["bubble", yard.POINTS!.bubble, 0], ["sheet", yard.POINTS!.sheet, 0]],
  lane: [["walk0 face", up(lane.MARKS.walk0, EYE.stand), 0], ["walk1 face", up(lane.MARKS.walk1, EYE.stand), HEAD_W], ["wife face", up(lane.MARKS.wife, EYE.stand), 0],
    ["dancer2 face", up(lane.MARKS.dancer2, EYE.stand), 0], ["balcony", lane.POINTS!.balcony, 0], ["restaurant", lane.POINTS!.restaurant, 0], ["cat", lane.MARKS.cat, 0]],
  tea: [["phalke face", up(tea.MARKS.phalke, EYE.sit), HEAD_W], ["cook face", COOK_FACE, HEAD_W], ["cup", tea.POINTS!.cup, 0], ["stove", tea.POINTS!.stove, 0]],
  hall: [["screen", hall.POINTS!.screen, screenW], ["aud2 head", up(hall.MARKS.aud2, EYE.sit), HEAD_W], ["harmonium face", up(hall.MARKS.harmonium, 0.62), 0],
    ["heroine face", up(hall.MARKS.heroine, EYE.stand), 0], ["kidQueen face", up(hall.MARKS.kidQueen, EYE.kid), 0], ["footlights", hall.POINTS!.footlights, 0]],
  strip: [["frameTop", strip.POINTS!.frameTop, 0], ["frameBottom", strip.POINTS!.frameBottom, 0]],
};
/** things that must stay above the caption line in their masters: [set, view, key name] */
const ACTION: [string, string, string][] = [
  ["yard", "yard", "queen face"], ["yard", "yard", "phalke face"], ["yard", "yard", "bench1 face"], ["yard", "yard_rect", "queen face"], ["yard", "yard_close", "queen face"],
  ["lane", "lane", "walk1 face"], ["lane", "lane_balcony", "walk1 face"], ["lane", "lane", "restaurant"], ["lane", "lane_restaurant", "restaurant"],
  ["tea", "tea", "phalke face"], ["tea", "tea", "cup"], ["tea", "tea_frame", "cook face"],
  ["hall", "hall", "screen"], ["hall", "hall", "kidQueen face"], ["hall", "hall_screen", "heroine face"], ["strip", "strip", "frameBottom"],
];
export type QPoint = { set: string; view: string; point: string; x: number; y: number; w?: number };
export type QAction = { set: string; view: string; point: string; y: number; ok: boolean };
export type QReport = { points: QPoint[]; matches: { pair: string; rows: RhymeRow[] }[]; action: QAction[]; problems: string[] };
export const queenReport = (): QReport => {
  const points: QPoint[] = [], problems: string[] = [];
  for (const [set, S] of Object.entries(SETS)) for (const [view, v] of Object.entries(S.VIEWS)) for (const [point, p, w] of KEY[set] ?? []) {
    const q = screenOf(v, p);
    points.push({ set, view, point, x: q.x, y: q.y, ...(w ? { w: widthPct(v, p, w) } : {}) });
  }
  const matches = [
    { pair: "MATCH 1 cook (tea_frame -> yard_close)", rows: cookPairs(tea.VIEWS.tea_frame, yard.VIEWS.yard_close) },
    { pair: "MATCH 2 screen (yard_rect -> hall)", rows: screenPairs(yard.VIEWS.yard_rect, hall.VIEWS.hall) },
  ];
  for (const m of matches) for (const r of m.rows) if (!r.ok) problems.push(`${m.pair}: ${r.pair} is ${r.d.toFixed(2)} % apart (limit ${RHYME_TOL})`);
  const action = ACTION.map(([set, view, point]) => {
    const y = points.find((p) => p.set === set && p.view === view && p.point === point)?.y ?? NaN;
    return { set, view, point, y, ok: y <= ACTION_MAX_Y };
  });
  for (const a of action) if (!a.ok) problems.push(`${a.set}.${a.view} ${a.point} at y ${a.y.toFixed(1)} % (key action stays above ${ACTION_MAX_Y} %)`);
  return { points, matches, action, problems };
};

// ---------------- the iris spots ----------------
/** where each iris should close (on the OUTGOING shot's camera) and open (on the INCOMING one), at the window's centre:
 *  2 closes on the hook's moustache and opens on Phalke at the camera; 20 closes on the schoolboy queen and opens on the
 *  steaming cup. [x, y] as fractions of the frame from the top left (the shots.ts IRIS format). */
export const IRIS_AT: Record<number, { close: V3; open: V3 }> = {
  2: { close: up(QUEEN_FACE, -MOUTH), open: up(yard.MARKS.phalke, EYE.stand) },
  20: { close: up(hall.MARKS.kidQueen, EYE.kid), open: tea.POINTS!.cup },
};
export const irisSpot = (cam: Cam0, p: V3): [number, number] => { const q = screenOf(cam, p); return [+(q.x / 100).toFixed(3), +(q.y / 100).toFixed(3)]; };
