// 얼굴 인식 모델을 페이지가 읽을 수 있는 JSON으로 바꿉니다.
// npm pack @vladmandic/face-api@1.7.15 와 @vladmandic/human-models@3.0.4 를 풀고:
// node make-models.mjs <face-api의 package/model> <출력 폴더> <human-models의 package/models>
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const [src,out,human]=process.argv.slice(2);mkdirSync(out,{recursive:true});
for(const n of ['ssd_mobilenetv1_model','face_landmark_68_model','face_recognition_model'])
  writeFileSync(`${out}/${n}.json`,JSON.stringify({manifest:JSON.parse(readFileSync(`${src}/${n}-weights_manifest.json`)),bin:readFileSync(`${src}/${n}.bin`).toString('base64')}));

// 사람과 배경을 가르는 모델 (얼굴 오리기)
const j=JSON.parse(readFileSync(`${human}/selfie.json`));
writeFileSync(`${out}/selfie.json`,JSON.stringify({topology:j.modelTopology,weights:j.weightsManifest.flatMap(g=>g.weights),bin:readFileSync(`${human}/selfie.bin`).toString('base64')}));

// 물건 사진을 비교하는 모델 (MobileNet v1 0.50, 마지막 분류 층은 뺀다)
const at='https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_0.50_224/',mm=await(await fetch(at+'model.json')).json(),keep=[],bins=[];
for(const g of mm.weightsManifest){const b=Buffer.concat(await Promise.all(g.paths.map(async p=>Buffer.from(await(await fetch(at+p)).arrayBuffer()))));let o=0;
  for(const w of g.weights){const n=4*w.shape.reduce((a,b)=>a*b,1);if(!w.name.startsWith('conv_preds')){keep.push(w);bins.push(b.subarray(o,o+n))}o+=n}}
writeFileSync(`${out}/things.json`,JSON.stringify({weights:keep,bin:Buffer.concat(bins).toString('base64')}));
