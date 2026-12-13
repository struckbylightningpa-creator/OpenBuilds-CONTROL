# SBL CONTROL v3.1.16 deploy -- laptop twin. THREE work
# items from Dennis (Dec 13 2026, "Update control"
# 10:18 EST): (1) THE SAVE BUG -- the three Cup Setup
# points he Set on v3.1.14 (Dec 12, 22:09 EST) were
# never written to storage (verified from the laptop's
# disk: no 'surfSlabPoints' key anywhere, cup heights
# all 0, while 'surfSlabZero' from the same session
# persisted). Every capture path now writes through a
# VERIFIED save (read-back byte-identical or it does
# not count) with a mirror copy in a second store, and
# a write that does not land raises a red NOT SAVED
# banner + message instead of staying silent.
# (2) The capture diagram prints the corner X/Y
# OUTSIDE the outline (X1/Y1, X2/Y2 right; X3/Y3, X4/Y4
# left) -- the slab's true dimensions; the plan already
# built from the locked quadrilateral, so no pass math
# changed. (3) Red -> green circle states verified and
# preserved. Harness 757/757 (728 retargeted + census
# update + 29 new section-BC checks); flat / cup /
# slab G-code byte-identical to v3.1.15.
# Per his Dec 12 21:34 EST deploy-gate rule the swap
# runs only when the app is closed -- Dennis closed it
# and said so (Dec 13 10:21 EST); the script verifies
# the app is NOT running itself, verifies the staged
# hashes and the live (v3.1.15) hashes, backs up the
# four replaced files as .pre-v3116, installs, verifies
# landed hashes + package version, prints
# DEPLOY-V3116-OK. index.js is NOT touched. The app is
# NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3116'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\surfacing-v31.js';    dst = "$app\app\wizards\surfacing\surfacing.js"; new = '122e13de3d5e918d5349be405311a039a2b3d52daa1eef30b0b29658649ab976'; old = '3e84108064b94bda4df5f76abd11d831f2db296c481cc49c37d9f5f31b719e9c' },
  @{ src = 'src\main-v33.js';         dst = "$app\app\js\main.js";                       new = '97ba36d0a4e432b8e913e285531c70a59c38dcb6ed831ecc8f15b31d5924169a'; old = '02e55f5f59c524e8ab09644eea000f57ad16b5617740a135f2ff4fa37114da79' },
  @{ src = 'app-index-v49.html';      dst = "$app\app\index.html";                       new = '33ec59900c6fa453aceb5ef16c0d036d714330a48a7b74dd6bd201ffede02b37'; old = '815b6e1d731fee1ac12986ddb5d12f19ed7e0d621e71b066a85430abd71467ca' },
  @{ src = 'src\package-v3.1.16.json'; dst = "$app\package.json";                        new = 'fb9982967226d2b30bc4e82eada2f6c55fc50c0d9140ba35451445f6ddb084b3'; old = 'dc8d72c4420874bc985d830c405c2f33fdc7e2c66e8d442852e328d901956169' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3116') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.16') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3116-OK'
