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
