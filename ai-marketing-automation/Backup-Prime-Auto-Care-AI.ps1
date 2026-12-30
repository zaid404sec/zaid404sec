$ErrorActionPreference='Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)
if(-not (Test-Path ".env")){throw "Setup has not been run."}
$stamp=Get-Date -Format "yyyyMMdd-HHmmss"
$dest=Join-Path $Root "backups"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$target=Join-Path $dest "PAC-local-ai-$stamp"
New-Item -ItemType Directory -Force -Path $target | Out-Null
docker compose exec -T postgres pg_dump -U pac_automation -d n8n -Fc -f /tmp/pac-n8n.dump
if($LASTEXITCODE -ne 0){throw "n8n database backup failed."}
docker compose cp postgres:/tmp/pac-n8n.dump (Join-Path $target "n8n.dump")
if($LASTEXITCODE -ne 0){throw "Could not copy n8n database backup."}
docker compose cp n8n:/home/node/.n8n (Join-Path $target "n8n-config")
if($LASTEXITCODE -ne 0){throw "Could not copy n8n encryption/configuration store."}
Copy-Item ".env" (Join-Path $target ".env.SECRET-KEEP-PRIVATE")
Get-ChildItem $target -File -Recurse | Get-FileHash -Algorithm SHA256 | Format-Table -AutoSize
Write-Host "Backup created at $target. It contains secrets; keep it private and encrypted."
