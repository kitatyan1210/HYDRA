# Build a standalone capture player from a private project copy. Run under Windows PowerShell.
param(
 [string]$Editor="C:\Program Files\Unity\Hub\Editor\6000.0.85f2\Editor\Unity.exe",
 [string]$Destination="Review\Repeat"
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$dst=Join-Path $env:TEMP ("Bay07Review-"+[guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $dst | Out-Null
foreach($dir in 'Assets','Packages','ProjectSettings'){
 Copy-Item -LiteralPath (Join-Path $root $dir) -Recurse -Destination $dst
}
Copy-Item -LiteralPath "$root\Tools\ArtReview.cs" -Destination "$dst\Assets\Scripts\ArtReview.cs"
$p="$dst\Assets\Scripts\Sortie.cs"
$s=[IO.File]::ReadAllText($p).Replace('sealed class Sortie','sealed partial class Sortie').Replace('InitDeck();','InitDeck();Open(ScreenMode.Combat);ReviewInit();').Replace('  var b=battle;', '  if(output!=null)ReviewStep(); var b=battle;').Replace('if(!menu)b.Step','if(output==null&&!menu)b.Step')
if(!$s.Contains('ReviewInit();') -or !$s.Contains('ReviewStep();') -or !$s.Contains('output==null&&!menu')){throw 'Update review hooks for Sortie.cs'}
[IO.File]::WriteAllText($p,$s)
$mf="$dst\Packages\manifest.json"
$data=Get-Content -Raw $mf | ConvertFrom-Json
$data.dependencies | Add-Member -Force -NotePropertyName 'com.unity.modules.imageconversion' -NotePropertyValue '1.0.0'
[IO.File]::WriteAllText($mf,($data | ConvertTo-Json -Depth 10))
$arg="-batchmode -quit -projectPath ""$dst"" -executeMethod SliceBuild.Build -logFile ""$dst\build.log"""
$build=Start-Process $Editor -ArgumentList $arg -WindowStyle Hidden -PassThru -Wait
if($build.ExitCode){throw "Build failed. See $dst\build.log"}
$out=Join-Path $root $Destination
$player=Start-Process "$dst\Windows\HYDRA.exe" -ArgumentList "-screen-fullscreen 0 -screen-width 1920 -screen-height 1080 -force-d3d11 -hydraReview ""$out"" -logFile ""$dst\capture.log""" -PassThru -Wait
if($player.ExitCode -or (Select-String 'Exception|ReadPixels was called' "$dst\capture.log")){throw "See $dst\capture.log"}
Select-String '^Review ' "$dst\capture.log" | ForEach-Object Line | Set-Content -Encoding utf8 "$out\Camera.txt"
Write-Output "Screenshots saved to $out. Project copy and logs in $dst."
