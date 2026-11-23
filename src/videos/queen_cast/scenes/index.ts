// Scene registry: story.ts assembles camera keys and DOF from here; stage.ts dispatches staging by shot id.
// One module per act of VISUAL_PLAN §7 (owners: the scene agents; PLACEHOLDER staging by the foundation today); each
// exports CAMS (keys per shot id: plan numbers, x.1 / x.2 / x.3 for the a / b / c parts), DOF, stage().
//   hook      1                          the tall master and the pot (courtyard, morning)
//   lake      2, 3, 4a, 4b, 4c, 5, 6     the dare, the night in the water, "No gold"
//   court     7, 10                      HARD CUT 1, the empty cushion; the gloating court
//   home      8, 9a, 9b                  v2.4: Birbal at home through his reply and the time ladder (courtyard close)
//   argue     11, 12, 13, 14, 15         HARD CUT 2, the emperor finds the pot; the two-shot; "my fire is closer"
//   explain   16, 17                     MATCH 1 into last night; the bonfire tiles
//   payoff    18a, 18b, 18c, 19a, 19b    MATCH 2, HARD CUT 3 to the laugh, the payment, today
import * as hook from "./hook";
import * as lake from "./lake";
import * as court from "./court";
import * as argue from "./argue";
import * as explain from "./explain";
import * as payoff from "./payoff";
import * as home from "./home";
import type { Key, Dof } from "../camkit";
import type { ShotDef } from "../shots";
import type { Stage, CamInfo } from "../cast";

export type Scene = { CAMS: Record<number, Key[]>; DOF: Dof[]; stage: (shot: ShotDef, t: number, f: number, cam: CamInfo, out: Stage) => void };
export const SCENES: Record<string, Scene> = { hook, lake, court, home, argue, explain, payoff };
export const CAMS: Record<number, Key[]> = Object.assign({}, ...Object.values(SCENES).map((s) => s.CAMS));
export const DOF: Dof[] = Object.values(SCENES).flatMap((s) => s.DOF).sort((a, b) => a.f - b.f);
const BY_SHOT: Record<number, Scene> = {};
for (const s of Object.values(SCENES)) for (const id of Object.keys(s.CAMS)) BY_SHOT[Number(id)] = s;
export const sceneOf = (id: number) => BY_SHOT[id];
