const Depths=(()=>{
const F=typeof module==='undefined'?Forbidden:require('./forbidden'),P=typeof module==='undefined'?Pact:require('./pact')
const tales=[
'遗弃的幽灵船|甲板上的水手仍在等一封家书。|替他送信|拆船|登船寻宝',
'海底古神|每一次呼吸都让海面降低一尺。|献上安眠香|收集鳞片|潜入梦境',
'会说话的宝箱|它只吃谎言，却答应吐出真金。|告诉它秘密|骗它开锁|把手伸进去',
'停时岛|钟摆悬在半空，岛民困在昨天。|拨快分针|带走黄铜|重启巨钟',
'无名海盗|他腰间的短刀刻着你的名字。|收为领航员|领赏|决斗',
'海妖夜歌|她的声音里藏着返航的坐标。|合唱|录下歌声|追随回音',
'深渊赌场|最后一张牌印着灯塔。|替庄家解围|兑现筹码|以血下注',
'黄金城|街上全是金像，只有孩子还在呼吸。|救出孩子|搬走金砖|砸开王座',
'镜中人|另一位舰长想借你的船回家。|交换航图|出售镜片|穿过镜面',
'诅咒灯塔|守塔人的影子每夜都多一条。|修复透镜|回收灯油|剪断影子',
'机械巨鲸|搁浅的巨鲸仍在发出幼崽的呼唤。|校准声呐|回收轴承|钻入引擎',
'未来信号|三十年后的舰队请求你改变航向。|应答|卖掉电台|强行跃迁',
'赤珊瑚|祭坛的每一根枝条都连着心跳。|归还祭品|采枝|献血',
'海底书库|书页上写着所有溺亡者的遗言。|替他们抄写|卖掉古卷|解开封印',
'风暴之卵|雷电在薄壳下游走。|筑巢|出售蛋壳|引雷破壳',
'空盔|潜水盔里有一封尚未寄出的求救信。|照地址搜救|熔铜|戴上潜水盔',
'月汐珠|每逢新月，贝壳便会吐出一颗星星。|养贝|卖珠|取走星核',
'最后的铁匠|他想在沉没前再打造一次船锚。|借出铁砧|卖炭|徒手试锋',
'星盘|指针始终指向船底。|校准北星|出售仪器|凿开船底',
'海上古树|树根缠住一座即将下沉的村庄。|移植幼苗|采果|探入树心'
].map(s=>s.split('|'))
const favors=['亡灵舰队','古神赠礼','宝箱回信','逆时潮','老友归队','海妖祝福','庄家馈赠','黄金铸印','镜像双星','明灯','鲸歌','未来科技','血珊瑚','禁书残页','破壳雷霆','深潜者','潮月','匠人印记','星图','古树之心']
const heirlooms=[5,6,11,0,17,13,19,8,7,21,6,10,14,15,12,23,20,22,4,9]
function arrive(r,j){
 if(!F.enter(r,j))return false
 const n=r.node
 n.offers=F.sample(r,'contract',P.contracts.map((_,i)=>i).filter(i=>!P.has(r,i)),n.type===4?6:3)
 n.goods=P.pool(r,2,null,'shop');n.sold=[];n.refresh=2
 if(r.phase==='prepare'){
  if(r.promise&&r.path.length>r.promise){
   const e=r.friend,id=heirlooms[e]
   const granted=P.give(r,id);r.message=favors[e]+' · '+(granted?P.relics[id][0]:'折现 150 海币')
   if(!granted)r.cash+=150
   r.promise=0
  }
  r.die=r.bag.includes(11)?F.roll(r,'dice',3):null
 }
 return true
}
function story(r,i){
 if(r.phase!=='event'||r.node.resolved||![0,1,2,3].includes(i))return false
 const n=r.node,e=n.event,loss=2+e%3
 if(i===0){
  r.life=Math.min(20,r.life+(n.type===6?8:3))
  r.friend=e;r.promise=Math.ceil(r.path.length/4)*4;if(r.promise===12)r.promise=10
  n.next=r.map[r.path.length].map((_,j)=>j)
 }else if(i===1){r.cash+=100+e*3;r.raid=true}
 else if(i===2){
  if(r.life<=loss||r.bag.length>=9)return false
  P.give(r,P.pool(r,1,3)[0]);r.life-=loss;r.rift=true
 }else if(r.tech.includes(4))r.shards+=4
 else return false
 n.resolved=true;r.stories.push([e,i]);r.phase='map';return true
}
const prices=[110,145,55,120,65,65,95,45]
function price(r,i){return Math.ceil(prices[i]*(r.tech.includes(2)?.8:1))}
function buy(r,i){
 const n=r.node,c=price(r,i)
 if(r.phase!=='event'||n.type!==5||!c||r.cash<c||n.sold.includes(i))return false
 if(i<2||i===6){if(!P.give(r,i===6?P.pool(r,1,3,'shop')[0]:n.goods[i]))return false}
 if(i===2)r.life=Math.min(20,r.life+5)
 if(i===3){const a=P.active(r)[0];if(a==null)return false;r.curses[a]=P.contracts[a][4]}
 if(i===4)r.boost=true
 if(i===5)r.heroBoost=true
 if(i===7)r.rerolls++
 r.cash-=c;n.sold.push(i);return true
}
function refresh(r){
 const n=r.node
 if(r.phase!=='event'||n.type!==5||!n.refresh||r.cash<25)return false
 n.goods=P.pool(r,2,null,'shop');n.sold=n.sold.filter(v=>v>=2);r.cash-=25;n.refresh--;return true
}
function forge(r,i,op){
 if(r.phase!=='event'||![5,9].includes(r.node.type)||!r.bag.includes(i))return false
 const q=P.grade(i),same=[i,...r.bag.filter(v=>v!==i&&P.grade(v)===q)].slice(0,3)
 let remove=[i],add
 if(op==='break')r.shards+=q+1
 else if(op==='upgrade'&&r.shards>=2&&!r.levels[i]){
  r.levels[i]=1;r.shards-=2;return true
 }else if(op==='merge'&&same.length===3&&q<3){
  add=P.pool(r,1,q+1,'forge')[0];if(add==null)return false
  remove=same
 }else if(op==='special'&&i===22&&r.shards>=4&&!r.bag.includes(2)){add=2;r.shards-=4}
 else return false
 r.bag=r.bag.filter(v=>!remove.includes(v));for(const v of remove)delete r.levels[v]
 if(add!=null)P.give(r,add);P.links(r);return true
}
return {heirlooms,favors,arrive,tales,story,price,buy,refresh,forge}
})()
if(typeof module!=='undefined')module.exports=Depths
