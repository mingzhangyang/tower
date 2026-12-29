// Run with node --test test.js. The tests advance the same 60 Hz simulation as the game.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,branches,reactions,newTower,waves,road,causeway,fork,bridgeEnd,onBridge,tidePeriod,surgeLock}=require('./battle');
function finishWave(game,skill=false){
  game.start();
  for(let i=0;i<60*120&&game.state==='fight';i++){
    if(skill&&game.enemies.some(e=>e.s>1050))game.surge();
    game.tick(1/60);
  }
  assert.notEqual(game.state,'fight');
}
test('tower economy and swapping',()=>{
  const g=new Battle();
  assert.equal(g.build(1,0),false);
  assert.equal(g.build(2,3),true);
  assert.equal(g.upgrade(2),false);
  g.move(1,2);
  assert.equal(g.slots[1].type,3);
  assert.equal(g.slots[2].type,0);
  assert.equal(g.wire,null);
  g.sell(1);
  assert.equal(g.gold,255);
  assert.equal(g.upgrade(2),true);
  assert.equal(g.gold,165);
});
test('a move during battle casts one cable, affected enemies are shocked once',()=>{
  const g=new Battle();
  g.start();g.move(1,0);
  g.spawnEnemy(5,1);
  const e=g.enemies[0],before=e.hp;
  Object.assign(e,{x:392,y:259.5,wet:1});
  g.intercept(1/60);g.intercept(1/60);
  assert.equal(before-e.hp,156);
  assert.ok(e.stun);
  const wire=g.wire;
  g.move(0,2);
  assert.equal(g.wire,wire);
  g.intercept(4);
  assert.equal(g.wire,null);
});
test('surge rewinds, cannot fire twice, and never pushes past spawn',()=>{
  const g=new Battle();
  g.start();
  for(let i=0;i<40;i++)g.tick(1/60);
  const e=g.enemies[0];
  assert.equal(g.surge(),true);
  assert.equal(g.surge(),false);
  for(let i=0;i<42;i++)g.tick(1/60);
  assert.ok(e.s<1&&e.s>=0&&e.wet>5);
});
test('unprotected island loses',()=>{
  const g=new Battle();
  g.sell(1);g.sell(4);
  for(let i=0;i<3&&g.life;i++)finishWave(g);
  assert.equal(g.state,'lost');
  assert.equal(g.life,0);
});
test('ten waves, three choices, final boss defeated',()=>{
  const g=new Battle();
  for(let i=1;i<=10;i++){
    assert.equal(g.wave,i);
    for(const [j,t] of [[2,3],[6,2],[0,2],[5,3],[3,0],[7,2]])g.build(j,t);
    for(const j of [2,6,1,5,0,3,7,4]){
      const tower=g.slots[j];
      if(tower?.level===1)g.upgrade(j);
      if(tower?.level===2)g.upgrade(j,j%3);
    }
    finishWave(g,true);
    if(i%3===0){
      assert.equal(g.state,'pick');
      assert.equal(new Set(g.choices).size,3);
      for(const id of g.choices)assert.ok(!g.boons.has(id));
      g.choose(g.choices[0]);
    }
  }
  assert.equal(g.state,'won');
  assert.equal(g.boons.size,3);
  assert.equal(g.kills,waves.reduce((n,[order])=>n+order.length,0));
});

function advance(g,frames){
  for(let i=0;i<frames;i++)g.tick(1/60);
}
function tideBattle(){
  const g=new Battle();
  g.sell(1);g.sell(4);
  g.start();
  return g;
}
test('the tide clock only runs in battle and carries one platform and its cable',()=>{
  const g=new Battle();
  const dockX=g.pads[2].x;
  advance(g,600);
  assert.equal(g.tide.left,6);
  g.start();
  advance(g,315);
  g.move(1,2);
  const tower=g.slots[2];
  advance(g,45);
  assert.equal(g.tide.high,true);
  assert.equal(g.tide.left,tidePeriod);
  advance(g,90);
  assert.equal(g.tide.level,1);
  assert.ok(g.pads[2].x<dockX);
  assert.equal(g.wire.b,g.pads[2]);
  assert.equal(g.slots[2],tower);
  assert.equal(new Battle().pads[2].x,dockX);
  advance(g,330);
  assert.equal(g.tide.high,false);
  advance(g,90);
  assert.equal(g.pads[2].x,dockX);
});
test('enemies commit at the fork, wade through high water and never teleport',()=>{
  const g=tideBattle();
  assert.ok(causeway.length<road.length-500);
  for(let i=1;i<causeway.length;i++){
    const a=causeway[i-1],b=causeway[i];
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<2);
  }
  advance(g,359);
  const crossing=g.enemies.find(e=>onBridge(e)&&e.s<bridgeEnd-80);
  assert.ok(crossing);
  const before=crossing.s;
  advance(g,1);
  assert.equal(crossing.route,causeway);
  assert.ok(Math.abs(crossing.s-before-crossing.speed*.65/60)<1e-6);
  assert.equal(crossing.wet,3);
  advance(g,120);
  assert.ok(g.enemies.some(e=>e.s>fork&&e.route===road));
  assert.ok(g.enemies.some(e=>e.s>bridgeEnd&&e.route===causeway));
});
test('surge closes the shortcut and pushed enemies choose again at the fork',()=>{
  const g=tideBattle();
  advance(g,235);
  const e=g.enemies[0];
  assert.equal(e.route,causeway);
  assert.ok(onBridge(e));
  assert.ok(g.surge());
  assert.equal(g.tide.high,true);
  assert.equal(g.tide.left,surgeLock);
  advance(g,42);
  assert.ok(e.s<fork);
  advance(g,110);
  assert.ok(e.s>fork);
  assert.equal(e.route,road);
  assert.ok(e.y<road[fork].y);
});
test('a surge never shortens high water and can rewind over the merge',()=>{
  const g=tideBattle();
  advance(g,363);
  const e=g.enemies[0];
  assert.ok(e.s>bridgeEnd);
  const time=g.tide.left;
  g.surge();
  assert.equal(g.tide.left,time);
  advance(g,42);
  assert.ok(onBridge(e));
  assert.equal(e.route,causeway);
});
test('towers favor the enemy closer to the lighthouse across different roads',()=>{
  const g=tideBattle();
  g.spawnEnemy(0,1);g.spawnEnemy(0,1);
  const [a,b]=g.enemies;
  Object.assign(a,{route:road,s:900},road[900]);
  Object.assign(b,{route:causeway,s:560},causeway[560]);
  g.build(1,0);
  g.upgrade(1);g.upgrade(1);
  advance(g,1);
  assert.equal(g.shots[0].target,b);
});

// A small group of durable, stationary targets at the bend.
function fixture(type,branch=null,count=1){
  const g=new Battle();
  g.sell(1);g.sell(4);g.gold=1000;
  g.build(1,type);
  if(branch!==null){g.upgrade(1);g.upgrade(1,branch)}
  for(let i=0;i<count;i++){
    g.spawnEnemy(0,100);
    const s=670-i*15;
    Object.assign(g.enemies[i],road[s],{s,speed:0});
  }
  const t=g.slots[1],st=g.stats(t);
  const fire=()=>g.fire(t,g.pads[1],st,g.enemies);
  const resolve=()=>g.shots.splice(0).forEach(s=>g.impact(s));
  return {g,t,st,fire,resolve,enemies:g.enemies};
}
test('all 12 evolutions are exclusive, paid once, movable and refundable',()=>{
  const names=new Set();
  branches.forEach((row,type)=>row.forEach((spec,i)=>{
    const {g,t}=fixture(type);
    assert.equal(g.upgrade(1,i),false);
    assert.ok(g.upgrade(1));
    const price=g.stats(t).price;
    assert.ok(!g.upgrade(1)&&!g.upgrade(1,-1)&&!g.upgrade(1,3));
    g.gold=price-1;
    assert.ok(!g.upgrade(1,i));
    assert.equal(t.level,2);
    g.gold++;
    assert.ok(g.upgrade(1,i));
    assert.equal(g.gold,0);
    assert.equal(g.stats(t).key,spec.key);
    names.add(g.stats(t).name);
    g.move(1,2);
    assert.equal(g.slots[2].branch,i);
    assert.ok(!g.upgrade(2,i));
    g.sell(2);
    assert.equal(g.gold,Math.floor(t.spent*.75));
    assert.ok(g.build(2,type));
    assert.equal(g.slots[2].branch,null);
  }));
  assert.equal(names.size,12);
});
test('ice, lightning and poison each react with a wet, marked target',()=>{
  const {g,enemies:[e]}=fixture(1);
  const ice=newTower(1);
  e.wet=3;
  g.freezePulse(ice,g.pads[1],g.stats(ice),[e]);
  assert.equal(e.frozen,1);
  g.freezePulse(ice,g.pads[1],g.stats(ice),[e]);
  assert.equal(g.reactions.freeze,1);
  e.ember=2;e.poison=2;e.venom=9;
  const initial=e.hp;
  g.shock(e,100);
  assert.equal(initial-e.hp,312);
  assert.equal(e.exposed,3);
  assert.equal(e.ember,0);
  assert.equal(e.stun,.5);
  assert.equal(g.reactions.conduct,1);
  assert.equal(g.reactions.overload,1);
  assert.equal(g.reactions.corrode,1);
  assert.equal(Object.keys(reactions).length,6);
});
test('shatter and ignition are separate blasts, consume poison and award one kill',()=>{
  const {g,fire,resolve,enemies:[a,b],st}=fixture(0,null,2);
  a.frozen=1;a.venom=30;a.poison=1;
  b.hp=5;
  const before=a.hp;
  fire();resolve();
  assert.equal(before-a.hp,st.dmg*1.75+48);
  assert.equal(g.kills,1);
  assert.equal(a.venom,0);
  assert.equal(a.poison,0);
  fire();resolve();
  assert.equal(g.reactions.shatter,1);
  assert.equal(g.reactions.ignite,1);
});
test('lava only stacks by maximum, salvo fires three shots, gravity gathers along the road',()=>{
  const lava=fixture(0,0);
  lava.fire();lava.fire();lava.resolve();lava.g.sell(1);
  const e=lava.enemies[0],hp=e.hp;
  lava.g.start();advance(lava.g,1);
  assert.ok(Math.abs(hp-e.hp-lava.st.dmg*.4/60)<1e-7);
  advance(lava.g,119);
  assert.equal(lava.g.pools.length,0);
  const salvo=fixture(0,1,3);
  salvo.fire();
  assert.equal(salvo.g.shots.length,3);
  assert.equal(new Set(salvo.g.shots.map(s=>s.target)).size,3);
  const gravity=fixture(0,2,2);
  const other=gravity.enemies[1],s=other.s;
  gravity.fire();gravity.resolve();
  assert.ok(other.s>s&&other.s<gravity.enemies[0].s);
  assert.equal(other.x,road[Math.floor(other.s)].x);
});
test('ice branches freeze on the third pulse, wet then freeze, or hit three targets twice',()=>{
  const glacier=fixture(1,0);
  glacier.fire();glacier.fire();
  assert.equal(glacier.enemies[0].frozen,0);
  glacier.fire();
  assert.equal(glacier.enemies[0].frozen,1.3);
  const tide=fixture(1,1);
  tide.fire();assert.equal(tide.enemies[0].wet,3);
  tide.fire();assert.equal(tide.enemies[0].frozen,1);
  const hail=fixture(1,2,4);
  hail.fire();
  assert.deepEqual(hail.enemies.map(e=>(e.max-e.hp)/hail.st.dmg),[2,2,2,1]);
});
test('poison branches execute, hit separate enemies or apply two layers in a radius',()=>{
  const hunter=fixture(2,0),e=hunter.enemies[0];
  e.hp=500;hunter.fire();hunter.resolve();
  assert.equal(e.hp,500-hunter.st.dmg*2);
  const volley=fixture(2,1,4);
  volley.fire();volley.resolve();
  assert.deepEqual(volley.enemies.map(e=>e.venom),[27,27,27,0]);
  const plague=fixture(2,2,4);
  plague.fire();plague.resolve();
  assert.deepEqual(plague.enemies.map(e=>e.venom),[54,54,54,54]);
});
test('lightning branches extend chains, amplify one lock or stun',()=>{
  const arc=fixture(3,0,7);
  arc.fire();
  assert.equal(arc.enemies.filter(e=>e.hp<e.max).length,6);
  const prism=fixture(3,1,2);
  for(let i=0;i<6;i++)prism.fire();
  assert.equal(prism.t.charge,4);
  assert.equal(prism.enemies[1].hp,prism.enemies[1].max);
  prism.enemies.reverse();
  prism.fire();assert.equal(prism.t.charge,0);
  const hammer=fixture(3,2,2);
  hammer.enemies[1].kind=5;hammer.fire();
  assert.equal(hammer.enemies[0].stun,.45);
  assert.equal(hammer.enemies[1].stun,.225);
});
test('storm gift improves the non-bouncing prism instead of adding jumps',()=>{
  const {g,t,st}=fixture(3,1);
  g.boons.add(3);
  assert.ok(Math.abs(g.stats(t).dmg-st.dmg*1.25)<1);
});
