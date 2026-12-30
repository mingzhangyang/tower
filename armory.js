// Each hero owns a fixed rack. Item index = set * 2 + slot.
// Store choices only. Recompute all bonuses from the installed rules.
const Armory=(()=>{
  const sets=['破浪','逐风'];
  const bonuses=['对地面与舰船普攻 +35%','普攻可打高空，对空普攻 +35%'];
  const weapons=['重锚','潮杖','熔锤','双刃'];
  const traits=['锋锐 · 威力 +5%','远望 · 射程 +20','迅捷 · 冷却 −5%'];
  const paths=[
    ['巨浪 · 锚半径 +65','锁空 · 可锚高空，压低 6 秒'],
    ['长潮 · 漩涡持续 9 秒','激流 · 每 0.5 秒脉冲'],
    ['长燃 · 超频持续 10 秒','熔芯 · 分射伤害升至 85%'],
    ['处决 · 斩杀线升至 45%','连影 · 额外追击一人']
  ];
  const fresh=()=>Array.from({length:4},()=>({items:[-1,-1,-1,-1],slots:[-1,-1],path:-1}));
  function decode(data){
    const check=ok=>{if(!ok)throw Error('无效的英雄装备')};
    const valid=(n,max)=>Number.isInteger(n)&&n>=-1&&n<=max;
    check(Array.isArray(data)&&data.length===4);
    return data.map(({items,slots,path})=>{
      check(Array.isArray(items)&&items.length===4&&items.every(n=>valid(n,2)));
      check(Array.isArray(slots)&&slots.length===2&&slots.every((n,i)=>
        valid(n,3)&&(n===-1||n%2===i&&items[n]>=0)));
      check(valid(path,1)&&(path===-1||items[0]>=0||items[2]>=0));
      return {items:items.slice(),slots:slots.slice(),path};
    });
  }
  function stats(rack){
    const [weapon,charm]=rack.slots;
    const rolls=rack.slots.map(i=>rack.items[i]);
    const count=id=>rolls.filter(n=>n===id).length;
    return {
      power:(weapon===0?12:weapon===2?6:0)+5*count(0),
      range:(weapon===2?30:0)+20*count(1),
      haste:(charm===1?8:charm===3?12:0)+5*count(2),
      set:weapon>=0&&charm===weapon+1?weapon/2:-1,
      path:weapon>=0?rack.path:-1
    };
  }
  function change(rack,fleet,action,i,random=Math.random){
    if(!Number.isInteger(i)||i<0||i>3)return false;
    const old=rack.items[i];
    if(action==='craft'||action==='roll'){
      const craft=action==='craft',cost=craft?12:6;
      if(craft!==(old===-1)||fleet.sand<cost)return false;
      const pool=[0,1,2].filter(n=>n!==old);
      rack.items[i]=pool[Math.floor(random()*pool.length)];
      fleet.sand-=cost;
    }else if(action==='wear'){
      if(old===-1)return false;
      rack.slots[i%2]=rack.slots[i%2]===i?-1:i;
    }else if(action==='evolve'){
      if(i>1||rack.slots[0]<0||rack.path===i)return false;
      if(rack.path===-1){
        if(fleet.crystal<1)return false;
        fleet.crystal--;
      }
      rack.path=i;
    }else return false;
    return true;
  }
  return {fresh,decode,stats,change,sets,bonuses,weapons,traits,paths};
})();
if(typeof module!=='undefined')module.exports=Armory;
