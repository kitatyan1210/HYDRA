import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {writeFileSync,mkdirSync} from 'node:fs';
import {build} from 'esbuild';
global.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
const drone=new T.Group();
drone.name='Vesper';
const dark=0x182338, plate=0x677284, amber=0xff6324;
function mesh(g,c,x,y,z,w,h,d,parent=drone){
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.32,metalness:.64,emissive:c===amber?amber:0}));
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
}
const cube=new T.BoxGeometry(),gem=new T.IcosahedronGeometry(1,1);
mesh(gem,dark,0,0,0,1.6,1.05,2.6);
mesh(gem,plate,0,.5,0,1.42,.79,2.34);
mesh(gem,amber,0,.04,2.28,.83,.17,.32);
for(const s of [-1,1]){
  mesh(cube,plate,s*2,0,-.36,2.6,.42,1.7).rotation.y=s*.3;
  mesh(cube,dark,s*1.34,-.54,.12,.78,.81,2.75);
  for(let i=-1;i<=1;i++)mesh(new T.CylinderGeometry(.11,.11,.24,8),amber,s*1.34+i*.2,-.5,1.5,1,1,1).rotation.x=Math.PI/2;
  mesh(cube,plate,s*1.1,1,-1.8,.16,1.65,1).rotation.z=-s*.42;
  const rotor=new T.Group();rotor.name=s<0?'Port':'Starboard';rotor.position.set(s*3.3,.17,-.6);drone.add(rotor);
  mesh(new T.TorusGeometry(1.38,.22,8,28),dark,0,0,0,1,1,1,rotor).rotation.x=Math.PI/2;
  mesh(new T.TorusGeometry(1.15,.045,6,28),amber,0,0,0,1,1,1,rotor).rotation.x=Math.PI/2;
  mesh(gem,plate,0,0,0,.4,.5,.4,rotor);
  for(let j=0;j<4;j++)mesh(cube,plate,0,0,0,2.4,.085,.16,rotor).rotation.y=j*Math.PI/4;
}
mkdirSync('public/models',{recursive:true});
const glb=Buffer.from(await new GLTFExporter().parseAsync(drone,{binary:true}));
writeFileSync('public/models/vesper.glb',glb);
writeFileSync('public/models/vesper-local.js',"const vesperLocal='"+glb.toString('base64')+"';\n");
await build({entryPoints:['three/addons/loaders/GLTFLoader.js'],absWorkingDir:process.cwd(),bundle:true,globalName:'HydraGLTF',outfile:process.cwd()+'/public/vendor/gltf.min.js',minify:true,plugins:[{name:'three',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',namespace:'global'}));b.onLoad({filter:/.*/,namespace:'global'},()=>({contents:'module.exports=window.THREE'}))}}]});
