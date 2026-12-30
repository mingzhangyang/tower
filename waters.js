// Port indices are persistent. A passage can be explored from either end.
const Waters=(()=>{
  const factions=['北辰商会','南风盟','自由港'];
  const ports=[
    {name:'舰队母港',icon:0},
    {name:'雪帆湾',icon:2,side:0,boss:6,gate:'sail-caldera',cargo:'运送药材'},
    {name:'珊瑚滩',icon:0,side:1,boss:5,gate:'sail-isle',cargo:'护送船匠'},
    {name:'霜岩堡',icon:1,side:0,boss:7,gate:'sail-strait',cargo:'运送铁矿'},
    {name:'雷鸣礁',icon:3,side:1,boss:12,gate:'sail-expedition',cargo:'修复灯标'},
    {name:'星落港',icon:3,side:2,boss:21,gate:'forbidden',cargo:'重建码头'}
  ];
  const routes=[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[3,4]];
  const capacity=6,prize=36,goal=5;
  const fresh=()=>({at:0,supply:capacity,standing:[0,0],access:['home','','','','',''],
    seen:[true,false,false,false,false,false],guard:0,siege:false,claimed:false});
  const adjacent=(a,b)=>a!==b&&routes.some(pair=>pair.includes(a)&&pair.includes(b));
  function blocked(w,to){
    if(!to)return ''; // Rescue tow is always available.
    if(!adjacent(w.at,to))return '请选择相邻港口';
    if(!w.access[w.at])return '先取得本港使用权';
    if(!w.supply)return '补给耗尽，请返航';
    return '';
  }
  function travel(w,to){
    if(!Number.isInteger(to)||!ports[to]||to===w.at||blocked(w,to))return false;
    w.at=to;
    w.seen[to]=true;
    w.siege=false;
    w.supply=w.access[to]?capacity:w.supply-1;
    return true;
  }
  function acquire(book,kind){
    const w=book.waters,i=w.at,{side}=ports[i];
    if(w.access[i])return false;
    if(kind==='trade'){
      if(w.supply<2)return false;
      w.supply-=2;
      if(side<2)w.standing[side]=Math.min(4,w.standing[side]+2);
    }else if(kind==='ally'){
      if(i===goal||w.standing[side]<2)return false;
      w.supply=capacity;
    }else if(kind==='occupy'){
      if(!w.siege)return false;
      if(side<2)w.standing[side]=Math.max(-2,w.standing[side]-2);
    }else return false;
    w.access[i]=kind;
    w.siege=false;
    if(i===goal&&!w.claimed){
      w.claimed=true;
      book.fleet.sand+=prize;
    }
    return true;
  }
  function guard(w){
    if(!w.at||!w.access[w.at])return false;
    w.guard=w.guard===w.at?0:w.at;
    return true;
  }
  // Only an explicitly commissioned trial can change the map. Departing
  // cancels the commission without discarding the regular trial checkpoint.
  function challenge(w){
    if(w.access[w.at])return false;
    w.siege=true;
    return ports[w.at].boss;
  }
  function exposed(w){
    return ports.findIndex((p,i)=>i&&i!==w.guard&&w.access[i]&&adjacent(w.at,i));
  }
  function settle(book,g){
    const w=book.waters,p=ports[w.at];
    if(!w.siege||g.trial!==p.boss)return '';
    if(g.state==='won'){
      acquire(book,'occupy');
      return '已占领'+p.name;
    }
    if(g.state!=='lost')return '';
    w.siege=false;
    const i=exposed(w);
    if(i<0)return '未失去港口';
    w.access[i]='';
    return ports[i].name+'失守';
  }
  function decode(raw){
    const check=ok=>{if(!ok)throw Error('无效的世界海图')};
    const index=n=>Number.isInteger(n)&&n>=0&&n<ports.length;
    const list=(v,n,test)=>{check(Array.isArray(v)&&v.length===n&&v.every(test));return v.slice()};
    const {at,supply,guard,siege,claimed}=raw;
    check(index(at)&&index(guard)&&Number.isInteger(supply)&&supply>=0&&supply<=capacity);
    const standing=list(raw.standing,2,n=>[-2,0,2,4].includes(n));
    const seen=list(raw.seen,ports.length,v=>typeof v==='boolean');
    const access=list(raw.access,ports.length,(v,i)=>i===0?v==='home':
      ['','trade','occupy'].includes(v)||v==='ally'&&i!==goal);
    check(seen[at]&&access.every((v,i)=>!v||seen[i])&&access[guard]);
    check(typeof siege==='boolean'&&(!siege||!access[at]));
    check(typeof claimed==='boolean'&&(!access[goal]||claimed)&&(!claimed||seen[goal]));
    return {at,supply,standing,access,seen,guard,siege,claimed};
  }
  return {ports,routes,factions,capacity,prize,goal,fresh,blocked,travel,acquire,guard,challenge,exposed,settle,decode};
})();
if(typeof module!=='undefined')module.exports=Waters;
