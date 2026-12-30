const assert=require('node:assert/strict'),{test}=require('node:test')
const F=require('./forbidden'),P=require('./pact'),D=require('./depths')
const A=require('./archive'),Deep=require('./deep-battle'),Fleet=require('./fleet')
function setup(seed='海雾'){
 return Object.assign(F.create(seed),{id:seed,fleet:Fleet.fresh(),team:[0,1]})
}
test('10,000 repeatable charts, connected boundaries, independent random streams',()=>{
 const events=new Set(),maps=new Set()
 for(let i=0;i<10000;i++){
  const seed='潮'+Math.imul(2654435761,i).toString(36)
  const r=F.create(seed,1+i%10),b=F.create(seed,r.d)
  assert.deepEqual(r,b)
  F.roll(b,'shop',200);assert.equal(F.roll(r,'army',500),F.roll(b,'army',500))
  r.map.forEach((layer,z)=>{
   const reachable=new Set()
   for(const n of layer){
    maps.add(n.type)
    if([3,4,6,7,8].includes(n.type))events.add(n.event)
    if(z<11)assert(n.next.length)
    for(const j of n.next){assert(r.map[z+1][j]);reachable.add(j)}
    if(z%4===0)assert(n.next.some(j=>[5,9].includes(r.map[z+1][j].type)))
    if(z%4===3)assert.equal(n.type,2)
   }
   assert.equal(reachable.size,r.map[z+1]?.length||0)
  })
 }
 assert.equal(events.size,20);assert.equal(maps.size,10)
})
function fixture(c){
 const r=setup()
 for(let z=0;z<4*(c+1);z++){r.phase='map';assert(D.arrive(r,F.choices(r)[0]))}
 r.phase='battle'
 return r
}
for(let i=0;i<12;i++)test(P.contracts[i][0]+' / '+P.relics[i][0]+' / '+P.combos[i][0],()=>{
 const r=fixture(2),[,item,pact]=P.combos[i]
 assert(P.give(r,item))
 if(pact>=0)assert(P.sign(r,pact))
 assert(r.links.includes(i))
 if(!P.has(r,i))assert(P.sign(r,i))
 if(!r.bag.includes(i))assert(P.give(r,i))
 assert(!P.give(r,i));assert.equal(P.grade(i),3)
 const g=new Deep(r)
 g.start();g.spawnEnemy(21,1)
 const e=g.boss
 e.hp=e.max*.55;e.cd=1.5;e.turn=P.active(r).indexOf(i)
 g.lord(e,1/60)
 assert.equal(e.intent,i);assert(e.channel)
 g.counter((P.counter[i]+1)%3);assert(!e.countered)
 const before=e.hp
 g.counter(P.counter[i]);assert(e.countered&&e.hp<before)
 e.cd=0;g.lord(e,1/60);assert(e.stun&&!e.channel)
 g.progress(i,999);assert(!P.bad(r,i))
 e.cd=1.4;g.lord(e,1/60);assert.notEqual(e.intent,i)
})
test('all 60 branches survive serialization and resolve once, plus four hidden endings',()=>{
 for(let e=0;e<20;e++)for(let i=0;i<3;i++){
  let r=setup()
  D.arrive(r,0);r.phase='map';D.arrive(r,F.choices(r)[0])
  r.node.event=e;r.node.type=7;assert(D.story(r,i));assert(!D.story(r,i))
  r=A.decode({...A.fresh(),run:r}).run
  for(let k=2;k<7;k++){r.phase='map';D.arrive(r,F.choices(r)[0])}
  assert.equal(r.log.length,1);assert(r.log[0].includes(D.consequence(e,i)))
 }
 for(const code of ['000','111','222','012']){
  const r=setup()
  for(let z=0;z<12;z++){
   r.phase='map';D.arrive(r,F.choices(r)[0])
   if(z%4===1){r.node.type=7;assert(D.story(r,+code[Math.floor(z/4)]))}
  }
  assert(r.secret);assert.equal(r.log.length,3)
 }
})
test('three independent theaters and JSON checkpoints under heavy procs',()=>{
 const geometries=new Set()
 for(let c=0;c<3;c++){
  const r=fixture(c)
  for(const i of [0,1,3,4,5,7,12,15,16])P.give(r,i)
  for(const i of [3,6,8])P.sign(r,i)
  const g=new Deep(r)
  for(const lane of g.stage.lanes)geometries.add(JSON.stringify(lane))
  g.start();g.build(3,3)
  for(let k=0;k<80;k++)g.spawnEnemy([13,15,17,18,2,0][k%6],9)
  g.spawnEnemy(21,1);g.boss.hp*=.28
  for(let k=0;k<160;k++)g.tick(1/60)
  g.surge();g.flagship();g.move(3,1)
  r.field=A.snapshot(g)
  const a=A.decode(JSON.parse(JSON.stringify({...A.fresh(),run:r})))
  const h=A.resume(a.run,a.run.field)
  const keep=JSON.stringify(a.run.field)
  for(let k=0;k<300;k++){g.tick(1/60);h.tick(1/60)}
  assert.equal(JSON.stringify(a.run.field),keep)
  assert.deepEqual(A.snapshot(h),A.snapshot(g));assert.deepEqual(h.r.rng,g.r.rng)
  const bad=structuredClone(a);bad.run.field.enemies[0].lane=100;assert.throws(()=>A.decode(bad))
 }
 assert.equal(geometries.size,18)
})
test('ledger survives history truncation and invalid outcomes',()=>{
 const a=A.fresh()
 for(let i=0;i<110;i++){
  const r=a.run=setup(String(i));r.pending=3
  assert(!A.settle(a,r,'win'));assert(!A.settle(a,r,'typo'))
  assert(A.settle(a,r,'lost'))
 }
 assert.equal(a.history.length,100);assert.equal(a.crystals,110)
 assert(!A.settle(a,setup('0'),'lost'))
})
test('auxiliary relics 12–23 apply actual modifiers and summons',()=>{
 const r=fixture(0),base=new Deep(r)
 const stats=(g,type)=>g.stats(require('./battle').newTower(type))
 for(let i=12;i<24;i++){
  const r=fixture(0);r.life=15;P.give(r,i)
  const g=new Deep(r);g.start();g.spawnEnemy(0,100)
  const e=g.enemies[0],gold=g.gold
  switch(i){
   case 12:assert.equal(g.extraChain,1);break
   case 13:case 14:assert.equal(stats(g,14-i).dmg,stats(base,14-i).dmg*1.3);break
   case 15:assert.equal(g.toxin,1.4);break
   case 16:g.kills=9;g.damage(e,1e8,'bolt');assert.equal(g.friends.length,1);break
   case 17:g.hero.cd=10;g.invoke(g.hero);assert.equal(g.hero.cd,8);break
   case 18:g.flagship();assert.equal(g.fleetCD,21);break
   case 19:g.damage(e,1e8,'bolt');assert.equal(g.gold,gold+e.pay+3);break
   case 20:assert.equal(g.life,17);break
   case 21:assert.equal(stats(g,3).range,stats(base,3).range*1.12);break
   case 22:g.damage(e,1,'cannon');assert.equal(e.ember,3);break
   case 23:for(const t of [4,5])assert.equal(stats(g,t).dmg,stats(base,t).dmg*1.4)
  }
 }
})
test('each tale has one signature decision, and the three dice faces affect distinct stats',()=>{
 for(let i=0;i<20;i++)assert.equal([0,1,2].filter(x=>D.hint(i,x)).length,1)
 const r=fixture(0);P.give(r,11)
 const g=new Deep(r),t=g.slots[1],b=g.stats(t)
 r.die=0;assert.equal(g.stats(t).dmg,b.dmg*1.4)
 r.die=1;assert.equal(g.stats(t).range,b.range*1.4)
 r.die=2;assert.equal(g.stats(t).delay,b.delay/1.5)
})
