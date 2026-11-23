// Registry of the film's places (VISUAL_PLAN "Sets"). The scenes read VIEWS (camkit vp) and MARKS / POINTS (kit M / PT);
// world.ts builds a set on first use (at most 2 built per canvas). Placeholders today (sets/standin.ts): plain, chart,
// kitchen, seringa, woolwich and stadium wrap a Tughlaq set; sea and mchenry are the Colachel sea stage (sea/).
import type { SetModule, SetName, View } from "./types";
import { SET as plain } from "./plain";
import { SET as chart } from "./chart";
import { SET as kitchen } from "./kitchen";
import { SET as seringa } from "./seringa";
import { SET as sea } from "./sea";
import { SET as woolwich } from "./woolwich";
import { SET as mchenry } from "./mchenry";
import { SET as stadium } from "./stadium";

export const SET_MODULES: Record<SetName, SetModule> = { plain, chart, kitchen, seringa, sea, woolwich, mchenry, stadium };
export const SET_VIEWS = new Proxy({} as Record<SetName, Record<string, View>>, { get: (_t, k: string) => SET_MODULES[k as SetName].VIEWS });
export const SET_MARKS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].MARKS });
export const SET_POINTS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].POINTS ?? {} });
/** every Kenney model any set uses (loaded once from public/rockets/kenney/; "../models/x" and "../sea/x" reach the hero
 *  props and the palms) */
export const KENNEY_ALL = () => [...new Set(Object.values(SET_MODULES).flatMap((m) => m.KENNEY))];
