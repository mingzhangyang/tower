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
// Each line is a three-choice story. A consequence travels with the run until
// the next chapter, or the last boss if the choice was made in chapter three.
const echoes=[
 '家书抵港，亡魂点亮归途|龙骨烧出两片遗银|船长的遗嘱藏在怀表里',
 '潮神翻身，暗礁露出水面|鳞片映出舰队伏兵|梦中巨鲸替你撞碎石门',
 '宝箱替你保管了真名|谎言变成一枚假币|箱底的骰子有第七面',
 '钟楼敲响遗失的一刻|铜屑拼成旧日航线|昨日的你留下半张图纸',
 '老友在礁石后升起旗帜|赏金猎人误认了你的船|双刀交锋，无名者报上真名',
 '歌声唤醒沉睡的水手|留声筒传出女王的警告|回声将月色凝成利刃',
 '庄家揭开暗牌，灯塔仍在|筹码是沉船上的旧金|红心落下，赌桌化为灰烬',
 '孩子手里攥着王城的钥匙|金像追到海岸，停在浪里|王座下藏着穷人的赎金',
 '镜里多出一条返乡的船|碎镜把日光引向敌舰|另一个你替你背下一份诅咒',
 '灯影穿透海雾|熄灭的塔成了海盗巢穴|影子找回自己的主人',
 '鲸群在海峡列队迎接|齿轮残响惊动了守卫|鲸腹的炉火从未熄灭',
 '未来的自己送来修复舱|电台的杂音暴露了航向|你捡到尚未铸成的弹头',
 '祭坛的心跳与双将同步|断枝化作锋利的枪尖|血色珊瑚长成护城林',
 '遗言的最后一页写着归途|散落的书页拼成通缉令|禁卷记载了契约的漏洞',
 '幼鸟把闪电带回甲板|空壳引来失巢的狮鹫|雷鸣替第一炮点火',
 '失踪的潜水员浮出水面|头盔里掉出一枚军章|海底的沉默变成护盾',
 '贝群吐出一串潮星|贩珠人的船在月下搁浅|星核映亮无月的夜晚',
 '船锚上多了铁匠的签名|船炉只剩最后一捧余烬|裂开的刀锋吸走了诅咒',
 '星图上亮起第十三座岛|失去罗盘的船迷入暗流|船底的星光投射出归途',
 '村民将树根织成船帆|最后一颗果实落进海里|古树将年轮借给灯塔'
].map(s=>s.split('|'))
// Outcome codes: provisions, hero/tower support, reinforcement, purification,
// re-rolls and resources. Effects are shown before committing the choice.
const outcomes=[
 ['hs','gf','dr'],['vt','ba','gp'],['pr','ca','rr'],['rd','fg','th'],
 ['hb','ga','pv'],['vh','fs','td'],['rc','bg','pp'],['gb','ga','cc'],
 ['tr','bf','ph'],['vs','aa','pg'],['bt','fa','tg'],['dd','ac','tb'],
 ['hh','bf','dv'],['pr','sa','pt'],['ts','af','tg'],['hv','gb','db'],
 ['vr','ag','hd'],['gg','as','ps'],['rt','ba','gc'],['dh','cf','ds']
]
const effects={
 h:['英雄 +40%',r=>r.heroBoost=true],t:['塔伤 +20%',r=>r.boost=true],
 g:['碎片 +2',r=>r.shards+=2],r:['重抽 +1',r=>r.rerolls++],
 c:['海币 +60',r=>r.cash+=60],d:['修复 3',r=>r.life=Math.min(20,r.life+3)],
 a:['空袭',r=>r.raid=true],b:['军费 +130',r=>r.bank=(r.bank||0)+130],
 s:['结晶 +5',r=>r.pending+=5],f:['增援铁甲舰',r=>r.armorRaid=true],
 v:['军费 +80 并修复 1',r=>{r.bank=(r.bank||0)+80;r.life=Math.min(20,r.life+1)}],
 p:['首契约进度 +50%（无则 +2 碎片）',r=>{
  const k=P.active(r)[0]
  if(k==null)r.shards+=2
  else r.curses[k]=Math.min(P.contracts[k][4],r.curses[k]+Math.ceil(P.contracts[k][4]/2))
 }]
}
// One signature choice per tale changes this voyage immediately. These rolls
// never consume army, merchant or relic randomness.
const turns=[
 [0,'信袋里另有 1 次重抽',r=>r.rerolls++],
 [1,'每份未净化契约多取 1 碎片',r=>r.shards+=P.active(r).length],
 [2,'掷币得 30 或 150 海币',r=>r.cash+=F.roll(r,'tale',2)?30:150],
 [0,'跳过下次空袭',r=>r.shelter=true],
 [2,'决斗训练，下战英雄强化',r=>r.heroBoost=true],
 [1,'录音侦察，预览本章余下节点',r=>r.scout=true],
 [2,'押中红心返还损失的生命',r=>{if(!F.roll(r,'tale',2))r.life+=2}],
 [1,'每件传奇折算额外 15 海币',r=>r.cash+=15*r.bag.filter(k=>P.grade(k)===3).length],
 [0,'整章开启所有后续岔路',r=>{
   for(let z=r.path.length;z<Math.min(11,r.path.length+2);z++)
    for(const n of r.map[z])n.next=r.map[z+1].map((_,j)=>j)
 }],
 [0,'本章下一战全程明灯',r=>r.beacon=true],
 [1,'轴承给下一战旗舰冷却打七折',r=>r.bearings=true],
 [2,'预支下一章军费 180 金',r=>r.bank=(r.bank||0)+180],
 [0,'每个已觉醒契约修复 1 生命',r=>r.life=Math.min(20,r.life+Object.keys(r.curses).length-P.active(r).length)],
 [2,'抄写全部契约，各推进四分之一',r=>{
   for(const k of P.active(r)){const total=P.contracts[k][4];r.curses[k]=Math.min(total,r.curses[k]+Math.ceil(total/4))}
 }],
 [2,'下一战开场落雷，首敌受 250 伤害',r=>r.hatch=true],
 [0,'幸存者交付本章层数等量结晶',r=>r.pending+=r.path.length],
 [1,'月珠换取本章序号等量重抽',r=>r.rerolls+=Math.ceil(r.path.length/4)],
 [0,'免费刻印首件未强化遗物',r=>{const k=r.bag.find(i=>!r.levels[i]);if(k!=null)r.levels[k]=1;else r.shards+=2}],
 [1,'卖出星盘，下一场多给两份契约备选',r=>r.extraOffers=true],
 [2,'每三件遗物修复 1 生命',r=>r.life=Math.min(20,r.life+Math.floor(r.bag.length/3))]
]
function hint(e,i){return turns[e][0]===i?' · '+turns[e][1]:''}
function consequence(e,i){
 return [...new Set(outcomes[e][i])].map(k=>effects[k][0]).join(' / ')
}
function deliver(r){
 if(!r.echo||r.path.length<r.echo.due)return
 const {e,i}=r.echo
 for(const k of new Set(outcomes[e][i]))effects[k][1](r)
 const msg=echoes[e][i]+' · '+consequence(e,i)
 r.message=[r.message,msg].filter(Boolean).join('　')
 ;(r.log??=[]).push(msg)
 delete r.echo
}
function secret(r){
 const choices=r.stories.map(x=>x[1]).join('')
 if(r.stories.length!==3||r.secret)return
 const ending={
  '000':'无灯船队 · 三盏渔火照亮王城，沉没者替你镇守最后一夜。',
  '111':'黄金葬礼 · 海盗把悬赏刻在灯塔上，你决定向他们收取过路费。',
  '222':'第十三潮 · 镜中的舰长替你走进深渊，撕裂从此合拢。',
  '012':'失落航线 · 你终于读懂海图背面那行字，归乡的船也能逆潮而行。'
 }[choices]
 if(!ending)return
 r.secret=ending
 if(choices==='000')r.boost=r.heroBoost=true
 if(choices==='111')r.bank=(r.bank||0)+350
 if(choices==='222')r.rift=false
 if(choices==='012')r.pending+=24
}
function arrive(r,j){
 if(!F.enter(r,j))return false
 const n=r.node
 n.offers=F.sample(r,'contract',P.contracts.map((_,i)=>i).filter(i=>!P.has(r,i)),n.type===4?6:r.extraOffers?5:3)
 n.goods=P.pool(r,2,null,'shop');n.sold=[];n.refresh=2
 if(r.phase==='prepare'){
  if(r.promise&&r.path.length>r.promise){
   const e=r.friend,id=heirlooms[e]
   const granted=P.give(r,id);r.message=favors[e]+' · '+(granted?P.relics[id][0]:'折现 150 海币')
   if(!granted)r.cash+=150
   r.promise=0
  }
  r.extraOffers=false
  deliver(r)
  if(r.raid&&r.shelter)r.raid=r.shelter=false
  if(r.path.length===12)secret(r)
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
 if(turns[e][0]===i)turns[e][2](r)
 if(i<3)r.echo={e,i,due:Math.min(12,Math.ceil(r.path.length/4)*4+1)}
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
return {hint,consequence,heirlooms,favors,arrive,tales,story,price,buy,refresh,forge}
})()
if(typeof module!=='undefined')module.exports=Depths
