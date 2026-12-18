# Start AI Service, Backend, and Frontend together in separate PowerShell windows
$root = $PSScriptRoot

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\ai-service'; .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root'; npm --prefix backend run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root'; npm --prefix frontend run dev"

Write-Host "Started AI Service (:8000), Backend (:5000), and Frontend (:5173)."
