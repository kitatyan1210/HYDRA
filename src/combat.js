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
  if (b.overheat) {
    b.alt = Math.max(floorAlt,b.alt-22*dt);
  } else {
    b.alt = clamp(b.alt+lift*step,floorAlt,34);
    if (b.alt>floorAlt) b.fuel = Math.max(0,b.fuel-20*dt);
    if (!b.fuel) b.overheat=true;
  }
  if (b.alt===floorAlt && !b.dash) {
    b.fuel = Math.min(b.engine.capacity,b.fuel+dt*b.engine.regen);
    if (b.fuel===b.engine.capacity) b.overheat=false;
  }
}

function newDuel(mode) {
  const story = mode === 'story';
  const maxHp = 100 + state.heavySlots.length * 3;
  const maxEnemy = story ? 880 : 520;
  const engine = engines[Number(state.heavySlots.includes("engine"))];
  return { engine, fuel:engine.capacity, overheat:false, mode, maxHp, hp:maxHp, maxEnemy, enemyHp:maxEnemy, energy:60, timer:60,
    free:false, zoom:1, yaw:0, pitch:0, focus:38,
    next:2.4, turns:0, lock:0, reload:0, guard:0, dash:0, cool:0, grace:0, hud:0,
    range:38, angle:0, alt:floorAlt, aim:V(0,floorAlt,38), shots:[], beam:0, counter:0, streak:0, best:0, paused:false };
}

function renderBattle() {
  const b = state.battle;
  return `<section class="arena ${navigator.maxTouchPoints ? 'touch-pilot' : ''}">
    <header><button data-action="pause" aria-label="一時停止">Ⅱ</button>
      <b>${b.mode === 'story' ? '01　平原迎撃' : '07　模擬戦闘'}</b>
      <strong id="clock"></strong>
      <button id="view-distance" title="カメラ距離を変更"></button>
      <button id="camera-mode" title="ロックオン切替 (C)"></button><button data-action="retreat">撤退</button>
    </header>
    <div class="duel-hud">
      <div>HYDRA <b id="life"></b><progress id="armor"></progress></div>
      <div>ORE-EATER <b id="foe"></b><progress id="shell"></progress></div>
    </div>
    <div class="duel-field"><canvas id="flight"></canvas>
      <div class="flight-info"></div><i class="lock-on"></i><i id="bearing" hidden>➤</i>
      <div id="stick"><i></i></div>
      <div class="altitude"><button data-lift="r">▲ 上昇<kbd> R</kbd></button><button data-lift="f">▼ 降下<kbd> F</kbd></button></div>
      <div id="signal"></div>
    </div>
    <footer><div class="charge"><b id="energy"></b><progress id="capacitor"></progress><b id="fuel-label"></b><progress id="fuel"></progress><span id="chain"></span></div>
      <div class="moves">${moves.map(([action,key,label,cost]) => `<button data-action="${action}"><kbd>${key}</kbd>${label}<small>${cost}</small></button>`).join('')}</div>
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
  $('.flight-info').textContent = `高度 ${Math.round(b.alt-3.6)} m　距離 ${Math.round(positionOf(b).distanceTo(core))} m`;
  meter('#fuel',b.fuel,b.engine.capacity);
  $('#fuel-label').textContent = (b.overheat ? (b.alt>floorAlt ? '強制降下' : '再充填') : 'BT') + ' ' + Math.floor(b.fuel);
  $('.arena').classList.toggle('depleted',b.overheat);
  $('.arena').classList.toggle('free-view',b.free);
  $('#camera-mode').textContent=b.free?'敵をロック':'自由視点';
  $('#view-distance').textContent=b.zoom>1.1?'遠景':b.zoom<.95?'近景':'標準';
  const warning = b.next <= 0.85;
  const signal = $('#signal');
  signal.classList.toggle('danger',warning);
  signal.textContent = b.guard ? '防御中' : b.dash ? '無敵ダッシュ' :
    warning ? ['狙撃','散弾','レーザー'][b.turns%3] + '　' + b.next.toFixed(1) + '秒　射線から離脱！' :
    b.counter ? '反撃チャンス　次の一撃 ×2' : b.overheat ? 'ブースト停止　着地後に満充填で復帰' :
    b.alt>floorAlt ? '着地でブースト回復' :
    b.free ? (navigator.maxTouchPoints ? '右スワイプで視点操作' : document.pointerLockElement ? '自由視点　C で再ロック' : '中ボタンでドラッグ ／ C で再ロック') :
    navigator.maxTouchPoints ? '右スワイプで自由視点' : 'C 自由視点 ／ ホイールで距離変更';
  $('#timeout').hidden = !b.paused;
  document.querySelectorAll('.moves button').forEach(btn => {
    const id = btn.dataset.action;
    btn.disabled = b.paused || (id==='burst' && (b.energy<40 || b.lock>0 || b.guard>0 || b.dash>0)) ||
      (id==='guard' && b.cool>0) || (id==='boost' && (b.cool>0 || b.overheat || b.fuel<25));
  });
}

const keys = new Set();
let drag = null;
let firePointer = null;
const clamp = (n,min,max) => Math.max(min, Math.min(max,n));

let lookPointer = null;
function toggleLock(capture = false) {
  const b=state.battle;
  if (!flight || b.paused) return;
  b.free=!b.free;
  lookPointer=null;
  if (b.free) {
    b.yaw=b.angle;
    b.pitch=Math.atan2(b.alt-core.y,b.range);
    b.focus=positionOf(b).distanceTo(core);
    if (capture) {
      // Mouse capture is optional. Middle drag also works in embedded browsers.
      try { $('#flight').requestPointerLock?.()?.catch(()=>{}); } catch {}
    }
  } else if (document.pointerLockElement) document.exitPointerLock();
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
    if(state.view==='combat' && state.battle.free && !state.battle.paused && flight) duelMove('pause');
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
  bindCamera(field);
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
  el.style.left=hit?'26%':'54%';
  el.style.top=hit?'65%':'42%';
  el.style.color=hit?'#ff805c':heavy?'#ffdf77':'white';
  $('.duel-field').append(el);
  el.animate([{opacity:1},{opacity:0,transform:'translateY(-35px)'}],550).onfinish=()=>el.remove();
}

function duelMove(action) {
  const b = state.battle;
  if (state.view !== 'combat' || !flight) return;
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
    if (b.cool>0) return;
    b.guard = 0.75;
    b.cool = 1.45;
  } else if (action === 'boost') {
    if (b.cool>0 || b.overheat || b.fuel<25) return;
    [b.dx,b.dy,b.dz] = direction();
    if (!b.dx && !b.dy && !b.dz) b.dx = 1;
    b.dash = 0.32;
    b.cool = 0.85;
    b.fuel -= 25;
    if (!b.fuel) b.overheat=true;
  } else {
    const burst = action === 'burst';
    if (b.lock>0 || (burst && b.energy<40) || (!burst && b.reload>0)) return;
    b.energy = Math.min(100,b.energy + (burst ? -40 : 4));
    if (burst) b.lock = 0.55;
    b.reload = 0.17;
    if (!flight.shoot(b)) {
      b.counter=0;
      b.streak=0;
      duelHud();
      return;
    }
    b.streak++;
    b.best = Math.max(b.streak,b.best);
    const damage = ((burst ? 42 : 4) + state.heavySlots.length + Math.min(3,Math.floor(b.streak/12))) * (b.counter > 0 ? 2 : 1);
    b.enemyHp = Math.max(0,b.enemyHp - damage);
    impact((b.counter > 0 ? '反撃 ' : '') + '−' + damage,'#beast',burst);
    b.counter = 0;
    if (!b.enemyHp) return finishDuel(true);
  }
  duelHud();
}

function takeHit(damage) {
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
  b.hp = Math.max(0,b.hp-hit);
  impact(hit ? '−'+hit : '回避！','#pilot');
}

function fireEnemy() {
  const b=state.battle;
  const directions=paths(b);
  if (b.turns%3===2) {
    b.beam=.19;
    b.laser=directions[0];
    if (new THREE.Ray(core,b.laser).distanceToPoint(positionOf(b))<3.3) takeHit(36);
  } else {
    for (const dir of directions) b.shots.push({pos:core.clone(),dir});
  }
  b.turns++;
  b.next=b.enemyHp<b.maxEnemy/2?1.55:2.15;
}

function advanceDuel(dt) {
  const b = state.battle;
  if (state.view !== 'combat' || b.paused) return;
  b.timer -= dt;
  if (b.timer<=0) return finishDuel(false);
  for (const key of ['reload','lock','guard','dash','cool','counter','grace','beam']) b[key]=Math.max(0,b[key]-dt);
  const [x,y,z] = b.dash ? [b.dx,b.dy,b.dz] : direction();
  const step = dt*(b.dash ? b.engine.speed : 17)/Math.max(1, Math.hypot(x,y,z));
  if (b.free) {
    const p=positionOf(b).addScaledVector(radial(b.yaw),y*step)
      .addScaledVector(radial(b.yaw+Math.PI/2),x*step);
    b.angle=Math.atan2(p.x,p.z);
    b.range=clamp(Math.hypot(p.x,p.z),15,75);
  } else {
    b.angle += x*step/b.range;
    b.range = clamp(b.range + y*step,15,75);
  }
  advanceBoost(b,dt,z,step);
  const pilot=positionOf(b);
  if (b.next>.85) b.aim=pilot;
  b.next -= dt;
  if (b.next<=0) fireEnemy();
  b.shots=b.shots.filter(shot=>{
    shot.pos.addScaledVector(shot.dir,dt*46);
    const contact=pilot.distanceTo(shot.pos)<2.8;
    if(contact) takeHit(23);
    return !contact && shot.pos.length()<105 && shot.pos.y>0;
  });
  if (!b.hp) return finishDuel(false);
  if ((keys.has('q') || firePointer!==null) && !b.reload) duelMove('attack');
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
  state.view = 'result';
  renderView();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.view === 'combat') { clearControls(); state.battle.paused = true; duelHud(); }
});

