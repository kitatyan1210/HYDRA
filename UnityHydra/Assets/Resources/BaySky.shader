Shader "Hydra/BaySky" {
 Properties { _Deck("Deck",Float)=0  _MainTex("Cloud deck",2D)="white"{} }
 SubShader {
 Tags {"Queue"="Background" "RenderType"="Background" "PreviewType"="Skybox"}
 Cull Off ZWrite Off
 Pass {
 HLSLPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
 float _Deck;
 struct F{float4 pos:SV_POSITION;float3 d:TEXCOORD0;float3 projected:TEXCOORD1;};
 F vert(float4 p:POSITION){ F o;o.pos=TransformObjectToHClip(p.xyz);o.d=p.xyz;o.projected=float3(o.pos.x,o.pos.y*_ProjectionParams.x,o.pos.w);return o; }
 half4 frag(F i):SV_Target{
  if(_Deck>.5){
   float2 screen=i.projected.xy/i.projected.z*.5+.5;
   return SAMPLE_TEXTURE2D(_MainTex,sampler_MainTex,screen);
  }
  float3 d=normalize(i.d);
  float latitude=asin(clamp(d.y,-1.,1.))*1.02;
  float height=latitude<.33?.27+latitude:.60+.39*(1-exp(-2.5641*(latitude-.33)));
  float2 uv=float2(atan2(d.x,d.z)*.31831+.5,max(.003,height));
  half4 clouds=SAMPLE_TEXTURE2D(_MainTex,sampler_MainTex,uv)*half4(.53,.69,.89,1);
  return lerp(clouds,half4(.029,.051,.083,1),smoothstep(.73,1.,d.y));
 }
 ENDHLSL
 }
 }
}
