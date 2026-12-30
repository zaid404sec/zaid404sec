Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)
Write-Host "PRIME AUTO CARE LOCAL AI STATUS" -ForegroundColor Cyan
if(Test-Path ".env"){docker compose ps}else{Write-Host "Not set up yet. Run Setup-Prime-Auto-Care-AI.ps1."}
try{$x=Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 3;Write-Host ("Ollama: ONLINE; installed models: {0}" -f @($x.models).Count)}catch{Write-Host "Ollama: OFFLINE"}
try{$r=Invoke-WebRequest http://127.0.0.1:5678/healthz -TimeoutSec 3;Write-Host ("n8n: HTTP {0}" -f [int]$r.StatusCode)}catch{Write-Host "n8n: OFFLINE"}
