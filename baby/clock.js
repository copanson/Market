// 시계 얼굴. 그림 조각(clk-*.webp)을 겹쳐 놓고 표정을 움직인다. 바늘(#dhour, #dmin)은 출석 화면의 tick()이 시각대로 돌린다
window.Clk=(()=>{
  // 눈 안쪽 모양: [x, 위, 아래]
  const EYE=[[[366,433,449],[367,424,457],[368,419,462],[371,409,471],[374,402,477],[379,393,484],[384,385,487],[390,377,491],[397,369,494],[404,363,497],[412,357,500],[420,352,502],[428,348,502],[436,345,502],[444,343,501],[452,343,499],[459,343,496],[466,347,491],[472,355,486],[477,363,480],[482,374,470],[485,383,463],[488,395,452],[489,401,446],[490,409,439]],[[530,413,435],[531,404,444],[532,397,450],[535,384,462],[538,375,470],[543,364,479],[548,355,486],[554,347,491],[561,343,495],[568,343,498],[576,343,501],[584,345,502],[592,348,502],[600,352,501],[608,357,500],[616,363,497],[623,369,494],[630,377,490],[636,385,487],[641,393,484],[646,402,477],[649,408,471],[652,418,462],[653,423,457],[654,433,449]]];
  const NS='http://www.w3.org/2000/svg',{sin,cos,PI,max,min,abs,round,random}=Math,$=i=>document.getElementById(i),mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+random()*(b-a),any=L=>L[random()*L.length|0],f1=n=>n.toFixed(1);
  const img=(n,x,y,w,h)=>`<image href="clk-${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const shape=E=>'M'+E.map(p=>p[0]+' '+p[1]).join('L')+'L'+[...E].reverse().map(p=>p[0]+' '+p[2]).join('L')+'Z';
  const eye=(i,x,w,cx)=>`<g id="ce${i}" class="eye">${img(i?'eyer':'eyel',x,314,w,222)}<g clip-path="url(#cc${i})"><g id="cp${i}"><ellipse cx="${cx}" cy="437" rx="25" ry="33.500" fill="#2b1110"/><ellipse cx="${cx-8}" cy="420" rx="7" ry="8.500" fill="#fff"/></g><path id="cl${i}" fill="#dc986a" stroke="#32120f" stroke-width="7" stroke-linejoin="round"/><path id="cb${i}" fill="#f6e8c9" stroke="#32120f" stroke-width="5" stroke-linejoin="round"/></g></g>`;
  const heart=i=>`<g id="ch${i}"><path d="M0 30C-46 0-40-38-18-38-8-38-2-31 0-24 2-31 8-38 18-38 40-38 46 0 0 30z" fill="#ed1c24" stroke="#32120f" stroke-width="2.600" stroke-linejoin="round"/><path d="M-26-14C-28-24-24-30-17-31" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
  const note=i=>`<g id="cn${i}" opacity="0"><path d="M0 0V-46${i%2?'L30 -54V-8M0 -36L30 -44':'C6 -34 22 -34 20 -14'}" fill="none" stroke="#262626" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="-8" cy="1" rx="11" ry="8.500" transform="rotate(-20 -8 1)" fill="${i%3?'#262626':'#ed1c24'}"/>${i%2?'<ellipse cx="22" cy="-7" rx="11" ry="8.500" transform="rotate(-20 22 -7)" fill="#262626"/>':''}</g>`;
  const drop=(x,y,k,i)=>`<g transform="translate(${x} ${y}) scale(${k})"><path class="sw${i%2}" style="animation-delay:-${(i*.37).toFixed(2)}s" d="M0-32C14-10 21 4 21 14a21 21 0 0 1-42 0c0-10 7-24 21-46z"/></g>`;
  const svg=`<svg viewBox="112 76 800 868"><defs>${EYE.map((E,i)=>`<clipPath id="cc${i}"><path d="${shape(E)}"/></clipPath>`).join('')}<clipPath id="cmc"><path id="cmp"/></clipPath><radialGradient id="cred"><stop offset=".25" stop-color="#ff3b30" stop-opacity=".25"/><stop offset="1" stop-color="#ff3b30" stop-opacity=".62"/></radialGradient></defs>
<g id="call">${img('frame',136,100,752,824)}<circle id="drim" cx="512" cy="514" r="241" fill="url(#cred)" opacity="0"/>
<g id="dface"><g id="cm"><path id="cmf" fill="#6b1719"/><g clip-path="url(#cmc)"><path id="cth" fill="#3f0e0e"/><path id="cto" fill="#cf6e6d" stroke="#32120f" stroke-width="3.500"/><path id="cte" fill="#fff" stroke="#32120f" stroke-width="4"/></g><path id="cmo" fill="none" stroke="#32120f" stroke-width="6" stroke-linejoin="round"/><path id="ccr" fill="none" stroke="#32120f" stroke-width="5" stroke-linecap="round"/></g>
${eye(0,342,156,451)}${eye(1,522,152,570)}<g id="cbl" fill="#ff8fab" opacity="0"><ellipse cx="348" cy="548" rx="36" ry="21"/><ellipse cx="676" cy="548" rx="36" ry="21"/></g>${heart(0)}${heart(1)}<g id="cw0">${img('browl',340,254,140,110)}</g><g id="cw1">${img('browr',526,272,158,118)}</g></g>
<g transform="translate(512 512)"><g id="dhour"><image href="clk-hour.webp" x="-45" y="-202" width="90" height="204"/></g><g id="dmin"><image href="clk-min.webp" x="-45" y="-240" width="90" height="242"/></g></g>${img('nose',476,476,72,72)}
<g id="dsweat">${drop(330,350,1,0)+drop(215,300,1.15,1)+drop(690,370,1,2)+drop(806,300,1.15,3)+drop(268,560,.7,4)}</g></g>${[0,1,2].map(note).join('')}</svg>`;

  /* 표정. 입: W 반너비, x 가운데, l·r 입꼬리 높이(위가 −), U 윗입술 휨, ux 윗입술 둥글기, H 아랫입술 깊이, a·b·c 아랫입술 둥글기, cr 볼 주름, te 이
     눈: L0·L1 위 눈꺼풀, B0·B1 아래 눈꺼풀, E 크기, P 눈동자 크기, gx·gy 보는 곳  눈썹: y0·y1 높이, r0·r1 기울기  T 고개, S 숨 */
  const REST={x:0,W:126.5,l:2,r:-2,U:69,ux:.4,H:129,a:.74,b:.34,c:.46,cr:1,te:0,L0:0,L1:0,B0:0,B1:0,E:1,P:1,gx:0,gy:0,y0:0,y1:0,r0:0,r1:0,T:0,h:0};
  const shut=(W,U,ux=.4)=>({W,U,ux,H:.75*U,a:(1+ux)/2,b:.667,c:(1+ux)/4}); // 다문 입: 아랫입술이 윗입술에 꼭 붙는다
  const SOFT={...shut(104,52),l:0,r:-4,cr:.9},PUCK={W:27,U:-34,ux:.95,H:36,a:1.02,b:.55,c:.55,cr:0},
    SAY=[{W:84,U:26,ux:.45,H:92,a:.9,b:.42,c:.5,cr:.45},{W:104,U:34,ux:.42,H:70,a:.8,b:.4,c:.48,cr:.7},{W:46,U:-26,ux:.8,H:62,a:1.02,b:.55,c:.55,cr:.1},{W:70,U:16,ux:.5,H:46,a:.88,b:.45,c:.5,cr:.4},{...shut(80,20,.45),cr:.5}],
    GRIN={W:138,l:-6,r:-20,U:80,ux:.46,H:112,a:.77,b:.4,c:.45,cr:1.15,te:1},LAUGH={W:132,l:-8,r:-10,U:58,ux:.45,H:150,a:.82,b:.4,c:.52,cr:1.1};
  // 빠르기(클수록 빨리 따라간다). 눈동자는 툭, 고개는 천천히
  const K={gx:26,gy:26,L0:20,L1:20,B0:13,B1:13,y0:12,y1:11,r0:12,r1:11,T:5,E:15,P:14,h:15},KM=17;
  const cur={...REST},vel={};let goal={...REST},on=false,lov=false,soon=false,raf=0,last=0,t0=0,play=null,name='',next=0,blink=0,wink=0,blinkAt=0,notes=[],saidAt=0,force=null;
  const go=o=>Object.assign(goal,o),face=o=>{goal={...REST,...o}};
  const doBlink=()=>{blink=1e-4;blinkAt=0};
  const step=(at,fn)=>({at,fn});
  // 짧은 장면들. [초, 할 일]을 차례로 한다
  const ACT={
    // 가만히 웃으며 둘레를 본다
    rest(){const L=[step(0,()=>face(random()<.5?{}:SOFT))];let t=.6;for(let i=0;i<3;i++){const x=rnd(-.8,.8),y=rnd(-.35,.35);L.push(step(t+=rnd(.7,1.5),()=>go({gx:x,gy:y,y1:-6*random(),T:x*.8})))}L.push(step(t+1,()=>go({gx:0,gy:0,T:0})));return[L,t+1.6]},
    // 딴 데를 보며 휘파람
    whistle(){const s=random()<.5?-1:1,L=[step(0,()=>face({...SOFT,gx:s*.5})),step(.45,()=>face({...PUCK,x:s*20,gx:s,gy:-.75,y0:-16,y1:-22,r0:-3,r1:4,L0:.12,L1:.12,T:s*1.6}))];let t=.95,nn=0;
      for(const d of[.32,.32,.6,.32,.32,.75,.3,.55]){const h=random();L.push(step(t,()=>{go({H:32+10*h,U:-31-10*h,W:24+6*h,y0:-14-10*h,y1:-20-8*h,T:s*(1+1.6*h)});if(!(nn++%2))fly(s)}));L.push(step(t+d*.72,()=>go({W:19,H:24,U:-24})));t+=d}
      L.push(step(t+.1,()=>go({gx:0,gy:0})),step(t+.4,()=>face({...SOFT})),step(t+1.1,()=>face({})));return[L,t+2]},
    // 혼자 이야기하기: 말소리처럼 짧고 길게, 가끔 쉰다
    talk(){const L=[step(0,()=>face({...SOFT,gx:rnd(-.6,.6),gy:-.3}))];let t=.5;for(let k=0;k<3;k++){const gx=rnd(-.8,.8),gy=rnd(-.4,.3),b=rnd(-16,0),q=rnd(-9,3),n=5+random()*5|0;L.push(step(t,()=>go({gx,gy,y0:b,y1:b+q,r0:rnd(-5,4),r1:rnd(-4,5),T:rnd(-1.6,1.6)})));
        for(let i=0;i<n;i++){const m=i===n-1?SAY[4]:any(SAY),h=rnd(.75,1.1);L.push(step(t,()=>go({...m,H:m.H*h,x:rnd(-3,3)})));t+=rnd(.1,.19)}L.push(step(t,()=>go(k<2?SAY[4]:SOFT)));t+=rnd(.35,.7)}
      L.push(step(t,()=>face({})));return[L,t+1]},
    // 씨익
    grin(){const w=random()<.5;return[[step(0,()=>face({...SOFT,gx:.45,L0:.2,L1:.2})),step(.6,()=>face({...GRIN,gx:0,L0:.18,L1:.12,B0:.24,B1:.24,y0:3,y1:-20,r1:-5,T:1.6})),...(w?[step(1.5,()=>{wink=1e-4;go({y1:5,r:-26})}),step(1.95,()=>go({y1:-18,r:-20}))]:[]),step(2.7,()=>face({}))],3.4]},
    // 킥킥 웃기
    laugh(){const L=[step(0,()=>face({...LAUGH,B0:.5,B1:.5,L0:.42,L1:.42,y0:-12,y1:-14,gy:.1}))];for(let i=0;i<7;i++)L.push(step(.3+i*.17,()=>go({H:i%2?150:118,T:i%2?1.3:-1.3,y0:i%2?-15:-8,y1:i%2?-17:-10})));L.push(step(1.7,()=>face({...SOFT})),step(2.4,()=>face({})));return[L,3]},
    // 제 바늘을 눈으로 따라가 보고 놀란다
    peek(){const a=ang('dmin')*PI/180,gx=sin(a),gy=-cos(a)*.8;return[[step(0,()=>face({...SOFT,gx,gy,T:gx*1.4})),step(1.1,()=>go({y0:-14,y1:-18})),step(1.7,()=>{doBlink();go({gx:0,gy:0,...SAY[2],H:44,W:34,E:1.07,y0:-22,y1:-26,T:0})}),step(2.6,()=>face({}))],3.3]},
    // 출석한 친구가 좋아서 눈이 하트가 된다
    love(){const L=[step(0,()=>face({...LAUGH,h:1,y0:-22,y1:-24}))];for(let i=0;i<8;i++)L.push(step(.25+i*.27,()=>go({T:i%2?4:-4,H:i%2?152:122,W:i%2?134:124,y0:i%2?-26:-16,y1:i%2?-28:-18})));L.push(step(2.45,()=>face({...SOFT})));return[L,3]},
    // 하품
    yawn(){return[[step(0,()=>face({...SOFT,L0:.35,L1:.38,y0:4,y1:4})),step(.9,()=>go({W:60,U:-34,ux:.8,H:118,a:1.02,b:.5,c:.56,cr:.1,L0:.93,L1:.93,y0:-20,y1:-22,T:-1.8})),step(2.4,()=>go({...SOFT,L0:.5,L1:.55,y0:3,y1:3,T:0})),step(3.1,()=>{doBlink();face({...SOFT})}),step(3.7,()=>face({}))],4.3]}
  };
  const BAG=['whistle','talk','grin','laugh','peek','talk','whistle','grin','yawn'];let bag=[];
  const ang=i=>+(/rotate\(([\d.]+)deg/.exec($(i)?.getAttribute('style'))||[0,0])[1];
  function cast(t,now){ // 다음 장면. 쉬는 표정과 번갈아, 고루 섞어서
    let n=now||force;force=null;if(!n){if(name!=='rest')n='rest';else{if(!bag.length)bag=[...BAG].sort(()=>random()-.5);n=bag.pop()}}
    const[L,d]=ACT[n]();name=n;play=L.map(s=>({...s,at:t+s.at})).sort((a,b)=>a.at-b.at);next=t+d}
  function fly(s){const i=notes.findIndex(n=>!n);if(i>=0||notes.length<3)notes[i>=0?i:notes.length]={t:0,s,x:512+s*rnd(70,110),y:575,w:rnd(0,6)}}
  // 두근: 한 번에 두 번 뛴다
  const beat=p=>{const g=(c,w)=>Math.exp(-(((p-c)/w)**2));return g(.12,.06)+.65*g(.36,.07)};
  let panicAt=0;
  function panic(t){ // 1초에 한 번쯤 다른 곳을 급히 보며 입을 떤다
    if(t<panicAt)return;panicAt=t+rnd(.28,.6);const g=any([[-.8,.2],[.8,.2],[0,0],[0,0],[.5,-.7],[-.5,-.7],[0,.7]]);
    face({...any([{W:52,U:-40,ux:.8,H:66,a:1.02,b:.55,c:.56,cr:0},{W:66,U:-36,ux:.7,H:52,a:.98,b:.5,c:.52,cr:.1},{W:92,U:-34,ux:.62,H:22,a:.97,b:.5,c:.6,cr:0,te:1,l:6,r:6}]),x:rnd(-4,4),gx:g[0],gy:g[1],E:1.2,P:.74,y0:-34,y1:-40,r0:-13,r1:-3,T:rnd(-1.8,1.8)})}

  const lid=(E,k,up)=>{ // 눈꺼풀: 위(아래) 테두리에서 k만큼 내려온 곡선
    const e=E.map(([x,a,b])=>[x,up?mix(a,b,k):mix(b,a,k)-(b-a>0?sin(PI*(x-E[0][0])/(E.at(-1)[0]-E[0][0]))*9*min(1,k*4):0)]);
    return k<.012?'':'M'+E.map(p=>p[0]+' '+(up?p[1]-14:p[2]+14)).join('L')+'L'+e.reverse().map(p=>p[0]+' '+f1(p[1])).join('L')+'Z'};
  const set=(i,k,v)=>$(i).setAttribute(k,v);
  function draw(t,dt){
    const c=cur,hb=soon&&!lov?beat((t*1.25)%1):0;
    // 입
    const X=506.5+c.x,y=587,W=c.W,yl=y+c.l,yr=y+c.r,uy=y+c.U,by=y+c.H*(1+hb*.12),lx=X-W,rx=X+W,p=(...a)=>a.map(f1).join(' ');
    const up=`M${p(lx,yl)}C${p(X-W*c.ux,uy,X+W*c.ux,uy,rx,yr)}`,all=up+`C${p(X+W*c.a,mix(yr,by,c.b),X+W*c.c,by,X,by)}C${p(X-W*c.c,by,X-W*c.a,mix(yl,by,c.b),lx,yl)}Z`;
    for(const i of['cmf','cmo','cmp'])set(i,'d',all);
    const top=y+.75*c.U,open=max(0,by-top),tw=W*.47,ty=by-min(48,open*.55),th=W*.37,z=min(1,W/126);
    set('cth','d',`M${p(X-th,top-20)}V${f1(by)}H${f1(X+th)}V${f1(top-20)}Z`);
    set('cto','d',`M${p(X-tw-14*z,by+14)}C${p(X-tw,ty-8*z,X-tw*.45,ty-14*z,X+3*z,ty+6*z)}C${p(X+tw*.45,ty-14*z,X+tw,ty-8*z,X+tw+14*z,by+14)}Z`);
    // 이: 윗입술을 따라 난 흰 띠. 씨익 웃거나 이를 악물 때만
    const tk=c.te;$('cte').style.display=tk>.04?'':'none';if(tk>.04){const h=open*mix(.2,.62,tk);set('cte','d',up+`L${p(rx,yr+h*.35)}C${p(X+W*c.ux,uy+h*1.25,X-W*c.ux,uy+h*1.25,lx,yl+h*.35)}Z`);$('cte').style.opacity=min(1,tk*2)}
    const s=max(0,c.cr);$('ccr').style.opacity=min(1,s*1.5);const q=min(1.1,s);
    set('ccr','d',`M${p(lx-15*q,yl+19*q)}Q${p(lx-6*q,yl+3*q,lx,yl)}Q${p(lx+10*q,yl-8*q,lx+22*q,yl-11*q)}M${p(rx-26*q,yr-17*q)}Q${p(rx-16*q,yr-7*q,rx,yr)}Q${p(rx+11*q,yr+6*q,rx+18*q,yr+20*q)}M${p(X-W*.39,by+11)}Q${p(X,by+48,X+W*.47,by+4)}`);
    // 눈
    const e=c.E*(1+hb*.09);
    for(const i of[0,1]){const E=EYE[i],cx=i?592:428,cy=432,bl=max(blink?bump(blink):0,i&&wink?bump(wink*.8):0);
      const hs=max(0,c.h)*(1.62+.2*sin(t*11.5));set('ch'+i,'transform',`translate(${cx} 437) rotate(${i?7:-7}) scale(${hs.toFixed(3)})`);$('ce'+i).style.opacity=max(0,min(1,1.4-c.h*2));
      set('ce'+i,'transform',`translate(${f1(cx+(i?1:-1)*(e-1)*30)} ${f1(cy-(e-1)*20)}) scale(${e.toFixed(3)}) translate(${-cx} ${-cy})`);
      const gx=c.gx*(c.gx*(i?1:-1)>0?30:17),gy=c.gy*(c.gy<0?38:26),px=i?570:451;
      set('cp'+i,'transform',`translate(${p(px+gx,437+gy)}) scale(${c.P.toFixed(3)}) translate(${-px} -437)`);
      const L=min(1,max(0,c['L'+i])+ (1-max(0,c['L'+i]))*bl)*.99;set('cl'+i,'d',lid(E,L,1));set('cb'+i,'d',lid(E,min(max(0,c['B'+i])+(i&&wink?bump(wink*.8)*.16:0),1-L+.02),0))}
    set('cbl','opacity',max(0,min(.75,c.h*.75)).toFixed(2));
    // 눈썹과 얼굴
    const bb=max(blink?bump(blink):0,0)*5;
    set('cw0','transform',`translate(0 ${f1(c.y0+bb-hb*8)}) rotate(${f1(c.r0)} 410 309)`);set('cw1','transform',`translate(0 ${f1(c.y1+bb-hb*8)}) rotate(${f1(c.r1)} 614 338)`);
    set('dface','transform',`translate(${p(c.gx*5,c.gy*3.5)})`);
    // 온몸: 숨쉬기, 고개, 급할 때는 커졌다 작아졌다
    const br=sin(t*1.9)*.007,k=soon&&!lov?.9+hb*.115:.975,tl=c.T+sin(t*.8)*.5+(soon&&!lov?sin(t*31)*.5:0);
    set('call','transform',`translate(512 512) rotate(${tl.toFixed(2)}) scale(${(k*(1-br*.6)).toFixed(4)} ${(k*(1+br)).toFixed(4)}) translate(-512 -512)`);
    set('drim','opacity',soon&&!lov?(.3+hb*.7).toFixed(2):0);
    for(let i=0;i<3;i++){const n=notes[i];if(!n){set('cn'+i,'opacity',0);continue}n.t+=dt;const u=n.t/1.9;if(u>=1){notes[i]=null;continue}
      set('cn'+i,'opacity',min(1,u*7,(1-u)*2.5).toFixed(2));set('cn'+i,'transform',`translate(${p(n.x+n.s*250*u+sin(n.w+u*9)*16,n.y-330*u)}) rotate(${f1(sin(n.w+u*8)*14)}) scale(${(1.35+.75*u).toFixed(2)})`)}}
  const bump=u=>u<.32?(1-cos(PI*u/.32))/2:u<.42?1:(1+cos(PI*(u-.42)/.58))/2; // 빨리 감고 조금 천천히 뜬다
  function run(ms){
    if(!on)return;raf=requestAnimationFrame(run);const now=ms/1000,dt=min(.05,max(.001,now-last));last=now;t0+=dt;const t=t0;
    if(lov&&t>=next){lov=false;name='rest';face({});panicAt=0}
    if(soon&&!lov)panic(t);else{while(play?.length&&play[0].at<=t)play.shift().fn();if(t>=next)cast(t)}
    if(blink&&(blink+=dt/.27)>=1)blink=0;if(wink&&(wink+=dt/.55)>=1.25)wink=0;
    if(!blinkAt)blinkAt=t+(random()<.18?.34:soon?rnd(.8,1.8):rnd(1.8,4.6));else if(t>=blinkAt&&!blink&&!wink)doBlink();
    for(let n=dt>.02?3:2,h=dt/n;n--;)for(const k in goal){const w=(K[k]||KM)*(soon?1.35:1),v=vel[k]||0,z=k==='E'||k[0]==='y'?.72:.95,a=w*w*(goal[k]-cur[k])-2*z*w*v;vel[k]=v+a*h;cur[k]+=vel[k]*h}
    draw(t,dt)}
  return{
    set(show,hurry){if(!$('call'))$('dclk').innerHTML=svg;
      if(!!hurry!==soon){soon=!!hurry;notes=[];panicAt=0;if(!soon){face({});play=null;next=t0+1.2;name='rest'}}
      if(show===on)return;on=show;cancelAnimationFrame(raf);if(on){last=performance.now()/1000;raf=requestAnimationFrame(run)}},
    love(v){if(v){lov=true;cast(t0,'love')}else if(lov)next=0},acts:Object.keys(ACT),now:()=>name,cue(n){force=n;next=0},face:()=>({...cur,blink:blink?bump(blink):0,soon})}
})();
