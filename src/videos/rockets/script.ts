// Canonical script v3 of "The Fireworks in America's Anthem" (Mysore rockets; shorts/rockets/SCRIPT.md, "Script v3
// (canonical text, used for captions)"), 21 lines, 252 words. NO project imports (timing.ts, align.ts and the node
// meta script read it). Words are split on spaces and keep their punctuation; the captions show them exactly like this
// ("1780", "ten-foot", "mid-morning", "rockets'"). The voice is the ElevenLabs take (voice.LOCKED.md): same words plus
// audio tags ([playful], [scoffing], [whispering], [excited], [pause], [chuckling]) that are not words, and the years
// spoken as "seventeen-eighty" / "eighteen-fourteen". Never put tags here, never change a word (the voice is locked).
// Line numbers are what timing.ts at(line, i) / atIn(line, "word") take; lines 19-20 are ONE sentence split in two.
export const LINES: readonly string[] = [
  /* 1 */ "An Indian army tied iron tubes of gunpowder to swords... and lit them.",
  /* 2 */ "It's 1780, near Kanchipuram, and Mysore is at war with the British.",
  /* 3 */ "When British officers spot soldiers carrying ten-foot bamboo rockets, they laugh.",
  /* 4 */ "Fireworks? Is it Diwali already?",
  /* 5 */ "But Mysore's ruler, Hyder Ali, doesn't even look up.",
  /* 6 */ "Light them.",
  /* 7 */ "And at first, the British are right. That night, the rockets wobble, zigzag, and barely hurt anyone.",
  /* 8 */ "Why waste a cannonball on a firework?",
  /* 9 */ "Then the Battle of Pollilur begins, and something weird happens.",
  /* 10 */ "One rocket. Then fifty. Then hundreds, screaming in with the cannon fire, skipping across the ground like stones on a pond.",
  /* 11 */ "Somewhere in the chaos, two British ammunition carts blow up.",
  /* 12 */ "By mid-morning, the British commander is waving his handkerchief. Wait, what?",
  /* 13 */ "You see, in Europe, rockets were fireworks: paper tubes. And paper can only hold so much pressure.",
  /* 14 */ "Ever heard a pressure cooker whistle? That blast needs thick metal. A paper cooker would burst first.",
  /* 15 */ "Mysore's rockets were iron. More pressure, more push, more distance.",
  /* 16 */ "Nineteen years later, the British take Mysore's capital, and some of those rockets end up in England.",
  /* 17 */ "An inventor named William Congreve builds bigger iron ones, and names them after himself.",
  /* 18 */ "In 1814, Britain fires them at an American fort, and a lawyer watching from a ship writes a poem.",
  /* 19 */ "So every time an American crowd sings about \"the rockets' red glare,\"",
  /* 20 */ "it's singing about the grandchild of a rocket from Mysore.",
  /* 21 */ "Not bad for a Diwali firework.",
];

/** how a display word is SPOKEN when that differs from its letters (used only for alignment; key = display word
 *  without punctuation, lower case). Numbers written as digits are spelled out automatically (align.ts numWords:
 *  1780 -> seventeen eighty, 1814 -> eighteen fourteen): only exceptions go here. */
export const SAY: Readonly<Record<string, string>> = {};

/** KNOWN MISHEARINGS of this voice by the speech-to-text (voice.LOCKED.md "ASR notes"): transcript word (lower case, no
 *  punctuation) -> the canonical word it stands for. The aligner reads these as exact matches, so the report stays at
 *  252/252 and any NEW mismatch stands out. Timing always comes from the heard word. ("Polilur" for "Pollilur" and the
 *  digits are handled by the fuzzy match and the number speller; listed here only when the fuzzy match is not enough.) */
export const HEARD: Readonly<Record<string, string>> = {
  hide: "light", // "Light them." is heard as "Hide them" (p 0.70): the whisper tag
};
