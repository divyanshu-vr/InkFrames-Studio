// Contract between world.ts (one canvas = one World) and the set modules (one file per place, own owner).
// Every set is built around its own origin (world.ts shows ONE set per canvas; crossfades stack two canvases), ground
// at y = 0 unless the set says otherwise, +y up, metres. A set never touches the camera, the lights or the post chain:
// it builds geometry once, animates itself per frame (pure function of the frame), and may push its own cards/fx
// (fire, sparks, effigy, lamp flames) into the frame's Stage. Characters with faces are cast.ts's job (it reads MARKS).
import * as THREE from "three";
import type { Kit, Ray } from "../build";
import type { Stage, CamInfo } from "../cast";
import type { LightName } from "../lights";

export type V3 = [number, number, number];
/** a named framing: camera position, look point, vertical fov (deg, default 40), roll (rad) */
export type View = { pos: V3; look: V3; fov?: number; roll?: number };
export type SetName = "hub" | "ayodhya" | "goa" | "pol" | "ocean" | "palace" | "kolkata" | "jalmandir" | "gwalior" | "golden";

/** warm point glow (diya, lantern, fire) for the night lighting: world position, linear colour x intensity, radius (m) */
export type GlowPoint = { p: V3; col: V3; r: number };

export type SetCtx = {
  kit: Kit;
  /** sight lines of every camera that films this set (build.ts setSight() uses them to drop blockers) */
  rays: Ray[];
};
export type SetFrame = {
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
}
export type SetModule = {
  name: SetName;
  build: (ctx: SetCtx) => SetInstance;
  /** framings the set owner designed and checked (story.ts builds its camera keys from these) */
  VIEWS: Record<string, View>;
  /** cast marks: where characters stand (feet), named by role */
  MARKS: Record<string, V3>;
  /** Kenney models used (file names without .glb, copied to public/diwali/kenney/) */
  KENNEY: string[];
};
