// Scene registry: story.ts assembles camera keys / DOF / kicks from here; stage.ts dispatches staging by shot id.
// One module per sequence of VISUAL_PLAN (owners: the scene agents; placeholders by the foundation today); each exports
// CAMS (keys per shot id: plan numbers, 14.5 / 17.5 for the split halves), DOF, KICKS, stage().
//   hook      1, 2          (Pollilur morning: the macro, the reveal, the plain)
//   camp      3, 4, 5, 6    (the doubters, the Diwali bubble, HARD CUT 1 to Hyder, the first night)
//   battle    7, 8, 9, 10   (dawn, the ride-along ladder, the carts, Baillie's handkerchief)
//   explain   11, 12, 13    (HARD CUT 2 to the chart, THE shape match to the cooker, back to the chart)
//   voyage    14, 14.5, 15  (Seringapatam, HARD CUT 3 to the sea, Woolwich)
//   anthem    16, 17, 17.5  (Fort McHenry at night, the dawn flag, the stadium)
//   callback  18            (HARD CUT 4 back to 1780)
import * as hook from "./hook";
import * as camp from "./camp";
import * as battle from "./battle";
import * as explain from "./explain";
import * as voyage from "./voyage";
import * as anthem from "./anthem";
import * as callback from "./callback";
import type { Key, Dof, Kick } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";

export type Scene = { CAMS: Record<number, Key[]>; DOF: Dof[]; KICKS: Kick[]; stage: (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => void };
export const SCENES: Record<string, Scene> = { hook, camp, battle, explain, voyage, anthem, callback };
export const CAMS: Record<number, Key[]> = Object.assign({}, ...Object.values(SCENES).map((s) => s.CAMS));
export const DOF: Dof[] = Object.values(SCENES).flatMap((s) => s.DOF).sort((a, b) => a.f - b.f);
export const KICKS: Kick[] = Object.values(SCENES).flatMap((s) => s.KICKS);
const BY_SHOT: Record<number, Scene> = {};
for (const s of Object.values(SCENES)) for (const id of Object.keys(s.CAMS)) BY_SHOT[Number(id)] = s;
export const sceneOf = (id: number) => BY_SHOT[id];
