$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v313'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
  throw 'app is running - aborting deploy'
} else {
  Write-Output 'APP_NOT_RUNNING'
}

# v3.1.3 = v3.1.2 + the Slab Flattening wizard (Dennis's spec,
# Dec 12 2026): a new "slab" profile in the existing surfacing
# wizard - zero off the wasteboard, jog-and-capture six heights
# with the wizard's OWN X/Y/Z jog pad, passes calculated
# automatically from the noted highest/lowest (no air carving),
# the two-sided un-cupping flow WITH pictures, the Side 2
# "What is your finish height?" prompt, and scrollable dialogue
# bodies with a wide columnar capture layout. Four files
# change: app\wizards\surfacing\surfacing.js (the wizard),
# app\js\main.js (the v3.1.3 build label), app\index.html (the
# v3.1.3 stamps), package.json (reports 3.1.3). index.js is
# unchanged and not in this deploy.
# old = SHA-256 the outgoing live file must carry (the verified
# v3.1.2 set).
$files = @(
  @{ stage = 'surfacing.js'; target = 'app\wizards\surfacing\surfacing.js'; expect = '1488ffc3ffc235ff4f1c5904732076b3aecfed5f46aa009e2102be1852e376cf'; old = '4e70fd8cfe8bb336018bcf4a0cba74ab112a48be90e9c98156427e882f5174eb' },
  @{ stage = 'main.js';      target = 'app\js\main.js';                     expect = 'fa1191df6a801902ff8c003417614cab879d1160c9fe2ea78fc5b1e6681c2963'; old = '6d2913e7f4c6a41e7dcee2a93fa859af30e50ea037f607711cf5d158e5509b7d' },
  @{ stage = 'index.html';   target = 'app\index.html';                     expect = 'a7a1d19d3a31b664451282a719fc8d21cb17ad72c16e98aff5a33fc87a8f5784'; old = 'f3b43093682fd590d42b1ebaee77d617eaed514739c8a806b1606e7ecd5225df' },
  @{ stage = 'package.json'; target = 'package.json';                       expect = '9d6058f3b5dc8dc1c72863c17de7eb2a2ef84c3846bcedc2e20f077b0b62a982'; old = 'b856690f567d6aa3d97136a10182889f4fe20ddf451ccb89d2e0d618bba352bc' }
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
  if ($h -ne $f.old) { throw ('outgoing hash mismatch (not the expected v3.1.2 base) - aborting: ' + $f.target) }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v313') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v313')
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
if ($pkg.version -ne '3.1.3') { throw 'package.json does not report 3.1.3' }
Write-Output 'DEPLOY-V313-OK'
