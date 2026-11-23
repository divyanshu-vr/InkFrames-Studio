// LAKE ACTING HELPERS (owner SCENE-LAKE): the small always-on life laid over the tracked acting of the lake scenes
// (scenes/lake.ts, scenes/explain.ts). The masters are wide (heads 4-9 % of the frame width), so the background people
// need bigger, more frequent movement than the "extra" idle tier gives to read as alive.
//   chatter(t, i, amp)      a body that rocks and turns as it talks or warms itself: add it with anim.ts addAct()
//   talking(t, i, share)    seeded talk windows ("mime" mouths): about `share` of the time, 0.6-1.4 s at a stretch
//   shudders(t0, t1, every) "jolt" beats every ~`every` s (seeded): the gusts of a hard shiver
//   frozen(who, k)          blue with cold at first light (past rcast chilled()'s grey-lilac: a clear pale sky-blue)
// All pure functions of t.
import type { Act, Beat } from "./anim";
import type { Char } from "../rcast";
import type { Outfit } from "../toon";
import { mix } from "../toonbase";
import { chilled } from "../rcast";
import { bare } from "../people";

const TAU = Math.PI * 2;
const frac = (x: number) => x - Math.floor(x);
const hash = (i: number, s = 0) => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);

/** a rocking, turning body (people by a fire, a murmuring crowd): lean +-2.5 deg at ~0.4 Hz, head turns +-0.2,
 *  tilt +-3 deg, each on its own seeded clock */
export const chatter = (t: number, i: number, amp = 1): Act => ({
  lean: amp * (2.4 * Math.sin((TAU * t) / (2.2 + 0.9 * hash(i, 1)) + TAU * hash(i, 2)) + 0.8 * Math.sin((TAU * t) / (0.9 + 0.4 * hash(i, 3)) + TAU * hash(i, 4))),
  turn: amp * 0.2 * Math.sin((TAU * t) / (3.1 + 1.4 * hash(i, 5)) + TAU * hash(i, 6)),
  tilt: amp * 3 * Math.sin((TAU * t) / (2.6 + 1.2 * hash(i, 7)) + TAU * hash(i, 8)),
  hdx: amp * 2 * Math.sin((TAU * t) / (1.7 + 0.6 * hash(i, 9)) + TAU * hash(i, 10)),
});
/** is character i talking at time t (seeded windows of 0.6-1.4 s, about `share` of the time)? */
export const talking = (t: number, i: number, share = 0.35): boolean => {
  const per = 2.4 + 1.2 * hash(i, 11), c = t / per + hash(i, 12), n = Math.floor(c), len = (0.6 + 0.8 * hash(n, i + 13)) / per;
  return hash(n, i + 14) < share * 1.6 && frac(c) < len;
};
/** "jolt" beats every ~`every` s between t0 and t1 (seeded jitter), amp 0.4-0.8: the gusts of a hard shiver */
export const shudders = (t0: number, t1: number, every = 1.1, seed = 1, amp = 0.6): Beat[] => {
  const out: Beat[] = [];
  for (let t = t0, n = 0; t < t1 && n < 200; n++) { out.push({ t, kind: "jolt", amp: amp * (0.65 + 0.6 * hash(n, seed)) }); t += every * (0.7 + 0.6 * hash(n, seed + 1)); }
  return out;
};

/** BLUE WITH COLD at first light ("By dawn, he's blue"): rcast chilled() reads grey-lilac under the rose dawn grade,
 *  so from k > 0.5 the skin goes on to a clear pale sky-blue, kept as light as the cream it started from (never darker,
 *  the film's one-skin-range rule). k 0..1. */
export const frozen = (who: Char, k: number): Char => {
  const q = Math.round(Math.max(0, Math.min(1, k)) * 8) / 8;
  if (q <= 0.5) return chilled(who, q);
  const base = who.o.skin ?? "#f2d3b8", skin = mix(base, "#a9cdfb", 0.86 * q), o = { ...who.o, skin } as Outfit;
  if (who.o.top === "bare") { o.jacket = skin; o.pants = skin; o.boots = bare(skin); }
  return { ...who, o, okey: `${who.okey}|frozen${q}` };
};
