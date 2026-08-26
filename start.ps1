$nodeDir = "C:\Users\Litesh Nannaware\tools\nodejs\node-v20.18.0-win-x64"
$env:PATH = "$nodeDir;" + $env:PATH
Start-Process "http://localhost:5000"
& "$nodeDir\node.exe" server/index.js
