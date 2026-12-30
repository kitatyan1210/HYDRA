const { chromium }=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'msedge'});
try {
const p=await b.newPage({viewport:{width:1440,height:900}});
p.on('pageerror',console.error);
p.setDefaultTimeout(30000);
const assert=require('node:assert');
const fs=require('fs'),path=require('path'),sharp=require('sharp');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve('.'+decodeURIComponent(req.url.split('?')[0]));
 if(!f.startsWith(process.cwd()+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary'};
 res.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
server.unref();
const url='http://127.0.0.1:'+server.address().port+'/index.html';
const glb=p.waitForResponse(r=>r.url().endsWith('district-seven.glb'));
await p.goto(url+'?view=combat');assert((await glb).ok());
await p.waitForTimeout(900);
await p.click('#intel');
assert(await p.locator('.moves').isVisible());
await p.click('#intel');
assert(!await p.locator('.moves').isVisible());
await p.goto(url+'?view=settings');
await p.click('[data-quality=low]');
await p.goto(url+'?view=combat');
assert.equal(await p.evaluate(()=>document.querySelector('#flight').width),1080);
console.log('HTTP GLB, quality persistence passed');
const phone=await b.newPage({viewport:{width:844,height:390},hasTouch:true});
phone.on('pageerror',console.error);
await phone.goto(url+'?view=combat');
const c=await phone.context().newCDPSession(phone);
const point=async (selector,id)=>{const box=await phone.locator(selector).boundingBox(); return {x:box.x+box.width/2,y:box.y+box.height/2,id}};
const stick=await point('#stick',1), fire=await point('[data-action=attack]',2);
const touch=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
await touch('touchStart',[stick,fire]);
await touch('touchMove',[{...stick,y:stick.y-32},fire]);
await phone.waitForTimeout(950);
await sharp(await phone.screenshot()).webp({quality:94}).toFile('assets-src/graphics/mobile.webp');await touch('touchEnd',[]);
await phone.waitForTimeout(150);
console.log(await phone.evaluate(()=>[state.battle.range,state.battle.streak,firePointer,drag]));
assert(await phone.evaluate(()=>state.battle.range<38&&state.battle.streak>=2&&firePointer===null&&drag===null));
}finally{await b.close()}})()
