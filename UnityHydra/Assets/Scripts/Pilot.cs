using System;
using System.Collections.Generic;
using UnityEngine;
using Hydra.Game;

namespace Hydra {
// Offline view model. Never import these balances or permissions into a live account.
[Serializable] public class ComponentItem {
 public int slot,grade,level=1,id,ask;
 public bool broken,listed;
 public ComponentItem(int s,int g,int n){slot=s;grade=g;id=n;}
 public int Bonus {get{return level-1+(grade==2?4:0);}}
 public string Series {get{return grade==0?"標準":grade==1?"重装":"耐熱";}}
}
[Serializable] public class Pilot {
 public string name="",unit="AEGIS-01",day="",lastDraw="",week="";
 public int emblem,paint,light,mark,coins=2500,stones=30,xp,rank=1,cleared,sorties,won,daily,weekly,skill;
 public int quality=1,route,serial,job=-1,crafts,draws;
 public long due;
 public bool dayClaim,eventClaim,touch;
 public float sound=.6f,sense=1;
 public int[] mounts=new int[7],stock=new int[35],friends={1,2,0,0},price=new int[4];
public List<ComponentItem> parts=new List<ComponentItem>();
  public List<string> records=new List<string>(),chat=new List<string>();
  public RosterData roster=new RosterData();
 public static long Clock {get{return DateTime.UtcNow.Ticks/TimeSpan.TicksPerSecond;}}
 public static Pilot Create(int kit){
  var p=new Pilot();
  for(int i=0;i<7;i++){
   p.Add(i,0);p.Add(i,1);p.mounts[i]=2*i+((kit>>i)&1);
   p.stock[5*i]=8;p.stock[5*i+1]=3;
  }
  p.Calendar();p.EnsureRoster();return p;
 }
 public void Calendar(){
  string d=DateTime.UtcNow.ToString("yyyyMMdd");
  if(day!=d){day=d;daily=0;dayClaim=false;}
  string w=DateTime.UtcNow.AddDays(-((int)DateTime.UtcNow.DayOfWeek+6)%7).ToString("yyyyMMdd");
  if(week!=w){week=w;weekly=0;eventClaim=false;}
 }
 public void Add(int s,int g){parts.Add(new ComponentItem(s,g,++serial));}
 public ComponentItem At(int slot){return parts[mounts[slot]];}
 public bool Mounted(int i){return Array.IndexOf(mounts,i)>=0;}
 public bool Broken {get{for(int i=0;i<7;i++)if(At(i).broken)return true;return false;}}
 public int Kit {get{int k=0;for(int i=0;i<7;i++)if(At(i).grade==1)k|=1<<i;return k;}}
 public void Log(string msg){records.Insert(0,msg);if(records.Count>20)records.RemoveAt(20);}
 public bool CanFit(int i){return !parts[i].broken&&!parts[i].listed&&(parts[i].grade!=2||rank>=2);}
 public int Need {get{return 100+50*(rank-1);}}
 public int Reward(bool win,int chapter,int broken){
  Calendar();sorties++;daily++;weekly++;
  int bonus=0;
  if(win){won++;if(chapter==cleared){cleared++;bonus=300;stones+=3;}}
  int cash=(win?500:100)+bonus;coins+=cash;
  xp+=win?100:25;while(xp>=Need){xp-=Need;rank++;}
  for(int i=0;i<7;i++){if((broken&(1<<i))!=0)At(i).broken=true;stock[i*5]+=win?3:2;}
  Log("作戦 "+(win?"成功":"終了")+"    +"+cash+" C");return cash;
 }
 public bool StartJob(int s){
  if(job>=0||cleared==0||stock[s*5]<5||stock[s*5+1]<2)return false;
  stock[s*5]-=5;stock[s*5+1]-=2;job=s;due=Clock+30;return true;
 }
 public bool Collect(){
  if(job<0||Clock<due)return false;
  Add(job,2);job=-1;crafts++;Log("耐熱型パーツを製造");return true;
 }
 public bool Improve(int i){
  var a=parts[i];int cost=1+a.level/4;
  if(a.broken||a.listed||a.level>=20||stock[a.slot*5]<cost||coins<50)return false;
  stock[a.slot*5]-=cost;coins-=50;a.level++;return true;
 }
 public bool Repair(int i){
  var a=parts[i];if(!a.broken||stock[5*a.slot]<2)return false;
  stock[5*a.slot]-=2;a.broken=false;return true;
 }
public Battle Assemble(int preview=-1){
    int kit=Kit;
    if(preview>=0){int bit=1<<parts[preview].slot;kit=parts[preview].grade==1?kit|bit:kit&~bit;}
    Battle b=new Battle(kit);
    for(int s=0;s<7;s++){
      var part=preview>=0&&parts[preview].slot==s?parts[preview]:At(s);
      b.Part[s]+=part.Bonus;b.Extra[s]=part.Bonus;b.MaxHP+=part.Bonus;
    }
    ApplyMech(b);
    if(skill==1)b.MaxFuel+=10;
    if(skill==2)b.MaxShield+=10;
    b.HP=b.MaxHP;b.Fuel=b.MaxFuel;b.Shield=b.MaxShield;
    return b;
  }
  public void EnsureRoster(){
    if(roster==null)roster=new RosterData();
    MechSystem.EnsureStarter(roster);
    MechSystem.EnsureMaterials(roster);
  }
  public MechState SelectedMech{get{return roster==null?null:MechSystem.Selected(roster);}}
  void ApplyMech(Battle b){
    var m=SelectedMech;var d=m==null?null:Catalog.ById(m.id);if(d==null)return;
    b.MaxHP+=d.hp+m.en[0]*d.hpPer;
    b.MaxShield+=d.en+m.en[6]*d.enPer;
    b.MaxFuel+=d.en+m.en[6]*d.enPer;
    b.Mass+=d.mass;
    b.HP=Mathf.Min(b.HP,b.MaxHP);
    b.Shield=Mathf.Min(b.Shield,b.MaxShield);
    b.Fuel=Mathf.Min(b.Fuel,b.MaxFuel);
  }
}
}
