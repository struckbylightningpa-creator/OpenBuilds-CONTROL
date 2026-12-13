# SBL CONTROL v3.4.1 deploy -- laptop twin. THE
# VIDEO FIXES (Dennis, Dec 13 2026, from his
# 14:54 EST video of the first v3.4.0 run; fixes
# ordered ~15:23 EST before any more video):
# (1) "This Is My Machine" Save now SPEAKS -- a
# verified save shows a green "Saved - your
# machine is on record." on the dialog and closes
# THAT dialog by its own element (the untargeted
# close is gone); a storage refusal keeps its red
# message and stays open. Empty travel fields are
# prefilled from the controller GRBL settings
# ($130/$131/$132, mm -> in) with a note saying
# where they came from; a saved profile always
# wins. (2) Every Metro dialog gets a minimize
# button on its title bar: the body hides and the
# title bar docks at the BOTTOM of the screen
# (Dennis's placement ruling), docked bars side
# by side; clicking the docked bar (or the button)
# restores place, size and contents; the v3.2.1
# drag refuses minimized dialogs and button
# presses. (3) Capture screen: the two caption
# lines ride under the picture as ordinary HTML
# (they were SVG text -- they scaled with the
# picture, ballooned over the set boxes and ran
# off the edge); the picture is capped at 680px
# so diagram + right rail fit 1920x1080 and
# 1366x768; corner set boxes (diagram AND review
# grid) are 104px so 7-character values render in
# full. (4) Edge walk: the circle-side Z entry
# stays closed while the walk runs, and every
# edge Set forces continuous jog OFF (mode flag,
# main toggle, stored mode; running travel
# stopped) -- he can re-arm it deliberately.
# NO cutting math: the G-code generators and all
# compensation / dimension / plan functions are
# byte-identical v36 -> v37, harness-proven.
# Harness 1136/1136. Deploy per Dennis's
# deploy-on-completion order for the video fixes
# (Control closed ~15:10 EST); lands after
# v3.4.0 (the live-hash prechecks below are the
# v3.4.0 set -- if v3.4.0 has not landed this
# script refuses). The script verifies the app
# is NOT running itself, verifies the staged
# hashes and the live (v3.4.0) hashes, backs up
# the four replaced files as .pre-v341, installs
# all four, verifies landed hashes + package
# version, prints DEPLOY-V341-OK. The app is NOT
# relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v341'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v41.js'; dst = "$app\app\js\main.js"; new = 'd38a09a2f3d77249fb02fe3e6cdb91258bc868c103f1b4d7d8c6140a341aa625'; old = '06aa5e1aebc9245c246cca4c498b93c01350c9bcf2ee8d17b730042f7d2f4c5e' },
  @{ src = 'app-index-v57.html'; dst = "$app\app\index.html"; new = '15462f4999d456aad9796dcb62deec50096eefba2de2bbce4d5ee0600ca0cbb0'; old = '0502b42c423d1ba69d0be2e3ea2b5dfa4fbad9bea00c77c8e3fca99d03a1489d' },
  @{ src = 'src\package-v3.4.1.json'; dst = "$app\package.json"; new = '3473f35ec480cebbfb8689e5b0321e769bb244f10e0b58a0c1530d3ce93f3cf4'; old = '3583100a58b56fa0b2e28d0dd35fbf186d5e237e365f3966268b0d26bc8537ac' },
  @{ src = 'src\surfacing-v37.js'; dst = "$app\app\wizards\surfacing\surfacing.js"; new = '4eaf2ce33f6fa08e117c37768414a4dae4a37297e8bf4e8a4d0f98b18bf86429'; old = 'fc261766fde7bf65e433ac7ae82b791868fb94e08f19b49299b241214b49a429' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v341') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.4.1') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V341-OK'
