namespace Hydra {
public sealed partial class Sortie {
 int invited=-1;
 string listing="300",audit="変更なし";
 bool maintenance,suspended;
 void NetworkGUI(){
  const string demo="デモ    /    この端末内のみ・外部への送信なし";
  switch(screen){
   case ScreenMode.Lobby:
    Heading(mode==1?"協力討伐":"対人戦",demo);
    if(!queue){
     if(mode==1)Tabs(91,260,330,"公開マッチ","フレンド招待");
     else Tabs(91,260,332,"1対1 ランク","2対2 ランク","1対1 フレンド","2対2 フレンド");
    }
    int size=mode==1||tab%2==1?4:2;
    for(int i=0;i<size;i++){
     int x=98+i*350;
     Box(x,361,326,166,Night);Chip(x+24,392,"0"+(i+1),Sea);
     Txt(x+24,451,i==0?pilot.name:i==1&&invited>=0?peer[invited]+" 招待中":"空き枠",23,Paper);
    }
    Txt(100,564,queue?"マッチング画面の確認中。実際の対戦には接続しません。":"準備完了後にマッチングを確認できます",21,Sun);
    if(Btn(99,642,307,66,"フレンド招待")&&!queue)Go(ScreenMode.Social);
    if(Btn(435,642,303,66,ready?"準備を解除":"準備完了",false,ready)&&!queue)ready=!ready;
    if(Btn(781,642,389,66,queue?"検索を取消":"マッチング開始",true)){
     if(pilot.Broken)Say("破損部位を修理してください");else if(!ready)Say("準備完了が必要です");else queue=!queue;
    }break;
   case ScreenMode.Ranking:
    Heading("ランキング",demo);
    Tabs(97,258,287,"1対1","2対2","個人評価");
    for(int i=0;i<4;i++){
     int y=353+71*i;Txt(119,y,"0"+(i+1),23,Sun);Txt(265,y,peer[(i+tab)%4],23,Paper);
     Txt(1158,y,(1876+tab*31-148*i)+"  PT",22,Sea);
    }
    Txt(116,679,pilot.name+"     /     未集計",22,Quiet);break;
   case ScreenMode.Social:
    Heading("フレンド",demo);
    query=Input(93,259,416,query);Txt(530,271,"名前で検索",19,Quiet);
    for(int i=0;i<4;i++){
     if(peer[i].IndexOf(query,System.StringComparison.OrdinalIgnoreCase)<0)continue;
     if(Btn(93,348+84*i,466,69,peer[i]+"    "+new[]{"未登録","フレンド","申請あり","申請中","ブロック"}[pilot.friends[i]],false,selected==i))selected=i;
    }
    int friend=selected,state=pilot.friends[friend];string user=peer[friend];
    Txt(725,261,user,28,Sea);
    if(Btn(726,330,222,61,new[]{"申請","解除","承認","取消","ブロック解除"}[state])){
     pilot.friends[friend]=new[]{3,0,1,0,0}[state];if(invited==friend)invited=-1;SavePilot();
    }
    if(Btn(964,330,235,61,"ブロック")){pilot.friends[friend]=4;if(invited==friend)invited=-1;SavePilot();}
    if(Btn(1215,330,210,61,"通報"))Ask("通報をデモ履歴に記録しますか？",()=>{pilot.Log(user+" を通報（デモ）");Say("端末内に記録しました");});
    if(state==1){
     int line=0;
     foreach(string m in pilot.chat)if(m.StartsWith(user+"  ")&&line<3)Txt(727,512-44*line++,m,18,Paper);
     draft=Input(725,570,532,draft,22);
     if(Btn(1270,570,155,60,"送信")&&draft.Trim()!=""){pilot.chat.Insert(0,user+"  "+draft.Trim());if(pilot.chat.Count>30)pilot.chat.RemoveAt(30);draft="";SavePilot();}
     if(Btn(727,663,465,65,"ロビーに招待",true)){invited=friend;if(mode!=2)mode=1;Go(ScreenMode.Lobby);tab=mode==1?1:2;}
    }else Txt(727,456,"承認後に招待とテキストを利用できます",21,Quiet);
    break;
   case ScreenMode.Market:
    Heading("取引所",demo);Tabs(94,252,260,"購入","出品","交換","履歴");
    if(tab==0){
     for(int i=0;i<4;i++){
      int item=i,cost=230+i*70,y=345+i*94;
      Art(partsArt,i,108,y,78,78);Txt(207,y+12,peer[i]+"    /    "+slots[i]+"  重装    Lv.1    正常",22,Paper);
      if(Btn(1084,y,337,64,pilot.price[i]==1?"売約済み":cost+" C で購入")&&pilot.price[i]!=1){
       Ask("手数料 0 C    "+cost+" C で購入しますか？",()=>{
        if(pilot.coins<cost){Say("コインが不足しています");return;}
        pilot.coins-=cost;pilot.price[item]=1;pilot.Add(item,1);pilot.Log("購入  "+slots[item]+"  -"+cost+" C");});
      }
     }
    }else if(tab==3){
     for(int i=0;i<6&&i+page*6<pilot.records.Count;i++)Txt(114,341+i*55,pilot.records[i+page*6],21,Paper);
     Pages(pilot.records.Count,6,96,701);
    }else{
     if(tab==1){Txt(104,346,"出品価格  C",20,Quiet);listing=Input(302,332,225,listing,6);}
     else Txt(104,346,"余剰パーツを標準右腕と交換します   /   手数料 0 C",21,Sea);
     int count=0;
     for(int i=0;i<pilot.parts.Count;i++){
      var a=pilot.parts[i];if(pilot.Mounted(i)||a.broken)continue;
      int row=count++-page*3;if(row<0||row>=3)continue;
      int id=i,y=415+row*88;
      Txt(118,y+9,slots[a.slot]+"  "+a.Series+"  #"+a.id+"    Lv."+a.level+"    正常"+(a.listed?"    出品中 "+a.ask+" C":""),22,Paper);
      if(Btn(1058,y,338,63,a.listed?"出品を取消":tab==1?"出品する":"交換する")){
       if(a.listed){a.listed=false;pilot.Log("出品取消 #"+a.id);SavePilot();}
       else if(tab==1){
        int cost;if(!int.TryParse(listing,out cost)||cost<1||cost>999999)Say("価格は 1〜999999 です");
        else Ask(cost+" C で出品しますか？    手数料 0 C",()=>{a.listed=true;a.ask=cost;pilot.Log("出品  #"+a.id+"   "+cost+" C");});
       }else Ask("#"+a.id+" を標準右腕と交換しますか？",()=>{pilot.parts[id]=new ComponentItem(2,0,++pilot.serial);pilot.Log("交換  #"+a.id+"  >  標準右腕");});
      }
     }
     Pages(count,3,106,705);
    }break;
   case ScreenMode.Admin:
    if(!adminPreview)return;
    Heading("運営管理",demo);
    Tabs(94,257,264,"マスタ","利用者","イベント","稼働状況","監査");
    if(tab==0)Txt(105,395,"素材補給   R1 50%    R2 27%    R3 15%    R4 6%    R5 2%",22,Paper);
    if(tab==1&&Btn(105,388,574,71,suspended?"KITE   停止解除":"KITE   利用停止")){suspended=!suspended;audit="利用停止  "+suspended;}
    if(tab==2)Txt(105,388,"週次任務   /   出撃 3 回   /   不思議な石 5 個",22,Paper);
    if(tab==3&&Btn(105,388,574,71,maintenance?"メンテナンス解除":"メンテナンス開始")){maintenance=!maintenance;audit="メンテナンス  "+maintenance;}
    if(tab==4)Txt(105,389,audit,22,Paper);
    Txt(106,631,"売上・障害・不正検知   /   データ未接続",22,Quiet);break;
  }
 }
}
}
