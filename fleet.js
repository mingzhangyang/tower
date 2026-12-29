// Persistent fleet. A branch stores the length of its researched prefix.
const Fleet=(()=>{
  const ships=[
    ['赤日号','烈阳齐射',n=>'全场炮击，造成 '+(80+40*n)+' 点伤害'],
    ['霜羽号','冰封海峡',n=>'全场潮湿 6 秒，冻结 '+(2+.5*n)+' 秒，首领减半'],
    ['翡翠号','生命之泉',n=>'修复灯塔 '+(1+n)+' 点，英雄技能冷却减少 8 秒'],
    ['夜魇号','龙雷裁决',n=>'雷击当前生命最高的敌人，造成其生命上限 '+(10+n*3)+'% 的伤害']
  ];
  const trees=[
    ['炮术',['火药','全塔伤害 +4%'],['瞄具','全塔射程 +4%'],['重弹','火炮伤害 +10%'],['寒芯','冰塔伤害 +12%'],['穿甲','毒弩直伤 +12%'],['引雷','雷塔伤害 +10%'],['快装','全塔攻速 +6%'],['猎王','对首领伤害 +6%']],
    ['潮能',['蓄潮','怒潮冷却 −2 秒'],['电容','电索伤害 +15%'],['寒流','减速增强 5 个百分点'],['涌浪','怒潮伤害 +15%'],['回路','电索冷却 −1 秒'],['腐蚀','持续毒伤 +15%'],['潮印','对潮湿目标增伤 5%'],['共振','旗舰冷却 −4 秒']],
    ['统御',['商路','过波金币 +10'],['锤炼','英雄伤害 +8%'],['回收','售塔返还升至 85%'],['急救','英雄复活加快 25%'],['军饷','过波金币再加 15'],['号角','英雄技能充能加快 10%'],['战意','英雄普攻速度 +12%'],['船医','每守住 3 波修复 1 点']]
  ];
  const fresh=()=>({sand:120,crystal:2,xp:0,active:0,levels:[1,1,1,1],tech:[0,0,0],legacy:null});
  const level=f=>1+Math.floor(Math.sqrt(f.xp/50));
  const next=f=>50*level(f)**2;
  function grant(f,sand,crystal,xp){
    f.sand+=sand;f.crystal+=crystal;f.xp+=xp;
    return {sand,crystal,xp};
  }
  function migrate(b){
    const sum=a=>a.reduce((x,y)=>x+y,0);
    const waves=Math.max(sum(b.mastery),b.deepest+b.furthest+sum(Object.values(b.records).map(r=>r.wave)));
    const honors=sum(b.medals)+b.wins.length+Object.values(b.records).filter(r=>r.life).length+Math.floor(b.deepest/5);
    if(waves||honors)b.fleet.legacy=grant(b.fleet,12*waves+40*honors,Math.floor(waves/5)+honors,10*waves+25*honors);
  }
  function reward(f,wave,win){
    return grant(f,18+(win?45:0),Number(wave%5===0||win),12+(win?30:0));
  }
  function quote(f,ship,id){
    const rank=(ship?f.levels:f.tech)[id];
    if(rank>=(ship?5:8))return null;
    const sand=ship?80*rank:50+25*rank,crystal=ship?rank:Number(rank%4===3);
    const required=ship?rank:1+Math.floor(rank/2);
    const reason=level(f)<required?'需要舰长 Lv.'+required:f.sand<sand?'星砂不足':f.crystal<crystal?'龙晶不足':'';
    return {sand,crystal,reason};
  }
  function buy(f,ship,id){
    if(!Number.isInteger(id)||id<0||id>=(ship?4:3))return false;
    const cost=quote(f,ship,id);
    if(!cost||cost.reason)return false;
    f.sand-=cost.sand;f.crystal-=cost.crystal;
    (ship?f.levels:f.tech)[id]++;
    return true;
  }
  return {ships,trees,fresh,level,next,migrate,reward,quote,buy};
})();
if(typeof module!=='undefined')module.exports=Fleet;
