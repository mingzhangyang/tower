// Run with node --test test.js. The tests advance the same 60 Hz simulation as the game.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Battle,waves}=require('./battle');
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
      if(g.slots[j])while(g.upgrade(j)){}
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
