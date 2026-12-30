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
        const b=Save.fresh(),g=new Battle(undefined,'strait')
        g.deploy(0,1);g.start();g.tick(1/60)
        b.runs.strait=Save.snapshot(g);delete b.runs.strait.dive
        b.last='strait';b.fleet.sand=370
        const raw=JSON.stringify(b)
        localStorage.setItem('tidewatch.v15.base',raw)
        window.removeEventListener('pagehide',saveNow)
        localStorage.removeItem(saveKey)
        return raw
    }""")
    page.reload(timeout=60000)
    ev('artReady')
    assert ev("journal.fleet.sand===370 && !game.dive.below && game.clock>0")
    press('maps', 'duel-22', '#wave', 'close', '#launch')
    ev('''()=>{
        const before=JSON.stringify(Save.snapshot(game))
        const width=canvas.width,paint=paintBed
        let builds=0
        paintBed=ink=>{builds++;paint(ink)}
        $('submerge').click()
        render(0)
        render(0)
        if(builds!==1||bedKey!==0)throw Error('background not reused')
        // Feed deterministic frame times without advancing the battle.
        for(let i=0;i<23;i++)diveQuality.sample(.05,true)
        render(0,.06)
        if(!diveQuality.light||canvas.width>=width)throw Error('no downshift')
        for(let i=0;i<239;i++)diveQuality.sample(1/60,true)
        render(0,.03)
        if(diveQuality.light||canvas.width!==width)throw Error('no recovery')
        for(let i=0;i<23;i++)diveQuality.sample(.05,true)
        render(0,.06)
        $('submerge').click();render(0)
        if(diveQuality.light||canvas.width!==width||builds!==1)throw Error('surface reset')
        paintBed=paint
        if(before!==JSON.stringify(Save.snapshot(game)))throw Error('camera reset')
    }''')
    press('#submerge')
    press('#ping', '#ruins button:nth-child(2)')
    ev("""()=>{
        for(let i=0;i<180&&!game.rounds.length;i++)game.tick(1/60)
        render(0)
        if(bedKey!==2)throw Error('stale ruin')
        show('pause')
    }""")
    snap = ev('Save.snapshot(game)')
    assert snap['rounds'] and snap['dive']['used'] == [1] and snap['dive']['cooldown'] > 0
    assert snap['enemies'][0]['reveal'] > 0
    press('journal')
    with page.expect_download() as download:
        press('export')
    backup = tmp / 'dive.json'
    download.value.save_as(backup)
    ev('game.dive.used=[];game.dive.below=false')
    page.locator('#file').set_input_files(backup)
    press('replace')
    assert ev('Save.snapshot(game)') == snap
    page.reload(timeout=60000)
    ev('artReady')
    assert ev("modal==='pause' && game.trial===22")
    assert ev('Save.snapshot(game)') == snap
    press('close', '#submerge')
    assert ev('!game.dive.below')
    ev("""()=>{
        game.dive.below=true
        if(!game.upgrade(2,0)||!game.upgrade(5,0))throw Error('torpedo upgrade')
        for(let i=0;i<6000&&game.state==='fight';i++){
            if(i%60===0&&game.boss){
                War.ping(game)
                if(i===180)War.explore(game,0)
                if(i===780)War.explore(game,2)
                for(const h of game.team)h.cast(game)
                game.duo.cast(game);game.flagship();game.surge()
            }
            game.tick(1/60)
        }
    }""")
    assert ev("game.state==='won' && journal.wins.includes(22) && !journal.runs.trial22"), ev("[game.state, game.life, game.clock, journal.wins]")
    assert ev('journal.fleet.sand') == 433
    page.reload(timeout=60000)
    ev('artReady')
    assert ev("journal.fleet.sand===433 && journal.wins.includes(22)")
    assert ev("localStorage.getItem('tidewatch.v15.base')") == old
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
