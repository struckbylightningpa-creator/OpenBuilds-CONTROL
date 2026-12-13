$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v320'
$expect = @{
  'src\index-v32.js' = 'f6f6db495bcb16627481492465a07fea4accb3795440874aaf08b9302b2ba1d3'
  'src\sbl-updater-v1.js' = '969550834e926c802f467dd6c33b9a43a82de145708728c7186a3f454c64cab5'
  'src\update-v1.html' = '6a4d6b4b902c51fcd1f58d8092b6fd085cc575d30a3452030fd8c60064b093d4'
  'src\main-v36.js' = 'e3c1e5427c24225fa9a11f979f6085173e7c7b02eaff81d3e6618e80bc92b4fa'
  'app-index-v52.html' = '5bae2e4e9d5fb6b5bdc223c81ab49e869d813fbcc00d35444a2cb97c9ba3a44e'
  'src\package-v3.2.0.json' = '51c71f3c163432694156ade826e604fe3ca3cac919a9ff01f24548daf9cc3d78'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V320-OK'
