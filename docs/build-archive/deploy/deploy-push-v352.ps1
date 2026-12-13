# SBL MISSION CONTROL v3.5.2 deploy -- laptop.
# HOTKEYS TO DENNIS'S STANDARD + THE DIMENSION
# WIZARD BUTTON (Dennis, Dec 13 2026 ~16:34 EST:
# "If those programs do something mine doesn't, we
# gotta fix that" -- first named item: hot keys;
# ~16:47 EST: "The Dimension Wizard deserves its
# own spot on the toolbar with its own button").
# keyboard.js joins the deploy train in this build:
# the Phase 1 audit (hotkeys-help-audit-v352.md)
# found the heritage rebindable shortcut system
# sound but unguarded. v3.5.2 adds (1) THE TYPING
# GUARD -- a capture-phase listener in front of
# every binding: a key typed into a text box, a
# dropdown, the console or the G-code editor is
# TEXT and can never jog the machine or fire an
# action (the shortcut editor's own key boxes are
# the one exception -- pressing a key there assigns
# it); (2) the OFFLINE GUARD -- machine actions do
# not fire while disconnected, the stop key never
# blocked; (3) new actions: Open the Dimension
# Wizard (F) and Set Zero X/Y/Z only (unassigned by
# default), each calling the exact handler/G-code
# its on-screen button uses; (4) completed defaults
# (feed override Q/A, spindle override W/S ship
# assigned); (5) the panel rebuilt in plain
# language with grouped rows, plain-word conflict
# refusals and "Put the keys back how they
# shipped". app-index-v60 adds the Dimension
# Wizard ribbon button (same populateSurfaceToolForm()
# as the Wizards & Tools menu item, which stays)
# and renames the shortcuts menu item to the
# panel's name. No cutting math: surfacing-v39 is
# verified untouched, with the other four carryovers.
# Harness 1206/1206 (1176 carried + 30 new in
# section BO, the guard driven with fake events).
# Deploy per Dennis Dec 13 ~16:34 EST (Mission
# Control closed). The script verifies the app is
# NOT running itself, verifies staged + live
# hashes, backs up replaced files as .pre-v352,
# installs, verifies landed hashes + the package
# version, prints DEPLOY-V352-OK. The app is NOT
# relaunched -- Dennis opens it.
$ErrorActionPreference = 'Stop'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v352'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\keyboard-v3.js'; dst = 'app\js\keyboard.js'; new = '3ad132b50b1c03ba8cf32e8b441dcba278c50a08340139792715b4250e97ac75'; old = '0ee6509571482f05564dd4b14d14dab504acd7954314009bb13956658c959ce3' },
  @{ src = 'src\main-v44.js'; dst = 'app\js\main.js'; new = '1eaa8556556a5b221c1646cbe6ffacc072d76e301a609b84844332df2255bbf9'; old = '33a4ca6e4eea4cb51b45c3432166903d4e2176a6199d5c14f07dd686ea9d4320' },
  @{ src = 'app-index-v60.html'; dst = 'app\index.html'; new = 'b83f2df7a7b7c4e6c7e3e66f77d35eb5c525e68edccf4784277687f827cfb4e5'; old = '1261de6d8792c3845b3fae023773889f5c2ffe9819707249624e9632276ff846' },
  @{ src = 'src\package-v3.5.2.json'; dst = 'package.json'; new = '207e04da36e93caeb7eb09ec2e53c6047e1726986d2b6ac4aa570ecf2672ffc7'; old = '5f3966bef182e11082b39f498bc775560a856364fa80644a59f5696329d38ea4' }
)

$untouched = @(
  @{ dst = 'app\wizards\surfacing\surfacing.js'; hash = 'e4d3b69f677d8d3f12b39677e3ae626f6cec773efc042c65fd0b45e35c5a2bbc' },
  @{ dst = 'index.js'; hash = '0671d1ad58b57f49a40daf36c938378bf959bf0be3d86ac3c571550119b007b4' },
  @{ dst = 'sbl-updater.js'; hash = 'e88467d9bce67d2b01b96d7e987195cc326f2dcfa61edc3464fbf9a5a71f2a9d' },
  @{ dst = 'app\update.html'; hash = '0582ccbb6939183a531400e5815b091ee29a30a87202e86c4f9126d20a412b96' },
  @{ dst = 'app\js\websocket.js'; hash = '45836be5f5d5dcc184618869f1258f7bb5fc895db7f9ec1e586397347f5b1388' }
)

if (-not (Test-Path -LiteralPath $app)) { Write-Output 'APP_TREE_MISSING'; exit 4 }

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 5 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  $live = Join-Path $app $f.dst
  if ((HashOf $live) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
foreach ($u in $untouched) {
  $live = Join-Path $app $u.dst
  if ((HashOf $live) -ne $u.hash) { Write-Output "UNTOUCHED_HASH_MISMATCH $($u.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  $dst = Join-Path $app $f.dst
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v352') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.2') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

Write-Output 'DEPLOY-V352-OK'
