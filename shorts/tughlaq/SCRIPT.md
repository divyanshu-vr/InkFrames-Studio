# "The Sultan Who Minted His Own Problem": script v2 (fact-checked 2026-11-04)
Ink Frames short #2. The script is our own, written to the hook formula in study/ricks/STUDY.md.
Research is in research/: FACTCHECK_COINS.md, VILLAGE_MARKET_MODERN.md, COURT_FORT_COSTUME.md, ENGINE_AUDIT.md.

## Facts (sources in research/FACTCHECK_COINS.md)
- **The scheme:**
  - Muhammad bin Tughlaq issued copper/brass token "tankas" dated AH 730-732 (1329/30-1332), to pass at the value of the silver tanka.
  - The legend read "Sealed as a tanka current in the reign of the slave, hopeful of mercy, Muhammad Tughluq" (Thomas 1871).
  - The likely cause was a shortage of silver (Mahdi Husain).
- **The forging:**
  - The state kept no control over striking. Barani (Elliot & Dowson iii, 240-241): "every goldsmith struck copper coins in his workshop".
  - People "paid their tribute… purchased horses, arms" with tokens.
  - "There was no special machinery to mark the difference" between real and forged (Thomas).
- **The collapse:** the gold tanka rose to be worth a hundred tokens; normally a gold tanka was about 10 silver ones.
- **The payout:**
  - After about three years the Sultan redeemed the tokens, "genuine and forged alike" (BM catalogue). People "received in exchange gold tankas and silver tankas".
  - "Heaps of them rose up in Tughlikabad like mountains" (Barani). They still lay there under Mubarak Shah (1421-34), "no more value than stones" (Badauni).
- **Token money today:** modern coins are legal tender by law (Coinage Act 2011 §6), not by their metal. A ₹20 coin holds about ₹10 of metal at Nov 2026 LME prices.
- **Not first in the world:** China had paper money from 1024, and Tabriz tried paper notes in 1294. Ferishta says he took the idea "from a Chinese custom". So the script says "ago", not "early".
- **Wording as recorded (2026-11-04):** "goldsmith" and "inside his fort", matching Barani.
- **Treasurer line:** invented comic dialogue. It is grounded in Barani: people threw the tokens "into corners along with their copper pots".

## Changes from v1 (fact-check). The recorded voice uses all five, so it says "goldsmith" and "inside his fort".
| line | v1 | v2 | why |
|---|---|---|---|
| payout | "…in real silver." | "…in real **gold and** silver." | Barani: gold and silver tankas |
| modern coin | "A ten-rupee coin… ten rupees…" | "A **twenty**-rupee coin… **twenty** rupees…" | ₹10 holds about ₹8.5-9 of metal (true only just); ₹20 holds about ₹10, so it is safe |
| ending | "…seven hundred years **early**." | "…seven hundred years **ago**." | China and Tabriz did paper money first |
| title | "…Printed His Own Problem" | "…**Minted** His Own Problem" | coins are minted, not printed |

## Script v2 (canonical text, used for captions)
He made a coin out of copper and announced it was silver.
It's 1330, and Sultan Muhammad bin Tughlaq is running out of silver.
So he stamps his name on copper and makes a law: this is silver now.
His treasurer stares at the coin. Your Majesty, we make cooking pots out of this.
But the Sultan doesn't budge. Then something weird happens.
Every goldsmith in the empire gets very, very busy.
Farmers pay their taxes in copper. Merchants buy horses with copper. Whole villages pay with copper they made last Tuesday.
Soon, nobody can tell the Sultan's coins from the fakes, and one gold coin costs a hundred copper ones. Wait, what?
You see, a silver coin is worth something because silver is rare. His copper coin was only worth something because he said so.
Imagine your teacher announcing any paper star counts as a gold star. By lunch, the whole class owns scissors.
Three years later, the Sultan gives up. Bring me your copper, he says, and I'll pay you in real gold and silver.
And the whole country shows up with sacks. The copper piles up inside his fort in heaps as tall as hills.
Funny thing is, every coin in your pocket works exactly like his. A twenty-rupee coin isn't made of twenty rupees of metal.
He had the right idea seven hundred years ago. He just forgot to make it hard to copy.

## ElevenLabs version (paste this; same words + 5 audio tags; "1330" spelled out so it is read as a year)
[playful] He made a coin out of copper and announced it was silver.
It's thirteen-thirty, and Sultan Muhammad bin Tughlaq is running out of silver.
So he stamps his name on copper and makes a law: this is silver now.
His treasurer stares at the coin. [scoffing] Your Majesty, we make cooking pots out of this.
But the Sultan doesn't budge. Then something weird happens.
Every goldsmith in the empire gets very, very busy.
Farmers pay their taxes in copper. Merchants buy horses with copper. Whole villages pay with copper they made last Tuesday.
Soon, nobody can tell the Sultan's coins from the fakes, and one gold coin costs a hundred copper ones. [pause] Wait, what?
You see, a silver coin is worth something because silver is rare. His copper coin was only worth something because he said so.
Imagine your teacher announcing any paper star counts as a gold star. By lunch, the whole class owns scissors.
Three years later, the Sultan gives up. Bring me your copper, he says, and I'll pay you in real gold and silver.
And the whole country shows up with sacks. The copper piles up inside his fort in heaps as tall as hills.
[chuckling] Funny thing is, every coin in your pocket works exactly like his. A twenty-rupee coin isn't made of twenty rupees of metal.
He had the right idea seven hundred years ago. [sighing] He just forgot to make it hard to copy.

**Voice notes:**
- **Pronunciation:** "Tughlaq" is TUGH-luck. If the voice says "tug-LAQ", respell it as "Tughluk".
- **Takes:** generate 2-3 takes and pick the one with the most natural "Wait, what?" and the driest last line.
- **No SFX tags.** All sound effects and music are made separately so they can be timed to the picture.
- **Speed:** we speed it up afterwards with the approved recipe: voice_trim.py, then voice_psola.py --tempo 1.10.
- **Length:** 238 words. Expect about 72-74 s after the speed-up (Diwali was 72.7 s).
