$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)
if(Test-Path ".env"){ docker compose stop; if($LASTEXITCODE -ne 0){throw "Stop failed."} }
Write-Host "Prime Auto Care local containers stopped. Persistent data was kept." -ForegroundColor Green
