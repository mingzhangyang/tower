// The selected combatant stays independent of formation order.
function switchHero(){
  clearSelection();game.second=!game.second;sync();saveNow();click();
}
$('partner').onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  switchHero();
  blockClick=false;
  if(!game.active.down)drag={id:e.pointerId,from:pointer(e),hero:true,portrait:true};
};
$('partner').onclick=e=>{if(!e.detail)switchHero()};
$('duet').onclick=castDuet;
function castDuet(){
  const d=game.duo;
  if(!d)return;
  if(!d.cast(game))return notify(game.state!=='fight'?'开战后攻击、拦截、施法与元素联动可充能':
    d.cd?'共鸣冷却 '+Math.ceil(d.cd)+' 秒':d.energy<100?'英雄共鸣未满 · '+Math.floor(d.energy)+' / 100':
    game.team.some(h=>h.down||h.jump)?'等待双将归队':'等待敌人登岛');
  sync();saveNow();
}
function twinHUD(){
  const d=game.duo,p=$('partner'),b=$('duet');
  $('actions').classList.toggle('twins',!!d);
  p.hidden=b.hidden=!d;
  if(!d)return;
  const h=game.second?game.hero:game.mate;
  if(p.dataset.id!==String(h.id)){
    p.dataset.id=h.id;p.querySelector('img').src=artURL('h'+h.id);
    p.title='X 切换至'+h.info.name+' · 拖动换位';
  }
  p.querySelector('strong').textContent=(h.second?'副':'主')+' · '+(h.down?'休 '+Math.ceil(h.down):h.canSpec?'专精↑':h.cd?Math.ceil(h.cd)+'s':'X');
  p.querySelector('em').style.width=h.hp/h.max*76+'%';
  if(b.dataset.id!==String(d.id)){
    b.dataset.id=d.id;b.querySelector('img').src=artURL('bond'+d.id);
    b.title='英雄共鸣 (D) · '+d.info.skill;b.style.setProperty('--light',d.info.color);
  }
  b.querySelector('i').style.width=d.energy*.65+'%';
  b.querySelector('span').textContent=d.info.name+'　'+(d.cd?Math.ceil(d.cd)+'s':Math.floor(d.energy)+'%');
  b.classList.toggle('charged',!d.cd&&d.energy===100);
  b.classList.toggle('calm',reduced);
}

let preview,returnView;
function tavernAction(val){
  if(val==='tavern'){
    returnView=modal;
    preview=[...(game.canRecruit?game.team.map(h=>h.id):journal.lineup)];
  }else if(val==='leaveInn'){
    if(returnView==='home')show('home');else show('');
    return true;
  }else if(val.startsWith('pair-'))preview=[...bonds[+val.at(-1)].ids];
  else if(val.startsWith('solo-'))preview=[+val.at(-1)];
  else if(val==='swapPair')preview.reverse();
  else if(val==='assignPair'){
    if(!preview.every(available))return true;
    journal.lineup=[...preview];
    if(game.canRecruit){game.deploy(...preview);game.modified=true}
    saveNow();sync();
  }else return false;
  show('tavern');return true;
}
function tavernPanel(){
  const [a,b]=preview,d=match(a,b);
  const btn=(key,text,cls='navyBtn',disabled=false)=>'<button data-act="'+key+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
  const list=bonds.map(v=>btn('pair-'+v.id,'<img src="'+artURL('bond'+v.id)+'"><div>'+v.name+
    '<small>'+v.ids.map(i=>roster[i].name).join(' × ')+'</small></div>',d===v?'chosen':'')).join('');
  const slot=(id,second)=>{
    if(id==null)return '<div class="seat empty">✧<br>副将空位<br><small>选择左侧羁绊组队</small></div>';
    const h=new Hero(game,id);h.second=second;
    return '<div class="seat" style="--a:'+h.info.color+'"><b>'+(second?'副将':'主将')+'　'+h.info.name+'</b>'+
      '<img src="'+artURL('h'+id)+'"><strong>'+h.info.role+'</strong><small>生命 '+h.max+'　攻击 '+Math.round(h.power)+'<br>射程 '+h.range+'　冷却 '+h.cooldown+'s</small></div>';
  };
  const same=String(journal.lineup)===String(preview)&&(!game.canRecruit||String(game.team.map(h=>h.id))===String(preview));
  const lock=preview.find(i=>!available(i));
  const desc=d?'<div class="duetInfo"><b>'+d.name+'</b>　'+d.skill+'<br><strong>常驻　</strong>'+d.passive+'</div>':
    '<div class="duetInfo"><b>'+roster[a].skill+'</b>　'+roster[a].action+'<br>'+roster[a].trait+'</div>';
  return '<div class="oceanMap inn'+(reduced?' calm':'')+'" style="background-image:linear-gradient(#09204540,#00152dd9),url('+artURL('ocean')+')">'+
    '<div class="innTop">'+btn('leaveInn',returnView==='home'?'‹　母港':'‹　返回战场')+
    '<h1>英雄酒馆　·　双星共鸣</h1><span>'+(game.canRecruit?'本局可编队':'本局已锁定 · 下局生效')+'</span></div>'+
    '<div class="innBody"><section class="pairList">'+list+'</section><section class="showcase">'+
    '<div class="seats">'+slot(a,false)+'<div class="demo">'+(d?'<canvas id="rehearse" width="480" height="380"></canvas>'+btn('swapPair','⇄　交换主副将'):
    '<img src="'+artURL('k'+a)+'">')+'</div>'+slot(b,true)+'</div>'+desc+
    '<div class="innBottom">单人出战 '+roster.map((r,i)=>btn('solo-'+i,'<img src="'+artURL('h'+i)+'" alt="'+r.name+'">',!d&&a===i?'chosen':'')).join('')+
    btn('assignPair',lock!=null?'再守 '+(roster[lock].unlock-totalWaves())+' 波解锁':same?'✓ 已编队':'保存编队','gold',same||lock!=null)+'</div></section></div></div>';
}
function rehearse(t){
  const c=$('rehearse');
  if(!c||!sprites.k0?.naturalWidth||reduced&&c.dataset.still)return;
  if(reduced)c.dataset.still='1';
  const d=match(...preview),v=c.getContext('2d');
  v.clearRect(0,0,480,380);v.save();v.translate(240,248);
  tableau(v,d,reduced?1.05:(t/1000)%2.55,180);
  v.restore();
}
