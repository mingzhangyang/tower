const DeepBattle=(()=>{
 const node=typeof module!=='undefined'
 const B=node?require('./battle'):{Battle,War,Voyage,Hero,Resonance,sampleRoad}
 const P=node?require('./pact'):Pact,F=node?require('./forbidden'):Forbidden
 return class extends B.Battle{
  constructor(r,emit=()=>{}){
   super(()=>{},'strait')
   this.r=r;this.chapter=Math.floor((r.path.length-1)/4)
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
   this.setup()
  }
  setup(){
   const r=this.r,c=this.chapter,n=r.node
   const fork=this.stage.fork,head=this.stage.high.slice(0,fork)
   const path=y=>head.concat(B.sampleRoad([[591,381],[720,y],[945,y+(c-1)*68],[1160,355],[1350,380+c*35],[1570,298]]))
   this.stage={...this.stage,name:F.chapters[c],high:path(255+c*37),low:path(460+c*46)}
   this.limit=r.trial?1:4
   if(!r.waves){
    const pick=s=>s[F.roll(r,'army',s.length)]
    r.waves=Array.from({length:this.limit},(_,j)=>{
     let s=''
     for(let a=0;a<20+j*2;a++)s+=pick(['0001129D','DDDEFG01','HHHIJ012','99AB002F'][n.threat]+'001DHH2')
     if(this.bad(10)||r.raid||r.d>=10)s+='HHHI'
     if(n.type===1||r.d>=6)s+='9AK'
     if(n.type===2&&j===this.limit-1)s='00DHHL'+s.slice(5)
     return [s,1.08,1+j*.42+c*.48+r.d*.06+n.type*.22+r.risk*.21]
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
    e.name=F.bosses[this.chapter];e.speed=36;e.cd=2;e.turn=0;e.size=280
    e.hp=e.max=Math.round((r.trial?5000:5200+this.chapter*2600)*(1+r.risk*.12+r.d*.035))
    e.parts=this.chapter===1?Array(2).fill(e.hp*.14):[]
    if(this.chapter===1)e.shield=e.max*.15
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
    if(this.chapter===1&&e.lane===0&&this.tide.high){e.route=B.War.routes[5];e.lane=5}
    if(this.fog&&e.lane==null)e.hidden=Math.abs(e.x-820-480*Math.sin(this.clock))<225
    else if(e.lane==null)e.hidden=false
   }
  }
  lord(e,dt){
   e.age+=dt
   const c=this.chapter,r=this.r
   e.hidden=e.veil>this.clock&&!e.reveal&&!(this.lit>this.clock)
   e.reveal=Math.max(0,e.reveal-dt)
   const phase=c!==2?1:e.hp>e.max*.68?1:e.hp>e.max*.32?2:3
   if(e.phase!==phase){e.phase=phase;this.emit('transform',e)}
   if(e.frozen||e.stun||(e.cd-=dt)>0)return
   e.turn++;e.cd=Math.max(2.4,6-phase-(this.bad(7)&&c===2?Math.min(1.5,e.age/16):0)-(r.d>=9?.6:0))
   const summon=k=>{if(this.enemies.length<55)this.spawnEnemy(k,1+c*.3)}
   const seal=t=>{const p=this.pads[F.roll(r,'boss',8)];p.sealed=t;this.emit('stormStrike',p)}
   if(!c){
    this.mist=this.clock+4;e.veil=this.clock+1.8
    const route=B.War.routes[e.lane===1?0:1];e.lane=e.lane===1?0:1
    e.s=e.s/e.route.length*route.length;e.route=route
    for(let i=0;i<2;i++){this.child(e,13,false);this.enemies.at(-1).illusion=true}
   }else if(c===1){
    if(e.parts[0]){this.setTide(!this.tide.high,5);summon(13)}
    if(e.parts[1])seal(3)
   }else{
    const skills=P.active(r)
    if(r.rift&&!skills.includes(11))skills.push(11)
    if(phase>1&&skills.length)this.absorb(e,skills[(e.turn-1)%skills.length])
    else seal(1.6)
    if(phase===3)summon(17)
   }
   if(r.d>=8||r.risk)summon(18)
  }
  absorb(e,i){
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
    super.fire(t,p,s,targets);this.fx(3,p)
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
    const v=this.enemies.find(v=>v!==e&&v.hp>0)
    if(v){this.area(v,145,45,this.link(9)?.65:0);this.fx(4,v)}
   }
  }
  immobilize(e,key,t){
   if(key==='frozen'){if(!e.frozen)this.progress(5);if(this.pact(5))t*=1.8}
   super.immobilize(e,key,t)
  }
  invoke(h){
   this.lit=this.clock+7;this.progress(9)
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
   if(this.item(18))this.fleetCD*=.75
   if(this.item(5)){this.summon(5);this.summon(5)}
   if(this.link(11))for(const e of this.enemies.slice())if(e.air&&e.hp<e.max*.35&&e.kind!==21)this.damage(e,e.max,'shock')
   return true
  }
  surge(){if(!super.surge())return false;if(this.item(1))this.queue(1,2,.8);return true}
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
   if(this.item(0)&&t%30===1)for(const e of this.enemies){
    const a=e.past??=[];a.push(e.s);if(a.length>9)a.shift()
   }
   if(this.bad(4)&&t%600===480)this.warning=F.roll(this.r,'combat',8)
   if(this.warning!=null&&t%600===0){
    const p=this.pads[this.warning];p.sealed=3;this.emit('stormStrike',p);this.warning=null
   }
   if(first&&this.item(6)&&t%840===0){
    this.area(first,360,210,1);this.fx(6,first)
    for(const e of this.enemies)if(Math.abs(e.x-first.x)<300){e.push=.7;e.back=100}
   }
   if(first&&this.item(9)&&t%180===0){
    this.area(first,this.r.kills>=150?220:50,55,this.r.kills>=60?.6:0);this.fx(9,first)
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
   this.environment?.(dt)
   super.tick(dt)
  }
 }
})()
if(typeof module!=='undefined')module.exports=DeepBattle
