// Each case plays an actual four-wave boss battle with no gold/life overrides.
const assert=require('node:assert/strict')
const F=require('./forbidden'),P=require('./pact'),Deep=require('./deep-battle')
const Fleet=require('./fleet'),A=require('./archive'),{bonds}=require('./battle')
const builds=new Set()
function simulate(i){
 const legendary=i%12,pact=Math.floor(i/12)%12,style=Math.floor(i/144)
 const chapter=(legendary+pact+style)%3,d=1+i%10
 const r=F.create('matrix-'+i,d)
 r.fleet=Fleet.fresh();r.fleet.active=(style+pact)%4
 r.team=style===6?[0]:bonds[style].ids
 r.path=Array(4*(chapter+1)).fill(0);r.node=r.map[r.path.length-1][0];r.phase='battle'
 P.give(r,legendary);P.give(r,12+(style+pact)%12);P.sign(r,pact)
 r.legacy=F.sample(r,'legacy',Array.from({length:12},(_,j)=>j),2)
 if(r.bag.includes(11))r.die=F.roll(r,'dice',3)
 const key=[legendary,pact,style].join('/')
 assert(!builds.has(key));builds.add(key)
 let g=new Deep(r)
 const queue=[[3,style%6],[6,2],[5,4],[2,5],[7,3],[0,(style+1)%4],
  ...[3,6,5,2,7,0,1,4].map(x=>[x]),...[3,6,5,2,7,0,1,4].map(x=>[x,0,(x+style)%3])]
 for(let k=0;k<24000&&!['won','lost'].includes(g.state);k++){
  if(k%30===0){
   while(queue.length){
    const [s,t,b]=queue[0]
    if(!(g.slots[s]?g.upgrade(s,b??null):g.build(s,t)))break
    queue.shift()
   }
   if(g.state==='ready')g.start()
   if(g.enemies.length>=4||g.boss){
    for(const h of g.team)h.cast(g)
    g.duo?.cast(g);g.flagship();g.surge()
    if(g.boss)g.rewind()
   }
   assert(Number.isFinite(g.gold+g.life)&&g.enemies.every(e=>Number.isFinite(e.hp+e.s+e.x+e.y)))
   assert(g.friends.length<=10)
  }
  g.tick(1/60)
  if(k===960)g=A.resume(r,A.snapshot(g))
 }
 assert(['won','lost'].includes(g.state),key)
 console.log([key,chapter,d,g.state,g.life,g.kills,g.leaks,Math.round(g.clock)].join(','))
}
for(let i=Number(process.argv[2]||0);i<1008;i+=Number(process.argv[3]||1))simulate(i)
