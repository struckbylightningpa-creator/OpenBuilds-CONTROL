$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3117'
$expect = @{
  'src\surfacing-v32.js' = 'fbdbf6452fea950834d8e0ea1b2699322e64734a71a61982df9ca11d30b61075'
  'src\main-v34.js' = '1141831ecfe74c02780e277cab47ca4e55da2ac97e8591858294c587a10276d6'
  'app-index-v50.html' = '9e09de37e97797c5f47d14471d7aeeba6f8a460e357792f48af66deeb733b790'
  'src\package-v3.1.17.json' = '9e30b49b42e2c281eed2cf251e3aa47fa81f0d9f4ce6027b8fb93c6b92021ef3'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V3117-OK'
