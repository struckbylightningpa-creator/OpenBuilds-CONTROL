# SBL MISSION CONTROL v3.5.4 deploy -- laptop.
# THE INTRO DIAGRAM FIX (Dennis, Dec 13 2026
# ~17:17 EST, from a photo of his screen): on the
# Surfacing / Flattening Wizard's intro screen, the
# explainer diagram's 0,0,0 leader pointed at the
# slab's front edge run, not at a corner. His final
# ruling for THIS drawing: the left side was too
# busy -- the 0,0,0 label and its leader move to
# the drawn slab's BOTTOM RIGHT corner, the vertex
# where the front edge (the one the Width label
# measures) meets the right edge (the one the
# Length label measures). The shipped picture was
# the stock wizard1.png (a raster image has no
# leader endpoint to move), so surfacing-v40
# redraws it as an inline SVG in the wizard's own
# schematic style: same slab, same raster passes,
# same bit, all six labels -- with the 0,0,0 at the
# lower right, its leader terminating EXACTLY on
# the bottom-right vertex (370,210 in the drawing),
# and a red origin dot on the same point. Every
# other label and leader is pinned to its drawn
# coordinate, and surfacing-v40 is byte-identical
# to v39 outside that one block: NO cutting math,
# NO wizard behavior change, the operator-view
# capture diagram and the locked corner-1 spec are
# untouched. Harness 1240/1240 (1226 carried + 14
# new in section BQ, asserted by the numbers).
# Deploy per Dennis Dec 13 ~17:18 EST ("Okay I
# just closed Mission Control -- deploy it"). The
# script verifies the app is NOT running itself,
# verifies staged + live hashes, backs up replaced
# files as .pre-v354, installs, verifies landed
# hashes + the package version, prints
# DEPLOY-V354-OK. The app is NOT relaunched --
# Dennis opens it.
$ErrorActionPreference = 'Stop'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v354'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\surfacing-v40.js'; dst = 'app\wizards\surfacing\surfacing.js'; new = '25d2b4e20474ac1b05102fe695c4086056dff45ca8111ec9dccea4bb44f236f6'; old = 'e4d3b69f677d8d3f12b39677e3ae626f6cec773efc042c65fd0b45e35c5a2bbc' },
  @{ src = 'src\main-v46.js'; dst = 'app\js\main.js'; new = '2e87df7b42a172dce14ac9e518b4b9d65a08c29ce6b9b69cbdb47c377c7836a6'; old = '09c3582bbc279585ea6911fd1a859e275f1d70b7afed62a4b9086d4adef381f8' },
  @{ src = 'app-index-v62.html'; dst = 'app\index.html'; new = '056ce67d5428b22a2851454ffab92831ba6da7897a83945cb367b3cbac8e29d9'; old = 'd9785c4d05476377d3cadbb1bf8f8a65289185e85e709b3b0b3d42f5925f4028' },
  @{ src = 'src\package-v3.5.4.json'; dst = 'package.json'; new = '78c4a3fc609d3199d8f93b6f51dc35832d1aff2554a10a3a2238981c221294c9'; old = '41f017ef1cf07c5c40d95b566f04a28a93dc83a8fe1744daa722e741597efe5c' }
)

$untouched = @(
  @{ dst = 'app\js\keyboard.js'; hash = '3ad132b50b1c03ba8cf32e8b441dcba278c50a08340139792715b4250e97ac75' },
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
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v354') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.4') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

Write-Output 'DEPLOY-V354-OK'
