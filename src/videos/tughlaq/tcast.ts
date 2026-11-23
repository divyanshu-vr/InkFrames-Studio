// The cast of "The Sultan Who Minted His Own Problem" as data (owned by CAST). One Char per role of VISUAL_PLAN §3;
// the scenes stage them by id (T.sultan, T.treasurer, ...) and crowd(i, kind) gives seeded extras. The costumes follow
// research/COURT_FORT_COSTUME.md §3 and research/VILLAGE_MARKET_MODERN.md §2 + §5; dress.ts draws them (Outfit.tx =
// the film's costume extensions: coats, beards, headgear, modern clothes). Importing this module also registers the
// film's hand props (props.ts) and the horse (animals.ts).
//
// Identity comes from costume, headgear, beard, colour and props; the bodies and faces stay the reference channel's
// (bean heads, simple ink faces, stick limbs, ink-dot hands). Beards are dress.ts's (TX.bd), never Outfit.beard
// (toon.ts's side-view beard wedge read as a scream, ENGINE_AUDIT §2).
import type { Outfit } from "./toon";
import { GOLD } from "./toon";
import type { TOutfit } from "./dress";
import { COAT } from "./dress";
import { amir, guard, villager, villageKid, queuer, schoolKid, SKIN_IN, HAIR, LOOKS, bare, JUTI } from "./people";
import "./props";
import "./animals";

/** a character: id (scene key), i (seed for blinks / idle / variety), outfit, okey (card cache key: one per look),
 *  s (default card scale; kids < 1) */
export type Char = { id: string; i: number; o: Outfit; okey: string; s?: number };
const C = (id: string, i: number, o: TOutfit, s?: number): Char => ({ id, i, o: { name: id, ...o }, okey: id, s });

const H0 = HAIR[0];
const SULTAN_RED = "#9b2028", BOOT_RED = "#b8312f", BEARD_DARK = "#3a2a2c";
/** the Sultan's look (both ages): the crimson Turkic coat tied under the right arm, gold tiraz bands and plaque belt,
 *  red boots, the white turban round the four-cornered gold cap */
const sultanLook = (beard: "short" | "long"): TOutfit => ({
  skin: SKIN_IN[1], hair: H0, build: "adult", top: COAT, jacket: SULTAN_RED, pants: BOOT_RED, boots: BOOT_RED, trim: GOLD,
  hat: "sultan", hatCol: "#f8f5ee", gem: "#c8102e", moustache: BEARD_DARK, stache: "thin",
  tx: {
    bd: { k: beard, col: BEARD_DARK, grey: beard === "long" ? 0.55 : 0 },
    coat: { k: "tatar", hem: 0.3, trim: GOLD, belt: "plaque", boots: BOOT_RED, tiraz: GOLD, hemBand: true },
  },
});

/** the outfit with its own carried load (TX.load: sack / pot / basket) swapped or removed (null): give a queue
 *  extra withLoad(o, null) when a pose puts a held sack on the shoulder or a load on the head */
export const withLoad = (o: Outfit, load: "sack" | "pot" | "potBrass" | "basket" | null): Outfit => {
  const t = o as TOutfit;
  return { ...t, tx: { ...(t.tx ?? {}), load: load ?? undefined } } as Outfit;
};

export const T = {
  // ---------------- the court (1330) ----------------
  /** Sultan Muhammad bin Tughlaq (no portrait survives: 14th-c. court dress as al-Umari and Ibn Battuta describe it) */
  sultan: C("sultan", 1, sultanLook("short")),
  /** 3 years later (SEQ 4 / 6): the same, with a long beard going grey at the sides */
  sultanOld: C("sultanOld", 1, sultanLook("long")),
  /** the treasurer (always right, never listened to): cream gown under an open indigo overcoat, a sash with his
   *  pen-case, the big white scholar's turban, a long grey beard. Props: "ledger", "pot", "balance" */
  treasurer: C("treasurer", 2, {
    skin: SKIN_IN[2], hair: "#e4e0dc", build: "elder", jacket: "#2c4a86", lower: "robe", lowerCol: "#efe7d6", pants: "#efe7d6", boots: "#6b4a33",
    hat: "bigTurban", hatCol: "#f8f6f0", moustache: "#d6d1d0", stache: "thin",
    tx: { bd: { k: "long", col: "#d6d1d0", len: 0.4 }, over: { col: "#2c4a86", sash: "#c99a3a", penCase: "#a83a2a" } },
  }),
  /** the herald: gilded skullcap, crimson sash, the copper kettledrum (nagara) slung at the belly. Props: "baton", "stick" */
  herald: C("herald", 3, {
    skin: SKIN_IN[3], hair: H0, top: COAT, jacket: "#2e7d5b", pants: "#4a3428", boots: "#4a3428", trim: GOLD,
    hat: "skullcap", stole: "#c8283a", stoleK: "cross", moustache: H0, stache: "curl", dhak: true,
    tx: { coat: { k: "tatar", hem: 0.42, trim: GOLD, belt: "leather", boots: "#4a3428" } },
  }),
  /** the fly-whisk bearer behind the dais: a plain cream tunic, blue cloth belt, small white turban. Prop: "whisk" */
  whisk: C("whisk", 4, {
    skin: SKIN_IN[0], hair: H0, top: COAT, jacket: "#f3efe4", pants: "#efe8da", boots: JUTI, trim: "#2f6aa8",
    hat: "smallTurban", hatCol: "#fbf8f0",
    tx: { coat: { k: "tunic", hem: 0.36, trim: "#2f6aa8", belt: "cloth", beltCol: "#2f6aa8" } },
  }),
  /** the mint worker at the anvil (the hook macro): bare-chested, leather apron, rust headband. Props: "hammer", "die" */
  mint: C("mint", 5, {
    skin: SKIN_IN[4], hair: H0, build: "big", top: "bare", jacket: SKIN_IN[4], lower: "dhoti", lowerCol: "#efe6d2", pants: SKIN_IN[4], boots: bare(SKIN_IN[4]),
    hat: "headband", hatCol: "#b5542e", moustache: H0, stache: "big",
    tx: { chest: "strong", apron: { col: "#8a5a3a", leather: true } },
  }),
  /** the servant with the tower of copper pots (walks past the lens). Prop: "potStack" (hold / lift pose) */
  servant: C("servant", 6, {
    skin: SKIN_IN[2], hair: H0, top: COAT, jacket: "#dfe6ee", pants: "#e8e2d4", boots: JUTI, trim: "#c8a070",
    hat: "smallTurban", hatCol: "#f3eadb", moustache: H0, stache: "thin",
    tx: { coat: { k: "tunic", hem: 0.42, trim: "#c8a070", belt: "cloth", beltCol: "#c8a070" } },
  }),
  // ---------------- the village (1330) ----------------
  /** THE GOLDSMITH (the forger, the comic foil): stout, bare chest, dhoti hitched up, a small saffron turban with a
   *  jaunty end, a curled moustache, one gold hoop. Props: "hammer", "die", "coin", "coinFan", "tongs" */
  smith: C("smith", 7, {
    skin: SKIN_IN[4], hair: H0, build: "stout", top: "bare", jacket: SKIN_IN[4], lower: "dhoti", lowerCol: "#f4ecd8", pants: SKIN_IN[4], boots: bare(SKIN_IN[4]),
    hat: "smallTurban", hatCol: "#e8892a", hatCol3: "#c8283a", moustache: "#2a1d22", stache: "curl",
    tx: { hitched: true, hoop: true, jaunty: true, chest: "belly" },
  }),
  /** the farmer who pays his tax in copper: knee dhoti, bare chest, mustard band round his topknot. Props: "basket", "goad" */
  farmer: C("farmer", 8, {
    skin: SKIN_IN[2], hair: H0, top: "bare", jacket: SKIN_IN[2], lower: "dhoti", lowerCol: "#e8dfc9", pants: SKIN_IN[2], boots: bare(SKIN_IN[2]),
    hat: "headband", hatCol: "#d9a21b", moustache: H0, stache: "thin",
    tx: { hairT: "topknot" },
  }),
  /** the tax official (amil): white robe tied at the side, indigo sash, white turban. Props: "tripodBalance", "coin" */
  taxman: C("taxman", 9, {
    skin: SKIN_IN[0], hair: H0, top: COAT, jacket: "#f7f3ea", pants: "#efe8da", boots: JUTI, trim: "#f7f3ea",
    hat: "turban", hatCol: "#f7f3ea", hatCol3: "#b8312f", moustache: H0, stache: "big",
    tx: { coat: { k: "robe", hem: 0.3, belt: "sash", beltCol: "#2f4f8f" } },
  }),
  /** his scribe: dhoti and a shawl, small white turban. Props: "ledgerOpen" + "reedPen" (sit pose) */
  scribe: C("scribe", 10, {
    skin: SKIN_IN[3], hair: H0, top: "bare", jacket: SKIN_IN[3], lower: "dhoti", lowerCol: "#f3eee2", pants: SKIN_IN[3], boots: bare(SKIN_IN[3]),
    hat: "smallTurban", hatCol: "#fbf8f0", moustache: H0, stache: "thin",
    tx: { shawl: { col: "#d8c8a4", border: "#a8322d" } },
  }),
  /** the horse trader (a Turk: "a sheep's wool cloak and a high cap"): blue wrap coat with a fleece collar and gold
   *  armbands, high felt cap, boots, drooping moustache and goatee. Prop: "whip" */
  trader: C("trader", 11, {
    skin: SKIN_IN[1], hair: "#3a2a24", top: COAT, jacket: "#2f4f8f", pants: "#3a2a24", boots: "#3a2a24", trim: "#c8a070",
    hat: "feltCap", hatCol: "#eee3cc", hatCol2: "#6b4a33", hatCol3: "#c8283a", moustache: "#3a2a24",
    tx: { coat: { k: "tatar", hem: 0.42, trim: "#c8a070", belt: "leather", boots: "#3a2a24", tiraz: GOLD, fleece: "#f1ece2" }, bd: { k: "goatee", col: "#3a2a24" }, stacheT: "droop" },
  }),
  /** the merchant who buys a horse with a sack of copper: stout, cream robe, green shawl, saffron turban, money pouch.
   *  Prop: "sack" */
  merchant: C("merchant", 12, {
    skin: SKIN_IN[2], hair: H0, build: "stout", top: COAT, jacket: "#f6efe0", pants: "#efe8da", boots: JUTI, trim: "#f6efe0",
    hat: "turban", hatCol: "#e8892a", hatCol3: "#c8283a", moustache: H0, stache: "big",
    tx: { coat: { k: "robe", hem: 0.3, belt: "sash", beltCol: "#c8283a" }, shawl: { col: "#2e8b57", border: GOLD }, pouch: "#c8a070" },
  }),
  /** the money changer (buried by 100 copper coins): stout, all in white, mustard shawl, white turban, tilak, a reed
   *  pen behind his ear. Props: "balance", "touchstone", "coin", "coinSilver", "coinGold" */
  changer: C("changer", 13, {
    skin: SKIN_IN[0], hair: H0, build: "stout", top: COAT, jacket: "#fbf8f0", pants: "#efe8da", boots: JUTI, trim: "#fbf8f0",
    hat: "turban", hatCol: "#fbf8f0", tilak: "line", moustache: H0, stache: "big",
    tx: { coat: { k: "robe", hem: 0.3, belt: "cloth", beltCol: "#efe6d2" }, shawl: { col: "#d9a21b", border: "#a8322d" }, earPen: true },
  }),
  /** a village woman: choli, indigo ghagra, saffron odhni with tie-dye dots, bangles, anklets. Prop: "pot" / TX.load */
  woman: C("woman", 14, {
    skin: SKIN_IN[3], hair: H0, top: "blouse", jacket: "#c8283a", lower: "skirt", lowerCol: "#2d3f73", pants: SKIN_IN[3], boots: bare(SKIN_IN[3]),
    bangles: "#c8283a", anklets: true,
    tx: { odhni: { col: "#d9a21b", dots: "#fff6e6", border: "#a8322d" }, midriff: true },
  }),
  /** a village kid with a topknot (carries copper pots in to be melted: hold "pot") */
  villageKid: C("villageKid", 15, villageKid(0), 0.85),
  // ---------------- today ----------------
  /** the teacher: mustard saree with a maroon border, maroon blouse, bun, bindi, a watch. Props: "paperStar", "goldStar",
   *  "notebook", "redPen" */
  teacher: C("teacher", 16, {
    skin: SKIN_IN[0], hair: H0, hairK: "bun", jacket: "#7a1f2b", blouse: "#7a1f2b", lower: "saree", lowerCol: "#d9a93b", palluCol: "#d9a93b",
    border: "#7a1f2b", pallu: "shoulder", pants: "#d9d2c8", boots: "#5a3b2a", bindi: "#c8102e", bangles: GOLD, earrings: GOLD,
    tx: { watch: true },
  }),
  /** the scissors kid (star forger, pays with the twenty-rupee coin): cowlick, loose striped tie, a band-aid on the
   *  cheek, white socks. Props: "scissors", "paperStar", "rupee20", "schoolBag" */
  scissorsKid: C("scissorsKid", 17, {
    build: "kid", skin: SKIN_IN[3], hair: H0, jacket: "#f7f7f4", top: "shirt", lower: "shorts", lowerCol: "#1f2a44", pants: SKIN_IN[3], boots: "#26222a",
    tx: { hairT: "cowlick", tie: { col: "#1f2a44", stripe: "#e0b04a", crooked: true }, socks: true, plaster: true },
  }, 0.85),
  /** the canteen uncle: stout, balding, thick moustache, maroon V-neck sweater, cream apron, red-check towel on the
   *  shoulder. Props: "samosa", "rupee20" */
  uncle: C("uncle", 18, {
    build: "stout", skin: SKIN_IN[4], hair: "#3a2a24", jacket: "#7a3a3a", top: "jacket", lower: "pants", lowerCol: "#4a4f5e", pants: "#4a4f5e", boots: "#3a2a24",
    moustache: "#3a2a24", stache: "big",
    tx: { hairT: "balding", sweater: true, apron: { col: "#f3efe6" }, towel: "#c8283a" },
  }),
} satisfies Record<string, Char>;
export type CharId = keyof typeof T;

/** seeded extras: court (amirs), guard, village (men and women), class (uniformed kids), queue (villagers carrying
 *  copper: sacks on the back, baskets and pots on the head). Looks cycle with LOOKS[kind]. */
export const crowd = (i: number, kind: "court" | "guard" | "village" | "class" | "queue"): Char => {
  const n = LOOKS[kind], k = ((i % n) + n) % n, seed = 40 + i * 7;
  if (kind === "court") return { id: `court${i}`, i: seed, o: amir(k), okey: `court${k}` };
  if (kind === "guard") return { id: `guard${i}`, i: seed, o: guard(k), okey: `guard${k}` };
  if (kind === "class") return { id: `classKid${i}`, i: seed, s: 0.85, o: schoolKid(k), okey: `classKid${k}` };
  if (kind === "queue") return { id: `queue${i}`, i: seed, o: queuer(k), okey: `queue${k}` };
  return { id: `village${i}`, i: seed, o: villager(k), okey: `village${k}` };
};
export const CAST_LIST: Char[] = Object.values(T);
