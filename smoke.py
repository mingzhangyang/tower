"""Run touch flows against the packed game. Requires Playwright and Chromium."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright


def run(browser, page_file, width, height):
    page = browser.new_page(viewport=dict(width=width, height=height),
                            is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    origin = 'http://localhost/'

    def offline(route):
        if route.request.url == origin:
            route.fulfill(path=page_file, content_type='text/html')
        else:
            errors.append(route.request.url)
            route.abort()

    def tap(key):
        selector = key if key.startswith('#') else f'[data-act="{key}"]'
        page.locator(selector).first.tap()

    page.route('**/*', offline)
    page.goto(origin, timeout=60000)
    page.context.set_offline(True)
    for key in ('journal', 'home', 'dockyard', 'vessel1', 'equip', 'home',
                'research', 'school2', 'study', 'home', 'returnRun', 'dock',
                '#launch', 'take0'):
        tap(key)
    page.wait_for_function('game.enemies.length > 0')
    tap('#flagship')
    assert page.evaluate('game.fleetCD > 0 && game.fleet.active === 1 && game.fleet.tech[2] === 1')
    tap('#pause')
    tap('close')
    tap('#home')
    tap('maps')
    tap('duel-12')
    assert page.evaluate('game.trial === 12')
    assert not errors, errors
    page.close()
    print(f'PASS {width} × {height}')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as api:
        packed = Path(tmp) / 'Tidewatch.html'
        subprocess.run([sys.executable, Path(__file__).with_name('pack.py'), packed], check=True)
        browser = api.chromium.launch(executable_path=shutil.which('chromium'))
        for w, h in [(844, 390), (390, 844), (667, 375), (1024, 768)]:
            run(browser, packed, w, h)
        browser.close()
