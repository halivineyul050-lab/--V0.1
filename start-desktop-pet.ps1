$projectPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$escapedProject = [regex]::Escape($projectPath)

$alreadyRunning = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
  $_.CommandLine -and
  $_.CommandLine -match $escapedProject -and
  $_.CommandLine -match 'electron[\\/]main\.cjs'
} | Select-Object -First 1

if ($alreadyRunning) {
  exit 0
}

$outLog = Join-Path $projectPath "desktop-autostart.out.log"
$errLog = Join-Path $projectPath "desktop-autostart.err.log"

Start-Process `
  -FilePath "npm.cmd" `
  -ArgumentList @("run", "desktop:dev") `
  -WorkingDirectory $projectPath `
  -WindowStyle Hidden `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog
