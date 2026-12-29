const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,bonds}=require('./battle');
const Save=require('./save');
const Fleet=require('./fleet');
const advance=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)};
function foe(g,s=195,hp=4000){
  g.spawnEnemy(0,1);
  return Object.assign(g.enemies.at(-1),g.stage.high[s],{s,hp,max:hp});
}
function pair(id){
  const g=new Battle();
  g.deploy(...bonds[id].ids);g.slots.fill(null);g.start();g.timer=50;
  return g;
}
for(const d of bonds)test(d.name+' · role reversal, active field, checkpoints and cooldown',()=>{
  const g=pair(d.id);
  const other=new Battle();
  assert.ok(other.deploy(...[...d.ids].reverse()));
  assert.equal(other.duo.id,d.id);
  assert.ok(other.hero.factor>other.mate.factor);
  assert.equal(g.deploy(1,2),false);
  const e=foe(g);foe(g,140);
  assert.equal(g.duo.cast(g),false);
  g.duo.energy=100;g.mate.down=1;
  assert.equal(g.duo.cast(g),false);
  g.mate.down=0;assert.ok(g.duo.cast(g));
  advance(g,20);
  assert.equal(g.duo.energy,0);
  if(d.id===0)assert.ok(e.wet&&e.stun);
  if(d.id===1)assert.ok(g.mate.barrier&&g.duo.haste(e)>1);
  if(d.id===2)assert.ok(e.stun);
  if(d.id===3)assert.ok(e.exposed&&e.slow&&e.ember);
  if(d.id===4)assert.ok(e.wet);
  if(d.id===5)assert.ok(e.brand);
  const saved=Save.snapshot(g),copy=Save.restore(saved);
  assert.deepEqual(Save.snapshot(copy),saved);
  advance(g,48);advance(copy,48);
  if(d.id===0)assert.ok(e.frozen&&e.push>0);
  assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
  advance(g,320);advance(copy,320);
  assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
  assert.equal(g.duo.field,null);
  g.duo.energy=100;
  assert.equal(g.duo.cast(g),false);
});
test('two guards, independent cooldowns, XP and revival, one relic counter',()=>{
  const g=pair(0);
  g.embark();g.voyage.owned=[11];
  Object.assign(g.mate,g.stage.high[252]);
  for(let i=0;i<3;i++)foe(g,252);
  advance(g,1);
  assert.equal(new Set(g.team.flatMap(h=>h.holding)).size,3);
  assert.ok(g.mate.cast(g));assert.equal(g.mate.cd,11.25);
  assert.ok(g.hero.cast(g));assert.equal(g.hero.cd,15);
  g.mate.hp=0;advance(g,1);
  assert.ok(g.mate.down&&!g.hero.down);
  for(const e of g.enemies)g.damage(e,1e5);
  assert.equal(g.kills,3);assert.equal(g.voyage.count,3);
  assert.deepEqual(g.team.map(h=>h.xp),[3,3]);
  advance(g,490);assert.equal(g.mate.hp,g.mate.max);
});
test('brand spreads once per victim, no feedback energy or double kill',()=>{
  const g=pair(5);
  for(const s of [80,205,330,455])foe(g,s,45);
  g.duo.energy=100;g.duo.cast(g);g.duo.step(g,1/60,[]);
  assert.equal(g.kills,4);assert.equal(g.duo.energy,0);
});
test('V10 snapshot stays solo, no second fleet payment, reject forged pairs',()=>{
  const b=Save.fresh();b.version=10;delete b.lineup;
  const g=new Battle();g.recruit(2);g.start();advance(g,125);
  b.fleet.tech=[4,1,2];b.fleet.levels[0]=4;
  b.last='isle';b.runs.isle=Save.snapshot(g);b.mastery[2]=123;
  const next=Save.decode(JSON.stringify(b));
  assert.deepEqual(next.fleet,b.fleet);assert.deepEqual(next.lineup,[2]);
  assert.deepEqual(next.runs.isle,b.runs.isle);
  const run=next.runs.isle=Save.snapshot(pair(0));
  run.duo.energy=101;assert.throws(()=>Save.decode(JSON.stringify(next)));
  run.duo.energy=50;run.mate.id=run.hero.id;assert.throws(()=>Save.decode(JSON.stringify(next)));
});
test('expedition, both islands and abyss earn energy with no injected charge',()=>{
  for(const map of ['expedition','abyss','caldera','isle']){
    const g=new Battle(undefined,map);
    g.deploy(0,1);g.fleet=Fleet.fresh();
    if(g.atSea)g.land(0);
    for(let i=0;i<2;i++){
      g.start();
      for(let j=0;j<3000&&g.state==='fight';j++){
        g.tick(1/60);
        if(g.enemies.length>=2)for(const h of g.team)h.cast(g);
      }
    }
    assert.equal(g.wave,3);assert.ok(g.life>0);assert.equal(g.duo.energy,100);
    for(const h of g.team)assert.ok(h.specialize(+!!h.second));
    const copy=Save.restore(Save.snapshot(g));
    if(copy.atSea)assert.ok(copy.land(2));
    assert.deepEqual(copy.team.map(h=>h.path),[0,1]);assert.equal(copy.duo.energy,100);
  }
});
test('carry both heroes into the star forge and apply fleet recharge once',()=>{
  const g=pair(3);g.state='won';g.wave=10;
  g.mate.xp=130;g.mate.specialize(1);
  const a=new Battle(undefined,'abyss');assert.ok(a.descend(g));
  assert.equal(a.mate.level,5);assert.equal(a.mate.path,1);
  a.fleet=Fleet.fresh();a.fleet.active=2;a.start();foe(a);
  a.mate.cd=15;assert.ok(a.flagship());assert.equal(a.mate.cd,7);
});
test('both heroes get mastery without accelerating unlocks or fleet income',()=>{
  const b=Save.fresh(),g=pair(1);
  g.wave=2;Save.award(b,g);
  assert.equal(b.pairedWaves,1);
  assert.deepEqual(b.mastery,[1,0,1,0]);assert.equal(b.fleet.xp,12);
  assert.deepEqual(Save.decode(JSON.stringify(b)),b);
});
test('energy burst cap, continuous recharge and tide healing',()=>{
  const g=pair(4);
  for(let i=0;i<20;i++)g.duo.gain(10);
  assert.equal(g.duo.energy,18);
  advance(g,60);g.duo.gain(100);
  assert.ok(Math.abs(g.duo.energy-28)<1e-6);
  for(const h of g.team)h.hp=1;
  g.setTide(true,5);assert.deepEqual(g.team.map(h=>h.hp),[25,25]);
});
