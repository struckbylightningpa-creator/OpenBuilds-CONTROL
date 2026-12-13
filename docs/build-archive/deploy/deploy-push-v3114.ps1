# SBL CONTROL v3.1.14 deploy -- laptop. Five fixes from
# Dennis at the machine on the live v3.1.13 (Dec 12 2026,
# 21:45-21:53 EST): the dead-n bug (Stage 1 stays open
# under Stage 2), width-expands (no bottom scrollbar),
# kind order Cupped / Slab / Flat, capture-dialogue fit
# + circle-side Z entry, and the corners confirm step.
# Per his Dec 12 21:34 EST deploy-gate rule the swap runs
# only when the app is closed -- the script verifies the
# app is NOT running itself, verifies the staged file
# hashes and the live (v3.1.13) hashes, backs up the four
# replaced files as .pre-v3114, installs, verifies landed
# hashes + package version, prints DEPLOY-V3114-OK.
# index.js is NOT touched (index-v30 unchanged this
# build). The app is NOT relaunched -- Dennis relaunches
# himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3114\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v29.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = '49ae454114ec9c6901c19c38b634b12e231a9b3156bc30b689c7ed95ffd575e0'; old = '31f146f0a1a7638d2f3324881a6a6e3810f3df38c578b240780d035d677ee139' },
  @{ src = 'main-v31.js';         dst = "$app\app\js\main.js";                       new = '937fe3cc99d4503c17bd2a8a89b1d66f27fb080e335cea3a7366091fb0bc8f0f'; old = 'f2596cb3012520f4f82b7c4f4a5dedbdf192f9d92fad0ba34c4bc8afe311478e' },
  @{ src = 'app-index-v47.html';  dst = "$app\app\index.html";                       new = 'c7403b3f948f969f0767424fe5dfcd77a11fb4f61547f2ce612de156afa92b46'; old = 'd7c04a7147af433b9f3d1cb8f6901658dca16df2bf9ba0a468227e2b06f85eb6' },
  @{ src = 'package-v3.1.14.json'; dst = "$app\package.json";                        new = '8b3d130bd8c601dc8d44600cd7bd79641f0d5c1be0155ac969bd3043cc02916e'; old = '444f7aa9047a0700e28177ec200d56c0c5862089f193ace06fc0c7eb84c68b43' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3114') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.14') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3114-OK'
