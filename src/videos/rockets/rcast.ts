// The cast of the Mysore rockets short as data (owned by CAST). One Char per role of VISUAL_PLAN "Cast" (specs:
// research/VISUAL_REFS.md §4); the scenes stage them by id (R.hyder, R.highlander, ...) and crowd(i, kind) gives seeded
// extras. THE FACE AND ACTING SYSTEM STAYS EXACTLY AS IT IS (the user: "perfect"): toon.ts / toonbase.ts faces,
// expressions, visemes, head turns, in-betweens. Characters plug into it through Outfit + Outfit.tx (dress.ts: the coat
// kinds jama / mysore / regimental / tail / great, RDress legs / belts / hair / sideburns) and new hat names
// (hyderTurban, sepoyTurban, featherBonnet, tricorn, bicorne, bandage, topper, roundHat). Importing this module also
// registers the hand props (props.ts) and the animal cards / 3D horse (animals.ts).
// SKIN (main's decision, 2026-11-08): every face in the established Ink Frames cream range (people.ts SKIN_IN), Indians
// and Europeans alike; identity comes from costume, headgear, hair and props. flushed() gives the British officers a
// temporary sunburn flush for the heat gag.
// Sensitivity: Hyder clean-shaven (no beard, no moustache), no crown, no tiger motifs; no script or emblems anywhere;
// sepoys stand in the British square; bearers are dignified extras.
import type { Outfit } from "./toon";
import { GOLD } from "./toon";
import type { TOutfit } from "./dress";
import { COAT } from "./dress";
import { bare, JUTI, SKIN_IN } from "./people";
import { mix } from "./toonbase";
import "./props";
import "./animals";

/** a character: id (scene key), i (seed for blinks / idle / variety), outfit, okey (card cache key: one per look),
 *  s (default card scale; kids < 1) */
export type Char = { id: string; i: number; o: Outfit; okey: string; s?: number };
const C = (id: string, i: number, o: TOutfit, s?: number): Char => ({ id, i, o: { name: id, ...o }, okey: id, s });

/** skin tones: all in the cream range (SKIN_IN), as in every earlier Ink Frames short. The keys stay for the scenes;
 *  `sunburn` is the flush colour flushed() mixes in (never a base skin) */
export const SKIN = {
  hyder: SKIN_IN[4], mysore: [SKIN_IN[2], SKIN_IN[1], SKIN_IN[4]], sepoy: SKIN_IN[2], euro: SKIN_IN[3], sunburn: "#f3a48c", pale: SKIN_IN[0],
} as const;
const HAIR_DK = "#231a26", POWDER = "#e6e2d8", GINGER = "#b5532e";
/** palette of the 1780 armies (VISUAL_REFS §3-4) */
export const KIT = {
  scarlet: "#d2492f", madder: "#a8322d", redcoat: "#b22a2e", sepoyRed: "#b9372c", white: "#f2eee4", breeches: "#f2ede2",
  rocketGreen: "#2f7d52", sepoyBlue: "#2f4a8c", gaiter: "#1b1714", navyFacing: "#26304e", buff: "#d9c08a", crimsonSash: "#8e1e35",
  artilleryBlue: "#24324f", rnBlue: "#1e2a4a", lace: "#e8c45a",
} as const;

/** the Mysore jacket (rocket men, line infantry, mahouts, cavalry): a short coloured jacket over the white knee kurta,
 *  white calf trousers, a sash (red and white for the rocket corps) */
const mysoreKit = (skin: string, jacket: string, turban: string, sash: string, stripe?: string, extra: Partial<TOutfit> = {}): TOutfit => ({
  skin, hair: HAIR_DK, top: COAT, jacket, pants: skin, boots: bare(skin), trim: "#e8c35a",
  hat: "turban", hatCol: turban, moustache: HAIR_DK, stache: "big",
  tx: { coat: { k: "mysore", hem: 0.62, skirtCol: KIT.white, belt: "sash", beltCol: sash, stripe, trim: "#e8c35a" }, r: { legs: { k: "trousers", col: "#efeae0" } } },
  ...extra,
});
/** the 18th-c. regimental coat (officers, grenadiers, gunners, RN officers) */
const regiKit = (o: { skin: string; jacket: string; facing: string; hat: string; hatCol?: string; hair?: string; build?: Outfit["build"]; inner?: string; turnback?: string;
  sash?: string; lace?: string; hem?: number; below?: "gaiters" | "boots"; r?: Partial<NonNullable<TOutfit["tx"]>["r"]> }): TOutfit => ({
  skin: o.skin, hair: o.hair ?? POWDER, build: o.build ?? "adult", top: COAT, jacket: o.jacket, pants: KIT.breeches, boots: KIT.gaiter, hat: o.hat, hatCol: o.hatCol ?? "#1f1d22",
  tx: {
    coat: { k: "regimental", hem: o.hem ?? 0.74, facing: o.facing, inner: o.inner ?? KIT.breeches, turnback: o.turnback ?? KIT.breeches, belt: o.sash ? "sash" : undefined, beltCol: o.sash, lace: o.lace },
    r: { hair: o.hair && o.hair !== POWDER ? "crop" : "powdered", legs: { k: "breeches", col: KIT.breeches, below: { k: o.below ?? "gaiters", col: KIT.gaiter } }, ...(o.r ?? {}) },
  },
});

export const R = {
  // ---------------- the Mysore side (1780) ----------------
  /** HYDER ALI (about 58): stout, CLEAN-SHAVEN (no beard, no moustache), the white muslin jama (a fitted bodice and a
   *  full ankle skirt: a white triangle), the big WHITE turban with a gold sarpech, a ruby and a short white plume, the
   *  rose-crimson patka with gold tassels, red slippers. No crown, no tiger motifs. Props: "letter"; pose "flick". */
  hyder: C("hyder", 1, {
    skin: SKIN.hyder, hair: HAIR_DK, build: "stout", top: COAT, jacket: "#f5f2ea", pants: "#f5f2ea", boots: "#9e2b2b", trim: "#d6cdbe",
    hat: "hyderTurban", hatCol: "#f8f5ee", gem: "#b02a37",
    tx: { coat: { k: "jama", hem: 0.06, belt: "sash", beltCol: "#c2475a", tassel: "#e0b341" } },
  }),
  /** the hook's ROCKET MAN: short scarlet jacket, white knee kurta and calf trousers, the red-and-white striped sash, a
   *  tan shoulder belt with a dagger, the deep green turban, moustache, BARE FEET. Props: "rocketStaff" (march),
   *  "rocketFire" (firing), "swordRocket" (the hook macro), "slowMatch" */
  rocketMan: C("rocketMan", 2, mysoreKit(SKIN.mysore[0], KIT.scarlet, KIT.rocketGreen, "#b3302e", "#f2efe6", { tx: { coat: { k: "mysore", hem: 0.62, skirtCol: KIT.white, belt: "sash", beltCol: "#b3302e", stripe: "#f2efe6", trim: "#e8c35a" }, r: { legs: { k: "trousers", col: "#efeae0" }, shoulderBelt: "#b48a55" } } })),
  /** a Mysore LINE INFANTRYMAN: the same scarlet jacket and white trousers, a red / blue / white turban, a matchlock */
  infantry: C("infantry", 12, mysoreKit(SKIN.mysore[1], KIT.scarlet, "#3b6fa8", "#e8c35a", undefined, { stache: "thin" })),
  /** the MAHOUT on the elephant's neck: red jacket, green turban (Pollilur mural); prop "ankus" */
  mahout: C("mahout", 3, mysoreKit(SKIN.mysore[2], "#b83a2e", "#3c8c5a", "#e3b03a", undefined, { stache: "thin" })),
  /** the PARASOL BEARER (red jacket, green turban) who holds the crimson "parasol" over Hyder */
  parasolBearer: C("parasolBearer", 13, mysoreKit(SKIN.mysore[1], "#b83a2e", "#3c8c5a", "#e3b03a", undefined, { stache: "big" })),
  /** a Mysore CAVALRYMAN for the 3D horse (mode "ride"): a blue tunic, turban, curved "sword" and "shield" */
  cavalry: C("cavalry", 14, mysoreKit(SKIN.mysore[0], "#3b6fa8", "#b83a2e", "#e3b03a", undefined, { stache: "big" })),
  // ---------------- the British (1780) ----------------
  /** the HIGHLAND OFFICER of the 73rd: scarlet jacket with buff facings, the crimson sash over the shoulder and a white
   *  sword belt, the kilt (Government sett) with the white sporran, red-and-white diced hose, the black FEATHER BONNET
   *  with a white hackle, ginger hair and long sideburns. Props: "spyglass". flushed(R.highlander, k) = sunburn gag */
  highlander: C("highlander", 4, {
    skin: SKIN.euro, hair: GINGER, build: "adult", top: "jacket", jacket: KIT.redcoat, lower: "shorts", lowerCol: "#1f4a33", pants: SKIN.euro, boots: "#1b1714",
    hat: "featherBonnet", hatCol: "#1b1a1e",
    tx: { r: { hair: "crop", burns: "long", lapels: KIT.buff, waistcoat: KIT.breeches, buttons: KIT.lace, shoulderSash: KIT.crimsonSash, shoulderBelt: "#f2efe6", cuffs: KIT.buff,
      legs: { k: "kilt", col: "#1f4a33", below: { k: "hose", col: "#c8283a", col2: "#f4f0e6" } }, kilt: { base: "#1f4a33", check: "#1c2b4a", line: "#121212", sporran: "#eee8db" } } },
  }),
  /** the COMPANY OFFICER: the madder-red long-skirted coat with dark facings and white turnbacks, the black TRICORN with
   *  gold lace, the gilt gorget, the crimson waist sash, white breeches, black gaiters, powdered hair with a queue.
   *  Props: "teaCup" (night), "spyglass" */
  officer: C("officer", 5, regiKit({ skin: SKIN.euro, jacket: KIT.madder, facing: KIT.navyFacing, hat: "tricorn", build: "stout", sash: KIT.crimsonSash, lace: KIT.lace, r: { gorget: true } })),
  /** COLONEL BAILLIE in his green palanquin: scarlet coat (buff facings), one gold epaulette, powdered hair, a white head
   *  BANDAGE (no blood), biting his nails (pose "bite"), then the handkerchief on his sword ("kerchiefSword") */
  baillie: C("baillie", 6, regiKit({ skin: SKIN.euro, jacket: KIT.madder, facing: KIT.buff, hat: "bandage", hatCol: "#f4f0e6", sash: KIT.crimsonSash, lace: KIT.lace, r: { epaulette: "one" } })),
  /** a MADRAS SEPOY of Baillie's column: red jacket with white facings, white crossbelts, the blue cummerbund, short white
   *  drawers with the black zig-zag hem, bare legs, black shoes, a white turban with a blue band. Prop: "brownBess".
   *  Sepoys stand IN the square: the picture never reads white vs brown */
  sepoy: C("sepoy", 7, {
    skin: SKIN.sepoy, hair: HAIR_DK, top: "jacket", jacket: KIT.sepoyRed, lower: "shorts", lowerCol: "#f4f1e8", pants: SKIN.sepoy, boots: "#1b1714",
    hat: "sepoyTurban", hatCol: "#f3efe6", hatCol3: KIT.sepoyBlue, moustache: HAIR_DK, stache: "big",
    tx: { r: { waistcoat: "#f2eee4", lapels: "#f2eee4", buttons: "#e8d9a8", crossbelts: "#f6f3ec", waistSash: { col: KIT.sepoyBlue }, cuffs: "#f2eee4", legs: { k: "drawers", col: "#f4f1e8", hem: "#1b1714" } } },
  }),
  /** a European GRENADIER of the square: red coat with buff facings, white crossbelts, breeches, gaiters, a tricorn */
  grenadier: C("grenadier", 15, regiKit({ skin: SKIN_IN[1], jacket: KIT.redcoat, facing: KIT.buff, hat: "tricorn", hair: "#5a4030", hem: 0.7, r: { crossbelts: "#f6f3ec" } })),
  /** an EIC ARTILLERYMAN: blue coat with red facings, a white belt, breeches, black boots, a black round hat */
  gunner: C("gunner", 16, regiKit({ skin: SKIN_IN[0], jacket: KIT.artilleryBlue, facing: "#b3302e", turnback: "#b3302e", hat: "roundHat", hatCol: "#1d1b22", hair: "#3a2a24", hem: 0.7, below: "boots", r: { shoulderBelt: "#f2efe6" } })),
  /** a palanquin BEARER / camp follower (dignified, never the joke): a short jacket, white dhoti, turban */
  bearer: C("bearer", 17, {
    skin: SKIN.mysore[1], hair: HAIR_DK, top: "jacket", jacket: "#3c8c5a", lower: "dhoti", lowerCol: "#efeae0", pants: SKIN.mysore[1], boots: bare(SKIN.mysore[1]),
    hat: "turban", hatCol: "#f1ede4", moustache: HAIR_DK, stache: "thin", tx: { r: { waistSash: { col: "#efeae0" } } },
  }),
  // ---------------- England 1804-07, America 1814 ----------------
  /** WILLIAM CONGREVE (32-35): clean-shaven, long sideburns, wavy hair swept up, the long open buff greatcoat with fur
   *  facings over a dark double-breasted coat and a high white cravat, black breeches, tall riding boots, the tan top
   *  hat; pleased with himself. Props: "mysoreTube" (cradle), "plans" */
  congreve: C("congreve", 8, {
    skin: SKIN.pale, hair: "#6e5440", build: "adult", top: COAT, jacket: "#d9c9a6", pants: "#1b1b1e", boots: "#141414",
    hat: "topper", hatCol: "#b08a55",
    tx: { coat: { k: "great", hem: 0.42, inner: "#1e1f26", fur: "#b9a27e" }, r: { hair: "swept", burns: "long", cravat: "#f7f4ec", legs: { k: "breeches", col: "#1b1b1e", below: { k: "boots", col: "#141414" } } } },
  }),
  /** FRANCIS SCOTT KEY (35): dark blue tailcoat with a high collar, white cravat, buff waistcoat, light pantaloons,
   *  black boots, the black beaver top hat, dark curls with side-whiskers; a lawyer, not a sailor. Props:
   *  "letterPencil". R.keyRain = the same with the rain cape (shot 16) */
  key: C("key", 9, {
    skin: SKIN.pale, hair: "#2a1d18", build: "adult", top: COAT, jacket: "#1f2a44", pants: "#d8cdb6", boots: "#141414",
    hat: "topper", hatCol: "#1a1a1a",
    tx: { coat: { k: "tail", hem: 0.7, inner: "#d9c08a" }, r: { hair: "curly", burns: "whiskers", cravat: "#f7f4ec", legs: { k: "pantaloons", col: "#d8cdb6", below: { k: "shortBoots", col: "#141414" } } } },
  }),
  keyRain: C("keyRain", 9, {
    skin: SKIN.pale, hair: "#2a1d18", build: "adult", top: COAT, jacket: "#1f2a44", pants: "#d8cdb6", boots: "#141414",
    hat: "topper", hatCol: "#1a1a1a",
    tx: { coat: { k: "tail", hem: 0.7, inner: "#d9c08a" }, r: { hair: "curly", burns: "whiskers", cravat: "#f7f4ec", cloak: "#3a3a40", legs: { k: "pantaloons", col: "#d8cdb6", below: { k: "shortBoots", col: "#141414" } } } },
  }),
  /** a ROYAL NAVY officer on Erebus (1814): blue coat with gold lace, white waistcoat and breeches, boots, the BICORNE
   *  worn athwartships */
  rnOfficer: C("rnOfficer", 18, regiKit({ skin: SKIN.euro, jacket: KIT.rnBlue, facing: KIT.rnBlue, hat: "bicorne", hatCol: "#1a1a20", hair: "#4a3426", lace: KIT.lace, hem: 0.72, below: "boots", r: { epaulette: "one", burns: "short" } })),
  /** a Woolwich laboratory hand: shirtsleeves rolled up, a buff leather apron, breeches and stockings, a round felt hat */
  labHand: C("labHand", 10, {
    skin: SKIN.pale, hair: "#5a4030", top: "shirt", jacket: "#efe8da", pants: "#5a4a3a", boots: "#3a2a24",
    hat: "roundHat", hatCol: "#5a4a3c",
    tx: { apron: { col: "#cdb89a", leather: true }, r: { rolled: true, hair: "crop", legs: { k: "breeches", col: "#5a4a3a", below: { k: "stockings", col: "#d9d2c4" } } } },
  }),
  /** the PAINTER who stencils the crate (Woolwich): a canvas apron, shirtsleeves; prop "brush" */
  painter: C("painter", 19, {
    skin: SKIN_IN[1], hair: "#8a6a48", top: "shirt", jacket: "#e9e2d2", pants: "#4a4038", boots: "#3a2a24",
    hat: "roundHat", hatCol: "#3a3430",
    tx: { apron: { col: "#e6dfcf" }, r: { rolled: true, hair: "crop", burns: "short", legs: { k: "breeches", col: "#4a4038", below: { k: "stockings", col: "#d9d2c4" } } } },
  }),
  // ---------------- today ----------------
  /** a stadium fan (generic, no team colours, no logos: navy + white): hand on heart; prop "phone" */
  fan: C("fan", 11, {
    skin: SKIN.pale, hair: "#3a2a24", hairK: "short", top: "shirt", jacket: "#1f2a44", pants: "#3c5a8a", boots: "#f4f4f0",
    tx: { r: { tee: "crew", legs: { k: "jeans", col: "#3c5a8a" } } },
  }),
} satisfies Record<string, Char>;
export type CharId = keyof typeof R;

/** the heat gag: the same character with a sunburn flush (k 0..1, quantised to tenths: one card per step) */
export const flushed = (c: Char, k: number): Char => {
  const q = Math.round(Math.max(0, Math.min(1, k)) * 10) / 10;
  if (q <= 0) return c;
  const skin = mix(c.o.skin ?? SKIN.euro, SKIN.sunburn, 0.55 * q);
  return { ...c, o: { ...c.o, skin, pants: c.o.pants === c.o.skin ? skin : c.o.pants }, okey: `${c.okey}|flush${q}` };
};

/** seeded extras:
 *  mysore   Mysore line infantry: scarlet jackets, white trousers, bare feet, turbans in red / blue / white
 *  rocket   rocket men: as R.rocketMan, turban greens, moustaches
 *  cavalry  Mysore cavalry riders (tunics blue / green / red / white, turbans): mount them with horseCue
 *  sepoy    Madras sepoys (as R.sepoy, moustache variants)
 *  redcoat  the European half of the square: grenadiers (tricorns, crossbelts) and 73rd Highlanders (feather bonnets)
 *  gunner   EIC artillerymen (blue coats, round hats)
 *  bearer   bearers and camp followers (dignified, never the joke): a coloured jacket, white dhoti, turban
 *  hand     Woolwich laboratory hands
 *  rn       Royal Navy rocket crews (blue jackets, red facings, round hats)
 *  fan      the stadium crowd (navy + white, no logos)
 *  lady     the Diwali thought bubble (after "Ladies Celebrating Diwali", c. 1760): long ghagra with a gold border, a sheer
 *           odhni over the head, pearls; give them hold "sparkler" (stylised, respectful; no deities) */
export type CrowdKind = "mysore" | "rocket" | "cavalry" | "sepoy" | "redcoat" | "gunner" | "bearer" | "hand" | "rn" | "fan" | "lady";
const LOOKS: Record<CrowdKind, number> = { mysore: 6, rocket: 4, cavalry: 4, sepoy: 4, redcoat: 4, gunner: 2, bearer: 4, hand: 3, rn: 2, fan: 8, lady: 3 };
const TURBANS = ["#b83a2e", "#3b6fa8", "#f1ede4"] as const;
const lookOf = (kind: CrowdKind, k: number): TOutfit => {
  const sk = SKIN.mysore[k % 3];
  switch (kind) {
    case "mysore": return mysoreKit(sk, k % 2 ? "#c9412b" : KIT.scarlet, TURBANS[k % 3], k % 2 ? "#e3b03a" : "#f1ede4", undefined, { stache: k % 3 === 1 ? "thin" : "big" });
    case "rocket": return { ...(R.rocketMan.o as TOutfit), skin: sk, pants: sk, boots: bare(sk), hatCol: mix(KIT.rocketGreen, "#1d5a3a", (k % 2) * 0.6), stache: k % 3 === 2 ? "thin" : "big" };
    case "cavalry": return mysoreKit(sk, ["#3b6fa8", "#3c8c5a", "#b83a2e", "#f1ede4"][k], TURBANS[(k + 1) % 3], "#e3b03a", undefined, { stache: k % 2 ? "thin" : "big" });
    case "sepoy": return { ...(R.sepoy.o as TOutfit), skin: SKIN_IN[(k + 1) % 5], pants: SKIN_IN[(k + 1) % 5], stache: k % 2 ? "thin" : "big" };
    case "redcoat": return k % 2
      ? { ...(R.highlander.o as TOutfit), skin: SKIN_IN[k % 5], pants: SKIN_IN[k % 5], hair: ["#b5532e", "#5a4030", "#3a2a24"][k % 3], tx: { r: { ...(R.highlander.o as TOutfit).tx!.r, burns: "short", shoulderSash: undefined, crossbelts: "#f6f3ec", shoulderBelt: undefined } } }
      : { ...(R.grenadier.o as TOutfit), skin: SKIN_IN[(k + 2) % 5], hair: ["#5a4030", "#3a2a24", "#8a6a48"][k % 3] };
    case "gunner": return { ...(R.gunner.o as TOutfit), skin: SKIN_IN[(k + 3) % 5], hair: ["#3a2a24", "#6a4a30"][k] };
    case "bearer": return { ...(R.bearer.o as TOutfit), skin: SKIN.mysore[(k + 1) % 3], pants: SKIN.mysore[(k + 1) % 3], boots: bare(SKIN.mysore[(k + 1) % 3]), jacket: ["#b83a2e", "#3c8c5a", "#3b6fa8", "#e3b03a"][k], hatCol: ["#f1ede4", "#b83a2e", "#3c8c5a", "#f1ede4"][k] };
    case "hand": return { ...(R.labHand.o as TOutfit), hair: ["#5a4030", "#2a1d18", "#8a6a48"][k], hatCol: ["#5a4a3c", "#2a2a30", "#6a5a48"][k], skin: SKIN_IN[k + 1] };
    case "rn": return regiKit({ skin: SKIN_IN[(k + 1) % 5], jacket: KIT.rnBlue, facing: "#b3302e", turnback: "#b3302e", hat: "roundHat", hatCol: "#1d1b22", hair: ["#3a2a24", "#8a6a48"][k], hem: 0.66, below: "boots" });
    case "lady": {
      const sk = SKIN_IN[[0, 3, 1][k]], ghagra = ["#e4865a", "#7f9c48", "#8a6aa8"][k];
      return {
        skin: sk, hair: "#231a26", hairK: "part", top: "blouse", jacket: ["#e8b84a", "#e4a05a", "#d8b060"][k], lower: "skirt", lowerCol: ghagra, border: "#e3b03a", zari: "#fff1b0",
        pants: sk, boots: bare(sk), bangles: "#e3b03a", necklace: "pearl", earrings: "#e3b03a",
        tx: { odhni: { col: ["#f0d890", "#f2c8a8", "#d8e0f0"][k], dots: "#fff6e6", border: "#c9a043" } },
      };
    }
    case "fan": {
      const girl = k % 2 === 1, navy = k % 4 < 2;
      return {
        skin: SKIN_IN[k % 5], hair: ["#3a2a24", "#1c1620", "#8a6a48", "#c8a060", "#231a26", "#5a4030", "#6e4a30", "#2a2028"][k], hairK: girl ? (k % 3 ? "long" : "bun") : (k % 3 ? "short" : "curls"),
        top: "shirt", jacket: navy ? "#1f2a44" : "#f4f4f0", pants: ["#3c5a8a", "#2a2f3e", "#4a5a7a"][k % 3], boots: k % 3 ? "#f4f4f0" : "#2a2a30",
        tx: { r: { tee: k % 3 === 2 ? "hood" : "crew", legs: { k: "jeans", col: ["#3c5a8a", "#2a2f3e", "#4a5a7a"][k % 3] } } },
      };
    }
  }
};
export const crowd = (i: number, kind: CrowdKind): Char => {
  const n = LOOKS[kind], k = ((i % n) + n) % n, seed = 40 + i * 7;
  return { id: `${kind}${i}`, i: seed, o: { ...lookOf(kind, k), name: `${kind}${k}` } as Outfit, okey: `${kind}${k}` };
};
export const CAST_LIST: Char[] = Object.values(R);
/** kept for builders that want a shoe colour (Tughlaq's juti) */
export const SHOE = JUTI;
void GOLD;
