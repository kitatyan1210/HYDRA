using UnityEngine;
using UnityEditor;
using UnityEditor.Animations;
using System.IO;

public static class RigAssets {
    // Build in a fresh staging project. Never replace artist overrides.
    public static void Prepare() {
        Create("AegisRig", Hydra.Presentation.Names);
        Create("OreRig", Hydra.CombatRig.Ore);
    }

    static void Create(string id, string[] parts) {
        string path = "Assets/Resources/" + id;
        if (File.Exists(path + ".prefab")) return;
        var root = new GameObject(id);
        foreach (string part in parts) {
            var joint = new GameObject(part);
            joint.transform.SetParent(root.transform, false);
            new GameObject("Shell", typeof(MeshFilter), typeof(MeshRenderer))
                .transform.SetParent(joint.transform, false);
        }
        if (id == "OreRig") {
            var clip = new AnimationClip { name = "Respiration", wrapMode = WrapMode.Loop };
            var settings = AnimationUtility.GetAnimationClipSettings(clip);
            settings.loopTime = true;
            AnimationUtility.SetAnimationClipSettings(clip, settings);
            foreach (string part in new[]{"Mantle","CoreGuard","jaw"})
                clip.SetCurve(part + "/Shell", typeof(Transform), "localPosition.y",
                    new AnimationCurve(new Keyframe(0,0),new Keyframe(1.05f,.12f),new Keyframe(2.1f,0)));
            AssetDatabase.CreateAsset(clip, path + ".anim");
            root.AddComponent<Animator>().runtimeAnimatorController =
                AnimatorController.CreateAnimatorControllerAtPathWithClip(path + ".controller", clip);
        }
        PrefabUtility.SaveAsPrefabAsset(root, path + ".prefab");
        Object.DestroyImmediate(root);
    }
}
