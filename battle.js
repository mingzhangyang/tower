// World coordinates are measured on the island, with foreshortening on the y axis.
const squash=.76;
const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+((a.y-b.y)/squash)**2);
const bossKind=kind=>(kind>=5&&kind<=8)||kind===12||kind===21||kind===22;
// The spawn string stores one base-36 digit per enemy (A priest, B eel, C dragon).
const spawnCode=kind=>kind.toString(36).toUpperCase();
const waveBoss=order=>beasts.findIndex((_,i)=>bossKind(i)&&order.includes(spawnCode(i)));
const {Expedition,ports,dragon,dragonTrial,stormStep,ground}=
  (typeof module==='undefined'?makeExpedition:require('./expedition'))();
const {Resonance,bonds,match}=(typeof module==='undefined'?makeResonance:require('./resonance'))(dist,bossKind);
const {Hero,roster,landing}=(typeof module==='undefined'?makeHeroes:require('./heroes'))(dist,bossKind);
const {Voyage,relics,schools,encounters,winds}=(typeof module==='undefined'?makeVoyage:require('./voyage'))(dist);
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
// Each row is one tower family. The stat multipliers apply to its level 3 base.
const branches=[
  [
    {key:'lava',name:'熔岩巨炮',role:'持续灼烧',power:.88,desc:'熔岩持续 2 秒，每秒造成炮击伤害的 40%，重叠取最高值'},
    {key:'salvo',name:'散弹机炮',role:'三发连射',power:.43,delay:.9,range:-15,desc:'连续发射 3 枚小范围炮弹，优先分射不同目标'},
    {key:'gravity',name:'黑洞重炮',role:'聚怪轰击',power:1.24,delay:1.45,range:30,desc:'把同路敌人拉向爆心，首领受到的牵引较弱'}
  ],[
    {key:'glacier',name:'极寒堡垒',role:'群体冰封',power:1.1,desc:'每释放 3 次冰环，冰封范围内的敌人 1.3 秒'},
    {key:'tide',name:'潮汐冰塔',role:'引潮导电',power:.82,range:25,desc:'冰环命中后附加 3 秒潮湿，可与下一次冰环联动'},
    {key:'hail',name:'冰棱星阵',role:'冰刺追击',power:1,delay:.93,desc:'冰环后再用冰棱对最靠前的 3 个敌人各追加一次伤害'}
  ],[
    {key:'hunter',name:'猎王重弩',role:'远程斩杀',power:2.6,delay:2,range:80,desc:'重箭命中生命低于 35% 的敌人时，直接伤害翻倍'},
    {key:'volley',name:'三连毒弩',role:'分裂射击',power:.81,desc:'一次射出至多 3 支毒箭，分别攻击不同的敌人'},
    {key:'plague',name:'瘟疫坩埚',role:'范围施毒',power:1.14,delay:1.65,desc:'抛出毒瓶，对落点周围的敌人造成伤害并叠加 2 层毒'}
  ],[
    {key:'forked',name:'万钧雷网',role:'长链传导',power:.92,desc:'闪电额外弹射 3 次，每跳保留 95% 伤害'},
    {key:'prism',name:'聚能雷晶',role:'单体增幅',power:1.33,delay:.9,range:25,desc:'锁定生命最高的敌人，连续命中每次增伤 25%，最多 4 层，不弹射'},
    {key:'hammer',name:'雷神战锤',role:'连锁眩晕',power:1.05,delay:1.17,desc:'每次闪电命中时眩晕 0.45 秒，首领眩晕时间减半'}
  ]
];
const reactions={
  shatter:{name:'碎冰',pair:['t1','t0'],color:'#9afaff',desc:'炮击被冰环减速的敌人，冰片溅射。冰封时威力更高'},
  ignite:{name:'毒爆',pair:['t2','t0'],color:'#ffd44b',desc:'炮击引爆毒素。消耗的毒越多，范围伤害越高'},
  freeze:{name:'冰封',pair:['i2','t1'],color:'#65caff',desc:'冰环冻住潮湿敌人 1 秒，同一目标每 3 秒触发一次'},
  conduct:{name:'导电',pair:['i2','t3'],color:'#65fff4',desc:'潮湿敌人受到双倍雷伤，换防电索也能触发'},
  corrode:{name:'蚀甲',pair:['t2','t3'],color:'#baff65',desc:'雷击中毒敌人，使其在 3 秒内受到的伤害提高 20%'},
  overload:{name:'过载',pair:['t0','t3'],color:'#ffadff',desc:'雷击消耗炮火印记，追加 30% 雷伤并短暂眩晕'}
};
function towerIcon(t){
  return t.branch==null?'t'+t.type:'b'+t.type+t.branch;
}
const beasts=[
  {name:'独眼蟹',hp:92,speed:103,size:68,loss:1,pay:7,desc:'成群结队登岸'},
  {name:'疾行龙',hp:72,speed:182,size:59,loss:1,pay:7,desc:'疾跑，怕减速'},
  {name:'铁甲龟',hp:255,speed:77,size:78,loss:3,pay:14,desc:'抵挡一半炮伤'},
  {name:'弯刀鲨',hp:198,speed:127,size:75,loss:2,pay:12,desc:'高速重型突击'},
  {name:'幽灵船长',hp:150,speed:142,size:70,loss:2,pay:11,desc:'免疫冰晶减速'},
  {name:'深海霸主',hp:2360,speed:68,size:134,loss:20,pay:100,desc:'撞毁灯塔，抗减速',tip:'抵抗减速，用怒潮配合雷暴塔集中输出'},
  {name:'破浪鲸将',hp:1020,speed:76,size:136,loss:12,pay:90,desc:'蓄力后沿路冲刺',tip:'蓄力时自带潮湿，冰封、眩晕或怒潮可以打断'},
  {name:'熔甲蟹皇',hp:1940,speed:60,size:150,loss:20,pay:125,desc:'落星封台，半血狂暴',tip:'潮湿破甲，怒潮打断落星。半血时脱甲，锁定两座塔台'}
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
// The caldera shares only the dock and the approach to the beacon. Sample
// these once so a unit pushed back past the junction rejoins the exact dock.
const jetty=sampleRoad([[102,505],[175,500],[218,478],[277,471],[336,463]]);
const beacon=sampleRoad([[1346,449],[1400,445],[1450,440],[1507,418]]);
const around=knots=>[...jetty,...sampleRoad([[336,463],...knots,[1346,449]]),...beacon];
const north=around([[390,398],[434,298],[470,238],[514,202],[571,186],[645,193],[764,245],[849,260],[937,253],[1077,205],[1145,199],[1201,219],[1252,276],[1301,388]]);
const south=around([[397,500],[462,588],[515,644],[568,668],[649,664],[772,636],[858,638],[990,665],[1083,667],[1159,642],[1224,588],[1284,506]]);
const calderaWaves=[
  ['000001100',.97,1],['001101100220',.82,1.12],['200011303002100',.73,1.28],
  ['1133111102200331',.64,1.52],['00223061003322011',.75,1.83],
  ['44011102204334404402',.59,2.18],['333001112203334444333',.57,2.61],
  ['2203032220113440222232',.6,2.98],['441131333042223333111144422',.5,3.46],
  ['22033327440003331114422233',.64,4.05]
];
const {abyss,abyssBeasts,abyssTrial,abyssWave,bossAt,Depth,eliteStep,portalStep}=
  (typeof module==='undefined'?makeAbyss:require('./abyss'))(sampleRoad,dist,bossKind);
beasts.push(...abyssBeasts,dragon);
const War=(typeof module==='undefined'?makeWar:require('./war'))(sampleRoad,dist,bossKind);
beasts.push(...War.units);
towers.push(...War.towers);
branches.push(...War.branches);
const stages={
  strait:War.stage,
  abyss,
  isle:{id:'isle',name:'灯塔岛',pads,raftHigh:{x:356,y:650},high:road,low:causeway,fork,waves,
    chests:[[845,278],[1327,630]],bosses:[5],routes:['石桥','山路'],vents:[]},
  caldera:{id:'caldera',name:'熔潮环礁',high:north,low:south,fork:jetty.length,waves:calderaWaves,
    pads:[[548,281],[271,343],[593,498],[395,668],[1370,337],[1127,547],[1148,285],[1331,560]].map(([x,y])=>({x,y})),
    raftHigh:{x:566,y:441},chests:[[397,145],[1251,690]],bosses:[6,7],routes:['南火道','北泉道'],
    vents:[{path:north,s:north.findIndex(p=>p.x>=592),status:'wet'},
           {path:south,s:south.findIndex(p=>p.x>=575),status:'ember'}]}
};
// Trials replay the campaign wave with an editable defense. The same combat
// rules, health, skill timers and victory condition apply.
const trials={
  22:War.leviathan,21:War.trial,12:dragonTrial,8:abyssTrial,
  5:{map:'isle',wave:10,gold:700,towers:[[1,0,0],[2,3,0],[4,1,1],[3,2,0]]},
  6:{map:'caldera',wave:5,gold:370,towers:[[1,0],[2,3],[4,1]]},
  7:{map:'caldera',wave:10,gold:600,towers:[[1,2,1],[2,3,0],[0,0,1],[3,0,0],[4,3,1],[6,1,1]]}
};
const gifts=[
  {name:'烈焰火药',icon:'t0',desc:'火炮伤害 +40%，溅射半径 +30%'},
  {name:'极寒之心',icon:'t1',desc:'冰环半径 +25%，减速提升至 60%'},
  {name:'剧毒尖牙',icon:'t2',desc:'毒弩每层毒伤翻倍'},
  {name:'风暴回响',icon:'t3',desc:'雷暴多跳 2 次，跳距 +40%。聚能雷晶改为增伤 25%'},
  {name:'海神眷顾',icon:'i2',desc:'怒潮冷却缩短至 14 秒，击退加倍'},
  {name:'沉船宝藏',icon:'i0',desc:'立即获得 380 金币'},
  {name:'灯塔祝福',icon:'i1',desc:'修复 6 点生命，全塔伤害 +12%'},
  {name:'乘风破浪',icon:'i3',desc:'全塔射程 +15%，攻速 +15%'}
];
function newTower(type){
  return {type,level:1,branch:null,attacks:0,cd:0,recoil:0,bearing:Math.PI*3/16,spent:towers[type].cost};
}
// Match the 32 camera views and socket positions baked by art/mounts.py.
// Bearing is on the ground plane. Only its projection uses camera elevation.
const mountIndex=t=>t.type===0?(t.branch==null?0:t.branch+1):
  t.type===2&&t.branch!==2?(t.branch==null?4:t.branch+5):-1;
const bearingTo=(p,e)=>Math.atan2((e.y-p.y)/squash,e.x-p.x);
const mountFrame=t=>(Math.round(t.bearing*16/Math.PI)%32+32)%32;
const mountScale=t=>1.04+.085*(t.level-1);
function muzzle(t,p,port=0){
  if(mountIndex(t)<0)return {x:p.x,y:p.y-[0,69,64,79][t.type]*mountScale(t)};
  const a=mountFrame(t)*Math.PI/16,c=Math.cos(a),s=Math.sin(a),k=mountScale(t);
  let length=t.type===0?43:49,height=t.type===0?10:5,side=0;
  if(t.branch===1){
    if(t.type===0){
      side=[12,-12,0][port];height=port===2?18:5;length=port===2?37:42;
    }else side=[0,13,-13][port];
  }
  return {x:p.x+k*(length*c-side*s),y:p.y+k*(-61-height+.669*(length*s+side*c))};
}
class Battle{
  constructor(event=()=>{},map='isle',trial=0){
    const preset=trials[trial];
    if(map==='expedition'&&!trial)this.expedition=new Expedition();
    this.stage=stages[preset?.map||(this.expedition?'isle':map)];
    this.trial=trial;
    if(this.stage===abyss&&!trial)this.depth=new Depth();
    this.emit=event;
    this.rounds=[];this.mines=[];this.ice=[];
    if(this.stage===War.stage)this.ship={x:825,y:679,turn:0,gun:0,cd:0,shield:100,repair:0};
    if(this.ship)this.dive={below:false,cooldown:0,used:[]};
    this.gold=preset?.gold??300;this.life=20;this.wave=preset?.wave||1;this.kills=0;this.clock=0;
    this.state='ready';this.skill=0;this.wire=null;this.wireCD=0;this.opened=new Set();this.boons=new Set();
    this.fleetCD=0;this.modified=false;
    this.pads=this.stage.pads.map(p=>({...p,sealed:0}));
    this.prepareTide();
    this.slots=this.pads.map((p,i)=>i===1?newTower(0):i===4?newTower(1):null);
    if(preset){
      this.slots.fill(null);
      for(const [slot,type,branch] of preset.towers){
        const t=this.slots[slot]=newTower(type);
        t.spent+=this.stats(t).price;t.level=2;
        if(branch!=null){t.spent+=this.stats(t).price;t.level=3;t.branch=branch}
      }
    }
    this.enemies=[];this.shots=[];this.pools=[];
    this.reactions=Object.fromEntries(Object.keys(reactions).map(key=>[key,0]));this.uid=0;
  }
  embark(){
    if(this.voyage)return;
    this.voyage=new Voyage();
    if(this.state==='ready'&&!this.clock)this.voyage.arrive(this);
  }
  get canRecruit(){return this.state==='ready'&&!this.clock&&(!this.depth||this.wave===1)}
  get team(){return this.mate?[this.hero,this.mate]:this.hero?[this.hero]:[]}
  get active(){return this.second&&this.mate||this.hero}
  deploy(a,b){
    if(!this.canRecruit||!roster[a]||!Number.isInteger(a)||b!=null&&!match(a,b))return false;
    const old=this.team;
    const create=(id,second)=>{
      const h=old.find(v=>v.id===id)||new Hero(this,id);
      if(second)h.second=true;else delete h.second;
      h.hp=h.max;
      if(second&&!old.includes(h))Object.assign(h,this.stage.high[this.stage.fork-118]);
      return h;
    };
    this.hero=create(a,false);
    this.mate=b==null?null:create(b,true);
    this.second=false;
    this.duo=this.mate?new Resonance(a,b):null;
    return true;
  }
  recruit(id){
    if(this.mate)return this.deploy(id,this.mate.id===id?this.hero.id:this.mate.id);
    if(!this.canRecruit||!Number.isInteger(id)||!roster[id])return false;
    const prev=this.hero;
    if(prev?.id===id)return true;
    this.hero=new Hero(this,id);
    if(prev)Object.assign(this.hero,{x:prev.x,y:prev.y});
    return true;
  }
  get route(){return this.tide.high?this.stage.high:this.stage.low}
  get arena(){return this.trial===12||this.expedition?.current===ports[8]?'storm':this.stage.id}
  get locationName(){return this.expedition?.current?.name||(this.trial===12?ports[8].name:this.stage.name)}
  get atSea(){return !!this.expedition?.pending(this)}
  land(id){return this.expedition?.land(this,id,stages)??false}
  earned(id){return !!this.expedition?.earned(this,id)}
  get formation(){
    if(this.expedition)return this.expedition.plan(this.wave);
    if(this.trial===22)return War.leviathan.formation;
    if(this.trial===12)return ports[8].waves[1];
    if(this.stage!==abyss)return this.stage.waves[this.wave-1];
    if(this.planNumber!==this.wave){
      this.planNumber=this.wave;this.plan=abyssWave(this.wave);
      // A fleet arriving from the strait is pursued by an air patrol.
      // Substitute two foot soldiers, never a boss, healer or shield guard.
      if(this.depth?.sky){
        let count=0;
        this.plan[0]=this.plan[0].replace(/[01]/g,c=>count++<2?'HIJK'[(this.wave+count)%4]:c);
      }
    }
    return this.plan;
  }
  get order(){return this.formation?.[0]||''}
  // A campaign victory can carry its actual defenses to wave 11. Leave
  // transient battlefield state, route coordinates and completed chests behind.
  descend(previous){
    if(!this.depth||this.wave!==1||this.state!=='ready'||this.clock||previous.state!=='won'||previous.trial||previous.depth||previous.expedition)return false;
    this.armory=previous.armory;
    if(previous.mate){
      this.deploy(previous.hero.id,previous.mate.id);
      this.duo.energy=previous.duo.energy;this.duo.cd=previous.duo.cd;
      this.mate.xp=previous.mate.xp;this.mate.path=previous.mate.path;this.mate.rest();
    }
    if(previous.ship)this.depth.sky=true;
    this.wave=11;this.prepareTide();this.depth.cores=2;
    this.slots=previous.slots.map(t=>t?{...t}:null);
    for(const t of this.slots)if(t){delete t.lock;delete t.charge}
    this.life=previous.life;this.gold=previous.gold;
    this.boons=new Set(previous.boons);
    this.hero=new Hero(this,previous.hero.id);
    this.hero.xp=previous.hero.xp;this.hero.path=previous.hero.path;this.hero.rest();
    this.voyage=new Voyage();
    if(previous.voyage){
      this.voyage.owned=[...previous.voyage.owned];this.voyage.seen=[...previous.voyage.seen];
      this.voyage.rerolled=previous.voyage.rerolled;
    }
    this.modified=true;
    return true;
  }
  prepareTide(){
    const [high,duration]=openingTides[(this.wave-1)%openingTides.length];
    this.tide={high,duration,left:duration,level:Number(high)};
    this.positionRaft();
  }
  positionRaft(){
    const p=this.pads[2],level=this.tide.level;
    const start=this.stage.pads[2],end=this.stage.raftHigh;
    p.x=start.x+(end.x-start.x)*level;
    p.y=start.y+(end.y-start.y)*level;
  }
  setTide(high,duration){
    const tide=this.tide,changed=high!==tide.high;
    tide.high=high;tide.left=tide.duration=duration;
    if(changed)for(const h of this.team){
      if(h.id===1)h.recharge(3);
      if(this.duo?.id===4&&!h.down)h.hp=Math.min(h.max,h.hp+24);
    }
    if(changed&&this.stage===abyss){
      for(const e of this.enemies){
        if(e.air||e.hp<=0||e.route===this.route||e.s<this.stage.fork||e.s>=e.route.length-180)continue;
        e.wet=Math.max(e.wet,3);e.slow=Math.max(e.slow,2);
        this.emit('vent',e,'wet');
      }
      this.emit('undertow',this.route===this.stage.high?this.stage.low:this.stage.high);
    }
    if(changed)for(const e of this.enemies)if(e.kind===16)War.reveal(this,e,3);
    if(changed){this.voyage?.tide(this);this.emit('tide',high)}
  }
  get tideInterval(){return this.voyage?.wind==='storm'?3.5:tidePeriod}
  advanceTide(dt){
    const t=this.tide;
    t.left-=dt;
    if(t.left<1e-8)this.setTide(!t.high,this.tideInterval);
    // One physical water level drives both the picture and the tower position.
    t.level=Math.min(1,Math.max(0,t.level+(t.high?dt:-dt)/1.45));
    this.positionRaft();
  }
  tech(branch,tier){return this.fleet?.tech[branch]>=tier}
  flagship(){
    if(!this.fleet||this.state!=='fight'||this.fleetCD)return false;
    const id=this.fleet.active,n=this.fleet.levels[id];
    let targets=this.enemies.filter(e=>e.hp>0);
    if(!targets.length)return false;
    if(id===2&&this.life===20&&!this.team.some(h=>h.cd))return false;
    this.fleetCD=this.tech(1,8)?24:28;
    if(id===0){
      for(const e of targets)this.damage(e,80+40*n,'cannon');
    }else if(id===1){
      for(const e of targets){
        e.wet=Math.max(e.wet,6);
        e.frozen=Math.max(e.frozen,(2+.5*n)/(bossKind(e.kind)?2:1));
      }
    }else if(id===2){
      this.life=Math.min(20,this.life+1+n);
      for(const h of this.team)h.recharge(8);
    }else{
      const e=targets.reduce((a,b)=>a.hp>=b.hp?a:b);
      targets=[e];this.damage(e,e.max*(10+3*n)/100,'shock');
    }
    this.emit('flagship',targets,id);
    return true;
  }
  stats(t){
    const base=towers[t.type],lv=t.level-1,boost=this.boons.has(7);
    const spec=branches[t.type][t.branch]||{};
    const prismBonus=spec.key==='prism'&&this.boons.has(3)?1.25:1;
    return {...base,...spec,
      range:Math.round((this.tech(0,2)?1.04:1)*(base.range+lv*19+(spec.range||0))*(t.type===1&&this.boons.has(1)?1.25:1)*(boost?1.15:1)*(this.voyage?.wind==='mist'?.85:1)*(this.earned(3)?1.15:1)),
      delay:base.delay/(this.tech(0,7)?1.06:1)/(this.earned(7)?1.25:1)/(1+.1*(this.depth?.ranks[1]||0))*(spec.delay||1)/(boost?1.15:1)/(1+lv*.1),
      dmg:Math.round(base.dmg*(this.tech(0,1)?1.04:1)*(t.type<4&&this.tech(0,3+t.type)?[1.1,1.12,1.12,1.1][t.type]:1)*(this.earned(1)?1.16:1)*(1+.15*(this.depth?.ranks[0]||0))*[1,1.75,2.94][lv]*(spec.power||1)*prismBonus*(this.boons.has(6)?1.12:1)*(t.type===0&&this.boons.has(0)?1.4:1)),
      price:Math.round(base.cost*(lv+1)*.9),refund:Math.floor(t.spent*(this.tech(2,3)?.85:.75))
    };
  }
  cost(type){return towers[type].cost}
  build(i,type){
    const cost=this.cost(type);if(this.slots[i]||this.gold<cost)return false;
    this.modified=true;
    this.slots[i]=newTower(type);
    this.gold-=cost;this.emit('build',this.pads[i]);return true;
  }
  upgrade(i,branch=null){
    const t=this.slots[i];
    if(!t||t.level>=3||!['ready','fight'].includes(this.state))return false;
    if(t.level===1&&branch!==null)return false;
    if(t.level===2&&(!Number.isInteger(branch)||!branches[t.type][branch]))return false;
    const price=this.stats(t).price;
    if(price>this.gold)return false;
    this.modified=true;
    this.gold-=price;t.level++;t.spent+=price;
    t.branch=branch;t.attacks=0;
    this.emit(t.level===3?'evolve':'build',this.pads[i],t);
    return true;
  }
  sell(i){
    this.modified=true;
    this.gold+=this.stats(this.slots[i]).refund;this.slots[i]=null;this.emit('sell',this.pads[i]);
  }
  move(a,b){
    if(a===b||(!this.slots[a]&&!this.slots[b]))return;
    this.modified=true;
    [this.slots[a],this.slots[b]]=[this.slots[b],this.slots[a]];
    this.emit('build',this.pads[b]);
    const reflect=this.state==='fight'&&ground(this,a,b);
    if(this.state==='fight'&&(reflect||!this.wireCD)&&a!==b){
      this.wire={a:this.pads[a],b:this.pads[b],left:4,caught:new Set()};
      this.wireCD=(this.voyage?.has(7)?8:12)-(this.earned(4)?4:0)-Number(this.tech(1,5));
      this.voyage?.volley(this);
      this.team.find(h=>h.id===2)?.recharge(5);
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
      if(e.z>65||dist(point,e)>e.size*.32)continue;
      w.caught.add(e.id);
      e.stun=Math.max(e.stun,bossKind(e.kind)?.35:.85);
      this.shock(e,(60+this.wave*18)*(this.tech(1,2)?1.15:1)*(this.voyage?.has(7)?1.5:1),point);
      this.emit('zap',e);
    }
  }
  start(){
    if(this.atSea||this.state!=='ready'||this.voyage?.offer)return;
    this.voyage?.volley(this);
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
    const base=beasts[kind], hp=Math.round(base.hp*mult*(this.duo?1.09+.009*Math.min(this.wave,15):1)*(this.voyage?.wind==='armor'?1.25:1));
    this.enemies.push({...base,kind,hp,max:hp,id:this.uid++,s:0,
      route:this.stage.high,frozen:0,exposed:0,ember:0,shatterCD:0,freezeCD:0,stun:0,slow:0,wet:0,poison:0,venom:0,flash:0,push:0,...this.stage.high[0]});
    if(kind>=13)War.init(this,this.enemies.at(-1));
    if(kind===9)this.enemies.at(-1).shield=Math.round(hp*.4);
    if(kind===10||kind===11)Object.assign(this.enemies.at(-1),{pulse:kind===10?3:1.15,burst:0});
    if(bossKind(kind)){
      const e=this.enemies.at(-1);
      Object.assign(e,{nextCast:kind===8?1:kind===6?2:2.7,cast:null,dash:0,rage:false});
      this.emit('boss',e);
    }
  }
  // Skill telegraphs live on the simulation clock. They pause with combat,
  // follow the moving socket and disappear instantly when the caster dies.
  get boss(){return this.enemies.find(e=>bossKind(e.kind)&&e.hp>0)}
  interrupt(e){
    if(!e.cast)return;
    e.cast=null;e.stun=Math.max(e.stun,1.55);
    e.nextCast=4.6;
    this.emit('disrupt',e);
  }
  bossAction(e,dt){
    if(e.kind===12)return stormStep(this,e,dt);
    if(e.kind===8)return portalStep(this,e,dt);
    e.dash=Math.max(0,e.dash-dt);
    if(e.cast){
      if(e.kind===6&&(e.stun||e.frozen)){this.interrupt(e);return}
      if((e.cast.left-=dt)>1e-8)return;
      if(e.kind===6){
        e.dash=1.25;
        this.emit('rush',e);
      }else{
        for(const index of e.cast.pads){
          const p=this.pads[index];
          p.sealed=3.5;
          this.emit('meteor',p);
        }
      }
      e.cast=null;e.nextCast=e.rage?3.4:4.5;
      return;
    }
    if(e.stun||e.frozen||e.push>0||e.dash)return;
    if((e.nextCast-=dt)>1e-8)return;
    if(e.kind===6){
      e.wet=Math.max(2.5,e.wet);
      e.cast={duration:1.8,left:1.8};
    }else{
      // Target the platforms currently threatening the crab. The lock stays
      // on the socket, so players can evacuate a valuable tower before impact.
      const candidates=this.pads.map((p,i)=>({i,d:dist(p,e)}))
        .filter(({i})=>this.slots[i]&&!this.pads[i].sealed)
        .sort((a,b)=>a.d-b.d);
      if(!candidates.length){e.nextCast=.5;return}
      e.cast={duration:2.3,left:2.3,pads:candidates.slice(0,e.rage?2:1).map(c=>c.i)};
    }
    this.emit('cast',e);
  }
  get cooldown(){return Math.max(8,(this.boons.has(4)?14:26)-(this.depth?.ranks[2]||0)-(this.earned(2)?5:0)-(this.tech(1,1)?2:0))}
  surge(){
    if(this.state!=='fight'||this.skill>0||!this.enemies.length)return false;
    this.skill=this.cooldown;
    // A surge guarantees at least six seconds of high water.
    if(!this.tide.high||this.tide.left<surgeLock)this.setTide(true,surgeLock);
    for(let e of this.enemies){
      if(e.hp<=0)continue;
      if(e.cast&&e.kind!==12)this.interrupt(e);
      if(e.dash)e.dash=0;
      if(this.voyage?.has(2))this.immobilize(e,'frozen',1.6);
      e.wet=6;e.push=.7;e.back=Math.min(e.s,(this.boons.has(4)?570:285)*(bossKind(e.kind)?.55:1));
      this.damage(e,Math.ceil(e.max*(bossKind(e.kind)?.05:.18)),'wave');
    }
    this.emit('wave');return true;
  }
  damage(e,n,source,from){
    if(e.hp<=0)return;
    if(this.tech(0,8)&&bossKind(e.kind))n*=1.06;
    if(this.tech(1,7)&&e.wet)n*=1.05;
    if(this.tech(1,4)&&source==='wave')n*=1.15;
    if(this.tech(2,2)&&source==='hero')n*=1.08;
    if(source==='hero')n*=1+.3*(this.depth?.ranks[2]||0)+(this.earned(5) ? .6 : 0);
    if(this.duo)n*=this.duo.multiplier(e,source);
    if(e.kind>=13)n=War.hit(this,e,n,source);
    const before=e.hp;
    const armored=e.kind===7&&!e.rage&&!e.wet;
    let hit=n*(e.wet&&this.voyage?.has(3)?1.15:1)*(e.exposed?1.2:1)*(armored?.68:1);
    if(e.shield>0){
      const blocked=Math.min(e.shield,hit);
      e.shield-=blocked;hit-=blocked;
      if(!e.shield)this.emit('crack',e);
      if(!hit)return;
    }
    e.hp-=hit;
    if(e.kind===7&&!e.rage&&e.hp>0&&e.hp<=e.max*.5){
      e.rage=true;
      e.nextCast=Math.min(.8,e.nextCast);
      this.emit('enrage',e);
    }
    // Environmental damage is continuous. Only discrete strikes impart a kick.
    if(source){
      e.flash=.08;
      this.emit('hit',e,before-Math.max(0,e.hp),{source,from});
    }
    if(e.hp<=0){
      this.depth?.credit(e,this.wave);this.gold+=e.pay;this.kills++;for(const h of this.team)h.credit(this);
      this.duo?.gain(4);this.emit('kill',e);
      this.voyage?.kill(this,e);this.duo?.detonate(this,e);
    }
  }
  react(e,key){
    this.reactions[key]++;this.duo?.gain(3);
    this.emit('reaction',e,key);
  }
  immobilize(e,status,seconds){
    e[status]=Math.max(e[status],seconds*(bossKind(e.kind) ? .5 : 1));
  }
  shock(e,dmg,from,source='shock'){
    if(e.wet){
      dmg*=2;this.react(e,'conduct');
    }
    if(e.poison){
      if(!e.exposed)this.react(e,'corrode');
      e.exposed=e.kind===22?Math.max(e.exposed,3):3;
    }
    if(e.ember){
      e.ember=0;this.immobilize(e,'stun',.5);
      dmg*=this.duo?.id===3?1.495:1.3;this.react(e,'overload');
    }
    this.damage(e,dmg,source,from);
  }
  freezePulse(t,p,st,targets){
    const deep=st.key==='glacier'&&t.attacks%3===0;
    for(const e of targets){
      if(e.kind!==4)e.slow=1.64;
      if(War.sea(e))War.freeze(this,e,deep?136:76);
      if(e.wet&&!e.freezeCD){
        this.immobilize(e,'frozen',1);
        e.freezeCD=3;this.react(e,'freeze');
      }
      if(deep)this.immobilize(e,'frozen',1.3);
      if(st.key==='tide')e.wet=Math.max(e.wet,3);
      this.damage(e,st.dmg,'ice',p);
    }
    if(st.key==='hail'){
      for(const e of targets.filter(e=>e.hp>0).slice(0,3)){
        this.damage(e,st.dmg,'ice',p);
        this.emit('hail',e);
      }
    }
    this.emit('ice',p,st.range,st.key);
  }
  chain(t,from,st,target){
    const boost=this.boons.has(3),long=st.key==='forked',focus=st.key==='prism';
    const count=focus?1:3+(this.extraChain||0)+(boost?2:0)+(long?3:0);
    const points=[from],seen=new Set();
    if(focus){
      t.charge=t.lock===target.id?Math.min(4,t.charge+1):0;
      t.lock=target.id;
    }
    let v=target;
    for(let k=0;k<count&&v;k++){
      seen.add(v);points.push(v.lane!=null?War.point(v):{x:v.x,y:v.y-v.size*.36});
      if(st.key==='hammer')this.immobilize(v,'stun',.45);
      const factor=focus?1+t.charge*.25:Math.pow(long ? .95 : .86,k);
      this.shock(v,st.dmg*factor,points[k]);
      let near=boost?231:165,next=null;
      for(const e of this.enemies){
        if(e.hp<=0||seen.has(e))continue;
        const r=War.space(e,v);
        if(r<near){near=r;next=e}
      }
      v=next;
    }
    this.emit('electric',points,st.key);
  }
  fire(t,p,st,targets){
    const {type,level}=t,target=targets[0];
    t.cd=st.delay;t.attacks++;
    if(this.voyage?.has(5)&&t.attacks%4===0){t.cd*=.2;this.emit('relic',p,'gear')}
    t.bearing=bearingTo(p,target);
    for(const h of this.team)h.split(this,p,st,targets);
    if(type>=4)return War.fire(this,t,p,st,targets);
    if(type===1||type===3){
      const from=muzzle(t,p);
      t.recoil=.23;
      this.emit('fire',from,type,{key:st.key});
      if(type===1)return this.freezePulse(t,p,st,targets);
      return this.chain(t,from,st,target);
    }
    const salvo=st.key==='salvo',multi=st.key==='volley';
    const count=salvo?3:multi?Math.min(3,targets.length):1;
    for(let j=0;j<count;j++){
      const aim=targets[j%targets.length];
      const duration=Math.max(.1,dist(p,aim)/(type?1300:810));
      const shot={type,dmg:st.dmg,key:st.key,target:aim,level,duration,
        time:salvo?-j*.09:0,port:j,tower:t,origin:{...p}};
      if(!shot.time)this.launchShot(shot,p);
      this.shots.push(shot);
    }
  }
  launchShot(s,p){
    const t=s.tower;
    if(!p){
      // A delayed barrel can have changed positions on the raft or via a swap.
      p=this.pads[this.slots.indexOf(t)]||s.origin;
      t.bearing=bearingTo(p,s.target);
    }
    s.from=muzzle(t,p,s.port);
    t.recoil=s.key==='salvo'?.12:.23;
    this.emit('fire',s.from,t.type,{key:s.key,angle:mountFrame(t)*Math.PI/16,port:s.port});
    delete s.tower;delete s.origin;
  }
  pull(center,radius=160){
    // Pull along the actual route so enemies never cut across a cliff or fork.
    for(const e of this.enemies){
      if(e.hp<=0||e.route!==center.route||e===center)continue;
      const gap=center.s-e.s;
      if(Math.abs(gap)>radius)continue;
      const origin={x:e.x,y:e.y};
      e.s+=gap*(bossKind(e.kind) ? .12 : .62);
      if(e.lane==null&&e.s<this.stage.fork)e.route=this.stage.high;
      Object.assign(e,e.route[Math.floor(e.s)]);
      this.emit('pull',origin,e);
    }
  }
  cannon(s){
    const {dmg,target,key}=s;
    if(key==='gravity')this.pull(target);
    const radius=(key==='salvo'?62:105)*(this.boons.has(0)?1.3:1);
    if(key==='lava'){
      this.pools.push({x:target.x,y:target.y,radius,dps:dmg*.4,left:2});
    }
    const blasts=[];
    for(const e of this.enemies){
      if(e.hp<=0||War.space(target,e)>=radius)continue;
      e.ember=2;
      if((e.slow||e.frozen)&&!e.shatterCD){
        blasts.push({center:e,dmg:dmg*(e.frozen ? .75 : .4),radius:114,source:'shatter'});
        e.shatterCD=1.2;
        this.react(e,'shatter');
      }
      if(e.poison){
        const venom=e.venom*(this.boons.has(2)?2:1);
        blasts.push({center:e,dmg:venom*1.6,radius:120,source:'ignite'});
        e.venom=e.poison=0;this.react(e,'ignite');
      }
      this.damage(e,dmg*(e===target?1:.75)*(e.kind===2?.5:1),'cannon',e===target?s.from:target);
    }
    // Resolve secondary blasts once, after all primary hits. No recursive chains.
    for(const b of blasts)for(const e of this.enemies){
      if(e.hp>0&&War.space(b.center,e)<b.radius)this.damage(e,b.dmg,b.source,b.center);
    }
    this.emit('impact',target,0,{radius,key});
  }
  impact(s){
    const {type,dmg,target,level,key}=s;
    if(type===4){
      this.damage(target,dmg,'hero',s.from);
      this.emit('spark',target);
      return;
    }
    if(type===0)return this.cannon(s);
    const splash=key==='plague';
    for(const e of this.enemies){
      if(e.hp<=0||(splash?War.space(target,e)>108:e!==target))continue;
      e.venom=Math.min(e.venom+level*9*(splash?2:1),Math.max(e.venom,level*45));
      e.poison=2.4;
      this.damage(e,dmg*(key==='hunter'&&e.hp<e.max*.35?2:1),'venom',s.from);
    }
    this.emit('impact',target,2,{radius:splash?108:0,key});
  }
  remaining(e){
    // On the dock, estimate using the route that is currently open.
    const route=e.lane==null&&e.s<this.stage.fork?this.route:e.route;
    return route.length-e.s;
  }
  tick(dt){
    if(this.state!=='fight')return;
    this.advanceTide(dt);
    for(const p of this.pads)if(p.sealed){
      p.sealed-=dt;
      if(p.sealed<1e-8)p.sealed=0;
    }
    this.fleetCD=Math.max(0,this.fleetCD-dt);
    this.clock+=dt;this.skill=Math.max(0,this.skill-dt);
    const [order,delay,mult]=this.formation;
    this.timer-=dt;
    if(this.spawn<order.length&&this.timer<=0){
      this.spawnEnemy(parseInt(order[this.spawn++],36),mult);
      this.timer+=delay;
    }
    this.voyage?.step(this,dt);
    if(this.ship){
      if(this.dive)this.dive.cooldown=Math.max(0,this.dive.cooldown-dt);
      War.patrol(this,dt);
      if(Math.floor(this.clock/20)>Math.floor((this.clock-dt)/20)){
        const victim=this.enemies.find(e=>e.hp>0&&e.lane!=null);
        if(victim){this.shock(victim,85,{x:victim.x,y:0});this.emit('stormStrike',victim)}
      }
    }
    if(this.ice.length)this.ice=this.ice.filter(p=>(p.left-=dt)>0);
    if(this.mines.length||this.rounds.length)War.rounds(this,dt);
    const blocked=[],team=this.team;
    for(const h of team)blocked.push(...(h.step(this,dt,blocked)||[]));
    this.duo?.step(this,dt,blocked);
    for(let e of this.enemies){
      for(let key of ['stun','slow','frozen','exposed','ember','freezeCD','shatterCD','wet','flash','poison'])e[key]=Math.max(0,e[key]-dt);
      let burn=0;
      for(const pool of this.pools)if(War.space(e,pool)<pool.radius)burn=Math.max(burn,pool.dps);
      if(burn)this.damage(e,burn*dt);
      if(e.poison){this.damage(e,(this.toxin||1)*e.venom*dt*(this.tech(1,6)?1.15:1)*(this.boons.has(2)?2:1))}
      else e.venom=0;
      if(e.hp<=0)continue;
      if(e.kind>=9&&e.kind<=11)eliteStep(this,e,dt);
      else if(e.lane!=null){
        War.move(this,e,dt);
        if(e.hp<=0)continue;
      }else if(e.kind>=6)this.bossAction(e,dt);
      const before=e.s;
      const wading=this.tide.high&&(onBridge(e)||this.ship&&e.route===this.stage.low&&e.x>745&&e.x<958);
      if(wading)e.wet=Math.max(e.wet,3);
      if(e.push>0){
        e.s=Math.max(0,e.s-e.back*Math.min(dt,e.push)/.7);e.push-=dt;
      }else{
        const slow=e.slow?((this.boons.has(1)?.6:.42)+(this.tech(1,3)?.05:0))*(bossKind(e.kind) ? .5 : 1):0;
        if(!e.stun&&!e.frozen){
          const pace=e.lane!=null?War.pace(this,e):e.burst?2.3:e.dash?2.85:e.cast?(e.kind===8?0:.32):1;
          const guard=blocked?.includes(e)?(bossKind(e.kind)?.75:0):1;
          const vortex=team.some(h=>h.current(e))?(bossKind(e.kind)?.8:.48):1;
          e.s+=e.speed*dt*(this.voyage?.wind==='swift'?1.2:1)*(1-slow)*(wading ? .65 : 1)*pace*guard*vortex;
        }
      }
      if(e.lane==null&&before<this.stage.fork&&e.s>=this.stage.fork)e.route=this.route;
      for(const vent of this.stage.vents){
        if(e.route===vent.path&&before<vent.s&&e.s>=vent.s){
          e[vent.status]=Math.max(3,e[vent.status]);
          this.emit('vent',e,vent.status);
        }
      }
      if(e.lane==null&&e.s<this.stage.fork)e.route=this.stage.high;
      if(e.s>=e.route.length){
        e.hp=0;this.life=Math.max(0,this.life-e.loss);this.rescue?.();this.emit('leak',e);
        if(!this.life||(this.trial&&e.kind===this.trial)){this.state='lost';this.emit('end');return}
      }else {Object.assign(e,e.route[Math.floor(e.s)]);if(e.lane!=null)War.position(this,e,dt)}
    }
    this.pools=this.pools.filter(p=>(p.left-=dt)>1e-8);
    this.intercept(dt);
    this.shots=this.shots.filter(s=>{
      s.time+=dt;
      if(!s.from&&s.time>=0)this.launchShot(s);
      if(s.time<s.duration)return true;
      this.impact(s);return false;
    });
    this.slots.forEach((t,i)=>{
      if(!t)return;
      t.recoil=Math.max(0,t.recoil-dt);
      if(this.pads[i].sealed)return;
      const smith=team.find(h=>h.buff(this.pads[i]));
      const haste=smith?1+(smith.path===1?.9:.5)*smith.factor:1;
      t.cd-=dt*(this.voyage?.fury?1.5:1)*Math.max(haste,this.duo?.haste(this.pads[i])||1);
      const rotating=mountIndex(t)>=0||t.type>=4;
      if(t.cd>0&&(!rotating||t.recoil>.11))return;
      // During reload only the best target matters. Preserve stable tie order.

      const st=this.stats(t),p=this.pads[i];
      const allowed=e=>War.eligible(e,t,st.key,smith);
      const range=e=>st.range+(this.ship&&i===3&&e.air?105:0);
      const targets=t.cd<=0?[]:null;
      let aim,near;
      for(const e of this.enemies){
        if(e.hp<=0||!allowed(e))continue;
        const gap=War.space(e,p)-range(e);
        if(gap<0){
          if(targets)targets.push(e);
          else if(!aim||War.compare(this,t,st.key,e,aim)<0)aim=e;
        }else if(!near&&gap<64)near=e;
      }
      if(targets?.length)return this.fire(t,p,st,targets.sort((a,b)=>War.compare(this,t,st.key,a,b)));
      if(!rotating||t.recoil>.11)return;
      aim ||= near;
      if(!aim)return;
      const delta=bearingTo(p,aim)-t.bearing,step=dt*(t.type===2?15:10);
      t.bearing+=Math.max(-step,Math.min(step,Math.atan2(Math.sin(delta),Math.cos(delta))));
    });
    this.enemies=this.enemies.filter(e=>e.hp>0);
    if(!this.enemies.length&&this.spawn===order.length){
      for(const p of this.pads)p.sealed=0;
      this.rounds=[];this.mines=[];this.ice=[];this.shots=[];this.pools=[];this.wire=null;this.wireCD=0;this.slots.forEach(t=>{if(t)t.cd=t.recoil=0});
      for(const h of team)h.rest();
      if(this.duo){this.duo.finish(this);this.duo.cd=Math.max(0,this.duo.cd-8)}
      this.fleetCD=Math.max(0,this.fleetCD-8);
      if(this.tech(2,8)&&!this.trial&&this.wave%3===0)this.life=Math.min(20,this.life+1);
      if(this.trial||!this.depth&&this.wave===(this.limit||10)){this.state='won';this.emit('end');return}
      this.depth?.clear(this);this.expedition?.clear(this);
      const reward=55+(this.tech(2,1)?10:0)+(this.tech(2,5)?15:0)+Math.min(this.wave,10)*5;
      this.gold+=reward;this.skill=Math.max(0,this.skill-8);
      this.state=!this.limit&&this.wave<=9&&this.wave%3===0?'pick':'ready';this.wave++;
      this.prepareTide();
      if(this.state==='pick'){
        const choices=gifts.map((_,j)=>j).filter(j=>!this.boons.has(j));
        this.choices=[];
        while(this.choices.length<3)this.choices.push(choices.splice(Math.floor(Math.random()*choices.length),1)[0]);
      }
      if(!this.limit)this.voyage?.arrive(this);else this.voyage.resetWave();
      this.emit('clear',reward);
    }
  }
}

if(typeof module!=='undefined')module.exports={sampleRoad,War,Battle,Resonance,bonds,match,Expedition,ports,Depth,bossKind,bossAt,abyssWave,Voyage,relics,schools,encounters,winds,Hero,roster,landing,stages,trials,beasts,mountFrame,muzzle,mountIndex,branches,reactions,newTower,pads,road,waves,causeway,fork,bridgeEnd,onBridge,tidePeriod,surgeLock};
