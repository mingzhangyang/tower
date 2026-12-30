const saveKey='tidewatch.v16.base';
let journal=Save.fresh(),pendingImport,storageOK=true,protectSave=false,lastSave=0;
function readJournal(){
  let raw;
  // Migrate by copying forward. The previous build keeps its own backup.
  try{raw=localStorage.getItem(saveKey)??localStorage.getItem('tidewatch.v15.base')??localStorage.getItem('tidewatch.v14.base')??localStorage.getItem('tidewatch.v13.base')??localStorage.getItem('tidewatch.v12')??localStorage.getItem('tidewatch.v11')??localStorage.getItem('tidewatch.v10')??localStorage.getItem('tidewatch.v9')??localStorage.getItem('tidewatch.v8')??localStorage.getItem('tidewatch.v7')??localStorage.getItem('tidewatch.v6')}
  catch{storageOK=false}
  if(raw){
    try{journal=Save.decode(raw)}
    catch{protectSave=true;storageOK=false}
  }
  applyOptions();
}
function applyOptions(){
  if(journal.settings)({musicOn,soundOn,numbers,reduced,low=false}=journal.settings);
}
function saveNow(){
  if(!game)return;
  if(game.r)return Sea.save();
  const id=Save.key(game);
  journal.last=id;
  journal.settings={musicOn,soundOn,numbers,reduced,low};
  if(finished())delete journal.runs[id];
  else journal.runs[id]=Save.snapshot(game);
  if(protectSave)return;
  try{
    localStorage.setItem(saveKey,JSON.stringify(journal));
    storageOK=true;
  }catch{storageOK=false}
}
function loadSlot(id){
  const trial=id.startsWith('trial')?Number(id.slice(5)):0;
  reset(trial?trials[trial].map:id,trial,journal.runs[id]);
}
function logProgress(event,value){
  if(event==='end')game.portResult=Waters.settle(journal,game);
  if(event==='clear'||event==='end'&&game.state==='won')Save.award(journal,game);
  if(event==='end'&&game.depth)journal.highScore=Math.max(journal.highScore,game.depth.score);
  if(event==='gift'&&!journal.gifts.includes(value))journal.gifts.push(value);
  saveNow();
}
function journalPanel(btn,row){
  const campaigns=Object.entries(journal.records).map(([id,r])=>{
    const n=Save.stars(r.life),run=journal.runs[id];
    return '<button data-act="sail-'+id+'"><img src="'+artURL(id)+'" alt=""><strong>'+stages[id].name+
      '</strong><b>'+'★'.repeat(n)+'☆'.repeat(3)+'</b><span>最佳 '+(r.life?'通关 · 生命 '+r.life:'守住 '+r.wave+' 波')+
      '</span><small>'+(run?'继续第 '+run.wave+' 波':'新战役')+' ›</small></button>';
  }).join('');
  const giftsSeen=gifts.map((g,i)=>'<span class="'+(journal.gifts.includes(i)?'':'missing')+'"><img src="'+artURL(g.icon)+'" alt="">'+g.name+'</span>').join('');
  return '<h1>航海日志</h1><div class="records">'+campaigns+'</div>'+
    '<div class="logline">战役通关 ★　生命 ≥ 10 ★★　满血 ★★★　　<b>深渊纪录　'+journal.deepest+' 波 · '+journal.highScore+' 分</b></div>'+
    '<div class="logrow">'+roster.map((r,i)=>'<span><img src="'+artURL('h'+i)+'" alt="">熟练 '+journal.mastery[i]+' 波</span>').join('')+'</div>'+
    '<div class="logline">首领试炼　'+[5,6,7,8,12,21,22].map(k=>(journal.wins.includes(k)?'✓ ':'○ ')+beasts[k].name).join('　')+'</div>'+
    '<div class="logrow">'+giftsSeen+'</div><div class="logline" id="saveStatus">'+
    (storageOK?'已自动保存到此浏览器 · 切换海域保留各局进度':protectSave?'原存档无法读取，已保留原文件。请导入备份或导出新进度':'浏览器无法存储 · 关闭前请手动导出存档')+'</div>'+
    row(btn('medals','航线勋章'),btn('collection','遗物图鉴'),btn('export','导出存档'),btn('import','导入存档'),btn('maps','地图与试炼','gold'));
}
function fileAction(val){
  if(val==='export'){
    saveNow();
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({...journal,forbidden:Sea.data()})],{type:'application/json'}));
    a.download='Tidewatch-V16.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }else if(val==='import'){
    $('file').value='';$('file').click();
  }else if(val==='replace'&&pendingImport){
    if(pendingImport.forbidden){Sea.restore(pendingImport.forbidden);delete pendingImport.forbidden}
    journal=pendingImport;pendingImport=null;protectSave=false;applyOptions();
    loadSlot(journal.last);
    if(!modal&&journal.fleet.legacy)show('home');
    else if(!modal)notify(storageOK?'存档已导入':'已导入本次游戏，浏览器无法持久保存');
  }else return false;
  return true;
}
$('file').onchange=async e=>{
  const f=e.target.files[0];
  if(!f)return;
  pendingImport=null;
  try{
    if(f.size>2000000)throw Error();
    const raw=await f.text(),data=Save.decode(raw),deep=JSON.parse(raw).forbidden; if(deep)data.forbidden=Archive.decode(deep);
    if(modal!=='journal')return;
    pendingImport=data;show('replace');
  }catch{
    if(modal==='journal')$('saveStatus').textContent='文件损坏或版本不符，原进度已保留';
  }
};
window.addEventListener('pagehide',saveNow);
