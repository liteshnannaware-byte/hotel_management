@echo off
title SARKAR HOTEL - Clean Database Reset
echo ========================================================
echo   🧹 RESETTING SARKAR HOTEL DATA TO FRESH STATE
echo ========================================================
set PATH=C:\Users\Litesh Nannaware\tools\nodejs\node-v20.18.0-win-x64;%PATH%
node server/reset_data.js
pause
