// Flight and shipping lanes are sampled in the same units as the old roads.
// Keep the lane ID stable even as the Ark changes altitude and target class.
function makeWar(sample,dist,boss){
  const dock=sample([[195,390],[279,390],[380,359],[509,397],[591,381]]);
  const lane=points=>[...dock,...sample([[591,381],...points,[1137,355],[1260,344],[1415,367],[1490,301],[1570,298]])];
  const routes=[
    [[22,563],[300,566],[555,526],[864,593],[1100,550],[1360,586],[1578,547],[1624,385]],
    [[280,700],[520,628],[790,670],[1120,604],[1410,632],[1610,541],[1624,385]],
    [[30,430],[410,270],[900,370],[1230,270],[1570,330]],
    [[330,737],[615,457],[891,330],[1240,483],[1570,330]],
    [[1580,741],[1130,592],[945,431],[1200,300],[1570,330]],
    [[22,563],[350,548],[550,510],[876,529],[1110,510],[1267,449],[1480,554],[1624,385]]
  ].map(sample);
  const ringFlights=[
    [[50,500],[548,340],[855,278],[1150,390],[1500,439]],
    [[104,683],[575,488],[879,594],[1097,530],[1500,439]],
    [[1450,735],[1124,535],[950,397],[1200,329],[1500,439]]
  ].map(sample);
  const flightPath=(g,index)=>g.depth?.sky?ringFlights[index-2]:(g.stage?.lanes||routes)[index];
  const stage={lanes:routes,id:'strait',name:'断潮群岛',fork:dock.length,vents:[],routes:['珊瑚滩','瀑布岭'],chests:[],bosses:[21],
    high:lane([[636,318],[712,295],[790,248],[907,241],[990,260],[1042,318]]),
    low:lane([[655,446],[765,452],[880,484],[975,444],[1045,412]]),
    pads:[[495,317],[394,469],[677,612],[865,325],[1074,478],[1330,520],[1140,271],[1462,425]].map(([x,y])=>({x,y})),
    raftHigh:{x:625,y:520},
    waves:[
      ['D00D00DD',1.15,1],['0D0E11D0ED',1,1.1],['DD2F0D1E0GD',.93,1.22],
      ['HHH0DHHH1HHH',.7,1.45],['I1HHH0EHHHID2',.67,1.68],['J0DHHHI2J1HHHF',.7,1.86],
      ['GHHE2IDK0DHHJ1E',.7,2.05],['FK1GHHHJ2EI1GHHJF',.65,2.32],
      ['KHHIF2EJGHHH2K1GIJD',.62,2.6],['DHL0GHH2IJFDHK',.84,2.7]
    ]};
  const trial={map:'strait',wave:10,gold:720,towers:[[1,0,1],[2,5,0],[3,4,1],[4,3,1],[5,4],[7,2]]};
  const leviathan={map:'strait',wave:10,gold:640,formation:['MGDDGGFDGG',1.18,1],towers:[[1,5,0],[2,5],[3,0],[4,2,1],[5,5],[7,0]]};
  const ruins=[
    {x:296,y:282,name:'潮钟',story:'守门人敲响铜钟，海兽停游',effect:'冰封 3 秒'},
    {x:740,y:393,name:'星镜',story:'祭司借星光照出鳞甲裂隙',effect:'易伤 8 秒'},
    {x:1240,y:387,name:'沉锚',story:'末代船长以断锚封港',effect:'击退 240'}
  ];
  function contact(e){return e.hp>0&&(e.kind===16||e.kind===22)}
  function reveal(g,e,time){
    // Preserve legacy refresh timings outside the switchable strait.
    e.reveal=g.dive?Math.max(e.reveal,time):time;
    e.hidden=false;
  }
  function ping(g){
    if(!g.dive||g.state!=='fight'||g.dive.cooldown)return false;
    const targets=g.enemies.filter(contact);
    if(!targets.length)return false;
    g.dive.cooldown=8;
    for(const e of targets)reveal(g,e,4);
    return true;
  }
  function explore(g,i){
    const e=g.boss;
    if(g.trial!==22||g.state!=='fight'||!g.dive.below||!e||!Number.isInteger(i)||!ruins[i]||g.dive.used.includes(i))return false;
    g.dive.used.push(i);
    reveal(g,e,5);
    if(i===0)e.frozen=Math.max(e.frozen,3);
    if(i===1)e.exposed=Math.max(e.exposed,8);
    if(i===2){e.push=.7;e.back=Math.min(240,e.s)}
    return true;
  }
  // The beast swims a twelve-second circuit, independent of the camera.
  const layers=[
    {name:'深水',z:-68,end:5,stealth:true},
    {name:'浅水',z:-24,end:8,stealth:false},
    {name:'海面',z:0,end:12,stealth:false}
  ];
  function layer(age){return layers.find(l=>age%12<l.end)}
  function dive(e){
    const depth=layer(e.age);
    e.z=depth.z;
    e.hidden=depth.stealth&&!e.reveal;
  }
  const units=[
    ['海盗快艇',96,144,94,1,10,'涨潮冲刺 · 冰冻截停'],
    ['登陆运输舰',236,82,119,2,20,'抢滩前击沉阻止增援'],
    ['重装铁甲舰',395,69,142,3,27,'抗炮击 · 怕穿甲与腐蚀'],
    ['幽灵潜艇',184,105,104,2,19,'雷击、声呐或转潮显形'],
    ['风暴蝙蝠群',54,162,78,1,8,'低血集群 · 机炮扫射'],
    ['海盗热气球',223,72,102,2,18,'投弹封塔 · 毒弩狙击'],
    ['雷羽狮鹫',188,139,103,2,18,'俯冲时可被地炮击中'],
    ['机械飞艇',383,64,154,3,29,'破盾后坠落 · 集火导弹'],
    ['天灾方舟',4050,47,355,20,240,'点选舰炮或推进器集火'],
    ['沉星巨兽',14500,65,230,20,240,'下潜探索遗迹 · 鱼雷可追踪深水']
  ].map(([name,hp,speed,size,loss,pay,desc],i)=>({name,hp,speed,size,loss,pay,desc,tip:desc,air:i>=4&&i<8}));
  const towers=[
    {name:'高射炮塔',cost:135,color:'#ffe04c',range:342,dmg:21,delay:.32,desc:'优先防空，无空军时扫射陆敌'},
    {name:'深海鱼雷塔',cost:155,color:'#3cf4de',range:363,dmg:94,delay:1.36,desc:'追击海面，兼攻潮湿陆敌'}
  ];
  const branches=[
    [['rain','暴雨机炮','密集弹幕',.6,.46,'高速连射，对空中目标溅射'],
     ['missile','追踪导弹','制导重击',5,4,'优先追击高生命目标，对空增伤 50%'],
     ['magnet','磁暴防空阵','压低高度',1.65,3,'范围电磁脉冲，使飞行目标降至炮击高度 3 秒']],
    [['pierce','穿甲鱼雷','破甲重击',1,1,'无视铁甲，对重舰和方舟造成双倍伤害'],
     ['mine','连环水雷','航道伏击',.52,1.35,'沿航道部署三枚水雷，接近或相邻爆炸时引爆'],
     ['sonar','深渊声呐','声波探测',.48,.87,'范围探测潜艇，舰船易伤 3 秒']]
  ].map(row=>row.map(([key,name,role,power,delay,desc])=>({key,name,role,power,delay,desc})));
  const space=(a,b)=>Math.sqrt(dist(a,b)**2+((a.z||0)-(b.z||0))**2);
  const wind=g=>Math.floor(g.clock/8)%2?-1:1;
  const sea=e=>e.kind>=13&&!e.air;
  const point=e=>({x:e.x,y:e.y-(e.z||0)-e.size*(e.kind===21?.18:.38)});
  const beaches=[0,75].map(offset=>[543,994].map(x=>stage.low.find(p=>p.x>=x+offset)));
  const landing=(g,i)=>(g.stage?.beaches||beaches)[+g.tide.high][i];
  function init(g,e,index){
    const k=e.kind;
    const path=index??(e.air?2+e.id%3:k===21||k===14||e.id%2===0?(g.tide.high?5:0):1);
    Object.assign(e,{lane:path,route:flightPath(g,path),...flightPath(g,path)[0],z:e.air?100:0,heading:0,age:0,
      reveal:0,hidden:false,low:0,cd:2.4,warn:0,aim:-1,phase:1,focus:0,side:0,landed:false,fire:0,parts:[]});
    if(k===22)dive(e);
    if(k===14)e.unload=0;
    if(k===20||k===21){
      e.parts=Array(k===21?4:2).fill(e.max*(k===21?.09:.18));
      if(k===20)e.shield=Math.round(e.max*.4);
    }
  }
  function hit(g,e,n,source){
    if(source==='shock')reveal(g,e,3);
    if(e.kind===15&&!e.exposed&&!['pierce','shock','venom'].includes(source))n*=.54;
    if(e.parts.length&&source&&(e.kind===20||e.focus<2||e.phase===3)){
      const i=e.focus;
      if(e.parts[i]>0){
        e.parts[i]=Math.max(0,e.parts[i]-n);
        if(!e.parts[i]){g.emit('breakPart',e,i);e.focus=e.parts.findIndex((x,j)=>x>0&&(j<2||e.phase===3))}
      }
    }
    return e.kind===21?n*(e.phase===3?1.35:.88):n;
  }
  function eligible(e,t,key,smith){
    if(e.hidden&&t.type!==3&&key!=='sonar'&&!(e.kind===22&&t.type===5&&key!=='mine'))return false;
    if(t.type===5)return sea(e)||(!e.air&&e.wet);
    if(t.type===4)return !sea(e);
    if(!e.air||smith||e.z<38)return true;
    return t.type!==0||key==='gravity'&&e.z<92;
  }
  function preference(t,key){
    return t.priority??(key==='prism'||key==='missile'?1:t.type===4||key==='volley'?3:t.type===5||key==='lava'?4:key==='hunter'?2:0);
  }
  function compare(g,t,key,a,b){
    const rank=e=>{
      switch(preference(t,key)){
        case 1:return -e.hp;
        case 2:return e.hp;
        case 3:return -Number(!!e.air);
        case 4:return -Number(sea(e));
        case 5:return -Number(boss(e.kind));
        default:return 0;
      }
    };
    return rank(a)-rank(b)||g.remaining(a)-g.remaining(b);
  }
  function fire(g,t,p,st,targets){
    const e=targets[0],key=st.key|| (t.type===4?'flak':'torpedo');
    t.recoil=.19;
    const from={x:p.x+39*Math.cos(t.bearing),y:p.y-65+23*Math.sin(t.bearing)};
    g.emit('ordnance',from,key);
    if(key==='magnet'||key==='sonar'){
      g.emit('field',p,key,st.range);
      for(const v of targets){
        if(key==='sonar'){reveal(g,v,4);v.exposed=v.kind===22?Math.max(v.exposed,3):3}
        if(v.air)v.low=Math.max(v.low,3);
        g.shock(v,st.dmg,p);
      }
    }else if(key==='mine'){
      for(let j=0;j<3;j++){
        const q=e.route[Math.min(e.route.length-1,Math.floor(e.s+30+65*j))];
        g.mines.push({...q,left:9,dmg:st.dmg,fuse:-1});
      }
    }else launch(g,from,e,key,st.dmg);
  }
  function launch(g,p,e,key,dmg){
    const q=point(e);
    g.rounds.push({...p,id:e.id,key,dmg,left:4,angle:Math.atan2(q.y-p.y,q.x-p.x)+(key==='missile'?-.85:0)});
  }
  // Coalesce overlapping floes. Separate them from damaging lava and mines.
  function freeze(g,e,radius){
    if(!sea(e))return;
    const old=g.ice.find(p=>dist(p,e)<radius*.6);
    if(old){old.left=2.4;old.radius=Math.max(old.radius,radius)}
    else g.ice.push({x:e.x,y:e.y,left:2.4,radius});
  }
  function rounds(g,dt){
    g.mines=g.mines.filter(m=>{
      if((m.left-=dt)<0)return false;
      if(m.fuse<0&&!g.enemies.some(e=>e.hp>0&&!e.air&&dist(e,m)<52))return true;
      if(m.fuse>0&&(m.fuse-=dt)>0)return true;
      for(const v of g.enemies)if(space(m,v)<115)g.damage(v,m.dmg,'cannon',m);
      for(const n of g.mines)if(n.fuse<0&&dist(n,m)<100)n.fuse=.12;
      g.emit('splash',m);return false;
    });
    g.rounds=g.rounds.filter(r=>{
      const e=g.enemies.find(v=>v.id===r.id&&v.hp>0);
      if(!e||(r.left-=dt)<0)return false;
      const k=r.key,water=['pierce','torpedo'].includes(k),q=water?e:point(e);
      const dx=q.x-r.x,dy=q.y-r.y,d=Math.hypot(dx,dy),delta=Math.atan2(dy,dx)-r.angle;
      const step=dt*(water?580:k==='missile'?685:1120);
      r.angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*(k==='missile'?Math.min(1,dt*10):1);
      if(d>step+10){
        r.x+=step*Math.cos(r.angle);r.y+=step*Math.sin(r.angle);return true;
      }
      if(k==='frost'){freeze(g,e,98);e.wet=3;g.immobilize(e,'frozen',.46)}
      if(k==='flame')e.fire=3;
      if(k==='bolt'){
        g.shock(e,r.dmg,r);
        const other=g.enemies.find(v=>v!==e&&v.hp>0&&space(v,e)<205);
        if(other){g.shock(other,r.dmg*.7,e);g.emit('electric',[point(e),point(other)])}
      }else g.damage(e,r.dmg*(k==='pierce'&&[15,21].includes(e.kind)?2:k==='missile'&&e.air?1.5:1),k==='pierce'?k:'cannon',r);
      if(k==='rain'||k==='flame')for(const v of g.enemies)if(v!==e&&space(e,v)<100&&(v.air||k==='flame'))g.damage(v,r.dmg*.54,'cannon',r);
      g.emit('splash',q,k);return false;
    });
  }
  function patrol(g,dt){
    const f=g.ship,id=g.fleet?.active||0;
    const old=f.x;
    f.x=825+253*Math.sin(g.clock*.29);
    f.y=679+26*Math.sin(g.clock*.58);
    f.turn+=(Math.sign(f.x-old)-f.turn)*dt*3;
    if(f.repair>0){
      if((f.repair-=dt)<=0){f.shield=100;f.repair=0}
      return;
    }
    if(id===3)for(const e of g.enemies)if(dist(f,e)<540)e.reveal=g.dive?Math.max(e.reveal,2):2;
    if((f.cd-=dt)<=0){
      const e=g.enemies.filter(e=>e.hp>0&&!e.hidden&&(sea(e)||(id===2||g.flak)&&e.air)&&space(e,f)<575)
        .sort((a,b)=>g.remaining(a)-g.remaining(b))[0];
      if(!e)return;
      const p={x:f.x+(f.gun-1)*37,y:f.y-43};
      const power=(g.flak?1.6:1)*(16+4*(g.fleet?.levels[id]||1))*(g.team.some(h=>h.boost)?1.7:1);
      launch(g,p,e,['flame','frost','bolt','ghost'][id],power*(id===0?1.5:1));
      if(id===3)launch(g,{x:p.x-112,y:p.y+30},e,'ghost',power*.6);
      g.emit('ordnance',p,'broadside');
      f.gun=(f.gun+1)%3;f.cd=f.gun?.16:2.55;
    }
  }
  function reinforce(g,e,k){
    g.spawnEnemy(k,g.formation[2]*.6);
    const v=g.enemies.at(-1);
    if(k<13)v.route=g.stage.low;
    let best=Infinity;
    for(let j=0;j<v.route.length-120;j+=5){
      const d=dist(e,v.route[j]);
      if(d<best){v.s=j;best=d}
    }
    Object.assign(v,v.route[v.s]);
    g.emit('landing',e,v);
    return v;
  }
  function move(g,e,dt){
    if(g.lord&&e.kind===21)return g.lord(e,dt)
    const k=e.kind;
    e.age+=dt;
    if(k===17&&e.route.length-e.s<320)e.low=Math.max(e.low,3);
    for(const key of ['reveal','low','fire'])e[key]=Math.max(0,e[key]-dt);
    if(sea(e)&&g.ice.some(p=>dist(p,e)<p.radius)){
      e.wet=Math.max(e.wet,2);e.slow=Math.max(e.slow,.5);
    }
    if(k===22)dive(e);
    if(e.fire)g.damage(e,dt*12);
    if(e.hp<=0)return;
    if(k===16){
      e.hidden=!e.reveal&&e.age%6<3;
      e.z=e.hidden?-20:0;
    }
    if(k===21){
      const phase=e.hp>e.max*.7?1:e.hp>e.max*.35?2:3;
      if(e.phase!==phase){
        e.phase=phase;e.air=true;e.warn=0;e.cd=1.5;
        if(phase===3)e.focus=2;
        g.emit('phase',e);
      }
    }
    if(e.air){
      const fall=k===20&&!e.shield;
      const dive=e.low||k===19&&e.warn>0&&e.warn<.65;
      const cruise=e.phase===3?Math.max(10,320*e.hp/e.max):104+16*Math.sin(e.age*3);
      const h=fall?0:dive?16:cruise;
      e.z+=Math.sign(h-e.z)*Math.min(Math.abs(h-e.z),dt*(fall?28:k===19?195:69));
      if(fall){if(!e.z)g.damage(e,e.hp+1,'wave');return}
    }
    if(e.stun||e.frozen||e.hp<=0)return;
    if(k===14&&!e.landed){
      const beach=landing(g,e.id%2);
      if(!e.unload&&e.x>=beach.x-54){
        e.unload=1.1;
        e.berth=+g.tide.high;
      }
      if(e.unload>0){
        if((e.unload-=dt)>0)return;
        const target=(g.stage.beaches||beaches)[e.berth][e.id%2];
        e.landed=true;
        for(let j=0;j<3;j++)reinforce(g,{x:target.x-j*40,y:target.y},j===1?1:0);
        g.emit('splash',e);e.hp=0;return;
      }
    }
    if(e.hidden)return;
    if(e.warn>0){
      // A destroyed battery cancels a painted target before its shells launch.
      if((k===20||k===21&&e.phase===1)&&!e.parts[1-e.side]){
        e.warn=0;e.cd=1.8;return;
      }
      if((e.warn-=dt)>0)return;
      const laser=k===21&&e.phase===2;
      for(const [i,p] of g.pads.entries())if(i===e.aim||laser&&dist(p,g.pads[e.aim])<310){
        p.sealed=Math.max(p.sealed,laser?2.6:1.5);
        g.emit('bomb',e,p);
      }
      if(k===19)e.low=Math.max(e.low,1.4);
      e.cd=k===21?2.9:4;
      return;
    }
    if((e.cd-=dt)>0)return;
    e.cd=4;
    if(sea(e)&&dist(g.ship,e)<480&&!g.ship.repair){
      g.ship.shield=Math.max(0,g.ship.shield-(k===16?65:32));
      if(!g.ship.shield)g.ship.repair=4;
      g.emit('bomb',e,g.ship);
    }
    if(k===21){
      if(e.phase===1&&e.side===0)reinforce(g,e,14);
      if(e.phase===2)for(let i=0;i<2;i++){
        const escort=reinforce(g,e,17);
        escort.escort=true;
      }
      if(e.phase===3)return;
    }
    if((k===21&&e.phase===1)||k===20){
      const i=e.side;e.side=1-e.side;
      if(!e.parts[i]){e.cd=1.8;return}
    }
    if(e.escort||[15,16,18,19,20,21].includes(k)){
      e.aim=g.pads.map((p,i)=>({i,d:dist(p,e)})).filter(v=>g.slots[v.i]&&(v.d<420||k===21)).sort((a,b)=>a.d-b.d)[0]?.i??-1;
      if(e.aim>=0)e.warn=k===21?1.85:1.25;
      else e.cd=.6;
    }
  }
  function position(g,e,dt){
    if(e.unload>0){
      const berth=(g.stage.beaches||beaches)[e.berth][e.id%2],progress=1-e.unload/1.1;
      e.x+=(berth.x-e.x)*progress;
      e.y+=(berth.y+44-e.y)*progress;
      e.heading+=(-.86-e.heading)*dt*3;
      return;
    }
    const q=e.route[Math.min(e.route.length-1,Math.floor(e.s+18))];
    const angle=Math.atan2(q.y-e.y,q.x-e.x);
    e.heading+=Math.atan2(Math.sin(angle-e.heading),Math.cos(angle-e.heading))*dt*4;
    if(e.air&&e.kind!==21){
      const drift=42*Math.sin(Math.PI*e.s/e.route.length);
      e.y+=wind(g)*drift*Math.min(1,(g.clock%8)*1.6,(8-g.clock%8)*1.6);
    }
  }
  function pace(g,e){
    if(e.kind===22)return e.hidden?1.5:1;
    if(e.unload>0)return 0;
    if(e.phase===3)return 1.25+.69*e.parts.slice(2).filter(Boolean).length;
    if(e.escort)return 1.16;
    if(e.kind===13&&g.tide.high)return 1.52;
    if(e.kind===19&&e.low)return 1.75;
    if(e.kind===20&&!e.shield)return .55;
    return 1;
  }
  return {leviathan,ruins,reveal,contact,layer,ping,explore,stage,trial,units,towers,branches,routes,flightPath,init,hit,freeze,eligible,preference,compare,fire,rounds,patrol,move,pace,position,space,point,wind,landing,sea};
}
if(typeof module!=='undefined')module.exports=makeWar;
