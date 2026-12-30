// Metres, Y up. The pilot orbits a locked target at the origin.
const V = (x,y,z) => new THREE.Vector3(x,y,z);

const radial = angle => V(Math.sin(angle),0,Math.cos(angle));
const positionOf = b => radial(b.angle).multiplyScalar(b.range).add(b.core).setY(b.alt);
const paths = b => (b.turns%5===3 ? [-0.24,0,0.24] : [0]).map(a =>
  V(b.aim.x,b.aim.y,b.aim.z).sub(b.core).normalize().applyAxisAngle(V(0,1,0),a));

let flight;
function createFlight(canvas) {
  const T = THREE;
  const quality=state.quality || (navigator.maxTouchPoints?'medium':'high');
  const low=quality==='low';
  const renderer = new T.WebGLRenderer({canvas,antialias:false,alpha:true});
  renderer.setPixelRatio(low?.75:Math.min(devicePixelRatio,quality==="high"?1.5:1));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(53,1,0.15,550);
  scene.fog = new T.FogExp2(0x58687b,state.battle.city ? .014 : .008);
  const sun = new T.DirectionalLight(0xffe3c2,3.95);
  sun.position.set(-45,24,-35);
  scene.add(sun,new T.HemisphereLight(0xc2dbff,0x716253,1.75));
  const rim = new T.DirectionalLight(0xb7d8ff,3.05);
  rim.position.set(20,12,14);
  scene.add(rim);
  let seed = 17;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  // Tiled surface detail is generated once per sortie. No cross-origin texture loads.
  const maps=[];
  function texture(size,repeat,paint) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    paint(c.getContext('2d'),size);
    const map=new T.CanvasTexture(c);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(repeat,repeat);
    map.anisotropy=4;
    maps.push(map);
    return map;
  }
  const loader=new T.TextureLoader();
  function surface(name,tiles) {
    const map=loader.load(flightTextures[name]);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
    map.repeat.set(tiles,tiles);
    map.anisotropy=8;
    maps.push(map);
    return map;
  }
  const grit=surface('gravel',45);
  const hull=surface('armor',1);
  const city=state.battle.city;
  const panorama=surface(city?'city':'sky',1);
  const skyGeo=new T.SphereGeometry(450,96,64);
  const uv=skyGeo.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    const elevation=(uv.getY(i)-.5)*Math.PI;
    const v=elevation<.23 ? .265+elevation*1.6 : .633+.365*(1-Math.exp(-4.38*(elevation-.23)));
    uv.setXY(i,uv.getX(i)*(city?2:4)+.42,Math.max(.001,v));
  }
  const sky=new T.Mesh(skyGeo,new T.MeshBasicMaterial({map:panorama,color:0x8695ab,side:T.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-1;
  scene.add(sky);
  const reflection=loader.load(city?flightTextures.city:flightTextures.sky);
  reflection.colorSpace=T.SRGBColorSpace;
  reflection.mapping=T.EquirectangularReflectionMapping;
  maps.push(reflection);
  scene.environment=reflection;
  const glowMap=texture(64,1,(ctx,n)=>{
    const g=ctx.createRadialGradient(32,32,1,32,32,32);
    g.addColorStop(0,'white');g.addColorStop(.28,'#ffffff88');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
  function glow(parent,color,x,y,z,size) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    sprite.scale.setScalar(size);sprite.position.set(x,y,z);
    parent.add(sprite); return sprite;
  }
  function batch(geometry,material,count,place) {
    const inst=new T.InstancedMesh(geometry,material,count);
    const obj=new T.Object3D();
    for(let i=0;i<count;i++){
      place(obj,i);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);
    }
    scene.add(inst);
    return inst;
  }
  // Bevel the edges of the armour without loading external meshes.
  const cube = new T.BoxGeometry(1,1,1,3,3,3);
  const corners = cube.attributes.position;
  for(let i=0;i<corners.count;i++) {
    const vertex=V().fromBufferAttribute(corners,i);
    const inner=vertex.clone().clampScalar(-.425,.425);
    vertex.sub(inner).normalize().multiplyScalar(.075).add(inner);
    corners.setXYZ(i,vertex.x,vertex.y,vertex.z);
  }
  cube.computeVertexNormals();
  const rock = new T.DodecahedronGeometry(1);
  const mats = new Map();
  function mesh(parent,geo,color,x,y,z,w,h,d,lit=true) {
    const key = color+':'+lit;
    if (!mats.has(key)) mats.set(key,lit ?
      new T.MeshStandardMaterial({color,roughness:.44,metalness:.45,flatShading:false}) :
      new T.MeshBasicMaterial({color}));
    const m = new T.Mesh(geo,mats.get(key));
    m.position.set(x,y,z);
    m.userData.detail=Math.max(w,h,d)<1;
    m.scale.set(w,h,d);
    parent.add(m);
    return m;
  }
  const box = (parent,...args) => mesh(parent,cube,...args);
  const steel=0x25394d,black=0x121f31,white=0x71869b,orange=0xe66c24,blue=0x35eaff;
  const armor = slot => state.heavySlots.includes(slot) ? orange : white;
  // Low rolling gravel piles at the boundary hide the join with the panorama.
  const ground = new T.PlaneGeometry(460,460,128,128).rotateX(-Math.PI/2);
  const pos=ground.attributes.position;
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z);
    const h=Math.max(0,1-Math.abs(r-109)/17)*(random()*1.3+1.5+Math.sin(x*.13+z*.08));
    pos.setY(i,h-.15+random()*.1);
    const tint=.84+.13*Math.sin(x*.22+z*.12)+.08*random();
    colors.push(tint,tint,tint);
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  ground.computeVertexNormals();
  const soil=new T.MeshStandardMaterial({map:grit,bumpMap:grit,bumpScale:.21,vertexColors:true,roughness:.37,envMapIntensity:.56,color:0x667e96});
  scene.add(new T.Mesh(ground,soil));
  const district=city?buildDistrict(scene,state.battle.blocks,texture,random):null;
  if(city) {
    soil.color.setHex(0x49576a);
    soil.bumpScale=.04;
    soil.roughness=.91;
    soil.envMapIntensity=1.36;
    soil.roughnessMap=texture(512,19,(c,n)=>{
      c.fillStyle='#bbb';c.fillRect(0,0,n,n);
      for(let i=0;i<44;i++){
        const x=random()*n,y=random()*n,r=18+random()*62;
        const g=c.createRadialGradient(x,y,r*.57,x,y,r);
        g.addColorStop(0,'#161616');g.addColorStop(1,'#16161600');
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
      }
    });
    const fissures=texture(1024,14,(c,n)=>{
      c.strokeStyle='#080c11bb';
      for(let j=0;j<19;j++){
        let x=random()*n,y=random()*n,a=random()*6;
        c.beginPath();c.moveTo(x,y);
        for(let k=0;k<27;k++){
          a+=random()*1.7-.85;x+=Math.cos(a)*11;y+=Math.sin(a)*11;
          c.lineTo(x,y);
          if(k%6===0){c.lineTo(x+random()*28,y+random()*28);c.moveTo(x,y);}
        }
        c.lineWidth=random()*3+.7;c.stroke();
      }
    });
    const cracks=new T.Mesh(ground,new T.MeshBasicMaterial({map:fissures,transparent:true,depthWrite:false}));
    cracks.position.y=.008;
    scene.add(cracks);
  }
  const rubble=new T.MeshStandardMaterial({color:0x908b82,map:grit,flatShading:true});
  const stones=batch(rock,rubble,city?510:520,(o,i)=>{
    const r=i<260?18+random()*70:96+random()*20;
    const k=r<95?.05+random()*.2:.3+random()*1.5;
    o.position.copy(radial(i*2.4)).multiplyScalar(r).setY(0);
    if(city&&i>=95){
      const size=.07+random()**3*.64;
      o.position.set((i%2?1:-1)*(7+random()*4),0,random()*160-80);
      o.scale.set(size,size*.74,size*1.6);
    }
    o.rotation.set(random(),random(),random());
    if(!city||i<95)o.scale.set(k,k*.69,k*1.3);
  });
  // Segmented landing guides and hazard markings.
  if(!city) batch(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xe5b65e}),144,(o,i)=>{
    const a=i*Math.PI/36;
    o.position.copy(radial(a)).multiplyScalar(i<72?15:75).setY(.02);
    o.rotation.y=a+.35; o.scale.set(.45,.035,i<72?1:2);
  });
  const ash=new T.BufferGeometry();
  ash.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1050},(_,i)=>i%3===1?random()*34:random()*170-85),3));
  const dust=new T.Points(ash,new T.PointsMaterial({color:0xffce87,size:.16,transparent:true,opacity:.72}));
  scene.add(dust);
  const unit = new T.Group();
  scene.add(unit);
  const slope=cube.clone();
  const vertices=slope.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const y=vertices.getY(i);
    vertices.setX(i,vertices.getX(i)*(.87-y*.28));
    vertices.setZ(i,vertices.getZ(i)*(.88-y*.24));
  }
  slope.computeVertexNormals();
  const plate=(slot,x,y,z,w,h,d,tilt=0)=>{
    const factor=state.heavySlots.includes(slot)?1.14:1;
    const part=box(unit,armor(slot),x,y,z,w*factor,h,d*factor);
    part.geometry=slope;
    part.rotation.z=tilt;
    return part;
  };
  box(unit,black,0,.12,0,1.55,2.25,1);
  plate('chest',0,.68,0,2.1,1.38,1.24);
  plate('head',0,1.85,0,.93,.84,.85);
  box(unit,black,0,1.78,.41,.82,.28,.12);
  box(unit,blue,0,1.78,.48,.55,.08,.03,false);
  const plume=jetMaterial();
  const jets=[], boots=[];
  for(const side of [-1,1]) {
    const arm = side===1?'rightArm':'leftArm';
    const leg = side===1?'rightLeg':'leftLeg';
    const x=side*.59;
    box(unit,steel,x,-1.65,0,.63,2.25,.72);
    plate(leg,x,-1.12,0,.8,.8,.87);
    plate(leg,x*1.22,-2.27,.13,.9,1.15,1.02,-side*.12);
    boots.push(box(unit,black,x*1.29,-2.94,-.16,.98,.39,1.6));
    box(unit,steel,x*1.22,-2.28,.65,.59,.67,.12);
    box(unit,blue,x*1.22,-2.43,.72,.39,.09,.03,false);
    box(unit,black,side*1.55,.16,0,.67,1.92,.8);
    plate(arm,side*1.55,1.08,0,1.14,.84,1.46,-side*.19);
    box(unit,steel,side*1.55,1.04,.73,.84,.33,.13);
    plate(arm,side*1.62,-.32,-.42,.83,.86,1.74);
    box(unit,black,side*1.62,-.27,-1.44,.55,.58,1.55);
    box(unit,steel,x,.68,.89,.84,1.98,.88);
    plate('engine',x,1.02,1.19,.87,1.46,.77);
    for(let k=0;k<3;k++) box(unit,black,x,.87+.2*k,1.55,.52,.1,.03);
    box(unit,black,x,-.21,1.03,.82,.63,.84);
    box(unit,blue,x,-.51,1.15,.67,.18,.74,false);
    const jet=new T.Mesh(new T.CylinderGeometry(.113,.29,1,24,1,true),plume);
    jet.position.set(x,-1,1.72);
    unit.add(jet);jets.push(jet);
    box(unit,black,side*1.65,1.34,.785,.48,.09,.08);
    box(unit,orange,side*1.76,1.34,.83,.12,.09,.03);
    box(unit,steel,side*1.65,-.26,.45,.56,.42,.16);
    box(unit,black,x*1.28,-2.83,.52,.68,.23,.14);
    box(unit,steel,x*1.23,-1.72,.56,.34,.32,.19);
    box(unit,black,side*.93,.98,1.22,.14,1.6,.76);
    box(unit,blue,side*.94,1.42,1.62,.07,.39,.045,false);
    box(unit,steel,side*.54,2.2,0,.09,.88,.1);
  }
  const nozzle=new T.CylinderGeometry(.31,.42,.59,12);
  const exhaust=[];
  for(const s of [-1,1]) {
    const x=s*.59;
    mesh(unit,nozzle,steel,x,-.37,1.38,1,1,1);
    exhaust.push(glow(unit,blue,x,-.76,1.66,1.76));
    const wing=plate('engine',s*1.27,1.29,.85,.31,2.31,.62,-s*.46);
    wing.rotation.x=.18;
    box(unit,blue,s*1.68,2.12,1.39,.13,.42,.08,false).rotation.z=-s*.46;
    box(unit,orange,s*1.86,1.23,.81,.17,.52,.15).rotation.z=-s*.19;
    plate(s>0?'rightLeg':'leftLeg',s*.98,-1.06,.34,.26,1.16,.65,s*.27);
    box(unit,black,s*.28,-1.14,.52,.17,.88,.2);
    for(let j=0;j<3;j++)box(unit,steel,s*1.55,-.05-j*.19,.57,.51,.07,.07);
    for(let j=0;j<2;j++)box(unit,orange,s*.72,-2.12+j*.16,.75,.4,.06,.05);
  }
  const cannon=mesh(unit,new T.CylinderGeometry(.22,.27,3.6,12),steel,1.54,1.86,-.5,1,1,1);
  cannon.rotation.x=-Math.PI/2;
  box(unit,black,1.54,1.86,.83,.72,.73,1.65);
  box(unit,orange,1.54,1.86,1.69,.51,.1,.05);
  box(unit,blue,0,.5,1.58,.12,1.38,.13,false);
  for(const mat of mats.values())if(mat.isMeshStandardMaterial){mat.map=hull;mat.bumpMap=hull;mat.bumpScale=.09;mat.roughnessMap=hull;mat.envMapIntensity=1.5;}
  const chrome=new T.MeshStandardMaterial({color:0xc4cbd1,metalness:.86,roughness:.29,envMapIntensity:2.8});
  const graphite=new T.MeshStandardMaterial({color:0x263240,metalness:.65,roughness:.45,envMapIntensity:1.8});
  const brass=new T.MeshStandardMaterial({color:0xc48a49,metalness:.72,roughness:.35,envMapIntensity:1.8});
  const tube=new T.CylinderGeometry(1,1,1,12);
  function rod(a,b,r,material) {
    const m=new T.Mesh(tube,material);
    m.position.lerpVectors(a,b,.5);
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
    m.scale.set(r,a.distanceTo(b),r);
    unit.add(m);
  }
  const torus=new T.TorusGeometry(.32,.056,8,24);
  for(const s of [-1,1]){
    const leg=s>0?'rightLeg':'leftLeg';
    const arm=s>0?'rightArm':'leftArm';
    // Overlapping guards leave a gap around the knee actuator.
    plate(arm,s*1.86,1.21,.12,.72,.78,1.55,-s*.58);
    plate(arm,s*2.05,.79,.05,.32,.71,1.32,-s*.28);
    plate(leg,s*.99,-2.28,.05,.55,1.23,.95,-s*.28);
    plate(leg,s*.69,-.96,.36,.74,.62,.61,s*.18);
    rod(V(s*.39,-1.45,.45),V(s*.99,-1.45,.45),.21,graphite);
    for(const t of [-1,1]) {
      const x=s*.67+t*.14;
      rod(V(x,-1.13,.57),V(x,-1.97,.69),.061,chrome);
      rod(V(x,-1.61,.64),V(x,-1.98,.69),.09,graphite);
      rod(V(x,-1.6,.64),V(x,-1.67,.65),.096,brass);
      const path=new T.CatmullRomCurve3([
        V(s*.74,.94,1.38),V(s*1.1,.45+t*.13,1.43),
        V(s*1.44,.28+t*.1,.95),V(s*1.68,.03,.41)]);
      unit.add(new T.Mesh(new T.TubeGeometry(path,14,.057,7,false),t===1?graphite:brass));
    }
    const inlet=V(s*.59,.44,1.29),outlet=V(s*.59,-.42,1.63);
    rod(inlet,outlet,.36,graphite);
    for(let n=0;n<4;n++){
      const ring=new T.Mesh(torus,n===0?brass:chrome);
      ring.position.lerpVectors(inlet,outlet,.62+n*.13);
      ring.rotation.x=1.18;
      ring.scale.setScalar(1+n*.04);
      unit.add(ring);
    }
    rod(V(s*.59,-.56,1.73),V(s*.59,-.64,1.76),.28, new T.MeshBasicMaterial({color:0x7dfaff}));
    for(let n=0;n<4;n++) {
      const y=.72+.19*n;
      rod(V(s*.36,y,1.54),V(s*.82,y,1.54),.035,chrome);
    }
    for(let k=0;k<3;k++){
      rod(V(s*1.38,-.16-k*.15,.58),V(s*1.94,-.16-k*.15,.52),.046,graphite);
    }
    rod(V(s*1.72,.2,.34),V(s*1.61,.92,.48),.1,chrome);
    rod(V(s*1.73,.2,.34),V(s*1.66,.56,.41),.14,brass);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const x=1.54+.21*Math.cos(a),y=1.86+.21*Math.sin(a);
    rod(V(x,y,1.67),V(x,y,1.77),.067,chrome);
  }
  rod(V(1.54,1.86,1.68),V(1.54,1.86,1.8),.116,graphite);
  // Batch the rigid hydraulic pieces by material.
  for (const material of [chrome,brass,graphite]) {
    const parts=unit.children.filter(m=>m.geometry===tube && m.material===material);
    const packed=new T.InstancedMesh(tube,material,parts.length);
    parts.forEach((part,i)=>{part.updateMatrix();packed.setMatrixAt(i,part.matrix);unit.remove(part);});
    unit.add(packed);
  }
  const shield=new T.Mesh(new T.SphereGeometry(3.6,16,10),new T.MeshBasicMaterial({color:blue,transparent:true,opacity:.33,wireframe:true}));
  unit.add(shield);
  // Interlocking basalt plates over a luminous thorax.
  const beast=new T.Group();
  scene.add(beast);
  const hide=surface('gravel',3);
  const shell=new T.IcosahedronGeometry(1,4);
  const vertex=shell.attributes.position;
  for(let i=0;i<vertex.count;i++){
    const p=V().fromBufferAttribute(vertex,i);
    const ridge=1+.075*Math.sin(p.x*16+p.y*4)*Math.cos(p.z*12)+.045*Math.sin(p.y*28-p.z*9);
    p.multiplyScalar(ridge);
    vertex.setXYZ(i,p.x,p.y,p.z);
  }
  shell.computeVertexNormals();
  const slate=0x4e6172, obsidian=0x283542, cyan=0x1cb8e4;
  const spine=new T.ConeGeometry(1,1,7,3);
  const scale=(x,y,z,w,h,d,angle=0,color=slate)=>{
    const part=mesh(beast,shell,color,x,y,z,w,h,d);
    part.rotation.z=angle;
    return part;
  };
  const heart=mesh(beast,shell,cyan,0,12,2.8,4.7,4,2,false);
  const aura=glow(beast,cyan,0,12,5.5,9);
  // A fractured mineral shell leaves visible seams over the luminous core.
  for(let j=0;j<9;j++){
    const a=2*Math.PI*j/9;
    scale(1.94*Math.sin(a),12+2.13*Math.cos(a),4.37,
      .74+random()*.4,1.35+random()*.54,.64,-a+.18,obsidian);
  }
  scale(.09,12.03,4.91,.79,.72,.46,.35,obsidian);
  const chestPlates=beast.children.slice(2);
  scale(0,10,-1,6,8,4.9,0,obsidian);
  scale(0,15.6,-1.5,8,5.1,5);
  scale(0,16.2,4.2,3.35,3.1,3.95,0,obsidian);
  for(const m of beast.children.slice(-3))m.userData.replaced=true;
  const jaw=scale(0,14.4,6.2,2.65,.94,2.68);
  mesh(beast,shell,0x138294,0,15.14,6.6,2.37,.25,1.68,false);
  glow(beast,cyan,0,15,8.7,1.8);
  for(const s of [-1,1]){
    scale(s*3.55,5,-1,3.12,5.88,3.19,-s*.21).userData.replaced=true;
    scale(s*4.5,1,.42,3,1.7,4.2).userData.replaced=true;
    for(let toe=0;toe<3;toe++){
      mesh(beast,spine,0x818284,s*(2.95+toe*1.46),.73,4.2,.66,3.1,.85).rotation.x=1.97;
    }
    scale(s*8,14,-.7,4.32,5.41,4.3,s*.55).userData.replaced=true;
    scale(s*11.6,9,1.2,3.4,6.2,3.53,s*.34,obsidian).userData.replaced=true;
    scale(s*13.1,4,3.5,3.05,3.6,3.52).userData.replaced=true;
    scale(s*1.61,17.6,6.75,2.1,.93,1.54,s*.38);
    mesh(beast,shell,0x87efff,s*1.6,16.67,8.12,.89,.11,.21,false).rotation.z=s*.4;
    glow(beast,cyan,s*1.65,16.73,8.29,1.8);
    for(let j=0;j<5;j++){
      const tip=mesh(beast,spine,obsidian,s*(2.8+j*2),19-j*.6,-.65,1.5,10-j*.72,2.1);
      tip.rotation.set(-.33,0,-s*(.28+j*.19));
      scale(s*(2.97+j*.38),14.2-j*1.34,3.5-j*.21,3.59,1.17,1.84,s*.48,j%2?obsidian:slate);
      scale(s*(8+j*1.06),15.2-j*1.95,2.13+j*.5,2.68,1.4,2.19,-s*.74);
      mesh(beast,spine,0x64727d,s*(.24+j*.45),15.09,8.35-j*.14,.21,.78,.2).rotation.x=Math.PI;
    }
    for(let j=0;j<3;j++) {
      mesh(beast,spine,0x6f7779,s*(11.28+j*1.69),2.2,6.1,.82,5.8,1.2).rotation.x=2.56;
      const horn=mesh(beast,spine,obsidian,s*(2+j*.26),19.47-j*.68,5.4-j*1.1,.89,6.4,1.4);
      horn.rotation.set(-.57,0,-s*(.35+j*.31));
    }
  }
  for (const m of beast.children) if(m.material?.isMeshStandardMaterial) {
    Object.assign(m.material,{map:hide,bumpMap:hide,bumpScale:.32,roughness:.48,metalness:.18,envMapIntensity:.8});
  }
  const pulse=new T.PointLight(cyan,100,14);
  pulse.position.set(0,12,6);
  beast.add(pulse);
  const scorch=mesh(scene,new T.CircleGeometry(1,40),0x221d1b,0,.045,0,16,9,1,false);
  scorch.rotation.x=-Math.PI/2;
  const lane=new T.Mesh(new T.BoxGeometry(18,.045,1),
    new T.MeshBasicMaterial({color:0xff3718,transparent:true,opacity:.33,depthWrite:false}));
  scene.add(lane);
  // Preserve each plate's original transform for the gait cycle.
  const limbs=beast.children.filter(o=>o.isMesh && (
    (o.position.y<6 && Math.abs(o.position.x)>1) ||
    (o.position.y<15 && Math.abs(o.position.x)>8)
  )).map(o=>({part:o,rest:o.position.clone(),tilt:o.rotation.x,side:Math.sign(o.position.x),
    arm:Math.abs(o.position.x)>8, thigh:o.position.y===5}));
  function poseMonster(b) {
    const ai=b.monster;
    const windup=rushTurn(b) ? clamp(1-b.next/1.25,0,1) : 0;
    const stagger=Math.sin(Math.PI*ai.recover/1.1);
    beast.position.set(b.core.x,0,b.core.z);
    scorch.position.set(b.core.x,.045,b.core.z);
    beast.rotation.y=ai.yaw;
    const tilt=ai.charging?.19:stagger*.13-windup*.08;
    beast.rotation.x=tilt;
    beast.rotation.order='YXZ';
    beast.rotation.z=Math.sin(ai.stride)*ai.motion*.032;
    for (const {part,rest,tilt:restTilt,side,arm,thigh} of limbs) {
      const phase=Math.sin(ai.stride)*side*ai.motion;
      const lift=Math.max(0,Math.cos(ai.stride)*side)*ai.motion;
      part.position.copy(rest);
      part.rotation.x=restTilt;
      if(arm) {
        part.position.z+=phase*1.7+windup*2+stagger*1.3;
        part.position.y+=lift*.8+windup*2.8+tilt*rest.z;
        part.rotation.x-=phase*.12;
      } else {
        const stride=thigh?.55:1;
        part.position.z-=phase*stride*1.95;
        part.position.x-=phase*stride*clamp(ai.side,-1,1)*1.1;
        part.position.y+=lift*stride*1.5+tilt*rest.z-rest.x*beast.rotation.z;
        if(thigh) part.rotation.x+=phase*.2;
      }
    }
  }
  const weather=new T.BufferGeometry();
  const drops=[];
  for(let i=0;i<(navigator.maxTouchPoints?500:1300);i++){
    const x=random()*48-24,y=random()*38-19,z=random()*48-24;
    drops.push(x,y,z,x-.065,y-.67,z+.04);
  }
  weather.setAttribute('position',new T.Float32BufferAttribute(drops,3));
  const rain=new T.LineSegments(weather,new T.LineBasicMaterial({color:0xc0defa,transparent:true,opacity:.18,depthWrite:false}));
  scene.add(rain);
  const shadow=mesh(scene,new T.CircleGeometry(1,32),0x1a2429,0,.04,0,2.6,2,1,false);
  shadow.rotation.x=-Math.PI/2;
  for(const disk of [shadow,scorch]){
    disk.material= new T.MeshBasicMaterial({map:glowMap,color:0x080e17,transparent:true,depthWrite:false,opacity:.95});
    disk.scale.multiplyScalar(1.6);
  }
  // The broad shadow map covers the arena. The second map resolves fine
  // seams on the pilot without spending that resolution on distant scenery.
  const mobile=navigator.maxTouchPoints>0;
  rim.castShadow=quality==='high';
  const localSize=mobile?512:1024;
  rim.shadow.mapSize.set(localSize,localSize);
  Object.assign(rim.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:4,far:29});
  rim.shadow.normalBias=.009;
  rim.shadow.bias=-.00022;
  scene.add(rim.target);
  const footMask=texture(64,1,(ctx,n)=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff'); g.addColorStop(.48,'#ffffffed'); g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g; ctx.fillRect(0,0,n,n);
  });
  const footSpots=boots.map(()=>{
    const contact=new T.Mesh(shadow.geometry,shadow.material.clone());
    contact.material.map=footMask;
    contact.material.color.setHex(0x01040b);
    contact.rotation.order='YXZ';
    contact.rotation.x=-Math.PI/2;
    scene.add(contact);
    return contact;
  });
  const exhaustLight=new T.PointLight(0x31bbff,3,5);
  exhaustLight.position.set(0,-1.16,1.85);
  unit.add(exhaustLight);
  const flashLight=new T.PointLight(0xffad54,0,7);
  flashLight.position.set(1.6,1.65,-2.45);
  unit.add(flashLight);
  renderer.shadowMap.enabled=!low;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;
  const depth=sun.shadow.camera;
  const size=mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(size,size);
  Object.assign(depth,{left:-62,right:62,top:62,bottom:-62,near:.5,far:245});
  sun.shadow.normalBias=.04;
  sun.shadow.bias=-.00015;
  scene.add(sun.target);
  for(const parent of [unit,beast])parent.traverse(o=>{
    if(!o.isMesh || !o.material.isMeshStandardMaterial) return;
    o.castShadow=true; o.receiveShadow=true;
  });
  scene.children.find(o=>o.geometry===ground).receiveShadow=true;
  stones.castShadow=stones.receiveShadow=true;
  // Keep the reflected fill softer than the direct key light.
  unit.traverse(o=>{
    if(o.material?.isMeshStandardMaterial && o.material.map===hull) o.material.envMapIntensity=.94;
  });
  const ripple=new T.Mesh(new T.RingGeometry(.91,1,128),
    new T.MeshBasicMaterial({color:0xff973c,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));
  ripple.rotation.x=-Math.PI/2;
  const crest=new T.Mesh(new T.CylinderGeometry(1,1,1,128,1,true),
    new T.MeshBasicMaterial({color:0xff4728,side:T.DoubleSide,transparent:true,opacity:.35,depthWrite:false}));
  scene.add(ripple,crest);
  const trails=[];
  for(let i=0;i<55;i++) {
    const t=random()*Math.PI*2, r=2+random()*9;
    trails.push(V(Math.cos(t)*r,Math.sin(t)*r,random()*8));
  }
  const fragments=new T.BufferGeometry();
  fragments.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(trails.length*6),3));
  const sparks=new T.LineSegments(fragments,new T.LineBasicMaterial({color:0xffce70,transparent:true,depthWrite:false}));
  sparks.frustumCulled=false;
  beast.add(sparks);
  const explosion=glow(beast,0xff8b29,0,12,7,1);
  const arena=$('.arena');
  function feedback(b) {
    const end=b.finale>0, elapsed=end?1.2-b.finale:0;
    const charging=waveTurn(b) && b.next<=warningTime(b);
    const wave=b.wave;
    ripple.visible=!end && (!!wave||charging);
    crest.visible=!end && !!wave;
    if(ripple.visible){
      const radius=wave?wave.radius:8+4*Math.sin(b.next*6);
      ripple.position.set(wave?wave.x:b.core.x,.23,wave?wave.z:b.core.z);
      ripple.scale.setScalar(radius);
      ripple.material.opacity=wave ? .9 : .55;
      if(wave) {
        crest.position.copy(ripple.position).setY(1.35);
        crest.scale.set(radius,2.7,radius);
      }
    }
    const bright=b.exposed>0 || end;
    heart.material.color.setHex(bright?0xff9e30:cyan);
    pulse.color.setHex(bright?0xff7d30:cyan);
    aura.material.color.setHex(bright?0xff9538:cyan);
    if(bright) pulse.intensity=240;
    if(charging && !end) beast.scale.y-=.12*(1-b.next/1.45);
    if(wave && wave.radius<14) beast.scale.y-=.18*(1-wave.radius/14);
    explosion.visible=end && !state.dimFlash;
    if(end){
      explosion.scale.setScalar(8+Math.sin(elapsed*2.6)*30);
      explosion.material.opacity=b.finale/1.2;
      beast.scale.y*=1-.66*elapsed/1.2;
      beast.rotation.z+=elapsed*.19;
    }
    arena.style.setProperty('--hit-strength',reducedMotion||state.dimFlash?0:b.hitFlash*2);
    sparks.visible=!reducedMotion && (b.sparks>0||end);
    if(sparks.visible) {
      const pos=fragments.attributes.position;
      const t=end?elapsed*1.45:1-b.sparks/b.sparkDuration;
      sparks.position.set(0,12,6);
      sparks.material.opacity=end?Math.min(1,b.finale*2):Math.min(1,b.sparks*6);
      trails.forEach((v,i)=>{
        const length=(end?1:.45)*t;
        const fall=end?6*t*t:t*t;
        pos.setXYZ(i*2,v.x*length,v.y*length-fall,v.z*length);
        pos.setXYZ(i*2+1,v.x*(length+.08),v.y*(length+.08)-fall,v.z*(length+.08));
      });
      pos.needsUpdate=true;
    }
  }
  const bolts=Array.from({length:9},()=>mesh(scene,rock,0xff471e,0,0,0,.83,.83,.83,false));
  const beams=Array.from({length:3},()=>box(scene,0xff4022,0,0,0,1,1,1,false));
  const gun=box(scene,blue,0,0,0,1,1,1,false);
  function segment(m,from,to,width) {
    m.position.lerpVectors(from,to,.5); m.lookAt(to);
    m.scale.set(width,width,from.distanceTo(to));
  }
  const fx=installCombatFX(scene,unit,jets,glowMap,quality,beast,hide,city,hull);
  const wet=city&&quality==='high'?wetDistrict(renderer,scene,soil):null;
  if(wet)scene.traverse(o=>{
    if(o.isLight||o===sky||o.isInstancedMesh||o.parent===unit||o.parent===beast)o.layers.enable(2);
  });
  const optics=quality==='high'?createOptics(renderer):null;
  const cameraAnchor=V(),look=V(),desired=V();
  let initialized=false, lastHeight=0, compression=0, lastSpeed=0, brake=0;
  const blade=box(scene,0x79faff,0,0,0,1,1,1,false);
  const shotEnd=V();
  const caster=new T.Raycaster();
  const bearing=$('#bearing');
  function shoot(b) {
    if(!b.free) {
      const wall=cityRay(b.blocks,positionOf(b),activeTarget(b));
      shotEnd.copy(wall||activeTarget(b));
      return !wall;
    }
    // Use the same centre ray for the reticle, hit test and visible tracer.
    caster.setFromCamera({x:0,y:0},camera);
    if(b.focusDrone){
      const cross=caster.ray.intersectSphere(new T.Sphere(b.drone.pos,3.6),shotEnd);
      if(!cross)caster.ray.at(155,shotEnd);
      const wall=cityRay(b.blocks,positionOf(b),shotEnd);
      if(wall)shotEnd.copy(wall);
      return !!cross&&!wall;
    }
    const hit=caster.intersectObjects(beast.children.filter(o=>o.isMesh),false)[0];
    if(hit) shotEnd.copy(hit.point);
    else caster.ray.at(160,shotEnd);
    const wall=cityRay(b.blocks,positionOf(b),shotEnd);
    if(wall) shotEnd.copy(wall);
    return !!hit && !wall;
  }
  let lastDraw=performance.now(), zoom=1, surge=0;
  let sampleTime=0,sampleCount=0;
  const automatic=!state.quality && navigator.maxTouchPoints>0;
  const reducedMotion=state.shake===false || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(b) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w||!h) return;
    if (canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    const now=performance.now();
    const dt=Math.min(.12,Math.max(0,(now-lastDraw)/1000));
    if(automatic && b.timer<58) {
      sampleTime+=dt;sampleCount++;
      if(sampleTime>2) {
        const fps=sampleCount/sampleTime;
        const ratio=renderer.getPixelRatio();
        if(fps<35 && ratio>.65)renderer.setPixelRatio(Math.max(.65,ratio-.15));
        if(fps>55 && ratio<1)renderer.setPixelRatio(Math.min(1,ratio+.05));
        sampleCount=sampleTime=0;
      }
    }
    const blend=reducedMotion ? 1 : 1-Math.exp(-(now-lastDraw)/105);
    lastDraw=now;
    zoom+=(b.zoom-zoom)*blend;
    surge+=((reducedMotion ? 0 : b.dash ? 7 : b.boosting ? 4 : 0)-surge)*blend;
    camera.aspect=w/h;
    camera.fov=(camera.aspect<1?70:57)+surge;
    camera.updateProjectionMatrix();
    const pilot=positionOf(b);
    sun.target.position.lerpVectors(pilot,b.core,.5);
    sun.position.copy(sun.target.position).add(V(-90,75,-70));
    rim.target.position.copy(pilot);
    rim.position.copy(pilot).add(V(9,12,7));
    unit.position.copy(pilot);
    const goal=activeTarget(b);
    const yaw=b.free?b.yaw:Math.atan2(pilot.x-goal.x,pilot.z-goal.z);
    const height=b.alt-floorAlt-b.roof;
    const airborne=Math.min(1,height/2);
    unit.rotation.set(b.dash?-.45:-.12*airborne,yaw,-direction()[0]*.18*airborne,'YXZ');
    if(!reducedMotion){
      if(height<=.02 && lastHeight>.02)compression=Math.min(.26,lastHeight*.8);
      brake=Math.max(brake*Math.exp(-dt*9),Math.min(.16,(lastSpeed-b.speed)*.012));
      compression*=Math.exp(-dt*8);
      unit.rotation.x+=brake-compression*.72-b.hitFlash*.16;
      unit.position.y+=.024*Math.sin(b.timer*2.5)-compression;
      lastHeight=height;lastSpeed=b.speed;
    }
    unit.position.y-=.49*(1-airborne);
    shield.visible=b.guard>0;
    jets.forEach(m=>{m.visible=!b.overheat;m.scale.y=(b.dash?3.9:b.boosting?3:b.alt>floorAlt?1.7:.55)*(.8+Math.sin(b.timer*40)*.2);m.position.y=-.55-m.scale.y/2;m.rotation.x=Math.PI;});
    shadow.position.set(pilot.x,b.roof?b.roof+.26:.04,pilot.z);

    shadow.material.opacity=.78*Math.exp(-height*.22);
    shadow.scale.set(4.1+height*.24,3.4+height*.22,1);
    const thrust=b.overheat?0:b.dash?1:height>0?.48:.16;
    exhaustLight.intensity=thrust*(10+Math.sin(b.timer*26));
    flashLight.intensity=!state.dimFlash && b.reload>.09 ? (b.lock>0?38:12) : 0;
    fx.update(b,pilot,dt);
    boots.forEach((boot,i)=>{
      const spot=footSpots[i];
      // Project the sole in world space so each shadow follows dash banking.
      const sole=boot.localToWorld(V(0,-.5,0));
      const gap=Math.max(0,sole.y-b.roof);
      spot.position.set(sole.x,b.roof?b.roof+.27:.022,sole.z);
      spot.rotation.y=yaw;
      spot.scale.set(1.08+gap*.42,1.63+gap*.42,1);
      spot.material.opacity=.97*Math.exp(-gap*1.65);
      spot.visible=gap<3.2;
    });
    poseMonster(b);
    dust.rotation.y=b.timer*.012;
    jaw.position.y=14.4+(b.next<warningTime(b)?-.66:.11*Math.sin(b.timer*5));
    beast.scale.y=1+.012*Math.sin(b.timer*3);
    pulse.intensity=b.next<warningTime(b)?94:30+10*Math.sin(b.timer*6);
    rain.visible=!reducedMotion;
    if(rain.visible) {
      const v=weather.attributes.position;
      for(let i=0;i<v.count;i+=2) {
        const y=(drops[i*3+1]+57+b.timer*22)%38-19;
        v.setY(i,y);v.setY(i+1,y-.67);
      }
      v.needsUpdate=true;
      rain.position.copy(pilot);
    }
    aura.scale.setScalar((b.next<warningTime(b)?6:3)+Math.sin(b.timer*9));
    exhaust.forEach(m=>m.scale.setScalar(b.overheat?.1:b.dash?2.6:b.alt>floorAlt?1.7:.69));
    heart.scale.y=b.exposed?4:2.6;
    heart.scale.x=4.7+.25*Math.sin(b.timer*8);
    feedback(b);
    chestPlates.forEach((m,i)=>m.visible=!b.exposed || i%3===1);
    beast.scale.set(1.28,1.4*beast.scale.y,1.28);

    const back=b.free ? radial(yaw).multiplyScalar(Math.cos(b.pitch)).setY(Math.sin(b.pitch)) :
      pilot.clone().sub(goal).normalize();
    const right=radial(yaw+Math.PI/2);
    const up=back.clone().cross(right);
    const closeIn=b.free?0:Math.max(0,(38-b.range)/23);
    const groundClearance=camera.aspect<1 ? 0 : Math.max(0,1-height/10);
    const distance=(camera.aspect<1?16:b.free||b.focusDrone?10.8:city&&!mobile?7.95:8.6)*zoom+closeIn*6+groundClearance*1.5;
    if(closeIn>0) { camera.fov+=closeIn*17; camera.updateProjectionMatrix(); }
    const focus=b.free ? pilot.clone().addScaledVector(back,-b.focus) : goal;
    camera.position.copy(pilot).addScaledVector(back,distance)
      .addScaledVector(right,Math.min(b.free||b.focusDrone?6.2:city&&!mobile?4.35:5,camera.aspect*5.8)).addScaledVector(up,camera.aspect<1?4.1:2.75-groundClearance*(city&&!mobile?.85:.55));
    camera.position.y=Math.max(1.2,camera.position.y);
    // Keep the camera in front of the boss when looking away at close range.
    if (b.free && camera.position.distanceTo(b.core)<10) {
      camera.position.lerp(pilot,.7);
    }
    if(!reducedMotion) {
      camera.position.addScaledVector(back,b.kick*2);
      camera.position.y-=compression*.6;
      camera.position.addScaledVector(up,b.hitFlash*.8*Math.sin(b.timer*55));
    }
    const follow=!initialized||b.free||reducedMotion?1:1-Math.exp(-dt*(b.dash?32:17));
    desired.copy(camera.position);
    cameraAnchor.lerp(desired,follow);
    look.lerp(focus,Math.min(1,follow*1.55));
    initialized=true;
    // Clip the smoothed boom against the same intact buildings as shots.
    const obstruction=city && cityRay(b.blocks,pilot,cameraAnchor);
    if(obstruction) cameraAnchor.copy(obstruction).lerp(pilot,Math.min(1,.45/pilot.distanceTo(obstruction)));
    camera.position.copy(cameraAnchor);
    camera.lookAt(look);
    b.heading=Math.atan2(look.x-camera.position.x,camera.position.z-look.z);
    if(b.focusDrone && !b.free)unit.rotation.y=yaw;
    const far=pilot.distanceTo(b.core)>58;
    for(const part of beast.children)if(part.userData.detail)part.visible=!far;

    sky.position.copy(camera.position);
    camera.updateMatrixWorld();
    if(district) district(camera,pilot);
    const screen=goal.clone().project(camera);
    const other=b.focusDrone?b.core:b.drone.pos;
    const contact=other.clone().project(camera);
    const marker=$('#contact');
    marker.hidden=!b.drone.hp||contact.z>1||Math.abs(contact.x)>.94||Math.abs(contact.y)>.72;
    if(!marker.hidden) {
      marker.style.left=((contact.x+1)*50)+'%';
      marker.style.top=((1-contact.y)*50)+'%';
      marker.textContent=(b.focusDrone?'ORE-EATER':'VESPER')+' '+Math.round(pilot.distanceTo(other))+' m';
    }
    const sight=$('.lock-on');
    sight.style.left=b.free?'50%':clamp((screen.x+1)*50,2,98)+'%';
    sight.style.top=b.free?'50%':clamp((1-screen.y)*50,3,97)+'%';
    const local=goal.clone().applyMatrix4(camera.matrixWorldInverse);
    if (local.z>0 && Math.abs(local.x)<.01) local.x=1;
    bearing.hidden=!b.free || (local.z<0 && Math.abs(screen.x)<.94 && Math.abs(screen.y)<.9);
    if(!bearing.hidden) {
      const angle=Math.atan2(-local.y,local.x);
      bearing.style.left=(50+41*Math.cos(angle))+'%';
      bearing.style.top=(50+35*Math.sin(angle))+'%';
      bearing.style.rotate=angle+'rad';
    }
    const dirs=b.beam>0?[b.laser]:paths(b);
    const rushing=rushTurn(b) && b.next<=warningTime(b) || b.monster.charging;
    lane.visible=rushing && !b.finale;
    if(rushing) {
      const axis=radial(b.monster.heading);
      const length=b.monster.charging?b.monster.rush+21:clamp(b.aim.distanceTo(b.core)-10,6,41)+21;
      lane.position.copy(b.core).addScaledVector(axis,length*.5).setY(.12);
      lane.rotation.y=b.monster.heading;
      lane.scale.z=length; lane.scale.x=20/18;
    }
    beams.forEach((m,i)=>{
      m.visible=!b.finale && !waveTurn(b) && !rushing && !!dirs[i] && (b.next<=warningTime(b)||b.beam>0);
      if(m.visible) {
        const end=b.core.clone().addScaledVector(dirs[i],145);
        segment(m,b.core,cityRay(b.blocks,b.core,end)||end,b.beam>0?2.4:.045);
      }
    });
    bolts.forEach((m,i)=>{m.visible=!!b.shots[i];if(m.visible)m.position.copy(b.shots[i].pos);});
    blade.visible=b.strike>0 && !b.finale;
    if(blade.visible){
      const grip=pilot.clone().addScaledVector(right,1.7);
      const edge=goal.clone().sub(grip).normalize().multiplyScalar(Math.min(17,grip.distanceTo(goal))).add(grip);
      edge.addScaledVector(right,(b.strike/.38-.5)*15);
      segment(blade,grip,edge,.52);
    }
    gun.visible=b.reload>.09 && !b.finale;
    if(gun.visible) segment(gun,flashLight.getWorldPosition(V()),shotEnd,b.lock>0?.38:.1);
    wet?.draw(camera);
    if(optics)optics.draw(scene,camera,reducedMotion?0:b.dash?1:b.boosting?.55:0);
    else renderer.render(scene,camera);
  }
  return {draw,shoot,dispose(){
    fx.dispose();optics?.dispose();wet?.dispose();
    const resources=new Set();
    scene.traverse(o=>{
      if(o.geometry) resources.add(o.geometry);
      if(o.material) resources.add(o.material);
      if(o.isInstancedMesh) o.dispose();
    });
    mats.forEach(m=>resources.add(m));
    maps.forEach(map=>map.dispose());
    resources.forEach(r=>r.dispose());
    sun.shadow.dispose();
    rim.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }};
}

