# SBL CONTROL v3.1.8 staged verification -- READ ONLY.
# Confirms the four staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v318\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v23.js';    new = 'a002928a2d57c4e3b922a528521f19c6d09aef1710225083d1fce060a0605337' },
  @{ src = 'main-v25.js';         new = '483888e965422998bf6ebdcec735229a7e4b3693f42329d970e06a7669b5892a' },
  @{ src = 'app-index-v41.html';  new = '94655939c7e0029c5e9a56b5e4abdef0f297e79cea7d2d3ca111a63a5cac85d6' },
  @{ src = 'package-v3.1.8.json'; new = 'c22b2cfbb516b4789a26331fc3479de524dede82e6b5ffacd2937e8109d140dc' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V318-OK' } else { Write-Output 'STAGE-VERIFY-V318-FAILED'; exit 2 }
