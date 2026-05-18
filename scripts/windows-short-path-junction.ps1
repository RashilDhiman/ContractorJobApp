# Fixes Windows "Filename longer than 260 characters" during :app:buildCMake* (ninja).
# Run from PowerShell (no admin usually needed for a junction on the same volume):
#   cd "<path-to-ContractorJobApp>"
#   .\scripts\windows-short-path-junction.ps1
#
# Then always build Android from the short path:
#   cd $env:USERPROFILE\cjm-rn\android
#   .\gradlew.bat clean assembleRelease

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$linkPath = Join-Path $env:USERPROFILE 'cjm-rn'

if (Test-Path -LiteralPath $linkPath) {
  $item = Get-Item -LiteralPath $linkPath -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    cmd /c "rmdir `"$linkPath`""
  } else {
    throw "Path already exists and is not a junction (remove it manually): $linkPath"
  }
}

$null = cmd /c "mklink /J `"$linkPath`" `"$projectRoot`""
if (-not (Test-Path -LiteralPath (Join-Path $linkPath 'package.json'))) {
  throw "Junction created but package.json not visible at $linkPath - check permissions or path."
}

Write-Host ""
Write-Host "Junction: $linkPath -> $projectRoot"
Write-Host "Build release APK from the short path:"
Write-Host "  cd `"$linkPath\android`""
Write-Host "  .\gradlew.bat clean assembleRelease"
Write-Host ""
