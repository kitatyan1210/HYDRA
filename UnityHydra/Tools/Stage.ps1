param([ValidateSet('Windows','WebGL')] [string]$Target='Windows',
      [string]$Work=(Join-Path $env:TEMP ("Hydra-$Target-"+[guid]::NewGuid())))
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$web=$Target -eq 'WebGL'
$version=if($web){'6000.7.1f1'}else{'6000.0.85f2'}
$editor="C:\Program Files\Unity\Hub\Editor\$version\Editor\Unity.exe"
if(!(Test-Path $editor)){throw "Missing $version"}
if(Test-Path $Work){throw 'Choose an unused staging path'}
$Work=(New-Item -ItemType Directory -Path $Work).FullName
Write-Output $Work
foreach($dir in 'Assets','Packages','ProjectSettings'){
 Copy-Item -LiteralPath "$root/$dir" -Destination $Work -Recurse
}
# These optional Editor AI packages are not used by the player.
$mf="$Work/Packages/manifest.json"
$manifest=Get-Content -Raw $mf | ConvertFrom-Json
foreach($package in 'com.unity.ai.assistant','com.unity.ai.inference'){
 $manifest.dependencies.PSObject.Properties.Remove($package)
}
[IO.File]::WriteAllText($mf,($manifest | ConvertTo-Json))
$method='SliceBuild.Build'
$platform='Win64'
if($web){
 $method='WebRelease.Build'
 $platform='WebGL'
 $mf="$Work/Packages/manifest.json"
 [IO.File]::WriteAllText($mf,[IO.File]::ReadAllText($mf).Replace('17.0.4','17.7.0').Replace('1.11.2','6.7.0').Replace('3.1.3','6.7.0'))
}
$job=Start-Process $editor -WindowStyle Hidden -Wait -PassThru -ArgumentList "-batchmode -quit -buildTarget $platform -projectPath `"$Work`" -executeMethod $method -logFile `"$Work/build.log`""
if($job.ExitCode -or (Select-String 'Shader error|error CS' "$Work/build.log")){throw "Check $Work/build.log"}
if($web){
 Copy-Item "$root/Assets/Resources/hangar_background.png" "$Work/Web/hangar.png"
 Copy-Item "$PSScriptRoot/Browser.html" "$Work/Web/index.html"
}
