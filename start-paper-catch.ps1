$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$python = Join-Path $backend ".venv\Scripts\python.exe"
$activate = Join-Path $backend ".venv\Scripts\Activate.ps1"

Write-Host "Starting Paper Catch..." -ForegroundColor Cyan

function Stop-PortProcess {
  param([int]$Port)

  $processIds = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique

  foreach ($processId in $processIds) {
    if ($processId -and $processId -ne 0) {
      $childProcesses = Get-CimInstance Win32_Process -Filter "Name = 'python.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -like "*parent_pid=$processId*" }

      foreach ($child in $childProcesses) {
        Write-Host "Stopping old reload child on port $Port, PID $($child.ProcessId) ..." -ForegroundColor Yellow
        Stop-Process -Id $child.ProcessId -Force -ErrorAction SilentlyContinue
      }

      Write-Host "Stopping old process on port $Port, PID $processId ..." -ForegroundColor Yellow
      Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
    }
  }
}

if (-not (Test-Path $python)) {
  Write-Host "Backend virtual environment was not found. Creating it now..." -ForegroundColor Yellow
  Push-Location $backend
  python -m venv .venv
  & $activate
  pip install -r requirements.txt
  Pop-Location
}

if (-not (Test-Path (Join-Path $frontend "node_modules"))) {
  Write-Host "Frontend dependencies were not found. Installing them now..." -ForegroundColor Yellow
  Push-Location $frontend
  npm install
  Pop-Location
}

Stop-PortProcess -Port 8000
Stop-PortProcess -Port 5173
Start-Sleep -Seconds 1

Write-Host "Launching backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoProfile",
  "-NoExit",
  "-Command",
  "Set-Location '$backend'; & '$activate'; uvicorn app.main:app --host 127.0.0.1 --port 8000"
)

Write-Host "Launching frontend on http://127.0.0.1:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList @(
  "-NoProfile",
  "-NoExit",
  "-Command",
  "Set-Location '$frontend'; npm run dev -- --host 127.0.0.1 --port 5173"
)

Write-Host "Opening browser..." -ForegroundColor Green
Start-Sleep -Seconds 5
Start-Process "http://127.0.0.1:5173"

Write-Host ""
Write-Host "Paper Catch is starting. Keep the backend and frontend windows open while using the app." -ForegroundColor Cyan
