const commands=[['target','T','目標'],['cycle','Z','武装'],['missile','M','誘導弾'],['melee','V','格闘'],['jump','J','跳躍'],['reload','X','装填'],['sprint','Shift','加速']];
// Front view, keyed to the same slots as the hangar.
const hullOutline={
  head:'M23 2H37V12L30 15 23 12Z',chest:'M16 15L30 18 44 15 39 40H21Z',
  rightArm:'M1 16L14 13 17 26 11 29 12 45 2 47Z',leftArm:'M59 16L46 13 43 26 49 29 48 45 58 47Z',
  rightLeg:'M18 42H29L27 74H12L16 65Z',leftLeg:'M42 42H31L33 74H48L44 65Z',
  engine:'M30 21L37 28 30 35 23 28Z'
};
function telemetryMarkup(){
  return `<div class="instruments">
    <span id="contact"></span><div id="azimuth"></div><span id="incoming">▲</span>
    <div class="scope"><canvas width="260" height="260" id="radar"></canvas><div id="speed"></div></div>
    <aside class="diagnostics"><div class="condition"><svg viewBox="0 0 60 76" aria-label="部位損傷">${PARTS.map(p=>`<path d="${hullOutline[p.slot]}"/>`).join('')}</svg><div id="hull"></div></div><div id="events"></div></aside>
    <div id="magazines"></div></div>
    <nav class="commands">${commands.map(([key,k,name])=>`<button data-command="${key}"><kbd>${k}</kbd>${name}</button>`).join('')}
    <button id="intel"><span>計器</span><b>操作</b></button></nav>`;
}
function bindInstruments(){
  $('#intel').onclick=()=>$('.arena').classList.toggle('expanded');
  document.querySelectorAll('[data-command]').forEach(btn=>{
    const action=btn.dataset.command;
    if(action==='sprint'){
      btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add('shift');};
      btn.onlostpointercapture=()=>keys.delete('shift');
    }else btn.onclick=()=>specialAction(action);
  });
}
const degrees=angle=>(Math.round(angle*180/Math.PI)%360+360)%360;
function radar(b,p){
  const c=$('#radar').getContext('2d');
  c.clearRect(0,0,260,260);
  c.save();c.translate(130,130);
  c.strokeStyle='#6cdef980';c.lineWidth=2;
  for(const r of [40,80,124]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
  c.clip();
  c.fillStyle='#6feaff24';c.beginPath();c.moveTo(0,0);c.lineTo(-74,-120);c.lineTo(74,-120);c.fill();
  c.rotate(-(b.heading||0));
  c.fillStyle='#7facc759';
  for(const a of b.blocks)if(!a.broken)c.fillRect((a.x-p.x-a.w/2)*1.55,(a.z-p.z-a.d/2)*1.55,a.w*1.55,a.d*1.55);
  function dot(pos,col,r,selected){
    const x=pos.x-p.x,z=pos.z-p.z,k=Math.min(1.55,108/Math.max(1,Math.hypot(x,z)));
    c.fillStyle=col;c.beginPath();c.arc(x*k,z*k,r,0,Math.PI*2);c.fill();
    if(selected){c.strokeStyle='#fff';c.strokeRect(x*k-13,z*k-13,26,26);}
  }
  dot(p,'#70eeff',6);
  dot(b.core,'#ff5548',9,!b.focusDrone&&!b.free);
  if(b.drone.hp)dot(b.drone.pos,'#ffc55b',6,b.focusDrone&&!b.free);
  for(const m of b.missiles)if(m.life>0)dot(m.pos,m.hostile?'#ff714d':'#aaffff',4);
  for(const shot of b.shots)dot(shot.pos,'#ff9060',3);
  c.restore();
}
function telemetry(b) {
  const p=positionOf(b),goal=activeTarget(b),heading=b.heading||0;
  radar(b,p);
  const sight=$('.lock-on'), gun=armory[b.gear], reload=b.loading[b.gear];
  const magazine=reload ? 1-reload/gun.load : gun.cap ? b.ammo[b.gear]/gun.cap : 1;
  $('#guard-arc').style.strokeDasharray=100*b.shield/b.shieldMax+' 100';
  $('#guard-arc').style.stroke=b.shield<12?'#ff774d':'#6bfff6';
  $('#load-arc').style.strokeDasharray=100*clamp(magazine,0,1)+' 100';
  $('#load-arc').style.stroke=reload?'#ffb74e':'#d2f6ff';
  $('#load-arc').style.visibility=gun.cap||reload?'visible':'hidden';
  const lock=b.free?'free':b.focusDrone?'air':'land';
  if(sight.dataset.lock!==lock){
    sight.dataset.lock=lock;
    if(!b.free&&state.shake!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      sight.firstElementChild.animate([{scale:1.72,opacity:.2},{scale:1,opacity:1}],{duration:320,easing:'ease-out'});
    }
  }
  const targetHp=b.focusDrone?b.drone.hp:b.enemyHp;
  const max=b.focusDrone?b.drone.max:b.maxEnemy;
  const missile=b.missiles.find(m=>m.life>0&&m.hostile);
  const threat=missile||b.monster.charging||b.next<warningTime(b)?'危険':b.enemyHp<b.maxEnemy/2?'高':'通常';
  $('#shell').max=max;$('#shell').value=targetHp;
  $('#foe').textContent=targetHp+' / '+max;
  $('#hostile').textContent=(b.focusDrone?'VESPER':'ORE-EATER')+'　'+Math.round(selectedDistance(b))+' m';
  $('.fracture').hidden=b.focusDrone;
  const v=b.targetVelocity;
  const course=Math.hypot(v.x,v.z)>.25?degrees(Math.atan2(v.x,-v.z))+'°':'静止';
  $('#track').textContent=(b.free?'FREE':'LOCK')+'　脅威 '+threat+'　針路 '+course;
  $('#track').classList.toggle('urgent',threat==='危険');
  $('#azimuth').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees(heading)/45)%8]+'   '+String(degrees(heading)).padStart(3,'0')+'°';
  $('#speed').textContent=Math.round(b.speed*3.6)+' km/h';
  $('#shield-read').textContent='SH '+Math.ceil(b.shield)+' / '+b.shieldMax+'　'+(b.hot?'過熱 ':'CORE ')+Math.floor(b.temperature)+'°C';
  $('#shield-read').classList.toggle('urgent',b.hot||!b.shield);
  document.querySelectorAll('.condition path').forEach((node,i)=>{
    node.style.fill=b.damage[i]>=b.maxHp*.15?'#ff5140':b.damage[i]?'#ffb34a':'#74dcff66';
  });
  $('#hull').innerHTML=b.damage.map((loss,i)=>`<span class="${loss?'urgent':''}">${PARTS[i].label} ${loss?'−'+loss:'正常'}</span>`).join('');
  $('#events').innerHTML=b.logs.map(e=>`<div>${fmtTime(Math.floor(60-e.time))}　${e.text}</div>`).join('');
  $('#magazines').innerHTML=armory.map((a,i)=>`<span class="${b.gear===i?'armed':''}">${a.name}　${b.loading[i]?b.loading[i].toFixed(1)+'s':a.cap?b.ammo[i]+'/'+a.cap:'可'}</span>`).join('');
  $('#primary-name').textContent=armory[b.gear].name;
  $('#primary-name').nextElementSibling.textContent=['長押し','EN −40','誘導','近距離'][b.gear];
  $('.commands [data-command="sprint"]').classList.toggle('armed',b.boosting);
  $('.arena').classList.toggle('critical',b.hp<=b.maxHp*.3);
  const incoming=$('#incoming');
  incoming.hidden=!missile&&!b.alert;
  const direction=missile?Math.atan2(missile.pos.x-p.x,p.z-missile.pos.z):b.bearing;
  incoming.style.transform='rotate('+(direction-heading)+'rad) translateY(-9vh)';
  if(!b.finale && b.timer>59.2){
    $('#signal').textContent=b.timer>59.55?'SYSTEM ONLINE　走査中':'捕捉完了　敵影 2';
  }
  if(!b.finale && (missile||b.hot)){
    $('#signal').textContent=missile?'誘導弾接近　'+Math.ceil(p.distanceTo(missile.pos))+' m':'過熱　冷却中';
    $('#signal').classList.add('danger');
  }
}

