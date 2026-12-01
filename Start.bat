@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js LTS is required. Install it from https://nodejs.org/ and restart this file.
 pause
 exit /b 1
)
if not exist "node_modules\electron\dist\electron.exe" goto install
if not exist "node_modules\@ghostery\adblocker\package.json" goto install
if not exist "node_modules\qrcode\package.json" goto install
goto launch
:install
(
 echo Installing Electron and dependencies. Internet required for first launch.
 call npm install --no-audit --no-fund
 if errorlevel 1 goto failed
)
:launch
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo Browser failed to start. Please send this console output.
pause
exit /b 1
