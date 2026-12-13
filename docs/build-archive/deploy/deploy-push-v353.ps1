# SBL MISSION CONTROL v3.5.3 deploy -- laptop.
# THE BUILT-IN HELP SYSTEM (Dennis, Dec 13 2026
# ~16:34-16:37 EST): thorough (the whole program),
# searchable (type a word, land on the page), and
# DIALOG-BY-DIALOG -- every dialog/screen gets a
# page that presents that dialog by its own title
# and walks every field, button and number in it in
# plain words a 12-year-old could follow. The entry
# list is the 34-entry inventory in
# hotkeys-help-audit-v352.md -- all 34 covered.
# Help gets its own ribbon button beside Feedback
# (app-index-v61), calling sblHelpOpen() in
# main-v45.js; the content is static data in the
# build (offline, no network). F1 is NOT touched:
# it still lands on the Troubleshooting tab exactly
# as v3.5.2 shipped it. The Help search box is a
# plain text input, so the v3.5.2 typing guard
# covers it -- typing there can never fire a hotkey.
# NO behavior changes to any existing feature, NO
# cutting math: surfacing-v39 and five more files
# are verified untouched. Harness 1226/1226 (1206
# carried + 20 new in section BP: all 34 ids by
# list, every page rendering its dialog's title and
# every field label, plain-language search landing
# right, the search-box typing-guard case).
# Deploy per Dennis Dec 13 ~16:56-16:57 EST ("deploy"
# + "I'm not starting Mission Control until 3.5.3 is
# deployed"). The script verifies the app is NOT
# running itself, verifies staged + live hashes,
# backs up replaced files as .pre-v353, installs,
# verifies landed hashes + the package version,
# prints DEPLOY-V353-OK. The app is NOT relaunched
# -- Dennis opens it.
$ErrorActionPreference = 'Stop'
$app = 'C:\SBLMissionControl'
$stage = 'C:\Users\denni\scanwork\deploy-v353'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\main-v45.js'; dst = 'app\js\main.js'; new = '09c3582bbc279585ea6911fd1a859e275f1d70b7afed62a4b9086d4adef381f8'; old = '1eaa8556556a5b221c1646cbe6ffacc072d76e301a609b84844332df2255bbf9' },
  @{ src = 'app-index-v61.html'; dst = 'app\index.html'; new = 'd9785c4d05476377d3cadbb1bf8f8a65289185e85e709b3b0b3d42f5925f4028'; old = 'b83f2df7a7b7c4e6c7e3e66f77d35eb5c525e68edccf4784277687f827cfb4e5' },
  @{ src = 'src\package-v3.5.3.json'; dst = 'package.json'; new = '41f017ef1cf07c5c40d95b566f04a28a93dc83a8fe1744daa722e741597efe5c'; old = '207e04da36e93caeb7eb09ec2e53c6047e1726986d2b6ac4aa570ecf2672ffc7' }
)

$untouched = @(
  @{ dst = 'app\js\keyboard.js'; hash = '3ad132b50b1c03ba8cf32e8b441dcba278c50a08340139792715b4250e97ac75' },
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
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v353') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $dst -Force
  if ((HashOf $dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.5.3') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }

Write-Output 'DEPLOY-V353-OK'
