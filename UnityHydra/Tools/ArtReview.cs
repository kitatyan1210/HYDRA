using UnityEngine;
using System.IO;
namespace Hydra {
public sealed partial class Sortie {
 string output;
 int frame;
 readonly string[] shots={"Ground","Air","Detail","Chase","CloseCombat"};
 void ReviewInit(){
  var args=System.Environment.GetCommandLineArgs();
  int i=System.Array.IndexOf(args,"-hydraReview");
  if(i<0)return;
  output=args[i+1];Directory.CreateDirectory(output);
  Application.runInBackground=true;Cursor.lockState=CursorLockMode.None;
  QualitySettings.vSyncCount=0;
 }
 
 System.Collections.IEnumerator SaveFrame(string path){
  yield return new WaitForEndOfFrame();
  var t=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
  t.ReadPixels(new Rect(0,0,t.width,t.height),0,0);
  File.WriteAllBytes(path,t.EncodeToPNG());Destroy(t);
 }
 void ReviewStep(){
  int index=frame/24;
  if(index>=shots.Length){Application.Quit();return;}
  if(frame%24==0){
   battle=new Battle(0);
   if(index==4)battle.Player.z=12;
   for(int j=0;j<90;j++) battle.Step(new Command{Lift=index==1?1:0,Forward=j>72?.35f:0,Fire=j>75},1f/60);
   var b=battle;
   if(index<3){
    b.Camera=b.Player+new V(index==2?3.2f:5.8f,index==2?4.35f:5.7f,index==2?5.2f:14.8f);
    b.Focus=index==2?b.Player+V.Up*3.68f:b.Player+new V(-2.2f,index==1?1.8f:8,-28);
    b.Fov=index==2?43:55;
   }
  }
  if(frame%24==20){
   Debug.Log("Review "+shots[index]+" "+main.transform.position+" "+main.transform.eulerAngles+" "+main.fieldOfView);
   StartCoroutine(SaveFrame(Path.Combine(output,shots[index]+".png")));
  }
  frame++;
 }
}
}
