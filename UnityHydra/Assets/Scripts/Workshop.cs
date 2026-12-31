using UnityEngine;
namespace Hydra {
public sealed partial class Sortie {
 void Pages(int count,int size,float x,float y){
  int max=Mathf.Max(0,(count-1)/size);page=Mathf.Clamp(page,0,max);
  if(Btn(x,y,74,52,"<"))page=Mathf.Max(0,page-1);
  Txt(x+110,y+10,(page+1)+" / "+(max+1),18,Quiet);
  if(Btn(x+228,y,74,52,">"))page=Mathf.Min(max,page+1);
 }
 void Tabs(float x,float y,float w,params string[] names){
  for(int i=0;i<names.Length;i++)if(Btn(x+i*w,y,w-9,56,names[i],false,tab==i)){tab=i;page=0;selected=0;}
 }
 void Heading(string title,string info){
  Txt(89,149,title,36,Paper);Txt(529,166,info,19,Quiet);Box(92,229,1414,1,Quiet);
 }
 void SlotList(){
  for(int i=0;i<7;i++){
   if(Btn(91,254+i*72,315,63,slots[i],false,focusSlot==i)){focusSlot=i;page=0;selected=0;}
   Txt(269,271+i*72,pilot.At(i).broken?"破損":"Lv. "+pilot.At(i).level,17,pilot.At(i).broken?Sun:Sea);
  }
 }
 void Warehouse(){
  bool book=screen==ScreenMode.Codex;
  Heading(book?"図鑑":"所持品",book?"発見した装備と怪獣の記録":"装備品は個体番号ごとに管理");
  if(book)Tabs(90,253,224,"パーツ","怪獣");
  else Tabs(90,253,200,"パーツ","素材","履歴");
  if(tab==2){
   for(int j=0;j<6&&j+page*6<pilot.records.Count;j++)Txt(113,344+j*55,pilot.records[j+page*6],22,Paper);
   if(pilot.records.Count==0)Txt(114,356,"取得履歴はありません",22,Quiet);
   Pages(pilot.records.Count,6,114,718);return;
  }
  if(book&&tab==1){
   Art(missions,1,105,347,600,337,2);
   Txt(762,376,pilot.sorties>0?"ORE-EATER":"未発見",39,Paper);
   Txt(762,475,pilot.sorties>0?"岩殻の胸甲を破壊してコアを狙う。":"ストーリーで交戦すると記録されます",21,Sea);
   Txt(762,549,"討伐数    "+pilot.won,22,Sun);return;
  }
  Txt(890,262,"検索",18,Quiet);var s=Input(956,249,263,query);
  if(s!=query){query=s;page=0;}
  if(Btn(1249,249,248,60,choice==0?"全レアリティ":"レア度   "+choice)){choice=(choice+1)%6;page=0;}
  int count=0;
  int total=book?21:tab==0?pilot.parts.Count:35;
  for(int i=0;i<total;i++){
   int slot,rarity;string name,detail;
   if(book){
    slot=i%7;rarity=1+i/7;
    bool known=i<14||pilot.cleared>0;
    name=slots[slot]+"  "+(known?new[]{"標準","重装","耐熱"}[rarity-1]:"未発見");
    detail=!known?"第1任務で解放":rarity==3?"合金 5・導線 2   耐久 +4":rarity==2?"耐久 +3   重量 +0.6 t":"初期配備";
   }else if(tab==0){
    var a=pilot.parts[i];slot=a.slot;rarity=a.grade+1;
    name=slots[slot]+"  "+a.Series+"    #"+a.id;
    detail="Lv."+a.level+"     "+(a.broken?"完全破損":a.listed?"出品中":pilot.Mounted(i)?"装着中":"保管");
   }else{
    slot=i/5;rarity=1+i%5;name=slots[slot]+"  "+mats[i%5];detail="所持数    "+pilot.stock[i];
   }
   if((choice!=0&&choice!=rarity)||name.IndexOf(query,System.StringComparison.OrdinalIgnoreCase)<0)continue;
   int row=count++-page*8;if(row<0||row>=8)continue;
   int x=95+row%2*707,y=334+row/2*92;
   Box(x,y,692,82,new Color(.06f,.12f,.15f));
   Art(tab==1?supplies:partsArt,tab==1?i%5:slot,x+4,y,81,81);
   Txt(x+99,y+6,name,21,Paper);Txt(x+99,y+44,detail,16,Quiet);
   Txt(x+591,y+23,"R "+rarity,20,rarity>2?Sun:Sea);
  }
  if(count==0)Txt(108,358,"条件に一致する所持品はありません",22,Quiet);
  Pages(count,8,95,715);
 }
 void Workshop(){
  bool supply=screen==ScreenMode.Draw,make=screen==ScreenMode.Factory,fix=screen==ScreenMode.Repair;
  Heading(supply?"素材補給":make?"製造":fix?"修理":"強化",supply?"部位別の素材のみ排出   /   端末内の試遊用抽選":make?"同時に製造できるのは 1 件です":"対象を選択して状態を確認");
  SlotList();int s=focusSlot;
  if(supply){
   int[] rate={50,27,15,6,2};
   for(int i=0;i<5;i++){
    int x=478+i*204;
    Box(x,276,188,270,new Color(.06f,.12f,.15f));
    Art(supplies,i,x+23,289,138,138);
    Txt(x+18,425,mats[i]+"   R"+(i+1),20,Paper);
    Txt(x+18,470,rate[i]+"%   x"+(i<2?3:1),18,Sea);
    Txt(x+18,505,"所持  "+pilot.stock[s*5+i],16,Quiet);
   }
   Txt(478,568,pilot.lastDraw==""?"合金・導線は製造に使用します":pilot.lastDraw,25,Sun);
   if(Btn(477,650,454,74,"1回    /    100 コイン",true))Pull(s,1,rate);
   if(Btn(957,650,484,74,"10回    /    不思議な石 10"))Pull(s,10,rate);
   return;
  }
  if(make){
   Art(partsArt,s,475,286,271,271);
   Txt(804,283,slots[s]+"   /   耐熱型   R3",32,Paper);
   Txt(804,360,"耐久 +4     必要ランク 2     製造時間 30 秒",19,Sea);
   Txt(804,423,"合金   "+pilot.stock[s*5]+" / 5      導線   "+pilot.stock[s*5+1]+" / 2",24,Paper);
   if(pilot.job>=0){
    long left=System.Math.Max(0,pilot.due-Pilot.Clock);
    Txt(488,597,slots[pilot.job]+"   耐熱型   /   "+(left>0?"残り "+left+" 秒":"完成"),24,Sun);
    if(left==0&&Btn(909,577,467,79,"受け取る",true)&&pilot.Collect()){SavePilot();Say("所持品に追加しました");}
   }else if(pilot.cleared==0)Txt(811,527,"第1任務のクリアでレシピ解放",22,Sun);
   else if(Btn(806,522,486,77,"製造を開始",true)){if(pilot.StartJob(s)){SavePilot();Say("製造中です");}else Say("必要素材が不足しています");}
   return;
  }
  int n=0;
  for(int i=0;i<pilot.parts.Count;i++){
   var a=pilot.parts[i];if(a.slot!=s)continue;
   int j=n++-page*4;if(j<0||j>=4)continue;
   int y=265+j*102;
   Art(partsArt,s,483,y,88,88);
   Txt(602,y,slots[s]+"  "+a.Series+"  #"+a.id+"   Lv."+a.level,22,Paper);
   int cost=fix?2:1+a.level/4;
   string status=a.listed?"出品中":fix?(a.broken?"完全破損   /   合金 2":"修理不要"):a.broken?"修理が必要":a.level>=20?"上限":"耐久 +1   合金 "+cost+"   50 C";
   Txt(602,y+42,status,18,Quiet);
   int id=i;
   if(Btn(1183,y+7,246,63,fix?"修理する":"強化する")){
    if(a.listed||(fix?!a.broken:a.broken||a.level>=20))Say(status);
    else if(pilot.stock[s*5]<cost||(!fix&&pilot.coins<50))Say("素材またはコインが不足しています");
    else Ask(fix?"合金 2 個で修理しますか？":"合金 "+cost+" 個と 50 C で Lv."+(a.level+1)+" に強化しますか？",()=>{
     bool ok=fix?pilot.Repair(id):pilot.Improve(id);Say(ok?"整備が完了しました":"整備できません");});
   }
  }
  Pages(n,4,482,702);Txt(940,710,"部位用合金    "+pilot.stock[s*5]+" 個",22,Sea);
 }
 void Pull(int s,int times,int[] rate){
  if(times==1&&pilot.coins<100||times==10&&pilot.stones<10){Say("残高が不足しています");return;}
  if(times==1)pilot.coins-=100;else pilot.stones-=10;
  int[] result=new int[5];
  for(int k=0;k<times;k++){
   int roll=Random.Range(0,100),r=0;while(r<4&&roll>=rate[r])roll-=rate[r++];
   int qty=r<2?3:1;result[r]+=qty;pilot.stock[s*5+r]+=qty;
  }
  pilot.draws+=times;pilot.lastDraw=slots[s]+"   ";
  for(int i=0;i<5;i++)if(result[i]>0)pilot.lastDraw+=mats[i]+" x"+result[i]+"   ";
  pilot.Log(pilot.lastDraw);SavePilot();Say("補給完了    /    "+times+" 回");
 }
}
}
