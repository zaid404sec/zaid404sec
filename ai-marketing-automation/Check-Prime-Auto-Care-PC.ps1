$ErrorActionPreference = 'Continue'
Write-Host "PRIME AUTO CARE - WINDOWS READINESS CHECK" -ForegroundColor Cyan
Write-Host "This check does not install software or change your PC."
$os = Get-CimInstance Win32_OperatingSystem
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$ramGB = [math]::Round($os.TotalVisibleMemorySize / 1MB, 1)
$freeGB = [math]::Round((Get-PSDrive -Name $env:SystemDrive.TrimEnd(':')).Free / 1GB, 1)
Write-Host ("Windows: {0} ({1}-bit)" -f $os.Caption, (Get-CimInstance Win32_OperatingSystem).OSArchitecture)
Write-Host ("RAM: {0} GB | Free system disk: {1} GB" -f $ramGB, $freeGB)
Write-Host ("CPU: {0}" -f $cpu.Name)
$gpu = Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name
Write-Host ("GPU: {0}" -f ($gpu -join '; '))
$virt = Get-CimInstance Win32_ComputerSystem
Write-Host ("Virtualization firmware enabled: {0}" -f $virt.HypervisorPresent)
foreach ($port in @(5678,11434)) {
  $busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  Write-Host ("Port {0}: {1}" -f $port, $(if($busy){"IN USE"}else{"available"}))
}
$docker = Get-Command docker -ErrorAction SilentlyContinue
if($docker){ docker version --format '{{.Server.Version}}' 2>$null | ForEach-Object { Write-Host "Docker engine: $_" } } else { Write-Host "Docker Desktop: NOT FOUND" -ForegroundColor Yellow }
$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if($ollama){ ollama --version; try { Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 4 | Out-Null; Write-Host "Ollama API: responding" } catch { Write-Host "Ollama API: not responding" -ForegroundColor Yellow } } else { Write-Host "Ollama: NOT FOUND" -ForegroundColor Yellow }
if($ramGB -lt 8){ Write-Host "Recommendation: local model use may be too limited; use a small model only." -ForegroundColor Yellow }
elseif($ramGB -lt 16){ Write-Host "Recommendation: start with a small 1B-3B quantized model after Owner confirmation." }
else { Write-Host "Recommendation: model choice depends on available GPU/CPU; do not download until setup asks." }
Write-Host "Read README-OWNER-SETUP.md for the next steps."
Read-Host "Press Enter to close"
