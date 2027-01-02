param([string]$BackupPath)
$ErrorActionPreference='Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
Import-Module (Join-Path $Root 'Backup-Crypto.psm1') -Force
if(-not $BackupPath){$BackupPath=Read-Host 'Enter the full path to the .pacbackup file'}
if(-not (Test-Path -LiteralPath $BackupPath -PathType Leaf)){throw 'The encrypted .pacbackup file was not found.'}
$secure=Read-Host 'Backup encryption password' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try{$password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr);$secure.Dispose()}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$tempRoot=Join-Path $env:TEMP ('PAC-AI-Restore-'+$stamp)
$zip=Join-Path $tempRoot 'backup.zip'
$payload=Join-Path $tempRoot 'payload'
New-Item -ItemType Directory -Force -Path $payload | Out-Null
try {
  Unprotect-PacBackupArchive -InputPath $BackupPath -OutputPath $zip -Password $password | Out-Null
  Expand-Archive -LiteralPath $zip -DestinationPath $payload -Force
  $manifestPath=Join-Path $payload 'manifest.json'
  if(-not (Test-Path $manifestPath)){throw 'Backup manifest is missing.'}
  $manifest=Get-Content $manifestPath -Raw | ConvertFrom-Json
  if($manifest.format_version -ne 2 -or $manifest.environment -ne 'LOCAL_ONLY'){throw 'Only version 2 LOCAL_ONLY backup archives are supported.'}
  if(@($manifest.databases).Count -ne 2 -or @($manifest.databases) -notcontains 'n8n' -or @($manifest.databases) -notcontains 'pac_agent_runtime'){
    throw 'Backup does not contain both local databases.'
  }
  $payloadRoot=(Resolve-Path $payload).Path
  foreach($entry in $manifest.files){
    $filePath=Join-Path $payload ($entry.path.Replace('/',[System.IO.Path]::DirectorySeparatorChar))
    $resolved=[System.IO.Path]::GetFullPath($filePath)
    if(-not $resolved.StartsWith($payloadRoot,[System.StringComparison]::OrdinalIgnoreCase)){throw 'Backup manifest contains a path outside the restore folder.'}
    if(-not (Test-Path -LiteralPath $resolved -PathType Leaf)){throw ('Backup file is missing: '+$entry.path)}
    $actual=(Get-FileHash -LiteralPath $resolved -Algorithm SHA256).Hash
    if($actual -ne $entry.sha256){throw ('Backup file integrity check failed: '+$entry.path)}
  }
  $envBackup=Join-Path $payload '.env.SECRET-KEEP-PRIVATE'
  $n8nDump=Join-Path $payload 'n8n.dump'
  $agentDump=Join-Path $payload 'pac_agent_runtime.dump'
  $config=Join-Path $payload 'n8n-config'
  if(-not (Test-Path $envBackup) -or -not (Test-Path $n8nDump) -or -not (Test-Path $agentDump) -or -not (Test-Path $config -PathType Container)){
    throw 'Backup must include both database dumps, n8n configuration and local .env.'
  }
  $backupEnv=Get-Content $envBackup -Raw
  if($backupEnv -match 'https://jkjudmkqaebrgllemris\.supabase\.co|https://yhoontzxjndajxxyljxa\.supabase\.co'){
    throw 'A remote Supabase URL is present in the encrypted local environment. Automatic restore is blocked for review.'
  }
  if(-not (Get-Command docker -ErrorAction SilentlyContinue)){throw 'Docker CLI is not installed.'}
  docker info | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Docker Desktop is not running.'}
  Write-Host 'WARNING: Restore replaces local n8n and pac_agent_runtime DBs, n8n configuration and .env. It does not restore or modify production Supabase.' -ForegroundColor Yellow
  Write-Host 'A fresh encrypted backup of the current local volume is recommended before replacing it.'
  $confirm=Read-Host 'Type RESTORE to continue'
  if($confirm -cne 'RESTORE'){throw 'Restore cancelled.'}
  docker compose stop
  if($LASTEXITCODE -ne 0){throw 'Could not stop current local containers.'}
  Copy-Item -LiteralPath $envBackup -Destination (Join-Path $Root '.env') -Force
  docker compose up -d postgres
  if($LASTEXITCODE -ne 0){throw 'Could not start local PostgreSQL for restore.'}
  $ready=$false
  for($attempt=0;$attempt -lt 45;$attempt++){
    docker compose exec -T postgres pg_isready -U pac_automation -d n8n | Out-Null
    if($LASTEXITCODE -eq 0){$ready=$true;break}
    Start-Sleep -Seconds 2
  }
  if(-not $ready){throw 'PostgreSQL did not become ready for restore.'}
  docker compose run --rm --no-deps agent-db-migrate
  if($LASTEXITCODE -ne 0){throw 'Local worker DB bootstrap/upgrade failed before restore.'}
  docker compose cp $n8nDump postgres:/tmp/pac-n8n.restore.dump
  if($LASTEXITCODE -ne 0){throw 'Could not copy n8n database dump.'}
  docker compose exec -T postgres pg_restore -U pac_automation -d n8n --clean --if-exists --no-owner --no-acl /tmp/pac-n8n.restore.dump
  if($LASTEXITCODE -ne 0){throw 'n8n database restore failed.'}
  docker compose cp $agentDump postgres:/tmp/pac-agent-runtime.restore.dump
  if($LASTEXITCODE -ne 0){throw 'Could not copy agent database dump.'}
  docker compose exec -T postgres pg_restore -U pac_automation -d pac_agent_runtime --clean --if-exists --no-owner --no-acl /tmp/pac-agent-runtime.restore.dump
  if($LASTEXITCODE -ne 0){throw 'pac_agent_runtime database restore failed.'}
  # Reapply global worker role and object grants after restoring a single-database dump.
  docker compose run --rm --no-deps agent-db-migrate
  if($LASTEXITCODE -ne 0){throw 'Worker role or privilege revalidation failed after restore.'}
  $configPath=(Resolve-Path $config).Path
  docker compose run --rm --no-deps -v "${configPath}:/restore:ro" n8n sh -c 'find /home/node/.n8n -mindepth 1 -maxdepth 1 -exec rm -rf {} +; cp -a /restore/. /home/node/.n8n/'
  if($LASTEXITCODE -ne 0){throw 'n8n configuration restore failed.'}
  docker compose stop
  if($LASTEXITCODE -ne 0){throw 'Restore finished but local services could not be stopped.'}
  Write-Host 'Both local databases and n8n configuration were restored. Services remain stopped.' -ForegroundColor Green
  Write-Host 'Verify local backend mode/credentials and workflow inactive state before starting automation.'
} finally {
  try { docker compose stop | Out-Null } catch { }
  if(Test-Path $tempRoot){Remove-Item -LiteralPath $tempRoot -Recurse -Force}
  $password=$null
}
Read-Host 'Press Enter to close'
