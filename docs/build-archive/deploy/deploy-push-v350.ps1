# SBL MISSION CONTROL v3.5.0 deploy -- laptop.
# THE LOOP WALK + THE RENAME (Dennis, Dec 13 2026).
# Contents: (A) the unified loop walk replaces the
# guided edge walk + separate height capture as the
# slab wizard capture path -- one trip around the
# slab, points not edges, set order Y1 X1 Z1 / Z2 /
# Z3 X2 Y2 / Y3 X3 Z4 / Z5 / X4 Y4 Z6, writing the
# same corner-edit + points stores; (B) corner set
# boxes labeled by the confirmed map (1 front-left
# X1/Y1, 2 back-left X2/Y2, 3 back-right X3/Y3,
# 4 front-right X4/Y4); (C) the capture + review
# diagram is an isometric operator-view rendering,
# surface shaped by the selected profile, point
# drawing positions fixed; (D) HELD by the hard
# gate -- the dimension-to origin derivation is
# byte-identical to v3.4.1 (the corner-1 origin
# changed generated jobs on the taper, so it does
# NOT ship; Dennis rules); (E) 20 woods added to
# the Tool Setup database (seed 7 -> 27) with a
# seed-merge on load; (F) the wood-request row in
# Tool Setup; (G) the startup jump waits for
# connect + unlock + homing; (H) THE RENAME -- the
# program is SBL Mission Control: every user-facing
# name string, and the install tree MOVES from
# C:\Control-Test\OpenBuilds-CONTROL to
# C:\SBLMissionControl, desktop shortcut renamed
# and retargeted; (I) the Mini DRO rides the walk;
# (J) points, not edges (in A). Harness 1170/1170.
# Deploy per Dennis Dec 13 ~15:54 EST order: he is
# holding the program closed for this patch; the
# script verifies the app is NOT running itself,
# verifies staged hashes + live (v3.4.1) hashes,
# moves the tree, backs up replaced files as
# .pre-v350, installs all eight, verifies landed
# hashes + package version, renames the shortcut,
# prints DEPLOY-V350-OK. If the tree move leaves
# any of the old tree behind it prints
# OLD_TREE_LEFTOVER and stops -- a leftover is
# flagged, never deleted (Dennis word required).
# The app is NOT relaunched -- Dennis opens it.
$ErrorActionPreference = 'Stop'
$oldApp = 'C:\Control-Test\OpenBuilds-CONTROL'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v350'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v42.js'; dst = 'app\js\main.js'; new = '901ce2bd8f90f2748047e0d02f980271720ce03f54033f54830ad95645545dfb'; old = 'd38a09a2f3d77249fb02fe3e6cdb91258bc868c103f1b4d7d8c6140a341aa625' },
  @{ src = 'app-index-v58.html'; dst = 'app\index.html'; new = 'c32808bdecc57fd58a8619cb66824defdb39d80cf6c7e8750ac0ec56c24fe929'; old = '15462f4999d456aad9796dcb62deec50096eefba2de2bbce4d5ee0600ca0cbb0' },
  @{ src = 'src\package-v3.5.0.json'; dst = 'package.json'; new = '278d894675802d55bb6196622b1b696e7b858cb4746836a8ffe4cceee0059831'; old = '3473f35ec480cebbfb8689e5b0321e769bb244f10e0b58a0c1530d3ce93f3cf4' },
  @{ src = 'src\surfacing-v38.js'; dst = 'app\wizards\surfacing\surfacing.js'; new = '22125ff967a62f8599caf6d20b8668248c09aea0c02a9c4c6b4eff344c4f9f17'; old = '4eaf2ce33f6fa08e117c37768414a4dae4a37297e8bf4e8a4d0f98b18bf86429' },
  @{ src = 'src\index-v33.js'; dst = 'index.js'; new = '0671d1ad58b57f49a40daf36c938378bf959bf0be3d86ac3c571550119b007b4'; old = 'f6f6db495bcb16627481492465a07fea4accb3795440874aaf08b9302b2ba1d3' },
  @{ src = 'src\sbl-updater-v2.js'; dst = 'sbl-updater.js'; new = 'e88467d9bce67d2b01b96d7e987195cc326f2dcfa61edc3464fbf9a5a71f2a9d'; old = '969550834e926c802f467dd6c33b9a43a82de145708728c7186a3f454c64cab5' },
  @{ src = 'src\update-v2.html'; dst = 'app\update.html'; new = '0582ccbb6939183a531400e5815b091ee29a30a87202e86c4f9126d20a412b96'; old = '6a4d6b4b902c51fcd1f58d8092b6fd085cc575d30a3452030fd8c60064b093d4' },
  @{ src = 'src\websocket-v22.js'; dst = 'app\js\websocket.js'; new = '45836be5f5d5dcc184618869f1258f7bb5fc895db7f9ec1e586397347f5b1388'; old = '70fefdcd4ebb4fd130564eae603a2562c2d82bfea8b2a8b521dfccda8474af57' }
)

if (-not (Test-Path -LiteralPath $oldApp)) { Write-Output 'OLD_TREE_MISSING'; exit 4 }
if (Test-Path -LiteralPath $app) { Write-Output 'NEW_ROOT_ALREADY_EXISTS'; exit 4 }

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 5 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  $live = Join-Path $oldApp $f.dst
  if ((HashOf $live) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

# THE MOVE: rename the tree to its new root. A
# same-volume move leaves nothing behind; if the
# old path still exists afterwards, stop and flag.
Move-Item -LiteralPath $oldApp -Destination $app
if (Test-Path -LiteralPath $oldApp) { Write-Output 'OLD_TREE_LEFTOVER'; exit 9 }
if (-not (Test-Path -LiteralPath $app)) { Write-Output 'MOVE_FAILED'; exit 9 }
Write-Output 'TREE_MOVED'

foreach ($f in $files) {
  $dst = Join-Path $app $f.dst
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v350') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.0') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

# THE SHORTCUT: rename + retarget the desktop
# shortcut to the new root and the new name.
$lnkOld = 'C:\Users\denni\Desktop\Struck By Lightning.lnk'
$lnkNew = 'C:\Users\denni\Desktop\SBL Mission Control.lnk'
if (Test-Path -LiteralPath $lnkOld) {
  $wsh = New-Object -ComObject WScript.Shell
  $sc = $wsh.CreateShortcut($lnkOld)
  $sc.TargetPath = "$app\node_modules\electron\dist\electron.exe"
  $sc.Arguments = '"' + $app + '"'
  $sc.WorkingDirectory = $app
  $sc.Save()
  Move-Item -LiteralPath $lnkOld -Destination $lnkNew -Force
  $sc2 = $wsh.CreateShortcut($lnkNew)
  if ($sc2.TargetPath -ne "$app\node_modules\electron\dist\electron.exe") { Write-Output 'SHORTCUT_VERIFY_FAILED'; exit 10 }
  Write-Output 'SHORTCUT_RENAMED'
} else {
  Write-Output 'SHORTCUT_NOT_FOUND'
}

Write-Output 'DEPLOY-V350-OK'
