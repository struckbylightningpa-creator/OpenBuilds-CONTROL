# SBL CONTROL v3.1.8 deploy -- laptop (Dennis closed the app
# and released the deploy Dec 12 2026 ~20:00 EST: "I'm closing
# out the program now so you can work your magic").
# Verifies the app is NOT running, verifies the staged file
# hashes and the live (v3.1.7) hashes, backs up the four
# replaced files as .pre-v318, installs, verifies landed
# hashes + package version, prints DEPLOY-V318-OK.
# The app is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v318\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v23.js';    dst = "$app\app\wizards\surfacing\surfacing.js"; new = 'a002928a2d57c4e3b922a528521f19c6d09aef1710225083d1fce060a0605337'; old = 'c4a6ceff0bfeace4e01577e050afe188f8b9e0e1a4ed5077f732818d07290195' },
  @{ src = 'main-v25.js';         dst = "$app\app\js\main.js";                     new = '483888e965422998bf6ebdcec735229a7e4b3693f42329d970e06a7669b5892a'; old = '94cb5abb7ee30a0e3e0903290bd6c4fc8ec2c5b41fca9eafdaf30089a82c8356' },
  @{ src = 'app-index-v41.html';  dst = "$app\app\index.html";                     new = '94655939c7e0029c5e9a56b5e4abdef0f297e79cea7d2d3ca111a63a5cac85d6'; old = '51be6c40b2037cd3a5ff7da882abfa4f497f2083bed93a648121d464d916c2d7' },
  @{ src = 'package-v3.1.8.json'; dst = "$app\package.json";                       new = 'c22b2cfbb516b4789a26331fc3479de524dede82e6b5ffacd2937e8109d140dc'; old = '99d3767b76fe7ab7e91a5335578437d9d34af4a8a0a7dc6d6b545b5a25b713fb' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v318') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.8') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V318-OK'
