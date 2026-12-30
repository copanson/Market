"""남에게 보여 줄 샘플을 만든다: python3 make-demo.py <만들 폴더>
개인정보가 든 저장소 대신 demo.js의 지어낸 자료를 쓰고, 실제 이름이 든 그림과 얼굴 인식 모델은 뺀다."""
import re, shutil, sys, pathlib
src, out = pathlib.Path(__file__).parent, pathlib.Path(sys.argv[1])
shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
s = (src/'index.html').read_text()
def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
r("db=window.claude?await claude.use('db'):null;if(db)claude.use('assets')", "db=await DEMO.use('db');if(db)DEMO.use('assets')")
r("await claude.use('downloads')", "await DEMO.use('downloads')")
r('src="cloud.js"', 'src="demo.js"')
r('<title>베이비워십 출석부</title>', '<title>출석부 샘플</title>')
r("const KEY='baby-pend'", "try{for(const k of Object.keys(localStorage))if(k.startsWith('baby-')&&k!=='baby-me')localStorage.removeItem(k)}catch{}\nconst KEY='baby-pend'")
r('<body>\n', '<body>\n<div style="padding:4px 8px;background:#262626;color:#fff;font-size:12px;text-align:center">샘플 · 지어낸 이름이에요 · 고친 내용은 닫으면 사라져요</div>\n')
r("얼굴 인식을 불러오지 못했어요. 인터넷을 확인해 주세요.", "샘플에는 얼굴 인식이 빠져 있어서 사진을 올릴 수 없어요.")
s = re.sub(r'<link rel="manifest"[^>]*>', '', s)
(out/'index.html').write_text(s)
for f in ['demo.js','face.js','clock.js',*[f'clk-{n}.webp' for n in('frame','eyel','eyer','browl','browr','nose','hour','min')],'awake.mp4','icon-192.png','lamb.webp','lamb-boy.webp','lamb-girl.webp','logo.webp','title-call.webp']:
    if (src/f).exists(): shutil.copy(src/f, out/f)
shutil.copytree(src/'fonts', out/'fonts')
