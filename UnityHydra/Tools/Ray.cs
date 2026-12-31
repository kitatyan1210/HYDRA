using System;
using System.Runtime.InteropServices;
using Hydra;
public struct P2 {public float x,y;public P2(float x,float y){this.x=x;this.y=y;}}
public struct Rect {public float x,y,w,h;public Rect(float a,float b,float c,float d){x=a;y=b;w=c;h=d;}}
public struct Texture {public uint id; public int width,height,mip,format;}
public struct Camera {public V pos,target,up;public float fov;public int type;}
public struct Mesh {
 public int count,triangles;
 public IntPtr vertices,uv,uv2,normals,tangents,colors,indices,anim,animNormal,ids,weights,bones;
 public int boneCount,vao;public IntPtr vbo;
}
public struct Matrix {
 public float a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p;
 public Matrix(V pos,float yaw,float pitch,V size){
  float x=(float)Math.Cos(yaw),y=(float)Math.Sin(yaw),s=(float)Math.Sin(pitch),t=(float)Math.Cos(pitch);
  a=x*size.x;b=y*s*size.y;c=y*t*size.z;d=pos.x;
  e=0;f=t*size.y;g=-s*size.z;h=pos.y;
  i=-y*size.x;j=x*s*size.y;k=x*t*size.z;l=pos.z;
  m=n=o=0;p=1;
 }
}
public struct Shader {public uint id;public IntPtr locations;}
public struct Material {public Shader shader;public IntPtr maps;public float a,b,c,d;}
public class Ray {
 [DllImport("raylib")] public static extern void DrawSphereEx(V pos,float radius,int rings,int slices,uint color);
 [DllImport("raylib")] public static extern void rlDrawRenderBatchActive();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void InitWindow(int width,int height,string title);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void CloseWindow();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern byte WindowShouldClose();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void SetTargetFPS(int fps);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void SetConfigFlags(uint f);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern float GetFrameTime();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern double GetTime();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void BeginDrawing();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void EndDrawing();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void ClearBackground(uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void BeginMode3D(Camera c);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void EndMode3D();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawLine3D(V a,V b,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawSphere(V center,float radius,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawCube(V p,float w,float h,float d,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawPlane(V p,P2 size,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawCylinderEx(V a,V b,float r,float r2,int sides,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawCircle(int x,int y,float r,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawRing(P2 p,float inner,float outer,float start,float end,int steps,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawLine(int x,int y,int x2,int y2,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawRectangle(int x,int y,int w,int h,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawText(string s,int x,int y,int size,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern byte IsKeyDown(int key);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern byte IsKeyPressed(int key);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern byte IsMouseButtonDown(int button);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DisableCursor();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void EnableCursor();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern P2 GetMouseDelta();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern P2 GetWorldToScreen(V pos,Camera cam);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void TakeScreenshot(string path);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void UploadMesh(ref Mesh mesh,byte dyn);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawMesh(Mesh mesh,Material mat,Matrix transform);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern Material LoadMaterialDefault();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern Shader LoadShader(string vert,string frag);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern int GetShaderLocation(Shader shader,string name);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void SetShaderValue(Shader shader,int loc,ref V value,int kind);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void rlDisableBackfaceCulling();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void rlEnableBackfaceCulling();
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern Texture LoadTexture(string path);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void DrawTexturePro(Texture tex,Rect src,Rect dst,P2 origin,float a,uint color);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void SetTraceLogLevel(int level);
 [DllImport("raylib",CallingConvention=CallingConvention.Cdecl)] public static extern void SetWindowPosition(int x,int y);
}
