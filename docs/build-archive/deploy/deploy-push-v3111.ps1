# SBL CONTROL v3.1.11 deploy -- laptop. Dennis closed the
# program on the Dec 12 2026 voice call specifically to
# release this build ("I am going to close the program so
# you can make your changes"). The script still verifies
# the app is NOT running itself, verifies the staged file
# hashes and the live (v3.1.10) hashes, backs up the four
# replaced files as .pre-v3111, installs, verifies landed
# hashes + package version, prints DEPLOY-V3111-OK.
# The app is NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3111\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v26.js';    dst = "$app\app\wizards\surfacing\surfacing.js";    new = '4e52a6948eec7a9f0153b4b712ee5a83839d3023e3414b521ddf2070cf1e1144'; old = 'c5f74edd7ddc7eb7dcef0bede9aba023a944a708a6e6f3e94c1b35247023ee9e' },
  @{ src = 'main-v28.js';         dst = "$app\app\js\main.js";                       new = 'fdd930d7caf075379f659800eaf072b585aae6cb54bb044a73faf8d04641d1e7'; old = '524fbde44a457420b3db494f4609a46c4aac5c89a21fdabba17523749b2a6c54' },
  @{ src = 'app-index-v44.html';  dst = "$app\app\index.html";                       new = 'e76871b0cd4a0ca54fd158f07a4924b2418c26baeb150f3efd4f7abb3e7a92e4'; old = '3626dd2df959848842bf833c2fb18b1a775e359c94ba65866e1d11136091ffaf' },
  @{ src = 'package-v3.1.11.json'; dst = "$app\package.json";                        new = 'd54281c993d89782d277ea4f99bc4273bc0d3d75408ab2b9bd252236d5df5953'; old = '47609958c1f6b63b7ccdc8afe33453838927d2ddfa3c4959517f0658586e2459' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3111') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.11') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3111-OK'
