# Sandboxes for the parallel look/build passes (skill: "one owner per file").
#   python scripts/diwali_sandbox.py create <name>              copy src/videos/diwali -> src/videos/diwali_<name> + entry src/sandboxes/<name>/index.tsx
#   python scripts/diwali_sandbox.py merge <name> <file> ...     copy owned files (paths relative to the video folder) sandbox -> main (backup first)
#   python scripts/diwali_sandbox.py sync <name> [--except f ...] copy main -> sandbox for every file NOT listed (keeps the owner's files)
import filecmp, os, shutil, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(ROOT, "src", "videos", "diwali")
ENTRY = '''// Sandbox entry for the {name} pass: renders src/videos/diwali_{name} (an isolated copy of the Diwali short).
import React from "react";
import {{ Composition, registerRoot }} from "remotion";
import {{ DiwaliShort, DiwaliPreview, DIWALI_FRAMES }} from "../../videos/diwali_{name}/Diwali";
import {{ CastSheet }} from "../../videos/diwali_{name}/CastSheet";

const Root: React.FC = () => (
  <>
    <Composition id="DiwaliShort" component={{DiwaliShort}} durationInFrames={{DIWALI_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />
    <Composition id="DiwaliPreview" component={{DiwaliPreview}} durationInFrames={{1}} fps={{30}} width={{1080}} height={{1920}} />
    <Composition id="CastSheet" component={{CastSheet}} durationInFrames={{1}} fps={{30}} width={{3000}} height={{2400}} />
  </>
);
registerRoot(Root);
'''

def files(base):
    for d, _, fs in os.walk(base):
        for f in fs:
            yield os.path.relpath(os.path.join(d, f), base)

cmd, name = sys.argv[1], sys.argv[2]
SB = os.path.join(ROOT, "src", "videos", "diwali_" + name)
if cmd == "create":
    if os.path.exists(SB):
        sys.exit(f"{SB} exists")
    shutil.copytree(MAIN, SB)
    e = os.path.join(ROOT, "src", "sandboxes", name)
    os.makedirs(e, exist_ok=True)
    open(os.path.join(e, "index.tsx"), "w", encoding="utf-8").write(ENTRY.format(name=name))
    print("created", SB, "entry", os.path.join(e, "index.tsx"))
elif cmd == "merge":
    stamp = time.strftime("%Y%m%d_%H%M%S")
    bk = os.path.join(ROOT, "backup", f"diwali_{stamp}_{name}")
    for rel in sys.argv[3:]:
        src, dst = os.path.join(SB, rel), os.path.join(MAIN, rel)
        if os.path.exists(dst):
            os.makedirs(os.path.dirname(os.path.join(bk, rel)), exist_ok=True)
            shutil.copy2(dst, os.path.join(bk, rel))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        print("merged", rel)
    print("backup in", bk)
elif cmd == "sync":
    keep = set(sys.argv[sys.argv.index("--except") + 1:]) if "--except" in sys.argv else set()
    n = 0
    for rel in files(MAIN):
        if rel.replace("\\", "/") in keep:
            continue
        src, dst = os.path.join(MAIN, rel), os.path.join(SB, rel)
        if not os.path.exists(dst) or not filecmp.cmp(src, dst, shallow=False):
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(src, dst); n += 1
    print("synced", n, "files into", SB)
