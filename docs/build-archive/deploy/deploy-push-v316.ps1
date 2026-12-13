# SBL CONTROL v3.1.6 laptop deploy - TWO changes, one relaunch:
# (1) the Slab Flattening wizard connection fix (the wizard jog /
# zero / capture demanded connectionStatus == 3 = PLAYING and so
# cried "not connected" at a connected, idle machine; now the
# main window's own rule: connected = connectionStatus > 0),
# (2) Dennis's picked thunder (craigsmith classic clap, CC0;
# splash 6000 ms, flash at the 270 ms crack).
# Run ON THE LAPTOP from C:\Users\denni\scanwork\deploy-v316\
# AFTER staging: src\surfacing.js, src\main.js, src\sbl-thunder.wav,
# index.html, package.json.
# Verifies the app is NOT running, verifies the outgoing files
# are the live v3.1.5 set, backs them up (.pre-v316), swaps all
# five files, verifies the new SHA-256 hashes and the package
# version, prints DEPLOY-V316-OK. Never relaunches the app.
# DO NOT RUN while Dennis has CONTROL open - it aborts by design.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v316'
$root  = 'C:\Control-Test\OpenBuilds-CONTROL'

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { throw 'APP_RUNNING: Control-Test processes are up - aborting deploy' }
Write-Output 'APP_NOT_RUNNING'

$map = @(
  @{ staged = 'src\surfacing.js'; live = 'app\wizards\surfacing\surfacing.js';
     new = 'c35a66e03599fe5aa7a06a2f60187d534dfdf951bbb25dd7374cc6045ceccbcd';
     old = '039ffb25759a2900101d420b40e14f3c2452c8abaedccc04c3efc5eca115dab9' },
  @{ staged = 'src\main.js'; live = 'app\js\main.js';
     new = '9fa1ce19fd4a090dde2f2de6bd0a2782319b1665f0343e3a891805e06808790c';
     old = 'f696f4c6a67b3bd9c60efb591cae76c5a993a9571526819ae0e2a3eda01e3908' },
  @{ staged = 'index.html'; live = 'app\index.html';
     new = '790c46d63b97b16e2a18d4708c7dd8dbbcd8e52b456f80e78ad220a6f9f86bed';
     old = '951b342404a1e7fc74e74c0510f3dd7ce7664b140cc4f504f50b862bef9146ef' },
  @{ staged = 'package.json'; live = 'package.json';
     new = 'df3f93e098de36fa5329ce5b18ce26ee1d83b16ceddadcc28f9eb95bd7fc3832';
     old = '3a9fff4d956aa666befd662b78ae2008d76219f12b8d412ee844814bbc08fc31' },
  @{ staged = 'src\sbl-thunder.wav'; live = 'app\img\sbl-thunder.wav';
     new = '03ea5ea76a9dc09fe32f76a907536a03dc05802c1f0690b29b861318974ff19c';
     old = 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf' }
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
  if ($lh -ne $m.old) { throw "LIVE_HASH_MISMATCH: $($m.live) = $lh (expected the live v3.1.5 file)" }
  Write-Output "LIVE_OK $($m.live) (v3.1.5 file confirmed)"
}

foreach ($m in $map) {
  $livePath = Join-Path $root $m.live
  Copy-Item -LiteralPath $livePath -Destination ($livePath + '.pre-v316') -Force
  Copy-Item -LiteralPath (Join-Path $stage $m.staged) -Destination $livePath -Force
  $nh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($nh -ne $m.new) { throw "POSTCOPY_HASH_MISMATCH: $($m.live) = $nh" }
  Write-Output "SWAPPED $($m.live)"
}

$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne '3.1.6') { throw "VERSION_MISMATCH: package.json reports $($pkg.version)" }
Write-Output 'PACKAGE_VERSION=3.1.6'

Write-Output 'DEPLOY-V316-OK'
