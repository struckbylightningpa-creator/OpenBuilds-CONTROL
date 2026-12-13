# SBL CONTROL v3.1.10 staged verification -- READ ONLY.
# Confirms the four staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3110\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v25.js';    new = 'c5f74edd7ddc7eb7dcef0bede9aba023a944a708a6e6f3e94c1b35247023ee9e' },
  @{ src = 'main-v27.js';         new = '524fbde44a457420b3db494f4609a46c4aac5c89a21fdabba17523749b2a6c54' },
  @{ src = 'app-index-v43.html';  new = '3626dd2df959848842bf833c2fb18b1a775e359c94ba65866e1d11136091ffaf' },
  @{ src = 'package-v3.1.10.json'; new = '47609958c1f6b63b7ccdc8afe33453838927d2ddfa3c4959517f0658586e2459' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V3110-OK' } else { Write-Output 'STAGE-VERIFY-V3110-FAILED'; exit 2 }
