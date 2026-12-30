const Sea=(()=>{
 const F=Forbidden,P=Pact,D=Depths,A=Archive,key='tidewatch.v13.sea'
 let a=A.fresh(),trial,page,zoom=1,dx=0,dy=0,notice='',failed=false
 let previous=null,conflict=false,protectedRaw=false
 try{previous=localStorage.getItem(key);if(previous)a=A.decode(JSON.parse(previous))}
 catch{failed=protectedRaw=true}
 // A tab that has fallen behind must never overwrite a newer checkpoint.
 function stale(){
  if(conflict)return true
  try{conflict=localStorage.getItem(key)!==previous}catch{failed=true}
  if(conflict)flash('另一页面已更新航程，请刷新本页')
  return conflict
 }
 const root=document.createElement('section'),bar=document.createElement('div')
 root.id='deep';bar.id='deepBar';root.hidden=bar.hidden=true
 $('game').append(root,bar)
 const current=()=>trial||a.run
 const tracks=['assets/sea0.mp3','assets/sea1.mp3','assets/sea2.mp3']
 const threats=['甲壳步兵','装甲舰群','高空突袭','祭司与雷鳗']
 const studies=['海蛇入池','初始三选一','商店八折','海币 +80','第四种抉择','远航预览','重抽 +1','金帆外观']
 const btn=(act,label,cls='',off=false)=>'<button data-do="'+act+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>'
 const icon=i=>'<i class="sigil" style="background-position:'+i%6*20+'% '+Math.floor(i/6)*20+'%"></i>'
 const relic=i=>icon(i+12)+'<span class="q'+P.grade(i)+'">'+P.relics[i][0]+'<small>'+P.relics[i][1]+'</small></span>'
 const pact=(r,i)=>icon(i)+'<span>'+P.contracts[i][0]+' · '+P.contracts[i][1]+'<small>'+(P.has(r,i)&&!P.bad(r,i)?'已觉醒':P.contracts[i][2]+' ／ '+P.contracts[i][3]+' '+(r.curses[i]||0)+' / '+P.contracts[i][4])+'</small></span>'
 const row=(...s)=>'<div class="drow">'+s.join('')+'</div>'
 const head=(name,desc='')=>'<h2>'+name+'</h2><p>'+desc+'</p>'
 const chapter=r=>Math.floor((r.path.length-1)/4)
 function save(){
  if(game?.r&&!trial&&a.run===game.r&&a.run.phase==='battle')a.run.field=A.snapshot(game)
  if(protectedRaw||stale())return
  try{
   const raw=JSON.stringify(a)
   if(raw!==previous)localStorage.setItem(key,raw)
   previous=raw;failed=false
  }catch{if(!failed)flash('保存失败 · 请导出航海日志');failed=true}
 }
 function restore(b){
  // A backup cannot roll back the local settlement ledger.
  if(a.paid.length&&a.paid.some(id=>!b.paid.includes(id))){
   if(!a.run&&b.run&&!a.paid.includes(b.run.id))a.run=b.run
  }else a=b
  protectedRaw=failed=false;save()
 }
 function start(seed,d,daily=false,boss=-1){
  const fixed=daily||boss>=0,r=F.create(seed,d,fixed?[]:a.tech.slice())
  r.id=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  r.daily=daily;r.team=fixed?[0,1]:journal.lineup.slice()
  if(!fixed&&journal.armory)r.armory=Armory.decode(journal.armory)
  r.fleet=fixed?Fleet.fresh():{...journal.fleet,tech:journal.fleet.tech.map(n=>Math.min(n,2)),levels:journal.fleet.levels.map(n=>Math.min(n,2))}
  r.legacy=F.sample(r,'legacy',Array.from({length:12},(_,i)=>i),2)
  r.reward=P.pool(r,r.tech.includes(1)?3:1,3);r.phase='initial'
  if(boss>=0){
   trial=r;r.trial=true;r.path=Array(4*(boss+1)).fill(0);r.node=r.map[r.path.length-1][0];r.phase='prepare'
   P.give(r,0);P.give(r,3);P.sign(r,4);P.sign(r,5);return fight(r)
  }
  a.run=r;open()
 }
 function fight(r){
  root.hidden=true;clearSelection();speed=1;$('speed').querySelector('span').textContent='1×'
  r.phase='battle';game=A.resume(r,r.field,onEvent);music.src=tracks[game.chapter];music.volume=a.volume
  prepareScene();save()
 }
 function home(){
  save();trial=null;root.hidden=true;bar.hidden=true
  if(game.r){music.src='assets/theme.mp3';music.volume=.26;loadSlot(journal.last)}
  show('home')
 }
 function gate(){
  const r=a.run,last=a.history[0]
  return head('禁忌海域','第十三卷　／　无灯之海　 ·　九场防御，三次抉择')+
   (r?row(btn('resume','继续航程　›　'+r.seed+' · '+r.path.length+'/12','prime'),btn('abandon','放弃并结算一半')):
   row('<input id="seed13" maxlength="40" placeholder="自定义种子 · 留空随机">','<select id="risk13">'+Array.from({length:a.danger},(_,i)=>'<option value="'+(i+1)+'">危险 '+(i+1)+'</option>').join('')+'</select>',btn('new','开启远征','prime'))+
   row(btn('daily','每日挑战 · UTC'),last?btn('again','重试上次种子'):''))+
   row(...F.bosses.map((b,i)=>btn('trial:'+i,'<img src="'+artURL('lord'+i)+'">'+b+' · 试炼','trial')))+
   row(btn('lab','深渊研究所 · ◆ '+a.crystals),btn('home','返回母港'))
 }
 function lab(){
  return head('深渊研究所','永久结晶 ◆ '+a.crystals+'　／　最佳章节 '+a.best+'　／　通关 '+a.wins+'　／　最高危险 '+a.highest)+
   row(...studies.map((s,i)=>btn('study:'+i,s+(a.tech.includes(i)?' ✓':' · 6 ◆'),'',a.tech.includes(i)||a.crystals<6)),
    btn('hard','危险 '+Math.min(10,a.danger+1)+' · 通关当前等级后 10 ◆','',a.danger>=10||a.highest<a.danger||a.crystals<10))+
   '<p>击败　'+a.lords.map(i=>F.bosses[i]).join('　')+'　净化　'+a.pure.map(i=>P.contracts[i][0]).join('　')+'</p><p>联动　'+a.seen.map(i=>P.combos[i][0]).join('　')+'</p>'+
   (a.bestTeam?'<p>最佳　'+a.bestTeam.team.map(i=>roster[i].name).join(' + ')+' · '+Fleet.ships[a.bestTeam.ship][0]+' · '+a.bestTeam.bag.map(i=>P.relics[i][0]).join(' / ')+'</p>':'')+
   row(btn('gate','返回禁忌之门'),btn('history','航程记录'),btn('collection','收藏 '+a.found.length+'/24'))
 }
 function chart(r){
  const z=r.path.length,c=Math.floor(z/4),allowed=F.choices(r)
  const pos=(i,j)=>[176+(i%4)*355,295+(j-(r.map[i].length-1)/2)*190]
  let lines='',points=''
  for(let i=c*4;i<c*4+4;i++)r.map[i].forEach((n,j)=>{
   const [x,y]=pos(i,j),done=r.path[i]===j,on=i===z&&allowed.includes(j),fog=!r.scout&&i>z+(r.tech.includes(5)?2:1)
   if(i%4!==3)for(const k of n.next){
    const [u,v]=pos(i+1,k)
    lines+='<path d="M'+x+' '+y+' Q'+(x+165)+' '+(y-60)+' '+u+' '+v+'" stroke="'+(done||on?'#eec76e':'#8598bc77')+'"/>'
   }
   const detail=n.type<3?threats[n.threat]+' · '+['遗物','双倍风险','传奇'][n.type]:['寻宝','契约','补给','修复','抉择','异变','合成'][n.type-3]
   points+='<div class="islet" style="left:'+x+'px;top:'+y+'px">'+btn('go:'+j,fog?'迷雾':icon([17,3,19,31,0,20,32,2,10,13][n.type])+'<span>'+(n.type===2?F.bosses[c]:F.types[n.type])+'<small>'+detail+'</small></span>',on?'active':done?'visited':'',!on)+'</div>'
  })
  const [x,y]=z%4?pos(z-1,r.path[z-1]):[60,290]
  return '<div id="dchart"><div id="ocean13"><svg width="1450" height="590">'+lines+'</svg>'+points+'<img id="vessel13" style="left:'+x+'px;top:'+(y-40)+'px" src="'+artURL('ship'+r.fleet.active)+'"></div></div>'+
   row('<b>第 '+(c+1)+' 章　'+F.chapters[c]+'</b>',btn('minus','−'),btn('plus','＋'),btn('copy','复制 '+r.seed),btn('bag','背包 · '+r.bag.length),btn('home','母港'))
 }
 function inventory(r,forge=false){
  return row(...r.bag.map(i=>'<div class="ditem">'+relic(i)+(r.levels[i]?' ✦':'')+(forge?row(btn('break:'+i,'分解'),btn('upgrade:'+i,'强化'),btn('merge:'+i,'合成'),i===22?btn('special:22','铸凤凰'):''):'')+'</div>'))+
   row(...Object.keys(r.curses).map(i=>'<div class="ditem">'+pact(r,+i)+'</div>'))+
   '<p>'+r.links.map(i=>P.combos[i][0]+' · '+P.combos[i][3]).join('　')+'</p>'+
   '<p>线索　'+P.combos.flatMap(([name,id,c],i)=>r.links.includes(i)?[]:r.bag.includes(id)?[P.relics[id][0]+' 缺 '+(c<0?'双将':P.contracts[c][0])]:c>=0&&P.has(r,c)?[P.contracts[c][0]+' 缺 '+P.relics[id][0]]:[]).join('　')+'</p>'+
   (r.log||[]).map(msg=>'<p>'+msg+'</p>').join('')
 }
 function encounter(r){
  const n=r.node,e=n.event,t=D.tales[e],q=n.type
  const leave=btn('leave','离港 ›','prime')
  if(q===5)return head('深海收藏家','面具背后传来齿轮转动声。海币仅在本次航程有效。')+
   row(...[...n.goods.map(relic),'修复 5 生命','净化首份契约','下战塔伤 +20%','下战英雄 +40%','传奇宝箱','遗物重抽 +1'].map((s,i)=>btn('buy:'+i,s+'　'+D.price(r,i),'',n.sold.includes(i))))+
   row(btn('refresh','刷新遗物 · 25 海币 × '+n.refresh),btn('forge','遗物熔炉'),leave)
  if(q===9)return furnace(r)
  const later=i=>'<small>'+(r.path.length===10?'终战':'下章')+' · '+D.consequence(e,i)+D.hint(e,i)+'</small>'
  return '<div class="story13" style="background-position:'+e%5*25+'% '+Math.floor(e/5)*100/3+'%"></div>'+
   head(F.types[q]+' · '+t[0],t[1])+row(btn('story:0',t[2]+' · 修复 '+(q===6?8:3)+'，开通航线，后续获'+P.relics[D.heirlooms[e]][0]+later(0)),
    btn('story:1',t[3]+' · 海币 +'+(100+3*e)+'，下战空袭'+later(1)),btn('story:2',t[4]+' · 生命 −'+(2+e%3)+'，传奇，终战撕裂'+later(2),'prime'),
    r.tech.includes(4)?btn('story:3','打捞 · 4 碎片'):'')+(q===4?row(...n.offers.map(i=>btn('altar:'+i,pact(r,i)))):'')
 }
 function furnace(r){
  return head('遗物熔炉','碎片 '+r.shards+'　／　两片刻印一件遗物，全塔 +4%　／　同阶三合一　／　陨铁 + 4 碎片 → 凤凰羽')+
   inventory(r,true)+row(btn('back',r.node.type===9?'离港':'返回商店','prime'))
 }
 function prepare(r){
  const c=chapter(r),n=r.node
  return (r.secret?head('隐秘终章',r.secret):'')+(r.log?.length?'<p>余波 · '+r.log.at(-1)+'</p>':'')+head((n.type===2?F.bosses[c]:F.types[n.type])+' · '+threats[n.threat],['英雄施法驱散移动雾障','涨潮淹没南路，舰船转向内湾','敌军通过裂隙跃迁，战中可逆转'][c]+'　／　可签一份契约，最多三份未净化')+
   (!n.signed?row(...n.offers.map(i=>btn('sign:'+i,pact(r,i),'choice',P.active(r).length>=3))):row(pact(r,n.signed-1)))+
   '<p>终战吸收　'+(P.active(r).map(i=>P.contracts[i][5]+' → '+P.tools[P.counter[i]]).join(' · ')||'无')+'　／　每份觉醒令终战易伤 9%</p>'+
   row(...P.active(r).map(i=>btn('wash:'+i,'净化 '+P.contracts[i][0]+' · '+(r.cash>=100?'100 海币':'牺牲 3 生命'),'',r.cash<100&&r.life<=3)))+
   row(r.die!=null?btn('dice','命运 · '+['强攻','远望','急速'][r.die]+' ／ 重投','',n.rolled):'',btn('bag','查看背包'),btn('fight','部署防线 ›','prime'))
 }
 function panel(r){
  if(page==='gate')return gate()
  if(page==='lab')return lab()
  if(page==='collection')return head('遗物收藏')+row(btn('lab','返回研究所'))+row(...a.found.map(i=>'<div class="ditem">'+relic(i)+'</div>'))
  if(page==='history')return head('航程记录')+row(btn('lab','返回研究所'))+a.history.map(h=>'<p>'+h.seed+' · 危险 '+h.d+' · 击杀 '+h.kills+' · ◆ '+h.gain+'</p>').join('')
  if(page==='result')return head(notice)+row(btn('gate','禁忌之门'),btn('home','返回母港'))
  if(page.startsWith('swap:')){
   const id=+page.split(':')[1]
   return head('选择拆解的旧物','换入 '+P.relics[id].join(' · ')+'。拆解会移除刻印和相应联动。')+
    row(btn('resume','返回战利品'))+row(...r.bag.map(k=>btn('trade:'+k,relic(k)+'　+'+(1+P.grade(k))+' 碎片','choice')))
  }
  if(page==='forge')return furnace(r)
  if(page==='bag')return head('远征背包 · '+r.bag.length+' / 9','旧世共鸣　'+r.legacy.map(i=>relics[i].name).join(' + ')+'　／　碎片 '+r.shards)+
   row(btn('resume','继续','prime'),btn('home','保存并返回母港'),btn('reduce',reduced?'精简动态':'完整动态'),'音乐 <input type="range" id="volume" value="'+100*a.volume+'">','音效 <input type="range" id="effects" value="'+100*a.effects+'">')+inventory(r)
  switch(r.phase){
   case 'map':return chart(r)
   case 'initial':case 'reward':return head(r.phase==='initial'?'启航 · 传奇信物':'战利品 · 选取一件','装备上限 9 件 · 满载可选旧物拆解后换装，或折现')+
    row(...r.reward.map(i=>btn((r.bag.length===9?'swap:':'take:')+i,relic(i),'choice')))+
    row(btn('reroll','重抽 × '+r.rerolls,'',!r.rerolls),btn('take:-1','折现 80 海币'))
   case 'prepare':return prepare(r)
   case 'event':return encounter(r)
   case 'exit':return head('首领已沉没','安全撤离可保留 ◆ '+r.pending+'　／　若失守仅保留 ◆ '+Math.floor(r.pending/2))+
    row(...(r.path.length===12?[btn('win','完成远征','prime')]:[btn('extract','安全撤离'),btn('next','继续深入','prime'),btn('challenge','深渊挑战 · 额外空袭，获得传奇与倍率')]))
  }
 }
 function open(to=''){
  if(!game.r)saveNow()
  save();page=to;modal='forbidden';drag=null;music.pause();root.hidden=false
  const r=current(),map=r&&!page&&r.phase==='map'
  const stats=r&&!['gate','lab','history','collection','result'].includes(page)
  root.className=(map?'chart13':page==='gate'?'gate13':!page&&r?.phase==='event'&&r.node.type===5?'shop13':'')+(reduced?' calm':'')
  root.innerHTML='<article>'+(conflict?'另一页面已更新航程，请刷新本页。':failed?'无法写入，请导出备份。':'')+(stats?'<div class="dinfo">灯塔 '+(r.phase==='battle'&&game.r===r?game.life:r.life)+'　海币 '+r.cash+'　危险 '+r.d+'　待结 ◆ '+r.pending+'　失败 ◆ '+Math.floor(r.pending/2)+'　永久 ◆ '+a.crystals+'</div>':'')+panel(r)+'</article>'
  if(map)pan()
 }
 function finish(r,result){
  if(stale())return open('gate')
  if(!A.settle(a,r,result))return
  notice=({win:'穿越深渊',lost:'远征终止',leave:'安全撤离'})[result]+' · 结晶 +'+a.history[0].gain
  open('result')
 }
 function flash(msg){
  const el=document.createElement('div');el.className='dflash'
  if(msg.includes('觉醒'))el.classList.add('purified')
  else if(msg.includes('缔结'))el.classList.add('bound')
  else if(msg.includes('入藏')||msg.includes('熔炉'))el.classList.add('treasured')
  else if(msg.includes('共鸣'))el.classList.add('discovered')
  if(reduced)el.style.animation='none';el.textContent=msg;$('game').append(el);setTimeout(()=>el.remove(),1700)
 }
 function dispatch(action){
  const [op,arg]=action.split(':'),i=Number(arg),r=current(),n=r?.node
  if(op==='home')return home()
  if(!trial&&stale())return flash('存档已更新，请刷新本页')
  if(op==='gate'&&trial){home();return open('gate')}
  if(['gate','lab','history','collection','bag','forge'].includes(op))return open(op)
  if(op==='study'&&a.crystals>=6&&!a.tech.includes(i)){a.crystals-=6;a.tech.push(i);return open('lab')}
  if(op==='hard'&&a.crystals>=10&&a.highest>=a.danger&&a.danger<10){a.crystals-=10;a.danger++;return open('lab')}
  if(op==='trial')return start('trial'+i,1,false,i)
  if(op==='new')return start($('seed13').value.replace(/[^\w\u4e00-\u9fff.-]/g,'')||crypto.getRandomValues(new Uint32Array(1))[0].toString(36),+$('risk13').value)
  if(op==='daily')return start(new Date().toISOString().slice(0,10),2,true)
  if(op==='again'){const h=a.history[0];return start(h.seed,h.d,h.daily)}
  if(op==='reduce'){reduced=!reduced;a.reduced=reduced;resetCamera();return open('bag')}
  if(op==='abandon'){if(confirm('结束本局并保留一半待结收益？'))finish(r,'lost');return}
  if(op==='resume'&&r.phase==='battle'){
   if(game.r===r){root.hidden=true;show('');return}
   return fight(r)
  }
  const links=r.links.slice(),bag=r.bag.slice()
  if(op==='copy')return navigator.clipboard?.writeText(r.seed).then(()=>flash('已复制')).catch(()=>prompt('种子',r.seed))??prompt('种子',r.seed)
  if(op==='plus'||op==='minus'){zoom=Math.max(.75,Math.min(2,zoom+(op==='plus'?.2:-.2)));return position()}
  if(op==='go'){
   if(!D.arrive(r,i))return
   if(r.message){flash(r.message);delete r.message}
   save()
   root.inert=true
   const v=$('vessel13'),b=root.querySelectorAll('.islet')[[...root.querySelectorAll('.islet button')].findIndex(x=>x.dataset.do===action&&!x.disabled)]
   if(b){v.style.left=b.style.left;v.style.top=parseFloat(b.style.top)-40+'px'}
   setTimeout(()=>{root.inert=false;dx=dy=0;zoom=1;open()},reduced?0:570);return
  }
  if(op==='swap'&&r.reward.includes(i))return open(action)
  if(op==='trade'&&page.startsWith('swap:')){
   const id=+page.split(':')[1]
   if(!r.reward.includes(id)||!r.bag.includes(i)||r.bag.includes(id)||!confirm('拆解 '+P.relics[i][0]+'，换入 '+P.relics[id][0]+'？'))return
   r.bag.splice(r.bag.indexOf(i),1);delete r.levels[i];r.shards+=1+P.grade(i)
   return dispatch('take:'+id)
  }
  if(op==='take'){
   if(i<0)r.cash+=80
   else if(!r.reward.includes(i)||!P.give(r,i))return
   r.phase=r.phase==='reward'&&r.node.type===2?'exit':'map'
  }
  if(op==='reroll'&&r.rerolls){r.rerolls--;r.reward=P.pool(r,3,r.phase==='initial'||n.type===2?3:undefined)}
  if(op==='sign'||op==='altar'){
   if(!n.offers.includes(i)||n.signed||!P.sign(r,i))return flash('契约或背包已满')
   n.signed=i+1;flash('缔结 · '+P.contracts[i][0]);if(i===11&&r.die==null&&r.bag.includes(11))r.die=F.roll(r,'dice',3);if(op==='altar')r.phase='map'
  }
  if(op==='wash'&&(r.cash>=100||r.life>3)&&P.bad(r,i)){if(r.cash>=100)r.cash-=100;else r.life-=3;r.curses[i]=P.contracts[i][4];flash('觉醒 · '+P.contracts[i][0])}
  if(op==='dice'&&!n.rolled){n.rolled=true;r.die=(r.die+1+F.roll(r,'dice',2))%3}
  if(op==='fight')return fight(r)
  if(op==='story'&&!D.story(r,i))return flash('生命不足或背包已满')
  if(op==='buy'&&!D.buy(r,i)||op==='refresh'&&!D.refresh(r))return flash('海币不足或条件未满足')
  if(op==='back'&&n.type===9||op==='leave')r.phase='map'
  if(['upgrade','merge','break','special'].includes(op)){
   if(op==='break'&&!confirm('分解 '+P.relics[i][0]+'？不可撤销。'))return
   if(op==='merge'&&!confirm('消耗 '+[i,...r.bag.filter(x=>x!==i&&P.grade(x)===P.grade(i))].slice(0,3).map(x=>P.relics[x][0]).join('、')+'？'))return
   if(!D.forge(r,i,op))return flash('材料不足或已达上限')
   flash('熔炉 · 锻造完成');return open(page)
  }
  if(op==='extract'||op==='win')return finish(r,op==='win'?'win':'leave')
  if(op==='challenge'||op==='next'){
   if(op==='challenge'){r.risk++;if(!P.give(r,P.pool(r,1,3)[0]))r.shards+=4}
   r.phase='map'
  }
  const item=r.bag.find(x=>!bag.includes(x)),combo=r.links.find(x=>!links.includes(x))
  if(combo!=null)flash('共鸣 · '+P.combos[combo][0])
  else if(item!=null)flash('入藏 · '+P.relics[item][0])
  open()
 }
 root.onclick=e=>{const action=e.target.closest('button')?.dataset.do;if(action){unlock();dispatch(action)}}
 root.oninput=e=>{if(e.target.type==='range'){a[e.target.id]=e.target.value/100;music.volume=a.volume;save()}}
 function position(){
  dx=Math.min(540,Math.max(-540,dx));dy=Math.min(225,Math.max(-225,dy))
  $('ocean13').style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'
 }
 function pan(){
  const el=$('dchart');position();if(current().tech.includes(7))$('vessel13').style.filter='sepia(1) saturate(4) drop-shadow(0 0 18px gold)'
  el.onwheel=e=>dispatch(e.deltaY>0?'minus':'plus')
  el.onpointercancel=el.onlostpointercapture=()=>el.onpointermove=null
  el.onpointerdown=e=>{
   if(!e.isPrimary)return
   let x=e.clientX,y=e.clientY
   el.onpointermove=v=>{
    const u=(v.clientX-x)/fit,w=(v.clientY-y)/fit
    if(!v.buttons||Math.hypot(u,w)<(e.pointerType==="touch"?18:6))return
    el.setPointerCapture(v.pointerId);dx+=rotated?w:u;dy+=rotated?-u:w;position();x=v.clientX;y=v.clientY
   }
   el.onpointerup=()=>el.onpointermove=null
  }
 }
 function event(name,p,v){
  const g=game,r=g.r
  if(name==='end'){
   clearSelection()
   if(trial){notice='试炼 · '+(g.state==='won'?'胜利':'失守');open('result');return true}
   if(g.state==='lost')finish(r,'lost')
   else {A.win(g);open()}
   return true
  }
  if(name==='tide'){tone(90+g.chapter*90,430,.72,.17,'noise');return true}
  if(name==='clear'||name==='start'){
   if(name==='clear')clearSelection()
   notify(name==='start'?g.stage.name+' · '+threats[r.node.threat]:'守住防线 · +'+p+' 金币')
   save();return true
  }
  if(name==='channel'){
   tone(118,448,.8,.06,'triangle');tone(233,894,1.4,.035)
   effect('ring',p,1.5,{radius:210,color:'#ff5ebf'});return true
  }
  if(name==='repel'){
   tone(440,1540,.5,.12);tone(220,880,.64,.12,'triangle')
   effect('shockwave',p,.72,{radius:340,color:'#8affed'});flash('破咒 · '+P.contracts[v][0]);return true
  }
  if(name==='rupture'){
   punch(10);tone(1100,44,.73,.34,'noise');tone(97,22,1.2,.17)
   effect('shockwave',p,.6,{radius:520,color:'#fc66d5'});return true
  }
  if(name==='transform'){
   tone([820,97,165][g.chapter],[1640,33,26][g.chapter],.85,.13,['sine','triangle','sawtooth'][g.chapter])
   punch(8);tone(87,30,1,.22,'triangle')
   if(!reduced)for(let i=0;i<8;i++)effect('shockwave',{x:p.x+220*Math.cos(i),y:p.y+130*Math.sin(i)},1.05,{radius:210,color:p.phase===3?'#fc66d5':'#b998ff'})
  }
  if(name==='artifact'||name==='transform'||name==='absorb'||name==='awaken'){
   const at=name==='awaken'?g.ship:p
   particles(at,'#ffdc80',22);effect('ring',at,.7,{radius:175,color:'#c797ff'})
   if(name==='artifact')effect('label',at,.8,{str:P.relics[v][0],color:'#ffe59a'})
   else flash(name==='awaken'?'契约觉醒 · '+P.contracts[p][0]:name==='transform'?bossStatus(p):'吞噬 · '+P.contracts[v][5])
   tone(230+g.chapter*90,880,.42,.09);return true
  }
  if(name==='stormStrike'&&p.size==null){lightning([{x:p.x,y:0},p]);return true}
 }
 function hud(){
  bar.hidden=!game.r
  if(bar.hidden)return
  const g=game
  const s=btn('bag','背包 '+g.r.bag.length)+(g.item(0)&&!g.watch?btn('watch','回溯'):'')+
   (g.chapter===2?btn('reverse',g.reverse>g.clock?'逆行中':g.reverse+12>g.clock?'裂隙 '+Math.ceil(g.reverse+12-g.clock):'逆转门'):'')+
   P.active(g.r).map(i=>icon(i)+g.r.curses[i]+'/'+P.contracts[i][4]).join(' ')
  if(bar.dataset.state!==s){bar.dataset.state=s;bar.innerHTML=s}
 }
 bar.onclick=e=>{
  const op=e.target.closest('button')?.dataset.do
  if(modal||!game.r)return
  if(op==='bag')open('bag')
  if(op==='watch')game.rewind()
  if(op==='reverse'&&game.state==='fight'&&!(game.reverse+12>game.clock)){
   game.reverse=game.clock+6;game.move(1,5)
  }
  hud();save()
 }
 // Bake the two tide-dependent causeways once per battlefield.
 let bakedStage,baked=[]
 function seafloor(g,c){
  if(bakedStage!==g.stage){bakedStage=g.stage;baked=[]}
  const index=+g.tide.high
  if(baked[index])return baked[index]
  const cache=baked[index]=document.createElement('canvas')
  cache.width=1672;cache.height=941
  const ink=cache.getContext('2d')
  ink.drawImage(sprites['realm'+c],0,0,1672,941)
  for(const path of [index?g.stage.low:g.stage.high,g.route]){
   const active=path===g.route
   ink.globalAlpha=active?1:c===1?.22:.58
   ink.beginPath()
   for(let i=0;i<path.length;i+=8)ink.lineTo(path[i].x,path[i].y)
   for(const [w,color] of [[56,'#080d23aa'],[48,'#64554a'],[43,'#212040']]){
    ink.strokeStyle=color;ink.lineWidth=w;ink.stroke()
   }
   for(let i=0;i<path.length-10;i+=16){
    const p=path[i],q=path[i+10]
    ink.save();ink.translate(p.x,p.y);ink.rotate(Math.atan2(q.y-p.y,q.x-p.x))
    ink.fillStyle=['#968472','#cab383','#897eaa'][c]
    ink.fillRect(-7,-21,14,42)
    ink.fillStyle='#ffffff29';ink.fillRect(-7,-21,4,42)
    ink.fillStyle='#24183266';ink.fillRect(-6,11,13,2)
    for(const y of [-19,14]){
     ink.fillStyle=active?['#91ffdf','#fff2a4','#edafff'][c]:'#80aab9'
     ink.fillRect(-6,y,12,4)
    }
    ink.restore()
   }
  }
  ink.globalAlpha=1
  for(const p of g.pads)if(p!==g.pads[2]){
   ink.save();ink.translate(p.x,p.y);ink.scale(1,.69)
   const grad=ink.createRadialGradient(0,-24,5,0,0,69)
   grad.addColorStop(0,'#64789b');grad.addColorStop(1,'#17243e')
   for(const [r,y,color] of [[68,12,'#0a1532'],[66,0,'#755037'],[62,-2,'#efc381'],[57,-2,grad]]){
    ink.beginPath();ink.arc(0,y,r,0,tau);ink.fillStyle=color;ink.fill()
   }
   for(let j=0;j<16;j++){ink.rotate(tau/16);ink.fillStyle='#aeffffab';ink.fillRect(-3,44,6,9)}
   ink.restore()
  }
  return cache
 }
 function terrain(){
  const g=game,c=g.chapter
  ctx.fillStyle='#07132c';ctx.fillRect(0,-600,1672,2200)
  ctx.drawImage(seafloor(g,c),0,0)
  if(g.state==='ready'||g.enemies.length<35){
   ctx.save();ctx.setLineDash([15,20]);ctx.lineDashOffset=reduced?0:-now*25
   for(const k of [0,1,2,3,4,5])line((g.stage.trails??=g.stage.lanes.map(a=>a.filter((_,i)=>i%18===0)))[k],k<2||k===5?'#65ffde90':'#d9aaff60',3)
   ctx.restore()
  }
  if(g.state==='ready')for(let i=0;i<2;i++){
   const p=War.landing(g,i);textAt('⚓',p.x,p.y,32,'#ffe4a6')
  }
  if(c===2)for(const f of [.36,.52]){
   const p=g.route[Math.floor(g.route.length*f)];glow(p.x,p.y,109,'#cb51ffcc')
   ellipse(p.x,p.y,29+4*Math.sin(now*5),57,'#250446','#e6b9ff',6)
  }
 }
 // Articulated fins, a shattered crown and the iris all follow simulation time.
 function regalia(e,w){
  const c=game.chapter,t=reduced?0:game.clock,phase=e.phase
  const tint=['#76fff2','#ffc265','#ed91ff'][c]
  const light=c===2&&e.absorbed!=null?'hsl('+e.absorbed*30+' 98% 72%)':tint
  ctx.save();ctx.translate(e.x,e.y-w*.4)
  const opening=reduced?1:Math.min(1,(game.clock-(e.changed??-1))*1.6)
  ctx.scale(.68+.32*opening,.68+.32*opening)
  if(c===2){
   ctx.save();ctx.rotate(t*.24)
   for(let j=0;j<phase+1;j++){
    ctx.rotate(tau/(phase+1));ctx.beginPath();ctx.arc(0,0,w*.51,0,tau/(phase+1)*.82)
    ctx.lineWidth=9;ctx.strokeStyle='#18092f';ctx.stroke()
    ctx.lineWidth=3;ctx.strokeStyle=light;ctx.stroke()
    star(w*.51,0,10,light)
   }
   ctx.restore()
  }
  for(const side of [-1,1]){
   ctx.save();ctx.scale(side,1)
   if(c===1&&!e.parts[side===1?1:0]){ctx.restore();continue}
   for(let i=0;i<phase+1;i++){
    ctx.save();ctx.rotate(-.88+i*.48+.13*Math.sin(3*t+i))
    const reach=w*(c===0?.63:c===1?.55:.52+phase*.06)
    const fill=ctx.createLinearGradient(20,0,reach,0)
    fill.addColorStop(0,'#190d35');fill.addColorStop(.72,['#15859c','#a54822','#62178c'][c]);fill.addColorStop(1,light)
    ctx.beginPath();ctx.moveTo(25,32)
    ctx.quadraticCurveTo(reach*.8,28,reach,-36)
    ctx.lineTo(reach*.76,-21);ctx.lineTo(reach*.73,-32)
    ctx.quadraticCurveTo(reach*.55,-9,28,-12);ctx.closePath()
    ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=light;ctx.lineWidth=2;ctx.stroke()
    star(reach*.68,-5,8,'#fff3c6')
    ctx.restore()
   }
   ctx.restore()
  }
  ctx.restore()
 }
 function eye(e,w){
  const t=reduced?0:game.clock,x=e.x,y=e.y-w*.34
  const tint=e.countered?'#87fff0':e.phase===3?'#ff568e':'#bd85ff'
  const r=w*(e.channel?.13:.08)
  glow(x,y,r*2,tint+'99')
  ellipse(x,y,r,r*.67,'#180829',tint,4)
  ellipse(x+Math.sin(t*3)*r*.3,y,r*.29,r*.52,tint,'white',2)
  if(e.channel){
   ctx.beginPath();ctx.arc(x,y,r+9,-tau/4,tau*(.75-Math.max(0,e.cd)/1.65))
   ctx.strokeStyle='white';ctx.lineWidth=5;ctx.stroke()
  }
 }
 function fracture(g){
  const t=reduced?0:g.clock,f=Math.max(0,1-(g.collapse-g.clock)/4)
  const col=g.reverse>g.clock?'#67ffe8':'#ff62c4'
  const sky=ctx.createLinearGradient(0,0,0,330)
  sky.addColorStop(0,'#120321ee');sky.addColorStop(1,'#36043500')
  ctx.fillStyle=sky;ctx.fillRect(0,0,1672,330)
  for(let i=0;i<9;i++){
   const x=52+i*198,depth=(170+f*125)*(1+.32*Math.sin(i*19))
   const path=Array.from({length:9},(_,j)=>({
    x:x+Math.sin(i*23+j*9)*25+Math.sin(i*7)*j*8,y:depth*j/8
   }))
   ctx.beginPath();ctx.moveTo(x-59,0)
   for(const [j,p] of path.entries())ctx.lineTo(p.x-4*(8-j),p.y)
   for(let j=8;j>=0;j--)ctx.lineTo(path[j].x+3*(8-j),path[j].y)
   ctx.closePath();ctx.fillStyle='#180928c9';ctx.fill()
   for(let j=2;j<=8;j++){
    const p=path[j],q=path[j-1]
    line([q,p],col+'77',12-j);line([q,p],'#ffeaff',2.5-j*.2)
    if(j===4||j===6){
     const dx=i%2?42:-42
     line([p,{x:p.x+dx,y:p.y+18},{x:p.x+dx*.7,y:p.y+31},{x:p.x+dx*1.8,y:p.y+54}],col,2)
    }
   }
   const p=path.at(-1)
   glow(p.x,p.y,55,col+'77')
   for(let j=0;j<3;j++){
    ctx.save();ctx.translate(p.x+Math.cos(j*7+i)*47,p.y+12+(t*(39+i)+i*21+j*43)%119);ctx.rotate(i+t+j)
    ctx.scale(1-j*.25,1-j*.25)
    ctx.beginPath();ctx.moveTo(-11,-16);ctx.lineTo(14,-5);ctx.lineTo(1,23);ctx.closePath()
    ctx.fillStyle='#250e4d';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=1.8;ctx.stroke()
    ctx.beginPath();ctx.moveTo(1,23);ctx.lineTo(-3,-6);ctx.lineTo(14,-5);ctx.fillStyle=col+'99';ctx.fill()
    ctx.restore()
   }
  }

 }
 function lord(e){
  const w=e.illusion?118:210+e.phase*25
  ctx.save();ctx.globalAlpha=e.hidden?.18:e.illusion?.46:1
  if(!e.illusion)regalia(e,w)
  glow(e.x,e.y-80,w,'#8e49ff99')
  if(game.chapter===2&&e.phase>1){
   const t=reduced?0:now
   for(let i=0;i<e.phase*3;i++){
    const angle=t*.7+i*tau/(3*e.phase)
    const p={x:e.x+Math.cos(angle)*w*.57,y:e.y-86+Math.sin(angle)*w*.44}
    glow(p.x,p.y,62,e.phase===3?'#ff409bcc':'#973affcc')
    star(p.x,p.y,12,'#ffebae')
   }
  }
  ctx.drawImage(sprites['lord'+game.chapter],e.x-w/2,e.y-w*.83,w,w)
  if(game.chapter===2&&e.phase>1)eye(e,w)
  if(e.parts?.length)e.parts.forEach((hp,i)=>{if(hp){const p=partPos(e,i);ellipse(p.x,p.y,34,34,'#441527cc',e.focus===i?'gold':'white',4);textAt(i?'锁':'潮',p.x,p.y+9,25,'#ffe88c');ctx.fillStyle='#ffcc44';ctx.fillRect(p.x-28,p.y+38,56*hp/(e.max*.14),5)}})
  if(game.chapter===2)P.active(game.r).forEach((i,j)=>ctx.drawImage(sprites.pacts,i%6*209,Math.floor(i/6)*209,209,209,e.x-74+j*50,e.y-195,44,44))
  ctx.restore()
 }
 function overlay(){
  const g=game
  for(const v of g.friends){ctx.save();ctx.globalAlpha=.7;ctx.drawImage(sprites[v.id===5?'ship3':'e0'],v.x,v.y-57,96,83);ctx.restore()}
  if(g.fog)for(let i=0;i<7;i++)glow(820+480*Math.sin(g.clock),200+i*74,296,'#adf7efaa')
  if(g.chapter===2&&g.boss?.phase===3&&g.collapse)fracture(g)
  if(g.warning!=null){const p=g.pads[g.warning];ellipse(p.x,p.y,75,48,'#fb385855','#ffe799',5);textAt('雷击',p.x,p.y-86,27,'white')}
 }
 function boot(q){
  if(a.reduced!=null)reduced=a.reduced
  const i=['queen','tyrant','will'].indexOf(q.get('trial'))
  if(i>=0){saveNow();start('trial'+i,1,false,i)}
  else if(q.get('map')==='forbidden')open('gate')
 }
 return {data:()=>a,restore,save,open,boot,event,hud,terrain,lord,overlay}
})()
