using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Hydra.GLB {
  public static class GlbMesh {
    static readonly Dictionary<string,int> TypeComps=new Dictionary<string,int> {
      {"SCALAR",1},{"VEC2",2},{"VEC3",3},{"VEC4",4},{"MAT4",16}
    };

    public static GameObject Build(byte[] data, Transform parent) {
      byte[] bin=null;
      Dictionary<string,object> json=null;
      int off=12;
      while(off+8<=data.Length) {
        int clen=System.BitConverter.ToInt32(data,off);
        int ctype=System.BitConverter.ToInt32(data,off+4);
        var chunk=new byte[clen];
        System.Array.Copy(data,off+8,chunk,0,clen);
        if(ctype==0x4E4F534A) json=MiniJson.Object(MiniJson.Parse(System.Text.Encoding.UTF8.GetString(chunk)));
        else if(ctype==0x004E4942) bin=chunk;
        off+=8+clen;
      }
      if(json==null||bin==null) throw new System.InvalidOperationException("Invalid GLB");
      var accessors=(List<object>)MiniJson.Get(json,"accessors");
      var views=(List<object>)MiniJson.Get(json,"bufferViews");
      var meshes=(List<object>)MiniJson.Get(json,"meshes");
      var nodes=(List<object>)MiniJson.Get(json,"nodes");
      var materials=(List<object>)MiniJson.Get(json,"materials");
      var shader=Shader.Find("Hydra/MechPreview");
      if(shader==null) shader=Shader.Find("Universal Render Pipeline/Lit");
      if(shader==null) shader=Shader.Find("Standard");
      var matCache=new Dictionary<int,Material>();
      Transform root=new GameObject("GLB").transform;
      root.SetParent(parent,false);
      if(nodes!=null)
        for(int i=0;i<nodes.Count;i++) BuildNode(i,(Dictionary<string,object>)nodes[i],root,matCache,shader,meshes,accessors,views,bin,materials,nodes);
      return root.gameObject;
    }

    static void BuildNode(int index,Dictionary<string,object> n,Transform parent,Dictionary<int,Material> mats,Shader shader,List<object> meshes,List<object> accessors,List<object> views,byte[] bin,List<object> materials,List<object> nodes) {
      var go=new GameObject(MiniJson.Str(MiniJson.Get(n,"name"),"Node"+index));
      go.transform.SetParent(parent,false);
      ApplyTRS(go.transform,n);
      if(MiniJson.Get(n,"mesh") is double mi && meshes!=null && mi>=0&&mi<meshes.Count) {
        var meshDef=(Dictionary<string,object>)meshes[(int)mi];
        var prims=(List<object>)MiniJson.Get(meshDef,"primitives");
        if(prims!=null&&prims.Count>0) {
          var prim=(Dictionary<string,object>)prims[0];
          int matIndex=MiniJson.Get(prim,"material") is double mm?(int)mm:-1;
          var meshObj=BuildPrimitive(prim,accessors,views,bin);
          if(meshObj!=null) {
            var mf=go.AddComponent<MeshFilter>(); mf.sharedMesh=meshObj;
            var mr=go.AddComponent<MeshRenderer>();
            mr.sharedMaterial=GetMaterial(matIndex,mats,shader,materials);
          }
        }
      }
      if(MiniJson.Get(n,"children") is List<object> ch) {
        foreach(var c in ch) {
          int ci=(int)MiniJson.Num(c);
          if(ci>=0&&ci<nodes.Count) BuildNode(ci,(Dictionary<string,object>)nodes[ci],go.transform,mats,shader,meshes,accessors,views,bin,materials,nodes);
        }
      }
    }

    static void ApplyTRS(Transform t,Dictionary<string,object> n) {
      var trans=MiniJson.Array(MiniJson.Get(n,"translation"));
      var rot=MiniJson.Array(MiniJson.Get(n,"rotation"));
      var scl=MiniJson.Array(MiniJson.Get(n,"scale"));
      if(trans!=null&&trans.Count>=3) t.localPosition=new Vector3((float)MiniJson.Num(trans[0]),(float)MiniJson.Num(trans[1]),(float)MiniJson.Num(trans[2]));
      if(rot!=null&&rot.Count>=4) t.localRotation=new Quaternion((float)MiniJson.Num(rot[0]),(float)MiniJson.Num(rot[1]),(float)MiniJson.Num(rot[2]),(float)MiniJson.Num(rot[3]));
      if(scl!=null&&scl.Count>=3) t.localScale=new Vector3((float)MiniJson.Num(scl[0]),(float)MiniJson.Num(scl[1]),(float)MiniJson.Num(scl[2]));
      if(MiniJson.Get(n,"matrix") is List<object> m && m.Count>=16) {
        var mat=new Matrix4x4();
        for(int i=0;i<16;i++) mat[i]=(float)MiniJson.Num(m[i]);
        t.localPosition=mat.GetColumn(3);
        t.localRotation=mat.rotation;
        t.localScale=mat.lossyScale;
      }
    }

    static Material GetMaterial(int index,Dictionary<int,Material> cache,Shader shader,List<object> materials) {
      if(index<0) return new Material(shader);
      if(cache.TryGetValue(index,out var existing)) return existing;
      Material mat=new Material(shader);
      var baseCol=Color.white;float metallic=0f,roughness=0.5f;var emissive=Color.black;
      if(materials!=null&&index>=0&&index<materials.Count) {
        var matDef=(Dictionary<string,object>)materials[index];
        var pbr=MiniJson.Object(MiniJson.Get(matDef,"pbrMetallicRoughness"));
        var f=MiniJson.Array(MiniJson.Get(pbr,"baseColorFactor"));
        if(f!=null&&f.Count>=4) baseCol=new Color((float)MiniJson.Num(f[0]),(float)MiniJson.Num(f[1]),(float)MiniJson.Num(f[2]),(float)MiniJson.Num(f[3]));
        metallic=(float)MiniJson.Num(MiniJson.Get(pbr,"metallicFactor"),1.0);
        roughness=(float)MiniJson.Num(MiniJson.Get(pbr,"roughnessFactor"),1.0);
        var e=MiniJson.Array(MiniJson.Get(matDef,"emissiveFactor"));
        if(e!=null&&e.Count>=3) emissive=new Color((float)MiniJson.Num(e[0]),(float)MiniJson.Num(e[1]),(float)MiniJson.Num(e[2]),1f);
      }
      mat.SetColor("_BaseColor",baseCol);
      mat.SetFloat("_Metallic",metallic);
      mat.SetFloat("_Roughness",roughness);
      mat.SetColor("_Emission",emissive);
      cache[index]=mat;
      return mat;
    }

    static Mesh BuildPrimitive(Dictionary<string,object> prim,List<object> accessors,List<object> views,byte[] bin) {
      var attrs=MiniJson.Object(MiniJson.Get(prim,"attributes"));
      if(attrs==null||!attrs.ContainsKey("POSITION")) return null;
      var pos=ReadAccessor((int)MiniJson.Num(MiniJson.Get(attrs,"POSITION")),accessors,views,bin);
      int count=pos.Length/3;
      var verts=new Vector3[count];
      for(int i=0;i<count;i++) verts[i]=new Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]);
      var normals=new Vector3[count];
      bool hasN=attrs.ContainsKey("NORMAL");
      if(hasN) {
        var nrm=ReadAccessor((int)MiniJson.Num(MiniJson.Get(attrs,"NORMAL")),accessors,views,bin);
        for(int i=0;i<count;i++) normals[i]=new Vector3(nrm[i*3],nrm[i*3+1],nrm[i*3+2]);
      }
      var colors=new Color[count];
      if(attrs.ContainsKey("COLOR_0")) {
        var col=ReadAccessor((int)MiniJson.Num(MiniJson.Get(attrs,"COLOR_0")),accessors,views,bin);
        int comps=col.Length/Math.Max(1,count);
        for(int i=0;i<count;i++) {
          if(comps>=4) colors[i]=new Color(col[i*4],col[i*4+1],col[i*4+2],col[i*4+3]);
          else colors[i]=new Color(col[i*3],col[i*3+1],col[i*3+2],1f);
        }
      } else for(int i=0;i<count;i++) colors[i]=Color.white;
      Vector2[] uvs=null;
      if(attrs.ContainsKey("TEXCOORD_0")) {
        var uv=ReadAccessor((int)MiniJson.Num(MiniJson.Get(attrs,"TEXCOORD_0")),accessors,views,bin);
        uvs=new Vector2[count];
        for(int i=0;i<count;i++) uvs[i]=new Vector2(uv[i*2],uv[i*2+1]);
      }
      int[] indices=null;
      if(MiniJson.Get(prim,"indices") is double ii) {
        var idx=ReadAccessor((int)ii,accessors,views,bin);
        indices=new int[idx.Length];
        for(int i=0;i<idx.Length;i++) indices[i]=(int)idx[i];
      } else {
        indices=new int[count];
        for(int i=0;i<count;i++) indices[i]=i;
      }
      int mode=(int)MiniJson.Num(MiniJson.Get(prim,"mode"),4);
      if(mode!=4) return null;
      var mesh=new Mesh();
      mesh.indexFormat=indices.Length>65000?IndexFormat.UInt32:IndexFormat.UInt16;
      mesh.vertices=verts;
      if(hasN) mesh.normals=normals; else mesh.RecalculateNormals();
      mesh.colors32=System.Array.ConvertAll(colors,c=>(Color32)c);
      if(uvs!=null) mesh.uv=uvs;
      mesh.triangles=indices;
      mesh.RecalculateBounds();
      return mesh;
    }

    static float[] ReadAccessor(int index,List<object> accessors,List<object> views,byte[] bin) {
      var acc=(Dictionary<string,object>)accessors[index];
      int compType=(int)MiniJson.Num(MiniJson.Get(acc,"componentType"),5126);
      string type=MiniJson.Str(MiniJson.Get(acc,"type"),"SCALAR");
      int comps=TypeComps.TryGetValue(type,out var c)?c:1;
      int count=(int)MiniJson.Num(MiniJson.Get(acc,"count"),0);
      int bvIndex=(int)MiniJson.Num(MiniJson.Get(acc,"bufferView"),0);
      var bv=(Dictionary<string,object>)views[bvIndex];
      int byteOffset=(int)MiniJson.Num(MiniJson.Get(bv,"byteOffset"),0)+(int)MiniJson.Num(MiniJson.Get(acc,"byteOffset"),0);
      int compSize=compType==5121?1:compType==5122?2:compType==5123?4:compType==5125?8:4;
      bool normalized=MiniJson.Num(MiniJson.Get(acc,"normalized"),0)!=0;
      int stride=(int)MiniJson.Num(MiniJson.Get(bv,"byteStride"),compSize*comps);
      var result=new float[count*comps];
      for(int e=0;e<count;e++) {
        int p=byteOffset+e*stride;
        for(int cc=0;cc<comps;cc++) {
          int off=p+cc*compSize;
          float v;
          switch(compType) {
            case 5121: v=bin[off]; break;
            case 5122: v=HalfToFloat(bin,off); break;
            case 5123: v=System.BitConverter.ToUInt16(bin,off); break;
            case 5125: v=System.BitConverter.ToUInt32(bin,off); break;
            default: v=System.BitConverter.ToSingle(bin,off); break;
          }
          if(normalized&&compType!=5126) {
            int max=compType==5121?255:65535;
            v=v/max;
          }
          result[e*comps+cc]=v;
        }
      }
      return result;
    }

    static float HalfToFloat(byte[] b,int o) {
      ushort h=System.BitConverter.ToUInt16(b,o);
      int sign=(h>>15)&1, exp=(h>>10)&0x1F, mant=h&0x3FF;
      float f;
      if(exp==0) f=(float)(mant*Mathf.Pow(2,-24));
      else if(exp==31) f=mant==0?float.PositiveInfinity:float.NaN;
      else f=(float)(Mathf.Pow(2,exp-15)*(1024+mant)/1024);
      return sign==1?-f:f;
    }
  }
}