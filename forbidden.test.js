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
