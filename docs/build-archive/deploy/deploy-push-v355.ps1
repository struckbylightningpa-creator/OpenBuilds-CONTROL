# SBL MISSION CONTROL v3.5.5 deploy -- laptop.
# THE LIVE-SESSION FIXES (Dennis, Dec 13 2026, at the
# machine on v3.5.4, then the session video
# 2026-12-13_17-37-50):
# (1) EVERY BOX ITS OWN SET (~17:51 EST): "The word
# set is actually there. It's just I can't click on
# it and it'll actually set that location" -- on ANY
# point; his ruling: "Each of those boxes need to
# have its own set." Code-proven root cause: the
# "set:" word beside every reading box was a static
# text label; no click handler captured the live
# coordinate into any box. surfacing-v41 adds a panel
# of all fourteen readings (X1-X4, Y1-Y4, Z1-Z6),
# each with its OWN Set button writing through the
# walk's own stores (box set == walk set, harness-
# proven); every refusal is said out loud, never
# silent; the walk's Set also refuses while the
# startup lock is on.
# (2) THE THREE GATES (~17:54 EST, priority-
# confirmed ~18:00: "the three gates in the very
# beginning"): "Nothing should work at all until you
# connect and then clear the alarm and home. Those
# should be the three steps. Everything should be
# grayed out until you connect." websocket-v23: before
# Connect every action control is disabled and dimmed;
# while the v3.1.9 startup lock is engaged the same
# gray-out holds and the banner Unlock & Home button
# is the one live action; the program enables only
# after homing completes. Built ON TOP of the v3.1.9
# lock (unlock sends $X, $H fires on Idle, lock
# releases after homing) -- the flow is NOT split.
# Connect, Disconnect and the STOP button are never
# gated. The recovery prompt keeps precedence.
# (3) DRAG IS NOT MINIMIZE (~17:56 EST): "When I
# tried to drag one of the dialogue windows it would
# auto minimize the program." main-v47: a press on
# the minimize button starts a drag like the rest of
# the title bar, and a capture-phase guard swallows
# the click of any press that traveled -- a drag can
# never minimize, close, or restore anything; an
# unmoved press still minimizes.
# (4) DRAG IS NOT RESIZE (video ~1:02): "It's not
# supposed to resize when I move it" -- the wizard
# dialog filled the screen by CSS and collapsed to
# ~1010 px the moment a drag rewrote left/top in px.
# main-v47: a drag pins the width/height the dialog
# has at drag start; position is the only thing a
# drag can change.
# (5) VIDEO FIXES (same video): the typing guard no
# longer eats typed characters -- digits 0, 1, 2 and
# "." are shortcut keys, and its preventDefault ate
# them in any text box ("20400" landed as "4");
# keyboard-v4 splits the listener (block-typing stops
# propagation only; verdicts unchanged; the stop key
# is never blocked). The diagram builders' no-layout
# fallback now mirrors the end-B flip (Z4 back-right,
# Z6 front-right, never swapped when Width/Length are
# blank); the circle-Z button and its message say Set
# (was Add); the review grid's columns name each
# point's own readings (X1 - Y1 - Z1).
# NO cutting math change: surfacing-v41 is v40 plus
# the per-box block, one render line, one guard line
# and the named video-fix lines only (harness-proven);
# the locked corner spec is untouched.
# Harness 1288/1288, three consecutive runs.
# Deploy per Dennis Dec 13 ~18:39 EST ("deploy when
# ready"). The script verifies the app is NOT running
# itself, verifies staged + live hashes, backs up
# replaced files as .pre-v355, installs, verifies
# landed hashes + the package version, prints
# DEPLOY-V355-OK. The app is NOT relaunched.
$ErrorActionPreference = 'Stop'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v355'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\surfacing-v41.js'; dst = 'app\wizards\surfacing\surfacing.js'; new = '0bb226cdcf9fff2a2e37614affc7fc80bd95fe2b884e126d1868f58b43e372e8'; old = '25d2b4e20474ac1b05102fe695c4086056dff45ca8111ec9dccea4bb44f236f6' },
  @{ src = 'src\main-v47.js'; dst = 'app\js\main.js'; new = '1c440e866eda0f0642b0f7ebee0d0d034546ace439a07aabeef1894bef6629c2'; old = '2e87df7b42a172dce14ac9e518b4b9d65a08c29ce6b9b69cbdb47c377c7836a6' },
  @{ src = 'app-index-v63.html'; dst = 'app\index.html'; new = '5267b81a88f1c7205b7baeda98a86d2fdedae042f842c332d3d401e6654cbea0'; old = '056ce67d5428b22a2851454ffab92831ba6da7897a83945cb367b3cbac8e29d9' },
  @{ src = 'src\package-v3.5.5.json'; dst = 'package.json'; new = '2040962f5dc18c0777a04d2f46dacc5fd1b3efa7283c806ee9340bdd646f0cf5'; old = '78c4a3fc609d3199d8f93b6f51dc35832d1aff2554a10a3a2238981c221294c9' },
  @{ src = 'src\websocket-v23.js'; dst = 'app\js\websocket.js'; new = 'b2ca1409adbfec1932ba2ad90b9c6b9a7ef72bf0046747d6ec71ceb60a59182f'; old = '45836be5f5d5dcc184618869f1258f7bb5fc895db7f9ec1e586397347f5b1388' },
  @{ src = 'src\keyboard-v4.js'; dst = 'app\js\keyboard.js'; new = 'abe16d61fd90337b40ba3dc0d4e192ffceb9cc629a28873e759d4d74329e557b'; old = '3ad132b50b1c03ba8cf32e8b441dcba278c50a08340139792715b4250e97ac75' }
)

$untouched = @(
  @{ dst = 'index.js'; hash = '0671d1ad58b57f49a40daf36c938378bf959bf0be3d86ac3c571550119b007b4' },
  @{ dst = 'sbl-updater.js'; hash = 'e88467d9bce67d2b01b96d7e987195cc326f2dcfa61edc3464fbf9a5a71f2a9d' },
  @{ dst = 'app\update.html'; hash = '0582ccbb6939183a531400e5815b091ee29a30a87202e86c4f9126d20a412b96' }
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
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v355') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.5') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

Write-Output 'DEPLOY-V355-OK'
