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
  if($manifest.format_version -ne 1 -or $manifest.environment -ne 'NOVA_STAGING'){throw 'Backup format or environment is not supported by this staging-only restore tool.'}
  foreach($entry in $manifest.files){
    $filePath=Join-Path $payload ($entry.path.Replace('/',[System.IO.Path]::DirectorySeparatorChar))
    if(-not (Test-Path -LiteralPath $filePath -PathType Leaf)){throw ('Backup file is missing: '+$entry.path)}
    $actual=(Get-FileHash -LiteralPath $filePath -Algorithm SHA256).Hash
    if($actual -ne $entry.sha256){throw ('Backup file integrity check failed: '+$entry.path)}
  }
  $envBackup=Join-Path $payload '.env.SECRET-KEEP-PRIVATE'
  $dump=Join-Path $payload 'n8n.dump'
  $config=Join-Path $payload 'n8n-config'
  if(-not (Test-Path $envBackup) -or -not (Test-Path $dump) -or -not (Test-Path $config -PathType Container)){throw 'Backup is missing the local environment, n8n database dump, or n8n configuration.'}
  $backupEnv=Get-Content $envBackup -Raw
  if($backupEnv.Contains('https://jkjudmkqaebrgllemris.supabase.co') -or -not $backupEnv.Contains('https://yhoontzxjndajxxyljxa.supabase.co')){throw 'The backup does not target isolated NOVA staging. Production restore is blocked.'}
  Write-Host 'WARNING: Restore replaces the local n8n database, n8n configuration volume and .env file.' -ForegroundColor Yellow
  Write-Host 'The restored n8n workflows may retain their previous active/inactive states. No services will be left running after restore.'
  $confirm=Read-Host 'Type RESTORE to continue'
  if($confirm -cne 'RESTORE'){throw 'Restore cancelled.'}
  if(Test-Path '.env'){
    docker compose stop
    if($LASTEXITCODE -ne 0){throw 'Could not stop the current local containers.'}
  }
  Copy-Item -LiteralPath $envBackup -Destination (Join-Path $Root '.env') -Force
  docker compose up -d postgres
  if($LASTEXITCODE -ne 0){throw 'Could not start the local PostgreSQL container for restore.'}
  $ready=$false
  for($attempt=0;$attempt -lt 45;$attempt++){
    docker compose exec -T postgres pg_isready -U pac_automation -d n8n | Out-Null
    if($LASTEXITCODE -eq 0){$ready=$true;break}
    Start-Sleep -Seconds 2
  }
  if(-not $ready){throw 'PostgreSQL did not become ready for restore.'}
  docker compose cp $dump postgres:/tmp/pac-n8n.restore.dump
  if($LASTEXITCODE -ne 0){throw 'Could not copy the database dump into PostgreSQL.'}
  docker compose exec -T postgres pg_restore -U pac_automation -d n8n --clean --if-exists /tmp/pac-n8n.restore.dump
  if($LASTEXITCODE -ne 0){throw 'PostgreSQL restore failed. Keep services stopped and inspect diagnostics.'}
  $configPath=(Resolve-Path $config).Path
  docker compose run --rm --no-deps -v "${configPath}:/restore:ro" n8n sh -c 'find /home/node/.n8n -mindepth 1 -maxdepth 1 -exec rm -rf {} +; cp -a /restore/. /home/node/.n8n/'
  if($LASTEXITCODE -ne 0){throw 'n8n configuration restore failed.'}
  docker compose stop
  if($LASTEXITCODE -ne 0){throw 'Restore finished but local services could not be stopped.'}
  Write-Host 'Restore completed and verified. Local services remain stopped. Review n8n workflow activation before using Start.' -ForegroundColor Green
} finally {
  if(Test-Path $tempRoot){Remove-Item -LiteralPath $tempRoot -Recurse -Force}
}
Read-Host 'Press Enter to close'
