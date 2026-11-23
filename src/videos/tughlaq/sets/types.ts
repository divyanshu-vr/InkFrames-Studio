// Contract between world.ts (one canvas = one World) and the set modules (one file per place, own owner).
// Every set is built around its own origin (world.ts shows ONE set per canvas; dissolves stack the two canvases), ground
// at y = 0 unless the set says otherwise, +y up, metres. A set never touches the camera or the post chain: it builds
// geometry once, animates itself per frame (pure function of the frame), may push its own cards/fx into the frame's
// Stage, may dim the world light (dim) and names its default light (LIGHT). Characters with faces are the scenes' job
// (scenes/*.ts read MARKS); coins are coins.ts's job (it is told the set name every frame).
import * as THREE from "three";
import type { Kit, Ray } from "../build";
import type { Stage, CamInfo } from "../cast";
import type { LightName } from "../lights";

export type V3 = [number, number, number];
/** a named framing: camera position, look point, vertical fov (deg, default 40), roll (rad) */
export type View = { pos: V3; look: V3; fov?: number; roll?: number };
/** the four places of the film (VISUAL_PLAN §2) */
export type SetName = "hall" | "village" | "school" | "fort";

/** warm point glow (lamp, forge, fire) for the lamp lighting: world position, linear colour x intensity, radius (m) */
export type GlowPoint = { p: V3; col: V3; r: number };

export type SetCtx = {
  kit: Kit;
  /** sight lines of every camera that films this set (build.ts setSight() uses them to drop blockers) */
  rays: Ray[];
};
export type SetFrame = {
  /** shot id (0 = TughlaqPreview), frame, story seconds, light of the shot */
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
  name: SetName;
  build: (ctx: SetCtx) => SetInstance;
  /** framings the set owner designed and checked (the scenes build their camera keys from these) */
  VIEWS: Record<string, View>;
  /** cast marks: where CHARACTERS stand (feet), named by role (TughlaqPreview {"marks": true} puts stand-ins on them) */
  MARKS: Record<string, V3>;
  /** other named anchors: props, animals, coin paths, effect spots (anvil, chest, horse, heap1, coinExit, ...) */
  POINTS?: Record<string, V3>;
  /** Kenney models used ("<pack>/<model>", copied to public/tughlaq/kenney/<pack>/<model>.glb) */
  KENNEY: string[];
  /** the set's default light (TughlaqPreview uses it when no light is given; shots name their own) */
  LIGHT?: LightName;
};
