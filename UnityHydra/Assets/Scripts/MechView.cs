using System.IO;
using UnityEngine;
using Hydra.GLB;

namespace Hydra {
  public sealed class MechView : MonoBehaviour {
    static MechView instance;
    Transform root, pivot, model;
    string currentId;
    public static MechView Instance {
      get {
        if(instance==null) {
          var go=new GameObject("MechView");
          instance=go.AddComponent<MechView>();
        }
        return instance;
      }
    }
    void Awake() {
      if(instance==null) instance=this;
      else if(instance!=this) { Destroy(gameObject); return; }
      root=new GameObject("MechViewRoot").transform;
      root.SetParent(transform,false);
    }
    public void Show(string modelId) {
      if(currentId==modelId&&model!=null) return;
      Hide();
      var path=Path.Combine(Application.streamingAssetsPath,"mechs",modelId+".glb");
      if(!File.Exists(path)) return;
      var go=new GameObject("Mech"+modelId);
      model=go.transform;
      model.SetParent(root,false);
      var loaded=GlbMesh.Build(File.ReadAllBytes(path), model);
      model=loaded.transform;
      var b=new Bounds(Vector3.zero,Vector3.zero); bool first=true;
      foreach(var r in model.GetComponentsInChildren<MeshRenderer>()) {
        if(first) b=r.bounds; else b.Encapsulate(r.bounds); first=false;
      }
      float size=b.size.magnitude; float scale=size>0?3.0f/size:1f;
      model.localScale=new Vector3(scale,scale,scale);
      model.localPosition=new Vector3(-b.center.x*scale,-b.min.y*scale,-b.center.z*scale);
      pivot=new GameObject("Pivot").transform;
      pivot.SetParent(root,false);
      model.SetParent(pivot,false);
      currentId=modelId;
      model.gameObject.SetActive(true);
      pivot.gameObject.SetActive(true);
    }
    public void SetYaw(float radians) {
      if(pivot==null) return;
      pivot.localRotation=Quaternion.Euler(0,radians*Mathf.Rad2Deg,0);
    }
    public void Hide() {
      currentId=""; pivot=null; model=null;
      if(root!=null) {
        while(root.childCount>0) {
          var c=root.GetChild(0);
          c.SetParent(null); Destroy(c.gameObject);
        }
      }
    }
  }
}