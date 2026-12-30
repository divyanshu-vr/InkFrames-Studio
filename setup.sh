#!/usr/bin/env bash
# Installs the studio on Ubuntu 24.04 or newer. Safe to run again.
#   bash setup.sh              everything (about 6 GB)
#   bash setup.sh --no-ears    without the listening models (about 3 GB less)
#   bash setup.sh --check      only test what is installed
set -euo pipefail
cd "$(dirname "$0")"
MODE="${1:-}"; PY=.venv/Scripts/python.exe; NODE_V=v22.24.0
step() { printf '\n\033[36m== %s\033[0m\n' "$*"; }
die() { printf '\n\033[31mSTOPPED: %s\033[0m\n' "$*"; exit 1; }
trap 'printf "\n\033[31mSTOPPED at line %s: %s\033[0m\nFix it and run setup.sh again.\n" "$LINENO" "$BASH_COMMAND"' ERR
root() { if [ "$(id -u)" = 0 ]; then "$@"; else sudo "$@"; fi; }
export PATH="$HOME/.local/bin:$PATH"
case "$MODE" in ""|--no-ears|--check) ;; *) die "unknown option $MODE" ;; esac

if [ "$MODE" != --check ]; then
  step "1/5 Programs"
  . /etc/os-release
  { [ "${ID:-}" = ubuntu ] && dpkg --compare-versions "$VERSION_ID" ge 24.04; } || die "this installer is made for Ubuntu 24.04 or newer, this is ${PRETTY_NAME:-unknown}"
  root apt-get update -qq
  # the browser's libraries are Remotion's list for 24.04; build-essential compiles one voice package; the fonts are for review sheets
  root env DEBIAN_FRONTEND=noninteractive apt-get install -y -qq git git-lfs ffmpeg curl ca-certificates xz-utils build-essential \
    libnss3 libdbus-1-3 libatk1.0-0 libasound2t64 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libgbm-dev \
    libcups2 libcairo2 libpango-1.0-0 libatk-bridge2.0-0 libvulkan1 libegl1 fonts-liberation fonts-dejavu-core >/dev/null
  if ! command -v node >/dev/null || [ "$(node -p 'const [a,b]=process.versions.node.split(".");+(a>22||a==22&&b>=12)')" != 1 ]; then
    [ "$(uname -m)" = x86_64 ] || die "only x86_64 computers are supported"
    T=$(mktemp -d); F="node-$NODE_V-linux-x64.tar.xz"
    curl -fsSL "https://nodejs.org/dist/$NODE_V/$F" -o "$T/$F"; curl -fsSL "https://nodejs.org/dist/$NODE_V/SHASUMS256.txt" -o "$T/sums"
    (cd "$T" && grep " $F\$" sums | sha256sum -c --quiet) || die "the Node download is damaged"
    root tar -xJf "$T/$F" -C /usr/local --strip-components=1 --exclude='*/*.md' --exclude='*/LICENSE'; rm -r "$T"; hash -r
  fi
  command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
  echo "  node $(node -v), $(uv --version), $(ffmpeg -version | head -1 | cut -d' ' -f1-3)"

  step "2/5 Media files (Git LFS)"
  git lfs install --local; git lfs pull

  step "3/5 Render engine"
  npm ci --no-audit --no-fund
  # "remotion browser ensure" ignores --chrome-mode (4.0.540), its function does not
  node --input-type=module -e 'import { ensureBrowser } from "@remotion/renderer"; import { chromeMode } from "./scripts/browser.mjs"; console.log("  browser:", (await ensureBrowser({ chromeMode, logLevel: "error" })).path)'

  step "4/5 Sound, voice and checking tools"
  [ -x .venv/bin/python ] || uv venv --managed-python --python 3.12 .venv
  uv pip install -q --python .venv/bin/python -r requirements.txt
  # every tool and guide says .venv/Scripts/python.exe, so that name works here too
  ln -sfn bin .venv/Scripts; ln -sf python .venv/bin/python.exe
  # the review sheets ask for Windows fonts by file name: give them look-alikes
  FD="$HOME/.local/share/fonts"; L=/usr/share/fonts/truetype; mkdir -p "$FD"
  while read -r name file; do [ -e "$FD/$name" ] || ln -s "$L/$file" "$FD/$name"; done <<'FONTS'
arial.ttf liberation/LiberationSans-Regular.ttf
arialbd.ttf liberation/LiberationSans-Bold.ttf
segoeui.ttf dejavu/DejaVuSans.ttf
segoeuib.ttf dejavu/DejaVuSans-Bold.ttf
consola.ttf dejavu/DejaVuSansMono.ttf
FONTS

  step "5/5 The ears (earshot and its listening models)"
  if [ "$MODE" = --no-ears ]; then echo "  skipped. Later: $PY scripts/ears.py setup"; else "$PY" scripts/ears.py setup; fi

  # Claude Code keeps its notes about this studio outside the folder, named after the folder's path
  MEM="$HOME/.claude/projects/$(pwd | sed 's/[^A-Za-z0-9]/-/g')/memory"
  if [ -d handover/memory ] && [ ! -e "$MEM/MEMORY.md" ]; then mkdir -p "$MEM"; cp handover/memory/*.md "$MEM/"; echo "  Claude's notes copied to $MEM"; fi
fi

step "Check"
trap - ERR; set +e; BAD=()
nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader 2>/dev/null | sed 's/^/  graphics card: /'
# a real picture from the film engine, which names the graphics card it was drawn on ("remotion gpu" does not)
mkdir -p out; SPEC='[{"name":"test","props":{"cols":1,"w":540,"N":16,"cells":[{"frame":390}]}}]'; CARD=""
for g in ${STUDIO_GL:-angle-egl vulkan}; do
  rm -f out/setup_test.jpg; S=$SECONDS
  STUDIO_GL=$g timeout 400 node scripts/cine-still.mjs src/sandboxes/cine_main/index.tsx CineSheet out/setup_ "$SPEC" 1 >out/setup_$g.log 2>&1
  R=$(grep -oE 'ANGLE \([^"]*' out/setup_$g.log | head -1)
  if [ -s out/setup_test.jpg ]; then echo "  test picture with $g: $((SECONDS - S)) s on ${R:-an unknown card}"; else echo "  test picture with $g: failed, see out/setup_$g.log"; fi
  if [ -s out/setup_test.jpg ] && echo "$R" | grep -qi nvidia; then CARD=$g; echo "$g" >.studio-gl; break; fi
done
if [ -z "$CARD" ]; then
  BAD+=("films do not render on the NVIDIA card")
  echo "  usual reasons: a 'headless', 'server' or 'compute only' NVIDIA driver without OpenGL (install the full driver, package libnvidia-gl-<version>),"
  echo "  or no access to /dev/dri (sudo usermod -aG render,video $(id -un), then log in again)"
fi
npx tsc --noEmit && echo "  code: ok" || BAD+=("typecheck")
O=$(node scripts/cine-check.mjs) && echo "$O" | tail -1 | sed 's/^/  film check: /' || BAD+=("film check")
"$PY" -c "import numpy, scipy, soundfile, cv2, parselmouth, pyworld, faster_whisper; print('  sound and voice tools: ok')" || BAD+=("python packages")
if [ -d .ears/venv ]; then "$PY" scripts/ears.py doctor >/dev/null && echo "  ears: ok" || BAD+=("ears"); fi
if [ ${#BAD[@]} -gt 0 ]; then die "not working yet: $(IFS=,; echo "${BAD[*]}")"; fi
printf '\n\033[32mThe studio is ready. Open out/setup_test.jpg to see the test picture.\033[0m\n'
