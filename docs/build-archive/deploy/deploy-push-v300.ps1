$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v300'

Write-Output '=== APP STATE ==='
$appProcs = Get-Process | Where-Object { $_.ProcessName -match 'electron' -and $_.Path -like 'C:\Control-Test\OpenBuilds-CONTROL\*' }
if ($appProcs) {
  $appProcs | ForEach-Object { Write-Output ('APP_RUNNING pid=' + $_.Id) }
  throw 'app is running - aborting deploy'
} else {
  Write-Output 'APP_NOT_RUNNING'
}

# stage = file name in the staging folder; target = path under the app
# root; expect = SHA-256 of the new file; old = SHA-256 the outgoing
# live file must carry (the verified v2.0.5 base set), or 'NEW' for
# files v3.0 adds.
$files = @(
  @{ stage = 'index.js';         target = 'index.js';              expect = 'b4bbb826f81052abab2051e085b39b8f0a2e38a9bb05ffa2d90f477865be9df9'; old = 'f5f6a9f41a405a921bf5a677075951613880e3c13fe32c333c4b3a7db992e402' },
  @{ stage = 'projects-engine.js'; target = 'projects-engine.js';  expect = '31a4f0fc0a2161a896680cfa4b4fdc807dd57d3ceecbb8961cf111c4735fdf84'; old = 'NEW' },
  @{ stage = 'sql-wasm.js';      target = 'sbl-sqljs\sql-wasm.js'; expect = 'd6a9cc234ef1104c49d5c3756bc5c85e312213e9d072fdcdb4523089a51d0fcd'; old = 'NEW' },
  @{ stage = 'sql-wasm.wasm';    target = 'sbl-sqljs\sql-wasm.wasm'; expect = '6918fd54c1192011b85af0365a819411285bb5579b9ae6a7308778a1750a2765'; old = 'NEW' },
  @{ stage = 'index.html';       target = 'app\index.html';        expect = '3c0198225697c6311dd907fef06443a8d03bad3c64b541f34abe7ff87ca7578d'; old = 'd69f588306b7eef577114e54f6df009e4a55557b495f37b17c47e1e4a1fd421e' },
  @{ stage = 'main.js';          target = 'app\js\main.js';        expect = 'ddbe46e101df830d8057d6dbe02cd7a9573e1cd1c464ee8ec526d6a1feae6106'; old = 'e8a6d379a73030de7880e6bcfc7c1d3341a5a5b606c05cb8a2e3d4962f8d8fd6' },
  @{ stage = 'websocket.js';     target = 'app\js\websocket.js';   expect = '268ab932b3831f2ab1386a8ec4842c76af0f263b35a0d9c39a269aa3cac2ec56'; old = '8006d064693f4254ec13ab35e124e3e2aa141a787d6c0d717e94f4ae73152290' },
  @{ stage = 'viewer.js';        target = 'app\js\viewer.js';      expect = '687cdbae34f94b59535548b34c3f96e6f23921b14e6e6d62e0dd85b5560b0b06'; old = '9ea83b05516c93ad9d8753d7debc70f85c40bea715f78188439482a82abf2e76' },
  @{ stage = 'macros.js';        target = 'app\js\macros.js';      expect = 'd29c488e8b74f5927032c7a3e268f57ccda0da71ce2cf5e940afbb8e133e6922'; old = '59280315aaf91b3b18aafde18d879570d690e5e649720932c796d0a429c72d66' },
  @{ stage = 'keyboard.js';      target = 'app\js\keyboard.js';    expect = '0ee6509571482f05564dd4b14d14dab504acd7954314009bb13956658c959ce3'; old = 'f943becd1bbeeb1b52250467f7c2c41156d5d42763800057c767a63219cafd8a' },
  @{ stage = 'projects.js';      target = 'app\js\projects.js';    expect = '99377529ce0bf9f32a2da49770d60ecdb277fcc56b3594767091471a3489365c'; old = 'NEW' },
  @{ stage = 'minidro.html';     target = 'app\minidro.html';      expect = '140779729f51ecbf8d911e57dc359d36fb4a0ca1c7e14d8eebfed58d88932354'; old = 'NEW' },
  @{ stage = 'package.json';     target = 'package.json';          expect = 'f9d7c400215fe044c99746bafd3d0fa44681b47a415da877e794f24e429c2198'; old = 'f02576f60d34d7b886870d7d837853c2169f74c1f3b09d97df78b664f4ae6d09' }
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
  if ($f.old -eq 'NEW') {
    Write-Output ('outgoing ' + $f.target + ' is new in v3.0')
    continue
  }
  if (-not (Test-Path -LiteralPath $dst)) { throw ('outgoing file missing - aborting: ' + $f.target) }
  $h = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash.ToLower()
  Write-Output ('outgoing ' + $f.target + ' hash=' + $h)
  if ($h -ne $f.old) { throw ('outgoing hash mismatch (not the expected v2.0.5 base) - aborting: ' + $f.target) }
}

Write-Output '=== BACKUP ==='
foreach ($f in $files) {
  $dst = Join-Path $root $f.target
  if (Test-Path -LiteralPath $dst) {
    Copy-Item -LiteralPath $dst -Destination ($dst + '.pre-v300') -Force
    Write-Output ('backed up: ' + $dst + '.pre-v300')
  } else {
    Write-Output ('no backup (new file): ' + $f.target)
  }
}

Write-Output '=== INSTALL ==='
$sqlDir = Join-Path $root 'sbl-sqljs'
if (-not (Test-Path -LiteralPath $sqlDir)) {
  New-Item -ItemType Directory -Path $sqlDir | Out-Null
  Write-Output ('created: ' + $sqlDir)
}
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
if ($pkg.version -ne '3.0.0') { throw 'package.json does not report 3.0.0' }
Write-Output 'DEPLOY-V300-OK'
