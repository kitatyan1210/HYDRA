using System;
using System.IO;
namespace Hydra {
public class Geometry {
 public string Name;public float[] Vertices,Normals;public byte[] Colors;
 public static void Read(Stream input,Action<Geometry> add){
  using(var f=new BinaryReader(input))while(input.Position<input.Length){
   var g=new Geometry();g.Name=f.ReadString();int n=f.ReadInt32();
   g.Vertices=new float[n*3];g.Normals=new float[n*3];g.Colors=new byte[n*4];
   for(int i=0;i<n;i++){
    for(int j=0;j<3;j++)g.Vertices[i*3+j]=f.ReadSingle();
    for(int j=0;j<3;j++)g.Normals[i*3+j]=f.ReadSingle();
    for(int j=0;j<4;j++)g.Colors[i*4+j]=f.ReadByte();
   }
   add(g);
  }
 }
}
public class Presentation {
 public static readonly string[] Names={"head","chest","rightArm","leftArm","rightLeg","leftLeg","engine","rightMantle","leftMantle","rightThigh","leftThigh"};
 public static readonly int[] Slots={0,1,2,3,4,5,6,2,3,4,5};
 static readonly V One=new V(1,1,1);
 public delegate void Model(string id,V pos,float yaw,float pitch,V scale,int slot);
 public static void Draw(Battle b,Model show){
  float y=b.Heading-(float)Math.PI;
  float gait=(float)Math.Sin(b.Phase)*Math.Min(1,b.Velocity.Len/15);
  V root=b.Player+V.Up*(3.18f-b.Land*.52f+.05f*Math.Abs(gait));
  for(int i=0;i<Names.Length;i++){
   int k=Slots[i];if(b.Part[k]==0)continue;
   int side=k==2||k==4?1:-1;
   float pitch=-b.Shock*.4f;
   V pivot=new V();
   if(k==4||k==5){pivot=new V(side*.65f,-.73f,0);pitch=b.Player.y>b.Floor+.1f?-.38f+side*.16f:gait*side*.36f;}
   if(i==2||i==3){pivot=new V(side*1.58f,1,0);pitch+=-gait*side*.17f+(i==2?b.Recoil+(float)Math.Sin(b.Strike*8.26)*1.22f:b.Guard?-.98f:0);}
   if(i==6&&b.Boost)pitch=-.22f;
   V scale=b.Heavy(k)?new V(1.09f,1.03f,1.08f):One;
   V q=new V(pivot.x,pivot.y*(float)Math.Cos(pitch),pivot.y*(float)Math.Sin(pitch));
   show(Names[i],root+(pivot-q).Turn(y),y,pitch,scale,k);
  }
  float a=b.EnemyYaw;
  V body=b.Enemy+V.Up*(.14f*(float)Math.Sin(b.Time*3));
  V size=new V(1.28f,b.Boss<=0?.32f:1.4f,1.28f);
  show("Mantle",body,a,0,size,-1);
  if(b.Exposed==0)show("CoreGuard",body,a,0,size,-1);
  show("Debris",new V(),0,0,One,-2);
  show("jaw",body-V.Up*(b.Warning>0?.72f:.1f),a,0,size,-1);
  for(int j=0;j<2;j++){
   float step=(float)Math.Sin(b.Time*3)*(j==0?-1:1);
   show(j==0?"claw0":"claw1",body+new V(0,b.Warning>0?1.2f:0,step*.72f).Turn(a),a,0,size,-1);
   show(j==0?"foot0":"foot1",b.Enemy+new V(0,Math.Max(0,step)*.56f,-step*.76f).Turn(a),a,0,size,-1);
  }
  District(b,show);
 }
 public static void District(Battle b,Model show){
  foreach(var w in b.City){
   float h=Math.Max(.04f,1-Math.Max(0,w.Fall));
   show(w.Style==0?"tower0":w.Style==1?"tower1":"tower2",w.Pos,0,0,new V(w.Size.x,w.Size.y*h,w.Size.z),-2);
  }
  show("PatrolCar",new V(8,0,23),.41f,0,One,-2);
  show("PatrolCar",new V(-8,0,16),-.28f,0,One,-2);
 }
}
}
