# SBL CONTROL v3.1.12 staged verification -- READ ONLY.
# Confirms the five staged files exist with the expected
# SHA-256 hashes and reports whether electron is running.
# Changes nothing.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3112\src'

$proc = Get-Process electron -ErrorAction SilentlyContinue
if ($proc) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }

function HashOf($p) { (Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower() }

$files = @(
  @{ src = 'surfacing-v27.js';    new = 'c1e2abbdd7f64d9b74db7ca8699f5e49db2bc9fc8dc5da152bf24863612dddd0' },
  @{ src = 'index-v30.js';        new = 'fdf87482844cb41672e93f31a49fe27968899fcb0361d2f3bce2608525f957d7' },
  @{ src = 'main-v29.js';         new = 'db5ae4238a6eda179c4e21745cc7cec1a40f2d8d2ff3c395622e3e70256e0230' },
  @{ src = 'app-index-v45.html';  new = '6de7e0c92f7f873e06fbecda8054f1699bec620bc95b8ccc69988b1bb5761f9c' },
  @{ src = 'package-v3.1.12.json'; new = '48f2668abe08769fe5597a8f5f6bf58b663b8b62327223a401af701a536e34e0' }
)

$bad = 0
foreach ($f in $files) {
  $sp = Join-Path $stage $f.src
  if (-not (Test-Path -LiteralPath $sp)) { Write-Output "STAGED_MISSING $($f.src)"; $bad = 1; continue }
  $h = HashOf $sp
  if ($h -ne $f.new) { Write-Output "STAGED_HASH_MISMATCH $($f.src) $h"; $bad = 1; continue }
  Write-Output "STAGED_OK $($f.src) $h"
}
if ($bad -eq 0) { Write-Output 'STAGE-VERIFY-V3112-OK' } else { Write-Output 'STAGE-VERIFY-V3112-FAILED'; exit 2 }
