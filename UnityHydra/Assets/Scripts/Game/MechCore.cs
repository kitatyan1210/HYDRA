using System;
using System.Collections.Generic;

namespace Hydra.Game {
  public enum Rarity { N = 0, R = 1, SR = 2, SSR = 3, UR = 4 }

  [Serializable]
  public class MechDef {
    public string id = "";
    public string name = "";
    public string modelId = "";
    public string description = "";
    public int rarity;
    public double weight = 1;
    public bool modelAvailable;
    public int hp, atk, def, spd, acc, eva, en, crit;
    public int hpPer, atkPer, defPer, spdPer, accPer, evaPer, enPer, critPer;
    public float mass;
  }

  [Serializable]
  public class MechState {
    public string id = "";
    public int[] en = new int[8];
    public int currentHp;
    public int maxHp;
  }

  [Serializable]
  public class MatItem {
    public string id = "";
    public int count;
  }

  [Serializable]
  public class RosterData {
    public List<MechState> mechs = new List<MechState>();
    public List<MatItem> materials = new List<MatItem>();
    public string selected = "";
  }

  public static class Catalog {
    public static readonly MechDef[] All = new MechDef[] {
      new MechDef {
        id="aegis-01", name="AEGIS-01", modelId="aegis-01", modelAvailable=true, rarity=(int)Rarity.SSR, weight=18,
        description="黒鉄の多層装甲と赤い発光ラインを備えた重強襲型。",
        hp=720,atk=118,def=96,spd=72,acc=88,eva=70,en=80,crit=22,
        hpPer=9,atkPer=7,defPer=6,spdPer=4,accPer=3,evaPer=3,enPer=5,critPer=1,mass=46.5f
      },
      new MechDef {
        id="bay-07-heavy", name="BAY-07 HEAVY", modelId="pending-heavy", modelAvailable=false, rarity=(int)Rarity.UR, weight=5,
        description="巨大な肩装甲と露出した機械関節を持つ重装型。FBX未提供のため現時点では抽選対象外。",
        hp=1050,atk=96,def=190,spd=42,acc=70,eva=38,en=70,crit=14,
        hpPer=12,atkPer=5,defPer=10,spdPer=2,accPer=2,evaPer=2,enPer=4,critPer=1,mass=78f
      },
      new MechDef {
        id="lumen-fast", name="LUMEN-F", modelId="pending-fast", modelAvailable=false, rarity=(int)Rarity.SSR, weight=9,
        description="白の流線装甲と背部フィンを持つ高速型。FBX未提供のため現時点では抽選対象外。",
        hp=560,atk=92,def=62,spd=150,acc=104,eva=118,en=96,crit=34,
        hpPer=6,atkPer=6,defPer=3,spdPer=9,accPer=6,evaPer=8,enPer=6,critPer=2,mass=34f
      },
      new MechDef {
        id="sniper-01", name="SNIPER-01", modelId="pending-sniper", modelAvailable=false, rarity=(int)Rarity.SSR, weight=7,
        description="長距離武装と精密センサーを持つ狙撃型。FBX未提供のため現時点では抽選対象外。",
        hp=640,atk=148,def=74,spd=86,acc=136,eva=64,en=90,crit=60,
        hpPer=7,atkPer=9,defPer=4,spdPer=4,accPer=8,evaPer=2,enPer=5,critPer=4,mass=41f
      }
    };

    public static MechDef ById(string id) {
      if(string.IsNullOrEmpty(id)) return null;
      foreach(var d in All) if(d.id==id) return d;
      return null;
    }

    public static MechDef[] Pool() {
      var list=new List<MechDef>();
      foreach(var d in All) if(d.modelAvailable) list.Add(d);
      return list.ToArray();
    }

    public static int StatCount { get { return 8; } }

    public static string StatName(int i) {
      switch(i) {
        case 0: return "HP";
        case 1: return "ATK";
        case 2: return "DEF";
        case 3: return "SPD";
        case 4: return "ACC";
        case 5: return "EVA";
        case 6: return "EN";
        case 7: return "CRIT";
      }
      return "-";
    }

    public static int StatBase(MechDef d, int i) {
      switch(i) {
        case 0: return d.hp;
        case 1: return d.atk;
        case 2: return d.def;
        case 3: return d.spd;
        case 4: return d.acc;
        case 5: return d.eva;
        case 6: return d.en;
        case 7: return d.crit;
      }
      return 0;
    }

    public static int StatPer(MechDef d, int i) {
      switch(i) {
        case 0: return d.hpPer;
        case 1: return d.atkPer;
        case 2: return d.defPer;
        case 3: return d.spdPer;
        case 4: return d.accPer;
        case 5: return d.evaPer;
        case 6: return d.enPer;
        case 7: return d.critPer;
      }
      return 0;
    }

    public static int Effective(MechState s, int i) {
      var d=ById(s.id);
      if(d==null) return 0;
      int lvl=i<s.en.Length?s.en[i]:0;
      return StatBase(d,i)+lvl*StatPer(d,i);
    }

    public static int MaxHp(MechState s) {
      var d=ById(s.id);
      if(d==null) return 0;
      int lvl=s.en.Length>0?s.en[0]:0;
      return d.hp+lvl*d.hpPer;
    }
  }

  public static class MaterialNames {
    public static string Name(string id) {
      switch(id) {
        case "alloy": return "特殊合金";
        case "drive": return "駆動ユニット";
        case "chip": return "制御チップ";
        case "core": return "エネルギーコア";
        case "weapon": return "武装素材";
        case "duplicate": return "重複機体";
      }
      return id;
    }
  }

  public static class GachaConfig {
    public const int SingleCost = 1000;
    public const int TenCost = 9000;
    public const int RarityCount = 5;
    public static readonly int[] RarityWeights = { 50, 30, 15, 4, 1 };
  }

  public static class GachaEngine {
    public static List<MechDef> RollPack(int count, Random rng) {
      var pool=Catalog.Pool();
      var result=new List<MechDef>(count);
      if(count<=0||pool.Length==0) return result;
      for(int k=0;k<count;k++) {
        int roll=rng.Next(100);
        int acc=0, pick=-1;
        for(int r=0;r<GachaConfig.RarityCount;r++) {
          acc+=GachaConfig.RarityWeights[r];
          if(roll<acc) { pick=r; break; }
        }
        if(pick<0) pick=GachaConfig.RarityCount-1;
        var same=new List<MechDef>();
        foreach(var d in pool) if(d.rarity==pick) same.Add(d);
        if(same.Count==0) { result.Add(pool[rng.Next(pool.Length)]); continue; }
        double total=0;
        foreach(var d in same) total+=d.weight;
        double x=rng.NextDouble()*total, hit=0;
        MechDef chosen=same[same.Count-1];
        foreach(var d in same) { hit+=d.weight; if(x<=hit) { chosen=d; break; } }
        result.Add(chosen);
      }
      return result;
    }

    public static bool CanAfford(int coins, int count) {
      int cost=count==10?GachaConfig.TenCost:GachaConfig.SingleCost;
      return coins>=cost;
    }

    public static int Cost(int count) {
      return count==10?GachaConfig.TenCost:GachaConfig.SingleCost;
    }
  }

  public static class MechSystem {
    public const int MaxEnhance = 10000;
    public const string DuplicateMaterial = "duplicate";

    public static MechState Find(RosterData r, string id) {
      if(r==null||string.IsNullOrEmpty(id)) return null;
      foreach(var m in r.mechs) if(m.id==id) return m;
      return null;
    }

    public static MechState Selected(RosterData r) {
      return r==null?null:Find(r,r.selected);
    }

    public static void EnsureStarter(RosterData r) {
      if(r==null) return;
      if(r.mechs.Count==0) {
        var def=Catalog.ById("aegis-01");
        if(def!=null) {
          var m=new MechState();
          m.id=def.id; m.maxHp=def.hp; m.currentHp=def.hp;
          for(int i=0;i<8;i++) m.en[i]=0;
          r.mechs.Add(m); r.selected=m.id;
        }
      }
      if(string.IsNullOrEmpty(r.selected)||Find(r,r.selected)==null){
        if(r.mechs.Count>0) r.selected=r.mechs[0].id;
        else r.selected="";
      }
    }

    public static void EnsureMaterials(RosterData r) {
      if(r==null) return;
      foreach(var m in r.materials)
        if(m.count<=0) m.count=0;
    }

    public static int MaterialCount(RosterData r, string id) {
      if(r==null) return 0;
      foreach(var m in r.materials) if(m.id==id) return m.count;
      return 0;
    }

    public static bool AddMaterial(RosterData r, string id, int amount) {
      if(r==null||amount<=0) return false;
      foreach(var m in r.materials) if(m.id==id) { m.count+=amount; return true; }
      r.materials.Add(new MatItem{id=id,count=amount});
      return true;
    }

    public static bool ConsumeMaterial(RosterData r, string id, int amount) {
      if(amount<=0) return true;
      int have=MaterialCount(r,id);
      if(have<amount) return false;
      foreach(var m in r.materials) if(m.id==id) { m.count-=amount; if(m.count<=0)m.count=0; return true; }
      return false;
    }

    public static int EnhanceCost(int level) {
      double v=48.0*Math.Pow(1+level,1.35);
      if(v>int.MaxValue) return int.MaxValue;
      return (int)Math.Ceiling(v);
    }

    public static string EnhanceCostText(int level) {
      int c=EnhanceCost(level);
      return c>=int.MaxValue?"上限":c.ToString();
    }

    public static bool TryEnhance(RosterData r, string mechId, int stat, out string message) {
      message="";
      var m=Find(r,mechId);
      var d=Catalog.ById(mechId);
      if(m==null||d==null) { message="機体が見つかりません"; return false; }
      if(stat<0||stat>=Catalog.StatCount) { message="部位が不正です"; return false; }
      if(m.en[stat]>=MaxEnhance) { message="上限に到達しています"; return false; }
      string mat=stat==0?"alloy":stat==1||stat==7?"weapon":stat==2?"alloy":stat==3?"drive":stat==4||stat==5?"chip":"core";
      int cost=EnhanceCost(m.en[stat]);
      if(!ConsumeMaterial(r,mat,1)) { message=MaterialNames.Name(mat)+" が不足しています"; return false; }
      m.en[stat]++;
      if(stat==0) {
        int newMax=Catalog.MaxHp(m);
        m.currentHp=Math.Min(newMax,m.currentHp+(newMax-m.maxHp));
        m.maxHp=newMax;
      }
      message=Catalog.StatName(stat)+" を Lv."+m.en[stat]+" に強化しました";
      return true;
    }

    public static string MaterialForStat(int stat) {
      switch(stat) {
        case 0: return "alloy";
        case 1: return "weapon";
        case 2: return "alloy";
        case 3: return "drive";
        case 4: return "chip";
        case 5: return "chip";
        case 6: return "core";
        case 7: return "weapon";
      }
      return "core";
    }

    public static int RepairCost(MechState m) {
      if(m==null||m.maxHp<=m.currentHp) return 0;
      long diff=(long)m.maxHp-m.currentHp;
      long cost=(diff*15+99)/100;
      if(cost>int.MaxValue) return int.MaxValue;
      return (int)cost;
    }

    public static bool TryRepair(RosterData r, string mechId, ref int coins, out string message) {
      message="";
      var m=Find(r,mechId);
      if(m==null) { message="機体が見つかりません"; return false; }
      int cost=RepairCost(m);
      if(cost==0) { message="既に満タンです"; return false; }
      if(cost>=int.MaxValue||coins<cost) { message="コインが不足しています"; return false; }
      coins-=cost;
      m.currentHp=m.maxHp;
      message="修理が完了しました（-"+cost+" G）";
      return true;
    }

    public static void ApplyDuplicate(RosterData r, MechDef def) {
      if(def==null) return;
      if(Find(r,def.id)!=null) AddMaterial(r,DuplicateMaterial,1);
    }

    public static int TotalEnhance(MechState m) {
      if(m==null) return 0;
      int t=0; for(int i=0;i<m.en.Length;i++) t+=m.en[i]; return t;
    }
  }
}