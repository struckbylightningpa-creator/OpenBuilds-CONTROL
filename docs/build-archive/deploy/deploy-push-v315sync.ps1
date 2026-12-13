# SBL CONTROL v3.1.5 SYNC AMENDMENT laptop deploy - the
# lightning flash fires at the moment the thunder cracks.
# Run ON THE LAPTOP from C:\Users\denni\scanwork\deploy-v315sync\
# AFTER staging: src\main.js, index.html. Same version (3.1.5):
# only main.js and index.html change; package.json and
# app\img\sbl-thunder.wav are verified unchanged, not swapped.
# Verifies the app is NOT running, verifies the outgoing files
# are the first-cut v3.1.5 set, backs them up (.pre-v315sync),
# swaps the two files, verifies the new SHA-256 hashes, prints
# DEPLOY-V315SYNC-OK. Never relaunches the app.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v315sync'
$root  = 'C:\Control-Test\OpenBuilds-CONTROL'

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { throw 'APP_RUNNING: Control-Test processes are up - aborting deploy' }
Write-Output 'APP_NOT_RUNNING'

$map = @(
  @{ staged = 'src\main.js'; live = 'app\js\main.js';
     new = 'f696f4c6a67b3bd9c60efb591cae76c5a993a9571526819ae0e2a3eda01e3908';
     old = 'bc9490e3a2a129f5c16653c866b2d3d4d043b8b017aefa8dd4ad372fbaf20764' },
  @{ staged = 'index.html'; live = 'app\index.html';
     new = '951b342404a1e7fc74e74c0510f3dd7ce7664b140cc4f504f50b862bef9146ef';
     old = 'c27e5d3a7203d99a1ecc35d7ba00144e1e9f9c34cd1012b254124b4e1c0876e1' }
)

foreach ($m in $map) {
  $stagedPath = Join-Path $stage $m.staged
  $livePath   = Join-Path $root $m.live
  if (-not (Test-Path -LiteralPath $stagedPath)) { throw "STAGED_MISSING: $($m.staged)" }
  $sh = (Get-FileHash -LiteralPath $stagedPath -Algorithm SHA256).Hash.ToLower()
  if ($sh -ne $m.new) { throw "STAGED_HASH_MISMATCH: $($m.staged) = $sh" }
  Write-Output "STAGED_OK $($m.staged)"
  if (-not (Test-Path -LiteralPath $livePath)) { throw "LIVE_MISSING: $($m.live)" }
  $lh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($lh -ne $m.old) { throw "LIVE_HASH_MISMATCH: $($m.live) = $lh (expected the first-cut v3.1.5 file)" }
  Write-Output "LIVE_OK $($m.live) (first-cut v3.1.5 file confirmed)"
}

# Verify-only: the two files this amendment does not touch.
$pkgPath = Join-Path $root 'package.json'
$pkgHash = (Get-FileHash -LiteralPath $pkgPath -Algorithm SHA256).Hash.ToLower()
if ($pkgHash -ne '3a9fff4d956aa666befd662b78ae2008d76219f12b8d412ee844814bbc08fc31') { throw "PACKAGE_CHANGED: package.json = $pkgHash" }
$pkg = Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne '3.1.5') { throw "VERSION_MISMATCH: package.json reports $($pkg.version)" }
Write-Output 'PACKAGE_OK 3.1.5 (unchanged)'
$wavPath = Join-Path $root 'app\img\sbl-thunder.wav'
$wavHash = (Get-FileHash -LiteralPath $wavPath -Algorithm SHA256).Hash.ToLower()
if ($wavHash -ne 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf') { throw "THUNDER_CHANGED: sbl-thunder.wav = $wavHash" }
Write-Output 'THUNDER_OK (unchanged)'

foreach ($m in $map) {
  $livePath = Join-Path $root $m.live
  Copy-Item -LiteralPath $livePath -Destination ($livePath + '.pre-v315sync') -Force
  Copy-Item -LiteralPath (Join-Path $stage $m.staged) -Destination $livePath -Force
  $nh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($nh -ne $m.new) { throw "POSTCOPY_HASH_MISMATCH: $($m.live) = $nh" }
  Write-Output "SWAPPED $($m.live)"
}

Write-Output 'DEPLOY-V315SYNC-OK'
