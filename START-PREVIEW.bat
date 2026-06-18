@echo off
cd /d "%~dp0"
start "AcreageSeptic Preview" cmd /k npx --yes serve . -l 8000
timeout /t 4 /nobreak >nul
start "" http://localhost:8000/index.html
