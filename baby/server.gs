/* 베이비워십 출석부 저장소 (Google Apps Script)
   아이들 정보는 이 스크립트 주인의 구글 시트와 드라이브에만 저장되고, 비밀번호가 맞아야 읽고 쓸 수 있습니다.
   1) 아래 비밀번호를 바꾸고 저장  2) setup 실행 후 권한 허용  3) 배포 > 새 배포 > 웹 앱 (실행: 나, 액세스: 모든 사용자)
   비밀번호를 바꾸면 모든 기기가 다시 로그인해야 합니다. 바꾼 뒤에는 배포 관리에서 새 버전으로 배포하세요. */
const PASSWORD = '여기에비밀번호';

const COLS = ['members', 'days', 'cells', 'config', 'faces', 'photos', 'leaders', 'items', 'staff'];
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function setup() {
  if (!ready_()) throw new Error('맨 위의 비밀번호를 8글자 이상으로 바꾼 뒤 다시 실행해 주세요.');
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('sheet')) {
    const s = SpreadsheetApp.create('베이비워십 출석부 데이터 (지우지 마세요)');
    s.getSheets()[0].setName('data').getRange('A:C').setNumberFormat('@');
    p.setProperty('sheet', s.getId());
  }
  if (!p.getProperty('folder')) p.setProperty('folder', DriveApp.createFolder('베이비워십 출석부 사진 (지우지 마세요)').getId());
  if (!p.getProperty('salt')) p.setProperty('salt', Utilities.getUuid() + Utilities.getUuid());
  if (!p.getProperty('rev')) p.setProperty('rev', '1');
  Logger.log('준비가 끝났어요. 이제 배포 > 새 배포를 눌러 주세요.');
}

function doGet() { return out_({ ok: true, name: 'baby' }); }

function doPost(e) {
  try {
    const q = JSON.parse(e.postData.contents), p = PropertiesService.getScriptProperties().getProperties();
    if (!ready_() || !p.salt) return out_({ err: 'setup' });
    if (q.a === 'login') return out_(login_(q, p));
    if (!valid_(q.t, p)) return out_({ err: 'auth' });
    const f = { sync: sync_, write: write_, upload: upload_, blobs: blobs_, remove: remove_ };
    return out_(Object.prototype.hasOwnProperty.call(f, q.a) ? f[q.a](q, p) : { err: 'bad' });
  } catch (x) {
    console.error(x);
    return out_({ err: 'server' });
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ready_() { return PASSWORD.length >= 8 && PASSWORD !== '여기에비밀번호'; }

/* ---------- 로그인 ---------- */
function sign_(s, p) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, p.salt + PASSWORD, Utilities.Charset.UTF_8)); }
function login_(q, p) {
  const c = CacheService.getScriptCache(), n = +(c.get('fail') || 0);
  if (n >= 15) return { err: 'locked' }; // 틀린 비밀번호가 이어지면 10분 동안 새 로그인을 막음
  if (String(q.pw) !== PASSWORD) { c.put('fail', String(n + 1), 600); return { err: 'pw' }; }
  const until = String(Date.now() + 90 * 864e5);
  return { t: until + '.' + sign_(until, p) };
}
function valid_(t, p) {
  const x = String(t || '').split('.');
  return x.length === 2 && +x[0] > Date.now() && sign_(x[0], p) === x[1];
}

/* ---------- 글 자료: 시트 한 줄에 [경로, 번호, JSON] ---------- */
function sheet_(p) { return SpreadsheetApp.openById(p.sheet).getSheetByName('data'); }
function rows_(s) { const n = s.getLastRow(); return n ? s.getRange(1, 1, n, 3).getValues() : []; }
function sync_(q, p) {
  const rev = +p.rev, since = +q.since || 0, docs = {};
  if (since === rev) return { rev: rev };
  const all = since > rev || !since;
  // 읽는 사이에 저장된 줄은 다음 번에 다시 받도록 번호는 먼저 읽은 값을 쓴다
  rows_(sheet_(p)).forEach(r => { if (r[0] && (all || +r[1] > since)) docs[r[0]] = [+r[1], JSON.parse(r[2])]; });
  return { rev: rev, all: all, docs: docs };
}
function obj_(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function merge_(a, b) {
  const o = Object.assign({}, a);
  Object.keys(b).forEach(k => { if (k !== '__proto__') o[k] = obj_(b[k]) ? merge_(obj_(o[k]) ? o[k] : {}, b[k]) : b[k]; });
  return o;
}
function write_(q) {
  if (!Array.isArray(q.ops) || !q.ops.length || q.ops.length > 60) return { err: 'bad' };
  for (const op of q.ops) if (!/^[a-z]+\/[^\/]{1,300}$/.test(op[0]) || !COLS.includes(op[0].split('/')[0]) || !obj_(op[1])) return { err: 'bad' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { err: 'busy' };
  try {
    const props = PropertiesService.getScriptProperties(), p = props.getProperties(), s = sheet_(p), rows = rows_(s), at = {}, docs = {}, fresh = [];
    rows.forEach((r, i) => { at[r[0]] = i; });
    const rev = +p.rev + 1;
    for (const op of q.ops) docs[op[0]] = [rev, merge_(docs[op[0]] ? docs[op[0]][1] : op[0] in at ? JSON.parse(rows[at[op[0]]][2]) : {}, op[1])];
    const lines = Object.keys(docs).map(k => [k, String(rev), JSON.stringify(docs[k][1])]);
    if (lines.some(l => l[2].length > 49000)) return { err: 'big' };
    lines.forEach(l => { if (l[0] in at) s.getRange(at[l[0]] + 1, 1, 1, 3).setValues([l]); else fresh.push(l); });
    if (fresh.length) s.getRange(rows.length + 1, 1, fresh.length, 3).setNumberFormat('@').setValues(fresh);
    SpreadsheetApp.flush();
    props.setProperty('rev', String(rev));
    return { docs: docs };
  } finally { lock.releaseLock(); }
}

/* ---------- 사진: 드라이브의 전용 폴더 (공유하지 않음) ---------- */
function upload_(q, p) {
  if (!TYPES[q.type] || String(q.data).length > 9e6) return { err: 'bad' };
  const f = DriveApp.getFolderById(p.folder).createFile(Utilities.newBlob(Utilities.base64Decode(q.data), q.type, Date.now() + '.' + TYPES[q.type]));
  return { id: f.getId() };
}
function mine_(id, p) { // 전용 폴더 밖의 파일은 절대 내주지 않음
  try {
    const f = DriveApp.getFileById(String(id));
    if (f.isTrashed()) return null;
    for (const d = f.getParents(); d.hasNext();) if (d.next().getId() === p.folder) return f;
  } catch (x) { }
  return null;
}
function blobs_(q, p) {
  const o = {};
  (q.ids || []).slice(0, 8).forEach(id => { const f = mine_(id, p); if (f) { const b = f.getBlob(); o[id] = [b.getContentType(), Utilities.base64Encode(b.getBytes())]; } else o[id] = null; });
  return { blobs: o };
}
function remove_(q, p) { const f = mine_(q.id, p); if (f) f.setTrashed(true); return { ok: true }; }
