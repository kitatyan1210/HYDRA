// Bind both voxel surfaces to one local skeleton. The original collision meshes
// stay in the scene for aim tests, independent of the distance setting.
function bindBasalt(model,beast,hide,full){
  const T=THREE, root=new T.Bone(), bones=[root], skins=[], maps=[];
  const smooth=T.MathUtils.smoothstep;
  for(const s of [-1,1]){
    for(const [x,y,z] of [[8,14,0],[4,7,-1],[13,4,4]]){
      const bone=new T.Bone();
      bone.position.set(x*s,y,z);
      root.add(bone);bones.push(bone);
    }
  }
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  const rig=new T.Group();
  rig.add(root);
  const material=model.getObjectByName('Mantle').material;
  function sample(name){
    const map=new T.TextureLoader().load(mineralMaps[name]);
    map.flipY=false;map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(1.4,1.4);maps.push(map);
    return map;
  }
  const orm=sample('orm');
  Object.assign(material,{map:hide,normalMap:sample('normal'),normalScale:new T.Vector2(.73,.73),
    aoMap:orm,roughnessMap:orm,metalnessMap:orm,metalness:1,roughness:1,
    emissiveMap:sample('emission'),emissive:new T.Color(0x6ddfff),envMapIntensity:.75});
  material.color.setHex(0x8997a0);
  for(const name of ['Mantle','MantleFar']){
    const source=model.getObjectByName(name),g=source.geometry;
    source.removeFromParent();
    const p=g.attributes.position;
    const ids=new T.Uint16BufferAttribute(new Uint16Array(4*p.count),4);
    const weights=new T.Float32BufferAttribute(new Float32Array(4*p.count),4);
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
      const index=p.getX(i)<0?1:4;
      const arm=smooth(x,7,10.5)*(1-smooth(y,11,17));
      const claw=arm*smooth(z,3.9,6.2)*(1-smooth(y,3,6));
      const leg=(1-arm)*(1-smooth(y,2,9));
      ids.setXYZW(i,0,index,index+1,index+2);
      weights.setXYZW(i,1-arm-leg,arm-claw,leg,claw);
    }
    g.setAttribute('skinIndex',ids);g.setAttribute('skinWeight',weights);
    const mesh=new T.SkinnedMesh(g,material);
    mesh.layers.enable(2);mesh.name=name;mesh.bind(skeleton,new T.Matrix4());
    mesh.castShadow=full;mesh.receiveShadow=true;mesh.frustumCulled=false;
    rig.add(mesh);skins.push(mesh);
  }
  beast.add(rig);
  return {
    pose(b,distance){
      skins[0].visible=full&&distance<60;
      skins[1].visible=!skins[0].visible;
      const ai=b.monster;
      const ready=rushTurn(b)?clamp(1-b.next/1.25,0,1):0;
      material.emissiveIntensity=b.exposed?1.6:.19+.16*ready;
      for(const side of [-1,1]){
        const i=side<0?1:4;
        const phase=Math.sin(ai.stride)*side*ai.motion;
        const lift=Math.max(0,Math.cos(ai.stride)*side)*ai.motion;
        const arm=bones[i],leg=bones[i+1],claw=bones[i+2];
        arm.position.y=14+lift*.8+ready*2.8;
        arm.position.z=phase*1.7+ready*2+Math.sin(Math.PI*ai.recover/1.1)*1.3;
        arm.rotation.x=-phase*.065;
        leg.position.set(4*side-phase*clamp(ai.side,-1,1)*1.1,7+lift*1.5,-1-phase*1.95);
        claw.position.set(13*side,arm.position.y-10,arm.position.z+4);
        claw.rotation.x=.23*ready+.09*phase;
      }
    },
    dispose(){skeleton.dispose();maps.forEach(m=>m.dispose());}
  };
}

function parkWrecks(scene,model,full){
  const car=model.getObjectByName('PatrolCar');
  car.removeFromParent();
  const sites=[[-8.3,27,.33],[8,18,-.48],[8,-17,2.9],[-8,-39,.8],[32,8,-.23]];
  const pivot=new THREE.Object3D();
  car.traverse(part=>{
    if(!part.isMesh)return;
    const fleet=new THREE.InstancedMesh(part.geometry,part.material,sites.length);
    fleet.layers.enable(2);fleet.castShadow=full;fleet.receiveShadow=true;
    sites.forEach(([x,z,yaw],i)=>{
      pivot.position.set(x,-.11,z);pivot.rotation.set(.03,yaw,i===2?.32:-.07);
      pivot.updateMatrix();fleet.setMatrixAt(i,pivot.matrix);
    });
    scene.add(fleet);
  });
}
