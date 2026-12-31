using UnityEngine;
using Hydra.Game;

namespace Hydra {
  public sealed partial class Sortie {
    int gachaPage;
    string gachaResult="";
    void HangarGUI() {
      Heading("格納庫","完成機体の管理・強化・修理");
      // left list
      Box(50,140,360,650,new Color(.05f,.1f,.13f));
      Txt(70,160,"所有機体",22,Sea);
      int n=0;
      var r=pilot.roster;
      foreach(var m in r.mechs) {
        var d=Catalog.ById(m.id); if(d==null) continue;
        int y=195+n*78;
        if(y+70>780) break;
        if(Btn(62,y,336,66,d.name+"   "+(d.rarity==4?"UR":d.rarity==3?"SSR":d.rarity==2?"SR":d.rarity==1?"R":"N"),false,r.selected==m.id)) {
          r.selected=m.id; pilot.unit=d.name; SavePilot();
        }
        Txt(230,y+42,"Lv "+MechSystem.TotalEnhance(m)+"   HP "+m.currentHp+"/"+m.maxHp,15,Quiet);
        n++;
      }
      if(r.mechs.Count==0) Txt(72,200,"機体がありません",18,Quiet);
      // center preview area (camera shows model)
      Box(430,140,760,560,new Color(.06f,.12f,.15f));
      Txt(450,155,"3D プレビュー",18,Quiet);
      // right detail
      Box(1210,140,340,650,new Color(.05f,.1f,.13f));
      var sel=MechSystem.Selected(r);
      var def=sel==null?null:Catalog.ById(sel.id);
      if(def!=null) {
        Txt(1230,160,def.name,24,Paper);
        Txt(1230,195,"レアリティ "+(def.rarity==4?"UR":def.rarity==3?"SSR":def.rarity==2?"SR":def.rarity==1?"R":"N"),18,Sea);
        Txt(1230,225,"重量 "+def.mass.ToString("0.0")+" t",17,Quiet);
        Txt(1230,245,def.description,16,Quiet);
        Txt(1230,320,"性能（強化込み）",20,Sea);
        for(int i=0;i<Catalog.StatCount;i++) {
          int y=350+i*42;
          Txt(1230,y,Catalog.StatName(i),16,Paper);
          Txt(1360,y,Catalog.Effective(sel,i).ToString(),18,Sea);
          int cost=MechSystem.EnhanceCost(sel.en[i]);
          string label=sel.en[i]>=MechSystem.MaxEnhance?"上限":"強化  -"+MaterialNames.Name(MechSystem.MaterialForStat(i))+" 1";
          if(Btn(1460,y-4,90,36,label)) {
            string msg;
            if(MechSystem.TryEnhance(r,r.selected,i,out msg)) { SavePilot(); Say(msg); } else Say(msg);
          }
        }
        Txt(1230,690,"HP "+sel.currentHp+" / "+sel.maxHp,18,Paper);
        int rc=MechSystem.RepairCost(sel);
        if(Btn(1230,720,320,54,rc==0?"完全修復済み":"修理  "+rc+" G",rc>0)) {
          string msg;
          if(MechSystem.TryRepair(r,r.selected,ref pilot.coins,out msg)) { SavePilot(); Say(msg); } else Say(msg);
        }
      } else {
        Txt(1230,170,"機体を選択してください",18,Quiet);
      }
      // bottom buttons
      if(Btn(50,800,240,48,"ガチャ")) Go(ScreenMode.Gacha);
      if(Btn(300,800,240,48,"素材一覧")) Go(ScreenMode.Materials);
    }

    void GachaGUI() {
      Heading("ガチャ","完成機体を獲得   /   1回 1000 G   /   10連 9000 G");
      Box(50,140,760,620,new Color(.05f,.1f,.13f));
      Txt(70,160,"排出対象（モデル提供済みのみ）",20,Sea);
      int n=0;
      foreach(var d in Catalog.Pool()) {
        int y=195+n*74;
        Txt(70,y,d.name+"   "+(d.rarity==4?"UR":d.rarity==3?"SSR":d.rarity==2?"SR":"R"),22,Paper);
        Txt(70,y+30,"重み "+d.weight.ToString("0")+"  /  基礎HP "+d.hp,16,Quiet);
        n++;
      }
      if(Catalog.Pool().Length==0) Txt(70,200,"提供済みモデルがありません",18,Sun);
      Box(830,140,720,620,new Color(.05f,.1f,.13f));
      Txt(850,160,"結果",20,Sea);
      Txt(850,195,gachaResult==""?"未実行":gachaResult,18,Paper);
      if(Btn(850,700,240,58,"1回   1000 G",true)) PullGacha(1);
      if(Btn(1110,700,240,58,"10連  9000 G",true)) PullGacha(10);
      Txt(850,770,"残高   "+pilot.coins+" G",22,Sun);
    }

    void PullGacha(int count) {
      int cost=GachaEngine.Cost(count);
      if(pilot.coins<cost) { Say("コインが不足しています"); return; }
      if(Catalog.Pool().Length==0) { Say("排出対象がありません"); return; }
      pilot.coins-=cost;
      var rng=new System.Random();
      var drawn=GachaEngine.RollPack(count,rng);
      var names="";
      foreach(var d in drawn) {
        if(MechSystem.Find(pilot.roster,d.id)!=null) {
          MechSystem.AddMaterial(pilot.roster,MechSystem.DuplicateMaterial,1);
          names+=d.name+"（重複→素材）  ";
        } else {
          var m=new MechState();
          m.id=d.id; m.maxHp=d.hp; m.currentHp=d.hp;
          for(int i=0;i<8;i++) m.en[i]=0;
          pilot.roster.mechs.Add(m);
          names+=d.name+"  ";
        }
      }
      gachaResult=names;
      MechSystem.EnsureStarter(pilot.roster);
      pilot.Log("ガチャ "+count+"連: "+names);
      SavePilot(); Say("ガチャ完了");
    }

    void MaterialsGUI() {
      Heading("素材一覧","強化・修理に使用する素材");
      int n=0;
      foreach(var m in pilot.roster.materials) {
        int y=140+n*78;
        Box(50,y,1500,68,new Color(.05f,.1f,.13f));
        Txt(70,y+14,MaterialNames.Name(m.id),24,Paper);
        Txt(300,y+18,"所持 "+m.count,22,Sea);
        n++;
      }
      if(n==0) Txt(70,160,"素材がありません",20,Quiet);
      Txt(50,800,"コイン   "+pilot.coins+" G",22,Sun);
    }
  }
}