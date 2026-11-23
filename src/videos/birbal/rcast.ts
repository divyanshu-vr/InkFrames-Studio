// The cast of "Birbal's Khichdi" as data (owned by CAST). One Char per role of VISUAL_PLAN §4 (specs:
// shorts/birbal/research/VISUAL_REFS.md §4); the scenes stage them by id (R.birbal, R.akbar, ...), courtier(i) /
// lakeGuard(i) give the named groups and crowd(i, kind) gives seeded extras.
// THE FACE AND ACTING SYSTEM STAYS EXACTLY AS IT IS (the user: "perfect"): toon.ts / toonbase.ts faces, expressions,
// visemes, head turns, in-betweens. Characters plug into it through Outfit + Outfit.tx.b (dress.ts BDress): headgear,
// moustache shape, coats in both views, shawls, props. The face regression (scripts/birbal_faceref.py, faceref.ts)
// proves it after every change.
// Rules that hold here (BRIEF §2, VISUAL_PLAN §8): every face in the Ink Frames cream range (people.ts SKIN_IN), the
// poor man and the guards no darker than the court; Akbar has a moustache and NO beard, no crown; Birbal wears ONE small
// red dot (never a U or three lines; no joke rests on it); the poor man has no caste or trade marker; no writing.
//
// VARIANTS (a Char with its own okey, so the card cache stays right): plumed() = the emperor's plume as his mood;
// poorManIn() = the poor man without his wrap (in the water) or under the quilt (on the charpai); chilled() = a face
// gone blue with cold.
import type { Outfit } from "./toon";
import { registerSideDress } from "./toon";
import { mix } from "./toonbase";
import type { TOutfit, BPlume } from "./dress";
import { sideDressB } from "./dress";
import { courtLook, courtScale, lakeGuardLook, palaceGuardLook, bearerLook, townLook, bare, SKIN_IN, HAIR, JUTI } from "./people";
import "./props";
import "./animals";

// the profile costume of this film (coat skirts, sashes, shawls, boots): dress.ts draws it through toon.ts's hook
registerSideDress(sideDressB);

/** a character: id (scene key), i (seed for blinks / idle / variety), outfit, okey (card cache key: one per look),
 *  s (default card scale) */
export type Char = { id: string; i: number; o: Outfit; okey: string; s?: number };
const C = (id: string, i: number, o: TOutfit, s?: number): Char => ({ id, i, o: { ...o, name: id }, okey: id, s });
const HAIR_DK = "#231a26", STACHE_52 = "#3a3340";
/** the film's palette for costume (VISUAL_REFS §4) */
export const KIT = {
  jamaCream: "#f3ebdd", shawl: "#c9a36b", shawlBorder: "#a8382e", madder: "#b3392b", gold: "#e0b341", saffron: "#e8b33a", sprig: "#c4821a", sashGreen: "#3c7a4e",
  akbarTurban: "#d4552b", boot: "#7a3b2a", undyed: "#ede6d8", runner: "#d46d28", indigo: "#3f5f8a", helmet: "#f2c230", shirt: "#3f6fa8", check: "#f1ede4", trousers: "#6e6a64",
} as const;
/** Birbal's moustache (neat, thin, some grey) is also his modern double's: the two must read as the same man */
const BIRBAL_FACE = { skin: SKIN_IN[1], hair: HAIR_DK, moustache: STACHE_52, stache: "thin" } as const;

export const R = {
  /** BIRBAL (about 52): lean, a head shorter than Akbar, a neat moustache with some grey, a small flat madder-red
   *  turban worn low, a plain cream jama, a thick camel shawl with a narrow border, ONE small red dot. Prop: "palmFan".
   *  He squats on his heels (front view: mode "squat"; the profile squat is a pose the frozen card does not have). */
  birbal: C("birbal", 1, {
    ...BIRBAL_FACE, build: "adult", top: "jacket", jacket: KIT.jamaCream, pants: KIT.jamaCream, lowerCol: KIT.jamaCream, boots: bare(SKIN_IN[1]), hat: "akTurban",
    tx: { b: { turban: { k: "flat", col: KIT.madder, edge: KIT.gold }, coat: { hem: 0.2, sash: { col: "#d2c2a0", knot: "side" } }, shawl: { k: "shoulders", col: KIT.shawl, border: KIT.shawlBorder }, grey: 0.6, dot: true } },
  }, 0.93),
  /** EMPEROR AKBAR (38): broad shoulders, a thick drooping moustache and NO beard, the small orange-red turban with
   *  gold stripes, a jewelled pin and ONE upright plume (the plume is his mood: plumed()), a knee-length saffron coat
   *  with gold sprigs, a green sash with gold ends knotted in front, two strings of pearls, ankle boots. Never a beard,
   *  crown, halo, sceptre or chair. He sits cross-legged (front view: mode "cross"). */
  akbar: C("akbar", 2, {
    skin: SKIN_IN[3], hair: HAIR_DK, build: "big", top: "jacket", jacket: KIT.saffron, pants: "#f5f2ea", lowerCol: KIT.saffron, boots: KIT.boot, hat: "akTurban", moustache: HAIR_DK,
    tx: { b: {
      turban: { k: "flat", col: KIT.akbarTurban, stripe: "#f0c95a", pin: "#2e9a63" }, plume: {},
      coat: { hem: 0.6, sprigs: KIT.sprig, edge: "#d39a2a", hemBand: "#c98a1e", sash: { col: KIT.sashGreen, ends: KIT.gold, knot: "front" } },
      pearls: 2, boots: KIT.boot, cuffs: KIT.gold, stache: "akbar",
    } },
  }, 1.05),
  /** THE POOR MAN: thin, a plain undyed dhoti tucked above the knee, a thin plain shawl over his shoulders, a simple pale head
   *  wrap. No sacred thread, no bundle, no cap, no tool. He is never the butt of a joke. (poorManIn() for the water and
   *  the quilt.) */
  poorMan: C("poorMan", 3, {
    skin: SKIN_IN[1], hair: HAIR[1], build: "adult", top: "bare", jacket: SKIN_IN[1], lower: "dhoti", lowerCol: KIT.undyed, pants: SKIN_IN[1], boots: bare(SKIN_IN[1]),
    hat: "akTurban", moustache: HAIR[1], stache: "thin",
    tx: { hitched: true, b: { turban: { k: "loose", col: "#f3eee2" }, shawl: { k: "shoulders", thin: true, col: "#d9ccb2" } } },
  }, 0.97),
  /** THE MESSENGER (a runner of the guard): a knee-length quilted coat in burnt orange, a blue sash, a tight small
   *  turban with a short tail, a plain staff ("staff"). The court salute (right palm to the forehead, head bent), the
   *  stirring mime. */
  messenger: C("messenger", 4, {
    skin: SKIN_IN[3], hair: HAIR[2], build: "adult", top: "jacket", jacket: KIT.runner, pants: KIT.undyed, lowerCol: KIT.runner, boots: JUTI, hat: "akTurban", moustache: HAIR[2], stache: "big",
    tx: { b: { turban: { k: "tight", col: "#efe8da", tail: true }, coat: { hem: 0.6, quilt: "#a8501c", edge: "#f3dcae", sash: { col: KIT.indigo, knot: "side" } } } },
  }),
  /** TODAY: the contractor, Birbal's double: the same face, moustache, build, squat, screen position and palm-leaf
   *  fan; a checked shirt, grey trousers, a yellow site helmet pushed back. No logos. */
  contractor: C("contractor", 5, {
    ...BIRBAL_FACE, build: "adult", top: "shirt", jacket: KIT.shirt, pants: KIT.trousers, boots: "#4a3a30", hat: "hardhat", hatCol: KIT.helmet,
    tx: { b: { check: KIT.check, grey: 0.6 }, r: { legs: { k: "pantaloons", col: KIT.trousers } } },
  }, 0.93),
  /** TODAY: the house owner, standing where the emperor stood: a saffron sari with a green border (the emperor's
   *  colours), a phone ("phone"), hands on hips (pose "hips"). Likeable. No brands. */
  owner: C("owner", 6, {
    skin: SKIN_IN[3], hair: HAIR_DK, hairK: "bun", build: "stout", top: "blouse", jacket: KIT.sashGreen, blouse: KIT.sashGreen, lower: "saree", lowerCol: KIT.saffron, border: KIT.sashGreen, zari: "#f6e2a0", pallu: "shoulder",
    pants: SKIN_IN[3], boots: "#7a4a3a", bangles: "#e3b03a", earrings: "#e3b03a",
  }, 1.0),
} satisfies Record<string, Char>;
export type CharId = keyof typeof R;

/** THE EMPEROR'S PLUME IS HIS MOOD (VISUAL_PLAN §1): a variant of a plumed Char (R.akbar) for this frame.
 *    bend 0..1   the plume curls over into a question mark (puzzled: shot 7)
 *    lift 0..1.2 0 limp, 0.5 rest, 1 bolt upright and stretched (the cold finger in shot 3, "dal" in shot 10, shot 14)
 *    sway deg    it leans, the tip most: a laugh shakes it (plumeShake(t)), a head whip throws it
 *  Values are quantised (bend and lift to 1/12, sway to 2 deg) so a held mood is one cached drawing. */
export const plumed = (who: Char, m: { bend?: number; lift?: number; sway?: number }): Char => {
  const q = (v: number, n: number) => Math.round(v * n) / n, tx = (who.o as TOutfit).tx ?? {}, b = tx.b ?? {};
  const pl: BPlume = { ...(b.plume ?? {}), bend: q(m.bend ?? 0, 12), lift: q(m.lift ?? 0.5, 12), sway: 2 * Math.round((m.sway ?? 0) / 2) };
  return { ...who, o: { ...who.o, tx: { ...tx, b: { ...b, plume: pl } } } as Outfit, okey: `${who.okey}|pl${pl.bend},${pl.lift},${pl.sway}` };
};
/** the plume's shake while he laughs: sway in degrees at story time t (seconds), amp = how hard (1 = a big laugh) */
export const plumeShake = (t: number, amp = 1) => 14 * amp * Math.sin(t * 2 * Math.PI * 6.5) * (0.75 + 0.25 * Math.sin(t * 2 * Math.PI * 1.7));
/** the poor man's other looks: "water" = without the chest wrap (he leaves it on the steps; in the lake only his head
 *  and shoulders show), "quilt" = Birbal's guest under a quilt on the charpai (front view, mode "sit": the quilt covers
 *  him to the ground, his hands come out to hold the clay cup, "clayCup") */
export const poorManIn = (k: "water" | "quilt"): Char => {
  const tx = (R.poorMan.o as TOutfit).tx ?? {}, b = tx.b ?? {};
  const nb = k === "water" ? { ...b, shawl: undefined } : { ...b, shawl2: { k: "quilt" as const, col: "#a8563f", stitch: "#7c3a2a", border: "#e6cf9a" } };
  return { ...R.poorMan, o: { ...R.poorMan.o, tx: { ...tx, b: nb } } as Outfit, okey: `poorMan|${k}` };
};
/** a face gone blue with cold, k 0..1 (the poor man at first light, the guard at ten paces): only the skin tone moves,
 *  toward a pale blue-lilac; it never gets darker */
export const chilled = (who: Char, k: number): Char => {
  const q = Math.round(Math.max(0, Math.min(1, k)) * 8) / 8;
  if (!q) return who;
  const skin = mix(who.o.skin ?? SKIN_IN[1], "#b4c6ee", 0.62 * q), o = { ...who.o, skin } as Outfit;
  if (who.o.top === "bare") { o.jacket = skin; o.pants = skin; o.boots = bare(skin); }
  return { ...who, o, okey: `${who.okey}|cold${q}` };
};

/** the six COURTIERS (they STAND): 0-2 are the three rivals in the front row (one tall and thin, one round, one tiny),
 *  3-5 stand behind. Mixed dress and turban windings in jewel colours; nobody is marked by religion. */
export const courtier = (i: number): Char => {
  const k = ((i % 6) + 6) % 6;
  return { id: `courtier${k + 1}`, i: 20 + k * 7, o: { ...courtLook(k), name: `courtier${k}` } as Outfit, okey: `courtier${k}`, s: courtScale(k) };
};
/** the three LAKE GUARDS (padded coats, a shawl over turban and ears, spears: prop "spear"): 0 toasty at one pace (a
 *  quilt round his shoulders), 1 arms crossed at two, 2 blue at ten paces (a drip on his nose; chilled(lakeGuard(2), 1)) */
export const lakeGuard = (i: number): Char => {
  const k = ((i % 3) + 3) % 3;
  return { id: `lakeGuard${k + 1}`, i: 60 + k * 7, o: { ...lakeGuardLook(k), name: `lakeGuard${k}` } as Outfit, okey: `lakeGuard${k}` };
};
/** seeded extras:
 *  guard   palace guards at the court's pillars (quilted coats, swords)
 *  bearer  the two casket bearers (the casket rides on a pole between them: props.ts PROP_CARDS.casketPole)
 *  town    townsfolk on the bank in winter cloth: men and women; no trade or caste markers on anyone */
export type CrowdKind = "guard" | "bearer" | "town";
export const crowd = (i: number, kind: CrowdKind): Char => {
  const o: TOutfit = kind === "guard" ? palaceGuardLook(i) : kind === "bearer" ? bearerLook(i) : townLook(i);
  return { id: `${kind}${i}`, i: 100 + i * 7 + (kind === "town" ? 0 : 50), o: { ...o, name: `${kind}${i}` } as Outfit, okey: `${kind}|${o.name ?? i}`, s: kind === "town" ? [1, 0.94, 0.98, 0.92, 1.02, 0.95, 0.97, 0.93][((i % 8) + 8) % 8] : undefined };
};
export const CAST_LIST: Char[] = [...Object.values(R), ...[0, 1, 2, 3, 4, 5].map(courtier), ...[0, 1, 2].map(lakeGuard)];
