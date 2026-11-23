// Scene registry: story.ts assembles camera keys / DOF / kicks from here; stage.ts dispatches staging by shot id.
// One module per sequence of VISUAL_PLAN §4 (owner: main); each exports CAMS (keys per shot id), DOF, KICKS, stage().
import * as court from "./court";
import * as village from "./village";
import * as classroom from "./classroom";
import * as fort from "./fort";
import * as pocket from "./pocket";
import * as punch from "./punch";
import type { Key, Dof, Kick } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";

export type Scene = { CAMS: Record<number, Key[]>; DOF: Dof[]; KICKS: Kick[]; stage: (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => void };
export const SCENES: Record<string, Scene> = { court, village, classroom, fort, pocket, punch };
export const CAMS: Record<number, Key[]> = Object.assign({}, ...Object.values(SCENES).map((s) => s.CAMS));
export const DOF: Dof[] = Object.values(SCENES).flatMap((s) => s.DOF).sort((a, b) => a.f - b.f);
export const KICKS: Kick[] = Object.values(SCENES).flatMap((s) => s.KICKS);
const BY_SHOT: Record<number, Scene> = {};
for (const s of Object.values(SCENES)) for (const id of Object.keys(s.CAMS)) BY_SHOT[Number(id)] = s;
export const sceneOf = (id: number) => BY_SHOT[id];
