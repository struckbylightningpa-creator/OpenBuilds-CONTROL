$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v311'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
  throw 'app is running - aborting deploy'
} else {
  Write-Output 'APP_NOT_RUNNING'
}

# stage = file name in the staging folder; target = path under the app
# root; expect = SHA-256 of the new v3.1.1 file; old = SHA-256 the
# outgoing live file must carry (the verified v3.1.0 set). jog.js is
# unchanged in v3.1.1 and is not part of this deploy. Third pass
# (Dec 12 2026): index.js / main.js / index.html advanced again for
# the Buy Me a Coffee + Feedback buttons, the SBL window/tray icons,
# the auto-updater removal, and the OpenBuilds link removal;
# minidro.html and package.json are as staged in the second pass.
# Fourth pass (Dec 12 2026 17:05 EST): index.js / index.html
# advanced once more -- the "Visit / SBL Designs" button is
# restored, repointed at https://sbldesigns.art (visitsbldesigns
# emit -> shell.openExternal); main.js / minidro.html /
# package.json unchanged from the third pass.
$files = @(
  @{ stage = 'index.js';     target = 'index.js';          expect = 'e4112dce549f99669ef8f9e48c81d4773e6deb39d42aa79e11226d1cdec4bd45'; old = '67691ab754b27d7811c64afe73ead38764c8f88fdeab779f8a1c337bea02a182' },
  @{ stage = 'main.js';      target = 'app\js\main.js';    expect = '7bdf2240d1ddcedbe5f4803bb96d85ca6d2befb46bc741412bf92488d4273e33'; old = '21d233c7775c40170b1005cce5064c625fbd7e3914f66263b58bff34e7517ee6' },
  @{ stage = 'index.html';   target = 'app\index.html';    expect = '9e7f7e65718407eba95aabd4543d4c1fbf84895014f533cd9e56bc750ea1c5c0'; old = 'ab3ac9719ce081f1bb5760c2e394a5e1bdcabce16a7bf01d766ca20435b7f146' },
  @{ stage = 'minidro.html'; target = 'app\minidro.html';  expect = 'd4c1b16c907a539ff12af42e02699662c84d2b7f78c8d1481e634559e1d37f7e'; old = '522a232af1c11e67f83c7ab17c9e39d1c59ad80c10fbd1e3b60719e212bc3776' },
  @{ stage = 'package.json'; target = 'package.json';      expect = '365f5f7efa5fb7ee9041381f60f8759f295dd235e92f1b6766b41961a905d4ec'; old = 'a491f46ffbca2262220f563f1171634cfae4d34e0a55f2aab37e8d70b100f8ec' }
)

Write-Output '=== STAGED FILE CHECK ==='
foreach ($f in $files) {
  $sp = Join-Path $stage $f.stage
  if (-not (Test-Path -LiteralPath $sp)) { throw ('staged file missing: ' + $f.stage) }
  $h = (Get-FileHash -LiteralPath $sp -Algorithm SHA256).Hash.ToLower()
  Write-Output ('staged ' + $f.stage + ' hash=' + $h)
  if ($h -ne $f.expect) { throw ('staged hash mismatch - aborting: ' + $f.stage) }
}

Write-Output '=== OUTGOING BUILD CHECK ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  if (-not (Test-Path -LiteralPath $dst)) { throw ('outgoing file missing - aborting: ' + $f.target) }
  $h = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLower()
  Write-Output ('outgoing ' + $f.target + ' hash=' + $h)
  if ($h -ne $f.old) { throw ('outgoing hash mismatch (not the expected v3.1.0 base) - aborting: ' + $f.target) }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v311') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v311')
}

Write-Output '=== INSTALL ==='
foreach ($f in $files) {
  $sp = Join-Path $stage $f.stage
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $sp -Destination $dst -Force
  Write-Output ('installed: ' + $f.target)
}

Write-Output '=== VERIFY LANDED ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  $h = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLower()
  Write-Output ('landed ' + $f.target + ' hash=' + $h + ' match=' + ($h -eq $f.expect))
  if ($h -ne $f.expect) { throw ('landed hash mismatch: ' + $f.target) }
}
$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Output ('PACKAGE_VERSION=' + $pkg.version)
if ($pkg.version -ne '3.1.1') { throw 'package.json does not report 3.1.1' }
Write-Output 'DEPLOY-V311-OK'
