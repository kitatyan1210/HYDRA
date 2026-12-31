using System;
using Hydra;
class PilotTests {
 static void Test(bool ok,string label){if(!ok)throw new Exception(label);Console.WriteLine("PASS "+label);}
 static void Main(){
  var p=Pilot.Create(64);
  Test(p.Kit==64&&p.mounts.Length==7&&p.parts.Count==14,"first load");
  Test(p.Assemble().MaxFuel==135,"engine power");
  Test(p.Assemble(12).MaxFuel==100&&p.Kit==64,"preview isolation");
  Test(!p.StartJob(1),"recipe gate");
  Test(p.Reward(true,0,4)==800&&p.rank==2&&p.cleared==1,"first clear");
  Test(p.Reward(true,0,4)==500&&p.cleared==1,"repeat clear");
  Test(p.Broken&&!p.CanFit(4)&&!p.Improve(4),"damage gate");
  Test(p.Repair(4)&&!p.Repair(4)&&!p.Broken,"repair once");
  Test(p.StartJob(1)&&!p.StartJob(2)&&!p.Collect(),"queue and timer");
  p.due=0;
  Test(p.Collect()&&!p.Collect()&&p.parts.Count==15,"collect once");
  p.mounts[1]=14;
  Test(p.Assemble().Part[1]==52,"manufactured bonus");
  int cash=p.coins;p.stock[5]=0;
  Test(!p.Improve(14)&&p.coins==cash,"no partial debit");
  p.stock[5]=1000;
  for(int i=0;i<19;i++)if(!p.Improve(14))throw new Exception("upgrade");
  Test(!p.Improve(14)&&p.parts[14].level==20&&p.Assemble().MaxPart(1)==71,"upgrade cap");
  var b=p.Assemble();b.Drill=1;
  for(int i=0;i<600;i++)b.Step(new Command(),1f/60);
  Test(b.HP==b.MaxHP&&b.Enemy.Len==0,"stationary drill");
  b.Drill=2;b.Step(new Command(),1f/60);
  Test(b.HP==b.MaxHP&&b.Enemy.Len>0,"moving drill");
  p.day="old";p.dayClaim=true;p.Calendar();
  Test(!p.dayClaim&&p.daily==0,"daily reset");
 }
}
