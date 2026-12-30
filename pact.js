const Pact=(()=>{
const F=typeof module==='undefined'?Forbidden:require('./forbidden')
const contracts=[
 ['鲜血契约','塔伤 +35%','入战失去 1 生命','击杀',80,'吸血'],
 ['贪婪之眼','赏金 +60%','建造升级 +30%','赚取赏金',600,'征税'],
 ['永夜降临','25% 双倍暴击','射程 −20%','无漏怪战斗',2,'隐身'],
 ['深海瘟疫','毒伤加倍','敌人可能分裂','毒杀',40,'寄生'],
 ['雷神之怒','雷链 +2','雷击塔位','导电',30,'全场雷击'],
 ['冰封之心','冻结 +80%','英雄跳跃与冷却延长','冻结',50,'冰封塔位'],
 ['亡灵招魂','召唤亡灵','部分敌人复生','击杀复生者',20,'复生军团'],
 ['机械暴走','攻速 +50%','连射过热','换防散热',10,'技能加速'],
 ['潮汐逆转','变潮恢复技能','潮频翻倍','变潮',12,'强制变潮'],
 ['灵魂献祭','英雄伤害 +70%','复活延长','英雄施法',8,'沉默'],
 ['风暴之子','旗舰强化防空','空军增援','击落',30,'空袭'],
 ['虚空低语','获得传奇','终战额外技能','精英或首领',2,'空间撕裂']]
const relics=[
 ['时间怀表','每战一次回溯敌军位置 4 秒'],['海神三叉戟','怒潮追加两道推浪'],['永恒凤凰羽','本局首次致死时重生并焚烧全场'],['无限弹匣','20% 复制攻击'],['虚空棱镜','30% 异地回响元素伤害'],['幽灵舰队旗帜','旗舰施法召来双舰'],['深渊巨鲸之心','每 14 秒跃击推退'],['群星王冠','组合技召唤持续星陨'],['黄金炼金炉','战后结余 10% 转海币，最多 90'],['世界树种子','藤蔓随 60 / 150 击杀获得定身和扩散'],['黑洞核心','每 25 次攻击吸附'],['命运骰子','战前随机强化，可重投一次'],
 ['雷鳍','闪电 +1 跳'],['冰镜','冰塔 +30% 伤害'],['火种','火炮 +30% 伤害'],['蛇吻','毒伤 +40%'],['骨铃','每十杀召唤骷髅'],['剑誓','英雄冷却 −20%'],['锚链','旗舰冷却 −25%'],['金贝','击杀 +3 金'],['月珠','开战修复 2 点'],['远望','射程 +12%'],['陨铁','火炮命中时附加灼热'],['海蛇','鱼雷与防空 +40%']]
const grade=i=>i<12?3:Math.floor((i-12)/4)
const combos=[
 ['永恒风暴',12,8,'变潮全屏雷击'],['亡者国度',5,6,'召唤消散时爆炸'],['冰火两重天',2,5,'冰敌中炮爆裂'],['无限战争',3,7,'复制时超频'],['双星陨灭',7,-1,'星陨终结一击'],['血棘',9,0,'藤蔓每十击修复'],['潮金',8,1,'变潮金币'],['极夜',13,2,'冰塔概率冻结'],['腐海',15,3,'毒杀扩散'],['神罚',4,4,'元素回响眩晕'],['英灵',17,9,'施法唤灵'],['空海协同',18,10,'旗舰清空低血空军']]
const has=(r,i)=>r.curses[i]!=null,bad=(r,i)=>has(r,i)&&r.curses[i]<contracts[i][4]
const active=r=>Object.keys(r.curses).map(Number).filter(i=>bad(r,i))
function links(r){
 r.links=combos.flatMap(([,id,c],i)=>r.bag.includes(id)&&(c<0?r.team?.length===2:has(r,c))?[i]:[])
 r.seen=[...new Set([...(r.seen||[]),...r.links])]
}
function give(r,i){
 if(r.bag.length>=9||r.bag.includes(i)||!relics[i])return false
 r.bag.push(i);r.found=[...new Set([...(r.found||[]),i])];links(r);return true
}
function pool(r,n,quality,key='loot'){
 return F.sample(r,key,relics.map((_,i)=>i).filter(i=>!r.bag.includes(i)&&(quality==null?i!==23||r.tech.includes(0):grade(i)===quality)),n)
}
function sign(r,i){
 if(!contracts[i]||has(r,i)||active(r).length>=3||i===11&&r.bag.length>=9)return false
 if(i===11)give(r,pool(r,1,3)[0])
 r.curses[i]=0;links(r);return true
}
const counter=[0,1,0,2,1,2,0,1,2,0,1,2],tools=['英雄技','旗舰技','怒潮']
return {counter,tools,contracts,relics,grade,combos,has,bad,active,links,give,pool,sign}
})()
if(typeof module!=='undefined')module.exports=Pact
