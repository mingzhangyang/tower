// Projected water trails stay inside the lagoon. Each fleck falls inward at
// its own radius, accelerating as it approaches the eye of the vortex.
function drawAbyss(){
  const t=reduced?0:now,high=game.tide.high;
  const storm=game.arena==='storm';
  if(storm)stormSky(t);
  const light=storm?(high?'#ffaf51':'#ffc45b'):high?'#55f8ff':'#e38aff';
  ctx.save();ctx.translate(849,439);ctx.scale(1,.58);
  ctx.globalCompositeOperation='lighter';
  for(let j=0;j<6;j++){
    const pts=[];
    for(let i=0;i<=52;i++){
      const k=i/52,a=t*.42+j*tau/6+3.4*k,r=34+206*k;
      pts.push({x:r*Math.cos(a),y:r*Math.sin(a)});
    }
    const grad=ctx.createRadialGradient(0,0,26,0,0,232);
    grad.addColorStop(0,'#84beff00');grad.addColorStop(.38,light+'55');grad.addColorStop(1,light+'00');
    line(pts,grad,9);line(pts,grad,3);
  }
  for(let j=0;j<77;j++){
    const k=1-((t*.235+j*.73)%1),r=38+k*202,a=t*.82+j*7.23+3.1*k;
    star(r*Math.cos(a),r*Math.sin(a),Math.sin(k*Math.PI)*(j%3+1.8),storm?'#ffce44':'#7fdfff');
  }
  ctx.restore();
  glow(1564,storm?105:199,86+Math.sin(t*2)*11,'#ffde83b3');
  for(const [x,y] of [[698,294],[1194,416],[664,66],[281,695],[489,98],[1546,753],[990,56],[1208,706],[131,329]]){
    const b=.5+.5*Math.sin(t*2+x);
    glow(x,y,24+22*b,'#25efff60');star(x,y,7*b,'#ecffff');
  }
  game.pads.forEach((p,i)=>{
    if(i===2)return;
    ellipse(p.x,p.y+20,58,35,'#02133bb0','#7ceeff',2);
    basaltPad(p);
    ellipse(p.x,p.y+6,58,40,null,'#75ecff9e',3);
  });
}
function drawDeepEnemy(e){
  const {x,y,kind,size}=e,t=reduced?0:game.clock;
  if(kind===8){
    glow(x,y-49,113,'#dc57ff9a');
    for(let i=0;i<2;i++){
      const a=i*Math.PI+t*2;
      ctx.beginPath();ctx.ellipse(x,y,80,35,0,a,a+2.3);
      ctx.strokeStyle='#efafff';ctx.lineWidth=4;ctx.stroke();
    }
  }else if(kind===9&&e.shield){
    ellipse(x,y-33,49,46,'#ffd11a42','#ffe057',3);
    glow(x-28,y-61,33,'#ffad3f');
  }else if(kind===10){
    ellipse(x,y,43,20,'#23f7854f','#77ffc2',3);
    for(let i=0;i<4;i++){
      const a=i*Math.PI*.5+t*1.4;
      star(x+43*Math.cos(a),y+20*Math.sin(a),5,'#ceff94');
    }
  }else if(kind===11&&e.burst){
    const trail=e.route.slice(Math.max(0,Math.floor(e.s-104)),Math.floor(e.s)+1).filter((_,i)=>i%7===0);
    if(trail.length>1){line(trail,'#42efffa6',21);line(trail,'#fffd9c',6)}
  }
}
function drawGate(){
  const boss=game.boss;
  if(boss?.kind!==8||!boss.cast)return;
  const c=boss.cast,{x,y}=boss.route[c.gate],t=reduced?0:game.clock;
  ctx.save();
  ctx.setLineDash([7,14]);ctx.lineDashOffset=-t*61;
  const path=boss.route.slice(Math.floor(boss.s),c.gate+1).filter((_,i)=>i%5===0);
  line(path,'#3e1459',10);line(path,'#ffc0ff',5);ctx.restore();
  ctx.save();ctx.translate(x,y);ctx.scale(1,.66);
  glow(0,0,117,'#850ce2');
  ellipse(0,0,70,70,'#1c033dd9','#f881ff',6);
  ctx.beginPath();ctx.arc(0,0,79,-tau/4,tau*(c.left/c.duration-.25));
  ctx.lineWidth=7;ctx.strokeStyle='#fff281';ctx.stroke();
  for(let j=0;j<12;j++){
    const a=j*tau/12+t*1.83;
    star(56*Math.cos(a),56*Math.sin(a),j%2?5:10,'#f5a7ff');
  }
  ctx.restore();
  const top=y<280?y+89:y-70;
  textAt('点击封门',x,top,24,'#fff193');
  textAt(c.left.toFixed(1)+'s',x,y+10,28);
}
function abyssEvent(name,p,v){
  if(name==='undertow'){
    effect('recede',{x:0,y:0},.74,{route:p});
  }else if(name==='warp'||name==='seal'){
    const color=v?'#f895ff':'#8ffffb';
    for(const pos of v?[p,v]:[p]){
      particles(pos,color,25,206);
      effect('ring',pos,.6,{color,radius:112});
    }
    punch(5,.026);tone(v?143:980,v?1130:235,.45,.16,'triangle');
    if(!v)notify('星门已封印 · 海妖陷入眩晕',1450);
  }else if(name==='healer'){
    effect('ring',p,.51,{color:'#4affae',radius:194});
  }else if(name==='mend'){
    effect('label',{x:p.x,y:p.y-64},.56,{str:'✚',color:'#6dff97'});
    effect('tether',p,.38,{to:{x:v.x,y:v.y-38}});
  }else if(name==='crack'){
    debris(p,'ice','#ffbc27',10,83);tone(740,120,.17,.08,'noise');
  }else if(name==='boltRun'){
    particles(p,'#fff366',9,110);
  }
}
function drawRecede(f,t){
  const s=Math.floor(game.stage.fork+(f.route.length-400)*(1-t));
  const path=f.route.slice(Math.max(0,s-190),s).filter((_,i)=>i%6===0);
  if(path.length<2)return;
  line(path,'#16adff61',51);line(path,'#bffaff',5);
  for(let i=0;i<path.length;i+=5)star(path[i].x,path[i].y,8,'white');
}
const blueprints=[
  ['r6','日冕火力','全塔伤害','15%'],
  ['r5','星轨机芯','全塔攻速','10%'],
  ['r11','英魂共振','英雄伤害','30%']
];
function forgePanel(btn,row){
  const d=game.depth,live=game.state==='ready';
  const items=blueprints.map(([icon,name,boost,by],i)=>{
    const price=d.price(i);
    return '<button class="blueprint" data-act="smith'+i+'" '+(!live||price>game.gold?'disabled':'')+'>'+
      '<img src="'+artURL(icon)+'" alt=""><strong>'+name+'</strong><b>Lv.'+d.ranks[i]+'</b>'+
      '<span>'+boost+' +'+by+'</span><small>'+(i===2?'怒潮冷却 −1 秒，最低 8 秒':'每级加成相加，本局有效')+'</small>'+
      '<em>'+(!live?'战后可锻造':price?coin+price:'消耗 1 星核')+'</em></button>';
  });
  const hpPrice=d.price(3);
  return '<h1>深渊星炉</h1><div class="forgeStats">'+coin+' '+game.gold+'　·　星核 <b>'+d.cores+'</b>　·　'+d.score+' 分　·　已击败精英 '+d.elites+'</div>'+
    '<div class="prints">'+items.join('')+'</div>'+
    '<div class="forgeTip">每守住 5 波获得 1 枚星核，锻造时优先消耗星核。修复灯塔只消耗金币。</div>'+
    row('<button class="blue" data-act="smith3" '+(!live||game.life===20||game.gold<hpPrice?'disabled':'')+'>'+
      (game.life===20?'灯塔已满血':'修复 3 点　'+coin+hpPrice)+'</button>',btn('intel','波次情报'),btn('close','返回战场','gold'));
}
function abyssIntel(btn,row){
  const x=game.expedition,port=x?.current;
  const n=x?2*x.path.length:game.trial?game.wave:Math.ceil(game.wave/5)*5;
  const current=x?waveBoss(x.plan(n)[0]):game.trial||bossAt(game.wave);
  const b=beasts[current];
  const portrait=b?'e'+current:chartIcon(x.path.at(-1));
  const caption=b?'第 '+n+' 波　'+b.name:port.name;
  const tip=b?b.tip:port.hazard;
  const ids=[0,1,2,3,4,9,10,11],d=game.depth;
  if(d?.sky)for(let k=17;k<=20;k++)if(game.order.includes(spawnCode(k))){
    const empty=ids.findIndex(i=>!game.order.includes(spawnCode(i)));
    if(empty<0)ids.push(k);else ids[empty]=k;
  }
  const unit=id=>{
    const m=beasts[id],count=game.order.split(spawnCode(id)).length-1;
    return '<div class="abyUnit '+(count?'':'empty')+'"><img src="'+artURL('e'+id)+'" alt=""><b>'+m.name+' ×'+count+'</b><span>'+m.desc+'</span></div>';
  };
  return '<h1>'+ (x?port.name+' · 第 '+game.wave+' 波':d?'深渊第 '+game.wave+' 波':'首领试炼')+'</h1>'+
    '<div class="nextLord"><img src="'+artURL(portrait)+'"><div><b>'+caption+'</b><br>'+tip+'</div></div>'+
    '<div class="abyRoster">'+ids.map(unit).join('')+'</div>'+
    (x?'守住奖励　'+port.prize+' · '+port.perk:d?'当前 '+d.score+' 分　·　个人最佳 '+journal.deepest+' 波 / '+journal.highScore+' 分':'守住本波并击败首领，首领逃脱立即失败')+
    row(btn('forecast','潮汐预报'),x?btn('chart','远征航线'):d?btn('smith','深渊星炉'):'',btn('close','返回战场','gold'));
}
function depthHUD(){
  const d=game.depth,b=$('forge');
  b.hidden=!d;
  if(!d)return;
  b.style.top=(oy+ys*440)+'px';
  b.classList.toggle('lit',d.cores>0);
  b.querySelector('b').textContent=d.cores?'星炉 · '+d.cores+' 核':'深渊星炉';
  b.querySelector('small').textContent=d.score+' 分';
}
