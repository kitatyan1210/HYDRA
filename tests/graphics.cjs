// Capture the live scene via a test-only camera hook. Run from project root.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),sharp=require('sharp'),assert=require('node:assert');
const {pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({channel:process.env.HYDRA_BROWSER||'msedge'});
  const out='assets-src/graphics/';
  fs.mkdirSync(out,{recursive:true});
  try{
    const p=await b.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))});
    await p.route('**/flight.js*',route=>route.fulfill({contentType:'text/javascript',
      body:fs.readFileSync('src/flight.js','utf8').replace('if(optics)optics.draw',`
        const skin=beast.getObjectByName('Mantle');
        window.readyArt=skin?.isSkinnedMesh && skin.skeleton.bones.length===7 &&
          !!beast.getObjectByName('MantleFar') && !!unit.getObjectByName('engine') && !!unit.getObjectByName('rightThigh');
        if(window.angle){
          const monster=window.angle==='monster';
          const model=monster?beast:unit;scene.fog.density=.006;
          scene.children.forEach(o=>o.visible=o===model||o.isLight||o===sky||o.geometry===ground);
          const centre=model.position.clone().add(V(0,monster?16:-.25,0));
          const view={front:[0,0,-1],rear:[0,0,1],side:[1,0,0],monster:[.36,.05,1]}[window.angle];
          camera.fov=35;camera.updateProjectionMatrix();
          camera.position.copy(centre).add(V(...view).applyQuaternion(model.quaternion).multiplyScalar(monster?65:11));
          camera.lookAt(centre);sky.position.copy(camera.position);
        }
        if(optics)optics.draw`)}));
    const url=pathToFileURL(process.cwd()+'/index.html').href+'?view=combat';
    const capture=async name=>sharp(await p.screenshot()).webp({quality:94}).toFile(out+name+'.webp');
    await p.goto(url);
    await p.waitForFunction(()=>window.readyArt,null,{timeout:9000});
    await p.waitForSelector('#signal.danger',{timeout:6500});
    await capture('warning');
    await p.keyboard.down('r');await p.keyboard.down('a');
    await p.waitForFunction(()=>state.battle.alt>13);
    await capture('air');
    await p.keyboard.up('r');await p.keyboard.up('a');
    await p.goto(url);
    await p.waitForFunction(()=>window.readyArt);
    await p.addStyleTag({content:'.arena>*:not(.duel-field),.duel-field>*:not(canvas){display:none!important}'});
    for(const a of ['front','rear','side','monster']){
      await p.evaluate(a=>window.angle=a,a);
      await p.waitForTimeout(160);
      await capture(a);
    }
    assert.deepStrictEqual(errors,[]);
    console.log('GLB, cameras and WebGL passed');
  }finally{await b.close()}
})();
