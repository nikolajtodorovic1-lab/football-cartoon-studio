# Football Cartoon Studio - one-time Windows setup (native Windows, no WSL needed).
#   powershell -ExecutionPolicy Bypass -File setup.ps1            # everything
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -NoModels  # skip the ~1 GB voice/word-timing models (use --engine sapi)
# Safe to run again: every step checks first.
param([switch]$NoModels, [switch]$InstallMissing, [switch]$NoSkillLink)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
# The Python env + models live in a SHORT path on purpose: onnxruntime's DLLs fail to load from deep folders
# ("The filename or extension is too long", Windows MAX_PATH). Override with $env:FCS_HOME if you like.
$Home2 = if ($env:FCS_HOME) { $env:FCS_HOME } else { Join-Path $env:USERPROFILE '.football-studio' }
function Say($m) { Write-Host "== $m" -ForegroundColor Cyan }
function Need($cmd, $winget) {
  if (Get-Command $cmd -ErrorAction SilentlyContinue) { return $true }
  if ($InstallMissing) { Say "installing $winget"; winget install --silent --accept-package-agreements --accept-source-agreements $winget; return $true }
  Write-Host "missing: $cmd   install it with:  winget install $winget   (then open a new terminal and run setup.ps1 again)" -ForegroundColor Yellow
  return $false
}
$ok = (Need 'ffmpeg' 'Gyan.FFmpeg') -and (Need 'node' 'OpenJS.NodeJS.LTS') -and (Need 'python' 'Python.Python.3.12')
if (-not $ok) { exit 1 }

Say 'Node packages (Playwright + three.js) into kit\node_modules'
Push-Location (Join-Path $Root 'kit'); npm install --no-audit --no-fund; npx --yes playwright install chromium; Pop-Location

Say "Python environment in $Home2\venv"
New-Item -ItemType Directory -Force -Path (Join-Path $Home2 'models') | Out-Null
$Py = Join-Path $Home2 'venv\Scripts\python.exe'
if (-not (Test-Path $Py)) { python -m venv (Join-Path $Home2 'venv') }
& $Py -m pip install -q --upgrade pip
& $Py -m pip install -q numpy scipy soundfile kokoro-onnx sherpa-onnx

if (-not $NoModels) {
  Say 'voice + word-timing models (about 1 GB, downloaded once)'
  $M = Join-Path $Home2 'models'
  $files = @{ 'kokoro-v1.0.onnx' = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx';
              'voices-v1.0.bin'  = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin' }
  foreach ($f in $files.Keys) { $p = Join-Path $M $f; if (-not (Test-Path $p)) { Write-Host "  $f"; curl.exe -fL -o $p $files[$f] } }
  if (-not (Get-ChildItem $M -Directory -Filter 'sherpa-onnx-nemo-parakeet*' -ErrorAction SilentlyContinue)) {
    Write-Host '  parakeet (word timings)'
    $tar = Join-Path $M 'p.tar.bz2'
    curl.exe -fL -o $tar 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2'
    tar -xjf $tar -C $M; Remove-Item $tar
  }
}
if (-not $NoSkillLink) {
  # like install.sh: make /football-story available in Claude Code (a directory junction, no admin rights needed)
  $Skills = Join-Path $env:USERPROFILE '.claude\skills'; New-Item -ItemType Directory -Force -Path $Skills | Out-Null
  foreach ($Name in @('football-story')) {   # /football-shorts has its own repo: github.com/nikolajtodorovic1-lab/football-shorts
    $Dst = Join-Path $Skills $Name; $Src = Join-Path $Root "skills\$Name"
    if (Test-Path $Dst) { $item = Get-Item $Dst -Force; if ($item.LinkType) { [System.IO.Directory]::Delete($Dst, $false) } else { Write-Host "skip skill link: $Dst exists and is not a link" } }
    if (-not (Test-Path $Dst)) { New-Item -ItemType Junction -Path $Dst -Target $Src | Out-Null; Say "linked /$Name -> $Src" }
  }
}
Say 'checking'
& (Join-Path $Root 'fcs.cmd') doctor
Write-Host "`nReady. Try:  .\fcs.cmd build pilot_rico" -ForegroundColor Green
