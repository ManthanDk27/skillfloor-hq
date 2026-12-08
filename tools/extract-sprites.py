"""Cut walk-cycle sprite sheets out of generated character art.

Usage: python tools/extract-sprites.py <art dir> <out dir> key=file.webp ...
Writes <key>.png (4x4: down, up, left, right) and meta.json (frame sizes).
Based on the preview tool; needs numpy, scipy and Pillow.
"""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
ART=sys.argv[1]; OUT=sys.argv[2]
NAMES=sys.argv[3:]
def runs(v,gap):
    idx=np.where(v)[0]; out=[]
    if len(idx)==0: return out
    s=p=idx[0]
    for i in idx[1:]:
        if i-p>gap: out.append((s,p+1)); s=i
        p=i
    out.append((s,p+1)); return out
def is_label(px):
    a=px[...,3]>40
    if a.sum()==0: return True
    ys,xs=np.where(a); box=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    c=px[...,:3][a].astype(int)
    dark=((c.max(1)<75)&(np.ptp(c,1)<20)).mean()
    return box.mean()>0.86 and dark>0.5
def frames_in_band(im,y0,y1,x0=0,x1=None,dil=2,gap=4):
    x1=x1 or im.shape[1]; band=im[y0:y1,x0:x1]
    a=nd.binary_dilation(band[...,3]>40,iterations=dil) if dil else band[...,3]>40
    rs=[(s+x0,e+x0) for s,e in runs(a.any(0),gap)]
    rs=[r for r in rs if r[1]-r[0]>12 and not is_label(im[y0:y1,r[0]:r[1]])]
    if not rs: return []
    med=np.median([e-s for s,e in rs]); out=[]
    for s,e in rs:
        k=int(round((e-s)/med)) if (e-s)>1.6*med else 1
        for j in range(k): out.append((s+(e-s)*j//k, s+(e-s)*(j+1)//k))
    return out
def tight(im,x0,x1,y0,y1):
    sub=im[y0:y1,x0:x1]; a=sub[...,3]>40
    ys,xs=np.where(a); return sub[ys.min():ys.max()+1, xs.min():xs.max()+1]
def bands(im,x0=0,x1=None):
    x1=x1 or im.shape[1]; a=im[:,x0:x1,3]>40
    return [b for b in runs(a.any(1),5) if b[1]-b[0]>20]
def process(name,im,x0=0,x1=None,dil=2,gap=4):
    bs=bands(im,x0,x1); rows=[]
    for y0,y1 in bs:
        fr=frames_in_band(im,y0,y1,x0,x1,dil,gap)
        rows.append((y0,y1,fr))
    walk=[r for r in rows if len(r[2])>=4][-4:]
    sit=[r for r in rows if len(r[2]) in (2,3) and r[0]>walk[-1][0]][:1] if walk else []
    if len(walk)<4: print('!!',name,'walk rows',[len(r[2]) for r in rows]); return None
    res={'walk':[], 'sit':[]}
    for y0,y1,fr in walk:
        res['walk'].append([tight(im,s,e,y0,y1) for s,e in fr[:4]])
    if sit:
        y0,y1,fr=sit[0]; res['sit']=[tight(im,s,e,y0,y1) for s,e in sorted(fr,key=lambda r:r[0]-r[1])[:2]]
        res['sit'].sort(key=lambda f:0)
    print(name,'rows',[len(r[2]) for r in rows])
    return res
H=168
def save(name,res):
    fs=[f for r in res['walk'] for f in r]
    mh=np.median([f.shape[0] for f in fs]); sc=H/mh
    imgs=[[Image.fromarray(f).resize((max(1,round(f.shape[1]*sc)),max(1,round(f.shape[0]*sc))),Image.LANCZOS) for f in r] for r in res['walk']]
    cw=max(i.width for r in imgs for i in r)+2; ch=max(i.height for r in imgs for i in r)+2
    sheet=Image.new('RGBA',(cw*4,ch*4))
    for j,r in enumerate(imgs):
        for i,f in enumerate(r): sheet.paste(f,(i*cw+(cw-f.width)//2, j*ch+ch-f.height-1),f)
    sheet.save(f'{OUT}/{name}.png'); meta={'cw':cw,'ch':ch}
    if res['sit']:
        sits=[Image.fromarray(f) for f in res['sit']]; s2=H*1.6/np.median([f.height for f in sits])
        sits=[f.resize((round(f.width*s2),round(f.height*s2)),Image.NEAREST) for f in sits]
        sw=max(f.width for f in sits); sh=max(f.height for f in sits); ss=Image.new('RGBA',(sw*2,sh))
        for i,f in enumerate(sits): ss.paste(f,(i*sw+(sw-f.width)//2,sh-f.height),f)
        ss.save(f'{OUT}/{name}-sit.png'); meta.update(sw=sw,sh=sh)
    return meta

import os
meta={}
mp=os.path.join(OUT,'meta.json')
if os.path.exists(mp): meta=json.load(open(mp))
for spec in NAMES:
    key,rest=spec.split('=')
    f,*cut=rest.split(':')   # optional :x0:x1 as fractions of the width
    im=np.array(Image.open(os.path.join(ART,f)).convert('RGBA'))
    opaque=(im[...,3]<200).mean()<0.01
    if opaque:
        white=(im[...,:3].min(2)>238)
        lab,_=nd.label(white)
        edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        im[np.isin(lab,list(edge)),3]=0
    if len(cut)==3 and cut[2]=='grid':
        # Walk frames that touch: cut the 4x4 grid evenly inside its bounding box
        # (top 76% of the picture, between the given width fractions).
        x0,x1=int(im.shape[1]*float(cut[0])),int(im.shape[1]*float(cut[1])); yb=int(im.shape[0]*0.76)
        a=im[:yb,x0:x1,3]>40; ys,xs=np.where(a); gx0,gx1,gy0,gy1=x0+xs.min(),x0+xs.max()+1,ys.min(),ys.max()+1
        cw_,ch_=(gx1-gx0)/4,(gy1-gy0)/4
        r={'walk':[[tight(im,int(gx0+i*cw_),int(gx0+(i+1)*cw_),int(gy0+j*ch_),int(gy0+(j+1)*ch_)) for i in range(4)] for j in range(4)],'sit':[]}
        meta[key]=save(key,r); print(key,'grid'); continue
    if opaque:
        # Opaque sheet on a white background: clear the white that touches the
        # border (flood fill), so white clothing inside a character stays.
        white=(im[...,:3].min(2)>238)
        lab,_=nd.label(white)
        edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
        im[np.isin(lab,list(edge)),3]=0
        # The newer sheets keep the walk grid in the left ~35% of the picture.
        a,b=(float(cut[0]),float(cut[1])) if cut else (0,0.36)
        r=process(key,im,int(im.shape[1]*a),int(im.shape[1]*b))
    elif cut:
        r=process(key,im,int(im.shape[1]*float(cut[0])),int(im.shape[1]*float(cut[1])))
    else:
        r=process(key,im)
    if r: meta[key]=save(key,r)
json.dump(meta,open(mp,'w'))
print(json.dumps(meta))
