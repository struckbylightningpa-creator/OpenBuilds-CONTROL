# Stage verification for the v3.4.0 deploy set.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v340'
$expect = @{
  'src\main-v40.js' = '06aa5e1aebc9245c246cca4c498b93c01350c9bcf2ee8d17b730042f7d2f4c5e'
  'app-index-v56.html' = '0502b42c423d1ba69d0be2e3ea2b5dfa4fbad9bea00c77c8e3fca99d03a1489d'
  'src\package-v3.4.0.json' = '3583100a58b56fa0b2e28d0dd35fbf186d5e237e365f3966268b0d26bc8537ac'
  'src\surfacing-v36.js' = 'fc261766fde7bf65e433ac7ae82b791868fb94e08f19b49299b241214b49a429'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V340-OK'
