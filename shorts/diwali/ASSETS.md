# Diwali short: assets and what's needed from you

## 1. Voice (needed first: every shot, caption and sound is timed to it)
- Paste the "Voice-over text" block from `SCRIPT.md` into your AI voice tool exactly as written.
- Use one steady narrator tone with no music or effects. Indian-English or neutral English, your choice.
- **Length target: 60-68 s.** If it comes out longer than about 70 s, raise the tool's speed to about 1.1x.
- Export WAV (44.1 or 48 kHz) or a high-bitrate MP3 and save it as `shorts/diwali/voice/voice.wav` (or `.mp3`).
- If the tool can export word timestamps or subtitles (SRT/JSON), save those next to it. If not, I'll create the word timings locally with Whisper.
- Listen for these names before exporting: Narakasura, Mahavira, Hargobind, Gwalior, Bandi Chhor Divas, Karnataka.

## 2. Reference images (drop them in `shorts/diwali/refs/`)
Characters are drawn in code as flat cartoon cards (bean heads, ink outlines) standing in a 3D world. Your images steer costume, colour and iconography. I study them and don't copy them into the video. JPG or PNG at any size is fine, and if you name files as below I'll know what each is for.

**Must-have (they decide how the gods look):**
| File | What |
|---|---|
| `refs/characters/style-1.jpg` ... `style-3.jpg` | 1-3 pictures of a cartoon or illustrated style for Indian gods that you like (how cute versus classical, crowns, jewellery, colours) |
| `refs/characters/kali.jpg` | The Kali you're happy to show: a red hibiscus garland (my default, family-friendly) or the classical skull garland |

**High value (otherwise I'll use standard iconography):**
| File | What |
|---|---|
| `refs/characters/rama-sita-lakshmana-hanuman.jpg` | Ram darbar or a homecoming picture you like |
| `refs/characters/krishna.jpg` | Krishna (peacock feather, flute, yellow pitambar), plus Satyabhama if you want her in the Narakasura scene |
| `refs/characters/narakasur-effigy-*.jpg` | Photos of real Goan Narkasur effigies |
| `refs/characters/lakshmi.jpg` | Lakshmi on a lotus, ideally Gaja-Lakshmi with elephants |
| `refs/characters/vamana-bali.jpg` | Vamana with umbrella and water pot, King Bali, the giant Trivikrama stride |
| `refs/characters/mahavira.jpg` | Mahavira in meditation (shown serene, eyes closed) |

**Nice to have (places and clothing; I can work from knowledge):**
| File | What |
|---|---|
| `refs/places/ayodhya-ghats.jpg` | Ram ki Paidi or the Saryu ghats during Deepotsav |
| `refs/places/goa-street.jpg` | Goan houses (balcão porches, tiled roofs) |
| `refs/places/gujarat-pol.jpg`, `chopda.jpg` | Carved wooden pol houses, a red chopda book, a merchant's gaddi |
| `refs/places/akash-kandil.jpg` | Maharashtrian akash kandil lanterns, rangoli at a doorway |
| `refs/places/kolkata-kali-puja.jpg` | Dhakis, a Kali Puja pandal or lane at night |
| `refs/places/jal-mandir.jpg` | Pawapuri Jal Mandir |
| `refs/places/gwalior-fort.jpg` | Man Mandir palace facade (blue tile band, round towers) |
| `refs/places/golden-temple-night.jpg` | Harmandir Sahib lit up at night |
| `refs/characters/narrators.jpg` | Regional dress for the seven narrators (UP, Goa, Gujarat, Maharashtra, Bengal, a Jain woman in white, a Sikh man in a turban) |

## 3. 3D models

### Downloaded (Kenney, CC0, in `assets/kenney/`)
| Pack | Used for |
|---|---|
| Nature Kit (329 models) | Palms (Goa, Karnataka), banyan-like trees, bushes, flowers, **lily pads** (Jal Mandir pond), rocks, pots, logs |
| Fantasy Town Kit (167) | Market stalls, carts, lanterns, stone stairs (ghats), fountains, walls and arches, hedges |
| Castle Kit (76) | Gwalior Fort walls, gate and towers; Bali's palace walls; flags |
| Pirate Kit (72) | Treasure chest and barrels (Lakshmi's coins, merchant's goods), row boats, palms |
| Watercraft Kit (46) | Small row boats on the Saryu |
| Furniture Kit (140) | Merchant's gaddi: low tables, cushions, rugs, bookcases |
| Food Kit (200) | Plates, bowls and pots for festive sweets and offerings |

The bridge template's 26 props are now in `public/bridge/kenney/`, so the base template renders complete. Each Diwali set will copy only the models it actually uses into `public/diwali/kenney/`.

### Built in code (no download exists in this style)
- **Diyas:** thousands, instanced, with flame cards and bloom glow pools on the ground.
- **Rangoli:** painted Canvas2D patterns, one palette per region.
- **Houses in four regional styles:** Ayodhya/UP, Goan, Gujarati pol, Bengali. Built from the template's house builder.
- **Temple shikharas, ghats and the Saryu river:** the river shader is reused.
- **Pushpaka vimana**, the flying chariot.
- **Narkasur effigy:** a giant paper-craft card on a bamboo frame.
- **Lakshmi's lotus and the milk ocean.**
- **Bali's yajna altar, palace courtyard and village doorway with akash kandil lanterns.**
- **Kolkata lane and dhak drums.**
- **Pawapuri Jal Mandir and its causeway:** the bridge template's bridge is reused.
- **Gwalior Fort details:** blue tile band and domed chhatris.
- **Harmandir Sahib and the sarovar.**
- **Fireworks, sparklers and embers.**

### Characters (Canvas2D cards, about 20 designs)
- **Narrators:** 7.
- **Gods and heroes:** Rama, Sita, Lakshmana, Hanuman, Krishna, Narakasura, Lakshmi with 2 elephants, Vamana, Trivikrama (giant), King Bali, Shukracharya, Kali, Mahavira.
- **Kings and crowds:** a king generator for the 18 and 52 kings, plus crowds for Ayodhya, Goa, Bengal and Bali's court.
- **Not shown:** Guru Hargobind (his cloak and a light only).
