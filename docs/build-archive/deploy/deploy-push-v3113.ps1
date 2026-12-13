# SBL CONTROL v3.1.13 deploy -- laptop. Dennis ordered
# this build on the Dec 12 2026 voice call (21:19 EST:
# "Get it going. Get it deployed. Top priority.") while
# the program was open and flattening; the deploy runs
# only when the app is closed -- the script verifies the
# app is NOT running itself, verifies the staged file
# hashes and the live (v3.1.12) hashes, backs up the four
# replaced files as .pre-v3113, installs, verifies landed
# hashes + package version, prints DEPLOY-V3113-OK.
# index.js is NOT touched (index-v30 unchanged this
# build). The app is NOT relaunched -- Dennis relaunches
# himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3113\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v28.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = '31f146f0a1a7638d2f3324881a6a6e3810f3df38c578b240780d035d677ee139'; old = 'c1e2abbdd7f64d9b74db7ca8699f5e49db2bc9fc8dc5da152bf24863612dddd0' },
  @{ src = 'main-v30.js';         dst = "$app\app\js\main.js";                       new = 'f2596cb3012520f4f82b7c4f4a5dedbdf192f9d92fad0ba34c4bc8afe311478e'; old = 'db5ae4238a6eda179c4e21745cc7cec1a40f2d8d2ff3c395622e3e70256e0230' },
  @{ src = 'app-index-v46.html';  dst = "$app\app\index.html";                       new = 'd7c04a7147af433b9f3d1cb8f6901658dca16df2bf9ba0a468227e2b06f85eb6'; old = '6de7e0c92f7f873e06fbecda8054f1699bec620bc95b8ccc69988b1bb5761f9c' },
  @{ src = 'package-v3.1.13.json'; dst = "$app\package.json";                        new = '444f7aa9047a0700e28177ec200d56c0c5862089f193ace06fc0c7eb84c68b43'; old = '48f2668abe08769fe5597a8f5f6bf58b663b8b62327223a401af701a536e34e0' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3113') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.13') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3113-OK'
