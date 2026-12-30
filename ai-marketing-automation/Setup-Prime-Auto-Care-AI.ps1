$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Write-Host "Prime Auto Care AI setup" -ForegroundColor Cyan
Write-Host "This creates local n8n storage and secrets. It does not change Supabase or send messages."
if(-not (Get-Command docker -ErrorAction SilentlyContinue)){ throw "Docker Desktop is not installed. Install it from https://www.docker.com/products/docker-desktop/ then restart Windows." }
try { docker info | Out-Null } catch { throw "Docker Desktop is installed but its engine is not ready. Open Docker Desktop and wait for Engine Running." }
if(-not (Get-Command ollama -ErrorAction SilentlyContinue)){ throw "Ollama is not installed. Install it from https://ollama.com/download/windows and reopen this setup." }
try { Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 5 | Out-Null } catch { throw "Ollama is installed but its local API is not responding. Start Ollama and retry." }
if(Test-Path ".env"){ Write-Host "Existing .env found. Existing secrets will be preserved." -ForegroundColor Yellow }
else {
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $bytesA = New-Object byte[] 32
  $bytesB = New-Object byte[] 32
  $rng.GetBytes($bytesA)
  $rng.GetBytes($bytesB)
  $postgres = ([BitConverter]::ToString($bytesA) -replace '-', '').ToLowerInvariant()
  $encryption = ([BitConverter]::ToString($bytesB) -replace '-', '').ToLowerInvariant()
  $rng.Dispose()
  @"
POSTGRES_USER=pac_automation
POSTGRES_PASSWORD=$postgres
N8N_ENCRYPTION_KEY=$encryption
N8N_PORT=5678
SUPABASE_URL=https://yhoontzxjndajxxyljxa.supabase.co
PAC_AGENT_WEBHOOK_URL=https://yhoontzxjndajxxyljxa.supabase.co/functions/v1/agent-webhook
PAC_AGENT_WEBHOOK_TOKEN=
OLLAMA_BASE_URL=http://host.docker.internal:11434
"@ | Set-Content -Path ".env" -Encoding ascii
}
$localEnv = Get-Content '.env' -Raw
if ($localEnv.Contains('https://jkjudmkqaebrgllemris.supabase.co')) { throw 'This local setup is staging-only and will not start against the production Supabase project.' }
if (-not $localEnv.Contains('SUPABASE_URL=https://yhoontzxjndajxxyljxa.supabase.co') -or -not $localEnv.Contains('PAC_AGENT_WEBHOOK_URL=https://yhoontzxjndajxxyljxa.supabase.co/functions/v1/agent-webhook')) { throw 'Local .env must point to the isolated NOVA staging project. Restore from .env.example and retry.' }
$mem = [math]::Round((Get-CimInstance Win32_OperatingSystem).TotalVisibleMemorySize / 1MB,0)
$models = Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 5
if(-not $models.models -or $models.models.Count -eq 0){
  $suggest = if($mem -lt 8){"qwen2.5:1.5b"}elseif($mem -lt 16){"qwen2.5:3b"}else{"qwen2.5:7b"}
  Write-Host "Suggested starter model: $suggest (download size varies). No model is downloaded automatically." -ForegroundColor Yellow
  $answer = Read-Host "Download this model now? Type YES to approve"
  if($answer -ceq "YES"){ ollama pull $suggest; if($LASTEXITCODE -ne 0){throw "Ollama model download failed."} }
  else { Write-Host "Skipped model download. Core app remains unaffected; AI drafting stays unavailable." }
}
docker compose config | Out-Null
if($LASTEXITCODE -ne 0){throw "Docker Compose configuration validation failed."}
docker compose pull
if($LASTEXITCODE -ne 0){throw "Could not download the pinned n8n/Postgres images."}
docker compose up -d
if($LASTEXITCODE -ne 0){throw "Docker services did not start. Run Diagnose-Prime-Auto-Care-AI.ps1."}
Write-Host "Local services started. Complete n8n first-run Owner account at http://localhost:5678." -ForegroundColor Green
$workflowMarker = Join-Path $Root '.local-state/workflows-imported.txt'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $workflowMarker) | Out-Null
if (-not (Test-Path $workflowMarker)) {
  Write-Host "Waiting for the local n8n service to become ready..." -ForegroundColor Cyan
  $ready = $false
  for ($attempt = 0; $attempt -lt 45; $attempt++) {
    try {
      $n8nPort = '5678'
      $portLine = Get-Content '.env' | Where-Object { $_ -match '^N8N_PORT=' } | Select-Object -First 1
      if ($portLine) { $n8nPort = $portLine.Split('=',2)[1].Trim() }
      Invoke-RestMethod "http://127.0.0.1:$n8nPort/healthz" -TimeoutSec 3 | Out-Null
      $ready = $true
      break
    } catch { Start-Sleep -Seconds 2 }
  }
  if (-not $ready) { throw "n8n did not become healthy. Run Diagnose-Prime-Auto-Care-AI.bat and retry." }
  Write-Host "Importing the included inactive Prime Auto Care workflows..." -ForegroundColor Cyan
  docker compose exec -T n8n n8n import:workflow --separate --input=/opt/pac/workflows/
  if ($LASTEXITCODE -ne 0) { throw "Workflow import failed. Existing n8n data was preserved; run Diagnose-Prime-Auto-Care-AI.bat." }
  "Imported $(Get-Date -Format o)" | Set-Content -Path $workflowMarker -Encoding ascii
  Write-Host "Included workflows imported. They remain inactive and no customer messages are sent." -ForegroundColor Green
} else {
  Write-Host "Workflows were already imported on this PC. Existing n8n edits were preserved." -ForegroundColor Yellow
}
Write-Host "Backend pairing is not enabled until the secure Owner pairing step is completed. No customer messages are sent."
Read-Host "Press Enter to close"
