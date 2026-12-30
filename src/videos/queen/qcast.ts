// HOW A SCENE CALLS THE CAST ("The Queen Had a Moustache", owned by CAST; specs VISUAL_PLAN §4):
//   front(out, cam, t, Q.phalke, [x, 0, z], { pose: "fingerframe", k: 1, expr: "smile" })   (scenes/blocking.ts; = kit.act)
//   profile(out, cam, t, Q.father, p, -1, { ... })   faces screen left; poses below are FRONT-VIEW unless marked (side)
//   back(out, cam, t, Q.phalke, p, { pose: "carry", hold: "cushion" })   (kit.ts) seen from behind: hair, pagdi, no face
//   turnable(out, cam, t, Q.phalke, p, facingYaw, act)   (kit.ts) front < 60 deg < profile < 120 deg < back (shot 5 orbit)
// ROLES (Q.<id>; one okey per look): phalke, cook, queen, queenLather, queenShaved, rama, sita, father, wife, king,
//   barber, cameraman, harmonium, tabla, heroine, kidKing, kidGuard, kidQueen, nextCook. Groups (seeded, cycle):
//   dancer(0..2) the balcony (0 = the lead), audience(i) 8 looks, wingLady(0..1), parent(0..3) (0, 2 mothers),
//   windowWoman(0..7) the lane windows (6 mother, 7 girl): waist up with fo: { cutY: <sill y> }, pose "shutter" / "curtain".
// MOUSTACHE LADDER (dress.ts tx.b.stache): cook small < phalke full < nextCook huge, father handlebar (white).
//   queenLather = the cook's moustache under lather; queenShaved = gone. king's is false: Q.king covers it ("cover").
// POSES (Act.pose + Act.k; side = the main hand's screen side; hold / hold2 = props.ts names):
//   fingerframe k 0 hands at chest .. 1 the L-frame up before the face (each hand holds "fingerL" itself)
//   crank       k = turn phase (k = t * 2 -> 2 turns / s); hold nothing; stand him with the hub at the camera's handle
//   swipe       k = stroke cycle (down-and-out, lift back); hold "razor" (default), hold2 "latherBowl"
//   appeal      k 0..1 both palms out and up (pair with lookY -1: eyes to the sky); the queen, heroine, kidQueen
//   cover       k 0..1 both hands clap over the moustache (eyes stay clear); Phalke, the king, nextCook
//   armsCrossed k unused (the father); twirl k = twirl cycle at his own moustache tip (any ladder size)
//   cough       k = hack cycle (fist to the mouth); splutter k = cycle, doubled over, hand at the mouth; (side) sideArm too
//   carry       k = bob, hold "cushion" (tiara on it) level in front, reads front / back / (side) sideArm; hideBack: behind him
//   shutter     k 0 open .. 1 shut, both hands pull two shutters in; curtain k 0 .. 1 draws a muslin curtain (hold "curtain")
//   SIT         sitDown(k) -> { front, side, lift }: stand -> cross-legged bench sit in ~0.6 s (side mode "sit" too)
// nextCook tx.b wide 1.2 + hairy (rolled sleeves, hairy forearms, chest hair); tx.b.turban.bold on audience / barber / harmonium
// PROPS: hold "walkingStick" (father; ang -20 points it), "stickPoint" (pointed out: front "point", (side) sideArm "aim"),
//   "cushion", "curtain", "palmFan" (king), "razor"/"latherBowl" (barber),
//   "foilSword" (kidGuard), "phone" (parents), "cupSaucer"/"steamCup" (cook), "tiara", "tin", "paperCrown",
//   "looseStache"; cards via kit.special(propCard(name)): QUEEN_CARDS (props.ts), harmonium/tabla at the musicians' feet.
// RULES: one skin range (SKIN_IN); no caste or religious marker on the father or the cook (no tilak on rama);
//   rama and sita are film only and never in one frame; dancers elegant, fully dressed; the cook earnest, never giggly.
import type { Outfit } from "./toon";
import { registerSideDress } from "./toon";
import { GOLD, mix } from "./toonbase";
import type { TOutfit } from "./dress";
import { sideDressB } from "./dress";
import { bare, SKIN_IN, HAIR, JUTI, CLOTH } from "./people";
import type { Char } from "./rcast";
import type { Act } from "./scenes/anim";
import "./props";
import "./animals";

registerSideDress(sideDressB);

const C = (id: string, i: number, o: TOutfit, s?: number): Char => ({ id, i, o: { ...o, name: id }, okey: id, s });
const HAIR_DK = "#231a26", WHITE_HAIR = "#f2efe8", COTTON = "#f4f0e6", DHOTI = "#f6f3ea";
/** the film's costume palette */
export const QK = {
  phalkeTurban: "#ece2cc", phalkeStripe: "#b0503a", waistcoat: "#1f1c1e", shirt: "#eef0f2", shirtStripe: "#7d8fb8",
  fatherRed: "#c4302e", gold: "#e0b341", queenSari: "#2f7d6a", queenBorder: "#d9a826", queenBlouse: "#c98a2a",
  wifeSari: "#8e2f3f", wifeBlouse: "#3c7a4e", greenBangle: "#2f9a4a", brocade: "#6e2448", collar: "#e8c25a",
  powder: mix(SKIN_IN[0], "#ffffff", 0.35), satin: ["#e8b33a", "#4a7fd0", "#e2588f"] as const,
} as const;
/** the cook's face (about fifteen): one skin, one hair, the small proud moustache; every look of his starts here */
const COOK_SKIN = SKIN_IN[3];
const COOK_FACE = { skin: COOK_SKIN, hair: HAIR_DK } as const;
const COOK_STACHE = { moustache: "#2a2026" } as const;
const SAREE_ON = (skin: string) => ({ pants: skin, boots: bare(skin) });

/** the queen look without the moustache state (queen / queenLather / queenShaved share it) */
const QUEEN_LOOK: TOutfit = {
  ...COOK_FACE, build: "adult", top: "blouse", jacket: QK.queenBlouse, blouse: QK.queenBlouse, lower: "nauvari", lowerCol: QK.queenSari,
  border: QK.queenBorder, zari: "#f6e2a0", pallu: "shoulder", hairK: "bun", hat: "tiara", gem: "#c8283a", bindi: "#b3242e",
  necklace: "pearl", bangles: GOLD, earrings: GOLD, ...SAREE_ON(COOK_SKIN),
};

export const Q = {
  /** DADASAHEB PHALKE (42): lean, a full dark moustache, round wire spectacles, a striped wrapped pagdi sitting high,
   *  a black waistcoat over a striped shirt, a white dhoti, a loop of film round his neck like a tailor's tape */
  phalke: C("phalke", 1, {
    skin: SKIN_IN[1], hair: HAIR_DK, moustache: "#241c22", glasses: true, build: "adult", top: "shirt", jacket: QK.shirt,
    lower: "dhoti", lowerCol: DHOTI, pants: DHOTI, boots: JUTI, hat: "akTurban",
    tx: { b: { turban: { k: "peak", col: QK.phalkeTurban, stripe: QK.phalkeStripe }, stache: "full", wc: { col: QK.waistcoat, stripe: QK.shirtStripe }, film: true } },
  }, 1.0),
  /** THE COOK (Anna Salunke, about 15): slim, his first moustache small, neat and very proud; white cotton, the dhoti
   *  tucked up, a cloth over one shoulder. Earnest, never giggly. */
  cook: C("cook", 2, {
    ...COOK_FACE, ...COOK_STACHE, hat: "hair", build: "adult", top: "kurta", jacket: COTTON, lower: "dhoti", lowerCol: COTTON, pants: COOK_SKIN, boots: bare(COOK_SKIN),
    tx: { hitched: true, towel: "#d9cfba", b: { stache: "small", stacheS: 1.7 } },
  }, 0.93),
  /** THE QUEEN (the cook, from the stills): hair centre-parted and drawn back, a forehead dot, a pearl choker,
   *  bangles, a bordered nine-yard sari with the end over the left shoulder, our small stage tiara; HIS moustache */
  queen: C("queen", 2, { ...QUEEN_LOOK, ...COOK_STACHE, tx: { b: { stache: "small", stacheS: 1.7 } } }, 0.93),
  /** the queen in the barber's chair: lather over the moustache */
  queenLather: C("queenLather", 2, { ...QUEEN_LOOK, ...COOK_STACHE, tx: { b: { stache: "small", stacheS: 1.7, lather: true } } }, 0.93),
  /** the queen shaved: the lip bare */
  queenShaved: C("queenShaved", 2, { ...QUEEN_LOOK }, 0.93),
  /** 1917: the cook as RAMA (ported from the Diwali film; his skin, no tilak, shaved). Film only, silver, never with sita */
  rama: C("rama", 2, {
    ...COOK_FACE, jacket: COOK_SKIN, top: "bare", lower: "longdhoti", lowerCol: "#f6c228", border: "#d4142b", zari: GOLD,
    hat: "kirita", gem: "#d4142b", hairK: "long", hair: "#1e1622", earrings: GOLD, necklace: "haar", garland: "vanamala",
    armlets: true, bangles: GOLD, waist: GOLD, back: "bow", pants: COOK_SKIN, boots: bare(COOK_SKIN),
  }, 0.93),
  /** 1917: the cook as SITA (ported from the Diwali film; his skin, shaved). Film only, silver, never with rama */
  sita: C("sita", 2, {
    ...COOK_FACE, jacket: "#f2b33a", blouse: "#f2b33a", lower: "saree", lowerCol: "#d42f3a", border: GOLD, zari: "#fff1b0", pallu: "shoulder",
    hairK: "long", hair: "#1e1622", hat: "tiara", gem: "#d4142b", tikka: true, bindi: "#d4142b", earrings: GOLD, necklace: "haar", bangles: GOLD,
    pants: "#d42f3a", boots: "#c98e6a",
  }, 0.93),
  /** PHALKE'S FATHER: stout, elder, an ENORMOUS upswept white handlebar moustache, a red pagdi with a gold border, a
   *  cloth over the shoulder, a walking stick ("walkingStick"). No caste or religious marker. */
  father: C("father", 3, {
    skin: SKIN_IN[2], hair: WHITE_HAIR, moustache: WHITE_HAIR, build: "stout", top: "kurta", jacket: COTTON, lower: "dhoti", lowerCol: DHOTI,
    pants: DHOTI, boots: JUTI, hat: "akTurban",
    tx: { b: { turban: { k: "peak", col: QK.fatherRed, edge: QK.gold, stripe: "#e7b84a" }, stache: "handlebar", shawl: { k: "wrap", col: "#e8dcc0", border: "#a8382e" } } },
  }, 1.02),
  /** PHALKE'S WIFE (Saraswati): a nine-yard sari, hair in a knot with flowers, green bangles; she never lets go of the sheet */
  wife: C("wife", 4, {
    skin: SKIN_IN[0], hair: HAIR_DK, hairK: "bun", gajra: true, build: "adult", top: "blouse", jacket: QK.wifeBlouse, blouse: QK.wifeBlouse,
    lower: "nauvari", lowerCol: QK.wifeSari, border: QK.gold, zari: "#f6e2a0", pallu: "shoulder", bangles: QK.greenBangle, earrings: GOLD,
    bindi: "#b3242e", ...SAREE_ON(SKIN_IN[0]),
  }, 0.95),
  /** THE KING (an actor, the running gag): a brocade jacket with a big gold collar and belt, long loose hair, a crown,
   *  a FALSE moustache (too black, too big), a palm fan ("palmFan") */
  king: C("king", 5, {
    skin: SKIN_IN[3], hair: HAIR_DK, hairK: "long", moustache: "#0d0b0f", build: "adult", top: "jacket", jacket: QK.brocade, pants: "#f3ead6",
    lowerCol: QK.brocade, boots: "#7a3b2a", hat: "kingcrown", gem: "#2e9a63", necklace: "pearl",
    tx: { b: { coat: { hem: 0.55, sprigs: QK.gold, edge: QK.gold, hemBand: "#c98a1e", fur: QK.collar, sash: { col: QK.gold, ends: "#c98a1e", knot: "front" } }, cuffs: QK.gold, stache: "full", stacheS: 1.12 } },
  }, 1.0),
  /** THE BARBER: a townsman, a cloth over his shoulder, razor and brass bowl ("razor", "latherBowl") */
  barber: C("barber", 6, {
    skin: SKIN_IN[2], hair: HAIR[3], moustache: HAIR[3], stache: "thin", build: "adult", top: "kurta", jacket: CLOTH.undyed, lower: "dhoti", lowerCol: CLOTH.grey,
    pants: SKIN_IN[2], boots: bare(SKIN_IN[2]), hat: "akTurban",
    tx: { hitched: true, towel: "#c9483a", b: { turban: { k: "loose", col: "#f1ece0", bold: true } } },
  }, 0.96),
  /** THE CAMERAMAN: a young man in a round black cap, half hidden behind the camera; turns the crank (pose "crank") */
  cameraman: C("cameraman", 7, {
    skin: SKIN_IN[1], hair: HAIR[0], build: "adult", top: "shirt", jacket: "#f1eee6", lower: "dhoti", lowerCol: DHOTI, pants: DHOTI, boots: JUTI,
    hat: "skullcap", hatCol: "#1d1b20",
  }, 0.96),
  /** THE MUSICIANS (seated, mode "cross", at the foot of the screen): the harmonium player and the tabla player */
  harmonium: C("harmonium", 8, {
    skin: SKIN_IN[4], hair: HAIR[1], moustache: HAIR[1], stache: "big", build: "elder", top: "kurta", jacket: "#efe7d4", lower: "dhoti", lowerCol: DHOTI,
    pants: DHOTI, boots: JUTI, hat: "akTurban", tx: { b: { turban: { k: "flat", col: "#d8a23a", bold: true } } },
  }, 0.97),
  tabla: C("tabla", 9, {
    skin: SKIN_IN[2], hair: HAIR[2], moustache: HAIR[2], stache: "thin", build: "adult", top: "kurta", jacket: "#e6dcc6", lower: "dhoti", lowerCol: DHOTI,
    pants: DHOTI, boots: JUTI, hat: "skullcap", hatCol: "#f3efe6",
  }, 0.97),
  /** THE STAGE HEROINE (a man in a woman's part, glamorous and good at it): a powdered face, a long plait, a splendid
   *  nine-yard sari, jewels, a faint shadow on the jaw. Pose "appeal". */
  heroine: C("heroine", 10, {
    skin: QK.powder, hair: HAIR_DK, hairK: "braid", build: "adult", top: "blouse", jacket: "#e0b341", blouse: "#e0b341", lower: "nauvari", lowerCol: "#5a2a7a",
    border: "#e0b341", zari: "#fff1b0", pallu: "shoulder", necklace: "haar", earrings: GOLD, bangles: GOLD, bindi: "#c8283a", tikka: true,
    ...SAREE_ON(QK.powder), tx: { b: { jaw: true } },
  }, 1.0),
  /** TODAY: THE SCHOOL KING: shiny satin, a cotton-wool beard, a crown */
  kidKing: C("kidKing", 11, {
    skin: SKIN_IN[1], hair: HAIR[0], build: "kid", top: "jacket", jacket: QK.satin[0], pants: "#f5efe0", lowerCol: QK.satin[0], boots: "#3a2e2a", hat: "kingcrown",
    tx: { bd: { k: "full", col: "#f6f4ee" } },
  }),
  /** TODAY: THE SCHOOL GUARD: shiny blue satin, a foil sword ("foilSword") */
  kidGuard: C("kidGuard", 12, {
    skin: SKIN_IN[3], hair: HAIR[2], build: "kid", top: "jacket", jacket: QK.satin[1], pants: "#e9edf3", lowerCol: QK.satin[1], boots: "#3a2e2a",
    hat: "akTurban", tx: { b: { turban: { k: "tight", col: "#f2c230" } } },
  }),
  /** TODAY: THE SCHOOL QUEEN, the hero of his play: his mother's pink sari, a paper crown slipping (slip in degrees) */
  kidQueen: C("kidQueen", 13, {
    skin: SKIN_IN[0], hair: HAIR[0], build: "kid", top: "blouse", jacket: "#f2b33a", blouse: "#f2b33a", lower: "saree", lowerCol: QK.satin[2], border: GOLD,
    pallu: "shoulder", hat: "paperCrown", hatCol: "#f3c63a", ...SAREE_ON(SKIN_IN[0]), tx: { hairT: "school", b: { slip: 14 } },
  }),
  /** THE NEXT COOK (the last gag): big, a vest over hairy arms, a HUGE moustache; both hands fly to it ("cover") */
  nextCook: C("nextCook", 14, {
    skin: SKIN_IN[4], hair: HAIR[1], hat: "hair", moustache: "#221a20", build: "big", top: "kurta", jacket: COTTON, lower: "dhoti", lowerCol: COTTON,
    pants: SKIN_IN[4], boots: bare(SKIN_IN[4]), tx: { hitched: true, towel: "#d9cfba", b: { stache: "huge", wide: 1.2, hairy: true } },
  }, 1.1),
} satisfies Record<string, Char>;
export type QId = keyof typeof Q;

/** the kid queen's paper crown at a given slip (deg, quantised to 4 so a held tilt is one cached card) */
export const crownSlip = (deg: number): Char => {
  const q = 4 * Math.round(deg / 4), o = Q.kidQueen.o as TOutfit, tx = o.tx ?? {};
  return { ...Q.kidQueen, o: { ...o, tx: { ...tx, b: { ...(tx.b ?? {}), slip: q } } } as Outfit, okey: `kidQueen|slip${q}` };
};

const pick = <T,>(a: readonly T[], i: number) => a[((i % a.length) + a.length) % a.length];
/** THE DANCERS (3, on the balcony): one elegant design in three colourways; silk nine-yard saris, pearls, flowers in
 *  the hair, fully dressed. 0 = the lead (chin on hand, amused). */
export const dancer = (i: number): Char => {
  const k = ((i % 3) + 3) % 3, skin = pick([SKIN_IN[3], SKIN_IN[0], SKIN_IN[1]], k);
  const [sari, border, blouse] = pick([["#2f6f8a", "#e0b341", "#e0b341"], ["#b8406e", "#e8c25a", "#4a2a6a"], ["#d99a2a", "#8a1f3a", "#8a1f3a"]] as const, k);
  const o: TOutfit = {
    skin, hair: HAIR_DK, hairK: "bun", gajra: true, build: "adult", top: "blouse", jacket: blouse, blouse, lower: "nauvari", lowerCol: sari, border, zari: "#fff1b0",
    pallu: "shoulder", necklace: "pearl", earrings: GOLD, bangles: GOLD, bindi: "#b3242e", ...SAREE_ON(skin),
  };
  return { id: `dancer${k + 1}`, i: 30 + k * 7, o: { ...o, name: `dancer${k}` } as Outfit, okey: `dancer${k}`, s: [1.0, 0.97, 0.98][k] };
};
/** the two "ladies" in the wings (men in women's parts, like the heroine; one straightens his plait) */
export const wingLady = (i: number): Char => {
  const k = ((i % 2) + 2) % 2, [sari, blouse] = pick([["#2f7d6a", "#e8c25a"], ["#c2452f", "#3c5f9a"]] as const, k);
  const o: TOutfit = { ...Q.heroine.o, lowerCol: sari, jacket: blouse, blouse, tikka: k === 0, necklace: k ? "pearl" : "haar" };
  return { id: `wingLady${k + 1}`, i: 40 + k * 7, o: { ...o, name: `wingLady${k}` } as Outfit, okey: `wingLady${k}`, s: 0.97 };
};
/** THE AUDIENCE of 1913 (men in pagdis and round caps; the hall shows them as dark heads with a silver rim) */
export const audience = (i: number): Char => {
  const k = ((i % 8) + 8) % 8, skin = pick(SKIN_IN, k * 3 + 1), hair = pick(HAIR, k);
  const cap = k % 3 === 1, top = pick([CLOTH.undyed, "#e9e2d2", CLOTH.grey, "#f1ece2"], k);
  const o: TOutfit = {
    skin, hair, moustache: k % 4 === 3 ? undefined : hair, stache: pick(["thin", "big", "thin", "curl"] as const, k), build: pick(["adult", "stout", "adult", "elder"] as const, k),
    top: k % 2 ? "kurta" : "jacket", jacket: top, lower: "dhoti", lowerCol: DHOTI, pants: DHOTI, boots: JUTI,
    hat: cap ? "skullcap" : "akTurban", hatCol: cap ? pick(["#1d1b20", "#f3efe6", "#6e2a2a"], k) : undefined,
    tx: cap ? {} : { b: { turban: { k: pick(["flat", "peak", "loose", "slant"] as const, k), col: pick(["#f1ece0", "#c4302e", "#d8a23a", CLOTH.indigo, "#e8dcc0"], k), bold: true } } },
  };
  return { id: `audience${k + 1}`, i: 120 + k * 7, o: { ...o, name: `audience${k}` } as Outfit, okey: `audience${k}`, s: pick([1, 0.96, 0.99, 0.94, 1.02, 0.97, 0.95, 1.0], k) };
};
/** TODAY: the PARENTS on plastic chairs with raised phones ("phone"): 0, 2 mothers (a sari, a salwar kameez), 1, 3
 *  fathers (shirt and trousers; 1 films and wipes his eye) */
export const parent = (i: number): Char => {
  const k = ((i % 4) + 4) % 4, skin = pick([SKIN_IN[1], SKIN_IN[3], SKIN_IN[0], SKIN_IN[4]], k);
  const o: TOutfit = k === 0
    ? { skin, hair: HAIR_DK, hairK: "bun", build: "adult", top: "blouse", jacket: "#e8b33a", blouse: "#e8b33a", lower: "saree", lowerCol: "#3c7ab8", border: "#e8b33a", pallu: "shoulder", bangles: GOLD, ...SAREE_ON(skin) }
    : k === 2
      ? { skin, hair: HAIR[3], hairK: "braid", build: "adult", top: "kameez", jacket: "#c94a6a", lower: "salwar", lowerCol: "#f1e6d6", pants: "#f1e6d6", boots: "#7a4a3a", stole: "#f2c230", stoleK: "dupatta" }
      : { skin, hair: pick(HAIR, k), hat: "hair", moustache: k === 1 ? HAIR[0] : undefined, stache: "thin", build: k === 3 ? "stout" : "adult", top: "shirt", jacket: k === 1 ? "#5a86c0" : "#e9e4da",
        pants: "#5e5a56", boots: "#3a2e2a", tx: { r: { legs: { k: "pantaloons", col: "#5e5a56" } } } };
  return { id: `parent${k + 1}`, i: 160 + k * 7, o: { ...o, name: `parent${k}` } as Outfit, okey: `parent${k}` };
};

/** CAST-2: THE WINDOW WOMEN of the lane (seen from the waist up: fo.cutY; pose "shutter" k 0 open .. 1 shut on the
 *  set's SHUTTER_T, or "curtain"): 0..5 seeded nine-yard saris, hair knots, flowers; 6 = a mother (pallu over the head),
 *  7 = a little girl (a long skirt and a plait). cutY (design y of the sill) ~ 975 - (sill height above her feet, m) /
 *  (0.00216 * card scale); ~560 cuts an adult at the waist. Feet may stand on a hidden floor behind the wall. */
export const windowWoman = (i: number): Char => {
  const k = ((i % 8) + 8) % 8;
  if (k === 7) {
    const skin = SKIN_IN[1];
    const o: TOutfit = { skin, hair: HAIR_DK, hairK: "braid", build: "kid", top: "blouse", jacket: "#e8a63a", blouse: "#e8a63a", lower: "skirt", lowerCol: "#3f7a5a", border: "#e8c25a",
      earrings: GOLD, bangles: GOLD, bindi: "#b3242e", ...SAREE_ON(skin) };
    return { id: "windowGirl", i: 200 + k * 7, o: { ...o, name: "windowWoman7" } as Outfit, okey: "windowWoman7", s: 0.92 };
  }
  const skin = pick([SKIN_IN[2], SKIN_IN[0], SKIN_IN[3], SKIN_IN[1], SKIN_IN[4], SKIN_IN[2], SKIN_IN[3]], k);
  const [sari, border, blouse] = pick([["#2e7a4f", "#d8a23a", "#c94a3a"], ["#8a2a4a", "#e0b341", "#2f5a8a"], ["#d8862a", "#7a1f2e", "#3e6a3a"],
    ["#3c5f9a", "#e8c25a", "#e8c25a"], ["#6a2a6a", "#e0a03a", "#d8862a"], ["#b8402e", "#2a5a3a", "#2a5a3a"], ["#7a5a3a", "#c9483a", "#efe2c2"]] as const, k);
  const o: TOutfit = {
    skin, hair: k === 6 ? "#3a3236" : HAIR_DK, hairK: "bun", gajra: k !== 6 && k !== 3, build: k === 6 ? "elder" : "adult", top: "blouse", jacket: blouse, blouse,
    lower: "nauvari", lowerCol: sari, border, pallu: k === 6 || k === 4 ? "head" : "shoulder", necklace: k % 2 ? "mangal" : "chain", earrings: GOLD, bangles: GOLD,
    bindi: "#b3242e", nath: k === 1 || k === 5, ...SAREE_ON(skin),
  };
  return { id: k === 6 ? "windowMother" : `windowWoman${k + 1}`, i: 200 + k * 7, o: { ...o, name: `windowWoman${k}` } as Outfit, okey: `windowWoman${k}`, s: pick([1, 0.97, 0.99, 0.96, 1.0, 0.98, 0.97], k) };
};

/** CAST-2: STAND -> SIT cross-legged on a bench (~0.6 s: k = ramp(t, t0, t0 + 0.6)). front / side = the Act for front() /
 *  profile() (add the expression etc.); lift 0..1: put his feet at y = lift * seat height (0.47 m) and slide x / z from
 *  the standing mark to the seat mark by the same lift (his hip stays about level while the legs fold up) */
export const sitDown = (k: number): { front: Act; side: Act; lift: number } => {
  const m = Math.max(0, Math.min(1, k)), lift = m * m * (3 - 2 * m);
  if (m >= 1) return { front: { mode: "sit" }, side: { sideView: true, sideMode: "sit" }, lift };
  return { front: { mode: "sit", from: { mode: "stand" }, mix: m }, side: { sideView: true, sideMode: "sit", from: { sideMode: "stand" }, mix: m }, lift };
};

/** every role and look, the order of the cast sheet */
export const QUEEN_LIST: Char[] = [...Object.values(Q), ...[0, 1, 2].map(dancer), ...[0, 1].map(wingLady), ...[0, 1, 2, 3, 4, 5, 6, 7].map(audience), ...[0, 1, 2, 3].map(parent),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map(windowWoman)];
