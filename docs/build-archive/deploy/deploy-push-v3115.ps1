# SBL CONTROL v3.1.15 deploy -- laptop twin. ONE fix from
# Dennis at the machine on the live v3.1.14 (Dec 12 2026,
# 22:09 EST, screenshot): Cup Setup opened correctly at
# Point 1 of 6 (the v3.1.14 dead-n fix verified live),
# but its six points were a read-only list whose heights
# could ONLY be set by jogging to a touch and pressing
# Set. His order, verbatim: "need an input field in case
# of crash for each of the 6 points." Every measure row
# now carries an editable height box, pre-filled with the
# recorded height; typing records through the same form
# field, format and surfCupSaveHeights write Set uses
# (harness 728/728; section BB proves typed == Set
# byte-for-byte in fields, saved state and G-code).
# Per his Dec 12 21:34 EST deploy-gate rule the swap runs
# only when the app is closed -- Dennis closed it and
# ordered the deploy (22:10 EST); the script verifies
# the app is NOT running itself, verifies the staged
# hashes and the live (v3.1.14) hashes, backs up the
# four replaced files as .pre-v3115, installs, verifies
# landed hashes + package version, prints
# DEPLOY-V3115-OK. index.js is NOT touched. The app is
# NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3115'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\surfacing-v30.js';    dst = "$app\app\wizards\surfacing\surfacing.js"; new = '3e84108064b94bda4df5f76abd11d831f2db296c481cc49c37d9f5f31b719e9c'; old = '49ae454114ec9c6901c19c38b634b12e231a9b3156bc30b689c7ed95ffd575e0' },
  @{ src = 'src\main-v32.js';         dst = "$app\app\js\main.js";                       new = '02e55f5f59c524e8ab09644eea000f57ad16b5617740a135f2ff4fa37114da79'; old = '937fe3cc99d4503c17bd2a8a89b1d66f27fb080e335cea3a7366091fb0bc8f0f' },
  @{ src = 'app-index-v48.html';      dst = "$app\app\index.html";                       new = '815b6e1d731fee1ac12986ddb5d12f19ed7e0d621e71b066a85430abd71467ca'; old = 'c7403b3f948f969f0767424fe5dfcd77a11fb4f61547f2ce612de156afa92b46' },
  @{ src = 'src\package-v3.1.15.json'; dst = "$app\package.json";                        new = 'dc8d72c4420874bc985d830c405c2f33fdc7e2c66e8d442852e328d901956169'; old = '8b3d130bd8c601dc8d44600cd7bd79641f0d5c1be0155ac969bd3043cc02916e' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3115') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.15') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3115-OK'
