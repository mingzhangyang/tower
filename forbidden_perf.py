"""A repeatable stress case, separate from normal campaign measurements."""
import shutil
import statistics
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    for mobile in (False,True):
        page=browser.new_page(viewport=dict(width=844,height=390) if mobile else dict(width=1280,height=720),is_mobile=mobile,has_touch=mobile)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://localhost:3000/?trial=will')
        page.evaluate('artReady')
        page.evaluate("""()=>{
          for(const [i,t] of [[0,2],[2,5],[3,3],[5,3],[6,4],[7,2]])game.build(i,t)
          game.start()
          for(let i=0;i<80;i++){
            game.spawnEnemy([0,1,2,13,17,18,15,19][i%8],18)
            const e=game.enemies.at(-1)
            e.s=i*47%900;Object.assign(e,e.route[e.s])
          }
          for(let i=0;i<10;i++)game.summon(i%2?5:16)
          game.surge()
        }""")
        times=page.evaluate("""()=>new Promise(resolve=>{
          const times=[]
          function frame(t){
            times.push(t)
            if(t-times[0]<5000)requestAnimationFrame(frame)
            else resolve(times.slice(1).map((v,i)=>v-times[i]))
          }
          requestAnimationFrame(frame)
        })""")
        print('mobile',mobile,'fps',round(1000/statistics.mean(times),1),'p95',round(statistics.quantiles(times,n=20)[18],1),flush=True)
        assert not errors,errors
        page.close()
    browser.close()
