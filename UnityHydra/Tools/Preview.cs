using System;
using System.IO;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Hydra;
class Preview:Ray {
 static Battle b=new Battle(0);
 static Camera cam;
 static Dictionary<string,Mesh> meshes=new Dictionary<string,Mesh>();
 static Material mat;
 static Texture sky;
 static int eye,config;
 const uint blue=0xffffde71,white=0xfff7f1d9,red=0xff4569ff,gold=0xff55beff,glass=0x99170701;
 static IntPtr Copy(Array a){
  int n=Buffer.ByteLength(a);var p=Marshal.AllocHGlobal(n);
  var data=new byte[n];Buffer.BlockCopy(a,0,data,0,n);Marshal.Copy(data,0,p,n);return p;
 }
 static void Import(Geometry g){
  Mesh mesh=new Mesh{count=g.Colors.Length/4,triangles=g.Colors.Length/12,vertices=Copy(g.Vertices),normals=Copy(g.Normals),colors=Copy(g.Colors)};
  UploadMesh(ref mesh,0);meshes.Add(g.Name,mesh);
 }
 static void Model(string id,V pos,float yaw,float pitch,V scale,int slot){
  V flags=new V(slot>=0&&b.Heavy(slot)?1:0,slot>=0&&b.Part[slot]<b.MaxPart(slot)*.5f?1:0,slot);
  SetShaderValue(mat.shader,config,ref flags,2);
  DrawMesh(meshes[id],mat,new Matrix(pos,yaw,pitch,scale));
 }
 static int K(char c){return IsKeyDown(c);}
 static Command Read(){
  P2 mouse=GetMouseDelta();
  return new Command{Forward=K('W')-K('S'),Side=K('D')-K('A'),Lift=K('R')-K('F'),Lock=IsKeyPressed('C')!=0,Look=-mouse.x*.003f,Pitch=-mouse.y*.003f,Jump=IsKeyPressed('J')!=0,Boost=IsKeyDown(340)!=0,Dodge=IsKeyPressed(32)!=0,Fire=IsMouseButtonDown(0)!=0||K('Q')!=0,Heavy=IsMouseButtonDown(1)!=0||K('E')!=0,Blade=K('V')!=0,Shield=K('G')!=0,Missile=K('M')!=0};
 }
 static void World(){
  cam=new Camera{pos=b.Camera+V.Up*(b.Shock*.32f*(float)Math.Sin(b.Time*83)),target=b.Focus,up=V.Up,fov=b.Fov};
  DrawTexturePro(sky,new Rect(0,0,sky.width,sky.height),new Rect(0,-260,1920,1340),new P2(),0,0xffd7c8b9);
  BeginMode3D(cam);
  Model("Road",new V(),0,0,new V(1,1,1),-3);
  for(int i=-18;i<=18;i++){
   for(int j=-1;j<=1;j+=2)DrawCube(new V(5*j,.01f,5*i),.12f,.01f,2.3f,0xff6a6358);
   DrawLine3D(new V(-90,0,i*5),new V(90,0,i*5),0xff372e25);
  }
  DrawCylinderEx(b.Player.Ground,b.Player.Ground+V.Up*.02f,2.3f,2.3f,32,0xff19120d);
  DrawCylinderEx(b.Enemy.Ground,b.Enemy.Ground+V.Up*.03f,10,10,32,0xff18120c);
  rlDisableBackfaceCulling();
  SetShaderValue(mat.shader,eye,ref cam.pos,2);
  Presentation.Draw(b,Model);
  rlEnableBackfaceCulling();
  for(int i=0;i<850;i++){
   V p=cam.pos+new V(i*19%83-41,(i*13-b.Time*28+20000)%44-20,i*139%89-44);
   DrawLine3D(p,p+new V(-.11f,.83f,0),0x42efd6bb);
  }
  if(!b.Empty&&b.Part[6]>0)for(int s=-1;s<=1;s+=2){
   V start=b.Player+V.Up*2.57f+b.Right*(s*.62f)-b.Facing*1.75f;
   V end=start-(V.Up*.7f+b.Facing*(b.Boost?1.4f:.25f))*(b.Boost?2.1f:.83f);
   DrawCylinderEx(start,end,.28f,.02f,14,0xd0ffbb38);
   DrawCylinderEx(start,start+(end-start)*.51f,.22f,.1f,12,white);
  }
  for(int f=0;f<4;f++){
   V source=new V(f%2==0?-9:9,.35f,12+f*9);
   for(int k=0;k<24;k++){
    float rise=(b.Time*2.3f+k*.153f)%2.4f;
    V a=source+new V(.55f*(float)Math.Sin(k*91+rise*.8),rise*.6f,.61f*(float)Math.Cos(k));
    DrawCylinderEx(a,a+new V(.16f,.7f-rise*.18f,.12f),.21f-rise*.08f,.005f,6,0x99266dff);
   }
   for(int j=0;j<13;j++){
    float t=(b.Time*2.2f+j*.77f)%8;
    V center=source+new V(t*.32f+(float)Math.Sin(j*17)*.45f,t,(float)Math.Cos(j)*.7f);
    uint opacity=(uint)(66*(1-t/8));
    DrawSphereEx(center,.25f+t*.155f,5,7,((opacity<<24)|0x00251c17));
   }
  }
  if(b.Warning>0||b.Ray>0)DrawCylinderEx(b.Core,b.Beam,b.Ray>0?.4f:.045f,.09f,8,red);
  if(b.Flash>0)DrawCylinderEx(b.Muzzle,b.Hit,.068f,.024f,6,gold);
  if(b.Strike>0)DrawCylinderEx(b.Muzzle,b.Muzzle+b.Facing*11+b.Right*(b.Strike*44-8)+V.Up*5,.27f,.05f,8,blue);
  if(b.Guard)DrawSphere(b.Player+V.Up*3,3.8f,0x38ffcb54);
  foreach(var r in b.Rockets)if(r.Life>0)DrawCylinderEx(r.P,r.P-r.Dir*5,.14f,.03f,8,gold);
  if(b.Explosion>0)for(int i=0;i<27;i++){
   float k=.53f-b.Explosion;
   V p=b.Blast+new V(11,i%8*3,0).Turn(i*2.41f)*k;
   DrawSphere(p,b.Explosion*2.8f,i%3==0?gold:0xbe34303c);
  }
  EndMode3D();
 }
 static void Bar(int x,int y,int w,float ratio,uint col){
  DrawRectangle(x,y,w,6,glass);DrawRectangle(x,y,(int)(w*ratio),6,col);
 }
 static void Hud(){
  DrawText("H.Y.D.R.A   /   AEGIS-01",64,52,24,white);
  DrawText("HULL   "+(int)b.HP+"    SHIELD   "+(int)b.Shield,64,98,21,blue);
  Bar(64,128,340,b.HP/b.MaxHP,blue);Bar(64,140,340,b.Shield/b.MaxShield,white);
  DrawText("ORE-EATER    "+(int)b.Range+" M",1500,55,24,white);
  Bar(1500,94,350,b.Boss/520,red);
  DrawText("BAY 07   /   "+TimeSpan.FromSeconds(Battle.Limit-b.Time).ToString(@"mm\:ss"),825,42,28,white);
  DrawText("HDG "+(int)((b.Heading*57.296f+3600)%360)+"    "+(b.Locked?"LOCK":"FREE"),856,86,18,blue);
  P2 p=b.Locked?GetWorldToScreen(b.Core,cam):new P2(960,540);
  DrawRing(p,39,42,137,137+86*b.Shield/b.MaxShield,32,blue);
  DrawRing(p,39,42,-43,-43+86*b.Ammo[0]/36f,32,white);
  DrawCircle((int)p.x,(int)p.y,3,white);
  if(b.Warning>0||b.Hot||b.Empty)DrawText(b.Hot?"THERMAL LIMIT":b.Empty?"THRUST OFFLINE":b.Turn%3==2?"!!   INCOMING RUSH":"!!   EVADE BEAM",820,166,26,red);
  if(b.Shock>0){
   V hit=(b.Enemy-b.Player).Turn(-b.Heading);
   float degrees=(float)Math.Atan2(-hit.z,-hit.x)*57.296f;
   DrawRing(new P2(960,540),125,134,degrees-26,degrees+26,24,red);
  }
  DrawText("THRUST "+(int)b.Fuel,645,968,20,blue);Bar(645,1000,294,b.Fuel/b.MaxFuel,blue);
  DrawText("CORE "+(int)b.Heat+" C",998,968,20,gold);Bar(998,1000,280,(b.Heat-30)/70,gold);
  for(int i=0;i<3;i++)DrawText((i==0?"MG   ":i==1?"AP   ":"MSL  ")+(b.Reload[i]>0?"RLD "+b.Reload[i].ToString("0.0"):b.Ammo[i]+"/"+b.Cap[i]),1600,785+i*42,24,b.Reload[i]>0?gold:white);
  // Project each equipped mesh through a dedicated close-range sensor camera.
  Camera sensor=new Camera{pos=new V(0,0,-12),target=new V(),up=V.Up,fov=56};
  BeginMode3D(sensor);
  rlDisableBackfaceCulling();
  SetShaderValue(mat.shader,eye,ref sensor.pos,2);
  for(int i=0;i<Presentation.Names.Length;i++){
   int k=i<7?i:i-5;
   V flags=new V(0,b.Part[k]<=b.MaxPart(k)/2?1:0,8);
   SetShaderValue(mat.shader,config,ref flags,2);
   if(b.Part[k]>0)DrawMesh(meshes[Presentation.Names[i]],mat,new Matrix(new V(.803f,.284f,-11),0,0,new V(.024f,.024f,.024f)));
  }
  rlEnableBackfaceCulling();EndMode3D();
  V delta=(b.Enemy-b.Player).Turn(-b.Heading);
  P2 r0=new P2(175,832);
  DrawCircle(175,832,99,glass);
  for(int i=1;i<=3;i++)DrawRing(r0,i*32-1,i*32,0,360,64,0x998de8cc);
  DrawLine(175,832,130,753,blue);DrawLine(175,832,220,753,blue);
  float sc=Math.Min(2,91/Math.Max(1,delta.Len));DrawCircle(175-(int)(delta.x*sc),832-(int)(delta.z*sc),6,red);
  DrawText((int)(b.Velocity.Len*3.6)+" KM/H    ALT "+(int)b.Player.y+"M",69,956,19,white);
  DrawText("F1   SYSTEMS   /   ENTER   REDEPLOY",1500,1010,15,blue);
  if(help||b.Over){
   DrawRectangle(465,265,990,545,0xe91e1007);
   DrawText(b.Over?(b.Boss<=0?"TARGET DOWN":"MISSION FAILED"):"AEGIS-01    /    SYSTEMS",525,307,37,blue);
   DrawText("WASD  MOVE     R/F  FLIGHT     J  JUMP     SHIFT  BOOST     SPACE  DODGE",526,387,19,white);
   DrawText("MOUSE L/R  MG/AP     M  MISSILE     V  STRIKE     G  SHIELD     C  LOCK",526,429,19,white);
   DrawText("1-7   TOGGLE ARMOR    /    ENTER   APPLY AND REDEPLOY",526,512,21,gold);
   for(int i=0;i<7;i++)DrawText((i+1)+" "+new[]{"HEAD","TORSO","R ARM","L ARM","R LEG","L LEG","DRIVE"}[i],526+i*125,570,17,(kit&(1<<i))!=0?gold:blue);
   DrawText("GOLD = HEAVY    /    CURRENT "+b.Mass.ToString("0.0")+" T     /    F1 RESUME    ESC EXIT",526,701,19,white);
  }
 }
 static int kit; static bool help;
 static void Main(string[] args){
  Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
  bool test=args.Length>0;
  SetConfigFlags((uint)(test?128:8)|32);InitWindow(1920,1080,"H.Y.D.R.A / BAY 07 - Native Preview");
  if(!test){SetWindowPosition(0,0);DisableCursor();}
  SetTargetFPS(test?90:60);
  sky=LoadTexture("Bay.png");
  mat=LoadMaterialDefault();mat.shader=LoadShader("metal.vert","metal.frag");
  eye=GetShaderLocation(mat.shader,"eye");config=GetShaderLocation(mat.shader,"config");
  Geometry.Read(File.OpenRead("District.bytes"),Import);
  double start=GetTime();int frames=0;var costs=new List<double>();
  while(WindowShouldClose()==0){
   if(IsKeyPressed(290)!=0)help=!help;
   if(help||b.Over)for(int i=0;i<7;i++)if(IsKeyPressed(49+i)!=0)kit^=1<<i;
   if(IsKeyPressed(257)!=0){b=new Battle(kit);help=false;}
   float dt=Math.Min(.05f,Math.Max(.001f,GetFrameTime()));
   double t=GetTime()-start;
   if(!help)b.Step(test?new Command{Side=t>2?(float)Math.Sin(t):0,Lift=t>3&&t<4.7?1:0,Fire=t>4&&t<6,Shield=t>=6,Dodge=b.Warning>0&&b.Next<.21f}:Read(),dt);
   BeginDrawing();ClearBackground(0xff554130);World();Hud();rlDrawRenderBatchActive();
   if(test&&(frames==45||frames==175||frames==352))TakeScreenshot("frame"+frames+".png");
   EndDrawing();
   frames++;costs.Add(GetFrameTime()*1000);
   if(test&&t>(args[0]=="bench"?65:5)){
    costs.Sort();File.WriteAllText("timing.txt",string.Format("1920x1080  {0} frames / {1:F3}s = {2:F2} fps; p95 {3:F2}ms; hp {4}; simulation {5:F2}s; ended {6}",frames,GetTime()-start,frames/(GetTime()-start),costs[(int)(.95*frames)],b.HP,b.Time,b.Over));break;
   }
  }
  CloseWindow();
 }
}
