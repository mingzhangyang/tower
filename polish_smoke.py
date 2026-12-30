"""Verify conflicting writers, recovery, replacement and boss trials in Chromium."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.environ.get("TIDE_URL", "http://localhost:3000/")
key = "tidewatch.v13.sea"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    ctx = browser.new_context(viewport=dict(width=844, height=390), is_mobile=True, has_touch=True)
    errors = []
    def open_gate():
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base + "?map=forbidden")
        page.evaluate('artReady')
        return page

    p = open_gate()
    old = open_gate()
    p.bring_to_front()
    p.locator('#seed13').fill('回声')
    p.locator('[data-do=new]').tap()
    initial = p.evaluate('k=>localStorage.getItem(k)', key)
    old.evaluate('Sea.save()')
    assert old.evaluate('k=>localStorage.getItem(k)', key) == initial
    old.close()
    p.evaluate("""()=>{
      const r=Sea.data().run
      for(let i=12;i<21;i++)Pact.give(r,i)
      Sea.open()
    }""")
    p.on('dialog', lambda d: d.accept())
    p.locator('[data-do^="swap:"]').first.tap()
    p.locator('[data-do="trade:12"]').tap()
    assert p.evaluate('Sea.data().run.bag.length===9 && Sea.data().run.shards===1')
    p.evaluate("""()=>{
      const set=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,v){
        if(k==='tidewatch.v13.sea')throw new DOMException('quota','QuotaExceededError')
        set.call(this,k,v)
      }
      Sea.data().run.cash=738
      Sea.open('bag')
    }""")
    assert '无法写入' in p.locator('#deep').inner_text()
    assert p.evaluate('k=>JSON.parse(localStorage.getItem(k)).run.cash',key) != 738
    p.reload()
    saved = p.evaluate('k=>localStorage.getItem(k)',key)
    for name, chapter in [('queen',0),('tyrant',1),('will',2)]:
        p.goto(base+'?trial='+name)
        p.evaluate('artReady')
        p.locator('#launch').tap()
        p.evaluate("""()=>{
          for(let k=0;k<420;k++)game.tick(1/60)
          sync();render(.016)
        }""")
        assert p.evaluate("game.boss.name===Forbidden.bosses[game.chapter] && game.chapter") == chapter
        assert p.evaluate('k=>localStorage.getItem(k)',key)==saved
    assert not errors, errors
    print("PASS conflict, full inventory, quota, all trial links", base)
    browser.close()
