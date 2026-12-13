$ErrorActionPreference = 'Stop'
$root = 'C:\Control-Test\OpenBuilds-CONTROL'
$stage = 'C:\Control-Test\_deploy-v203'
$expectIndex = 'cb8f7ef00f4bc9b12570680effcf07b935387f55209f767750effbe4f6767dff'
$expectPkg = '5ab48cc94d5077e91c103af1730d24aacff5a95d045de9d467c4d7e84ec1ceb3'

Write-Output '=== STAGED FILE CHECK ==='
$stageIndex = Join-Path $stage 'index.html'
$stagePkg = Join-Path $stage 'package.json'
if (-not (Test-Path -LiteralPath $stageIndex)) { throw 'staged index.html missing' }
if (-not (Test-Path -LiteralPath $stagePkg)) { throw 'staged package.json missing' }
$h1 = (Get-FileHash -LiteralPath $stageIndex -Algorithm SHA256).Hash.ToLower()
$h2 = (Get-FileHash -LiteralPath $stagePkg -Algorithm SHA256).Hash.ToLower()
Write-Output ("staged index hash={0}" -f $h1)
Write-Output ("staged package hash={0}" -f $h2)
if ($h1 -ne $expectIndex) { throw 'staged index hash mismatch - aborting' }
if ($h2 -ne $expectPkg) { throw 'staged package hash mismatch - aborting' }

Write-Output '=== BACKUP ==='
$dstIndex = Join-Path $root 'app\index.html'
$dstPkg = Join-Path $root 'package.json'
Copy-Item -LiteralPath $dstIndex -Destination ($dstIndex + '.pre-v203') -Force
Copy-Item -LiteralPath $dstPkg -Destination ($dstPkg + '.pre-v203') -Force
Write-Output ("backed up: {0}" -f ($dstIndex + '.pre-v203'))
Write-Output ("backed up: {0}" -f ($dstPkg + '.pre-v203'))

Write-Output '=== INSTALL ==='
Copy-Item -LiteralPath $stageIndex -Destination $dstIndex -Force
Copy-Item -LiteralPath $stagePkg -Destination $dstPkg -Force

Write-Output '=== VERIFY LANDED ==='
$v1 = (Get-FileHash -LiteralPath $dstIndex -Algorithm SHA256).Hash.ToLower()
$v2 = (Get-FileHash -LiteralPath $dstPkg -Algorithm SHA256).Hash.ToLower()
Write-Output ("landed index hash={0} match={1}" -f $v1, ($v1 -eq $expectIndex))
Write-Output ("landed package hash={0} match={1}" -f $v2, ($v2 -eq $expectPkg))
if ($v1 -ne $expectIndex) { throw 'landed index hash mismatch' }
if ($v2 -ne $expectPkg) { throw 'landed package hash mismatch' }
Write-Output 'DEPLOY-V203-OK'
