const DeepBattle=(()=>{
 const node=typeof module!=='undefined'
 const B=node?require('./battle'):{Battle,War,Voyage,Hero,Resonance,sampleRoad}
 const P=node?require('./pact'):Pact,F=node?require('./forbidden'):Forbidden
 // Shared immutable geometry. Pad state belongs to one battle only.
 const charts=[]
 function theater(c){
  if(charts[c])return charts[c]
  const [routes,pads,raft,high,low,channels,beach]=[
   [['雾松滩','鹭羽岭'],[[476,253],[365,474],[650,640],[798,337],[1020,457],[1310,538],[1195,235],[1465,388]],[586,534],
    [[710,220],[955,244],[1085,348],[1280,300]],[[766,460],[940,590],[1190,454],[1370,460]],
    [[[20,540],[340,590],[760,523],[1100,645],[1445,530]],[[255,706],[610,640],[1000,520],[1380,610]],
     [[26,320],[480,375],[840,225],[1270,438]],[[346,710],[720,330],[1050,430],[1300,320]],[[1588,667],[1110,530],[966,288],[1320,258]],
     [[20,540],[320,548],[680,480],[1010,385],[1330,524]]],[504,1100]],
   [['王墓堤','金钟廊'],[[525,300],[435,488],[743,610],[885,251],[1037,446],[1250,567],[1268,344],[1470,480]],[688,480],
    [[760,351],[1010,212],[1140,276],[1340,245]],[[670,540],[943,518],[1190,393],[1380,436]],
    [[[14,595],[456,580],[850,675],[1170,592],[1500,641]],[[179,697],[623,650],[958,572],[1240,667],[1450,560]],
     [[16,425],[690,236],[1060,356],[1280,242]],[[350,690],[690,505],[910,270],[1230,432]],[[1580,720],[1300,530],[880,462],[1200,372]],
     [[14,595],[456,580],[804,411],[1110,510],[1425,365]]],[610,1180]],
   [['残星桥','日蚀环'],[[458,277],[402,475],[630,637],[817,389],[1070,498],[1340,530],[1118,269],[1430,407]],[592,521],
    [[750,226],[975,284],[1130,408],[1380,241]],[[730,545],[950,451],[1175,605],[1395,505]],
    [[[20,589],[468,635],[809,505],[1070,605],[1340,440]],[[210,690],[560,596],[980,654],[1270,477],[1490,610]],
     [[22,288],[465,421],[916,274],[1320,408]],[[170,707],[615,480],[850,290],[1170,471]],[[1550,730],[1160,521],[813,427],[1120,333]],
     [[20,589],[468,635],[809,505],[1100,346],[1420,490]]],[542,1010]]
  ][c]
  const point=([x,y])=>({x,y})
  const head=B.War.stage.high.slice(0,B.War.stage.fork)
  const road=a=>head.concat(B.sampleRoad([[591,381],...a,[1570,298]]))
  const lanes=channels.map((a,k)=>B.sampleRoad([...a,k<2||k===5?[1624,385]:[1570,330]]))
  const land=road(low)
  const beaches=[0,65].map(off=>beach.map(x=>land.find(p=>p.x>=x+off)))
  return charts[c]={routes,pads:pads.map(point),raftHigh:point(raft),high:road(high),low:land,lanes,beaches}
 }
 return class extends B.Battle{
  constructor(r,emit=()=>{}){
   super(()=>{},'strait')
   delete this.dive // Forbidden voyages retain their own detection rules.
   this.r=r;this.chapter=Math.floor((r.path.length-1)/4)
   if(!r.daily&&!r.trial)this.armory=r.armory
   this.fleet=r.fleet;this.deploy(...r.team)
   this.voyage=new B.Voyage();this.voyage.owned=r.legacy||[]
   this.life=r.life;this.gold=650+(r.bank||0);this.actions=[];this.friends=[]
   this.limit=4;this.leaks=0;this.ticks=0;this.attacks=0
   this.emit=(name,p,...a)=>{
    if(name==='leak')this.leaks++
    if(name==='fallen'&&this.bad(9))p.down*=1.7
    if(name==='duet'&&this.item(7))this.queue(7,6,1)
    emit(name,p,...a)
   }
   if(r.beacon)this.lit=1e6
   this.setup()
  }
  setup(){
   const r=this.r,c=this.chapter,n=r.node
   const fork=this.stage.fork,head=this.stage.high.slice(0,fork)
   const path=y=>head.concat(B.sampleRoad([[591,381],[720,y],[945,y+(c-1)*68],[1160,355],[1350,380+c*35],[1570,298]]))
   this.stage={...this.stage,name:F.chapters[c],high:path(255+c*37),low:path(460+c*46)}
   // Keep V13 geometry until an already started battle ends.
   if(!r.waves)r.layout=131
   if(r.layout===131){
    Object.assign(this.stage,theater(c))
    this.pads=this.stage.pads.map(p=>({...p,sealed:0}))
    this.positionRaft()
   }
   this.limit=r.trial?1:4
   if(!r.waves){
    const pick=s=>s[F.roll(r,'army',s.length)]
    r.waves=Array.from({length:this.limit},(_,j)=>{
     let s=''
     for(let a=0;a<20+j*2;a++)s+=pick(['0001129D','DDDEFG01','HHHIJ012','99AB002F'][n.threat]+'001DHH2')
     if(this.bad(10)||r.raid||r.d>=10)s+='HHHI'
     if(n.type===1||r.d>=6)s+='9AK'
     if(r.armorRaid)s+='FF'
     if(n.type===2&&j===this.limit-1)s='00DHHL'+s.slice(5)
     // Keep the first two difficulties accessible. Later chapters compress escorts.
     const pressure=Math.max(0,r.d-2)
     return [s,1.08-c*.055-pressure*.036-Math.max(0,r.d-6)*.027,1+j*.42+c*.48+r.d*.06+n.type*.22+r.risk*.21+pressure*c*.105]
    })
    if(this.item(20))r.life=Math.min(20,r.life+2)
    if(this.bad(0))r.life=Math.max(1,r.life-(r.d>=7?2:1))
    this.life=r.life
   }
   this.stage.waves=r.waves
   if(r.trial)this.gold=2500
  }
  spawnEnemy(k,m){
   super.spawnEnemy(k,m)
   const e=this.enemies.at(-1),r=this.r
   if(k===21){
    e.name=F.bosses[this.chapter];e.speed=36+Math.max(0,r.d-5)*(this.chapter===1?3.5:2);e.cd=2;e.turn=0;e.size=280
    e.hp=e.max=Math.round((r.trial?5000:5200+this.chapter*2600)*(1+r.risk*.12+r.d*.035+Math.max(0,r.d-3)*.105+Math.max(0,r.d-6)*.17))
    e.parts=this.chapter===1?Array(2).fill(e.hp*.14):[]
    if(this.chapter===1)e.shield=e.max*(.15+Math.max(0,r.d-3)*.025)
   }else if(r.d>=2&&this.chance(23)){
    if(this.chance(50))e.speed*=1.22
    else e.shield=(e.shield||0)+e.hp*.25
   }
  }
  get fog(){return !this.chapter&&!(this.lit>this.clock)&&(this.clock%16>10||this.mist>this.clock)}
  environment(){
   for(const e of this.enemies){
    if(this.chapter===2&&e.kind!==21&&!e.warp&&e.s>e.route.length*.36){
     e.s+=Math.floor(e.route.length*(this.reverse>this.clock?-.18:.16));e.warp=true;this.fx(10,e)
    }
    if(this.chapter===1&&e.lane===0&&this.tide.high){e.s*=this.stage.lanes[5].length/e.route.length;e.route=this.stage.lanes[5];e.lane=5}
    if(this.fog&&e.lane==null)e.hidden=Math.abs(e.x-820-480*Math.sin(this.clock))<225
    else if(e.lane==null)e.hidden=false
   }
  }
  lord(e,dt){
   e.age+=dt
   const c=this.chapter,r=this.r
   e.hidden=e.veil>this.clock&&!e.reveal&&!(this.lit>this.clock)
   e.reveal=Math.max(0,e.reveal-dt)
   const phase=c!==2?(e.hp>e.max*.52?1:2):e.hp>e.max*.68?1:e.hp>e.max*.32?2:3
   if(e.phase!==phase){
    e.phase=phase;e.changed=this.clock
    if(c===1&&e.parts.some(Boolean))e.shield+=e.max*.06
    if(c===2&&phase===3)this.collapse=this.clock+4
    this.emit('transform',e)
   }
   if(c===2&&phase>1){
    const skills=P.active(r)
    if(r.rift&&!skills.includes(11))skills.push(11)
    e.intent=skills.length?skills[e.turn%skills.length]:null
    if(e.intent!=null&&e.cd<=1.65&&e.cd>0&&!e.channel){
     e.channel=true;this.emit('channel',e,e.intent)
    }
   }
   if(e.frozen||e.stun||(e.cd-=dt)>0)return
   e.turn++;e.cd=Math.max(2.4,6-phase-(this.bad(7)&&c===2?Math.min(1.5,e.age/16):0)-(r.d>=9?.6:0))
   const summon=k=>{if(this.enemies.length<55)this.spawnEnemy(k,1+c*.3)}
   const seal=t=>{const p=this.pads[F.roll(r,'boss',8)];p.sealed=t;this.emit('stormStrike',p)}
   if(!c){
    this.mist=this.clock+4;e.veil=this.clock+(phase===2?2.5:1.8)
    const route=this.stage.lanes[e.lane===1?0:1];e.lane=e.lane===1?0:1
    e.s=e.s/e.route.length*route.length;e.route=route
    if(!(this.lit>this.clock))for(let i=0;i<=phase&&this.enemies.length<55;i++){
     this.child(e,13,false);this.enemies.at(-1).illusion=true
    }else this.immobilize(e,'stun',1.6)
   }else if(c===1){
    if(e.parts[0]){this.setTide(!this.tide.high,5);summon(phase===2?14:13)}
    if(e.parts[1])seal(phase===2?4:3)
    if(!e.parts.some(Boolean))this.immobilize(e,'stun',2)
   }else{
    if(e.countered){this.immobilize(e,'stun',2);e.countered=false}
    else if(phase>1&&e.intent!=null)this.absorb(e,e.intent)
    else seal(1.6)
    e.channel=false
    if(phase===3)summon(17)
   }
   if(r.d>=8||r.risk)summon(18)
  }
  counter(tool){
   const e=this.boss
   if(!e?.channel||e.countered||P.counter[e.intent]!==tool)return
   e.countered=true;this.emit('repel',e,e.intent)
   this.damage(e,e.max*.04,'echo')
  }
  absorb(e,i){
   e.absorbed=i
   this.emit('absorb',e,i)
   const spawn=k=>{if(this.enemies.length<50)this.spawnEnemy(k,1.1)}
   const pad=()=>this.pads[F.roll(this.r,'boss',8)]
   switch(i){
    case 0:e.hp=Math.min(e.max,e.hp+e.max*.035);break
    case 1:this.gold=Math.max(0,this.gold-45);break
    case 2:e.veil=this.clock+2;break
    case 3:spawn(0);spawn(11);break
    case 4:for(const p of this.pads){p.sealed=.7;this.emit('stormStrike',p)}break
    case 5:pad().sealed=3;pad().sealed=3;break
    case 6:spawn(this.lastDead??9);break
    case 7:e.cd=Math.max(2,e.cd-.6);break
    case 8:this.setTide(!this.tide.high,2);break
    case 9:for(const h of this.team)h.cd+=2;break
    case 10:spawn(19);break
    case 11:for(const v of this.enemies)if(v!==e)v.s=Math.min(v.route.length-1,v.s+75)
   }
  }
  item(i){return this.r.bag.includes(i)}
  pact(i){return P.has(this.r,i)}
  bad(i){return P.bad(this.r,i)}
  link(i){return this.r.links.includes(i)}
  chance(n){return F.roll(this.r,'combat',100)<n}
  get toxin(){return (this.pact(3)?2:1)*(this.item(15)?1.4:1)}
  get flak(){return this.pact(10)}
  get chill(){return this.bad(5)?1.6:1}
  get extraChain(){return (this.pact(4)?2:0)+Number(this.item(12))}
  get tideInterval(){return (this.r.d>=5?5:7)/(this.bad(8)?2:1)}
  get canRecruit(){return !this.hero}
  progress(i,n=1){
   if(!this.bad(i))return
   const total=P.contracts[i][4]
   if((this.r.curses[i]=Math.min(total,this.r.curses[i]+n))===total)this.emit('awaken',i)
  }
  stats(t){
   const s=super.stats(t),r=this.r
   if(!r)return s
   s.price=Math.round(s.price*(this.bad(1)?1.3:1))
   s.dmg*= (1+.04*Object.keys(r.levels).length)*(this.pact(0)?1.35:1)*(r.boost?1.2:1)*(r.die===0?1.4:1)*
    (t.type>=4&&this.item(23)?1.4:t.type<2&&this.item(14-t.type)?1.3:1)
   s.range*=(this.bad(2)?.8:1)*(this.item(21)?1.12:1)*(r.die===1?1.4:1)
   s.delay/=(this.pact(7)?1.5:1)*(this.over>this.clock?1.5:1)*(r.die===2?1.5:1)
   return s
  }
  cost(t){return Math.round(super.cost(t)*(this.bad(1)?1.3:1))}
  move(a,b){
   if(a!==b&&this.state==='fight')for(const i of [a,b]){
    const t=this.slots[i];if(t?.heat>=3){t.heat=0;this.progress(7)}
   }
   super.move(a,b)
  }
  fire(t,p,s,targets){
   if(this.pact(2)&&this.chance(25))s.dmg*=2
   super.fire(t,p,s,targets)
   if(this.item(3)&&this.chance(20)){
    // One proc per volley. A duplicate cannot advance the gear or reset cooldown.
    const live=targets.filter(e=>e.hp>0),cd=t.cd,attacks=t.attacks
    if(live.length)super.fire(t,p,s,live)
    t.cd=cd;t.attacks=attacks;this.fx(3,p)
    if(this.link(3))this.over=this.clock+2
   }
   if(this.bad(7)&&(t.heat=(t.heat||0)+1)>=9){t.heat=0;t.cd+=1.6;this.emit('vent',p,'ember')}
   if(this.item(10)&&++this.attacks%25===0){
    this.pull(targets[0],270);this.fx(10,targets[0])
   }
  }
  fx(id,p){this.emit('artifact',p,id)}
  queue(id,count,gap){for(let i=1;i<=count;i++)this.actions.push({id,at:this.clock+i*gap,last:i===count})}
  summon(id){
   if(this.friends.length<10)this.friends.push({id,left:6,next:0,x:300+this.friends.length*100,y:590})
  }
  area(p,r,n,stun=0){
   for(const e of this.enemies.slice())if(e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<r){
    if(stun)this.immobilize(e,'stun',stun)
    this.damage(e,n,'echo')
   }
  }
  damage(e,n,src,from){
   if(e.hp<=0||!Number.isFinite(n)||n<=0)return
   if(src==='hero')n*=(this.pact(9)?1.7:1)*(this.r.heroBoost?1.4:1)
   if(src==='cannon'){
    if(this.item(22))e.ember=3
    if(this.link(2)&&e.frozen){e.frozen=0;this.area(e,180,65);this.fx(2,e)}
   }
   if(src==='ice'&&this.link(7)&&this.chance(20))this.immobilize(e,'frozen',.8)
   if(e.hp<=0)return
   if(e.kind===21&&this.chapter===2)n*=1+Math.min(.45,(Object.keys(this.r.curses).length-P.active(this.r).length)*.09)
   const serial=this.kills
   super.damage(e,n,src,from)
   if(e.hp>0)return
   if(e.kind!==21)this.lastDead=e.kind
   const bonus=(this.pact(1)?Math.round(.6*e.pay):0)+(this.item(19)?3:0)
   this.gold+=bonus;this.progress(1,e.pay+bonus);this.progress(0);this.r.kills++
   if(e.air)this.progress(10)
   if(e.revived)this.progress(6)
   if(e.kind===21)this.progress(11)
   if(e.poison||src==='venom'){
    this.progress(3)
    if(this.link(8))for(const v of this.enemies)if(Math.hypot(v.x-e.x,v.y-e.y)<180){v.poison=4;v.venom=Math.max(v.venom,24)}
   }
   if(this.item(16)&&(serial+1)%10===0||this.pact(6)&&this.chance(18))this.summon(16)
   if(!e.child&&e.kind!==21&&this.enemies.length<65){
    if(this.bad(6)&&this.chance(28))this.child(e,e.kind,true)
    else if(this.bad(3)&&this.chance(22))this.child(e,0,false)
   }
  }
  child(e,k,revived){
   this.spawnEnemy(k,.6)
   const v=this.enemies.at(-1);v.child=true;v.revived=revived;v.pay=0
   v.s=Math.floor(e.s/e.route.length*v.route.length);Object.assign(v,v.route[v.s])
  }
  react(e,key){
   super.react(e,key)
   if(key==='conduct')this.progress(4)
   if(this.item(4)&&this.chance(30)){
    const v=this.enemies.find(v=>v!==e&&v.hp>0&&Math.hypot(v.x-e.x,v.y-e.y)>145)||this.enemies.find(v=>v!==e&&v.hp>0)
    if(v){this.area(v,145,45,this.link(9)?.65:0);this.fx(4,v)}
   }
  }
  immobilize(e,key,t){
   if(key==='frozen'){if(!e.frozen)this.progress(5);if(this.pact(5))t*=1.8}
   super.immobilize(e,key,t)
  }
  invoke(h){
   this.counter(0);this.lit=Math.max(this.lit||0,this.clock+7);this.progress(9)
   h.cd*=this.chill*(this.item(17)?.8:1)
   if(this.link(10))this.summon(16)
  }
  setTide(high,duration){
   const change=high!==this.tide.high
   super.setTide(high,duration)
   if(!change)return
   this.progress(8)
   if(this.pact(8)){this.skill=Math.max(0,this.skill-3);this.duo?.gain(8)}
   if(this.link(6))this.gold+=16
   if(this.link(0))for(const e of this.enemies.slice())this.shock(e,36,this.ship)
  }
  flagship(){
   if(!super.flagship())return false
   this.counter(1)
   if(this.r.bearings)this.fleetCD*=.7
   if(this.item(18))this.fleetCD*=.75
   if(this.item(5)){this.summon(5);this.summon(5)}
   if(this.link(11))for(const e of this.enemies.slice())if(e.air&&e.hp<e.max*.35&&e.kind!==21)this.damage(e,e.max,'shock')
   return true
  }
  surge(){if(!super.surge())return false;this.counter(2);if(this.item(1))this.queue(1,2,.8);return true}
  rewind(){
   if(!this.item(0)||this.watch||this.state!=='fight'||!this.enemies.length)return
   this.watch=true
   for(const e of this.enemies){e.s=Math.min(e.route.length-1,e.past?.[0]||0);Object.assign(e,e.route[Math.floor(e.s)])}
   this.fx(0,this.ship)
  }
  rescue(){
   if(!this.life&&this.item(2)&&!this.r.phoenix){
    this.r.phoenix=true;this.life=8;this.area(this.ship,3000,500);this.fx(2,this.ship)
   }
  }
  tick(dt){
   if(this.state!=='fight')return
   const t=++this.ticks,first=this.enemies.find(e=>e.hp>0)
   if(first&&this.r.hatch){
    this.r.hatch=false;this.shock(first,250,this.ship);this.emit('stormStrike',first)
   }
   if(this.item(0)&&t%30===1)for(const e of this.enemies){
    const a=e.past??=[];a.push(e.s);if(a.length>9)a.shift()
   }
   if(!this.bad(4))this.warning=null
   if(this.bad(4)&&t%600===480)this.warning=F.roll(this.r,'combat',8)
   if(this.warning!=null&&t%600===0){
    const p=this.pads[this.warning];p.sealed=3;this.emit('stormStrike',p);this.warning=null
   }
   if(first&&this.item(6)&&t%840===0){
    this.area(first,360,210,1);this.fx(6,first)
    for(const e of this.enemies)if(Math.abs(e.x-first.x)<300){e.push=.7;e.back=100}
   }
   if(first&&this.item(9)&&t%180===0){
    this.area(first,this.r.kills>=150?220:90,55,this.r.kills>=60?.6:0);this.fx(9,first)
    if(this.link(5)&&t%1800===0)this.life=Math.min(20,this.life+1)
   }
   const due=this.actions.filter(a=>a.at<=this.clock)
   this.actions=this.actions.filter(a=>a.at>this.clock)
   for(const a of due)if(first){
    if(a.id===1)for(const e of this.enemies.slice()){
     e.push=.7;e.back=120;e.wet=5;this.damage(e,65,'wave')
    }else this.area(first,a.last&&this.link(4)?3000:250,a.last&&this.link(4)?260:75)
    this.fx(a.id,first)
   }
   for(const v of this.friends){
    if(first&&(v.next-=dt)<=0){v.next=.8;this.damage(first,38,'echo');this.emit('electric',[v,first])}
    if((v.left-=dt)<=0&&this.link(1))this.area(v,350,130)
   }
   this.friends=this.friends.filter(v=>v.left>0)
   if(this.collapse&&this.clock>=this.collapse&&this.boss){
    if(!(this.reverse>this.clock)){
     for(const e of this.enemies)if(e.kind!==21)e.s=Math.min(e.route.length-1,e.s+95)
    }else this.immobilize(this.boss,'stun',2)
    this.emit('rupture',this.boss);this.collapse=this.clock+6
   }
   this.environment(dt)
   super.tick(dt)
  }
 }
})()
if(typeof module!=='undefined')module.exports=DeepBattle
