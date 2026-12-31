using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.SceneManagement;
using System.IO;
public static class SliceBuild {
 const string ScenePath="Assets/Bay07.unity";
 [MenuItem("HYDRA/Prepare Bay 07")]
 public static void Prepare(){
  RigAssets.Prepare();
  var pipe=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>("Assets/BayURP.asset");
  if(!pipe){
   var data=ScriptableObject.CreateInstance<UniversalRendererData>();
   AssetDatabase.CreateAsset(data,"Assets/BayRenderer.asset");
   pipe=UniversalRenderPipelineAsset.Create(data);
   pipe.supportsHDR=true;pipe.msaaSampleCount=4;pipe.shadowDistance=115;pipe.shadowCascadeCount=2;
   AssetDatabase.CreateAsset(pipe,"Assets/BayURP.asset");
  }
  GraphicsSettings.defaultRenderPipeline=pipe;QualitySettings.renderPipeline=pipe;
  var ps=new SerializedObject(AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset")[0]);
  var input=ps.FindProperty("activeInputHandler");
  if(input!=null){input.intValue=2;ps.ApplyModifiedPropertiesWithoutUndo();}
  PlayerSettings.defaultScreenWidth=1920;PlayerSettings.defaultScreenHeight=1080;
  PlayerSettings.productName="H.Y.D.R.A";PlayerSettings.companyName="HYDRA";
  if(!File.Exists(ScenePath)){
   var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Additive);
   var go=new GameObject("Bay 07");
   SceneManager.MoveGameObjectToScene(go,scene);
   go.AddComponent<Hydra.Sortie>();
   EditorSceneManager.SaveScene(scene,ScenePath);
   EditorSceneManager.CloseScene(scene,true);
  }
  EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
  AssetDatabase.SaveAssets();
  if(!Application.isBatchMode&&EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
   EditorSceneManager.OpenScene(ScenePath);
 }
 [MenuItem("HYDRA/Build Windows x64")]
 public static void Build(){
  Prepare();
  Directory.CreateDirectory("Windows");
  PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
  var report=BuildPipeline.BuildPlayer(new[]{ScenePath},"Windows/HYDRA.exe",BuildTarget.StandaloneWindows64,BuildOptions.None);
  if(report.summary.result!=UnityEditor.Build.Reporting.BuildResult.Succeeded)throw new System.Exception("Windows build failed");
 }
}
