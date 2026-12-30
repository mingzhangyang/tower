// V13. All state that can affect a choice belongs to the run, never the renderer.
const Forbidden=(()=>{
const chapters=['迷雾群岛','沉没王国','虚空深渊'],bosses=['迷雾女王','沉海暴君','深渊意志']
const types=['战斗','精英','首领','宝藏','祭坛','商店','营地','奇遇','裂隙','熔炉']
function roll(r,key,n){
 let x=r.rng[key]??[...r.seed+'|'+key].reduce((v,c)=>Math.imul(v^c.codePointAt(0),16777619),2166136261)
 x^=x<<13;x^=x>>>17;x^=x<<5
 return Math.floor(((r.rng[key]=x>>>0)/4294967296)*n)
}
function sample(r,key,list,count){
 let a=list.slice(),out=[]
 while(a.length&&out.length<count)out.push(...a.splice(roll(r,key,a.length),1))
 return out
}
function create(seed,d=1,tech=[]){
 const r={seed,d,tech,rng:{},map:[],path:[],phase:'map',cash:180+(tech.includes(3)?80:0),life:20,pending:0,
 bag:[],levels:{},curses:{},links:[],shards:0,rerolls:+tech.includes(6),risk:0,stories:[],kills:0}
 const rand=n=>roll(r,'map',n)
 for(let i=0;i<12;i++){
  const k=i%4, count=2+rand(2)
  const options=k===1?sample(r,'map',[3,4,6,7,8,9],count):[]
  if(k===1)options.splice(rand(count),1,d>=4&&i===5?9:5)
  const layer=Array.from({length:count},(_,j)=>({
   type:k===3?2:k===1?options[j]:j===0?0:j===1?1:+(rand(10)<(d>=3?8:3)),
   threat:rand(4),event:roll(r,'story',20),next:[]}))
  if(i){
   const prev=r.map[i-1]
   for(const p of prev)p.next=sample(r,'map',layer.map((_,j)=>j),k===1?count:1+rand(count))
   layer.forEach((_,j)=>{if(!prev.some(p=>p.next.includes(j)))prev[rand(prev.length)].next.push(j)})
  }
  r.map.push(layer)
 }
 return r
}
function choices(r){
 const i=r.path.length
 return i?r.map[i-1][r.path[i-1]].next:r.map[0].map((_,j)=>j)
}
function enter(r,j){
 if(r.phase!=='map'||!choices(r).includes(j))return false
 const node=r.map[r.path.length][j]
 r.path.push(j);r.node=node;r.phase=node.type<3?'prepare':'event'
 return true
}
return {chapters,bosses,types,create,roll,sample,choices,enter}
})()
if(typeof module!=='undefined')module.exports=Forbidden
