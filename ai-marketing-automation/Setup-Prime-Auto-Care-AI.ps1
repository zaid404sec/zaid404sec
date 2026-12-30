$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Write-Host "Prime Auto Care AI setup — free-first offline-demo" -ForegroundColor Cyan
Write-Host "This setup creates local worker state only. It does not connect to Supabase or send messages."

function New-PacSecret {
  $bytes = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return ([BitConverter]::ToString($bytes) -replace '-', '').ToLowerInvariant()
}
if (Test-Path '.env') {
  $script:envLines = @(Get-Content '.env')
  Write-Host "Existing .env found. Existing n8n database password and encryption key will be preserved." -ForegroundColor Yellow
} else {
  $script:envLines = @(
    'POSTGRES_USER=pac_automation',
    'POSTGRES_PASSWORD=' + (New-PacSecret),
    'PAC_AGENT_WORKER_PASSWORD=' + (New-PacSecret),
    'N8N_ENCRYPTION_KEY=' + (New-PacSecret),
    'N8N_PORT=5678',
    'PAC_BACKEND_MODE=offline-demo',
    'SUPABASE_URL=',
    'PAC_AGENT_WEBHOOK_URL=',
    'PAC_AGENT_WEBHOOK_TOKEN=',
    'OLLAMA_BASE_URL=http://host.docker.internal:11434'
  )
}
function Get-PacEnvValue([string]$Name) {
  $pattern = '^' + [regex]::Escape($Name) + '='
  $line = $script:envLines | Where-Object { $_ -match $pattern } | Select-Object -Last 1
  if ($line) { return $line.Substring($Name.Length + 1) }
  return ''
}
function Set-PacEnvValue([string]$Name,[string]$Value) {
  $pattern = '^' + [regex]::Escape($Name) + '='
  $script:envLines = @($script:envLines | Where-Object { $_ -notmatch $pattern })
  $script:envLines += ($Name + '=' + $Value)
}
foreach ($name in @('POSTGRES_PASSWORD','PAC_AGENT_WORKER_PASSWORD','N8N_ENCRYPTION_KEY')) {
  if (-not (Get-PacEnvValue $name)) { Set-PacEnvValue $name (New-PacSecret) }
}
if (-not (Get-PacEnvValue 'POSTGRES_USER')) { Set-PacEnvValue 'POSTGRES_USER' 'pac_automation' }
if (-not (Get-PacEnvValue 'N8N_PORT')) { Set-PacEnvValue 'N8N_PORT' '5678' }
if (-not (Get-PacEnvValue 'OLLAMA_BASE_URL')) { Set-PacEnvValue 'OLLAMA_BASE_URL' 'http://host.docker.internal:11434' }

$mode = Get-PacEnvValue 'PAC_BACKEND_MODE'
$webhook = Get-PacEnvValue 'PAC_AGENT_WEBHOOK_URL'
$token = Get-PacEnvValue 'PAC_AGENT_WEBHOOK_TOKEN'
$pairIsValid = ($mode -eq 'paired') -and
  ($webhook -match '^https://[a-z0-9-]+\.supabase\.co/functions/v1/agent-webhook$') -and
  ($token -match '^[a-fA-F0-9]{64}$')
if (-not $pairIsValid) {
  Set-PacEnvValue 'PAC_BACKEND_MODE' 'offline-demo'
  Set-PacEnvValue 'SUPABASE_URL' ''
  Set-PacEnvValue 'PAC_AGENT_WEBHOOK_URL' ''
  Set-PacEnvValue 'PAC_AGENT_WEBHOOK_TOKEN' ''
}
$script:envLines | Set-Content -Path '.env' -Encoding ascii
$localEnv = Get-Content '.env' -Raw
$backendMode = Get-PacEnvValue 'PAC_BACKEND_MODE'
$remoteUrl = Get-PacEnvValue 'SUPABASE_URL'
if ($backendMode -eq 'offline-demo' -and $remoteUrl) {
  throw 'offline-demo mode must have an empty SUPABASE_URL; no remote business data may be connected.'
}
if ($backendMode -notin @('offline-demo','paired')) {
  throw 'PAC_BACKEND_MODE must be offline-demo or a verified paired configuration.'
}

$wsl = Get-Command wsl.exe -ErrorAction SilentlyContinue
if ($wsl) {
  $wslStatus = (& wsl.exe --status 2>$null | Out-String)
  if ($LASTEXITCODE -eq 0 -and $wslStatus -match 'Default Version:\s*2') { Write-Host 'WSL2 readiness: confirmed.' }
  else { Write-Warning 'WSL2 default version 2 is not confirmed. Docker Desktop must report a healthy engine before setup continues.' }
} else { Write-Warning 'WSL2 was not detected. Docker Desktop may need WSL2 installation or an approved Hyper-V backend.' }
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker CLI is not available. Local services were not started.' }
docker info | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop engine is not ready. Local services were not started.' }

$ollamaReady = $false
$models = $null
if (Get-Command ollama -ErrorAction SilentlyContinue) {
  try { $models = Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 5; $ollamaReady = $true }
  catch { Write-Warning 'Ollama is installed but not responding. Local DB/n8n remain available; AI drafting is not ready.' }
} else {
  Write-Host 'Ollama is not installed. Setup will not install or download it; local AI drafting remains disabled.' -ForegroundColor Yellow
}
$osInfo = Get-CimInstance Win32_OperatingSystem
$mem = [math]::Round($osInfo.TotalVisibleMemorySize / 1MB,0)
$gpuInfo = Get-CimInstance Win32_VideoController | Where-Object { $_.AdapterRAM } | Sort-Object AdapterRAM -Descending | Select-Object -First 1
$gpuGB = if ($gpuInfo -and $gpuInfo.AdapterRAM) { [math]::Round($gpuInfo.AdapterRAM / 1GB,1) } else { 0 }
$freeGB = [math]::Round((Get-PSDrive -Name $env:SystemDrive.TrimEnd(':')).Free / 1GB,1)
if ($ollamaReady -and (-not $models.models -or $models.models.Count -eq 0)) {
  if ($mem -lt 8) { $suggest='qwen2.5:1.5b'; $modelGB=1.0 }
  elseif ($mem -lt 16) { $suggest='qwen2.5:3b'; $modelGB=2.0 }
  elseif ($gpuGB -ge 8) { $suggest='qwen2.5:7b'; $modelGB=4.7 }
  else { $suggest='qwen2.5:3b'; $modelGB=2.0 }
  $requiredFreeGB = $modelGB + 3
  Write-Host ("Detected RAM: {0} GB | reported GPU memory: {1} GB | free system disk: {2} GB" -f $mem,$gpuGB,$freeGB)
  Write-Host ("Suggested starter model: {0} | estimated download: about {1} GB | keep at least {2} GB free." -f $suggest,$modelGB,$requiredFreeGB) -ForegroundColor Yellow
  if ($freeGB -lt $requiredFreeGB) { throw "Not enough free disk space for the suggested model and runtime. Free at least $requiredFreeGB GB and retry." }
  Write-Host "Model downloads are optional and require a separate explicit YES."
  $answer = Read-Host "Download this model now? Type YES to approve"
  if ($answer -ceq "YES") { ollama pull $suggest; if ($LASTEXITCODE -ne 0) { throw "Ollama model download failed." } }
  else { Write-Host "Skipped model download. Core ERP remains unaffected; AI drafting stays unavailable." }
}

docker compose config | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Docker Compose configuration validation failed." }
docker compose pull
if ($LASTEXITCODE -ne 0) { throw "Could not download the pinned local images." }
docker compose up -d
if ($LASTEXITCODE -ne 0) { throw "Local services did not start. Existing named volumes were not deleted." }
Write-Host "Local PostgreSQL/n8n services started in $((Get-PacEnvValue 'PAC_BACKEND_MODE')) mode." -ForegroundColor Green
$workflowMarker = Join-Path $Root '.local-state/workflows-imported.txt'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $workflowMarker) | Out-Null
if (-not (Test-Path $workflowMarker)) {
  Write-Host "Waiting for local n8n health..."
  $ready = $false
  for ($attempt = 0; $attempt -lt 45; $attempt++) {
    try {
      $n8nPort = Get-PacEnvValue 'N8N_PORT'
      if (-not $n8nPort) { $n8nPort = '5678' }
      Invoke-RestMethod "http://127.0.0.1:$n8nPort/healthz" -TimeoutSec 3 | Out-Null
      $ready = $true
      break
    } catch { Start-Sleep -Seconds 2 }
  }
  if (-not $ready) { throw "n8n did not become healthy. Run Diagnose-Prime-Auto-Care-AI.bat." }
  Write-Host "Importing inactive workflow templates once..."
  docker compose exec -T n8n n8n import:workflow --separate --input=/opt/pac/workflows/
  if ($LASTEXITCODE -ne 0) { throw "Workflow import failed. Existing n8n state was preserved." }
  "Imported $(Get-Date -Format o)" | Set-Content -Path $workflowMarker -Encoding ascii
  Write-Host "Workflow templates imported and remain inactive. No customer message is sent." -ForegroundColor Green
} else { Write-Host "Workflow templates were already imported; local n8n edits were preserved." -ForegroundColor Yellow }
Write-Host "Pairing and production CRM remain unavailable until the real backend tables/functions are approved and deployed."
Read-Host "Press Enter to close"
