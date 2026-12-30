// Scene registry: story.ts assembles camera keys and DOF from here; stage.ts dispatches staging by shot id.
// One module per place of the Queen's VISUAL_PLAN (owners: the scene agents; PLACEHOLDER staging by the foundation
// today); each exports CAMS (keys per shot id: plan numbers, x.1 / x.2 for the a / b parts), DOF, stage().
//   hook      1                          the queen's face and the pull-back (yard, late)
//   yard      2, 3, 10, 11, 12a, 12b, 13a, 13b   the studio: the empty throne, MATCH 1 in, the father, MATCH 2 out
//   lane      4, 5, 6                    HARD CUT 1: the lane, the balcony, "already married"
//   tea       7, 8, 9, 20                the tea shop, the cook found; IRIS 2 in: the new cook
//   hall      14, 15, 17, 18, 19         MATCH 2 in: the picture hall; the stage; today's school hall
//   strip     16                         HARD CUT 2: the film strip ("Wait, what?")
// The Birbal modules (birbal_hook, lake, court, home, argue, explain, payoff) stay on disk as bases and still compile;
// they are no longer registered.
import * as hook from "./hook";
import * as yard from "./yard";
import * as lane from "./lane";
import * as tea from "./tea";
import * as hall from "./hall";
import * as strip from "./strip";
import type { Key, Dof } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";

export type Scene = { CAMS: Record<number, Key[]>; DOF: Dof[]; stage: (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => void };
export const SCENES: Record<string, Scene> = { hook, yard, lane, tea, hall, strip };
export const CAMS: Record<number, Key[]> = Object.assign({}, ...Object.values(SCENES).map((s) => s.CAMS));
export const DOF: Dof[] = Object.values(SCENES).flatMap((s) => s.DOF).sort((a, b) => a.f - b.f);
const BY_SHOT: Record<number, Scene> = {};
for (const s of Object.values(SCENES)) for (const id of Object.keys(s.CAMS)) BY_SHOT[Number(id)] = s;
export const sceneOf = (id: number) => BY_SHOT[id];
