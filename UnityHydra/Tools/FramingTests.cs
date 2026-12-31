using System;
using System.IO;
using System.Collections.Generic;
using Hydra;
class FramingTests {
 static float Dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
 static V Cross(V a,V b){return new V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
 static void Main(){
  var hull=new Dictionary<string,List<V>>();
  Geometry.Read(File.OpenRead("Assets/Resources/District.bytes"),g=>{
   if(Array.IndexOf(Presentation.Names,g.Name)<0)return;
   var corners=hull[g.Name]=new List<V>();
   for(int k=0;k<8;k++){
    var pt=new V(-999,-999,-999);
    int x=(k&1)==0?1:-1,y=(k&2)==0?1:-1,z=(k&4)==0?1:-1;
    for(int i=0;i<g.Vertices.Length;i+=3){
     pt.x=Math.Max(pt.x,x*g.Vertices[i]);
     pt.y=Math.Max(pt.y,y*g.Vertices[i+1]);
     pt.z=Math.Max(pt.z,z*g.Vertices[i+2]);
    }
    corners.Add(new V(x*pt.x,y*pt.y,z*pt.z));
   }
  });
  double max=0;
  for(int run=0;run<4;run++){
   Battle b=new Battle(run%2==0?0:127);
   b.Next=600;
   for(int frame=0;frame<600;frame++){
    b.Step(new Command{Forward=frame<135?1:0,Side=(float)Math.Sin(frame*.02),Boost=frame>180&&frame<223,
     Lift=frame>80&&frame<202?1:0,Dodge=frame==310,Lock=run>=2&&frame==180,
     Look=.023f,Pitch=(float)Math.Sin(frame*.033)*.04f,Heavy=frame%90==0},1f/60);
    var f=(b.Focus-b.Camera).Unit;
    var r=Cross(f,V.Up).Unit;var up=Cross(r,f);
    Presentation.Draw(b,(name,p,yaw,pitch,s,slot)=>{
     if(slot<0)return;
     foreach(var c in hull[name]){
      float cs=(float)Math.Cos(pitch),sn=(float)Math.Sin(pitch);
      V v=new V(c.x*s.x,c.y*s.y*cs-c.z*s.z*sn,c.z*s.z*cs+c.y*s.y*sn).Turn(yaw)+p-b.Camera;
      double z=Dot(v,f)*Math.Tan(b.Fov*Math.PI/360);
      double edge=Math.Max(Math.Abs(Dot(v,r))*9/16,Math.Abs(Dot(v,up)))/z;
      if(z<=0||edge>=1||double.IsNaN(edge))throw new Exception("Clipped "+run+" "+frame+" "+name+" "+edge);
      max=Math.Max(max,edge);
     }
    });
   }
  }
  Console.WriteLine("PASS 2400 frames 16:9, lock/free, standard/heavy. Max normalized half-frame extent "+max.ToString("0.000"));
 }
}
