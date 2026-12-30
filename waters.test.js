const test=require('node:test');
const assert=require('node:assert/strict');
const Save=require('./save');
const {Battle}=require('./battle');
const W=require('./waters');
const reload=book=>Save.decode(JSON.stringify(book));

function openRoute(book,first){
  const w=book.waters;
  assert.ok(W.travel(w,first));
  assert.equal(W.travel(w,first+2),false);
  assert.equal(W.acquire(book,'ally'),false);
  assert.ok(W.acquire(book,'trade'));
  assert.equal(w.supply,3);
  assert.equal(w.standing[first-1],2);
  assert.ok(W.travel(w,first+2));
  assert.ok(W.acquire(book,'ally'));
  assert.equal(w.supply,W.capacity);
  assert.ok(W.travel(w,5));
}

test('both coasts reach Starfall, including the cross passage and one-time prize',()=>{
  for(const first of [1,2]){
    const book=Save.fresh(),sand=book.fleet.sand;
    assert.equal(W.travel(book.waters,5),false);
    openRoute(book,first);
    assert.ok(W.acquire(book,'trade'));
    const copy=reload(book),w=copy.waters;
    assert.deepEqual(w,book.waters);
    assert.equal(W.acquire(copy,'trade'),false);
    assert.ok(W.travel(w,first+2));
    assert.ok(W.travel(w,5-first));
    W.challenge(w);
    W.settle(copy,{trial:W.ports[w.at].boss,state:'lost'});
    assert.equal(w.access[first+2],'');
    assert.equal(W.exposed(w),5);
    W.challenge(w);
    W.settle(copy,{trial:W.ports[w.at].boss,state:'lost'});
    assert.equal(w.access[5],'');
    W.travel(w,0);
    openRoute(copy,3-first);
    assert.ok(W.acquire(copy,'trade'));
    assert.equal(copy.fleet.sand,sand+W.prize);
  }
});

test('supply limits, free rescue, resupply and cancelled commissions',()=>{
  const book=Save.fresh(),w=book.waters;
  W.travel(w,1);W.acquire(book,'trade');
  W.travel(w,3);W.acquire(book,'trade');
  assert.equal(w.supply,0);
  assert.equal(W.travel(w,5),false);
  assert.ok(W.travel(w,0));
  W.travel(w,1);W.travel(w,3);
  assert.equal(w.supply,W.capacity);
  W.travel(w,5);
  const trial=W.challenge(w);
  assert.equal(W.settle(book,{trial:5,state:'won'}),'');
  assert.ok(w.siege);
  W.travel(w,0);
  W.travel(w,1);W.travel(w,3);W.travel(w,5);
  assert.equal(W.settle(book,{trial,state:'won'}),'');
  assert.equal(w.access[5],'');
});

function fight(first,defend,station){
  let book=Save.fresh();
  W.travel(book.waters,first);
  W.acquire(book,'trade');
  if(station)assert.ok(W.guard(book.waters));
  W.travel(book.waters,first+2);
  const trial=W.challenge(book.waters),id='trial'+trial;
  let g=new Battle(undefined,'isle',trial);
  g.fleet=book.fleet;g.deploy(0,1);g.embark();
  if(defend){g.build(3,3);g.build(5,3)}
  g.start();
  for(let t=0;t<9000&&g.state==='fight';t++){
    if(t===300){
      book.last=id;book.runs[id]=Save.snapshot(g);
      book=reload(book);g=Save.restore(book.runs[id]);g.fleet=book.fleet;
      assert.equal(W.settle(book,g),'');
    }
    if(defend&&t%60===0&&g.enemies.length){
      for(const h of g.team)h.cast(g);
      g.duo.cast(g);g.flagship();g.surge();
    }
    g.tick(1/60);
  }
  assert.equal(g.state,defend?'won':'lost');
  assert.ok(W.settle(book,g));
  assert.equal(W.settle(book,g),'');
  return book;
}

test('resumed trial captures only the challenged port and changes relations',()=>{
  const book=fight(1,true,false);
  assert.equal(book.waters.access[3],'occupy');
  assert.equal(book.waters.standing[0],0);
  assert.ok(W.travel(book.waters,5));
  assert.equal(W.acquire(book,'ally'),false);
  const sand=book.fleet.sand,trial=W.challenge(book.waters);
  assert.ok(W.settle(book,{trial,state:'won'}));
  assert.equal(book.fleet.sand,sand+W.prize);
});
test('defeat costs a key port, rescue opens the other route, garrison prevents loss',()=>{
  const book=fight(2,false,false);
  assert.equal(book.waters.access[2],'');
  assert.ok(W.travel(book.waters,0));
  openRoute(book,1);
  const safe=fight(2,false,true);
  assert.equal(safe.waters.access[2],'trade');
  assert.equal(safe.waters.guard,2);
  W.travel(safe.waters,0);W.travel(safe.waters,2);
  assert.ok(W.guard(safe.waters));
  assert.equal(safe.waters.guard,0);
});

test('V14 migration, independent snapshots and invalid imports',()=>{
  const book=Save.fresh();delete book.waters;
  assert.deepEqual(reload(book).waters,W.fresh());
  for(const patch of [{at:1},{at:-1},{supply:7},{guard:2},{standing:[0,1]},
    {siege:true},{seen:[]},{access:['home','trade','','','','']},{claimed:true}]){
    book.waters={...W.fresh(),...patch};
    assert.throws(()=>reload(book));
  }
});
