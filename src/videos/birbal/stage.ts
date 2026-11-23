// Who stands where and does what, per shot: dispatched to the scene modules (scenes/*.ts own their staging). The
// characters come from rcast.ts (CAST); each scene turns word-anchored acting keys into one Act per character per
// frame (scenes/anim.ts track(), MOTION) and puts it on the card with scenes/kit.ts act().
import type { ShotDef } from "./shots";
import type { Stage, CamInfo } from "./cast";
import { sceneOf } from "./scenes/index";
import "./rcast"; // the film's cast; also registers the hand props (props.ts) and animal cards (animals.ts)

export const stage = (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => sceneOf(shot.id)?.stage(shot, t, f, cam, out);
