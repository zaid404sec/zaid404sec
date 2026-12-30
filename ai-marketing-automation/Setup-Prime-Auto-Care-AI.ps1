$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Write-Host "Prime Auto Care AI setup" -ForegroundColor Cyan
Write-Host "This creates local n8n storage and secrets. It does not change Supabase or send messages."
$wsl = Get-Command wsl.exe -ErrorAction SilentlyContinue
if($wsl){ $wslStatus = (& wsl.exe --status 2>$null | Out-String); if($LASTEXITCODE -eq 0 -and $wslStatus -match 'Default Version:\\s*2'){ Write-Host 'WSL2 readiness: confirmed.' } else { Write-Warning 'WSL2 default version 2 is not confirmed. Docker Desktop must still report a healthy engine before setup continues.' } }
else { Write-Warning 'WSL2 was not detected. Docker Desktop may need WSL2 installation or an approved Hyper-V backend.' }
if(-not (Get-Command docker -ErrorAction SilentlyContinue)){ throw "Docker Desktop is not installed. Install it from https://www.docker.com/products/docker-desktop/ then restart Windows." }
docker info | Out-Null
if($LASTEXITCODE -ne 0){ throw "Docker Desktop is installed but its engine is not ready. Open Docker Desktop and wait for Engine Running." }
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
$osInfo = Get-CimInstance Win32_OperatingSystem
$mem = [math]::Round($osInfo.TotalVisibleMemorySize / 1MB,0)
$gpuInfo = Get-CimInstance Win32_VideoController | Where-Object { $_.AdapterRAM } | Sort-Object AdapterRAM -Descending | Select-Object -First 1
$gpuGB = if($gpuInfo -and $gpuInfo.AdapterRAM){[math]::Round($gpuInfo.AdapterRAM / 1GB,1)}else{0}
$freeGB = [math]::Round((Get-PSDrive -Name $env:SystemDrive.TrimEnd(':')).Free / 1GB,1)
$models = Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 5
if(-not $models.models -or $models.models.Count -eq 0){
  if($mem -lt 8){$suggest='qwen2.5:1.5b';$modelGB=1.0}
  elseif($mem -lt 16){$suggest='qwen2.5:3b';$modelGB=2.0}
  elseif($gpuGB -ge 8){$suggest='qwen2.5:7b';$modelGB=4.7}
  else{$suggest='qwen2.5:3b';$modelGB=2.0}
  $requiredFreeGB = $modelGB + 3
  Write-Host ("Detected RAM: {0} GB | reported GPU memory: {1} GB | free system disk: {2} GB" -f $mem,$gpuGB,$freeGB)
  Write-Host ("Suggested starter model: {0} | estimated download: about {1} GB | keep at least {2} GB free." -f $suggest,$modelGB,$requiredFreeGB) -ForegroundColor Yellow
  if($freeGB -lt $requiredFreeGB){throw "Not enough free disk space for the suggested model and runtime. Free at least $requiredFreeGB GB and retry."}
  Write-Host "The size is an estimate; Ollama shows the actual download progress. No model is downloaded automatically."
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
