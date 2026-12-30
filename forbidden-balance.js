const F=require('./forbidden'),D=require('./depths'),P=require('./pact'),A=require('./archive'),Deep=require('./deep-battle'),Fleet=require('./fleet')
const assert=require('node:assert/strict')
function run(style,d=1){
 const r=F.create('build'+style,d)
 r.team=[0,1];r.fleet=Fleet.fresh();r.id=r.seed
 P.give(r,[4,1,2,10,5,7,6,8][style]);P.sign(r,[4,5,0,3,6,9,10,1][style])
 let time=0,leaks=0,peak=0
 for(let i=0;i<12;i++){
  assert(D.arrive(r,F.choices(r)[0]))
  if(r.phase==='event'){
   if(r.node.type===5)D.buy(r,0)
   r.phase='map';continue
  }
  r.phase='battle'
  const g=new Deep(r)
  const tower=[3,1,0,2,3,2,4,3][style]
  const actions=[[3,tower],[6,3],[5,4],[0,2],[7,3],[2,5],[3],[6],[0],[1],[4],[7],[2],[5],[3,0,1],[6,0,1],[7,0,0],[5,0,1],[0,0,1],[1,0,0],[4,0,0],[2,0,0]]
  for(let k=0;k<18000&&!['won','lost'].includes(g.state);k++){
   if(k%30===0){
    while(actions.length){
     const [s,t,b]=actions[0]
     if(!(g.slots[s]?g.upgrade(s,b??null):g.build(s,t)))break
     actions.shift()
    }
    if(g.state==='ready')g.start()
    if(g.enemies.length>=4||g.boss){
     for(const h of g.team)h.cast(g)
     g.duo.cast(g);g.flagship();g.surge()
    }
   }
   g.tick(1/60);peak=Math.max(peak,g.enemies.length)
  }
  leaks+=g.leaks;time+=g.clock
  if(g.state==='lost')break
  if(g.state!=="won")console.log(i,g.wave,g.state,g.clock,g.spawn,g.order,g.enemies.map(e=>[e.s,e.hp,e.kind,e.x,e.y,e.stun,e.push]))
  assert(A.win(g))
  P.give(r,r.reward[0]);r.phase=i===11?'exit':'map'
 }
 console.log({style,d,time:Math.round(time),nodes:r.path.length,win:r.phase==='exit',leaks,peak,kills:r.kills})
}
for(let i=0;i<8;i++)run(i)
run(1,10)
