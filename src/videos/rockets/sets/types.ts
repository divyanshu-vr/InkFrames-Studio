// Contract between world.ts (one canvas = one World) and the set modules (one file per place, own owner).
// Every set is built around its own origin (world.ts shows ONE set per canvas; dissolves stack the two canvases), ground
// at y = 0 unless the set says otherwise, +y up, metres. A set never touches the camera or the post chain: it builds
// geometry once, animates itself per frame (pure function of the frame), may push its own cards/fx into the frame's
// Stage, may dim the world light (dim) and names its default light (LIGHT). Characters with faces are the scenes' job
// (scenes/*.ts read MARKS); rockets in flight are rocketfx.ts's job (it is told the set name every frame).
// Rockets fork additions (main): SKY "own" (the set draws its own sky dome / sun / clouds: the sea sets), FAR (camera
// far plane: the ocean runs 12 km to the horizon), INK (per-set world-ink preset: the sea sets use the heavy ship ink
// the user approved in the Colachel lab).
import * as THREE from "three";
import type { Kit, Ray } from "../build";
import type { Stage, CamInfo } from "../cast";
import type { LightName } from "../lights";
import type { InkOptions } from "../ink";

export type V3 = [number, number, number];
/** a named framing: camera position, look point, vertical fov (deg, default 40), roll (rad) */
export type View = { pos: V3; look: V3; fov?: number; roll?: number };
/** the places of the film (VISUAL_PLAN "Sets"): the Pollilur plain (hook, camps, the British square, the callback),
 *  the chart stage, the modern kitchen, Seringapatam 1799, the sea (East Indiaman), the Woolwich laboratory, Fort
 *  McHenry (night rain + dawn flag) and the modern stadium */
export type SetName = "plain" | "chart" | "kitchen" | "seringa" | "sea" | "woolwich" | "mchenry" | "stadium";
/** the Tughlaq sets kept in sets/ as STAND-INS until the real sets land (hall.ts, village.ts, school.ts, fort.ts):
 *  never registered under these names, only wrapped by a rockets set (sets/standin.ts) */
export type StandinName = "hall" | "village" | "school" | "fort";

/** warm point glow (lamp, forge, fire) for the lamp lighting: world position, linear colour x intensity, radius (m) */
export type GlowPoint = { p: V3; col: V3; r: number };

export type SetCtx = {
  kit: Kit;
  /** sight lines of every camera that films this set (build.ts setSight() uses them to drop blockers) */
  rays: Ray[];
};
export type SetFrame = {
  /** shot id (0 = RocketsPreview), frame, story seconds, light of the shot */
  id: number; f: number; t: number; light: LightName;
  cam: THREE.PerspectiveCamera; info: CamInfo;
  /** push set-owned cards / fx here (same types as cast.ts) */
  out: Stage;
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
  name: SetName | StandinName;
  build: (ctx: SetCtx) => SetInstance;
  /** framings the set owner designed and checked (the scenes build their camera keys from these) */
  VIEWS: Record<string, View>;
  /** cast marks: where CHARACTERS stand (feet), named by role (RocketsPreview {"marks": true} puts stand-ins on them) */
  MARKS: Record<string, V3>;
  /** other named anchors: props, animals, rocket paths, effect spots (tumbril, palanquin, cooker, crate, ...) */
  POINTS?: Record<string, V3>;
  /** Kenney models used ("<pack>/<model>", copied to public/rockets/kenney/<pack>/<model>.glb) */
  KENNEY: string[];
  /** the set's default light (RocketsPreview uses it when no light is given; shots name their own) */
  LIGHT?: LightName;
  /** "own": the set draws its own sky dome, sun disc and clouds (world.ts hides the shared sky, stars, sun and cloud
   *  cards while this set is on screen). Default: the shared sky of the light preset. */
  SKY?: "own";
  /** camera far plane (m) while this set is on screen; default 1500 (the sea sets: 30000, the ocean reaches the horizon) */
  FAR?: number;
  /** world-ink preset while this set is on screen, laid over the engine default (ink.ts InkPass.usePreset); default
   *  none = the LOOK v2 soft contour */
  INK?: InkOptions;
  /** story time (s) RocketsPreview uses when no "t" is given (the sea's VIEWS frame the sailing ship at this time) */
  T?: number;
};
