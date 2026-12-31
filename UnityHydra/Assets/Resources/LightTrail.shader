Shader "Hydra/Trail" {
 SubShader {
 Tags { "RenderPipeline"="UniversalPipeline" "Queue"="Transparent" }
 Pass {
 Cull Off ZWrite Off Blend SrcAlpha One
 HLSLPROGRAM
 #pragma vertex vert
 #pragma fragment frag
 #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
 struct A {float4 p:POSITION; float4 c:COLOR;};
 struct F {float4 p:SV_POSITION;float4 c:COLOR;};
 F vert(A a){F f;f.p=TransformObjectToHClip(a.p.xyz);f.c=a.c;return f;}
 half4 frag(F f):SV_Target{return half4(f.c.rgb*2,f.c.a);}
 ENDHLSL
 }
 }
}
