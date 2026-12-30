const WorldMap=(()=>{
  const sites=[[14,50],[38,21],[38,79],[66,21],[66,79],[89,50]];
  const status={home:'母港',trade:'通商',ally:'盟港',occupy:'占领'};
  let focus=0;
  function handle(val){
    const w=journal.waters;
    if(val==='world')focus=w.at;
    else if(modal==='world'&&val.startsWith('world-')){
      const action=val.slice(6);
      if(action.startsWith('view'))focus=Number(action.at(-1));
      else if(action==='return'){Waters.travel(w,0);focus=0}
      else if(action==='go')Waters.travel(w,focus);
      else if(focus===w.at){
        if(action==='fight'){
          const boss=Waters.challenge(w);
          if(boss){saveNow();selectGame(trials[boss].map,boss);return true}
        }else if(action==='guard')Waters.guard(w);
        else if(action==='ally'||action==='trade')Waters.acquire(journal,action);
      }
    }else return false;
    show('world');
    return true;
  }
  function panel(){
    const w=journal.waters,{ports,factions,capacity,prize,goal}=Waters;
    const button=(key,title,cls='navyBtn',disabled=false)=>
      '<button class="'+cls+'" data-act="'+key+'"'+(disabled?' disabled':'')+'>'+title+'</button>';
    const lines=Waters.routes.map(([a,b])=>{
      const other=a===w.at?b:b===w.at?a:null;
      const cls=other!==null&&!Waters.blocked(w,other)?'plotted':w.access[a]&&w.access[b]?'sailed':'';
      return '<path class="'+cls+'" d="M'+sites[a].map(v=>v*10)+' L'+sites[b].map(v=>v*10)+'"/>';
    }).join('');
    const islands=ports.map((p,i)=>{
      const here=i===w.at,open=!Waters.blocked(w,i);
      const label=(i&&w.guard===i?'驻 · ':here?'⚑ ':'')+p.name;
      return '<button class="port '+(i===focus?'inspect':here||open?'open':'future')+
        '" data-act="world-view'+i+'" style="left:'+sites[i][0]+'%;top:'+sites[i][1]+'%" aria-pressed="'+(i===focus)+'">'+
        '<img class="portArt" src="'+artURL('port'+p.icon)+'" alt=""><span>'+label+'</span>'+
        (here?'<i></i>':'')+'<small>'+(status[w.access[i]]||(w.seen[i]?'未开放':'未探索'))+'</small></button>';
    }).join('');
    const p=ports[focus],side=p.side;
    const destination=focus===goal?'禁忌远征':p.gate==='sail-expedition'?'风暴航线':
      focus?stages[p.gate.slice(5)].name:'母港';
    let hint='',actions='';
    if(focus!==w.at){
      const reason=Waters.blocked(w,focus);
      hint=w.access[focus]?'补满物资，可进入'+destination+'。':
        '开放后可进入'+destination+'。委托需 2 补给。';
      actions=button('world-go',reason||(!focus?'免费返航':'航行 · −1 补给'),'gold',!!reason);
      actions+=button('world-view'+w.at,'定位 · '+ports[w.at].name);
    }else if(!focus){
      hint='点选雪帆湾或珊瑚滩出发。沿金色航道前进，到达东面的星落港。';
      actions=button('sail-expedition','风暴航线','blue')+button('forbidden','禁忌远征')+button('maps','全部战役与试炼');
    }else if(w.access[focus]){
      const guard=ports[w.guard];
      hint=(w.supply?'再次靠港补满物资。':'补给耗尽，请免费返航。')+'一支卫队可保护一港。';
      actions=button(p.gate,'进入 · '+destination,'gold')+
        button('world-guard',w.guard===focus?'撤回驻防':w.guard?'调防自'+guard.name:'派遣驻防','blue');
    }else{
      const risk=Waters.exposed(w);
      hint=(side<2?'委托关系 +2，占领 −2。':'')+(risk>0?'战败将失去'+ports[risk].name+'。':'战败不失港。');
      actions=button('world-trade',p.cargo+' · −2 补给','gold',w.supply<2);
      if(side<2)actions+=button('world-ally','结盟 · 关系 ≥ 2','blue',w.standing[side]<2);
      actions+=button('world-fight',(w.siege?'续战':'攻占')+' · '+beasts[p.boss].name);
    }
    const objective=w.claimed?'星落港首奖已领取':'首开星落港 · +'+prize+' 星砂';
    return '<div class="oceanMap fleetScene waters'+(reduced?' calm':'')+'" style="background-image:url('+artURL('ocean')+')">'+
      '<div class="chartTop">'+button('home','‹　母港')+'<strong>双潮海峡</strong>'+
      '<b>补给 '+w.supply+' / '+capacity+'</b>'+button('world-return','免费返航','navyBtn',!w.at)+'</div>'+
      '<div class="seaLanes"><svg class="courses" viewBox="0 0 1000 1000" preserveAspectRatio="none">'+lines+'</svg>'+islands+'</div>'+
      '<section class="portOrders"><strong>'+p.name+'</strong><b>'+(focus?factions[side]+' · '+(status[w.access[focus]]||'未开放'):'世界海图')+'</b>'+
      '<div>'+hint+'</div>'+actions+'</section>'+
      '<footer><b>'+(storageOK?objective:'存储不可用，请导出备份')+'</b><span>'+factions[0]+'　'+w.standing[0]+'</span><span>'+factions[1]+'　'+w.standing[1]+'</span>'+
      button('maps','选择海域 ›')+'</footer></div>';
  }
  return {handle,panel};
})();
