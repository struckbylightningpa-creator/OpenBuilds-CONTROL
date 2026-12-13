$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3118'
$expect = @{
  'src\index-v31.js' = '224b0880ae615421fadeb0c471be85a05e6e9ca5bcc76e400e7edc05095cfbf7'
  'src\main-v35.js' = '628f15edc92c89d0d7adf71b466ae65f44a339a626f47dc3ff5ae183de7b7282'
  'app-index-v51.html' = '9ac349e4c76bc32b63b92b7a4742abe3bd580bc858f534e2fad5db1afe857796'
  'src\package-v3.1.18.json' = '22c5c73eb04b6889cefff0f06494762a53c0cda2af2ffb8b3cdf75d6707eb389'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V3118-OK'
