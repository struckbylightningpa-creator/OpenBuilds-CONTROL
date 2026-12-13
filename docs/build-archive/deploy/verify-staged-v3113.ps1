# SBL CONTROL v3.1.13 staged verification -- READ ONLY.
# Confirms the four staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3113\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v28.js';    new = '31f146f0a1a7638d2f3324881a6a6e3810f3df38c578b240780d035d677ee139' },
  @{ src = 'main-v30.js';         new = 'f2596cb3012520f4f82b7c4f4a5dedbdf192f9d92fad0ba34c4bc8afe311478e' },
  @{ src = 'app-index-v46.html';  new = 'd7c04a7147af433b9f3d1cb8f6901658dca16df2bf9ba0a468227e2b06f85eb6' },
  @{ src = 'package-v3.1.13.json'; new = '444f7aa9047a0700e28177ec200d56c0c5862089f193ace06fc0c7eb84c68b43' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V3113-OK' } else { Write-Output 'STAGE-VERIFY-V3113-FAILED'; exit 2 }
