// Combat presentation only. Durations are in seconds. Impulses never move a
// unit off its route or change what a tower, wire or splash can hit.
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,numbers=true;
let shake=0,stopTime=0,slowTime=0,lastStop=-1;
const hits=new WeakMap();
const hitColors={relic:'#fff19d',hero:'#ffe989',cannon:'#ffdb72',venom:'#afff52',ice:'#8dffff',shock:'#f9b6ff',
  ignite:'#ffba44',shatter:'#acffff',wave:'#87edff'};
function resetCamera(){
  shake=stopTime=slowTime=0;lastStop=-1;
}
function punch(force,pause=0){
  if(reduced)return;
  shake=Math.max(shake,force/(speed===1?1:2));
  if(pause&&speed===1&&now-lastStop>.48){
    stopTime=pause;lastStop=now;
  }
}
function camera(){
  if(!shake)return;
  const k=1+shake*.0028;
  ctx.translate(836+shake*.62*Math.sin(now*106),470.5+shake*Math.cos(now*91));
  ctx.scale(k,k);ctx.translate(-836,-470.5);
}
// Reserve a short lane once per caption. Recomputing it on each frame makes
// numbers jump sideways when a neighboring caption disappears.
function caption(type,e,data){
  const combo=type==='combo',ttl=combo?.76:.53;
  const active=fx.filter(f=>(f.type==='damage'||f.type==='combo')&&f.time/f.ttl<.85);
  const y=e.y-(e.z||0)-e.size*(e.kind===0?.86:1)-(combo?64:21);
  const row=Math.max(y,((game.stage.id==='isle'&&e.x>590&&e.x<1080&&!$('boss').hidden?220:156)-oy)/ys);
  if(!combo&&!bossKind(e.kind)&&active.filter(f=>f.type==='damage'&&Math.abs(e.x-f.x)<115&&Math.abs(row-f.y)<85).length>=2)return;
  for(const dx of [0,-66,66,-121,121]){
    const x=e.x+dx;
    if(x<35||x>1635)continue;
    if(active.some(f=>Math.abs(f.x-x)<66&&Math.abs(f.y-row)<40))continue;
    effect(type,{x,y:row},ttl,data);
    return;
  }
}
function hitFeedback(e,amount,{source,from}){
  const dx=from?e.x-from.x:-1,dy=from?e.y-from.y:0,d=Math.hypot(dx,dy)||1;
  const force=(source==='cannon'?10:source==='venom'?4:6)*(bossKind(e.kind)?.45:1);
  const prev=hits.get(e),fresh=prev&&game.clock-prev.time<.07;
  const color=hitColors[source]||'#fff6a3';
  hits.set(e,{time:game.clock,dx:fresh?prev.dx:force*dx/d,dy:fresh?prev.dy:force*dy/d,
    color,high:fresh?prev.high:Math.max(0,e.hp)+amount});
  if(!numbers||source==='wave')return;
  const group=fx.find(f=>f.type==='damage'&&f.id===e.id&&f.time<.14);
  if(group){
    group.amount+=amount;
    return;
  }
  caption('damage',e,{id:e.id,amount,color});
}
function drawBody(e){
  const {kind,size:w}=e,hit=hits.get(e);
  const phase=e.s*[.133,.112,.069,.101,.055,.048,.047,.053,.048,.118,.062,.147,.066][kind]+e.id*2;
  const step=Math.sin(phase),lift=[4,9,2,6,7,4,6,5,10,5,8,6,13][kind];
  const bob=[4,6,8,10,12].includes(kind)?12+step*lift:Math.abs(step)*lift;
  const t=hit?(game.clock-hit.time)/.24:1;
  const jolt=t>=1||reduced||e.frozen?0:Math.sin(t*5.6)*Math.pow(1-t,2)*2.45;
  const dx=jolt?hit.dx*jolt:0,dy=jolt?hit.dy*jolt:0;
  ctx.save();
  ctx.translate(e.x+dx,e.y+5-bob+dy-Math.abs(jolt)*3);
  ctx.rotate([.099,.13,.055,.085,.09,.044,.076,.05,.06,.08,.087,.12,.079][kind]*Math.cos(phase)+dx*.012);
  if(e.flash&&hit&&!reduced)ctx.filter='brightness('+(1+e.flash*9)+')';
  imageAt('e'+kind,0,0,w);
  ctx.restore();
  if(t<.12/.24&&hit&&!reduced){
    const k=1-2*t;
    star(e.x+dx-hit.dx,e.y-w*.43+dy,13*k,hit.color);
    star(e.x+dx-hit.dx,e.y-w*.43+dy,8*k,'#fff');
  }
}
function drawWeapon(t,p){
  const index=mountIndex(t),scale=mountScale(t),frame=mountFrame(t);
  const reload=t.cd>0&&t.cd<.3?1-t.cd/.3:0;
  const cycle=Math.min(1,t.recoil/(index===2?.12:.23));
  const kick=cycle?cycle*cycle*Math.sin((1-cycle)*6.3)*1.6:0;
  const color=index===3?'#d76dff':towers[t.type].color;
  if(t.branch!=null)glow(0,-53,74,color+'87');
  if(index<0){
    const tip=muzzle(t,p).y-p.y;
    glow(0,tip,57+8*Math.sin(now*3),color+'ab');
    imageAt(towerIcon(t),0,19,t.branch!=null?134:100*scale,t.branch!=null?139:120*scale);
    const energy=Math.max(cycle,reload);
    glow(0,tip,20+42*energy,color);
    if(energy){
      star(0,tip,energy*15,'#fff');
      for(let i=0;i<5;i++){
        const a=now*6+tau*i/5,r=14+(1-energy)*36;
        star(Math.cos(a)*r,tip+Math.sin(a)*r*.58,6*energy,'#fff');
      }
    }else star(12,tip-5,Math.max(0,6*Math.sin(now*4+p.x)),'white');
    return;
  }
  const a=frame*Math.PI/16,k=reduced?0:kick*(t.type===0?10:5);
  ctx.save();ctx.scale(scale,scale);
  ctx.drawImage(sprites.bases,index*192,0,192,192,-80,-106,160,160);
  ellipse(0,-44,34,20,'#2e0b0b66');
  ellipse(0,-44,29,16,'#2e0b0b99');
  ctx.translate(-Math.cos(a)*k,-Math.sin(a)*k*.669+k*.21);
  ctx.drawImage(sprites['mount'+index],frame%8*192,(frame>>3)*192,192,192,-80,-141,160,160);
  if((reload||index===1||index===3)&&Math.sin(a)>-.21){
    const tip=muzzle(t,p);
    glow((tip.x-p.x)/scale,(tip.y-p.y)/scale,17+15*reload,color+'bd');
  }
  ctx.restore();
}
function shot(s){
  if(s.time<0||!s.from)return;
  const {target,from,key}=s,t=s.time/s.duration;
  const flask=key==='plague',arrow=s.type===2&&!flask;
  const arc=arrow?3:flask?65:key==='salvo'?23:46;
  const color=s.type===4?'#ff6a11':s.type?'#aaff16':key==='gravity'?'#da85ff':key==='lava'?'#ff6700':'#ffb11d';
  const point=u=>({x:from.x+(target.x-from.x)*u,
    y:from.y+(target.y-(target.z||0)-target.size*(target.kind===21?.18:.38)-from.y)*u-4*arc*u*(1-u)});
  const {x,y}=point(t);
  ctx.save();
  const prev=point(t-.04);
  for(let i=6;i>0;i--){
    const a=t-.012*i/s.duration;
    if(a<=0)continue;
    ctx.globalAlpha=(7-i)*.12;
    line([point(a),point(a+.012/s.duration)],color,(7-i)*(arrow?1.3:2.6));
  }
  ctx.globalAlpha=1;
  glow(x,y,arrow?20:32,color);
  ctx.translate(x,y);
  if(arrow){
    ctx.rotate(Math.atan2(y-prev.y,x-prev.x));
    if(key==='hunter')ctx.scale(1.36,1.36);
    line([{x:-32,y:0},{x:0,y:0}],'#235717',7);
    line([{x:-32,y:0},{x:0,y:0}],'#d4ff22',3);
    ctx.beginPath();ctx.moveTo(-8,-6);ctx.lineTo(8,0);ctx.lineTo(-8,6);
    ctx.fillStyle='#edffad';ctx.fill();
  }else if(flask){
    ctx.rotate(t*7);
    ctx.fillStyle='#81511c';ctx.fillRect(-5,-18,10,13);
    ellipse(0,0,11,12,'#83d300','#e1ff7f',3);ellipse(-4,-5,3,3,'white');
  }else{
    const r=key==='salvo'?7:11;
    ellipse(0,0,r,r,key==='lava'?'#ff4906':'#211e35',color,3);
    ellipse(-3,-3,3,3,'#fffdc2');
  }
  ctx.restore();
}

// The bolt's endpoints remain attached to the struck targets. The intermediate
// forks flicker twice, leaving a thinner afterimage of the same chain.
function drawBolt(f,t){
  const {points,color}=f;
  const flash=!reduced&&(t<.2||t>.33&&t<.52);
  const width=flash?1:.58;
  line(points,color+'61',26*width);
  line(points,color,13*width);
  line(points,'#fff',5*width);
  if(!f.prism&&flash){
    for(let i=3;i<points.length-1;i+=8){
      const p=points[i],sign=i%3?1:-1;
      const fork=[p,{x:p.x+sign*21,y:p.y-10},{x:p.x+sign*18,y:p.y-18},
        {x:p.x+sign*(t<.3?42:33),y:p.y-27}];
      line(fork,color,5);line(fork,'#fff',2);
    }
  }
  for(const p of f.ends){
    glow(p.x,p.y,42,color);
    star(p.x,p.y,flash?23:10,'white');
  }
}
function debris(p,kind,color,n,r){
  const origin={x:p.x,y:p.y-19};
  const count=reduced||low?3:n;
  for(let j=0;j<count;j++){
    const a=(j+rand()*.65)*tau/count,s=r*(.34+rand()*.66);
    effect('chip',origin,.35+rand()*.31,{kind,color,dx:s*Math.cos(a),dy:s*Math.sin(a)*.66,
      lift:(reduced?6:22+rand()*48),r:3+rand()*5,spin:a});
  }
}
function explosion(p,key,radius){
  const voidShot=key==='gravity',color=voidShot?'#a24cff':'#ff7219';
  const r=key==='salvo'?39:voidShot?68:56;
  effect('shockwave',p,.32,{radius,color});
  if(voidShot)effect('vortex',p,.48);
  else effect('blast',p,.46,{r,color});
  debris(p,voidShot?'ice':'fire',voidShot?'#c994ff':'#ffc129',key==='salvo'?6:11,radius);
  punch(key==='salvo'?2:voidShot?6:3.8,voidShot?.038:0);
}
function drawImpact(f,t){
  const {x,y,color}=f;
  ctx.translate(x,y);
  if(f.type==='damage'){
    if(!numbers)return;
    const size=(f.amount>=100?30:23)+(reduced?0:5*Math.sin(Math.min(t*3,1)*Math.PI));
    textAt(Math.max(1,Math.round(f.amount)),0,
      reduced?0:-29*(1-(1-t)**3)+13*t*t,size,color);
  }else if(f.type==='muzzle'){
    ctx.rotate(Math.atan2(.669*Math.sin(f.angle)-.22,Math.cos(f.angle)));
    const k=(1-t)*f.r;
    glow(0,0,k*1.65,color);
    ctx.translate(k*.31,0);
    star(0,0,k,color);star(k*.06,0,k*.67,'#fffed6');
    line([{x:0,y:0},{x:k*1.35,y:0}],'#ffffdf',k*.28);
  }else if(f.type==='shockwave'){
    const r=f.radius*(1-(1-t)**3);
    ctx.scale(1,squash);
    ellipse(0,0,r,r,color+'24',color,8*(1-t)+1);
    for(let j=0;j<4;j++){
      const a=j*tau/4+.4*t;
      ctx.beginPath();ctx.arc(0,0,r*.94,a,a+1.31);
      ctx.strokeStyle='#fffedb';ctx.lineWidth=4*(1-t)+1;ctx.stroke();
    }
  }else if(f.type==='blast'){
    const r=f.r;
    ctx.translate(0,-21);
    if(t<.65){
      const k=1-t/.65;
      glow(0,0,r*1.6,'#ff5a00');
      for(let i=0;i<7;i++){
        const a=i*tau/7,px=Math.cos(a)*r*(1-k)*.91,py=Math.sin(a)*r*(1-k)*.8;
        const size=r*(.3+.06*(i%3))*k;
        ellipse(px,py,size,size*1.1,'#ffab0e','#ed480e',6*k);
        ellipse(px,py+size*.19,size*.76,size*.76,'#fff28c');
      }
      star(0,0,r*k,'#fff');
    }
    if(t>.22){
      ctx.globalAlpha*=.55;
      for(let j=0;j<6;j++){
        const a=j*2.4,rad=r*(.35+.62*t),s=r*.4*(1-t);
        const px=rad*Math.cos(a),py=rad*.7*Math.sin(a)-t*47;
        ellipse(px,py,s,s,'#663f43');ellipse(px-2,py-s*.33,s*.81,s*.73,'#b47a5a');
      }
    }
  }else if(f.type==='chip'){
    ctx.translate(f.dx*t,f.dy*t+19*t-4*f.lift*t*(1-t));
    const r=f.r*(1-t*t);
    ctx.rotate(f.spin+t*5);
    if(f.kind==='ice'){
      ctx.beginPath();ctx.moveTo(0,-r*2.4);ctx.lineTo(r,0);ctx.lineTo(0,r*1.8);ctx.lineTo(-r,0);
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();
    }else if(f.kind==='acid'){
      ellipse(0,0,r,r*1.34,color,'#569522',1.8);ellipse(0,-r*.42,r*.53,r*.53,'white');
    }else{
      ellipse(0,0,r*.73,r*1.32,color,'#ff5000',2);
      ellipse(0,0,r*.39,r*.67,'#ffffad');
    }
  }else if(f.type==='fall'){
    const boss=bossKind(f.kind);
    ctx.globalAlpha*=(1-t*t);
    ctx.translate(f.sign*t*(boss?94:53),t*f.w-4*t*(1-t)*(boss?179:75));
    ctx.rotate(t*f.sign*(boss?1.7:3.2));
    imageAt('e'+f.kind,0,f.w*.43,f.w);
  }else if(f.type==='loot'){
    // Arc to the coin in the HUD, including the larger mobile HUD.
    const u=Math.max(0,(t-.28)/.72)**2;
    if(t<.48)textAt('+'+f.pay,0,48-12*t,21,'#ffeb5b');
    if(!reduced){
      ctx.globalAlpha=Math.min(1,(1-t)*6);
      const small=$('game').classList.contains('small');
      ctx.translate(((small?326:285)-x)*u,((small?69:64)-oy)/ys*u-y*u-85*4*u*(1-u)-19*(1-u));
      const r=f.boss?43:28;
      imageAt('i0',0,r/2,r);
      star(-r*.21,-r*.27,5+Math.sin(t*13)*4,'#fff');
    }
  }
}
