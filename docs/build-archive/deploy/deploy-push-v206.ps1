$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v206'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
} else {
  Write-Output 'APP_NOT_RUNNING'
}

$files = @(
  @{ stage = 'macros.js';    target = 'app\js\macros.js';   expect = 'd29c488e8b74f5927032c7a3e268f57ccda0da71ce2cf5e940afbb8e133e6922' },
  @{ stage = 'keyboard.js';  target = 'app\js\keyboard.js'; expect = '0ee6509571482f05564dd4b14d14dab504acd7954314009bb13956658c959ce3' },
  @{ stage = 'main.js';      target = 'app\js\main.js';     expect = 'ad8da6f45f51b1131727ea8dbab4f7bc1cb9889bb552fbab23b3954e1ce0be13' },
  @{ stage = 'index.html';   target = 'app\index.html';     expect = 'fecd1108458328bf9638d817333d3827082f34592604c9750789c9db154453e5' },
  @{ stage = 'package.json'; target = 'package.json';       expect = '06c77ffde2dac8905150743fed7bbc3107c5fd0405a6f5f3e7b39b7f0f87302d' }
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
  Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v206') -Force
  Write-Output ('backed up: ' + $dst + '.pre-v206')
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
Write-Output 'DEPLOY-V206-OK'
