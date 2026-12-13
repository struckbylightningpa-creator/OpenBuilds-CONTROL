# SBL CONTROL v3.1.9 staged verification -- READ ONLY.
# Confirms the six staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v319\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'websocket-v21.js';    new = '70fefdcd4ebb4fd130564eae603a2562c2d82bfea8b2a8b521dfccda8474af57' },
  @{ src = 'jog-v4.js';           new = '53aa9f1a716795f9f73c1d9e6026755bac7e8b054d7572dadde0be40d576733d' },
  @{ src = 'surfacing-v24.js';    new = 'c2e1d27b0b1de87be5d72e8f0b789cd8c9339477c81165e3beddd2fe44e3f31e' },
  @{ src = 'main-v26.js';         new = 'aa76e2b80734d8e9bbd5bc8c1f9a40cde01eee31aeac7553477ad3f158a38241' },
  @{ src = 'app-index-v42.html';  new = 'b5936dafe608aeaf8b4b2a5b3a9b71af743df5c94c9258c803520e52a9bad0aa' },
  @{ src = 'package-v3.1.9.json'; new = '1f064e40c375b4542a7e3b8584560b5d4b58c80a1a87867907ed80a98d00ee23' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V319-OK' } else { Write-Output 'STAGE-VERIFY-V319-FAILED'; exit 2 }
