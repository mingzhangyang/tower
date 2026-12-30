"""Automate normal commands on the 60 Hz clock, skipping wall-clock waits."""
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    p=browser.new_page(viewport=dict(width=1280,height=720))
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    ev=p.evaluate
    p.goto('http://localhost:3000/?map=strait')
    ev("""()=>{
        const b=Save.fresh();delete b.waters;b.fleet.sand=4321;b.lineup=[0,1]
        b.last='strait';b.runs.strait=Save.snapshot(game)
        localStorage.setItem('tidewatch.v12',JSON.stringify(b))
        localStorage.removeItem('tidewatch.v16.base')
    }""")
    p.goto('http://localhost:3000/README.md')
    ev("localStorage.removeItem('tidewatch.v16.base')")
    p.goto('http://localhost:3000/?map=strait')
    base=ev("localStorage.getItem('tidewatch.v12')")
    assert ev('journal.fleet.sand===4321')
    p.goto('http://localhost:3000/?map=forbidden')
    ev('artReady')
    def act(k):
        ev("""k=>{const el=document.querySelector('#deep '+k);if(!el||el.disabled)throw Error(k);el.click()}""",k if k.startswith('.') else '[data-do="'+k+'"]')
    act('daily')
    act('.choice')
    for i in range(12):
        act('.active')
        p.wait_for_function('!document.querySelector("#deep").inert')
        if i%4==1:
            t=ev('Sea.data().run.node.type')
            act('leave' if t==5 else 'back' if t==9 else 'story:0')
            continue
        if i==0:act('.choice')
        act('fight')
        result=ev("""()=>{
          const q=[[3,3],[6,3],[5,4],[0,2],[7,3],[2,5],[3],[6],[0],[1],[4],[7],[2],[5],[3,0,1],[6,0,1],[7,0,0],[5,0,1],[0,0,1]]
          for(let k=0;k<18000&&!finished();k++){
            if(k%30===0){
              while(q.length){
                const [s,t,b]=q[0]
                if(!(game.slots[s]?game.upgrade(s,b??null):game.build(s,t)))break
                q.shift()
              }
              if(game.state==='ready')game.start()
              if(game.enemies.length>=4||game.boss){
                for(const h of game.team)h.cast(game)
                game.duo.cast(game);game.flagship();game.surge()
              }
              sync();render(.5)
            }
            game.tick(1/60)
          }
          return [game.state,game.life,game.r.phase]
        }""")
        print(i,result,flush=True)
        assert result[0]=='won'
        act('take:-1' if ev('game.r.bag.length===9') else '.choice')
        if i%4==3 and i<11:act('next')
    ev('window.beforePay=structuredClone(Sea.data())')
    act('win')
    assert ev('Sea.data().wins===1&&Sea.data().crystals>0')
    ev('Sea.restore(beforePay)')
    assert ev('Sea.data().wins===1&&!Sea.data().run')
    act('home')
    assert ev('journal.fleet.sand===4321&&!game.r')
    assert base==ev("localStorage.getItem('tidewatch.v12')")
    assert not errors,errors
    print('migration, full daily run, import ledger and isolation passed')
    browser.close()
