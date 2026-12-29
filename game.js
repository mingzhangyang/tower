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
  if(!ac||!soundOn)return;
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
  if(name==='hit'){
    hitFeedback(p,v,detail);
  }else if(name==='boss'){
    effect('shockwave',p,.63,{radius:161,color:'#60eaff'});
    debris(p,'ice','#53ceff',17,152);punch(6);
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
    const {key,radius}=detail;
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
    const boss=p.kind===5;
    if(!reduced)effect('fall',{x:p.x,y:p.y-p.size*.43},boss?.91:.45,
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
      notify(p?'涨潮封桥！新到路口的敌人绕山通行':'退潮开桥！敌人将从石桥抄近路',1500);
  }else if(name==='wave'){
    if(!reduced)effect('surge',{x:0,y:0},.9);
    punch(5);tone(290,5600,.74,.6,'noise');tone(136,46,.67,.19);
    notify('怒潮封桥！潮湿敌人受到双倍雷伤',1450);
  }else if(name==='build'||name==='sell'){
    particles(p,'#ffe232',24,165);effect('ring',p,.5,{color:'#ffe75b',radius:97});tone(310,990,.24,.105);
  }else if(name==='start'){
    tone(125,63,.4,.21);
    const warnings={1:'低潮开桥！把防御塔拖到浮台上拦截敌人',2:'拖塔换防，在两座石台间架起电索！',3:'铁甲龟怕毒，试试毒弩配火炮引爆毒素',4:'点击 2 级塔，选择一种进化形态',6:'幽灵船长免疫冰晶减速',10:'深海霸主登岛！别让它靠近灯塔'};
    notify(warnings[game.wave]||'第 '+game.wave+' 波来袭',1900);
  }else if(name==='clear'){
    clearSelection();tone(455,1300,.43,.13);
    if(game.state==='pick')show('pick');
    else notify('第 '+(game.wave-1)+' 波守住了！  奖励 '+p+' 金币',2400);
  }else if(name==='end'){
    clearSelection();show(game.state);
    if(!reduced&&game.state==='won'){
      finale=fx.some(f=>f.type==='fall'&&f.kind===5)?1.22:.58;
      $('overlay').hidden=true;
    }
    tone(370,game.life?1390:55,.68,.13);
  }else if(name==='gift')notify('已获得 · '+gifts[p].name);
}
function clearSelection(){
  buy=selected=drag=hover=null;hideTip();notify('');
  $('manage').hidden=true;
  document.querySelectorAll('.card').forEach(b=>b.classList.remove('selected'));
}
function chooseCard(i){
  const old=buy,slot=selected;
  clearSelection();
  if(game.gold<towers[i].cost){notify('还差 '+(towers[i].cost-game.gold)+' 金币');return}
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
  el.style.left=p.x+'px';
  el.style.top=(oy+p.y*ys+(p.y<438?55:-el.offsetHeight-122))+'px';
}
function manage(i){
  const t=game.slots[i],s=game.stats(t);
  const el=$('manage');
  el.innerHTML='<div class="tower-name"><img src="'+artURL(towerIcon(t))+'" alt=""><b>'+s.name+' · '+t.level+' 级</b></div>'+
  '<div class="tower-desc">'+s.desc+'</div><small>伤害 '+s.dmg+'　射程 '+s.range+'　间隔 '+s.delay.toFixed(2)+' 秒</small>'+
  '<div class="row"><button class="blue" id="sell">出售 '+coin+s.refund+'</button>'+
  (t.level<3?'<button class="gold" id="upgrade">'+(t.level===2?'进化':'升级')+' '+coin+s.price+'</button>':'<b>终阶 · '+s.role+'</b>')+'</div>';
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
  if(i===4){
    box.style.left='300px';
    box.innerHTML='<b>击退全场敌人 · 冷却 '+game.cooldown+' 秒</b><br>立即封桥至少 6 秒，潮湿敌人雷伤翻倍';
  }else{
    const s=game.stats(newTower(i));
    box.style.left=(836+(i-1.5)*169)+'px';
    box.innerHTML='<b>'+s.desc+'</b><br>伤害 '+s.dmg+'　射程 '+s.range+'　间隔 '+s.delay.toFixed(2)+' 秒<br>升到 2 级后可选择进化分支';
  }
}
function tideText(){
  const t=game.tide;
  return Math.ceil(t.left)+' 秒后'+(t.high?'退潮':'涨潮');
}
function sync(){
  const boss=game.enemies.find(e=>e.kind===5&&e.hp>0);
  $('boss').hidden=!boss;
  if(boss){
    $('boss').querySelector('i').style.width=boss.hp/boss.max*100+'%';
    $('boss').querySelector('span').textContent=Math.ceil(boss.hp)+' / '+boss.max;
  }
  const t=game.tide;
  $('forecast').classList.toggle('high',t.high);
  $('forecast').classList.toggle('soon',game.state==='fight'&&t.left<=2);
  $('tidePath').textContent=t.high?'满潮 · 绕山路':'低潮 · 走石桥';
  $('nextTide').textContent=(game.state==='ready'?'开战':'')+tideText();
  $('tideBar').style.width=100*t.left/t.duration+'%';
  if(selected===2&&!$('manage').hidden)positionMenu(2);
  const life=String(game.life),gold=String(game.gold);
  if($('life').textContent!==life)$('life').textContent=life;
  if($('gold').textContent!==gold)$('gold').textContent=gold;
  $('count').textContent=game.wave;
  Array.from($('segments').children).forEach((el,i)=>el.classList.toggle('done',i<game.wave));
  Array.from($('deck').children).forEach((el,i)=>el.classList.toggle('poor',game.gold<towers[i].cost));
  const active=game.state==='fight';
  $('launch').hidden=game.state!=='ready';$('progress').hidden=!active;
  $('launch').querySelector('span').textContent=game.wave===1?'开始战斗':'下一波';
  if(active){
    $('cable').textContent=game.wireCD?'电索冷却 '+Math.ceil(game.wireCD)+' 秒':'拖塔换防 · 电索就绪';
    $('cable').classList.toggle('wait',!!game.wireCD);
    const total=waves[game.wave-1][0].length,rem=total-game.spawn+game.enemies.length;
    $('progress').querySelector('span').textContent='剩余敌人  '+rem+' / '+total;
    $('progress').querySelector('i').style.width=(rem/total*100)+'%';
  }
  const cd=$('cooldown');
  cd.textContent=game.skill>0?Math.ceil(game.skill):'';
  cd.style.background=game.skill?'conic-gradient(#001637c4 '+360*game.skill/game.cooldown+'deg,transparent 0)':'';
}
function reset(){
  clearSelection();speed=1;$('speed').querySelector('span').textContent='1×';
  game=new Battle(onEvent);fx=[];resetCamera();finale=acc=0;show('');sync();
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
  const summary=index?'2 级塔可进化为下列形态之一，数值已包含本局赐福。':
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
function show(which){
  modal=which;drag=null;hover=null;hideTip();
  $('overlay').hidden=!which;
  // Keep keyboard focus out of battle controls while a modal pauses the clock.
  document.querySelector('header').inert=!!which;
  $('actions').inert=$('manage').inert=!!which;
  audioStatus();
  if(!which)return;
  const btn=(val,label,cls='blue')=>'<button class="'+cls+'" data-act="'+val+'">'+label+'</button>';
  const row=(...items)=>'<div class="row">'+items.join('')+'</div>';
  const title=t=>'<h1>'+t+'</h1>';
  const toggle=(key,name,val)=>'<div class="switch">'+name+btn(key,val?'开':'关',val?'blue':'red')+'</div>';
  const dialog=$('dialog');
  const close=['pick','won','lost'].includes(which)?'':btn('close','×','red close');
  let html='';
  dialog.classList.toggle('library',which==='evolve'||which.startsWith('book'));
  if(which==='evolve')html=evolutionPanel();
  else if(which.startsWith('book'))html=fieldGuide();
  else if(which==='settings'){
    html=title('潮汐防线')+toggle('music','背景音乐',musicOn)+toggle('sfx','战斗音效',soundOn)+
    toggle('numbers','伤害数字',numbers)+toggle('reduced','减少动态效果',reduced)+
    row(btn('guide','玩法指南'),btn('intel','波次情报'),btn('restart','重新开始','red'));
  }else if(which==='pause'){
    html=title('已暂停')+'第 '+game.wave+' 波　·　已击败 '+game.kills+' 名敌人'+
    row(btn('guide','玩法指南'),btn('restart','重新开始','red'),btn('close','继续战斗','gold'));
  }else if(which==='restart'){
    html=title('从第一波重新开始？')+'当前战斗进度将会清空。'+row(btn('close','取消'),btn('reset','重新开始','red'));
  }else if(which==='guide'){
    html=title('灯塔守卫指南')+'<div class="guide"><p>守住 <b>10 波</b> 海盗，保护右侧灯塔。击败敌人赚取金币。<br>点击石台建塔，点击防御塔升级或出售。<b>拖动塔可换位</b>，不消耗金币。<br>战中换防可架设 <b>4 秒电索</b>，电击并眩晕过路敌人，冷却 12 秒。</p>'+
    towers.map((t,j)=>'<div><img src="'+artURL('t'+j)+'"><b>'+t.name+'</b>　'+t.desc+'</div>').join('')+
    '<p><img src="assets/i2.webp"><b>怒潮击退</b>　击退全场敌人，削减生命并附加 6 秒潮湿。<br>2 级塔可进化，图鉴内可查看分支与联动。每三波可选一次赐福。</p></div>'+
    '1–4 选塔　B 元素图鉴　Q 怒潮　F 变速　空格 开战 / 暂停'+row(btn('settings','设置'),btn('forecast','潮汐预报'),btn('close','知道了','gold'));
  }else if(which==='forecast'){
    const high=game.tide.high;
    const chart=(isHigh,label)=>'<article class="'+(high===isHigh?'current':'')+'"><canvas width="440" height="228"></canvas>'+label+'</article>';
    html=title('潮汐预报')+
      '<div class="clockline">第 '+game.wave+' 波　'+(game.state==='ready'?'开战':'当前')+'为<b>'+(high?'满潮':'低潮')+'</b>　'+tideText()+'　之后每 '+tidePeriod+' 秒切换</div>'+
      '<div class="chart">'+chart(false,'低潮 · 走石桥抄近路')+chart(true,'满潮 · 石桥淹没，绕山走')+'</div>'+
      '<div class="tip"><b>换防</b>　浮台随潮移动。拖塔到浮台上，电索也会跟着扫过路面。<br>'+
      '<b>涉水</b>　涨潮时已在桥上的敌人减速 35%，潮湿时受到双倍雷伤。<br>'+
      '<b>怒潮</b>　主动封桥至少 '+surgeLock+' 秒。被冲回岔路前的敌人会重新选路。</div>'+
      row(btn('guide','玩法指南'),btn('close','返回战场','gold'));
  }else if(which==='intel'){
    const list=waves[game.wave-1][0];
    html=title('第 '+game.wave+' 波 · 海盗情报')+'<div class="info">'+beasts.map((b,i)=>{
      const n=list.split(i).length-1;
      return '<div class="beast '+(n?'':'dim')+'"><img src="'+artURL('e'+i)+'"><b>'+b.name+(n?' ×'+n:'')+'</b><span>'+b.desc+'</span><span>灯塔伤害 '+b.loss+'</span></div>'
    }).join('')+'</div>'+row(btn('guide','玩法指南'),btn('close','返回战场','gold'));
  }else if(which==='pick'){
    html=title('潮汐赐福')+'守住第 '+(game.wave-1)+' 波！选一项强化，持续到本局结束。'+
    row(...game.choices.map(id=>{
      const g=gifts[id];
      return btn('gift'+id,'<img src="'+artURL(g.icon)+'"><b>'+g.name+'</b><span>'+g.desc+'</span>','choice');
    }));
  }else if(which==='won'||which==='lost'){
    const won=which==='won';
    html='<img src="'+artURL((won?'i3':'e5'))+'" width="145">'+title(won?'灯塔守卫成功！':'灯塔失守')+
    '<p>'+(won?'击退了全部十波海盗':'战斗止于第 '+game.wave+' 波')+'　·　击败 '+game.kills+' 名敌人<br>触发 '+Object.values(game.reactions).reduce((sum,n)=>sum+n,0)+' 次元素联动</p>'+
    (won?'灯塔剩余生命　<b>'+game.life+' / 20</b>':'试试在弯道集中火力，配合怒潮和雷暴塔。')+row(btn('reset','再战一次','gold'));
  }
  dialog.innerHTML=html+close;
  if(which==='forecast')artReady.then(()=>dialog.querySelectorAll('canvas').forEach((c,i)=>{
    const v=c.getContext('2d');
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
  if(!val)return;
  if(val==='music')musicOn=!musicOn;
  if(val==='sfx')soundOn=!soundOn;
  if(val==='numbers')numbers=!numbers;
  if(val==='reduced'){
    reduced=!reduced;
    resetCamera();
    if(reduced)fx=fx.filter(f=>!['fall','surge','loot'].includes(f.type));
  }
  click();
  if(val.startsWith('branch')){
    if(modal==='evolve'&&game.upgrade(selected,Number(val.slice(6)))){
      const name=game.stats(game.slots[selected]).name;
      show('');clearSelection();sync();notify('进化完成 · '+name,1250);
    }
    return;
  }
  if(val==='reset')reset();
  else if(val.startsWith('gift')){game.choose(+val.slice(4));show('')}
  else show(val==='close'?'':['sfx','music','numbers','reduced'].includes(val)?'settings':val);
};
function dismiss(){
  if(!['pick','won','lost'].includes(modal))show('');
}
$('overlay').onclick=e=>{if(e.target===$('overlay'))dismiss()};
function hit(p){
  let i=game.pads.findIndex((a,i)=>dist(p,a)<63||(game.slots[i]&&Math.abs(p.x-a.x)<52&&p.y<a.y&&p.y>a.y-96));
  return i<0?null:i;
}
$('segments').innerHTML='<i></i>'.repeat(10);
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
  drag={from,slot:hit(from),id:e.pointerId};
};
window.addEventListener('pointermove',e=>{
  if(modal||!e.isPrimary)return;
  const p=pointer(e);
  if(drag&&e.pointerId===drag.id){
    if(!drag.active&&dist(p,drag.from)>16){
      if(drag.card!=null){
        if(game.gold<towers[drag.card].cost){drag=null;notify('金币不足');return}
        buy=drag.card;
      }else if(!game.slots[drag.slot])return;
      drag.active=true;selected=null;
      $('manage').hidden=true;hideTip();notify('');
    }
    drag.pos=p;
  }
  hover=e.target===canvas||drag?.active?hit(p):null;
  const hotspot=chests.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<50)||(p.x<195&&p.y>275&&p.y<465);
  canvas.style.cursor=drag?.active?'grabbing':hover!==null||hotspot?'pointer':'default';
});
window.addEventListener('pointerup',e=>{
  if(!drag||modal||e.pointerId!==drag.id)return;
  const p=pointer(e),i=hit(p),d=drag;
  drag=null;
  if(d.active){
    if(i!==null){
      if(d.card!=null){
        if(!game.slots[i])game.build(i,d.card);
        else {clearSelection();notify('请选一块空石台');return}
      }else if(d.slot!==i)game.move(d.slot,i);
    }
    clearSelection();sync();
  }else if(d.card!=null)chooseCard(d.card);
  else if(i===null&&buy===null&&selected===null){
    const chest=chests.find(([x,y])=>Math.hypot(x-p.x,y-p.y)<50);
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
$('book').onclick=()=>show('book');
$('tide').onclick=surge;
$('tide').onpointerenter=e=>{if(e.pointerType==='mouse')showTip(4)};
$('tide').onpointerleave=hideTip;
$('launch').onclick=launch;
$('speed').onclick=faster;
$('pause').onclick=()=>show('pause');
$('forecast').onclick=()=>show('forecast');
$('wave').onclick=()=>show('intel');
$('settings').onclick=()=>show('settings');
window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  unlock();
  if(e.code==='Space')e.preventDefault();
  if(modal){
    if(e.key==='Escape'||e.code==='Space'&&modal==='pause'||e.code==='KeyB'&&modal.startsWith('book'))dismiss();
    return;
  }
  if(e.key==='Escape')clearSelection();
  if(drag)return;
  if(e.code==='Space')game.state==='fight'?show('pause'):launch();
  if(e.code==='KeyF')faster();
  if(e.code==='KeyQ')surge();
  if(e.code==='KeyB')show('book');
  if('1234'.includes(e.key))chooseCard(+e.key-1);
});
window.addEventListener('resize',()=>{
  resize();
  if(selected!==null&&game.slots[selected])manage(selected);
  if(modal)artReady.then(()=>render(0));
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&game.state==='fight'&&!modal)show('pause');
  audioStatus();
});
let last=0,acc=0,hudTime=0,finale=0;
function frame(time){
  const dt=Math.min(.1,(time-last)/1000);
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
    render(elapsed);
    if(finale>0){
      finale=Math.max(0,finale-dt);
      if(!finale)$('overlay').hidden=false;
    }
  }
  requestAnimationFrame(frame);
}
reset();resize();
const artReady=loadArt();
artReady.then(()=>{render(0);requestAnimationFrame(frame)});
