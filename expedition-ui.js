// The chart uses the same logical width as the battlefield. Keep the
// selectable islands in the DOM so touch and keyboard use the same actions.
const chartSites=[[344,283],[378,598],[611,246],[646,552],[877,297],[894,611],[1159,251],[1161,553],[1464,430]];
const chartIcon=id=>id===8?'port3':'port'+['isle','caldera','abyss'].indexOf(ports[id].map);
const medalCount=()=>journal.medals.filter(Boolean).length;
let portFocus=0;
function defaultPort(){
  const x=game.expedition;
  return game.atSea?x.path.length*2:x.path.at(-1);
}
function courseLines(x){
  const lines=[];
  for(let i=0;i<9;i++){
    const n=Math.floor(i/2),[tx,ty]=chartSites[i];
    for(const parent of n?[2*n-2,2*n-1]:[-1]){
      const [px,py]=parent<0?[167,404]:chartSites[parent];
      const fromHere=parent<0||x.path[n-1]===parent;
      const sailed=fromHere&&x.path[n]===i;
      const next=fromHere&&game.atSea&&n===x.path.length;
      const mode=sailed?'sailed':next?(i===portFocus?'plotted':'choice'):n<x.path.length?'passed':'';
      const d='M'+px+','+py+' C'+(px+145)+','+(py+52)+' '+(tx-130)+','+(ty-33)+' '+tx+','+ty;
      lines.push('<path class="'+mode+'" d="'+d+'"/>');
    }
  }
  return '<svg class="courses" viewBox="0 0 1672 941" preserveAspectRatio="none">'+lines.join('')+'</svg>';
}
function chartPanel(){
  const x=game.expedition,step=x.path.length,port=ports[portFocus],n=Math.floor(portFocus/2);
  const selectable=game.atSea&&step===n;
  const last=game.atSea&&step?ports[x.path.at(-1)]:null;
  const island=(p,id)=>{
    const [a,b]=chartSites[id],col=Math.floor(id/2),picked=x.path.includes(id);
    const open=game.atSea&&col===step,done=picked&&(game.atSea||col<step-1);
    const state=done?'visited':picked?'here':open?'open':col<step?'skipped':'future';
    return '<button class="port '+state+(id===portFocus?' inspect':'')+(id===8?' keep':'')+
      '" style="left:'+a/16.72+'%;top:'+b/9.41+'%" data-act="port'+id+'" aria-pressed="'+(portFocus===id)+'">'+
      '<img class="portArt" src="'+artURL(chartIcon(id))+'" alt="">'+
      (id===8?'<img class="wyrm" src="'+artURL('e12')+'" alt="">':'')+
      '<span>'+(done?'✓ ':picked?'⚑ ':'')+p.name+'</span>'+
      (open&&id===portFocus?'<i></i>':'')+'</button>';
  };
  const phase=game.atSea?'第 '+(step+1)+' 站　·　'+(step===4?'迎战龙王':'选择停靠点'):'第 '+step+' 站　·　'+x.current.name;
  const sail=selectable?'<button data-act="dock" class="gold embark">前往'+port.name+' ›</button>':
    '<button data-act="'+(game.atSea?'locate':'close')+'" class="blue embark">'+(game.atSea?'返回可选航段':'返回战场')+'</button>';
  return '<div class="oceanMap'+(reduced?' calm':'')+'" style="background-image:url('+artURL('ocean')+')">'+
    '<div class="chartTop"><button data-act="maps" class="navyBtn">‹　选择海域</button><button data-act="home" class="navyBtn chartHome">母港</button>'+
    '<button data-act="medals" class="navyBtn">航线勋章　'+medalCount()+' / 16</button></div>'+
    '<div class="chartTitle"><h1>风暴航线</h1><span>'+phase+'</span></div>'+
    courseLines(x)+ports.map(island).join('')+
    '<div class="chartFunds"><img src="'+artURL('i1')+'">'+game.life+'<img src="'+artURL('i0')+'">'+game.gold+'</div>'+
    (last?'<div class="wonPrize">已获得　'+last.prize+'　·　'+last.perk+'</div>':'')+
    '<div class="portInfo"><img src="'+artURL(port.icon)+'" alt=""><div class="portBrief"><strong>'+port.name+
    '</strong><span>'+port.danger+'　·　第 '+(n*2+1)+'–'+(n*2+2)+' 波</span><div>'+port.hazard+'</div></div>'+
    '<div class="portPrize"><strong>'+(game.earned(portFocus)?'已获得':'守住奖励')+'　'+port.prize+'</strong><div>'+port.perk+'</div></div>'+
    sail+'</div></div>';
}
function medalsPanel(btn,row){
  const tiles=journal.medals.map((stars,i)=>{
    const course=[0,1,2,3].map(j=>ports[2*j+(i>>(3-j)&1)].name);
    const icons=[0,1,2,3].map(j=>'<img src="'+artURL(chartIcon(2*j+(i>>(3-j)&1)))+'" alt="">').join('');
    return '<div class="badgeRoute'+(stars?' cleared':'')+'" title="'+course.join(' → ')+'">'+
      '<div>'+icons+'</div><span>'+course.map(t=>t.slice(0,2)).join(' · ')+'</span><b>'+
      (stars?'★'.repeat(stars):'未通关')+'</b></div>';
  });
  return '<h1>航线勋章</h1>已点亮 '+medalCount()+' / 16　·　最高守住 '+journal.furthest+' 波　·　通关 ★　生命 ≥ 10 ★★　满血 ★★★'+
    '<div class="routesWon">'+tiles.join('')+'</div>'+row(btn('maps','选择海域'),btn('journal','航海日志'),btn('duel-12','龙王试炼'),
      game.expedition&&!finished()?btn('chart','查看航线','gold'):btn('sail-expedition','前往远征','gold'));
}
function expeditionResult(btn,row){
  const x=game.expedition,won=game.state==='won';
  return '<img src="'+artURL('e12')+'" width="175"><h1>'+(won?'风暴已平息！':'舰队返航')+'</h1>'+
    (won?'<b>航线勋章　'+'★'.repeat(Save.stars(game.life))+'　·　已点亮 '+medalCount()+' / 16</b>':
      '止于'+x.current.name+'第 '+game.wave+' 波　·　已守住 '+(game.wave-1)+' 波')+
    '<p>'+x.path.map(id=>ports[id].name).join(' › ')+'</p>'+
    '击败 '+game.kills+' 名敌人　·　灯塔生命 '+game.life+' / 20'+
    row(btn('maps','选择海域'),btn('medals','航线勋章'),btn('reset','再次远征','gold'));
}
function routeAction(val){
  if(!game.expedition||modal!=='chart')return false;
  if(val.startsWith('port')||val==='locate'){
    portFocus=val==='locate'?defaultPort():Number(val.slice(4));
    show('chart');return true;
  }
  if(val==='dock'){
    if(game.land(portFocus)){
      tone(390,1090,.4,.13,'triangle');
      clearSelection();prepareScene();
      if(game.voyage.offer?.scene>=0)openTreasure();
      if(!modal)notify(game.expedition.current.name+' · '+game.expedition.current.hazard,3200);
    }
    return true;
  }
  return false;
}
function stormEvent(name,e,indices){
  thunderPick=null;
  const ok=name==='ground',color=ok?'#6bfff6':'#ffd650';
  for(const id of indices){
    const p=game.pads[id];
    const end=ok?{x:e.x,y:e.y-94}:p;
    lightning([ok?p:{x:p.x-40,y:-10},end],ok?'prism':'hammer');
    particles(p,color,24,200);effect('ring',p,.65,{color,radius:105});
  }
  punch(6,.05);tone(ok?1400:330,47,.54,.24,'noise');
  notify(ok?'引雷反击！龙王损失 12.5% 生命并眩晕':'龙王汲取雷电 · 两座塔台封锁 4.5 秒',1750);
}
function drawStorm(){
  const e=game.boss;
  if(e?.kind!==12||!e.cast)return;
  const {pads,left,duration}=e.cast,[a,b]=pads.map(i=>game.pads[i]);
  const time=reduced?0:game.clock;
  ctx.save();
  const path=[];
  for(let i=0;i<=28;i++){
    const f=i/28;
    path.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f-65*Math.sin(f*Math.PI)+
      (i%2?8*Math.sin(i*2.3+time*13):0)});
  }
  line(path,'#25104db0',13);line(path,'#814fff',8);line(path,'#f3eaff',3);
  for(const [j,p] of [a,b].entries()){
    const {x,y}=p;
    ellipse(x,y,79,54,'#ffd9332b','#fff578',6);
    ctx.save();ctx.translate(x,y);ctx.scale(1,.69);
    ctx.beginPath();ctx.arc(0,0,89,-tau/4,tau*(left/duration-.25));
    ctx.strokeStyle='#ff7415';ctx.lineWidth=9;ctx.stroke();ctx.restore();
    for(let i=0;i<6;i++){
      const angle=i*tau/6+time*2;
      star(x+80*Math.cos(angle),y+54*Math.sin(angle),9,'#ffffa8');
    }
    ellipse(x,y-36,30,30,thunderPick===pads[j]?'#149771':'#6824b8f0','#fff187',4);
    textAt(thunderPick===pads[j]?'✓':j?'Ⅱ':'Ⅰ',x,y-25,32,'#fffca3');
  }
  ctx.restore();
}
let thunderPick=null;
function markTap(i){
  const boss=game.boss;
  if(boss?.kind!==12||!boss.cast?.pads.includes(i)){thunderPick=null;return false}
  const first=thunderPick;
  clearSelection();
  if(first!==null&&first!==i&&boss.cast.pads.includes(first)){
    if(!game.slots[first]&&!game.slots[i])notify('请先在雷印台上放置一座塔');
    else{game.move(first,i);sync()}
  }else{
    thunderPick=i;notify('点击另一座雷印台完成换防',1300);
  }
  return true;
}
function stormSky(t){
  if(reduced)return;
  ctx.save();
  ctx.lineWidth=2;ctx.strokeStyle='#bbebff5e';ctx.beginPath();
  for(let i=0;i<115;i++){
    const x=(i*827+1800-t*217%1800)%1800,y=(i*271+t*644)%992;
    ctx.moveTo(x,y);ctx.lineTo(x-7,y+21);
  }
  ctx.stroke();
  for(const [x,y] of [[271,44],[1386,54],[1275,819],[538,196],[1123,609]]){
    glow(x,y,75+14*Math.sin(4*t+x),'#ff9e392e');
  }
  ctx.restore();
}
