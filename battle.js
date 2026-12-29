// World coordinates are measured on the island, with foreshortening on the y axis.
const squash=.76;
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/squash);
const pads=[[276,214],[508,305],[465,622],[621,656],[940,367],[1047,654],[1136,478],[1309,202]].map(([x,y])=>({x,y}));
const road=sampleRoad([[107,520],[222,522],[295,504],[339,459],[350,330],[377,257],[425,218],[489,203],[550,217],[605,261],[635,335],[647,467],[670,552],[710,608],[773,644],[850,658],[930,638],[983,594],[1021,524],[1042,422],[1065,333],[1102,284],[1165,259],[1221,265],[1279,300],[1325,370],[1370,406],[1433,412],[1508,393]]);
function sampleRoad(knots){
  // Sample the spline at intervals of one world unit for constant ground speed.
  const path=[];
  let prev={x:knots[0][0],y:knots[0][1]}, rem=0;
  for(let i=0;i<knots.length-1;i++){
    for(let j=1;j<=24;j++){
      const t=j/24;
      const axis=k=>{
        const [a,b,c,d]=[-1,0,1,2].map(n=>(knots[i+n]||knots[i+(n>0?1:0)])[k]);
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      };
      const next={x:axis(0),y:axis(1)},len=dist(prev,next);
      while(rem<len){
        path.push({x:prev.x+(next.x-prev.x)*rem/len,y:prev.y+(next.y-prev.y)*rem/len});
        rem++;
      }
      rem-=len;prev=next;
    }
  }
  return path;
}

// Both routes share the dock and the approach to the lighthouse. The fork
// belongs to the common path, so a push back past it resets the route choice.
const fork=270, reunion=1110;
const span=sampleRoad([[road[fork].x,road[fork].y],[390,465],[490,466],[593,466],
                       [road[reunion].x,road[reunion].y]]);
const causeway=[...road.slice(0,fork),...span,...road.slice(reunion)];
const bridgeEnd=fork+span.length;
const tidePeriod=7, surgeLock=6;
const openingTides=[
  // Initial high water and seconds until the first change for each wave.
  [false,6],[true,5],[false,7],[true,4],[false,5],
  [true,6],[false,7],[true,5],[false,5],[true,6]
];
function onBridge(e){
  return e.route===causeway && e.s>fork+34 && e.s<bridgeEnd-35;
}

const towers=[
  {name:'火炮塔',cost:100,color:'#ff9b33',range:232,dmg:41,delay:1.04,desc:'炮弹溅射，轰击密集敌群'},
  {name:'冰晶塔',cost:120,color:'#53eaff',range:212,dmg:16,delay:1.2,desc:'冰环群攻，减速 42%'},
  {name:'毒弩塔',cost:150,color:'#9eff36',range:254,dmg:18,delay:.43,desc:'连射穿甲，叠加持续毒伤'},
  {name:'雷暴塔',cost:180,color:'#e187ff',range:240,dmg:37,delay:1.05,desc:'连锁闪电，潮湿时伤害翻倍'}
];
const beasts=[
  {name:'独眼蟹',hp:92,speed:103,size:68,loss:1,pay:7,desc:'成群结队登岸'},
  {name:'疾行龙',hp:72,speed:182,size:59,loss:1,pay:7,desc:'疾跑，怕减速'},
  {name:'铁甲龟',hp:255,speed:77,size:78,loss:3,pay:14,desc:'抵挡一半炮伤'},
  {name:'弯刀鲨',hp:198,speed:127,size:75,loss:2,pay:12,desc:'高速重型突击'},
  {name:'幽灵船长',hp:150,speed:142,size:70,loss:2,pay:11,desc:'免疫冰晶减速'},
  {name:'深海霸主',hp:2360,speed:68,size:134,loss:20,pay:100,desc:'撞毁灯塔，抗减速'}
];
const waves=[
  ['00000000',1.08,1],
  ['001110001111',.8,1.16],
  ['00200020011002',.78,1.35],
  ['11110033111003311',.59,1.61],
  ['002220003310002233',.68,1.94],
  ['4400111442033344402',.6,2.27],
  ['333011112233304444333',.59,2.78],
  ['2220222331144333022232',.62,3.14],
  ['441111333444233332244411133',.48,3.7],
  ['220333244500033311144422233',.62,4.3]
];
const gifts=[
  {name:'烈焰火药',icon:'t0',desc:'火炮伤害 +40%，溅射半径 +30%'},
  {name:'极寒之心',icon:'t1',desc:'冰环半径 +25%，减速提升至 60%'},
  {name:'剧毒尖牙',icon:'t2',desc:'毒弩每层毒伤翻倍'},
  {name:'风暴回响',icon:'t3',desc:'雷暴额外弹射 2 次，跳跃距离 +40%'},
  {name:'海神眷顾',icon:'i2',desc:'怒潮冷却缩短至 14 秒，击退加倍'},
  {name:'沉船宝藏',icon:'i0',desc:'立即获得 380 金币'},
  {name:'灯塔祝福',icon:'i1',desc:'修复 6 点生命，全塔伤害 +12%'},
  {name:'乘风破浪',icon:'i3',desc:'全塔射程 +15%，攻速 +15%'}
];
function newTower(type){
  return {type,level:1,cd:0,recoil:0,dir:1,spent:towers[type].cost};
}
class Battle{
  constructor(event=()=>{}){
    this.emit=event;
    this.gold=300;this.life=20;this.wave=1;this.kills=0;this.clock=0;
    this.state='ready';this.skill=0;this.wire=null;this.wireCD=0;this.opened=new Set();this.boons=new Set();
    this.pads=pads.map(p=>({...p}));
    this.prepareTide();
    this.slots=this.pads.map((p,i)=>i===1?newTower(0):i===4?newTower(1):null);
    this.enemies=[];this.shots=[];this.uid=0;
  }
  prepareTide(){
    const [high,duration]=openingTides[this.wave-1];
    this.tide={high,duration,left:duration,level:Number(high)};
    this.positionRaft();
  }
  positionRaft(){
    const p=this.pads[2],level=this.tide.level;
    p.x=pads[2].x-109*level;
    p.y=pads[2].y+28*level;
  }
  setTide(high,duration){
    const tide=this.tide,changed=high!==tide.high;
    tide.high=high;tide.left=tide.duration=duration;
    if(changed)this.emit('tide',high);
  }
  advanceTide(dt){
    const t=this.tide;
    t.left-=dt;
    if(t.left<1e-8)this.setTide(!t.high,tidePeriod);
    // One physical water level drives both the picture and the tower position.
    t.level=Math.min(1,Math.max(0,t.level+(t.high?dt:-dt)/1.45));
    this.positionRaft();
  }
  stats(t){
    const base=towers[t.type],lv=t.level-1,boost=this.boons.has(7);
    return {...base,
      range:Math.round((base.range+lv*19)*(t.type===1&&this.boons.has(1)?1.25:1)*(boost?1.15:1)),
      delay:base.delay/(boost?1.15:1)/(1+lv*.1),
      dmg:Math.round(base.dmg*[1,1.75,2.94][lv]*(this.boons.has(6)?1.12:1)*(t.type===0&&this.boons.has(0)?1.4:1)),
      price:Math.round(base.cost*(lv+1)*.9),refund:Math.floor(t.spent*.75)
    };
  }
  build(i,type){
    if(this.slots[i]||this.gold<towers[type].cost)return false;
    this.slots[i]=newTower(type);
    this.gold-=towers[type].cost;this.emit('build',this.pads[i]);return true;
  }
  upgrade(i){
    let t=this.slots[i],price=this.stats(t).price;
    if(t.level>=3||price>this.gold)return false;
    this.gold-=price;t.level++;t.spent+=price;this.emit('build',this.pads[i]);return true;
  }
  sell(i){
    this.gold+=this.stats(this.slots[i]).refund;this.slots[i]=null;this.emit('sell',this.pads[i]);
  }
  move(a,b){
    [this.slots[a],this.slots[b]]=[this.slots[b],this.slots[a]];
    this.emit('build',this.pads[b]);
    if(this.state==='fight'&&!this.wireCD&&a!==b){
      this.wire={a:this.pads[a],b:this.pads[b],left:4,caught:new Set()};
      this.wireCD=12;
    }
  }
  intercept(dt){
    this.wireCD=Math.max(0,this.wireCD-dt);
    const w=this.wire;
    if(!w)return;
    if((w.left-=dt)<=0){this.wire=null;return}
    const dx=w.b.x-w.a.x,dy=(w.b.y-w.a.y)/squash;
    for(const e of this.enemies){
      if(w.caught.has(e.id)||e.hp<=0)continue;
      const along=((e.x-w.a.x)*dx+(e.y-w.a.y)/squash*dy)/(dx*dx+dy*dy);
      if(along<0||along>1)continue;
      const point={x:w.a.x+dx*along,y:w.a.y+dy*along*squash};
      if(dist(point,e)>e.size*.32)continue;
      w.caught.add(e.id);
      e.stun=e.kind===5?.35:.85;
      this.damage(e,(60+this.wave*18)*(e.wet?2:1));
      this.emit('zap',e);
    }
  }
  start(){
    if(this.state!=='ready')return;
    this.state='fight';this.spawn=0;this.timer=0;
    this.emit('start');
  }
  choose(id){
    if(this.state!=='pick'||!this.choices.includes(id))return;
    this.boons.add(id);
    if(id===5)this.gold+=380;
    if(id===6)this.life=Math.min(20,this.life+6);
    if(id===4)this.skill=0;
    this.state='ready';this.emit('gift',id);
  }
  spawnEnemy(kind,mult){
    const base=beasts[kind], hp=Math.round(base.hp*mult);
    this.enemies.push({...base,kind,hp,max:hp,id:this.uid++,s:0,
      route:road,stun:0,slow:0,wet:0,poison:0,venom:0,flash:0,push:0,...road[0]});
  }
  get cooldown(){return this.boons.has(4)?14:26}
  surge(){
    if(this.state!=='fight'||this.skill>0||!this.enemies.length)return false;
    this.skill=this.cooldown;
    // A surge guarantees at least six seconds of high water.
    if(!this.tide.high||this.tide.left<surgeLock)this.setTide(true,surgeLock);
    for(let e of this.enemies){
      e.wet=6;e.push=.7;e.back=Math.min(e.s,(this.boons.has(4)?570:285)*(e.kind===5?.55:1));
      this.damage(e,Math.ceil(e.max*(e.kind===5?.05:.18)));
    }
    this.emit('wave');return true;
  }
  damage(e,n){
    if(e.hp<=0)return;
    e.hp-=n;e.flash=.105;
    if(e.hp<=0){
      this.gold+=e.pay;this.kills++;this.emit('kill',e);
    }
  }
  fire(t,p,target){
    const {type,level}=t,st=this.stats(t),dmg=st.dmg;
    t.cd=st.delay;t.recoil=.16;t.dir=target.x>p.x?1:-1;
    const from={x:p.x+([32,0,35,0][type])*t.dir,y:p.y-[61,69,45,77][type]};
    this.emit('fire',from,type);
    if(type===1){
      const radius=st.range;
      for(let e of this.enemies)if(dist(p,e)<=radius&&e.kind!==4)e.slow=1.64;
      for(let e of this.enemies)if(dist(p,e)<=radius)this.damage(e,dmg);
      this.emit('ice',p,radius);
    }else if(type===3){
      let points=[from],seen=new Set(),v=target;
      const boost=this.boons.has(3);
      for(let k=0;k<3+(boost?2:0)&&v;k++){
        seen.add(v);points.push({x:v.x,y:v.y-v.size*.36});
        this.damage(v,dmg*(v.wet?2:1)*Math.pow(.86,k));
        let near=boost?231:165,next=null;
        for(let e of this.enemies){
          if(e.hp<=0||seen.has(e))continue;
          const r=dist(e,v);
          if(r<near){near=r;next=e}
        }
        v=next;
      }
      this.emit('electric',points);
    }else{
      const duration=Math.max(.1,dist(p,target)/(type?1300:810));
      this.shots.push({from,type,dmg,target,level,duration,time:0});
    }
  }
  impact(s){
    const {type,dmg,target,level}=s;
    if(type===0){
      let radius=this.boons.has(0)?137:105;
      for(let e of this.enemies)if(dist(target,e)<radius)
        this.damage(e,dmg*(e===target?1:.75)*(e.kind===2?.5:1));
    }else if(target.hp>0){
      target.venom=Math.min(target.venom+level*9,level*45);
      target.poison=2.4;this.damage(target,dmg);
    }
    this.emit('impact',target,type);
  }
  remaining(e){
    // On the dock, estimate using the route that is currently open.
    const route=e.s<fork&&!this.tide.high?causeway:e.route;
    return route.length-e.s;
  }
  tick(dt){
    if(this.state!=='fight')return;
    this.advanceTide(dt);
    this.clock+=dt;this.skill=Math.max(0,this.skill-dt);
    const [order,delay,mult]=waves[this.wave-1];
    this.timer-=dt;
    if(this.spawn<order.length&&this.timer<=0){
      this.spawnEnemy(+order[this.spawn++],mult);
      this.timer+=delay;
    }
    for(let e of this.enemies){
      for(let key of ['stun','slow','wet','flash','poison'])e[key]=Math.max(0,e[key]-dt);
      if(e.poison){this.damage(e,e.venom*dt*(this.boons.has(2)?2:1))}
      else e.venom=0;
      if(e.hp<=0)continue;
      const before=e.s;
      const wading=this.tide.high&&onBridge(e);
      if(wading)e.wet=Math.max(e.wet,3);
      if(e.push>0){
        e.s=Math.max(0,e.s-e.back*Math.min(dt,e.push)/.7);e.push-=dt;
      }else{
        const slow=e.slow?(this.boons.has(1)?.6:.42)*(e.kind===5?.5:1):0;
        if(!e.stun)e.s+=e.speed*dt*(1-slow)*(wading ? .65 : 1);
      }
      if(before<fork&&e.s>=fork)e.route=this.tide.high?road:causeway;
      if(e.s<fork)e.route=road;
      if(e.s>=e.route.length){
        e.hp=0;this.life=Math.max(0,this.life-e.loss);this.emit('leak',e);
        if(!this.life){this.state='lost';this.emit('end');return}
      }else Object.assign(e,e.route[Math.floor(e.s)]);
    }
    this.intercept(dt);
    this.shots=this.shots.filter(s=>{
      s.time+=dt;
      if(s.time<s.duration)return true;
      this.impact(s);return false;
    });
    this.slots.forEach((t,i)=>{
      if(!t)return;
      t.recoil=Math.max(0,t.recoil-dt);t.cd-=dt;
      if(t.cd>0)return;
      let target=null,range=this.stats(t).range;
      for(let e of this.enemies)
        if(e.hp>0&&(!target||this.remaining(e)<this.remaining(target))&&dist(e,this.pads[i])<range)target=e;
      if(target)this.fire(t,this.pads[i],target);
    });
    this.enemies=this.enemies.filter(e=>e.hp>0);
    if(!this.enemies.length&&this.spawn===order.length){
      this.shots=[];this.wire=null;this.wireCD=0;this.slots.forEach(t=>{if(t)t.cd=t.recoil=0});
      if(this.wave===waves.length){this.state='won';this.emit('end');return}
      const reward=55+this.wave*5;
      this.gold+=reward;this.skill=Math.max(0,this.skill-8);
      this.state=this.wave++%3===0?'pick':'ready';
      this.prepareTide();
      if(this.state==='pick'){
        const choices=gifts.map((_,j)=>j).filter(j=>!this.boons.has(j));
        this.choices=[];
        while(this.choices.length<3)this.choices.push(choices.splice(Math.floor(Math.random()*choices.length),1)[0]);
      }
      this.emit('clear',reward);
    }
  }
}

if(typeof module!=='undefined')module.exports={Battle,pads,road,waves,causeway,fork,bridgeEnd,onBridge,tidePeriod,surgeLock};
