@echo off
title SARKAR HOTEL - Restaurant Management & POS
echo ========================================================
echo   👑 STARTING SARKAR HOTEL RESTAURANT MANAGEMENT POS
echo ========================================================
set PATH=C:\Users\Litesh Nannaware\tools\nodejs\node-v20.18.0-win-x64;%PATH%
echo [1/2] Starting Backend & Client Web Server on Port 5000...
start http://localhost:5000
node server/index.js
pause
