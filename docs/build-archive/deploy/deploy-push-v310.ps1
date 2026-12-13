$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v310'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
  throw 'app is running - aborting deploy'
} else {
  Write-Output 'APP_NOT_RUNNING'
}

# stage = file name in the staging folder; target = path under the app
# root; expect = SHA-256 of the new v3.1 file; old = SHA-256 the
# outgoing live file must carry (the verified v3.0.0 set; jog.js is
# the v3.0-era jog-v2, unchanged by v3.0 itself).
$files = @(
  @{ stage = 'index.js';     target = 'index.js';          expect = '67691ab754b27d7811c64afe73ead38764c8f88fdeab779f8a1c337bea02a182'; old = 'b4bbb826f81052abab2051e085b39b8f0a2e38a9bb05ffa2d90f477865be9df9' },
  @{ stage = 'main.js';      target = 'app\js\main.js';    expect = '21d233c7775c40170b1005cce5064c625fbd7e3914f66263b58bff34e7517ee6'; old = 'ddbe46e101df830d8057d6dbe02cd7a9573e1cd1c464ee8ec526d6a1feae6106' },
  @{ stage = 'jog.js';       target = 'app\js\jog.js';     expect = '9fae951da4b12e2d156fd77112211129ae9727fb1b9461fc9748f9e76de4e2bf'; old = '4bf36c526d9cfef9dcf14ce48077fb7953b53ac286cd9dfa75f7930a8d7d7c15' },
  @{ stage = 'index.html';   target = 'app\index.html';    expect = 'ab3ac9719ce081f1bb5760c2e394a5e1bdcabce16a7bf01d766ca20435b7f146'; old = '3c0198225697c6311dd907fef06443a8d03bad3c64b541f34abe7ff87ca7578d' },
  @{ stage = 'minidro.html'; target = 'app\minidro.html';  expect = '522a232af1c11e67f83c7ab17c9e39d1c59ad80c10fbd1e3b60719e212bc3776'; old = '140779729f51ecbf8d911e57dc359d36fb4a0ca1c7e14d8eebfed58d88932354' },
  @{ stage = 'package.json'; target = 'package.json';      expect = 'a491f46ffbca2262220f563f1171634cfae4d34e0a55f2aab37e8d70b100f8ec'; old = 'f9d7c400215fe044c99746bafd3d0fa44681b47a415da877e794f24e429c2198' }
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
  if ($h -ne $f.old) { throw ('outgoing hash mismatch (not the expected v3.0.0 base) - aborting: ' + $f.target) }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v310') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v310')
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
if ($pkg.version -ne '3.1.0') { throw 'package.json does not report 3.1.0' }
Write-Output 'DEPLOY-V310-OK'
