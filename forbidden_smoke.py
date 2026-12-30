from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 for mobile in (False,True):
  p=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1280,height=720),has_touch=mobile,is_mobile=mobile)
  errors=[]
  p.on('pageerror',lambda e: (print(e.stack,flush=True),errors.append(str(e))))
  p.set_default_timeout(4500)
  ev=p.evaluate
  def click(s):
   loc=p.locator(s).first
   loc.tap() if mobile else loc.click()
  def act(a):click('[data-do="'+a+'"]')
  p.goto('http://localhost:3000/')
  p.screenshot(path='/tmp/home.png')
  click('.deepGate')
  p.fill('#seed13','lunar')
  act('new')
  click('.choice')
  p.wait_for_timeout(500)
  p.screenshot(path='/tmp/chart.png')
  act('go:0')
  click('.choice')
  act('fight')
  click('#launch')
  p.wait_for_timeout(1800)
  p.screenshot(path='/tmp/fight.png')
  p.reload()
  click('.deepGate')
  act('resume')
  assert ev('game.r.seed==="lunar"&&game.clock>0')
  click('#deepBar button')
  act('home')
  assert ev('!game.r')
  p.goto('http://localhost:3000/?trial=will')
  click('#launch')
  p.wait_for_timeout(7600)
  assert ev('game.boss?.name==="深渊意志"')
  assert not errors,errors
  print('mobile',mobile,'passed',flush=True)
  p.close()
 b.close()
