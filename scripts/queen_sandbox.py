# Sandboxes for the parallel Queen's Khichdi build passes (skill: "one owner per file").
#   python scripts/queen_sandbox.py create <name>               copy src/videos/queen -> src/videos/queen_<name>
#                                                                   + entry src/sandboxes/queen_<name>/index.tsx
#   python scripts/queen_sandbox.py merge <name> <file> ...      copy owned files (paths relative to the video folder)
#                                                                   sandbox -> main (main's copies backed up first)
#   python scripts/queen_sandbox.py sync <name> [--except f ...] copy main -> sandbox for every file NOT listed (keeps
#                                                                   the owner's files); new main files are added
# The entry registers QueenShort, QueenPreview and QueenCast from the sandbox copy, so
#   node scripts/queen-still.mjs src/sandboxes/queen_<name>/index.tsx QueenPreview out/queen/<name>/x_ '<specs>' 0.5
# renders the sandbox (through the film's GPU queue). Check its camera with
#   node scripts/queen_camstudy.mjs --dir src/videos/queen_<name>
# Use ./.venv/Scripts/python.exe (plain `python` is a Store stub on this machine).
import filecmp, os, shutil, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAIN = os.path.join(ROOT, "src", "videos", "queen")
ENTRY = '''// Sandbox entry for the {name} pass: renders src/videos/queen_{name} (an isolated copy of "Queen's Khichdi").
import React from "react";
import {{ Composition, registerRoot }} from "remotion";
import {{ QueenShort, QueenPreview, QUEEN_FRAMES }} from "../../videos/queen_{name}/Queen";
import {{ QueenCast }} from "../../videos/queen_{name}/QueenCast";

const Root: React.FC = () => (
  <>
    <Composition id="QueenShort" component={{QueenShort}} durationInFrames={{QUEEN_FRAMES}} fps={{30}} width={{1080}} height={{1920}} />
    <Composition id="QueenPreview" component={{QueenPreview}} durationInFrames={{1}} fps={{30}} width={{1080}} height={{1920}} />
    <Composition id="QueenCast" component={{QueenCast}} durationInFrames={{1}} fps={{30}} width={{3000}} height={{2400}} />
  </>
);
registerRoot(Root);
'''


def files(base):
    for d, _, fs in os.walk(base):
        for f in fs:
            yield os.path.relpath(os.path.join(d, f), base)


if len(sys.argv) < 3 or sys.argv[1] not in ("create", "merge", "sync"):
    sys.exit("usage: queen_sandbox.py create <name> | merge <name> <file> ... | sync <name> [--except <file> ...]")
cmd, name = sys.argv[1], sys.argv[2]
SB = os.path.join(ROOT, "src", "videos", "queen_" + name)
if cmd == "create":
    if os.path.exists(SB):
        sys.exit(f"{SB} exists")
    shutil.copytree(MAIN, SB)
    e = os.path.join(ROOT, "src", "sandboxes", "queen_" + name)
    os.makedirs(e, exist_ok=True)
    open(os.path.join(e, "index.tsx"), "w", encoding="utf-8").write(ENTRY.format(name=name))
    print("created", SB, "entry", os.path.join(e, "index.tsx"))
elif cmd == "merge":
    if not os.path.isdir(SB):
        sys.exit(f"no sandbox {SB}")
    stamp = time.strftime("%Y%m%d_%H%M%S")
    bk = os.path.join(ROOT, "backup", f"queen_{stamp}_{name}")
    for rel in sys.argv[3:]:
        src, dst = os.path.join(SB, rel), os.path.join(MAIN, rel)
        if not os.path.exists(src):
            sys.exit(f"missing in sandbox: {rel}")
        if os.path.exists(dst):
            os.makedirs(os.path.dirname(os.path.join(bk, rel)), exist_ok=True)
            shutil.copy2(dst, os.path.join(bk, rel))
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        print("merged", rel)
    print("backup in", bk)
elif cmd == "sync":
    if not os.path.isdir(SB):
        sys.exit(f"no sandbox {SB}")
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
