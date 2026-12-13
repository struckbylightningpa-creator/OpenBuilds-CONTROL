# SBL CONTROL v3.2.2 deploy -- laptop twin. v3.2.1
# (startup jump to the wizard, draggable dialogs,
# capture diagram in the review window, the
# same-slab question, clear X/Y set labels) plus
# the Dec 13 2026 dimensioning rulings: the
# half-cutter compensation in the corner readings,
# dimension-to with the anchored fit and the
# counter-offer refusal, and the recalculated
# stored 0,0. Deploy ordered by Dennis Dec 13 2026
# (~14:04 EST: Wait for v3.2.2, deploy once), with
# the program closed by Dennis himself. Harness
# 994/994. The script verifies the app is NOT
# running itself, verifies the staged hashes and
# the live (v3.2.0) hashes, backs up the four
# replaced files as .pre-v322, installs all four,
# verifies landed hashes + package version, prints
# DEPLOY-V322-OK. The app is NOT relaunched --
# Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v322'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v38.js'; dst = "$app\app\js\main.js"; new = '99f113544738a4fcca7135652baceb550a9fd1b7204057c85bf30f0c5a524085'; old = 'e3c1e5427c24225fa9a11f979f6085173e7c7b02eaff81d3e6618e80bc92b4fa' },
  @{ src = 'app-index-v54.html'; dst = "$app\app\index.html"; new = '15b8b45c8be50671989aa42edbe2faa3de271623b8bda798b4cd3c90d19959b2'; old = '5bae2e4e9d5fb6b5bdc223c81ab49e869d813fbcc00d35444a2cb97c9ba3a44e' },
  @{ src = 'src\package-v3.2.2.json'; dst = "$app\package.json"; new = '153dfca367e975ebae073dbdb2f0af96523c282b3415073910099046b824b761'; old = '51c71f3c163432694156ade826e604fe3ca3cac919a9ff01f24548daf9cc3d78' },
  @{ src = 'src\surfacing-v34.js'; dst = "$app\app\wizards\surfacing\surfacing.js"; new = '70decbeb049cf0b930982e34a3c7355622858e1409b1ab3a30e4faf5908ac70e'; old = 'fbdbf6452fea950834d8e0ea1b2699322e64734a71a61982df9ca11d30b61075' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v322') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.2.2') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V322-OK'
