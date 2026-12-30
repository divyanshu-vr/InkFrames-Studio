# Installs the studio on a Windows computer. Safe to run again: finished parts are skipped or refreshed.
#   powershell -ExecutionPolicy Bypass -File setup.ps1              everything (about 6 GB)
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -NoEars      without the listening models (about 3 GB less)
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -CheckOnly   only test what is installed
param([switch]$NoEars, [switch]$CheckOnly)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$py = ".\.venv\Scripts\python.exe"

function Step($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Has($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Run($what, [scriptblock]$do) { & $do; if ($LASTEXITCODE -ne 0) { throw "$what failed (code $LASTEXITCODE)" } }
function Update-Path { $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") + ";" + $env:Path }
function Need($cmd, $id) {
  if (Has $cmd) { Write-Host "  $cmd is here"; return }
  if (-not (Has winget)) { throw "$cmd is missing and winget is not on this computer. Install '$id' by hand, then run setup again." }
  Write-Host "  installing $id"; winget install --id $id -e --source winget; Update-Path
  if (-not (Has $cmd)) { throw "$cmd was installed but is not found yet: close this window, open a new one, run setup again." }
}

try {
  if (-not $CheckOnly) {
    Step "1/5 Programs"
    Need git Git.Git; Need git-lfs GitHub.GitLFS; Need node OpenJS.NodeJS.22; Need uv astral-sh.uv; Need ffmpeg Gyan.FFmpeg
    if ([int]((node -v).TrimStart("v").Split(".")[0]) -lt 22) { throw "Node $(node -v) is too old: the studio needs 22 or newer." }

    Step "2/5 Media files (Git LFS)"
    Run "git lfs" { git lfs install --local }; Run "git lfs pull" { git lfs pull }

    Step "3/5 Render engine"
    Run "npm ci" { npm.cmd ci --no-audit --no-fund }; Run "render browser" { npx.cmd remotion browser ensure }

    Step "4/5 Sound, voice and checking tools"
    if (-not (Test-Path $py)) { Run "python" { uv venv --python 3.12 .venv } }
    Run "python packages" { uv pip install -q --python $py -r requirements.txt }

    Step "5/5 The ears (earshot and its listening models)"
    if ($NoEars) { Write-Host "  skipped. Later: $py scripts/ears.py setup" } else { Run "ears" { & $py scripts/ears.py setup } }

    # Claude Code keeps its notes about this studio outside the folder, named after the folder's path
    $mem = Join-Path $HOME (".claude\projects\" + ($PSScriptRoot -replace "[^A-Za-z0-9]", "-") + "\memory")
    if ((Test-Path handover\memory) -and -not (Test-Path (Join-Path $mem "MEMORY.md"))) {
      New-Item -ItemType Directory -Force $mem | Out-Null; Copy-Item handover\memory\*.md $mem; Write-Host "`n  Claude's notes copied to $mem"
    }
  }

  Step "Check"
  $bad = @()
  $gpu = if (Has nvidia-smi) { nvidia-smi --query-gpu=name,memory.total --format=csv,noheader } else { $null }
  if ($gpu) { Write-Host "  graphics card: $gpu" } else { Write-Host "  NO NVIDIA graphics card found: films will render, but very slowly." -ForegroundColor Yellow }
  npx.cmd tsc --noEmit; if ($LASTEXITCODE) { $bad += "typecheck" } else { Write-Host "  code: ok" }
  node scripts/cine-check.mjs | Select-Object -Last 1; if ($LASTEXITCODE) { $bad += "film check" }
  & $py -c "import numpy, scipy, soundfile, cv2, parselmouth, pyworld, faster_whisper; print('  sound and voice tools: ok')"; if ($LASTEXITCODE) { $bad += "python packages" }
  if (Test-Path .ears\venv) { & $py scripts/ears.py doctor | Out-Null; if ($LASTEXITCODE) { $bad += "ears" } else { Write-Host "  ears: ok" } }
  $t = Get-Date; Remove-Item out\setup_f390.* -ErrorAction SilentlyContinue
  node scripts/cine-still.mjs src/sandboxes/cine_main/index.tsx CineShort out/setup_ '[{\"name\":\"f390\",\"frame\":390}]' 0.5
  if ($LASTEXITCODE -or -not (Test-Path out\setup_f390.*)) { $bad += "test picture" } else { Write-Host ("  test picture: out\setup_f390 in {0:n0} s" -f ((Get-Date) - $t).TotalSeconds) }
  if ($bad) { throw "these parts do not work yet: $($bad -join ', ')" }
  Write-Host "`nThe studio is ready. Open out\setup_f390 to see the test picture." -ForegroundColor Green
} catch { Write-Host "`nSTOPPED: $_" -ForegroundColor Red; exit 1 }
