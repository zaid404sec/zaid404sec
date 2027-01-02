$ErrorActionPreference='Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root
if(-not (Test-Path '.env')){throw 'Setup has not been run.'}
function Get-PacEnvValue([string]$Name) {
  $pattern='^'+[regex]::Escape($Name)+'='
  $line=Get-Content '.env' | Where-Object { $_ -match $pattern } | Select-Object -Last 1
  if($line){return $line.Substring($Name.Length+1)}
  return ''
}
$dbUser=Get-PacEnvValue 'POSTGRES_USER'
if(-not $dbUser){$dbUser='pac_automation'}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot=Join-Path $Root 'backups'
$tempRoot=Join-Path $env:TEMP ('PAC-AI-Backup-'+$stamp)
$payload=Join-Path $tempRoot 'payload'
$zip=Join-Path $tempRoot ('PAC-local-ai-'+$stamp+'.zip')
$encrypted=Join-Path $backupRoot ('PAC-local-ai-'+$stamp+'.pacbackup')
New-Item -ItemType Directory -Force -Path $payload,$backupRoot | Out-Null
try {
  if(-not (Get-Command docker -ErrorAction SilentlyContinue)){throw 'Docker CLI is not installed.'}
  docker info | Out-Null
  if($LASTEXITCODE -ne 0){throw 'Docker Desktop is not running.'}
  $running = @(docker compose ps --status running --services)
  if($LASTEXITCODE -ne 0 -or $running -notcontains 'postgres' -or $running -notcontains 'n8n'){
    throw 'Start local PostgreSQL and n8n before creating a backup.'
  }
  $agentDbExists = docker compose exec -T postgres psql -U $dbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='pac_agent_runtime'"
  if($LASTEXITCODE -ne 0 -or ($agentDbExists | Out-String).Trim() -ne '1'){
    throw 'The pac_agent_runtime database is not provisioned. Run setup/upgrade first.'
  }
  docker compose exec -T postgres pg_dump -U $dbUser -d n8n --no-owner --no-acl -Fc -f /tmp/pac-n8n.dump
  if($LASTEXITCODE -ne 0){throw 'n8n database backup failed.'}
  docker compose cp postgres:/tmp/pac-n8n.dump (Join-Path $payload 'n8n.dump')
  if($LASTEXITCODE -ne 0){throw 'Could not copy n8n database dump.'}
  docker compose exec -T postgres pg_dump -U $dbUser -d pac_agent_runtime --no-owner --no-acl -Fc -f /tmp/pac-agent-runtime.dump
  if($LASTEXITCODE -ne 0){throw 'pac_agent_runtime database backup failed.'}
  docker compose cp postgres:/tmp/pac-agent-runtime.dump (Join-Path $payload 'pac_agent_runtime.dump')
  if($LASTEXITCODE -ne 0){throw 'Could not copy agent runtime database dump.'}
  docker compose cp n8n:/home/node/.n8n (Join-Path $payload 'n8n-config')
  if($LASTEXITCODE -ne 0){throw 'Could not copy n8n configuration store.'}
  Copy-Item '.env' (Join-Path $payload '.env.SECRET-KEEP-PRIVATE')
  $hashes=@(Get-ChildItem $payload -File -Recurse -Force | ForEach-Object {
    [ordered]@{path=$_.FullName.Substring($payload.Length+1).Replace('\','/');sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash}
  })
  $manifest=[ordered]@{
    format_version=2
    created_at=(Get-Date).ToUniversalTime().ToString('o')
    environment='LOCAL_ONLY'
    databases=@('n8n','pac_agent_runtime')
    files=$hashes
    note='Contains local n8n state, isolated local AI worker state, n8n config and local .env. No canonical customer, invoice or production Supabase database is included. AES-256-CBC plus HMAC-SHA256 protected.'
  }
  $manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $payload 'manifest.json') -Encoding UTF8
  Compress-Archive -Path (Join-Path $payload '*') -DestinationPath $zip -CompressionLevel Optimal
  if($LASTEXITCODE -ne 0 -or -not (Test-Path $zip)){throw 'Backup archive compression failed.'}
  Import-Module (Join-Path $Root 'Backup-Crypto.psm1') -Force
  $secure1=Read-Host 'Create an encryption password (minimum 14 characters)' -AsSecureString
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
  if($password.Length -lt 14){throw 'Use an encryption password of at least 14 characters.'}
  if($password -ne $confirm){throw 'Backup passwords did not match.'}
  Protect-PacBackupArchive -InputPath $zip -OutputPath $encrypted -Password $password | Out-Null
  $hash=Get-FileHash -LiteralPath $encrypted -Algorithm SHA256
  Write-Host 'Encrypted LOCAL-ONLY AI backup created.' -ForegroundColor Green
  Write-Host ('File: '+$encrypted)
  Write-Host ('SHA-256: '+$hash.Hash)
  Write-Host 'Included databases: n8n and pac_agent_runtime; also included n8n configuration and local .env.'
  Write-Host 'No production Supabase business database or customer master is included.'
  Write-Host 'Plaintext staging files are deleted automatically. Keep the encrypted backup and password separately.'
} catch {
  if(Test-Path -LiteralPath $encrypted){Remove-Item -LiteralPath $encrypted -Force}
  throw
} finally {
  if(Test-Path $tempRoot){Remove-Item -LiteralPath $tempRoot -Recurse -Force}
  $password=$null;$confirm=$null
}
Read-Host 'Press Enter to close'
