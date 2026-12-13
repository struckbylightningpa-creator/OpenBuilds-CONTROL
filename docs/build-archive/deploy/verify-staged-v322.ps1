# Stage verification for the v3.2.2 deploy set.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v322'
$expect = @{
  'src\main-v38.js' = '99f113544738a4fcca7135652baceb550a9fd1b7204057c85bf30f0c5a524085'
  'app-index-v54.html' = '15b8b45c8be50671989aa42edbe2faa3de271623b8bda798b4cd3c90d19959b2'
  'src\package-v3.2.2.json' = '153dfca367e975ebae073dbdb2f0af96523c282b3415073910099046b824b761'
  'src\surfacing-v34.js' = '70decbeb049cf0b930982e34a3c7355622858e1409b1ab3a30e4faf5908ac70e'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V322-OK'
