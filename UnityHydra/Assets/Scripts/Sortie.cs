using System.Collections.Generic;
using System.IO;
using UnityEngine;
using ShadowQuality = UnityEngine.ShadowQuality;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using Unity.Cinemachine;
using Hydra.GLB;
namespace Hydra {
public sealed partial class Sortie : MonoBehaviour {
 readonly Dictionary<string,Mesh> models=new Dictionary<string,Mesh>();
 readonly List<MeshRenderer> actors=new List<MeshRenderer>();
 readonly List<LineRenderer> trails=new List<LineRenderer>();
 int cursor,line,kit,car;
 readonly Vector4[] wrecks=new Vector4[5];
 Material metal,lightMat,sky;
 Texture2D weather;
 MaterialPropertyBlock props;
 CombatRig rig;
 Battle battle;
Camera main;
  CinemachineCamera chase;
  Instruments hud;
  MechView mechView;
 bool menu;
 static Vector3 Point(V p){return new Vector3(p.x,p.y,-p.z);}
 void Import(Geometry g){
  int count=g.Colors.Length/4;
  var vertices=new Vector3[count];var normals=new Vector3[count];var colors=new Color32[count];var indices=new int[count];
  for(int i=0;i<count;i++){
   vertices[i]=new Vector3(g.Vertices[3*i],g.Vertices[3*i+1],-g.Vertices[3*i+2]);
   normals[i]=new Vector3(g.Normals[3*i],g.Normals[3*i+1],-g.Normals[3*i+2]);
   colors[i]=new Color32(g.Colors[4*i],g.Colors[4*i+1],g.Colors[4*i+2],g.Colors[4*i+3]);
   indices[i]=i;
  }
  var mesh=new Mesh{name=g.Name,indexFormat=IndexFormat.UInt32,vertices=vertices,normals=normals,colors32=colors,triangles=indices};
  mesh.RecalculateBounds();mesh.UploadMeshData(true);models.Add(g.Name,mesh);
 }
 void Start(){
  battle=new Battle(0);
  Geometry.Read(new MemoryStream(Resources.Load<TextAsset>("District").bytes),Import);
  metal=new Material(Resources.Load<Shader>("Armor"));
  lightMat=new Material(Resources.Load<Shader>("LightTrail"));
  props=new MaterialPropertyBlock();
  main=new GameObject("Flight camera").AddComponent<Camera>();
  main.tag="MainCamera";main.allowHDR=true;main.clearFlags=CameraClearFlags.Skybox;
  sky=new Material(Resources.Load<Shader>("BaySky"));
  sky.mainTexture=Resources.Load<Texture2D>("Bay");
  RenderSettings.skybox=sky;
  weather=new Texture2D(1024,1024,TextureFormat.RGBA32,true,true){filterMode=FilterMode.Trilinear,anisoLevel=4};
  weather.SetPixelData(Resources.Load<TextAsset>("Weather").bytes,0);
  weather.Apply(true,true);
  metal.SetTexture("_Weather",weather);metal.SetTexture("_Cloud",sky.mainTexture);
  main.backgroundColor=new Color(.13f,.19f,.28f);
  main.gameObject.AddComponent<CinemachineBrain>();
  chase=new GameObject("AEGIS chase").AddComponent<CinemachineCamera>();
  main.GetUniversalAdditionalCameraData().renderPostProcessing=true;
var volume=gameObject.AddComponent<Volume>();volume.isGlobal=true;
volume.profile.Add<Bloom>().intensity.Override(.35f);
volume.profile.Add<Tonemapping>().mode.Override(TonemappingMode.ACES);
var vig=volume.profile.Add<Vignette>();vig.intensity.Override(.32f);vig.smoothness.Override(.45f);
var ca=volume.profile.Add<ColorAdjustments>();ca.postExposure.Override(.15f);ca.contrast.Override(12f);ca.saturation.Override(8f);
  var key=new GameObject("Rain break").AddComponent<Light>();
  key.type=LightType.Directional;key.shadows=LightShadows.Soft;key.intensity=2.1f;key.color=new Color(1,.9f,.72f);key.shadowStrength=.85f;
  key.transform.rotation=Quaternion.Euler(39,138,0);
  RenderSettings.sun=key;RenderSettings.fog=true;RenderSettings.fogMode=FogMode.ExponentialSquared;
  RenderSettings.fogColor=main.backgroundColor;RenderSettings.fogDensity=.014f;
hud=new Instruments(main);
   mechView=gameObject.AddComponent<MechView>();
   var range=Resources.Load<TextAsset>("Range");
   if(range&&Resources.Load<GameObject>("AegisRig")&&Resources.Load<GameObject>("OreRig")){
    Geometry.Read(new MemoryStream(range.bytes),Import);
    rig=new CombatRig(transform,models,metal);
   }
   InitDeck();
 }
 void Model(string id,V pos,float yaw,float pitch,V scale,int slot){
  if(id=="PatrolCar"&&car<wrecks.Length)wrecks[car++]=new Vector4(pos.x,-pos.z,Mathf.Cos(yaw),Mathf.Sin(yaw));
if(cursor==actors.Count||actors[cursor]==null){
    if(cursor<actors.Count) actors.RemoveAt(cursor);
    var go=new GameObject(id,typeof(MeshFilter),typeof(MeshRenderer));
    go.transform.SetParent(transform,false);
    var mr=go.GetComponent<MeshRenderer>();mr.sharedMaterial=metal;actors.Add(mr);
  }
  var r=actors[cursor++];
  r.enabled=true;r.GetComponent<MeshFilter>().sharedMesh=models[id];
  r.transform.SetPositionAndRotation(Point(pos),Quaternion.Euler(-pitch*Mathf.Rad2Deg,-yaw*Mathf.Rad2Deg,0));
  r.transform.localScale=new Vector3(scale.x,scale.y,scale.z);
  Color tint=Color.white;
  if(slot>=0){
   tint=palette[pilot.paint];
   if(battle.Heavy(slot))tint*=new Color(1.6f,.74f,.32f);
   if(battle.Part[slot]<=battle.MaxPart(slot)/2)tint=new Color(.6f,.18f,.09f);
  }
  props.SetColor("_Optic",palette[pilot.light]);
  props.SetFloat("_Kind",slot>=0?0:slot==-1?1:slot==-3?3:2);
  props.SetColor("_Tint",tint);r.SetPropertyBlock(props);
 }
 void Trail(V a,V b,float width,Color color){
  if(line==trails.Count){
   var l=new GameObject("Pulse").AddComponent<LineRenderer>();
   l.sharedMaterial=lightMat;l.positionCount=2;l.useWorldSpace=true;
   l.shadowCastingMode=ShadowCastingMode.Off;trails.Add(l);
  }
  var trail=trails[line++];trail.enabled=true;
  trail.SetPosition(0,Point(a));trail.SetPosition(1,Point(b));trail.startWidth=width;trail.endWidth=width*.33f;
  trail.startColor=color;trail.endColor=color;
 }
 void Update(){
  if(battle==null||!chase||hud==null)return;
  var keys=Keyboard.current;
  if(screen!=ScreenMode.Combat){DeckFrame(keys);return;}
  if(keys!=null){
   if(keys.escapeKey.wasPressedThisFrame||((menu||battle.Over)&&keys.hKey.wasPressedThisFrame)){Go(ScreenMode.Home);return;}
   if(keys.f1Key.wasPressedThisFrame)menu=!menu;


   if(keys.f2Key.wasPressedThisFrame)QualitySettings.shadows=QualitySettings.shadows==ShadowQuality.Disable?ShadowQuality.All:ShadowQuality.Disable;
  }
  var b=battle;
  bool capture=!menu&&!b.Over&&!b.Locked;
  if(!capture&&Cursor.lockState!=CursorLockMode.None)Cursor.lockState=CursorLockMode.None;
  if(capture&&Cursor.lockState==CursorLockMode.None&&Mouse.current!=null&&Mouse.current.leftButton.wasPressedThisFrame)Cursor.lockState=CursorLockMode.Locked;
  Cursor.visible=menu||b.Over;
  Command input=ReadPilot();
  if(!menu)b.Step(skipFire?new Command():input,Mathf.Min(.05f,Time.deltaTime));
  if(b.Over)Done();
  skipFire=false;
  Shader.SetGlobalVector("_HydraPosition",Point(b.Player));
  Shader.SetGlobalVector("_BeastPosition",Point(b.Enemy));
  chase.transform.SetPositionAndRotation(Point(b.Camera),Quaternion.LookRotation(Point(b.Focus-b.Camera)));
  var lens=chase.Lens;lens.FieldOfView=b.Fov;chase.Lens=lens;
  cursor=line=car=0;
  Model("Road",new V(),0,0,new V(1,1,1),-3);
  if(rig==null)Presentation.Draw(b,Model);
  else {
   rig.Pose(b,palette[pilot.paint],palette[pilot.light],Point(b.Camera),menu);
   Model("Debris",new V(),0,0,new V(1,1,1),-2);
   Presentation.District(b,Model);
  }
  Shader.SetGlobalVector("_FlashPoint",new Vector4(b.Muzzle.x,b.Muzzle.y,-b.Muzzle.z,b.Flash*13));
  Model("PatrolCar",new V(-6.8f,0,32),1.19f,0,new V(1,1,1),-2);
  Model("PatrolCar",new V(7.3f,0,-25),-.86f,0,new V(1,1,1),-2);
  Model("PatrolCar",new V(-8.6f,0,-7),.44f,0,new V(1,1,1),-2);
  metal.SetVectorArray("_Wrecks",wrecks);
  for(int i=cursor;i<actors.Count;i++)if(actors[i]!=null)actors[i].enabled=false;
  if(b.Warning>0||b.Ray>0)Trail(b.Core,b.Beam,b.Ray>0?.84f:.095f,Color.red);
  if(b.Flash>0){
   Trail(b.Muzzle,b.Hit,.14f,Color.yellow);
   Trail(b.Muzzle,b.Muzzle+(b.Hit-b.Muzzle).Unit*1.6f,b.Flash*10,new Color(1,.52f,.15f));
  }
  if(b.Strike>0)Trail(b.Muzzle,b.Muzzle+b.Facing*11+b.Right*(b.Strike*44-8)+V.Up*5,.61f,Color.cyan);
  foreach(var r in b.Rockets)if(r.Life>0)Trail(r.P,r.P-r.Dir*5,.36f,Color.yellow);
  if(!b.Empty&&b.Part[6]>0)for(int s=-1;s<=1;s+=2){
   V start=b.Player+V.Up*2.92f+b.Right*(s*.62f)-b.Facing*2.29f;
   Trail(start,start-(V.Up*.7f+b.Facing*(b.Boost?1.4f:.25f))*(b.Boost?2.1f:.83f),.27f,new Color(.16f,.56f,.87f,.68f));
  }
  if(b.Guard){
   V last=b.Player+V.Up*3+b.Right*3.2f;
   for(int i=1;i<=32;i++){
    float a=i*Mathf.PI/16;
    V next=b.Player+V.Up*3+b.Right*(3.2f*Mathf.Cos(a))+b.Facing*(3.2f*Mathf.Sin(a));
    Trail(last,next,.16f,Color.cyan);last=next;
   }
  }
  if(b.Explosion>0)for(int i=0;i<32;i++){
   V d=new V(11,i%8*3,0).Turn(i*2.41f);V a=b.Blast+d*(.53f-b.Explosion);
   Trail(a,a+d*.065f,b.Explosion*.9f,Color.yellow);
  }
  for(int i=0;i<122;i++){
   V a=b.Camera+new V(i*19%59-29,(i*13-b.Time*28+20000)%33-16,i*37%63-31);
   Trail(a,a+new V(-.04f,.59f,0),.014f,new Color(.49f,.72f,.93f,.4f));
  }
  for(int i=line;i<trails.Count;i++)trails[i].enabled=false;

 }
 void OnGUI(){
  if(hud==null)return;
  if(screen==ScreenMode.Combat&&!menu)hud.Draw(battle,menu,kit);
  DeckGUI();
 }
 void OnDestroy(){
  if(weather)Destroy(weather);if(sky)Destroy(sky);
  foreach(var m in models.Values)Destroy(m);
  if(metal)Destroy(metal);if(lightMat)Destroy(lightMat);
 }
}
}
