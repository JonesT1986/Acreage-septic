$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
Start-Process "http://localhost:8000/index.html"
py -m http.server 8000
