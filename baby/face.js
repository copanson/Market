// 얼굴 찾기와 얼굴 특징값 계산. 모두 이 기기 안에서만 계산하고 사진을 밖으로 보내지 않습니다.
window.Faces=(()=>{
  const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no({code:'lib'})};document.head.append(s)});
  const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  let going;
  const load=say=>going??=(async()=>{
    say?.('얼굴 인식을 준비하고 있어요. 처음 한 번은 조금 걸려요.');
    if(!window.faceapi)await script('https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.js');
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
    // 특징값을 짧은 글자로 저장
    enc:v=>btoa(String.fromCharCode(...Array.from(v,x=>(Math.max(-127,Math.min(127,Math.round(x*200)))+256)%256))),
    dec:s=>Float32Array.from(atob(s),c=>{const n=c.charCodeAt(0);return(n>127?n-256:n)/200})}
})();
