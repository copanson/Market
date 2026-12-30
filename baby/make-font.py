"""이름 글꼴 만들기: 주아체(SIL OFL 1.1)를 고쳐 '아기양체'를 만든다.
글자 폭을 좁히고, 획을 고르게 다듬고, 글자마다 조금씩 기울인다. 사용법: python3 make-font.py Jua.ttf fonts/lambname.woff2"""
import math,sys,zlib
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset

src,out=sys.argv[1:3]
f=TTFont(src);gs=f.getGlyphSet();cm=f.getBestCmap();U=f['head'].unitsPerEm
SX,FATX,FATY,TILT=.89,-.003*U,-.005*U,2.2 # 폭, 가로·세로로 다듬는 양(음수는 가늘게), 기울기(도)
def fat(p,dx,dy): # 점마다 바깥쪽(시계 방향 윤곽의 왼쪽)으로 민다
    n=len(p);r=[]
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n];u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-b[0],c[1]-b[1]);lu,lv=math.hypot(*u) or 1,math.hypot(*v) or 1
        x,y=-(u[1]/lu),u[0]/lu;z,w=-(v[1]/lv),v[0]/lv;k=1+x*z+y*w;k=max(k,.6);r.append((b[0]+(x+z)/k*dx,b[1]+(y+w)/k*dy))
    return r
glyf=f['glyf'];hm=f['hmtx'];new={}
name={v:k for k,v in cm.items()}
for g in f.getGlyphOrder():
    pen=DecomposingRecordingPen(gs);gs[g].draw(pen);cs=[];cur=None
    for op,a in pen.value:
        if op=='moveTo':cur=[(a[0],1)];cs.append(cur)
        elif op=='lineTo':cur.append((a[0],1))
        elif op=='qCurveTo':cur+=[(q,0) for q in a[:-1]]+([(a[-1],1)] if a[-1] else [])
    if not cs:hm[g]=(round(hm[g][0]*SX),0);continue
    cp=name.get(g,0);han=0xAC00<=cp<=0xD7A3
    w=hm[g][0];pts=[]
    for c in cs:
        if len(c)>1 and c[0]==c[-1]:c=c[:-1]
        d=[];[d.append(q) for q in c if not d or q[0]!=d[-1][0]]
        p=fat([(x*SX,y) for (x,y),_ in d],FATX,FATY);pts.append([(q,o[1]) for q,o in zip(p,d)])
    ys=[q[1] for c in pts for q,_ in c];cy=(min(ys)+max(ys))/2;cx=w*SX/2
    h=zlib.crc32(str(cp).encode())
    t=math.radians(((h%1000)/999*2-1)*TILT) if han else 0;dy=((h>>12)%1000/999*2-1)*.012*U if han else 0
    tp=TTGlyphPen(None);co,si=math.cos(t),math.sin(t)
    for c in pts:
        q=[((x-cx)*co-(y-cy)*si+cx,(x-cx)*si+(y-cy)*co+cy+dy,o) for (x,y),o in c]
        k=next((i for i,z in enumerate(q) if z[2]),None)
        if k is None:continue
        q=q[k:]+q[:k];tp.moveTo((round(q[0][0]),round(q[0][1])));buf=[]
        for x,y,o in q[1:]+q[:1]:
            z=(round(x),round(y))
            if o:(tp.qCurveTo(*buf,z) if buf else tp.lineTo(z));buf=[]
            else:buf.append(z)
        tp.closePath()
    new[g]=tp.glyph(dropImpliedOnCurves=True)
    hm[g]=(round(w*SX),0)
for g,x in new.items():glyf[g]=x;x.recalcBounds(glyf);hm[g]=(hm[g][0],getattr(x,'xMin',0))
for n in list(f['name'].names):
    if n.nameID in(1,3,4,6,16,17,18,21,22):f['name'].removeNames(nameID=n.nameID)
for i,v in((1,'Lamb Name'),(2,'Regular'),(3,'Lamb Name 1.0'),(4,'Lamb Name'),(6,'LambName-Regular'),(10,'Modified from Jua under the SIL Open Font License 1.1')):f['name'].setName(v,i,3,1,0x409)
o=subset.Options();o.hinting=False;o.name_IDs=['*'];o.layout_features=[];o.drop_tables+=['GSUB','GPOS','GDEF','DSIG','hdmx','VDMX','LTSH','gasp']
s=subset.Subsetter(o);s.populate(unicodes=list(cm));s.subset(f)
f.flavor='woff2' if out.endswith('woff2') else None;f.save(out);print(len(cm),'글자')
