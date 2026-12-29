"""Use Chromium input events against a running V11 server (port 3000)."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil
import tempfile


def run(browser, touch):
    page = browser.new_page(viewport=dict(width=844 if touch else 1280, height=390 if touch else 720),
                            is_mobile=touch, has_touch=touch)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://localhost:3000/?trial=dragon')
    page.evaluate('artReady')
    page.set_default_timeout(12000)
    ev = page.evaluate
    def click(selector):
        elem = page.locator(selector if selector.startswith('#') else f'[data-act="{selector}"]').first
        elem.tap() if touch else elem.click()

    for key in ['#home', 'tavern','pair-4','swapPair','assignPair','leaveInn','returnRun']:
        click(key)
    assert ev('game.hero.id===3 && game.mate.id===1')
    if touch:
        cdp = page.context.new_cdp_session(page)
        box = page.locator('#partner').bounding_box()
        start = [box['x'] + box['width']/2, box['y'] + box['height']/2]
        end = ev('''()=>{const {x,y}=game.stage.high[510];
          return [innerWidth/2+(x-836)*fit,innerHeight/2+(oy+ys*y-frameH/2)*fit]}''')
        for kind, pt in [('touchStart',start),('touchMove',end),('touchEnd',None)]:
            cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=pt[0],y=pt[1])] if pt else []))
        assert ev('game.second && dist(game.mate,game.stage.high[510])<6')
    else:
        page.keyboard.press('x')
    click('#hero')
    click('path1')
    assert ev('game.mate.path===1')
    click('#launch')
    page.wait_for_function('game.enemies.length>0')
    if touch:
        click('#ability')
        click('#partner')
        click('#ability')
    else:
        for key in ['e','x','e']:
            page.keyboard.press(key)
    assert ev('game.team.every(h=>h.cd>0)')
    # Isolate the input and persistence paths from time spent rendering on slow CI.
    ev('game.duo.energy=100')
    if touch:
        click('#duet')
    else:
        page.keyboard.press('d')
    assert ev('game.duo.cd>0')
    click('#pause')
    before=ev('Save.snapshot(game)')
    page.reload()
    assert ev('modal')=='pause'
    assert ev('Save.snapshot(game)')==before
    click('journal')
    with tempfile.TemporaryDirectory() as tmp:
        with page.expect_download() as download:
            click('export')
        file=Path(tmp)/'book.json'
        download.value.save_as(file)
        page.locator('#file').set_input_files(file)
        click('replace')
        assert ev('Save.snapshot(game)')==before
    assert not errors, errors
    page.close()
    print('PASS', 'touch' if touch else 'desktop')


if __name__=='__main__':
    with sync_playwright() as api:
        chromium=api.chromium.launch(executable_path=shutil.which('chromium'))
        run(chromium, False)
        run(chromium, True)
        chromium.close()
