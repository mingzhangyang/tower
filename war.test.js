const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,War,branches,newTower,bonds}=require('./battle');
const Save=require('./save');
const Fleet=require('./fleet');
const run=(g,n)=>{for(let i=0;i<n&&g.state==='fight';i++)g.tick(1/60)};
function sea(){
  const g=new Battle(undefined,'strait');
  g.deploy(0,1);g.start();g.timer=120;g.slots.fill(null);
  g.ship.cd=120;
  return g;
}
function unit(g,k,s=480){
  g.spawnEnemy(k,1);
  const e=g.enemies.at(-1);
  return Object.assign(e,e.route[s],{s});
}
function roundtrip(g){
  const copy=Save.restore(Save.snapshot(g));
  copy.fleet=g.fleet;
  assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
  return copy;
}
test('V11 paired campaign and persistent assets migrate once',()=>{
  const b=Save.fresh(),g=new Battle();
  g.deploy(1,0);g.embark();b.runs.isle=Save.snapshot(g);
  delete b.runs.isle.rounds;delete b.runs.isle.mines;
  b.version=11;b.last='isle';delete b.records.strait;
  b.lineup=[1,0];b.medals[5]=3;b.fleet.levels[1]=4;b.fleet.tech[0]=8;
  b.mastery=[23,19,0,0];b.pairedWaves=19;b.records.isle={wave:10,life:14};
  const v=Save.decode(JSON.stringify(b));
  for(const k of ['mastery','pairedWaves','lineup','medals','fleet'])assert.deepEqual(v[k],b[k]);
  assert.deepEqual(v.records.isle,b.records.isle);
  assert.deepEqual(Save.decode(JSON.stringify(v)),v);
  assert.equal(v.version,12);
});
test('fast boats, landings and submerged detection use the simulation clock',()=>{
  const g=sea(),speed=unit(g,13),ship=unit(g,14,5),sub=unit(g,16);
  run(g,30);const normal=speed.s-480;
  assert.ok(sub.hidden);
  g.setTide(true,6);assert.ok(!sub.hidden);
  run(g,30);assert.ok(speed.s>480+normal*2.4);
  g.damage(ship,999,'cannon');run(g,450);
  assert.ok(!g.enemies.some(e=>e.kind<13));
  const h=sea();unit(h,14);run(h,60);
  assert.ok(h.enemies[0].unload>0);
  const restored=roundtrip(h);
  run(h,35);run(restored,35);
  assert.deepEqual(Save.snapshot(restored),Save.snapshot(h));
  assert.equal(h.enemies.filter(e=>e.kind<13).length,3);
});
test('ironclad, balloon and griffin warn before sealing a socket',()=>{
  for(const k of [15,18,19]){
    const g=sea(),e=unit(g,k);
    g.slots.fill(null);g.slots[3]=newTower(0);g.slots[3].cd=200;
    Object.assign(g.pads[3],e.route[480]);e.cd=.01;
    run(g,1);assert.ok(e.warn>1);run(g,80);
    assert.ok(g.pads[3].sealed>0);
  }
});
test('airship shield breaks, followed by descent and destruction',()=>{
  const g=sea(),e=unit(g,20);
  g.damage(e,e.shield,'cannon');assert.equal(e.hp,e.max);
  run(g,90);assert.ok(e.z>0&&e.z<90);
  run(g,170);assert.equal(g.kills,1);
});
for(const type of [4,5])for(const branch of [null,0,1,2]){
  const spec=branches[type][branch];
  test('live firing and checkpoint '+(spec?.name||type),()=>{
    const g=sea(),e=unit(g,type===4?17:13);
    const t=g.slots[0]=newTower(type);
    if(spec)Object.assign(t,{level:3,branch});
    e.hp=e.max=5000;
    const p=g.pads[0];
    const st=g.stats(t);
    g.fire(t,p,st,[e]);
    const other=roundtrip(g);
    run(g,80);run(other,80);
    assert.deepEqual(Save.snapshot(g),Save.snapshot(other));
    assert.ok(e.hp<5000);
    if(spec?.key==='magnet')assert.ok(e.z<38);
    if(spec?.key==='sonar')assert.ok(e.exposed);
  });
}
test('all priority modes fall back to a legal target',()=>{
  for(let priority=0;priority<=5;priority++){
    const g=sea(),e=unit(g,13,360),t=g.slots[1]=newTower(0);
    t.priority=priority;run(g,40);assert.ok(e.hp<e.max);
  }
});
test('all bonds preserve their air or sea origin through a reload',()=>{
  for(const b of bonds){
    const g=new Battle(undefined,'strait');g.deploy(...b.ids);
    g.start();g.timer=100;unit(g,13);unit(g,17);
    g.duo.energy=100;assert.ok(g.duo.cast(g));
    const h=roundtrip(g);run(g,100);run(h,100);
    assert.deepEqual(Save.snapshot(g),Save.snapshot(h));
  }
});
test('Ark gun destruction skips bombardment and engines control final speed',()=>{
  const g=sea(),e=unit(g,21);
  g.slots[0]=newTower(4);e.cd=0;
  g.damage(e,e.parts[0]+1,'cannon');
  run(g,1);assert.equal(e.warn,0);assert.equal(e.parts[0],0);
  e.cd=0;run(g,1);assert.ok(e.warn>0);
  e.hp=.69*e.max;run(g,120);assert.ok(e.air&&e.z>80);
  assert.ok(g.enemies.some(v=>v.escort));
  e.hp=.34*e.max;run(g,1);const pace=War.pace(g,e);
  assert.equal(e.phase,3);g.damage(e,e.parts[2]+1,'cannon');
  assert.ok(War.pace(g,e)<pace);
  const h=roundtrip(g);run(g,60);run(h,60);
  assert.deepEqual(Save.snapshot(g),Save.snapshot(h));
});
test('Ark trial is winnable and undefended beacon falls',()=>{
  for(const defend of [true,false]){
    const phases=[];
    const g=new Battle((name,e)=>{if(name==='phase')phases.push(e.phase)},'strait',21);
    g.deploy(0,1);g.fleet=Fleet.fresh();
    if(!defend)g.slots.fill(null);
    g.start();
    for(let j=0;j<5500&&g.state==='fight';j++){
      g.tick(1/60);
      if(defend&&g.enemies.length>4&&j>400){
        g.surge();g.flagship();for(const h of g.team)h.cast(g);g.duo.cast(g);
      }
    }
    if(defend)assert.deepEqual(phases,[2,3]);
    assert.equal(g.state,defend?'won':'lost');
  }
});
test('full ten-wave campaign, all eight types, sky pursuit only on strait carry',t=>{
  // Reproduce the 1, 0, 2 boon draw where the Ark outlives its escort.
  let seed=4;
  t.mock.method(Math,'random',()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
  const g=new Battle(undefined,'strait'),seen=new Set();
  g.fleet=Fleet.fresh();g.deploy(0,1);
  for(let wave=1;wave<=10;wave++){
    for(const [i,t] of [[2,5],[3,4],[5,3],[7,2],[0,2],[6,4]])if(!g.slots[i])g.build(i,t);
    for(const [i,b] of [[2,0],[3,0],[5,1],[7,0],[4,2],[1,1],[0,1],[6,1]]){
      if(g.slots[i])g.upgrade(i,g.slots[i].level===2?b:null);
    }
    g.start();
    for(let i=0;i<5000&&g.state==='fight';i++){
      g.tick(1/60);
      for(const e of g.enemies)seen.add(e.kind);
      if((g.boss||g.enemies.length>4)&&i>400){
        g.surge();g.flagship();for(const h of g.team)h.cast(g);g.duo.cast(g);
      }
    }
    if(g.state==='pick')g.choose(g.choices.find(i=>i!==6)??g.choices[0]);
    assert.equal(g.state,wave===10?'won':'ready');
  }
  for(let k=13;k<=21;k++)assert.ok(seen.has(k));
  const a=new Battle(undefined,'abyss');
  assert.ok(a.descend(g));
  a.start();run(a,190);assert.ok(a.enemies.some(e=>e.air));
  assert.ok(!a.enemies.some(e=>War.sea(e)));
  roundtrip(a);
});
test('flagship can be disabled and repairs without spending persistent resources',()=>{
  for(let i=0;i<4;i++){
    const g=sea();g.fleet=Fleet.fresh();g.fleet.active=i;
    const before=JSON.stringify(g.fleet);
    g.ship.shield=12;g.ship.cd=0;
    const e=unit(g,15,790);e.cd=0;
    run(g,1);assert.ok(g.ship.repair>0);assert.ok(g.rounds.length);
    e.cd=20;const h=roundtrip(g);run(h,245);
    assert.equal(h.ship.shield,100);assert.equal(JSON.stringify(h.fleet),before);
  }
});
