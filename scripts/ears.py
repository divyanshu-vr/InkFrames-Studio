"""The studio's ears and sound library: earshot (github.com/Leonxlnx/earshot, MIT), pinned, in its own Python under .ears/.
  setup once per computer:  ./.venv/Scripts/python.exe scripts/ears.py setup      (about 3 GB: tool + two listening models)
  then every earshot command:  ./.venv/Scripts/python.exe scripts/ears.py make "a footstep on gravel" -o step.wav
The models run on this computer; nothing is uploaded. The film check built on it is scripts/hear_film.py."""
import os, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = ROOT / ".ears"
REPO, VENV = HOME / "repo", HOME / "venv"
COMMIT = "613c86743cc912c1dbbbf7a8c54ac472184b5b05"  # 1.0.0, read through before use; read the changes before moving it
PY = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def env(online=False):
    tmp = HOME / "tmp"; tmp.mkdir(parents=True, exist_ok=True)
    e = {**os.environ, "EARSHOT_HOME": str(HOME / "cache"), "PIP_CACHE_DIR": str(HOME / "pip"), "TEMP": str(tmp), "TMP": str(tmp), "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8", "HF_HUB_DISABLE_TELEMETRY": "1", "HF_HUB_DISABLE_IMPLICIT_TOKEN": "1", "NUMBA_CACHE_DIR": str(HOME / "numba")}
    if not online: e["EARSHOT_OFFLINE"] = "1"
    return e


def inside():
    """for scripts that listen: run them again in the ears' own Python, where the models are"""
    if Path(sys.prefix).resolve() == VENV.resolve(): return
    if not PY.exists(): sys.exit("the ears are not installed here: run  ./.venv/Scripts/python.exe scripts/ears.py setup")
    sys.exit(subprocess.run([str(PY), *sys.argv], env=env()).returncode)


def setup():
    run = lambda *c: subprocess.run([str(x) for x in c], check=True, env=env(True))
    if not REPO.exists(): run("git", "clone", "https://github.com/Leonxlnx/earshot", REPO)
    run("git", "-C", REPO, "checkout", "-q", COMMIT)
    if not PY.exists(): run(sys.executable, "-m", "venv", VENV)
    run(PY, "-m", "pip", "install", "-q", "torch==2.16.0", "--index-url", "https://download.pytorch.org/whl/cpu")
    run(PY, "-m", "pip", "install", "-q", "-c", ROOT / "scripts" / "ears.lock.txt", f"{REPO}[listen,images]")
    run(PY, "-m", "earshot", "doctor", "--fetch")
    shutil.rmtree(HOME / "pip", ignore_errors=True); print("ears ready")


if __name__ == "__main__":
    if sys.argv[1:] == ["setup"]: setup(); sys.exit()
    if len(sys.argv) < 2: sys.exit(__doc__)
    if sys.argv[1] == "llm": sys.exit("switched off: this command uploads the sound to an outside service")
    if not PY.exists(): sys.exit("the ears are not installed here: run  ./.venv/Scripts/python.exe scripts/ears.py setup")
    sys.exit(subprocess.run([str(PY), "-m", "earshot", *sys.argv[1:]], env=env()).returncode)
