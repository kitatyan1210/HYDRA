// Effects share one point buffer. No mesh allocation in the frame loop.
function installCombatFX(scene,unit,jets,glowMap,quality,beast,hide,city,hull) {
  const T=THREE, full=quality==='high';
  let basalt, disposed=false, drone=null, phase=0;
  const loader=new HydraGLTF.GLTFLoader();
  function release(group) {
    group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
  const loaded=asset=>{
    if(disposed){release(asset.scene);return;}
    drone=asset.scene;
    drone.traverse(o=>{if(o.isMesh)o.castShadow=full;});
    scene.add(drone);
  };
  const local=()=>loader.parse(Uint8Array.from(atob(vesperLocal),ch=>ch.charCodeAt(0)).buffer,'',loaded,console.error);
  if(location.protocol==='file:')local();
  else loader.load('./public/models/vesper.glb',loaded,undefined,local);
  const material=new T.MeshBasicMaterial({color:0xff6418});
  const flare=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:0xff9026,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  scene.add(flare);
  const missiles=Array.from({length:8},()=>{
    const m=new T.Mesh(new T.ConeGeometry(.34,2.3,8),material.clone());
    scene.add(m);return m;
  });
  const count=full?320:140;
  const pos=new T.BufferAttribute(new Float32Array(count*3),3);
  const colors=new T.BufferAttribute(new Float32Array(count*3),3);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);geo.setAttribute('color',colors);
  const cloud=new T.Points(geo,new T.PointsMaterial({vertexColors:true,map:glowMap,size:2.2,transparent:true,depthWrite:false,opacity:.68}));
  scene.add(cloud);cloud.frustumCulled=false;
  const particles=Array.from({length:count},()=>({p:V(),v:V(),time:0,age:0}));
  let cursor=0,prevBlast=0,prevDash=0;
  function puff(p,color,lifetime,spread){
    const f=particles[cursor];cursor=(cursor+1)%count;
    f.p.copy(p);f.age=0;f.color=color;f.time=lifetime;
    f.v.set(Math.random()-.5,Math.random()*.65,Math.random()-.5).multiplyScalar(spread);
  }
  const joints=[];
  // Each rigid assembly rotates about its own shoulder or hip.
  for(const side of [-1,1]){
    for(const leg of [false,true]){
      const pivot=new T.Group();
      pivot.position.set(side*(leg?.6:1.55),leg?-.65:1,0);
      unit.add(pivot);
      for(const piece of [...unit.children]){
        const p=piece.position;
        if(!piece.isMesh || piece.isInstancedMesh || jets.includes(piece) || p.x*side<=0)continue;
        const belongs=leg ? p.y<-.89 && Math.abs(p.x)<1.32 :
          Math.abs(p.x)>1.2 && p.y<.68 && p.y>-.8;
        if(belongs)pivot.attach(piece);
      }
      let knee;
      if(leg){
        knee=new T.Group();
        knee.position.set(side*.12,-1.01,0);
        pivot.add(knee);
        for(const piece of [...pivot.children]){
          if(piece.isMesh&&piece.position.y<-.9)knee.attach(piece);
        }
      }
      joints.push({pivot,side,leg,knee});
    }
  }
  if(city) {
    const mount=({scene:model})=>{
      if(disposed){release(model);return;}
      const mantle=model.getObjectByName('Mantle');
      if(!mantle){release(model);return;}
      // The original proxy remains available to the reticle raycast.
      for(const piece of beast.children){
        if(piece.userData.replaced)piece.visible=false;
      }
      basalt=bindBasalt(model,beast,hide,full);
      parkWrecks(scene,model,full);
      for(const node of [...model.children]){
        const slot=node.name.replace('Mantle','Arm').replace('Thigh','Leg');
        const joint=joints.find(j=>node.name.replace('Thigh','Leg')===(j.side===1?'right':'left')+(j.leg?'Leg':'Arm'));
        node.traverse(o=>{
          if(!o.isMesh)return;
          o.layers.enable(2);o.receiveShadow=true;o.castShadow=full;
          // Project the existing brushed coating in bind space, so wear follows the joint.
          const g=o.geometry, p=g.attributes.position;
          if(!g.attributes.uv){
            const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
            for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.43+p.getZ(i)*.13,p.getY(i)*.43-p.getZ(i)*.17);
            g.setAttribute('uv',uv);
          }
          if(o.material.name==='Blue steel'){
            o.material.map=hull;o.material.bumpMap=hull;o.material.bumpScale=.085;
            o.material.roughnessMap=hull;o.material.roughness=.68;
            o.material.envMapIntensity=1.65;
          }
          if(state.heavySlots.includes(slot)&&o.material.name==='Blue steel'){
            o.material=o.material.clone();o.material.color.setHex(0xa65a31);
          }
        });
        if(joint){
          node.position.sub(joint.pivot.position);
          if(joint.knee&&node.name.endsWith('Leg')){
            node.position.sub(joint.knee.position);
            joint.knee.add(node);
          }else joint.pivot.add(node);
        }else unit.add(node);
      }
    };
    if(location.protocol==='file:') loader.parse(Uint8Array.from(atob(districtLocal),c=>c.charCodeAt(0)).buffer,'',mount,console.error);
    else loader.load('./public/models/district-seven.glb',mount,undefined,console.error);
  }
  const up=V(0,1,0);
  function update(b,pilot,dt) {
    basalt?.pose(b,pilot.distanceTo(b.core));
    if(drone){
      drone.visible=b.drone.hp>0;
      drone.position.copy(b.drone.pos);drone.lookAt(pilot);
      drone.getObjectByName('Port').rotation.y+=dt*12;
      drone.getObjectByName('Starboard').rotation.y-=dt*12;
    }
    const running=Math.min(1,b.speed/16);
    const flying=b.alt>b.roof+floorAlt+.08;
    phase+=dt*(5+running*5)*running;
    const swing=Math.sin(phase)*running;
    const [strafe,travel]=direction();
    for(const {pivot,leg,side,knee} of joints){
      const strike=Math.sin(b.strike/.38*Math.PI);
      const lift=Math.max(0,Math.cos(phase)*side)*running;
      const bend=flying?.46-side*.09:lift*.57;
      const blend=1-Math.exp(-dt*22);
      const pitch=leg?(flying?.1+side*.14:-swing*side*travel*.39+bend*.6):
        (side===1?strike*1.44+b.kick:-b.guard*.85)+swing*side*travel*.22;
      pivot.rotation.x+=(pitch-pivot.rotation.x)*blend;
      if(leg){
        pivot.rotation.z+=((flying?side*.1:swing*side*strafe*.27)-pivot.rotation.z)*blend;
        knee.rotation.x+=(-bend-knee.rotation.x)*blend;
        pivot.position.y=-.65+(flying?0:lift*.18);
      }
    }
    jets.forEach(j=>{
      j.rotation.x=Math.PI-.37-(b.boosting?.76:.22)*running;
      j.rotation.z=strafe*.34;
      // Keep the base of each plume fixed to the nozzle as the gimbal tilts.
      j.position.set(0,j.scale.y*.5,0).applyQuaternion(j.quaternion);
      j.position.x+=j===jets[0]?-.59:.59;
      j.position.y-=.64;j.position.z+=1.76;
    });
    missiles.forEach((m,i)=>{
      const slot=b.missiles[i];
      m.visible=slot.life>0;
      if(!m.visible)return;
      m.position.copy(slot.pos);
      m.quaternion.setFromUnitVectors(up,slot.dir);
      m.material.color.setHex(slot.hostile?0xff4315:0x72efff);
      puff(slot.pos,slot.hostile?0xff9552:0xb5dbee,.68,1.4);
    });
    if(b.blast>prevBlast||b.finale>0&&prevDash===0) {
      const center=b.finale?b.core:b.debris;
      for(let i=0;i<55;i++)puff(center,i%3?0xff7e27:0x56616a,1.1,b.finale?30:14);
    }
    prevBlast=b.blast;prevDash=b.finale;
    flare.visible=b.blast>0;
    flare.position.copy(b.debris);flare.scale.setScalar(17*b.blast);
    if(!flying && running>.45 && !b.roof)puff(V(pilot.x,.25,pilot.z),0x978576,.42,5);
    if(b.hp<=b.maxHp*.3 && Math.random()<.3)puff(pilot,0x525c69,1.35,4);
    if(b.hitFlash>.27)puff(pilot,0xffac40,.36,14);
    let used=0;
    for(const f of particles){
      if(f.age>=f.time)continue;
      f.age+=dt;f.p.addScaledVector(f.v,dt);
      pos.setXYZ(used,f.p.x,f.p.y,f.p.z);
      const k=Math.max(0,1-f.age/f.time)/255;
      colors.setXYZ(used++,k*(f.color>>16),k*((f.color>>8)&255),k*(f.color&255));
    }
    geo.setDrawRange(0,used);pos.needsUpdate=colors.needsUpdate=true;
  }
  return {update,dispose(){disposed=true;basalt?.dispose();material.dispose();}};
}

// A single screen pass isolates highlights and adds radial streaks while boosting.
function createOptics(renderer) {
  const T=THREE, target=new T.WebGLRenderTarget(1,1);
  const hdr=renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  if(hdr) target.texture.type=T.HalfFloatType;
  if(renderer.capabilities.isWebGL2){
    const gl=renderer.getContext();
    const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
    target.samples=Array.from(samples).find(n=>n<=4 && n>1)||0;
  }
  const quad=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const pass=new T.ShaderMaterial({
    uniforms:{frame:{value:target.texture},pixel:{value:new T.Vector2()},speed:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D frame;uniform vec2 pixel;uniform float speed;varying vec2 v;
    void main(){
      vec3 base=texture2D(frame,v).rgb, bloom=vec3(0.);
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 d=vec2(cos(a),sin(a))*pixel*(mod(float(i),2.)==0.?3.:7.);
        vec3 c=texture2D(frame,v+d).rgb;
        bloom+=clamp(c-.75,0.,1.5);
      }
      if(speed>0.) {
        vec2 d=(v-.5)*speed*.018;
        base=(base*2.+texture2D(frame,v-d).rgb+texture2D(frame,v-2.*d).rgb)*.25;
      }
      // Preserve midtones and roll bright sensor lights into a soft shoulder.
      vec3 rgb=base+bloom*.035;
      float luma=dot(rgb,vec3(.2126,.7152,.0722));
      rgb=mix(vec3(luma),rgb,.84);
      vec3 hi=max(rgb-.48,0.);
      rgb=min(rgb,vec3(.48))+.52*hi/(hi+.52);
      vec2 edge=v-.5;
      gl_FragColor=vec4(rgb*(1.-.46*dot(edge,edge)),1.);
      #include <colorspace_fragment>
    }`
  });
  const plane=new T.PlaneGeometry(2,2);
  quad.add(new T.Mesh(plane,pass));
  return {draw(scene,cam,amount){
    const {width,height}=renderer.domElement;
    target.setSize(width,height);pass.uniforms.pixel.value.set(1/width,1/height);
    pass.uniforms.speed.value=amount;
    renderer.setRenderTarget(target);renderer.render(scene,cam);
    renderer.setRenderTarget(null);renderer.render(quad,camera);
  },dispose(){target.dispose();plane.dispose();pass.dispose();}};
}


// Mirror only the architectural and combat layers. Project with the capture
// matrix so a reused frame stays anchored to the asphalt during camera motion.
function wetDistrict(renderer,scene,soil){
  const T=THREE, mirror=new T.PerspectiveCamera(), plane=new T.WebGLRenderTarget(512,288);
  mirror.layers.set(2);
  const project=new T.Matrix4(), direction=V(), up=V(0,1,0);
  let frame=0;
  soil.onBeforeCompile=shader=>{
    shader.uniforms.wetScene={value:plane.texture};
    shader.uniforms.wetCamera={value:project};
    shader.vertexShader='uniform mat4 wetCamera;varying vec4 projected;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      projected=wetCamera*modelMatrix*vec4(transformed.x,0.,transformed.z,1.);`);
    shader.fragmentShader='uniform sampler2D wetScene;varying vec4 projected;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 reflectionUV=projected.xy/max(.001,projected.w)*.5+.5;
      float gloss=1.-smoothstep(.08,.45,roughnessFactor);
      float fresnel=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
      vec2 warp=(texture2D(map,vMapUv*2.).rg-.28)*vec2(.008,.035);
      vec2 edge=min(reflectionUV,1.-reflectionUV);
      float inside=smoothstep(0.,.04,min(edge.x,edge.y));
      vec3 reflection=texture2D(wetScene,reflectionUV+warp).rgb;
      outgoingLight=mix(outgoingLight,reflection,inside*gloss*(.15+.43*fresnel));
      #include <opaque_fragment>`);
  };
  return {
    draw(camera){
      if(frame++%3)return;
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.position.copy(camera.position);mirror.position.y*=-1;
      camera.getWorldDirection(direction).reflect(up);
      mirror.lookAt(direction.add(mirror.position));mirror.updateMatrixWorld();
      project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const auto=renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(plane);
      renderer.render(scene,mirror);
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate=auto;
    },
    dispose(){plane.dispose();}
  };
}

function jetMaterial(){
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 st;
      void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float tail=pow(1.-st.y,2.);
        float ribs=.83+.17*cos(st.x*75.398);
        gl_FragColor=vec4(mix(vec3(.03,.25,.95),vec3(.34,.92,1.),tail),tail*ribs);
        #include <colorspace_fragment>
      }`
  });
}
