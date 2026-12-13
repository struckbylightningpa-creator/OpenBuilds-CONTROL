$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v3116'
$expect = @{
  'src\surfacing-v31.js' = '122e13de3d5e918d5349be405311a039a2b3d52daa1eef30b0b29658649ab976'
  'src\main-v33.js' = '97ba36d0a4e432b8e913e285531c70a59c38dcb6ed831ecc8f15b31d5924169a'
  'app-index-v49.html' = '33ec59900c6fa453aceb5ef16c0d036d714330a48a7b74dd6bd201ffede02b37'
  'src\package-v3.1.16.json' = 'fb9982967226d2b30bc4e82eada2f6c55fc50c0d9140ba35451445f6ddb084b3'
}
foreach ($rel in $expect.Keys) {
  $p = Join-Path $stage $rel
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING $rel"; exit 1 }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -ne $expect[$rel]) { Write-Output "MISMATCH $rel $h"; exit 1 }
  Write-Output "OK $rel"
}
Write-Output 'STAGE-VERIFY-V3116-OK'
