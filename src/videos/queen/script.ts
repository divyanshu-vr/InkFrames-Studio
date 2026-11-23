// Canonical script v3.1 of "The Queen Had a Moustache" (shorts/queen/SCRIPT.md, "Script v3.1 (canonical text, used for
// captions)"), 19 lines, 246 words. NO project imports (timing.ts, align.ts and the node meta script read it). Words are split on
// spaces and keep their punctuation; the captions show them exactly like this ("1912.", "Rama...").
// The voice is the user's ElevenLabs take (shorts/queen/voice/voice.LOCKED.md): same words plus audio tags and ONE
// COUGH between "and" and "Sita." (line 14) that is a sound, not a word: never caption it. Never put tags here, never
// change a word (the voice is locked, the narration and its facts never change).
// Line numbers are what timing.ts at(line, i) / atIn(line, "word") take.
export const LINES: readonly string[] = [
  /* 1 */ "India's first film heroine had to shave off his moustache.",
  /* 2 */ "Bombay, 1912. Dadasaheb Phalke is shooting India's first feature film.",
  /* 3 */ "He's got a camera. He's got a king. Now he needs a queen.",
  /* 4 */ "But back then, no respectable family lets a woman act.",
  /* 5 */ "So he asks Bombay's dancing girls. Even they refuse. He's told: pay a fortune... or marry her.",
  /* 6 */ "Phalke is already married.",
  /* 7 */ "Stuck, he stops at a restaurant for tea.",
  /* 8 */ "But he doesn't even touch it. He's staring at the cook. Slim. Delicate hands. Found my queen.",
  /* 9 */ "The cook says yes, for five extra rupees a month. But he won't shave.",
  /* 10 */ "Because back then, a son shaved his moustache to mourn his father.",
  /* 11 */ "And his father is very much alive. Shave? Over my dead body.",
  /* 12 */ "So Phalke sits down and wins the father over.",
  /* 13 */ "Off comes the moustache. The camera rolls. And in 1913, the film is a hit.",
  /* 14 */ "Then something weird happens. Four years later, Phalke films a Ramayana story, and the same cook plays Rama... and Sita.",
  /* 15 */ "Wait, what?",
  /* 16 */ "Indian cinema's first double role: a husband and his wife. One man.",
  /* 17 */ "You see, films were silent, so no voice gave him away. And on India's stage, men had always played the women.",
  /* 18 */ "Ever been to a boys' school annual day? Somebody's son always plays the queen, and by scene two, nobody's laughing.",
  /* 19 */ "So next time you stop for chai, take a good look at the cook. He might be India's next heroine.",
];

/** how a display word is SPOKEN when that differs from its letters (used only for alignment; key = display word
 *  without punctuation, lower case). Numbers written as digits are spelled out automatically (align.ts numWords). */
export const SAY: Readonly<Record<string, string>> = {};

/** KNOWN QUIRKS of the speech-to-text on this voice (voice.LOCKED.md "ASR notes"): transcript token (lower case, no
 *  punctuation; a leading hyphen is kept) -> the canonical word(s) it stands for. The aligner reads these as exact
 *  matches, so any NEW mismatch stands out. Timing always comes from the heard token.
 *  A key "<token>#<n>" applies only to the n-th occurrence (1-based) of that token in the transcript.
 *  (none yet: filled from the alignment report) */
export const HEARD: Readonly<Record<string, string>> = {};
