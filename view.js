const $=id=>document.getElementById(id);
const canvas=$('map'),ctx=canvas.getContext('2d');
const sprites={};
const artURL=id=>window.inlineArt?.[id] || 'assets/'+id+'.webp';
function loadArt(){
  const variants=branches.flatMap((row,type)=>row.map((_,branch)=>towerIcon({type,branch})));
  return Promise.all([...variants,'isle','inlet',...Array.from({length:6},(_,i)=>'e'+i),'t0','t1','t2','t3','i0','i1','i2','i3'].map(id=>{
    const img=sprites[id]=new Image();
    img.src=artURL(id);return img.decode();
  }));
}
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
  const ratio=Math.min(1.65,Math.max(.85,fit*devicePixelRatio));
  canvas.width=Math.ceil(1672*ratio);
  canvas.height=Math.ceil(frameH*ratio);
  ctx.setTransform(ratio,0,0,ratio*ys,0,ratio*oy);
  ctx.imageSmoothingQuality='high';
}
function pointer(e){
  const dx=e.clientX-innerWidth/2,dy=e.clientY-innerHeight/2;
  return {x:836+(rotated?dy:dx)/fit,y:((rotated?-dx:dy)/fit+frameH/2-oy)/ys};
}
const tau=Math.PI*2,rand=Math.random;
let now=0,fx=[],shake=0;
function effect(type,p,ttl,data={}){
  fx.push({type,x:p.x,y:p.y,ttl,time:0,...data});
}
function particles(p,color,n,power=110){
  for(let i=0;i<n;i++){
    let a=rand()*tau,k=power*(.35+rand());
    effect('spark',p,rand()*.4+.25,{color,vx:k*Math.cos(a),vy:k*Math.sin(a)-60,size:3+rand()*6});
  }
}
function ellipse(x,y,w,h,color,stroke,width){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);
  if(color){ctx.fillStyle=color;ctx.fill()}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function line(points,color,width){
  ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';
  for(let p of points)ctx.lineTo(p.x,p.y);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ellipse(x,y,r,r,g);
}
function star(x,y,r,color){
  ctx.beginPath();
  for(let i=0;i<8;i++){
    let a=tau*i/8,k=r*(i%2?.28:1);
    ctx.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k*1.2)
  }
  ctx.fillStyle=color;ctx.fill();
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
const chests=[[845,278],[1327,630]];
function scenery(){
  let image=sprites.isle;
  ctx.drawImage(image,0,0);
  if(oy>0){
    const extra=oy/ys;
    ctx.save();ctx.scale(1,-1);
    ctx.drawImage(image,0,0,1672,35,0,0,1672,extra+1);
    ctx.drawImage(image,0,876,1672,65,0,-941-extra-1,1672,extra+1);
    ctx.restore();
  }
  // Sun glints fade in and out only over open water.
  for(let j=1;j<115;j++){
    let x=(j*783.31)%1672,y=j%2?j*359%60:856+j*713%85;
    if(j%3===1){y=600+(j*373)%245;x=j%2?j*57%142:1540+j*47%130}
    let t=Math.sin(j+now*(1+j%4*.5));
    if(t>.65)star(x+Math.sin(now+j)*5,y, (t-.65)*21,'#ffffffdb');
  }
  glow(1593,185,84+8*Math.sin(now*2),'#fff595bd');
  for(let [x,y] of chests){
    if(game.opened.has(x))continue;
    let t=Math.sin(now*2+x);
    if(t>0){glow(x,y,45,'#ffcd3277');star(x+4,y-6,14*t,'white');star(x+25,y+9,6*t,'#fffcad')}
  }
  // Faint foam rings expand around offshore rocks.
  for(const [x,y,w] of [[974,72,35],[100,130,62],[1408,61,71],[125,776,103],[1548,839,90],[1592,660,41]]){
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
  const arrows=[[high?339:373,high?road:causeway,true]];
  if(ready){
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
  const lit=active||canBuild||drag?.active;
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
  const w=[109,98,107,101][type]*boost,h=[108,122,112,125][type]*boost;
  ctx.save();ctx.translate(p.x,p.y);
  if(ghost)ctx.globalAlpha=.68;
  ellipse(4,4,48,27,'#381d1355');
  ellipse(0,4,42,21,'#230d0866');
  if(type===1||type===3)glow(0,-57,68+Math.sin(now*3)*8,type===1?'#34faffbb':'#c476ffad');
  ctx.scale(t.dir,1);
  if(t.recoil>0){const k=Math.sin(t.recoil*Math.PI/.16);ctx.translate(-6*k,3*k);ctx.scale(1,.99-.05*k)}
  if(t.branch!=null)glow(0,-53,74,towers[type].color+'94');
  imageAt(towerIcon(t),0,19,t.branch!=null?134:w,t.branch!=null?139:h);
  if(t.branch==null&&t.level===2&&game.gold>=game.stats(t).price&&game.state==='ready'){
    const y=-h+10+4*Math.sin(now*4);
    const up=[{x:-10,y},{x:0,y:y-8},{x:10,y}];
    line(up,'#66340b',12);line(up,'#ffe76b',7);
  }
  if(type===1||type===3){
    let r=6*Math.sin(now*4+p.x);
    if(r>0)star(12,-70,r,'#fff');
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
  const phase=game.clock*e.speed*.16+e.id;
  ellipse(x,y,w*.39,w*.157,'#4a261b44');
  ellipse(x,y,w*.28,w*.1,'#4a261b4d');
  if(e.slow)ellipse(x,y,w*.47,w*.24,'#26baff66','#cdfaff',2.6);
  if(e.wet)ellipse(x,y,w*.5,w*.26,null,'#269eff',4);
  ctx.save();ctx.translate(x,y+5-(kind===4?11+Math.sin(phase*.27)*7:Math.abs(Math.sin(phase))*5));
  ctx.rotate(.08*Math.cos(phase));ctx.scale(1,1+.03*Math.sin(phase*2));
  if(e.flash>.06)ctx.filter='brightness(1.65)';
  imageAt('e'+kind,0,0,w);ctx.restore();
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
  if(e.ember){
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
  let width=kind===5?114:47,top=y-w*(kind===0?.86:1)-10;
  ctx.fillStyle='#1c2436';ctx.beginPath();ctx.roundRect(x-width/2-2,top-2,width+4,11,4);ctx.fill();
  let pct=Math.max(0,e.hp/e.max);
  ctx.fillStyle=pct>.5?'#84f137':pct>.25?'#ffcc29':'#ff4730';ctx.fillRect(x-width/2,top,width*pct,7);
}
function shot(s){
  if(s.time<0)return;
  const t=s.time/s.duration;
  let x=s.from.x*(1-t)+s.target.x*t,y=s.from.y*(1-t)+(s.target.y-23)*t;
  if(!s.type){
    y-=Math.sin(t*Math.PI)*45;
    const size=s.key==='salvo'?7:11,voidShot=s.key==='gravity';
    const color=voidShot?'#c57eff':s.key==='lava'?'#ff6700':'#ffdf26';
    glow(x,y,30,color);ellipse(x,y,size,size,s.key==='lava'?'#ff4906':'#211e35',color,3);
    ellipse(x-3,y-3,3,3,'#fffdc2');
  }else if(s.key==='plague'){
    y-=Math.sin(t*Math.PI)*53;
    glow(x,y,27,'#abff00');ellipse(x,y,11,12,'#83d300','#e1ff7f',3);
    ellipse(x-4,y-5,3,3,'white');
  }else{
    let dx=s.target.x-s.from.x,dy=s.target.y-23-s.from.y,d=Math.hypot(dx,dy)||1;
    line([{x,y},{x:x-32*dx/d,y:y-32*dy/d}],'#428200',8);
    line([{x,y},{x:x-32*dx/d,y:y-32*dy/d}],'#d4ff22',4);
    glow(x,y,16,'#a4ff16');
  }
}
function effectArt(f){
  const t=f.time/f.ttl,{x,y,color}=f;
  ctx.save();ctx.globalAlpha=Math.min(1,1.6*(1-t));
  if(f.type==='spark'){
    star(x+f.vx*f.time,y+f.vy*f.time+190*f.time*f.time,f.size*(1-t*.8),color);
  }else if(f.type==='ring'){
    const r=f.radius*Math.sqrt(t);
    ellipse(x,y,r,r*squash,color+'33',color,7*(1-t)+1);
    if(f.radius>170){
      ellipse(x,y,r*.91,r*.91*squash,null,'#fff',2);
      for(let i=0;i<19;i++)star(x+Math.cos(i*2.31)*r,y+Math.sin(i*2.31)*r*squash,8,'white');
    }
  }else if(f.type==='light'){
    ctx.shadowBlur=10;ctx.shadowColor=color;line(f.points,color,12);line(f.points,'#fff',5);
  }else if(f.type==='combo'){
    textAt(f.str,x,y-31*f.lane-34*t,26,color);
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
  }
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
function render(dt){
  now+=dt;
  ctx.save();
  if(shake>0){ctx.translate(shake*(rand()-.5),shake*(rand()-.5));shake=Math.max(0,shake-dt*40)}
  scenery();
  drawInlet();
  drawRaft();
  trail();
  const focus=drag?.active?hover:selected!==null?selected:hover;
  if(focus!==null){
    const t=drag?.active&&drag.slot!=null?game.slots[drag.slot]:game.slots[focus]||(buy!==null?newTower(buy):null);
    if(t)rangeAt(game.pads[focus],game.stats(t).range);
  }
  for(const pool of game.pools){
    const {x,y,radius:r}=pool;
    ctx.save();ctx.globalAlpha=Math.min(.76,pool.left);
    ellipse(x,y,r,r*squash,'#db4216','#ff9c1d',3);
    glow(x,y,r*.7,'#ffb820');
    for(let j=0;j<12;j++){
      const a=j*2.39,k=r*Math.sqrt(j/14),rise=(now*1.5+j*.27)%1;
      const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k*squash;
      ellipse(px,py-20*rise,6*(1-rise),8*(1-rise),'#fff154');
    }
    ctx.restore();
  }
  game.pads.forEach((p,i)=>padArt(i));
  if(game.wire)cable(game.wire.a,game.wire.b,false);
  if(drag?.active&&drag.slot!=null)cable(game.pads[drag.slot],hover===null?drag.pos:game.pads[hover],true);
  let objects=game.enemies.map(e=>({y:e.y,draw:()=>enemy(e)}));
  game.slots.forEach((t,i)=>{
    if(t)objects.push({y:game.pads[i].y,draw:()=>turret(game.pads[i],t,drag?.active&&drag.slot===i)});
  });
  objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  if(drag?.active){
    turret(hover===null?drag.pos:game.pads[hover],drag.slot!=null?game.slots[drag.slot]:newTower(buy),true)
  }else if(buy!==null&&hover!==null&&!game.slots[hover])turret(game.pads[hover],newTower(buy),true);
  game.shots.forEach(shot);
  fx=fx.filter(f=>(f.time+=dt)<f.ttl);
  fx.forEach(effectArt);
  ctx.restore();
}
