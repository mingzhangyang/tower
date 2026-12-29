// Run with node --test test.js. The tests advance the same 60 Hz simulation as the game.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,abyssWave,bossAt,bossKind,stages,trials,mountFrame,muzzle,mountIndex,branches,reactions,newTower,waves,road,causeway,fork,bridgeEnd,onBridge,tidePeriod,surgeLock}=require('./battle');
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

test('all gun and bow atlases use the same projected angle for the shot and the weapon',()=>{
  const frames=new Set(),atlases=new Set();
  for(const type of [0,2])for(const branch of [null,0,1,2]){
    const {g,t,fire,enemies:[e]}=fixture(type,branch);
    const p=g.pads[1];
    if(type===2&&branch===2){assert.equal(mountIndex(t),-1);continue}
    atlases.add(mountIndex(t));
    for(let i=-16;i<16;i++){
      const a=i*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a);
      e.x=p.x+130*dx;e.y=p.y+130*.76*dy;
      fire();
      const frame=mountFrame(t),s=g.shots.shift();
      assert.equal(frame,(i+32)%32);frames.add(frame);
      assert.deepEqual(s.from,muzzle(t,p));
      if(Math.abs(dx)>.4)assert.equal(Math.sign(s.from.x-p.x),Math.sign(dx));
      g.shots=[];
    }
  }
  assert.equal(frames.size,32);assert.equal(atlases.size,7);
});
test('salvo muzzle flashes follow the three releases even after moving the tower',()=>{
  const {g,t,fire}=fixture(0,1,3),events=[];
  g.emit=(name,p,type,data)=>{if(name==='fire')events.push({p,port:data.port,clock:g.clock})};
  g.start();g.timer=10;fire();
  assert.equal(events.length,1);
  assert.deepEqual(events[0].p,muzzle(t,g.pads[1],0));
  g.move(1,2);
  advance(g,5);
  assert.equal(events.length,1);
  advance(g,1);
  assert.deepEqual(events[1].p,muzzle(t,g.pads[2],1));
  advance(g,5);
  assert.deepEqual(events[2].p,muzzle(t,g.pads[2],2));
  assert.deepEqual(events.map(e=>e.port),[0,1,2]);
  assert.deepEqual(events.map(e=>Math.round(e.clock*60)),[0,6,11]);
});
test('direct hits report actual HP lost, including vulnerability and overkill, exactly once',()=>{
  const g=new Battle(),events=[];
  g.emit=(name,p,amount,detail)=>events.push([name,amount,detail?.source]);
  g.spawnEnemy(0,1);
  const e=g.enemies[0];
  e.exposed=1;
  g.shock(e,50);g.shock(e,100);g.shock(e,100);
  assert.deepEqual(events,[['hit',60,'shock'],['hit',32,'shock'],['kill',undefined,undefined]]);
  assert.equal(g.kills,1);
});
test('poison and lava continue doing damage without retriggering an impact each tick',()=>{
  const {g,enemies:[e],fire,resolve}=fixture(2);
  const events=[];
  g.emit=name=>events.push(name);
  fire();resolve();
  assert.ok(e.flash);
  const before=e.hp;
  g.sell(1);g.start();g.timer=10;
  g.pools.push({x:e.x,y:e.y,radius:100,dps:21,left:2});
  advance(g,30);
  assert.equal(e.flash,0);
  assert.ok(Math.abs(e.hp-before+15)<1e-6);
  assert.equal(events.filter(name=>name==='hit').length,1);
});

function calderaFight(kind){
  const g=new Battle(()=>{},'caldera');
  g.slots.fill(null);
  g.start();g.timer=200;
  g.spawnEnemy(kind,1);
  return [g,g.enemies[0]];
}
test('caldera routes separate, keep their own progress, then share the beacon',()=>{
  const [g,e]=calderaFight(0),{high,low,fork}=g.stage;
  assert.notEqual(low,high);
  assert.equal(low[fork-1],high[fork-1]);
  assert.equal(low.at(-1),high.at(-1));
  assert.notEqual(low[fork+270],high[fork+270]);
  e.s=fork-1;
  advance(g,1);assert.equal(e.route,low);
  g.setTide(true,7);advance(g,90);
  assert.equal(e.route,low);assert.equal(e.wet,0);
  assert.equal(g.pads[2].y,g.stage.raftHigh.y);
  assert.equal(g.remaining(e),low.length-e.s);
  assert.ok(g.surge());advance(g,42);
  assert.ok(e.s<fork);
  advance(g,100);assert.equal(e.route,high);
  assert.ok(e.y<high[fork].y);
  assert.deepEqual([stages.isle.pads[2].x,stages.isle.pads[2].y],[465,622]);
});
test('spring and volcanic vent trigger conduct and overload on their respective lanes',()=>{
  for(const high of [true,false]){
    const [g,e]=calderaFight(0);
    g.setTide(high,7);
    const vent=g.stage.vents.find(v=>v.path===g.route);
    Object.assign(e,{route:g.route,s:vent.s-1});
    advance(g,1);
    assert.equal(e[vent.status],3);
    const hp=e.hp;
    g.shock(e,10);
    assert.equal(hp-e.hp,high?20:13);
    assert.equal(g.reactions[high?'conduct':'overload'],1);
    if(!high){advance(g,2);assert.equal(e.ember,0)}
  }
});
test('whale telegraphs its dash, is wet during windup, and can be interrupted three ways',()=>{
  for(const stop of ['none','ice','wire','surge']){
    const [g,e]=calderaFight(6);
    e.nextCast=0;advance(g,1);
    assert.ok(e.cast&&e.wet>0);
    if(stop==='ice'){
      const tower=newTower(1);
      g.fire(tower,g.pads[1],g.stats(tower),[e]);
      assert.equal(g.reactions.freeze,1);
    }
    if(stop==='wire'){
      g.wire={a:{x:e.x-30,y:e.y},b:{x:e.x+30,y:e.y},left:4,caught:new Set()};
      g.intercept(1/60);
    }
    if(stop==='surge')assert.ok(g.surge());
    if(stop==='none'){
      advance(g,108);assert.ok(e.dash>0);
      const s=e.s;advance(g,30);assert.ok(e.s-s>e.speed);
    }else{
      advance(g,1);
      assert.ok(e.stun>1);
      advance(g,110);assert.equal(e.dash,0);
    }
    assert.equal(e.cast,null);
  }
});
test('dry crab armor breaks in water and is permanently shed at half health',()=>{
  const [g,e]=calderaFight(7);
  g.damage(e,100,'venom');
  assert.equal(e.max-e.hp,68);
  e.wet=1;g.damage(e,100,'venom');
  assert.equal(e.max-e.hp,168);
  g.damage(e,e.hp-e.max*.5,'venom');
  assert.ok(e.rage);e.wet=0;
  g.damage(e,100,'venom');assert.equal(e.hp,e.max*.5-100);
  for(const i of [0,1,2])g.slots[i]=newTower(0);
  e.nextCast=0;advance(g,1);
  assert.equal(new Set(e.cast.pads).size,2);
  assert.ok(g.surge());assert.equal(e.cast,null);
  advance(g,139);
  assert.ok(g.pads.every(p=>!p.sealed));
});
test('meteor locks a socket, so moving out dodges it and moving in suspends fire until expiry',()=>{
  const [g,e]=calderaFight(7);
  e.s=170;e.speed=0;e.nextCast=0;g.slots[1]=newTower(0);
  advance(g,1);assert.deepEqual(e.cast.pads,[1]);
  g.move(1,7);
  advance(g,138);
  assert.equal(g.pads[1].sealed,3.5);
  assert.equal(g.pads[7].sealed,0);
  g.move(7,1);
  const t=g.slots[1];
  const before=t.attacks;
  t.cd=0;
  advance(g,209);
  assert.equal(t.attacks,before);
  advance(g,1);
  assert.equal(g.pads[1].sealed,0);
  assert.equal(t.attacks,before+1);
});
test('trials use the right boss wave and end immediately after it, with a winnable loadout',()=>{
  for(const k of [5,6,7]){
    const g=new Battle(()=>{},'isle',k);
    assert.equal(g.stage.id,trials[k].map);
    assert.equal(g.wave,trials[k].wave);
    assert.ok(g.order.includes(k));
    if(k===5){g.build(6,3);g.upgrade(6);g.upgrade(6,1)}
    if(k===6)g.build(0,2);
    if(k===7){g.build(5,2);g.upgrade(5);g.upgrade(5,0)}
    g.start();
    for(let j=0;j<6000&&g.state==='fight';j++){
      if(g.boss?.cast&&g.boss.cast.left<1.5)g.surge();
      g.tick(1/60);
    }
    assert.equal(g.state,'won');
    assert.equal(g.kills,g.order.length);
    assert.ok(g.pads.every(p=>!p.sealed));
  }
});
test('a whale breach loses a trial, but only costs 12 life in the campaign',()=>{
  for(const trial of [0,6]){
    const g=new Battle(()=>{},'caldera',trial);
    g.start();g.timer=10;g.spawnEnemy(6,1);
    const e=g.boss;
    e.s=e.route.length-.1;
    advance(g,1);
    assert.equal(g.life,8);
    assert.equal(g.state,trial?'lost':'fight');
  }
});
test('both bosses appear once in a full caldera campaign with three blessings',()=>{
  const bosses=[];
  const g=new Battle((event,e)=>{if(event==='boss')bosses.push(e.kind)},'caldera');
  for(let wave=1;wave<=10;wave++){
    assert.equal(g.wave,wave);
    for(const [slot,type] of [[2,3],[5,2],[0,2],[3,0],[6,3],[7,2]])g.build(slot,type);
    for(const i of [2,1,5,4,0,3,6,7]){
      const t=g.slots[i];
      if(t?.level===1)g.upgrade(i);
      if(t?.level===2)g.upgrade(i,i%3);
    }
    g.start();
    for(let tick=0;tick<7200&&g.state==='fight';tick++){
      if(!g.skill&&(g.boss?.cast||g.enemies.some(e=>e.s>1050)))g.surge();
      g.tick(1/60);
    }
    assert.notEqual(g.state,'fight');
    if(wave%3===0){
      assert.equal(g.state,'pick');g.choose(g.choices[0]);
    }
  }
  assert.deepEqual(bosses,[6,7]);
  assert.equal(g.state,'won');
});

const Save=require('./save');
function heroFight(id,trial=0){
  const g=new Battle(undefined,'caldera',trial);
  g.recruit(id);g.start();g.spawn=1;g.timer=30;
  return g;
}
function at(g,s,kind=0,mult=6){
  g.spawnEnemy(kind,mult);
  const e=g.enemies.at(-1);
  return Object.assign(e,{s},e.route[s]);
}
test('deploy to either path, jump on the clock, lock the hero after launch',()=>{
  const g=new Battle(undefined,'caldera');
  assert.ok(g.recruit(1));
  const h=g.hero;
  assert.equal(h.move(g,{x:820,y:445}),false);
  assert.ok(h.move(g,g.stage.low[507]));
  assert.deepEqual([h.x,h.y],[g.stage.low[507].x,g.stage.low[507].y]);
  g.start();
  assert.equal(g.recruit(0),false);
  assert.ok(h.move(g,g.stage.high[690]));
  advance(g,8);assert.ok(h.jump);
  assert.equal(h.cast(g),false);
  advance(g,90);assert.equal(h.jump,null);
  assert.equal(h.y,g.stage.high[690].y);
});
test('captain blocks two, bosses keep moving, a downed hero recovers in combat',()=>{
  const g=heroFight(0),h=g.hero,s=g.stage.fork-30;
  const a=at(g,s),b=at(g,s),c=at(g,s);
  advance(g,6);
  assert.equal(a.s,s);assert.equal(b.s,s);assert.ok(c.s>s);
  g.enemies=[];const boss=at(g,s,7);
  advance(g,1);assert.ok(boss.s>s&&boss.s<s+1);
  h.hp=.01;advance(g,1);assert.equal(h.down,8);
  assert.equal(h.cast(g),false);
  advance(g,482);assert.equal(h.down,0);assert.ok(h.hp>0);
});
test('global kills earn one irreversible specialization and level stats',()=>{
  const g=heroFight(0),h=g.hero,max=h.max;
  assert.equal(h.specialize(0),false);
  for(let i=0;i<8;i++)g.damage(at(g,0),999);
  assert.equal(h.level,2);assert.ok(h.max>max);
  assert.equal(h.specialize(2),false);
  assert.ok(h.specialize(1));assert.equal(h.specialize(0),false);
  assert.equal(h.cast(g),false);assert.equal(h.cd,0);
  const e=at(g,390);h.hp=1;assert.ok(h.cast(g));
  assert.ok(h.hp>max/2);assert.equal(e.stun,2);
  advance(g,43);assert.ok(e.s<300);assert.equal(h.cast(g),false);
});
test('long anchor pulls past a junction, interrupts whale and respects boss resistance',()=>{
  const g=heroFight(0,6);
  const e=at(g,336),boss=at(g,340,6);
  boss.cast={left:1,duration:1.8};
  g.hero.specialize(0);g.hero.cast(g);
  assert.ok(e.back>boss.back);
  advance(g,42);
  assert.equal(boss.cast,null);assert.ok(e.s<g.stage.fork);
});
test('vortex wets only its area, freezes or conducts, and tides refresh its cooldown',()=>{
  for(const path of [0,1]){
    const g=heroFight(1,6),h=g.hero;
    const e=at(g,900),far=at(g,0);
    h.specialize(path);h.cast(g);g.setTide(!g.tide.high,7);
    assert.equal(h.cd,h.info.cd-3);
    advance(g,1);
    assert.ok(e.wet>0);assert.equal(far.wet,0);
    assert.ok(path===0?e.frozen:g.reactions.conduct);
    advance(g,360);assert.equal(h.zone,null);
  }
});
test('forge boosts nearby sockets, fires extra rounds, only a fresh wire restores charge',()=>{
  for(const path of [0,1]){
    const g=heroFight(2,7),h=g.hero;
    h.specialize(path);
    for(let i=0;i<3;i++)at(g,150+i);
    assert.ok(h.cast(g));
    const p=g.pads[1],t=g.slots[1];
    assert.ok(h.buff(p));assert.equal(h.buff(g.pads[4]),false);
    g.fire(t,p,g.stats(t),g.enemies);
    assert.equal(g.shots.filter(s=>s.type===4).length,path===0?2:1);
    const before=t.cd;
    advance(g,1);
    assert.ok(Math.abs(before-t.cd-(path===0?1.5:1.9)/60)<1e-8);
    const cd=h.cd;
    g.move(2,3);g.move(3,2);assert.equal(h.cd,cd-5);
  }
});
test('assassin targets low fractions, chains or refunds cooldown, never executes a boss',()=>{
  for(const path of [0,1]){
    const g=heroFight(3,7),h=g.hero;
    const a=at(g,517,2,15),b=at(g,20,2,20),boss=at(g,150,7);
    a.hp=a.max*.21;b.hp=b.max*.22;boss.hp=boss.max*.29;
    h.specialize(path);h.cast(g);
    assert.ok(a.hp<=0);
    if(path===0){assert.ok(b.hp<=0);assert.equal(h.x,b.x)}
    else{assert.ok(b.hp>0);assert.equal(h.cd,h.info.cd-8)}
    g.enemies=[boss];h.cd=0;
    const hp=boss.hp;h.cast(g);assert.ok(boss.hp>0&&boss.hp<hp);
  }
});
function roundtrip(g){
  const b=Save.fresh(),id=Save.key(g);
  b.last=id;b.runs[id]=Save.snapshot(g);
  const parsed=Save.decode(JSON.stringify(b)),copy=Save.restore(parsed.runs[id]);
  assert.deepEqual(Save.snapshot(copy),b.runs[id]);
  return copy;
}
test('resume keeps floating wire, dead targets, delayed gun identity, field and boss telegraph',()=>{
  const g=heroFight(1,7),h=g.hero;
  const boss=at(g,350,7),e=at(g,375);
  g.move(1,2);g.wire.caught.add(e.id);
  boss.cast={left:1.35,duration:2.3,pads:[2]};
  const t=g.slots[0];
  g.fire(t,g.pads[0],g.stats(t),[e,boss]);
  g.damage(e,9999);
  g.enemies=[boss];
  h.specialize(1);h.cast(g);h.move(g,g.stage.low[699]);
  const copy=roundtrip(g);
  assert.equal(copy.wire.b,copy.pads[2]);
  assert.equal(copy.shots[1].tower,copy.slots[0]);
  assert.equal(copy.shots[1].target,copy.boss);
  assert.equal(copy.shots[0].target,copy.shots[2].target);
  assert.equal(copy.boss.route,g.stage.high);
  for(const sim of [g,copy]){sim.move(0,5);advance(sim,180)}
  assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
  assert.ok(g.pads[2].sealed>0);
});
test('sold salvo still launches from the original pad after reload',()=>{
  const g=heroFight(2,7),t=g.slots[0];
  g.fire(t,g.pads[0],g.stats(t),[at(g,458)]);
  g.sell(0);
  const copy=roundtrip(g);
  advance(g,18);advance(copy,18);
  assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
});
test('restore during each trial reproduces the uninterrupted fight for every hero',()=>{
  for(const id of [0,1,2,3])for(const k of [5,6,7]){
    const g=new Battle(undefined,'isle',k);
    g.recruit(id);g.hero.specialize(id%2);g.start();
    advance(g,150);g.hero.cast(g);g.move(1,2);
    const copy=roundtrip(g);
    for(const pair of [g,copy]){
      advance(pair,160);pair.surge();advance(pair,3500);
    }
    assert.deepEqual(Save.snapshot(copy),Save.snapshot(g));
    assert.ok(['won','lost'].includes(copy.state));
  }
});
test('pick screen, campaign records, trial clears and gift collection survive reload',()=>{
  const g=new Battle();g.recruit(0);g.wave=4;g.clock=30;g.spawn=14;g.timer=.1;g.state='pick';g.choices=[7,5,4];
  const copy=roundtrip(g);copy.choose(5);
  assert.equal(copy.gold,680);assert.ok(copy.boons.has(5));
  const b=Save.fresh();
  Save.award(b,g);assert.equal(b.records.isle.wave,3);
  copy.wave=10;copy.state='won';copy.life=12;Save.award(b,copy);
  copy.life=5;Save.award(b,copy);
  assert.equal(b.records.isle.life,12);
  const trial=heroFight(3,6);trial.state='won';Save.award(b,trial);
  b.gifts.push(5);
  assert.deepEqual([20,12,5,0].map(Save.stars),[3,2,1,0]);
  assert.deepEqual(b.mastery,[3,0,0,1]);assert.deepEqual(b.wins,[6]);
  assert.deepEqual(Save.decode(JSON.stringify(b)),b);
});
test('invalid versions, unsafe references and malformed imports fail before replacing a save',()=>{
  const b=Save.fresh(),g=heroFight(0,7);
  at(g,200,7);
  b.runs.trial7=Save.snapshot(g);
  for(const modify of [
    v=>v.version=5,v=>v.last='constructor',v=>v.mastery[1]='99',
    v=>v.runs.trial7.hero.id=4,v=>v.runs.trial7.slots[0].branch=7,
    v=>v.runs.trial7.enemies[0].route='__proto__',v=>v.runs.trial7.enemies[0].cast={left:1,duration:1,pads:[9]},
    v=>v.runs.trial7.shots=[{type:4,target:50,dmg:1,duration:.25,time:0}]
  ]){
    const bad=JSON.parse(JSON.stringify(b));modify(bad);
    assert.throws(()=>Save.decode(JSON.stringify(bad)));
  }
});

const {Voyage,relics,encounters}=require('./battle');
function voyageGame(trial=0){
  const g=new Battle(undefined,'caldera',trial);
  g.recruit(0);g.embark();
  return g;
}
function vFight(ids){
  const g=heroFight(0);g.slots.fill(null);
  g.voyage=new Voyage();g.voyage.owned=ids;
  return g;
}
test('opening covers all schools, one draft per stop, redraw is once per run',()=>{
  for(let pass=0;pass<60;pass++){
    const g=voyageGame(),v=g.voyage;
    assert.deepEqual(v.offer.pool.map(id=>relics[id].school),[0,1,2]);
    g.start();assert.equal(g.state,'ready');
    for(const [j,w] of [1,3,6,9].entries()){
      if(j){g.wave=w;g.clock=w;v.arrive(g)}
      if(j===pass%4){
        const before=v.offer;
        assert.ok(v.redraw(g));assert.equal(v.offer.scene,before.scene);
        assert.ok(!v.offer.pool.some(id=>before.pool.includes(id)));
        assert.equal(v.redraw(g),false);
      }
      assert.ok(v.offer.pool.every(id=>!v.has(id)));
      if(j===1)assert.ok(v.offer.pool.some(id=>v.pieces(relics[id].school)===1));
      assert.ok(v.take(g,pass%2));assert.equal(v.take(g,1),false);
    }
    assert.equal(new Set(v.owned).size,4);assert.equal(new Set(v.seen).size,3);
  }
});
test('every encounter pays the displayed gold and life once, supplies skip the relic',()=>{
  assert.equal(encounters.length,6);
  for(const [scene,e] of encounters.entries())for(const [i,o] of e.options.entries()){
    const g=voyageGame(),v=g.voyage;g.life=10;g.wave=3;v.draw(scene);
    assert.ok(v.take(g,i));assert.equal(g.gold,300+(o.gold||0));assert.equal(g.life,10+(o.life||0));
    assert.equal(v.owned.length,i===2?0:1);assert.equal(v.wind,o.wind||null);
    assert.deepEqual(v.seen,[scene]);assert.equal(v.take(g,i),false);
    v.arrive(Object.assign(g,{wave:4}));assert.equal(v.wind,null);
  }
});
test('no lethal blood contracts, overdrafts, out of range indices or replayed deals',()=>{
  const g=voyageGame(),v=g.voyage;
  for(const i of [1,2,5]){
    g.life=3;g.gold=0;v.draw(i);const before=JSON.stringify(v);
    for(const id of [1,-1,3,0.5,'0',null])assert.equal(v.take(g,id),false);
    assert.equal(JSON.stringify(v),before);assert.equal(g.life,3);assert.equal(g.gold,0);
    assert.ok(v.take(g,0));
  }
});
test('trial loadouts can be changed until launch, never draw or unlock relics',()=>{
  const g=voyageGame(7),v=g.voyage;
  assert.equal(v.offer,null);assert.ok(v.equip(g,1));assert.ok(v.equip(g,2));
  assert.equal(v.equip(g,3),false);assert.ok(v.equip(g,1));assert.ok(v.equip(g,0));
  g.start();assert.equal(v.equip(g,0),false);assert.deepEqual(v.owned,[2,0]);
  assert.equal(v.redraw(g),false);assert.equal(v.take(g,1),false);
});
test('wetting resolves before three tide bolts, trident amplifies wet damage, surge freezes',()=>{
  const g=vFight([0,2,3]);
  const enemies=[100,220,360,510].map(s=>at(g,s));
  g.setTide(true,7);
  assert.equal(g.reactions.conduct,3);assert.equal(enemies[0].hp,enemies[0].max);
  for(const e of enemies.slice(1))assert.ok(Math.abs(e.max-e.hp-26*2*1.15)<1e-7);
  g.setTide(true,7);assert.equal(g.reactions.conduct,3);
  const boss=at(g,20,7);g.surge();
  assert.equal(enemies[0].frozen,1.6);assert.equal(boss.frozen,.8);
});
test('sandglass, heart and keg handle nested deaths without repeating rewards',()=>{
  const g=vFight([1,4,9]);g.skill=18;g.hero.cd=12;g.hero.hp=5;
  for(let i=0;i<3;i++)g.damage(at(g,0),1e4);
  const a=at(g,600),b=at(g,605),c=at(g,615);
  b.hp=c.hp=4;g.damage(a,999);
  assert.equal(g.kills,6);assert.equal(g.skill,14);assert.equal(g.hero.cd,8);
  assert.equal(g.hero.hp,5+6*14);
  g.damage(b,5);assert.equal(g.kills,6);
});
test('forge resonance, quick reload, charged wires and extra explosive shots share combat time',()=>{
  const g=voyageGame(7),v=g.voyage;
  v.equip(g,5);v.equip(g,7);g.start();assert.equal(v.fury,4);
  const t=g.slots[0],p=g.pads[0],st=g.stats(t),target=at(g,100);
  t.attacks=3;g.fire(t,p,st,[target]);assert.equal(t.cd,st.delay*.2);
  const before=t.cd;advance(g,1);assert.ok(Math.abs(t.cd-(before-.025))<1e-8);
  g.move(0,1);assert.equal(v.fury,4);assert.equal(g.wireCD,8);
  Object.assign(target,{x:g.wire.a.x,y:g.wire.a.y});g.intercept(.01);
  assert.equal(target.max-target.hp,(60+g.wave*18)*1.5);
  const sim=vFight([6]);at(sim,400,2);advance(sim,360);
  assert.equal(sim.shots.length,1);assert.equal(sim.shots[0].type,0);
  const clone=roundtrip(sim);
  advance(sim,45);advance(clone,45);assert.deepEqual(Save.snapshot(clone),Save.snapshot(sim));
});
test('boot landing, lunar cleave, first cast refund and starfall work for a hero',()=>{
  const g=vFight([8,9,10,11]),h=g.hero;
  h.move(g,g.stage.high[360]);const e=at(g,360,2),b=at(g,372,2);e.stun=b.stun=1;
  advance(g,33);assert.ok(g.voyage.boots>0);assert.ok(e.stun>1);
  assert.ok(e.hp<e.max&&b.hp<b.max);
  const far=at(g,1000,2,10);h.cast(g);
  assert.ok(far.hp<far.max-3*h.power);
  assert.equal(h.cd,h.info.cd/2);h.cd=0;h.cast(g);assert.equal(h.cd,h.info.cd);
});
test('all six single-wave effects modify the intended combat rule',()=>{
  const g=vFight([]),v=g.voyage,t=newTower(0);
  const range=g.stats(t).range;
  v.wind='mist';assert.equal(g.stats(t).range,Math.round(range*.85));
  v.wind='armor';const e=at(g,0,0,1);assert.equal(e.hp,115);
  v.wind='swift';advance(g,1);assert.ok(Math.abs(e.s-103*1.2/60)<1e-8);
  v.wind='storm';g.tide.left=.001;advance(g,1);assert.equal(g.tide.duration,3.5);
  v.wind='spring';g.hero.hp=50;g.setTide(false,7);assert.equal(g.hero.hp,90);
  v.wind='frenzy';at(g,g.stage.fork);advance(g,1);assert.equal(g.hero.reload,g.hero.info.delay*.65);
});
test('pending events, redraws, curses and trial resonance survive JSON and subsequent ticks',()=>{
  const g=voyageGame();g.voyage.take(g,2);
  g.wave=3;g.clock=20;g.spawn=12;g.timer=0;
  g.voyage.draw(4);g.voyage.redraw(g);
  const copy=roundtrip(g);assert.equal(copy.voyage.redraw(copy),false);
  for(const sim of [g,copy]){
    sim.voyage.take(sim,1);sim.start();advance(sim,94);sim.hero.cast(sim);advance(sim,40);
  }
  assert.equal(copy.voyage.wind,'swift');
  assert.deepEqual(Save.snapshot(g),Save.snapshot(copy));
  for(const pair of [[0,3],[4,6],[8,11]]){
    const sim=voyageGame(7);
    for(const id of pair)sim.voyage.equip(sim,id);
    sim.start();advance(sim,365);sim.hero.cast(sim);
    const saved=roundtrip(sim);advance(sim,1300);advance(saved,1300);
    assert.deepEqual(Save.snapshot(saved),Save.snapshot(sim));
  }
});
test('migrate a V6 fight with no relics, preserve settings and wait until future stops',()=>{
  const g=heroFight(1);g.timer=0;advance(g,60);
  const old=Save.fresh();old.version=6;old.last='caldera';delete old.discovered;delete old.visited;
  old.mastery[1]=14;old.records.isle={wave:10,life:17};old.runs.caldera=Save.snapshot(g);
  const migrated=Save.decode(JSON.stringify(old)),copy=Save.restore(migrated.runs.caldera);
  assert.equal(migrated.version,11);assert.deepEqual(migrated.mastery,old.mastery);
  assert.deepEqual(migrated.records,old.records);
  copy.embark();assert.equal(copy.voyage.offer,null);
  advance(copy,600);advance(g,600);
  const progress=Save.snapshot(copy);delete progress.voyage;
  assert.deepEqual(progress,Save.snapshot(g));
});
test('reject invalid V7 state before replacing the local journal',()=>{
  const b=Save.fresh();b.runs.caldera=Save.snapshot(voyageGame());
  for(const alter of [v=>v.owned=[2,2],v=>v.owned=[12],v=>v.offer.pool=[0,1,2],
    v=>v.offer.scene=4,v=>v.gun=-2,v=>v.wind='constructor',v=>v.fury=9,v=>v.seen=[9],v=>v.seen=[0,2],v=>v.owned=[2,5]]){
    const raw=JSON.parse(JSON.stringify(b));alter(raw.runs.caldera.voyage);
    assert.throws(()=>Save.decode(JSON.stringify(raw)));
  }
});

function deepFight(wave=5){
  const g=new Battle(undefined,'abyss');
  g.recruit(0);
  g.wave=wave;g.prepareTide();g.slots.fill(null);g.start();g.spawn=1;g.timer=30;
  return g;
}
test('endless orders stay bounded and replayable, with one rotating boss every fifth wave',()=>{
  let health=0;
  for(let n=1;n<=150;n++){
    const [order,delay,mult]=abyssWave(n);
    assert.deepEqual(abyssWave(n),[order,delay,mult]);
    assert.ok(order.length<=40&&delay>=.33&&mult>health);
    health=mult;
    const kinds=Array.from(order,k=>parseInt(k,12));
    assert.ok(kinds.every(k=>Number.isInteger(k)&&k>=0&&k<12));
    assert.deepEqual(kinds.filter(bossKind),n%5?[]:[bossAt(n)]);
    if(n>10)assert.ok(kinds.some(k=>k>=9));
  }
  assert.deepEqual([1,5,6,10,11,15,16].map(bossAt),[8,8,6,6,7,7,8]);
});
test('star harbor undertow wets only the old lane between fork and reunion, moving the raft',()=>{
  const g=deepFight();
  const north=at(g,548),dock=at(g,111),exit=at(g,g.stage.high.length-45);
  const south=at(g,520);
  Object.assign(south,{route:g.stage.low},g.stage.low[520]);
  g.setTide(true,7);
  assert.equal(south.wet,3);assert.equal(south.slow,2);
  assert.deepEqual([dock.wet,north.wet,exit.wet],[0,0,0]);
  advance(g,90);
  assert.equal(g.pads[2].x,g.stage.raftHigh.x);
  assert.equal(south.route,g.stage.low);
  assert.equal(dock.route,g.stage.high);
});
test('crystal shields break once and feed only excess damage to health, with elite scoring',()=>{
  const g=deepFight(13),guard=at(g,460,9);
  let cracks=0;
  g.emit=event=>{if(event==='crack')cracks++};
  assert.equal(g.boss,undefined);
  assert.equal(guard.shield,Math.round(guard.max*.4));
  g.damage(guard,40,'cannon');assert.equal(guard.hp,guard.max);
  roundtrip(g);
  g.damage(guard,guard.shield+17,'cannon');assert.equal(guard.hp,guard.max-17);
  g.damage(guard,guard.max,'hero');g.damage(guard,20,'hero');
  assert.equal(cracks,1);assert.equal(g.depth.elites,1);assert.equal(g.depth.score,48);
});
test('priest pulses heal neighbors, half for bosses, without self-heal, revival or overheal',()=>{
  const g=deepFight(),priest=at(g,600,10),boss=at(g,630,8),near=at(g,612,9);
  const far=at(g,1200),dead=at(g,625),full=at(g,626);
  for(const e of [priest,boss,near,far])e.hp=e.max*.5;
  full.hp--;dead.hp=0;priest.pulse=.01;advance(g,1);
  assert.equal(priest.hp,priest.max*.5);
  assert.equal(boss.hp,boss.max*.5+boss.max*.04);
  assert.equal(near.hp,near.max*.5+near.max*.08);
  assert.equal(far.hp,far.max*.5);assert.equal(full.hp,full.max);assert.equal(dead.hp,0);
  roundtrip(g);
});
test('eel burst is a normal enemy ability, can be stopped and resumes exactly after save',()=>{
  const g=deepFight(21),eel=at(g,480,11);
  eel.pulse=.01;advance(g,1);
  assert.ok(eel.s>480+eel.speed*2/60);
  assert.equal(g.boss,undefined);
  const copy=roundtrip(g);
  for(const battle of [g,copy]){
    battle.immobilize(battle.enemies[0],'stun',1);
    advance(battle,10);
  }
  assert.equal(eel.burst,0);
  assert.deepEqual(Save.snapshot(g),Save.snapshot(copy));
});
function castingGate(){
  const g=deepFight(),e=at(g,351,8);
  e.nextCast=0;advance(g,12);
  assert.equal(e.s,351);
  assert.equal(e.cast.gate,679);
  return g;
}
test('portal telegraphs are tied to the chosen lane and resume into a single warp',()=>{
  const g=castingGate(),copy=roundtrip(g);
  let warps=0;g.emit=name=>{if(name==='warp')warps++};
  for(const sim of [g,copy]){
    sim.setTide(true,7);advance(sim,151);
    assert.equal(sim.boss.s,351);
    advance(sim,10);
    assert.equal(sim.boss.cast,null);
    assert.ok(sim.boss.s>=679&&sim.boss.s<690);
    assert.equal(sim.boss.route,sim.stage.high);
  }
  assert.equal(warps,1);
  assert.deepEqual(Save.snapshot(g),Save.snapshot(copy));
});
test('landing at the gate seals it, while an airborne or downed hero cannot',()=>{
  const g=castingGate(),e=g.boss;
  assert.ok(g.hero.move(g,e.route[e.cast.gate]));
  advance(g,3);assert.ok(e.cast&&g.hero.jump);
  const copy=roundtrip(g);
  for(let i=0;i<50;i++){
    if(e.cast)g.hero.move(g,e.route[e.cast.gate]);
    advance(g,1);
  }
  advance(copy,50);
  assert.equal(e.cast,null);assert.ok(e.stun>0);assert.equal(e.s,351);
  assert.deepEqual(Save.snapshot(g),Save.snapshot(copy));
  const h=castingGate();Object.assign(h.hero,h.boss.route[h.boss.cast.gate],{down:6,hp:0});
  advance(h,168);assert.ok(h.boss.s>=679);
});
test('surge or anchor knockback interrupt a portal before the boss can change lanes',()=>{
  for(const act of [g=>g.surge(),g=>g.hero.cast(g)]){
    const g=castingGate();assert.ok(act(g));advance(g,1);
    assert.equal(g.boss.cast,null);assert.ok(g.boss.stun>0);
    advance(g,174);assert.ok(g.boss.s<500);
  }
});
test('forge spends cores before coins, stacks bonuses, clamps cooldown and restricts repair',()=>{
  const g=new Battle(undefined,'abyss'),d=g.depth,t=g.slots[1],base=g.stats(t);
  g.recruit(1);g.wave=11;g.prepareTide();d.cores=2;
  assert.equal(d.forge(g,3),false);g.life=19;
  assert.ok(d.forge(g,3));assert.equal(g.life,20);assert.equal(d.cores,2);
  assert.equal(g.gold,165);assert.equal(d.price(3),210);
  assert.ok(d.forge(g,0));assert.ok(d.forge(g,1));
  assert.equal(g.stats(t).dmg,Math.round(base.dmg*1.15));
  assert.equal(g.stats(t).delay,base.delay/1.1);
  assert.equal(d.price(0),260);assert.equal(d.forge(g,1),false);
  assert.equal(d.forge(g,-1),false);assert.equal(d.forge(g,1.2),false);
  g.gold=10000;g.boons.add(4);g.skill=14;
  for(let i=0;i<7;i++)assert.ok(d.forge(g,2));
  assert.equal(g.cooldown,8);assert.equal(g.skill,8);
  roundtrip(g);
  g.start();assert.equal(d.forge(g,0),false);
  const e=at(g,611,2);g.damage(e,100,'hero');assert.equal(e.hp,e.max-310);
});
test('both campaigns can carry a winning loadout once without copying transient locks or references',()=>{
  for(const map of ['isle','caldera']){
    const g=new Battle(undefined,map),next=new Battle(undefined,'abyss');
    g.recruit(1);g.embark();g.voyage.take(g,0);g.hero.xp=178;g.hero.specialize(1);
    g.upgrade(1);g.upgrade(1,2);g.boons.add(6);g.life=17;
    assert.equal(next.descend(g),false);
    g.wave=10;g.state='won';g.slots[1].lock=121;g.slots[1].charge=2;
    assert.ok(next.descend(g));
    assert.equal(next.descend(g),false);
    assert.equal(next.wave,11);assert.equal(next.life,17);assert.equal(next.gold,g.gold);
    assert.equal(next.hero.xp,178);assert.equal(next.hero.path,1);assert.equal(next.recruit(0),false);
    assert.equal(next.slots[1].branch,2);assert.equal(next.slots[1].lock,undefined);
    assert.notEqual(next.slots[1],g.slots[1]);assert.notEqual(next.boons,g.boons);
    assert.deepEqual(next.voyage.owned,g.voyage.owned);assert.notEqual(next.voyage.owned,g.voyage.owned);
    assert.equal(next.depth.score,0);assert.equal(next.depth.cores,2);roundtrip(next);
  }
});
test('siren trial punishes ignoring all gates and is winnable by either counter without buying towers',()=>{
  for(const strat of ['wait','jump','surge']){
    let jumps=0,warps=0;
    const g=new Battle(name=>{if(name==='seal')jumps++;if(name==='warp')warps++},'abyss',8);
    assert.equal(g.depth,undefined);assert.equal(Save.key(g),'trial8');
    g.recruit(0);g.embark();g.start();
    for(let i=0;i<3600&&g.state==='fight';i++){
      if(g.boss?.cast){
        if(strat==='jump'&&!g.hero.jump)g.hero.move(g,g.boss.route[g.boss.cast.gate]);
        if(strat==='surge')g.surge();
      }
      g.tick(1/60);
    }
    if(strat==='wait'){
      assert.equal(g.state,'lost');assert.ok(warps>0);
    }else{
      assert.equal(g.state,'won');assert.equal(g.life,20);
      if(strat==='jump')assert.ok(jumps>0);
      const b=Save.fresh();Save.award(b,g);assert.deepEqual(b.wins,[8]);assert.equal(b.deepest,0);
    }
  }
});
test('25 full waves cross the old victory, kill and XP limits, earning exactly five cores',t=>{
  t.mock.method(Math,'random',()=>.36);
  const b=Save.fresh(),g=new Battle(undefined,'abyss');
  g.recruit(0);g.embark();
  for(let wave=1;wave<=25;wave++){
    if(g.state==='pick')g.choose(g.choices[0]);
    if(g.voyage.offer)assert.ok(g.voyage.take(g,0));
    if(g.hero.canSpec)g.hero.specialize(0);
    for(const [i,type] of [[2,3],[0,2],[3,2],[6,2],[5,3],[7,3]])g.build(i,type);
    for(const i of [2,1,0,3,6,5,4,7]){
      const tower=g.slots[i];
      if(tower?.level===1)g.upgrade(i);
      if(tower?.level===2)g.upgrade(i,i%3);
    }
    if(wave>8){
      let i=g.depth.ranks[0]>g.depth.ranks[1]?1:0;
      while(g.depth.forge(g,i))i=1-i;
    }
    const cores=g.depth.cores;
    g.start();
    for(let j=0;j<5400&&g.state==='fight';j++){
      if(g.boss?.cast||g.enemies.some(e=>e.s>1280))g.surge();
      if(g.enemies.length>3||g.boss)g.hero.cast(g);
      g.tick(1/60);
      if(wave===25&&j===470)roundtrip(g);
    }
    assert.equal(g.wave,wave+1);
    assert.equal(g.depth.cores,cores+Number(wave%5===0));
    assert.equal(g.state,[3,6,9].includes(wave)?'pick':'ready');
    Save.award(b,g);
  }
  assert.ok(g.kills>550&&g.hero.xp>550&&g.depth.elites>20);
  assert.equal(b.deepest,25);assert.equal(b.highScore,g.depth.score);
  assert.deepEqual(b.records.isle,{wave:0,life:0});
  assert.equal(g.voyage.owned.length,4);assert.equal(g.boons.size,3);
  const copy=roundtrip(g);assert.deepEqual(copy.formation,g.formation);
});
test('V7 migration preserves records, relic drafts and independent trial slots',()=>{
  const old=Save.fresh();old.version=7;delete old.deepest;delete old.highScore;
  old.last='caldera';old.discovered=[0,3,11];old.visited=[1,5];old.wins=[5,6];
  old.runs.caldera=Save.snapshot(voyageGame());
  old.runs.trial7=Save.snapshot(heroFight(2,7));
  const saved=Save.decode(JSON.stringify(old));
  assert.deepEqual(saved,{...old,fleet:{...Fleet.fresh(),sand:200,crystal:4,xp:50,legacy:{sand:80,crystal:2,xp:50}},lineup:[old.runs.caldera.hero.id],version:11,deepest:0,highScore:0});
});
test('invalid abyss records, ranks, gates and elite timers are rejected at import',()=>{
  const g=castingGate(),book=Save.fresh();at(g,568,11);
  book.runs.abyss=Save.snapshot(g);
  for(const mutate of [s=>s.depth.score=-1,s=>s.depth.cores=1,s=>s.depth.ranks=[0,0,-1],
    s=>s.depth.ranks=[1],s=>s.depth.repairs=-1,s=>s.enemies[0].cast.gate=20000,
    s=>s.enemies[0].cast.duration=0,s=>s.enemies[0].cast.left=3,
    s=>s.enemies[1].pulse=-1,s=>s.enemies[1].burst=100,s=>s.wave=0,s=>s.map='isle']){
    const raw=JSON.parse(JSON.stringify(book));mutate(raw.runs.abyss);
    assert.throws(()=>Save.decode(JSON.stringify(raw)));
  }
  book.highScore=-1;assert.throws(()=>Save.decode(JSON.stringify(book)));
});
test('late boss health and damage remain finite and survive a checkpoint',()=>{
  const g=deepFight(90),e=at(g,610,bossAt(90),g.formation[2]);
  assert.ok(e.max>1e8);
  g.damage(e,e.max*.25,'hero');
  assert.equal(roundtrip(g).boss.hp,e.hp);
});

// V9 runs share a battlefield with a campaign or the abyss, never a save slot.
function fleet(){
  const g=new Battle(undefined,'expedition');
  g.recruit(0);g.embark();return g;
}
test('a pending departure locks combat, accepts only the next column and cannot be redrawn',()=>{
  const g=fleet();
  assert.equal(Save.key(g),'expedition');
  g.voyage.take(g,0);g.start();assert.equal(g.state,'ready');
  assert.equal(g.atSea,true);assert.equal(g.order,'');
  for(const id of [-1,.5,2,8,'0',NaN])assert.equal(g.land(id),false);
  const copy=roundtrip(g);assert.ok(copy.land(1));
  assert.equal(copy.stage,stages.caldera);
  assert.equal(copy.land(0),false);
  copy.start();assert.equal(copy.state,'fight');assert.equal(copy.land(2),false);
  advance(copy,101);roundtrip(copy);
});
test('all 16 route codes produce legal opponents, carry a single fleet and end with the dragon',()=>{
  const journal=Save.fresh();
  for(let code=0;code<16;code++){
    const g=fleet();g.voyage.take(g,0);
    const tower=g.slots[1],hero=g.hero;hero.xp=90;hero.specialize(1);
    g.upgrade(1);g.upgrade(1,1);
    for(let n=0;n<5;n++){
      g.wave=2*n+1;
      g.opened.add(320);tower.lock=77;tower.charge=4;
      assert.equal(g.atSea,true);
      assert.ok(g.land(n===4?8:n*2+(code>>(3-n)&1)));
      assert.equal(g.depth,undefined);
      assert.equal(hero,g.hero);assert.equal(hero.path,1);assert.equal(hero.xp,90);
      assert.equal(tower,g.slots[1]);assert.equal(tower.branch,1);assert.equal(tower.lock,undefined);
      assert.equal(g.opened.size,0);assert.equal(hero.x,g.stage.high[g.stage.fork-18].x);
      for(let i=0;i<2;i++){
        g.wave=2*n+1+i;
        const kinds=Array.from(g.order,c=>parseInt(c,13));
        assert.ok(kinds.length>0&&kinds.every(k=>k>=0&&k<=12));
        const bosses=kinds.filter(bossKind);
        assert.equal(bosses.length,Number(i===1&&n>=2));
        if(g.wave===10)assert.deepEqual(bosses,[12]);
      }
    }
    assert.equal(g.expedition.code,code);assert.equal(g.arena,'storm');
    assert.deepEqual(roundtrip(g).formation,g.formation);
    g.state='won';g.life=20;Save.award(journal,g);
    g.life=1;Save.award(journal,g);
    assert.equal(journal.medals[code],3);
    assert.equal(new Battle(undefined,'abyss').descend(g),false);
  }
  assert.equal(journal.furthest,10);
  assert.deepEqual(journal.medals,Array(16).fill(3));
  assert.deepEqual(journal.records,Save.fresh().records);
  assert.deepEqual(Save.decode(JSON.stringify(journal)),journal);
});
function clearStop(g,id){
  assert.ok(g.land(id));
  for(let w=0;w<2;w++){
    if(g.voyage.offer)g.voyage.take(g,0);
    if(g.state==='pick')g.choose(g.choices[0]);
    g.start();assert.equal(g.state,'fight');
    g.spawn=g.order.length;g.tick(1/60);
    if(g.state==='pick'){
      // Isolate route rewards from random cooldown, gold or life gifts.
      g.choices=[0,1,2].filter(i=>!g.boons.has(i));
      g.choose(g.choices[0]);
    }
  }
}
test('stop rewards apply once after both waves, stack with equipment and survive crossings',()=>{
  const g=fleet(),h=fleet();
  g.voyage.take(g,0);h.voyage.take(h,0);
  const base=g.stats(g.slots[1]);
  clearStop(g,0);clearStop(h,1);
  assert.equal(g.gold-h.gold,140);assert.equal(h.stats(h.slots[1]).dmg,Math.round(1.16*base.dmg));
  assert.equal(g.stats(g.slots[1]).dmg,base.dmg);
  assert.equal(g.cooldown,26);clearStop(g,2);clearStop(h,3);
  assert.equal(g.cooldown,21);assert.ok(h.stats(h.slots[1]).range>base.range);
  g.life=h.life=10;clearStop(g,4);clearStop(h,5);
  assert.equal(h.life,13);
  const foe=at(h,351,3);h.damage(foe,100,'hero');assert.equal(foe.max-foe.hp,160);h.enemies=[];
  g.life=12;const before=g.gold;clearStop(g,6);clearStop(h,7);
  assert.equal(g.life,18);assert.equal(g.gold-before,240+90+95);
  assert.ok(h.stats(h.slots[1]).delay<base.delay);
  const copy=roundtrip(g);
  assert.ok(copy.land(8));copy.voyage.take(copy,0);copy.start();copy.move(1,4);
  assert.equal(copy.wireCD,copy.voyage.has(7)?4:8);
  assert.equal(copy.arena,'storm');
});
function dragonFight(){
  const g=new Battle(undefined,'abyss',12);
  g.recruit(1);g.embark();g.start();g.spawn=1;g.timer=30;
  const e=at(g,531,12,6);e.nextCast=0;advance(g,1);return g;
}
test('dragon targeting survives a checkpoint, ignores surge and rewards either drag direction during cooldown',()=>{
  for(const reverse of [true,false]){
    const g=roundtrip(dragonFight()),e=g.boss;
    assert.equal(Save.key(g),'trial12');assert.equal(g.depth,undefined);
    const [a,b]=e.cast.pads;assert.notEqual(a,b);
    assert.ok(g.surge());assert.ok(e.cast);
    g.wireCD=9;const hp=e.hp,t=g.slots[a];
    if(reverse)g.move(b,a);else g.move(a,b);
    assert.equal(e.cast,null);assert.ok(e.stun>0);
    assert.equal(e.hp,hp-e.max*.125);assert.equal(g.slots[b],t);
    assert.ok(g.wire);assert.equal(g.wireCD,12);
    g.move(a,b);assert.equal(e.hp,hp-e.max*.125);
    roundtrip(g);
  }
});
test('a missed pair seals only the two moving platforms, heals the dragon and expires on the combat clock',()=>{
  const g=dragonFight(),e=g.boss,ids=e.cast.pads;
  const others=g.pads.map((_,i)=>i).filter(i=>!ids.includes(i));
  g.move(others[0],others[1]);assert.ok(e.cast);
  e.hp=e.max*.5;e.cast.left=.01;advance(g,1);
  assert.equal(e.cast,null);
  assert.equal(e.hp,e.max*.5+e.max*.065);
  assert.equal(g.pads.filter(p=>p.sealed).length,2);
  for(const i of ids)assert.equal(g.pads[i].sealed,4.5);
  const copy=roundtrip(g);
  advance(copy,270);
  assert.ok(copy.pads.every(p=>!p.sealed));
});
test('one remaining tower can still ground the storm',()=>{
  const g=dragonFight();g.slots.fill(null);g.slots[2]=newTower(0);
  const e=g.boss;e.cast=null;e.nextCast=0;
  advance(g,1);assert.equal(e.cast.pads[0],2);
  g.move(...e.cast.pads);assert.equal(e.cast,null);
});
test('playing the dragon trial with the starting towers requires counterplay',()=>{
  for(const reflect of [false,true]){
    const g=new Battle(undefined,'abyss',12);
    g.recruit(0);g.embark();g.start();
    for(let i=0;i<5400&&g.state==='fight';i++){
      if(reflect&&g.boss?.cast&&g.boss.cast.left<2.1)g.move(...g.boss.cast.pads);
      g.tick(1/60);
    }
    assert.equal(g.state,reflect?'won':'lost');
    if(reflect){
      const b=Save.fresh();Save.award(b,g);
      assert.deepEqual(Save.decode(JSON.stringify(b)).wins,[12]);
      assert.equal(b.furthest,0);
    }
  }
});
test('V8 records, abyss ranks, medals and state are isolated when upgrading',()=>{
  const old=Save.fresh();old.version=8;delete old.medals;delete old.furthest;
  const g=castingGate();g.depth.ranks=[1,2,3];old.highScore=3251;old.deepest=14;
  old.last='abyss';old.runs.abyss=Save.snapshot(g);old.wins=[5,8];
  const b=Save.decode(JSON.stringify(old));
  assert.deepEqual(b,{...old,fleet:{...Fleet.fresh(),sand:448,crystal:8,xp:240,legacy:{sand:328,crystal:6,xp:240}},lineup:[g.hero.id],version:11,medals:Array(16).fill(0),furthest:0});
  b.runs.expedition=Save.snapshot(fleet());b.runs.trial12=Save.snapshot(dragonFight());
  assert.deepEqual(Save.decode(JSON.stringify(b)),b);
});
test('reject impossible crossings, invalid awards and corrupt thunder targets before replacing a journal',()=>{
  const b=Save.fresh(),g=fleet();g.land(0);
  b.runs.expedition=Save.snapshot(g);b.runs.trial12=Save.snapshot(dragonFight());
  for(const corrupt of [r=>r.medals[1]=4,r=>r.wins=[9],r=>r.runs.expedition.path=[8],r=>r.runs.expedition.path=[1],
    r=>r.runs.expedition.path=[0,2],r=>r.runs.expedition.wave=7,r=>r.runs.expedition.depth={},
    r=>r.runs.trial12.enemies[0].cast.pads=[1,1],r=>r.runs.trial12.enemies[0].cast.pads=[0,8],
    r=>r.runs.trial12.enemies[0].cast.duration=-1,r=>r.runs.trial12.enemies[0].cast.left=12]){
    const file=JSON.parse(JSON.stringify(b));corrupt(file);
    assert.throws(()=>Save.decode(JSON.stringify(file)));
  }
});
test('a full ten-wave expedition reloads between every stop, gift and encounter and awards one medal',t=>{
  t.mock.method(Math,'random',()=>.42);
  let g=fleet();
  const b=Save.fresh();
  for(let wave=1;wave<=10;wave++){
    assert.equal(g.wave,wave);
    if(g.state==='pick'){
      g=roundtrip(g);g.choose(g.choices[0]);
    }
    if(g.atSea){
      g=roundtrip(g);
      assert.ok(g.land([1,3,4,7,8][g.expedition.path.length]));
    }
    if(g.voyage.offer){
      g=roundtrip(g);g.voyage.take(g,0);
    }
    if(g.hero.canSpec)g.hero.specialize(0);
    for(const [i,type] of [[2,3],[0,2],[3,2],[6,2],[5,3],[7,3]])g.build(i,type);
    for(const i of [2,1,0,3,6,5,4,7]){
      if(g.slots[i]?.level===1)g.upgrade(i);
      if(g.slots[i]?.level===2)g.upgrade(i,i%3);
    }
    g.start();
    for(let j=0;j<4800&&g.state==='fight';j++){
      if(g.boss?.kind===12&&g.boss.cast)g.move(...g.boss.cast.pads);
      else if(g.boss?.cast||g.enemies.some(e=>e.s>1280))g.surge();
      if(g.enemies.length>3||g.boss)g.hero.cast(g);
      g.tick(1/60);
      if(j===400&&g.state==='fight')g=roundtrip(g);
    }
    assert.ok(['ready','pick','won'].includes(g.state));
    Save.award(b,g);
  }
  assert.equal(g.state,'won');assert.equal(g.hero.path,0);
  assert.equal(g.boons.size,3);assert.equal(g.voyage.owned.length,4);
  assert.equal(b.medals.filter(Boolean).length,1);
  assert.equal(b.medals[13],Save.stars(g.life));assert.equal(b.mastery[0],10);
});

const Fleet=require('./fleet');
test('V9 rewards use wave history and honors once, preserving active slots',()=>{
  const b=Save.fresh();
  b.version=9;delete b.fleet;
  b.mastery=[30,10,2,8];b.wins=[5,12];b.medals[7]=3;b.deepest=15;
  b.records.isle={wave:10,life:20};
  b.runs.caldera=Save.snapshot(heroFight(0));delete b.runs.caldera.fleetCD;
  const migrated=Save.decode(JSON.stringify(b)),f=migrated.fleet;
  assert.deepEqual(f.legacy,{sand:960,crystal:19,xp:725});
  assert.equal(f.sand,1080);assert.equal(Fleet.level(f),4);
  assert.equal(migrated.runs.caldera.fleetCD,0);
  assert.equal(migrated.runs.caldera.state,'fight');
  assert.ok(Fleet.buy(f,true,2));
  assert.deepEqual(Save.decode(JSON.stringify(migrated)),migrated);
});
test('each wave pays once at settlement, with a single crystal for a wave 10 win',()=>{
  const b=Save.fresh(),g=new Battle();g.recruit(0);
  g.wave=2;Save.award(b,g);
  assert.deepEqual(g.payout,{sand:18,crystal:0,xp:12});
  g.wave=6;Save.award(b,g);assert.equal(b.fleet.crystal,3);
  g.wave=10;g.state='won';Save.award(b,g);
  assert.deepEqual(g.payout,{sand:63,crystal:1,xp:42});
  assert.equal(b.fleet.crystal,4);
});
test('resource and captain gates are atomic, all upgrades and 24 technologies persist',()=>{
  const b=Save.fresh(),f=b.fleet;
  assert.ok(Fleet.buy(f,true,0));
  assert.equal(f.sand,40);assert.equal(f.crystal,1);
  assert.ok(!Fleet.buy(f,false,0));assert.equal(f.sand,40);
  f.sand=20000;f.crystal=100;
  assert.ok(!Fleet.buy(f,true,0));assert.equal(f.sand,20000);
  f.xp=450;
  for(const ship of [false,true]){
    const ranks=ship?f.levels:f.tech;
    ranks.forEach((rank,id)=>{
      for(let i=rank;i<(ship?5:8);i++)assert.ok(Fleet.buy(f,ship,id));
      assert.ok(!Fleet.buy(f,ship,id));
    });
  }
  assert.deepEqual(f.tech,[8,8,8]);assert.deepEqual(f.levels,[5,5,5,5]);
  assert.deepEqual(Save.decode(JSON.stringify(b)),b);
});
test('all four flagship skills scale, share cooldown and restore mid-wave',()=>{
  for(let i=0;i<4;i++)for(const n of [1,5]){
    const g=heroFight(0);g.fleet=Fleet.fresh();g.fleet.active=i;g.fleet.levels[i]=n;
    assert.equal(g.flagship(),false);
    const a=at(g,500,0,30),b=at(g,150,6);
    if(i===2)assert.equal(g.flagship(),false);
    g.life=10;g.hero.cd=12;
    assert.ok(g.flagship());
    if(i===0)assert.equal(a.hp,a.max-80-40*n);
    if(i===1){assert.equal(a.frozen,2+n*.5);assert.equal(b.frozen,a.frozen/2);assert.equal(a.wet,6)}
    if(i===2){assert.equal(g.life,11+n);assert.equal(g.hero.cd,4)}
    if(i===3){assert.equal(a.hp,a.max);assert.equal(b.hp,b.max-b.max*(10+3*n)/100)}
    const copy=roundtrip(g);copy.fleet=g.fleet;copy.fleet.active=(i+1)%4;
    assert.equal(copy.fleetCD,28);assert.equal(copy.flagship(),false);
    copy.tick(1/60);assert.ok(copy.fleetCD<28);
  }
});
test('research affects tower stats, hero damage, cooldown and economy in combat',()=>{
  const g=heroFight(0),t=g.slots[1],before=g.stats(t);
  g.fleet=Fleet.fresh();g.fleet.tech=[8,8,8];
  const after=g.stats(t);
  assert.ok(after.range>before.range&&after.dmg>before.dmg&&after.delay<before.delay&&after.refund>before.refund);
  const e=at(g,450,0,40);
  g.damage(e,100,'hero');assert.equal(e.max-e.hp,108);
  assert.equal(g.cooldown,24);g.flagship();assert.equal(g.fleetCD,24);
  g.enemies=[];g.wave=3;const gold=g.gold;
  g.spawn=g.order.length;g.life=18;g.tick(1/60);
  assert.equal(g.gold-gold,95);assert.equal(g.life,19);assert.ok(g.fleetCD<16);
});
test('reject malformed fleet data before import',()=>{
  for(const patch of [{xp:-1},{active:4},{crystal:1.2},{sand:'50'},{levels:[1,1,1,6]},{tech:[9,0,0]},{legacy:{}}]){
    const b=Save.fresh();Object.assign(b.fleet,patch);
    assert.throws(()=>Save.decode(JSON.stringify(b)));
  }
});
