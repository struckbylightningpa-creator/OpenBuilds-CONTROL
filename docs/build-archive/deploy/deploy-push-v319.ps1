# SBL CONTROL v3.1.9 deploy -- laptop. STAGED-HELD Dec 12 2026:
# CONTROL was RUNNING (Dennis relaunched to flatten) when this
# was staged, so this script must only be run once he closes
# the program and releases the deploy. It verifies the app is
# NOT running itself, verifies the staged file hashes and the
# live (v3.1.8) hashes, backs up the six replaced files as
# .pre-v319, installs, verifies landed hashes + package
# version, prints DEPLOY-V319-OK.
# The app is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v319\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'websocket-v21.js';    dst = "$app\app\js\websocket.js";                  new = '70fefdcd4ebb4fd130564eae603a2562c2d82bfea8b2a8b521dfccda8474af57'; old = '268ab932b3831f2ab1386a8ec4842c76af0f263b35a0d9c39a269aa3cac2ec56' },
  @{ src = 'jog-v4.js';           dst = "$app\app\js\jog.js";                        new = '53aa9f1a716795f9f73c1d9e6026755bac7e8b054d7572dadde0be40d576733d'; old = '9fae951da4b12e2d156fd77112211129ae9727fb1b9461fc9748f9e76de4e2bf' },
  @{ src = 'surfacing-v24.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = 'c2e1d27b0b1de87be5d72e8f0b789cd8c9339477c81165e3beddd2fe44e3f31e'; old = 'a002928a2d57c4e3b922a528521f19c6d09aef1710225083d1fce060a0605337' },
  @{ src = 'main-v26.js';         dst = "$app\app\js\main.js";                       new = 'aa76e2b80734d8e9bbd5bc8c1f9a40cde01eee31aeac7553477ad3f158a38241'; old = '483888e965422998bf6ebdcec735229a7e4b3693f42329d970e06a7669b5892a' },
  @{ src = 'app-index-v42.html';  dst = "$app\app\index.html";                       new = 'b5936dafe608aeaf8b4b2a5b3a9b71af743df5c94c9258c803520e52a9bad0aa'; old = '94655939c7e0029c5e9a56b5e4abdef0f297e79cea7d2d3ca111a63a5cac85d6' },
  @{ src = 'package-v3.1.9.json'; dst = "$app\package.json";                         new = '1f064e40c375b4542a7e3b8584560b5d4b58c80a1a87867907ed80a98d00ee23'; old = 'c22b2cfbb516b4789a26331fc3479de524dede82e6b5ffacd2937e8109d140dc' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v319') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.9') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V319-OK'
