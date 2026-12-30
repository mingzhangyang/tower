const fleetViews=['home','dockyard','research','captain','tavern','workshop','world'];
let vessel=0,branch=0;
const fleetImage=i=>'<img src="'+artURL('ship'+i)+'" alt="">';
const income=a=>'星砂 +'+a.sand+(a.crystal?'　龙晶 +'+a.crystal:'')+'　经验 +'+a.xp;
function fleetPanel(view){
  if(view==='world')return WorldMap.panel();
  if(view==='tavern')return tavernPanel();
  const f=journal.fleet,id=f.active,rank=Fleet.level(f),ship=Fleet.ships[id];
  const home=view==='home';
  const action=(key,body,cls='navyBtn',disabled=false)=>
    '<button class="'+cls+'" data-act="'+key+'"'+(disabled?' disabled':'')+'>'+body+'</button>';
  const back=action('home','‹　母港');
  const xp=Math.floor(100*(f.xp-50*(rank-1)**2)/(Fleet.next(f)-50*(rank-1)**2));
  const captain=action('captain','<img src="'+artURL('h0')+'" alt=""><div>舰长 Lv.'+rank+
    '<div class="rankMeter"><i style="width:'+xp+'%"></i></div></div>','navyBtn admiral');
  const funds=action('captain','<b>✦ 星砂　'+f.sand+'</b><span>◆ 龙晶　'+f.crystal+'</span>','navyBtn funds');
  const title=['舰队母港','旗舰船坞','潮汐研究所','舰长履历','','传奇锻造'][fleetViews.indexOf(view)];
  const header='<div class="fleetTop">'+(home?captain:back)+funds+'</div><div class="chartTitle"><h1>'+title+'</h1></div>';
  function purchase(isShip,index){
    const q=Fleet.quote(f,isShip,index);
    if(!q)return '<b>已满级</b>';
    return '<div class="cost">✦ '+q.sand+' 星砂'+(q.crystal?'　◆ '+q.crystal+' 龙晶':'')+'</div>'+
      action(isShip?'refit':'study',q.reason||(isShip?'升级旗舰':'研究科技'),'gold',!!q.reason);
  }
  let body='';
  if(view==='workshop')body=Workshop.panel();
  else if(home){
    const resume=finished()?'查看战报':game.atSea?'远征海图':game.state==='fight'?'继续战斗':game.locationName;
    body=action('world','世界海图　›','gold worldLink')+action('forbidden','<i></i><strong>禁忌之门</strong>','deepGate')+action('deepLab','深渊研究所','deepLab')+action('journal','<img src="'+artURL('port0')+'" alt=""><strong>航海日志</strong>','station beacon')+
      action('research','<img src="'+artURL('port2')+'" alt=""><strong>潮汐研究所　'+f.tech.reduce((a,b)=>a+b,0)+'/24</strong>','station lab')+
      action('dockyard','<i></i>'+fleetImage(id)+'<strong>旗舰船坞　›</strong>','station moored')+
      '<div class="fleetBar"><div><b>'+ship[0]+'　Lv.'+f.levels[id]+'</b>　'+ship[1]+'<small>'+ship[2](f.levels[id])+'</small></div>'+
      action('workshop','传奇锻造','navyBtn')+action('tavern','英雄酒馆','navyBtn')+action('maps','选择海域','blue')+action('returnRun',resume+'　›','gold')+'</div>'+
      (f.legacy?action('captain','历史补给已到账　›','legacy'):'');
  }else if(view==='dockyard'){
    const [name,skill,desc]=Fleet.ships[vessel],n=f.levels[vessel];
    body='<div class="fleetPane yard"><div class="shipList">'+Fleet.ships.map(([label],i)=>
      action('vessel'+i,fleetImage(i)+label+'　Lv.'+f.levels[i]+(id===i?'　⚑':''),i===vessel?'chosen':'')).join('')+
      '</div><div class="displayShip">'+fleetImage(vessel)+'</div><div class="shipSpec"><h1>'+name+'　Lv.'+n+'</h1>'+
      '<b>'+skill+'　·　'+(game.tech(1,8)?24:28)+' 秒</b><div>'+desc(n)+'</div>'+
      '<small>断潮群岛 · '+['赤焰重炮与灼烧','凛冬冻结航道','雷霆防空与导电','幽冥探潜与幻舰'][vessel]+'</small>'+
      '<small>'+(n<5?'下一级 · '+desc(n+1):'旗舰已完成全部改装')+'</small>'+
      '<div class="purchase">'+purchase(true,vessel)+'</div>'+
      action('equip',vessel===id?'已出战':'设为出战旗舰','blue',vessel===id)+'</div></div>';
  }else if(view==='research'){
    const count=f.tech[branch],nodes=Fleet.trees[branch].slice(1);
    body='<div class="fleetPane science"><div class="schools">'+Fleet.trees.map(([label],i)=>
      action('school'+i,label+'　'+f.tech[i]+'/8',branch===i?'chosen':'')).join('')+'</div>'+
      '<div class="techGrid">'+nodes.map(([label,tip],i)=>
        '<div class="'+(i<count?'known':i===count?'current':'')+'"><strong>'+(i<count?'✓ ':i+1+' · ')+label+'</strong>'+tip+'</div>').join('')+
      '</div><div class="purchase">'+(count<8?'下一项　<b>'+nodes[count][0]+'</b>':'本系研究完成')+purchase(false,branch)+'</div></div>';
  }else{
    body='<div class="fleetPane dossier"><img src="'+artURL('h0')+'" alt=""><div><h1>舰长 Lv.'+rank+'</h1>'+
      '<b>累计经验　'+f.xp+' / '+Fleet.next(f)+'</b><p>提升舰长等级可解锁更高阶的科技与旗舰改装。<br>舰长达到 4 级后，可完成所有研究与改装。</p>'+
      '每守住一波　'+income({sand:18,xp:12})+'<br>通关额外获得　'+income({sand:45,xp:30})+'<br>每逢第 5、10、15…波或通关波　龙晶 +1'+
      (f.legacy?'<p><b>历史补给已入账</b><br>'+income(f.legacy)+'</p>':'')+
      '<div class="row">'+action('dockyard','旗舰船坞','blue')+action('research','潮汐研究所','gold')+'</div></div></div>';
  }
  return '<div class="oceanMap fleetScene'+(reduced?' calm':'')+'" style="background-image:url('+artURL('ocean')+')">'+header+body+'</div>';
}
function fleetAction(val){
  if(WorldMap.handle(val))return true;
  if(Workshop.handle(val))return true;
  const f=journal.fleet;
  if(val==='dockyard'){vessel=f.active;show(val)}
  else if(val==='returnRun')dismiss();
  else if(val.startsWith('vessel')){vessel=+val.at(-1);show('dockyard')}
  else if(val.startsWith('school')){branch=+val.at(-1);show('research')}
  else if(val==='equip'||val==='refit'||val==='study'){
    if(val==='equip')f.active=vessel;
    else if(!Fleet.buy(f,val==='refit',val==='refit'?vessel:branch))return true;
    tone(450,1400,.35,.15,'triangle');
    sync();show(modal);
  }else return false;
  return true;
}
function fleetHUD(){
  const el=$('flagship'),id=game.fleet.active,[,name,desc]=Fleet.ships[id];
  el.hidden=game.state!=='fight';
  if(el.hidden)return;
  if(el.dataset.id!==String(id)){
    el.dataset.id=id;
    el.innerHTML=fleetImage(id)+'<span></span><kbd>W</kbd>';
  }
  el.title=desc(game.fleet.levels[id])+' (W)';
  el.querySelector('span').textContent=game.fleetCD?name+' '+Math.ceil(game.fleetCD)+'s':name;
  el.disabled=game.fleetCD>0;
}
function fleetCast(){
  if(modal||game.state!=='fight'||game.fleetCD)return;
  if(!game.flagship())return notify(game.enemies.length?'灯塔满血且英雄技能已就绪':'等待敌人登岛');
  sync();saveNow();
}
function fleetEffects(targets,id){
  const color=['#ffbe44','#77faff','#75ff91','#e690ff'][id];
  tone(180+id*70,1080,.45,.16,'triangle');
  if(id===2){
    for(const p of [...game.team,{x:1550,y:322}]){
      effect('ring',p,.8,{color,radius:160});particles(p,color,28,180);
    }
  }else for(const unit of targets){
    const e=unit.z?War.point(unit):unit;
    if(id===0)explosion(e,'',104);
    if(id===1)effect('shockwave',e,.62,{color,radius:115});
    if(id===3)lightning([{x:e.x-80,y:0},e]);
  }
  notify(Fleet.ships[id][0]+' · '+Fleet.ships[id][1],1400);
}
// Foreground ship moves twice as far as the islands, independent of rotation.
$('dialog').addEventListener('pointermove',e=>{
  if(modal!=='home'||reduced)return;
  const sea=$('dialog').firstElementChild,p=pointer(e);
  sea.style.setProperty('--drift',(836-p.x)*.012+'px');
  sea.style.setProperty('--lift',(470-p.y)*.012+'px');
});
