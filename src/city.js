// Shared map geometry for flight, cover, monster collisions and rendering.
function cityBlocks() {
  const blocks=[];
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    for(let i=0;i<4;i++) for(let j=0;j<4;j++){
      const x=sx*(18+24*i), z=sz*(12+24*j);
      const n=blocks.length;
      const h=([12,27,18,43,8,35,20,32,16,46,11,23][(n*7+3*i)%12]);
      const w=11+(n*7%5), d=12+(n*3%4);
      const box=new THREE.Box3(V(x-w/2,0,z-d/2),V(x+w/2,h,z+d/2));
      blocks.push({x,z,w,h,d,box,broken:false});
    }
  }
  return blocks;
}

function cityRay(blocks,from,to) {
  const length=from.distanceTo(to);
  if(!length || !blocks.length) return null;
  const ray=new THREE.Ray(from,to.clone().sub(from).normalize());
  const point=V();
  let nearest=null,limit=length;
  for(const block of blocks){
    if(block.broken || !ray.intersectBox(block.box,point)) continue;
    const distance=point.distanceTo(from);
    if(distance<limit) {nearest=point.clone();limit=distance;}
  }
  return nearest;
}

function resolveCity(b,pilot,previous) {
  let floor=0;
  for(const block of b.blocks) {
    if(block.broken) continue;
    const dx=pilot.x-block.x, dz=pilot.z-block.z;
    const rx=block.w/2+1.75, rz=block.d/2+1.75;
    if(Math.abs(dx)>=rx || Math.abs(dz)>=rz) continue;
    if(previous.y>=block.h+floorAlt-.001) {
      floor=block.h;
      continue;
    }
    if(Math.abs(previous.x-block.x)>=rx-.001) pilot.x=block.x+Math.sign(dx)*rx;
    else pilot.z=block.z+Math.sign(dz)*rz;
  }
  b.roof=floor;
  b.alt=pilot.y=Math.max(pilot.y,floor+floorAlt);
}

function crushBlocks(b,dt) {
  for(const block of b.blocks){
    if(block.broken) {block.fall=Math.min(1,block.fall+dt*1.6);continue;}
    const dx=Math.max(0,Math.abs(block.x-b.core.x)-block.w/2);
    const dz=Math.max(0,Math.abs(block.z-b.core.z)-block.d/2);
    if(dx*dx+dz*dz<110) {
      block.broken=true;
      block.fall=0;
    }
  }
}

function buildDistrict(scene,blocks,texture,random) {
  const T=THREE;
  const facade=texture(512,1,(c,n)=>{
    c.fillStyle='#444950';c.fillRect(0,0,n,n);
    for(let x=0;x<n;x+=32) {
      c.fillStyle=x%128===0?'#798798':'#566171';
      c.fillRect(x,0,4,n);
      for(let y=0;y<n;y+=32) {
        const lit=random();
        const broken=Math.sin(.019*x+.026*y)+Math.cos(y*.044-x*.011)>1.05;
        c.fillStyle=broken?'#080d12':lit<.045?'#ffb85a':lit<.13?'#90bddd':lit<.54?'#162330':'#263648';
        c.fillRect(x+5,y+4,25,21);
        c.fillStyle='#0006'; c.fillRect(x+5,y+4,25,4);
        if(!broken)c.fillRect(x+16,y+4,2,21);
        else {
          c.fillStyle='#616973';
          c.beginPath();c.moveTo(x+5,y+4);c.lineTo(x+16,y+4);
          c.lineTo(x+11,y+7+lit*10);c.lineTo(x+5,y+11);c.fill();
          c.fillStyle='#090d1299';c.fillRect(x+3,y+23,12,lit*60);
        }
        c.fillRect(x,y+29,32,3);
      }
    }
    for(let i=0;i<2000;i++){
      c.fillStyle='#050c1515'; c.fillRect(random()*n,random()*n,random()*8,random()*48);
    }
  });
  facade.colorSpace=T.SRGBColorSpace;
  const concrete=new T.MeshStandardMaterial({color:0x46505b,metalness:.35,roughness:.56});
  const windows=new T.MeshStandardMaterial({map:facade,emissiveMap:facade,emissive:0x555759,roughness:.3,metalness:.4});
  const warm=new T.MeshBasicMaterial({color:0xff7834});
  const geo=new T.BoxGeometry();
  function group(material,count){
    const m=new T.InstancedMesh(geo,material,count);
    m.frustumCulled=false;
    m.castShadow=material===windows;m.receiveShadow=true;
    scene.add(m); return m;
  }
  // World-sized panes, per-tower UV origin and different curtain wall bays.
  windows.onBeforeCompile=shader=>{
    const varying='varying vec3 bay; varying float wound;\n';
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Broken curtain walls reveal floor slabs and the recessed service shaft.
      if (wound>.22 && abs(bay.y)<.475) {
        vec2 block=floor(bay.xz*14.);
        float tear=fract(sin(dot(block+floor(bay.y*26.),vec2(12.4,36.2)))*1286.2);
        float face=min(abs(bay.x),abs(bay.z));
        float dy=abs(bay.y-.49*wound+.19);
        float gap=face*.39+dy+tear*.095;
        if(gap<.236) discard;
        diffuseColor.rgb*=mix(.18,1.,smoothstep(.23,.36,gap));
      }`);
    shader.vertexShader=varying+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 span=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
      vec2 tile=vec2(mix(span.x,span.z,abs(normal.x)),span.y);
      vMapUv=uv*tile*vec2(.046+.024*instanceColor.r,.035)+instanceMatrix[3].xz*.135;
      vEmissiveMapUv=vMapUv;
      bay=position;
      wound=fract(abs(instanceMatrix[3].x*.127+instanceMatrix[3].z*.215));`);
  };
  const walls=group(windows,blocks.length);
  const fins=group(concrete,blocks.length*8);
  const shafts=group(new T.MeshStandardMaterial({color:0x111922,roughness:.9}),blocks.length);
  const decks=group(new T.MeshStandardMaterial({color:0x37414c,roughness:.85}),blocks.length*14);
  const palette=[0x8895a1,0x47556a,0x9c938b,0x697c8c,0x546578];
  blocks.forEach((a,i)=>walls.setColorAt(i,new T.Color(palette[(i*7+a.h)%5])));
  const caps=group(concrete,blocks.length*4);
  const lights=group(warm,blocks.length*2);
  const paint=group(new T.MeshStandardMaterial({color:0x9eabb1}),320);
  const temp=new T.Object3D();
  function put(m,index,x,y,z,w,h,d){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.updateMatrix();
    m.setMatrixAt(index,temp.matrix);
  }
  let k=0;
  for(let j=-19;j<=20;j++){
    for(const x of [-54,-30,-5,5,30,54]) put(paint,k++,x,.016,j*4,.14,.02,2.2);
    for(const z of [-48,48]) put(paint,k++,j*4,.016,z,2.2,.02,.15);
  }
  // The fires sit along the existing curb, outside the central landing lane.
  const soot=texture(128,1,(c,n)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff88');g.addColorStop(1,'#fff0');
    c.fillStyle=g;c.fillRect(0,0,n,n);
    c.globalCompositeOperation='source-atop';
    for(let j=0;j<600;j++){
      c.fillStyle='rgba(30,30,30,.09)';c.beginPath();c.arc(random()*128,random()*128,random()*11,0,7);c.fill();
    }
  });
  const plumes=new T.BufferGeometry(), fireGeo=new T.BufferGeometry();
  const fires=[[-9,19],[9,9],[-10,-30],[33,22],[-32,-12],[9,56]];
  const particles=new T.BufferAttribute(new Float32Array(fires.length*18*3),3);
  const embers=new T.BufferAttribute(new Float32Array(fires.length*12*3),3);
  for(const [geo,attr,color,size,opacity,blending] of [
    [plumes,particles,0x151c26,7,.48,T.NormalBlending],
    [fireGeo,embers,0xff6b20,3,.68,T.AdditiveBlending]]){
    geo.setAttribute('position',attr);
    const cloud=new T.Points(geo,new T.PointsMaterial({color,size,map:soot,transparent:true,opacity,blending,depthWrite:false}));
    cloud.frustumCulled=false;scene.add(cloud);
  }
  const glow=new T.PointLight(0xff6421,48,10);
  scene.add(glow);
  function burn(time,pilot){
    let nearest=Infinity;
    fires.forEach(([x,z],i)=>{
      const distance=Math.hypot(x-pilot.x,z-pilot.z);
      if(distance<nearest){glow.position.set(x,1.7,z);nearest=distance;}
      for(let j=0;j<18;j++){
        const t=(j+i*.3+time*1.9)%18;
        particles.setXYZ(i*18+j,x+Math.sin(j*7)*1.3+t*.36,t+1,z+Math.cos(t*.52+i)*1.6);
        if(j<12){
          const y=(time*4+j*.31)%3;
          embers.setXYZ(i*12+j,x+Math.sin(j*5+i)+y*.16,y*.85,z+Math.sin(j*73)*1.4);
        }
      }
    });
    particles.needsUpdate=embers.needsUpdate=true;
    glow.intensity=48+10*Math.sin(time*12);
  }
  // A single particle batch serves every collapse in the district.
  const pieces=18;
  const debrisGeo=new T.BufferGeometry();
  const coords=new T.BufferAttribute(new Float32Array(blocks.length*pieces*3),3);
  debrisGeo.setAttribute('position',coords);
  const debris=new T.Points(debrisGeo,new T.PointsMaterial({
    size:2.8,map:texture(64,1,(ctx)=>{
      const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
      gradient.addColorStop(0,'#a5a3a1bd');gradient.addColorStop(1,'#b6b6b600');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    }),transparent:true,opacity:.7,depthWrite:false
  }));
  debris.frustumCulled=false;
  scene.add(debris);
  const chips=group(concrete,blocks.length*6);
  chips.count=0;
  const ray=new T.Ray(),hit=V();
  return (camera,pilot)=>{
    burn(performance.now()/1000,pilot);
    ray.origin.copy(camera.position);
    ray.direction.subVectors(pilot,camera.position).normalize();
    const distance=camera.position.distanceTo(pilot);
    let count=0,chunk=0;
    blocks.forEach((a,i)=>{
      const {x,z,w,d}=a;
      // Cut away only geometry between the chase camera and the pilot.
      const hidden=a.box.containsPoint(camera.position) ||
        (ray.intersectBox(a.box,hit) && hit.distanceTo(camera.position)<distance);
      const fall=a.fall||0;
      if(a.broken && !hidden) {
        if(fall<1) {
          for(let j=0;j<pieces;j++) {
            const angle=j*2.4+i;
            const r=fall*(6+j*.46);
            coords.setXYZ(count++,x+Math.sin(angle)*r,(1-fall)*a.h*(.25+j*.04)+fall*4,z+Math.cos(angle)*r);
          }
        }
        for(let j=0;j<6;j++) {
          const angle=j*2.4+i;
          put(chips,chunk++,x+Math.cos(angle)*w*.36,.23,z+Math.sin(angle)*d*.36,1.6+j*.45,.38+(j%3)*.25,1.65);
        }
      }
      const h=hidden ? .01 : Math.max(.48,a.h*(1-fall*fall));
      const top=hidden || fall===1 ? -8 : h;
      put(walls,i,x,top-h/2,z,w,h,d);
      put(caps,i*4,x,top,z,w+.55,.46,d+.55);
      put(caps,i*4+1,x+w*.18,top+.65,z,w*.44,1.3,d*.4);
      put(caps,i*4+2,x-w*.34,top+.86,z+d*.23,.21,2,.21);
      put(caps,i*4+3,x,top-h*.84,z,w+.16,.22,d+.16);
      put(shafts,i,x,top-h*.5,z,w*.73,h*.99,d*.73);
      const levels=Math.min(14,Math.max(2,Math.round(a.h/3)));
      for(let j=0;j<14;j++){
        put(decks,i*14+j,x,j<levels?top-h*(j+.5)/levels:-10,z,w*.995,.16,d*.995);
      }
      const vertical=(i+a.h)%3;
      for(let k=0;k<8;k++){
        const u=(k%4)/3-.5, side=k<4?1:-1;
        if(vertical===0){
          const dz=k%4===0?-.46:k%4===1?.46:k%4===2?-.24:.31;
          put(fins,i*8+k,x+side*w*.48,top-h*.5,z+dz*d,.74,h,.32);
        }
        else put(fins,i*8+k,x+side*w*.49,top-h*.5,z+u*d,vertical===1?.84:.38,h,k%3===0?1.2:.32);
      }
      put(lights,i*2,x-w*.34,top+1.92,z+d*.23,.32,.32,.32);
      put(lights,i*2+1,x-Math.sign(x)*w*.5,top-h*.86,z,.28,.11,d*.17);
    });
    chips.count=chunk;
    debrisGeo.setDrawRange(0,count);
    coords.needsUpdate=true;
    for(const m of [walls,caps,lights,chips,fins,shafts,decks]) m.instanceMatrix.needsUpdate=true;
  };
}

