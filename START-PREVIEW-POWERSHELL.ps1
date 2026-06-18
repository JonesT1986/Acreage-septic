Set-Location $PSScriptRoot
Start-Process powershell -ArgumentList '-NoExit','-Command','npx --yes serve . -l 8000' -WorkingDirectory $PSScriptRoot
Start-Sleep -Seconds 4
Start-Process 'http://localhost:8000/index.html'
