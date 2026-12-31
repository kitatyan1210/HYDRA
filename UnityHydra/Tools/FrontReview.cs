// For a dedicated test copy only. Do not add this fixture to Assets in release builds.
using UnityEngine;
using System.Collections;
using System.IO;
namespace Hydra {
public sealed partial class Sortie {
 IEnumerator FrontSmoke(){
  var output=Path.Combine(Application.dataPath,"../../Shots");
  Directory.CreateDirectory(output);
  Application.runInBackground=true;
  pilot=Pilot.Create(0);
  field=pilot.name="TEST-07";
  adminPreview=true;
  ScreenMode[] pages={ScreenMode.Title,ScreenMode.Login,ScreenMode.Register,ScreenMode.Home,
   ScreenMode.Parts,ScreenMode.Paint,ScreenMode.Inventory,ScreenMode.Draw,ScreenMode.Factory,
   ScreenMode.Upgrade,ScreenMode.Repair,ScreenMode.Market,ScreenMode.Codex,ScreenMode.Quests,
   ScreenMode.Ranking,ScreenMode.Social,ScreenMode.Settings,ScreenMode.Modes,ScreenMode.Story,
   ScreenMode.Lobby,ScreenMode.Training,ScreenMode.Mission,ScreenMode.Combat,ScreenMode.Result,ScreenMode.Admin};
  foreach(var item in pages){
   if(item==ScreenMode.Result){battle.Boss=0;Done();}
   else Go(item);
   for(int i=0;i<5;i++)yield return null;
   yield return new WaitForEndOfFrame();
   var t=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
   t.ReadPixels(new Rect(0,0,t.width,t.height),0,0);
   File.WriteAllBytes(Path.Combine(output,item+".png"),t.EncodeToPNG());Destroy(t);
   Debug.Log("Review screen "+screen);
  }
  Application.Quit();
 }
}
}
