"""Exercise V14 migration, double loadouts and JSON round trips on web and offline."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright


def verify(browser, url, mobile, tmp):
    size = (390, 844) if mobile else (1280, 720)
    page = browser.new_page(viewport=dict(zip(('width', 'height'), size)),
                            is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(7000)
    ev = page.evaluate

    def press(*keys):
        for key in keys:
            el = page.locator(f'[data-act="{key}"]').first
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
        const b=Save.fresh();delete b.waters; b.last='isle'; b.fleet.sand=150
        const raw=JSON.stringify(b)
        localStorage.setItem('tidewatch.v13.base',raw)
        window.removeEventListener('pagehide',saveNow)
        localStorage.removeItem('tidewatch.v15.base')
        return raw
    }""")
    page.reload(timeout=60000)
    ev('artReady')
    assert ev('journal.fleet.sand') == 150
    press('workshop', 'gear-craft-0', 'gear-wear-0', 'gear-evolve-1',
          'gear-item-1', 'gear-craft-1', 'gear-wear-1', 'gear-roll-1',
          'gear-hero-1', 'gear-item-2', 'gear-craft-2', 'gear-wear-2',
          'gear-item-3', 'gear-craft-3', 'gear-wear-3')
    assert ev('''[...document.querySelectorAll(".workshop > *")].every(el =>
        el.offsetTop + el.offsetHeight <= el.parentElement.clientHeight &&
        el.scrollHeight <= el.clientHeight + 1)''')
    assert ev('game.team.map(h=>h.gear.set)') == [0, 1]
    press('home', 'tavern', 'swapPair', 'assignPair', 'leaveInn', 'journal')
    backup = tmp / 'equipment.json'
    with page.expect_download() as download:
        press('export')
    download.value.save_as(backup)
    press('home', 'workshop', 'gear-item-2', 'gear-wear-2', 'home', 'journal')
    assert ev('game.hero.gear.set') == -1
    page.locator('#file').set_input_files(backup)
    press('replace')
    page.reload(timeout=60000)
    ev('artReady')
    assert ev('game.team.map(h=>[h.id,h.gear.set,h.gear.path])') == [[1, 1, -1], [0, 0, 1]]
    assert ev('journal.fleet.sand===96&&journal.fleet.crystal===1')
    assert ev("localStorage.getItem('tidewatch.v13.base')") == old
    if not mobile:
        press('forbidden')
        page.locator('[data-do=new]').click()
        assert ev('Sea.data().run.armory[0].path') == 1
        page.locator('.choice').first.click()
        page.locator('[data-do=home]').click()
        press('workshop', 'gear-item-2', 'gear-wear-2', 'home', 'forbidden')
        assert ev('Sea.data().run.armory[1].slots[0]') == 2
        page.on('dialog', lambda d: d.accept())
        page.locator('[data-do=abandon]').click()
        page.locator('[data-do=gate]').click()
        page.locator('[data-do=daily]').click()
        assert ev('Sea.data().run.daily && !Sea.data().run.armory')
    assert not errors, errors
    page.close()
    print('PASS', size)


with tempfile.TemporaryDirectory() as directory, sync_playwright() as pw:
    tmp = Path(directory)
    packed = tmp / 'Tidewatch.html'
    subprocess.run([sys.executable, 'pack.py', packed], check=True)
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    verify(browser, 'http://localhost:3000/', False, tmp)
    verify(browser, 'http://localhost/', True, tmp)
    browser.close()
