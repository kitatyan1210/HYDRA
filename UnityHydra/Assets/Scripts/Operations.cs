using UnityEngine;
namespace Hydra {
public sealed partial class Sortie {
 void ModesGUI(){
  Txt(61,128,"出撃モード",39,Paper);
  string[] title={"ストーリー","協力討伐","対人戦","トレーニング"};
  string[] sub={"単機迎撃    /    3 任務","最大 4 人   /   デモ","1対1 ・ 2対2    /   デモ","無報酬   /   損傷なし"};
  int[] pic={1,2,3,0};
  for(int i=0;i<4;i++){
   int x=54+i*375;Box(x,263,360,390,Night);
   Art(missions,pic[i],x,263,360,203,2);
   Txt(x+20,493,sub[i],19,Quiet);
   if(Btn(x+16,552,328,73,title[i],i==0)){mode=i;Go(i==0?ScreenMode.Story:i==3?ScreenMode.Training:ScreenMode.Lobby);}
  }
  if(pilot.Broken){Txt(64,702,"完全破損したパーツがあります。訓練以外は修理または交換が必要です。",23,Sun);
   if(Btn(1260,691,245,65,"修理へ"))Go(ScreenMode.Repair);}
 }
 void PanelGUI(){
  switch(screen){
case ScreenMode.Inventory:case ScreenMode.Codex:Warehouse();break;
    case ScreenMode.Draw:case ScreenMode.Factory:case ScreenMode.Repair:case ScreenMode.Upgrade:Workshop();break;
    case ScreenMode.Hangar:HangarGUI();break;
    case ScreenMode.Gacha:GachaGUI();break;
    case ScreenMode.Materials:MaterialsGUI();break;
   case ScreenMode.Story:
    Heading("第1章   /   湾岸第七区","ORE-EATER 迎撃   ・   初回ボーナス 300 C ＋ 不思議な石 3 個");
    for(int i=0;i<3;i++){
     int y=258+i*166;
     Art(missions,1,97,y,247,139,2);
     Txt(380,y+9,"0"+(i+1)+"    "+objectives[i],27,Paper);
     Txt(380,y+67,routes[i]+"    /    "+(i==0?"耐熱型レシピを発見":i==1?"上空からコアを攻撃":"近距離から撃破"),19,Quiet);
     Txt(950,y+42,pilot.cleared>i?"達成済み":pilot.cleared==i?"挑戦可能":"前の任務が必要",19,Sea);
     if(Btn(1190,y+30,272,70,"作戦確認",i==pilot.cleared)){
      if(i>pilot.cleared)Say("前の任務を達成してください");
      else{training=false;route=mission=i;Go(ScreenMode.Mission);}
     }
    }break;
   case ScreenMode.Training:
    Heading("トレーニング","時間切れ・撃破でも報酬と恒久損傷は発生しません");
    Art(missions,0,90,286,582,328,2);Txt(727,282,"練習ターゲット",25,Sea);
    Tabs(725,359,243,"静止標的","移動標的","反撃あり");
    Txt(725,467,"耐久  "+battle.MaxHP+"     推力  "+battle.MaxFuel+"     重量  "+battle.Mass.ToString("0.0")+" t",23,Paper);
    Txt(725,529,"BAY 07   /   単独演習   /   10 分",20,Quiet);
    if(Btn(726,628,465,73,"進入ルートを選ぶ",true)){training=true;mode=tab;Go(ScreenMode.Mission);}break;
   case ScreenMode.Skill:
    Heading("操縦スキル","ランク 2 で解放   /   同時に 1 つまで");
    for(int i=0;i<3;i++){
     if(Btn(108,295+i*134,739,90,new[]{"標準制御","省エネ制御   /   推力 +10","偏向防御   /   シールド +10"}[i],false,pilot.skill==i)){
      if(i!=0&&pilot.rank<2)Say("ランク 2 が必要です");else{pilot.skill=i;SavePilot();}
     }
    }break;
   case ScreenMode.Quests:
    pilot.Calendar();
    Heading("ミッション","毎日 0:00 UTC 更新    /    週間イベントは月曜更新");
    for(int i=0;i<2;i++){
     bool daily=i==0;int y=294+i*198;
     int count=daily?pilot.daily:pilot.weekly,need=daily?1:3;
     bool claimed=daily?pilot.dayClaim:pilot.eventClaim;
     Txt(113,y,daily?"デイリー    /    1 回出撃":"週間イベント    /    3 回出撃",26,Paper);
     Txt(113,y+54,(daily?"200 コイン":"不思議な石 5 個")+"     "+count+" / "+need,19,Sea);
     Box(113,y+113,768,8,Quiet);Box(113,y+113,768*Mathf.Clamp01((float)count/need),8,Sea);
     if(Btn(1111,y+22,327,70,claimed?"受領済み":"受け取る",!claimed&&count>=need)&&!claimed){
      if(count<need)Say("未達成です");
      else{if(daily){pilot.coins+=200;pilot.dayClaim=true;}else{pilot.stones+=5;pilot.eventClaim=true;}pilot.Log("ミッション報酬を受領");SavePilot();}
     }
    }break;
   case ScreenMode.Settings:
    Heading("設定","ローカル利用中   /   外部認証は未接続");
    Txt(99,270,"描画品質",24,Paper);
    for(int i=0;i<3;i++)if(Btn(412+i*209,255,200,65,new[]{"低  30 FPS","中  60 FPS","高  120 FPS"}[i],false,pilot.quality==i)){pilot.quality=i;ApplyOptions();}
    Txt(99,371,"音量   "+Mathf.RoundToInt(pilot.sound*100),22,Paper);
    pilot.sound=GUI.HorizontalSlider(new Rect(413,380,566,40),pilot.sound,0,1);
    Txt(99,466,"視点感度   "+pilot.sense.ToString("0.0"),22,Paper);
    pilot.sense=GUI.HorizontalSlider(new Rect(413,476,566,40),pilot.sense,.25f,2.5f);
    if(Btn(99,562,505,67,"タッチ操作    "+(pilot.touch?"ON":"OFF")))pilot.touch=!pilot.touch;
    if(Btn(99,682,358,64,"保存して戻る",true))Go(ScreenMode.Home);
    if(Btn(488,682,318,64,"ログアウト")){SavePilot();Go(ScreenMode.Title);}
    if(adminPreview&&Btn(1099,682,369,64,"管理画面デモ"))Go(ScreenMode.Admin);
    break;
   default:NetworkGUI();break;
  }
 }
 void BattleGUI(){
  if(screen==ScreenMode.Result){
   Box(0,0,1600,900,new Color(0,0,0,.49f));Box(234,97,1132,699,Night);
   Chip(289,149,training?"TRAINING   /   演習":"MISSION REPORT    /    BAY 07",Sea);
   Txt(285,201,battle.Boss<=0?"任務達成":"作戦終了",49,Paper);
   Txt(289,321,pilot.name+"    /    "+pilot.unit+"     "+battle.Time.ToString("0.0")+" 秒       与ダメージ  "+(int)(520-battle.Boss),22,Paper);
   Txt(289,393,training?"訓練    /    報酬・恒久損傷なし":"獲得   "+reward+" C      EXP +"+(battle.Boss<=0?100:25)+"    全部位の合金 +"+(battle.Boss<=0?3:2)+(reward>500?"    石 +3":""),25,Sun);
   Txt(289,457,"RANK  "+pilot.rank+"    /    "+pilot.xp+" EXP    次まで "+(pilot.Need-pilot.xp),21,Quiet);
   for(int i=0;i<7;i++)Chip(290+i*144,548,slots[i]+" "+battle.Part[i],battle.Part[i]==0?Sun:Sea);
   if(Btn(289,656,285,74,"格納庫へ"))Go(ScreenMode.Home);
   if(Btn(599,656,285,74,"修理"))Go(ScreenMode.Repair);
   if(Btn(907,656,369,74,"再出撃",true))Go(ScreenMode.Combat);
   return;
  }
  if(menu){
   Box(418,263,764,379,Night);Txt(470,304,"一時停止",36,Paper);
   Txt(470,387,"WASD 移動    Q / E 射撃    M ミサイル    G 防御",20,Quiet);
   if(Btn(470,495,291,73,"格納庫へ  H"))Go(ScreenMode.Home);
   if(Btn(803,495,318,73,"戦闘再開  F1",true))menu=false;
  }else if(pilot.touch||Application.isMobilePlatform)TouchLabels();
 }
}
}
