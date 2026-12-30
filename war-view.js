// All aim points and shadows derive from the same world position as combat.
let low=false;
const priorities=['接近灯塔','生命最高','生命最低','空军优先','舰船优先','首领优先'];
const phaseNames=['','海上霸权','天空堡垒','末日坠落'];
// A single high-resolution socket preserves the original draw order above
// moving water and ice. The floating platform is rendered separately.
let straitSocket;
function drawStraitPads(){
  if(!straitSocket){
    straitSocket=document.createElement('canvas');
    straitSocket.width=272;straitSocket.height=192;
    const ink=straitSocket.getContext('2d');
    ink.scale(2,2);
    basaltPad({x:68,y:42},ink);
  }
  game.pads.forEach(({x,y},i)=>{
    if(i!==2)ctx.drawImage(straitSocket,x-68,y-42,136,96);
  });
}
function drawStrait(below){
  const t=game.clock,storm=t%20>16;
  if(!below&&!low&&!reduced){
    for(let i=0;i<44;i++){
      const x=(i*233+t*29)%1672,y=95+i*149%96;
      ellipse(x,y,4+9*Math.sin(t*2+i)**2,1.5,'#fffbc999');
      const a=(t*1.5+i*.27)%1;
      ellipse(850+Math.cos(i*23)*13,311+a*57,2,6,'#dcffffaa');
    }
    for(let i=0;i<5;i++){
      const x=(now*46+i*32)%1800,y=178+27*Math.sin(i+now*.6),d=Math.sin(now*6+i)*8;
      line([{x:x-12,y:y-d},{x,y},{x:x+12,y:y-d}],'#fff7da',3);
    }
    if(storm){
      for(let i=0;i<17;i++)glow(i*113-45,90+Math.sin(t+i)*46,254,'#2a255a99');
      for(let i=0;i<92;i++){
        const x=i*97%1672,y=(t*577+i*179)%740;
        line([{x,y},{x:x-8,y:y+19}],'#cdfaff9a',2);
      }
    }
  }
  ctx.save();
  ctx.globalAlpha=game.tide.level;
  ellipse(871,498,139,55,'#08afc6a6','#9cfafa',3);
  for(let j=0;j<9;j++)ellipse(798+j*20,493+16*Math.sin(j*24+t*3),14,2,'#baffffb0');
  ctx.restore();
  for(const p of game.ice){
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.65);
    ctx.globalAlpha=Math.min(1,p.left*2);
    ellipse(0,0,p.radius,p.radius,'#79e6ffe0','#f0feff',3);
    for(let i=0;i<6;i++){
      ctx.rotate(tau/6);
      line([{x:0,y:12},{x:8,y:p.radius*.6},{x:-7,y:p.radius}],'#eeffff',3);
    }
    ctx.restore();
  }
  for(let i=0;i<2;i++){
    const p=War.landing(game,i);
    ellipse(p.x,p.y,34,17,'#ff7b2166','#fff69a',3);
    textAt('⚓',p.x,p.y+10,29);
  }
  if(game.state==='ready'){
    ctx.save();ctx.setLineDash([15,22]);ctx.lineDashOffset=-now*34;
    for(const i of [game.tide.high?5:0,1,2,3,4]){
      if(i>=2&&game.wave<4)continue;
      const path=game.stage.lanes[i].filter((_,j)=>j%9===0);
      line(path,i===0||i===1||i===5?'#9bffffb8':'#fff2b8a3',4);
    }
    ctx.restore();
    textAt('防空高地',865,391,22,'#fff799');
  }
  if(!below)drawStraitPads();
}
function wake(p,a,w){
  if(low||reduced||game.dive?.below)return;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a);
  for(let j=0;j<14;j++){
    const k=(game.clock*.94+j/14)%1;
    ctx.globalAlpha=.8*(1-k);
    for(const side of [-1,1])ellipse(-k*w,side*(.09+.15*k)*w+3*Math.sin(7*j),10,3,'#e2ffff');
  }
  ctx.restore();
}
function guardShip(){
  const f=game.ship,i=game.fleet.active;
  wake(f,f.turn<0?Math.PI:0,143);
  ctx.save();ctx.translate(f.x,f.y+Math.sin(now*3)*4);ctx.rotate(f.turn*.065);
  if(i===3){
    ctx.globalAlpha=.48;imageAt('ship3',-112,31,106);ctx.globalAlpha=1;
  }
  imageAt('ship'+i,0,15,161);
  for(let j=0;j<3;j++){
    const x=(j-1)*37,k=(j+1)%3===f.gun&&((f.gun? .16:2.55)-f.cd)<.12?7:0;
    ellipse(x,-41+k,10,8,'#162439','#edbb5d',3);
    if(k)star(x,-48,18,'#fff585');
  }
  if(f.repair>0){glow(0,-56,65,'#ff6322');textAt('抢修 '+Math.ceil(f.repair),0,-86,23)}
  else ellipse(0,-52,85,73,'#3affff12','#97f5ffaa',2);
  ctx.fillStyle='#08243d';ctx.fillRect(-51,14,102,9);
  ctx.fillStyle='#68ffec';ctx.fillRect(-50,15,f.shield,7);
  ctx.restore();
}
function partPos(e,i){
  const ark=e.kind===21;
  return {x:e.x+(ark?[-42,66,-118,135][i]:i?39:-39),y:e.y-e.z-(ark?i<2?29:85:25)};
}
function focusPart(p){
  for(const e of game.enemies)if(e.parts?.length){
    const i=e.parts.findIndex((hp,i)=>hp&&(i<2||e.phase===3)&&dist(p,partPos(e,i))<(game.r?54:39));
    if(i>=0){e.focus=i;notify('集火 · '+(game.r&&e.kind===21?['潮臂','锁臂'][i]:i<2?'舰炮':'推进器')+' '+(i%2+1),900);return true}
  }
}
function arkWings(e){
  if(e.phase===1)return;
  const span=Math.min(1,e.z/78);
  for(const s of [-1,1]){
    ctx.save();ctx.translate(s*50,-67);ctx.scale(s,1);
    for(let j=0;j<5;j++){
      ctx.save();ctx.rotate(-span*(.58+j*.22)+.07*Math.sin(now*4+j*.4));
      const r=125-j*9;
      line([{x:0,y:0},{x:r*.56,y:-12},{x:r,y:-6}],'#3b1b41',22);
      line([{x:0,y:0},{x:r*.56,y:-12},{x:r,y:-6}],'#ffc24d',16);
      line([{x:6,y:0},{x:r*.56,y:-12},{x:r,y:-6}],'#584779',10);
      line([{x:50,y:-10},{x:r,y:-6}],'#67faff',4);
      ctx.restore();
    }
    ctx.restore();
  }
}
function drawWarUnit(e){
  const {x,y,kind:k,size:w,z}=e;
  const air=e.air,ark=k===21,t=game.clock+e.id;
  if(!air&&!e.hidden)wake(e,e.heading,w);
  ctx.save();ctx.translate(x,y-z+(reduced?0:Math.sin(t*(air?5:3))*4));
  if(e.hidden&&!game.dive?.below)ctx.globalAlpha=.29;
  if(e.flash&&!reduced)ctx.translate(-e.flash*84,0);
  if(ark){
    arkWings(e);
    if(e.phase>1){
      const length=(e.phase===3?27:67)+Math.sin(t*23)*10;
      ellipse(-w*.42-length*.47,-45,length*.86,19,'#ff7428ba');
      ellipse(-w*.42-length*.35,-45,length*.56,10,'#fff4ae');
    }
  }
  ctx.save();
  if(air&&Math.cos(e.heading)<0&&!ark)ctx.scale(-1,1);
  ctx.rotate(Math.sin(e.heading)*(air?.26:.13)+(e.warn>0&&k===19?.32:0));
  if(e.escort){
    for(const s of [-1,1]){
      line([{x:4,y:-35},{x:-19,y:-35+s*27},{x:-29,y:-35+s*29}],'#452145',14);
      line([{x:4,y:-35},{x:-19,y:-35+s*27},{x:-29,y:-35+s*29}],'#f5ae43',8);
    }
    ellipse(0,-35,34,11,'#855cc1','#ffcf56',4);
    ellipse(11,-36,13,7,'#7ff5ff','#271943',3);
    glow(-34,-35,21,'#ff5317');star(-35,-35,11,'#fff480');
  }else if(k===17||k===19){
    // Isolate the two wing tips from the central torso.
    const img=sprites['e'+k],a=img.width,b=img.height;
    for(const [l,r] of [[0,.31],[.31,.74],[.74,1]]){
      const pivot=l===0?-.19:.24;
      ctx.save();ctx.translate(pivot*w,-.52*w);
      if(!reduced&&l!==.31)ctx.rotate((l===0?-1:1)*.36*Math.sin(t*13));
      ctx.drawImage(img,l*a,0,(r-l)*a,b,(l-.5-pivot)*w,-.48*w,(r-l)*w,w);ctx.restore();
    }
  }else imageAt('e'+k,0,7,w);
  if(e.flash)star(0,-w*(ark?.18:.39),e.flash*220,'#fffca2');
  ctx.restore();
  if(k===16&&!e.hidden){
    for(let j=0;j<5;j++)ellipse(x-32+11*j,y-10-((t*36+j*13)%44),3,3,null,'#bbfffd',2);
  }
  if(k===18)glow(0,-35,12+5*Math.sin(t*7),'#fff099');
  if(k===20&&e.shield)ellipse(0,-68,81,71,'#68cfff26','#b1f7ff',3);
  if(ark||k===20&&!e.shield){
    glow(ark?-18:0,-60,36+10*Math.sin(t*7),e.phase===3||!ark?'#ff3e16':'#ffcd38');
    if(e.phase===3||!ark)for(let j=0;j<7;j++){
      const f=(j*.19+now*1.5)%1;
      glow((j-3)*w*.088-f*31,-39-f*90,35*(1-f),'#ff6712');
    }
  }
  ctx.restore();
  e.parts.forEach((hp,i)=>{
    const p=partPos(e,i);
    if(!hp){glow(p.x,p.y,34,'#211936');return}
    if(i>=2&&e.air){
      ellipse(p.x,p.y,16,12,'#453957','#ffdc82',4);
      const h=22+11*Math.sin(t*17+i);
      ellipse(p.x,p.y+h,9,h,'#6cefffbb');glow(p.x,p.y,28,'#d3ffff');
    }
    if(i>=2&&e.phase!==3)return;
    const r=e.focus===i?20:15;
    ellipse(p.x,p.y,r,r,'#180d3080',e.focus===i?'#ffff76':'#ff8453',3);
    textAt(i>=2?'»':'✦',p.x,p.y+6,21);
    ctx.fillStyle='#281323';ctx.fillRect(p.x-17,p.y+r,34,5);
    ctx.fillStyle='#ffdb50';ctx.fillRect(p.x-17,p.y+r,34*hp/(e.max*(ark?.09:.18)),5);
  });
}
function gunArt(t){
  const img=sprites[towerIcon(t)],w=104*mountScale(t),cut=t.type===4?.66:.61;
  const a=img.width,b=img.height,h=w*(1-cut);
  ctx.drawImage(img,0,cut*b,a,b*(1-cut),-w/2,17-h,w,h);
  ctx.save();ctx.translate(0,19-h);
  if(Math.cos(t.bearing)<0)ctx.scale(-1,1);
  ctx.rotate(.29*Math.sin(t.bearing));
  ctx.translate(-t.recoil*34,t.recoil*8);
  ctx.drawImage(img,0,0,a,cut*b,-w/2,-w*cut,w,w*cut);
  if(t.recoil)glow(w*.4,-w*.36,155*t.recoil,towers[t.type].color);
  ctx.restore();
}
function warOverlay(){
  for(const e of game.enemies)if(e.unload>0){
    const p=War.landing({stage:game.stage,tide:{high:e.berth}},e.id%2);
    line([e,p],'#ffce52',5);
    textAt('登陆 '+e.unload.toFixed(1),p.x,p.y-33,24,'#fff287');
  }
  for(const e of game.enemies)if(e.warn>0){
    const p=game.pads[e.aim],laser=e.kind===21&&e.phase===2;
    ctx.save();ctx.setLineDash([12,8]);
    line([War.point(e),p],'#ff5136',5);
    ellipse(p.x,p.y,laser?310:63,laser?236:42,'#ff412433','#ffed72',4);
    ctx.restore();textAt((laser?'激光':e.kind===19?'俯冲':'炮击')+' '+e.warn.toFixed(1),p.x,p.y+53,22,'#ffdc72');
  }
  for(const m of game.mines){
    star(m.x,m.y,19,'#efcb78');ellipse(m.x,m.y,10,10,'#292839','#f9b12c',2);glow(m.x,m.y,9,'#ff2512');
  }
  for(const r of game.rounds){
    ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.angle);
    if(['pierce','torpedo'].includes(r.key)){
      for(let j=1;j<8;j++)ellipse(-j*7,4*Math.sin(j*3+now*20),j*.7,j*.7,null,'#a2fffb',2);
      ellipse(0,0,17,6,'#136e82','#bfffff',2);
    }else{
      line([{x:-29,y:0},{x:0,y:0}],r.key==='ghost'?'#bd79ff':'#ff8323',8);
      line([{x:-20,y:0},{x:0,y:0}],'#fff49a',4);
      if(r.key==='missile'){ellipse(0,0,18,6,'#e3eaff','#2c2a5e',3);ellipse(14,0,6,5,'#ff4827')}
      else glow(0,0,16,'#fff793');
    }
    ctx.restore();
  }
}
function warEvent(name,p,v,d){
  if(name==='boss'&&p.kind===21){
    tone(49,75,1.24,.14,'sawtooth');tone(133,38,1.31,.16,'triangle');
  }else if(name==='ordnance'){
    starFlash(p);
    accent(v,.09,()=>{
      const sounds={
        flak:[2800,380,.15,'noise'],rain:[4200,670,.085,'noise'],missile:[136,940,.4,'sawtooth'],
        magnet:[870,112,.37,'triangle'],torpedo:[320,88,.29,'triangle'],pierce:[103,44,.34,'square'],
        mine:[1350,780,.14,'sine'],sonar:[1300,440,.49,'sine'],broadside:[770,41,.32,'noise']
      };
      const [a,b,len,wave]=sounds[v];
      tone(a,b,len,wave==='noise'?.15:.045,wave);
    });
  }else if(name==='field')effect('ring',p,.63,{radius:d,color:v==='sonar'?'#53fffe':'#d189ff'});
  else if(name==='bomb'||name==='landing'||name==='stormStrike'){
    const a=name==='stormStrike'?{x:p.x,y:0}:p.kind?War.point(p):p;
    const b=name==='stormStrike'?War.point(p):v;
    if(name==='bomb'){
      effect('salvoArc',a,.38,{to:{x:b.x,y:b.y},laser:p.phase===2});
    }else effect('tether',a,.26,{to:{x:b.x,y:b.y}});
    particles(b,'#ffbc34',10);tone(230,45,.26,.08,'noise');
  }else if(name==='phase'||name==='breakPart'){
    const a=name==='phase'?War.point(p):partPos(p,v);
    if(name==='phase'&&p.phase===3&&!reduced){
      for(let i=0;i<5;i++)effect('armor',a,1.1,{dx:(i-2)*76,spin:i*3.7});
    }
    effect('shockwave',a,.72,{radius:name==='phase'?218:78,color:'#ffba48'});
    debris(a,'fire','#ff9615',16,123);punch(7);
    tone(63,27,1,.19,'sawtooth');tone(1200,110,.8,.18,'noise');
    if(name==='phase')notify('天灾方舟 · '+phaseNames[p.phase],1550);
  }else if(name==='splash'){
    particles(p,v==='rain'?'#ffae23':'#bfffff',low?2:6);
    if(v!=='rain')effect('ring',p,.32,{radius:47,color:'#ffffb9'});
  }else if(name==='kill'&&p.lane!=null){
    effect('wreck',p,p.kind===21?2.7:1.15,{kind:p.kind,z:p.z,w:p.size});
    debris(War.point(p),'fire','#f88a1a',12,123);
    tone(750,38,.53,.13,'noise');
  }
}
function starFlash(p){effect('ring',p,.13,{radius:21,color:'#fff394'})}
function wreckArt(f){
  const t=f.time/f.ttl,fall=Math.min(1,t*1.7),ark=f.kind===21;
  ctx.save();ctx.translate(f.x,f.y);
  const y=-f.z*(1-fall*fall)+Math.max(0,t-.46)*f.w*.6;
  ctx.beginPath();ctx.rect(-f.w,-650,2*f.w,657);ctx.clip();
  ctx.save();ctx.translate(0,y);ctx.rotate(reduced?0:t*t*.85);
  ctx.globalAlpha=1-t*t;imageAt('e'+f.kind,0,0,f.w);ctx.restore();
  if(ark||f.z>0)for(let j=0;j<5;j++){
    const a=t*3-j*.36;
    if(a>0&&a<1)glow((j-2)*f.w*.14,y-44-a*45,78*Math.sin(Math.PI*a),'#ff8c25');
  }
  ctx.restore();
  if(f.kind===17){
    for(let j=0;j<4;j++)star(f.x+(j-1.5)*44*t,f.y-f.z+105*t*t,13*(1-t),'#c285ff');
    return;
  }
  const r=f.w*t;
  ellipse(f.x,f.y,r,r*.33,null,'rgba(199,255,255,'+(1-t)+')',ark?13:5);
  for(let j=0;j<6;j++)ellipse(f.x+r*.61*Math.cos(7*j),f.y+15*Math.sin(j*7),11*(1-t),4,'#714525');
}
function warIntel(){
  const summary=s=>{
    if(!s)return '无后续波次';
    const n=[0,0,0];
    for(const c of s){const k=parseInt(c,36);n[k<13?0:beasts[k].air?2:1]++}
    return '陆 '+n[0]+'　舰 '+n[1]+'　空 '+n[2];
  };
  const alerts=[];
  const hint=game.trial===22?'<br>巨兽深潜时加速，普通塔与英雄普攻无法锁定。<br>鱼雷可追踪，雷击或声呐使其显形。<br>下潜触碰遗迹，每座仅一次并探测 5 秒。':'';

  if(/[H-L]/.test(game.order)&&!game.slots.some(t=>[2,3,4].includes(t?.type)))alerts.push('建议补充防空');
  if(game.order.includes('G')&&!game.slots.some(t=>t?.type===3||t?.type===5&&t.branch===2))alerts.push('反潜薄弱，转潮时集火');
  return '<h1>'+game.stage.name+' · 第 '+game.wave+' 波</h1><div class="brief"><div><canvas width="668" height="376"></canvas>'+
   '<br>金色陆路　青色航道　紫色空路　⚓ 登陆<br>风向 '+(War.wind(game)>0?'南 ↓':'北 ↑')+'　'+(game.tide.high?'满潮 · 内湾开放':'低潮 · 浅滩露出')+'　'+Math.ceil(20-game.clock%20)+' 秒后风暴雷击'+hint+'</div>'+
   '<div>本波　'+summary(game.order)+'<br>下波　'+summary(game.stage.waves[game.wave]?.[0])+'<br><b>'+alerts.join(' · ')+'</b>'+
   War.units.slice(0,game.trial===22?10:9).map((e,i)=>'<section style="opacity:'+(game.order.includes(spawnCode(i+13))?1:.65)+'"><img src="'+artURL(game.r&&i===8?'lord'+game.chapter:'e'+(13+i))+'">'+(game.r&&i===8?Forbidden.bosses[game.chapter]:e.name+'　'+e.desc)+'</section>').join('')+'</div></div>';
}
function warChart(c){
  const v=c.getContext('2d');
  v.scale(c.width/1672,c.height/941);v.drawImage(game.r?sprites['realm'+game.chapter]:sprites.strait,0,0,1672,941);
  const path=(road,color,dash)=>{
    v.beginPath();v.setLineDash(dash);
    for(let i=0;i<road.length;i+=6)v.lineTo(road[i].x,road[i].y);
    v.strokeStyle='#14233e';v.lineWidth=15;v.stroke();v.strokeStyle=color;v.lineWidth=9;v.stroke();
  };
  path(game.route,'#ffcd44',[]);path(game.tide.high?game.stage.low:game.stage.high,'#ffdd81',[8,18]);
  for(const i of [game.tide.high?5:0,1,2,3,4])path(game.stage.lanes[i],[0,1,5].includes(i)?'#6dfff3':'#eda0ff',i>=2&&i<=4?[32,22]:[]);
  for(let i=0;i<2;i++){
    const p=War.landing(game,i);
    v.font='64px sans-serif';v.fillStyle='#fff';v.fillText('⚓',p.x-28,p.y+24);
  }
}

// Camera changes never start, stop or advance the simulation.
$('submerge').onclick=()=>{
  if(modal||!game.dive)return;
  game.dive.below=!game.dive.below;
  diveHUD();saveNow();
};
$('ping').onclick=()=>{
  if(modal||!War.ping(game))return;
  for(const e of game.enemies)if(War.contact(e))
    effect('ring',e,.8,{radius:158,color:'#79fff0'});
  diveHUD();saveNow();
};
War.ruins.forEach((site,i)=>{
  const b=document.createElement('button');
  b.style.left=site.x+'px';
  b.innerHTML=site.name+'<small></small>';
  b.onclick=()=>{
    if(modal||!War.explore(game,i))return;
    effect('ring',site,.8,{radius:190,color:'#ffea80'});
    notify(site.story+' · '+site.effect,2500);
    diveHUD();saveNow();
  };
  $('ruins').append(b);
});
function diveHUD(){
  const d=game.dive;
  $('depthControls').hidden=!d;
  $('ruins').hidden=game.trial!==22||!d?.below;
  if($('depthControls').hidden)return;
  const toggle=$('submerge');
  if(toggle.getAttribute('aria-pressed')!==String(d.below)){
    toggle.textContent=d.below?'↑ 上浮':'↓ 下潜';
    toggle.setAttribute('aria-pressed',d.below);
  }
  const contact=game.enemies.some(War.contact);
  $('ping').disabled=!!d.cooldown||!contact||game.state!=='fight';
  const label=d.cooldown?'声呐 '+Math.ceil(d.cooldown)+'s':'◎ 声呐';
  if($('ping').textContent!==label)$('ping').textContent=label;
  if(!$('ruins').hidden)War.ruins.forEach((site,i)=>{
    const b=$('ruins').children[i],used=d.used.includes(i);
    b.style.top=(oy+site.y*ys)+'px';
    b.disabled=used||!game.boss||game.state!=='fight';
    b.classList.toggle('spent',used);
    const text=used?'已唤醒':site.effect;
    if(b.lastChild.textContent!==text)b.lastChild.textContent=text;
  });
}
const sonarLanes=[0,1,5].map(k=>War.stage.lanes[k].filter((_,j)=>j%15===0));
// Keep one opaque map in world coordinates. Only the fixed pads belong in
// this layer. The raft, ice, tide, warnings and live contacts are drawn later.
let bedMap,bedKey;
function paintBed(ink){
  ink.drawImage(sprites.strait,0,0);
  game.pads.forEach((p,i)=>{if(i!==2)basaltPad(p,ink)});
  const wash=ink.createLinearGradient(0,0,0,941);
  wash.addColorStop(0,'#047e98bb');wash.addColorStop(.6,'#032b52de');wash.addColorStop(1,'#030925f5');
  ink.fillStyle=wash;ink.fillRect(0,0,1672,941);
  for(let i=0;i<8;i++){
    const x=270*i+30*Math.sin(i);
    line([{x,y:0},{x:x-323,y:790}],'#69fff509',55+i*9,ink);
  }
  if(game.trial===22)for(const [i,p] of War.ruins.entries()){
    const lit=!game.dive.used.includes(i);
    ink.save();ink.translate(p.x,p.y);
    if(lit){
      const halo=ink.createRadialGradient(0,0,0,0,0,150);
      halo.addColorStop(0,'#25ebce80');halo.addColorStop(1,'#25ebce00');
      ink.fillStyle=halo;ink.fillRect(-150,-150,300,300);
    }
    for(const s of [-1,1]){
      const x=s*86;
      ink.fillStyle='#0b3851';ink.fillRect(x-12,-48,24,109);
      ink.fillStyle=lit?'#56cbbc':'#40667f';ink.fillRect(x-10,-48,5,109);
      for(const y of [-48,50])ink.fillRect(x-19,y,38,8);
    }
    line([{x:-115,y:-46},{x:0,y:-89},{x:115,y:-46}],'#448e99',13,ink);
    star(0,-77,15,lit?'#ffe390':'#416c86',ink);
    ellipse(0,64,131,19,'#04203d99','#299394',4,ink);
    ink.restore();
  }
}
function seabed(){
  const key=game.trial===22?game.dive.used.reduce((mask,i)=>mask|(1<<i),0):-1;
  if(!bedMap){
    bedMap=document.createElement('canvas');
    bedMap.width=1672;bedMap.height=941;
  }
  if(bedKey!==key){
    paintBed(bedMap.getContext('2d',{alpha:false}));
    bedKey=key;
  }
  terrainImage(bedMap);
  const t=reduced?0:game.clock;
  ctx.save();
  ctx.setLineDash([21,18]);ctx.lineDashOffset=-t*26;
  for(const lane of sonarLanes)line(lane,'#79faff77',4);
  ctx.setLineDash([]);
  if(!low){
    ctx.beginPath();
    for(let i=0;i<(diveQuality.light?14:54);i++){
      const x=i*773%1672,y=940-(i*136+t*38)%940,r=3+i%5;
      ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,tau);
    }
    ctx.strokeStyle='#9fffff66';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.restore();
}
function layerEnemy(e){
  const deep=e.z<0,below=game.dive.below;
  if(!below&&!deep&&!(e.reveal&&War.contact(e)))return enemy(e);
  ctx.save();
  if(below&&!deep){
    ctx.globalAlpha=.5;
    if(e.lane!=null){
      const p=e.route[Math.max(0,Math.floor(e.s)-110)];
      line([p,e],'#ffe495',8);
    }
  }
  if(!below&&deep){
    const r=e.size*(.4+.17*(reduced?0:game.clock%1));
    ellipse(e.x,e.y,r,r*.35,'#00305855','#a8ffff',4);
    if(e.hidden){
      textAt(e.kind===22?'巨兽 ↓':'潜艇 ↓',e.x,e.y-12,22,'#aaffff');
      ctx.restore();return;
    }
  }
  enemy(e);
  if(e.reveal&&War.contact(e))
    ellipse(e.x,e.y,e.size*.55,e.size*.2,null,'#82ffb2',4);
  ctx.restore();
}
