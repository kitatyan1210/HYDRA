const {chromium}=require('playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'msedge'});
try{
const p=await browser.newPage({viewport:{width:1920,height:1080}});
const frames=[];

 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href+'?view=combat');
 await p.waitForTimeout(1500);
 const gl=await p.evaluate(()=>{
   const ctx=document.querySelector('#flight').getContext('webgl2');
   const ext=ctx.getExtension('WEBGL_debug_renderer_info');
   return [ctx.drawingBufferWidth,ctx.drawingBufferHeight,ext&&ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)];
 });
 console.log(gl);
 await p.screenshot({path:'assets-src/graphics/ground.png'});
 await p.keyboard.down('d');
 frames.push(...await p.evaluate(async()=>{
 const start=performance.now(), times=[];let last=start;
 while(last-start<65000){
 await new Promise(requestAnimationFrame);
 const now=performance.now();
 if(!state.battle || state.battle.hp<=0)throw Error('battle ended');
 // Keep the simulated pilot alive past the standard 60-second mission.
 state.battle.hp=state.battle.maxHp; if(state.battle.timer<6)state.battle.timer+=10; times.push(now-last);last=now;
 }
 return times;
 }));
 await p.keyboard.up('d');
let seconds=frames.reduce((a,b)=>a+b)/1000;
console.log({seconds,n:frames.length,fps:frames.length/seconds,p95ms:frames.sort((a,b)=>a-b)[Math.floor(frames.length*.95)]});
}finally{await browser.close()}
})();
