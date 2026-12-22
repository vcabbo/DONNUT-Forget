"""Build the play page: python3 scripts/play-page/build.py <web export folder> <output folder>
First: npx expo export -p web --output-dir <web export folder>"""
import os,re,shutil,sys
from PIL import Image
web,out=sys.argv[1:3]; here=os.path.dirname(os.path.abspath(__file__)); app=os.path.join(here,'..','..')
shutil.rmtree(out,ignore_errors=True); os.makedirs(out+'/app/f'); os.makedirs(out+'/img')
flat={}  # /address in the app -> file in app/
for d,_,fs in os.walk(web):
    for f in fs:
        p='/'+os.path.relpath(os.path.join(d,f),web)
        # library icons and extra font weights are never shown in this app
        if p.startswith(('/_expo/static/js','/assets/')) and not p.endswith('.png') and not re.search('500Medium|600SemiBold',p):
            name=re.sub(r'[.-][0-9a-f]{32}','',f).replace('[id]','page').strip('_'); base,ext=os.path.splitext(name); i=2
            while 'f/'+name in flat.values(): name=f'{base}{i}{ext}'; i+=1
            flat[p]='f/'+name
assert len(set(flat.values()))==len(flat)
flat['/canvaskit.wasm']='canvaskit.wasm'
used=set()
def fix(s):
    def sub(m):
        if m[2] not in flat: return m[0]
        used.add(m[2]); return f'(globalThis.__B+"{flat[m[2]]}")'
    return re.sub(r'''(?<!\\)(["'])(/(?:_expo/static|assets|canvaskit)[^"'\\]*)\1''',sub,s)
js={p:fix(open(web+p).read()) for p in flat if p.endswith('.js')}
for p,s in js.items(): open(out+'/app/'+flat[p],'w').write(s)
for p in used:
    if not p.endswith('.js'): shutil.copy(web+p,out+'/app/'+flat[p])
h=open(web+'/index.html').read()
h=re.sub(r'<link rel="icon"[^>]*>','',h).replace('httpEquiv','http-equiv')
h=re.sub(r'src="(/_expo[^"]*)"',lambda m:f'src="{flat[m[1]]}"',h)
h=h.replace('<style id=','<script src="shim.js"></script>\n    <style id=',1)
# the address changes only after the script tags above it have found their files
h=h.replace('</body>','<script>__go();__went=1</script>\n</body>')
open(out+'/app/app.html','w').write(h); shutil.copy(here+'/shim.js',out+'/app/shim.js'); shutil.copy(here+'/index.html',out+'/index.html')
for s in('room','sling'):
    for n in range(1,11): Image.open(f'{app}/docs/levels/{s}-{n}.png').convert('RGB').crop((0,648,780,1688)).resize((390,520),Image.LANCZOS).save(f'{out}/img/{s}{n}.webp',quality=80,method=6)
b=Image.open(app+'/assets/game/paper/ball.webp').crop((0,0,288,288)); b.crop(b.getbbox()).save(out+'/img/ball.webp',quality=90)
n=sum(len(f) for _,_,f in os.walk(out)); print(n,'files',round(sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(out) for f in fs)/1e6,1),'MB; not referenced:',[p for p in flat if p not in used and not p.endswith('.js')][:9])
