@echo off
cd /d "%~dp0"
call npm install --save-dev electron@latest --no-audit --no-fund
pause
