// Transitions between shots and THE CALM-CAMERA AUDIT (owned by CAMERA-TRANSITIONS). shots.ts says WHAT happens at each
// boundary (cut / cross / time / match / join); this module says HOW, and checks the whole film against the hard limits
// (camkit CALM_LIMITS):
//  - layersAt(f): which shots the two persistent canvases draw (Birbal.tsx) and the overlay's opacity (CURVES). A
//    crossfade is linear over its 8 f on two moving cameras; a time dissolve eases in and out (smooth); a match
//    LINGERS round the half-way mix, where both pictures and the rhyme show.
//  - TIME DISSOLVES (4b->4c, 8->9a, 9a->9b, 19a->19b): the same set and the same framing at two times. The incoming
//    camera IS the outgoing one from before the dissolve to its end, then it eases onto its own keys over `release`
//    frames (registered below for every XKIND "time"; a scene may re-register with other numbers).
//  - THE TWO MATCHES (15->16 and 17b->18a): dissolves between two DIFFERENT sets on held cameras. MATCH 1 is the full
//    rhyme (sets/masters.ts: fire / bonfire, pot / moon, lamp / lamp); MATCH 2 leaves the tile view and is a FIRE match
//    (bonfire / twig fire only): shots.ts MATCH_PAIRS. THE PIN: through each match (and the crossfade into the tile
//    view, shots.ts FIRE_KEEP) both cameras ease to a stop on their framing at the window's centre and start again
//    after it (camTime: a re-timing of the camera only), so the paired points sit EXACTLY on top of each other and
//    the lamp dot does not move at all. matchStudy() projects the pairs through both cameras on every frame of the
//    dissolve: any pair more than CALM_LIMITS.rhyme % of the frame apart, or a pinned pair that moves more than
//    PIN_STILL %, is a breach.
//  - ORDERED ARRIVAL (the matches): layer.mask lets the incoming picture arrive in parts, each a soft disc on a
//    rhyme point with its own curve: MATCH 1 = the fire swells into the bonfire, then the pot brightens into the moon,
//    then the courtyard becomes the lake. The composer draws it with layerStyle(layer) (a CSS mask on the overlay
//    canvas's wrapper); a composer that only reads layer.alpha shows the plain (linger) dissolve.
//  - STAGED TIME DISSOLVES (19a->19b, the today dissolve): the era changes in order: the sky and the light first, then
//    the walls, then the props and the people; the pot and the fire spot never move. layersAt(f, { staged: true })
//    returns layers with `as` = { light, stage, dress }: two canvases take turns (in, out, in) so that each step is a
//    clean dissolve in which ONE group changes. What each side must do to draw a layer `l`:
//      composer (Birbal.tsx)  layersAt(f, { staged: true }); per canvas: <ShotView id={l.id} as={l.as} style={layerStyle(l)}>;
//                             Inner: usePost(l.as?.light ?? shot.light) and world.update(id, f, cam, scene, l.as).
//      world.ts               update(id, f, cam, scene, as?): light = as?.light ?? shot.light; the staging is
//                             stage(shotById(as?.stage ?? id), ...); SetFrame.dress = as?.dress (camera, sun: as today).
//      sets/types.ts          SetFrame.dress?: Partial<Record<"walls" | "props", LightName>>.
//      the set                dresses each group by `fr.dress?.<group> ?? fr.light` instead of `fr.light` alone
//                             (the courtyard: period vs today for "walls" and for "props"; glows() likewise).
//    Until all of that is in, the plain dissolve plays (layersAt(f) without the option): nothing breaks.
//  - auditCuts(): every hard cut of the film (shot boundaries that are neither a dissolve nor a join, camera keys with
//    cut: true, hidden camera jumps). It THROWS above CALM_LIMITS.cuts (4) and when the match count is not within
//    CALM_LIMITS.matches (2): story.ts calls it at module load, so a broken film cannot render.
//  - calmStudy(): the camera of every frame measured the way scripts/study_motion.py measures a render (camkit
//    camFlow), per shot, with every breach of the limits named by shot and frame. scripts/queen_camstudy.mjs prints
//    it and exits non-zero on a breach.
//  - FOREGROUND: foreground({...}) registers a near-lens framing object that world.ts shows on its frames.
import * as THREE from "three";
import { SHOTS, XFADE, XKIND, JOIN, MATCHES, MATCH_PAIRS, FIRE_KEEP, REVEALS, IRIS, isJoin, inKind, runOf } from "./shots";
import type { ShotDef } from "./shots";
import type { V3 } from "./sets/types";
import type { LightName } from "./lights";
import type { Kit } from "./build";
import { kitClone } from "./build";
import { SET_MODULES } from "./sets/index";
import { screenOf } from "./sets/masters";
import { matchRows } from "./sets/qmasters";
import type { RhymeRow } from "./sets/masters";
import { Cam, CALM_LIMITS, camFlow, mixCam, screenMotion, ORBITS, PANS, project } from "./camkit";
import { glide, smooth, clamp01 } from "./timing";

/** a camera jump bigger than this (px at 1080 x 1920 between two frames) is a cut, even inside a shot or across a join */
export const CUT_PX = 600;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
const idxOf = (id: number) => SHOTS.findIndex((s) => s.id === id);

export type Layer = {
  /** the shot this canvas draws (its camera, and its staging unless `as` says otherwise) */
  id: number;
  /** opacity of the layer (the base layer is 1): a composer that reads nothing else gets a correct plain dissolve */
  alpha: number;
  /** ORDERED ARRIVAL (the matches): the layer drawn through a soft mask instead of `alpha` alone. Apply it with
   *  layerStyle(layer) (a CSS mask: opacity 1, mask = the union of `base` everywhere and each spot's disc). */
  mask?: LayerMask;
  /** STAGED TIME DISSOLVE (layersAt(f, { staged: true }) only): what this canvas draws instead of its plain shot */
  as?: LayerAs;
  /** SILENT-FILM IRIS (XKIND "iris"): the layer shows only inside a circle at x, y (% of the frame, y from the top) of
   *  radius r (px of the 1080 x 1920 frame) with a `soft` px edge; r 0 = nothing (the composer's black shows) */
  iris?: { x: number; y: number; r: number; soft: number };
};
/** a soft disc of the incoming picture that arrives on its own curve: centre x, y in % of the frame (y from the top),
 *  r = the fully-shown radius and soft = the feather beyond it, in px of a 1080 x 1920 frame, a = its opacity 0..1 */
export type Spot = { x: number; y: number; r: number; soft: number; a: number };
export type LayerMask = { base: number; spots: Spot[] };
/** the set groups a staged time dissolve changes one after the other (the set dresses each by a light's name) */
export type DressGroup = "walls" | "props";
/** what changes era in a staged time dissolve: the light (with its sky), a set group, or the people (the staging) */
export type EraGroup = "light" | DressGroup | "people";
/** a canvas in a staged time dissolve: lit by `light`, staged as shot `stage` (its actors and their acting), and each
 *  set group dressed as it is under the light named in `dress` (the courtyard: walls / props in cy_blue = period, in
 *  cy_today = today). See "STAGED TIME DISSOLVES" in the header for what the composer, world.ts and the set do. */
export type LayerAs = { light: LightName; stage: number; dress: Record<DressGroup, LightName> };

// ---------------- dissolves that carry the camera ----------------
/** opacity curves of the incoming layer over its window (u: 0..1). linear: the crossfades (8 f on moving cameras, the
 *  rockets method); smooth: the time dissolves (a light change eases in and out); glide: softer still; linger: the
 *  matches: in quickly, then it LINGERS round the half-way mix (both pictures, the rhyme visible) before it completes:
 *  u + k sin(2 pi u) / (2 pi), slope 1.5 at the ends and 0.5 in the middle (k = 0.5). */
export const CURVES = {
  linear: (u: number) => clamp01(u),
  smooth: (u: number) => smooth(u),
  glide: (u: number) => glide(u),
  linger: (u: number) => { const x = clamp01(u); return x + (0.5 * Math.sin(2 * Math.PI * x)) / (2 * Math.PI); },
};
export type CurveName = keyof typeof CURVES;
export type MatchKind = "time" | "rhyme";
/** a spot of an ordered match: the incoming set's POINT it sits on, its radius and feather (px at 1080 wide), and the
 *  part of the window (u from .. to, 0..1) over which it fades in (glide) */
export type SpotSpec = { point: string; r: number; soft: number; from: number; to: number };
/** one step of a staged time dissolve: the groups that change era in it and its share of the window */
export type EraStep = { groups: EraGroup[]; share: number };
export type MatchSpec = {
  /** time: same set, same framing, another time (the incoming camera is the outgoing one); rhyme: two sets, two
   *  cameras that already agree (nothing is solved: the cameras are pinned through it and the audit checks the pairs) */
  kind: MatchKind;
  /** time: frames after the dissolve over which the incoming camera eases from the lock onto its own keys (default 14;
   *  0 when both shots run the same camera function, which is what the scenes do) */
  release?: number;
  /** opacity curve of the incoming layer (default: time "smooth", rhyme "linger") */
  curve?: CurveName;
  /** rhyme: ORDERED ARRIVAL. These parts of the incoming picture arrive first, each on its own stretch of the window
   *  (layer.mask); `base` = the stretch over which the rest arrives. A composer without masks shows the plain `curve`. */
  spots?: SpotSpec[]; base?: [number, number];
  /** time: a STAGED dissolve, the era changing group by group (layersAt(f, { staged: true }); see the header) */
  steps?: EraStep[];
};
export const MATCH: Record<number, MatchSpec> = {};
/** register how the dissolve INTO shot `id` carries the camera and its picture (every "time" and "match" entry of
 *  shots.ts XKIND is registered below; a scene module may re-call it at load time with its own numbers) */
export const matchInto = (id: number, spec: MatchSpec) => { MATCH[id] = spec; return spec; };
for (const [id, k] of Object.entries(XKIND)) if (k === "time") matchInto(Number(id), { kind: "time", curve: "smooth" }); else if (k === "match") matchInto(Number(id), { kind: "rhyme", curve: "linger" });
// (The Queen: both matches are plain linger dissolves on pinned cameras; the time dissolves are plain smooth ones.)

/** the dissolve window into shot index k: [a0, a1) (frames), as layersAt draws it */
const windowOf = (k: number) => {
  const s = SHOTS[k], x = XFADE[s.id];
  return x ? { s, x, a0: s.a - x / 2, a1: s.a + x / 2 } : null;
};

// ---------------- the pin: both cameras of a match ease to a stop through it ----------------
/** the pin of a match (and of a crossfade that keeps a point in place): through the dissolve window (plus `hold`
 *  frames: default 1 each side) both cameras stand EXACTLY on their framing at the window's centre (the incoming
 *  shot's first frame, where the scenes anchor their holds on the masters), so the rhyme points, the lamp dot above
 *  all, sit still and on top of each other. Each camera eases into the stop over `ease` frames and makes the time up
 *  over the `catch` frames before it (a creep briefly about 1.6x its rate), so outside ease + catch the scenes'
 *  cameras run exactly on their own keys. It re-times the camera only (never the acting): cam(f) = raw(c + tau(f - c)),
 *  tau flat across the window, identity beyond the reach. */
export type PinSpec = { hold?: number; ease: number; catch: number };
export const PIN: Record<number, PinSpec> = {};
type PinData = { c: number; h: number; E: number; K: number; reach: number; vp: number; ids: Set<number> };
const pinCache = new Map<number, PinData>();
/** pin the cameras through the dissolve INTO shot `id` (false: no pin). Registered for both matches and FIRE_KEEP. */
export const pinInto = (id: number, spec: PinSpec | false) => { if (spec) PIN[id] = spec; else delete PIN[id]; pinCache.clear(); return spec; };
const pinOf = (id: number): PinData | null => {
  const hit = pinCache.get(id);
  if (hit) return hit;
  const k = idxOf(id), sp = PIN[id], x = XFADE[id];
  if (k <= 0 || !sp || !x) return null;
  const h = Math.ceil(x / 2) + (sp.hold ?? 1), E = Math.max(1, sp.ease), K = Math.max(1, sp.catch);
  // peak speed of the catch-up (x the scene's own rate), so that tau(h + E + K) = h + E + K
  const vp = (2 * h + 2 * E + K) / (E + K);
  const p: PinData = { c: SHOTS[k].a, h, E, K, reach: h + E + K, vp, ids: new Set([...runOf(SHOTS[k - 1].id), ...runOf(id)].map((s) => s.id)) };
  pinCache.set(id, p);
  return p;
};
for (const id of [...MATCHES, ...FIRE_KEEP]) pinInto(id, { ease: 8, catch: 30 });
/** the integral of glide over [0, u] */
const G = (u: number) => { const x = clamp01(u); return x * x * x * x * (x * (x - 3) + 2.5); };
/** the camera time of a pinned camera, x frames from the centre: 0 across the stop, then an eased start, the
 *  catch-up, identity beyond the reach (odd in x) */
const pinTau = (x: number, p: PinData) => {
  const a = Math.abs(x), { h, E, K, vp } = p;
  let t: number;
  if (a <= h) t = 0;
  else if (a <= h + E) t = vp * E * G((a - h) / E);
  else if (a <= h + E + K) { const w = (a - h - E) / K; t = (vp * E) / 2 + K * (vp * w + (1 - vp) * G(w)); }
  else t = a;
  return Math.sign(x) * t;
};
/** the frame shot `id`'s camera is evaluated at, at film frame f (f itself unless a pin reaches it) */
export const camTime = (id: number, f: number) => {
  for (const pid of Object.keys(PIN)) {
    const p = pinOf(Number(pid));
    if (p && p.ids.has(id) && Math.abs(f - p.c) < p.reach) return p.c + pinTau(f - p.c, p);
  }
  return f;
};

/** frames before a time dissolve where the incoming camera is already locked (sight lines read 8 f early) */
const PRE_LOCK = 10;
/** The camera of shot `id` at frame f with the dissolves applied (story.ts camAt = matchCam(id, f, rawCam)): through a
 *  TIME dissolve the incoming lens is the outgoing one, then it eases onto its own keys; through a MATCH (and the
 *  crossfade into the tile view) both lenses are pinned (camTime). Pure. */
export const matchCam = (id: number, f: number, raw: (id: number, f: number) => Cam): Cam => {
  const c = raw(id, camTime(id, f)), k = idxOf(id);
  if (k <= 0) return c;
  const m = MATCH[id], w = windowOf(k);
  if (!m || !w || m.kind !== "time") return c;
  const rel = Math.max(1, m.release ?? 14);
  if (f < w.a0 - PRE_LOCK || f >= w.a1 + rel) return c;
  const A = matchCam(SHOTS[k - 1].id, f, raw), wt = f < w.a1 ? 1 : 1 - glide((f - w.a1) / rel);
  return mixCam(c, { ...c, pos: A.pos, look: A.look, fov: A.fov, roll: A.roll }, wt, "line");
};

// ---------------- what the two canvases draw ----------------
type CamAt = (id: number, f: number) => Cam;
/** the film's camera (story.ts camAt), handed over at load by auditCuts: the ordered matches place their spots with it */
let CAMERA: CamAt | null = null;
export const bindCamera = (camAt: CamAt) => { CAMERA = camAt; };
/** the soft mask of an ordered match at frame f (u = 0..1 through its window) */
const maskOf = (B: ShotDef, m: MatchSpec, u: number, f: number): LayerMask | undefined => {
  if (!CAMERA || !m.spots?.length) return undefined;
  const cam = CAMERA(B.id, f), pts = SET_MODULES[B.set].POINTS ?? {}, b = m.base ?? [0, 1];
  const spots: Spot[] = [];
  for (const s of m.spots) {
    const p = pts[s.point];
    if (!p) continue;
    const q = screenOf(cam, p);
    if (q.z <= 0) continue;
    spots.push({ x: q.x, y: q.y, r: s.r, soft: s.soft, a: glide((u - s.from) / Math.max(1e-6, s.to - s.from)) });
  }
  return { base: glide((u - b[0]) / Math.max(1e-6, b[1] - b[0])), spots };
};
/** a staged time dissolve: the state after the first n steps (the groups changed so far wear the incoming shot's era) */
const eraState = (A: ShotDef, B: ShotDef, steps: readonly EraStep[], n: number) => {
  const done = new Set(steps.slice(0, n).flatMap((s) => s.groups)), pick = (g: EraGroup) => (done.has(g) ? B : A);
  const as: LayerAs = { light: pick("light").light, stage: pick("people").id, dress: { walls: pick("walls").light, props: pick("props").light } };
  return { id: as.stage, as };
};
/** the canvases of a staged time dissolve at u (0..1 through its window). Two canvases show three or more states by
 *  taking turns: step 1 fades the overlay IN over the base, step 2 fades it OUT over a base that has moved on (while
 *  it was covered), step 3 fades it in again, ... So each step is a clean dissolve in which ONE group changes. */
const stagedLayers = (A: ShotDef, B: ShotDef, steps: readonly EraStep[], u: number): Layer[] => {
  const tot = steps.reduce((s, x) => s + Math.max(0, x.share), 0) || 1;
  let s0 = 0, k = 0;
  for (; k < steps.length - 1; k++) { const s1 = s0 + Math.max(0, steps[k].share) / tot; if (u < s1) break; s0 = s1; }
  const v = smooth((u - s0) / Math.max(1e-6, Math.max(0, steps[k].share) / tot));
  const lo = eraState(A, B, steps, k), hi = eraState(A, B, steps, k + 1);
  return k % 2 === 0 ? [{ ...lo, alpha: 1 }, { ...hi, alpha: v }] : [{ ...hi, alpha: 1 }, { ...lo, alpha: 1 - v }];
};
/** THE IRIS (10 + 10 f for a 20 f window): the outgoing picture closes in a circle round IRIS[id].close to black (its
 *  last closing frame is fully black), then the incoming one opens from IRIS[id].open. The radius eases (smooth) from
 *  the farthest corner to 0 and back; the edge is IRIS_SOFT px. Not a hard cut: the window is a dissolve window. */
export const IRIS_SOFT = 2.5;
/** the iris ring: the last IRIS_RING px inside the soft edge (at most a third of the radius) darken to IRIS_RING_A */
export const IRIS_RING = 22, IRIS_RING_A = 0.8;
/** [where the ring starts, where the soft edge starts] for an iris of radius r px */
const irisRing = (r: number, soft: number): [number, number] => { const r1 = Math.max(0, r - soft); return [Math.max(0, r1 - Math.min(IRIS_RING, r / 3)), r1]; };
const irisR = (x: number, y: number) => Math.max(...[[0, 0], [1080, 0], [0, 1920], [1080, 1920]].map(([cx, cy]) => Math.hypot(cx - (x / 100) * 1080, cy - (y / 100) * 1920))) + IRIS_SOFT;
const irisLayers = (A: ShotDef, B: ShotDef, i: number, x: number): Layer[] => {
  const half = x / 2, spot = IRIS[B.id] ?? { close: [0.5, 0.5], open: [0.5, 0.5] };
  if (i < half) {
    const cx = spot.close[0] * 100, cy = spot.close[1] * 100, u = (i + 1) / half;
    return [{ id: A.id, alpha: 1, iris: { x: cx, y: cy, r: irisR(cx, cy) * (1 - smooth(u)), soft: IRIS_SOFT } }, { id: B.id, alpha: 0 }];
  }
  const ox = spot.open[0] * 100, oy = spot.open[1] * 100, u = (i - half + 1) / half;
  return [{ id: A.id, alpha: 0 }, { id: B.id, alpha: 1, iris: { x: ox, y: oy, r: irisR(ox, oy) * smooth(u), soft: IRIS_SOFT } }];
};
/** layers to draw at frame f: the base shot (opaque), plus the next shot fading in during a dissolve.
 *  o.staged: the composer, world.ts and the sets understand LayerAs (see the header): a time dissolve with `steps`
 *  is then drawn group by group. Without it every dissolve is a plain one (what the film does today). */
export const layersAt = (f: number, o: { staged?: boolean } = {}): Layer[] => {
  for (let k = 1; k < SHOTS.length; k++) {
    const w = windowOf(k);
    if (w && f >= w.a0 && f < w.a1) {
      const u = (f - w.a0 + 1) / (w.x + 1), m = MATCH[w.s.id], A = SHOTS[k - 1], B = w.s;
      if (XKIND[B.id] === "iris") return irisLayers(A, B, f - w.a0, w.x);
      if (o.staged && m?.kind === "time" && m.steps?.length) return stagedLayers(A, B, m.steps, u);
      const over: Layer = { id: B.id, alpha: CURVES[m ? m.curve ?? (m.kind === "rhyme" ? "linger" : "smooth") : "linear"](u) };
      const mask = m?.kind === "rhyme" ? maskOf(B, m, u, f) : undefined;
      if (mask) over.mask = mask;
      return [{ id: A.id, alpha: 1 }, over];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** the CSS a composer puts on a layer's canvas wrapper: { opacity } for a plain layer; for an ordered match, opacity 1
 *  and a mask (mask layers composite as a union, the CSS default): the base alpha everywhere plus each spot's disc.
 *  Sizes are px of the 1080 x 1920 composition (the canvases' CSS size at any render scale). */
export const layerStyle = (l: Layer): { opacity: number; WebkitMaskImage?: string; maskImage?: string } => {
  if (l.iris) {
    const { x, y, r, soft } = l.iris;
    if (r <= 0.01 || l.alpha <= 0) return { opacity: 0 };
    // a clean soft edge (soft px) and, inside it, the faint dark ring of the iris blades (irisRing)
    const [r0, r1] = irisRing(r, soft);
    const img = `radial-gradient(circle at ${x.toFixed(2)}% ${y.toFixed(2)}%, rgba(0,0,0,1) ${r0.toFixed(1)}px, rgba(0,0,0,${IRIS_RING_A}) ${r1.toFixed(1)}px, rgba(0,0,0,0) ${r.toFixed(1)}px)`;
    return { opacity: l.alpha, WebkitMaskImage: img, maskImage: img };
  }
  if (!l.mask) return { opacity: l.alpha };
  const g = (a: number) => `rgba(0,0,0,${clamp01(a).toFixed(4)})`;
  const img = [
    ...l.mask.spots.filter((s) => s.a > 0.0005).map((s) => `radial-gradient(circle at ${s.x.toFixed(2)}% ${s.y.toFixed(2)}%, ${g(s.a)} ${s.r.toFixed(1)}px, ${g(0)} ${(s.r + s.soft).toFixed(1)}px)`),
    `linear-gradient(${g(l.mask.base)}, ${g(l.mask.base)})`,
  ].join(", ");
  return { opacity: 1, WebkitMaskImage: img, maskImage: img };
};
/** the effective opacity of a layer at a point of the frame (x, y in %): what layerStyle's mask shows there (QA, stills
 *  and mock-ups) */
export const layerAlphaAt = (l: Layer, x: number, y: number): number => {
  if (l.iris) {
    const { r, soft } = l.iris, d = Math.hypot(((x - l.iris.x) / 100) * 1080, ((y - l.iris.y) / 100) * 1920), [r0, r1] = irisRing(r, soft);
    return l.alpha * (d <= r0 ? 1 : d >= r ? 0 : d <= r1 ? 1 - (1 - IRIS_RING_A) * (d - r0) / Math.max(1e-6, r1 - r0) : IRIS_RING_A * (r - d) / Math.max(1e-6, r - r1));
  }
  if (!l.mask) return l.alpha;
  let a = clamp01(l.mask.base);
  for (const s of l.mask.spots) {
    const d = Math.hypot(((x - s.x) / 100) * 1080, ((y - s.y) / 100) * 1920), k = d <= s.r ? 1 : d >= s.r + s.soft ? 0 : 1 - (d - s.r) / s.soft;
    a = a + s.a * k * (1 - a);
  }
  return a;
};

// ---------------- the cut and match counters (they throw) ----------------
let audited: number[] | null = null;
/** hard-cut frames of the film: shot boundaries that are neither a dissolve nor a join, camera keys with cut: true,
 *  and (with camAt) any camera jump > CUT_PX inside a shot or across a join. THROWS when there are more than
 *  CALM_LIMITS.cuts, and when shots.ts lists more than CALM_LIMITS.matches match dissolves. */
export const auditCuts = (cams: Record<number, readonly { f: number; cut?: boolean }[]>, camAt?: CamAt): number[] => {
  if (camAt) bindCamera(camAt);
  if (audited) return audited;
  const why = new Map<number, string>();
  for (const s of SHOTS.slice(1)) if (!XFADE[s.id] && !isJoin(s.id)) why.set(s.a, `shot ${s.label} starts without a dissolve`);
  for (const [id, keys] of Object.entries(cams)) for (const k of keys.slice(1)) if (k.cut) why.set(k.f, `shot ${id}: a camera key with cut: true (cuts belong at shot boundaries)`);
  if (camAt) {
    for (let i = 0; i < SHOTS.length; i++) {
      const s = SHOTS[i];
      // a join is measured across its boundary too: the last frame of the shot before it against its first
      let prev = i > 0 && isJoin(s.id) ? camAt(SHOTS[i - 1].id, s.a - 1) : camAt(s.id, s.a);
      for (let f = i > 0 && isJoin(s.id) ? s.a : s.a + 1; f < s.b; f++) {
        const c = camAt(s.id, f);
        if (screenMotion(prev, c) > CUT_PX && !why.has(f)) why.set(f, `shot ${s.label}: the camera jumps at frame ${f}${f === s.a ? " (a JOIN must continue the camera of the shot before it)" : ""}`);
        prev = c;
      }
    }
  }
  const cuts = [...why.keys()].sort((a, b) => a - b);
  const list = cuts.map((f) => `${f} (${why.get(f)})`).join(", ");
  if (cuts.length > CALM_LIMITS.cuts) throw new Error(`transit.ts: OVER THE CUT BUDGET: ${cuts.length} hard cuts, the limit is ${CALM_LIMITS.cuts} (2 planned: into the lane and into the strip): ${list}`);
  if (MATCHES.length > CALM_LIMITS.matches) throw new Error(`transit.ts: ${MATCHES.length} match dissolves (into shots ${MATCHES.join(", ")}), the limit is ${CALM_LIMITS.matches}`);
  audited = cuts;
  return cuts;
};

// ---------------- the rhyme of the two matches ----------------
/** the largest screen move (% of the frame, either axis, either side) of any pair between two frames' rows */
const movedSince = (a: RhymeRow[], b: RhymeRow[]) => Math.max(0, ...b.map((r, i) => Math.max(Math.abs(r.ax - a[i].ax), Math.abs(r.ay - a[i].ay), Math.abs(r.bx - a[i].bx), Math.abs(r.by - a[i].by))));
/** a pinned dissolve's points may move at most this much (% of the frame) between its first and last frame */
export const PIN_STILL = 0.05;
export type MatchRow = { into: string; from: string; f: number; rows: RhymeRow[]; worst: number;
  /** pinned dissolves: how far (% of the frame) the paired points have moved since the window's first frame */
  moved?: number };
/** the two matches, frame by frame through each dissolve: the pairs of its MATCH_PAIRS kind (sets/qmasters.ts: "cook"
 *  = the cook's face vs the queen's, "screen" = the camera's rectangle vs the hall's cloth screen) projected through
 *  the outgoing and the incoming shot's cameras */
export const matchStudy = (camAt: CamAt): MatchRow[] => {
  const out: MatchRow[] = [];
  for (const id of MATCHES) {
    const k = idxOf(id), w = windowOf(k);
    if (k <= 0 || !w) continue;
    const A = SHOTS[k - 1], B = SHOTS[k], kind = MATCH_PAIRS[id];
    if (!kind) { out.push({ into: B.label, from: A.label, f: B.a, rows: [], worst: Infinity }); continue; }
    let first: RhymeRow[] | null = null;
    for (let f = Math.ceil(w.a0); f < w.a1; f++) {
      const rows = matchRows(kind, camAt(A.id, f), camAt(B.id, f), [`shot ${A.label}`, `shot ${B.label}`], CALM_LIMITS.rhyme);
      first ??= rows;
      out.push({ into: B.label, from: A.label, f, rows, worst: Math.max(...rows.map((r) => r.d)), moved: movedSince(first, rows) });
    }
  }
  return out;
};

// ---------------- the calm study ----------------
export type CalmRow = { f: number; id: number; label: string; cut: boolean; diss: boolean; speed: number; zoom: number; roll: number; orbit?: boolean };
/** the orbit, measured on its pivot: turn (deg), peak angular speed (deg/f), the pivot's fastest screen motion (px/f), its
 *  widest stray off the line between its end spots (% of the frame width), easeEnd (end speed / peak), and the background
 *  speed (camFlow px/f, reported only: an orbit sweeps the set by design) */
export type OrbitRow = { f0: number; f1: number; shots: string; turnDeg: number; peakDeg: number; pivotPx: number; wander: number; easeEnd: number; bgPeak: number; breaches: string[] };
/** a pan's own window: p90 / peak speed (px/f) and peak zoom (%/f) */
export type PanRow = { f0: number; f1: number; shots: string; p90: number; max: number; zoomMax: number };
export type CalmShot = { shot: ShotDef; in: string; frames: number; moving: number; med: number; p90: number; max: number; zoomMed: number; zoomMax: number; zoomLimit: number; breaches: string[] };
export type CalmStudy = {
  rows: CalmRow[]; shots: CalmShot[];
  film: { frames: number; movingPct: number; speedMed: number; speedP90: number; speedMax: number; zoomMed: number; zoomP90: number; zoomMax: number; rollMax: number };
  cuts: number[]; matches: MatchRow[]; orbits: OrbitRow[]; pans: PanRow[];
  /** every breach of CALM_LIMITS, most serious first; empty = the film passes */
  breaches: string[];
};
const pct = (a: number[], p: number) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), i = ((s.length - 1) * p) / 100, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
/** Measure the camera of every frame of the film as scripts/study_motion.py would measure a render (camkit camFlow:
 *  px per frame at 1080 wide, zoom %/f, roll deg/f, on the plane at `depthK` x the look distance), per layer, and
 *  check every limit. Speed and zoom of a frame = the worst visible layer (a move cannot hide inside a dissolve).
 *  Pure; ~1 s for the film. */
export const calmStudy = (camAt: CamAt, cams: Record<number, readonly { f: number; cut?: boolean }[]> = {}, depthK?: number): CalmStudy => {
  const total = SHOTS[SHOTS.length - 1].b, L = CALM_LIMITS, breaches: string[] = [];
  let cuts: number[] = [];
  try { cuts = auditCuts(cams, camAt); } catch (e) { breaches.push(String((e as Error).message)); }
  const cutSet = new Set(SHOTS.slice(1).filter((s) => !XFADE[s.id] && !isJoin(s.id)).map((s) => s.a));
  const rows: CalmRow[] = [];
  const byShot = new Map<number, { sp: number[]; zm: number[]; rl: number[]; br: string[] }>(SHOTS.map((s) => [s.id, { sp: [], zm: [], rl: [], br: [] }]));
  for (let f = 1; f < total; f++) {
    const base = shotAt(f);
    if (cutSet.has(f)) { rows.push({ f, id: base.id, label: base.label, cut: true, diss: false, speed: 0, zoom: 0, roll: 0 }); continue; }
    const layers = layersAt(f), orb = ORBITS.some((o) => f > o.f0 && f <= o.f1);
    let speed = 0, zoom = 0, roll = 0;
    // an orbit frame: only the exact no-roll rule here; the orbit is judged on its pivot below (its own rows)
    if (orb) {
      for (const l of layers) if (Math.abs(camAt(l.id, f).roll) > 1e-4) byShot.get(l.id)!.br.push(`shot ${SHOTS[idxOf(l.id)].label} frame ${f}: the orbit camera rolls (this film has no roll)`);
      for (const l of layers) { const s = SHOTS[idxOf(l.id)], prevId = f === s.a && isJoin(s.id) ? SHOTS[idxOf(s.id) - 1].id : l.id; speed = Math.max(speed, camFlow(camAt(prevId, f - 1), camAt(l.id, f), depthK).speed); }
      rows.push({ f, id: base.id, label: base.label, cut: false, diss: layers.length > 1, speed, zoom: 0, roll: 0, orbit: true });
      continue;
    }
    for (const l of layers) {
      const s = SHOTS[idxOf(l.id)];
      // the camera this layer showed one frame ago: its own, or (first frame after a JOIN) the shot it continues
      const prevId = f === s.a && isJoin(s.id) ? SHOTS[idxOf(s.id) - 1].id : l.id;
      const q = camFlow(camAt(prevId, f - 1), camAt(l.id, f), depthK), rec = byShot.get(l.id)!;
      const zl = REVEALS.includes(l.id) ? L.zoomReveal : L.zoom;
      // a layer is measured inside its own shot and through the dissolves it takes part in
      rec.sp.push(q.speed); rec.zm.push(Math.abs(q.zoom)); rec.rl.push(Math.abs(q.roll));
      if (q.speed > L.peak) rec.br.push(`shot ${s.label} frame ${f}: camera speed ${q.speed.toFixed(1)} px/f (limit ${L.peak})`);
      if (Math.abs(q.zoom) > zl) rec.br.push(`shot ${s.label} frame ${f}: zoom ${q.zoom.toFixed(2)} %/f (limit ${zl}${zl === L.zoomReveal ? ", a reveal shot" : ""})`);
      if (Math.abs(q.roll) > L.roll || Math.abs(camAt(l.id, f).roll) > 1e-4) rec.br.push(`shot ${s.label} frame ${f}: the camera rolls (this film has no roll)`);
      speed = Math.max(speed, q.speed); if (Math.abs(q.zoom) > Math.abs(zoom)) zoom = q.zoom; roll = Math.max(roll, Math.abs(q.roll));
    }
    rows.push({ f, id: base.id, label: base.label, cut: false, diss: layers.length > 1, speed, zoom, roll });
  }
  const shots: CalmShot[] = SHOTS.map((s) => {
    const r = byShot.get(s.id)!, mv = r.sp.filter((v, i) => v > 0.5 || r.zm[i] > 0.05).length;
    // one line per run of bad frames is enough: keep the first and the worst of each kind
    const br = r.br.length > 4 ? [...r.br.slice(0, 3), `... and ${r.br.length - 3} more frames in shot ${s.label}`] : r.br;
    breaches.push(...br);
    return { shot: s, in: inKind(s.id), frames: s.b - s.a, moving: +(100 * mv / Math.max(1, r.sp.length)).toFixed(1), med: +pct(r.sp, 50).toFixed(2), p90: +pct(r.sp, 90).toFixed(2), max: +Math.max(0, ...r.sp).toFixed(2),
      zoomMed: +pct(r.zm, 50).toFixed(3), zoomMax: +Math.max(0, ...r.zm).toFixed(2), zoomLimit: REVEALS.includes(s.id) ? L.zoomReveal : L.zoom, breaches: r.br };
  });
  const nc = rows.filter((r) => !r.cut && !r.orbit), sp = nc.map((r) => r.speed), zm = nc.map((r) => Math.abs(r.zoom));
  const film = { frames: rows.length, movingPct: +(100 * nc.filter((r) => r.speed > 0.5 || Math.abs(r.zoom) > 0.05).length / Math.max(1, nc.length)).toFixed(1),
    speedMed: +pct(sp.filter((v) => v > 0.5), 50).toFixed(2), speedP90: +pct(sp, 90).toFixed(2), speedMax: +Math.max(0, ...sp).toFixed(2),
    zoomMed: +pct(zm.filter((v) => v > 0.05), 50).toFixed(3), zoomP90: +pct(zm, 90).toFixed(2), zoomMax: +Math.max(0, ...zm).toFixed(2), rollMax: +Math.max(0, ...nc.map((r) => r.roll)).toFixed(3) };
  if (film.speedP90 > L.p90) breaches.unshift(`FILM: the 90th percentile of the camera speed is ${film.speedP90} px/f (limit ${L.p90})`);
  // time dissolves: the two cameras are one camera
  for (let k = 1; k < SHOTS.length; k++) {
    const w = windowOf(k), s = SHOTS[k];
    if (!w || XKIND[s.id] !== "time") continue;
    let worst = 0, at = s.a;
    for (let f = Math.ceil(w.a0); f < w.a1; f++) { const d = screenMotion(camAt(SHOTS[k - 1].id, f), camAt(s.id, f)); if (d > worst) { worst = d; at = f; } }
    if (worst > L.lockPx) breaches.push(`time dissolve ${SHOTS[k - 1].label} -> ${s.label}: the two cameras differ by ${worst.toFixed(1)} px at frame ${at} (a time dissolve keeps the camera locked)`);
  }
  // the two matches: the same skeleton on both sides, through the whole dissolve
  const matches = matchStudy(camAt);
  for (const id of [...MATCHES, ...FIRE_KEEP]) {
    const lab = SHOTS[idxOf(id)].label, mine = matches.filter((m) => m.into === lab), bad = mine.filter((m) => !(m.worst <= L.rhyme));
    // a pinned dissolve: its points must not move at all
    const moved = Math.max(0, ...mine.map((m) => m.moved ?? 0));
    if (PIN[id] && moved > PIN_STILL) breaches.push(`dissolve into ${lab}: the pinned cameras move the paired points ${moved.toFixed(2)} % of the frame (limit ${PIN_STILL}: they must sit still)`);
    if (!mine.length || bad.length) {
      const b = bad.sort((x, y) => y.worst - x.worst)[0] ?? mine[0];
      const r = b?.rows.slice().sort((x, y) => y.d - x.d)[0];
      breaches.push(r ? `match ${b.from} -> ${b.into} frame ${b.f}: ${r.pair} is ${r.d.toFixed(1)} % of the frame apart (${r.a} at ${r.ax.toFixed(1)}, ${r.ay.toFixed(1)} % vs ${r.b} at ${r.bx.toFixed(1)}, ${r.by.toFixed(1)} %; limit ${L.rhyme})`
        : `match into ${lab}: it has no MATCH_PAIRS kind in shots.ts (nothing to compare)`);
    }
  }
  // the orbit (shot 5 only): the pivot holds its screen spot, the turn eases in and out
  const OL = L.orbit, orbits: OrbitRow[] = [], S5 = SHOTS[idxOf(5)];
  if (ORBITS.length > 1) breaches.push(`${ORBITS.length} orbits (${ORBITS.map((o) => `${o.f0}-${o.f1}`).join(", ")}): the film has ONE, in shot 5`);
  for (const o of ORBITS) {
    const at = (f: number) => camAt(shotAt(f).id, f), px = (c: Cam) => { const p = project(c, o.pivot); return [p.x * 540, -p.y * 960]; };
    const az = (c: Cam) => Math.atan2(c.pos[0] - o.pivot[0], c.pos[2] - o.pivot[2]);
    const s0 = px(at(o.f0)), s1 = px(at(o.f1)), dx = s1[0] - s0[0], dy = s1[1] - s0[1], dl = Math.hypot(dx, dy);
    const w: number[] = [], labels = new Set<string>(), br: string[] = [];
    let prev = at(o.f0), pivotPx = 0, wander = 0, bg = 0, turn = 0;
    for (let f = o.f0 + 1; f <= o.f1; f++) {
      const c = at(f), a = px(prev), b = px(c);
      labels.add(shotAt(f).label);
      pivotPx = Math.max(pivotPx, Math.hypot(b[0] - a[0], b[1] - a[1]));
      const off = dl < 1 ? Math.hypot(b[0] - s0[0], b[1] - s0[1]) : Math.abs((b[0] - s0[0]) * dy - (b[1] - s0[1]) * dx) / dl;
      wander = Math.max(wander, (100 * off) / 1080);
      let d = az(c) - az(prev); d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
      w.push(Math.abs(d)); turn += d;
      bg = Math.max(bg, camFlow(prev, c, depthK).speed);
      prev = c;
    }
    const peak = Math.max(1e-9, ...w), n = Math.max(1, Math.round(w.length * 0.1)), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
    const easeEnd = Math.max(mean(w.slice(0, n)), mean(w.slice(-n))) / peak, lab = `orbit ${o.f0}-${o.f1}`;
    if (o.f1 <= S5.a || o.f0 >= S5.b) br.push(`${lab}: it is not in shot 5 (${S5.a}-${S5.b - 1}), the one shot that may orbit`);
    if (pivotPx > OL.pivotPx) br.push(`${lab}: the pivot moves ${pivotPx.toFixed(2)} px/f on screen (limit ${OL.pivotPx}: it holds its spot)`);
    if (wander > OL.pivotWander) br.push(`${lab}: the pivot strays ${wander.toFixed(2)} % of the frame off its line (limit ${OL.pivotWander})`);
    if (easeEnd > OL.easeEnd) br.push(`${lab}: it starts or lands at ${(100 * easeEnd).toFixed(0)} % of its peak turn speed (limit ${100 * OL.easeEnd} %: ease in and out)`);
    breaches.push(...br);
    orbits.push({ f0: o.f0, f1: o.f1, shots: [...labels].join("+"), turnDeg: +((turn * 180) / Math.PI).toFixed(1), peakDeg: +((peak * 180) / Math.PI).toFixed(2),
      pivotPx: +pivotPx.toFixed(2), wander: +wander.toFixed(2), easeEnd: +easeEnd.toFixed(3), bgPeak: +bg.toFixed(1), breaches: br });
  }
  // the pans: each one's own window (the per-frame limits above already apply to it)
  const pans: PanRow[] = PANS.map((p) => {
    const r = rows.filter((x) => x.f > p.f0 && x.f <= p.f1 && !x.cut);
    return { f0: p.f0, f1: p.f1, shots: [...new Set(r.map((x) => x.label))].join("+"), p90: +pct(r.map((x) => x.speed), 90).toFixed(2), max: +Math.max(0, ...r.map((x) => x.speed)).toFixed(2), zoomMax: +Math.max(0, ...r.map((x) => Math.abs(x.zoom))).toFixed(2) };
  });
  return { rows, shots, film, cuts, matches, orbits, pans, breaches };
};
void JOIN;

// ---------------- foreground framing objects ----------------
/** a near-lens framing object: a kit model (kitClone, height h m) or any builder (make), standing at pos or moving
 *  along path(f), shown on frames [a, b) of the shot `shot` (default: whatever shot overlaps a..b) */
export type Fg = {
  a: number; b: number; shot?: number;
  kit?: string; h?: number; make?: (kit: Kit) => THREE.Object3D;
  pos?: V3; path?: (f: number) => V3;
  /** uniform scale, yaw (rad, or per frame), roll (rad) */
  s?: number; yaw?: number | ((f: number) => number); roll?: number | ((f: number) => number);
};
/** the film's foreground objects (story.ts re-exports it; world.ts builds them with Foregrounds) */
export const FOREGROUND: Fg[] = [];
/** register a foreground object (call from the scene module at load time) */
export const foreground = (fg: Fg) => { FOREGROUND.push(fg); return fg; };
/** world.ts side: builds each FOREGROUND object lazily in its canvas and poses it every frame */
export class Foregrounds {
  readonly root = new THREE.Group();
  private items: { fg: Fg; o: THREE.Object3D | null; tried: boolean }[];
  constructor(list: readonly Fg[] = FOREGROUND) { this.items = list.map((fg) => ({ fg, o: null, tried: false })); }
  update(kit: Kit, shot: { id: number; a: number; b: number } | null, f: number) {
    for (const it of this.items) {
      const g = it.fg;
      const on = !!shot && f >= g.a && f < g.b && (g.shot !== undefined ? g.shot === shot.id : g.a < shot.b && g.b > shot.a);
      if (on && !it.o && !it.tried) {
        it.tried = true;
        it.o = g.make ? g.make(kit) : g.kit ? kitClone(kit, g.kit, g.h ?? 2) : null;
        if (it.o) { it.o.matrixAutoUpdate = true; this.root.add(it.o); }
      }
      if (!it.o) continue;
      it.o.visible = on;
      if (!on) continue;
      it.o.position.set(...(g.path ? g.path(f) : g.pos ?? [0, 0, 0]));
      it.o.rotation.set(0, typeof g.yaw === "function" ? g.yaw(f) : g.yaw ?? 0, typeof g.roll === "function" ? g.roll(f) : g.roll ?? 0);
      it.o.scale.setScalar(g.s ?? 1);
    }
  }
}
