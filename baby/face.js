// 얼굴 찾기와 얼굴 특징값 계산. 모두 이 기기 안에서만 계산하고 사진을 밖으로 보내지 않습니다.
window.Faces=(()=>{
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no({code:'lib'})};document.head.append(s)});
  const LIB='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js';
  const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  let going,things;
  const load=say=>going??=(async()=>{
    say?.('얼굴 인식을 준비하고 있어요. 처음 한 번은 조금 걸려요.');
    if(!window.faceapi)await script(LIB);
    await faceapi.tf.ready();
    await Promise.all(Object.entries({ssdMobilenetv1:'ssd_mobilenetv1_model',faceLandmark68Net:'face_landmark_68_model',faceRecognitionNet:'face_recognition_model'}).map(async([net,n])=>{
      const r=await fetch(`models/${n}.json`);if(!r.ok)throw{code:'lib'};const j=await r.json();
      faceapi.nets[net].loadFromWeightMap(faceapi.tf.io.decodeWeights(bytes(j.bin).buffer,j.manifest.flatMap(g=>g.weights)))}));
  })().catch(e=>{going=null;throw e});
  // 머리카락·얼굴·몸·옷·소품을 따로 가르는 모델(MediaPipe selfie multiclass). 계산 순서를 적은 표(head.json)를 그대로 따라 계산한다
  let headNet;const headLoad=()=>headNet??=(async()=>{
    if(!window.faceapi)await script(LIB);const tf=faceapi.tf;await tf.ready();const r=await fetch('models/head.json');if(!r.ok)throw{code:'lib'};const j=await r.json(),B=bytes(j.bin).buffer,T={};
    const kind={};for(const o of j.ops)if(/CONV/.test(o.t))kind[o.i[1]]=o.t;
    for(const k in j.w){const w=j.w[k];if(w.v){T[k]=w.v;continue}const n=w.s.reduce((a,b)=>a*b,1);let d;
      if(w.q===undefined)d=new Float32Array(B,w.at,n);else{const c=w.s[w.q],sc=new Float32Array(B,w.at,c),q=new Int8Array(B,w.at+c*4,n);d=new Float32Array(n);if(w.q===3)for(let i=0;i<n;i++)d[i]=q[i]*sc[i%c];else{const m=n/c;for(let i=0;i<n;i++)d[i]=q[i]*sc[i/m|0]}}
      T[k]=tf.tidy(()=>{const t=tf.tensor(d,w.s),q=kind[k];return tf.keep(q==='CONV_2D'?t.transpose([1,2,3,0]):q==='TRANSPOSE_CONV'?t.transpose([1,2,0,3]):q==='DEPTHWISE_CONV_2D'?t.reshape([w.s[1],w.s[2],w.s[3],1]):t.clone())})}
    // 256×256 그림판 → 점마다 6가지 값(0 배경 1 머리카락 2 몸 3 얼굴 4 옷 5 소품), 합은 1
    return async cv=>{const out=tf.tidy(()=>{
      const V={[j.in]:tf.browser.fromPixels(cv).toFloat().div(127.5).sub(1).expandDims(0)},left={};for(const o of j.ops)for(const i of o.i)left[i]=(left[i]||0)+1;const g=i=>V[i]??T[i];
      for(const o of j.ops){const[a,b,c]=o.i,P=o.p?'valid':'same';let y;
        if(o.t==='CONV_2D')y=tf.conv2d(g(a),g(b),o.s,P);else if(o.t==='DEPTHWISE_CONV_2D')y=tf.depthwiseConv2d(g(a),g(b),o.s,P);
        else if(o.t==='TRANSPOSE_CONV')y=tf.conv2dTranspose(g(c),g(b),o.os,o.s,P);else if(o.t==='ADD')y=tf.add(g(a),g(b));else if(o.t==='MUL')y=tf.mul(g(a),g(b));
        else if(o.t==='RESHAPE')y=g(a).reshape(o.os);else if(o.t==='TRANSPOSE')y=g(a).transpose(g(b));else if(o.t==='SOFTMAX')y=tf.softmax(g(a));else if(o.t==='SUM')y=g(a).sum(g(b),o.k);
        else y=tf.image[o.t==='RESIZE_BILINEAR'?'resizeBilinear':'resizeNearestNeighbor'](g(a),g(b),o.a,o.h);
        const bias=o.t==='TRANSPOSE_CONV'?o.i[3]:/CONV/.test(o.t)?c:undefined;if(bias!==undefined&&bias>=0)y=y.add(g(bias));if(o.f===1)y=y.relu();V[o.o]=y;
        for(const i of o.i)if(!--left[i]&&V[i]&&V[i]!==y){V[i].dispose();delete V[i]}}
      return tf.softmax(V[j.out])}),d=await out.data();out.dispose();return d}
  })().catch(e=>{headNet=null;throw e});
  // 똑바로 세운 그림(N×N, 귀 높이 가운데가 mx,my, 얼굴 폭 u, 턱끝 ch)에서 머리(머리카락+얼굴)인 정도 0~1. 이마 위의 모자도 넣는다
  const headOf=async(cv,brow=-1)=>{const f=await headLoad(),c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,256,256);const d=await f(c),o=new Float32Array(65536);for(let i=0;i<65536;i++)o[i]=d[i*6+1]+d[i*6+3]+d[i*6+5]+((i>>8)<brow&&Math.abs((i&255)-128)<45?d[i*6+4]:0);return o};
  // 머리가 있을 수 있는 자리. 긴 머리는 턱 높이에서 둥글게 끊는다
  const headArea=(g,mx,my,u,ch)=>{const h=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],R=[[.55,ch/u+.12],[.95,ch/u-.2],[1.08,-.2],[.95,-.9],[.5,-1.45]],O=[[0,ch/u+.14],...R,[0,-1.65],...R.map(([x,y])=>[-x,y]).reverse()].map(([x,y])=>[mx+x*u,my+y*u]);g.beginPath();g.moveTo(...h(O.at(-1),O[0]));O.forEach((p,i)=>g.quadraticCurveTo(...p,...h(p,O[(i+1)%O.length])));g.closePath()};
  // 테두리를 고르고 가장 큰 덩어리만 남긴다. v: N×N 0/1 → 덩어리 번호표
  const biggest=(v,N,th)=>{
    const grow=(a,on)=>{const w=a.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(a[i]!==on&&(a[i-1]===on||a[i+1]===on||a[i-N]===on||a[i+N]===on))w[i]=on}return w};
    for(let r=0;r<th;r++)v=grow(v,1);for(let r=0;r<th;r++)v=grow(v,0);const big=v; // 패인 곳은 메우고, 가늘게 삐져나온 것은 떼어 낸다
    for(let r=0;r<th;r++)v=grow(v,0);for(let r=0;r<th+2;r++)v=grow(v,1);v=v.map((x,i)=>x&&big[i]);
    for(let r=0;r<2;r++){const w=new Float32Array(N*N);for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;w[i]=(v[i-N-1]+v[i-N]+v[i-N+1]+v[i-1]+v[i]+v[i+1]+v[i+N-1]+v[i+N]+v[i+N+1])/9}v=w}
    const lb=new Int32Array(N*N);let best=0,n=0,id=0;for(let i=0;i<N*N;i++)if(v[i]>.5&&!lb[i]){const st=[i];lb[i]=++id;let k=0;while(st.length){const a=st.pop();k++;for(const b of[a-1,a+1,a-N,a+N])if(b>=0&&b<N*N&&v[b]>.5&&!lb[b]){lb[b]=id;st.push(b)}}if(k>n){n=k;best=id}}
    return{lb,best,n}};
  return{script,load,warm:()=>load().then(headLoad),
    // 결과: [{b:[x,y,w,h] 사진 크기 대비 비율, v:특징값 128개}]
    async detect(cv){
      const r=await faceapi.detectAllFaces(cv,new faceapi.SsdMobilenetv1Options({minConfidence:.4,maxResults:40})).withFaceLandmarks().withFaceDescriptors();
      return r.map(x=>{const b=x.detection.box;return{b:[b.x/cv.width,b.y/cv.height,b.width/cv.width,b.height/cv.height].map(n=>+Math.max(0,n).toFixed(4)),v:x.descriptor}})
    },
    // 얼마나 또렷한지. 얼굴 자리(b)를 64px로 줄여 이웃 점과의 차이를 명암 차이로 나눈다. b가 없으면 사진 전체
    sharp(cv,b=[0,0,1,1],N=64){
      const w=b[2]*cv.width,h=b[3]*cv.height,k=Math.min(1,N/Math.min(w,h)),W=Math.max(8,Math.round(w*k)),H=Math.max(8,Math.round(h*k)),c=document.createElement('canvas');c.width=W;c.height=H;
      const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(cv,b[0]*cv.width,b[1]*cv.height,w,h,0,0,W,H);
      const d=x.getImageData(0,0,W,H).data,g=new Float32Array(W*H);let m=0;for(let i=0;i<g.length;i++)m+=g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;m/=g.length;
      let v=0,l=0,n=0;for(const q of g)v+=(q-m)**2;v/=g.length;
      for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X,t=4*g[i]-g[i-1]-g[i+1]-g[i-W]-g[i+W];l+=t*t;n++}
      return l/n/(v+20)
    },
    // 가장 큰 얼굴 하나를 머리 모양대로 오려 흰 테두리 스티커(480px)로 만든다. 얼굴이 없으면 null
    async cut(cv,near){ // near면 가운데에 가장 가까운 얼굴을 오린다
      await load();
      const off=r=>{const o=r.detection.box;return Math.hypot(o.x+o.width/2-cv.width/2,o.y+o.height/2-cv.height/2)/o.width};
      const tf=faceapi.tf,r=(await faceapi.detectAllFaces(cv,new faceapi.SsdMobilenetv1Options({minConfidence:.4})).withFaceLandmarks()).sort((a,b)=>{return near?off(a)-off(b):b.detection.box.area-a.detection.box.area})[0];
      if(!r||near&&off(r)>.6)return null; // 가운데 얼굴을 못 찾았는데 옆 사람을 오리면 안 된다
      const N=512,make=()=>{const c=document.createElement('canvas');c.width=c.height=N;return[c,c.getContext('2d')]};
      // 턱선(0~16번 점)으로 얼굴 폭과 기울기를 잰다
      const P=r.landmarks.positions,a=P[0],b=P[16],w=Math.hypot(b.x-a.x,b.y-a.y),t=Math.atan2(b.y-a.y,b.x-a.x),u=N/3.2,k=u/w,mx=N/2,my=N*.55;
      // 얼굴을 똑바로 세워 가운데에 놓는다. 얼굴 폭이 u
      const[pc,px]=make();px.fillStyle='#fff';px.fillRect(0,0,N,N);px.translate(mx,my);px.rotate(-t);px.scale(k,k);px.drawImage(cv,-(a.x+b.x)/2,-(a.y+b.y)/2);px.resetTransform();
      const cos=Math.cos(t),sin=Math.sin(t),ch=((P[8].y-(a.y+b.y)/2)*cos-(P[8].x-(a.x+b.x)/2)*sin)*k;
      const small=document.createElement('canvas');small.width=small.height=256;const sx=small.getContext('2d'),im=sx.createImageData(256,256),m=await headOf(pc,(my-u*.45)/2);
      const ax=make()[1];headArea(ax,mx,my,u,ch);ax.fill();const al=ax.getImageData(0,0,N,N).data,H=biggest(Float32Array.from(m,(v,i)=>v>.5&&al[((i>>8)*2*N+(i&255)*2)*4+3]>127?1:0),256,9);
      for(let i=0;i<65536;i++){let near=0;for(let y=-2;y<=2&&!near;y++)for(let x=-2;x<=2;x++)if(H.lb[i+y*256+x]===H.best){near=1;break}const v=near?Math.max(0,Math.min(1,(m[i]-.3)/.4)):0;im.data[i*4+3]=255*v*v*(3-2*v)}
      sx.putImageData(im,0,0);
      const[hc,hx]=make();headArea(hx,mx,my,u,ch);hx.fill();
      const area=(c,x)=>{const d=x.getImageData(0,0,N,N).data;let n=0,x0=N,x1=0,y0=N,y1=0;for(let i=3,j=0;i<d.length;i+=4,j++)if(d[i]>100){n++;const q=j%N,p=j/N|0;x0=Math.min(x0,q);x1=Math.max(x1,q);y0=Math.min(y0,p);y1=Math.max(y1,p)}return{n,x0,x1,y0,y1}};
      hx.globalCompositeOperation='destination-in';hx.imageSmoothingQuality='high';hx.drawImage(small,0,0,N,N);let g=area(hc,hx);
      if(g.n<u*u*.7)return null; // 사람과 배경을 가르지 못한 사진
      hx.globalCompositeOperation='source-in';hx.drawImage(pc,0,0);
      const S=480,rim=11,q=(S-rim*2-4)/Math.max(g.x1-g.x0,g.y1-g.y0),dx=S/2-(g.x0+g.x1)/2*q,dy=S/2-(g.y0+g.y1)/2*q;
      const o=document.createElement('canvas'),e=document.createElement('canvas');o.width=o.height=e.width=e.height=S;const ox=o.getContext('2d'),ex=e.getContext('2d');
      ex.drawImage(hc,dx,dy,N*q,N*q);ex.globalCompositeOperation='source-in';ex.fillStyle='#fff';ex.fillRect(0,0,S,S);
      for(let i=0;i<36;i++)ox.drawImage(e,rim*Math.cos(i*Math.PI/18),rim*Math.sin(i*Math.PI/18));
      ox.drawImage(hc,dx,dy,N*q,N*q);return o
    },
    // 손으로 대충 그린 둘레(P: 사진 위의 점들) 안에서 얼굴과 머리카락의 윤곽을 찾아 점들로 돌려준다. 못 찾으면 null
    async snap(cv,P){
      await load();const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),z=Math.max(x1-x0,y1-y0),X=(x0+x1)/2,Y=(y0+y1)/2;
      const mk=n=>{const c=document.createElement('canvas');c.width=c.height=n;return[c,c.getContext('2d',{willReadFrequently:true})]},line=(g,L)=>{g.beginPath();L.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()};
      // 그린 자리 둘레만 잘라 그 안의 얼굴을 찾는다
      const D=640,q=D/(z*1.7),[dc,dx]=mk(D);dx.fillStyle='#fff';dx.fillRect(0,0,D,D);dx.imageSmoothingQuality='high';dx.drawImage(cv,D/2-X*q,D/2-Y*q,cv.width*q,cv.height*q);
      const back=p=>[(p.x-D/2)/q+X,(p.y-D/2)/q+Y],[,hx]=mk(8);line(hx,P);
      const face=(await faceapi.detectAllFaces(dc,new faceapi.SsdMobilenetv1Options({minConfidence:.35})).withFaceLandmarks()).filter(r=>{const b=r.detection.box;return hx.isPointInPath(...back({x:b.x+b.width/2,y:b.y+b.height/2}))}).sort((a,b)=>b.detection.box.area-a.detection.box.area)[0];
      // 모델이 잘 보는 크기로, 얼굴을 똑바로 세워 놓는다
      const N=256;let t=0,k=N*.6/z,cx=X,cy=Y,my=N/2,J=null;
      if(face){J=face.landmarks.positions.slice(0,17).map(back);const a=J[0],b=J[16],w=Math.hypot(b[0]-a[0],b[1]-a[1]);t=Math.atan2(b[1]-a[1],b[0]-a[0]);cx=(a[0]+b[0])/2;cy=(a[1]+b[1])/2;my=N*.55;k=N/3.2/w}
      const c=Math.cos(t),s=Math.sin(t),to=([x,y])=>{x=(x-cx)*k;y=(y-cy)*k;return[x*c+y*s+N/2,y*c-x*s+my]},from=([x,y])=>{x-=N/2;y-=my;return[(x*c-y*s)/k+cx,(x*s+y*c)/k+cy]};
      const[pc,px]=mk(N*2);px.fillStyle='#fff';px.fillRect(0,0,N*2,N*2);px.imageSmoothingQuality='high';px.scale(2,2);px.translate(N/2,my);px.rotate(-t);px.scale(k,k);px.drawImage(cv,-cx,-cy);
      const u=N/3.2,chin=J?to(J[8])[1]-my:0,m=await headOf(pc,J?my-u*.45:-1);
      // 그린 선보다 조금 넓게까지 본다
      const[,g]=mk(N),Q=P.map(to);line(g,Q);g.lineJoin='round';g.lineWidth=z*k*.2;g.fill();g.stroke();const own=(()=>{let a=0;Q.forEach((p,i)=>{const r=Q[(i+1)%Q.length];a+=p[0]*r[1]-r[0]*p[1]});return Math.min(Math.abs(a)/2,J?(N/3.2)**2*1.8:1/0)})(); // 크게 그렸어도 얼굴 크기에 견준다
      if(J){g.globalCompositeOperation='destination-in';headArea(g,N/2,my,u,chin);g.fill()}
      const al=g.getImageData(0,0,N,N).data,{lb,best,n:bn}=biggest(Float32Array.from(m,(x,i)=>al[i*4+3]>127&&x>.5?1:0),N,9);
      if(bn<own*.3||bn<300)return null;
      const on=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&lb[y*N+x]===best,A=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],i0=lb.indexOf(best),sx=i0%N,sy=i0/N|0,R=[];let x=sx,y=sy,d=0;
      for(let n=0;n<4000;n++){R.push([x,y]);let e=0;for(;e<8;e++){const w=(d+6+e)%8;if(on(x+A[w][0],y+A[w][1])){d=w;x+=A[w][0];y+=A[w][1];break}}if(e===8||x===sx&&y===sy)break}
      if(R.length<40)return null;const L=R.length,W=8,o=[];
      for(let i=0;i<L;i+=3){let a=0,b=0,n=0;for(let e=-W;e<=W;e++){const p=R[(i+e+L)%L],w=W+1-Math.abs(e);a+=p[0]*w;b+=p[1]*w;n+=w}o.push(from([a/n+.5,b/n+.5]))}return o
    },
    // 물건 사진의 생김새 특징값(길이 1). 가운데를 정사각형으로 잘라 본다. MobileNet v1을 직접 계산
    async look(cv){
      if(!window.faceapi)await script(LIB);const tf=faceapi.tf;await tf.ready();
      things??=(async()=>{const q=await fetch('models/things.json');if(!q.ok)throw{code:'lib'};const j=await q.json();return tf.io.decodeWeights(bytes(j.bin).buffer,j.weights)})().catch(e=>{things=null;throw e});
      const W=await things,n=Math.min(cv.width,cv.height),c=document.createElement('canvas');c.width=c.height=224;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,(cv.width-n)/2,(cv.height-n)/2,n,n,0,0,224,224);
      const out=tf.tidy(()=>{
        const bn=(t,k)=>tf.batchNorm(t,W[k+'/moving_mean'],W[k+'/moving_variance'],W[k+'/beta'],W[k+'/gamma'],.001).clipByValue(0,6);
        let t=bn(tf.conv2d(tf.browser.fromPixels(c).toFloat().div(127.5).sub(1).expandDims(0),W['conv1/kernel'],2,'same'),'conv1_bn');
        for(let i=1;i<14;i++){t=bn(tf.depthwiseConv2d(t,W[`conv_dw_${i}/depthwise_kernel`],[2,4,6,12].includes(i)?2:1,'same'),`conv_dw_${i}_bn`);t=bn(tf.conv2d(t,W[`conv_pw_${i}/kernel`],1,'same'),`conv_pw_${i}_bn`)}
        return t.mean([1,2]).flatten()}),v=await out.data();out.dispose();
      const l=Math.hypot(...v)||1;return v.map(y=>y/l)
    },
    // 두 특징값이 얼마나 닮았는지(1이면 똑같음). 짧은 글자로 줄인 값도 길이를 다시 맞춰 잰다
    alike(a,b){let s=0,p=0,q=0;for(let i=0;i<a.length;i++){s+=a[i]*b[i];p+=a[i]*a[i];q+=b[i]*b[i]}return s/(Math.sqrt(p*q)||1)},
    pack(v){const m=Math.max(...v.map(Math.abs))||1;return btoa(String.fromCharCode(...Array.from(v,x=>(Math.round(x/m*127)+256)%256)))},
    unpack:s=>Float32Array.from(atob(s),c=>{const n=c.charCodeAt(0);return n>127?n-256:n}),
    // 특징값을 짧은 글자로 저장
    enc:v=>btoa(String.fromCharCode(...Array.from(v,x=>(Math.max(-127,Math.min(127,Math.round(x*200)))+256)%256))),
    dec:s=>Float32Array.from(atob(s),c=>{const n=c.charCodeAt(0);return(n>127?n-256:n)/200})}
})();
