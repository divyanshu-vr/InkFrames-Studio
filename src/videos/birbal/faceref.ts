// FACE REGRESSION outfits of "Birbal's Khichdi" (owned by CAST). A FROZEN, literal copy of the foundation's placeholder
// roster (rcast.ts + people.ts as they were on 2026-11-13, before CAST dressed the film). The sheet draws them as the
// "F " cards (sheet.ts): the same busts, visemes and profiles the foundation's "B " / "M " cards showed. They must stay
// PIXEL-IDENTICAL whatever CAST changes in dress.ts / people.ts / props.ts: that is the proof that the frozen face and
// acting system (toon.ts, toonbase.ts) and the old costume paths still draw exactly what the user approved.
//   node scripts/birbal_faceref.mjs            (renders the F pages and compares them with out/birbal/cast/base/)
// NEVER edit the outfits below. Nothing in the film uses them.
import type { Outfit } from "./toon";
import type { TOutfit } from "./dress";
import { COAT } from "./dress";
import { pick, mix, GOLD } from "./toonbase";

const SKIN_REF = ["#ffe8d2", "#fbdcbc", "#f7d2ae", "#fae3c8", "#f2c9a2"] as const;
const HAIR_REF = ["#231a26", "#2e2028", "#1c1620", "#3a2a24"] as const;
const bareRef = (skin: string) => mix(skin, "#8a5a3a", 0.42);
const HAIR_DK = "#231a26", GREY = "#5a5560";
const K = { jamaCream: "#f3ebdd", shawl: "#c9a36b", madder: "#b3392b", saffron: "#e8b33a", sashGreen: "#3c7a4e", akbarTurban: "#d4552b",
  undyed: "#ede6d8", runner: "#d46d28", indigo: "#3f5f8a", helmet: "#f2c230", shirt: "#3f6fa8" } as const;

const amirRef = (i: number): TOutfit => {
  const k = i % 6, s = 1300 + k * 23, hair = pick(HAIR_REF, s, 2), skin = pick(SKIN_REF, s, 1);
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
const guardRef = (i: number): TOutfit => {
  const k = i % 4, s = 1500 + k * 29, hair = pick(HAIR_REF, s, 2), red = k % 2 === 0;
  const coat = red ? "#a8322e" : "#2e7d4f";
  return {
    name: `guard${k}`, skin: pick(SKIN_REF, s, 1), hair, build: k === 3 ? "big" : "adult", top: COAT, jacket: coat, pants: "#3a2a24", boots: "#3a2a24", trim: "#c9a043",
    hat: "helmet", moustache: hair, stache: "big",
    tx: { coat: { k: "guard", hem: 0.42, trim: "#c9a043", belt: "leather", boots: "#4a3428" }, scabbard: true, bd: k >= 2 ? { k: "short", col: mix(hair, "#7a6268", 0.25) } : undefined },
  };
};
const villagerRef = (i: number): TOutfit => {
  const k = i % 8, s = 1700 + k * 31, skin = pick(SKIN_REF, s, 1), hair = pick(HAIR_REF, s, 2);
  if (k % 2 === 0) {
    const band = k % 4 === 0;
    return {
      name: `villager${k}`, skin, hair, build: k === 6 ? "stout" : "adult", top: "bare", jacket: skin, lower: "dhoti", lowerCol: pick(["#efe6d2", "#e8dfc9", "#f3eadb"] as const, s, 3),
      pants: skin, boots: bareRef(skin), hat: band ? "headband" : "smallTurban", hatCol: pick(["#d9a21b", "#f3eadb", "#c8283a", "#e8892a", "#efe6d2"] as const, s, 4),
      moustache: hair, stache: k % 3 ? "big" : "thin",
      tx: { hairT: band ? "topknot" : undefined, chest: k === 6 ? "belly" : undefined },
    };
  }
  const ghagra = pick(["#2d3f73", "#a8322d", "#2d3f73", "#7a2d3e"] as const, s, 3), odh = pick(["#d9a21b", "#c8283a", "#e8892a", "#2f9a5a"] as const, s, 5);
  return {
    name: `villager${k}`, skin, hair, top: "blouse", jacket: pick(["#c8283a", "#2f9a5a", "#d9a21b", "#e8892a"] as const, s, 4), lower: "skirt", lowerCol: ghagra,
    pants: skin, boots: bareRef(skin), bangles: pick(["#c8283a", GOLD, "#2f9a5a"] as const, s, 6), anklets: true,
    tx: { odhni: { col: odh, dots: "#fff6e6", border: odh === "#c8283a" ? "#e8892a" : "#a8322d" }, midriff: true },
  };
};
const C = (id: string, o: TOutfit): Outfit => ({ ...o, name: id });

/** the foundation's six leads, exactly as rcast.ts R had them */
export const REF = {
  birbal: C("birbal", {
    skin: SKIN_REF[1], hair: HAIR_DK, build: "adult", top: COAT, jacket: K.jamaCream, pants: K.jamaCream, boots: bareRef(SKIN_REF[1]), trim: K.shawl,
    hat: "turban", hatCol: K.madder, moustache: GREY, stache: "thin", tilak: "dot",
    tx: { coat: { k: "jama", hem: 0.2, belt: "sash", beltCol: K.shawl } },
  }),
  akbar: C("akbar", {
    skin: SKIN_REF[3], hair: HAIR_DK, build: "stout", top: COAT, jacket: K.saffron, pants: "#f5f2ea", boots: "#7a3b2a", trim: "#c98a1e",
    hat: "hyderTurban", hatCol: K.akbarTurban, gem: "#3c7a4e", moustache: HAIR_DK, stache: "big",
    tx: { coat: { k: "jama", hem: 0.34, belt: "sash", beltCol: K.sashGreen, tassel: "#e0b341" } },
  }),
  poorMan: C("poorMan", { ...villagerRef(0), skin: SKIN_REF[2], pants: SKIN_REF[2], jacket: SKIN_REF[2], boots: bareRef(SKIN_REF[2]), lowerCol: K.undyed, hat: "smallTurban", hatCol: K.undyed }),
  messenger: C("messenger", { ...guardRef(1), jacket: K.runner, hat: "turban", hatCol: K.undyed, tx: { coat: { k: "guard", hem: 0.42, trim: K.indigo, belt: "sash", beltCol: K.indigo } } }),
  contractor: C("contractor", {
    skin: SKIN_REF[1], hair: HAIR_DK, hairK: "short", top: "shirt", jacket: K.shirt, pants: "#6e6a64", boots: "#3a2a24",
    hat: "roundHat", hatCol: K.helmet, moustache: GREY, stache: "thin",
    tx: { r: { tee: "crew", legs: { k: "jeans", col: "#6e6a64" } } },
  }),
  owner: C("owner", {
    skin: SKIN_REF[3], hair: HAIR_DK, hairK: "part", top: "blouse", jacket: K.saffron, lower: "skirt", lowerCol: K.saffron, border: K.sashGreen,
    pants: SKIN_REF[3], boots: bareRef(SKIN_REF[3]), bangles: "#e3b03a",
    tx: { odhni: { col: "#f0d890", dots: "#fff6e6", border: K.sashGreen } },
  }),
} satisfies Record<string, Outfit>;
export type RefId = keyof typeof REF;
/** the foundation's courtiers (the Tughlaq amirs), lake guards (the palace guards) and extras */
export const refCourtier = (k: number): Outfit => ({ ...amirRef(k), name: `courtier${k}` });
export const refGuard = (k: number): Outfit => ({ ...guardRef(k), name: `lakeGuard${k}` });
export const refTown = (i: number): Outfit => ({ ...villagerRef(i), name: `town${i}` });
