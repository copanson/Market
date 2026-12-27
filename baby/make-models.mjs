// 얼굴 인식 모델을 페이지가 읽을 수 있는 JSON으로 바꿉니다.
// npm pack @vladmandic/face-api@1.7.15 를 풀고: node make-models.mjs <package/model> <출력 폴더>
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const [src,out]=process.argv.slice(2);mkdirSync(out,{recursive:true});
for(const n of ['ssd_mobilenetv1_model','face_landmark_68_model','face_recognition_model'])
  writeFileSync(`${out}/${n}.json`,JSON.stringify({manifest:JSON.parse(readFileSync(`${src}/${n}-weights_manifest.json`)),bin:readFileSync(`${src}/${n}.bin`).toString('base64')}));
