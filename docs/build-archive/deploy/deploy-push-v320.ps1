# SBL CONTROL v3.2.0 deploy -- laptop twin. The
# in-program updater, ordered by Dennis Dec 13 2026
# (~12:57 EST: "you can build that while I am testing
# the flattening wizard"); deploy ordered the same
# day (~13:07 EST: "Well, you can deploy it now"),
# and Dennis closed the program himself (~13:08 EST:
# "It is closed"). On startup (12 s after launch,
# once per run) and on a manual Check for Updates
# ribbon button, the program queries the latest
# GitHub release on the fork
# struckbylightningpa-creator/OpenBuilds-CONTROL and
# compares its vX.Y.Z tag against the running
# version. A newer release downloads through a
# dedicated updater window modeled on OBS Studio
# (title "SBL Control Update", status line, progress
# bar, Hide Log / Show Log and Cancel buttons, a
# scrolling log pane listing each file URL); the
# same window shows the release notes and carries
# the install phase (backup, install, SHA-256
# verification log lines), ending with a Restart Now
# offer. Install is on Dennis tap only and locked
# out while a job is playing or paused; outgoing
# files are backed up as .pre-vXYZ and every
# installed file is SHA-256 verified, with rollback
# on any failure. NEW engine sbl-updater.js
# (context-injected from index.js) and NEW page
# app/update.html. index.js changes are three pure
# insertions over v3.1.18; main.js is the build
# label plus the Update Ready badge wiring; the
# app index html adds the Check for Updates button
# and the hidden badge; package.json is the version
# only. surfacing.js is NOT touched, so flat / cup /
# slab G-code stays byte-identical to v3.1.18.
# Harness 886/886 (817 v3.1.18 checks retargeted +
# 69 new BG checks incl. a full simulated-GitHub
# suite). The script verifies the app is NOT
# running itself, verifies the staged hashes and
# the live (v3.1.18) hashes, backs up the four
# replaced files as .pre-v320, installs all six
# files (the two NEW files have no outgoing file --
# nothing to back up), verifies landed hashes +
# package version, prints DEPLOY-V320-OK. The app
# is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v320'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\index-v32.js';         dst = "$app\index.js";        new = 'f6f6db495bcb16627481492465a07fea4accb3795440874aaf08b9302b2ba1d3'; old = '224b0880ae615421fadeb0c471be85a05e6e9ca5bcc76e400e7edc05095cfbf7' },
  @{ src = 'src\sbl-updater-v1.js';    dst = "$app\sbl-updater.js";  new = '969550834e926c802f467dd6c33b9a43a82de145708728c7186a3f454c64cab5'; old = '' },
  @{ src = 'src\update-v1.html';       dst = "$app\app\update.html"; new = '6a4d6b4b902c51fcd1f58d8092b6fd085cc575d30a3452030fd8c60064b093d4'; old = '' },
  @{ src = 'src\main-v36.js';          dst = "$app\app\js\main.js";  new = 'e3c1e5427c24225fa9a11f979f6085173e7c7b02eaff81d3e6618e80bc92b4fa'; old = '628f15edc92c89d0d7adf71b466ae65f44a339a626f47dc3ff5ae183de7b7282' },
  @{ src = 'app-index-v52.html';       dst = "$app\app\index.html";  new = '5bae2e4e9d5fb6b5bdc223c81ab49e869d813fbcc00d35444a2cb97c9ba3a44e'; old = '9ac349e4c76bc32b63b92b7a4742abe3bd580bc858f534e2fad5db1afe857796' },
  @{ src = 'src\package-v3.2.0.json';  dst = "$app\package.json";    new = '51c71f3c163432694156ade826e604fe3ca3cac919a9ff01f24548daf9cc3d78'; old = '22c5c73eb04b6889cefff0f06494762a53c0cda2af2ffb8b3cdf75d6707eb389' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ($f.old -eq '') {
    if (Test-Path -LiteralPath $f.dst) { Write-Output "NEW_DST_ALREADY_EXISTS $($f.dst)"; exit 9 }
  } else {
    if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
  }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  if ($f.old -ne '') {
    Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v320') -Force
  }
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.2.0') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V320-OK'
