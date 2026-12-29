// Voyage choices and their combat effects share the fixed simulation clock.
function makeVoyage(dist){
  const schools=[
    {name:'潮灵',power:'惊涛引雷',color:'#61f3ff',desc:'潮位切换时，落雷攻击最前方的三个敌人。'},
    {name:'铸火',power:'全舰齐射',color:'#ffad5a',desc:'开战和架设电索时，全塔攻速提高 50%，持续 4 秒。'},
    {name:'星魂',power:'天星坠落',color:'#e3acff',desc:'英雄施放技能后，星陨轰击剩余生命最高的敌群。'}
  ];
  const relics=[
    ['回声法螺','每次涨潮或退潮，全场敌人潮湿 3 秒。'],
    ['逆流沙漏','每波每击败 6 个敌人，怒潮和英雄技能冷却减少 4 秒。'],
    ['永冻棱花','怒潮额外冰封全场 1.6 秒，首领持续时间减半。'],
    ['海皇战戟','潮湿敌人受到的所有伤害增加 15%。'],
    ['赤焰火药桶','每波每击败 4 个敌人，在其脚下引发一次范围爆炸。'],
    ['发条之心','每座塔每攻击 4 次，下一次装填时间缩短 80%。'],
    ['飞火流星','每 6 秒向领头敌人发射一枚能引爆毒素的炮弹。'],
    ['风暴线圈','换防电索冷却缩短至 8 秒，伤害增加 50%。'],
    ['疾风翼靴','英雄跳跃落地时震晕附近敌人 1.5 秒，冷却 5 秒。'],
    ['赤心灵药','每击败一个敌人，生命比例最低的英雄回复 14 点生命或缩短 1 秒休整。'],
    ['残月镰刀','英雄的普攻额外对目标周围敌人造成 65% 攻击伤害。'],
    ['群星王冠','每波第一次施放英雄技能，剩余冷却时间减半。']
  ].map(([name,desc],id)=>({id,name,desc,school:Math.floor(id/4)}));
  const winds={
    swift:['顺风急袭','敌军移速提高 20%'],
    armor:['铁甲援军','敌军生命提高 25%'],
    spring:['甘霖','每次潮位切换时，英雄回复 40 生命'],
    mist:['迷雾','所有防御塔射程缩短 15%'],
    frenzy:['星潮','英雄普攻间隔缩短 35%'],
    storm:['骤潮','首次转潮后，每 3.5 秒切换潮位']
  };
  // The first two outcomes carry relics. The last always offers supplies.
  const encounters=[
    ['回声神殿','潮水退去，贝壳深处传来钟声。石门上只有一行字，敲响它，大海便会醒来。',
      ['拾取祭器',{}],['敲响潮钟',{gold:75,wind:'storm'}],['引泉修塔',{gold:55,life:4}]],
    ['落日浮市','红帆商人只停留一刻。他指了指船尾的药箱，又看了看你腰间的钱袋。',
      ['交换海图',{}],['雇船医同行',{gold:-80,life:4,wind:'spring'}],['卖掉货舱',{gold:160}]],
    ['亡灵夜渡','幽灵船长递来一张契约。用灯塔的火种作押，他愿意交出自己的宝藏。',
      ['打捞漂流瓶',{}],['签下血契',{life:-3,gold:190}],['穿过鬼雾',{gold:235,wind:'mist'}]],
    ['熔心巨炉','岩浆里浮起两件古物。撬开炉门能取出更多黄金，也会惊动披甲的守卫。',
      ['冷淬取宝',{}],['撬开炉门',{gold:155,wind:'armor'}],['拆下铜板',{gold:115,life:2}]],
    ['沉金浅滩','金币一直散落到水下。远处的海盗也看见了闪光，正拼命鼓起风帆。',
      ['趁早收手',{}],['深潜寻宝',{gold:130,wind:'swift'}],['带走金币',{gold:180}]],
    ['鲸歌入梦','星鲸从夜空游来，吟唱着失落的战歌。献上金币，可以请它为英雄伴奏。',
      ['拾一片星鳞',{}],['许下星愿',{gold:-65,wind:'frenzy'}],['跟随鲸群',{gold:85,life:3}]]
  ].map(([name,story,...options])=>({name,story,options:options.map(([title,costs])=>({title,...costs}))}));
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  class Voyage{
    constructor(){
      this.owned=[];this.seen=[];this.offer=null;this.rerolled=false;
      this.resetWave();
    }
    resetWave(){
      this.wind=null;this.count=0;this.crowned=false;
      this.gun=6;this.boots=0;this.fury=0;
    }
    has(id){return this.owned.includes(id)}
    pieces(school){return this.owned.filter(i=>relics[i].school===school).length}
    paired(school){return this.pieces(school)>=2}
    // Opening choices cover every school. Later draws include a potential
    // pair when possible, even when a player uses their one redraw.
    draw(scene,exclude=[]){
      const available=relics.filter(r=>!this.has(r.id)&&!exclude.includes(r.id));
      const schoolsLeft=schools.map((_,i)=>i).filter(s=>available.some(r=>r.school===s));
      const one=school=>pick(available.filter(r=>r.school===school)).id;
      let pool;
      if(scene===-1)pool=schoolsLeft.map(one);
      else{
        const first=pick(schoolsLeft.filter(s=>this.pieces(s)===1))??pick(schoolsLeft);
        const second=pick(schoolsLeft.filter(s=>s!==first));
        pool=[one(first),one(second)];
        if(Math.random()<.5)pool.reverse();
      }
      this.offer={scene,pool};
    }
    arrive(g){
      this.resetWave();
      if(g.trial)return;
      if(g.wave===1&&!g.clock)this.draw(-1);
      else if([3,6,9].includes(g.wave)){
        this.draw(pick(encounters.map((_,i)=>i).filter(i=>!this.seen.includes(i))));
      }
    }
    redraw(g){
      if(g.state!=='ready'||!this.offer||this.rerolled)return false;
      this.draw(this.offer.scene,this.offer.pool);this.rerolled=true;
      return true;
    }
    option(i){
      if(!this.offer||!Number.isInteger(i)||i<0||i>2)return null;
      const {scene,pool}=this.offer;
      return {...encounters[scene]?.options[i],id:pool[i]??null};
    }
    canTake(g,i){
      const o=this.option(i);
      return !!o&&g.state==='ready'&&!g.trial&&g.gold+(o.gold||0)>=0&&g.life+(o.life||0)>0;
    }
    take(g,i){
      if(!this.canTake(g,i))return false;
      const o=this.option(i),scene=this.offer.scene;
      if(o.id!==null)this.owned.push(o.id);
      if(scene>=0)this.seen.push(scene);
      this.offer=null;this.wind=o.wind||null;
      g.gold+=o.gold||0;g.life=Math.min(20,g.life+(o.life||0));g.modified=true;
      g.emit('treasure',o,scene);
      return true;
    }
    equip(g,id){
      if(!g.trial||g.state!=='ready'||g.clock||!Number.isInteger(id)||!relics[id])return false;
      if(this.has(id))this.owned.splice(this.owned.indexOf(id),1);
      else if(this.owned.length<2)this.owned.push(id);
      else return false;
      g.modified=true;
      return true;
    }
    tide(g){
      if(this.wind==='spring')for(const h of g.team)if(!h.down)h.hp=Math.min(h.max,h.hp+40);
      const living=g.enemies.filter(e=>e.hp>0);
      if(this.has(0))for(const e of living)e.wet=Math.max(e.wet,3);
      if(this.paired(0)){
        const leaders=living.sort((a,b)=>g.remaining(a)-g.remaining(b)).slice(0,3);
        if(leaders.length)g.emit('resonate',0);
        for(const e of leaders){
          g.emit('relic',e,'thunder');
          g.shock(e,20+g.wave*6,{x:e.x,y:e.y-115});
        }
      }
    }
    volley(g){
      if(!this.paired(1))return;
      this.fury=4;g.emit('resonate',1);
      for(const [i,t] of g.slots.entries())if(t)g.emit('relic',g.pads[i],'fury');
    }
    area(g,p,radius,dmg){
      for(const e of g.enemies)if(e.hp>0&&dist(e,p)<=radius)g.damage(e,dmg,'relic',p);
    }
    kill(g,e){
      this.count++;
      const h=g.team.sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
      if(h&&this.has(9)){
        if(h.down)h.down=Math.max(.001,h.down-1);
        else h.hp=Math.min(h.max,h.hp+14);
      }
      if(this.has(1)&&this.count%6===0){
        g.skill=Math.max(0,g.skill-4);for(const member of g.team)member.recharge(4);
        g.emit('relic',e,'sand');
      }
      if(this.has(4)&&this.count%4===0){
        g.emit('relic',e,'keg');
        this.area(g,e,132,32+g.wave*10);
      }
    }
    cast(g,h=g.hero){
      if(this.has(11)&&!this.crowned){
        this.crowned=true;h.cd*=.5;g.emit('relic',h,'crown');
      }
      if(!this.paired(2))return;
      const victim=g.enemies.filter(e=>e.hp>0).sort((a,b)=>b.hp-a.hp)[0];
      if(!victim)return;
      g.emit('resonate',2);
      g.emit('relic',victim,'meteor');
      this.area(g,victim,155,52+g.wave*14);
    }
    land(g,h){
      if(!this.has(8)||this.boots>0)return;
      this.boots=5;
      for(const e of g.enemies)if(e.hp>0&&dist(e,h)<138)g.immobilize(e,'stun',1.5);
      g.emit('relic',h,'boots');
    }
    cleave(g,h,center){
      if(!this.has(10))return;
      g.emit('relic',center,'cleave');
      for(const e of g.enemies)if(e!==center&&e.hp>0&&dist(e,center)<112)g.damage(e,h.power*.65,'relic',center);
    }
    step(g,dt){
      this.boots=Math.max(0,this.boots-dt);this.fury=Math.max(0,this.fury-dt);
      if(!this.has(6))return;
      this.gun=Math.max(0,this.gun-dt);
      if(this.gun>1e-8)return;
      const target=g.enemies.filter(e=>e.hp>0).sort((a,b)=>g.remaining(a)-g.remaining(b))[0];
      if(!target)return;
      this.gun=6;
      const from={x:target.x+170,y:target.y-340};
      g.shots.push({type:0,level:1,port:0,from,target,time:0,duration:.48,dmg:48+g.wave*16});
      g.emit('relic',target,'fireball');
    }
  }
  return {Voyage,relics,schools,encounters,winds};
}
if(typeof module!=='undefined')module.exports=makeVoyage;
