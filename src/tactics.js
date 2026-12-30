// Transient sortie data. Vectors use world metres, durations use seconds.
const armory=[
  {name:'機関砲',cap:36,load:1.6,heat:4},
  {name:'重砲',cap:4,load:3,heat:24},
  {name:'誘導弾',cap:3,load:5,heat:17},
  {name:'格闘',cap:0,load:1.15,heat:8}
];
const activeTarget=b=>b.focusDrone?b.drone.pos:b.core;
const selectedDistance=b=>positionOf(b).distanceTo(activeTarget(b));
function tacticalState(){
  const mass=42.8+state.heavySlots.length*.6;
  const shieldMax=55+(state.heavySlots.includes('leftArm')?15:0)+(state.partLevels.leftArm||1);
  return {mass,shieldMax,shield:shieldMax,shieldWait:0,temperature:30,hot:false,
    velocity:V(),speed:0,jump:0,jumping:false,strike:0,boosting:false,
    gear:0,ammo:armory.map(a=>a.cap),loading:[0,0,0,0],damage:PARTS.map(()=>0),
    drone:{pos:V(-10,29,10),hp:92,max:92,next:5},focusDrone:false,
    missiles:Array.from({length:8},()=>({life:0,pos:V(),dir:V()})),
    debris:V(),blast:0,bearing:0,alert:0,logs:[],targetVelocity:V(),lastTarget:null};
}
let engineAudio;
function enableAudio(){
  if(!window.AudioContext) return;
  engineAudio??=new AudioContext();
  if(engineAudio.state==='suspended') engineAudio.resume().catch(()=>{});
}
function cue(hz,duration=.15,type='sine',end=hz*.46,delay=0){
  const ctx=engineAudio;
  if(!ctx || ctx.state!=='running' || state.volume===0)return;
  const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay;
  osc.type=type;osc.frequency.setValueAtTime(hz,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime((state.volume??45)*.0011,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(t+duration);
}
function report(b,text,hz=500,delay=0){
  if(b.logs[0]?.text===text && b.logs[0].time-b.timer<.8)return;
  b.logs.unshift({text,time:b.timer});b.logs.length=Math.min(3,b.logs.length);
  cue(hz,.22,'triangle',hz*.46,delay);
}
function targetSwitch(b){
  if(!b.drone.hp) return report(b,'ほかの目標なし');
  b.focusDrone=!b.focusDrone;
  b.lastTarget=null;
  if(b.free) toggleLock();
  else report(b,b.focusDrone?'捕捉　VESPER':'捕捉　ORE-EATER',1020);
}
function launch(b,hostile){
  const m=b.missiles.find(item=>item.life<=0);
  if(!m)return false;
  m.life=4;m.hostile=hostile;m.drone=b.focusDrone;
  m.pos.copy(hostile?b.drone.pos:positionOf(b));m.pos.y+=hostile?0:1.5;
  m.dir.copy(hostile?positionOf(b):activeTarget(b)).sub(m.pos).normalize();
  if(!hostile)m.dir.y+=.65;
  m.dir.normalize();
  report(b,hostile?'警告　敵誘導弾接近':'誘導弾 発射',hostile?1450:340);
  return true;
}
function reloadWeapon(b,id){
  if(!b.loading[id] && b.ammo[id]<armory[id].cap)b.loading[id]=armory[id].load;
}
function consumeWeapon(b,id){
  const spec=armory[id];
  if(b.loading[id] || b.hot)return false;
  if(spec.cap) {
    if(!b.ammo[id])return false;
    b.ammo[id]--;
    if(!b.ammo[id])reloadWeapon(b,id);
  } else b.loading[id]=spec.load;
  b.temperature=Math.min(100,b.temperature+spec.heat);
  if(b.temperature>=100){b.hot=true;report(b,'過熱　武装冷却中',150);}
  cue([210,95,420,120][id],id===0?.075:.27,'sawtooth',40);
  return true;
}
function specialAction(action){
  const b=state.battle;
  if(state.view!=='combat'||b.paused||b.finale||!flight)return;
  if(action==='target')targetSwitch(b);
  if(action==='cycle'){b.gear=(b.gear+1)%armory.length;report(b,armory[b.gear].name+' 選択');}
  if(action==='reload')reloadWeapon(b,b.gear);
  if(action==='jump' && !b.overheat && !b.jumping && b.alt<=floorAlt+b.roof+.01){
    b.jumping=true;b.jump=24;cue(110,.22,'triangle',540);
  }
  if(action==='missile'||action==='melee')duelMove(action);
  duelHud();
}
function stepSystems(b,dt){
  for(const key of ['strike','shieldWait','alert','blast'])b[key]=Math.max(0,b[key]-dt);
  b.temperature=Math.max(30,b.temperature-dt*(b.hot?22:11));
  if(b.hot && b.temperature<=54){b.hot=false;report(b,'コア温度 正常');}
  b.loading.forEach((value,i)=>{
    if(value>0){
      b.loading[i]=Math.max(0,value-dt);
      if(!b.loading[i])b.ammo[i]=armory[i].cap;
    }
  });
  if(!b.shieldWait&&!b.guard)b.shield=Math.min(b.shieldMax,b.shield+dt*9);
  const d=b.drone,t=60-b.timer;
  if(d.hp){
    // Stay above the main avenue. Keep the launcher out of the boss hull.
    d.pos.set(-10*Math.cos(t*.46),29+Math.sin(t*1.7)*3,10+17*Math.sin(t*.46));
    if(d.pos.distanceTo(b.core)<18)d.pos.y+=18-d.pos.distanceTo(b.core);
    d.next-=dt;
    if(d.next<=0){launch(b,true);d.next=b.mode==='story'?5:7;}
  }
  const target=activeTarget(b);
  if(b.lastTarget)b.targetVelocity.subVectors(target,b.lastTarget).divideScalar(dt);
  b.lastTarget=target.clone();
  for(const m of b.missiles){
    if(m.life<=0)continue;
    m.life-=dt;
    const dest=m.hostile?positionOf(b):m.drone?d.pos:b.core;
    const last=m.pos.clone();
    if(m.life>3.48 || !m.hostile || dest.distanceTo(last)>11){
      m.dir.lerp(dest.clone().sub(last).normalize(),Math.min(1,dt*(m.hostile?4:11))).normalize();
    }
    m.pos.addScaledVector(m.dir,dt*(m.hostile?31:64));
    const blocked=cityRay(b.blocks,last,m.pos);
    const hit=m.pos.distanceTo(dest)<(m.hostile?3:4);
    if(blocked || hit || m.pos.y<0 || m.life<=0){
      b.blast=.52;b.debris.copy(blocked||m.pos);m.life=0;
      cue(78,.32,'sawtooth');
      if(hit&&!blocked){
        if(m.hostile)takeHit(17,last);
        else if(!m.drone||d.hp)dealDamage(b,58,false,m.drone);
        if(!b.hp||b.finale)return;
      }
    }
  }
}
function stepPilot(b,dt){
  const [x,y,z]=b.dash?[b.dx,b.dy,b.dz]:direction();
  const yaw=b.free?b.yaw:b.focusDrone?Math.atan2(positionOf(b).x-b.drone.pos.x,positionOf(b).z-b.drone.pos.z):b.angle;
  const legLevel=(state.partLevels.leftLeg||1)+(state.partLevels.rightLeg||1);
  const agility=(42.8/b.mass)*(1+(legLevel-16)*.004)*(1-Math.min(.2,(b.damage[4]+b.damage[5])*.003));
  const boost=keys.has('shift')&&!b.overheat&&!b.dash&&(x!==0||y!==0||z!==0);
  if(boost&&!b.boosting)cue(130,.25,'triangle',660);
  b.boosting=boost;
  if(boost) {
    b.fuel=Math.max(0,b.fuel-35*dt);
    if(!b.fuel && b.jumping){b.overheat=true;report(b,'推進停止　強制降下',155);}
  }
  const speed=(b.dash?b.engine.speed:boost?33:17)*agility/Math.max(1,Math.hypot(x,y,z));
  const wish=radial(yaw).multiplyScalar(y*speed).addScaledVector(radial(yaw+Math.PI/2),x*speed);
  b.velocity.lerp(wish,b.dash?1:1-Math.exp(-dt*11*agility*agility));
  if(b.jumping){
    if(z || b.overheat)b.jumping=false;
    else {
      b.jump-=31*dt;b.alt=Math.min(34,b.alt+b.jump*dt);
      if(b.alt<=floorAlt+b.roof){b.alt=floorAlt+b.roof;b.jumping=false;}
    }
  }
  if(!b.jumping)advanceBoost(b,dt,z,speed*dt);
  return positionOf(b).addScaledVector(b.velocity,dt);
}

