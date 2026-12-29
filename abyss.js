// The two roads follow the marble rings around the eye. They share the dock
// and the last stretch to the lighthouse, even after a tide reversal.
function makeAbyss(sampleRoad,dist,bossKind){
  const dock=sampleRoad([[130,454],[192,449],[264,443],[329,435]]);
  const exit=sampleRoad([[1322,427],[1380,430],[1434,432],[1500,439]]);
  const lane=knots=>[...dock,...sampleRoad([[329,435],...knots,[1322,427]]),...exit];
  const abyss={
    id:'abyss',name:'星渊环港',fork:dock.length,vents:[],routes:['月影道','极光道'],
    high:lane([[385,363],[432,263],[489,194],[575,164],[662,178],[756,219],[856,237],
      [936,227],[1063,180],[1140,175],[1213,206],[1267,287],[1300,377]]),
    low:lane([[389,483],[458,577],[521,631],[599,650],[701,628],[822,609],
      [954,636],[1061,659],[1143,647],[1220,598],[1286,505]]),
    pads:[[538,291],[275,319],[685,506],[330,607],[1385,553],[1092,515],[1132,320],[1376,285]].map(([x,y])=>({x,y})),
    raftHigh:{x:694,y:337},chests:[],bosses:[8,6,7]
  };
  const abyssBeasts=[
    {name:'噬星海妖',hp:1370,speed:66,size:165,loss:20,pay:125,desc:'打开星门向前跃迁',tip:'点击紫色星门派英雄封门，或用怒潮打断跃迁'},
    {name:'红晶盾卫',hp:203,speed:81,size:87,loss:3,pay:19,desc:'晶盾吸收相当于 40% 生命的伤害'},
    {name:'幽光祭司',hp:174,speed:92,size:86,loss:2,pay:18,desc:'每 3 秒治疗附近同伴，首领效果减半'},
    {name:'闪鳗斥候',hp:118,speed:129,size:82,loss:2,pay:15,desc:'周期加速，眩晕或冰封可截停'}
  ];
  const abyssTrial={map:'abyss',wave:5,gold:350,towers:[[1,0],[2,3],[3,2],[6,1]]};
  // Resolve one finite wave on demand. A given wave number always replays
  // the same composition and difficulty without serializing a spawn table.
  // Each character is a base-12 enemy ID. A is the priest, B the eel.
  const first=[
    '0001009000','01001A001110','0019B011100210','11103B0031A103011','20031900801031B020',
    '41009A114032B440210','3111B2030034A44113039','2902204A2133B100320223','44111B33A440430929B111411',
    '2203332644A0033111944B2233'
  ];
  const packs=['02314013','31142032','40421130','11433024','24104302','32031442'];
  function abyssWave(n){
    if(n<=10)return [first[n-1],[1.03,.84,.76,.67,.71,.63,.6,.62,.52,.62][n-1],
      [1,1.1,1.23,1.44,1.62,1.88,2.25,2.63,3.12,3.65][n-1]];
    const lap=Math.floor((n-1)/5),total=Math.min(40,25+lap);
    let order='';
    for(let i=0;i<total;i++){
      const token=packs[(n+Math.floor(i/8)*5)%packs.length][i%8];
      order+=i===7&&n%5===0?bossAt(n):i%Math.max(4,8-lap)===2?'9AB'[(n+i+Math.floor(i/3))%3]:token;
    }
    const health=3.65*Math.pow(1.136,Math.min(78,n-10))*(1+Math.max(n-88,0)/10);
    return [order,Math.max(.33,.59-.008*(n-10)),health];
  }
  function bossAt(wave){
    return abyss.bosses[(Math.ceil(wave/5)-1)%abyss.bosses.length];
  }
  class Depth{
    constructor(){
      this.ranks=[0,0,0];this.cores=0;this.repairs=0;this.score=0;this.elites=0;
    }
    price(i){return i===3?135+75*this.repairs:this.cores?0:190+this.ranks[i]*70}
    forge(g,i){
      if(g.depth!==this||g.state!=='ready'||!Number.isInteger(i)||i<0||i>3)return false;
      const cost=this.price(i);
      if(g.gold<cost||i===3&&g.life>=20)return false;
      g.gold-=cost;
      if(i===3){g.life=Math.min(20,g.life+3);this.repairs++}
      else{this.ranks[i]++;if(!cost)this.cores--}
      if(i===2)g.skill=Math.min(g.skill,g.cooldown);
      g.modified=true;
      return true;
    }
    credit(e,wave){
      if(e.kind>=9)this.elites++;
      this.score+=(e.kind>=9?35:bossKind(e.kind)?250:10)+wave;
    }
    clear(g){
      this.score+=100+5*g.life;
      if(g.wave%5===0)this.cores++;
    }
  }
  function eliteStep(g,e,dt){
    if(e.kind===9)return;
    e.burst=Math.max(0,e.burst-dt);
    if(e.frozen||e.stun||e.push>0){e.burst=0;return}
    if((e.pulse-=dt)>1e-8)return;
    if(e.kind===11){
      e.pulse=3.8;e.burst=.86;g.emit('boltRun',e);return;
    }
    e.pulse=3;
    for(const other of g.enemies){
      if(other===e||other.hp<=0||other.hp>=other.max||dist(e,other)>194)continue;
      other.hp=Math.min(other.max,other.hp+other.max*(bossKind(other.kind) ? .04 : .08));
      g.emit('mend',other,e);
    }
    g.emit('healer',e);
  }
  function portalStep(g,e,dt){
    if(e.cast&&e.push>0){g.interrupt(e);return}
    if(!e.cast){
      // Do not open a gate on a lane until the monster has chosen it.
      if(e.s<g.stage.fork||e.stun||e.frozen||e.push>0||(e.nextCast-=dt)>1e-8)return;
      const gate=Math.min(e.route.length-2,Math.floor(e.s+328));
      if(gate-e.s<95)return;
      e.cast={left:2.8,duration:2.8,gate};
      g.emit('cast',e);
    }
    const target=e.route[e.cast.gate];
    if(g.team.some(h=>!h.jump&&!h.down&&dist(h,target)<113)){
      g.interrupt(e);g.emit('seal',target);return;
    }
    if((e.cast.left-=dt)>1e-8)return;
    const from={x:e.x,y:e.y};
    e.s=e.cast.gate;Object.assign(e,target);e.cast=null;e.nextCast=5.5;
    g.emit('warp',from,e);
  }
  return {abyss,abyssBeasts,abyssTrial,abyssWave,bossAt,Depth,eliteStep,portalStep};
}
if(typeof module!=='undefined')module.exports=makeAbyss;
