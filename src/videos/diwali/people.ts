// The human cast of the Diwali short as data (owned by the CHAR agent): seven narrators, regional townsfolk, kids,
// Bengali dhakis, priests / courtiers and the seeded kings. Everything is an Outfit for bodyFront / bodySide (toon.ts);
// the costume parts are drawn by dress.ts. Pure functions of their inputs (seeded variety only).
import type { Outfit, Hat } from "./toonbase";
import { rnd, pick, mix } from "./toonbase";
/** beards a touch lighter than the hair so they do not merge with the plum outline */
const beardOf = (hair: string) => mix(hair, "#7a6268", 0.3);
import { GOLD } from "./toonbase";

/** near-white to warm cream faces, the reference channel's range (all land at luma >= ~0.82) */
export const SKIN_IN = ["#ffe8d2", "#fbdcbc", "#f7d2ae", "#fae3c8", "#f2c9a2"] as const;
const HAIR = ["#231a26", "#2e2028", "#1c1620", "#3a2a24"] as const;
const FEET = "#7a4a2c";

export type Narrator = "ayodhya" | "goa" | "gujarat" | "maharashtra" | "bengal" | "jain" | "sikh";
export const NARRATOR: Record<Narrator, Outfit> = {
  /** grandmother from Ayodhya / UP: cream cotton saree, saffron border, pallu over the head, round glasses, white bun, red tilak dot */
  ayodhya: {
    name: "ayodhya", build: "elder", skin: "#fbe3c8", jacket: "#f0b23a", blouse: "#f0b23a",
    lower: "saree", lowerCol: "#f8f0dc", border: "#f07a1a", zari: GOLD, pallu: "head", palluCol: "#f8f0dc",
    hairK: "bun", hair: "#ece8f0", glasses: true, bindi: "#d4142b", bangles: "#d4142b",
    pants: "#7a6a5a", boots: FEET,
  },
  /** Goan boy (~10): red cap, yellow shirt, blue shorts (the attires chart) */
  goa: {
    name: "goa", build: "kid", skin: "#fbe0c4", jacket: "#f6c228", top: "shirt", buttons: "#ffffff",
    lower: "shorts", lowerCol: "#2f5fb0", pants: "#2f5fb0", boots: FEET, hat: "cap", cap: "#d8392c",
  },
  /** stout Gujarati merchant: bright pagdi, white kediyu with an embroidered yoke, white dhoti, thick moustache, gold chain */
  gujarat: {
    name: "gujarat", build: "stout", skin: "#f7d6b4", jacket: "#fbf8f0", top: "kediyu", trim: "#c8343c",
    lower: "dhoti", lowerCol: "#fbf8f0", pants: "#e9e2d2", boots: FEET,
    hat: "pagdi", hatCol: "#d63a2c", hatCol2: "#f6c228", hatCol3: "#2e8b57",
    moustache: "#241a22", stache: "big", necklace: "chain", tilak: "dot",
  },
  /** Maharashtrian woman: green nauvari with a pink border, pink blouse, nath, crescent bindi, gajra on the bun, green bangles */
  maharashtra: {
    name: "maharashtra", skin: "#fbe0c4", jacket: "#e8457a", blouse: "#e8457a",
    lower: "nauvari", lowerCol: "#1f9a52", palluCol: "#1f9a52", border: "#e8457a", zari: GOLD, pallu: "shoulder",
    hairK: "bun", hair: "#211821", gajra: true, nath: true, bindi: "#9b1b30", bindiK: "crescent", bangles: "#2fbf5a",
    necklace: "mangal", pants: "#1f9a52", boots: FEET,
  },
  /** Bengali woman: white saree with the red border (laal paar), red blouse, sindoor, big red bindi, shakha-pola */
  bengal: {
    name: "bengal", skin: "#fbe3c8", jacket: "#d4142b", blouse: "#d4142b",
    lower: "saree", lowerCol: "#fbf8f2", border: "#d4142b", zari: GOLD, pallu: "shoulder",
    hairK: "bun", hair: "#1c1520", sindoor: true, bindi: "#d4142b", bangles: "shakha", necklace: "haar",
    pants: "#d9d2c8", boots: FEET,
  },
  /** Jain lay woman: simple white saree with a yellow border, pallu spread over the front, calm */
  jain: {
    name: "jain", skin: "#fbe5cc", jacket: "#f3dfa6", blouse: "#f3dfa6",
    lower: "saree", lowerCol: "#fdfaf2", border: "#efbe2a", pallu: "front",
    hairK: "bun", hair: "#231a26", bindi: "#c8102e", bangles: "#efbe2a",
    pants: "#d9d2c8", boots: FEET,
  },
  /** Sikh man: navy dastar with a saffron fifty, full neat beard, kara, cream kurta-pyjama; dignified */
  sikh: {
    name: "sikh", skin: "#f7d6b4", jacket: "#f6f1e4", top: "kurta", trim: "#e9e1cc",
    pants: "#f6f1e4", boots: "#5a3b2a", hat: "dastar", hatCol: "#1f3a7a", hatCol2: "#f28c28",
    beard: "#3b2c31", beardK: "full", moustache: "#3b2c31", kara: true,
  },
};

// ---------------- regional townsfolk ----------------
export type Region = "up" | "goa" | "gujarat" | "maharashtra" | "bengal" | "punjab";
const SAREE = ["#d4283a", "#f07a1a", "#e8457a", "#f6c228", "#2f9a5a", "#7b3fbf", "#1f7fbf", "#c2185b"] as const;
const KURTA = ["#fbf8f0", "#f6ecd6", "#f9d27a", "#bfe0f2", "#f2b27a", "#d9ecd0", "#f4d6e4"] as const;
const BORDER = ["#f2c14e", "#d4142b", "#2f9a5a", "#7b2d8e", "#f07a1a"] as const;

/** a townsperson of a region; even i = man, odd i = woman (seeded variety of colours, drapes, headwear) */
export const folk = (i: number, region: Region): Outfit => {
  const s = 300 + i * 17 + region.length * 101, man = i % 2 === 0;
  const skin = pick(SKIN_IN, s, 1), hair = pick(HAIR, s, 2);
  const base = { skin, hair, boots: FEET, name: `${region}${i}` };
  if (region === "punjab") {
    if (man) return { ...base, jacket: pick(KURTA, s, 3), top: "kurta", pants: "#f6f1e4", hat: "dastar",
      hatCol: pick(["#1f3a7a", "#f28c28", "#c8102e", "#f2c228", "#7b2d8e", "#2f9a5a"] as const, s, 4), hatCol2: pick(["#f28c28", "#1f3a7a", "#fbf8f0"] as const, s, 5),
      beard: beardOf(hair), beardK: "full", moustache: beardOf(hair), kara: true };
    const c = pick(["#e8457a", "#f07a1a", "#2f9a5a", "#7b3fbf", "#1f7fbf"] as const, s, 6);
    return { ...base, jacket: c, top: "kameez", trim: GOLD, lower: "salwar", lowerCol: pick(["#fbf8f0", "#f6c228", "#e8457a"] as const, s, 7), pants: "#fbf8f0",
      stole: pick(["#f28c28", "#f6c228", "#e8457a"] as const, s, 8), stoleK: "dupatta", hairK: "braid", hatCol: "#d4142b", bindi: "#d4142b", bangles: GOLD };
  }
  if (!man) {
    // women: sarees (nauvari in Maharashtra, laal paar / red in Bengal, kunbi check in Goa, chaniya-choli in Gujarat)
    if (region === "maharashtra") {
      const c = pick(["#1f9a52", "#7b2d8e", "#c2185b", "#1f7fbf", "#d4283a"] as const, s, 3);
      return { ...base, jacket: pick(["#e8457a", "#f6c228", "#2f9a5a", "#f07a1a"] as const, s, 4), lower: "nauvari", lowerCol: c, palluCol: c, border: pick(BORDER, s, 5), zari: GOLD,
        pallu: "shoulder", hairK: "bun", gajra: rnd(s, 6) < 0.6, nath: rnd(s, 7) < 0.5, bindi: "#9b1b30", bindiK: "crescent", bangles: "#2fbf5a", pants: c, necklace: "mangal" };
    }
    if (region === "gujarat") {
      const c = pick(["#d4283a", "#f07a1a", "#e8457a", "#7b3fbf", "#1f9a52"] as const, s, 3);
      return { ...base, jacket: pick(["#2f9a5a", "#f6c228", "#1f7fbf", "#d4283a"] as const, s, 4), top: "blouse", lower: "skirt", lowerCol: c, pattern: "dots", border: GOLD, zari: "#fff1b0",
        stole: pick(["#f6c228", "#e8457a", "#d4283a"] as const, s, 5), stoleK: "dupatta", hairK: "bun", bindi: "#d4142b", bangles: GOLD, pants: c, necklace: "haar" };
    }
    const red = region === "bengal";
    const goa = region === "goa";
    const c = red ? (rnd(s, 3) < 0.6 ? "#fbf8f2" : "#d4283a") : goa ? "#c8283a" : pick(SAREE, s, 3);
    const blouse = red ? "#d4142b" : pick(["#2f9a5a", "#f6c228", "#1f7fbf", "#7b3fbf", "#e8457a", "#d4283a"] as const, s, 4);
    return { ...base, jacket: blouse, blouse, lower: "saree", lowerCol: c, palluCol: c, border: red ? "#d4142b" : goa ? "#f6efe0" : pick(BORDER, s, 5), zari: goa ? undefined : GOLD,
      pattern: goa ? "check" : undefined, pallu: region === "up" && rnd(s, 6) < 0.5 ? "head" : "shoulder",
      hairK: "bun", sindoor: red, bindi: "#d4142b", bangles: red ? "shakha" : pick([GOLD, "#d4142b", "#2fbf5a"] as const, s, 7), pants: "#d9d2c8",
      necklace: rnd(s, 8) < 0.5 ? "mangal" : undefined };
  }
  // men
  if (region === "goa") return { ...base, jacket: pick(["#f6c228", "#d4283a", "#1f9e8a", "#fbf8f0", "#f07a1a", "#1f7fbf"] as const, s, 3), top: "shirt",
    lower: rnd(s, 4) < 0.5 ? "shorts" : "pants", lowerCol: pick(["#2f5fb0", "#3b3f52", "#f6ecd6"] as const, s, 5), pants: "#3b3f52", hairK: "short", moustache: rnd(s, 6) < 0.4 ? hair : undefined,
    hat: rnd(s, 7) < 0.35 ? "cap" : undefined, cap: "#d8392c" };
  if (region === "gujarat") return { ...base, jacket: pick(["#fbf8f0", "#f6ecd6"] as const, s, 3), top: "kediyu", trim: pick(["#c8343c", "#2e8b57", "#1f7fbf"] as const, s, 4),
    lower: "dhoti", lowerCol: "#fbf8f0", pants: "#e9e2d2", hat: rnd(s, 5) < 0.6 ? "pagdi" : "topi", hatCol: rnd(s, 5) < 0.6 ? pick(["#d63a2c", "#f28c28", "#e8457a"] as const, s, 6) : "#fbf8f0", hatCol2: "#f6c228", hatCol3: "#2e8b57",
    moustache: hair, stache: "big" };
  if (region === "maharashtra") return { ...base, jacket: pick(KURTA, s, 3), top: "kurta", lower: "dhoti", lowerCol: "#fbf8f0", pants: "#e9e2d2",
    hat: rnd(s, 4) < 0.5 ? "topi" : "pheta", hatCol: rnd(s, 4) < 0.5 ? "#fbf8f0" : "#f28c28", hatCol2: "#f6c228", hatCol3: "#d4283a", moustache: hair, hairK: "short" };
  if (region === "bengal") return { ...base, jacket: pick(["#fbf8f0", "#f6ecd6", "#f9e3b0"] as const, s, 3), top: "kurta", lower: "dhoti", lowerCol: "#fbf8f0", border: "#c8283a", pants: "#e9e2d2",
    hairK: "short", moustache: rnd(s, 4) < 0.5 ? hair : undefined, stole: rnd(s, 5) < 0.4 ? "#c8283a" : undefined, stoleK: "gamcha" };
  // up / Ayodhya
  return { ...base, jacket: pick(KURTA, s, 3), top: "kurta", lower: rnd(s, 4) < 0.6 ? "dhoti" : "pants", lowerCol: "#fbf8f0", pants: "#efe8da",
    hat: rnd(s, 5) < 0.3 ? "topi" : undefined, hairK: "short", moustache: rnd(s, 6) < 0.6 ? hair : undefined,
    stole: rnd(s, 7) < 0.45 ? pick(["#f28c28", "#d4283a", "#f6c228"] as const, s, 8) : undefined, stoleK: "gamcha", tilak: rnd(s, 9) < 0.4 ? "line" : undefined };
};

/** kids: boys in shirts / kurtas and shorts, girls in frocks or long skirts with braids */
export const kid = (i: number): Outfit => {
  const s = 700 + i * 13, boy = i % 2 === 0, skin = pick(SKIN_IN, s, 1), hair = pick(HAIR, s, 2);
  if (boy) return { name: `kid${i}`, build: "kid", skin, hair, hairK: "short", boots: FEET,
    jacket: pick(["#f6c228", "#d4283a", "#1f9e8a", "#f07a1a", "#7b3fbf", "#1f7fbf", "#fbf8f0"] as const, s, 3), top: rnd(s, 4) < 0.5 ? "shirt" : "kurta",
    lower: "shorts", lowerCol: pick(["#2f5fb0", "#3b3f52", "#f6ecd6", "#2f9a5a"] as const, s, 5), pants: "#3b3f52" };
  const c = pick(["#e8457a", "#7b3fbf", "#f07a1a", "#1f9a52", "#d4283a", "#1f7fbf"] as const, s, 3);
  return rnd(s, 4) < 0.5
    ? { name: `kid${i}`, build: "kid", skin, hair, hairK: "braid", hatCol: "#d4142b", boots: FEET, jacket: c, top: "frock", trim: GOLD, pants: "#e9e2d2", bindi: "#d4142b" }
    : { name: `kid${i}`, build: "kid", skin, hair, hairK: "braid", hatCol: "#f6c228", boots: FEET, jacket: pick(["#f6c228", "#2f9a5a", "#d4283a"] as const, s, 5), top: "blouse",
      lower: "skirt", lowerCol: c, border: GOLD, pants: "#e9e2d2", bindi: "#d4142b" };
};

/** Bengali dhaki: white kurta + dhoti, red-check gamcha on the head, the big dhak with its white kash plume */
export const dhaki = (i: number): Outfit => {
  const s = 900 + i * 11, hair = pick(HAIR, s, 2);
  return { name: `dhaki${i}`, skin: pick(SKIN_IN, s, 1), hair, hairK: "short", boots: FEET, jacket: pick(["#fbf8f0", "#f6ecd6", "#f9e3b0"] as const, s, 3), top: "kurta",
    lower: "dhoti", lowerCol: "#fbf8f0", border: "#c8283a", pants: "#e9e2d2", hat: rnd(s, 4) < 0.6 ? "gamcha" : undefined, hatCol: "#c8283a",
    moustache: rnd(s, 5) < 0.6 ? hair : undefined, dhak: true, stole: "#c8283a", stoleK: "gamcha" };
};

/** priests at Bali's yajna: shaved head with a tuft, sacred thread, saffron / white dhoti, ash tilak */
export const priest = (i: number): Outfit => {
  const s = 1100 + i * 19;
  return { name: `priest${i}`, skin: pick(SKIN_IN, s, 1), hair: "#231a26", hairK: "tuft", boots: FEET, jacket: pick(SKIN_IN, s, 1), top: "bare",
    lower: "longdhoti", lowerCol: pick(["#f28c28", "#fbf8f0", "#f6c228"] as const, s, 2), border: "#c8283a", pants: "#e9e2d2", thread: true, tilak: "ash",
    stole: pick(["#f28c28", "#d4283a"] as const, s, 3), stoleK: "cross", necklace: "rudraksha", beard: rnd(s, 4) < 0.4 ? "#3a2a2a" : undefined, beardK: "short" };
};
/** courtiers at Bali's court: angarkhas, small turbans, moustaches */
export const courtier = (i: number): Outfit => {
  const s = 1300 + i * 23, hair = pick(HAIR, s, 2);
  return { name: `courtier${i}`, skin: pick(SKIN_IN, s, 1), hair, boots: "#5a3b2a", jacket: pick(["#fbf8f0", "#f6c228", "#2f9a5a", "#1f7fbf", "#c2185b"] as const, s, 3), top: "angarkha", trim: GOLD,
    lower: "churidar", pants: "#f6ecd6", hat: "turbancrown", hatCol: pick(["#d4283a", "#f28c28", "#7b3fbf", "#fbf8f0"] as const, s, 4), gem: "#2e9a63",
    patka: pick(["#d4283a", "#f28c28", "#7b3fbf"] as const, s, 5), moustache: hair, stache: rnd(s, 6) < 0.5 ? "curl" : "big", necklace: "pearl" };
};

// ---------------- kings ----------------
const ROYAL = ["#7b2d8e", "#1f5fa8", "#a8322e", "#2e7d4f", "#c46a1c", "#6a3d9a", "#0f6e74", "#9c2a5a", "#b8862a"] as const;
/** seeded kings: 18 ancient Malla / Licchavi kings (crowns, bare chest with uttariya and jewels, long dhoti) and
 *  52 Rajput-style kings (safa with kalgi, curled moustache, angarkha, patka, pearls). Expressions are the stage's. */
export const king = (i: number, era: "ancient" | "rajput"): Outfit => {
  if (era === "ancient") {
    const s = 2000 + i * 29, skin = pick(SKIN_IN, s, 1), hair = pick(HAIR, s, 2);
    const crowns: Hat[] = ["mukut", "lobed", "turbancrown", "kirita", "lobed", "mukut"];
    const hat = crowns[i % crowns.length];
    const robe = pick(ROYAL, s, 3), stole = pick(ROYAL, s, 4);
    return { name: `ancient${i}`, skin, hair, hairK: rnd(s, 11) < 0.5 ? "long" : "short", boots: FEET, jacket: skin, top: "bare", lower: "longdhoti", lowerCol: robe, border: GOLD, zari: "#fff1b0",
      pants: "#e9e2d2", hat, hatCol: pick(["#fbf8f0", "#d4283a", "#f6c228"] as const, s, 5), gem: pick(["#d4142b", "#2e9a63", "#1f5fa8"] as const, s, 6),
      stole: stole === robe ? "#f6c228" : stole, stoleK: "cross", necklace: rnd(s, 7) < 0.5 ? "pearl" : "haar", earrings: GOLD, armlets: true, bangles: GOLD, waist: GOLD,
      moustache: rnd(s, 8) < 0.9 ? hair : undefined, stache: rnd(s, 9) < 0.5 ? "curl" : "big", beard: rnd(s, 10) < 0.2 ? beardOf(hair) : undefined, beardK: "short" };
  }
  const s = 3000 + i * 31, skin = pick(SKIN_IN, s, 1), hair = pick(HAIR, s, 2);
  const safa = pick(["#d4283a", "#f28c28", "#e8457a", "#f6c228", "#2f9a5a", "#7b3fbf", "#1f7fbf", "#c2185b", "#f07a1a"] as const, s, 3);
  const safa2 = pick(["#f6c228", "#fbf8f0", "#2f9a5a", "#d4283a", "#1f3a7a"] as const, s, 4);
  const coat = pick(["#fbf8f0", "#f6ecd6", "#f9e3b0", "#c2185b", "#2e7d4f", "#1f5fa8", "#a8322e", "#f2b27a", "#d9ecd0"] as const, s, 5);
  const beard = rnd(s, 7);
  return { name: `rajput${i}`, skin, hair, boots: "#5a3b2a", jacket: coat, top: "angarkha", trim: coat === "#fbf8f0" || coat === "#f6ecd6" ? "#c8283a" : GOLD,
    lower: "churidar", pants: "#f6ecd6", hat: "safa", hatCol: safa, hatCol2: safa2 === safa ? "#fbf8f0" : safa2, hatCol3: pick(["#fbf8f0", "#2f9a5a", "#f6c228"] as const, s, 6),
    gem: pick(["#d4142b", "#2e9a63"] as const, s, 8), patka: pick(["#d4283a", "#f6c228", "#2f9a5a", "#7b3fbf", "#f28c28"] as const, s, 9), necklace: "pearl", earrings: rnd(s, 10) < 0.5 ? GOLD : undefined,
    moustache: hair, stache: "curl", beard: beard < 0.3 ? beardOf(hair) : undefined, beardK: beard < 0.15 ? "split" : "full" };
};
