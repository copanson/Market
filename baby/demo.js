// 남에게 보여 주는 샘플용 저장소. make-demo.py가 만든 샘플에서 cloud.js 대신 쓰인다.
// 모두 지어낸 이름이고, 고친 내용은 이 창의 메모리에만 있어 닫으면 사라진다.
(()=>{
  const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),now=new Date(),Y=now.getFullYear();
  const back=n=>{const d=new Date(now);d.setDate(d.getDate()-d.getDay()-7*n);return iso(d)};
  const st={},urls={'demo-1':'lamb-girl.webp','demo-2':'lamb-boy.webp','demo-3':'lamb.webp'};
  const animals='토끼 사슴 다람 기린 코알 판다 여우 노루 수달 펭귄 오리 참새 고래 물개 해달 너구 두더 까치 꿀벌 나비 하마 거북 비버 알파'.split(' '),sur='김이박최정강조윤장임한오'.split('');
  const leaders=['하늘리더','바다리더','들판리더','숲속리더'];
  const lid=n=>'l'+[...n].map(c=>c.codePointAt(0).toString(16)).join('-');
  animals.forEach((a,i)=>{const cls=['love','hope','faith'][i%3],age=[4,3,1][i%3];
    st['members/m'+p2(i)]={name:sur[i%12]+a,sex:i%2?'여':'남',birth:`${Y-age}-${p2(i*5%12+1)}-${p2(i*7%28+1)}`,parent:`${sur[(i+5)%12]}${a}맘(모)`,cell:i%6===5?'':leaders[i%4],phone:i%8===7?'':`010-0000-00${p2(i)}`,cls,ord:i}});
  leaders.slice(0,3).forEach((n,i)=>st['leaders/'+lid(n)]={name:n,phone:`010-0000-10${p2(i)}`});
  [['샘플간사','간사'],['가선생',''],['나선생',''],['다선생','']].forEach(([name,role],i)=>st['staff/t'+i]={name,role,sex:i%2?'여':'남',phone:`010-0000-20${p2(i)}`});
  for(let w=7;w>=0;w--){const date=back(w),marks={},staff={};if(w===0&&now.getDay()===0)continue;
    animals.forEach((a,i)=>{const r=(i*7+w*5+i*w)%11;if(r<8)marks['m'+p2(i)]=r<5?{s:'pre',t:'10:'+p2(25+r*2),p:1}:{s:'post',t:'10:'+p2(38+r*2),p:1}});
    for(let i=0;i<4;i++)if((i+w)%5)staff['t'+i]={s:'pre',t:'10:20'};
    st['days/'+date]={date,...(w<2&&w===(now.getDay()?0:1)?{open:iso(now)}:{}),marks,staff,guests:w%3?{}:{g1:{name:'새싹이',type:'new',cls:'faith',s:'pre',t:'10:31',p:1},g2:{name:'단비',type:'visit',cls:'love',s:'post',t:'10:45',p:1}}}}
  st['config/app']={title:'베이비워십'};
  ['김토끼 어머니','김고래 부모님'].forEach((text,i)=>st['cells/c'+i]={text,ord:i});
  [['볼풀, 공, 놀이기구','지하2층 창고 왼쪽 선반','2상자','여름성경학교'],['색연필, 스티커','자모실 서랍','1통','주일예배'],['트리, 전구','지하3층 복도 끝 캐비닛','1개','성탄절']].forEach(([what,place,qty,ev],i)=>st['items/x'+i]={what,place,qty,ev,t:now-i*864e5,at:iso(new Date(now-i*864e5))});
  const v=i=>btoa(String.fromCharCode(...Array.from({length:128},(_,k)=>(k*(i+3)*7+i*31)%256)));
  ['m01','m00',null].forEach((m,i)=>st['photos/p'+i]={date:back(i+1),asset:'demo-'+(i+1),at:+now-i,r:1,tags:m?{[m]:true}:{},faces:{f0:{b:[.2,.2,.6,.6],v:v(i),...(m?{m,w:'kid',ck:{demo:m,demo2:m}}:{})}}});
  const subs=[],copy=x=>JSON.parse(JSON.stringify(x));
  const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]&&typeof o[k]==='object'?o[k]:{},b[k]):b[k];return o};
  const q=(c,w=[])=>({where:(f,o,x)=>q(c,[...w,[f,o,x]]),onSnapshot(cb){const fire=()=>cb({docs:Object.keys(st).filter(k=>k.startsWith(c+'/')&&w.every(([f,o,x])=>o==='>='?st[k][f]>=x:st[k][f]<=x)).map(k=>({id:k.slice(c.length+1),data:()=>copy(st[k])})),metadata:{fromCache:false}});subs.push(fire);setTimeout(fire)}});
  const wr=f=>async x=>{f(x);for(const s of subs)s()};
  const db={collection:c=>q(c),doc:k=>({get:async()=>({exists:k in st,data:()=>st[k]&&copy(st[k]),metadata:{fromCache:false}}),set:wr(x=>st[k]=copy(x)),update:async x=>{if(!(k in st))throw{code:'invalid_argument'};return wr(x=>st[k]=merge(st[k],copy(x)))(x)}})};
  let n=0;const assets={upload:async b=>{const id='up'+(++n);urls[id]=URL.createObjectURL(b);return{id}},delete:async()=>({deleted:true})};
  window.Blobs={src:id=>urls[id]||'lamb.webp',load:async id=>urls[id]||'lamb.webp'};
  // 엑셀 저장만 Claude의 기능을 빌리고, 안 되면 브라우저로 내려받는다
  const save=async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click()};
  window.DEMO={use:async k=>k==='db'?db:k==='assets'?assets:k==='downloads'?await window.claude?.use('downloads')||{save}:null};
})();
