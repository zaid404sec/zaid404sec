@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Diagnose-Prime-Auto-Care-AI.ps1"
if errorlevel 1 (
  echo.
  echo The action reported a problem. Read the message above or run Diagnose-Prime-Auto-Care-AI.bat.
  pause
)
endlocal
