// Who stands where and does what, per shot: dispatched to the scene modules (scenes/*.ts own their staging).
import type { ShotDef } from "./story";
import type { Stage, CamInfo } from "./cast";
import { sceneOf } from "./scenes/index";

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => sceneOf(shot.id)?.stage(shot, t, f, cam, out);
