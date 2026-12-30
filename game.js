'use strict';
let game,selected=null,buy=null,drag=null,hover=null,modal='',speed=1,notification,tip=null;
const coin='<img class="coin" src="assets/i0.webp" alt="金币">';
const music=$('music');
let musicOn=true,soundOn=true,started=false,ac,noise;
music.volume=.26;
function audioStatus(){
  if(started&&musicOn&&!document.hidden&&(!modal||modal==='pick'))music.play().catch(()=>{});
  else music.pause();
}
function unlock(){
  if(!started){
    started=true;audioStatus();
    if(!window.AudioContext)return;
    ac=new AudioContext();
    noise=ac.createBuffer(1,ac.sampleRate*.75,ac.sampleRate);
    const a=noise.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=rand()*2-1;
  }
  if(ac?.state==='suspended')ac.resume();
}
// Short non-musical UI and combat sounds.
function tone(hz,end,len,vol,wave='sine'){
  if(!ac||!soundOn)return; if(game?.r)vol*=Sea.data().effects;if(!vol)return;
  const t=ac.currentTime,gain=ac.createGain();
  let src;
  if(wave==='noise'){
    src=ac.createBufferSource();src.buffer=noise;
    const filter=ac.createBiquadFilter();filter.type='lowpass';
    filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(end,t+len);
    src.connect(filter);filter.connect(gain);
  }else{
    src=ac.createOscillator();src.type=wave;
    src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+len);
    src.connect(gain);
  }
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);gain.connect(ac.destination);
  src.start();src.stop(t+len);
}
// Bound simultaneous transients when several towers hit the same target or
// when a single display frame contains several accelerated simulation ticks.
const lastSound={};
function accent(id,gap,play){
  if(!soundOn||!ac||ac.currentTime-(lastSound[id]??-1)<gap)return;
  lastSound[id]=ac.currentTime;
  play();
}
function fireSound(type,key){
  accent('fire'+type,.055,()=>{
    if(type===0){
      tone(key==='salvo'?205:148,36,.23,.145);
      tone(2300,105,.17,.22,'noise');
    }else if(type===1){
      tone(3900,1100,.27,.085,'noise');tone(1640,3380,.29,.028);
    }else if(type===2){
      tone(4300,470,.095,.09,'noise');tone(540,170,.065,.04,'triangle');
    }else{
      tone(7800,130,.29,.14,'noise');tone(950,65,.105,.041,'sawtooth');
    }
  });
}
function impactSound(type,key){
  accent('impact'+type,.07,()=>{
    if(type===0){
      tone(key==='gravity'?84:123,32,.35,.175);
      tone(1500,62,.31,.23,'noise');
    }else{
      tone(1700,190,.08,.095,'noise');tone(260,88,.1,.07,'triangle');
    }
  });
}
const click=()=>tone(580,310,.11,.1);
function notify(msg,time=1900){
  clearTimeout(notification);
  $('notify').hidden=!msg;$('notify').textContent=msg;
  if(msg&&time)notification=setTimeout(()=>{$('notify').hidden=true},time);
}
function lightning(points,key){
  const bolt=[points[0]];
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i];
    for(let j=1;j<8;j++)bolt.push({x:p.x+(q.x-p.x)*j/8+rand()*26-13,y:p.y+(q.y-p.y)*j/8+rand()*26-13});
    bolt.push(q)
  }
  const color=key==='prism'?'#ff269b':key==='hammer'?'#ffbd17':'#ac46ff';
  effect('light',points[0],.23,{points:key==='prism'?points:bolt,color,ends:points.slice(1),prism:key==='prism'});
}
function onEvent(name,p,v,detail){
  if(game.r&&Sea.event(name,p,v))return;
  warEvent(name,p,v,detail);
  if(name==='start'&&game.mate)entrance();
  if(['start','clear','end','gift'].includes(name)&&!game.r)logProgress(name,p);
  if(['undertow','warp','seal','healer','mend','crack','boltRun'].includes(name)){abyssEvent(name,p,v);return}
  if(name==='ground'||name==='thunder'){stormEvent(name,p,v);return}
  if(name==='duet'||name==='pulse')return duetEvent(name,p,v);
  if(name==='flagship')return fleetEffects(p,v);
  if(name==='treasure'){discover(p,v);return}
  if(name==='resonate'){resonate(p);return}
  if(name==='relic'){relicEffect(p,v);return}
  if(name==='hit'){
    hitFeedback(p,v,detail);
  }else if(name==='vent'){
    const wet=v==='wet';
    particles(p,wet?'#96fcff':'#ffbd24',6,80);
  }else if(name==='cast'){
    tone(p.kind===6?238:103,690,.65,.085,'triangle');
    if(!drag&&selected===null)notify('');
  }else if(name==='rush'){
    tone(360,3600,.63,.34,'noise');
    effect('shockwave',p,.38,{radius:114,color:'#52ffff'});
  }else if(name==='disrupt'){
    particles(p,'#96fdff',14,170);
    effect('label',{x:p.x,y:p.y-96},.96,{str:'打断！',color:'#97ffff'});
    tone(800,140,.26,.15,'triangle');
    notify('首领技能已打断，趁机集火！',1200);
  }else if(name==='enrage'){
    particles(p,'#ffad2a',18,230);punch(6);
    effect('shockwave',p,.51,{radius:133,color:'#ff671c'});
    tone(138,43,.58,.15,'triangle');
    notify('蟹皇狂暴！熔甲脱落，下次锁定两座塔台',1700);
  }else if(name==='meteor'){
    explosion(p,'lava',85);impactSound(0,'lava');
  }else if(name==='boss'){
    effect('shockwave',p,.63,{radius:161,color:p.kind===7?'#ff8c36':'#60eaff'});
    if(p.kind===7)debris(p,'fire','#ffa912',17,152);
    else debris(p,'ice','#53ceff',17,152);
    punch(6);
    tone(108,34,.71,.17,'triangle');tone(1100,88,.68,.3,'noise');
  }else if(name==='reaction'){
    const r=reactions[v],area=v==='ignite'||v==='shatter';
    if(area){
      punch(4.7,.034);
      accent(v,.15,()=>tone(v==='shatter'?7600:760,v==='shatter'?1600:60,.29,.18,'noise'));
      if(!fx.some(f=>f.type==='shockwave'&&f.color===r.color&&f.time<.1&&dist(f,p)<90)){
        effect('shockwave',p,.35,{radius:v==='ignite'?120:114,color:r.color});
        debris(p,v==='shatter'?'ice':'acid',v==='shatter'?'#5deaff':'#e0ff27',13,114);
      }
    }else particles(p,r.color,3,130);
    // Nearby hits still count individually, while sharing a single floating caption.
    if(fx.some(f=>f.type==='combo'&&f.str===r.name&&Math.hypot(f.baseX-p.x,f.baseY-p.y)<240))return;
    caption('combo',p,{str:r.name,color:r.color,baseX:p.x,baseY:p.y});
    accent('reaction',.11,()=>tone(area?520:1140,area?120:1790,.18,.035));
  }else if(name==='evolve'){
    particles(p,'#fff27e',32,205);
    effect('ring',p,.64,{radius:137,color:'#ffcc21'});
    effect('ring',p,.94,{radius:112,color:towers[v.type].color});
    tone(250,1720,.47,.13);
  }else if(name==='hail'){
    effect('hail',p,.29);particles(p,'#99ffff',6);
  }else if(name==='pull'){
    effect('pull',p,.28,{to:{x:v.x,y:v.y}});
  }else if(name==='zap'){
    particles(p,'#7affff',19,200);
    effect('ring',p,.24,{color:'#3adaff',radius:62});
    tone(4500,80,.29,.19,'noise');
  }else if(name==='fire'){
    const {key,angle,port}=detail;
    if(key==='volley'&&port)return;
    fireSound(v,key);
    if(!reduced&&angle!=null&&key!=='plague'){
      const color=key==='gravity'?'#bd5fff':v===0?'#ffaf18':'#acff12';
      effect('muzzle',p,.135,{angle,color,r:v===2?15:key==='salvo'?22:30});
    }
  }else if(name==='impact'){
    const {key,radius}=detail;if(p.z)p=War.point(p);
    impactSound(v,key);
    if(v===0)explosion(p,key,radius);
    else{
      if(radius)effect('shockwave',p,.29,{radius,color:'#9dfc20'});
      debris(p,'acid','#acff16',radius?14:5,radius||47);
    }
  }else if(name==='ice'){
    effect('ring',p,.52,{color:detail==='tide'?'#0aa4ff':'#73f9ff',radius:v});
    debris(p,'ice','#5ae9ff',16,v);
  }else if(name==='electric'){
    lightning(p,v);
    if(v==='hammer'||v==='prism')punch(2.3);
  }else if(name==='kill'){
    const boss=bossKind(p.kind);
    if(!reduced&&p.kind<13)effect('fall',{x:p.x,y:p.y-p.size*.43},boss?.91:.45,
      {kind:p.kind,w:p.size,sign:p.id%2?1:-1});
    const loot=!boss&&fx.find(f=>f.type==='loot'&&!f.boss&&f.time<.12&&
      Math.hypot(f.x-p.x,f.y-p.y+p.size*.39)<90);
    if(loot)loot.pay+=p.pay;
    else effect('loot',{x:p.x,y:p.y-p.size*.39},boss?1.18:.74,{pay:p.pay,boss});
    if(boss){
      punch(8,.055);
      if(!reduced&&speed===1)slowTime=.62;
      effect('shockwave',p,.68,{radius:223,color:'#ffd348'});
      particles(p,'#ffde54',54,310);
      tone(152,26,.7,.23);tone(3400,58,.74,.36,'noise');
    }
    accent('coin',.09,()=>tone(800,1430,.13,.045));
  }else if(name==='leak'){
    punch(7);tone(230,42,.57,.18,'triangle');
    effect('label',{x:1550,y:322},1,{str:'-'+p.loss,color:'#ff6c4e'});
  }else if(name==='tide'){
    tone(p?310:1600,p?2100:220,.7,.29,'noise');
    if(game.wave===1&&!drag&&buy===null&&selected===null)
      notify(game.ship?(p?'内湾开放 · 快艇加速':'浅滩露出 · 登陆点西移'):game.stage===abyss?(p?'涨潮 · 月影道触发回流':'退潮 · 极光道触发回流'):game.stage.id==='caldera'?(p?'涨潮！新到路口的敌人转向北泉道':'退潮！新到路口的敌人转向南火道'):
        p?'涨潮封桥！新到路口的敌人绕山通行':'退潮开桥！敌人将从石桥抄近路',1500);
  }else if(name==='wave'){
    if(!reduced)effect('surge',{x:0,y:0},.9);
    punch(5);tone(290,5600,.74,.6,'noise');tone(136,46,.67,.19);
    if(!game.boss?.stun)notify('怒潮击退！潮湿敌人受到双倍雷伤',1450);
  }else if(name==='build'||name==='sell'){
    particles(p,'#ffe232',24,165);effect('ring',p,.5,{color:'#ffe75b',radius:97});tone(310,990,.24,.105);
  }else if(name==='start'){
    tone(125,63,.4,.21);
    const warnings={1:'低潮开桥！把防御塔拖到浮台上拦截敌人',2:'拖塔换防，在两座石台间架起电索！',3:'铁甲龟怕毒，试试毒弩配火炮引爆毒素',4:'点击 2 级塔，选择一种进化形态',6:'幽灵船长免疫冰晶减速',10:'深海霸主登岛！别让它靠近灯塔'};
    if(game.stage.id==='caldera')Object.assign(warnings,{
      1:'低潮走南火道，满潮走北泉道 · 浮台适合建雷暴塔',
      2:'蓝泉附加潮湿，火脉留下炮火印记，雷暴塔都能联动',
      5:'破浪鲸将来袭！蓄力时可用怒潮打断',
      10:'熔甲蟹皇来袭！用潮湿破甲，拖走被锁定的塔'
    });
    if(game.expedition||game.trial===12){
      const k=waveBoss(game.order);
      warnings[game.wave]=k>=0?beasts[k].name+' · '+beasts[k].tip:game.expedition.current.name+' · '+game.expedition.current.hazard;
    }else if(game.stage===abyss){
      const boss=bossAt(game.wave);
      warnings[game.wave]=game.wave%5===0?beasts[boss].name+'来袭 · '+beasts[boss].tip:
        game.wave===1?'无尽深渊 · 每 5 波迎战首领，点击漩涡打开星炉':
        '深渊第 '+game.wave+' 波　·　距'+beasts[boss].name+'来袭还有 '+(5-game.wave%5)+' 波';
    }
    if(game.ship)warnings[game.wave]=['','在浮台建鱼雷塔，拦截涨潮快艇','抢滩前击沉运输舰','雷击、转潮能迫使潜艇浮出','瀑布高地对空射程 +105','注意热气球投弹，及时换防','狮鹫俯冲时地炮可反击','飞艇破盾后自动坠落','点击炮塔切换攻击偏好','雷暴跨域连锁，声呐破潜','点选方舟部件集火 · 先舰炮后推进器'][game.wave];
    if(game.trial===22)warnings[game.wave]='下潜点亮三座遗迹 · 每座可用一次，附带探测 5 秒';
    const wind=game.voyage.wind;
    notify(wind?'第 '+game.wave+' 波 · '+winds[wind].join(' · '):warnings[game.wave]||'第 '+game.wave+' 波来袭',2100);
  }else if(name==='clear'){
    clearSelection();tone(455,1300,.43,.13);
    if(game.state==='pick')show('pick');
    else if(game.atSea)show('chart');
    else if(game.voyage.offer)openTreasure();
    else{
      const unlock=roster.find(r=>r.unlock===totalWaves());
      notify('守住第 '+(game.wave-1)+' 波 · +'+p+' 金币　'+income(game.payout)+(game.depth&&(game.wave-1)%5===0?'　星核 +1':unlock?'　解锁 '+unlock.name:game.team.some(h=>h.canSpec)?'　点头像选择专精':''),2900);
    }
  }else if(name==='end'){
    clearSelection();show(game.state);
    if(!reduced&&game.state==='won'){
      finale=game.ship&&fx.some(f=>f.kind===21)?2.75:fx.some(f=>f.type==='fall'&&bossKind(f.kind))?1.22:.58;
      $('overlay').hidden=true;
    }
    tone(370,game.life?1390:55,.68,.13);
  }else if(name==='gift')notify('已获得 · '+gifts[p].name);
  else onHeroEvent(name,p,v,detail);
}
function clearSelection(){
  thunderPick=null;marching=false;goal=null;
  buy=selected=drag=hover=null;hideTip();notify('');
  $('manage').hidden=true;
  document.querySelectorAll('.card').forEach(b=>b.classList.remove('selected'));
}
function chooseCard(i){
  const old=buy,slot=selected;
  clearSelection();
  if(game.gold<game.cost(i)){notify('还差 '+(game.cost(i)-game.gold)+' 金币');return}
  if(slot!==null&&!game.slots[slot]){
    game.build(slot,i);sync();return;
  }
  if(old===i)return;
  click();buy=i;
  $('deck').children[i].classList.add('selected');
  notify(towers[i].desc+'  ·  点击空石台建造',0);
}
function positionMenu(i){
  const p=game.pads[i],el=$('manage');
  el.style.left=Math.min(1440,Math.max(232,p.x))+'px';
  el.style.top=Math.min(frameH-el.offsetHeight-12,Math.max(14,oy+p.y*ys+(p.y<438?55:-el.offsetHeight-90)))+'px';
}
function manage(i){
  const t=game.slots[i],s=game.stats(t);
  const el=$('manage');
  el.innerHTML='<div class="tower-name"><img src="'+artURL(towerIcon(t))+'" alt=""><b>'+s.name+' · '+t.level+' 级</b></div>'+
  '<div class="tower-desc">'+s.desc+'</div><small>伤害 '+s.dmg+'　射程 '+s.range+'　间隔 '+s.delay.toFixed(2)+' 秒</small>'+
  '<div class="row"><button class="blue" id="sell">出售 '+coin+s.refund+'</button>'+
  (t.level<3?'<button class="gold" id="upgrade">'+(t.level===2?'进化':'升级')+' '+coin+s.price+'</button>':'<b>终阶 · '+s.role+'</b>')+'</div>';
  const pref=War.preference(t,s.key);
  el.innerHTML+='<button class="blue" id="priority">索敌 · '+priorities[pref]+'　›</button>';
  $('priority').onclick=()=>{t.priority=(pref+1)%6;game.modified=true;manage(i);saveNow()};
  el.hidden=false;positionMenu(i);
  $('sell').onclick=()=>{game.sell(i);clearSelection();sync()};
  if($('upgrade'))$('upgrade').onclick=()=>{
    if(t.level===2){show('evolve');return}
    if(!game.upgrade(i)){notify('还差 '+(s.price-game.gold)+' 金币');return}
    manage(i);sync();
  };
}
function selectPad(i){
  if(i===null||i===selected){clearSelection();return}
  if(buy!==null&&!game.slots[i]){
    game.build(i,buy);clearSelection();sync();return;
  }
  clearSelection();selected=i;click();
  if(game.slots[i])manage(i);
  else notify('已选中石台  ·  点击下方防御塔建造',0);
}
function surge(){
  clearSelection();
  if(game.surge())sync();
  else notify(game.skill>0?'怒潮还需 '+Math.ceil(game.skill)+' 秒冷却':'敌人登岛后，释放怒潮击退敌群');
}
function launch(){
  if(game.state!=='ready')return;
  if(game.voyage.offer)return openTreasure(true);
  clearSelection();game.start();sync();
}
function faster(){
  slowTime=stopTime=0;
  speed=speed===1?2:speed===2?3:1;
  $('speed').querySelector('span').textContent=speed+'×';click();
}
function hideTip(){tip=null;$('tooltip').hidden=true}
function showTip(i){
  if(drag||modal)return;
  tip=i;
  const box=$('tooltip');
  box.hidden=false;
  if(i===-1){
    box.style.left='300px';
    box.innerHTML='<b>击退全场敌人 · 冷却 '+game.cooldown+' 秒</b><br>'+
      (game.arena==='storm'?'龙王落雷须用换防反击，满潮至少 6 秒':game.stage.id!=='isle'?'打断蓄力并维持满潮至少 6 秒':'立即封桥至少 6 秒')+'，潮湿敌人雷伤翻倍';
  }else{
    const s=game.stats(newTower(i));
    box.style.left=(836+(i-2.5)*117)+'px';
    box.innerHTML='<b>'+s.desc+'</b><br>伤害 '+s.dmg+'　射程 '+s.range+'　间隔 '+s.delay.toFixed(2)+' 秒<br>升到 2 级后可选择进化分支';
  }
}
function tideText(){
  const t=game.tide;
  return Math.ceil(t.left)+' 秒后'+(t.high?'退潮':'涨潮');
}
function sync(){
  Sea.hud();
  diveHUD();
  if(game.state==='ready')saveNow();
  fleetHUD();heroHUD();treasureHUD();depthHUD();
  const boss=game.boss;
  $('boss').hidden=!boss;
  if(boss){
    const bar=$('boss'),status=bar.querySelector('small');
    if(bar.dataset.kind!==[boss.kind,game.chapter].join()){
      bar.dataset.kind=[boss.kind,game.chapter].join();
      bar.querySelector('img').src=artURL(game.r?'lord'+game.chapter:'e'+boss.kind);
      bar.querySelector('b').textContent=boss.name;
      status.hidden=boss.kind===5;
    }
    if(!status.hidden){
      status.textContent=bossStatus(boss);
      status.classList.toggle('alert',!!boss.cast||boss.rage);
    }
    $('boss').querySelector('i').style.width=boss.hp/boss.max*100+'%';
    const hp=n=>n>=100000?(n/10000).toFixed(1)+'万':Math.ceil(n);
    bar.querySelector('span').textContent=hp(boss.hp)+' / '+hp(boss.max);
  }
  const t=game.tide;
  $('forecast').classList.toggle('high',t.high);
  $('forecast').classList.toggle('soon',game.state==='fight'&&t.left<=2);
  const lane=game.stage.routes[Number(t.high)];
  $('tidePath').textContent=(t.high?'满潮':'低潮')+' · '+(game.stage.id==='isle'?(t.high?'绕':'走'):'')+lane;
  $('nextTide').textContent=(game.state==='ready'?'开战':'')+tideText();
  $('tideBar').style.width=100*t.left/t.duration+'%';
  if(selected===2&&!$('manage').hidden)positionMenu(2);
  const life=String(game.life),gold=String(game.gold);
  $("gold").parentElement.classList.toggle('compact',gold.length>4);
  if($('life').textContent!==life)$('life').textContent=life;
  if($('gold').textContent!==gold)$('gold').textContent=gold;
  $('count').textContent=game.wave;
  $('wave').querySelector('small').textContent=game.limit?' / '+game.limit:game.depth?' / ∞':' / 10';
  Array.from($('segments').children).forEach((el,i)=>el.classList.toggle('done',i<(game.depth?(game.wave-1)%5+1:game.wave)));
  Array.from($('deck').children).forEach((el,i)=>el.classList.toggle('poor',game.gold<game.cost(i)));
  const active=game.state==='fight';
  $('launch').hidden=game.state!=='ready';$('progress').hidden=!active;
  $('maps').hidden=$('launch').hidden;
  $('launch').querySelector('span').textContent=game.trial?'开始试炼':game.wave===1?'开始战斗':'下一波';
  if(active){
    $('cable').textContent=game.wireCD?'电索冷却 '+Math.ceil(game.wireCD)+' 秒':'拖塔换防 · 电索就绪';
    $('cable').classList.toggle('wait',!!game.wireCD);
    const total=game.order.length,rem=total-game.spawn+game.enemies.length;
    if(boss?.kind===12&&boss.cast)$('cable').textContent='拖塔连接两座雷印台';
    $('progress').querySelector('span').textContent='剩余敌人  '+rem+' / '+total;
    $('progress').querySelector('i').style.width=(rem/total*100)+'%';
  }
  const cd=$('cooldown');
  cd.textContent=game.skill>0?Math.ceil(game.skill):'';
  cd.style.background=game.skill?'conic-gradient(#001637c4 '+360*game.skill/game.cooldown+'deg,transparent 0)':'';
}
function reset(map=game?.expedition?'expedition':game?.stage.id||'caldera',trial=game?.trial||0,run=null,previous=null){
  clearSelection();speed=1;$('speed').querySelector('span').textContent='1×';
  game=run?Save.restore(run,onEvent):new Battle(onEvent,map,trial);
  game.fleet=journal.fleet;
  if(!previous&&game.canRecruit){
    game.armory=journal.armory;
    for(const h of game.team)h.outfit(game.armory);
  }
  if(previous)game.descend(previous);
  else if(!run){
    const lineup=journal.lineup.filter(available);
    game.deploy(...(lineup.length?lineup:[0]));
  }
  game.embark();sailAfterPick=false;inspected=game.voyage.owned[0]??0;
  prepareScene();
  if(game.state==='fight')show('pause');
  else if(game.state==='pick')show('pick');
  else if(game.atSea)return;
  else if(game.voyage.offer?.scene>=0)openTreasure();
  else if(previous)notify('已带队进入第 11 波 · 星炉可免费强化两次',3200);
  else if(!storageOK)notify('浏览器存档不可用 · 可在设置的航海日志里手动导出',3500);
  else if(run&&(game.clock||game.modified))notify('已恢复 · '+game.locationName+' 第 '+game.wave+' 波');
  else if(trial)notify(beasts[trial].name+' · '+beasts[trial].tip,4700);
}
function prepareScene(){
  delete $('boss').dataset.kind;Array.from($('deck').children).forEach((el,i)=>el.querySelector('em').innerHTML=coin+game.cost(i));
  const trial=game.trial;
  $('game').classList.toggle('caldera',game.stage.id==='caldera');
  $('game').classList.toggle('deep',game.stage===abyss);
  $('mode').textContent=game.expedition?'远征':game.depth?'无尽':trial?'试炼':'波次';
  $('segments').innerHTML='<i></i>'.repeat(game.limit||(game.depth?5:10));
  $('maps').querySelector('small').textContent=game.expedition?'航线':'换地图';
  $('maps').querySelector('span').textContent=game.expedition?.current?.name||(trial?beasts[trial].name:game.stage.name);
  $('water').style.backgroundImage='url("'+artURL(game.arena)+'")';
  canvas.setAttribute('aria-label',game.locationName+'战场，点击石台建造或升级，拖动防御塔换防');
  fx=[];resetCamera();finale=acc=hudTime=0;show('');sync();
}
function familyCards(type,upgrading){
  const t=upgrading?game.slots[selected]:newTower(type);
  const cost=game.stats({...t,level:2}).price;
  const affordable=game.gold>=cost;
  const cards=branches[type].map((spec,i)=>{
    const preview={...t,level:3,branch:i},s=game.stats(preview);
    const action=upgrading?'<button class="gold evolve" data-act="branch'+i+'" '+(affordable?'':'disabled')+
      ' aria-label="进化为'+s.name+'">进化 '+coin+cost+'</button>':'';
    return '<article class="path-card" style="--family:'+towers[type].color+'">'+
      '<div class="portrait"><img src="'+artURL(towerIcon(preview))+'" alt=""></div>'+
      '<b>'+s.name+'</b><em>'+s.role+'</em><span>'+s.desc+'</span>'+
      '<div class="attributes"><small>伤害<strong>'+s.dmg+'</strong></small><small>射程<strong>'+s.range+
      '</strong></small><small>间隔<strong>'+s.delay.toFixed(2)+'s</strong></small></div>'+action+'</article>';
  }).join('');
  return '<div class="paths">'+cards+'</div>';
}
function fieldGuide(){
  const tabs=['元素联动',...towers.map(t=>t.name)];
  const index=modal==='book'?0:Number(modal.slice(4));
  const nav=tabs.map((name,i)=>'<button class="'+(index===i?'on':'')+'" data-act="book'+i+'">'+
    (i?'<img src="'+artURL('t'+(i-1))+'" alt="">':'')+name+'</button>').join('');
  const counts=Object.values(game.reactions);
  const summary=index?['陆地与海面 · 可命中离地不足 38 的飞行单位','陆海空群控 · 对舰船形成冰封水域','陆海空穿刺 · 三连毒弩优先防空','跨域连锁 · 迫使潜艇显形','阵地防空 · 兼攻陆军，高地额外对空射程 105','追击舰船 · 兼攻潮湿陆军，声呐可探潜'][index-1]:
    '按左到右的顺序命中同一敌人　·　本局已触发 <b>'+counts.filter(Boolean).length+' / '+counts.length+'</b> 种';
  let body;
  if(index)body=familyCards(index-1,false);
  else body='<div class="recipes">'+Object.entries(reactions).map(([key,r])=>
    '<div class="recipe" style="--accent:'+r.color+'"><div class="formula">'+
    r.pair.map(id=>'<img src="'+artURL(id)+'" alt="'+(id==='i2'?'潮湿':towers[+id[1]].name)+'">').join(' → ')+
    '</div><div><b>'+r.name+'</b><small>× '+game.reactions[key]+'</small><span>'+r.desc+'</span></div></div>'
  ).join('')+'</div>';
  return '<h1>元素图鉴</h1><div class="families">'+nav+'</div><div class="book-note">'+summary+'</div>'+body;
}
function evolutionPanel(){
  const tower=game.slots[selected],price=game.stats(tower).price;
  const note=game.gold<price?'还差 '+(price-game.gold)+' 金币，返回战场后可继续攒钱':'每座塔只能选择一次，换防会保留进化形态';
  return '<h1>'+towers[tower.type].name+' · 选择进化</h1><div class="book-note">'+
    coin+' <b>'+game.gold+'</b>　'+note+'</div>'+familyCards(tower.type,true);
}
function seaChart(){
  const card=(id,line)=>{
    const map=stages[id],here=Save.key(game)===id;
    return '<button data-act="sail-'+id+'" class="island'+(here?' here':'')+'">'+
      '<img src="'+artURL(id==='expedition'?'ocean':id)+'" alt=""><strong>'+(map?.name||'风暴航线')+'</strong>'+
      '<small>'+line+'</small><em>'+(here&&!finished()?'返回本局':journal.runs[id]?'继续第 '+journal.runs[id].wave+' 波':id==='abyss'?'挑战无尽':id==='expedition'?'开始远征':'进入战役')+' ›</em></button>';
  };
  const trial=k=>'<button class="duel" data-act="duel-'+k+'"><img src="'+artURL('e'+k)+'" alt="">'+
    '<b>'+beasts[k].name+'</b><span>'+(journal.runs['trial'+k]?.state==='fight'?'继续试炼':journal.wins.includes(k)?'已通关 · 再次挑战':beasts[k].desc)+'</span></button>';
  return '<h1>选择海域</h1><div class="islands">'+
    card('strait','海陆空 · 10 波')+card('expedition','分岔远征 · 勋章 '+medalCount()+' / 16')+card('abyss','无尽深渊 · 最高 '+journal.deepest+' 波')+card('isle','动态石桥 · 10 波 · 1 位首领')+card('caldera','双路喷泉 · 10 波 · 2 位首领')+
    '</div><div class="duelTitle">首领试炼 <span>单波挑战 · 补强预设阵容，首领逃脱即失败</span></div>'+
    '<div class="duels">'+[22,21,12,8,5,6,7].map(trial).join('')+'</div>';
}
function finished(){return game.state==='won'||game.state==='lost'}
function selectGame(map,trial=0){
  if(!finished()&&Save.key(game)===(trial?'trial'+trial:map)){show(game.expedition?'chart':'');return}
  saveNow();
  loadSlot(trial?'trial'+trial:map);
}
function bossStatus(e){
  if(game.r&&e.channel)return e.countered?'已破咒':Pact.contracts[e.intent][5]+' · 用'+Pact.tools[Pact.counter[e.intent]]+'打断'
  if(game.r&&game.chapter===2&&e.phase===3&&game.collapse)
    return game.reverse>game.clock?'世界崩塌 · 逆转已生效':'崩塌 '+Math.max(0,game.collapse-game.clock).toFixed(1)+' 秒 · 逆转门拦截'
  if(game.r)return game.chapter===2?['','深渊化身','吞噬契约','世界崩塌'][e.phase]:game.chapter?'点选手臂 · 打断增援与封塔':'英雄施法驱雾';
  if(e.kind===22){
    const depth=War.layer(e.age);
    return depth.name+' '+Math.ceil(depth.end-e.age%12)+' 秒 · '+(e.hidden?'加速潜行 · 鱼雷追踪，雷击或声呐显形':e.reveal?'探测 '+e.reveal.toFixed(1)+' 秒':'已显形 · 集火');
  }
  if(e.kind===21)return phaseNames[e.phase]+' · '+(e.phase===3?'点选推进器减速':(e.phase===1?'舰炮 ':'激光 ')+Math.max(0,e.warn>0?e.warn:e.cd).toFixed(1)+' 秒 · 点选部件');
  if(e.kind===12)return e.cast?'落雷 '+e.cast.left.toFixed(1)+' 秒 · 拖塔或依次点 Ⅰ 和 Ⅱ':e.stun?'龙王已眩晕':'电索冷却时也可引雷反击';
  if(e.kind===8)return e.cast?'跃迁 '+e.cast.left.toFixed(1)+' 秒 · 点星门派英雄，或用怒潮':e.stun?'海妖已被眩晕':'警惕星门跃迁';
  if(e.cast)return (e.kind===6?'冲刺':'落星')+' '+Math.max(.1,e.cast.left).toFixed(1)+' 秒 · '+
    (e.kind===6?'冰封、眩晕或怒潮打断':game.skill?'拖走被锁定的塔':'拖塔换防或怒潮打断');
  if(e.stun||e.frozen)return '已被控制';
  if(e.kind===6)return e.dash?'破浪冲刺':'巡航 · 小心冲刺';
  return e.rage?'狂暴 · 双重落星':e.wet?'潮湿 · 熔甲失效':'熔甲 · 减伤 32%';
}
function routeMiniature(v,high){
  const path=high?game.stage.high:game.stage.low;
  v.drawImage(sprites[game.arena],0,0,440,228);
  v.beginPath();
  for(let i=0;i<path.length;i+=6)v.lineTo(path[i].x*440/1672,path[i].y*228/941);
  v.lineCap='round';v.strokeStyle='#122c4d';v.lineWidth=9;v.stroke();
  v.strokeStyle=high?'#60efff':'#ffba39';v.lineWidth=5;v.stroke();
  for(let i=420;i<path.length-20;i+=460){
    const p=path[i],q=path[i+18];
    v.save();
    v.translate(p.x*440/1672,p.y*228/941);
    v.rotate(Math.atan2(q.y-p.y,q.x-p.x));
    v.beginPath();v.moveTo(-6,-7);v.lineTo(3,0);v.lineTo(-6,7);
    v.strokeStyle='white';v.lineWidth=4;v.stroke();v.restore();
  }
}
function show(which){
  if(game.r&&['maps','home','settings','pause','journal','restart'].includes(which))return Sea.open('bag');
  if(!which&&game.atSea&&game.state==='ready')which='chart';
  if(which==='chart'&&modal!=='chart')portFocus=defaultPort();
  if(game.ship&&which==='forecast')which='intel';
  modal=which;drag=null;hover=null;hideTip();
  $('overlay').hidden=!which;
  // Keep keyboard focus out of battle controls while a modal pauses the clock.
  document.querySelector('header').inert=!!which;
  $('depthControls').inert=$('ruins').inert=$('forge').inert=$('actions').inert=$('manage').inert=!!which;
  audioStatus();
  if(!which)return;
  saveNow();
  const btn=(val,label,cls='blue')=>'<button class="'+cls+'" data-act="'+val+'">'+label+'</button>';
  const row=(...items)=>'<div class="row">'+items.join('')+'</div>';
  const title=t=>'<h1>'+t+'</h1>';
  const toggle=(key,name,val)=>'<div class="switch">'+name+btn(key,val?'开':'关',val?'blue':'red')+'</div>';
  const dialog=$('dialog');
  const close=['pick','won','lost','chart',...fleetViews].includes(which)?'':btn('close','×','red close');
  let html='';
  dialog.classList.toggle('library',which==='evolve'||which.startsWith('book'));
  dialog.classList.toggle('atlas',which==='maps'||which==='intel'&&!!game.ship);
  dialog.classList.toggle('harbor',which.startsWith('crew')||which==='journal');
  dialog.classList.toggle('unfold',which==='find'&&!reduced);
  dialog.classList.toggle('find',which==='find');
  dialog.classList.toggle('archive',which==='collection'||which==='stories'||which.startsWith('story'));
  dialog.classList.toggle('forge',which==='smith'||which==='intel'&&(game.stage===abyss||!!game.expedition));
  dialog.classList.toggle('medals',which==='medals');
  dialog.classList.toggle('chart',which==='chart'||fleetViews.includes(which));
  if(fleetViews.includes(which))html=fleetPanel(which);
  else if(which==='chart')html=chartPanel();
  else if(which==='medals')html=medalsPanel(btn,row);
  else if(which==='smith')html=forgePanel(btn,row);
  else if(which==='descend')html=title('带队进入第 11 波？')+
    (game.ship?'群岛空军将追击至星渊环港。<br>':'')+
    '保留英雄、塔阵、赐福、遗物和剩余金币与生命。<br>获得两枚星核，深渊积分从零开始。'+
    (journal.runs.abyss?'<p>现有深渊第 '+journal.runs.abyss.wave+' 波存档将被替换。</p>':'')+
    row(btn('close','返回'),journal.runs.abyss?btn('sail-abyss','继续深渊原局'):'',btn('carry',journal.runs.abyss?'替换并进入':'带队出发','gold'));
  else if(which==='find')html=findPanel();
  else if(which==='collection')html=collectionPanel();
  else if(which==='stories')html=storiesPanel();
  else if(which.startsWith('story'))html=storyPanel(Number(which.slice(5)));
  else if(which==='maps')html=seaChart();
  else if(which.startsWith('crew'))html=crewPanel(Number(which.at(-1)),btn,row);
  else if(which==='journal')html=journalPanel(btn,row);
  else if(which==='replace'){
    const n=pendingImport.mastery.reduce((a,b)=>a+b,0)-pendingImport.pairedWaves;
    html=title('导入这份存档？')+'备份累计守住 '+n+' 波，将覆盖当前所有战役、试炼和记录。'+row(btn('journal','取消'),btn('replace','确认覆盖','red'));
  }else if(which==='evolve')html=evolutionPanel();
  else if(which.startsWith('book'))html=fieldGuide();
  else if(which==='settings'){
    html=title('潮汐防线')+toggle('music','背景音乐',musicOn)+toggle('sfx','战斗音效',soundOn)+
    toggle('low','低画质',low)+toggle('numbers','伤害数字',numbers)+toggle('reduced','减少动态效果',reduced)+
    row(btn('guide','玩法指南'),btn('journal','航海日志'),btn('restart','重新开始','red'));
  }else if(which==='pause'){
    html=title('已暂停')+'第 '+game.wave+' 波　·　已击败 '+game.kills+' 名敌人'+
    row(btn('maps','地图与试炼'),game.expedition?btn('chart','远征航线'):'',btn('journal','航海日志'),btn('restart','重新开始','red'),btn('close','继续战斗','gold'));
  }else if(which==='restart'){
    html=title(game.trial?'重新开始试炼？':'从第一波重新开始？')+'当前战斗进度将会清空。'+row(btn('close','取消'),btn('reset','重新开始','red'));
  }else if(which==='guide'){
    html=title('灯塔守卫指南')+'<div class="guide"><p>'+(game.expedition?'每站守住两波领取奖励。拖塔连接两座雷印台，反击龙王。':game.trial===12?'拖塔连接两座雷印台，电索冷却时也能反击龙王。':game.trial===8?'点击紫色星门派出英雄，或按 Q 打断海妖跃迁。':game.depth?'深渊每 <b>5 波</b> 出现首领，守住即得星核。按 G 打开星炉。':'守住 <b>10 波</b> 海盗，保护右侧灯塔。击败敌人赚取金币。')+'<br>点击石台建塔，点击防御塔升级或出售。<b>拖动塔可换位</b>，不消耗金币。<br>战中换防可架设 <b>4 秒电索</b>，电击并眩晕过路敌人，基础冷却 12 秒。</p>'+
    towers.map((t,j)=>'<div><img src="'+artURL('t'+j)+'"><b>'+t.name+'</b>　'+t.desc+'</div>').join('')+
    '<p><img src="assets/i2.webp"><b>怒潮击退</b>　击退全场敌人，削减生命并附加 6 秒潮湿。<br>2 级塔可进化，图鉴内可查看分支与联动。第 3、6、9 波后可选赐福。</p></div>'+
    '<b>H 英雄与专精　X 切换　D 共鸣　拖动英雄换位　E 施放技能　R 遗物</b><br>1–4 选塔　M 地图　B 图鉴　Q 怒潮　F 变速　空格 开战 / 暂停'+row(btn('settings','设置'),btn('forecast','潮汐预报'),btn('close','知道了','gold'));
  }else if(which==='forecast'){
    const high=game.tide.high,volcano=game.stage.id==='caldera';
    const chart=(isHigh,label)=>'<article class="'+(high===isHigh?'current':'')+'"><canvas width="440" height="228"></canvas>'+label+'</article>';
    html=title('潮汐预报')+
      '<div class="clockline">第 '+game.wave+' 波　'+(game.state==='ready'?'开战':'当前')+'为<b>'+(high?'满潮':'低潮')+'</b>　'+tideText()+'　之后每 '+game.tideInterval+' 秒切换</div>'+
      (game.stage===abyss?
      '<div class="chart">'+chart(false,'低潮 · 月影道')+chart(true,'满潮 · 极光道')+'</div>'+
      '<div class="tip"><b>回流</b>　每次转潮，原路上的敌人潮湿 3 秒，减速 2 秒。<br>'+
      '<b>星门</b>　海妖蓄力时，点击星门派出英雄，或用怒潮打断跃迁。<br>'+
      (game.expedition||game.trial===12?'<b>引雷</b>　拖塔连接两座雷印台可反击龙王，无视电索冷却。</div>':'<b>星炉</b>　无尽模式可点击漩涡强化全队。每守住 5 波获得 1 枚星核。</div>'):
      volcano?
      '<div class="chart">'+chart(false,'低潮 · 南火道')+chart(true,'满潮 · 北泉道')+'</div>'+
      '<div class="tip"><b>分流</b>　敌人到岔口时选路，推回岔口前可重新选路。<br>'+
      '<b>喷泉</b>　蓝泉附加 3 秒潮湿，火脉附加 3 秒炮火印记。雷击可联动。<br>'+
      '<b>怒潮</b>　打断首领蓄力，维持满潮至少 6 秒。浮台跟随潮位移动。</div>':
      '<div class="chart">'+chart(false,'低潮 · 走石桥抄近路')+chart(true,'满潮 · 石桥淹没，绕山走')+'</div>'+
      '<div class="tip"><b>换防</b>　浮台随潮移动。拖塔到浮台上，电索也会跟着扫过路面。<br>'+
      '<b>涉水</b>　涨潮时已在桥上的敌人减速 35%，潮湿时受到双倍雷伤。<br>'+
      '<b>怒潮</b>　主动封桥至少 '+surgeLock+' 秒。被冲回岔路前的敌人会重新选路。</div>')+
      row(btn('guide','玩法指南'),btn('close','返回战场','gold'));
  }else if(which==='intel'&&game.ship)html=warIntel();
  else if(which==='intel'&&(game.stage===abyss||game.expedition))html=abyssIntel(btn,row);
  else if(which==='intel'){
    const list=game.order,boss=game.stage.bosses.find(k=>trials[k].wave>=game.wave);
    const hint=list.includes(boss)?'<div class="strategy">'+beasts[boss].tip+'</div>':'';
    html=title('第 '+game.wave+' 波 · 海盗情报')+'<div class="info">'+[0,1,2,3,4,boss].map(i=>{
      const b=beasts[i],n=list.split(i).length-1;
      return '<div class="beast '+(n?'':'dim')+'"><img src="'+artURL('e'+i)+'"><b>'+b.name+(n?' ×'+n:'')+'</b><span>'+b.desc+'</span><span>灯塔伤害 '+b.loss+'</span></div>'
    }).join('')+'</div>'+hint+row(btn('guide','玩法指南'),btn('close','返回战场','gold'));
  }else if(which==='pick'){
    html=title('潮汐赐福')+'守住第 '+(game.wave-1)+' 波！选一项强化，持续到本局结束。'+
    row(...game.choices.map(id=>{
      const g=gifts[id];
      return btn('gift'+id,'<img src="'+artURL(g.icon)+'"><b>'+g.name+'</b><span>'+g.desc+'</span>','choice');
    }));
  }else if(game.expedition&&(which==='won'||which==='lost'))html=expeditionResult(btn,row);
  else if(which==='won'||which==='lost'){
    const won=which==='won';
    const target=game.depth?bossAt(game.wave):game.trial||game.stage.bosses.find(k=>game.order.includes(k))||game.stage.bosses.at(-1);
    const headline=game.depth?'深渊航行结束':game.trial?(won?'试炼成功！':'试炼失败'):(won?'灯塔守卫成功！':'灯塔失守');
    const result=game.trial?beasts[target].name+' · 单波试炼':game.stage.name+(won?' · 守住了全部十波':' · 止于第 '+game.wave+' 波');
    html='<img src="'+artURL(won?'i3':'e'+target)+'" width="145">'+title(headline)+
    '<p>'+result+'　·　击败 '+game.kills+' 名敌人<br>触发 '+Object.values(game.reactions).reduce((sum,n)=>sum+n,0)+' 次元素联动</p>'+
    (game.depth?'<b>'+game.depth.score+' 分　·　最佳 '+journal.highScore+' 分　·　最高 '+journal.deepest+' 波</b><br>':'')+
    (won&&!game.trial?'<b>'+'★'.repeat(Save.stars(game.life))+'</b>　':'')+
    (game.depth?'击败精英 '+game.depth.elites+' 名　·　星炉强化 '+game.depth.ranks.reduce((a,b)=>a+b,0)+' 次':won?'灯塔剩余生命　<b>'+game.life+' / 20</b>':game.trial?beasts[target].tip:'试试在弯道集中火力，配合怒潮和雷暴塔。')+
    '<div class="haul">'+game.voyage.owned.map(i=>'<img src="'+artURL('r'+i)+'" alt="'+relics[i].name+'">').join('')+'</div>'+
    row(btn('maps','地图与试炼'),btn('collection','遗物图鉴'),btn('reset','再战一次',won&&!game.trial?'blue':'gold'),won&&!game.trial?btn('descend','进军深渊','gold'):'');
  }
  if(which==='maps'||which==='journal')html=btn('home','‹ 母港','navyBtn atlasHome')+html;
  if(game.portResult&&(which==='won'||which==='lost'))html=btn('world',game.portResult+' · 海图','navyBtn atlasHome')+html;
  if(which==='won')html='<b>'+income(game.payout)+'</b><br>'+html;
  dialog.innerHTML=html+close;
  if(which==='intel'&&game.ship)artReady.then(()=>{const c=dialog.querySelector('canvas');if(c)warChart(c)});
  if(which==='forecast')artReady.then(()=>dialog.querySelectorAll('canvas').forEach((c,i)=>{
    const v=c.getContext('2d');
    if(game.stage.id!=='isle')return routeMiniature(v,!!i);
    v.drawImage(sprites.isle,268,345,440,228,0,0,440,228);
    if(i)v.drawImage(sprites.inlet,56,7);
    v.translate(i?79:226,i?78:121);
    if(i)v.rotate(-Math.PI/2);
    for(const offset of [-22,0,22]){
      v.beginPath();v.moveTo(offset-6,-12);v.lineTo(offset+5,0);v.lineTo(offset-6,12);
      v.lineCap=v.lineJoin='round';
      v.strokeStyle=i?'#0070a5':'#cf6b09';v.lineWidth=13;v.stroke();
      v.strokeStyle='white';v.lineWidth=7;v.stroke();
    }
  }));
}
$('dialog').onclick=e=>{
  const val=e.target.closest('button')?.dataset.act;
  if(val==='forbidden'||val==='deepLab')return Sea.open(val==='deepLab'?'lab':'gate');
  if(!val)return;
  if(val==='music')musicOn=!musicOn;
  if(val==='sfx')soundOn=!soundOn;
  if(val==='low'){low=!low;resize();render(0)}
  if(val==='numbers')numbers=!numbers;
  if(val==='reduced'){
    reduced=!reduced;
    resetCamera();
    if(reduced)fx=fx.filter(f=>!['fall','surge','loot'].includes(f.type));
  }
  click();
  if(val==='carry'&&game.state==='won'&&!game.trial&&modal==='descend')return reset('abyss',0,null,game);
  if(val.startsWith('smith')&&val!=='smith'){
    if(game.depth.forge(game,Number(val.slice(5)))){
      tone(320,1650,.31,.14,'triangle');sync();show('smith');
    }
    return;
  }
  if(tavernAction(val)||fleetAction(val)||routeAction(val)||treasureAction(val)||heroAction(val)||fileAction(val))return;
  if(val==='close'){dismiss();return}
  if(val.startsWith('sail-'))return selectGame(val.slice(5));
  if(val.startsWith('duel-')){
    const k=Number(val.slice(5));
    return selectGame(trials[k].map,k);
  }
  if(val.startsWith('branch')){
    if(modal==='evolve'&&game.upgrade(selected,Number(val.slice(6)))){
      const name=game.stats(game.slots[selected]).name;
      show('');clearSelection();sync();notify('进化完成 · '+name,1250);
    }
    return;
  }
  if(val==='reset')reset();
  else if(val.startsWith('gift')){game.choose(+val.slice(4));show('')}
  else show(['sfx','music','numbers','reduced','low'].includes(val)?'settings':val);
};
function dismiss(){
  if(fleetViews.includes(modal)&&modal!=='home')return show('home');
  if(modal==='home'&&game.voyage.offer?.scene>=0)return openTreasure();
  if(modal==='chart'&&game.atSea)show('maps');
  else if(finished())show(game.state);
  else if(!['pick','won','lost'].includes(modal))show('');
}
$('overlay').onclick=e=>{if(e.target===$('overlay'))dismiss()};
function gateAt(p){
  const boss=game.boss;
  if(boss?.kind!==8||!boss.cast)return null;
  const target=boss.route[boss.cast.gate];
  return dist(p,target)<76?target:null;
}
function hit(p){
  let i=game.pads.findIndex((a,i)=>dist(p,a)<63||(game.slots[i]&&Math.abs(p.x-a.x)<52&&p.y<a.y&&p.y>a.y-96));
  return i<0?null:i;
}
$('deck').innerHTML=towers.map((t,i)=>'<button class="card" aria-label="'+t.name+' '+t.cost+' 金币"><img src="'+artURL('t'+i)+'"><kbd>'+(i+1)+'</kbd><strong>'+t.name+'</strong><em>'+coin+t.cost+'</em></button>').join('');
Array.from($('deck').children).forEach((el,i)=>{
  el.onpointerenter=e=>{if(e.pointerType==='mouse')showTip(i)};
  el.onpointerleave=hideTip;
  el.onpointerdown=e=>{
    if(e.button===0&&e.isPrimary)drag={from:pointer(e),card:i,id:e.pointerId};
  };
  el.onclick=e=>{if(!e.detail)chooseCard(i)};
});
canvas.onpointerdown=e=>{
  if(modal||e.button!==0||!e.isPrimary)return;
  let from=pointer(e);
  if(game.ship&&buy===null&&!marching&&focusPart(from))return;
  if(marching||buy===null&&heroHit(from)&&hit(from)===null){
    if(!marching)game.second=!!game.mate&&heroHit(from)===game.mate;
    drag={from,hero:true,id:e.pointerId};
  }else drag={from,slot:hit(from),id:e.pointerId};
};
window.addEventListener('pointermove',e=>{
  if(modal||!e.isPrimary)return;
  const p=pointer(e);
  if(marching||drag?.hero)goal=landing(game.stage,p);
  if(drag&&e.pointerId===drag.id){
    if(!drag.active&&dist(p,drag.from)>16){
      if(drag.card!=null){
        if(game.gold<game.cost(drag.card)){drag=null;notify('金币不足');return}
        buy=drag.card;
      }else if(!drag.hero&&!game.slots[drag.slot])return;
      drag.active=true;selected=null;
      $('manage').hidden=true;hideTip();notify('');
    }
    drag.pos=p;
  }
  hover=!marching&&!drag?.hero&&(e.target===canvas||drag?.active)?hit(p):null;
  const hotspot=game.stage.chests.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<50)||(p.x<195&&p.y>275&&p.y<465);
  canvas.style.cursor=drag?.active?'grabbing':hover!==null||hotspot||heroHit(p)||gateAt(p)?'pointer':'default';
});
window.addEventListener('pointerup',e=>{
  if(!drag||modal||e.pointerId!==drag.id)return;
  const p=pointer(e),i=hit(p),d=drag;
  drag=null;
  const gate=!d.active&&buy===null&&gateAt(p);
  if(gate&&!d.portrait)return heroMove(gate);
  if(!d.active&&!d.hero&&d.card==null&&buy===null&&markTap(i))return;
  if(d.hero){
    if(d.portrait&&!d.active)return;
    if(d.portrait)blockClick=true;
    if(d.active||marching)return heroMove(p);
    clearSelection();marching=true;
    notify('点击道路派遣英雄 · 右键或 Esc 取消',0);return;
  }
  if(d.active){
    if(i!==null){
      if(d.card!=null){
        if(!game.slots[i])game.build(i,d.card);
        else {clearSelection();notify('请选一块空石台');return}
      }else if(d.slot!==i){clearSelection();game.move(d.slot,i);sync();return}
    }
    clearSelection();sync();
  }else if(d.card!=null)chooseCard(d.card);
  else if(i===null&&buy===null&&selected===null){
    const chest=game.stage.chests.find(([x,y])=>Math.hypot(x-p.x,y-p.y)<50);
    if(chest){
      const [x,y]=chest;
      if(game.opened.has(x)){notify('这只宝箱已经打开了');return}
      game.opened.add(x);game.gold+=45;
      particles({x,y},'#ffef54',35,210);
      effect('label',{x,y:y-18},1.4,{str:'+45',color:'#ffef48'});
      tone(740,1600,.38,.14);sync();
    }else if(p.x<195&&p.y>275&&p.y<465)show('intel');
    else clearSelection();
  }else selectPad(i);
});
window.addEventListener('pointercancel',clearSelection);
window.addEventListener('contextmenu',e=>{e.preventDefault();clearSelection()});
window.addEventListener('pointerdown',unlock,true);
$('forge').onclick=()=>{if(game.depth){clearSelection();show('smith')}};
$('treasure').onclick=()=>openTreasure();
$('maps').onclick=()=>show(game.expedition?'chart':'maps');
// Dragging the portrait still works when a boss obscures the hero.
let blockClick=false;
$('hero').onpointerdown=e=>{
  blockClick=false;
  if(e.button===0&&e.isPrimary&&!game.active.down)
    drag={id:e.pointerId,from:pointer(e),hero:true,portrait:true};
};
$('hero').onclick=e=>{
  if(e.detail&&blockClick){blockClick=false;return}
  clearSelection();show('crew'+game.active.id);
};
$('ability').onclick=heroCast;
$('ability').onpointerenter=e=>{
  if(e.pointerType!=='mouse'||modal)return;
  const r=game.active.info,t=$('tooltip');
  t.style.left='383px';t.innerHTML='<b>'+r.skill+' · 冷却 '+game.active.cooldown+' 秒</b><br>'+r.action;t.hidden=false;
};
$('ability').onpointerleave=hideTip;
$('book').onclick=()=>show('book');
$('tide').onclick=surge;
$('tide').onpointerenter=e=>{if(e.pointerType==='mouse')showTip(-1)};
$('tide').onpointerleave=hideTip;
$('launch').onclick=launch;
$('home').onclick=()=>show('home');
$('flagship').onclick=fleetCast;
$('speed').onclick=faster;
$('pause').onclick=()=>show('pause');
$('forecast').onclick=()=>show('forecast');
$('wave').onclick=()=>show('intel');
$('settings').onclick=()=>show('settings');
window.addEventListener('keydown',e=>{
  if(modal==='forbidden')return;
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  unlock();
  if(e.code==='Space')e.preventDefault();
  if(modal){
    const treasureOpen=modal==='find'||$('dialog').classList.contains('archive');
    if(modal==='chart'&&e.code==='KeyM'){show('maps');return}
    if(modal==='chart'&&game.atSea){
      if(e.code==='ArrowUp'||e.code==='ArrowDown'){
        portFocus=Math.min(8,defaultPort()+Number(e.code==='ArrowDown'));show('chart');return;
      }
      if(e.code==='Space'){routeAction('dock');return}
    }
    if(e.key==='Escape'||e.code==='KeyG'&&modal==='smith'||e.code==='KeyR'&&treasureOpen||
      e.code==='KeyH'&&modal.startsWith('crew')||e.code==='KeyM'&&modal==='maps'||
      e.code==='Space'&&modal==='pause'||e.code==='KeyB'&&modal.startsWith('book'))dismiss();
    return;
  }
  if(e.key==='Escape')clearSelection();
  if(drag)return;
  if(e.code==='Space')game.state==='fight'?show('pause'):launch();
  if(e.code==='KeyF')faster();
  if(e.code==='KeyM')show('maps');
  if(e.code==='KeyG'&&game.depth)$('forge').click();
  if(e.code==='KeyR')openTreasure();
  if(e.code==='KeyH')$('hero').click();
  if(e.code==='KeyE')heroCast();
  if(e.code==='KeyD')castDuet();
  if(e.code==='KeyX'&&game.mate)switchHero();
  if(e.code==='KeyP')show('home');
  if(e.code==='KeyW')fleetCast();
  if(e.code==='KeyQ')surge();
  if(e.code==='KeyB')show('book');
  if('123456'.includes(e.key))chooseCard(+e.key-1);
});
window.addEventListener('resize',()=>{
  resize();depthHUD();diveHUD();
  if(selected!==null&&game.slots[selected])manage(selected);
  if(modal)artReady.then(()=>render(0));
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&game.state==='fight'&&!modal)show('pause');
  audioStatus();
});
let last=0,acc=0,hudTime=0,finale=0;
function frame(time){
  if(modal==="tavern")rehearse(time);
  const frameSeconds=(time-last)/1000;
  const dt=Math.min(.1,frameSeconds);
  last=time;
  if(!modal||finale>0){
    // Keep the fixed 60 Hz simulation. Only brief heavy hits at normal speed
    // trim wall-clock time. Pause holds every timer, including the camera.
    const hold=Math.min(dt,stopTime);
    stopTime-=hold;
    const elapsed=(dt-hold)*(slowTime>0?.37:1);
    slowTime=Math.max(0,slowTime-dt);
    if(game.state==='fight'){
      acc+=elapsed*speed;
      while(acc>=1/60&&game.state==='fight'){game.tick(1/60);acc-=1/60}
      if(time-hudTime>85||game.state!=='fight'){sync();hudTime=time}
    }
    if(game.state==='fight'&&time-lastSave>1500){saveNow();lastSave=time}
    render(elapsed,frameSeconds);
    if(finale>0){
      finale=Math.max(0,finale-dt);
      if(!finale)$('overlay').hidden=false;
    }
  }
  requestAnimationFrame(frame);
}
// A direct link takes precedence over the most recently played slot.
const entry=new URLSearchParams(location.search);
const trialId=new Map([['whale',6],['crab',7],['captain',5],['abyss',8],['dragon',12],['ark',21],['leviathan',22]]).get(entry.get('trial'))||0;
readJournal();
resize();
loadSlot(trialId?'trial'+trialId:['strait','isle','caldera','abyss','expedition'].includes(entry.get('map'))?entry.get('map'):journal.last);
if(!trialId&&!entry.has('map')&&(!modal||modal==='chart'))show('home');
const artReady=loadArt();
Sea.boot(entry);
artReady.then(()=>{render(0);requestAnimationFrame(frame)});
