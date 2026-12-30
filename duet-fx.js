// Shared choreography for the tavern stage and the battlefield.
function tableau(v,d,t,r){
  const {color,id}=d;
  function sprite(name,x,y,w,opacity=1){
    const img=sprites[name];
    if(!img?.naturalWidth)return;
    v.save();v.globalAlpha*=opacity;
    v.drawImage(img,x-w/2,y-w,w,w);v.restore();
  }
  const cycle=t%1;
  v.save();
  v.lineCap='round';v.strokeStyle=color;v.shadowColor=color;
  v.shadowBlur=9;v.lineWidth=5;
  if(id===0){
    v.save();v.scale(1,.55);v.rotate(-3*t);
    sprite('k1',0,r,r*2,.8);v.restore();
    const drop=Math.min(1,Math.max(0,(t-.38)/.47));
    sprite('k0',0,43-230*(1-drop*drop),194,Math.min(1,t*4));
  }else if(id===1){
    // Back turrets, then the brass core, then front ramparts.
    const lift=Math.max(0,1-t*3)*135;
    for(const i of [4,5,3,0,1,2]){
      const a=i*tau/6+.45;
      sprite('b01',Math.cos(a)*r*.75,Math.sin(a)*r*.43-lift,90);
    }
    sprite('k2',0,-10-lift,130);
    v.beginPath();v.ellipse(0,0,r,.74*r,0,Math.PI,tau);
    v.strokeStyle='#ffe880aa';v.stroke();
  }else if(id===3){
    for(let i=0;i<18;i++){
      const k=(cycle+i/18)%1,x=Math.sin(i*33)*r*(1-k*.42);
      const y=35*Math.cos(i*15)-k*157;
      const g=v.createRadialGradient(x,y,0,x,y,24+k*46);
      g.addColorStop(0,k>.48?'#fffdeebf':i%2?'#ff6d13ee':'#5fffffee');
      g.addColorStop(1,'#ffffff00');v.fillStyle=g;
      v.fillRect(x-74,y-74,148,148);
    }
  }else{
    if(id===2){
      for(let i=-1;i<=1;i+=2){
        v.save();v.rotate(i*.45);v.setLineDash([11,7]);
        v.lineWidth=10;v.beginPath();v.moveTo(-r,-24);v.lineTo(r,-24);v.stroke();v.restore();
      }
    }
    for(let i=-1;i<=1;i++){
      const k=(cycle*2+1+i*.23)%1;
      const x=(id===5?Math.cos(i*2+t*3):(k*2-1)*(i===0?-1:1))*r*.79;
      const y=i*47-48*Math.sin(k*Math.PI);
      v.save();v.translate(x,y);
      if(id===4){
        v.fillStyle='#38ffe044';v.beginPath();v.ellipse(0,-44,48,76,.3,0,tau);v.fill();v.stroke();
      }
      sprite('h3',0,0,110,.75);
      v.rotate(i*.68+t*2);v.beginPath();v.arc(0,-42,72,0,2.8);v.stroke();
      if(id===5)sprite('k2',0,10,64);
      v.restore();
    }
  }
  v.restore();
}
function entrance(){
  for(const h of game.team){
    effect('ring',h,.72,{color:h.info.color,radius:99});
    particles(h,h.info.color,16,180);
  }
  if(!reduced)effect('tether',game.hero,.65,{to:game.mate});
}
function duetFocus(){
  const f=game.duo?.field;
  if(!f||reduced||drag||speed!==1||f.time>=1)return;
  const k=1+.054*Math.sin(f.time*Math.PI);
  ctx.translate(f.x,f.y);ctx.scale(k,k);ctx.translate(-f.x,-f.y);
}
function duetEvent(name,p,d){
  if(p.z)p={x:p.x,y:p.y-p.z};
  const {color,id}=d;
  if(name==='duet'){
    if(!reduced&&speed===1)slowTime=.55;
    if(!reduced)$('duet').animate([{filter:'brightness(2.6)',scale:1.1},{filter:'none',scale:1}],460);
    for(const h of game.team){
      effect('tether',h,.54,{to:p});
      effect('ring',h,.44,{color,radius:100});
    }
    tone([160,80,1300,240,950,370][id],[990,320,95,1400,2400,40][id],.7,.18,'triangle');
    return;
  }
  accent('duet',.16,()=>{
    tone([135,98,780,210,1420,72][id],[34,62,98,66,460,26][id],.38,.13);
    tone([4700,1300,7600,850,3300,1100][id],id===3?6800:135,.42,.2,'noise');
  });
  if(!reduced){
    debris(p,[0,4].includes(id)?'ice':'fire',color,10,164);
    if(id===4||id===5)effect('heroFx',p,.38,{name:'blink',from:{x:p.x-104,y:p.y+30},color,id:3});
  }
  effect('shockwave',p,.46,{color,radius:id===0?232:146});
  if(id===0&&game.duo.field.pulse===2||id===3&&game.duo.field.pulse===1)punch(7,.04);
}
function drawDuet(front){
  const d=game.duo,f=d?.field;
  if(!f)return;
  const {x,y,time}=f,{color,id,name}=d.info;
  const r=[210,163,197,200,153,164][id];
  const t=reduced?1.05:time;
  ctx.save();ctx.translate(x,y-(front?f.z||0:0));
  if(!front){
    ctx.scale(1,.64);ctx.rotate(t*.83);
    ellipse(0,0,r,r,color+'26',color,4);
    ctx.setLineDash([17,14]);ellipse(0,0,r-12,r-12,null,'#fff6c9',4);
    ctx.setLineDash([]);
    for(let i=0;i<12;i++){
      ctx.rotate(tau/12);
      star(r,0,10,color);
      line([{x:r-24,y:0},{x:r*.52,y:r*.5},{x:0,y:r-24}],color+'96',3);
    }
  }else{
    ctx.globalAlpha=reduced?.38:.78;
    tableau(ctx,d.info,t,r);
    ctx.globalAlpha=1;
    if(time<1.75)textAt('✦ '+name+' ✦',Math.max(170-x,Math.min(1490-x,0)),Math.max(180-y,-172-(reduced?0:time*16)),36,color);
    for(const e of game.enemies)if(e.brand)star(e.x-x,e.y-y-e.size-25,17,'#ff5533');
  }
  ctx.restore();
}
