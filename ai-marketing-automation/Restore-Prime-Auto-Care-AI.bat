@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Restore-Prime-Auto-Care-AI.ps1" %*
if errorlevel 1 pause
