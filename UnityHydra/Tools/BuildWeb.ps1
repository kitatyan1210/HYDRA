param(
 [string]$Editor='C:\Program Files\Unity\Hub\Editor\6000.7.1f1\Editor\Unity.exe',
 [string]$Work=(Join-Path $env:TEMP 'HydraWebBay07')
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
if(!(Test-Path -LiteralPath $Editor)){throw 'Install Unity 6000.7.1f1 with Web Build Support.'}
if([IO.Path]::GetFullPath($Work).StartsWith([IO.Path]::GetFullPath($root),[StringComparison]::OrdinalIgnoreCase)){throw 'Use a separate build directory.'}
New-Item -ItemType Directory -Path $Work -Force | Out-Null
foreach($dir in 'Assets','Packages','ProjectSettings'){
 if($dir -ne 'Assets' -and (Test-Path "$Work/$dir")){continue}
 Copy-Item -Recurse -Force -LiteralPath "$root/$dir" -Destination $Work
}
$mf="$Work/Packages/manifest.json"
[IO.File]::WriteAllText($mf,[IO.File]::ReadAllText($mf).Replace('17.0.4','17.7.0').Replace('1.11.2','6.7.0').Replace('3.1.3','6.7.0'))
$argsBuild="-batchmode -quit -accept-apiupdate -buildTarget WebGL -projectPath ""$Work"" -executeMethod WebRelease.Build -logFile ""$Work/build.log"""
$job=Start-Process $Editor -ArgumentList $argsBuild -WindowStyle Hidden -PassThru -Wait
if($job.ExitCode -or (Select-String 'Shader error|error CS' "$Work/build.log")){throw "See $Work/build.log"}
& "$PSScriptRoot/InstallWeb.ps1" -Work $Work
