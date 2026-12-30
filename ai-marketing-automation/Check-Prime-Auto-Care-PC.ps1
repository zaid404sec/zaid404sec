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
$gpuInfo = Get-CimInstance Win32_VideoController
$gpu = $gpuInfo | Select-Object -ExpandProperty Name
$gpuRam = ($gpuInfo | Measure-Object -Property AdapterRAM -Maximum).Maximum
$gpuGB = if($gpuRam){[math]::Round($gpuRam / 1GB,1)}else{0}
Write-Host ("GPU: {0} | Reported video memory: {1} GB" -f ($gpu -join '; '),$gpuGB)
Write-Host ("CPU virtualization firmware enabled: {0}" -f $cpu.VirtualizationFirmwareEnabled)
$wsl = Get-Command wsl.exe -ErrorAction SilentlyContinue
if($wsl){
  $wslStatus = (& wsl.exe --status 2>$null | Out-String)
  if($LASTEXITCODE -eq 0){
    if($wslStatus -match 'Default Version:\\s*2'){Write-Host 'WSL2: installed and default version 2' -ForegroundColor Green}
    else{Write-Host 'WSL: installed; default WSL version 2 is not confirmed' -ForegroundColor Yellow}
  } else { Write-Host 'WSL: command exists but status could not be read' -ForegroundColor Yellow }
} else { Write-Host 'WSL2: NOT FOUND' -ForegroundColor Yellow }
foreach ($port in @(5678,11434)) {
  $busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  Write-Host ("Port {0}: {1}" -f $port, $(if($busy){"IN USE"}else{"available"}))
}
$docker = Get-Command docker -ErrorAction SilentlyContinue
if($docker){ $dockerServer = docker version --format '{{.Server.Version}}' 2>$null; if($LASTEXITCODE -eq 0 -and $dockerServer){Write-Host "Docker engine: $dockerServer" -ForegroundColor Green}else{Write-Host 'Docker engine: NOT READY (open Docker Desktop and wait for Engine Running)' -ForegroundColor Yellow} } else { Write-Host "Docker Desktop: NOT FOUND" -ForegroundColor Yellow }
$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if($ollama){ ollama --version; try { Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 4 | Out-Null; Write-Host "Ollama API: responding" } catch { Write-Host "Ollama API: not responding" -ForegroundColor Yellow } } else { Write-Host "Ollama: NOT FOUND" -ForegroundColor Yellow }
if($freeGB -lt 10){ Write-Host 'Disk warning: keep at least 10 GB free before installing local services and a model.' -ForegroundColor Yellow }
if($ramGB -lt 8){ Write-Host 'Recommendation: qwen2.5:1.5b (about 1 GB) only; performance may be limited.' -ForegroundColor Yellow }
elseif($ramGB -lt 16){ Write-Host 'Recommendation: qwen2.5:3b (about 2 GB) after Owner confirmation.' }
elseif($gpuGB -ge 8){ Write-Host 'Recommendation: qwen2.5:7b (about 4.7 GB) may be suitable; verify GPU driver support.' }
else { Write-Host 'Recommendation: qwen2.5:3b (about 2 GB) for CPU-first use; do not download until setup asks.' }
Write-Host "Read README-OWNER-SETUP.md for the next steps."
Read-Host "Press Enter to close"
