// All timers, marks and pulses use combat seconds. Visuals observe this clock.
function makeResonance(dist,bossKind){
  const bonds=[
    [[0,1],'深海审判','#66faff','双将对潮湿目标增伤 25%','牵引同路敌群，巨锚击退并冰封 3 秒。'],
    [[0,2],'钢铁堡垒','#ffcb55','拦截时双将减伤 20%','架设 6 秒堡垒，拦住 4 人，附近塔加速 55%，双将各获 100 护盾。'],
    [[0,3],'幽灵猎杀','#d09aff','双将对半血以下目标增伤 20%','锁链禁锢敌群，五次穿梭斩杀猎物，重创首领。'],
    [[1,2],'蒸汽天灾','#ff9356','雷击命中炮火印记额外增伤 15%','蒸汽爆炸后灼烧 5 秒，减速、破甲并留下炮火印记。'],
    [[1,3],'幻影潮汐','#54ffc3','每次转潮双将回复 24 生命','水镜沿战线突袭六次，每次打湿一片敌群。'],
    [[2,3],'暗影熔炉','#ff5768','双将对炮火标记目标增伤 30%','熔岩分身追击残血敌人，烙印 6 秒，死亡引发连锁爆炸。']
  ].map(([ids,name,color,passive,skill],id)=>({ids,name,color,passive,skill,id}));
  const match=(a,b)=>bonds.find(v=>v.ids.includes(a)&&v.ids.includes(b)&&a!==b);
  class Resonance{
    constructor(a,b){
      this.id=match(a,b).id;
      this.energy=0;this.cd=0;this.budget=18;this.field=null;
    }
    get info(){return bonds[this.id]}
    gain(amount){
      if(this.field||this.energy===100)return;
      const n=Math.min(amount,this.budget);
      this.energy=Math.min(100,this.energy+n);this.budget-=n;
    }
    multiplier(e,source){
      if(source==='hero'){
        if(this.id===0&&e.wet)return 1.25;
        if(this.id===2&&e.hp<=e.max/2)return 1.2;
        if(this.id===5&&e.ember)return 1.3;
      }
      return 1;
    }
    reaches(e){
      return e.hp>0&&(!e.hidden||this.id===4)&&(!e.air||e.z<=[115,65,96,155,135,125][this.id]);
    }
    cast(g){
      if(g.state!=='fight'||this.cd||this.energy<100||g.team.some(h=>h.down||h.jump))return false;
      const target=g.enemies.filter(e=>this.reaches(e)).sort((a,b)=>g.remaining(a)-g.remaining(b))[0];
      if(!target)return false;
      this.energy=0;this.cd=24;
      const {x,y,s}=target;
      this.field={x,y,s,...(target.lane!=null?{lane:target.lane,z:target.z}:{}),high:target.route===g.stage.high,time:0,pulse:0};
      for(const h of g.team){
        h.face=x>=h.x?1:-1;
        if(this.id===1)h.barrier=100;
      }
      g.emit('duet',this.field,this.info);
      return true;
    }
    finish(g){
      this.field=null;
      for(const h of g.team)delete h.barrier;
      for(const e of g.enemies)delete e.brand;
    }
    haste(p){return this.id===1&&this.field&&dist(p,this.field)<330?1.55:1}
    detonate(g,e){
      if(!e.brand||this.id!==5||!this.field)return;
      delete e.brand;
      g.emit('pulse',e,this.info);
      // Apply the brand before damage. Battle.damage ignores dead units.
      for(const other of g.enemies)if(this.reaches(other)&&Math.hypot(dist(e,other),(e.z||0)-(other.z||0))<155){
        other.brand=true;other.ember=2;
        g.damage(other,64+12*Math.min(15,g.wave),'hero',e);
      }
    }
    step(g,dt,blocked){
      this.cd=Math.max(0,this.cd-dt);
      this.budget=Math.min(18,this.budget+dt*10);
      const f=this.field;
      if(!f)return;
      f.time+=dt;
      const id=this.id;
      if(f.time>=[2,6,2.5,5,3.2,6][id])return this.finish(g);
      const live=g.enemies.filter(e=>this.reaches(e));
      const around=(p,r)=>live.filter(e=>dist(p,e)<r);
      if(id===1){
        for(const e of around(f,160).filter(e=>!blocked.includes(e)&&!e.dash).slice(0,4))blocked.push(e);
      }
      const n=f.pulse;
      if(f.time<n*[.85,1,.45,.5,.5,1][id]||n>=[2,6,5,10,6,6][id])return;
      f.pulse++;
      const power=48+11*Math.min(g.wave,15);
      let center=f;
      const hit=(e,k)=>g.damage(e,power*k,'hero',center);
      if(id===0){
        if(!n){
          g.pull({...f,route:f.lane!=null?live.find(e=>e.lane===f.lane)?.route:f.high?g.stage.high:g.stage.low},255);
          for(const e of around(f,220)){e.wet=4;g.immobilize(e,'stun',1)}
        }else for(const e of around(f,235)){
          e.back=Math.min(e.s,Math.max(e.push>0?e.back*e.push/.7:0,bossKind(e.kind)?68:190));
          e.push=.7;g.immobilize(e,'frozen',3);hit(e,1.75);
        }
      }else if(id===1){
        for(const e of around(f,166))hit(e,.27);
      }else if(id===2){
        for(const e of around(f,248)){
          if(!n)g.immobilize(e,'stun',2.6);
          hit(e,bossKind(e.kind)?1.06:.43);
        }
      }else if(id===3){
        for(const e of around(f,218)){
          e.wet=Math.max(e.wet,1);e.slow=Math.max(e.slow,1);
          e.exposed=Math.max(2,e.exposed);e.ember=2;hit(e,n?.18:.85);
        }
      }else if(id===4){
        live.sort((a,b)=>g.remaining(a)-g.remaining(b));
        center=live[Math.floor((live.length-1)*(n%3)/3)]||f;
        f.x=center.x;f.y=center.y;if(g.ship)f.z=center.z||0;
        for(const e of around(center,152)){e.wet=Math.max(4,e.wet);hit(e,.48)}
      }else{
        center=live.sort((a,b)=>a.hp-b.hp)[0]||f;
        f.x=center.x;f.y=center.y;if(g.ship)f.z=center.z||0;
        for(const e of around(center,175)){e.brand=true;e.ember=2}
        if(live.length)hit(center,bossKind(center.kind)?.52:1.1);
      }
      g.emit('pulse',center,this.info);
    }
  }
  return {Resonance,bonds,match};
}
if(typeof module!=='undefined')module.exports=makeResonance;
