// Pending drafts live in the battle. Closing the panel to inspect the map
// never gives a new draw or implicitly pays for an option.
let sailAfterPick=false,inspected=0;
function treasureHUD(){
  const g=game,v=g.voyage,button=$('treasure');
  const stamp=[!!g.trial,v.offer?.scene,v.wind,...v.owned].join('/');
  if(button.dataset.stamp===stamp)return;
  button.dataset.stamp=stamp;
  const pending=v.offer,items=v.owned;
  button.classList.toggle('unclaimed',!!pending);
  const art=pending||!items.length?'<img src="'+artURL('r0')+'" alt="">':
    items.map(i=>'<img src="'+artURL('r'+i)+'" alt="">').join('');
  const label=pending?(pending.scene<0?'选遗物':'奇遇'):v.wind?winds[v.wind][0]:g.trial&&!items.length?'配遗物':'遗物 '+items.length;
  button.innerHTML='<span class="cache n'+(pending?1:items.length)+'">'+art+'</span><kbd>R</kbd><strong>'+label+'</strong>';
  button.title=(v.wind?winds[v.wind].join(' · '):'遗物与奇遇')+' (R)';
}
function openTreasure(auto=false){
  if(game.r)return Sea.open('bag');
  clearSelection();
  sailAfterPick=auto;
  inspected=game.voyage.owned[0]??0;
  show(game.voyage.offer?'find':'collection');
}
function yieldText(o){
  const signed=n=>(n>0?'+':'')+n;
  return [o.gold?'金币 '+signed(o.gold):'',o.life?'灯塔生命 '+signed(o.life):''].filter(Boolean).join('　');
}
function findPanel(){
  const v=game.voyage,{scene}=v.offer,first=scene===-1,story=encounters[scene];
  const stage=first?(game.depth?'星渊环港　／　无尽深渊':'潮汐防线　／　遗物远航'):
    '海上奇遇　／　第 '+(game.wave-1)+' 波已守住'+(game.depth&&game.wave===6?'　·　星核 +1':'');
  const heading=first?'启航遗物':story.name;
  const intro=first?'挑选一件随船出海的遗物。集齐两件同系遗物，就能唤醒共鸣。':story.story;
  const choices=[0,1,2].map(i=>{
    const o=v.option(i),r=relics[o.id],s=r&&schools[r.school],count=r?v.pieces(r.school):0;
    const icon=r?'r'+r.id:o.life?'i1':'i0';
    const note=first?s.desc:o.wind?'第 '+game.wave+' 波 · '+winds[o.wind][1]:'';
    const name=r?r.name:o.title;
    const tag=s?s.name+(count===1?' · 共鸣！':count>1?' · 已共鸣':''):'补给';
    const action=!v.canTake(game,i)?o.life<0?'生命不足':'金币不足':first?sailAfterPick?'携带并开战':'选择遗物':r?o.title:'收下补给';
    return '<button class="lootCard" style="--accent:'+(s?.color||'#ffdf6e')+'" data-act="take'+i+'" '+(v.canTake(game,i)?'':'disabled')+'>'+
      '<em>'+tag+'</em><img src="'+artURL(icon)+'" alt=""><strong>'+name+'</strong>'+
      '<span>'+(r?r.desc:'放弃本次遗物，立即获得补给。')+'</span>'+
      (first?'<small><b>两件 · '+s.power+'</b><br>'+note+'</small>':
      '<small class="terms"><b>'+(yieldText(o)||'免费获得')+'</b><br>'+(note||(count===1?'激活 '+s.power:'无额外代价'))+'</small>')+
      '<i>'+action+'</i></button>';
  }).join('');
  return '<div class="storyHead" style="--scene:url('+artURL('scene'+(first?4:scene))+')"><div>'+
    '<em>'+stage+'</em>'+
    '<h1>'+heading+'</h1>'+intro+'</div></div><div class="offers">'+choices+'</div>'+
    '<div class="lootFoot"><button data-act="collection">遗物图鉴 ›</button>'+
    (first?'<span>第 2、5、8 波后将触发奇遇</span>':
      '<span><img src="'+artURL('i1')+'">'+game.life+' / 20　<img src="'+artURL('i0')+'">'+game.gold+'</span>')+
    '<button data-act="redraw" '+(v.rerolled?'disabled':'')+'>'+(v.rerolled?'重抽已用完':'本局重抽 · 1 次')+'</button></div>';
}
function archiveNav(stories){
  const v=game.voyage;
  return '<div class="archiveNav"><button data-act="collection" class="'+(!stories?'current':'')+'">遗物图鉴　'+journal.discovered.length+' / 12</button>'+
    '<button data-act="stories" class="'+(stories?'current':'')+'">奇遇绘卷　'+journal.visited.length+' / 6</button>'+
    '<button data-act="'+(v.offer?'find':'close')+'">'+(v.offer?'返回选择':'返回战场')+' ›</button></div>';
}
function collectionPanel(){
  const v=game.voyage,trial=!!game.trial,r=relics[inspected],s=schools[r.school];
  const live=trial&&game.state==='ready'&&!game.clock;
  const cards=schools.map((school,j)=>{
    const n=v.pieces(j);
    return '<div class="relicRow" style="--accent:'+school.color+'"><span>'+school.name+'<small>'+(n>=2?'已共鸣':n+' / 2')+'</small></span>'+
      relics.filter(t=>t.school===j).map(t=>{
        const found=journal.discovered.includes(t.id);
        return '<button data-act="inspect'+t.id+'" class="'+(t.id===inspected?'selected ':'')+(v.has(t.id)?'owned':'')+'">'+
          '<img src="'+artURL('r'+t.id)+'" alt=""><span>'+t.name+'</span>'+(v.has(t.id)?'<b>✓</b>':found?'<b>★</b>':'')+'</button>';
      }).join('')+'</div>';
  }).join('');
  const action=live?'<button data-act="equip" class="'+(v.has(r.id)?'red':'gold')+'" '+(v.owned.length===2&&!v.has(r.id)?'disabled':'')+'>'+
    (v.has(r.id)?'卸下遗物':v.owned.length===2?'请先卸下一件':'装上遗物')+'</button>':
    '<b>'+(v.has(inspected)?'本局已携带':journal.discovered.includes(inspected)?'已收藏':'战役中获得后点亮收藏')+'</b>';
  const hint=v.wind?'第 '+game.wave+' 波　'+winds[v.wind].join(' · '):
    live?'试炼可自由搭配两件遗物　已装 '+v.owned.length+' / 2　开战后锁定':
    '✓ 本局携带　　★ 已收藏　　同系两件激活共鸣，每种共鸣只触发一份';
  return archiveNav(false)+'<div class="cabinet"><div>'+cards+'</div>'+
    '<section class="relicInfo" style="--accent:'+s.color+'"><img src="'+artURL('r'+inspected)+'" alt=""><h1>'+r.name+'</h1>'+
      '<div>'+r.desc+'</div><div class="bonus"><b>'+s.name+' · '+s.power+'</b><br>'+s.desc+'</div>'+action+'</section></div>'+
    '<div class="archiveHint">'+hint+'</div>';
}
function storiesPanel(){
  const explore=encounters.map((e,i)=>{
    const seen=journal.visited.includes(i);
    return '<button class="voyageTile" '+(seen?'data-act="story'+i+'"':'disabled')+'><img src="'+artURL('scene'+i)+'" alt=""><div><b>'+e.name+'</b><small>'+
      (seen?(game.voyage.seen.includes(i)?'本局到访 ›':'回看 ›'):'待探索')+'</small></div></button>';
  }).join('');
  return archiveNav(true)+'<div class="storyTiles">'+explore+'</div><div class="archiveHint">每场战役随机遇见三处地点，作出选择后点亮画卷。</div>';
}
function storyPanel(i){
  const scene=encounters[i];
  const options=scene.options.map((o,j)=>{
    const items=[j<2?'遗物一件':'',yieldText(o),o.wind?'下一波'+winds[o.wind][1]:''].filter(Boolean);
    return '<div><b>'+o.title+'</b><br>'+items.join(' · ')+'</div>';
  });
  return archiveNav(true)+'<article class="storyPage"><img src="'+artURL('scene'+i)+'" alt=""><section>'+
    '<h1>'+scene.name+'</h1><p>'+scene.story+'</p>'+options.join('')+'</section></article>'+
    '<div class="lootFoot"><button data-act="stories">‹ 返回绘卷</button><span>回看记录不会改变当前战局</span></div>';
}
function treasureAction(val){
  const v=game.voyage;
  if(val.startsWith('take')&&modal==='find'){
    const proceed=sailAfterPick;
    if(v.take(game,Number(val.slice(4)))){
      show('');sync();
      if(proceed)launch();
    }
  }else if(val.startsWith('story')){
    if(journal.visited.includes(Number(val.slice(5))))show(val);
  }else if(val==='redraw'){
    if(v.redraw(game)){tone(430,1250,.23,.07);show('find')}
  }else if(val.startsWith('inspect')){
    inspected=Number(val.slice(7));show('collection');
  }else if(val==='equip'){
    if(v.equip(game,inspected)){sync();show('collection')}
  }else return false;
  return true;
}
function discover(o,scene){
  if(o.id!==null&&!journal.discovered.includes(o.id))journal.discovered.push(o.id);
  if(scene>=0&&!journal.visited.includes(scene))journal.visited.push(scene);
  const r=relics[o.id],v=game.voyage;
  const pair=r&&v.pieces(r.school)===2;
  const result=[r?.name,yieldText(o),pair?'共鸣 · '+schools[r.school].power:'',o.wind?'第 '+game.wave+' 波 · '+winds[o.wind][0]:''];
  notify(result.filter(Boolean).join('　'),2600);
  tone(350,1630,.43,.09,'triangle');
  particles(game.hero,r?schools[r.school].color:'#ffdd75',26,155);
  effect('ring',game.hero,.62,{radius:137,color:'#ffd569'});
}
function relicEffect(p,key){
  const color=['crown','boots','cleave','meteor'].includes(key)?'#d59aff':
    ['sand','thunder'].includes(key)?'#76feff':'#ffb436';
  if(key==='thunder'){
    lightning([{x:p.x-33,y:p.y-245},{x:p.x,y:p.y-24}]);
    accent('thunder',.3,()=>tone(2650,66,.38,.21,'noise'));
  }else if(key==='meteor'){
    effect('starfall',p,.62,{color});punch(4,.026);
    tone(810,41,.39,.13,'triangle');
  }else if(key==='crown'||key==='sand'){
    effect('label',{x:p.x,y:p.y-80},.8,{color,str:key==='crown'?'王冠 · 冷却减半':'冷却 −4 秒'});
  }else if(key==='cleave'){
    effect('heroFx',{x:p.x,y:p.y-35},.29,{name:'strike',color,from:{x:2*p.x-game.hero.x},id:3});
  }else if(key==='fireball'){
    tone(1700,81,.48,.1,'noise');
  }else if(key==='keg'){
    explosion(p,'lava',110);impactSound(0,'lava');
  }
  const radius={thunder:67,meteor:155,boots:138,gear:47,fury:88,fireball:63}[key];
  if(radius)effect('ring',p,.44,{radius,color});
  particles(p,color,radius?9:5,138);
}
function drawStarfall(f,t){
  const k=reduced?1:Math.min(1,t*4);
  const end={x:f.x+180*(1-k),y:f.y-330*(1-k)};
  line([{x:end.x+96,y:end.y-178},end],'#932bfd85',40*(1-t));
  line([{x:end.x+96,y:end.y-178},end],'#fed7ff',12*(1-t));
  glow(end.x,end.y,124*(1-t),'#bc4dff');
  star(end.x,end.y,53*(1-t),'white');
  for(let i=0;i<8;i++){
    const a=i*tau/8+t;
    star(end.x+134*t*Math.cos(a),end.y+98*t*Math.sin(a),13*(1-t),'#f9e5ff');
  }
}
function resonate(index){
  const items=game.voyage.owned.filter(i=>relics[i].school===index);
  effect('resonance',{x:1240,y:0},1.46,{index,items});
  tone(180+index*70,990,.22,.06,'triangle');
}
function drawResonance(f,t){
  // Anchor above the cache in screen space, even on tall or rotated phones.
  const school=schools[f.index];
  const lift=reduced?0:Math.max(0,1-t*6)*17;
  ctx.translate(f.x,(frameH-245-oy+lift)/ys);
  ctx.scale(1,1/ys);
  ctx.beginPath();ctx.roundRect(-122,-28,244,56,25);
  ctx.fillStyle='#0a1834ed';ctx.fill();ctx.strokeStyle=school.color;ctx.lineWidth=3;ctx.stroke();
  f.items.slice(0,2).forEach((id,j)=>imageAt('r'+id,-92+j*42,20,43));
  textAt(school.power,31,10,28,school.color);
}
