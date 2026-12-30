# Start a new short from a finished one WITHOUT an agent: copy the engine, its tools and its assets under a new name.
#   ./.venv/Scripts/python.exe scripts/short_fork.py <from> <to> [--dry]
#   e.g. short_fork.py birbal ashoka
# What it makes (nothing existing is changed except src/Root.tsx, which gets the new compositions added):
#   src/videos/<to>/                 the whole engine (sets, cast, effects, scenes, shot table, words.json)
#   src/sandboxes/<to>_main/         the light entry (stills, Studio, renders)
#   scripts/<to>*                    the film's tools (still, render, sandbox, meta, camstudy, ...)
#   public/<to>/                     fonts, HDRIs, models, voice (replace voice.wav and visemes.json with the new film's)
#   shorts/<to>/audio, shorts/<to>/tools   the sound engine and the sheet / reference tools (code only, no wav, no caches)
# Only the FILM's name is renamed: composition ids (<From>Short, <From>Preview, <From>Cast, ...), <FROM>_FRAMES, static
# paths ("<from>/..."), and tool / folder paths. Characters keep their names (a character called "birbal" stays one).
# Right after the fork the new film IS the old film under a new name: the same frame renders pixel-identical. Check
# that before changing the story files (shots.ts, script.ts, words.json, scenes/*).
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
DRY = "--dry" in sys.argv
if len(args) != 2 or not all(re.fullmatch(r"[a-z][a-z0-9]*", a) for a in args):
    sys.exit("usage: short_fork.py <from> <to> [--dry]   (lower-case names, letters and digits only)")
f, t = args
F, T, FU, TU = f.capitalize(), t.capitalize(), f.upper(), t.upper()
P = lambda *p: os.path.join(ROOT, *p)
made = []


def engine_text(s):
    """rename the film, never a character: only composition ids, the frame-count constant, static paths and tool paths"""
    s = re.sub(rf"\b{F}(Short|Preview|Cast|Caption|MotionCast)\b", rf"{T}\1", s)
    s = re.sub(rf"\b{FU}_FRAMES\b", f"{TU}_FRAMES", s)
    s = re.sub(rf'(["`]){f}/', rf"\1{t}/", s)
    s = re.sub(rf'/{F}(Cast)?"', rf'/{T}\1"', s)
    return re.sub(rf"\b(scripts|sandboxes|out|videos|shorts|public|remotion-tmp)/{f}(?![a-z0-9])", rf"\1/{t}", s)


def tool_text(s):
    """tools hold no character names, so every form of the film's name is renamed"""
    return s.replace(FU, TU).replace(F, T).replace(f, t)


def write(dst, data, binary=False):
    made.append(os.path.relpath(dst, ROOT))
    if DRY:
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "wb" if binary else "w", **({} if binary else dict(encoding="utf-8", newline=""))) as fh:
        fh.write(data)


def copy_tree(src, dst, text_fn, rename=lambda n: n, skip=lambda rel: False, text_ext=(".ts", ".tsx", ".py", ".mjs", ".js", ".sh")):
    for base, dirs, files in os.walk(src):
        dirs[:] = [d for d in dirs if d not in ("__pycache__", "_cache", "_check")]
        for name in files:
            sp = os.path.join(base, name)
            rel = os.path.relpath(sp, src)
            if skip(rel):
                continue
            dp = os.path.join(dst, os.path.dirname(rel), rename(name))
            if name.endswith(text_ext):
                with open(sp, encoding="utf-8", newline="") as fh:
                    write(dp, text_fn(fh.read()))
            else:
                with open(sp, "rb") as fh:
                    write(dp, fh.read(), binary=True)


for need in (P("src", "videos", f), P("src", "sandboxes", f"{f}_main", "index.tsx")):
    if not os.path.exists(need):
        sys.exit(f"missing: {need}")
for clash in (P("src", "videos", t), P("public", t), P("shorts", t, "audio"), P("src", "sandboxes", f"{t}_main")):
    if os.path.exists(clash):
        sys.exit(f"already exists, not overwriting: {clash}")

# 1. the engine (Birbal.tsx -> <To>.tsx, BirbalCast.tsx -> <To>Cast.tsx)
copy_tree(P("src", "videos", f), P("src", "videos", t), engine_text,
          rename=lambda n: re.sub(rf"^{F}(Cast|Preview)?\.tsx$", lambda m: f"{T}{m[1] or ''}.tsx", n))
# 2. the light entry
with open(P("src", "sandboxes", f"{f}_main", "index.tsx"), encoding="utf-8", newline="") as fh:
    write(P("src", "sandboxes", f"{t}_main", "index.tsx"), engine_text(fh.read()))
# 3. the tools
for name in sorted(os.listdir(P("scripts"))):
    if re.match(rf"^{f}[-_]", name) and os.path.isfile(P("scripts", name)):
        if os.path.exists(P("scripts", t + name[len(f):])):
            sys.exit(f"already exists, not overwriting: scripts/{t + name[len(f):]}")
        with open(P("scripts", name), encoding="utf-8", newline="") as fh:
            write(P("scripts", t + name[len(f):]), tool_text(fh.read()))
# 4. the assets (voice.wav and visemes.json come along as placeholders until the new voice exists)
if os.path.isdir(P("public", f)):
    copy_tree(P("public", f), P("public", t), lambda s: s, text_ext=())
# 5. the sound engine and the sheet / reference tools: code only
for sub in ("audio", "tools"):
    if os.path.isdir(P("shorts", f, sub)):
        copy_tree(P("shorts", f, sub), P("shorts", t, sub), tool_text,
                  skip=lambda rel: os.sep in rel or not rel.endswith((".py", ".mjs")))
# 6. register the compositions in src/Root.tsx (each line of the old film is repeated for the new one)
root = P("src", "Root.tsx")
with open(root, encoding="utf-8", newline="") as fh:
    lines = fh.read().split("\n")
out, added = [], 0
for line in lines:
    out.append(line)
    if re.search(rf'videos/{f}/|id="{F}(Short|Preview|Cast)"', line):
        out.append(engine_text(line))
        added += 1
if not DRY and added:
    with open(root, "w", encoding="utf-8", newline="") as fh:
        fh.write("\n".join(out))

print(f"{'DRY RUN: would make' if DRY else 'made'} {len(made)} files; {added} lines added to src/Root.tsx")
tops = sorted({os.sep.join(m.split(os.sep)[:3]) if m.startswith(("src", "shorts")) else os.sep.join(m.split(os.sep)[:2]) for m in made})
for top in tops:
    print("  ", top.replace(os.sep, "/"))
print(f"next: typecheck, then render one frame of {T}Short and of {F}Short at the same frame and compare (must be identical).")
