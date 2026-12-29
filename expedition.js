// Each stop has two waves. Only the chosen branch is saved. Rebuild the
// formation from its ID so a reload cannot reroll a threat or a reward.
function makeExpedition(){
  const dragon={
    name:'风暴龙王',hp:3160,speed:61,size:188,loss:20,pay:220,
    desc:'引雷封锁双塔',tip:'拖塔连接两座雷印台，反击龙王。电索冷却时也有效'
  };
  const dragonTrial={map:'abyss',wave:10,gold:490,towers:[[1,0,0],[2,3,1],[3,2,1],[6,1,0],[5,3],[4,2]]};
  const ports=[
    {name:'晴帆港',map:'isle',danger:'浅滩',hazard:'独眼蟹结队登岛，低潮从石桥抄近路',prize:'商会补给',perk:'获得 140 金币',icon:'i0',
      waves:[['0001000000',.92,1],['101001002011',.83,1.14]]},
    {name:'熔金礁',map:'caldera',danger:'险滩',hazard:'疾行龙掩护红晶盾卫，两路夹击',prize:'熔金弹头',perk:'全塔伤害提高 16%',icon:'r4',
      waves:[['01009001000',.92,1.06],['0102110019001',.79,1.21]]},
    {name:'月涌湾',map:'abyss',danger:'浅滩',hazard:'转潮让旧路上的敌人潮湿，闪鳗会加速',prize:'月光罗盘',perk:'怒潮冷却缩短 5 秒',icon:'r1',
      waves:[['001100B0011020',.77,1.28],['310011A0021011B0',.72,1.55]]},
    {name:'猎风岬',map:'isle',danger:'险滩',hazard:'疾行龙抢桥，幽光祭司在后排治疗',prize:'鹰眼镜片',perk:'全塔射程提高 15%',icon:'r9',
      waves:[['1110310001A00111',.69,1.45],['2191010A13431110B01',.62,1.75]]},
    {name:'鲸骨海峡',map:'caldera',danger:'首领',hazard:'第 6 波破浪鲸将冲刺，冰封可打断',prize:'深海锚链',perk:'每次换防的电索冷却缩短 4 秒',icon:'k0',
      waves:[['403201390021B03110',.63,1.87],['20300316041420111A03',.6,2.15]]},
    {name:'幽星泻湖',map:'abyss',danger:'首领',hazard:'第 6 波噬星海妖跃迁，点击星门派英雄',prize:'星魂契约',perk:'英雄伤害提高 60%，修复 3 点生命',icon:'r11',
      waves:[['320901AA10114013240',.62,1.95],['911B3300819013304B000',.58,2.26]]},
    {name:'守望灯湾',map:'isle',danger:'首领',hazard:'第 8 波深海霸主登岛，撞塔即失守',prize:'灯塔卫队',perk:'修复 6 点生命，获得 240 金币',icon:'i1',
      waves:[['22311B00344A034113219',.58,2.58],['44210035034191102A11403',.58,3.06]]},
    {name:'赤焰王座',map:'caldera',danger:'强敌',hazard:'第 8 波熔甲蟹皇狂暴，落星封锁双塔',prize:'炽焰齿轮',perk:'全塔攻速提高 25%',icon:'r5',
      waves:[['3310900B42A22213043911',.56,2.78],['33092A170413334A01319311',.55,3.48]]},
    {name:'雷暴要塞',map:'abyss',danger:'终点',hazard:'第 10 波风暴龙王降临，拖塔连接两座雷印台',prize:'远征勋章',perk:'按灯塔剩余生命评星，点亮本条航线',icon:'i3',
      waves:[['911B33220113A420439B129414',.51,3.92],['20391AC234114930B0203114A0B',.56,4.65]]}
  ];
  class Expedition{
    constructor(path=[]){this.path=path}
    get current(){return ports[this.path.at(-1)]}
    get code(){return this.path.slice(0,4).reduce((n,id)=>n*2+id%2,0)}
    pending(g){return g.wave>this.path.length*2}
    earned(g,id){return this.path.includes(id)&&g.wave>2*(Math.floor(id/2)+1)}
    plan(wave){return ports[this.path[Math.floor((wave-1)/2)]]?.waves[(wave-1)%2]}
    land(g,id,stages){
      if(g.expedition!==this||g.state!=='ready'||!this.pending(g)||!Number.isInteger(id)||
        !ports[id]||Math.floor(id/2)!==this.path.length)return false;
      this.path.push(id);
      g.stage=stages[ports[id].map];
      g.pads=g.stage.pads.map(p=>({...p,sealed:0}));
      g.prepareTide();
      // Map coordinates, chest identifiers and projectile targets are local.
      g.opened.clear();
      for(const t of g.slots)if(t){delete t.lock;delete t.charge}
      for(const h of g.team)Object.assign(h,g.stage.high[g.stage.fork-(h.second?118:18)]);
      g.modified=true;
      return true;
    }
    clear(g){
      if(g.wave%2)return;
      const id=this.path.at(-1);
      if(id===0)g.gold+=140;
      if(id===5)g.life=Math.min(20,g.life+3);
      if(id===6){g.gold+=240;g.life=Math.min(20,g.life+6)}
    }
  }
  function stormStep(g,e,dt){
    if(e.cast){
      if((e.cast.left-=dt)>1e-8)return;
      const pads=e.cast.pads;
      for(const i of pads)g.pads[i].sealed=4.5;
      e.hp=Math.min(e.max,e.hp+.065*e.max);
      e.cast=null;e.nextCast=4;
      g.emit('thunder',e,pads);
      return;
    }
    if(e.stun||e.frozen||e.push>0||(e.nextCast-=dt)>1e-8)return;
    const active=g.slots.map((t,i)=>t?i:-1).filter(i=>i>=0);
    if(!active.length){e.nextCast=.5;return}
    // Choose one occupied platform and another across the arena. Players
    // can still close the circuit with just one remaining tower.
    const a=active[Math.floor(e.s/130)%active.length],p=g.pads[a];
    const targets=active.length>1?active:g.pads.map((_,i)=>i);
    const gap=i=>Math.hypot(g.pads[i].x-p.x,g.pads[i].y-p.y);
    const b=targets.reduce((best,i)=>gap(i)>gap(best)?i:best,a);
    e.cast={left:3.6,duration:3.6,pads:[a,b]};
    g.emit('cast',e);
  }
  function ground(g,a,b){
    const e=g.boss;
    if(e?.kind!==12||!e.cast||a===b||!e.cast.pads.includes(a)||!e.cast.pads.includes(b)||
      (!g.slots[a]&&!g.slots[b]))return false;
    e.cast=null;e.nextCast=4.2;e.stun=1.9;
    g.emit('ground',e,[a,b]);
    g.damage(e,e.max*.125,'shock',g.pads[b]);
    return true;
  }
  return {Expedition,ports,dragon,dragonTrial,stormStep,ground};
}
if(typeof module!=='undefined')module.exports=makeExpedition;
