"""Run against the local server and against a single disconnected HTML response."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright


def verify(browser, tmp, mobile):
    size = (390, 844) if mobile else (1280, 720)
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)),
                            is_mobile=mobile, has_touch=mobile)
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    ev = page.evaluate
    url = 'http://localhost/' if mobile else 'http://localhost:3000/'

    def press(*keys):
        for key in keys:
            el = page.locator(key if key.startswith('#') else f'[data-act="{key}"]').first
            el.tap() if mobile else el.click()

    if mobile:
        def offline(route):
            if route.request.url == url:
                route.fulfill(path=tmp / 'Tidewatch.html', content_type='text/html')
            else:
                errors.append(route.request.url)
                route.abort()
        page.route('**/*', offline)
    page.goto(url, timeout=60000)
    ev('artReady')
    if mobile:
        page.context.set_offline(True)
    old = ev("""()=>{
        const b=Save.fresh(); delete b.waters
        b.armory=Armory.fresh(); b.fleet.sand=321
        const raw=JSON.stringify(b)
        localStorage.setItem('tidewatch.v14.base',raw)
        window.removeEventListener('pagehide',saveNow)
        localStorage.removeItem('tidewatch.v16.base')
        return raw
    }""")
    page.reload(timeout=60000)
    ev('artReady')
    assert ev('journal.fleet.sand===321 && !!journal.armory')
    first = 2 if mobile else 1
    press('world', f'world-view{first}', 'world-go')
    assert page.locator('[data-act="world-ally"]').is_disabled()
    assert ev('document.querySelector(".portOrders").scrollHeight<=document.querySelector(".portOrders").clientHeight')
    press('world-trade', 'world-guard', f'world-view{first+2}', 'world-go',
          'world-ally', 'world-view5', 'world-go', 'world-trade')
    expected = ev('journal.waters')
    assert expected['guard'] == first and expected['claimed']
    assert ev('journal.fleet.sand') == 357
    press('home', 'journal')
    backup = tmp / 'world.json'
    with page.expect_download() as download:
        press('export')
    download.value.save_as(backup)
    press('home', 'world', 'world-return', 'home', 'journal')
    assert ev('journal.waters.at') == 0
    page.locator('#file').set_input_files(backup)
    press('replace')
    page.reload(timeout=60000)
    ev('artReady')
    assert ev('journal.waters') == expected
    assert ev('journal.fleet.sand') == 357
    assert ev("localStorage.getItem('tidewatch.v14.base')") == old
    if mobile:
        press('world', 'world-return', 'maps', 'sail-isle')
        assert ev('game.stage.id') == 'isle'
    else:
        press('world', 'world-return', 'world-view2', 'world-go', 'world-fight')
        assert ev('game.trial===5 && journal.waters.siege')
        ev("""()=>{game.build(3,3);game.build(5,3);game.start()
            for(let i=0;i<300;i++)game.tick(1/60)
            show('pause')}""")
        page.reload()
        ev('artReady')
        assert ev("modal==='pause' && journal.waters.siege && game.clock>=4.99")
        ev("""()=>{
            for(let i=0;i<9000&&game.state==='fight';i++){
                if(i%60===0&&game.enemies.length){
                    for(const h of game.team)h.cast(game)
                    game.duo.cast(game);game.flagship();game.surge()
                }
                game.tick(1/60)
            }
        }""")
        assert ev("game.state==='won' && journal.waters.access[2]==='occupy'")
        press('world', 'sail-isle')
        assert ev("game.stage.id==='isle' && !game.trial")
    assert not errors, errors
    page.close()
    print('PASS', size)


with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    tmp = Path(directory)
    subprocess.run([sys.executable, 'pack.py', tmp / 'Tidewatch.html'], check=True)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    verify(browser, tmp, False)
    verify(browser, tmp, True)
    browser.close()
