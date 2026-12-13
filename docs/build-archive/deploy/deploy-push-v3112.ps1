# SBL CONTROL v3.1.12 deploy -- laptop. Dennis closed the
# program on the Dec 12 2026 voice call specifically to
# release these changes (the v3.1.11 deploy window, held
# open for this follow-up build). The script verifies the
# app is NOT running itself, verifies the staged file
# hashes and the live (v3.1.11) hashes, backs up the five
# replaced files as .pre-v3112, installs, verifies landed
# hashes + package version, prints DEPLOY-V3112-OK.
# The app is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3112\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v27.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = 'c1e2abbdd7f64d9b74db7ca8699f5e49db2bc9fc8dc5da152bf24863612dddd0'; old = '4e52a6948eec7a9f0153b4b712ee5a83839d3023e3414b521ddf2070cf1e1144' },
  @{ src = 'index-v30.js';        dst = "$app\index.js";                              new = 'fdf87482844cb41672e93f31a49fe27968899fcb0361d2f3bce2608525f957d7'; old = '5d2b50fa295a539ba473bf616e83f7d801a87e401754520e357a95c5b1b88ba2' },
  @{ src = 'main-v29.js';         dst = "$app\app\js\main.js";                       new = 'db5ae4238a6eda179c4e21745cc7cec1a40f2d8d2ff3c395622e3e70256e0230'; old = 'fdd930d7caf075379f659800eaf072b585aae6cb54bb044a73faf8d04641d1e7' },
  @{ src = 'app-index-v45.html';  dst = "$app\app\index.html";                       new = '6de7e0c92f7f873e06fbecda8054f1699bec620bc95b8ccc69988b1bb5761f9c'; old = 'e76871b0cd4a0ca54fd158f07a4924b2418c26baeb150f3efd4f7abb3e7a92e4' },
  @{ src = 'package-v3.1.12.json'; dst = "$app\package.json";                        new = '48f2668abe08769fe5597a8f5f6bf58b663b8b62327223a401af701a536e34e0'; old = 'd54281c993d89782d277ea4f99bc4273bc0d3d75408ab2b9bd252236d5df5953' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3112') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.12') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3112-OK'
