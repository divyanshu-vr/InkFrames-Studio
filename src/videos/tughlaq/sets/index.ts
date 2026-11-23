// Registry of the four places. The scenes read VIEWS (camkit vp) and MARKS (kit M), world.ts builds a set on first use.
import type { SetModule, SetName, View } from "./types";
import { SET as hall } from "./hall";
import { SET as village } from "./village";
import { SET as school } from "./school";
import { SET as fort } from "./fort";

export const SET_MODULES: Record<SetName, SetModule> = { hall, village, school, fort };
export const SET_VIEWS = new Proxy({} as Record<SetName, Record<string, View>>, { get: (_t, k: string) => SET_MODULES[k as SetName].VIEWS });
export const SET_MARKS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].MARKS });
export const SET_POINTS = new Proxy({} as Record<SetName, Record<string, [number, number, number]>>, { get: (_t, k: string) => SET_MODULES[k as SetName].POINTS ?? {} });
/** every Kenney model any set uses (loaded once from public/tughlaq/kenney/) */
export const KENNEY_ALL = () => [...new Set(Object.values(SET_MODULES).flatMap((m) => m.KENNEY))];
