$ErrorActionPreference='Continue'
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)
Write-Host "PRIME AUTO CARE DIAGNOSTICS" -ForegroundColor Cyan
if(-not (Test-Path ".env")){Write-Host "Setup file .env is missing. Run setup first.";exit 1}
docker version
docker compose config
docker compose ps
docker compose logs --tail 80 n8n
try{Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 4 | ConvertTo-Json -Depth 4}catch{Write-Host "Ollama API unavailable: $($_.Exception.Message)"}
Write-Host "No secrets are printed by this diagnostic."
Read-Host "Press Enter to close"
