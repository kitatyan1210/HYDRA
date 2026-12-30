// Durations use seconds. Combat runs only while the arena is visible.
const moves = [
  ['attack','左クリック','連射','長押し'],
  ['burst','右クリック','重砲','EN −40'],
  ['guard','G','防御','受けて +20'],
  ['boost','Space','ダッシュ','BT −25']
];

const engines = [
  { name:'標準型', capacity:100, speed:64, regen:40 },
  { name:'重装型', capacity:150, speed:50, regen:35 }
];
const floorAlt = 3.6;
function advanceBoost(b,dt,lift,step) {
  const landing=floorAlt+b.roof;
  if (b.overheat) {
    b.alt = Math.max(landing,b.alt-22*dt);
  } else {
    b.alt = clamp(b.alt+lift*step,landing,34);
    if (b.alt>landing) b.fuel = Math.max(0,b.fuel-20*dt);
    if (!b.fuel){ b.overheat=true;report(b,'推進停止　強制降下',155); }
  }
  if (b.alt===landing && !b.dash && !b.boosting) {
    b.fuel = Math.min(b.engine.capacity,b.fuel+dt*b.engine.regen);
    if (b.fuel===b.engine.capacity) b.overheat=false;
  }
}

function newDuel(mode) {
  const story = mode === 'story';
  const maxHp = 100 + state.heavySlots.length * 3;
  const maxEnemy = story ? 880 : 520;
  const engine = engines[Number(state.heavySlots.includes("engine"))];
  const city=state.theatre!=='basin';
  return { ...tacticalState(), city, blocks:city?cityBlocks():[], roof:0, engine, fuel:engine.capacity, overheat:false, mode, maxHp, hp:maxHp, maxEnemy, enemyHp:maxEnemy, energy:60, timer:60,
    free:false, zoom:1, yaw:0, pitch:0, focus:38,
    core:V(0,16.8,0), monster:{yaw:0,heading:0,rush:0,charging:false,recover:0,stride:0,motion:0,side:0},
    fracture:0, exposed:0, wave:null, finale:0, hitFlash:0, kick:0, sparks:0,
    next:2.4, turns:0, lock:0, reload:0, guard:0, dash:0, cool:0, grace:0, hud:0,
    range:38, angle:0, alt:floorAlt, aim:V(0,floorAlt,38), shots:[], beam:0, counter:0, streak:0, best:0, paused:false };
}

function renderBattle() {
  const b = state.battle;
  return `<section class="arena ${navigator.maxTouchPoints ? 'touch-pilot' : ''}">
    <header><button data-action="pause" aria-label="一時停止">Ⅱ</button>
      <b>${b.city?'湾岸第七区':'採掘場'} ／ ${b.mode==='story'?'迎撃':'模擬戦闘'}</b>
      <strong id="clock"></strong>
      <button id="view-distance" title="カメラ距離を変更"></button>
      <button id="camera-mode" title="ロックオン切替 (C)"></button><button data-action="retreat">撤退</button>
    </header>
    <div class="duel-hud">
      <div>HYDRA <b id="life"></b><progress id="armor"></progress><small id="shield-read"></small></div>
      <div><span id="hostile"></span> <b id="foe"></b><progress id="shell"></progress><small id="track"></small>
        <aside class="fracture"><span id="fracture-label">装甲破壊</span><progress id="fracture"></progress></aside></div>
    </div>
    <div class="duel-field"><canvas id="flight"></canvas>
      <div class="flight-info"></div><i class="lock-on"><svg viewBox="0 0 100 100" aria-hidden="true">
        <path d="M37 9H24L12 22M63 9H76L88 22M37 91H24L12 78M63 91H76L88 78"/>
        <path id="guard-arc" pathLength="100" d="M17 75A42 42 0 0 1 17 25"/>
        <path id="load-arc" pathLength="100" d="M83 75A42 42 0 0 0 83 25"/>
        <path d="M25 50H38M62 50H75M50 25V36M50 64V75"/>
      </svg></i><i id="bearing" hidden>➤</i>
      <div id="stick"><i></i></div>
      <div class="altitude"><button data-lift="r">▲ 上昇<kbd> R</kbd></button><button data-lift="f">▼ 降下<kbd> F</kbd></button></div>
      <div id="signal"></div>
    </div>
    ${telemetryMarkup()}
    <footer><div class="charge"><b id="energy"></b><progress id="capacitor"></progress><b id="fuel-label"></b><progress id="fuel"></progress><span id="chain"></span></div>
      <div class="moves">${moves.map(([action,key,label,cost]) => `<button data-action="${action}"><kbd>${key}</kbd>${action==='attack'?'<span id="primary-name">'+label+'</span>':label}<small>${cost}</small></button>`).join('')}</div>
    </footer>
    <div id="timeout" hidden><h2>作戦中断</h2><button data-action="pause">戦闘を再開</button><button data-action="hangar">格納庫へ撤退</button></div>
  </section>`;
}

function duelHud() {
  const b = state.battle;
  const meter = (id,value,max) => { const el = $(id); el.max = max; el.value = value; };
  meter('#armor',b.hp,b.maxHp);
  meter('#shell',b.enemyHp,b.maxEnemy);
  meter('#capacitor',b.energy,100);
  $('#life').textContent = b.hp + ' / ' + b.maxHp;
  $('#foe').textContent = b.enemyHp + ' / ' + b.maxEnemy;
  $('#energy').textContent = 'EN ' + b.energy;
  $('#clock').textContent = fmtTime(Math.ceil(b.timer));
  $('#chain').textContent = b.streak + ' HIT';
  $('.flight-info').textContent = `高度 ${Math.round(b.alt-3.6)} m　距離 ${Math.round(positionOf(b).distanceTo(b.core))} m`;
  meter('#fuel',b.fuel,b.engine.capacity);
  $('#fuel-label').textContent = (b.overheat ? (b.alt>floorAlt ? '強制降下' : '再充填') : 'BT') + ' ' + Math.floor(b.fuel);
  $('.arena').classList.toggle('depleted',b.overheat);
  $('.arena').classList.toggle('free-view',b.free);
  $('#camera-mode').textContent=b.free?'敵をロック':'自由視点';
  $('#view-distance').textContent=b.zoom>1.1?'遠景':b.zoom<.95?'近景':'標準';
  meter('#fracture',b.exposed>0 ? b.exposed : b.fracture,b.exposed>0 ? BREAK_TIME : 100);
  $('#fracture-label').textContent=b.exposed>0 ? '弱点 '+b.exposed.toFixed(1)+'秒' : '装甲破壊';
  $('.arena').classList.toggle('vulnerable',b.exposed>0);
  $('.arena').classList.toggle('victory-flash',b.finale>0);
  const warning = b.next <= warningTime(b) || b.monster.charging;
  const signal = $('#signal');
  const wave=b.wave;
  const distance=wave ? Math.hypot(b.core.x-wave.x+Math.sin(b.angle)*b.range,b.core.z-wave.z+Math.cos(b.angle)*b.range)-wave.radius : 0;
  const approaching=wave && !wave.passed && distance>0 && distance<62;
  signal.classList.toggle('danger',!b.finale && (warning || approaching));
  signal.textContent = b.finale ? 'CORE BREAK　撃破' :
    b.guard ? '防御中' : b.dash ? '無敵ダッシュ' :
    approaching ? (b.alt>=WAVE_HEIGHT ? '衝撃波を通過するまで高度維持' : '衝撃波まで '+(distance/WAVE_SPEED).toFixed(1)+'秒　上昇！') :
    warning && waveTurn(b) ? '地面衝撃波　高度 8 m 以上に上昇！' :
    b.monster.charging ? '突進中！ 横へダッシュ' :
    b.monster.recover>0 ? '怪獣がよろめいた！ 攻撃チャンス' :
    warning && rushTurn(b) ? '突進まで ' + b.next.toFixed(1) + '秒　横へ回避！' :
    warning ? ['狙撃','突進','衝撃波','散弾','レーザー'][b.turns%5] + '　' + b.next.toFixed(1) + '秒　射線から離脱！' :
    b.exposed ? '装甲破壊！ 重砲ダメージ ×2' :
    b.counter ? '反撃チャンス　次の一撃 ×2' : b.overheat ? 'ブースト停止　着地後に満充填で復帰' :
    !b.free && cityRay(b.blocks,positionOf(b),activeTarget(b)) ? '射線にビル　上昇か回り込み' :
    b.roof>0 && b.alt===floorAlt+b.roof ? '屋上に着地　BT回復' :
    b.alt>floorAlt ? '着地でブースト回復' :
    b.free ? (navigator.maxTouchPoints ? '右スワイプで視点操作' : document.pointerLockElement ? '自由視点　C で再ロック' : '中ボタンでドラッグ ／ C で再ロック') :
    navigator.maxTouchPoints ? '右スワイプで自由視点' : 'C 自由視点 ／ ホイールで距離変更';
  telemetry(b);
  $('#timeout').hidden = !b.paused;
  document.querySelectorAll('.moves button').forEach(btn => {
    const id = btn.dataset.action;
    btn.disabled = b.finale>0 || b.paused || (id==='burst' && (b.hot||b.loading[1]||b.energy<40 || b.lock>0 || b.guard>0 || b.dash>0)) ||
      (id==='guard' && (b.cool>0||b.shield<12)) || (id==='boost' && (b.cool>0 || b.overheat || b.fuel<25));
  });
}

const keys = new Set();
let drag = null;
let firePointer = null;
const clamp = (n,min,max) => Math.max(min, Math.min(max,n));

let lookPointer = null;
function toggleLock(capture = false) {
  const b=state.battle;
  if (!flight || b.paused || b.finale) return;
  b.free=!b.free;
  lookPointer=null;
  if (b.free) {
    const offset=positionOf(b).sub(activeTarget(b));
    b.yaw=Math.atan2(offset.x,offset.z);
    b.pitch=Math.atan2(offset.y,Math.hypot(offset.x,offset.z));
    b.focus=offset.length();
    if (capture) {
      // Mouse capture is optional. Middle drag also works in embedded browsers.
      try { $('#flight').requestPointerLock?.()?.catch(()=>{}); } catch {}
    }
  } else {
    if(document.pointerLockElement)document.exitPointerLock();
    report(b,b.focusDrone?'捕捉　VESPER':'捕捉　ORE-EATER',990);
  }
  duelHud();
  drawField();
}

function rotateView(dx,dy) {
  const b=state.battle;
  if (!b.free || b.paused) return;
  b.yaw-=dx*.005;
  b.pitch=clamp(b.pitch+dy*.004,-.65,1.23);
}

function bindCamera(field) {
  $('#camera-mode').onclick=()=>toggleLock(!navigator.maxTouchPoints);
  $('#view-distance').onclick=()=>{
    const b=state.battle;
    b.zoom=b.zoom>1.1 ? .82 : b.zoom<.95 ? 1 : 1.45;
    duelHud();
  };
  field.onwheel=e=>{
    e.preventDefault();
    const b=state.battle;
    if(!b.paused) b.zoom=clamp(b.zoom+Math.sign(e.deltaY)*.1,.82,1.55);
  };
}

function startLook(field,e) {
  if(lookPointer) return;
  if(!state.battle.free) toggleLock();
  field.setPointerCapture(e.pointerId);
  lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
}

document.addEventListener('mousemove',e=>{
  if(state.view==='combat' && document.pointerLockElement?.id==='flight') rotateView(e.movementX,e.movementY);
});
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement) {
    firePointer=null;
    if(state.view==='combat' && state.battle.free && !state.battle.finale && !state.battle.paused && flight) duelMove('pause');
  }
});

function clearControls() {
  lookPointer=null;
  if(document.pointerLockElement?.id==='flight') document.exitPointerLock();
  keys.clear();
  drag = firePointer = null;
  const knob = document.querySelector('#stick i');
  if (knob) knob.style.translate='0 0';
}

function direction() {
  let x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  let y = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  if (drag) { x = drag.x; y = drag.y; }
  const length = Math.max(1,Math.hypot(x,y));
  const z = Number(keys.has('r') || keys.has('lift-r')) - Number(keys.has('f') || keys.has('lift-f'));
  return [x/length,y/length,z];
}

function bindDuel() {
  clearControls();
  const field = $('.duel-field');
  try {
    flight = createFlight($('#flight'));
  } catch (error) {
    console.error(error);
    state.battle.paused = true;
    $('#timeout').innerHTML = '<h2>3D表示を開始できません</h2><p>WebGL対応のブラウザでお試しください。</p><button data-action="hangar">格納庫へ戻る</button>';
    return;
  }
  document.querySelectorAll('[data-lift]').forEach(btn=>{
    const key='lift-'+btn.dataset.lift;
    btn.onpointerdown=e=>{
      e.stopPropagation();
      btn.setPointerCapture(e.pointerId);
      keys.add(key);
    };
    btn.onlostpointercapture=()=>keys.delete(key);
  });
  report(state.battle,'システム起動',360);
  report(state.battle,'走査完了　敵影 2',650,.18);
  report(state.battle,'捕捉　ORE-EATER',970,.38);
  bindCamera(field);
  bindInstruments();
  const stick = $('#stick');
  function steer(e) {
    if (drag?.id!==e.pointerId) return;
    const radius = stick.offsetWidth*.34;
    const x=(e.clientX-drag.startX)/radius, y=(e.clientY-drag.startY)/radius;
    const length=Math.max(1,Math.hypot(x,y));
    drag.x=x/length; drag.y=y/length;
    stick.firstElementChild.style.translate=`${drag.x*radius}px ${drag.y*radius}px`;
  }
  field.onpointerdown = e => {
    if (state.battle.paused) return;
    if (e.pointerType==='mouse') {
      if(e.button===1) { e.preventDefault(); return startLook(field,e); }
      if(e.button===2) return duelMove('burst');
      if(e.button!==0) return;
      if (!document.pointerLockElement) field.setPointerCapture(e.pointerId);
      firePointer=e.pointerId;
      return duelMove('attack');
    }
    if (e.clientX>innerWidth/2) return startLook(field,e);
    if (drag) return;
    field.setPointerCapture(e.pointerId);
    const rect=stick.getBoundingClientRect();
    const fixed=stick.contains(e.target);
    drag={id:e.pointerId,startX:fixed?rect.left+rect.width/2:e.clientX,
      startY:fixed?rect.top+rect.height/2:e.clientY,x:0,y:0};
    steer(e);
  };
  field.onpointermove = e=>{
    if(lookPointer?.id!==e.pointerId) return steer(e);
    const sensitivity=e.pointerType==='mouse'?1:2;
    rotateView((e.clientX-lookPointer.x)*sensitivity,(e.clientY-lookPointer.y)*sensitivity);
    lookPointer.x=e.clientX;
    lookPointer.y=e.clientY;
  };
  field.onlostpointercapture = e => {
    if (lookPointer?.id===e.pointerId) lookPointer=null;
    if (firePointer===e.pointerId) firePointer=null;
    if (drag?.id!==e.pointerId) return;
    drag=null;
    stick.firstElementChild.style.translate='0 0';
  };
  // Mouse chords do not dispatch a second pointerdown.
  field.onmousedown = e => {
    if (e.button===2 && (e.buttons&1)) duelMove('burst');
    if (e.button===0 && (e.buttons&2)) { firePointer='mouse'; duelMove('attack'); }
  };
  field.onmouseup = e => { if (e.button===0) firePointer=null; };
  const trigger = $('.moves [data-action="attack"]');
  // The trigger fires on press. Ignore the second click emitted on release.
  trigger.onclick = e => { if(e.detail) e.stopImmediatePropagation(); };
  trigger.onpointerdown = e => {
    if(e.button!==0) return;
    trigger.setPointerCapture(e.pointerId);
    firePointer = e.pointerId;
    duelMove('attack');
  };
  trigger.onlostpointercapture = e => { if (firePointer === e.pointerId) firePointer = null; };
  $('.arena').oncontextmenu = e => e.preventDefault();
  drawField();
}

document.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearControls);

function drawField() { flight.draw(state.battle); }

function impact(message,target,heavy=false) {
  const el=document.createElement('strong');
  el.className='hit-number';
  el.textContent=message;
  const hit=target==='#pilot';
  $(hit ? '.pilot-feedback' : '.enemy-feedback')?.remove();
  el.classList.toggle('enemy-feedback',!hit);
  el.classList.toggle('pilot-feedback',hit);
  el.style.left=hit?'26%':(52+(state.battle.streak%3)*6)+'%';
  el.style.top=hit?'65%':'42%';
  el.style.color=hit?'#ff805c':heavy?'#ffdf77':'white';
  $('.duel-field').append(el);
  el.animate([{opacity:1},{opacity:0,transform:'translateY(-35px)'}],550).onfinish=()=>el.remove();
}

function duelMove(action) {
  const b = state.battle;
  if (state.view !== 'combat' || !flight || b.finale) return;
  if (action === 'pause' || action === 'retreat') {
    b.paused = action === 'retreat' || !b.paused;
    clearControls();
    if(!b.paused && b.free && !navigator.maxTouchPoints) {
      try { $('#flight').requestPointerLock?.()?.catch(()=>{}); } catch {}
    }
    duelHud();
    return;
  }
  if (b.paused || b.guard>0 || b.dash>0) return;
  if (action === 'guard') {
    if (b.cool>0 || b.shield<12) return;
    cue(820);
    b.guard = 0.75;
    b.cool = 1.45;
  } else if (action === 'boost') {
    if (b.cool>0 || b.overheat || b.fuel<25) return;
    [b.dx,b.dy,b.dz] = direction();
    if (!b.dx && !b.dy && !b.dz) b.dx = 1;
    b.dash = 0.32;
    report(b,'緊急回避',250);
    b.cool = 0.85;
    b.fuel -= 25;
    if (!b.fuel){ b.overheat=true;report(b,'推進停止　強制降下',155); }
  } else {
    const id=action==='burst'?1:action==='missile'?2:action==='melee'?3:b.gear;
    const burst=id===1;
    if(b.lock>0 || (burst && b.energy<40) || (id===0&&b.reload>0))return;
    if(id===2 && b.free)return report(b,'誘導弾はロックが必要');
    if(id===3 && (b.free || selectedDistance(b)>(b.focusDrone?10:26)))return report(b,'ロックして接近してください');
    if(!consumeWeapon(b,id))return;
    if(id===2){launch(b,false);b.lock=.34;return;}
    if(id===3){b.strike=.38;b.lock=.38;}
    if(id===0||burst){
      b.energy=Math.min(100,b.energy+(burst?-40:4));
      if(burst)b.lock=.55;
      b.reload=.17;b.kick=burst ? .3 : .08;
    }
    if(!flight.shoot(b)){
      b.counter=0;b.streak=0;
      duelHud();return;
    }
    dealDamage(b,id===3?66:burst?42:4,burst,b.focusDrone);
  }
  duelHud();
}

function dealDamage(b,base,burst,drone) {
    if(b.finale)return;
    b.streak++;
    b.best = Math.max(b.streak,b.best);
    const weak=!drone && burst && b.exposed>0;
    const bonus=(b.counter>0?2:1)*(weak?2:1);
    const damage=(base+state.heavySlots.length+Math.min(3,Math.floor(b.streak/12)))*bonus;
    if(drone){
      b.drone.hp=Math.max(0,b.drone.hp-damage);
      impact('−'+damage,'#beast',burst);
      b.counter=0;
      if(!b.drone.hp){
        b.focusDrone=false;b.lastTarget=null;b.debris.copy(b.drone.pos);b.blast=.62;
        report(b,'VESPER 撃破',96);
      }
      return;
    }
    b.enemyHp=Math.max(0,b.enemyHp-damage);
    b.sparkDuration=burst ? .36 : .13;
    b.sparks=b.sparkDuration;
    if (!b.exposed) {
      b.fracture+=burst?21:4;
      if (b.fracture>=100) {
        report(b,"装甲破壊　重砲 ×2",1250);
        b.fracture=0;
        b.exposed=BREAK_TIME;
        b.energy=Math.min(100,b.energy+40);
        b.lock=0;
      }
    }
    const label=weak ? '弱点 ' : b.counter>0 ? '反撃 ' : '';
    impact(label+'−'+damage,'#beast',burst);
    b.counter=0;
    if (!b.enemyHp) {
      b.finale=1.2;
      report(b,'炉心停止　目標撃破',76);
      b.shots=[];
      b.wave=null;
      b.beam=0;
      b.free=false;
      b.focusDrone=false;
      clearControls();
      duelHud();
    }
}

function takeHit(damage,source=state.battle.core) {
  const b = state.battle;
  if (b.grace>0) return;
  const defended = b.guard>0 || b.dash>0;
  const hit = b.dash>0 ? 0 : b.guard>0 ? 3 : damage;
  if (defended) {
    if (b.guard>0) b.energy = Math.min(100,b.energy+20);
    b.counter = 2.5;
    b.lock = 0;
  } else b.streak = 0;
  b.grace = 0.5;
  const p=positionOf(b);
  b.bearing=Math.atan2(source.x-p.x,p.z-source.z);
  b.alert=.95;
  if(b.guard){
    b.shield=Math.max(0,b.shield-damage);
    b.shieldWait=4;
    if(!b.shield){b.guard=0;report(b,'シールド破損',112);}
  }
  const facing=b.free?b.yaw:b.angle;
  const attack=source.clone().sub(p);
  const flank=attack.dot(radial(facing+Math.PI/2));
  const section=source.y>p.y+14?0:source.y<p.y-4?(flank>0?4:5):
    attack.dot(radial(facing))>0?6:Math.abs(flank)>6?(flank>0?2:3):1;
  b.damage[section]+=hit;
  if(hit)report(b,PARTS[section].label+' 被弾 −'+hit,138);
  const critical=b.hp>b.maxHp*.3 && b.hp-hit<=b.maxHp*.3;
  b.hp = Math.max(0,b.hp-hit);
  if(critical)report(b,'重大損傷　耐久30%以下',1280);
  else if(hit)cue(92,.16,'sawtooth');
  b.hitFlash=defended?0:.33;
  impact(b.dash?'回避成功':b.guard?'防御 −3':'−'+hit,'#pilot');
}

// Keep the pilot in world space while the lock-on origin moves.
const BREAK_TIME=3;
const WAVE_SPEED=42;
const WAVE_HEIGHT=floorAlt+8;
const rushTurn = b => b.turns%5===1;
const waveTurn = b => b.turns%5===2;
const warningTime = b => waveTurn(b) ? 1.45 : rushTurn(b) ? 1.25 : .85;

function advanceWave(b,pilot,dt) {
  const wave=b.wave;
  if(!wave) return;
  wave.radius+=WAVE_SPEED*dt;
  const range=Math.hypot(pilot.x-wave.x,pilot.z-wave.z);
  if(!wave.passed && wave.radius>=range) {
    wave.passed=true;
    if(pilot.y<WAVE_HEIGHT) takeHit(27);
    else impact('飛び越え成功','#pilot');
  }
  if(wave.radius>136) b.wave=null;
}
function moveBeast(b,pilot,dt) {
  const ai=b.monster;
  const rage=b.enemyHp<b.maxEnemy/2;
  const old=b.core.clone();
  let facing=b.angle;
  if (ai.rush>0) {
    facing=ai.heading;
    b.core.addScaledVector(radial(facing),Math.min(ai.rush,dt*(rage?46:39)));
    ai.rush=Math.max(0,ai.rush-dt*(rage?46:39));
  } else if (ai.recover>0) {
    ai.recover=Math.max(0,ai.recover-dt);
  } else if (b.next>warningTime(b) && !b.beam && !waveTurn(b)) {
    const speed=(rage?8.4:5.8)*dt;
    const side=Math.floor(b.turns/2)%2 ? -1 : 1;
    const advance=clamp((b.range-29)/10,-.85,1);
    b.core.addScaledVector(radial(b.angle),advance*speed)
      .addScaledVector(radial(b.angle+Math.PI/2),side*speed*(1-.6*Math.abs(advance)));
  } else {
    facing=ai.heading;
  }
  // Leave space for the pilot between the boss and the outer boundary.
  const radius=Math.hypot(b.core.x,b.core.z);
  if (radius>55) { b.core.x*=55/radius; b.core.z*=55/radius; }
  const gap=pilot.clone().sub(b.core).setY(0);
  const distance=gap.length();
  if (ai.charging) {
    const forward=gap.dot(radial(ai.heading));
    const across=Math.abs(gap.dot(radial(ai.heading+Math.PI/2)));
    const contact=forward>=0 && forward<21 && across<10;
    if (contact && pilot.y<24) takeHit(32);
    if (contact || distance<15 || ai.rush===0 || radius>55) {
      ai.rush=0;
      ai.charging=false;
      ai.recover=1.1;
    }
  }
  if (distance<15) b.core.copy(old);
  const delta=b.core.clone().sub(old);
  ai.stride+=delta.length()*.48;
  ai.motion+=(Math.min(1,delta.length()/(dt*4))-ai.motion)*Math.min(1,dt*10);
  ai.side=delta.dot(radial(facing+Math.PI/2))/(dt*9);
  const turn=facing-ai.yaw;
  ai.yaw+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-dt*3,dt*3);
  const relative=pilot.clone().sub(b.core);
  b.angle=Math.atan2(relative.x,relative.z);
  b.range=Math.hypot(relative.x,relative.z);
}

function fireEnemy() {
  const b=state.battle;
  const directions=paths(b);
  if (rushTurn(b)) {
    b.monster.rush=clamp(b.aim.distanceTo(b.core)-10,6,41);
    b.monster.charging=true;
    report(b,'突進　側方へ回避',185);
  } else if (waveTurn(b)) {
    b.wave={x:b.core.x,z:b.core.z,radius:0,passed:false};
  } else if (b.turns%5===4) {
    b.beam=.19;
    b.laser=directions[0];
    const pilot=positionOf(b);
    const ray=new THREE.Ray(b.core,b.laser);
    if(ray.distanceToPoint(pilot)<3.3 && !cityRay(b.blocks,b.core,ray.closestPointToPoint(pilot,V()))) takeHit(36);
  } else {
    for (const dir of directions) b.shots.push({pos:b.core.clone(),dir});
  }
  b.turns++;
  b.next=b.enemyHp<b.maxEnemy/2?1.55:2.15;
}

function advanceDuel(dt) {
  const b = state.battle;
  if (state.view !== 'combat' || b.paused) return;
  if(b.finale>0) {
    b.reload=0;
    b.finale=Math.max(0,b.finale-dt);
    if(!b.finale) finishDuel(true);
    return;
  }
  b.timer -= dt;
  if (b.timer<=0) return finishDuel(false);
  for (const key of ['reload','lock','guard','dash','cool','counter','grace','beam','kick','sparks','hitFlash','exposed']) b[key]=Math.max(0,b[key]-dt);
  const previous=positionOf(b);
  const pilot=stepPilot(b,dt);
  const offset=pilot.clone().sub(b.core).setY(0);
  if(offset.length()<15) pilot.copy(b.core).add(offset.setLength(15)).setY(b.alt);
  const r=Math.hypot(pilot.x,pilot.z);
  if(r>75) { pilot.x*=75/r; pilot.z*=75/r; }
  resolveCity(b,pilot,previous);
  b.speed=previous.distanceTo(pilot)/dt;
  if(b.jumping && b.alt<=floorAlt+b.roof)b.jumping=false;
  moveBeast(b,pilot,dt);
  stepSystems(b,dt);
  if(b.finale)return;
  crushBlocks(b,dt);
  if (!b.monster.charging && b.monster.recover<=0) {
    if (b.next>warningTime(b)) {
      b.aim=pilot.clone();
      b.monster.heading=b.angle;
    }
    b.next-=dt;
    if (b.next<=0) fireEnemy();
  }
  advanceWave(b,pilot,dt);
  b.shots=b.shots.filter(shot=>{
    const last=shot.pos.clone();
    shot.pos.addScaledVector(shot.dir,dt*46);
    if(cityRay(b.blocks,last,shot.pos)) return false;
    const contact=pilot.distanceTo(shot.pos)<2.8;
    if(contact) takeHit(23,last);
    return !contact && shot.pos.length()<105 && shot.pos.y>0;
  });
  if (!b.hp) return finishDuel(false);
  if ((keys.has('q') || firePointer!==null) && !b.reload && !b.loading[b.gear] && !b.hot) duelMove('attack');
  if (state.view !== 'combat') return;
  b.hud -= dt;
  if (b.hud<=0) { duelHud(); b.hud=0.06; }
}
function finishDuel(won) {
  const b = state.battle;
  const story = b.mode === 'story';
  state.result = { won, mode:b.mode, coins:won && story ? 600 : 0, xp:won ? (story ? 20 : 8) : 0,
    grade:won ? (b.hp === b.maxHp ? 'S' : b.hp >= b.maxHp/2 ? 'A' : 'B') : 'D' };
  state.coins += state.result.coins;
  state.xp += state.result.xp;
  if (state.xp >= 100) { state.rank++; state.xp -= 100; }
  if (story && won) { state.damage.rightArm = true; state.selectedSlot = 'rightArm'; }
  clearControls();
  b.shots = [];
  cue(won?920:142,.52,'triangle');
  state.view = 'result';
  renderView();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.view === 'combat' && !state.battle.finale) { clearControls(); state.battle.paused = true; duelHud(); }
});

