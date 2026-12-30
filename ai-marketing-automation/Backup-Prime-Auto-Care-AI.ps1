$ErrorActionPreference='Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
if(-not (Test-Path '.env')){throw 'Setup has not been run.'}
$envText=Get-Content '.env' -Raw
if($envText.Contains('https://jkjudmkqaebrgllemris.supabase.co')){throw 'This package is staging-only. Production backups are blocked by this local setup.'}
if(-not $envText.Contains('https://yhoontzxjndajxxyljxa.supabase.co')){throw 'The local .env is not pinned to isolated NOVA staging. Backup stopped.'}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot=Join-Path $Root 'backups'
$tempRoot=Join-Path $env:TEMP ('PAC-AI-Backup-'+$stamp)
$payload=Join-Path $tempRoot 'payload'
$zip=Join-Path $tempRoot ('PAC-local-ai-'+$stamp+'.zip')
$encrypted=Join-Path $backupRoot ('PAC-local-ai-'+$stamp+'.pacbackup')
New-Item -ItemType Directory -Force -Path $payload,$backupRoot | Out-Null
try {
  $running = docker compose ps --status running --services
  if($LASTEXITCODE -ne 0 -or $running -notcontains 'postgres' -or $running -notcontains 'n8n'){throw 'Start the local AI services before creating a backup.'}
  docker compose exec -T postgres pg_dump -U pac_automation -d n8n -Fc -f /tmp/pac-n8n.dump
  if($LASTEXITCODE -ne 0){throw 'n8n database backup failed.'}
  docker compose cp postgres:/tmp/pac-n8n.dump (Join-Path $payload 'n8n.dump')
  if($LASTEXITCODE -ne 0){throw 'Could not copy n8n database backup.'}
  docker compose cp n8n:/home/node/.n8n (Join-Path $payload 'n8n-config')
  if($LASTEXITCODE -ne 0){throw 'Could not copy n8n configuration store.'}
  Copy-Item '.env' (Join-Path $payload '.env.SECRET-KEEP-PRIVATE')
  $hashes=@(Get-ChildItem $payload -File -Recurse -Force | ForEach-Object {
    [ordered]@{path=$_.FullName.Substring($payload.Length+1).Replace('\','/');sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash}
  })
  $manifest=[ordered]@{format_version=1;created_at=(Get-Date).ToUniversalTime().ToString('o');environment='NOVA_STAGING';files=$hashes;note='Contains local n8n data and credentials. Encrypted with AES-256-CBC plus HMAC-SHA256.'}
  $manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $payload 'manifest.json') -Encoding UTF8
  Compress-Archive -Path (Join-Path $payload '*') -DestinationPath $zip -CompressionLevel Optimal
  if($LASTEXITCODE -ne 0 -or -not (Test-Path $zip)){throw 'Backup archive compression failed.'}
  Import-Module (Join-Path $Root 'Backup-Crypto.psm1') -Force
  $secure1=Read-Host 'Create an encryption password (minimum 14 characters; keep it safe for restore)' -AsSecureString
  $secure2=Read-Host 'Re-enter the encryption password' -AsSecureString
  $ptr1=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure1)
  $ptr2=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure2)
  try {
    $password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr1)
    $confirm=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr2)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr1)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr2)
    $secure1.Dispose();$secure2.Dispose()
  }
  if($password -ne $confirm){throw 'Backup passwords did not match.'}
  Protect-PacBackupArchive -InputPath $zip -OutputPath $encrypted -Password $password | Out-Null
  $hash=Get-FileHash -LiteralPath $encrypted -Algorithm SHA256
  Write-Host 'Encrypted local AI backup created.' -ForegroundColor Green
  Write-Host ('File: '+$encrypted)
  Write-Host ('SHA-256: '+$hash.Hash)
  Write-Host 'Plaintext staging files are deleted automatically. Keep the .pacbackup file and password in separate secure locations.'
} catch {
  if(Test-Path -LiteralPath $encrypted){Remove-Item -LiteralPath $encrypted -Force}
  throw
} finally {
  if(Test-Path $tempRoot){Remove-Item -LiteralPath $tempRoot -Recurse -Force}
}
Read-Host 'Press Enter to close'
