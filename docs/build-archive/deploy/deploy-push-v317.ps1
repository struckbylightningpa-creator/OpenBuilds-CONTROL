# SBL CONTROL v3.1.7 laptop deploy - ONE change on v3.1.6:
# CONTINUOUS (hold-to-jog) travel on the surfacing wizard's
# jog pads, mirroring the main window (jog.js): the same
# allowContinuousJog mode toggle (shared setting, synced with
# the main window checkbox), the same $J 1000 mm continuous
# start (soft-limit clamped, per-axis jog feeds), the same
# cancelJog() stop on release. Step jogging unchanged.
# Run ON THE LAPTOP from C:\Users\denni\scanwork\deploy-v317\
# AFTER staging: src\surfacing.js, src\main.js, index.html,
# package.json. (The thunder asset is unchanged in v3.1.7
# and is not part of this deploy.)
# Verifies the app is NOT running, verifies the outgoing
# files are the live v3.1.6 set, backs them up (.pre-v317),
# swaps all four files, verifies the new SHA-256 hashes and
# the package version, prints DEPLOY-V317-OK. Never
# relaunches the app.
# DO NOT RUN while Dennis has CONTROL open - it aborts by design.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v317'
$root  = 'C:\Control-Test\OpenBuilds-CONTROL'

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { throw 'APP_RUNNING: Control-Test processes are up - aborting deploy' }
Write-Output 'APP_NOT_RUNNING'

$map = @(
  @{ staged = 'src\surfacing.js'; live = 'app\wizards\surfacing\surfacing.js';
     new = 'c4a6ceff0bfeace4e01577e050afe188f8b9e0e1a4ed5077f732818d07290195';
     old = 'c35a66e03599fe5aa7a06a2f60187d534dfdf951bbb25dd7374cc6045ceccbcd' },
  @{ staged = 'src\main.js'; live = 'app\js\main.js';
     new = '94cb5abb7ee30a0e3e0903290bd6c4fc8ec2c5b41fca9eafdaf30089a82c8356';
     old = '9fa1ce19fd4a090dde2f2de6bd0a2782319b1665f0343e3a891805e06808790c' },
  @{ staged = 'index.html'; live = 'app\index.html';
     new = '51be6c40b2037cd3a5ff7da882abfa4f497f2083bed93a648121d464d916c2d7';
     old = '790c46d63b97b16e2a18d4708c7dd8dbbcd8e52b456f80e78ad220a6f9f86bed' },
  @{ staged = 'package.json'; live = 'package.json';
     new = '99d3767b76fe7ab7e91a5335578437d9d34af4a8a0a7dc6d6b545b5a25b713fb';
     old = 'df3f93e098de36fa5329ce5b18ce26ee1d83b16ceddadcc28f9eb95bd7fc3832' }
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
  if ($lh -ne $m.old) { throw "LIVE_HASH_MISMATCH: $($m.live) = $lh (expected the live v3.1.6 file)" }
  Write-Output "LIVE_OK $($m.live) (v3.1.6 file confirmed)"
}

foreach ($m in $map) {
  $livePath = Join-Path $root $m.live
  Copy-Item -LiteralPath $livePath -Destination ($livePath + '.pre-v317') -Force
  Copy-Item -LiteralPath (Join-Path $stage $m.staged) -Destination $livePath -Force
  $nh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($nh -ne $m.new) { throw "POSTCOPY_HASH_MISMATCH: $($m.live) = $nh" }
  Write-Output "SWAPPED $($m.live)"
}

$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne '3.1.7') { throw "VERSION_MISMATCH: package.json reports $($pkg.version)" }
Write-Output 'PACKAGE_VERSION=3.1.7'

Write-Output 'DEPLOY-V317-OK'
