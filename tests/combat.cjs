// Run with Node and playwright-core installed. No server needed.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:process.env.HYDRA_BROWSER || 'msedge'});
  try{
    const url=pathToFileURL(process.cwd()+'/index.html').href;
    const p=await browser.newPage({viewport:{width:1920,height:1080}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
    await p.goto(url+'?view=sortie');
    await p.click('[data-map=city]');
    await p.click('[data-mode=training]');
    await p.waitForSelector('#radar');
    await p.keyboard.press('t');
    await p.waitForTimeout(400);
    assert.equal(await p.evaluate(()=>state.battle.focusDrone),true);
    await p.keyboard.press('m');
    await p.waitForFunction(()=>state.battle.drone.hp<92);
    await p.keyboard.press('t');
    await p.keyboard.press('z');
    await p.waitForFunction(()=>state.battle.gear===1);
    await p.keyboard.press('j');
    await p.waitForFunction(()=>state.battle.alt>4);
    await p.keyboard.press('Escape');
    await p.waitForSelector('#timeout');
    const metrics=await p.evaluate(()=>{
      function verify(ok,why){if(!ok)throw Error(why);}
      function reset(){
        clearControls();
        const b=state.battle=newDuel('training');
        b.blocks=[];b.next=55;b.drone.next=55;
        return b;
      }
      function step(n){for(let i=0;i<n;i++)advanceDuel(1/60);}
      let b=reset();
      b.range=16;
      specialAction('melee');verify(b.enemyHp===454,'melee');
      step(45);b.guard=.75;b.shield=14;takeHit(28);verify(!b.shield,'shield broken');
      step(300);verify(b.shield>0,'shield recovery');
      b.temperature=99;duelMove('attack');verify(b.hot,'thermal limit');
      step(145);verify(!b.hot,'thermal recovery');
      b.ammo[0]=1;duelMove('attack');verify(b.loading[0]>0,'reload start');
      step(105);verify(b.ammo[0]===36,'reload done');
      b=reset();keys.add('r');step(310);verify(b.overheat,'fuel lockout');
      keys.clear();step(260);verify(!b.overheat&&b.alt===floorAlt,'ground charge');
      b=reset();b.turns=2;b.next=.1;keys.add('r');step(72);verify(b.hp===b.maxHp,'wave');
      b=reset();b.drone.next=.1;step(10);verify(b.missiles.some(m=>m.hostile&&m.life>0),'incoming');
      b=reset();b.blocks=cityBlocks();b.angle=Math.atan2(18,36);b.range=60;
      verify(!flight.shoot(b),'building blocks fire');
      const block=b.blocks[0],{x,z,h,w}=block;
      const pilot=V(x,h+floorAlt-.15,z);
      resolveCity(b,pilot,V(x,h+floorAlt+.1,z));
      verify(b.roof===h&&pilot.y===h+floorAlt,'roof landing');
      const from=V(x-w,2,z),to=V(x+w,2,z);
      verify(cityRay([block],from,to),'cover');
      b.core.set(x,16.8,z);crushBlocks(b,.016);crushBlocks(b,1);
      resolveCity(b,pilot,pilot.clone());
      verify(block.broken&&block.fall===1&&!cityRay([block],from,to)&&!b.roof,'collapse');
      b=reset();b.enemyHp=1;duelMove('attack');step(88);
      verify(state.view==='result'&&state.result.won,'result');
      return state.result;
    });
    assert.equal(metrics.xp,8);
    await p.click('[data-action=sortie]');
    await p.click('[data-map=basin]');
    await p.click('[data-mode=story]');
    assert.equal(await p.evaluate(()=>state.battle.blocks.length),0);
    await p.evaluate(()=>{state.battle.timer=.01;advanceDuel(.05);});
    assert.equal(await p.evaluate(()=>state.result.won),false);
    assert.deepEqual(errors,[]);
    console.log('Combat smoke passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
