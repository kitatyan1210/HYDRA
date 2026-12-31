import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader'
import '@babylonjs/loaders/glTF/2.0'
import '@babylonjs/loaders/glTF/glTFFileLoader'

const mounts=['head','chest','rightArm','leftArm','rightLeg','leftLeg','engine','rightMantle','leftMantle','rightThigh','leftThigh']
const slots=[0,1,2,3,4,5,6,2,3,4,5]

export function mountRig(canvas:HTMLCanvasElement, ready:()=>void, fail:()=>void){
  const engine=new Engine(canvas,true)
  const scene=new Scene(engine)
  scene.clearColor=new Color4(0,0,0,0)
  const camera=new ArcRotateCamera('Inspection',-1.19,1.41,11,new Vector3(0,-.22,0),scene)
  camera.lowerRadiusLimit=4
  camera.upperRadiusLimit=17
  camera.wheelPrecision=32
  camera.panningSensibility=0
  camera.attachControl(canvas,true)
  const fill=new HemisphericLight('Roof',Vector3.Up(),scene)
  fill.intensity=1.2
  fill.groundColor=new Color3(.32,.4,.58)
  const rim=new DirectionalLight('Bay',new Vector3(-1,-.4,-1),scene)
  rim.diffuse=new Color3(.42,.75,1)
  rim.intensity=2.3
  const key=new DirectionalLight('Inspection lamp',new Vector3(.54,-.55,1),scene)
  key.intensity=1.55
  const resize=new ResizeObserver(()=>engine.resize())
  resize.observe(canvas)
  let kit=0, damage=0
  function update(next:number,broken:number){
    kit=next
    damage=broken
    for(const mesh of scene.meshes){
      const i=mounts.indexOf(mesh.name)
      if(i<0)continue
      const mask=1<<slots[i]
      mesh.isVisible=!(damage&mask)
      const heavy=!!(kit&mask)
      mesh.scaling.set(heavy?1.09:1,heavy?1.03:1,heavy?1.08:1)
      if(mesh.material instanceof PBRMaterial){
        mesh.material.albedoColor=heavy?new Color3(1,.45,.16):Color3.White()
      }
    }
  }
  ImportMeshAsync('/assembly/aegis-rig.glb',scene).then(()=>{
    if(scene.isDisposed)return
    update(kit,damage)
    scene.executeWhenReady(()=>{if(!scene.isDisposed)ready()})
    engine.runRenderLoop(()=>scene.render())
  }).catch(()=>{if(!scene.isDisposed)fail()})
  return {update,dispose(){resize.disconnect();engine.dispose()}}
}
