# SBL CONTROL v3.1.11 staged verification -- READ ONLY.
# Confirms the four staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3111\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v26.js';    new = '4e52a6948eec7a9f0153b4b712ee5a83839d3023e3414b521ddf2070cf1e1144' },
  @{ src = 'main-v28.js';         new = 'fdd930d7caf075379f659800eaf072b585aae6cb54bb044a73faf8d04641d1e7' },
  @{ src = 'app-index-v44.html';  new = 'e76871b0cd4a0ca54fd158f07a4924b2418c26baeb150f3efd4f7abb3e7a92e4' },
  @{ src = 'package-v3.1.11.json'; new = 'd54281c993d89782d277ea4f99bc4273bc0d3d75408ab2b9bd252236d5df5953' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V3111-OK' } else { Write-Output 'STAGE-VERIFY-V3111-FAILED'; exit 2 }
