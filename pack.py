"""Pack the self-contained game for use in a browser without a web server."""
from base64 import b64encode
import json
from pathlib import Path
import sys

root = Path(__file__).parent
page = (root / 'index.html').read_text()
page = page.replace('<link rel="stylesheet" href="style.css">',
                    '<style>' + (root / 'style.css').read_text() + '</style>')
for name in ('waters.js', 'waters-ui.js', 'armory.js', 'armory-ui.js', 'resonance.js', 'twins-ui.js', 'duet-fx.js', 'heroes.js', 'voyage.js', 'abyss.js', 'expedition.js', 'war.js','war-view.js','battle.js', 'fleet.js', 'save.js', 'view.js', 'motion.js', 'caldera.js', 'crew-ui.js', 'journal.js', 'treasure-ui.js', 'abyss-view.js', 'expedition-ui.js', 'fleet-ui.js', 'forbidden.js','pact.js','depths.js','deep-battle.js','archive.js','forbidden-ui.js','game.js'):
    page = page.replace(f'<script src="{name}"></script>',
                        '<script>' + (root / name).read_text() + '</script>')

art = {}
for asset in sorted((root / 'assets').iterdir()):
    mime = 'image/svg+xml' if asset.suffix == '.svg' else 'image/webp' if asset.suffix == '.webp' else 'audio/mpeg'
    url = f'data:{mime};base64,' + b64encode(asset.read_bytes()).decode('ascii')
    page = page.replace('assets/' + asset.name, url)
    if mime.startswith('image'):
        art[asset.stem] = url

page = page.replace('<body>', '<body><script>window.inlineArt=' + json.dumps(art) + '</script>')
Path(sys.argv[1] if len(sys.argv) > 1 else 'Tidewatch.html').write_text(page)
