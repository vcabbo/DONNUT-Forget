"""Turn the renders in out/ into the app's pictures (assets/game) and write src/game/shared/gameArt.ts."""
import json,os,sys
from PIL import Image,ImageFilter
import numpy as np
APP=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
O=f'{APP}/assets/game'; [os.makedirs(f'{O}/{d}',exist_ok=True) for d in('paper','room','sling')]
L=json.load(open('levels.json')); r3=lambda a:'['+', '.join(f'{x:.4f}'.rstrip('0').rstrip('.') for x in a)+']'
from PIL import ImageEnhance
def lift(im,g):
    # brighter, a little more colour; the see-through part stays as it is
    a=im.getchannel('A') if im.mode=='RGBA' else None; c=im.convert('RGB').point([round(255*(i/255)**g) for i in range(256)]*3); c=ImageEnhance.Color(c).enhance(1.12)
    if a: c.putalpha(a)
    return c
def save(im,p,q):
    if p.startswith('room/r'): im=lift(im,.8)
    if p.startswith('sling/') and 'shadow' not in p: im=lift(im,.88)
    return save_(im,p,q)
def save_(im,p,q): im.save(f'{O}/{p}',quality=q,method=6); return f"require('../../../assets/game/{p}')"
# paper
b=[Image.open(f'out/ball{i:02d}.png') for i in range(36)]; A=Image.new('RGBA',(1728,1728))
for i,x in enumerate(b): A.paste(x,(i%6*288,i//6*288))
save(A,'paper/ball.webp',84)
for i in range(4):
    for k in('sheet','wear'): open(f'{O}/paper/{k}{i}.webp','wb').write(open(f'out/{k}{i}.webp','rb').read())
fans={}
for k in('stand','wall'):
    x=[Image.open(f'out/fan_{k}{f}.png') for f in range(8)]; w,h=x[0].size; S=Image.new('RGBA',(w*8,h)); [S.paste(y,(j*w,0)) for j,y in enumerate(x)]; fans[k]=save(S,f'paper/../room/fan_{k}.webp'.replace('paper/../',''),86)
room=[];sling=[]
for n in range(1,11):
    m=json.load(open(f'out/room{n}.json')); bg=Image.open(f'out/room{n}_bg.png').convert('RGB'); W,H=bg.size; F=W/1.12; hor=.56*F
    at=lambda g:r3(m[g]); sp=lambda g:f"{{ src: {save(Image.open(f'out/room{n}_{g}.png'),f'room/r{n}_{g.lower()}.webp',88)}, at: {at(g)} }}"
    boxes=', '.join(f"{g[4:]}: {sp(g)}" for g in m if g.startswith('box_'))
    room.append(f"  {{\n    bg: {{ src: {save(bg,f'room/r{n}.webp',84)}, at: {r3([-W/2/F,-hor/F,W/F,H/F])} }},\n    boxes: {{ {boxes} }},\n    binBack: {sp('binBack')},\n    binFront: {sp('binFront')},\n    binR: {L['room'][n-1]['bin']['r']},\n  }},".replace('{  }','{}'))
    m=json.load(open(f'out/sling{n}.json')); bg=Image.open(f'out/sling{n}_bg.png').convert('RGB'); S=[];Sh=[]
    for g,(x,y,w,h) in m.items():
        im=Image.open(f'out/sling{n}_{g}.png').convert('RGBA'); S.append(f"{g}: {{ src: {save(im,f'sling/s{n}_{g.lower()}.webp',88)}, at: {r3([x,y,w,h])} }}")
        if g=='binBack': continue
        k=.5; pad=16; a=im.getchannel('A').resize((max(1,round(w*k*2)),max(1,round(h*k*2)))); P=Image.new('L',(a.width+2*pad,a.height+2*pad)); P.paste(a,(pad,pad)); P=P.filter(ImageFilter.GaussianBlur(4.5)); sh=Image.merge('RGBA',[Image.new('L',P.size,c) for c in(28,18,8)]+[P])
        Sh.append(f"{g}: {{ src: {save(sh,f'sling/s{n}_{g.lower()}_shadow.webp',80)}, at: {r3([x-pad/(2*k)+36,y-pad/(2*k)+49,sh.width/(2*k),sh.height/(2*k)])} }}")
    J=',\n      '; sling.append(f"  {{\n    bg: {{ src: {save(bg,f'sling/s{n}.webp',84)}, at: [-110, -220, 620, 940] }},\n    sprites: {{\n      {J.join(S)},\n    }},\n    shadows: {{\n      {J.join(Sh)},\n    }},\n    binW: {L['sling'][n-1]['bin']['topW']},\n  }},")
NL='\n'
open(f'{APP}/src/game/shared/gameArt.ts','w').write(f'''/**
 * Every rendered picture of the game and where it goes. Written by scripts/render3d/pack.py: don't edit by hand.
 * Rooms: for a camera with F = 1, measured from the middle of the horizon. Slingshot: world units.
 */
import type {{ Art }} from './Sprite';

export const FAN_STAND: number = {fans['stand']};
export const FAN_WALL: number = {fans['wall']};

export const ROOM_ART: {{ bg: Art; boxes: Record<string, Art>; binBack: Art; binFront: Art; binR: number }}[] = [
{NL.join(room)}
];

export const SLING_ART: {{ bg: Art; sprites: Record<string, Art>; shadows: Record<string, Art>; binW: number }}[] = [
{NL.join(sling)}
];
''')
