"""이름 글꼴 만들기: 주아체(SIL OFL 1.1)를 고쳐 '아기양체'를 만든다.
글자 폭을 좁히고, 세로획을 살찌워 굵기를 고르게 맞춘다. 사용법: python3 make-font.py Jua.ttf fonts/lambname.woff2"""
import math,sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools import subset

src,out=sys.argv[1:3]
f=TTFont(src);gs=f.getGlyphSet();cm=f.getBestCmap();U=f['head'].unitsPerEm
SX,FATX,FATY,GAP=.90,.002*U,-.001*U,.022*U # 폭, 가로·세로로 살찌우는 양, 글자 사이
def fat(p,dx,dy): # 점마다 바깥쪽(시계 방향 윤곽의 왼쪽)으로 민다
    n=len(p);r=[]
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n];u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-b[0],c[1]-b[1]);lu,lv=math.hypot(*u) or 1,math.hypot(*v) or 1
        x,y=-(u[1]/lu),u[0]/lu;z,w=-(v[1]/lv),v[0]/lv;k=1+x*z+y*w;k=max(k,.6);r.append((b[0]+(x+z)/k*dx,b[1]+(y+w)/k*dy))
    return r
glyf=f['glyf'];hm=f['hmtx'];new={}
for g in f.getGlyphOrder():
    pen=DecomposingRecordingPen(gs);gs[g].draw(pen);cs=[];cur=None
    for op,a in pen.value:
        if op=='moveTo':cur=[(a[0],1)];cs.append(cur)
        elif op=='lineTo':cur.append((a[0],1))
        elif op=='qCurveTo':cur+=[(q,0) for q in a[:-1]]+([(a[-1],1)] if a[-1] else [])
    if not cs:hm[g]=(round(hm[g][0]*SX),0);continue
    w=hm[g][0];pts=[]
    for c in cs:
        if len(c)>1 and c[0]==c[-1]:c=c[:-1]
        d=[];[d.append(q) for q in c if not d or q[0]!=d[-1][0]]
        p=fat([(x*SX+GAP/2,y) for (x,y),_ in d],FATX,FATY);pts.append([(q,o[1]) for q,o in zip(p,d)])
    tp=TTGlyphPen(None)
    for c in pts:
        q=[(x,y,o) for (x,y),o in c]
        k=next((i for i,z in enumerate(q) if z[2]),None)
        if k is None:continue
        q=q[k:]+q[:k];tp.moveTo((round(q[0][0]),round(q[0][1])));buf=[]
        for x,y,o in q[1:]+q[:1]:
            z=(round(x),round(y))
            if o:(tp.qCurveTo(*buf,z) if buf else tp.lineTo(z));buf=[]
            else:buf.append(z)
        tp.closePath()
    new[g]=tp.glyph(dropImpliedOnCurves=True)
    hm[g]=(round(w*SX+GAP),0)
for g,x in new.items():glyf[g]=x;x.recalcBounds(glyf);hm[g]=(hm[g][0],getattr(x,'xMin',0))
for n in list(f['name'].names):
    if n.nameID in(1,3,4,6,16,17,18,21,22):f['name'].removeNames(nameID=n.nameID)
for i,v in((1,'Lamb Name'),(2,'Regular'),(3,'Lamb Name 1.0'),(4,'Lamb Name'),(6,'LambName-Regular'),(10,'Modified from Jua under the SIL Open Font License 1.1')):f['name'].setName(v,i,3,1,0x409)
o=subset.Options();o.hinting=False;o.name_IDs=['*'];o.layout_features=[];o.drop_tables+=['GSUB','GPOS','GDEF','DSIG','hdmx','VDMX','LTSH','gasp']
s=subset.Subsetter(o);s.populate(unicodes=list(cm));s.subset(f)
f.flavor='woff2' if out.endswith('woff2') else None;f.save(out);print(len(cm),'글자')
