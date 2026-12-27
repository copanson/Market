// 얼굴 찾기와 얼굴 특징값 계산. 모두 이 기기 안에서만 계산하고 사진을 밖으로 보내지 않습니다.
window.Faces=(()=>{
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no({code:'lib'})};document.head.append(s)});
  const LIB='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js';
  const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  let going,person,things;
  const load=say=>going??=(async()=>{
    say?.('얼굴 인식을 준비하고 있어요. 처음 한 번은 조금 걸려요.');
    if(!window.faceapi)await script(LIB);
    await faceapi.tf.ready();
    await Promise.all(Object.entries({ssdMobilenetv1:'ssd_mobilenetv1_model',faceLandmark68Net:'face_landmark_68_model',faceRecognitionNet:'face_recognition_model'}).map(async([net,n])=>{
      const r=await fetch(`models/${n}.json`);if(!r.ok)throw{code:'lib'};const j=await r.json();
      faceapi.nets[net].loadFromWeightMap(faceapi.tf.io.decodeWeights(bytes(j.bin).buffer,j.manifest.flatMap(g=>g.weights)))}));
  })().catch(e=>{going=null;throw e});
  return{script,load,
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
      person??=(async()=>{const q=await fetch('models/selfie.json');if(!q.ok)throw{code:'lib'};const j=await q.json();return tf.loadGraphModel({load:async()=>({modelTopology:j.topology,weightSpecs:j.weights,weightData:bytes(j.bin).buffer})})})().catch(e=>{person=null;throw e});
      const net=await person,N=512,make=()=>{const c=document.createElement('canvas');c.width=c.height=N;return[c,c.getContext('2d')]};
      // 턱선(0~16번 점)으로 얼굴 폭과 기울기를 잰다
      const P=r.landmarks.positions,a=P[0],b=P[16],w=Math.hypot(b.x-a.x,b.y-a.y),t=Math.atan2(b.y-a.y,b.x-a.x),u=N/3.2,k=u/w,mx=N/2,my=N*.55;
      // 얼굴을 똑바로 세워 가운데에 놓는다. 얼굴 폭이 u
      const[pc,px]=make();px.fillStyle='#fff';px.fillRect(0,0,N,N);px.translate(mx,my);px.rotate(-t);px.scale(k,k);px.drawImage(cv,-(a.x+b.x)/2,-(a.y+b.y)/2);px.resetTransform();
      const out=tf.tidy(()=>net.execute(tf.image.resizeBilinear(tf.browser.fromPixels(pc).toFloat().div(255).expandDims(0),[256,256]))),m=await out.data();out.dispose();
      const small=document.createElement('canvas');small.width=small.height=256;const sx=small.getContext('2d'),im=sx.createImageData(256,256);
      for(let i=0;i<m.length;i++){const v=Math.max(0,Math.min(1,(m[i]-.35)/.4));im.data[i*4+3]=255*v*v*(3-2*v)}
      sx.putImageData(im,0,0);
      // 머리 모양: 아래는 턱선, 위와 옆은 머리카락이 들어가는 둥근 곡선
      const cos=Math.cos(t),sin=Math.sin(t),jaw=P.slice(3,14).map(p=>{const x=(p.x-(a.x+b.x)/2)*k,y=(p.y-(a.y+b.y)/2)*k;return[(x*cos+y*sin)*1.06,(y*cos-x*sin)*1.06]});
      const side=[[.62,.05],[.76,-.35],[.76,-.8],[.48,-1.2]].map(([x,y])=>[x*u,y*u]),Q=[...jaw,...side,[0,-1.34*u],...side.map(([x,y])=>[-x,y]).reverse()].map(([x,y])=>[mx+x,my+y]);
      const[hc,hx]=make(),mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];hx.beginPath();hx.moveTo(...mid(Q.at(-1),Q[0]));Q.forEach((p,i)=>hx.quadraticCurveTo(...p,...mid(p,Q[(i+1)%Q.length])));hx.fill();
      const area=(c,x)=>{const d=x.getImageData(0,0,N,N).data;let n=0,x0=N,x1=0,y0=N,y1=0;for(let i=3,j=0;i<d.length;i+=4,j++)if(d[i]>100){n++;const q=j%N,p=j/N|0;x0=Math.min(x0,q);x1=Math.max(x1,q);y0=Math.min(y0,p);y1=Math.max(y1,p)}return{n,x0,x1,y0,y1}};
      const all=area(hc,hx);hx.globalCompositeOperation='destination-in';hx.imageSmoothingQuality='high';hx.drawImage(small,0,0,N,N);let g=area(hc,hx);
      if(g.n<all.n*.4)return null; // 사람과 배경을 가르지 못한 사진
      hx.globalCompositeOperation='source-in';hx.drawImage(pc,0,0);
      const S=480,rim=11,q=(S-rim*2-4)/Math.max(g.x1-g.x0,g.y1-g.y0),dx=S/2-(g.x0+g.x1)/2*q,dy=S/2-(g.y0+g.y1)/2*q;
      const o=document.createElement('canvas'),e=document.createElement('canvas');o.width=o.height=e.width=e.height=S;const ox=o.getContext('2d'),ex=e.getContext('2d');
      ex.drawImage(hc,dx,dy,N*q,N*q);ex.globalCompositeOperation='source-in';ex.fillStyle='#fff';ex.fillRect(0,0,S,S);
      for(let i=0;i<36;i++)ox.drawImage(e,rim*Math.cos(i*Math.PI/18),rim*Math.sin(i*Math.PI/18));
      ox.drawImage(hc,dx,dy,N*q,N*q);return o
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
