# Stage verification for the v3.4.1 deploy set.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v341'
$expect = @{
  'src\main-v41.js' = 'd38a09a2f3d77249fb02fe3e6cdb91258bc868c103f1b4d7d8c6140a341aa625'
  'app-index-v57.html' = '15462f4999d456aad9796dcb62deec50096eefba2de2bbce4d5ee0600ca0cbb0'
  'src\package-v3.4.1.json' = '3473f35ec480cebbfb8689e5b0321e769bb244f10e0b58a0c1530d3ce93f3cf4'
  'src\surfacing-v37.js' = '4eaf2ce33f6fa08e117c37768414a4dae4a37297e8bf4e8a4d0f98b18bf86429'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V341-OK'
