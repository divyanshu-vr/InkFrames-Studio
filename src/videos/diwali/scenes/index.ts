// Scene registry: story.ts assembles camera keys / DOF / kicks from here; stage.ts dispatches staging by shot.
import * as hub from "./hub";
import * as ayodhya from "./ayodhya";
import * as goa from "./goa";
import * as gujarat from "./gujarat";
import * as bali from "./bali";
import * as kolkata from "./kolkata";
import * as jain from "./jain";
import * as sikh from "./sikh";
import type { Key, Dof, Kick } from "../camkit";
import type { ShotDef } from "../story";
import type { Stage, CamInfo } from "../cast";

type Scene = { CAMS: Record<number, Key[]>; DOF: Dof[]; KICKS: Kick[]; stage: (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => void };
export const SCENES: Record<string, Scene> = { hub, ayodhya, goa, gujarat, bali, kolkata, jain, sikh };
export const CAMS: Record<number, Key[]> = Object.assign({}, ...Object.values(SCENES).map((s) => s.CAMS));
export const DOF: Dof[] = Object.values(SCENES).flatMap((s) => s.DOF).sort((a, b) => a.f - b.f);
export const KICKS: Kick[] = Object.values(SCENES).flatMap((s) => s.KICKS);
const BY_SHOT: Record<number, Scene> = {};
for (const s of Object.values(SCENES)) for (const id of Object.keys(s.CAMS)) BY_SHOT[Number(id)] = s;
export const sceneOf = (id: number) => BY_SHOT[id];
