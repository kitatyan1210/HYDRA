Shader "Hydra/Armor" {
 Properties { _Damage("Breach",Float)=0  _Tint("Tint",Color)=(1,1,1,1) _Optic("Optic",Color)=(1,1,1,1) _Kind("Surface",Float)=0 _Weather("Relief",2D)="gray"{} _Cloud("Reflections",2D)="black"{} }
 SubShader {
 Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Opaque" }
 Cull Off
 Pass {
 Tags {"LightMode"="UniversalForward"}
 HLSLPROGRAM
 #pragma target 3.5
 #pragma vertex vert
 #pragma fragment frag
 #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
 #pragma multi_compile_fragment _ _SHADOWS_SOFT
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
 CBUFFER_START(UnityPerMaterial)
 float4 _Tint,_Optic;
 float _Kind,_Damage;
 CBUFFER_END
 float4 _FlashPoint;
 TEXTURE2D(_Weather);SAMPLER(sampler_Weather);
 TEXTURE2D(_Cloud);SAMPLER(sampler_Cloud);
 float4 _Wrecks[5];
 float4 _HydraPosition, _BeastPosition;
 struct A {float4 pos:POSITION;float3 normal:NORMAL;float4 paint:COLOR;};
 struct F {float4 pos:SV_POSITION;float3 world:TEXCOORD0;float3 normal:TEXCOORD1;float4 paint:COLOR;float3 local:TEXCOORD3;float3 axis:TEXCOORD4;};
 F vert(A a){
  F o;o.world=TransformObjectToWorld(a.pos.xyz);o.normal=TransformObjectToWorldNormal(a.normal);
  o.pos=TransformWorldToHClip(o.world);o.paint=a.paint;o.local=a.pos.xyz;o.axis=a.normal;return o;
 }
 float4 tile(float2 uv){return SAMPLE_TEXTURE2D(_Weather,sampler_Weather,uv);}
 float4 projectRock(float3 p,float3 w){
  w*=w;w*=w;w/=max(.0001,w.x+w.y+w.z);
  return tile(p.zy)*w.x+tile(p.xz)*w.y+tile(p.xy)*w.z;
 }
 float3 relief(float3 n,float3 p,float h){
  float3 x=ddx(p),y=ddy(p),a=cross(y,n),b=cross(n,x);
  float det=dot(x,a);
  return normalize(n-sign(det)*(ddx(h)*a+ddy(h)*b)/max(abs(det),.000001));
 }
 half4 frag(F i):SV_Target{
  float3 n=normalize(i.normal),v=GetWorldSpaceNormalizeViewDir(i.world);
  if(dot(n,v)<0)n=-n;
  Light sun=GetMainLight(TransformWorldToShadowCoord(i.world));
  float3 p=i.world,base=pow(abs(i.paint.rgb),2.2)*_Tint.rgb;
  if(_Kind==2){
   float3 toPilot=_HydraPosition.xyz+float3(0,3,0)-_WorldSpaceCameraPos;
   float t=dot(p-_WorldSpaceCameraPos,toPilot)/max(.01,dot(toPilot,toPilot));
   if(t>0 && t<1)clip(length(p-_WorldSpaceCameraPos-t*toPilot)-lerp(1.8,4.7,t));
  }
  float3 glow=0;
  float spec=.15,power=32,wet=0;
  bool lamp=i.paint.a>.94;
  float dist=distance(p,_WorldSpaceCameraPos);
  if(_Kind==1){
   float4 stone=projectRock(i.local*.205,i.axis);
   float4 chips=projectRock(i.local*1.16,i.axis);
   float veins=saturate(stone.g*2.12+chips.g*.34);
   float muscle=1-step(.13,i.paint.a);
   float fibre=sin(i.local.y*48+stone.r*26+i.local.x*4);
   float h=stone.r*.39+chips.r*.066-veins*.043;
   n=relief(n,p,lerp(h,.024*fibre+stone.r*.07,muscle));
   base=lerp(base*float3(1.35,1.13,.96),float3(.29,.113,.082)*(.83+.15*fibre),muscle);
   base*=clamp(1.08+(stone.r-.48)*1.73+(chips.b-.5)*1.6,.36,1.65)*(1-veins*.74);
   spec=.035;power=9;
   glow=float3(.025,.42,.92)*veins*veins*smoothstep(.34,.56,stone.b)*(1-muscle);
   if(lamp){base*=.16;glow=float3(.035,.57,.98)*(.27+chips.r*.8);}
  }else if(_Kind==0){
   float4 a=projectRock(i.local*.83,i.axis);
   float wear=saturate(a.a*1.9+max(0,a.b-.63)*4);
   base=lerp(base*(.66+.69*a.b),float3(.42,.39,.32),wear*.84);
   float scar=smoothstep(.79,.91,a.r*.55+a.g*.32+_Damage*.68)*saturate(_Damage*4);
   base=lerp(base,float3(.047,.021,.013),scar);
   glow+=float3(.95,.19,.032)*scar*a.g*_Damage;
   spec=lerp(.17,.34,wear)*(1-.8*scar);power=54;
   n=relief(n,p,.005*a.b-.003*a.a);
   if(lamp){if(_Optic.r+_Optic.g+_Optic.b<2.95)base=_Optic.rgb;glow=base*.78;}
  }else if(_Kind==3){
   float4 oil=tile(p.xz*.071);
   float4 grain=tile(p.xz*.78);
   wet=smoothstep(.51,.558,oil.b+grain.b*.037);
   base=float3(.105,.098,.091)*(.41+grain.b+oil.r*.5)*(1-wet*.64);
   base*=1-saturate(oil.g*1.5)*.86;
   n=relief(n,p,(grain.b*.032+oil.r*.023-oil.g*.026)*(1-.91*wet));
   float3 r=reflect(-v,n);
   float2 uv=float2(atan2(r.x,r.z)*.31831+.5,clamp(.27+asin(clamp(r.y,-1.,1.))*1.02,.003,.996));
   glow=wet*(SAMPLE_TEXTURE2D(_Cloud,sampler_Cloud,uv).rgb*.55+float3(.074,.11,.14))*pow(1-saturate(n.y*v.y),2);
   spec=.045+wet*.34;power=68;
  }else{
   float4 a=projectRock(p*.21,n);
   float stains=projectRock(p*float3(.18,.025,.18),n).b;
   base*=max(.24,.96+(stains-.5)*1.68+(a.b-.5)*1.23-.29*a.g);
   n=relief(n,p,.026*a.r+.009*a.b);
   spec=.055;
   if(lamp){glow=float3(1,.44,.13)*.88;base*=.34;}
  }
  float facing=saturate(dot(n,v));
  float3 sky=lerp(float3(.29,.245,.205),float3(.76,.88,1.06),n.y*.5+.5);
  float lit=saturate(dot(n,sun.direction));
  float shadow=lerp(.19,1,sun.shadowAttenuation);
  float3 rgb=base*(sky+sun.color*lit*shadow);
  rgb+=sun.color*spec*pow(saturate(dot(n,normalize(v+sun.direction))),power)*shadow;
  rgb+=float3(.21,.28,.36)*pow(1-facing,3)*(.24+.76*saturate(n.y+.2));
  float3 lampPos=float3(sign(p.x)*6.55,6.32,round(p.z/20)*20);
  float3 delta=lampPos-p;
  rgb+=base*float3(1,.59,.29)*max(0,dot(n,normalize(delta)))*22/(2+dot(delta,delta));
  if(_Kind==3){
   float2 d=p.xz-_HydraPosition.xz;
   rgb*=1-.74*exp(-dot(d,d)*.24-max(0,_HydraPosition.y)*.25);
   d=p.xz-_BeastPosition.xz;
   rgb*=1-.78*exp(-dot(d,d)*.007);
   float contact=1;
   [unroll] for(int k=0;k<5;k++){
    float4 wreck=_Wrecks[k];
    float2 offset=p.xz-wreck.xy;
    float2 q=float2(dot(offset,wreck.zw),dot(offset,float2(-wreck.w,wreck.z)))/float2(1.35,2.68);
    contact*=smoothstep(.45,1.85,dot(q,q))*.93+.07;
   }
   rgb*=contact;glow*=contact;
  }
  float3 flash=_FlashPoint.xyz-p;
  rgb+=float3(1,.46,.12)*_FlashPoint.w*max(.08,dot(n,normalize(flash)))*9/(2+dot(flash,flash));
  float fog=1-exp(-.000109*pow(max(0,dist-12),2));
  return half4(lerp(rgb+glow,float3(.178,.214,.238),fog*.94),1);
 }
 ENDHLSL
 }
 UsePass "Universal Render Pipeline/Lit/ShadowCaster"
 }
}
