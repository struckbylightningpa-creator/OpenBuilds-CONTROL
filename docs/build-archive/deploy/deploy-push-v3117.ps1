# SBL CONTROL v3.1.17 deploy -- laptop twin. FIVE work
# items from Dennis (Dec 13 2026, from his v3.1.16 live
# test): (1) SPLASH LINGER -- once the thunder audio
# stops, the splash holds another two seconds, then
# goes into the program (his words: "once the audio
# stops then there should be another two seconds and
# then go into the control program"); dismissal is
# keyed to the audio ended event, the duration timer
# stays as a backstop at duration + linger, and the
# video can no longer cut the splash at ~3 s.
# (2) The capture diagram corner positions are now
# EDITABLE INPUT BOXES around the outline: a captured
# corner edits the point through the v3.1.16 verified
# save; an uncaptured corner typed value becomes that
# corner target, and the circle-side Z entry captures
# the point there. (3) Layout: the Y boxes ride the
# TOP and BOTTOM edges (top Y3 left, Y1 right; bottom
# Y4 left, Y2 right); the X boxes stay on the sides.
# The locked-outline picture follows the same layout.
# (4) Captions wrap to two centred lines (capture
# diagram, locked outline) and the flip caption is
# centred in its picture instead of running off the
# edge. (5) The captured-points review is one compact
# grid -- X values on one line, Y on the next, heights
# on the third -- all six points on screen at once, no
# scrolling. Harness 804/804 (757 v3.1.16 checks
# retargeted + census/geometry updates + 30 new BD/BE
# checks); flat / cup / slab G-code byte-identical to
# v3.1.16 (AZ + BA + BC identity checks).
# Deploy ordered by Dennis at his word (Dec 13 2026:
# "Deploy" + "I want 3.1.17 done now"); he closed the
# program himself (~12:05 EST). The script verifies
# the app is NOT running itself, verifies the staged
# hashes and the live (v3.1.16) hashes, backs up the
# four replaced files as .pre-v3117, installs, verifies
# landed hashes + package version, prints
# DEPLOY-V3117-OK. index.js is NOT touched. The app is
# NOT relaunched -- Dennis relaunches himself.
$ErrorActionPreference = 'Stop'
$app = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Users\denni\scanwork\deploy-v3117'

$proc = Get-Process electron -ErrorAction SilentlyContinue
$proc2 = Get-Process -Name 'OpenBuildsCONTROL' -ErrorAction SilentlyContinue
if ($proc -or $proc2) { Write-Output 'APP_RUNNING'; exit 3 }
Write-Output 'APP_NOT_RUNNING'

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'src\surfacing-v32.js';    dst = "$app\app\wizards\surfacing\surfacing.js"; new = 'fbdbf6452fea950834d8e0ea1b2699322e64734a71a61982df9ca11d30b61075'; old = '122e13de3d5e918d5349be405311a039a2b3d52daa1eef30b0b29658649ab976' },
  @{ src = 'src\main-v34.js';         dst = "$app\app\js\main.js";                       new = '1141831ecfe74c02780e277cab47ca4e55da2ac97e8591858294c587a10276d6'; old = '97ba36d0a4e432b8e913e285531c70a59c38dcb6ed831ecc8f15b31d5924169a' },
  @{ src = 'app-index-v50.html';      dst = "$app\app\index.html";                       new = '9e09de37e97797c5f47d14471d7aeeba6f8a460e357792f48af66deeb733b790'; old = '33ec59900c6fa453aceb5ef16c0d036d714330a48a7b74dd6bd201ffede02b37' },
  @{ src = 'src\package-v3.1.17.json'; dst = "$app\package.json";                        new = '9e30b49b42e2c281eed2cf251e3aa47fa81f0d9f4ce6027b8fb93c6b92021ef3'; old = 'fb9982967226d2b30bc4e82eada2f6c55fc50c0d9140ba35451445f6ddb084b3' }
)

foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; exit 4 }
  if ((HashOf $sp) -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src)"; exit 5 }
  if ((HashOf $f.dst) -ne $f.old) { Write-Output "LIVE_HASH_MISMATCH $($f.dst)"; exit 6 }
}
Write-Output 'PRECHECKS_OK'

foreach ($f in $files) {
  Copy-Item -LiteralPath $f.dst -Destination ($f.dst + '.pre-v3117') -Force
  Copy-Item -LiteralPath (Join-Path $stage $f.src) -Destination $f.dst -Force
  if ((HashOf $f.dst) -ne $f.new) { Write-Output "LANDED_HASH_MISMATCH $($f.dst)"; exit 7 }
  Write-Output "INSTALLED $($f.dst)"
}

$pkg = Get-Content -Raw -Encoding UTF8 -LiteralPath "$app\package.json" | ConvertFrom-Json
if ($pkg.version -ne '3.1.17') { Write-Output "VERSION_MISMATCH $($pkg.version)"; exit 8 }
Write-Output 'DEPLOY-V3117-OK'
