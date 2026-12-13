# SBL CONTROL v3.1.18 deploy -- laptop twin. ONE small
# fix, ordered by Dennis Dec 13 2026 (~12:42 EST: "Put
# it on the laptop" / "This should just be a really
# small quick fix"): at startup a little box pops up in
# the right-hand corner of the screen, headed
# "OpenBuilds CONTROL", and it goes away about when the
# splash goes away. Identified: the Windows tray balloon
# fired by the tray-creation code in index.js
# (displayBalloon, "SBL Control Started"). Windows
# renders it as its own small box in the bottom-right
# corner, headed with the app name registered for the
# "openbuilds.control" AppUserModelId -- the stock
# install's "OpenBuilds CONTROL". It fires once at
# startup (tray creation) and Windows dismisses it
# after a few seconds, splash-length. A toast header
# cannot be blanked from the app, so index-v31 removes
# the displayBalloon call and nothing else: tray icon,
# context menu and click handlers untouched. main-v35
# and app-index-v51 are version stamps only;
# surfacing.js is NOT touched, so flat / cup / slab
# G-code stays byte-identical to v3.1.17. Harness
# 817/817 (804 v3.1.17 checks retargeted + 13 new BF
# checks proving the balloon is gone and the rest of
# index.js is byte-identical outside the removed
# block). The script verifies the app is NOT running
# itself, verifies the staged hashes and the live
# (v3.1.17) hashes, backs up the four replaced files
# as .pre-v3118, installs, verifies landed hashes +
# package version, prints DEPLOY-V3118-OK. The app is
# NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3118'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\index-v31.js';         dst = "$app\index.js";        new = '224b0880ae615421fadeb0c471be85a05e6e9ca5bcc76e400e7edc05095cfbf7'; old = 'fdf87482844cb41672e93f31a49fe27968899fcb0361d2f3bce2608525f957d7' },
  @{ src = 'src\main-v35.js';          dst = "$app\app\js\main.js";  new = '628f15edc92c89d0d7adf71b466ae65f44a339a626f47dc3ff5ae183de7b7282'; old = '1141831ecfe74c02780e277cab47ca4e55da2ac97e8591858294c587a10276d6' },
  @{ src = 'app-index-v51.html';       dst = "$app\app\index.html";  new = '9ac349e4c76bc32b63b92b7a4742abe3bd580bc858f534e2fad5db1afe857796'; old = '9e09de37e97797c5f47d14471d7aeeba6f8a460e357792f48af66deeb733b790' },
  @{ src = 'src\package-v3.1.18.json'; dst = "$app\package.json";    new = '22c5c73eb04b6889cefff0f06494762a53c0cda2af2ffb8b3cdf75d6707eb389'; old = '9e30b49b42e2c281eed2cf251e3aa47fa81f0d9f4ce6027b8fb93c6b92021ef3' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3118') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.18') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3118-OK'
