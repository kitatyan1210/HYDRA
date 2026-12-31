Shader "Hydra/MechPreview" {
  Properties {
    _BaseColor("Base Color",Color)=(1,1,1,1)
    _Metallic("Metallic",Range(0,1))=0.9
    _Roughness("Roughness",Range(0,1))=0.35
    _Emission("Emission",Color)=(0,0,0,1)
    _EmissionStrength("Emission Strength",Float)=1
  }
  SubShader {
    Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Opaque" "Queue"="Geometry" }
    Pass {
      Tags { "LightMode"="UniversalForward" }
      HLSLPROGRAM
      #pragma target 3.5
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
      #pragma multi_compile_fragment _ _SHADOWS_SOFT
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
      #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

      CBUFFER_START(UnityPerMaterial)
      float4 _BaseColor;
      float _Metallic;
      float _Roughness;
      float4 _Emission;
      float _EmissionStrength;
      CBUFFER_END

      struct A { float4 position:POSITION; float3 normal:NORMAL; float4 color:COLOR; };
      struct F { float4 position:SV_POSITION; float3 world:TEXCOORD0; float3 normal:TEXCOORD1; float4 color:TEXCOORD2; };

      F vert(A v) {
        F o;
        o.position=TransformObjectToHClip(v.position.xyz);
        o.world=TransformObjectToWorld(v.position.xyz);
        o.normal=TransformObjectToWorldNormal(v.normal);
        o.color=v.color;
        return o;
      }

      half4 frag(F i):SV_Target {
        float3 n=normalize(i.normal);
        float3 v=GetWorldSpaceNormalizeViewDir(i.world);
        if(dot(n,v)<0) n=-n;
        float3 base=saturate(i.color.rgb)*saturate(_BaseColor.rgb);
        float ndv=saturate(dot(n,v));
        Light sun=GetMainLight(TransformWorldToShadowCoord(i.world));
        float3 sky=lerp(float3(0.055,0.085,0.12),float3(0.42,0.62,0.92),n.y*0.5+0.5);
        float3 lit=sun.color*sun.distanceAttenuation*sun.shadowAttenuation;
        float3 col=base*(sky*0.55+lit*max(0,saturate(dot(n,sun.direction))))+base*sky*0.18;
        float3 h=normalize(v+sun.direction);
        float spec=pow(saturate(dot(n,h)),lerp(16,256,1-_Roughness))*_Metallic*sun.color;
        col+=spec*saturate(sun.shadowAttenuation);
        col+=float3(0.65,0.85,1.0)*pow(1-ndv,3)*0.22;
        float bright=saturate(max(max(i.color.r,i.color.g),i.color.b)*3.0);
        col+=i.color.rgb*bright*_Emission.rgb*_EmissionStrength;
        return half4(col,1);
      }
      ENDHLSL
    }
  }
}