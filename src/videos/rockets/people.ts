// The people of "The Sultan Who Minted His Own Problem" as data (owned by CAST): seeded crowd builders for the 1330
// court (amirs, guards), the village (men, women, kids), the queue with sacks, and today's classroom. Every look is an
// Outfit for bodyFront / bodySide (toon.ts) plus the film's costume extensions in Outfit.tx (dress.ts TX), drawn by
// dress.ts. Colours and garments: research/COURT_FORT_COSTUME.md §3, research/VILLAGE_MARKET_MODERN.md §2 + §5.
// Pure functions of their inputs; a builder only depends on i modulo its look count, so the card cache key
// (`${kind}${i % n}`) always matches the look.
import type { TOutfit } from "./dress";
import { COAT } from "./dress";
import { pick, rnd, mix } from "./toonbase";
import { GOLD, INK } from "./toonbase";

/** near-white to warm cream faces (the reference channel's range: all land at luma >= ~0.82) */
export const SKIN_IN = ["#ffe8d2", "#fbdcbc", "#f7d2ae", "#fae3c8", "#f2c9a2"] as const;
export const HAIR = ["#231a26", "#2e2028", "#1c1620", "#3a2a24"] as const;
/** barefoot: the foot strokes in a deeper skin tone */
export const bare = (skin: string) => mix(skin, "#8a5a3a", 0.42);
export const JUTI = "#6b4a2f";
/** look counts per crowd kind (the card cache key cycles with them) */
export const LOOKS = { court: 6, guard: 4, village: 8, queue: 8, class: 8 } as const;

// ---------------- the court, 1330 ----------------
/** amirs: the Turkic coat in green, blue or ochre with gold tiraz bands, short turbans round a felt cap or brimmed
 *  caps, plaited hair, beards. Never crimson + gold cap (that is the Sultan). */
export const amir = (i: number): TOutfit => {
  const k = i % LOOKS.court, s = 1300 + k * 23, hair = pick(HAIR, s, 2), skin = pick(SKIN_IN, s, 1);
  const coat = ["#3f8f5a", "#3563a8", "#c98f2a", "#2f7f6f", "#2c4f8f", "#a87a24"][k];
  const turban = k % 2 === 0, beard = k % 3 !== 1;
  return {
    name: `amir${k}`, skin, hair, build: k === 4 ? "stout" : "adult", top: COAT, jacket: coat, pants: "#3a2a24", boots: "#3a2a24", trim: mix(coat, "#ffffff", 0.45),
    hat: turban ? "amirTurban" : "brimCap", hatCol: k % 3 === 2 ? "#efe6d2" : "#f7f4ee", hatCol2: pick(["#a8322e", "#2f4f8f", "#6a3d7a"] as const, s, 4), gem: GOLD,
    moustache: hair, stache: k % 2 ? "thin" : "big",
    tx: {
      coat: { k: "tatar", hem: 0.3, trim: mix(coat, "#ffffff", 0.5), belt: "leather", boots: "#3a2a24", tiraz: GOLD },
      bd: beard ? { k: k === 2 ? "full" : "short", col: mix(hair, "#7a6268", 0.25) } : undefined,
      plaits: k % 2 === 1 ? pick(["#c8283a", "#2f4f8f", "#e0a030"] as const, s, 5) : undefined,
    },
  };
};
/** palace guards: knee coat over mail (red or green), conical helmet with a mail aventail, a sword at the hip
 *  (their round shields are hand props: hold "shield") */
export const guard = (i: number): TOutfit => {
  const k = i % LOOKS.guard, s = 1500 + k * 29, hair = pick(HAIR, s, 2), red = k % 2 === 0;
  const coat = red ? "#a8322e" : "#2e7d4f";
  return {
    name: `guard${k}`, skin: pick(SKIN_IN, s, 1), hair, build: k === 3 ? "big" : "adult", top: COAT, jacket: coat, pants: "#3a2a24", boots: "#3a2a24", trim: "#c9a043",
    hat: "helmet", moustache: hair, stache: "big",
    tx: { coat: { k: "guard", hem: 0.42, trim: "#c9a043", belt: "leather", boots: "#4a3428" }, scabbard: true, bd: k >= 2 ? { k: "short", col: mix(hair, "#7a6268", 0.25) } : undefined },
  };
};

// ---------------- the village, 1330 ----------------
/** villagers: men (bare chest, knee dhoti, small turban or headband with a topknot) and women (choli, ghagra in indigo
 *  or madder, odhni with tie-dye dots, bangles, anklets). Even = man, odd = woman. */
export const villager = (i: number): TOutfit => {
  const k = i % LOOKS.village, s = 1700 + k * 31, skin = pick(SKIN_IN, s, 1), hair = pick(HAIR, s, 2);
  if (k % 2 === 0) {
    const band = k % 4 === 0;
    return {
      name: `villager${k}`, skin, hair, build: k === 6 ? "stout" : "adult", top: "bare", jacket: skin, lower: "dhoti", lowerCol: pick(["#efe6d2", "#e8dfc9", "#f3eadb"] as const, s, 3),
      pants: skin, boots: bare(skin), hat: band ? "headband" : "smallTurban", hatCol: pick(["#d9a21b", "#f3eadb", "#c8283a", "#e8892a", "#efe6d2"] as const, s, 4),
      moustache: hair, stache: k % 3 ? "big" : "thin",
      tx: { hairT: band ? "topknot" : undefined, chest: k === 6 ? "belly" : undefined },
    };
  }
  const ghagra = pick(["#2d3f73", "#a8322d", "#2d3f73", "#7a2d3e"] as const, s, 3), odh = pick(["#d9a21b", "#c8283a", "#e8892a", "#2f9a5a"] as const, s, 5);
  return {
    name: `villager${k}`, skin, hair, top: "blouse", jacket: pick(["#c8283a", "#2f9a5a", "#d9a21b", "#e8892a"] as const, s, 4), lower: "skirt", lowerCol: ghagra,
    pants: skin, boots: bare(skin), bangles: pick(["#c8283a", GOLD, "#2f9a5a"] as const, s, 6), anklets: true,
    tx: { odhni: { col: odh, dots: "#fff6e6", border: odh === "#c8283a" ? "#e8892a" : "#a8322d" }, midriff: true },
  };
};
/** village kids: topknot, bare chest, a little knee dhoti, barefoot */
export const villageKid = (i: number): TOutfit => {
  const s = 1900 + i * 13, skin = pick(SKIN_IN, s, 1);
  return { name: `vkid${i % 4}`, build: "kid", skin, hair: pick(HAIR, s, 2), top: "bare", jacket: skin, lower: "dhoti", lowerCol: pick(["#f3eadb", "#e8dfc9"] as const, s, 3),
    pants: skin, boots: bare(skin), tx: { hairT: "topknot", hitched: true, chest: "belly" } };
};
/** the queue at the fort gate: villagers carrying their copper (sacks on the back, baskets or pots on the head) */
export const queuer = (i: number): TOutfit => {
  const k = i % LOOKS.queue, v = villager(k + 3), load = (["sack", "basket", "sack", "pot", "sack", "potBrass", "sack", "basket"] as const)[k];
  return { ...v, name: `queue${k}`, tx: { ...(v.tx ?? {}), load } };
};

// ---------------- today ----------------
const NAVY = "#1f2a44";
/** schoolkids: white shirt, navy, striped tie; boys in shorts with white socks, girls in a pinafore with pigtails */
export const schoolKid = (i: number): TOutfit => {
  const k = i % LOOKS.class, s = 2100 + k * 17, skin = pick(SKIN_IN, s, 1), girl = k % 2 === 1;
  const base = { build: "kid" as const, skin, hair: pick(HAIR, s, 2), jacket: "#f7f7f4", top: "shirt" as const, pants: skin, boots: "#26222a" };
  const tie = { col: NAVY, stripe: k % 4 < 2 ? "#6ea0d8" : "#c8283a" };
  if (girl) return { ...base, name: `classKid${k}`, lower: "skirt", lowerCol: NAVY, hatCol: pick(["#c8283a", "#ffffff", "#2f6aa8"] as const, s, 3),
    tx: { hairT: "pigtails", tie, pinafore: NAVY, skirtHem: 0.5, socks: true } };
  return { ...base, name: `classKid${k}`, lower: "shorts", lowerCol: NAVY, tx: { hairT: "school", tie, socks: true } };
};
void rnd; void INK;
