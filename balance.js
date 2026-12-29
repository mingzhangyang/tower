// Repeatable combat trials. Use the same towers, no gifts or fleet, both orders.
const {Battle,bonds,trials}=require('./battle');
function fight(ids,trial,path=0){
  const g=new Battle(undefined,trials[trial].map,trial);
  g.deploy(...ids);
  for(const h of g.team)h.specialize(path);
  g.start();
  let casts=0,rest=0;
  for(let i=0;i<7200&&g.state==='fight';i++){
    g.tick(1/60);
    if(i%30)continue;
    if(g.enemies.length>=4||g.boss){
      for(const h of g.team)h.cast(g);
      if(g.duo?.cast(g))casts++;
    }
    if(g.boss?.cast&&trial!==12)g.surge();
    if(g.boss?.cast&&trial===12)g.move(...g.boss.cast.pads);
    rest+=g.team.filter(h=>h.down).length;
  }
  return {win:Number(g.state==='won'),life:g.life,seconds:g.clock,casts,rest};
}
if(require.main===module){
  for(const trial of [5,6,7,8,12]){
    for(const d of [...bonds,{ids:[0],name:'船长单人'}]){
      const rows=[0,1].flatMap(path=>[d.ids,[...d.ids].reverse()].map(ids=>fight(ids,trial,path)));
      const mean=k=>rows.reduce((s,r)=>s+r[k],0)/4;
      console.log(trial,d.name,mean('win'),mean('life'),mean('seconds').toFixed(1),mean('casts'),mean('rest')/2);
    }
  }
}
module.exports=fight;

// Isolate one cast on a high-health boss and on a spread column. No towers
// or basic attacks. Record damage and control on the same six-second clock.
function benchmark(d,boss){
  const g=new Battle();
  g.wave=10;g.deploy(...d.ids);g.slots.fill(null);g.start();g.timer=9;
  for(const h of g.team)h.reload=10;
  for(let i=0;i<(boss?1:8);i++){
    g.spawnEnemy(boss?5:0,boss?5:20);
    const s=1380-136*i;
    Object.assign(g.enemies.at(-1),{s},g.stage.high[s]);
  }
  const units=[...g.enemies];
  g.duo.energy=100;g.duo.cast(g);
  for(let i=0;i<360;i++)g.tick(1/60);
  return [Math.round(units.reduce((n,e)=>n+e.max-Math.max(0,e.hp),0)),Math.round(units[0].s-1380),units.filter(e=>e.wet).length];
}
if(require.main===module){
  console.log('羁绊  霸主伤害 / 前进距离 / 潮湿数  长队伤害 / 领头前进距离 / 潮湿数');
  for(const d of bonds)console.log(d.name,...benchmark(d,true),...benchmark(d,false));
}
