let marching=false,goal=null;
function heroHit(p){
  return game.team.filter(h=>!h.down&&Math.abs(p.x-h.x)<48&&p.y>h.y-102&&p.y<h.y+15)
    .sort((a,b)=>b.y-a.y)[0];
}
function heroMove(p){
  clearSelection();
  if(!game.active.move(game,p))notify(game.active.down?'英雄正在休整':'请把英雄派到道路上');
  else saveNow();
}
function heroCast(){
  clearSelection();
  const h=game.active;
  if(!h.cast(game)){
    notify(h.down?'英雄正在休整':h.jump?'英雄即将落地':h.cd?'技能冷却中 · '+Math.ceil(h.cd)+' 秒':
      h.id===2&&game.enemies.length?'移动到防御塔附近再超频':h.info.action,2300);
  }else saveNow();
  sync();
}
function heroHUD(){
  twinHUD();
  const h=game.active,m=$('hero'),e=$('ability');
  if(m.dataset.hero!==String(h.id)){
    m.dataset.hero=h.id;
    m.querySelector('img').src=artURL('h'+h.id);
    e.querySelector('img').src=artURL('k'+h.id);
    e.setAttribute('aria-label',h.info.skill);
    e.title=h.info.skill+' (E) · '+h.info.action;
    $('actions').style.setProperty('--hero',h.info.color);
  }
  m.querySelector('strong').textContent=h.down?'休整 '+Math.ceil(h.down):h.canSpec?'可专精 ↑':game.mate?(h.second?'副':'主')+' Lv.'+h.level:game.canRecruit?'选英雄':'英雄 Lv.'+h.level;
  m.classList.toggle('shine',h.canSpec);
  m.querySelector('em').style.width=h.hp/h.max*100+'%';
  const inRange=h.id!==2||h.coverage(game)>0;
  e.querySelector('strong').textContent=!inRange&&!h.cd?'靠近炮塔':h.info.skill;
  const cd=Math.max(h.down,h.cd),mask=e.querySelector('i');
  mask.textContent=cd?Math.ceil(cd):'';
  mask.style.background=cd?'conic-gradient(#07142aca '+360*cd/(h.down>h.cd?8:h.cooldown)+'deg,transparent 0)':'';
  e.classList.toggle('shine',game.state==='fight'&&inRange&&!cd&&!h.jump);
}
function totalWaves(){return journal.mastery.reduce((a,b)=>a+b,0)-journal.pairedWaves}
function available(id){return !!game.trial||totalWaves()>=roster[id].unlock}
function crewPanel(id,btn,row){
  const h=game.team.find(v=>v.id===id),r=roster[id],active=!!h,locked=!game.canRecruit;
  const portrait=(v,i)=>'<button data-act="crew'+i+'" style="--accent:'+v.color+'" class="portrait'+(id===i?' chosen':'')+'">'+
    '<img src="'+artURL('h'+i)+'" alt=""><strong>'+v.name+'</strong><small>'+v.role+'</small>'+
    '<em>'+(game.team.some(h=>h.id===i)?(game.hero.id===i?'主将':'副将'):!available(i)?'再守 '+(v.unlock-totalWaves())+' 波':'熟练 '+journal.mastery[i])+'</em></button>';
  const paths=r.paths.map(([name,desc],j)=>{
    const enabled=active&&h.canSpec;
    return '<button class="path'+(active&&h.path===j?' learned':'')+'" '+(enabled?'data-act="path'+j+'"':'disabled')+'>'+
      '<b>'+name+'</b>'+desc+(enabled?'<i>选择 ›</i>':active&&h.path===j?'<i>已习得</i>':'')+'</button>';
  });
  const status=active?'Lv.'+h.level+'　'+(h.next?'经验 '+h.xp+' / '+h.next:'满级')+'　熟练 '+journal.mastery[id]:
    available(id)?'熟练 '+journal.mastery[id]+' 波':'累计守住 '+r.unlock+' 波解锁';
  let action=r.action;
  if(h?.gear.path===0){
    if(id===1)action=action.replace('6 秒','9 秒');
    if(id===2)action=action.replace('7 秒','10 秒');
    if(id===3)action=action.replace('35%','45%');
  }else if(h?.gear.path===1&&id===2)action=action.replace('半伤','85% 伤害的');
  const tip=!available(id)?'首领试炼可自由体验全部英雄':!active&&locked?'本局英雄已锁定':
    active&&h.canSpec?'选择一项专精，本局生效':active&&h.path!==null?'专精已生效 · 本局保留':game.trial?'试炼全英雄开放 · 3 级出战':'全队击败 8 名敌人即可选择专精';
  return '<span class="crewHint">拖动头像换位</span><span class="crewHint hot">X 切换 · E 施法 · D 共鸣</span><h1>英雄港湾</h1><div class="crew">'+roster.map(portrait).join('')+'</div>'+
    '<section class="skillInfo"><img src="'+artURL('k'+id)+'" alt=""><b>'+r.skill+'　·　'+Number((h?.cooldown||r.cd).toFixed(2))+' 秒</b><small>'+status+(h?.gear.set>=0?' · '+Armory.sets[h.gear.set]+'套装':'')+'</small>'+
    '<div>'+(h?.gear.path>=0?Armory.paths[id][h.gear.path]+'　':'')+action+'</div><div><b>天赋</b>　'+r.trait+'</div></section>'+
    '<div class="talents">'+paths.join('')+'</div>'+
    row(btn('tavern','酒馆'),btn('journal','日志'),'<span class="tip">'+tip+'</span>',btn(!active&&!locked&&available(id)?'recruit'+id:'close',
      !active&&!locked&&available(id)?'派遣出战':'返回战场','gold'));
}
function heroAction(val){
  const id=Number(val.at(-1));
  if(val.startsWith('recruit')){
    if(available(id)&&game.recruit(id)){
      journal.lineup=game.team.map(h=>h.id);game.modified=true;
      show('');sync();saveNow();onHeroEvent('rally',game.hero);
      notify(game.hero.info.name+'出战 · 拖动英雄换位，按 E 施放技能',2100);
    }
  }else if(val.startsWith('path')){
    const h=game.team.find(v=>v.id===Number(modal.at(-1)));
    if(h?.specialize(id)){
      show('');sync();saveNow();onHeroEvent('rally',h);
      notify('专精已习得 · '+h.info.paths[id][0]);
    }
  }else return false;
  return true;
}
function onHeroEvent(name,p,v,detail){
  const h=[p,v,detail].find(o=>o instanceof Hero)||game.active,color=h.info.color;
  const from={x:h.x,y:h.y-43};
  if(name==='level'||name==='fallen'||name==='rally'||name==='spark'){
    particles(p,color,name==='level'?26:9,132);
    if(name==='spark')return;
    effect('ring',p,.46,{color,radius:name==='level'?107:65});
    if(name!=='rally')effect('label',{x:p.x,y:p.y-94},1.2,{str:name==='level'?'Lv.'+h.level:'休整 8 秒',color});
    if(name==='level'&&h.canSpec)notify('英雄已升至 2 级 · 点头像选择专精',2200);
    tone(290,name==='fallen'?84:1160,.26,.06,'triangle');
  }else if(name==='strike'){
    effect('heroFx',War.point(v),.24,{name,color,from,id:h.id});
    tone(h.id===1?1320:490,120,.13,.052,h.id===1?'sine':'noise');
  }else if(['anchor','forge','vortex','blink'].includes(name)){
    const unit=name==='blink'?v:p,dest=unit.z?War.point(unit):unit;
    effect('heroFx',dest,.78,{name,from,id:h.id,color});
    effect('shockwave',dest,.55,{radius:name==='anchor'?v:name==='forge'?330:name==='vortex'?172:121,color});
    particles(dest,color,24,203);
    punch(h.id===0||h.id===2?6:3,.036);
    tone([220,380,125,1650][h.id],[32,1720,53,124][h.id],.55,.22,'triangle');
    tone([850,2550,3550,5200][h.id],h.id===1?5000:65,.55,.34,'noise');
  }
}
function drawHeroFx(f,t){
  const {x,y,color,from,name,id}=f;
  const k=reduced?1:Math.min(1,t*3);
  if(name==='strike'){
    if(id===1){
      const pt=i=>({x:from.x+(x-from.x)*i,y:from.y+(y-from.y)*i});
      line([pt(Math.max(0,t-.33)),pt(t)],color,8);
      glow(pt(t).x,pt(t).y,22,color);
    }else{
      ctx.translate(x,y);ctx.rotate((x>from.x?1:-1)*(1-t*2));
      for(const w of [11,4]){
        ctx.beginPath();ctx.arc(0,-28,46,.2,2.6);
        ctx.lineWidth=w;ctx.strokeStyle=w===4?'white':color;ctx.stroke();
      }
    }
    return;
  }
  if(name==='anchor'){
    const tip={x:from.x+(x-from.x)*k,y:from.y+(y-from.y)*k-109*Math.sin(Math.PI*k)};
    line([from,tip],'#10213d',12);
    ctx.setLineDash([9,6]);line([from,tip],'#ffe282',7);ctx.setLineDash([]);
    ctx.translate(tip.x,tip.y-44);ctx.rotate(5*(k-1));imageAt('k0',0,61,137);
  }else if(name==='blink'){
    ctx.globalAlpha*=.7;
    imageAt('h3',from.x,from.y+43,96);
    line([from,{x,y:y-40}],color,21);line([from,{x,y:y-40}],'#99fff5',6);
    ctx.globalAlpha=Math.min(1,2*(1-t));
    for(const d of [-1,1]){
      const r=55+55*k;
      line([{x:x-r*d,y:y-50-r},{x:x+r*d,y:y-50+r}],'#91fff6',10*(1-t));
    }
    imageAt('k3',x,y+10,145);
  }else if(name==='forge'){
    ctx.translate(x,y-58-(1-k)*122);ctx.rotate(.98*(1-k));imageAt('k2',0,32,146);
  }else glow(x,y,153,'#96ffff');
}
function drawOrders(h){
  if(h.zone){
    const z=h.zone;
    ctx.save();ctx.translate(z.x,z.y);ctx.scale(1,squash);
    ctx.globalAlpha=Math.min(.8,z.left);
    if(!reduced)ctx.rotate(-now*2.9);
    ellipse(0,0,172,172,'#0b70ba9c','#97ffff',4);
    imageAt('k1',0,172,344);
    ctx.restore();
  }
  if(h.boost){
    ellipse(h.x,h.y,330,330*squash,'#ffb40028','#ffc049',4);
    game.pads.forEach((p,i)=>{
      if(!game.slots[i]||!h.buff(p))return;
      const point={x:p.x,y:p.y-24};
      line([h,point],'#d43918',6);line([h,point],'#ffec7c',3);
      ellipse(p.x,p.y,63,36,'#ff882541','#ffdd62',6);
      for(let j=0;j<4;j++){
        const k=(now+j/4)%1;
        star(p.x+Math.sin(j*4)*37,p.y-120*k,10*(1-k),'#fff98e');
      }
    });
  }
  const ordering=h===game.active&&(marching||drag?.hero);
  if(!ordering&&!h.jump)return;
  const to=ordering?(goal||h):h.jump.to;
  if(ordering)rangeAt(to,h.id===2?330:h.range);
  if(ordering&&h.id===2){
    game.pads.forEach((p,i)=>{
      if(game.slots[i]&&h.covers(p,to))ellipse(p.x,p.y,61,35,'#ffcf353e','#ffee82',6);
    });
    const count=h.coverage(game,to);
    textAt(count?'超频 × '+count:'未覆盖炮塔',to.x,to.y-124,25,count?'#ffea6c':'#ffa388');
  }
  ctx.save();ctx.setLineDash([9,10]);line([h,to],'#124568',8);line([h,to],'#fff28a',4);ctx.restore();
  ellipse(to.x,to.y,51,26,'#29eed777','#fffc97',4);
  if(ordering&&goal){
    ctx.save();ctx.globalAlpha=.5;imageAt('h'+h.id,to.x,to.y,103);ctx.restore();
  }
}
function drawHero(h){
  const {x,y,down,info,jump,face}=h;
  const flight=jump&&!reduced?Math.sin(jump.time/jump.duration*Math.PI):0;
  const swing=reduced?0:Math.sin(Math.min(1,(info.delay-h.reload)/.29)*Math.PI);
  const duet=game.duo?.field;
  const assist=!reduced&&duet?Math.sin(Math.PI*Math.min(1,duet.time/.58))*39:0;
  const rise=assist+flight*135+swing*13+(reduced?0:Math.sin(now*3)*2);
  ellipse(x,y,43,19,'#17253988','#07284e',7);
  ellipse(x,y,43,19,null,info.color,4);
  if(down){textAt('+'+Math.ceil(down),x,y+7,28,'#a6ffd8');return}
  ctx.save();
  ctx.translate(x+swing*face*17,y+4-rise);
  ctx.scale(face*(h.id===3?-1:1),1);
  ctx.rotate(.13*swing+.2*flight);
  imageAt('h'+h.id,0,0,101);
  ctx.restore();
  const top=y-106-rise;
  ctx.fillStyle='#071e39';ctx.fillRect(x-34,top-4,68,13);
  ctx.fillStyle='#5affac';ctx.fillRect(x-31,top-1,62*h.hp/h.max,7);
  if(h.barrier)ellipse(x,y-50,62,70,'#ffbf3533','#ffe581',4);
  if(game.mate&&game.active===h)star(x,top-20,12,'#fff19d');
  if(h.canSpec)textAt('↑',x+41,top+10,27,'#ffe565');
}
