// Registry of the film's three places (VISUAL_PLAN §3). The scenes read VIEWS (scenes/shotkit V) and MARKS / POINTS
// (scenes/kit M / PT); world.ts builds a set on first use (at most 2 built per canvas). Today all three are STAND-INS
// with the final CONTRACT (every VIEW / MARK / POINT name the scenes use): the set owners replace the geometry and keep
// the names. sets/masters.ts holds the numbers the master frames are composed to (the TALL / NIGHT rhyme).
import type { SetModule, SetName, View } from "./types";
import { SET as courtyard } from "./courtyard";
import { SET as lake } from "./lake";
import { SET as court } from "./court";

export const SET_MODULES: Record<SetName, SetModule> = { courtyard, lake, court };
export const SET_VIEWS = new Proxy({} as Record<SetName, Record<string, View>>, { get: (_t, k: string) => SET_MODULES[k as SetName].VIEWS });
export const SET_MARKS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].MARKS });
export const SET_POINTS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].POINTS ?? {} });
/** every model any set uses (loaded once: "../models/<name>" = public/birbal/models/<name>.glb, "<pack>/<model>" =
 *  public/birbal/kenney/<pack>/<model>.glb) */
export const KENNEY_ALL = () => [...new Set(Object.values(SET_MODULES).flatMap((m) => m.KENNEY))];
