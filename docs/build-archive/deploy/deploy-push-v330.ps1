# SBL CONTROL v3.3.0 deploy -- laptop twin. The
# Dec 13 2026 design, implemented: guided
# edge-measuring in the slab wizard (the wizard
# walks Dennis's four flank touches and lands on
# the same corner state typed entry produces),
# the "This Is My Machine" profile in Tools
# (X/Y max travel, max Z height, router-or-
# spindle pick-list, drive type), and the Tool
# Setup (bit & wood data under it; the feed is
# DERIVED -- actual RPM x chip load x flutes,
# hardness under the hood, per-drive caps; the
# sheet carries the 3D roughing + finishing
# numbers for the user's CAM program). Deploy
# ordered by Dennis Dec 13 2026 (~14:32 EST:
# deploy as soon as the build finishes; Control
# not running). Harness 1058/1058. The script
# verifies the app is NOT running itself,
# verifies the staged hashes and the live
# (v3.2.2) hashes, backs up the four replaced
# files as .pre-v330, installs all four, verifies
# landed hashes + package version, prints
# DEPLOY-V330-OK. The app is NOT relaunched --
# Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v330'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v39.js'; dst = "$app\app\js\main.js"; new = 'f54dd311d8c03277e1bd13ab6043e0f8d362051df6c28880948159a8e4af135c'; old = '99f113544738a4fcca7135652baceb550a9fd1b7204057c85bf30f0c5a524085' },
  @{ src = 'app-index-v55.html'; dst = "$app\app\index.html"; new = '2a1eba077018411afdd642b959c5b3104f8d27d3314487deaa0341ff54872608'; old = '15b8b45c8be50671989aa42edbe2faa3de271623b8bda798b4cd3c90d19959b2' },
  @{ src = 'src\package-v3.3.0.json'; dst = "$app\package.json"; new = 'f259db90c0460bd6370dc8ef8424c50437a7c594c772e217ccdb390658387d87'; old = '153dfca367e975ebae073dbdb2f0af96523c282b3415073910099046b824b761' },
  @{ src = 'src\surfacing-v35.js'; dst = "$app\app\wizards\surfacing\surfacing.js"; new = '594b58fea667e2305d550894e5b7c1b006f2d201f3c3a4913c86267ddadb7270'; old = '70decbeb049cf0b930982e34a3c7355622858e1409b1ab3a30e4faf5908ac70e' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v330') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.3.0') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V330-OK'
