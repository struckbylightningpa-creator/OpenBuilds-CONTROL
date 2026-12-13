# SBL MISSION CONTROL v3.5.1 deploy -- laptop.
# ITEM D AS RULED (Dennis, Dec 13 2026 ~16:31 EST:
# "Anchor 0,0 at corner 1 -- X1, Y1 becomes X0, Y0
# as I designed it."). One change only: the
# dimension-to derivation in surfSlabTargetRect now
# re-anchors the frame at corner 1 (the compensated
# X1/Y1 position) instead of the datum corner, so
# the stored dimensioned 0,0 is corner 1. Measured
# on the harness fixtures (1176/1176): the taper
# 508 x 304.8 job is 8,739 chars headed from true
# 0,0 at X 0.00, Y 0.00 (was 8,742 / X 508.00); the
# 508 x 381 job is 10,797 (was 10,800); the
# 508 x 355.6 refusal counter-offer is best-make
# 508 x 330.20 keeping the WIDTH (was 254.03 x
# 355.6 keeping the length); the stored origin on
# the taper is (0, 0). Jobs with no dimension-to
# are byte-identical to v3.5.0 (10,846 chars on the
# reference case); walked == typed still holds.
# Four files change (main label, index stamps,
# package version, surfacing); the other four are
# verified untouched at their v3.5.0 hashes.
# Deploy per Dennis Dec 13 ~16:32 EST: "Mission
# control is closed." The script verifies the app
# is NOT running itself, verifies staged + live
# hashes, backs up replaced files as .pre-v351,
# installs, verifies landed hashes + the package
# version, prints DEPLOY-V351-OK. The app is NOT
# relaunched -- Dennis opens it.
$ErrorActionPreference = 'Stop'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v351'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v43.js'; dst = 'app\js\main.js'; new = '33a4ca6e4eea4cb51b45c3432166903d4e2176a6199d5c14f07dd686ea9d4320'; old = '901ce2bd8f90f2748047e0d02f980271720ce03f54033f54830ad95645545dfb' },
  @{ src = 'app-index-v59.html'; dst = 'app\index.html'; new = '1261de6d8792c3845b3fae023773889f5c2ffe9819707249624e9632276ff846'; old = 'c32808bdecc57fd58a8619cb66824defdb39d80cf6c7e8750ac0ec56c24fe929' },
  @{ src = 'src\package-v3.5.1.json'; dst = 'package.json'; new = '5f3966bef182e11082b39f498bc775560a856364fa80644a59f5696329d38ea4'; old = '278d894675802d55bb6196622b1b696e7b858cb4746836a8ffe4cceee0059831' },
  @{ src = 'src\surfacing-v39.js'; dst = 'app\wizards\surfacing\surfacing.js'; new = 'e4d3b69f677d8d3f12b39677e3ae626f6cec773efc042c65fd0b45e35c5a2bbc'; old = '22125ff967a62f8599caf6d20b8668248c09aea0c02a9c4c6b4eff344c4f9f17' }
)

$untouched = @(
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
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v351') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.1') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

Write-Output 'DEPLOY-V351-OK'
