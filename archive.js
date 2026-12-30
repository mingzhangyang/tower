// Rebind references by index, including shots in flight and sold towers.
const Archive=(()=>{
 const node=typeof module!=='undefined'
 const equipment=node?require('./armory'):Armory
 const Deep=node?require('./deep-battle'):DeepBattle,S=node?require('./save'):Save,P=node?require('./pact'):Pact
 const extra='collapse actions friends ticks attacks leaks watch over lit mist warning reverse lastDead'.split(' ')
 const fresh=()=>({version:13,crystals:0,best:0,wins:0,danger:1,highest:0,tech:[],found:[],seen:[],pure:[],lords:[],history:[],paid:[],volume:.32,effects:1})
 function snapshot(g){
  const s=S.snapshot(g)
  for(const k of extra)if(g[k]!=null)s[k]=structuredClone(g[k])
  return s
 }
 function resume(r,s,emit){
  const g=new Deep(r,emit)
  if(!s)return g
  s=structuredClone(s)
  for(const k of [...extra,...'ship ice mines rounds fleetCD state wave gold life kills clock uid spawn timer skill wireCD modified reactions tide second slots pools'.split(' ')])
   if(s[k]!=null)g[k]=s[k]
  for(const k of ['hero','mate','duo','voyage'])if(s[k])Object.assign(g[k],s[k])
  g.positionRaft();g.pads.forEach((p,i)=>p.sealed=s.seals[i])
  for(const k of ['opened','boons'])g[k]=new Set(s[k])
  if(s.wire)g.wire={...s.wire,a:g.pads[s.wire.a],b:g.pads[s.wire.b],caught:new Set(s.wire.caught)}
  const enemies=s.enemies.map(e=>({...e,route:e.lane==null?g.stage[e.route]:g.stage.lanes[e.lane]}))
  g.enemies=enemies.slice(0,s.count)
  g.shots=s.shots.map(v=>({...v,target:enemies[v.target],tower:[...g.slots,...s.reserve][v.tower]}))
  return g
 }
 function win(g){
  const r=g.r
  if(r.phase!=='battle'||g.state!=='won')return false
  if(!g.leaks)g.progress(2)
  if(r.node.type===1)g.progress(11)
  r.life=g.life;r.bank=Math.min(300,Math.floor(g.gold*.2))
  r.cash+=75+(g.item(8)?Math.min(90,Math.floor(g.gold/10)):0)
  r.pending+=(2+r.node.type)*(1+g.chapter+r.risk)
  r.boost=r.heroBoost=r.raid=r.armorRaid=false
  if(r.node.type===2)r.scout=false
  r.beacon=r.bearings=r.hatch=false
  delete r.waves;delete r.field
  r.phase='reward';r.reward=P.pool(r,3,r.node.type===2?3:undefined)
  return true
 }
 function settle(a,r,result){
  if(!r||!r.id||r.trial||!['lost','leave','win'].includes(result)||a.run&&a.run.id!==r.id||a.paid.includes(r.id)||r.phase==='done')return false
  if(result==='win'&&(r.path.length!==12||r.phase!=='exit'))return false
  if(result==='leave'&&(r.phase!=='exit'||![4,8].includes(r.path.length)))return false
  const gain=result==='lost'?Math.floor(r.pending/2):r.pending
  a.paid.push(r.id);r.phase='done';a.crystals+=gain
  a.best=Math.max(a.best,Math.ceil(r.path.length/4))
  if(result==='win'){
   a.wins++;a.highest=Math.max(a.highest,r.d)
   if(!a.bestTeam||a.highest===r.d)a.bestTeam={team:r.team,ship:r.fleet.active,bag:r.bag}
  }
  for(const k of ['found','seen','pure','lords']){
   const values=k==='pure'?Object.keys(r.curses).map(Number).filter(i=>!P.bad(r,i)):k==='lords'?Array.from({length:Math.floor((r.path.length-(result==='lost'?1:0))/4)},(_,i)=>i):r[k]||[]
   a[k]=[...new Set([...a[k],...values])]
  }
  a.history.unshift({seed:r.seed,d:r.d,gain,result,kills:r.kills,daily:r.daily})
  a.history.length=Math.min(100,a.history.length)
  a.run=null;return true
 }
 function decode(raw){
  const a=JSON.parse(JSON.stringify(raw),(k,v)=>{
   if(['__proto__','constructor','prototype'].includes(k)||typeof v==='string'&&/[<>&"'`]/.test(v))throw Error()
   return v
  })
  if(a.version!==13||!Array.isArray(a.paid)||!Number.isSafeInteger(a.crystals)||a.crystals<0)throw Error()
  const check=ok=>{if(!ok)throw Error('远征存档不完整')}
  const ids=(list,count)=>Array.isArray(list)&&list.every(i=>Number.isInteger(i)&&i>=0&&i<count)&&new Set(list).size===list.length
  check(ids(a.tech,8)&&ids(a.found,24)&&ids(a.pure,12)&&ids(a.seen,12)&&ids(a.lords,3))
  check(Array.isArray(a.history)&&a.paid.every(id=>typeof id==='string'&&id.length))
  check([a.volume,a.effects].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
  check(Number.isInteger(a.danger)&&a.danger>=1&&a.danger<=10)
  const r=a.run
  if(r){
   check(typeof r.id==='string'&&r.id.length&&typeof r.seed==='string'&&!r.trial)
   if(r.armory!==undefined){check(!r.daily);r.armory=equipment.decode(r.armory)}
   check(ids(r.team,4)&&[1,2].includes(r.team.length)&&ids(r.bag,24))
   check(Number.isInteger(r.d)&&r.d>=1&&r.d<=10&&Number.isSafeInteger(r.pending)&&r.pending>=0)
   check(['initial','map','prepare','event','battle','reward','exit'].includes(r.phase))
   check(ids(Object.keys(r.curses).map(Number),12)&&P.active(r).length<=3)
   check(Array.isArray(r.map)&&r.map.length===12&&r.map.every((layer,i)=>
    Array.isArray(layer)&&[2,3].includes(layer.length)&&layer.every(n=>
     Number.isInteger(n.type)&&n.type>=0&&n.type<10&&Array.isArray(n.next)&&
     n.next.every(j=>Number.isInteger(j)&&r.map[i+1]?.[j]))))
   check(Array.isArray(r.path)&&r.path.length<=12&&r.path.every((j,i)=>
    Number.isInteger(j)&&r.map[i][j]&&(!i||r.map[i-1][r.path[i-1]].next.includes(j))))
   check(r.phase!=='map'||r.path.length<12)
   if(['battle','prepare','reward','event','exit'].includes(r.phase))check(r.path.length)
   P.links(r)
   check(r.bag.length<=9)
   if(r.path.length)r.node=r.map[r.path.length-1][r.path.at(-1)]
   if(r.phase==='battle'){
    const s=r.field
    check(s&&r.waves?.length===4&&['ready','fight'].includes(s.state)&&s.slots.length===8)
    check(s.wave>=1&&s.wave<=4&&s.count>=0&&s.count<=s.enemies.length)
    const g=resume(structuredClone(r),s)
    check(g.enemies.every(e=>e.route&&Number.isFinite(e.hp+e.x+e.y+e.s)&&e.s>=0&&e.s<e.route.length))
    check(g.shots.every(v=>v.target?.route&&(v.from||v.tower)))
   }
   if(a.paid.includes(r.id))a.run=null
  }
  return a
 }
 return {fresh,snapshot,resume,win,settle,decode}
})()
if(typeof module!=='undefined')module.exports=Archive
