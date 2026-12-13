$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3115'
$expect = @{
  'src\surfacing-v30.js' = '3e84108064b94bda4df5f76abd11d831f2db296c481cc49c37d9f5f31b719e9c'
  'src\main-v32.js' = '02e55f5f59c524e8ab09644eea000f57ad16b5617740a135f2ff4fa37114da79'
  'app-index-v48.html' = '815b6e1d731fee1ac12986ddb5d12f19ed7e0d621e71b066a85430abd71467ca'
  'src\package-v3.1.15.json' = 'dc8d72c4420874bc985d830c405c2f33fdc7e2c66e8d442852e328d901956169'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V3115-OK'
