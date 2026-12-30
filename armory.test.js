const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('./armory'),Save=require('./save'),Fleet=require('./fleet');
const {Battle}=require('./battle');
const Forbidden=require('./forbidden'),Deep=require('./deep-battle'),Archive=require('./archive');

function loadouts(set=0){
  const racks=A.fresh();
  for(const [id,r] of racks.entries()){
    const first=2*((id+set)%2);
    r.items=[0,1,0,1];r.slots=[first,first+1];r.path=first/2;
  }
  return racks;
}
function battle(map='isle',set=0,a=0,b=1){
  const g=new Battle(undefined,map);
  g.fleet=Fleet.fresh();g.armory=loadouts(set);
  assert.ok(g.deploy(a,b));return g;
}
function enemy(g,air=false){
  g.spawnEnemy(0,1);
  return Object.assign(g.enemies.at(-1),{hp:1000,max:1000,x:g.hero.x,y:g.hero.y,air,z:air?150:0});
}
test('forge, reroll, mix, unequip and evolve without double charging',()=>{
  const r=A.fresh()[0],f=Fleet.fresh();
  const change=(op,i)=>A.change(r,f,op,i,()=>0);
  assert.ok(!change('wear',0)&&!change('evolve',0));
  assert.ok(change('craft',0)&&!change('craft',0)&&change('wear',0));
  assert.equal(A.stats(r).power,17);
  assert.ok(change('roll',0));assert.equal(A.stats(r).range,20);
  assert.ok(change('evolve',1)&&change('evolve',0));
  assert.equal(f.crystal,1);assert.equal(f.sand,102);
  assert.ok(change('craft',3)&&change('wear',3));
  assert.equal(A.stats(r).set,-1);
  assert.ok(change('wear',0));assert.equal(A.stats(r).path,-1);
  f.sand=5;assert.ok(!change('craft',1)&&!change('roll',0));assert.equal(f.sand,5);
});
test('same pair attacks ground and high flyers differently',()=>{
  function hit(set,air){
    const g=battle('isle',set);g.start();
    const e=enemy(g,air);g.hero.step(g,1/60);
    return 1000-e.hp;
  }
  assert.ok(hit(0,false)>hit(1,false));
  assert.equal(hit(0,true),0);assert.ok(hit(1,true)>hit(1,false));
});
test('wide anchor pulls distant foes, sky anchor grounds high flyers',()=>{
  for(const set of [0,1]){
    const g=battle('isle',set);g.start();
    const air=enemy(g,true);
    assert.equal(g.hero.cast(g),!!set);
    if(set){
      assert.equal(air.low,6);
      assert.ok(g.mate.cast(g));g.mate.whirl(g,0);
      assert.equal(air.low,6);
    }
    else{
      enemy(g);const outer=enemy(g);outer.x+=215;
      assert.ok(g.hero.cast(g));assert.ok(outer.stun);
    }
  }
});
test('vortex, overdrive and assassination evolutions change cast behavior',()=>{
  for(const set of [0,1]){
    const g=battle('isle',set,1,2);g.start();enemy(g);
    assert.ok(g.hero.cast(g));g.hero.whirl(g,0);
    assert.equal(g.hero.zone.left,set?9:6);assert.equal(g.hero.zone.timer,set?.75:.5);
    Object.assign(g.mate,g.pads[1]);assert.ok(g.mate.cast(g));
    assert.equal(g.mate.boost,set?7:10);
    g.mate.split(g,g.pads[1],{dmg:100},[{},{}]);
    assert.equal(g.shots.at(-1).dmg,(set?85:50)*.62);
    const h=battle('isle',set,3,0);h.start();
    const one=enemy(h),two=enemy(h);one.hp=400;
    assert.ok(h.hero.cast(h));assert.equal(one.hp<=0,!!set);assert.equal(two.hp<1000,!set);
  }
});
test('swap roles, save mid-wave, cross islands and preserve the original loadout',()=>{
  let g=battle('expedition');g.deploy(1,0);g.second=true;
  assert.ok(g.land(0));g.start();
  for(let i=0;i<120;i++)g.tick(1/60);
  const book=Save.fresh();book.armory=loadouts(1);book.runs.expedition=Save.snapshot(g);
  const loaded=Save.decode(JSON.stringify(book));
  assert.deepEqual(loaded.armory,book.armory);
  g=Save.restore(loaded.runs.expedition);
  assert.equal(g.active.gear.set,0);assert.equal(g.hero.gear.set,1);
  for(let wave=1;wave<=2;wave++){
    if(wave===2)g.start();
    for(let j=0;j<4000&&g.state==='fight';j++)g.tick(1/60);
  }
  assert.ok(g.land(2));
  assert.deepEqual(g.team.map(h=>[h.id,h.gear.set]),[[1,1],[0,0]]);
  assert.equal(g.mate.range,143);
});
test('campaign carryover keeps both sets and evolution',()=>{
  const g=battle();g.state='won';g.wave=10;
  const next=new Battle(undefined,'abyss');assert.ok(next.descend(g));
  assert.deepEqual(next.team.map(h=>h.gear),g.team.map(h=>h.gear));
});
test('forbidden voyage snapshots preserve equipment, fixed modes ignore it',()=>{
  const r=Forbidden.create('gear');Forbidden.enter(r,0);
  Object.assign(r,{id:'gear',team:[0,1],fleet:Fleet.fresh(),armory:loadouts(),phase:'battle'});
  const g=new Deep(r);g.start();g.tick(1/60);r.field=Archive.snapshot(g);
  const copy=Archive.decode({...Archive.fresh(),run:r}).run;
  assert.deepEqual(Archive.resume(copy,copy.field).team.map(h=>h.gear.set),[0,1]);
  copy.pending=9;
  const ledger={...Archive.fresh(),run:copy};
  assert.ok(Archive.settle(ledger,copy,'lost'));
  assert.ok(!Archive.settle(ledger,r,'lost'));assert.equal(ledger.crystals,4);
  for(const mode of ['daily','trial']){
    const fixed=new Deep({...r,[mode]:true});
    assert.deepEqual(fixed.team.map(h=>h.gear.set),[-1,-1]);
  }
  assert.throws(()=>Archive.decode({...Archive.fresh(),run:{...r,daily:true}}));
});
test('legacy saves stay bare and malformed or unowned gear is rejected',()=>{
  const book=Save.fresh();
  assert.equal(Save.decode(JSON.stringify(book)).armory,undefined);
  for(const bad of [{slots:[1,0]},{items:[-1,-1,-1,-1]},{items:[3,0,1,0]},{path:2}]){
    book.armory=loadouts();Object.assign(book.armory[0],bad);
    assert.throws(()=>Save.decode(JSON.stringify(book)));
  }
});
test('strait air raid resumes with the same suppression, vortex and cooldowns',()=>{
  for(const set of [0,1]){
    const g=battle('strait',set);
    g.start();g.timer=60;g.ship.cd=60;g.slots.fill(null);
    g.spawnEnemy(18,10);
    const plane=g.enemies[0];
    assert.ok(plane.air);
    Object.assign(plane,plane.route[460],{s:460,z:118});
    assert.equal(g.hero.cast(g),set===1);
    assert.ok(g.mate.cast(g));
    for(let i=0;i<30;i++)g.tick(1/60);
    if(set===1)assert.ok(plane.low>5);
    const copy=Save.restore(Save.snapshot(g));copy.fleet=g.fleet;
    assert.deepEqual(copy.team.map(h=>h.gear),g.team.map(h=>h.gear));
    for(let i=0;i<180;i++){
      g.tick(1/60);copy.tick(1/60);
    }
    assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
  }
});
