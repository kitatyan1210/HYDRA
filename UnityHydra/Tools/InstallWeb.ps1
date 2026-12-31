param([string]$Work=(Join-Path $env:TEMP 'HydraWebBay07'))
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
foreach($file in 'Web.wasm','Web.framework.js','Web.loader.js','Web.data'){
 if(!(Test-Path "$Work/Web/Build/$file")){throw "Missing $file"}
}
New-Item -ItemType Directory -Path "$root/Web" -Force | Out-Null
foreach($dir in 'Build','StreamingAssets'){
 Copy-Item -LiteralPath "$Work/Web/$dir" -Recurse -Destination "$root/Web" -Force
}
Copy-Item -LiteralPath "$root/Assets/Resources/hangar_background.png" -Destination "$root/Web/hangar.png" -Force
Copy-Item -LiteralPath "$PSScriptRoot/Browser.html" -Destination "$root/Web/index.html" -Force
