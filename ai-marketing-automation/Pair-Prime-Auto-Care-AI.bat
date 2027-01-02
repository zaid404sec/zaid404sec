@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Pair-Prime-Auto-Care-AI.ps1"
if errorlevel 1 (
  echo.
  echo Pairing failed. Run Diagnose-Prime-Auto-Care-AI.bat for details.
  pause
)
