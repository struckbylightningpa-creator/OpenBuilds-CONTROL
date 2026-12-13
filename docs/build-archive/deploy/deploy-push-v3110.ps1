# SBL CONTROL v3.1.10 deploy -- laptop. Dennis closed the
# program and released this deploy on the Dec 12 2026 voice
# call ("I am ready. Let me know when the changes have been
# made"). The script still verifies the app is NOT running
# itself, verifies the staged file hashes and the live
# (v3.1.9) hashes, backs up the four replaced files as
# .pre-v3110, installs, verifies landed hashes + package
# version, prints DEPLOY-V3110-OK.
# The app is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3110\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v25.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = 'c5f74edd7ddc7eb7dcef0bede9aba023a944a708a6e6f3e94c1b35247023ee9e'; old = 'c2e1d27b0b1de87be5d72e8f0b789cd8c9339477c81165e3beddd2fe44e3f31e' },
  @{ src = 'main-v27.js';         dst = "$app\app\js\main.js";                       new = '524fbde44a457420b3db494f4609a46c4aac5c89a21fdabba17523749b2a6c54'; old = 'aa76e2b80734d8e9bbd5bc8c1f9a40cde01eee31aeac7553477ad3f158a38241' },
  @{ src = 'app-index-v43.html';  dst = "$app\app\index.html";                       new = '3626dd2df959848842bf833c2fb18b1a775e359c94ba65866e1d11136091ffaf'; old = 'b5936dafe608aeaf8b4b2a5b3a9b71af743df5c94c9258c803520e52a9bad0aa' },
  @{ src = 'package-v3.1.10.json'; dst = "$app\package.json";                        new = '47609958c1f6b63b7ccdc8afe33453838927d2ddfa3c4959517f0658586e2459'; old = '1f064e40c375b4542a7e3b8584560b5d4b58c80a1a87867907ed80a98d00ee23' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3110') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.10') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3110-OK'
