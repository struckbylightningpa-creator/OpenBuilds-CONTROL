# SBL CONTROL v3.1.4 laptop deploy - surface-aware slab passes.
# Run ON THE LAPTOP from C:\Users\denni\scanwork\deploy-v314\ AFTER
# staging: src\surfacing.js, src\main.js, index.html, package.json.
# Live layout (hash-verified Dec 12 2026): surfacing.js lives at
# app\wizards\surfacing\surfacing.js, main.js at app\js\main.js,
# index.html at app\index.html, package.json at the install root.
# Verifies the app is NOT running, verifies the outgoing files are
# the v3.1.3 set, backs them up (.pre-v314), swaps the four files,
# verifies the new SHA-256 hashes and the package version, prints
# DEPLOY-V314-OK. Never relaunches the app.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v314'
$root  = 'C:\Control-Test\OpenBuilds-CONTROL'

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { throw 'APP_RUNNING: Control-Test processes are up - aborting deploy' }
Write-Output 'APP_NOT_RUNNING'

$map = @(
  @{ staged = 'src\surfacing.js'; live = 'app\wizards\surfacing\surfacing.js';
     new = '039ffb25759a2900101d420b40e14f3c2452c8abaedccc04c3efc5eca115dab9';
     old = '1488ffc3ffc235ff4f1c5904732076b3aecfed5f46aa009e2102be1852e376cf' },
  @{ staged = 'src\main.js'; live = 'app\js\main.js';
     new = 'f477ba3d6ac946b4ece335f3f928d3934b3c3e4bcfd76b87e7706615171c24fc';
     old = 'fa1191df6a801902ff8c003417614cab879d1160c9fe2ea78fc5b1e6681c2963' },
  @{ staged = 'index.html'; live = 'app\index.html';
     new = '56c04b07a55eb1426e4517fd00f25241ac439b191feb249b2261a0b068fea5c5';
     old = 'a7a1d19d3a31b664451282a719fc8d21cb17ad72c16e98aff5a33fc87a8f5784' },
  @{ staged = 'package.json'; live = 'package.json';
     new = '8e1aadde581b149380ae41f19f50cd0bf12df1fad6f4c968639b3d841a37106a';
     old = '9d6058f3b5dc8dc1c72863c17de7eb2a2ef84c3846bcedc2e20f077b0b62a982' }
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
  if ($lh -ne $m.old) { throw "LIVE_HASH_MISMATCH: $($m.live) = $lh (expected the v3.1.3 file)" }
  Write-Output "LIVE_OK $($m.live) (v3.1.3 file confirmed)"
}

foreach ($m in $map) {
  $livePath = Join-Path $root $m.live
  Copy-Item -LiteralPath $livePath -Destination ($livePath + '.pre-v314') -Force
  Copy-Item -LiteralPath (Join-Path $stage $m.staged) -Destination $livePath -Force
  $nh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($nh -ne $m.new) { throw "POSTCOPY_HASH_MISMATCH: $($m.live) = $nh" }
  Write-Output "SWAPPED $($m.live)"
}

$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne '3.1.4') { throw "VERSION_MISMATCH: package.json reports $($pkg.version)" }
Write-Output 'VERSION_OK 3.1.4'
Write-Output 'DEPLOY-V314-OK'
