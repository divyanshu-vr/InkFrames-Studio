# usage: python scripts/transcribe.py <audio> <out_words.json> [model]
# Word-level timings with faster-whisper (CPU, int8). Writes [{w, s, e, p}] (seconds) and prints the text + pause stats.
# Models are cached under <project>/.cache/hf (keeps the C: drive clean).
import json, os, subprocess, sys

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("HF_HOME", os.path.join(ROOT, ".cache", "hf"))
from faster_whisper import WhisperModel  # noqa: E402

audio, out = sys.argv[1], sys.argv[2]
name = sys.argv[3] if len(sys.argv) > 3 else "medium.en"
# decode with ffmpeg (the bundled PyAV's open() signature clashes with this faster-whisper version)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
pcm = np.frombuffer(raw, dtype=np.float32).copy()
model = WhisperModel(name, device="cpu", compute_type="int8")
segs, info = model.transcribe(pcm, word_timestamps=True, beam_size=5, vad_filter=False, language="en")
words = []
for s in segs:
    print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text.strip()}")
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 3)})
with open(out, "w", encoding="utf-8") as f:
    json.dump(words, f, indent=1)
gaps = [(words[i]["s"] - words[i - 1]["e"], words[i - 1]["w"], words[i]["w"]) for i in range(1, len(words))]
big = [g for g in gaps if g[0] > 0.25]
print(f"\n{len(words)} words, audio {info.duration:.2f} s, speech {words[0]['s']:.2f}-{words[-1]['e']:.2f} s, "
      f"rate {len(words) / (words[-1]['e'] - words[0]['s']):.2f} w/s")
print(f"gaps > 0.25 s: {len(big)}, total {sum(g[0] for g in big):.2f} s")
for g, a, b in sorted(big, reverse=True)[:30]:
    print(f"  {g:5.2f} s  {a} | {b}")
