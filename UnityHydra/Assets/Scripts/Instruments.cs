using UnityEngine;
namespace Hydra {
public sealed class Instruments {
 readonly Camera view;
 readonly Color mint=new Color(.53f,.92f,.85f),white=new Color(.97f,.97f,.89f),
   amber=new Color(1,.64f,.24f),red=new Color(1,.33f,.2f),dim=new Color(.55f,.72f,.72f,.66f),
   ink=new Color(.018f,.045f,.057f,.76f);
 readonly string[] weapons={"CHAIN GUN","AP CANNON","MISSILE"};
 readonly string[] labels={"HD","CT","RA","LA","RL","LL","EN"};
 readonly string[] compass={"N","NE","E","SE","S","SW","W","NW"};
 GUIStyle type;
 public Instruments(Camera cam){view=cam;}
 void Text(float x,float y,string text,Color c,int size=18,bool center=false){
  type.fontSize=size;type.normal.textColor=c;
  type.alignment=center?TextAnchor.MiddleCenter:TextAnchor.MiddleLeft;
  GUI.Label(new Rect(x-(center?500:0),y,1000,size+8),text,type);
 }
 void Fill(float x,float y,float w,float h,Color c){
  GUI.color=c;GUI.DrawTexture(new Rect(x,y,w,h),Texture2D.whiteTexture);GUI.color=Color.white;
 }
 void Line(float x,float y,float u,float v,Color c,float w=2){
  var old=GUI.matrix;GUIUtility.RotateAroundPivot(Mathf.Atan2(v-y,u-x)*Mathf.Rad2Deg,new Vector2(x,y));
  Fill(x,y-w*.5f,Mathf.Sqrt((u-x)*(u-x)+(v-y)*(v-y)),w,c);GUI.matrix=old;
 }
 void Ring(float x,float y,float r,Color c,int count=48){
  for(int i=0;i<count;i++){
   float a=6.283185f*i/count;
   Fill(x+r*Mathf.Cos(a)-1,y+r*Mathf.Sin(a)-1,2.5f,2.5f,c);
  }
 }
 void Bar(float x,float y,float w,float f,Color c,int n=20,float h=6){
  for(int i=0;i<n;i++){
   Fill(x+w*i/n,y,w/n-3,h,new Color(.29f,.39f,.39f,.58f));
   Fill(x+w*i/n,y,(w/n-3)*Mathf.Clamp01(f*n-i),h,c);
  }
 }
 void Panel(float x,float y,float w,float h,Color c){
  Fill(x,y,w,h,ink);Fill(x,y,3,h,c);Fill(x+3,y,w-3,1,dim);
  for(int j=0;j<3;j++)Line(x+w-12-j*8,y+8,x+w-16-j*8,y+15,c,3);
 }
 public void Draw(Battle b,bool menu,int kit){
  if(Event.current.type!=EventType.Repaint)return;
  if(type==null)type=new GUIStyle(GUI.skin.label){fontStyle=FontStyle.Bold,padding=new RectOffset(),clipping=TextClipping.Overflow};
  var old=GUI.matrix;
  GUI.matrix=Matrix4x4.Scale(new Vector3(Screen.width/1920f,Screen.height/1080f,1));
  Panel(44,38,354,142,mint);
  Text(62,49,"HYDRA   /   AEGIS–01",white,23);
  Text(62,87,"HULL   "+Mathf.CeilToInt(b.HP),white,16);Bar(168,94,211,b.HP/b.MaxHP,b.HP<30?red:mint,16,9);
  Text(62,115,"SHLD   "+(int)b.Shield,mint,16);Bar(168,122,211,b.Shield/b.MaxShield,mint,16);
  for(int i=0;i<7;i++){
   float f=(float)b.Part[i]/b.MaxPart(i);Color c=f<.34f?red:f<.95f?amber:mint;
   Text(79+i*46,139,labels[i],c,14,true);Fill(61+i*46,165,36,3,dim);Fill(61+i*46,165,36*f,3,c);
  }
  Panel(1524,38,352,105,amber);
  Text(1543,47,"ORE–EATER",white,24);Text(1772,52,(int)b.Range+" M",amber,18);
  Bar(1544,88,316,b.Boss/520,amber,26,9);
  Text(1544,106,b.Exposed>0?"CORE EXPOSED":"CARAPACE   /   "+Mathf.RoundToInt(100*b.Boss/520)+"%",white,15);
  float heading=Mathf.Repeat(180-b.Heading*Mathf.Rad2Deg,360);
  Fill(696,33,528,72,new Color(.01f,.03f,.045f,.32f));
  for(int j=-10;j<=10;j++){
   int deg=Mathf.RoundToInt(heading/5)*5+j*5;
   float x=960+(deg-heading)*4.8f;
   if(Mathf.Abs(x-960)<44)continue;
   Fill(x,46,2,deg%15==0?15:7,dim);
   if(deg%15==0)Text(x,65,deg%45==0?compass[((deg+360)%360)/45]:((deg+360)%360).ToString("000"),white,15,true);
  }
  Text(960,39,Mathf.RoundToInt(heading%360).ToString("000")+"°",mint,23,true);
  Line(950,80,960,90,mint,3);Line(960,90,970,80,mint,3);
  // Attach the brackets to the visible sternum, ahead of the simulation pivot.
  V sternum=b.Core+(b.Player-b.Enemy).Ground.Unit*6.6f+V.Up*(.14f*Mathf.Sin(b.Time*3));
  var target=view.WorldToViewportPoint(new Vector3(sternum.x,sternum.y,-sternum.z));
  float tx=target.z>0?Mathf.Clamp(1920*target.x,99,1748):target.x<.5f?1821:99;
  float ty=Mathf.Clamp(1080*(1-target.y),171,894);
  Color lockColor=b.Warning>0?red:b.Locked?mint:amber;
  float radius=b.Locked?47:26;
  for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
   float x=tx+i*radius,y=ty+j*radius;
   Fill(x-(i>0?17:0),y,18,3,lockColor);Fill(x,y-(j>0?17:0),3,18,lockColor);
  }
  Ring(tx,ty,26,lockColor,24);Fill(tx-3,ty-3,6,6,white);
  Fill(tx+radius+9,ty-14,104,28,ink);
  Text(tx+radius+17,ty-12,(b.Locked?"LOCK ":"TGT ")+(int)b.Range+" M",lockColor,15);
  if(!b.Locked){
   V point=b.Muzzle+b.Aim*(b.Core-b.Muzzle).Len;
   var sight=view.WorldToViewportPoint(new Vector3(point.x,point.y,-point.z));
   float sx=Mathf.Clamp(1920*sight.x,20,1900),sy=Mathf.Clamp(1080*(1-sight.y),20,1060);
   Ring(sx,sy,15,white,18);Fill(sx-2,sy-2,4,4,white);
  }
  if((b.Enemy-b.Player).Ground.Len<14&&b.Warning<=0)Text(960,104,"PROXIMITY   /   "+(int)(b.Enemy-b.Player).Ground.Len+" M",amber,18,true);
  if(b.Hot||b.Empty||b.Warning>0||b.Shock>0){
   Fill(759,128,402,50,ink);
   Text(960,134,b.Hot?"OVERHEAT":b.Empty?"THRUST OFFLINE":b.Warning>0?(b.Turn%3==2?"EVADE   /   RUSH":"EVADE   /   BEAM"):"IMPACT",red,24,true);
   Bar(766,176,391,.72f+.28f*Mathf.Sin(b.Time*18),red,26,4);
  }
  Panel(44,802,224,235,mint);
  Text(61,812,"RADAR    /    60 M",white,15);
  Ring(156,933,83,dim,72);Ring(156,933,44,dim,38);
  Fill(74,933,164,1,dim);Fill(156,851,1,164,dim);
  Line(156,933,101,872,dim);Line(156,933,211,872,dim);
  V rel=(b.Enemy-b.Player).Turn(-b.Heading);
  float zoom=81/Mathf.Max(60,rel.Ground.Len);
  foreach(var lot in b.City){
   var d=(lot.Pos-b.Player).Turn(-b.Heading);
   if(d.Ground.Len*zoom<76&&lot.Fall<0)Fill(151-d.x*zoom,928-d.z*zoom,10,10,new Color(.45f,.57f,.6f,.35f));
  }
  float ex=156-rel.x*zoom,ey=933-rel.z*zoom;
  Ring(ex,ey,10,amber,12);Fill(ex-4,ey-4,8,8,red);
  Line(148,940,156,925,mint,4);Line(156,925,164,940,mint,4);
  Panel(282,943,235,94,mint);
  Text(300,950,"SPD       "+Mathf.RoundToInt(b.Velocity.Len*3.6f)+"  KM/H",white,21);
  Text(300,990,"ALT        "+b.Player.y.ToString("0.0")+"  M",mint,19);
  Panel(713,964,494,73,mint);
  Text(731,971,"THRUST   "+(int)b.Fuel+"%",mint,16);
  Text(974,971,"HEAT   "+(int)b.Heat+" °C",amber,16);
  Bar(731,1009,216,b.Fuel/b.MaxFuel,mint,16,10);Bar(974,1009,214,b.Heat/100,amber,16,10);
  Panel(1554,822,322,215,mint);
  Text(1573,833,"BAY 07    /    "+System.TimeSpan.FromSeconds(Mathf.Max(0,Battle.Limit-b.Time)).ToString(@"mm\:ss")+(b.Guard?"    GUARD":""),mint,18);
  for(int i=0;i<3;i++){
   float y=874+i*51;
   Text(1573,y,"0"+(i+1),dim,16);Text(1608,y,weapons[i],white,17);
   Text(1785,y,b.Reload[i]>0?b.Reload[i].ToString("0.0")+" s":b.Ammo[i]+" / "+b.Cap[i],amber,17);
   Bar(1573,y+32,283,(float)b.Ammo[i]/b.Cap[i],white,Mathf.Min(18,b.Cap[i]),4);
  }
  if(menu||b.Over){
   Panel(443,349,1040,352,mint);
   Text(512,394,b.Over?(b.Boss<=0?"TARGET DOWN":"MISSION FAILED"):"LOADOUT  /  "+b.Mass+" T",mint,34);
   Text(512,480,"1 HEAD   2 CHEST   3 R ARM   4 L ARM   5 R LEG   6 L LEG   7 ENGINE",white);
   for(int i=0;i<7;i++)Text(512+i*120,542,(kit&(1<<i))!=0?"HEAVY":"STD",mint,16);
   Text(512,602,"ENTER    APPLY AND REDEPLOY      /      F1    RESUME",amber);
  }
  GUI.matrix=old;
 }
}
}
