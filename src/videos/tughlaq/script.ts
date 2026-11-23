// Canonical script v2 of "The Sultan Who Minted His Own Problem" (shorts/tughlaq/SCRIPT.md, "Script v2 (canonical
// text, used for captions)"), 14 lines, 238 words. NO project imports (timing.ts, align.ts and the node meta script
// read it). Words are split on spaces and keep their punctuation; the captions show them exactly like this ("1330").
// The voice is the ElevenLabs version: same words plus audio tags ([playful], [scoffing], [pause], [chuckling],
// [sighing]) that are not words, and "1330" read as "thirteen-thirty". Never put tags here.
export const LINES: readonly string[] = [
  /* 1 */ "He made a coin out of copper and announced it was silver.",
  /* 2 */ "It's 1330, and Sultan Muhammad bin Tughlaq is running out of silver.",
  /* 3 */ "So he stamps his name on copper and makes a law: this is silver now.",
  /* 4 */ "His treasurer stares at the coin. Your Majesty, we make cooking pots out of this.",
  /* 5 */ "But the Sultan doesn't budge. Then something weird happens.",
  /* 6 */ "Every goldsmith in the empire gets very, very busy.",
  /* 7 */ "Farmers pay their taxes in copper. Merchants buy horses with copper. Whole villages pay with copper they made last Tuesday.",
  /* 8 */ "Soon, nobody can tell the Sultan's coins from the fakes, and one gold coin costs a hundred copper ones. Wait, what?",
  /* 9 */ "You see, a silver coin is worth something because silver is rare. His copper coin was only worth something because he said so.",
  /* 10 */ "Imagine your teacher announcing any paper star counts as a gold star. By lunch, the whole class owns scissors.",
  /* 11 */ "Three years later, the Sultan gives up. Bring me your copper, he says, and I'll pay you in real gold and silver.",
  /* 12 */ "And the whole country shows up with sacks. The copper piles up inside his fort in heaps as tall as hills.",
  /* 13 */ "Funny thing is, every coin in your pocket works exactly like his. A twenty-rupee coin isn't made of twenty rupees of metal.",
  /* 14 */ "He had the right idea seven hundred years ago. He just forgot to make it hard to copy.",
];

/** how a display word is SPOKEN when that differs from its letters (used only for alignment; key = display word
 *  without punctuation, lower case). Numbers written as digits are spelled out automatically (align.ts numWords):
 *  only exceptions go here. */
export const SAY: Readonly<Record<string, string>> = {
  "1330": "thirteen thirty",
};
