using System;
using System.Collections.Generic;
using System.IO;
namespace Hydra {
public struct V {
 public float x,y,z;
 public V(float x,float y,float z){this.x=x;this.y=y;this.z=z;}
 public static V operator +(V a,V b){return new V(a.x+b.x,a.y+b.y,a.z+b.z);}
 public static V operator -(V a,V b){return new V(a.x-b.x,a.y-b.y,a.z-b.z);}
 public static V operator *(V a,float k){return new V(a.x*k,a.y*k,a.z*k);}
 public float Len{get{return (float)Math.Sqrt(x*x+y*y+z*z);}}
 public V Unit{get{return this*(1/Math.Max(.0001f,Len));}}
 public V Ground{get{return new V(x,0,z);}}
 public V Turn(float angle){float c=(float)Math.Cos(angle),s=(float)Math.Sin(angle);return new V(c*x+s*z,y,c*z-s*x);}
 public static V Up=new V(0,1,0);
 public static float Yaw(V p){return (float)Math.Atan2(p.x,p.z);}
}
public struct Command {
 public float Side,Forward,Lift,Look,Pitch;
 public bool Fire,Heavy,Missile,Blade,Boost,Dodge,Jump,Shield,Lock;
}
public class Lot {
 public V Pos,Size;public int Style;public float Fall=-1;
 public bool Inside(V p,float margin){return Math.Abs(p.x-Pos.x)<Size.x*.5f+margin&&Math.Abs(p.z-Pos.z)<Size.z*.5f+margin;}
 public float Ray(V a,V b){
  V d=b-a;float near=0,far=1;
  if(Fall>=0||!Clip(a.x-Pos.x,d.x,Size.x*.5f,ref near,ref far)||!Clip(a.z-Pos.z,d.z,Size.z*.5f,ref near,ref far)||!Clip(a.y-Size.y*.5f,d.y,Size.y*.5f,ref near,ref far))return 1;
  return near;
 }
 static bool Clip(float a,float d,float h,ref float near,ref float far){
  if(Math.Abs(d)<.00001f)return Math.Abs(a)<=h;
  float l=(-h-a)/d,r=(h-a)/d;
  near=Math.Max(near,Math.Min(l,r));far=Math.Min(far,Math.Max(l,r));return near<=far;
 }
}
public class Rocket {public V P,Dir;public float Life;}
public class Battle {
 public V Player=new V(0,0,37),Enemy,Velocity,Camera,Focus,Aim,Hit,Beam,Blast;
 public float Time,HP=100,Boss=520,Shield=56,Fuel=100,Heat=30,Dash,Strike,Flash,Shock,Explosion,Warning,Ray,Phase,Floor,Land,Pitch,Heading,Recoil,Fracture,Exposed,DashWait,ShieldWait;
 public readonly int[] Extra=new int[7];
 public int Drill;
 public bool Locked=true,Guard,Hot,Empty,Boost;
 public int[] Ammo={36,4,3},Cap={36,4,3},Part={28,48,32,32,35,35,30};
 public float[] Reload=new float[3],Cooldown=new float[4];
 public readonly List<Lot> City=new List<Lot>();
 public readonly Rocket[] Rockets={new Rocket(),new Rocket(),new Rocket()};
 public readonly int Kit;
 public bool Heavy(int i){return (Kit&(1<<i))!=0;}
 static readonly int[] BaseHealth={28,48,32,32,35,35,30};
 public int MaxPart(int i){return BaseHealth[i]+Extra[i]+(Heavy(i)?12:0);}
 public float Mass=42.8f,MaxHP=100,MaxShield=56,MaxFuel=100,Fov=56;
 public const float Limit=600;
 public bool Over{get{return HP<=0||Boss<=0||Time>=Limit;}}
 public V Core{get{return Enemy+V.Up*16.8f;}}
 public float Range{get{return (Core-Player).Len;}}
 public V Facing{get{return new V(0,0,1).Turn(Heading);}}
 public V Right{get{return new V(-Facing.z,0,Facing.x);}}
 public V Muzzle{get{return Player+V.Up*3.02f+Right*1.62f+Facing*2.32f;}}
 public float EnemyYaw{get{return V.Yaw(Player-Enemy);}}
 public float Next=3,Charge;
 public int Turn;
 float fall,damageWait;
 public Battle(int kit){
  Kit=kit;
  for(int i=0;i<7;i++)if(Heavy(i)){Mass+=.6f;Part[i]+=12;MaxHP+=3;}
  HP=MaxHP;Shield=MaxShield=Heavy(3)?71:56;Fuel=MaxFuel=Heavy(6)?135:100;
  int[] h={12,27,18,43,8,35,20,32,16,46,11,23};
  for(int sx=-1;sx<=1;sx+=2)for(int sz=-1;sz<=1;sz+=2)for(int i=0;i<4;i++)for(int j=0;j<4;j++){
   int n=City.Count;
   City.Add(new Lot{Pos=new V(sx*(18+24*i),0,sz*(12+24*j)),Size=new V(11+n*7%5,h[(n*7+3*i)%12],12+n*3%4),Style=(n+j)%3});
  }
  Heading=V.Yaw(Enemy-Player);Camera=Player-Facing*15+Right*5+V.Up*4;Focus=Core;Frame(1);
 }
 public float Trace(V a,V b){float t=1;foreach(var wall in City)t=Math.Min(t,wall.Ray(a,b));return t;}
 public void Step(Command c,float dt){
  if(Over)return;
  Time+=dt;
  Flash=Down(Flash,dt);Shock=Down(Shock,dt);Land=Down(Land,dt);Strike=Down(Strike,dt);
  Dash=Down(Dash,dt);DashWait=Down(DashWait,dt);Ray=Down(Ray,dt);Explosion=Down(Explosion,dt);
  ShieldWait=Down(ShieldWait,dt);Exposed=Down(Exposed,dt);damageWait=Down(damageWait,dt);Recoil=Down(Recoil,dt);
  if(c.Lock)Locked=!Locked;
  if(Part[0]==0)Locked=false;
  if(Locked){Heading=V.Yaw(Enemy-Player);Pitch=0;}
  else{Heading+=c.Look;Pitch=Math.Max(-1,Math.Min(1,Pitch+c.Pitch));}
  Move(c,dt);
  Attack(c,dt);
  if(Drill==2)Enemy.x=(float)Math.Sin(Time)*7;
  if(Boss>0&&(Drill==0||Drill==3))AI(dt);
  Frame(dt);
 }
 // Preserve a minimum orbit radius. Buildings between the rig and pilot cut away in the shader.
 public void Reframe(){Frame(1f);}
 void Frame(float dt){
  float aspect=16f/9;
#if UNITY_5_3_OR_NEWER
  aspect=(float)UnityEngine.Screen.width/Math.Max(1,UnityEngine.Screen.height);
#endif
  float range=(Player-Enemy).Ground.Len;
  float near=1-Math.Min(1,Math.Max(0,(range-12)/27));
  float close=Locked?Math.Min(1,Math.Max(0,(24-range)/14))*Math.Min(1,Math.Max(0,(20-Player.y)/14)):0;
  close=close*close*(3-2*close);
  float pitch=Locked?(float)Math.Atan2(Core.y-Player.y-4,range+14)*.46f:Pitch;
  float distance=(Locked?15.7f+near*2+close*5.4f:14.7f)*Math.Max(1,1.36f/aspect);
  V ray=Facing*(float)Math.Cos(pitch)+V.Up*(float)Math.Sin(pitch);
  V anchor=Player+V.Up*3.15f;
  V shoulder=Right*(Locked?5.2f:3.65f);
  V desired=anchor-ray*distance+shoulder+V.Up*(2.35f+Recoil);
  if(desired.y<1.65f){
   float rise=anchor.y-1.65f;
   desired=anchor+shoulder-Facing*(float)Math.Sqrt(Math.Max(1,distance*distance-rise*rise))-V.Up*rise;
  }
  if(Trace(anchor,desired)<1 && Trace(anchor,desired-shoulder)==1)desired-=shoulder;
  Camera+=(desired-Camera)*Math.Min(1,dt*12);
  if((Camera-anchor).Len<distance*.84f)Camera=desired;
  // Forward and vertical margins for feet, antennae and boost.
  float lift=Math.Min(3.25f,Math.Max(1.3f,(Core.y-anchor.y)*.13f+2));
  V aim=anchor+V.Up*(lift+close*4.3f)+Right*2.4f;
  Focus=Locked?aim:anchor+Right*2.1f+V.Up*1.58f;
  Fov+=((Math.Max(Dash>0?70:Boost?63:56,56+near*7+close*14))-Fov)*Math.Min(1,dt*6);
 }
 static float Down(float v,float dt){return Math.Max(0,v-dt);}
 void Move(Command c,float dt){
  Guard=c.Shield&&Shield>0&&Part[3]>0;
  if(!Guard&&ShieldWait==0)Shield=Math.Min(MaxShield,Shield+dt*10);
  if(c.Dodge&&DashWait==0&&!Empty&&Fuel>=25){Dash=.32f;Fuel-=25;DashWait=.7f;}
  Boost=c.Boost&&!Empty&&Fuel>0&&Part[6]>0;
  V planar=Facing*c.Forward+Right*c.Side;
  if(planar.Len>1)planar=planar.Unit;
  if(Dash>0&&planar.Len<.1f)planar=Right;
  float speed=(Dash>0?54:Boost?33:17)*42.8f/Mass*(Part[4]*Part[5]==0?.5f:1);
  if(Part[4]+Part[5]==0){Velocity=new V();speed=0;}
  Velocity+=(planar*speed-Velocity)*Math.Min(1,dt*(Dash>0?32:9));
  V prev=Player;
  Player+=Velocity*dt;
  Phase+=Velocity.Len*dt*.59f;
  if(c.Jump&&Part[4]+Part[5]>0&&prev.y<=Floor+.01f)fall=13;
  bool lift=c.Lift>0&&!Empty&&Part[6]>0;
  fall=lift?14:c.Lift<0?-20:Math.Max(-24,fall-24*dt);
  Player.y=Math.Min(36,prev.y+fall*dt);
  Fuel=Math.Max(0,Math.Min(MaxFuel,Fuel+dt*(lift||Boost?-35:Dash>0?0:prev.y<=Floor+.1f?26:5)));
  if(Fuel<=0)Empty=true;if(Fuel>=MaxFuel*.45f)Empty=false;
  Floor=0;
  foreach(var w in City){
   if(w.Fall>=0||!w.Inside(Player,1.4f))continue;
   if(prev.y>=w.Size.y-.01f){Floor=w.Size.y;continue;}
   V test=new V(prev.x,0,Player.z);
   if(!w.Inside(test,1.4f))Player.x=prev.x;else Player.z=prev.z;
  }
  if(Player.y<=Floor){if(fall<-9&&prev.y>Floor)Land=.36f;Player.y=Floor;fall=0;}
  Player.x=Math.Max(-81,Math.Min(81,Player.x));Player.z=Math.Max(-81,Math.Min(81,Player.z));
 }
 void Attack(Command c,float dt){
  Heat=Math.Max(30,Heat-dt*(Hot?19:13));if(Heat<54)Hot=false;
  Aim=Locked?(Core-Muzzle).Unit:(Facing*(float)Math.Cos(Pitch)+V.Up*(float)Math.Sin(Pitch));
  for(int i=0;i<4;i++){
   Cooldown[i]=Down(Cooldown[i],dt);
   if(i<3&&Reload[i]>0){Reload[i]=Down(Reload[i],dt);if(Reload[i]==0)Ammo[i]=Cap[i];}
  }
  int k=c.Blade?3:c.Missile?2:c.Heavy?1:c.Fire?0:-1;
  if(k==2&&Array.TrueForAll(Rockets,m=>m.Life>0))k=-1;
  if(k>=0&&!Hot&&Cooldown[k]==0&&(k==3||Ammo[k]>0)&&(k==2||Part[2]>0)){
   if(k<3&&--Ammo[k]==0)Reload[k]=new[]{1.6f,3,5}[k];
   Cooldown[k]=new[]{.105f,.86f,.51f,.72f}[k];
   Heat=Math.Min(100,Heat+new[]{4,24,17,8}[k]);Hot=Heat>=100;
   if(k==2){
    foreach(var m in Rockets)if(m.Life<=0){m.Life=4;m.P=Player+V.Up*5+Right;m.Dir=V.Up;break;}
   }else if(k==3){
    Strike=.38f;if((Enemy-Player).Ground.Len<18&&Player.y<27&&Trace(Muzzle,Core)==1)Damage(66);
   }else{
    Recoil=k==1?.28f:.11f;Flash=.075f;
    V target=Muzzle+Aim*(Core-Muzzle).Len;
    float t=Trace(Muzzle,target);Hit=Muzzle+(target-Muzzle)*t;
    if(t>=1&&(target-Core).Len<6)Damage((k==1?33:4)*(Heavy(2)?1.18f:1));
   }
  }
  foreach(var m in Rockets)if(m.Life>0){
   m.Life-=dt;m.Dir=(m.Dir+((Core-m.P).Unit-m.Dir)*Math.Min(1,dt*5)).Unit;
   V next=m.P+m.Dir*dt*48;
   if(Trace(m.P,next)<1){m.Life=0;Burst(m.P);}
   else if((next-Core).Len<3){m.Life=0;Damage(40);Burst(next);}
   m.P=next;
  }
 }
 void Burst(V point){Blast=point;Explosion=.52f;}
 void Damage(float amount){
  Boss=Math.Max(0,Boss-amount*(Exposed>0?1.55f:1));Fracture+=amount;
  if(Fracture>=135){Exposed=3;Fracture=0;Burst(Core);}
  if(Boss==0)Burst(Core);
 }
 void AI(float dt){
  Next-=dt;Charge=Down(Charge,dt);
  V toward=(Player-Enemy).Ground;
  if(Next>1.15f&&Charge<=0){
   Enemy+=(toward.Unit*(toward.Len>27?3:toward.Len<19?-2:0)+Right*(float)Math.Sin(Time*.7)*2)*dt;
  }
  if(Charge>0){Enemy+=(Beam-Enemy).Ground.Unit*dt*32;if(toward.Len<12&&Player.y<16)Take(24);}
  if(Next<=1.15f&&Warning==0){Beam=Player+V.Up*3;Warning=1.15f;}
  if(Next<=0){
   if(Turn%3==2)Charge=.72f;
   else{
    Ray=.32f;float t=Trace(Core,Beam);Beam=Core+(Beam-Core)*t;
    if(t==1&&(Beam-Player-V.Up*3).Len<5.7f)Take(19);
   }
   Warning=0;Next=3.1f;Turn++;
  }
  foreach(var w in City){
   if(w.Fall>=0)w.Fall=Math.Min(1,w.Fall+dt*1.65f);
   else if(w.Inside(Enemy,8)){w.Fall=0;Burst(w.Pos+V.Up*3);}
  }
 }
 void Take(int hit){
  if(Dash>0||damageWait>0)return;
  damageWait=.85f;
  if(Guard){int amount=(int)Math.Min(Shield,hit);Shield-=amount;hit-=amount;ShieldWait=2.5f;}
  if(hit<=0)return;
  Shock=.41f;HP=Math.Max(0,HP-hit);
  int i=(Turn*3+2)%7;Part[i]=Math.Max(0,Part[i]-hit);
  if(Part[1]==0||Part[6]==0)HP=0;
 }
}
}
