// Art for the volcanic island. Locations use the same projected road as combat.
function basaltPad({x,y},ink=ctx){
  ink.save();ink.translate(x,y);
  ellipse(3,13,61,37,'#2b173366',null,0,ink);
  ellipse(0,9,54,37,'#302239','#291725',3,ink);
  ellipse(0,7,53,36,'#976645','#ffb746',3,ink);
  for(let j=0;j<14;j++){
    const a=j*tau/14;
    ink.beginPath();ink.ellipse(0,5,48,32,0,a+.012,a+tau/14-.012);
    ink.lineWidth=11;ink.strokeStyle=j>7?'#6473a1':j<5?'#42385a':'#62557a';ink.stroke();
  }
  const rock=ink.createLinearGradient(0,-38,5,36);
  rock.addColorStop(0,'#fff1bc');rock.addColorStop(.38,'#c5b2ad');rock.addColorStop(1,'#6d658c');
  ellipse(0,-3,52,35,rock,'#47304a',2,ink);
  ellipse(0,-3,45,30,'#78503e','#fff0ae',2.3,ink);
  const brass=ink.createLinearGradient(0,-33,0,26);
  brass.addColorStop(0,'#db9954');brass.addColorStop(1,'#ffdd94');
  ellipse(0,-4,42,28,brass,'#ffcd5c',3,ink);
  for(let i=0;i<4;i++){
    const a=i*tau/4,px=48*Math.cos(a),py=-3+32*Math.sin(a);
    ellipse(px,py,4,3,'#ffdc75','#724737',1,ink);
  }
  ink.restore();
}
function hotSpring(vent){
  const {x,y}=vent.path[vent.s],ice=vent.status==='wet',lit=game.route===vent.path;
  const tint=ice?'#19e9ff':'#ff6608',white=ice?'#caffff':'#fff888';
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=lit?1:.76;
  ellipse(0,0,40,21,ice?'#15588e':'#842c19','#ad6437',3);
  ellipse(0,-1,36,18,tint,white,2.8);
  ellipse(0,-2,29,14,ice?'#0577bf':'#df3511');
  for(let i=0;i<3;i++){
    const t=(i/3+now*.71)%1;
    ellipse(0,-3,29*t,14*t,null,white,2);
  }
  if(lit)glow(0,-8,46,tint+'ad');
  for(let i=0;i<7;i++){
    const t=(i*.313+now*(lit?1.5:.9))%1,dx=Math.sin(74*i);
    const px=dx*(13+8*t),py=-9-t*(lit?33:15)+4*Math.cos(i);
    if(ice)ellipse(px,py,4*(1-t),5*(1-t),'#2cf4ff','#eeffff',1);
    else star(px,py,6*(1-t),white);
  }
  ctx.restore();
}
function drawCaldera(){
  const heat=Math.sin(now*3);
  glow(905,250,73+heat*10,'#ff9b10b3');
  glow(907,457,46+heat*5,'#ffc73894');
  for(let i=0;i<25;i++){
    const t=(i*.731+now*(.62+.1*(i%5)))%1;
    const x=902+Math.cos(i*7.4)*(23+t*56),y=249-4*t*(1-t)*(61+i%9*5)+19*t;
    ellipse(x,y,3.5*(1-t),5*(1-t),'#ff6016');
    star(x,y,3*(1-t),'#fff5ab');
  }
  for(const [x,y] of [[601,71],[1354,234],[663,318],[1126,500],[1323,619]]){
    const s=Math.max(0,Math.sin(now*2+x));
    if(s){glow(x,y,33,'#30f0ff5f');star(x,y,9*s,'white')}
  }
  game.stage.vents.forEach(hotSpring);
  game.pads.forEach((p,i)=>{if(i!==2)basaltPad(p)});
}
function bossAura(e){
  const {x,y,kind,cast}=e;
  if(kind===6){
    if(cast||e.dash){
      const start=Math.floor(e.s),route=e.s<game.stage.fork?game.route:e.route;
      const end=Math.floor(e.s+e.speed*2.85*(e.dash||1.25));
      const path=route.slice(start,end).filter((_,i)=>i%8===0);
      if(path.length>1){
        ctx.save();
        line(path,'#05417fa6',32);line(path,'#1bd6f0b8',25);
        ctx.setLineDash([11,15]);ctx.lineDashOffset=-now*65;
        line(path,'#fff',5);ctx.restore();
      }
    }
    if(e.dash||cast){
      for(let i=0;i<9;i++){
        const t=(game.clock*1.8+i*.37)%1;
        const p=e.route[Math.max(0,Math.floor(e.s-120*t))];
        ellipse(p.x,p.y+Math.sin(i*13)*25-18*t,9*(1-t),6*(1-t),'#bffaffb8');
      }
    }
  }
  if(kind===7){
    const color=e.rage?'#ff4004':e.wet?'#59edff':'#ffb123';
    glow(x,y-e.size*.38,100,color+'97');
    ellipse(x,y,e.size*.49,e.size*.24,null,color,4);
    for(let j=0;j<8;j++){
      const a=now*1.35+j*tau/8;
      star(x+Math.cos(a)*71,y+Math.sin(a)*34,5,color);
    }
  }
  if(cast){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.57);
    const color=kind===6?'#71faff':'#ff9614';
    ellipse(0,0,80,80,null,'#301931a6',9);
    ctx.beginPath();ctx.arc(0,0,80,-tau/4,tau*(.75-cast.left/cast.duration));
    ctx.strokeStyle=color;ctx.lineWidth=7;ctx.stroke();
    ctx.restore();
  }
}
function drawThreats(){
  const boss=game.boss,cast=boss?.kind===7?boss.cast:null;
  game.pads.forEach((p,index)=>{
    const marked=cast?.pads.includes(index);
    if(!marked&&!p.sealed)return;
    const {x,y}=p;
    ctx.save();ctx.translate(x,y);
    if(marked){
      const left=cast.left,r=53+26*left/cast.duration;
      ellipse(0,1,r,r*.67,'#ff2c1552','#811317',9);
      ellipse(0,1,r,r*.67,null,'#ffcb47',4);
      for(let i=0;i<4;i++){
        const a=tau*i/4+(reduced?0:game.clock*.9);
        const tick=[r-9,r+13].map(k=>({x:k*Math.cos(a),y:k*.67*Math.sin(a)}));
        line(tick,'#ab1910',11);line(tick,'#fff182',5);
      }
      if(left<.83&&!reduced){
        const t=1-left/.83;
        const [sx,sy]=game.stage===abyss?[849,439]:[905,234];
        const at=u=>({x:(sx-x)*(1-u),y:(sy-y)*(1-u)-4*u*(1-u)*137});
        const rock=at(t);
        line([at(Math.max(0,t-.1)),rock],'#ff3717ab',26);
        line([at(Math.max(0,t-.07)),rock],'#ffde41',15);
        glow(rock.x,rock.y,48,'#ff4a00');
        ellipse(rock.x,rock.y,16,16,'#7b2931','#ff9612',6);
        star(rock.x,rock.y,10,'#ffd146');
      }
    }else{
      ellipse(0,0,56,36,'#b4120288','#ff662b',4);
      ellipse(0,-41,57,64,'#37153388');
      for(let i=0;i<12;i++){
        const t=(game.clock*1.3+i*.13)%1;
        star(Math.cos(i*8)*44,-t*58,7*(1-t),'#ffb824');
      }
    }
    if(index===1||index===4)ctx.translate(0,-179);
    const label=marked?'落星 '+cast.left.toFixed(1):'封锁 '+Math.ceil(p.sealed);
    ctx.beginPath();ctx.roundRect(-62,21,124,37,14);ctx.fillStyle=marked?'#c92c12':'#411e36';ctx.fill();
    ctx.strokeStyle=marked?'#ffde73':'#ffa246';ctx.lineWidth=3;ctx.stroke();
    textAt(label,0,48,23,'#fff5b3');
    ctx.restore();
  });
}
