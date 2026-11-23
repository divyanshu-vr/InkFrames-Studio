// The film's MASTER FRAMES as numbers (owned by main): where the things that carry the idea sit on screen, and the
// maths to put them there. PURE (types only, no three): the sets import it to place their points, transit.ts and the
// node tools (scripts/birbal-meta.mjs rhyme, scripts/birbal_camstudy.mjs) import it to check them.
//
// VISUAL_PLAN §3: the film is two frames that RHYME. TALL (the courtyard, side-on): ground line at 64 % of the frame
// height, the twig fire at 60 %, the pot's centre at 12 % and 30 % of the frame wide, the lamp dot at 35 % on the
// right. NIGHT (the lake): the bonfire where the fire sits, the full moon where the pot hangs and as wide, the lamp
// dot at the same spot. MATCH 1 (15 -> 16) is a plain dissolve between them.
// Main's decision 2026-11-13: the tiles get their OWN view (lake night_tiles: higher and steeper, no moon). In it only
// the FIRE keeps the rhyme: the bonfire stays at (50 %, 60 %) through the crossfade into the tile view and through
// MATCH 2 (17b -> 18a), a fire match back into TALL.
// Screen positions are in % of the frame: x from the left edge, y from the TOP edge (captions sit at y = 70.5).
import type { View, V3 } from "./types";

/** the rhyme targets (% of the frame; potW = the pot's and the moon's width in % of the frame WIDTH) */
export const RHYME = {
  /** the courtyard's ground line where the cast stands (TALL only) */
  ground: 64,
  fire: [50, 60] as [number, number],
  pot: [50, 12] as [number, number], potW: 30,
  lamp: [82, 35] as [number, number],
};
/** ground-level action must sit above this line (y %, from the top): the captions are centred at 70.5 % */
export const ACTION_MAX_Y = 62;
/** how far apart (in % of the frame) two rhyming points may sit (camkit CALM_LIMITS.rhyme) */
export const RHYME_TOL = 2;
export const ASPECT = 9 / 16;

type Cam0 = { pos: V3; look: V3; fov?: number };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** the camera's axes (forward, right, up), as THREE's lookAt with up +y builds them (no roll in this film) */
export const axes = (c: Cam0) => {
  const F = norm(sub(c.look, c.pos));
  let X = cross(F, [0, 1, 0]);
  const l = Math.hypot(X[0], X[1], X[2]);
  X = l < 1e-6 ? [1, 0, 0] : mul(X, 1 / l);
  return { F, X, Y: cross(X, F), T: Math.tan(((c.fov ?? 40) * Math.PI) / 360) };
};
/** where a world point sits in a framing: x, y in % of the frame (y from the top), z = depth along the view axis (m) */
export const screenOf = (c: Cam0, p: V3): { x: number; y: number; z: number } => {
  const { F, X, Y, T } = axes(c), d = sub(p, c.pos), z = dot(d, F);
  return { x: 50 + (50 * dot(d, X)) / (z * T * ASPECT), y: 50 - (50 * dot(d, Y)) / (z * T), z };
};
/** the world point that sits at screen position [x %, y %] of a framing, `depth` metres along its view axis */
export const atScreen = (c: Cam0, at: readonly [number, number], depth: number): V3 => {
  const { F, X, Y, T } = axes(c);
  return add(c.pos, add(mul(F, depth), add(mul(X, ((at[0] - 50) / 50) * depth * T * ASPECT), mul(Y, ((50 - at[1]) / 50) * depth * T))));
};
/** frame width (m) of a framing at `depth` metres along its view axis */
export const widthAt = (c: Cam0, depth: number) => 2 * depth * axes(c).T * ASPECT;
/** the width in % of the frame width of something `w` metres wide at world point p */
export const widthPct = (c: Cam0, p: V3, w: number) => (100 * w) / widthAt(c, screenOf(c, p).z);
/** a LEVEL, square-on framing looking along -z: the frame is `w` metres wide at the plane z = 0, the frame's centre
 *  is at [cx, cy, 0]; fov picks the lens (the lens distance follows) */
export const levelView = (w: number, cx: number, cy: number, fov = 36): View => {
  const d = w / (2 * Math.tan((fov * Math.PI) / 360) * ASPECT);
  return { pos: [cx, cy, d], look: [cx, cy, 0], fov };
};
/** a framing from `pos`, turned `yaw` deg to the right of -z and pitched `pitch` deg DOWN, look point `dist` m ahead */
export const aimedView = (pos: V3, yaw: number, pitch: number, fov: number, dist = 6): View => {
  const y = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180;
  return { pos, look: add(pos, mul([Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p)], dist)), fov };
};
/** the same framing moved back from world point `pin` by factor k along the line pin -> lens (k < 1 = closer), the
 *  view direction kept: `pin` keeps its screen position (it only changes size), far things keep position AND size.
 *  This is the pull-back that keeps the fire in place (lake VIEWS.night_tiles_close -> night_tiles). */
export const pulledBack = (v: View, pin: V3, k: number): View => {
  const pos = add(pin, mul(sub(v.pos, pin), k));
  return { ...v, pos, look: add(pos, sub(v.look, v.pos)) };
};

// ---------------- the checks ----------------
export type SetLike = { VIEWS: Record<string, View>; MARKS: Record<string, V3>; POINTS?: Record<string, V3> };
export type RhymeRow = { pair: string; a: string; b: string; ax: number; ay: number; bx: number; by: number; d: number; ok: boolean };
/** the three rhyming pairs: [name, courtyard POINT, lake POINT] */
export const RHYME_PAIRS: readonly [string, string, string][] = [["fire / bonfire", "fire", "bonfire"], ["pot / moon", "potHang", "moon"], ["lamp / lamp", "lampWindow", "lampWindow"]];
/** the rhyme of two framings: every pair's screen distance (the larger of dx, dy in % of the frame). only = "fire":
 *  the fire / bonfire pair alone (a fire match). */
export const rhymeOf = (courtyard: SetLike, tall: Cam0, lake: SetLike, night: Cam0, names: [string, string] = ["tall", "night"], tol = RHYME_TOL, only: "rhyme" | "fire" = "rhyme"): RhymeRow[] =>
  RHYME_PAIRS.filter((_p, i) => only === "rhyme" || i === 0).map(([pair, pa, pb]) => {
    const A = screenOf(tall, (courtyard.POINTS ?? {})[pa] ?? [0, 0, 0]), B = screenOf(night, (lake.POINTS ?? {})[pb] ?? [0, 0, 0]);
    const d = Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y));
    return { pair, a: `courtyard.${names[0]} ${pa}`, b: `lake.${names[1]} ${pb}`, ax: A.x, ay: A.y, bx: B.x, by: B.y, d, ok: d <= tol && A.z > 0 && B.z > 0 };
  });
/** the lake's bonfire seen through two of its own framings (the crossfade into the tile view must not move the fire) */
export const fireKeep = (lake: SetLike, a: Cam0, b: Cam0, names: [string, string], tol = RHYME_TOL): RhymeRow => {
  const p = (lake.POINTS ?? {}).bonfire ?? [0, 0, 0], A = screenOf(a, p), B = screenOf(b, p), d = Math.max(Math.abs(A.x - B.x), Math.abs(A.y - B.y));
  return { pair: "bonfire / bonfire", a: `lake.${names[0]} bonfire`, b: `lake.${names[1]} bonfire`, ax: A.x, ay: A.y, bx: B.x, by: B.y, d, ok: d <= tol && A.z > 0 && B.z > 0 };
};
/** ground-level action that must stay clear of the captions: [set, view, POINT or MARK name, metres above it] */
export const ACTION: readonly [string, string, string, number][] = [
  ["courtyard", "tall", "fire", 0], ["courtyard", "tall", "cat", 0], ["courtyard", "tall_arrive", "fire", 0], ["courtyard", "talk", "cat", 0], ["courtyard", "pay", "casket", 0],
  ["lake", "night", "bonfire", 0], ["lake", "night", "threadEnd", 0], ["lake", "night", "poorWater", 1.45], ["lake", "night", "poorWaterNight", 3.6],
  ["lake", "night_tiles", "poorWaterNight", 3.6],
  ["lake", "night_tiles_close", "bonfire", 0], ["lake", "night_tiles_close", "tile1", 0],
  ["lake", "night_tiles", "bonfire", 0], ["lake", "night_tiles", "tile1", 0], ["lake", "night_tiles", "tile4", 0], ["lake", "night_tiles", "tile100", 0], ["lake", "night_tiles", "poorWater", 1.45],
  ["lake", "bank", "casket", 0], ["lake", "bank", "poorWater", 1.45], ["lake", "bank", "emperor", 1.0], ["lake", "bank_push", "poorWater", 1.45],
  ["court", "court", "cushion", 0], ["court", "court", "messenger", 0.9], ["court", "court", "emperor", 0.8],
];
/** the tile view's targets (main's decision): the nearest tile about a quarter of the frame wide when the view opens
 *  (night_tiles_close), every tile of the carpet about 80 x 24 px at 1080 wide when the reveal ends (night_tiles).
 *  With same-size tiles on real ground both cannot be met in full; the check FAILS below these floors. */
export const TILE_TARGET = { nearPct: 25, carpetPx: [80, 24] as [number, number] };
export const TILE_FLOOR = { nearPct: 22, carpetPx: [76, 21] as [number, number] };
export type TileRow = { what: string; view: string; value: string; target: string; ok: boolean };
export type MasterReport = {
  /** every key point of every master view: screen position in % of the frame */
  points: { set: string; view: string; point: string; x: number; y: number; w?: number }[];
  rhyme: RhymeRow[];
  action: { set: string; view: string; point: string; y: number; ok: boolean }[];
  tiles: TileRow[];
  problems: string[];
};
const KEY_POINTS: Record<string, [string, string[]][]> = {
  courtyard: [["tall", ["fire", "potHang", "tripodApex", "lampWindow", "cat", "woodpile", "charpai", "birbal", "emperor"]], ["tall_close", ["fire", "birbal"]], ["tall_arrive", ["fire", "potHang", "emperor", "birbal"]],
    ["talk", ["fire", "cat", "emperor", "birbal", "poorMan"]], ["laugh_cu", ["emperor", "fire"]], ["pay", ["casket", "payEmperor", "payMan", "potHang"]]],
  lake: [["night", ["bonfire", "moon", "lampWindow", "poorWater", "threadEnd", "guard1", "guard2", "guard3"]],
    ["night_lamp", ["lampWindow", "poorWater", "threadEnd"]],
    ["night_tiles_close", ["bonfire", "tile1", "tile4", "guard1"]],
    ["night_tiles", ["bonfire", "tile1", "tile4", "tile100", "guard1", "guard2", "guard3", "poorWater", "threadEnd", "lampWindow"]],
    ["bank", ["casket", "canopy", "emperor", "courtier1", "crowd1", "birbalWatch", "poorBank", "poorWater"]], ["bank_push", ["casket", "emperor", "poorWater"]]],
  court: [["court", ["cushion", "emperor", "courtier1", "courtier4", "messenger", "shaft", "brazier1"]], ["court_push", ["emperor", "courtier1", "courtier2", "courtier3"]]],
};
/** project the key POINTS / MARKS through every master view and check the film's composition rules: the rhyme
 *  (courtyard.tall vs lake.night), the fire match and the fire's hold (lake.night_tiles vs tall, night_tiles_close vs
 *  night), the caption clearance and the tile sizes. sizes: pot / moon diameter (m), tile = [width, depth] (m) along
 *  the tile path whose unit direction on the ground is tileDir [x, z]. */
export const masterReport = (sets: Record<string, SetLike>, sizes: { pot?: number; moon?: number; tile?: [number, number]; tileDir?: [number, number] } = {}): MasterReport => {
  const pt = (s: SetLike, n: string): V3 | undefined => (s.POINTS ?? {})[n] ?? s.MARKS[n];
  const points: MasterReport["points"] = [], problems: string[] = [];
  for (const [set, views] of Object.entries(KEY_POINTS)) for (const [view, names] of views) {
    const S = sets[set], v = S?.VIEWS[view];
    if (!v) { problems.push(`${set} has no VIEW "${view}"`); continue; }
    for (const n of names) {
      const p = pt(S, n);
      if (!p) { problems.push(`${set} has no POINT / MARK "${n}"`); continue; }
      const q = screenOf(v, p), w = n === "potHang" && sizes.pot ? widthPct(v, p, sizes.pot) : n === "moon" && sizes.moon ? widthPct(v, p, sizes.moon) : undefined;
      points.push({ set, view, point: n, x: q.x, y: q.y, ...(w !== undefined ? { w } : {}) });
    }
  }
  const C = sets.courtyard, L = sets.lake, rhyme: RhymeRow[] = [];
  if (C && L && C.VIEWS.tall && L.VIEWS.night) rhyme.push(...rhymeOf(C, C.VIEWS.tall, L, L.VIEWS.night));
  if (C && L && C.VIEWS.tall && L.VIEWS.night_tiles) rhyme.push(...rhymeOf(C, C.VIEWS.tall, L, L.VIEWS.night_tiles, ["tall", "night_tiles"], RHYME_TOL, "fire"));
  if (L && L.VIEWS.night && L.VIEWS.night_tiles_close) rhyme.push(fireKeep(L, L.VIEWS.night, L.VIEWS.night_tiles_close, ["night", "night_tiles_close"]));
  for (const r of rhyme) if (!r.ok) problems.push(`RHYME broken: ${r.a} at ${r.ax.toFixed(1)}, ${r.ay.toFixed(1)} % vs ${r.b} at ${r.bx.toFixed(1)}, ${r.by.toFixed(1)} % (${r.d.toFixed(1)} % apart, limit ${RHYME_TOL})`);
  if (sizes.pot && sizes.moon && C?.VIEWS.tall && L?.VIEWS.night && C.POINTS?.potHang && L.POINTS?.moon) {
    const a = widthPct(C.VIEWS.tall, C.POINTS.potHang, sizes.pot), b = widthPct(L.VIEWS.night, L.POINTS.moon, sizes.moon);
    if (Math.abs(a - b) > RHYME_TOL) problems.push(`RHYME broken: the pot is ${a.toFixed(1)} % of the frame width, the moon ${b.toFixed(1)} %`);
  }
  const action: MasterReport["action"] = [];
  for (const [set, view, name, up] of ACTION) {
    const S = sets[set], v = S?.VIEWS[view], p = S ? pt(S, name) : undefined;
    if (!v || !p) continue;
    const y = screenOf(v, [p[0], p[1] + up, p[2]]).y, ok = y <= ACTION_MAX_Y;
    action.push({ set, view, point: up ? `${name} +${up} m` : name, y, ok });
    if (!ok) problems.push(`CAPTIONS: ${set}.${view} ${name} sits at ${y.toFixed(1)} % of the height (ground-level action must stay above ${ACTION_MAX_Y} %)`);
  }
  // ---- the tile view: how big the tiles are on screen ----
  const tiles: TileRow[] = [];
  const P = L?.POINTS ?? {};
  if (L && sizes.tile && L.VIEWS.night_tiles && L.VIEWS.night_tiles_close && P.tile1 && P.tile4 && P.tile100) {
    const [tw, td] = sizes.tile, u = sizes.tileDir ?? [0, -1], E = L.VIEWS.night_tiles, S0 = L.VIEWS.night_tiles_close;
    const along = (p: V3, k: number): V3 => [p[0] + u[0] * k, p[1], p[2] + u[1] * k];
    const px = (v: Cam0, p: V3) => (tw / widthAt(v, screenOf(v, p).z)) * 1080;
    const near = (100 * tw) / widthAt(S0, screenOf(S0, P.tile1).z);
    const cw = px(E, P.tile100), cwFar = px(E, along(P.tile100, 4.5 * td));
    const ch = ((screenOf(E, along(P.tile100, -5 * td)).y - screenOf(E, along(P.tile100, 5 * td)).y) * 19.2) / 10;
    const wide = (100 * 10 * tw) / widthAt(E, screenOf(E, along(P.tile100, -5 * td)).z);
    const gap14 = screenOf(E, along(P.tile1, td / 2)).y - screenOf(E, along(P.tile4, -td)).y, gap4c = screenOf(E, along(P.tile4, td)).y - screenOf(E, along(P.tile100, -5 * td)).y;
    const row = (what: string, view: string, value: string, target: string, ok: boolean) => { tiles.push({ what, view, value, target, ok }); if (!ok) problems.push(`TILES: ${what} in lake.${view} is ${value} (target ${target})`); };
    row("the nearest tile's width", "night_tiles_close", `${near.toFixed(1)} % of the frame`, `about ${TILE_TARGET.nearPct} %, at least ${TILE_FLOOR.nearPct}`, near >= TILE_FLOOR.nearPct);
    row("a carpet tile (middle row)", "night_tiles", `${cw.toFixed(0)} x ${ch.toFixed(1)} px`, `about ${TILE_TARGET.carpetPx.join(" x ")} px, at least ${TILE_FLOOR.carpetPx.join(" x ")}`, cw >= TILE_FLOOR.carpetPx[0] && ch >= TILE_FLOOR.carpetPx[1]);
    row("a carpet tile's width (far row)", "night_tiles", `${cwFar.toFixed(0)} px`, "at least 64 px", cwFar >= 64);
    row("the carpet's width (near row)", "night_tiles", `${wide.toFixed(0)} % of the frame`, "at most 100 %", wide <= 100);
    row("gap between 1 tile and 4 tiles", "night_tiles", `${gap14.toFixed(1)} % of the height`, "at least 1 %", gap14 >= 1);
    row("gap between 4 tiles and the carpet", "night_tiles", `${gap4c.toFixed(1)} % of the height`, "at least 1.5 %", gap4c >= 1.5);
  }
  return { points, rhyme, action, tiles, problems };
};
