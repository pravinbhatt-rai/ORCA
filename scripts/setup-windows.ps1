param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
if ($env:OS -ne 'Windows_NT') { throw 'This setup script is for Windows.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node.js 22 or newer, then rerun.' }
$NodeMajor = [int]((node -p 'Number(process.versions.node.split(".")[0])').Trim())
if ($NodeMajor -lt 22) { throw "ORCA requires Node.js 22 or newer (found $(node --version))." }
if ($CheckOnly) { Write-Output "Windows setup preflight passed with Node $(node --version). Dependencies were not changed."; exit 0 }
Push-Location $Root
try {
  npm ci
  if ($env:ORCA_INSTALL_CHROMIUM -eq '1') { npx playwright install chromium }
} finally { Pop-Location }
Write-Output 'Dependencies installed. Run: node bin/orca.mjs start'
Write-Warning 'Windows setup is not yet verified on a supported Windows release.'
