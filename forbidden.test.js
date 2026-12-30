const assert=require('node:assert/strict'),F=require('./forbidden')
for(let s=0;s<1000;s++){
 const r=F.create('test'+s,1+s%10)
 assert.deepEqual(r,F.create('test'+s,r.d))
 r.map.forEach((layer,i)=>{
  assert.ok([2,3].includes(layer.length))
  layer.forEach((p,j)=>{
   assert.ok(!i||r.map[i-1].some(n=>n.next.includes(j)))
   assert.ok(i===11||p.next.length&&p.next.every(k=>r.map[i+1][k]))
   assert.ok(i%4===3?p.type===2:i%4===1?p.type>=3&&p.type<=9:p.type<=1)
   if(i%4===0)assert.ok(p.next.some(k=>[5,9].includes(r.map[i+1][k].type)))
  })
 })
}
console.log('1000 deterministic charts passed')
const P=require('./pact'),Deep=require('./deep-battle'),fleet=require('./fleet')
function fixture(){
 let r=F.create('test');F.enter(r,0);r.fleet=fleet.fresh();r.team=[0,1];return r
}
P.contracts.forEach((c,i)=>{
 let r=fixture();assert(P.sign(r,i));assert(P.bad(r,i))
 let g=new Deep(r);g.progress(i,c[4]);assert(!g.bad(i)&&g.pact(i))
})
P.combos.forEach(([,id,c],i)=>{
 let r=fixture();P.give(r,id);if(c>=0)P.sign(r,c);assert(r.links.includes(i))
})
console.log('pact transitions and pairings passed')
const D=require('./depths')
for(let i=0;i<20;i++)for(let j=0;j<3;j++){
 const r=fixture();D.arrive(Object.assign(r,{phase:'map'}),F.choices(r)[0]);r.node.event=i
 assert(D.story(r,j));assert(!D.story(r,j));assert.equal(D.tales[i].length,5)
}
{
 const r=fixture();r.phase='event';r.node={type:5,sold:[],goods:[1,4],refresh:2}
 assert(D.buy(r,0));assert(!D.buy(r,0));assert(D.refresh(r));assert(D.refresh(r));assert(!D.refresh(r))
 for(let i=12;i<15;i++)P.give(r,i)
 assert(D.forge(r,12,'merge'));assert.equal(r.bag.length,2)
 assert(D.forge(r,1,'break'));assert(!D.forge(r,1,'break'));assert(D.forge(r,r.bag[0],'upgrade'))
}
for(let i=0;i<12;i++){
 const r=fixture();r.path=Array(12).fill(0);r.node.type=2;P.sign(r,i)
 const g=new Deep(r);g.spawnEnemy(21,1);let observed
 g.emit=(name,e,n)=>{if(name==='absorb')observed=n}
 const b=g.boss;b.hp=b.max*.6;b.cd=0;g.lord(b,.01)
 assert.equal(b.phase,2);assert.equal(observed,i)
 b.hp=b.max*.3;b.cd=0;g.lord(b,.01);assert.equal(b.phase,3)
}
const A=require('./archive')
{
 const r=fixture();r.phase='battle';r.id='abc'
 const g=new Deep(r);g.build(3,3);g.start()
 for(let i=0;i<550;i++)g.tick(1/60)
 const h=A.resume(structuredClone(r),A.snapshot(g))
 for(let i=0;i<330;i++){h.tick(1/60);g.tick(1/60)}
 assert.deepEqual(A.snapshot(h),A.snapshot(g))
 const a=A.fresh();r.pending=17;const copy=structuredClone(r)
 assert(A.settle(a,r,'lost'));assert(!A.settle(a,copy,'lost'));assert.equal(a.crystals,8)
}
// Exercise actual attack, charge and expiry paths. Force rolls only in unit tests.
function rig(items=[],contracts=[]){
 const r=fixture()
 r.phase='battle'
 for(const i of items)assert(P.give(r,i))
 for(const i of contracts)assert(P.sign(r,i))
 const g=new Deep(r)
 g.start();g.timer=99;g.chance=()=>true;g.spawnEnemy(0,100)
 g.target=g.enemies[0]
 return g
}
function shoot(g){
 const t=g.slots[1]
 g.fire(t,g.pads[1],g.stats(t),[g.target])
}
{
 const plain=rig(),base=plain.stats(plain.slots[1])
 const g=rig([9],[0])
 assert.equal(g.life,19);assert.equal(g.stats(g.slots[1]).dmg,base.dmg*1.35)
 g.ticks=1799;g.r.kills=150;g.tick(1/60);assert.equal(g.life,20);assert(g.target.stun)
 const gold=rig([8],[1])
 assert(gold.cost(0)>plain.cost(0)&&gold.stats(gold.slots[1]).price>base.price)
 gold.damage(gold.target,1e6,'cannon');assert.equal(gold.gold,661)
 const cash=gold.r.cash;gold.state='won';assert(A.win(gold));assert.equal(gold.r.cash,cash+75+66);assert(!A.win(gold))
 const ice=rig([13],[2]);shoot(ice);assert(ice.shots[0].dmg===base.dmg*2&&ice.stats(ice.slots[1]).range<base.range)
 ice.damage(ice.target,1,'ice');assert(ice.target.frozen)
 const poison=rig([15],[3]);poison.spawnEnemy(1,1);poison.target.poison=1
 poison.damage(poison.target,1e5,'venom');assert(poison.toxin>2&&poison.enemies[1].poison&&poison.enemies[2].child)
 const thunder=rig([4],[4]);assert.equal(thunder.extraChain,2)
 thunder.spawnEnemy(1,4);thunder.react(thunder.target,'conduct')
 assert(thunder.enemies[1].stun);thunder.ticks=479;thunder.tick(1/60)
 assert(thunder.warning!=null);thunder.ticks=599;thunder.tick(1/60);assert(thunder.pads.some(p=>p.sealed))
 const phoenix=rig([2],[5]);phoenix.immobilize(phoenix.target,'frozen',1)
 assert(phoenix.chill>1&&phoenix.target.frozen===1.8)
 phoenix.damage(phoenix.target,1,'cannon');assert(phoenix.target.hp<phoenix.target.max-50)
 phoenix.life=0;phoenix.rescue();assert.equal(phoenix.life,8);phoenix.life=0;phoenix.rescue();assert.equal(phoenix.life,0)
 const dead=rig([5],[6]);dead.flagship();assert.equal(dead.friends.length,2)
 dead.damage(dead.target,1e6,'wave');assert(dead.enemies[1].revived);assert.equal(dead.friends.length,3)
 dead.chance=()=>false;dead.friends[0].left=.001;dead.tick(1/60);assert.equal(dead.friends.length,2)
 const mag=rig([3],[7]);shoot(mag);assert.equal(mag.shots.length,2);assert(mag.over>0)
 for(let i=0;i<8;i++)shoot(mag)
 assert(mag.slots[1].cd>1.6);assert(mag.stats(mag.slots[1]).delay<base.delay)
 const waves=rig([1,12,8],[8,1]);assert(waves.tideInterval<7)
 waves.skill=10;waves.setTide(!waves.tide.high,3)
 assert(waves.skill<10&&waves.target.hp<waves.target.max&&waves.gold>650)
 waves.skill=0;waves.surge();assert.equal(waves.actions.length,2)
 const souls=rig([17,7],[9]);souls.invoke(souls.hero);assert.equal(souls.friends.length,1)
 souls.emit('fallen',Object.assign(souls.hero,{down:8}));assert(souls.hero.down>8)
 souls.emit('duet');assert.equal(souls.actions.length,6)
 souls.actions.at(-1).at=0;souls.tick(1/60);assert(souls.target.hp<=souls.target.max-260)
 const sky=rig([18],[10]);assert(sky.flak&&sky.order.endsWith('HHHI'))
 sky.spawnEnemy(17,2);sky.enemies[1].hp=1;sky.flagship();assert(sky.enemies[1].hp<=0)
 const voidRun=rig([],[11]);assert.equal(P.grade(voidRun.r.bag[0]),3)
 const clock=rig([0]);clock.target.past=[50];clock.target.s=400;clock.target.hp=20
 clock.rewind();assert.equal(clock.target.s,50);assert.equal(clock.target.hp,20)
 clock.target.s=210;clock.rewind();assert.equal(clock.target.s,210)
 const whale=rig([6]);whale.ticks=839;whale.tick(1/60);assert(whale.target.push>0)
 const hole=rig([10]);hole.spawnEnemy(0,1);hole.enemies[1].s=150;hole.attacks=24;shoot(hole);assert(hole.enemies[1].s<150)
 const dice=fixture();P.give(dice,11);dice.phase='map';dice.path=[];D.arrive(dice,0);assert([0,1,2].includes(dice.die))
}
console.log('combat triggers passed')
