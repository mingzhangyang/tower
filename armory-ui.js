const Workshop=(()=>{
  let hero=0,item=0;
  function handle(val){
    if(val==='workshop'){
      hero=journal.lineup[0];item=0;
    }else if(modal==='workshop'&&val.startsWith('gear-')){
      const [,action,index]=val.split('-'),i=Number(index);
      if(action==='hero')hero=i;
      else if(action==='item')item=i;
      else{
        // Replace the rack array so a battle already underway keeps its snapshot.
        const next=journal.armory?Armory.decode(journal.armory):Armory.fresh();
        if(!Armory.change(next[hero],journal.fleet,action,i))return true;
        journal.armory=next;
        if(game.canRecruit){
          game.armory=next;
          for(const h of game.team)h.outfit(next);
          sync();
        }
      }
    }else return false;
    show('workshop');return true;
  }
  function panel(){
    const f=journal.fleet,r=(journal.armory||Armory.fresh())[hero];
    const button=(action,i,label,cls='navyBtn',disabled=false)=>
      '<button class="'+cls+'" data-act="gear-'+action+'-'+i+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
    const people=roster.map((h,i)=>{
      const role=['主将','副将'][journal.lineup.indexOf(i)]||'';
      return button('hero',i,'<img src="'+artURL('h'+i)+'" alt=""><span>'+h.name+'<small>'+role+'</small></span>',
        'navyBtn'+(i===hero?' chosen':''));
    }).join('');
    const name=i=>Armory.sets[i>>1]+' · '+(i%2?'护符':Armory.weapons[hero]);
    const list=r.items.map((roll,i)=>button('item',i,
      '<img src="'+artURL(i%2?'r'+(i===1?2:7):'k'+hero)+'" alt=""><span>'+name(i)+
      '　'+['威力 +12%','冷却 −8%','威力 +6% · 射程 +30','冷却 −12%'][i]+
      '<small>'+(roll<0?'未锻造 · 随机词条':Armory.traits[roll])+'</small></span>'+
      (r.slots.includes(i)?'<b>已穿戴</b>':''),'navyBtn'+(item===i?' chosen':''))).join('');
    const worn=r.slots.includes(item),owned=r.items[item]>=0;
    const slots=r.slots.slice();
    slots[item%2]=worn?-1:item;
    const before=Armory.stats(r),after=Armory.stats({...r,slots});
    const compare=(key,label,unit)=>'<div>'+label+'　'+before[key]+unit+' → <b>'+after[key]+unit+'</b></div>';
    const set=s=>s.set<0?'无':Armory.sets[s.set];
    const moves=owned?button('wear',item,worn?'卸下':'穿戴','gold')+
      button('roll',item,'重铸 · 6 星砂','blue',f.sand<6):button('craft',item,'锻造 · 12 星砂','gold',f.sand<12);
    const evolution=Armory.paths[hero].map((desc,i)=>button('evolve',i,
      (r.path===i?'✓ ':'')+desc,'navyBtn'+(r.path===i?' chosen':''),r.slots[0]<0||r.path===i||r.path<0&&!f.crystal)).join('');
    const hint=!storageOK?'存储不可用，请导出备份':game.canRecruit?'当前编队立即生效':'当前战局已锁定，下局生效';
    return '<div class="fleetPane workshop"><div>'+people+'</div><div>'+list+'</div>'+
      '<section><strong>'+name(item)+' · '+(worn?'卸下':owned?'换装':'基础')+'预览</strong>'+
      compare('power','威力','%')+compare('range','射程','')+compare('haste','冷却缩减','%')+
      '<div>套装　'+set(before)+' → <b>'+set(after)+'</b></div><small>'+Armory.sets[item>>1]+'两件 · '+Armory.bonuses[item>>1]+'</small>'+
      '<aside>'+moves+'</aside><strong>武器进化 · '+(r.slots[0]<0?'请先穿戴武器':r.path<0?'解锁需 1 龙晶':'可免费切换')+'</strong>'+
      evolution+'<small>'+hint+'</small></section></div>';
  }
  return {panel,handle};
})();
