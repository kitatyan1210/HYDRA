// Metres, Y up. The pilot orbits a locked target at the origin.
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const core = V(0,12,0);
const radial = angle => V(Math.sin(angle),0,Math.cos(angle));
const positionOf = b => radial(b.angle).multiplyScalar(b.range).setY(b.alt);
const paths = b => (b.turns%3===1 ? [-0.24,0,0.24] : [0]).map(a =>
  V(b.aim.x,b.aim.y,b.aim.z).sub(core).normalize().applyAxisAngle(V(0,1,0),a));

let flight;
function createFlight(canvas) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(53,1,0.15,550);
  scene.fog = new T.FogExp2(0x52647b,0.008);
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
  const panorama=surface('sky',1);
  const skyGeo=new T.SphereGeometry(450,96,64);
  const uv=skyGeo.attributes.uv;
  for(let i=0;i<uv.count;i++) {
    const elevation=(uv.getY(i)-.5)*Math.PI;
    const v=elevation<.23 ? .265+elevation*1.6 : .633+.365*(1-Math.exp(-4.38*(elevation-.23)));
    uv.setXY(i,uv.getX(i)*4+.42,Math.max(.001,v));
  }
  const sky=new T.Mesh(skyGeo,new T.MeshBasicMaterial({map:panorama,color:0x99b6dc,side:T.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-1;
  scene.add(sky);
  const reflection=loader.load(flightTextures.sky);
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
  const rubble=new T.MeshStandardMaterial({color:0x908b82,map:grit,flatShading:true});
  const stones=batch(rock,rubble,520,(o,i)=>{
    const r=i<260?18+random()*70:96+random()*20;
    const k=r<95?.05+random()*.2:.3+random()*1.5;
    o.position.copy(radial(i*2.4)).multiplyScalar(r).setY(0);
    o.rotation.set(random(),random(),random());
    o.scale.set(k,k*.69,k*1.3);
  });
  // Segmented landing guides and hazard markings.
  batch(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xe5b65e}),144,(o,i)=>{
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
    jets.push(mesh(unit,new T.ConeGeometry(.27,1,8),blue,x,-1,1.15,1,1,1,false));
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
    rod(V(s*.59,-.42,1.63),V(s*.59,-.49,1.66),.28, new T.MeshBasicMaterial({color:0x7dfaff}));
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
  const slate=0x4e6172, obsidian=0x283542, cyan=0x17dfff;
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
  scale(0,10,-1,6,8,4.9,0,obsidian);
  scale(0,15.6,-1.5,8,5.1,5);
  scale(0,16.2,4.2,3.35,3.1,3.95,0,obsidian);
  const jaw=scale(0,14.4,6.2,2.65,.94,2.68);
  mesh(beast,shell,0x34f4ff,0,15.14,6.6,2.41,.46,2.01,false);
  glow(beast,cyan,0,15,8.7,5);
  for(const s of [-1,1]){
    scale(s*3.55,5,-1,3.12,5.88,3.19,-s*.21);
    scale(s*4.5,1,.42,3,1.7,4.2);
    for(let toe=0;toe<3;toe++){
      mesh(beast,spine,0x818284,s*(2.95+toe*1.46),.73,4.2,.66,3.1,.85).rotation.x=1.97;
    }
    scale(s*8,14,-.7,4.32,5.41,4.3,s*.55);
    scale(s*11.6,9,1.2,3.4,6.2,3.53,s*.34,obsidian);
    scale(s*13.1,4,3.5,3.05,3.6,3.52);
    scale(s*1.61,17.6,6.75,2.1,.93,1.54,s*.38);
    mesh(beast,shell,0x94ffff,s*1.6,16.67,7.6,1.1,.19,.31,false).rotation.z=s*.4;
    glow(beast,cyan,s*1.65,16.73,7.84,2.6);
    for(let j=0;j<5;j++){
      const tip=mesh(beast,spine,obsidian,s*(2.8+j*2),19-j*.6,-.65,1.5,10-j*.72,2.1);
      tip.rotation.set(-.33,0,-s*(.28+j*.19));
      scale(s*(2.97+j*.38),14.2-j*1.34,3.5-j*.21,3.59,1.17,1.84,s*.48,j%2?obsidian:slate);
      scale(s*(8+j*1.06),15.2-j*1.95,2.13+j*.5,2.68,1.4,2.19,-s*.74);
      mesh(beast,spine,0xb9ccce,s*(.24+j*.45),15.09,8.35-j*.14,.21,.78,.2).rotation.x=Math.PI;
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
  rim.castShadow=true;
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
  renderer.shadowMap.enabled=true;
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
  const bolts=Array.from({length:9},()=>mesh(scene,rock,0xff471e,0,0,0,.83,.83,.83,false));
  const beams=Array.from({length:3},()=>box(scene,0xff4022,0,0,0,1,1,1,false));
  const gun=box(scene,blue,0,0,0,1,1,1,false);
  function segment(m,from,to,width) {
    m.position.lerpVectors(from,to,.5); m.lookAt(to);
    m.scale.set(width,width,from.distanceTo(to));
  }
  const shotEnd=V();
  const caster=new T.Raycaster();
  const bearing=$('#bearing');
  function shoot(b) {
    if(!b.free) {shotEnd.copy(core);return true;}
    // Use the same centre ray for the reticle, hit test and visible tracer.
    caster.setFromCamera({x:0,y:0},camera);
    const hit=caster.intersectObjects(beast.children.filter(o=>o.isMesh),false)[0];
    if(hit) shotEnd.copy(hit.point);
    else caster.ray.at(160,shotEnd);
    return !!hit;
  }
  let lastDraw=performance.now(), zoom=1, surge=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(b) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w||!h) return;
    if (canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    const now=performance.now();
    const blend=reducedMotion ? 1 : 1-Math.exp(-(now-lastDraw)/105);
    lastDraw=now;
    zoom+=(b.zoom-zoom)*blend;
    surge+=((b.dash && !reducedMotion ? 7 : 0)-surge)*blend;
    camera.aspect=w/h;
    camera.fov=(camera.aspect<1?68:52)+surge;
    camera.updateProjectionMatrix();
    const pilot=positionOf(b);
    sun.target.position.copy(pilot).multiplyScalar(.5);
    sun.position.copy(sun.target.position).add(V(-90,75,-70));
    rim.target.position.copy(pilot);
    rim.position.copy(pilot).add(V(9,12,7));
    unit.position.copy(pilot);
    const yaw=b.free?b.yaw:b.angle;
    const height=b.alt-floorAlt;
    const airborne=Math.min(1,height/2);
    unit.rotation.set(b.dash?-.45:-.12*airborne,yaw,-direction()[0]*.18*airborne,'YXZ');
    unit.position.y-=.49*(1-airborne);
    shield.visible=b.guard>0;
    jets.forEach(m=>{m.visible=!b.overheat;m.scale.y=(b.dash?3:b.alt>floorAlt?1:.36)*(.8+Math.sin(b.timer*40)*.2);m.position.y=-.55-m.scale.y/2;m.rotation.x=Math.PI;});
    shadow.position.set(pilot.x,.04,pilot.z);

    shadow.material.opacity=.78*Math.exp(-height*.22);
    shadow.scale.set(4.1+height*.24,3.4+height*.22,1);
    const thrust=b.overheat?0:b.dash?1:height>0?.48:.16;
    exhaustLight.intensity=thrust*(10+Math.sin(b.timer*26));
    flashLight.intensity=b.reload>.09 ? (b.lock>0?38:12) : 0;
    boots.forEach((boot,i)=>{
      const spot=footSpots[i];
      // Project the sole in world space so each shadow follows dash banking.
      const sole=boot.position.clone();
      sole.y-=.195;
      sole.applyQuaternion(unit.quaternion).add(unit.position);
      const gap=Math.max(0,sole.y);
      spot.position.set(sole.x,.022,sole.z);
      spot.rotation.y=yaw;
      spot.scale.set(1.08+gap*.42,1.63+gap*.42,1);
      spot.material.opacity=.97*Math.exp(-gap*1.65);
      spot.visible=gap<3.2;
    });
    beast.rotation.y=b.angle;
    dust.rotation.y=b.timer*.012;
    jaw.position.y=14.4+(b.next<.85?-.66:.11*Math.sin(b.timer*5));
    beast.scale.y=1+.012*Math.sin(b.timer*3);
    pulse.intensity=b.next<.85?150:45+10*Math.sin(b.timer*6);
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
    aura.scale.setScalar((b.next<.85?10:5)+Math.sin(b.timer*9));
    exhaust.forEach(m=>m.scale.setScalar(b.overheat?.1:b.dash?3.4:b.alt>floorAlt?1.9:1));
    heart.scale.x=4.7+.25*Math.sin(b.timer*8);
    const back=b.free ? radial(yaw).multiplyScalar(Math.cos(b.pitch)).setY(Math.sin(b.pitch)) :
      pilot.clone().sub(core).normalize();
    const right=radial(yaw+Math.PI/2);
    const up=back.clone().cross(right);
    const closeIn=b.free?0:Math.max(0,(32-b.range)/17);
    const groundClearance=camera.aspect<1 ? 0 : Math.max(0,1-height/10);
    const distance=(camera.aspect<1?16:10.8)*zoom+closeIn*4+groundClearance*1.5;
    if(closeIn>0) { camera.fov+=closeIn*12; camera.updateProjectionMatrix(); }
    const focus=b.free ? pilot.clone().addScaledVector(back,-b.focus) : core;
    camera.position.copy(pilot).addScaledVector(back,distance)
      .addScaledVector(right,Math.min(6.2,camera.aspect*5.8)).addScaledVector(up,camera.aspect<1?4.1:2.75-groundClearance*.55);
    camera.position.y=Math.max(1.2,camera.position.y);
    // Keep the camera in front of the boss when looking away at close range.
    if (b.free && camera.position.distanceTo(core)<10) {
      camera.position.lerp(pilot,.7);
    }
    camera.lookAt(focus);
    sky.position.copy(camera.position);
    camera.updateMatrixWorld();
    const screen=core.clone().project(camera);
    const local=core.clone().applyMatrix4(camera.matrixWorldInverse);
    if (local.z>0 && Math.abs(local.x)<.01) local.x=1;
    bearing.hidden=!b.free || (local.z<0 && Math.abs(screen.x)<.94 && Math.abs(screen.y)<.9);
    if(!bearing.hidden) {
      const angle=Math.atan2(-local.y,local.x);
      bearing.style.left=(50+41*Math.cos(angle))+'%';
      bearing.style.top=(50+35*Math.sin(angle))+'%';
      bearing.style.rotate=angle+'rad';
    }
    const dirs=b.beam>0?[b.laser]:paths(b);
    beams.forEach((m,i)=>{
      m.visible=!!dirs[i] && (b.next<=.85||b.beam>0);
      if(m.visible) segment(m,core,core.clone().addScaledVector(dirs[i],100),b.beam>0?2.4:.09);
    });
    bolts.forEach((m,i)=>{m.visible=!!b.shots[i];if(m.visible)m.position.copy(b.shots[i].pos);});
    gun.visible=b.reload>.09;
    if(gun.visible) segment(gun,pilot.clone().addScaledVector(right,1.62),shotEnd,b.lock>0?.38:.1);
    renderer.render(scene,camera);
  }
  return {draw,shoot,dispose(){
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

