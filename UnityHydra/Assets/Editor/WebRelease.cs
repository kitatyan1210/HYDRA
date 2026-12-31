using UnityEditor;
using UnityEditor.Build.Reporting;
using System.IO;
public static class WebRelease {
 public static void Build(){
  SliceBuild.Prepare();
  PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled;
  PlayerSettings.WebGL.dataCaching=false;
  PlayerSettings.runInBackground=false;
  PlayerSettings.defaultWebScreenWidth=1600;
  PlayerSettings.defaultWebScreenHeight=900;
  Directory.CreateDirectory("Web");
  var report=BuildPipeline.BuildPlayer(new[]{"Assets/Bay07.unity"},"Web",BuildTarget.WebGL,BuildOptions.None);
  if(report.summary.result!=BuildResult.Succeeded)throw new System.Exception("Web build failed");
 }
}
