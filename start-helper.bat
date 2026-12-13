@echo off
rem Starts the Rift Counter Planner helper from the source folder. It opens your browser by itself.
rem Most people should use RCP-Helper.exe from the Releases page instead.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
  pause
  exit /b 1
)
node helper\rcp-helper.js
pause
