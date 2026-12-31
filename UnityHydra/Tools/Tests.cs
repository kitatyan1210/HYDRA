using System;
using System.IO;
using System.Collections.Generic;
using Hydra;
public class Tests {
 static void Check(bool ok,string name){if(!ok)throw new Exception(name);Console.WriteLine("PASS "+name);}
 static Battle Start(){var b=new Battle(0);b.Next=80;return b;}
 static void Tick(Battle b,Command c,int count){for(int i=0;i<count;i++)b.Step(c,1f/60);}
 static void Main(){
  var names=new HashSet<string>();
  Geometry.Read(File.OpenRead("Assets/Resources/District.bytes"),g=>names.Add(g.Name));
  Battle b=Start();
  Presentation.Draw(b,(id,pos,y,p,s,k)=>{if(!names.Contains(id))throw new Exception(id);});
  Check(names.Contains("Road"),"Blender mesh coverage");
  var heavy=new Battle(127);Tick(b,new Command{Forward=1},25);Tick(heavy,new Command{Forward=1},25);
  Check(heavy.MaxHP>b.MaxHP&&heavy.Velocity.Len<b.Velocity.Len&&heavy.MaxFuel>b.MaxFuel,"FR04 loadout mass and stats");
  for(int i=0;i<7;i++)Check(heavy.Part[i]>b.Part[i],"slot "+i);
  b=Start();Tick(b,new Command{Jump=true},5);Check(b.Player.y>.5f,"jump");
  Tick(b,new Command{Lift=1},180);Check(b.Empty,"thruster interlock");
  Tick(b,new Command(),300);Check(!b.Empty&&b.Player.y==0,"recharge and landing");
  b=Start();Tick(b,new Command{Fire=true},1);Check(b.Ammo[0]==35&&b.Boss<520,"MG hit");
  Tick(b,new Command{Heavy=true},1);Check(b.Ammo[1]==3&&b.Heat>50,"heavy shot");
  Tick(b,new Command{Missile=true},1);float before=b.Boss;Tick(b,new Command(),80);Check(b.Boss<before,"guided missile");
  b=Start();b.Player.z=15;Tick(b,new Command{Blade=true},1);Check(b.Boss==454,"blade");
  b=Start();b.Next=.01f;Tick(b,new Command{Shield=true},2);Check(b.HP==100&&b.Shield==37,"shield blocks beam");
  b=Start();b.Next=.01f;Tick(b,new Command{Dodge=true},1);Check(b.HP==100&&b.Fuel<=75,"invulnerable dodge");
  b=Start();b.Part[0]=0;b.Part[4]=b.Part[5]=0;Tick(b,new Command{Forward=1},15);Check(!b.Locked&&b.Velocity.Len==0,"head and leg failure");
  b=Start();var w=b.City[0];var a=w.Pos+V.Up*2;var d=new V(10,0,0);
  Check(b.Trace(a-d,a+d)<1,"line of sight blocked");
  b.Player=w.Pos+V.Up*w.Size.y;Tick(b,new Command(),1);Check(b.Floor==w.Size.y,"roof landing");
  b.Enemy=w.Pos;Tick(b,new Command(),2);Check(w.Fall>=0&&b.Trace(a-d,a+d)==1&&b.Floor==0,"destruction releases cover");
  b=Start();b.Boss=1;Tick(b,new Command{Fire=true},1);Check(b.Over&&b.Boss==0,"victory");
  b=Start();b.Time=Battle.Limit-.01f;Tick(b,new Command(),1);Check(b.Over,"timeout");
 }
}
