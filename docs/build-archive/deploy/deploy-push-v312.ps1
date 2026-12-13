$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v312'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
  throw 'app is running - aborting deploy'
} else {
  Write-Output 'APP_NOT_RUNNING'
}

# v3.1.2 = v3.1.1 + ONE feature: a synthesized lightning crack
# on the splash screen intro (Dennis, Dec 12 2026: "hit it
# hard"). Four files change (index.js gains the jog window
# autoplayPolicy, app\js\main.js gains the one-shot guarded
# playback + the v3.1.2 build label, app\index.html carries the
# v3.1.2 stamps, package.json reports 3.1.2) and one file is
# NEW: app\img\sbl-thunder.wav, the generated thunder asset.
# minidro.html and jog.js are unchanged and not in this deploy.
# old = SHA-256 the outgoing live file must carry (the verified
# v3.1.1 set).
$files = @(
  @{ stage = 'index.js';     target = 'index.js';       expect = '5d2b50fa295a539ba473bf616e83f7d801a87e401754520e357a95c5b1b88ba2'; old = 'e4112dce549f99669ef8f9e48c81d4773e6deb39d42aa79e11226d1cdec4bd45' },
  @{ stage = 'main.js';      target = 'app\js\main.js'; expect = '6d2913e7f4c6a41e7dcee2a93fa859af30e50ea037f607711cf5d158e5509b7d'; old = '7bdf2240d1ddcedbe5f4803bb96d85ca6d2befb46bc741412bf92488d4273e33' },
  @{ stage = 'index.html';   target = 'app\index.html'; expect = 'f3b43093682fd590d42b1ebaee77d617eaed514739c8a806b1606e7ecd5225df'; old = '9e7f7e65718407eba95aabd4543d4c1fbf84895014f533cd9e56bc750ea1c5c0' },
  @{ stage = 'package.json'; target = 'package.json';   expect = 'b856690f567d6aa3d97136a10182889f4fe20ddf451ccb89d2e0d618bba352bc'; old = '365f5f7efa5fb7ee9041381f60f8759f295dd235e92f1b6766b41961a905d4ec' }
)
# The thunder asset is new in v3.1.2: no outgoing file, no
# backup. If a file already sits at the target it must be this
# exact asset, otherwise the deploy aborts.
$newFiles = @(
  @{ stage = 'sbl-thunder.wav'; target = 'app\img\sbl-thunder.wav'; expect = '40da4e6622e4e287cb0df594706f87982c85bc36ce8476d139ef669b998c475d' }
)

Write-Output '=== STAGED FILE CHECK ==='
foreach ($f in ($files + $newFiles)) {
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
  if ($h -ne $f.old) { throw ('outgoing hash mismatch (not the expected v3.1.1 base) - aborting: ' + $f.target) }
}
foreach ($f in $newFiles) {
  $dst = Join-Path $root $f.target
  if (Test-Path -LiteralPath $dst) {
    $h = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLower()
    Write-Output ('new-file target already present ' + $f.target + ' hash=' + $h)
    if ($h -ne $f.expect) { throw ('unexpected file at the new asset target - aborting: ' + $f.target) }
  } else {
    Write-Output ('new-file target absent (expected): ' + $f.target)
  }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v312') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v312')
}

Write-Output '=== INSTALL ==='
foreach ($f in ($files + $newFiles)) {
  $sp = Join-Path $stage $f.stage
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $sp -Destination $dst -Force
  Write-Output ('installed: ' + $f.target)
}

Write-Output '=== VERIFY LANDED ==='
foreach ($f in ($files + $newFiles)) {
  $dst = Join-Path $root $f.target
  $h = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLower()
  Write-Output ('landed ' + $f.target + ' hash=' + $h + ' match=' + ($h -eq $f.expect))
  if ($h -ne $f.expect) { throw ('landed hash mismatch: ' + $f.target) }
}
$pkg = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Output ('PACKAGE_VERSION=' + $pkg.version)
if ($pkg.version -ne '3.1.2') { throw 'package.json does not report 3.1.2' }
Write-Output 'DEPLOY-V312-OK'
