# SBL CONTROL v3.1.5 laptop deploy - real thunder recording +
# splash lasts as long as the thunder.
# Run ON THE LAPTOP from C:\Users\denni\scanwork\deploy-v315\
# AFTER staging: src\main.js, src\sbl-thunder.wav, index.html,
# package.json. Live layout (hash-verified Dec 12 2026):
# main.js at app\js\main.js, the thunder asset at
# app\img\sbl-thunder.wav, index.html at app\index.html,
# package.json at the install root. Verifies the app is NOT
# running, verifies the outgoing files are the v3.1.4 set,
# backs them up (.pre-v315), swaps the four files, verifies
# the new SHA-256 hashes and the package version, prints
# DEPLOY-V315-OK. Never relaunches the app.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v315'
$root  = 'C:\Control-Test\OpenBuilds-CONTROL'

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { throw 'APP_RUNNING: Control-Test processes are up - aborting deploy' }
Write-Output 'APP_NOT_RUNNING'

$map = @(
  @{ staged = 'src\main.js'; live = 'app\js\main.js';
     new = 'bc9490e3a2a129f5c16653c866b2d3d4d043b8b017aefa8dd4ad372fbaf20764';
     old = 'f477ba3d6ac946b4ece335f3f928d3934b3c3e4bcfd76b87e7706615171c24fc' },
  @{ staged = 'index.html'; live = 'app\index.html';
     new = 'c27e5d3a7203d99a1ecc35d7ba00144e1e9f9c34cd1012b254124b4e1c0876e1';
     old = '56c04b07a55eb1426e4517fd00f25241ac439b191feb249b2261a0b068fea5c5' },
  @{ staged = 'package.json'; live = 'package.json';
     new = '3a9fff4d956aa666befd662b78ae2008d76219f12b8d412ee844814bbc08fc31';
     old = '8e1aadde581b149380ae41f19f50cd0bf12df1fad6f4c968639b3d841a37106a' },
  @{ staged = 'src\sbl-thunder.wav'; live = 'app\img\sbl-thunder.wav';
     new = 'e8dbd75964854a80646b38d845ea460b825da70f7d1a55cdc1a19024a3b61fcf';
     old = '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d' }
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
  if ($lh -ne $m.old) { throw "LIVE_HASH_MISMATCH: $($m.live) = $lh (expected the v3.1.4 file)" }
  Write-Output "LIVE_OK $($m.live) (v3.1.4 file confirmed)"
}

foreach ($m in $map) {
  $livePath = Join-Path $root $m.live
  Copy-Item -LiteralPath $livePath -Destination ($livePath + '.pre-v315') -Force
  Copy-Item -LiteralPath (Join-Path $stage $m.staged) -Destination $livePath -Force
  $nh = (Get-FileHash -LiteralPath $livePath -Algorithm SHA256).Hash.ToLower()
  if ($nh -ne $m.new) { throw "POSTCOPY_HASH_MISMATCH: $($m.live) = $nh" }
  Write-Output "SWAPPED $($m.live)"
}

$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.version -ne '3.1.5') { throw "VERSION_MISMATCH: package.json reports $($pkg.version)" }
Write-Output 'VERSION_OK 3.1.5'
Write-Output 'DEPLOY-V315-OK'
