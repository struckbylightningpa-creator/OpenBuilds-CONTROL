# SBL CONTROL v3.4.0 deploy -- laptop twin. THE
# TOOL SHEET (Dennis, Dec 13 2026 ~14:20-14:31
# EST; build ordered ~14:31 EST: "Make the plan
# of action and implement"): after a tool setup
# the program writes the plain-language document
# (wood + the user's machine + the stored bit ->
# dial setting or RPM, feed rate, depth per pass,
# stepover; the 3D roughing AND the 3D finishing
# entries) to view, print and save, and the DXF
# companion draws the dimensioned piece from the
# surfacing wizard -- true outline + dimensioned
# rectangle at real size, the drawing's origin on
# the stored 0,0 -- for Aspire / VCarve /
# Carveco. Hardness stays under the hood, never
# printed. Surfacing changes are additive only;
# the G-code generator is byte-identical.
# Harness 1096/1096 (re-based on v3.3.0's FINAL
# sources -- surfacing-v35 @ 594b58fe, with the
# OBS-video fixes: Z1-Z6 labels, 96px review
# inputs, 84px diagram set boxes). Deploy ordered by Dennis
# Dec 13 2026 (~14:32 EST: deploy as soon as the
# build finishes; Control not running); lands
# after v3.3.0 (the live-hash prechecks below
# are the v3.3.0 set -- if v3.3.0 has not landed
# this script refuses). The script verifies the
# app is NOT running itself, verifies the staged
# hashes and the live (v3.3.0) hashes, backs up
# the four replaced files as .pre-v340, installs
# all four, verifies landed hashes + package
# version, prints DEPLOY-V340-OK. The app is NOT
# relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v340'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v40.js'; dst = "$app\app\js\main.js"; new = '06aa5e1aebc9245c246cca4c498b93c01350c9bcf2ee8d17b730042f7d2f4c5e'; old = 'f54dd311d8c03277e1bd13ab6043e0f8d362051df6c28880948159a8e4af135c' },
  @{ src = 'app-index-v56.html'; dst = "$app\app\index.html"; new = '0502b42c423d1ba69d0be2e3ea2b5dfa4fbad9bea00c77c8e3fca99d03a1489d'; old = '2a1eba077018411afdd642b959c5b3104f8d27d3314487deaa0341ff54872608' },
  @{ src = 'src\package-v3.4.0.json'; dst = "$app\package.json"; new = '3583100a58b56fa0b2e28d0dd35fbf186d5e237e365f3966268b0d26bc8537ac'; old = 'f259db90c0460bd6370dc8ef8424c50437a7c594c772e217ccdb390658387d87' },
  @{ src = 'src\surfacing-v36.js'; dst = "$app\app\wizards\surfacing\surfacing.js"; new = 'fc261766fde7bf65e433ac7ae82b791868fb94e08f19b49299b241214b49a429'; old = '594b58fea667e2305d550894e5b7c1b006f2d201f3c3a4913c86267ddadb7270' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v340') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.4.0') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V340-OK'
