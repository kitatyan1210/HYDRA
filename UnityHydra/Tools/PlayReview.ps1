# Starts the opt-in build against the same local Django database as play.py.
$ErrorActionPreference='Stop'
$root=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$previous=$env:HYDRA_REVIEW
Push-Location $root
try {
 foreach($file in 'Web/Build/Web.wasm','Web/Build/Web.data','Web/index.html','dist/index.html'){
  if(!(Test-Path -LiteralPath ".local/quality07/release/$file")){throw "Missing $file. See docs/quality07/README.md"}
 }
 $env:HYDRA_REVIEW='1'
 Write-Output 'H.Y.D.R.A  http://127.0.0.1:8092/'
 python play.py runserver 127.0.0.1:8092 --noreload
} finally {
 $env:HYDRA_REVIEW=$previous
 Pop-Location
}
