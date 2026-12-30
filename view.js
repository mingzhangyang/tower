const $=id=>document.getElementById(id);
const canvas=$('map'),ctx=canvas.getContext('2d',{alpha:false});
const sprites={};
const artURL=id=>window.inlineArt?.[id] || 'assets/'+id+(id==='e22'?'.svg':'.webp');
function loadArt(){
  const variants=branches.flatMap((row,type)=>row.map((_,branch)=>towerIcon({type,branch})));
  return Promise.all([...bonds.map(d=>"bond"+d.id),...relics.map(r=>'r'+r.id),...roster.flatMap((_,i)=>['h'+i,'k'+i]),...variants,'lord0','lord1','lord2','realm0','realm1','realm2','pacts','bases',...Array.from({length:7},(_,i)=>'mount'+i),'strait','ship0','ship1','ship2','ship3','t4','t5','isle','caldera','abyss','storm','inlet',...Array.from({length:beasts.length},(_,i)=>'e'+i),'t0','t1','t2','t3','i0','i1','i2','i3'].map(id=>{
    const img=sprites[id]=new Image();
    img.src=artURL(id);return img.decode();
  }));
}
let crowded=false;
// Quality is local to the renderer. Sample real frame intervals, never the
// simulation clock (which can be accelerated, paused or slowed by hits).
const diveQuality={
  light:false,seconds:0,frames:0,
  sample(dt,active){
    if(!active){
      this.seconds=this.frames=0;
      this.light=false;
      return;
    }
    if(!(dt>0&&dt<.5))return;
    this.seconds+=dt;
    this.frames++;
    // Hysteresis avoids repeatedly reallocating the canvas near a threshold.
    if(this.seconds<(this.light?4:1.2))return;
    const fps=this.frames/this.seconds;
    if(fps<34)this.light=true;
    else if(fps>50)this.light=false;
    this.seconds=this.frames=0;
  }
};
let frameH,ys,oy,fit,rotated;
function resize(){
  const w=innerWidth,h=innerHeight;
  rotated=h>w;
  const width=Math.max(w,h),height=Math.min(w,h);
  fit=Math.min(width/1672,height/795);
  frameH=height/fit;
  ys=Math.min(1.15,frameH/920);
  oy=(frameH-ys*941)*.5;
  let frame=$('game');
  frame.style.height=frameH+'px';
  frame.style.transform='translate(-50%,-50%) rotate('+(rotated?90:0)+'deg) scale('+fit+')';
  frame.classList.toggle('short',frameH<880);
  frame.classList.toggle('small',width<=1000);
  let ratio=crowded?Math.min(.58,fit):low?.62:Math.min(1.65,Math.max(.68,fit*devicePixelRatio));
  if(diveQuality.light&&!low)ratio=Math.min(ratio,.6);
  canvas.width=Math.ceil(1672*ratio);
  canvas.height=Math.ceil(frameH*ratio);
  ctx.setTransform(ratio,0,0,ratio*ys,0,ratio*oy);
  ctx.imageSmoothingQuality='low';
}
function pointer(e){
  const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2;
  return {x:836+(rotated?dy:dx)/fit,y:((rotated?-dx:dy)/fit+frameH/2-oy)/ys};
}
const tau=Math.PI*2,rand=Math.random;
let now=0,fx=[];
function effect(type,p,ttl,data={}){
  if(game.r&&(game.enemies.length>=36||crowded)){
    if(['spark','debris','damage'].includes(type)&&fx.length>38)return;
    if(fx.length>100&&!['label','combo','wave'].includes(type))return;
  }
  if(fx.length>(low?85:230)&&type==='spark')return;
  fx.push({type,x:p.x,y:p.y,ttl,time:0,...data});
}
function particles(p,color,n,power=110){
  if(reduced||low)n=Math.ceil(n*.25);
  for(let i=0;i<n;i++){
    let a=rand()*tau,k=power*(.35+rand());
    effect('spark',p,rand()*.4+.25,{color,vx:k*Math.cos(a),vy:k*Math.sin(a)-60,size:3+rand()*6});
  }
}
function ellipse(x,y,w,h,color,stroke,width,ink=ctx){
  ink.beginPath();ink.ellipse(x,y,w,h,0,0,tau);
  if(color){ink.fillStyle=color;ink.fill()}
  if(stroke){ink.lineWidth=width;ink.strokeStyle=stroke;ink.stroke()}
}
function line(points,color,width,ink=ctx){
  ink.beginPath();ink.lineJoin='round';ink.lineCap='round';
  for(let p of points)ink.lineTo(p.x,p.y);
  ink.strokeStyle=color;ink.lineWidth=width;ink.stroke();
}
const halos=new Map();
function glow(x,y,r,color){
  if(game.r&&!low&&r>0&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color)){
    if(!halos.has(color)){
      const tile=document.createElement('canvas');tile.width=tile.height=128;
      const ink=tile.getContext('2d'),g=ink.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      ink.fillStyle=g;ink.fillRect(0,0,128,128);
      if(halos.size>=64)halos.clear();
      halos.set(color,tile);
    }
    ctx.drawImage(halos.get(color),x-r,y-r,2*r,2*r);return;
  }
  if(low){ellipse(x,y,r*.55,r*.55,color.slice(0,7)+'50');return}
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ellipse(x,y,r,r,g);
}
function star(x,y,r,color,ink=ctx){
  ink.beginPath();
  for(let i=0;i<8;i++){
    let a=tau*i/8,k=r*(i%2?.28:1);
    ink.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k*1.2)
  }
  ink.fillStyle=color;ink.fill();
}
function textAt(str,x,y,size,color='#fff'){
  ctx.textAlign='center';ctx.font='1000 '+size+'px Arial,"Noto Sans CJK SC",sans-serif';
  ctx.lineWidth=size*.18;ctx.strokeStyle='#10273d';ctx.lineJoin='round';
  ctx.strokeText(str,x,y);ctx.fillStyle=color;ctx.fillText(str,x,y);
}
function imageAt(id,x,y,w,h=w){
  const img=sprites[id],s=Math.min(w/img.width,h/img.height);
  ctx.drawImage(img,x-img.width*s/2,y-img.height*s,img.width*s,img.height*s);
}
function terrainImage(image){
  ctx.drawImage(image,0,0);
  if(oy>0){
    const extra=oy/ys;
    ctx.save();ctx.scale(1,-1);
    ctx.drawImage(image,0,0,1672,35,0,0,1672,extra+1);
    ctx.drawImage(image,0,876,1672,65,0,-941-extra-1,1672,extra+1);
    ctx.restore();
  }
}
function scenery(){
  const {chests,id}=game.stage;
  terrainImage(sprites[game.arena]);
  // Sun glints fade in and out only over open water.
  for(let j=1;j<115;j++){
    let x=(j*783.31)%1672,y=j%2?j*359%60:856+j*713%85;
    if(j%3===1){y=600+(j*373)%245;x=j%2?j*57%142:1540+j*47%130}
    let t=Math.sin(j+now*(1+j%4*.5));
    if(t>.65)star(x+Math.sin(now+j)*5,y, (t-.65)*21,'#ffffffdb');
  }
  if(id==='abyss'||game.ship)return;
  const volcano=id==='caldera';
  glow(volcano?1576:1593,volcano?229:185,84+8*Math.sin(now*2),'#fff595bd');
  for(let [x,y] of chests){
    if(game.opened.has(x))continue;
    let t=Math.sin(now*2+x);
    if(t>0){glow(x,y,45,'#ffcd3277');star(x+4,y-6,14*t,'white');star(x+25,y+9,6*t,'#fffcad')}
  }
  // Faint foam rings expand around offshore rocks.
  const rocks=volcano?[[153,137,80],[996,69,53],[1526,64,75],[137,824,91],[1531,843,76],[1599,711,56]]:[[974,72,35],[100,130,62],[1408,61,71],[125,776,103],[1548,839,90],[1592,660,41]];
  for(const [x,y,w] of rocks){
    for(let j=0;j<2;j++){
      let t=(now*.34+x*.1+j*.5)%1;
      ellipse(x,y,w*(.9+t*.53),w*(.36+t*.24),null,'rgba(201,255,255,'+(.5*Math.sin(t*Math.PI))+')',2);
    }
  }
}
// The bridge and the inlet share a camera. Sweep the waterline over the
// causeway, retaining the outline of the sunken span under the surface.
function drawInlet(){
  const {level,high}=game.tide;
  const waterY=590-226*level;
  const front=x=>waterY+Math.sin(x*.045+now*4)*5+Math.cos(.15*x-now*3)*2;
  const crest=[];
  for(let x=358;x<=628;x+=3)crest.push({x,y:front(x)});
  if(level>0){
    ctx.save();
    ctx.beginPath();
    for(const p of crest)ctx.lineTo(p.x,p.y);
    ctx.lineTo(628,593);ctx.lineTo(358,593);ctx.clip();
    ctx.globalAlpha=.88;
    ctx.drawImage(sprites.inlet,324,352);
    ctx.globalAlpha=1;
    // Luminous shallows over the bridge, with soft edges along both banks.
    const reef=ctx.createRadialGradient(493,467,16,493,467,118);
    reef.addColorStop(0,'#34fbef61');reef.addColorStop(.76,'#09d7f534');reef.addColorStop(1,'#0087c500');
    ctx.fillStyle=reef;ctx.fillRect(372,390,242,179);
    for(let i=0;i<11;i++){
      const x=448+(i*137)%106,y=410+((i*19+now*25)%131);
      const t=Math.sin((y-410)/131*Math.PI);
      const edge=[];
      for(let j=-22;j<=22;j+=2){
        edge.push({x:x+j,y:y+Math.sin(now*3+x*.5+j*.13)*3});
      }
      ctx.globalAlpha=t*.68;
      line(edge,'#c4ffff',1.8);
    }
    ctx.restore();
  }
  if(level>0&&level<1){
    ctx.save();
    ctx.globalAlpha=Math.min(1,level*6,(1-level)*6);
    line(crest,'#08bcff73',30);
    line(crest,'#73f5ffcc',17);
    line(crest,'#ebffff',7);
    for(let i=0;i<crest.length;i+=2){
      const {x,y}=crest[i],a=Math.sin(i*13.7+now*6);
      ellipse(x,y+a*9,6+3*a,5+2*a,'#f1ffffce');
      ellipse(x,y+21*a,2,2,'#fff');
    }
    ctx.restore();
  }
  if(!high){
    for(const [x,y] of [[397,436],[589,436],[390,506],[596,506]]){
      glow(x,y,20,'#29ebfa9a');
      star(x,y,4+3*Math.sin(now*3),'white');
    }
  }
  for(let i=0;i<15;i++){
    const x=316+(i*137)%187,y=595+(i*71)%142;
    const blink=Math.sin(now*2+i*1.64);
    if(blink>.52)star(x,y,(blink-.52)*14,'#efffff');
  }
}

function drawRaft(){
  const {x,y}=game.pads[2];
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<3;i++){
    const t=(now*.54+i/3)%1;
    ellipse(0,14,64+t*28,43+t*17,null,'rgba(220,255,255,'+(1-t)*.9+')',3*(1-t)+1);
  }
  ellipse(3,17,66,42,'#004b698c');
  // Segmented flotation ring with shaded sides and matching tower socket.
  ctx.scale(1,.65);
  for(let k=0;k<3;k++){
    ctx.beginPath();ctx.arc(0,[20,11,6][k],56,0,tau);
    ctx.lineWidth=[23,23,10][k];
    ctx.lineCap='butt';
    ctx.strokeStyle=['#602815','#f65525','#ff8753'][k];ctx.stroke();
    ctx.setLineDash([24,Math.PI*112/8-24]);
    ctx.strokeStyle=['#846041','#fff1d0','#fffadd'][k];ctx.stroke();
    ctx.setLineDash([]);
  }
  ellipse(0,4,51,51,'#643c29','#6e340e',3);
  const fill=ctx.createLinearGradient(0,-49,0,50);
  fill.addColorStop(0,'#ffecac');fill.addColorStop(1,'#eaa05e');
  ellipse(0,-3,48,48,fill,'#ffc353',5);
  ctx.save();ctx.clip();
  for(let i=-2;i<=2;i++){
    const h=i*20+5;
    line([{x:-50,y:h},{x:50,y:h}],'#cc8241',3);
    line([{x:-50,y:h+2},{x:50,y:h+2}],'#ffe4a0',1);
  }
  ctx.restore();
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    ellipse(Math.sin(a)*44,Math.cos(a)*44-3,3,3,'#ffea83','#99541d',1.8);
  }
  ctx.restore();
}
function trail(){
  const high=game.tide.high,ready=game.state==='ready';
  // Always mark the branch taken by the next unit, including during combat.
  const island=game.stage.id==='isle';
  const arrows=[[island?(high?339:373):game.stage.fork+56,game.route,true]];
  if(ready&&!island){
    for(const k of [55,game.route.length-678,game.route.length-195])arrows.push([k,game.route,false]);
  }else if(ready){
    for(const k of (high?[75,550,989,1490,1975,2380]:[75,1160,1490,1975,2380]))arrows.push([k,road,false]);
  }
  for(const [start,path,branch] of arrows){
    for(let j=0;j<3;j++){
      const t=(now*.48)%1,k=Math.floor(start+48*t+j*21),p=path[k],q=path[k+10];
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,squash);
      ctx.rotate(Math.atan2((q.y-p.y)/squash,q.x-p.x));
      const pulse=Math.sin(t*tau-j*.9);
      ctx.globalAlpha=branch?.85+.15*pulse:(.58+.42*pulse)*(start===75?1:.82);
      const mark=[{x:-7,y:-13},{x:4,y:0},{x:-7,y:13}];
      if(branch){
        line(mark,'#553019a1',15);
        line(mark,high?'#0280b7':'#dd7304',12);
        line(mark,high?'#afffff':'#fff582',7);
      }else{
        line(mark,'#b2702677',11);line(mark,'#fffef2',7);
      }
      ctx.restore();
    }
  }
}
function padArt(i){
  const p=game.pads[i],active=selected===i||hover===i,canBuild=buy!==null;
  const lit=active||canBuild||drag?.active&&!drag.hero;
  ctx.save();ctx.translate(p.x,p.y);
  if(lit){
    let r=50+Math.sin(now*4)*2;
    ellipse(0,0,r,r*.71,'#ffde4a73','#ffb218',6);
    ellipse(0,-2,r-2,r*.71-2,null,'#ffffcc',4);
  }
  if(!game.slots[i]){
    const s=active?1.18:1;
    ctx.scale(s,s*.9);
    const plus=()=>{ctx.beginPath();ctx.roundRect(-19,-6,38,12,3);ctx.roundRect(-6,-19,12,38,3)};
    ctx.translate(0,3);plus();ctx.strokeStyle='#724623b3';ctx.lineWidth=5;ctx.stroke();
    ctx.translate(0,-4);plus();ctx.strokeStyle=lit?'#b26c0b':'#946333';ctx.lineWidth=5;ctx.stroke();
    plus();ctx.fillStyle=lit?'#ffea54':'#fff9e6';ctx.fill();
  }
  ctx.restore();
}
function rangeAt(p,r){
  ctx.save();
  ellipse(p.x,p.y,r,r*squash,'#3ddaff32','#0a537b88',6);
  ctx.setLineDash([13,10]);ctx.lineDashOffset=-now*22;
  ellipse(p.x,p.y,r,r*squash,null,'#e8ffff',4);
  ctx.restore();
}
function turret(p,t,ghost=false){
  const type=t.type,boost=1+(t.level-1)*.085;
  const h=[108,122,112,125,113,113][type]*boost;
  ctx.save();ctx.translate(p.x,p.y);
  if(ghost)ctx.globalAlpha=.68;
  ellipse(4,4,48,27,'#381d1355');
  ellipse(0,4,42,21,'#230d0866');
  if(type>=4)gunArt(t);else drawWeapon(t,p);
  if(t.branch==null&&t.level===2&&game.gold>=game.stats(t).price&&game.state==='ready'){
    const y=-h+10+4*Math.sin(now*4);
    const up=[{x:-10,y},{x:0,y:y-8},{x:10,y}];
    line(up,'#66340b',12);line(up,'#ffe76b',7);
  }
  if(t.level>1){
    for(let k=0;k<t.level;k++){
      const x=(k-(t.level-1)/2)*16;
      ellipse(x,21,8,8,'#ffe336','#733808',3);star(x,20,6,'#ffffbd');
    }
  }
  ctx.restore();
}
function enemy(e){
  let {x,y,size:w,kind}=e;
  if(e.lane!=null)y-=e.z;
  if(crowded&&!e.illusion&&!e.parts?.length&&!bossKind(kind)&&!e.escort){
    // Use the full sprite, keep status, altitude, warning and health information.
    const bob=reduced?0:Math.sin(now*7+e.id)*4;
    if(e.hidden)ctx.globalAlpha=.32;
    if(e.air&&Math.cos(e.heading)<0){
      ctx.save();ctx.translate(x,y+bob);ctx.scale(-1,1);imageAt('e'+kind,0,0,w);ctx.restore()
    }else imageAt('e'+kind,x,y+bob,w);
    ctx.globalAlpha=1;
    const top=y-w-5;
    ctx.fillStyle='#091636';ctx.fillRect(x-23,top,46,8);
    ctx.fillStyle=e.frozen?'#b8ffff':e.poison?'#c0ff38':e.stun?'#ffae43':e.slow?'#63aeff':'#64efa7';
    ctx.fillRect(x-22,top+1,44*e.hp/e.max,6);
    if(e.shield){ctx.fillStyle='gold';ctx.fillRect(x-22,top-4,44*Math.min(1,e.shield/(e.max*.4)),4)}
    if(e.wet||e.ember||e.exposed||e.flash){
      ctx.fillStyle=e.flash?'white':e.ember?'orange':e.exposed?'lime':'cyan';ctx.fillRect(x-24,y-3,48,4);
    }
    return;
  }
  if(!e.air)ellipse(x,y+(e.z||0),w*.39,w*.157,'#4a261b44');
  if(!e.air)ellipse(x,y+(e.z||0),w*.28,w*.1,'#4a261b4d');
  if(e.slow)ellipse(x,y,w*.47,w*.24,'#26baff66','#cdfaff',2.6);
  if(e.wet)ellipse(x,y,w*.5,w*.26,null,'#269eff',4);
  if(kind===6||kind===7)bossAura(e);
  if(kind===12)glow(x,y-82,134,e.cast?'#ffcd55ce':'#156dffb8');
  else if(kind>=8&&kind<=11)drawDeepEnemy(e);
  if(game.r&&(kind===21||e.illusion))Sea.lord(e);else if(kind>=13)drawWarUnit(e);else drawBody(e);
  if(game.tide.high&&onBridge(e)){
    const r=w*.43;
    ellipse(x,y,r,w*.105,'#00c8e4ae','#dbffff',3);
    for(let j=0;j<5;j++){
      const t=(game.clock*1.7+j*.2)%1;
      ellipse(x-r-12*t,y+Math.cos(7*j)*11-13*Math.sin(t*Math.PI),5-t*4,5-t*4,'#ffffffda');
    }
  }
  if(e.frozen){
    ctx.save();ctx.translate(x,y);
    const ice=[[-.45,-.25],[-.25,-.9],[.05,-1.04],[.4,-.82],[.47,-.21],[.18,.05],[-.28,.05]];
    ctx.beginPath();
    for(const [i,j] of ice)ctx.lineTo(i*w,j*w);
    ctx.closePath();ctx.fillStyle='#78eaff80';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#edffff';ctx.stroke();
    star(w*.3,-w*.67,10,'white');
    ctx.restore();
  }
  if(e.exposed)ellipse(x,y,w*.53,w*.28,null,'#b7ff31',3);
  if(e.ember||e.fire){
    for(let j=0;j<3;j++){
      const t=(game.clock*1.8+j*.33)%1;
      glow(x+(j-1)*w*.25,y-t*28,11*(1-t)+4,'#ff5c04');
      ellipse(x+(j-1)*w*.25,y-t*28,3,5*(1-t),'#ffdb35');
    }
  }
  if(e.stun){
    for(let i=0;i<3;i++){
      let a=game.clock*8+i*tau/3;
      star(x+Math.sin(a)*25,y-w*.77+Math.cos(a)*8,8,'#ffef36');
    }
  }
  if(e.poison){
    for(let j=0;j<4;j++){
      let t=(game.clock*1.8+j*.25)%1;
      ellipse(x+Math.sin(j*4+e.id)*w*.39,y-w*t,5-t*3,5-t*3,'#adff25','#489300',1)
    }
  }
  if(game.r&&kind===21)return; // The fixed boss HUD shows exact health.
  let width=bossKind(kind)?114:kind>8?64:47,top=y-w*(kind===21?.36:kind===0?.86:1)-10;
  ctx.fillStyle='#1c2436';ctx.beginPath();ctx.roundRect(x-width/2-2,top-2,width+4,11,4);ctx.fill();
  if(e.shield){
    ctx.fillStyle='#ffda46';ctx.fillRect(x-width/2,top-7,width*e.shield/Math.round(e.max*.4),5);
  }
  let pct=Math.max(0,e.hp/e.max);
  const hit=hits.get(e);
  if(hit&&game.clock-hit.time<.38){
    const trail=Math.min(1,(1-(game.clock-hit.time)/.38)*1.45);
    ctx.fillStyle='#ffe3b3';ctx.fillRect(x-width/2,top,width*(pct+(hit.high/e.max-pct)*trail),7);
  }
  ctx.fillStyle=pct>.5?'#84f137':pct>.25?'#ffcc29':'#ff4730';ctx.fillRect(x-width/2,top,width*pct,7);
}
function effectArt(f){
  if(f.type==='wreck')return wreckArt(f);
  if(f.type==='armor'){
    const a=f.time/f.ttl;
    ctx.save();ctx.translate(f.x+f.dx*a,f.y-192*a+408*a*a);
    ctx.rotate(f.spin+a*6);ctx.globalAlpha=1-a;
    line([{x:-21,y:0},{x:19,y:-6}],'#f5b746',20);
    line([{x:-20,y:0},{x:18,y:-6}],'#472d64',14);
    ctx.restore();return;
  }
  if(f.type==='salvoArc'){
    const a=f.time/f.ttl;
    if(f.laser){
      const p={x:f.to.x+(a-.5)*360,y:f.to.y};
      line([f,p],'#ff3b23',19);line([f,p],'#fff9bc',7);glow(p.x,p.y,58,'#ff7304');
    }else{
      const x=f.x+(f.to.x-f.x)*a,y=f.y+(f.to.y-f.y)*a-300*a*(1-a);
      glow(x,y,25,'#ff7022');ellipse(x,y,9,9,'#341935','#ffbb37',3);
    }
    return;
  }
  const t=f.time/f.ttl,{x,y,color}=f;
  ctx.save();ctx.globalAlpha=Math.min(1,1.6*(1-t));
  if(f.type==='recede')drawRecede(f,t);
  else if(f.type==='tether')line([{x,y:y-28},f.to],'#6bffb6',5);
  else if(f.type==='spark'){
    star(x+f.vx*f.time,y+f.vy*f.time+190*f.time*f.time,f.size*(1-t*.8),color);
  }else if(f.type==='ring'){
    const r=f.radius*Math.sqrt(t);
    ellipse(x,y,r,r*squash,color+'33',color,7*(1-t)+1);
    if(f.radius>170){
      ellipse(x,y,r*.91,r*.91*squash,null,'#fff',2);
      for(let i=0;i<19;i++)star(x+Math.cos(i*2.31)*r,y+Math.sin(i*2.31)*r*squash,8,'white');
    }
  }else if(f.type==='light'){
    drawBolt(f,t);
  }else if(f.type==='combo'){
    textAt(f.str,x,y-(reduced?0:24*t),26,color);
  }else if(f.type==='pull'){
    line([{x,y},f.to],'#af76ff',7);
  }else if(f.type==='hail'){
    line([{x:x-30*(1-t),y:y-136*(1-t)},{x,y}],'#6edaff',15);
    line([{x:x-30*(1-t),y:y-136*(1-t)},{x,y}],'#edffff',7);
  }else if(f.type==='vortex'){
    ctx.translate(x,y);ctx.scale(1,squash);
    glow(0,0,90*(1-t),'#1b004a');
    for(let i=0;i<4;i++){
      const a=t*8+i*tau/4;
      ctx.beginPath();ctx.arc(0,0,80*(1-t),a,a+1);
      ctx.strokeStyle='#e9bcff';ctx.lineWidth=8;ctx.stroke();
    }
  }else if(f.type==='label'){
    textAt(f.str,x,y-65*f.time,27,color);
  }else if(f.type==='surge'){
    const edge=1830-t*2080;
    const grad=ctx.createLinearGradient(edge,0,edge+410,0);
    grad.addColorStop(0,'#cbffffef');grad.addColorStop(.08,'#40eefff2');
    grad.addColorStop(.33,'#117dffb3');grad.addColorStop(1,'#45dfff00');
    ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(edge+410,-120);
    for(let j=-120;j<1120;j+=5)ctx.lineTo(edge+16*Math.sin(j*.042+now*12),j);
    ctx.lineTo(edge+410,1120);ctx.fill();
    for(let i=0;i<85;i++){
      let yy=i*15-120,k=Math.sin(yy*.042+now*12);
      ellipse(edge+k*16,yy,14+k*4,17,'#d3fcffcc');
      star(edge+Math.cos(i*23)*55,yy-7,9,'#fff');
    }
  }else if(f.type==='resonance')drawResonance(f,t);
  else if(f.type==='starfall')drawStarfall(f,t);
  else if(f.type==='heroFx')drawHeroFx(f,t);
  else drawImpact(f,t);
  ctx.restore();
}
function cable(a,b,preview){
  const d=Math.hypot(a.x-b.x,a.y-b.y);
  if(d<2)return;
  ctx.save();
  const points=[a,b];
  if(preview){
    ctx.setLineDash([16,10]);ctx.lineDashOffset=-now*48;
    line(points,'#12315fa6',11);
    line(points,game.wireCD?'#fff4bc':'#6affff',5);
  }else{
    ctx.globalAlpha=Math.min(1,game.wire.left*3);
    const chain=[];
    for(let i=0;i<d;i+=14){
      const jitter=Math.sin(Math.floor(game.clock*16)+i*4)*6;
      chain.push({x:a.x+(b.x-a.x)*i/d+jitter,y:a.y+(b.y-a.y)*i/d-jitter});
    }
    chain.push(b);
    line(points,'#00539c77',17);
    line(chain,'#206efb',10);
    line(chain,'#76ffff',7);
    line(chain,'white',3);
    for(let t=game.clock%1*.2;t<1;t+=.2)
      star(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,10,'#fff');
  }
  ctx.restore();
}
function render(dt,frameSeconds=0){
  // Hysteresis prevents resizing around a single population threshold.
  const dense=!!game.r&&game.enemies.length>=(crowded?23:36);
  const below=game.dive?.below,light=diveQuality.light;
  diveQuality.sample(frameSeconds,below&&!low&&game.state==='fight');
  if(dense!==crowded||light!==diveQuality.light){crowded=dense;resize()}
  now+=dt;
  ctx.save();
  duetFocus();camera();
  shake=Math.max(0,shake-dt*35);
  if(game.r)Sea.terrain();
  else{
    if(below)seabed();else scenery();
    if(game.ship)drawStrait(below);
    else if(game.stage.id==='isle')drawInlet();
    else if(game.stage===abyss)drawAbyss();
    else drawCaldera();
  }
  drawRaft();
  trail();
  const focus=drag?.active?hover:selected!==null?selected:hover;
  if(focus!==null){
    const t=drag?.active&&drag.slot!=null?game.slots[drag.slot]:game.slots[focus]||(buy!==null?newTower(buy):null);
    if(t)rangeAt(game.pads[focus],game.stats(t).range);
  }
  for(const pool of game.pools){
    const {x,y,radius:r}=pool;
    ctx.save();ctx.globalAlpha=Math.min(.52,pool.left);
    ellipse(x,y,r,r*squash,'#cf3116','#ff9c1d',3);
    for(let j=0;j<7;j++){
      const a=j*2.4,b=a+.73,k=r*(.26+.09*j);
      const path=[a,a+.32,b].map((v,i)=>({x:x+Math.cos(v)*k*(i===1?.7:1),y:y+Math.sin(v)*k*squash}));
      line(path,'#ff6d01',9);line(path,'#ffdc3d',4);
    }
    glow(x,y,r*.7,'#ffb820');
    for(let j=0;j<12;j++){
      const a=j*2.39,k=r*Math.sqrt(j/14),rise=(now*1.5+j*.27)%1;
      const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k*squash;
      ellipse(px,py-20*rise,6*(1-rise),8*(1-rise),'#fff154');
    }
    ctx.restore();
  }
  game.team.forEach(drawOrders);
  drawDuet(false);
  game.pads.forEach((p,i)=>padArt(i));
  if(game.wire)cable(game.wire.a,game.wire.b,false);
  if(drag?.active&&drag.slot!=null)cable(game.pads[drag.slot],hover===null?drag.pos:game.pads[hover],true);
  // Aircraft shadows belong below every deck and tower even at high z.
  for(const e of game.enemies)if(e.air)ellipse(e.x,e.y,e.size*.42,e.size*.14,'#111f425c');
  let objects=game.enemies.map(e=>({y:e.z>36?e.y+900:bossKind(e.kind)?e.y+55:e.y,draw:()=>game.dive?layerEnemy(e):enemy(e)}));
  game.slots.forEach((t,i)=>{
    if(t)objects.push({y:game.pads[i].y,draw:()=>turret(game.pads[i],t,drag?.active&&drag.slot===i)});
  });
  if(game.ship)objects.push({y:game.ship.y,draw:guardShip});
  for(const h of game.team)objects.push({y:h.y+19,draw:()=>drawHero(h)});
  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  if(drag?.active&&!drag.hero){
    turret(hover===null?drag.pos:game.pads[hover],drag.slot!=null?game.slots[drag.slot]:newTower(buy),true)
  }else if(buy!==null&&hover!==null&&!game.slots[hover])turret(game.pads[hover],newTower(buy),true);
  drawDuet(true);
  game.shots.forEach(shot);warOverlay();if(game.r)Sea.overlay();
  const rate=game.state==='fight'?Math.sqrt(speed):1;
  fx=fx.filter(f=>(f.time+=dt*rate)<f.ttl);
  // Text stays legible above flashes and projectiles.
  const labels=[];
  for(const f of fx){
    if(['label','combo','damage'].includes(f.type))labels.push(f);
    else effectArt(f);
  }
  labels.forEach(effectArt);
  if(game.stage.id!=='isle')drawThreats();
  if(game.stage===abyss){drawGate();drawStorm()}
  ctx.restore();
}
