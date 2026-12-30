// Periodic fractured basalt. Bake one height field into correlated PBR maps.
const sharp=require('sharp'), fs=require('node:fs');
const size=512, area=size**2;
const height=new Float32Array(area), seam=new Float32Array(area);
const hash=(x,y,n)=>Math.abs(Math.sin(((x+n)%n)*127.1+((y+n)%n)*311.7)*43758.5453)%1;
const mix=(a,b,w)=>a*(1-w)+b*w;
function grain(u,v,n){
 const x=Math.floor(u*n),y=Math.floor(v*n),a=u*n-x,b=v*n-y;
 return mix(mix(hash(x,y,n),hash(x+1,y,n),a),mix(hash(x,y+1,n),hash(x+1,y+1,n),a),b);
}
for(let i=0;i<area;i++){
 const u=i%size/size,v=Math.floor(i/size)/size;
 const n=7,x=n*u+grain(u,v,12)*.35+grain(u,v,60)*.08,y=n*v+grain(v,u,15)*.36;
 let first=9,second=9;
 for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
  const a=Math.floor(x)+j,b=Math.floor(y)+k;
  const d=Math.hypot(x-a-hash(a,b,n),y-b-hash(b,a,n));
  if(d<first){second=first;first=d;}else second=Math.min(d,second);
 }
 const line=second-first;
 seam[i]=Math.max(0,1-line*25)**2;
 height[i]=.37*Math.min(1,line*5)+.23*grain(u,v,21)+.2*grain(u,v,53)+.12*grain(v,u,140)+.08*grain(u,v,400);
}
const maps={};
for(const name of ['normal','orm','emission']){
 const pixels=new Uint8ClampedArray(area*3);
 for(let i=0;i<area;i++){
  const x=i%size, h=height[i];
  const dx=height[x?i-1:i+size-1]-height[x<size-1?i+1:i-size+1];
  const dy=height[(i+size)%area]-height[(i+area-size)%area];
  const z=.32,k=127/Math.hypot(dx,dy,z);
  const c=seam[i]*255;
  pixels.set(name==='normal'?[128+dx*k,128+dy*k,128+z*k]:name==='orm'?[65+h*220,229-h*96,38]:[c*.04,c*.72,c],3*i);
 }
 maps[name]=sharp(Buffer.from(pixels),{raw:{width:size,height:size,channels:3}}).webp({quality:94}).toBuffer();
}
(async()=>{
 const data={};
 for(const [key,p] of Object.entries(maps))data[key]='data:image/webp;base64,'+(await p).toString('base64');
 fs.writeFileSync('public/mineral.js','const mineralMaps='+JSON.stringify(data)+';\n');
})();
