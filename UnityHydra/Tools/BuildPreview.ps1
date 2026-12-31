$ErrorActionPreference="Stop"
Set-Location (Split-Path $PSScriptRoot)
New-Item -ItemType Directory Build -Force | Out-Null
if (!(Test-Path Build/raylib.dll)) {
  if (!(Test-Path Tools/raylib.dll)) {throw 'Place the official raylib 5.5 Windows x64 MinGW DLL in Tools'}
  if ((Get-FileHash Tools/raylib.dll).Hash -ne "AD436EB2D26FBC8FFAFBE32326C154862C623C5F346BD62068AB80A12B841A40") {throw "Unexpected raylib build"}
  Copy-Item Tools/raylib.dll Build
}
Copy-Item Tools/Raylib-LICENSE.txt Build
Copy-Item Assets/Resources/District.bytes,Assets/Resources/Bay.png,Tools\metal.vert,Tools\metal.frag Build
$compiler="$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe"
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /out:Build\HYDRA.exe Tools\Ray.cs Tools\Preview.cs Assets\Scripts\Battle.cs Assets\Scripts\Presentation.cs
if ($LASTEXITCODE) {throw "Compilation failed"}
