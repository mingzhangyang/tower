// Heroes share the enemies' ground coordinate system. Only simulation time
// advances their travel, attacks, recovery and fields.
function makeHeroes(dist,bossKind){
  const equipment=typeof module==='undefined'?Armory:require('./armory');
  const bare=equipment.stats(equipment.fresh()[0]);
  const roster=[
    {name:'铁锚船长',role:'前排 · 控场',skill:'深海重锚',color:'#ffcd57',cd:15,hp:370,range:123,power:27,delay:1,unlock:0,
      action:'向最前方的敌群掷锚，造成范围伤害、回拉和 2 秒眩晕。',
      trait:'能同时拦住两个敌人，拦截时减伤 35%。',
      paths:[['巨鲸拖曳','牵引距离翻倍，扩大重锚范围'],['不沉之舰','施放重锚时回复 50% 生命']]},
    {name:'潮汐女巫',role:'远程 · 元素',skill:'潮汐漩涡',color:'#55fff1',cd:18,hp:170,range:257,power:20,delay:1,unlock:0,
      action:'在领头敌人脚下召唤 6 秒漩涡，使敌人潮湿、减速并持续受伤。',
      trait:'涨潮或退潮时，漩涡冷却减少 3 秒。',
      paths:[['极地寒流','漩涡脉冲每 3 秒可冰封一次'],['唤雷风眼','脉冲改为雷伤，可触发导电']]},
    {name:'熔岩锻造师',role:'辅助 · 强化',skill:'熔炉超频',color:'#ff9841',cd:18,hp:270,range:147,power:29,delay:1.2,unlock:1,
      action:'随身熔炉持续 7 秒。圈内塔攻速提升 50%，分射一枚半伤熔弹。',
      trait:'换防生成电索时，超频冷却减少 5 秒。',
      paths:[['双芯炉膛','可向两个额外目标分射熔弹'],['赤热风箱','超频攻速加成提升至 90%']]},
    {name:'幽灵刺客',role:'突袭 · 收割',skill:'幻影绝杀',color:'#d5a1ff',cd:13,hp:196,range:122,power:19,delay:.55,unlock:3,
      action:'瞬移至血量比例最低的敌人。斩杀 35% 血以下小怪，对首领追加重击。',
      trait:'普攻击中半血以下目标时伤害翻倍。',
      paths:[['追魂双刃','再瞬移追击一个不同的目标'],['暗影回旋','绝杀击败目标返还 8 秒冷却']]}
  ];
  const levels=[0,8,32,75,130];
  function landing(stage,p){
    let best,d=Infinity;
    for(const route of [stage.high,stage.low]){
      for(let i=0;i<route.length;i+=3){
        const r=dist(route[i],p);
        if(r<d){best=route[i];d=r}
      }
    }
    return d<125?{...best}:null;
  }
  class Hero{
    #gear=bare;
    get gear(){return this.#gear}
    outfit(racks){this.#gear=racks?equipment.stats(racks[this.id]):bare}
    constructor(g,id){
      this.id=id;this.outfit(g.armory);this.xp=g.trial?32:0;this.path=null;
      Object.assign(this,g.stage.high[g.stage.fork-18]);
      this.hp=this.max;this.down=this.cd=this.reload=this.boost=0;
      this.jump=this.zone=null;this.holding=[];this.face=-1;
    }
    get info(){return roster[this.id]}
    get level(){return levels.filter(n=>this.xp>=n).length}
    get next(){return levels[this.level]}
    get factor(){return this.second?.62:1}
    get cooldown(){return this.info.cd*(this.second?1.25:1)*(1-this.gear.haste/100)}
    get max(){return Math.round((this.info.hp+32*(this.level-1))*(this.second?.75:1))}
    get power(){return this.info.power*this.factor*(1+.32*(this.level-1))*(1+this.gear.power/100)}
    get range(){return this.info.range+this.gear.range}
    get canSpec(){return this.level>=2&&this.path===null}
    specialize(i){
      if(!this.canSpec||!(i===0||i===1))return false;
      this.path=i;return true;
    }
    credit(g){
      const prev=this.level;
      this.xp++;
      if(prev!==this.level){
        if(!this.down)this.hp=this.max;
        g.emit('level',this);
      }
    }
    recharge(n){this.cd=Math.max(0,this.cd-n)}
    rest(){
      if(this.jump)Object.assign(this,this.jump.to);
      this.hp=this.max;this.jump=this.zone=null;this.holding=[];
      this.down=this.reload=this.boost=0;this.recharge(8);
    }
    move(g,p){
      const to=landing(g.stage,p);
      if(!to||this.down||!['fight','ready'].includes(g.state))return false;
      if(this.jump&&dist(this.jump.to,to)<5)return true;
      const from={x:this.x,y:this.y};
      this.face=to.x>=from.x?1:-1;
      this.jump=null;this.holding=[];
      if(g.state==='ready')Object.assign(this,to);
      else this.jump={from,to,time:0,duration:(.25+dist(from,to)/1250)*(g.chill||1)};
      g.modified=true;g.emit('rally',to,this);
      return true;
    }
    cast(g){
      if(this.cd||this.jump||this.down||g.state!=='fight')return false;
      const foes=g.enemies.filter(e=>e.hp>0&&!e.hidden&&(!e.air||this.id===1||this.id===2||this.id===0&&this.gear.path===1||e.z<=(this.id===0?110:55)));
      if(!foes.length)return false;
      foes.sort((a,b)=>g.remaining(a)-g.remaining(b));
      const target=foes[0];
      if(this.id===2&&!this.coverage(g))return false;
      this.cd=this.cooldown;g.invoke?.(this);
      this.face=target.x>=this.x?1:-1;
      switch(this.id){
        case 0:{
          const radius=(this.path===0?219:170)+(this.gear.path===0?65:0);
          g.emit('anchor',target,radius,this);
          if(this.path===1)this.hp=Math.min(this.max,this.hp+this.max/2);
          for(const e of foes)if(dist(e,target)<radius){
            if(e.air)e.low=Math.max(e.low||0,this.gear.path===1?6:3);
            if(e.lane!=null)e.slow=3;
            g.immobilize(e,'stun',2);
            const pull=(this.path===0?235:115)*(bossKind(e.kind)?.35:1);
            e.back=Math.min(e.s,Math.max(pull,e.push>0?e.back*e.push/.7:0));
            e.push=.7;
            g.damage(e,this.power*3,'hero',this);
          }
          break;
        }
        case 1:
          this.zone={x:target.x,y:target.y,left:this.gear.path===0?9:6,timer:0};
          g.emit('vortex',this.zone,this);
          break;
        case 2:
          this.boost=this.gear.path===0?10:7;g.emit('forge',this);
          break;
        case 3:
          this.holding=[];
          foes.sort((a,b)=>a.hp/a.max-b.hp/b.max);
          for(const e of foes.slice(0,(this.path===0?2:1)+(this.gear.path===1?1:0))){
            g.emit('blink',this,e);
            if(e.lane==null){this.x=e.x;this.y=e.y}
            else {e.exposed=e.kind===22?Math.max(e.exposed,4):4;e.cd+=3;g.emit('landing',this,e)}
            const harm=bossKind(e.kind)?this.power*7:e.hp<=e.max*(this.gear.path===0?.45:.35)?e.hp:this.power*4;
            g.damage(e,harm,'hero',this);
            if(this.path===1&&e.hp<=0)this.recharge(8);
          }
      }
      g.voyage?.cast(g,this);g.duo?.gain(12);
      return true;
    }
    covers(p,center=this){return dist(center,p)<330}
    coverage(g,center=this){return g.pads.filter((p,i)=>g.slots[i]&&this.covers(p,center)).length}
    buff(p){return this.boost>0&&this.covers(p)}
    split(g,p,st,targets){
      if(!this.buff(p))return;
      for(const target of targets.slice(1,this.path===0?3:2)){
        g.shots.push({type:4,from:{x:p.x,y:p.y-65},target,time:0,duration:.23,dmg:st.dmg*(this.gear.path===1?.85:.5)*this.factor});
      }
    }
    current(e){return this.zone&&dist(this.zone,e)<172}
    whirl(g,dt){
      const z=this.zone;
      if(!z)return;
      if((z.left-=dt)<0){this.zone=null;return}
      z.timer-=dt;
      for(const e of g.enemies)if(e.hp>0&&this.current(e)){
        if(e.air)e.low=Math.max(e.low||0,1);
        e.wet=Math.max(e.wet,2);
        if(z.timer>0)continue;
        if(this.path===0&&!e.freezeCD){
          g.immobilize(e,'frozen',1);e.freezeCD=3;g.react(e,'freeze');
        }
        if(this.path===1)g.shock(e,this.power*.56,z,'hero');
        else g.damage(e,this.power*.64,'hero',z);
      }
      if(z.timer<=0)z.timer+=this.gear.path===1?.5:.75;
    }
    step(g,dt,claimed=[]){
      this.recharge(dt*(g.tech(2,6)?1.1:1));
      this.reload=Math.max(0,this.reload-dt);
      this.boost=Math.max(0,this.boost-dt);
      this.whirl(g,dt);
      if(this.down){
        this.down=Math.max(0,this.down-dt*(g.tech(2,4)?1.25:1));
        if(!this.down){this.hp=this.max;g.emit('rally',this)}
        return;
      }
      if(this.jump){
        const j=this.jump,k=Math.min(1,(j.time+=dt)/j.duration);
        this.x=j.from.x+(j.to.x-j.from.x)*k;
        this.y=j.from.y+(j.to.y-j.from.y)*k;
        if(k===1){Object.assign(this,j.to);this.jump=null;g.emit('rally',this);g.voyage?.land(g,this)}
        return;
      }
      const near=g.enemies.filter(e=>e.hp>0&&!e.hidden&&(!e.air||this.id===1||this.gear.set===1||e.z<40)&&dist(e,this)<this.range)
        .sort((a,b)=>g.remaining(a)-g.remaining(b));
      if(!near.length){this.holding=[];return}
      if(!this.reload){
        const e=near.find(t=>!claimed.includes(t))||near[0];
        g.duo?.gain(4);
        this.reload=this.info.delay/(g.tech(2,7)?1.12:1)*(g.voyage?.wind==='frenzy'?.65:1);
        this.face=e.x>=this.x?1:-1;
        g.emit('strike',this,e);
        const advantage=this.gear.set===(e.air?1:0);
        g.damage(e,this.power*(advantage?1.35:1)*(this.id===3&&e.hp<=e.max/2?2:1),'hero',this);
        g.voyage?.cleave(g,this,e);
      }
      // Keep an engagement until it ends. Re-sorting the line on progress
      // alone would rotate all colliding units through the same guard slot.
      const blocked=near.filter(e=>e.hp>0&&e.lane==null&&dist(e,this)<55&&e.push<=0&&!e.dash&&!claimed.includes(e))
        .sort((a,b)=>Number(this.holding.includes(b.id))-Number(this.holding.includes(a.id)))
        .slice(0,this.id===0?2:1);
      if(blocked.length)g.duo?.gain(3*dt);
      this.holding=blocked.map(e=>e.id);
      for(const e of blocked)if(!e.stun&&!e.frozen&&!e.cast){
        let harm=dt*(g.duo?.id===1?.8:1)*(15+g.wave*2)*(this.id===0?.65:1)*(bossKind(e.kind)?2.5:1);
        const absorb=Math.min(this.barrier||0,harm);
        if(absorb)this.barrier-=absorb;
        this.hp-=harm-absorb;
      }
      if(this.hp<=0){
        this.holding=[];this.hp=this.boost=0;this.down=8;g.emit('fallen',this);
        return;
      }
      return blocked;
    }
  }
  return {Hero,roster,landing};
}
if(typeof module!=='undefined')module.exports=makeHeroes;
