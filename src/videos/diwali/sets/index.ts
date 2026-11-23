// Registry of the ten places. story.ts reads VIEWS, stage.ts reads MARKS, world.ts builds a set on first use.
import type { SetModule, SetName, View } from "./types";
import { SET as hub } from "./hub";
import { SET as ayodhya } from "./ayodhya";
import { SET as goa } from "./goa";
import { SET as pol } from "./pol";
import { SET as ocean } from "./ocean";
import { SET as palace } from "./palace";
import { SET as kolkata } from "./kolkata";
import { SET as jalmandir } from "./jalmandir";
import { SET as gwalior } from "./gwalior";
import { SET as golden } from "./golden";

export const SET_MODULES: Record<SetName, SetModule> = { hub, ayodhya, goa, pol, ocean, palace, kolkata, jalmandir, gwalior, golden };
export const SET_VIEWS = new Proxy({} as Record<SetName, Record<string, View>>, { get: (_t, k: string) => SET_MODULES[k as SetName].VIEWS });
export const SET_MARKS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].MARKS });
/** every Kenney model any set uses (loaded once from public/diwali/kenney/) */
export const KENNEY_ALL = () => [...new Set(Object.values(SET_MODULES).flatMap((m) => m.KENNEY))];
