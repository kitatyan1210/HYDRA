using UnityEngine;
using UnityEngine.InputSystem;
using Hydra.Game;
namespace Hydra {
public sealed partial class Sortie {
 Pilot pilot;
 const string LocalKey="hydra.front.v1";
 Texture2D missions,partsArt,supplies,works;
 int focusSlot,preview=-1,tab,page,mission,selected,broken,reward,choice,mode;
 bool training,ready,queue,finished,adminPreview;
 string query="",draft="",notice="",confirm="",field="",provider="";
 float noticeEnd,zoom=42;
 System.Action accept;
 readonly string[] peer={"KITE","MICA","NOVA","ECHO"};
 readonly string[] symbols={"◆","▲","●","■"};
 readonly string[] objectives={"防衛線の突破","上空からの迎撃","最終防衛区"};
 readonly string[] mats={"合金","導線","ボルト","装甲材","結晶"};
 readonly Color[] palette={Color.white,new Color(.25f,.78f,1),new Color(1,.34f,.18f),new Color(.42f,1,.63f),new Color(1,.68f,.18f),new Color(.68f,.46f,1)};
readonly string[] functions={"機体","塗装・命名","所持品","素材補給","製造","ガチャ","素材","取引所","図鑑","ミッション","ランキング","フレンド","設定"};
  readonly ScreenMode[] links={ScreenMode.Hangar,ScreenMode.Paint,ScreenMode.Inventory,ScreenMode.Draw,ScreenMode.Factory,ScreenMode.Gacha,ScreenMode.Materials,ScreenMode.Market,ScreenMode.Codex,ScreenMode.Quests,ScreenMode.Ranking,ScreenMode.Social,ScreenMode.Settings};
 bool Rig {get{return screen==ScreenMode.Home||screen==ScreenMode.Parts||screen==ScreenMode.Paint||screen==ScreenMode.Title;}}
 bool Gate {get{return screen==ScreenMode.Title||screen==ScreenMode.Login||screen==ScreenMode.Register;}}
 bool linked;
 #if UNITY_WEBGL && !UNITY_EDITOR
 [System.Runtime.InteropServices.DllImport("__Internal")] static extern int HydraKit();
 [System.Runtime.InteropServices.DllImport("__Internal")] static extern void HydraResult(int win,int damage);
 #endif
 void LoadPilot(){
  #if UNITY_WEBGL && !UNITY_EDITOR
  int loadout=HydraKit();
  linked=loadout>=0;
  if(linked){kit=loadout;route=0;}
  #endif
  var json=linked?"":PlayerPrefs.GetString(LocalKey,"");
  pilot=json==""?Pilot.Create(kit):JsonUtility.FromJson<Pilot>(json);
  if(json=="")pilot.route=route;
  pilot.Calendar();route=pilot.route;kit=pilot.Kit;pilot.EnsureRoster();
  missions=Resources.Load<Texture2D>("mission_cards");partsArt=Resources.Load<Texture2D>("parts_base");
  supplies=Resources.Load<Texture2D>("materials_and_currency");works=Resources.Load<Texture2D>("fabrication_background");
  #if UNITY_EDITOR || UNITY_STANDALONE
  adminPreview=Application.isEditor||System.Array.IndexOf(System.Environment.GetCommandLineArgs(),"-hydraAdminPreview")>=0;
  #endif
  ApplyOptions();
 }
 void ApplyOptions(){
  
  QualitySettings.shadows=pilot.quality==0?UnityEngine.ShadowQuality.Disable:pilot.quality==1?UnityEngine.ShadowQuality.HardOnly:UnityEngine.ShadowQuality.All;
  Application.targetFrameRate=pilot.quality==0?30:pilot.quality==1?60:120;
 }
 void SavePilot(){
  if(linked)return;
  pilot.route=route;PlayerPrefs.SetString(LocalKey,JsonUtility.ToJson(pilot));PlayerPrefs.Save();
 }
 void Say(string msg){notice=msg;noticeEnd=Time.unscaledTime+3;}
 void Ask(string msg,System.Action action){confirm=msg;accept=action;}
 void Go(ScreenMode next){
  if(next==ScreenMode.Admin&&!adminPreview)return;
  if(next==ScreenMode.Combat&&!training&&pilot.Broken){Say("完全破損した部位を修理または交換してください");return;}
  if(next==ScreenMode.Combat&&!training&&pilot.SelectedMech!=null&&pilot.SelectedMech.currentHp<pilot.SelectedMech.maxHp){Say("機体が損傷しています。修理してください");return;}
  tab=page=choice=selected=0;query=draft=provider="";ready=queue=false;preview=-1;zoom=42;

  if(next==ScreenMode.Home){training=false;SavePilot();}
  if(next==ScreenMode.Paint)field=pilot.unit;
  if(next==ScreenMode.Register)field=pilot.name;
  Open(next);
 }
 void Done(){
  if(finished)return;
  finished=true;broken=0;reward=0;
  for(int i=0;i<7;i++)if(battle.Part[i]<=0)broken|=1<<i;
  #if UNITY_WEBGL && !UNITY_EDITOR
  if(linked)HydraResult(battle.Boss<=0?1:0,broken);
  #endif
  if(!linked&&!training){reward=pilot.Reward(battle.Boss<=0,mission,broken);SavePilot();}
  Cursor.lockState=CursorLockMode.None;Cursor.visible=true;screen=ScreenMode.Result;
 }
 void Art(Texture2D t,int i,float x,float y,float w,float h,int cols=4){
  if(!t)return;
  GUI.DrawTextureWithTexCoords(new Rect(x,y,w,h),t,new Rect((i%cols)/(float)cols,.5f-(i/cols)*.5f,1f/cols,.5f));
 }
 string Input(float x,float y,float w,string text,int max=12){
  Rect r=new Rect(x,y,w,60);Box(x,y,w,60,new Color(.09f,.16f,.2f));Box(x,y+58,w,2,Sea);
  GUIStyle style=new GUIStyle(GUI.skin.textField){font=display,fontSize=23,alignment=TextAnchor.MiddleLeft,padding=new RectOffset(12,8,0,0)};
  return GUI.TextField(r,text,max,style);
 }
 void Chip(float x,float y,string s,Color c){Box(x,y,7,26,c);Txt(x+18,y-4,s,20,c);}
 void Header(){
  Box(0,0,1600,86,Night);Box(0,85,1600,1,Quiet);
  if(Btn(34,13,238,60,"H.Y.D.R.A    /    07"))Go(ScreenMode.Home);
  Txt(314,21,symbols[pilot.emblem],26,palette[pilot.mark]);
  Txt(365,22,pilot.name,23,Paper);Txt(672,24,"RANK   "+pilot.rank,20,Sea);
  Txt(844,24,"EXP   "+pilot.xp+" / "+pilot.Need,18,Quiet);
  Art(supplies,6,1070,21,42,42);Txt(1120,22,pilot.coins.ToString("N0"),21,Sun);
  Art(supplies,7,1285,21,42,42);Txt(1335,22,pilot.stones.ToString(),21,Sea);
  if(Btn(1437,13,128,60,"設定"))Go(ScreenMode.Settings);
 }
 void Bottom(){
  Box(0,836,1600,64,Night);
  if(Btn(35,842,245,48,"格納庫へ戻る"))Go(ScreenMode.Home);
  Txt(325,853,"LOCAL    /    端末内セーブ",17,Quiet);
  Txt(1212,851,"BAY  07      /      第七防衛区",18,Sea);
 }
 void GateGUI(){
  if(screen==ScreenMode.Title){
   Box(54,158,468,562,Night);Box(54,158,468,4,Sea);
   Chip(92,207,"BAY  07    /    LOCAL",Sea);
   Txt(85,275,"H.Y.D.R.A",68,Paper);Txt(91,398,"第七防衛区　迎撃作戦",25,Paper);
   Txt(92,473,"ローカル稼働中  ・  オンライン未接続",18,Quiet);
   if(Btn(90,544,395,72,pilot.name==""?"はじめる":"続きから    > ",true))Go(pilot.name==""?ScreenMode.Register:ScreenMode.Home);
   if(Btn(90,631,395,58,"ログイン方法"))Go(ScreenMode.Login);
   return;
  }
  Box(438,96,724,718,Night);Box(438,96,724,4,Sea);
  if(screen==ScreenMode.Login){
   Txt(501,145,"ログイン",43,Paper);
   Txt(501,237,"外部認証は未接続です。端末内でプレイできます。",19,Quiet);
   string[] names={"Apple","Google","X"};
   for(int i=0;i<3;i++)if(Btn(501,305+i*82,600,66,names[i]+" でログイン"))provider=names[i];
   if(provider!=""){
    Txt(503,571,provider+"  未接続・認証情報は送信されません",18,Sun);
    if(Btn(944,554,156,60,"再試行"))Say("認証サーバー未接続");
   }
   if(Btn(501,658,600,78,"ローカルで開始",true))Go(pilot.name==""?ScreenMode.Register:ScreenMode.Home);
  }else{
   Txt(500,134,"パイロット登録",41,Paper);
   Txt(501,229,"名前  /  1〜12文字",20,Quiet);
   field=Input(501,278,596,field);
   Txt(501,374,"エンブレム",21,Sea);
   for(int i=0;i<4;i++)if(Btn(501+i*108,436,95,69,symbols[i],false,pilot.emblem==i))pilot.emblem=i;
   Txt(978,382,symbols[pilot.emblem],92,palette[pilot.mark]);
   Swatch(501,539,ref pilot.mark);
   if(Btn(501,655,596,77,"登録して格納庫へ",true)){
    if(field.Trim()=="")Say("名前を入力してください");
    else Ask(field.Trim()+" で登録しますか？",()=>{pilot.name=field.Trim();Go(ScreenMode.Home);});
   }
  }
  if(Btn(56,752,192,60,"戻る"))Go(ScreenMode.Title);
 }
 void Swatch(float x,float y,ref int index){
  for(int i=0;i<palette.Length;i++){
   var r=new Rect(x+57*i,y,48,48);
   Box(r.x,r.y,48,48,i==index?Sea:Night);Box(r.x+5,r.y+5,38,38,palette[i]);
   if(GUI.Button(r,GUIContent.none,GUIStyle.none))index=i;
  }
 }
 void HomeGUI(){
  Box(46,125,395,610,Night);Box(46,125,395,4,Sea);
  Chip(71,159,"HANGAR    /    01",Sea);
  Txt(68,206,"格納庫",48,Paper);
  for(int i=0;i<functions.Length;i++){
   if(Btn(64+i%2*183,315+i/2*57,175,50,functions[i],false,i==6&&pilot.Broken))Go(links[i]);
  }
  Box(1182,153,365,456,Night);Box(1182,153,365,4,Sea);
  Txt(1214,184,"ACTIVE UNIT",18,Sea);Txt(1214,226,pilot.unit,26,Paper);
  var _sm=pilot.SelectedMech; var _sd=_sm==null?null:Catalog.ById(_sm.id);
  Txt(1214,256,_sd==null?"未選択":_sd.name+"   Lv."+MechSystem.TotalEnhance(_sm),18,Sea);
  Txt(1214,287,pilot.Broken?"完全破損  /  要修理":"出撃可能",20,pilot.Broken?Sun:Sea);
  Stat(353,"耐久",battle.MaxHP.ToString("0"),battle.MaxHP/140);
  Stat(419,"推力",battle.MaxFuel.ToString("0"),battle.MaxFuel/145);
  Stat(485,"シールド",battle.MaxShield.ToString("0"),battle.MaxShield/81);
  Txt(1268,549,"重量    "+battle.Mass.ToString("0.0")+" t",20,Paper);
  if(Btn(1182,638,365,94,"出撃準備           > ",true))Go(ScreenMode.Modes);
  if(Btn(54,766,225,56,"操縦スキル"))Go(ScreenMode.Skill);
  Box(585,756,430,54,Night);Txt(606,765,"ドラッグで回転   /   ホイールで拡大",19,Paper);
  Box(0,839,1600,61,Night);Txt(56,853,"LOCAL     /     オンライン未接続",17,Sea);
  Txt(1160,853,"BAY  07     /     第七防衛区",18,Quiet);
 }
 void FitGUI(){
  if(screen==ScreenMode.Paint){
   Box(53,176,405,526,Night);Txt(83,213,"塗装・命名",35,Paper);
   Txt(83,297,"機体名",18,Quiet);field=Input(83,341,341,field);
   Txt(83,434,"装甲色",19,Sea);Swatch(83,475,ref pilot.paint);
   Txt(83,553,"発光色",19,Sea);Swatch(83,594,ref pilot.light);
   Box(1184,226,337,277,Night);Txt(1211,251,"部隊章",23,Quiet);
   Txt(1301,303,symbols[pilot.emblem],101,palette[pilot.mark]);
   if(Btn(1184,554,337,70,"保存して戻る",true)){
    if(field.Trim().Length==0)Say("機体名を入力してください");else{pilot.unit=field.Trim();Go(ScreenMode.Home);}
   }
   return;
  }
  Txt(60,121,"機体構成",34,Paper);
  for(int i=0;i<7;i++){
   if(Btn(58,200+i*80,352,71,slots[i],false,i==focusSlot)){
    focusSlot=i;preview=-1;page=0;battle=pilot.Assemble();
   }
   var a=pilot.At(i);Txt(213,220+i*80,a.broken?"破損":a.Series+"   Lv."+a.level,18,a.broken?Sun:Sea);
   Art(partsArt,i,343,206+i*80,56,56);
  }
  Box(1150,139,404,634,Night);Txt(1178,165,slots[focusSlot]+"   /   装備候補",24,Sea);
  int n=0;
  for(int i=0;i<pilot.parts.Count;i++){
   var a=pilot.parts[i];if(a.slot!=focusSlot)continue;
   int j=n++-page*3;if(j<0||j>=3)continue;
   if(Btn(1175,228+j*70,353,61,a.Series+"  Lv."+a.level+"   #"+a.id+(pilot.Mounted(i)?" 装着中":""),false,preview==i)){
    preview=i;battle=pilot.Assemble(i);
   }
  }
  Pages(n,3,1174,446);
  Battle orig=pilot.Assemble();
  Txt(1178,521,"耐久    "+orig.MaxHP+"  >  "+battle.MaxHP,20,Paper);
  Txt(1178,561,"重量    "+orig.Mass.ToString("0.0")+"  >  "+battle.Mass.ToString("0.0")+" t",20,Paper);
  Txt(1178,607,preview<0?"候補を選ぶと機体にプレビュー":pilot.CanFit(preview)?"装着可能":"破損・出品中・ランク不足",17,Sea);
  if(Btn(1175,667,353,69,"装着する",true)){
   if(preview<0||!pilot.CanFit(preview))Say("装着可能な候補を選択してください");
   else{pilot.mounts[focusSlot]=preview;kit=pilot.Kit;SavePilot();Say("装備を更新しました");}
  }
  if(Btn(531,753,230,58,"強化"))Go(ScreenMode.Upgrade);
  if(Btn(796,753,230,58,"修理"))Go(ScreenMode.Repair);
 }
 void DeckGUI(){
  if(label==null)label=new GUIStyle{font=display,alignment=TextAnchor.MiddleLeft,clipping=TextClipping.Overflow};
  var old=GUI.matrix;GUI.matrix=Matrix4x4.Scale(new Vector3(Screen.width/1600f,Screen.height/900f,1));
  GUI.enabled=accept==null;
  if(Gate)GateGUI();
  else if(screen==ScreenMode.Combat||screen==ScreenMode.Result)BattleGUI();
  else{
   Header();
   if(screen==ScreenMode.Home)HomeGUI();
   else{
    if(screen==ScreenMode.Parts||screen==ScreenMode.Paint)FitGUI();
    else if(screen==ScreenMode.Mission)RouteGUI();
    else if(screen==ScreenMode.Modes)ModesGUI();
    else{
     Box(50,117,1500,681,Night);Box(50,117,1500,3,Sea);
     PanelGUI();
    }
    Bottom();
   }
  }
  GUI.enabled=true;
  if(accept!=null){
   Box(0,0,1600,900,new Color(0,0,0,.67f));Box(403,306,794,288,Night);
   Txt(447,356,confirm,24,Paper);
   if(Btn(445,476,290,70,"キャンセル"))accept=null;
   if(Btn(795,476,355,70,"確定する",true)&&accept!=null){var action=accept;accept=null;action();SavePilot();}
  }
  if(Time.unscaledTime<noticeEnd){Box(404,81,792,62,Night);Txt(441,95,notice,21,Sun);}
  if(Screen.height>Screen.width){Box(0,0,1600,900,Night);Txt(420,390,"?????????????",45,Paper);}
  GUI.matrix=old;
 }
}
}
