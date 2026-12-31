using UnityEngine.InputSystem;
namespace Hydra {
public static class Controls {
 public static Command Poll(){
  var k=Keyboard.current;var m=Mouse.current;
  if(k==null)return new Command();
  var delta=m==null?UnityEngine.Vector2.zero:m.delta.ReadValue();
  return new Command{
   Side=k.dKey.ReadValue()-k.aKey.ReadValue(),Forward=k.wKey.ReadValue()-k.sKey.ReadValue(),
   Lift=k.rKey.ReadValue()-k.fKey.ReadValue(),Jump=k.jKey.wasPressedThisFrame,
   Dodge=k.spaceKey.wasPressedThisFrame,Boost=k.leftShiftKey.isPressed,
   Lock=k.cKey.wasPressedThisFrame,Look=-delta.x*.003f,Pitch=delta.y*.003f,
   Fire=k.qKey.isPressed||(m!=null&&m.leftButton.isPressed),
   Heavy=k.eKey.isPressed||(m!=null&&m.rightButton.isPressed),
   Missile=k.mKey.isPressed,Blade=k.vKey.isPressed,Shield=k.gKey.isPressed
  };
 }
}
}
