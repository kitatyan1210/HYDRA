using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Rendering.Universal;

namespace Hydra {
public sealed partial class Sortie {
 enum ScreenMode { Home, Parts, Mission, Combat, Title, Login, Register, Paint, Inventory, Factory, Draw, Repair, Upgrade, Market, Codex, Quests, Ranking, Social, Settings, Skill, Admin, Modes, Lobby, Story, Training, Result, Hangar, Gacha, Materials }
 ScreenMode screen;
 readonly string[] slots={"頭部","胸部","右腕","左腕","右脚","左脚","エンジン"};
 readonly string[] routes={"地上進入","空中降下","近距離強襲"};
 readonly string[] brief={"中央大通りから進入。距離を保ち、敵の胸部を狙う。","上空 21 m から降下。推力を使って高度を維持する。","敵の正面から開始。回避と近接攻撃を使い分ける。"};
 int route;
 float yaw;
 GUIStyle label;
 Font display;
 Texture2D bay,hangar,city;
 bool skipFire;
 void InitDeck(){
  display=Resources.Load<Font>("DeckJP");
  bay=(Texture2D)sky.mainTexture;
  hangar=Resources.Load<Texture2D>("hangar_background");
  city=Resources.Load<Texture2D>("battle_city");
  kit=PlayerPrefs.GetInt("hydra.parts",0)&127;
  route=Mathf.Clamp(PlayerPrefs.GetInt("hydra.route",0),0,2);
  LoadPilot(); Open(linked?ScreenMode.Combat:ScreenMode.Title);
#if UNITY_STANDALONE
  StartReview();
#endif
 }
 void Open(ScreenMode next){
  screen=next;menu=false;kit=pilot.Kit;
  noticeEnd=0;
  bool play=next==ScreenMode.Combat;
  Cursor.lockState=CursorLockMode.None;
  Cursor.visible=true;
  rig?.Visible(play);
  Shader.SetGlobalVector("_FlashPoint",Vector4.zero);
  sky.SetFloat("_Deck",play?0:1);
  sky.mainTexture=play?bay:(Rig||next==ScreenMode.Hangar)?hangar:next==ScreenMode.Mission||next==ScreenMode.Modes||next==ScreenMode.Story?city:works;
  main.GetUniversalAdditionalCameraData().renderPostProcessing=play;
  if(!play){
   battle=pilot.Assemble();
   yaw=.38f;
  }else{
   finished=false;SavePilot();
   if(!linked){
   PlayerPrefs.SetInt("hydra.parts",kit);
   PlayerPrefs.SetInt("hydra.route",route);
   PlayerPrefs.Save();
   }
   battle=pilot.Assemble();
   if(route==1)battle.Player=new V(0,21,37);
   if(route==2)battle.Player=new V(0,0,12);
   battle.Drill=training?mode+1:0;
   battle.Step(new Command(),0);
   battle.Reframe();
   skipFire=true;
  }
 }
 void DeckFrame(Keyboard k){
  if(screen==ScreenMode.Result){
   if(k!=null&&k.enterKey.wasPressedThisFrame)Go(ScreenMode.Combat);
   else if(k!=null&&(k.escapeKey.wasPressedThisFrame||k.hKey.wasPressedThisFrame))Go(ScreenMode.Home);
   return;
  }
  if(k!=null&&accept==null){
   if(k.escapeKey.wasPressedThisFrame)Go(Gate?ScreenMode.Title:ScreenMode.Home);
   if(k.enterKey.wasPressedThisFrame){
    if(screen==ScreenMode.Mission){Go(ScreenMode.Combat);return;}
    if(screen==ScreenMode.Title)Go(pilot.name==""?ScreenMode.Register:ScreenMode.Home);
    else if(screen==ScreenMode.Home)Go(ScreenMode.Modes);
   }
   if(screen!=ScreenMode.Paint){
    if(k.aKey.isPressed)yaw-=Time.deltaTime;
    if(k.dKey.isPressed)yaw+=Time.deltaTime;
   }
   if(screen==ScreenMode.Mission&&training)for(int j=0;j<3;j++)if(k[(Key)((int)Key.Digit1+j)].wasPressedThisFrame)route=j;
  }
  var m=Mouse.current;
  if(m!=null&&m.leftButton.isPressed&&Rig){
   float x=m.position.ReadValue().x/Screen.width;
   if(x>.29f&&x<.73f)yaw+=m.delta.ReadValue().x*.009f;
  }
  cursor=line=0;
  if(mechView==null)mechView=GetComponent<MechView>();
  if(screen==ScreenMode.Hangar){
    if(pilot!=null&&pilot.SelectedMech!=null)mechView.Show(pilot.SelectedMech.id);
    mechView.SetYaw(yaw);
  }else if(mechView!=null)mechView.Hide();
  if(m!=null&&Rig)zoom=Mathf.Clamp(zoom-m.scroll.ReadValue().y*.018f,29,51);
  if(Rig){
   for(int i=0;i<Presentation.Names.Length;i++){
    int slot=i<7?i:i-5;
    V scale=battle.Heavy(slot)?new V(1.09f,1.03f,1.08f):new V(1,1,1);
    Model(Presentation.Names[i],new V(0,3.18f,0),yaw,0,scale,slot);
   }
  }
  for(int i=cursor;i<actors.Count;i++)if(actors[i]!=null)actors[i].enabled=false;
  foreach(var t in trails)t.enabled=false;
  chase.transform.SetPositionAndRotation(new Vector3(0,3.09f,13.6f),Quaternion.Euler(1,180,0));
  var lens=chase.Lens;lens.FieldOfView=zoom;chase.Lens=lens;
 }
 static readonly Color Paper=new Color(.94f,.96f,.94f),Sea=new Color(.39f,.92f,.84f),
   Quiet=new Color(.65f,.74f,.77f),Sun=new Color(1,.69f,.29f),Night=new Color(.016f,.038f,.057f,.91f);
 void Box(float x,float y,float w,float h,Color c){
  GUI.color=c;GUI.DrawTexture(new Rect(x,y,w,h),Texture2D.whiteTexture);GUI.color=Color.white;
 }
 void Txt(float x,float y,string t,int size,Color c){
  label.fontSize=size;label.normal.textColor=c;
  GUI.Label(new Rect(x,y,1500,size*1.65f),t,label);
 }
 bool Btn(float x,float y,float w,float h,string t,bool primary=false,bool active=false){
  Rect r=new Rect(x,y,w,h);
  bool over=r.Contains(Event.current.mousePosition);
  Color bg=primary?(over?Paper:Sun):over?new Color(.11f,.24f,.28f,.98f):active?new Color(.065f,.21f,.23f,.96f):Night;
  Box(x,y,w,h,bg);Box(x,y,4,h,primary?Sun:active||over?Sea:Quiet);
  Txt(x+23,y+h*.5f-19,t,24,primary?Night:active?Sea:Paper);
  return GUI.Button(r,GUIContent.none,GUIStyle.none);
 }
 void Stat(float y,string title,string v,float ratio){
  Txt(1270,y,title,16,Quiet);Txt(1436,y-4,v,21,Paper);
  Box(1270,y+38,244,4,new Color(.2f,.29f,.32f));
  Box(1270,y+38,244*Mathf.Clamp01(ratio),4,Sea);
 }
 void RouteGUI(){
   Box(52,141,658,586,Night);Box(52,141,6,586,Sun);
   Txt(92,174,"INTERCEPT    /    01",19,Sun);
   Txt(88,206,"湾岸第七区",48,Paper);
   Txt(92,301,training?"演習  /  "+routes[route]:objectives[mission]+"  /  ORE-EATER 討伐",25,Paper);
   Txt(92,358,"制限時間   10:00       単機迎撃     /     AEGIS-01",18,Quiet);
   Txt(92,425,"進入ルート",21,Sea);
   for(int i=0;i<3;i++){
    if(Btn(92+i*196,486,184,72,routes[i],false,i==route)){if(training)route=i;else Say("ストーリーでは任務ごとに進入方法が決まります");}
   }
   Txt(92,593,brief[route],19,Paper);
   Txt(92,657,"機体重量    "+battle.Mass.ToString("0.0")+" t      /      耐久    "+battle.MaxHP,19,Quiet);
   Box(1120,369,423,282,Night);
   Txt(1150,391,"操縦ガイド",22,Sea);
   Txt(1150,445,"WASD   移動       R / F   上昇・下降",18,Paper);
   Txt(1150,487,"Q / E   射撃        M   ミサイル",18,Paper);
   Txt(1150,529,"Space   回避       G   防御",18,Paper);
   Txt(1150,571,"V   近接攻撃       F1   一時停止",18,Paper);
   if(Btn(53,747,244,65,"格納庫に戻る"))Go(ScreenMode.Home);
   if(Btn(315,747,244,65,"パーツ交換"))Go(ScreenMode.Parts);
   if(Btn(1120,677,423,95,"出撃する          [ ENTER ]",true))Go(ScreenMode.Combat);
  
 }
}
}
