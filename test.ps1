$nodeDir = "C:\Users\Litesh Nannaware\tools\nodejs\node-v20.18.0-win-x64"
$env:PATH = "$nodeDir;" + $env:PATH
& "$nodeDir\node.exe" server/test_system.js
