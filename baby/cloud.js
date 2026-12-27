// 깃허브 링크로 열었을 때의 저장소 연결. Claude 안에서 열면 아무 일도 하지 않습니다.
// 자료는 비밀번호로 잠긴 구글 앱스 스크립트(server.gs)에 저장하고, 이 저장소에는 개인정보를 두지 않습니다.
(()=>{
  const API=''; // 앱스 스크립트 웹 앱 주소
  if(!/(^|\.)github\.io$/.test(location.hostname))return;
  if(/KAKAOTALK/i.test(navigator.userAgent))location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href); // 카톡 안에서는 파일 저장이 안 됨
  const wait=n=>new Promise(r=>setTimeout(r,n)),KEY='baby-token',store={};
  let token='',since=0,active=Date.now();try{token=localStorage.getItem(KEY)||''}catch{}
  const raw=async(b,ms)=>{const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(API,{method:'POST',body:JSON.stringify(b),signal:c.signal});return await r.json()}catch{throw{code:'unavailable'}}finally{clearTimeout(t)}};
  async function call(a,b={},ms=30000){
    for(;;){if(!token)await login();const t=token,r=await raw({a,t,...b},ms);
      if(r.err==='auth'){if(t===token)token='';continue}
      if(r.err)throw{code:r.err==='big'?'too_large':'unavailable'};return r}}

  /* 로그인 화면 */
  const box=h=>{const d=document.createElement('dialog');d.className='gate';d.innerHTML=h;d.addEventListener('cancel',e=>e.preventDefault());document.body.append(d);d.showModal();return d};
  let asking;
  const login=()=>asking??=new Promise(done=>{
    const d=box(`<form><h2>베이비워십 출석부</h2><p>선생님 비밀번호를 넣어 주세요. 이 기기에서는 한 번만 넣으면 돼요.</p><label class="f">비밀번호<input id="gatepw" type="password" autocomplete="current-password" required></label><p id="gatemsg" role="alert"></p><button class="btn go wide">들어가기</button></form>`),msg=d.querySelector('#gatemsg'),b=d.querySelector('button');
    if(!API){msg.textContent='아직 준비 중이에요.';b.disabled=true;return}
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();b.disabled=true;msg.textContent='확인하고 있어요.';
      try{const r=await raw({a:'login',pw:d.querySelector('input').value},30000);
        if(r.t){token=r.t;try{localStorage.setItem(KEY,token)}catch{}d.close();d.remove();asking=null;return done()}
        msg.textContent={pw:'비밀번호가 맞지 않아요.',locked:'여러 번 틀려서 잠시 잠겼어요. 10분 뒤에 다시 해 주세요.',setup:'저장소 설정이 아직 끝나지 않았어요.'}[r.err]||'다시 눌러 주세요.'}
      catch{msg.textContent='연결하지 못했어요. 인터넷을 확인해 주세요.'}b.disabled=false}});

  /* 글 자료 */
  const subs=[],snap=(c,w)=>({docs:Object.keys(store).filter(k=>k.startsWith(c+'/')&&w.every(([f,o,v])=>o==='>='?store[k][1][f]>=v:store[k][1][f]<=v)).map(k=>({id:k.slice(c.length+1),data:()=>store[k][1]})),metadata:{fromCache:false}});
  const take=docs=>{const hit=new Set;for(const k in docs)if(!store[k]||docs[k][0]>=store[k][0]){store[k]=docs[k];hit.add(k.split('/')[0])}for(const s of subs)if(hit.has(s.c))s.cb(snap(s.c,s.w))};
  const pull=async()=>{const r=await call('sync',{since});since=r.rev;if(r.docs)take(r.docs)};
  const q=(c,w=[])=>({where:(...x)=>q(c,[...w,x]),onSnapshot(cb){subs.push({c,w,cb});setTimeout(()=>cb(snap(c,w)))}});
  let ops=[],timer;
  const send=()=>{const L=ops.splice(0,40);timer=ops.length?setTimeout(send):0;call('write',{ops:L.map(x=>x.op)}).then(r=>{take(r.docs);L.forEach(x=>x.ok())},e=>L.forEach(x=>x.no(e)))};
  const put=(path,d)=>new Promise((ok,no)=>{ops.push({op:[path,d],ok,no});timer||=setTimeout(send,80)});
  const db={collection:c=>q(c),doc:k=>({get:async()=>({exists:k in store,data:()=>store[k]?.[1],metadata:{}}),set:d=>put(k,d),update:d=>put(k,d)})};

  /* 사진: 화면에 보일 때 받아서 이 기기에 보관 */
  const EMPTY='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==#b:',urls={},going={},CACHE='baby-photos';
  let want=[],wt,busy=0;
  const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  const box2=()=>self.caches?caches.open(CACHE).catch(()=>null):null;
  const keep=async(id,b)=>{urls[id]=URL.createObjectURL(b);const c=await box2();c?.put('./photo-'+id,new Response(b)).catch(()=>{});return urls[id]};
  const next=()=>{wt=0;while(want.length&&busy<3){const L=want.splice(0,6);busy++;call('blobs',{ids:L.map(x=>x.id)},60000).then(async r=>{for(const x of L){const v=r.blobs[x.id];if(!v){x.no({code:'missing'});continue}x.ok(await keep(x.id,new Blob([Uint8Array.from(atob(v[1]),c=>c.charCodeAt(0))],{type:v[0]})))}},e=>L.forEach(x=>x.no(e))).finally(()=>{busy--;next()})}};
  const load=id=>urls[id]?Promise.resolve(urls[id]):going[id]??=(async()=>{const h=await(await box2())?.match('./photo-'+id).catch(()=>null);if(h)return urls[id]=URL.createObjectURL(await h.blob());
    return new Promise((ok,no)=>{want.push({id,ok,no});wt||=setTimeout(next,60)})})().finally(()=>delete going[id]);
  const seen=new IntersectionObserver(L=>{for(const{target:t,isIntersecting}of L)if(isIntersecting){seen.unobserve(t);show(t)}},{rootMargin:'400px'});
  async function show(t,n=0){const s=t.getAttribute('src')||t.getAttribute('style')||'',id=s.match(/#b:([\w-]+)/)?.[1];if(!id)return;
    try{const u=await load(id);if(t.tagName==='IMG')t.src=u;else t.setAttribute('style',s.replace(EMPTY+id,u))}catch(e){if(e.code!=='missing'&&n<3&&t.isConnected){await wait(4000);show(t,n+1)}}}
  const scan=()=>document.querySelectorAll('img[src*="#b:"],[style*="#b:"]').forEach(t=>seen.observe(t));
  new MutationObserver(scan).observe(document,{childList:true,subtree:true});
  window.Blobs={src:id=>urls[id]||EMPTY+id,load};
  const assets={upload:async b=>{const r=await call('upload',{type:b.type,data:await b64(b)},90000);await keep(r.id,b);return r},delete:async id=>{(await box2())?.delete('./photo-'+id);return call('remove',{id})}};
  const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};

  /* 처음 한 번: Claude 앱에서 저장한 백업 파일 옮기기 */
  const restore=()=>new Promise(done=>{
    const d=box('<h2>자료 옮기기</h2><p>저장소가 비어 있어요. 전에 쓰던 앱의 교적 화면에서 저장한 백업 파일을 골라 주세요.</p><label class="btn go wide up" style="display:block;padding-top:14px">백업 파일 고르기<input id="gatefile" type="file" accept=".json,application/json"></label><p id="gatemsg" role="status"></p><button class="btn wide" type="button">빈 출석부로 시작</button>'),msg=d.querySelector('#gatemsg'),end=()=>{d.close();d.remove();done()};
    d.querySelector('button').onclick=end;
    d.querySelector('input').onchange=async e=>{const f=e.target.files[0];if(!f)return;d.querySelector('button').disabled=true;
      try{let t=await f.text();const j=JSON.parse(t);if(j.kind!=='baby-backup')throw 0;const B=Object.entries(j.blobs),map={};let n=0;
        for(const[id,u]of B){msg.textContent=`사진 ${B.length}장 중 ${++n}번째를 옮기고 있어요. 화면을 끄지 마세요.`;const b=await(await fetch(u)).blob();for(let i=0;;i++)try{map[id]=(await assets.upload(b)).id;break}catch(x){if(i>2)throw x;await wait(3000)}}
        msg.textContent='교적과 출석 기록을 옮기고 있어요.';const P=Object.entries(j.docs);for(const[,o]of P){for(const k of['img','pimg','cut','asset'])if(o[k])o[k]=map[o[k]]||null;if(o.imgs)o.imgs=o.imgs.map(x=>map[x]).filter(Boolean)}
        // 명단은 맨 마지막에: 중간에 끊기면 다음에 이 화면이 다시 나옴
        P.sort((a,b)=>a[0].startsWith('members/')-b[0].startsWith('members/'));
        for(let i=0;i<P.length;i+=40)take((await call('write',{ops:P.slice(i,i+40)},60000)).docs);end()}
      catch(x){msg.textContent=x?.code?'옮기다가 연결이 끊겼어요. 파일을 다시 골라 주세요.':'이 파일은 출석부 백업 파일이 아니에요.';d.querySelector('button').disabled=false;e.target.value=''}}});

  let first;
  const begin=()=>first??=(async()=>{
    for(;;)try{await pull();break}catch{await wait(4000)}
    if(!Object.keys(store).some(k=>k.startsWith('members/')))await restore();
    for(const e of['pointerdown','keydown'])addEventListener(e,()=>active=Date.now(),true);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){active=Date.now();pull().catch(()=>{})}});
    (async()=>{for(;;){await wait(Date.now()-active<6e5?10000:60000);if(!document.hidden)await pull().catch(()=>{})}})()})();
  window.claude={use:async n=>{if(n==='downloads')return downloads;await begin();return n==='db'?db:n==='assets'?assets:null}};

  addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.className='btn';b.textContent='로그아웃';
    b.onclick=async()=>{if(!b._s){b._s=1;b.textContent='한 번 더 누르기';setTimeout(()=>{b._s=0;b.textContent='로그아웃'},3000);return}
      try{localStorage.removeItem(KEY);localStorage.removeItem('baby-pend')}catch{}await self.caches?.delete(CACHE).catch(()=>{});location.reload()};
    document.querySelector('claude-share').replaceWith(b)});
})();
