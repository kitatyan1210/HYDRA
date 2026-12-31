#if UNITY_STANDALONE
using UnityEngine;
using System.IO;
namespace Hydra {
public sealed partial class Sortie {
    int sampleFrames;
    float sampleStart;
    string capturePath;
    void StartReview() {
        if (System.Array.IndexOf(System.Environment.GetCommandLineArgs(),"-hydraReview")<0) return;
        capturePath=Path.Combine(Application.dataPath,"..","Review");
        Directory.CreateDirectory(capturePath);
        linked=true;
        pilot=Pilot.Create(5);
        pilot.EnsureRoster();
        ApplyOptions();
        route=System.Array.IndexOf(System.Environment.GetCommandLineArgs(),"-air")>=0?1:0;
        Open(ScreenMode.Combat);
        sampleStart=Time.realtimeSinceStartup;
    }
    void LateUpdate() {
        if(capturePath==null)return;
        float elapsed=Time.realtimeSinceStartup-sampleStart;
        if(sampleFrames==5)ScreenCapture.CaptureScreenshot(Path.Combine(capturePath,route==1?"air.png":"ground.png"));
        if(elapsed>=12&&sampleFrames>5) {
            File.AppendAllText(Path.Combine(capturePath,"fps.txt"),
                $"{SystemInfo.graphicsDeviceName} {Screen.width}x{Screen.height} quality={pilot.quality} shadows={QualitySettings.shadows} frames={sampleFrames} seconds={elapsed:F2} fps={sampleFrames/elapsed:F2}\n");
            Application.Quit();
        }
        sampleFrames++;
    }
}
}
#endif
