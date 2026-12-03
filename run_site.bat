@echo off
chcp 65001 > nul
cd /d "%~dp0"
title Fridge Recipe - local server

where node > nul 2> nul
if %errorlevel%==0 goto HAS_NODE

echo [1/3] Node.js is not installed. Installing Node.js LTS...
echo       If a Windows permission window appears, click "Yes".
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
set "PATH=%PATH%;C:\Program Files\nodejs"
where node > nul 2> nul
if %errorlevel%==0 goto HAS_NODE
echo.
echo Node.js install failed. Please install LTS from https://nodejs.org and run this file again.
pause
exit /b

:HAS_NODE
echo [2/3] Installing packages (first time only, 1-2 minutes)...
call npm install
if %errorlevel% neq 0 (
  echo npm install failed. Take a screenshot of this window and send it to Claude.
  pause
  exit /b
)

echo [3/3] Starting the site. Your browser will open http://localhost:3000 in a few seconds.
echo       To stop: close this window or press Ctrl+C.
start "" cmd /c "timeout /t 10 > nul & start http://localhost:3000"
call npm run dev
pause
