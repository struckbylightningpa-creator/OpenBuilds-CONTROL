# Stage verification for the v3.5.5 deploy set.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v355'
$expect = @{
  'src\surfacing-v41.js' = '0bb226cdcf9fff2a2e37614affc7fc80bd95fe2b884e126d1868f58b43e372e8'
  'src\main-v47.js' = '1c440e866eda0f0642b0f7ebee0d0d034546ace439a07aabeef1894bef6629c2'
  'app-index-v63.html' = '5267b81a88f1c7205b7baeda98a86d2fdedae042f842c332d3d401e6654cbea0'
  'src\package-v3.5.5.json' = '2040962f5dc18c0777a04d2f46dacc5fd1b3efa7283c806ee9340bdd646f0cf5'
  'src\websocket-v23.js' = 'b2ca1409adbfec1932ba2ad90b9c6b9a7ef72bf0046747d6ec71ceb60a59182f'
  'src\keyboard-v4.js' = 'abe16d61fd90337b40ba3dc0d4e192ffceb9cc629a28873e759d4d74329e557b'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V355-OK'
