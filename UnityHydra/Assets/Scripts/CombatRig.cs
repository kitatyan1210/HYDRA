using System.Collections.Generic;
using UnityEngine;

namespace Hydra {
// World placement belongs to Battle. Only the children of each rig articulate.
public sealed class CombatRig {
    public static readonly string[] Ore = {"Mantle","CoreGuard","jaw","claw0","claw1","foot0","foot1"};
    readonly Transform aegis, ore;
    readonly Transform[] joints = new Transform[18];
    readonly MeshRenderer[] shells = new MeshRenderer[18];
    readonly MeshFilter[] filters = new MeshFilter[18];
    readonly Mesh[] near = new Mesh[18], far = new Mesh[18];
    readonly MaterialPropertyBlock paint = new MaterialPropertyBlock();
    bool distant;

    public CombatRig(Transform owner, Dictionary<string,Mesh> models, Material material) {
        aegis = Bind("AegisRig", Presentation.Names, 0);
        ore = Bind("OreRig", Ore, 11);

        Transform Bind(string id, string[] names, int start) {
            var root = Object.Instantiate(Resources.Load<GameObject>(id),owner).transform;
            for(int n=0;n<names.Length;n++) {
                int i=start+n;
                joints[i]=root.Find(names[n]);
                var shell=joints[i].Find("Shell");
                shells[i]=shell.GetComponent<MeshRenderer>();
                shells[i].sharedMaterial=material;
                filters[i]=shell.GetComponent<MeshFilter>();
                filters[i].sharedMesh=near[i]=models[names[n]];
                far[i]=models[names[n]+"Far"];
                paint.SetFloat("_Kind",start==0?0:1);
                shells[i].SetPropertyBlock(paint);
            }
            return root;
        }
    }

    public void Visible(bool show) {
        aegis.gameObject.SetActive(show);
        ore.gameObject.SetActive(show);
    }

    public void Pose(Battle b, Color tint, Color optic, Vector3 camera, bool paused) {
        aegis.SetPositionAndRotation(new Vector3(b.Player.x,b.Player.y+3.18f,-b.Player.z),
            Quaternion.Euler(0,180-b.Heading*Mathf.Rad2Deg,0));
        float step=Mathf.Sin(b.Phase)*Mathf.Clamp01(b.Velocity.Ground.Len/15);
        bool flying=b.Player.y>b.Floor+.1f;
        float crouch=b.Land*.52f;
        paint.SetFloat("_Kind",0);
        paint.SetColor("_Optic",optic);
        for(int i=0;i<11;i++) {
            int slot=Presentation.Slots[i];
            shells[i].enabled=b.Part[slot]>0;
            if(!shells[i].enabled) continue;
            bool heavy=b.Heavy(slot);
            float health=(float)b.Part[slot]/b.MaxPart(slot);
            paint.SetColor("_Tint",heavy?tint*new Color(1.6f,.74f,.32f):tint);
            paint.SetFloat("_Damage",1-health);
            shells[i].SetPropertyBlock(paint);
            float side=slot==2||slot==4?1:-1;
            var pivot=Vector3.zero;
            float pitch=-b.Shock*.4f;
            if(slot==4||slot==5) {
                pivot=new Vector3(side*.65f,-.73f,0);
                pitch=flying?-.38f+side*.16f:step*side*.36f+crouch;
                if(i<7) pitch-=flying?.28f:Mathf.Max(0,side*step)*.23f+crouch*2;
            } else if(i==2||i==3) {
                pivot=new Vector3(side*1.58f,1,0);
                pitch+=-step*side*.17f+(i==2?b.Recoil+Mathf.Sin(b.Strike*8.26f)*1.22f:b.Guard?-.98f:0);
            } else if(i==6&&b.Boost) pitch=-.22f;
            var joint=joints[i];
            joint.localPosition=pivot+Vector3.up*(flying?0:.055f*Mathf.Abs(step)-crouch);
            joint.localRotation=Quaternion.Euler(-pitch*Mathf.Rad2Deg,0,0);
            joint.localScale=heavy?new Vector3(1.09f,1.03f,1.08f):Vector3.one;
            filters[i].transform.localPosition=-pivot;
        }
        ore.SetPositionAndRotation(new Vector3(b.Enemy.x,b.Enemy.y,-b.Enemy.z),
            Quaternion.Euler(0,-b.EnemyYaw*Mathf.Rad2Deg,0));
        ore.localScale=new Vector3(1.28f,b.Boss<=0?.32f:1.4f,1.28f);
        ore.GetComponent<Animator>().speed=paused?0:1;
        float distance=Vector3.Distance(camera,ore.position+Vector3.up*12);
        if(distant ? distance<36 : distance>43) {
            distant=!distant;
            for(int i=11;i<18;i++) filters[i].sharedMesh=distant?far[i]:near[i];
        }
        shells[12].enabled=b.Exposed<=0;
        joints[13].localPosition=Vector3.down*(b.Warning>0?.56f:.08f);
        for(int j=0;j<2;j++) {
            float stride=Mathf.Sin(b.Time*3)*(j==0?-1:1);
            joints[14+j].localPosition=new Vector3(0,b.Warning>0?.86f:0,-stride*.56f);
            joints[16+j].localPosition=new Vector3(0,Mathf.Max(0,stride)*.4f,stride*.59f);
        }
    }
}
}
