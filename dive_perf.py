"""Serial Chromium benchmark. Use --baseline PATH for a second unpacked build."""
import argparse
import contextlib
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import statistics
import threading

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve(root):
    handler = functools.partial(Handler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            thread.join()


def sample(browser, url, mobile, below, seconds, fixed):
    # A fresh context prevents the previous run's autosave opening in pause.
    w, h = (844, 390) if mobile else (1280, 720)
    page = browser.new_page(viewport=dict(width=w, height=h),
                            is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.goto(url + '?trial=leviathan')
        page.evaluate('artReady')
        if fixed:
            # Only this isolated page skips adaptation. Leave the saved setting alone.
            page.evaluate("if(typeof diveQuality!=='undefined')diveQuality.sample=()=>{}")
        page.evaluate("""below=>{
            if(below)$('submerge').click()
            game.start()
            for(let i=0;i<180;i++)game.tick(1/60)
        }""", below)
        page.wait_for_function('game.clock>=4')
        result = page.evaluate("""seconds=>new Promise(resolve=>{
            const start=game.clock, stamps=[]
            let light=0
            function measure(t){
                stamps.push(t)
                if(typeof diveQuality!=='undefined'&&diveQuality.light)light++
                if(t-stamps[0]<seconds*1000)return requestAnimationFrame(measure)
                resolve({start,end:game.clock,active:game.state==='fight'&&!modal,
                    below:game.dive.below,light:light/stamps.length,
                    frames:stamps.slice(1).map((v,i)=>v-stamps[i])})
            }
            requestAnimationFrame(measure)
        })""", seconds)
        assert not errors, errors
        assert result['active'] and result['below'] == below
        assert 4 <= result['start'] < 5 and result['end'] > result['start'] + seconds / 2
        frames = result['frames']
        return (1000 / statistics.mean(frames),
                statistics.quantiles(frames, n=20)[18], result['light'])
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--mobile', action='store_true')
    parser.add_argument('--surface', action='store_true')
    parser.add_argument('--fixed', action='store_true', help='disable adaptive quality during sampling')
    parser.add_argument('--seconds', type=int, choices=range(5, 13), default=6)
    args = parser.parse_args()
    with contextlib.ExitStack() as stack:
        builds = [('current', stack.enter_context(serve(Path(__file__).parent.resolve())))]
        if args.baseline:
            if not (args.baseline / 'index.html').is_file():
                parser.error('baseline directory must contain index.html')
            builds.insert(0, ('baseline', stack.enter_context(serve(args.baseline.resolve()))))
        pw = stack.enter_context(sync_playwright())
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        stack.callback(browser.close)
        print('Chromium', browser.version, 'mobile' if args.mobile else 'desktop',
              'surface' if args.surface else 'underwater', 'fixed' if args.fixed else 'default', flush=True)
        results = {name: [] for name, _ in builds}
        for name, url in builds + builds[::-1]:
            fps, p95, light = sample(browser, url, args.mobile, not args.surface, args.seconds, args.fixed)
            results[name].append(fps)
            print(f'{name} {fps:.1f} FPS, P95 {p95:.1f} ms, adaptive {light:.0%}', flush=True)
        for name, values in results.items():
            print(f'{name} mean {statistics.mean(values):.1f} FPS')


if __name__ == '__main__':
    main()
