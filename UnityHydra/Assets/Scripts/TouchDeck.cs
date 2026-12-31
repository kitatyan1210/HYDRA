using UnityEngine;
using UnityEngine.InputSystem;
namespace Hydra {
public sealed partial class Sortie {
 readonly string[] pads={"射撃","重砲","回避","防御","上昇","下降","加速","近接","誘導","追尾","休止"};
 Rect Pad(int i){
  if(i==10)return new Rect(1407,153,130,64);
  return new Rect(1036+(i%5)*109,539+(i/5)*99,103,93);
 }
 void TouchLabels(){
  Box(75,497,288,258,new Color(.01f,.05f,.08f,.58f));
  Box(206,497,3,258,Quiet);Box(75,625,288,3,Quiet);
  Txt(187,602,"移動",21,Paper);
  for(int i=0;i<pads.Length;i++){
   var r=Pad(i);Box(r.x,r.y,r.width,r.height,Night);
   bool blocked=(i==0||i==1||i==7)&&battle.Part[2]==0||i==4&&battle.Part[6]==0;
   Txt(r.x+17,r.y+16,blocked?"破損":pads[i],22,blocked?Sun:Sea);
  }
 }
 Command ReadPilot(){
  var cmd=Controls.Poll();cmd.Look*=pilot.sense;cmd.Pitch*=pilot.sense;
  if(!pilot.touch&&!Application.isMobilePlatform)return cmd;
  var touch=Touchscreen.current;
  if(touch!=null)foreach(var a in touch.touches){
   if(!a.press.isPressed)continue;
   if(Application.isMobilePlatform){cmd.Fire=false;cmd.Heavy=false;break;}
  }
  if(touch!=null)foreach(var a in touch.touches)if(a.press.isPressed)
   ApplyPad(ref cmd,a.position.ReadValue(),a.delta.ReadValue(),a.press.wasPressedThisFrame);
  if(!Application.isMobilePlatform&&Mouse.current!=null&&Mouse.current.leftButton.isPressed){
   var m=Mouse.current;cmd.Fire=false;ApplyPad(ref cmd,m.position.ReadValue(),m.delta.ReadValue(),m.leftButton.wasPressedThisFrame);
  }
  return cmd;
 }
 void ApplyPad(ref Command c,Vector2 point,Vector2 delta,bool down){
  Vector2 p=new Vector2(point.x*1600/Screen.width,900-point.y*900/Screen.height);
  if(p.x<420&&p.y>444){
   c.Side=Mathf.Clamp((p.x-207)/110,-1,1);c.Forward=Mathf.Clamp((625-p.y)/110,-1,1);return;
  }
  for(int i=0;i<pads.Length;i++)if(Pad(i).Contains(p)){
   switch(i){
    case 0:c.Fire=true;break;case 1:c.Heavy=true;break;case 2:c.Dodge=down;break;
    case 3:c.Shield=true;break;case 4:c.Lift=1;break;case 5:c.Lift=-1;break;
    case 6:c.Boost=true;break;case 7:c.Blade=true;break;case 8:c.Missile=true;break;
    case 9:c.Lock=down;break;case 10:if(down)menu=true;break;
   }return;
  }
  if(p.x>600){c.Look=-delta.x*.003f*pilot.sense;c.Pitch=delta.y*.003f*pilot.sense;}
 }
}
}
