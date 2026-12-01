@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || goto missing
where npm >nul 2>nul || goto missing
call npm install --no-audit --no-fund --include=dev --ignore-scripts=false
if errorlevel 1 goto failed
call npm test
if errorlevel 1 goto failed
call npm run build:setup
if errorlevel 1 goto failed
if not exist "dist\ShaDar-Browser-Setup-v0.6.5.exe" goto failed
echo.
echo Setup ready: dist\ShaDar-Browser-Setup-v0.6.5.exe
explorer "%~dp0dist"
pause
exit /b 0
:missing
echo Install Node.js LTS with npm: https://nodejs.org/
:failed
echo Build not completed. See errors above.
pause
exit /b 1
