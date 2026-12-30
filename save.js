// Compact checkpoints. Routes, pad references, targets and firing towers
// regain object identity on load. Particles and audio are intentionally transient.
const Save=(()=>{
  const sim=typeof module==='undefined'?{War,Battle,Resonance,Hero,beasts,branches,Voyage,winds,bossKind,Expedition,ports}:require('./battle');
  const waters=typeof module==='undefined'?Waters:require('./waters');
  const equipment=typeof module==='undefined'?Armory:require('./armory');
  const fleetAPI=typeof module==='undefined'?Fleet:require('./fleet');
  const slots=['caldera','isle','trial5','trial6','trial7','abyss','trial8','expedition','trial12','strait','trial21','trial22'];
  const key=g=>g.expedition?'expedition':g.trial?'trial'+g.trial:g.stage.id;
  const fresh=()=>({version:12,waters:waters.fresh(),pairedWaves:0,lineup:[0,1],fleet:fleetAPI.fresh(),medals:Array(16).fill(0),furthest:0,deepest:0,highScore:0,discovered:[],visited:[],last:'expedition',runs:{},mastery:[0,0,0,0],gifts:[],wins:[],
    records:{strait:{wave:0,life:0},isle:{wave:0,life:0},caldera:{wave:0,life:0}},settings:null});
  const stars=life=>life===20?3:life>=10?2:life>0?1:0;
  function award(book,g){
    const completed=g.state==='won'?g.wave:g.wave-1;
    if(g.mate)book.pairedWaves++;
    for(const h of g.team)book.mastery[h.id]++;
    g.payout=fleetAPI.reward(book.fleet,completed,g.state==='won');
    if(g.expedition){
      book.furthest=Math.max(book.furthest,completed);
      const id=g.expedition.code;
      if(g.state==='won')book.medals[id]=Math.max(book.medals[id],stars(g.life));
    }else if(g.depth){
      book.deepest=Math.max(book.deepest,completed);
      book.highScore=Math.max(book.highScore,g.depth.score);
    }else if(g.trial){
      if(!book.wins.includes(g.trial))book.wins.push(g.trial);
    }else{
      const record=book.records[g.stage.id];
      record.wave=Math.max(record.wave,completed);
      if(completed===10)record.life=Math.max(record.life,g.life);
    }
  }
  function snapshot(g){
    const enemies=[...new Set([...g.enemies,...g.shots.map(s=>s.target)])];
    const reserve=[...new Set(g.shots.map(s=>s.tower).filter(t=>t&&!g.slots.includes(t)))];
    const w=g.wire;
    return JSON.parse(JSON.stringify({
      armory:g.r?undefined:g.armory,path:g.expedition?.path,depth:g.depth,voyage:g.voyage,map:g.stage.id,trial:g.trial,state:g.state,wave:g.wave,gold:g.gold,life:g.life,kills:g.kills,
      dive:g.dive,ship:g.ship,ice:g.ice,mines:g.mines,rounds:g.rounds,fleetCD:g.fleetCD,clock:g.clock,uid:g.uid,spawn:g.spawn,timer:g.timer,skill:g.skill,wireCD:g.wireCD,
      modified:g.modified,opened:[...g.opened],boons:[...g.boons],choices:g.state==='pick'?g.choices:null,
      reactions:g.reactions,tide:g.tide,hero:g.hero,mate:g.mate||undefined,duo:g.duo||undefined,second:g.mate?!!g.second:undefined,slots:g.slots,seals:g.pads.map(p=>p.sealed),
      pools:g.pools,wire:w&&{a:g.pads.indexOf(w.a),b:g.pads.indexOf(w.b),left:w.left,caught:[...w.caught]},
      count:g.enemies.length,
      enemies:enemies.map(e=>({...e,route:e.route===g.stage.high?'high':'low'})),
      reserve,shots:g.shots.map(s=>({...s,target:enemies.indexOf(s.target),
        tower:s.tower?[...g.slots,...reserve].indexOf(s.tower):undefined}))
    }));
  }
  // Only copy declared fields from imported JSON. Reconstruct static labels,
  // attributes and descriptions from the installed game.
  function check(ok){if(!ok)throw Error('无效的航海存档')}
  function num(v,min=-1e8,max=1e8){check(Number.isFinite(v)&&v>=min&&v<=max);return v}
  function int(v,max,min=0){check(Number.isInteger(v));return num(v,min,max)}
  function list(v,max,min=0){check(Array.isArray(v));int(v.length,max,min);return v}
  function bool(v){check(typeof v==='boolean');return v}
  function fields(src,keys){
    const value={};
    for(const k of keys.split(' '))value[k]=num(src[k]);
    return value;
  }
  const point=p=>fields(p,'x y');
  function tower(t){
    if(t===null)return null;
    const type=int(t.type,5),level=int(t.level,3,1);
    const branch=level===3?int(t.branch,2):null;
    const result={type,level,branch,...fields(t,'attacks cd recoil bearing spent')};
    if(t.priority!=null)result.priority=int(t.priority,5);
    if(t.lock!=null){result.lock=int(t.lock,4e7);result.charge=int(t.charge,4)}
    return result;
  }
  function unique(v,count,max,min=0){
    const ids=list(v,count,min).map(n=>int(n,max));
    check(new Set(ids).size===ids.length);
    return ids;
  }
  function loadVoyage(raw,g){
    const v=new sim.Voyage();
    v.owned=unique(raw.owned,g.trial?2:4,11);
    v.seen=unique(raw.seen,g.trial?0:3,5);
    // A migrated campaign may have missed earlier encounters. It can never
    // have consumed a future encounter or earned two relics at the same stop.
    const stops=[3,6,9].filter(w=>g.wave>=w).length;
    if(!g.trial)check(v.owned.length<=1+v.seen.length&&v.seen.length<=stops);
    v.rerolled=bool(raw.rerolled);
    v.count=int(raw.count,50);
    v.crowned=bool(raw.crowned);
    v.gun=num(raw.gun,0,6);v.fury=num(raw.fury,0,4);v.boots=num(raw.boots,0,5);
    if(raw.wind!==null){
      check(typeof raw.wind==='string'&&Object.hasOwn(sim.winds,raw.wind)&&!g.trial&&v.seen.length>0&&[3,6,9].includes(g.wave));
      v.wind=raw.wind;
    }
    if(raw.offer!==null){
      check(!g.trial&&g.state==='ready'&&!v.wind&&v.owned.length<4);
      const scene=int(raw.offer.scene,5,-1),n=scene<0?3:2;
      check(scene<0?g.wave===1&&!g.clock&&v.owned.length===0:
        [3,6,9].includes(g.wave)&&v.seen.length<stops&&!v.seen.includes(scene));
      const pool=unique(raw.offer.pool,n,11,n);
      check(pool.every(i=>!v.has(i))&&new Set(pool.map(i=>Math.floor(i/4))).size===n);
      v.offer={scene,pool};
    }
    return v;
  }
  function restore(s,emit){
    check(['caldera','isle','abyss','strait'].includes(s.map)&&[0,5,6,7,8,12,21,22].includes(s.trial));
    const g=new sim.Battle(emit,s.map,s.trial);
    check(g.stage.id===s.map&&(!s.trial||s.wave===g.wave));
    check(['fight','ready','pick'].includes(s.state));
    g.state=s.state;g.wave=int(s.wave,g.depth?1e6:10,1);
    if(s.path!==undefined){
      check(!g.trial&&s.depth===undefined&&g.wave<=10);
      const n=Math.ceil(g.wave/2);
      // A new leg may be awaiting a landing. At wave 7 the blessing is
      // resolved before the fourth landing.
      const crossing=g.wave%2===1&&g.state!=='fight';
      const path=list(s.path,n,crossing?n-1:n)
        .map((id,i)=>int(id,Math.min(8,2*i+1),2*i));
      g.expedition=new sim.Expedition(path);
      delete g.depth;
      check((g.expedition.current?.map||'isle')===s.map);
      check(g.state!=='pick'||[4,7,10].includes(g.wave));
      if(g.state==='pick'&&g.wave===7)check(g.atSea);
      if(g.atSea)check(!s.count&&!s.shots.length&&!s.wire);
    }
    if(g.depth){
      const d=s.depth;
      if(d.sky){check(g.wave>=11);g.depth.sky=bool(d.sky)}
      g.depth.ranks=list(d.ranks,3,3).map(n=>int(n,10000));
      g.depth.cores=int(d.cores,Math.floor((g.wave-1)/5));
      g.depth.score=int(d.score,1e15);
      g.depth.repairs=int(d.repairs,10000);g.depth.elites=int(d.elites,4e7);
      check(g.state!=='pick'||[4,7,10].includes(g.wave));
    }else check(s.depth===undefined);
    if(s.voyage!==undefined)g.voyage=loadVoyage(s.voyage,g);
    g.life=int(s.life,20,1);g.gold=int(s.gold,1e7);
    g.kills=int(s.kills,4e7);g.uid=int(s.uid,4e7);
    g.fleetCD=s.fleetCD===undefined?0:num(s.fleetCD,0,28);
    if(g.ship){
      if(s.dive!==undefined){
        const d=s.dive;
        g.dive={below:bool(d.below),cooldown:num(d.cooldown,0,8),used:unique(d.used,g.trial===22?3:0,2)};
      }else check(g.trial!==22);
      g.ship={...fields(s.ship,'x y turn cd repair'),gun:int(s.ship.gun,2),shield:num(s.ship.shield,0,100)};
    }
    g.ice=list(s.ice??[],128).map(p=>fields(p,'x y radius left'));
    g.mines=list(s.mines??[],256).map(m=>fields(m,'x y left dmg fuse'));
    g.rounds=list(s.rounds??[],256).map(r=>{
      check(['flak','torpedo','rain','missile','pierce','flame','frost','bolt','ghost'].includes(r.key));
      return {...fields(r,'x y dmg left angle'),key:r.key,id:int(r.id,4e7)};
    });
    g.modified=bool(s.modified);
    Object.assign(g,fields(s,'clock skill wireCD'));
    if(s.spawn!=null){
      g.spawn=int(s.spawn,g.state==='fight'?g.order.length:50);g.timer=num(s.timer);
    }else check(g.state==='ready'&&!g.clock);
    g.boons=new Set(list(s.boons,3).map(n=>int(n,7)));
    g.opened=new Set(list(s.opened,2).map(n=>int(n,1700)));
    if(g.state==='pick'){
      g.choices=list(s.choices,3,3).map(n=>int(n,7));
      check(!g.trial&&new Set([...g.boons,...g.choices]).size===g.boons.size+3);
    }
    g.reactions=fields(s.reactions,Object.keys(g.reactions).join(' '));
    g.tide={high:bool(s.tide.high),level:num(s.tide.level,0,1),duration:num(s.tide.duration,.1,10),left:num(s.tide.left,0,10)};
    g.positionRaft();
    list(s.seals,8,8).forEach((v,i)=>g.pads[i].sealed=num(v,0,4.5));
    g.slots=list(s.slots,8,8).map(tower);
    if(s.armory!==undefined)g.armory=equipment.decode(s.armory);
    function member(h,second=false){
      const hero=new sim.Hero(g,int(h.id,3));
      if(second)hero.second=true;
      if(h.barrier!=null)hero.barrier=num(h.barrier,0,100);
      Object.assign(hero,fields(h,'x y hp down cd reload boost face'),{xp:int(h.xp,4e7+50),path:h.path===null?null:int(h.path,1)});
      hero.holding=list(h.holding,h.id===0?2:1).map(n=>int(n,4e7));
      if(h.jump)hero.jump={from:point(h.jump.from),to:point(h.jump.to),time:num(h.jump.time),duration:num(h.jump.duration,.01,5)};
      if(h.zone)hero.zone=fields(h.zone,'x y left timer');
      return hero;
    }
    g.hero=member(s.hero);
    if(s.mate){
      g.mate=member(s.mate,true);
      check(g.hero.id!==g.mate.id);
      g.second=bool(s.second);
      const d=s.duo,f=d.field;
      const duo=g.duo=new sim.Resonance(g.hero.id,g.mate.id);
      check(d.id===duo.id);
      duo.energy=num(d.energy,0,100);duo.budget=num(d.budget,0,18);duo.cd=num(d.cd,0,24);
      if(f){
        check(g.state==='fight'&&duo.cd>0);
        duo.field={...(f.z!=null?{z:num(f.z)}:{}),...(f.lane!=null&&(g.ship||g.depth?.sky)?{lane:int(f.lane,5)}:{}),...point(f),s:num(f.s,0,10000),high:bool(f.high),time:num(f.time,0,6),pulse:int(f.pulse,10)};
      }
    }else check(!s.duo);
    if(g.duo?.id!==1||!g.duo.field)check(!g.team.some(h=>h.barrier));
    const w=s.wire;
    if(w){
      check(w.a!==w.b);
      g.wire={a:g.pads[int(w.a,7)],b:g.pads[int(w.b,7)],left:num(w.left,0,4),
        caught:new Set(list(w.caught,50).map(n=>int(n,4e7)))};
    }
    g.pools=list(s.pools,128).map(p=>fields(p,'x y left dps radius'));
    const enemies=list(s.enemies,100).map(e=>{
      const kind=int(e.kind,g.trial===22?22:g.ship?21:g.depth?.sky?20:g.expedition||g.trial===12?12:s.map==='abyss'?11:7);
      if(kind===12)check(s.map==='abyss'&&g.wave===10);
      check(['high','low'].includes(e.route));
      if(g.ship)check(kind<5||kind>=13);
      if(g.depth?.sky)check(kind<=11||kind>=17);
      const route=kind>=13?sim.War.flightPath(g,int(e.lane,5)):g.stage[e.route];
      check(route);
      const unit={...sim.beasts[kind],kind,route,id:int(e.id,4e7),s:num(e.s,0,route.length+100),
        hp:num(e.hp,-1e12,1e14),max:num(e.max,1,1e14),
        ...fields(e,'x y frozen exposed ember shatterCD freezeCD stun slow wet poison venom flash push')};
      if(kind>=13){
        const n=kind===21?4:kind===20?2:0;
        Object.assign(unit,fields(e,'z heading age reveal low cd warn fire'),{
          lane:e.lane,hidden:bool(e.hidden),air:bool(e.air),aim:int(e.aim,7,-1),phase:int(e.phase,3,1),
          side:int(e.side,1),focus:int(e.focus,Math.max(0,n-1),-1),landed:bool(e.landed),
          parts:list(e.parts,n,n).map(v=>num(v,0,unit.max))});
        if(unit.warn>0)check(unit.aim>=0);
        check(unit.air===(kind===21?unit.phase>1:sim.beasts[kind].air));
        check((kind>=17&&kind<=20?[2,3,4]:[0,1,5]).includes(e.lane));
        check(kind===21||unit.phase===1);
        check(!unit.hidden||kind===16||kind===22);
        if(kind===22){
          check(unit.age>=0&&unit.reveal>=0&&unit.reveal<=5&&!e.cast);
          const depth=sim.War.layer(unit.age);
          check(unit.z===depth.z&&unit.hidden===(depth.stealth&&!unit.reveal));
        }
        if(kind===14){
          unit.unload=num(e.unload,-1,1.1);
          if(unit.unload>0)unit.berth=int(e.berth,1);
        }
        if(e.escort){check(kind===17);unit.escort=bool(e.escort)}
        if(kind===20)unit.shield=num(e.shield,0,unit.max);
      }
      if(e.brand){check(g.duo?.id===5&&g.duo.field);unit.brand=bool(e.brand)}
      if(e.back!=null||e.push>0)unit.back=num(e.back);
      if(kind===9)unit.shield=num(e.shield,0,Math.round(unit.max*.4));
      if(kind===10||kind===11){
        unit.pulse=num(e.pulse,0,4);unit.burst=num(e.burst,0,1);
      }
      if(sim.bossKind(kind)){
        Object.assign(unit,fields(e,'nextCast dash'),{rage:bool(e.rage),cast:null});
        if(e.cast){
          unit.cast=fields(e.cast,'left duration');
          if(kind===8){
            check(unit.cast.duration===2.8&&unit.cast.left>0&&unit.cast.left<=unit.cast.duration);
            unit.cast.gate=int(e.cast.gate,route.length-2,g.stage.fork);
          }
          if(kind===12){
            check(unit.cast.duration===3.6&&unit.cast.left>0&&unit.cast.left<=3.6);
            unit.cast.pads=unique(e.cast.pads,2,7,2);
          }
          if(kind===7)unit.cast.pads=list(e.cast.pads,2,1).map(i=>int(i,7));
        }
      }
      return unit;
    });
    g.enemies=enemies.slice(0,int(s.count,enemies.length));
    const guns=g.slots.concat(list(s.reserve,32).map(tower));
    g.shots=list(s.shots,180).map(b=>{
      check([0,2,4].includes(b.type));
      const shot={type:b.type,target:enemies[int(b.target,enemies.length-1)],dmg:num(b.dmg),duration:num(b.duration,.01,5),time:num(b.time)};
      if(b.type!==4){
        shot.port=int(b.port,2);shot.level=int(b.level,3,1);
        if(b.key!==undefined){
          check(sim.branches[b.type].some(v=>v.key===b.key));shot.key=b.key;
        }
      }
      if(b.from)shot.from=point(b.from);
      else{
        shot.origin={...point(b.origin),sealed:num(b.origin.sealed)};
        shot.tower=guns[int(b.tower,guns.length-1)];
        check(shot.tower&&b.time<0);
      }
      return shot;
    });
    return g;
  }
  function decode(text){
    check(text.length<2e6);
    const raw=JSON.parse(text),b=fresh();
    const allowed=raw.version>=12?slots:raw.version>=9?slots.slice(0,9):slots.slice(0,raw.version===8?7:5);
    check([6,7,8,9,10,11,12].includes(raw.version)&&allowed.includes(raw.last));
    if(raw.version>=9){
      b.medals=list(raw.medals,16,16).map(n=>int(n,3));
      b.furthest=int(raw.furthest,10);
    }
    if(raw.version>=8){
      b.deepest=int(raw.deepest,1e6);b.highScore=int(raw.highScore,1e15);
    }
    if(raw.version>=7){
      b.discovered=unique(raw.discovered,12,11);
      b.visited=unique(raw.visited,6,5);
    }
    b.last=raw.last;
    b.mastery=list(raw.mastery,4,4).map(n=>int(n,1e7));
    b.wins=unique(raw.wins,raw.version>=12?7:raw.version>=9?5:4,raw.version>=12?22:raw.version>=9?12:raw.version===8?8:7);
    check(b.wins.every(sim.bossKind));
    b.gifts=list(raw.gifts,8).map(n=>int(n,7));
    if(raw.settings){
      b.settings={};if(raw.settings.low!=null)b.settings.low=bool(raw.settings.low);
      for(const k of ['musicOn','soundOn','numbers','reduced'])b.settings[k]=bool(raw.settings[k]);
    }
    for(const id of Object.keys(b.records)){
      if(id==='strait'&&raw.version<12)continue;
      const r=raw.records[id];
      b.records[id]={wave:int(r.wave,10),life:int(r.life,20)};
    }
    for(const id of Object.keys(raw.runs)){
      if(raw.version===6)check(raw.runs[id].voyage===undefined);
      const g=restore(raw.runs[id]);
      check(allowed.includes(id)&&id===key(g));
      b.runs[id]=snapshot(g);
    }
    if(raw.version>=11){
      b.lineup=unique(raw.lineup,2,3,1);
      b.pairedWaves=int(raw.pairedWaves??0,Math.floor(b.mastery.reduce((a,n)=>a+n,0)/2));
    }
    else if(b.runs[b.last])b.lineup=[b.runs[b.last].hero.id];
    if(raw.version>=10){
      const f=raw.fleet;
      const amounts=a=>({sand:int(a.sand,1e12),crystal:int(a.crystal,1e12),xp:int(a.xp,1e12)});
      b.fleet={...amounts(f),active:int(f.active,3),levels:list(f.levels,4,4).map(n=>int(n,5,1)),
        tech:list(f.tech,3,3).map(n=>int(n,8)),legacy:f.legacy===null?null:amounts(f.legacy)};
    }else fleetAPI.migrate(b);
    if(raw.waters!==undefined)b.waters=waters.decode(raw.waters);
    if(raw.armory!==undefined)b.armory=equipment.decode(raw.armory);
    return b;
  }
  return {fresh,stars,award,snapshot,restore,decode,key};
})();
if(typeof module!=='undefined')module.exports=Save;
