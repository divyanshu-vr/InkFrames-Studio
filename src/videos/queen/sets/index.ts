// Registry of the film's five places (VISUAL_PLAN §3, BRIEF §3): yard, lane, tea, hall, strip. The scenes read VIEWS
// (scenes/shotkit V) and MARKS / POINTS (scenes/kit M / PT); world.ts builds a set on first use (at most 2 built per
// canvas). yard wraps Birbal's courtyard build and hall wraps his court build (plus stand-in set pieces); lane, tea and
// strip are STAND-INS. Every VIEW / MARK / POINT name of BRIEF §3 is the CONTRACT: the set owners replace geometry and
// keep the names. sets/qmasters.ts holds the master checks (the cook and screen matches, the caption clearance).
// The Birbal builds stay registered as BASES (courtyard, lake, court) so the retired Birbal scene modules still compile.
import type { AnySet, BaseName, SetModule, SetName, View } from "./types";
import { SET as courtyard } from "./courtyard";
import { SET as lake } from "./lake";
import { SET as court } from "./court";
import { SET as yard } from "./yard";
import { SET as lane } from "./lane";
import { SET as tea } from "./tea";
import { SET as hall } from "./cinema";
import { SET as strip } from "./strip";

export const SET_MODULES: Record<SetName, SetModule> = { yard, lane, tea, hall, strip };
export const BASE_MODULES: Record<BaseName, SetModule> = { courtyard, lake, court };
const modOf = (k: string): SetModule => SET_MODULES[k as SetName] ?? BASE_MODULES[k as BaseName];
export const SET_VIEWS = new Proxy({} as Record<AnySet, Record<string, View>>, { get: (_t, k: string) => modOf(k).VIEWS });
export const SET_MARKS = new Proxy({} as Record<AnySet, Record<string, [number, number, number]>>, { get: (_t, k: string) => modOf(k).MARKS });
export const SET_POINTS = new Proxy({} as Record<AnySet, Record<string, [number, number, number]>>, { get: (_t, k: string) => modOf(k).POINTS ?? {} });
/** every model any set uses (loaded once: "../models/<name>" = public/queen/models/<name>.glb, "<pack>/<model>" =
 *  public/queen/kenney/<pack>/<model>.glb) */
export const KENNEY_ALL = () => [...new Set(Object.values(SET_MODULES).flatMap((m) => m.KENNEY))];
