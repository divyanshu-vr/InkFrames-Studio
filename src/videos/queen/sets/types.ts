// Contract between world.ts (one canvas = one World) and the set modules (one file per place, own owner).
// Every set is built around its own origin (world.ts shows ONE set per canvas; dissolves stack the two canvases), ground
// at y = 0 unless the set says otherwise, +y up, metres. A set never touches the camera or the post chain: it builds
// geometry once, animates itself per frame (pure function of the frame), may push its own cards/fx into the frame's
// Stage, may dim the world light (dim) and names its default light (LIGHT). Characters with faces are the scenes' job
// (scenes/*.ts read MARKS). VIEWS / MARKS / POINTS names are the CONTRACT between a set and the scenes (BRIEF §5).
// Options: SKY "own" (the set draws its own sky dome / sun / clouds), FAR (camera far plane), INK (per-set world-ink
// preset), T (the preview's default story time).
import * as THREE from "three";
import type { Kit, Ray } from "../build";
import type { Stage, CamInfo } from "../cast";
import type { LightName } from "../lights";
import type { InkOptions } from "../ink";

export type V3 = [number, number, number];
/** a named framing: camera position, look point, vertical fov (deg, default 40), roll (rad) */
export type View = { pos: V3; look: V3; fov?: number; roll?: number };
/** the five places of "The Queen Had a Moustache" (VISUAL_PLAN §3, BRIEF §3): the film yard at Dadar (YARD,
 *  YARD-CLOSE), the Bombay lane (LANE), the tea shop (TEA), the cinema hall (HALL; today: the school stage), the film
 *  strip on black (STRIP) */
export type SetName = "yard" | "lane" | "tea" | "hall" | "strip";
/** Birbal's builds, kept importable as BASES (yard wraps courtyard, hall wraps court); their old scene modules still
 *  read them by these names */
export type BaseName = "courtyard" | "lake" | "court";
/** the Tughlaq hall kept in sets/ as an older stand-in build (sets/hall.ts; its module is named "hall" too) */
export type StandinName = "hall";
/** any registered module name (scenes read the film's sets; the retired Birbal modules still read the bases) */
export type AnySet = SetName | BaseName;

/** warm point glow (lamp, forge, fire) for the lamp lighting: world position, linear colour x intensity, radius (m) */
export type GlowPoint = { p: V3; col: V3; r: number };

export type SetCtx = {
  kit: Kit;
  /** sight lines of every camera that films this set (build.ts setSight() uses them to drop blockers) */
  rays: Ray[];
};
export type SetFrame = {
  /** shot id (0 = QueenPreview), frame, story seconds, light of the shot */
  id: number; f: number; t: number; light: LightName;
  cam: THREE.PerspectiveCamera; info: CamInfo;
  /** push set-owned cards / fx here (same types as cast.ts) */
  out: Stage;
  /** STAGED TIME DISSOLVE (transit.ts LayerAs; only the today dissolve 19a -> 19b): dress each set group by this light
   *  instead of `light` (the courtyard: "walls" and "props", period in cy_blue, today in cy_today). Absent = `light`. */
  dress?: Partial<Record<"walls" | "props", LightName>>;
};
export interface SetInstance {
  root: THREE.Group;
  /** per-frame animation; must be a pure function of (id, f): Remotion renders frames out of order in parallel tabs */
  update(fr: SetFrame): void;
  /** lamp glows active this frame (world.ts keeps the MAXG brightest/nearest to the lens) */
  glows?(fr: SetFrame): GlowPoint[];
  /** optional world-light multiplier this frame (1 = normal, 0.6 = dimmed): world.ts scales the world's lit / shade /
   *  lift colours by it and the character tint by its square root (e.g. lamps going out, a cloud over the sun).
   *  Called BEFORE update() each frame. */
  dim?(fr: SetFrame): number;
}
export type SetModule = {
  name: AnySet | StandinName;
  /** false: the character cards never shade the sun while this set is on screen (they still receive its shadows);
   *  default: three's VSM rule (every shadow receiver, cards included, is drawn into the sun's shadow map) */
  CARD_SHADOWS?: false;
  build: (ctx: SetCtx) => SetInstance;
  /** framings the set owner designed and checked (the scenes build their camera keys from these) */
  VIEWS: Record<string, View>;
  /** cast marks: where CHARACTERS stand (feet), named by role (QueenPreview {"marks": true} puts stand-ins on them) */
  MARKS: Record<string, V3>;
  /** other named anchors: props, animals, effect spots (fire, potHang, lampWindow, moon, tiles, cushion, ...) */
  POINTS?: Record<string, V3>;
  /** Kenney models used ("<pack>/<model>", copied to public/queen/kenney/<pack>/<model>.glb) */
  KENNEY: string[];
  /** the set's default light (QueenPreview uses it when no light is given; shots name their own) */
  LIGHT?: LightName;
  /** "own": the set draws its own sky dome, sun disc and clouds (world.ts hides the shared sky, stars, sun and cloud
   *  cards while this set is on screen). Default: the shared sky of the light preset. */
  SKY?: "own";
  /** camera far plane (m) while this set is on screen; default 1500 (the lake: 4000, the moon disc is far) */
  FAR?: number;
  /** world-ink preset while this set is on screen, laid over the engine default (ink.ts InkPass.usePreset); default
   *  none = the LOOK v2 soft contour */
  INK?: InkOptions;
  /** story time (s) QueenPreview uses when no "t" is given */
  T?: number;
};
