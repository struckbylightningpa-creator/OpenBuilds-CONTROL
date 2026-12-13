# Read-only verification of the v3.1.7 staging folder:
# staged file hashes + whether CONTROL is currently running.
# Changes nothing on the laptop.
$ErrorActionPreference = 'Stop'
$stage = 'C:\Users\denni\scanwork\deploy-v317'

$expect = @(
  @{ path = 'src\surfacing.js'; hash = 'c4a6ceff0bfeace4e01577e050afe188f8b9e0e1a4ed5077f732818d07290195' },
  @{ path = 'src\main.js';      hash = '94cb5abb7ee30a0e3e0903290bd6c4fc8ec2c5b41fca9eafdaf30089a82c8356' },
  @{ path = 'index.html';       hash = '51be6c40b2037cd3a5ff7da882abfa4f497f2083bed93a648121d464d916c2d7' },
  @{ path = 'package.json';     hash = '99d3767b76fe7ab7e91a5335578437d9d34af4a8a0a7dc6d6b545b5a25b713fb' }
)

foreach ($e in $expect) {
  $p = Join-Path $stage $e.path
  if (-not (Test-Path -LiteralPath $p)) { Write-Output "STAGED_MISSING $($e.path)"; continue }
  $h = (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash.ToLower()
  if ($h -eq $e.hash) { Write-Output "STAGED_OK $($e.path)" } else { Write-Output "STAGED_HASH_MISMATCH $($e.path) = $h" }
}

$scriptPath = Join-Path $stage 'deploy-push-v317.ps1'
if (Test-Path -LiteralPath $scriptPath) { Write-Output 'DEPLOY_SCRIPT_PRESENT' } else { Write-Output 'DEPLOY_SCRIPT_MISSING' }

$procs = Get-Process -Name 'OpenBuildsCONTROL','electron' -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and $_.Path.StartsWith('C:\Control-Test\OpenBuilds-CONTROL') }
if ($procs) { Write-Output 'APP_RUNNING' } else { Write-Output 'APP_NOT_RUNNING' }
