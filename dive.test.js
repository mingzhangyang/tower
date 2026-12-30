const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,War}=require('./battle');
const Save=require('./save');
const Fleet=require('./fleet');

function trial(...ids){
  const g=new Battle(undefined,'strait',22);
  g.fleet=Fleet.fresh();
  g.deploy(...ids);g.embark();g.start();g.tick(1/60);
  return g;
}
function advance(g,count){
  for(let i=0;i<count;i++)g.tick(1/60);
}
function reload(g){
  const book=Save.fresh();
  book.last='trial22';book.runs.trial22=Save.snapshot(g);
  book.fleet=g.fleet;
  const decoded=Save.decode(JSON.stringify(book));
  const h=Save.restore(decoded.runs.trial22);
  h.fleet=decoded.fleet;
  assert.deepEqual(Save.snapshot(h),Save.snapshot(g));
  return h;
}
test('deep water changes locks and speed, not the route',()=>{
  const g=trial(0),e=g.boss;
  assert.equal(e.z,-68);
  assert.equal(War.pace(g,e),1.5);
  for(const [type,key,can] of [[0,null,false],[4,null,false],[3,null,true],[5,'mine',false],
      [5,'sonar',true],[5,'pierce',true],[5,null,true]])
    assert.equal(War.eligible(e,{type},key),can);
  assert.ok(War.ping(g));assert.ok(!War.ping(g));
  assert.ok(War.eligible(e,{type:0}));
  assert.equal(War.pace(g,e),1);
  g.shock(e,1);
  assert.equal(e.reveal,4);
  const route=e.route;
  advance(g,310);assert.equal(e.z,-24);
  advance(g,180);assert.equal(e.z,0);
  advance(g,240);assert.equal(e.z,-68);
  assert.equal(e.route,route);
  assert.ok(War.ping(g));
});
test('switching views and reloading during homing fire preserve the next 12 seconds',()=>{
  const g=trial(0,1);
  for(let i=0;i<270&&!g.rounds.length;i++)g.tick(1/60);
  assert.ok(g.rounds.length);
  assert.ok(War.ping(g));
  g.dive.below=true;
  assert.ok(War.explore(g,1));
  let h=reload(g);
  assert.ok(!War.explore(h,1));
  for(let i=0;i<720;i++){
    if(i%12===0)h.dive.below=!h.dive.below;
    g.tick(1/60);h.tick(1/60);
    if(i===230||i===460)h=reload(h);
  }
  assert.deepEqual(Save.snapshot(h),Save.snapshot(g));
});
test('V15 strait saves default to surface, malformed dive data is rejected',()=>{
  const g=new Battle(undefined,'strait');g.deploy(0);g.start();g.tick(1/60);
  const s=Save.snapshot(g);delete s.dive;
  const h=Save.restore(s);
  assert.deepEqual(h.dive,{below:false,cooldown:0,used:[]});
  assert.ok(!War.ping(h));
  h.spawnEnemy(16,1);advance(h,1);assert.ok(h.enemies.at(-1).hidden);
  assert.ok(War.ping(h));assert.ok(!h.enemies.at(-1).hidden);
  for(const change of [s=>s.dive.used=[2,2],s=>s.dive.used=[3],s=>s.dive.below=1,
      s=>s.dive.cooldown=9,s=>s.enemies[0].z=0,s=>s.enemies[0].reveal=-1]){
    const bad=Save.snapshot(trial(0));change(bad);
    assert.throws(()=>Save.restore(bad));
  }
});
test('starter ship clears with one or two heroes, unattended defenses fall',()=>{
  for(const ids of [[0],[0,1],[2,3]]){
    const g=trial(...ids);
    assert.equal(g.fleet.active,0);
    assert.ok(!War.explore(g,0));
    g.dive.below=true;
    for(let n=1;n<6000&&g.state==='fight';n++){
      if(n%60===0&&g.boss){
        if(g.boss.hidden)War.ping(g);
        if([180,540,900].includes(n))assert.ok(War.explore(g,(n-180)/360));
        g.team.forEach(h=>h.cast(g));g.flagship();g.surge();g.duo?.cast(g);
      }
      g.tick(1/60);
    }
    assert.equal(g.state,'won');
    assert.deepEqual(g.dive.used,[0,1,2]);
    const b=Save.fresh();b.wins=[5,6,7,8,12,21];
    Save.award(b,g);
    assert.deepEqual(Save.decode(JSON.stringify(b)).wins,[5,6,7,8,12,21,22]);
  }
  const g=trial(0);advance(g,3000);assert.equal(g.state,'lost');
});
test('ruins are underwater only and shorter reveals cannot cancel their effects',()=>{
  const g=trial(0),e=g.boss;
  advance(g,180);
  assert.ok(!War.explore(g,0));
  g.dive.below=true;
  assert.ok(War.explore(g,0));
  assert.equal(e.frozen,3);
  assert.ok(War.explore(g,1));
  e.poison=1;
  g.shock(e,10);
  assert.equal(e.exposed,8);
  assert.equal(e.reveal,5);
  assert.ok(War.explore(g,2));
  const before=e.s;
  assert.equal(e.back,240);
  const h=reload(g);
  assert.ok(!War.explore(h,2));
  advance(h,45);
  assert.ok(Math.abs(h.boss.s-(before-240))<1e-6);
});
