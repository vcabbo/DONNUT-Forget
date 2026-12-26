"""Turn the web export into the website: python3 finish.py <export folder> <address>. Used by build.sh."""
import os, re, shutil, sys
from PIL import Image
out, url = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__)); app = os.path.join(here, '..', '..')
base = '/' + url.split('/', 3)[3]
h = open(out + '/index.html').read()
text = 'A paper shopping list. Cross everything off, crumple the page and throw it in the bin!'
head = f'''<meta name="description" content="{text}">
    <meta property="og:title" content="DONNUT FORGET">
    <meta property="og:description" content="{text}">
    <meta property="og:image" content="{url}/preview.png">
    <meta property="og:url" content="{url}/">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#D9B88C">
    <link rel="apple-touch-icon" href="{base}/icon.png">
    <script src="{base}/shim.js"></script>
    <style>html,body{{overscroll-behavior:none;background:#D9B88C}}</style>
    <style id='''
h = h.replace('<style id=', head, 1)
# in the levels page the address changes only after the script tags above it have found their files
h = h.replace('</body>', '<script>window.__go&&(__go(),__went=1)</script>\n</body>')
for name in ('index.html', '404.html'):  # GitHub shows 404.html for addresses like /list/abc: the app sorts those out itself
    open(f'{out}/{name}', 'w').write(h)
open(out + '/.nojekyll', 'w').close()  # otherwise GitHub leaves out the _expo folder
shutil.copy(here + '/shim.js', out)
shutil.copy(app + '/docs/publish/store-assets/play-feature-graphic-1024x500.png', out + '/preview.png')
Image.open(app + '/assets/icon.png').resize((180, 180), Image.LANCZOS).save(out + '/icon.png')
os.makedirs(out + '/levels/img', exist_ok=True)
shutil.copy(here + '/levels.html', out + '/levels/index.html')
for s in ('room', 'sling'):
    for n in range(1, 11):
        Image.open(f'{app}/docs/levels/{s}-{n}.png').convert('RGB').crop((0, 648, 780, 1688)).resize((390, 520), Image.LANCZOS).save(f'{out}/levels/img/{s}{n}.webp', quality=80, method=6)
b = Image.open(app + '/assets/game/paper/ball.webp').crop((0, 0, 288, 288)); b.crop(b.getbbox()).save(out + '/levels/img/ball.webp', quality=90)
policy = open(app + '/docs/publish/privacy-policy.html').read()
if '[YOUR CONTACT EMAIL]' in policy: print('Privacy policy left out: put your contact email in docs/publish/privacy-policy.html first.')
else: open(out + '/privacy-policy.html', 'w').write(policy)
print('Website ready in', out)
