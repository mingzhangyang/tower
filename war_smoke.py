"""Real Chromium interaction, checkpoint and frame-interval checks on port 3000."""
from playwright.sync_api import sync_playwright
import shutil
import statistics


def check(browser, mobile):
    size = dict(width=844, height=390) if mobile else dict(width=1280, height=720)
    page = browser.new_page(viewport=size, is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.set_default_timeout(10000)
    ev = page.evaluate
    def click(selector):
        button = page.locator(selector).first
        button.tap() if mobile else button.click()

    page.goto('http://localhost:3000/?trial=ark')
    ev('artReady')
    click('#wave')
    assert ev('!!document.querySelector(".brief canvas").offsetWidth')
    click('[data-act=close]')
    def pad(slot):
        x, y = ev("""i=>{let p=game.pads[i];return [innerWidth/2+(p.x-836)*fit,
            innerHeight/2+(oy+ys*p.y-frameH/2)*fit]}""", slot)
        tap = page.touchscreen.tap if mobile else page.mouse.click
        tap(x, y)

    click('.card:nth-child(5)')
    pad(6)
    assert ev('game.slots[6]?.type===4')
    pad(6)
    click('#priority')
    assert ev('game.slots[6].priority!=null')
    click('#upgrade')
    click('#upgrade')
    click('[data-act=branch0]')
    assert ev('game.slots[6].branch===0')
    click('.card:nth-child(6)')
    pad(0)
    assert ev('game.slots[0]?.type===5')
    click('#launch')
    page.wait_for_function('game.clock>4')
    samples = ev('''()=>new Promise(done=>{
      const stamps=[];
      function measure(t){
        stamps.push(t);
        if(t-stamps[0]<10000)requestAnimationFrame(measure);
        else done(stamps.slice(1).map((v,i)=>v-stamps[i]));
      }
      requestAnimationFrame(measure);
    })''')
    print(size, 'frames', len(samples), 'fps', round(1000/statistics.mean(samples), 1),
          'p95 ms', round(statistics.quantiles(samples,n=20)[18],1), flush=True)
    click('#pause')
    before = ev('Save.snapshot(game)')
    page.reload()
    ev('artReady')
    assert before == ev('Save.snapshot(game)')
    click('[data-act=close]')
    assert ev('game.state==="fight"')
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        check(browser, False)
        check(browser, True)
        browser.close()
