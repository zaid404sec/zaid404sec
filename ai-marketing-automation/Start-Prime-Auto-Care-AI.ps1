$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)
if(-not (Test-Path ".env")){throw "Run Setup-Prime-Auto-Care-AI.ps1 first."}
if(-not (Get-Command docker -ErrorAction SilentlyContinue)){throw "Docker Desktop is not installed."}
try{Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 4 | Out-Null}catch{throw "Ollama is not running. Start Ollama from Windows Start and retry."}
docker compose up -d
if($LASTEXITCODE -ne 0){throw "Could not start local automation. Run Diagnose-Prime-Auto-Care-AI.ps1."}
Write-Host "n8n started at http://localhost:5678. Check Status before enabling workflows." -ForegroundColor Green
