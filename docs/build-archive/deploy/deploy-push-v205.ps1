$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v205'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
} else {
  Write-Output 'APP_NOT_RUNNING'
}

$files = @(
  @{ stage = 'index.js';     target = 'index.js';          expect = 'f5f6a9f41a405a921bf5a677075951613880e3c13fe32c333c4b3a7db992e402' },
  @{ stage = 'viewer.js';    target = 'app\js\viewer.js';  expect = '9ea83b05516c93ad9d8753d7debc70f85c40bea715f78188439482a82abf2e76' },
  @{ stage = 'main.js';      target = 'app\js\main.js';    expect = 'e8a6d379a73030de7880e6bcfc7c1d3341a5a5b606c05cb8a2e3d4962f8d8fd6' },
  @{ stage = 'index.html';   target = 'app\index.html';    expect = 'd69f588306b7eef577114e54f6df009e4a55557b495f37b17c47e1e4a1fd421e' },
  @{ stage = 'package.json'; target = 'package.json';      expect = 'f02576f60d34d7b886870d7d837853c2169f74c1f3b09d97df78b664f4ae6d09' },
  @{ stage = 'sbl-splash.mp4'; target = 'app\img\sbl-splash.mp4'; expect = 'c69c99e4f1c402d5c97079f4f8b77dc78cd4d3c2dde73906aea862fb817630e3' }
)

Write-Output '=== STAGED FILE CHECK ==='
foreach ($f in $files) {
  $sp = Join-Path $stage $f.stage
  if (-not (Test-Path -LiteralPath $sp)) { throw ('staged file missing: ' + $f.stage) }
  $h = (Get-FileHash -LiteralPath $sp -Algorithm SHA256).Hash.ToLower()
  Write-Output ('staged ' + $f.stage + ' hash=' + $h)
  if ($h -ne $f.expect) { throw ('staged hash mismatch - aborting: ' + $f.stage) }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v205') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v205')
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
Write-Output 'DEPLOY-V205-OK'
