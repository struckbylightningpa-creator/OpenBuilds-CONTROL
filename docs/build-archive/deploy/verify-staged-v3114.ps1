# SBL CONTROL v3.1.14 staged verification -- READ ONLY.
# Confirms the four staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3114\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v29.js';    new = '49ae454114ec9c6901c19c38b634b12e231a9b3156bc30b689c7ed95ffd575e0' },
  @{ src = 'main-v31.js';         new = '937fe3cc99d4503c17bd2a8a89b1d66f27fb080e335cea3a7366091fb0bc8f0f' },
  @{ src = 'app-index-v47.html';  new = 'c7403b3f948f969f0767424fe5dfcd77a11fb4f61547f2ce612de156afa92b46' },
  @{ src = 'package-v3.1.14.json'; new = '8b3d130bd8c601dc8d44600cd7bd79641f0d5c1be0155ac969bd3043cc02916e' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V3114-OK' } else { Write-Output 'STAGE-VERIFY-V3114-FAILED'; exit 2 }
