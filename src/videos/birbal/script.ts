// Canonical script v1 of "Birbal's Khichdi" (shorts/birbal/SCRIPT.md, "Script v1 (canonical text, used for captions)"),
// 19 lines, 244 words. NO project imports (timing.ts, align.ts and the node meta script read it). Words are split on
// spaces and keep their punctuation; the captions show them exactly like this ("ten", "ice-cold", "far-off", "ki").
// The voice is the user's ElevenLabs take (shorts/birbal/voice/voice.LOCKED.md): same words plus audio tags
// ([playful], [excited], [scoffing], [bored], [pause], [chuckling]) that are not words. Never put tags here, never
// change a word (the voice is locked, the narration and its facts never change).
// Line numbers are what timing.ts at(line, i) / atIn(line, "word") take.
export const LINES: readonly string[] = [
  /* 1 */ "An Indian minister hung his cooking pot ten feet above the fire... and waited.",
  /* 2 */ "The legend starts with a dare.",
  /* 3 */ "One North Indian winter, Emperor Akbar offers a thousand gold coins to anyone who'll stand in his ice-cold lake till sunrise.",
  /* 4 */ "A poor man wades in. At midnight, he's shivering. By dawn, he's blue, but still standing.",
  /* 5 */ "How? By staring at one tiny lamp in a far-off palace window.",
  /* 6 */ "And the court pounces. Aha! That lamp kept you warm. No gold.",
  /* 7 */ "Next morning, something weird happens: the emperor's smartest minister, Birbal, skips court.",
  /* 8 */ "I'll come when my khichdi is cooked.",
  /* 9 */ "At noon, it's still cooking. At sunset, still cooking.",
  /* 10 */ "The court is delighted. India's cleverest man, beaten by dal.",
  /* 11 */ "So the emperor marches over. And finds this.",
  /* 12 */ "Birbal! Are you cooking it, or hiding it from the cat?",
  /* 13 */ "But Birbal doesn't even look up. Give it time.",
  /* 14 */ "It'll never cook up there!",
  /* 15 */ "Why not, Majesty? My fire is closer than your lamp was.",
  /* 16 */ "He's right. From across a lake, a lamp warms you less than the full moon. Wait, what?",
  /* 17 */ "You see, heat spreads thin. Ever sat by a bonfire? Twice as far away, you get a quarter of the heat. Ten times as far, a hundredth.",
  /* 18 */ "Akbar looks at the pot. Then at the fire. Then he laughs, and pays the man every coin.",
  /* 19 */ "And to this day, when a job drags on forever, Hindi speakers ask: are you cooking Birbal ki khichdi?",
];

/** how a display word is SPOKEN when that differs from its letters (used only for alignment; key = display word
 *  without punctuation, lower case). Numbers written as digits are spelled out automatically (align.ts numWords). */
export const SAY: Readonly<Record<string, string>> = {};

/** KNOWN QUIRKS of the speech-to-text on this voice (voice.LOCKED.md "ASR notes"): transcript token (lower case, no
 *  punctuation; a leading hyphen is kept) -> the canonical word(s) it stands for. The aligner reads these as exact
 *  matches, so the report stays at 244 / 244 and any NEW mismatch stands out. Timing always comes from the heard token.
 *  A key "<token>#<n>" applies only to the n-th occurrence (1-based) of that token in the transcript.
 *   - "10" is "ten" (line 1; the number speller would also catch it).
 *   - "ice" + "-cold" and "far" + "-off" are ONE caption word each ("ice-cold", "far-off"): the two tokens' spans join.
 *   - the last line is heard as "are you cooking Birbal kichdi?": "ki" is swallowed into the 4th "Birbal" token
 *     (0.40 s), so that token stands for "Birbal ki" and its span is split between the two caption words by length
 *     ("ki" gets the last quarter: its own caption time, never dropped); "kichdi" is "khichdi". */
export const HEARD: Readonly<Record<string, string>> = {
  "10": "ten",
  "-cold": "cold",
  "-off": "off",
  "birbal#4": "birbal ki",
  kichdi: "khichdi",
};
