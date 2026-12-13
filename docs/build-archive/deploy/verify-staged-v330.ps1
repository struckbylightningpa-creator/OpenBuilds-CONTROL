# Stage verification for the v3.3.0 deploy set.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v330'
$expect = @{
  'src\main-v39.js' = 'f54dd311d8c03277e1bd13ab6043e0f8d362051df6c28880948159a8e4af135c'
  'app-index-v55.html' = '2a1eba077018411afdd642b959c5b3104f8d27d3314487deaa0341ff54872608'
  'src\package-v3.3.0.json' = 'f259db90c0460bd6370dc8ef8424c50437a7c594c772e217ccdb390658387d87'
  'src\surfacing-v35.js' = '594b58fea667e2305d550894e5b7c1b006f2d201f3c3a4913c86267ddadb7270'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V330-OK'
