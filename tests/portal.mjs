import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const sheetID='privateSheetIdentifier000', folderID='privateFolderIdentifier000';
const source=execFileSync(process.execPath,['scripts/pack-portal.mjs'],{
  env:{...process.env,VX_SHEET:sheetID,VX_FOLDER:folderID},encoding:'utf8'
});
const assets=JSON.parse(readFileSync('event-site/src/lib/event.json'));
let locked=false, shared=false, quota=1, trigger=0;
const cache=new Map(), rows=[], props={}, mails=[],files=[];
const bytes=Buffer.from(readFileSync('event-site/src/lib/sample.ts','utf8').split(',')[1].split('"')[0],'base64');
let qr=bytes;
const user={getEmail:()=>'owner@example.invalid'};
const resource={isTrashed:()=>false,getOwner:()=>user,getViewers:()=>[],getEditors:()=>[],getSharingAccess:()=>shared?'PUBLIC':'PRIVATE'};
const sheet={
  getLastRow:()=>5+rows.length, getMaxRows:()=>1000,
  setFrozenRows:n=>assert.equal(n,5),setFrozenColumns:n=>assert.equal(n,2),
  getRange(i,j,n=1,k=1){
    if(i==='B5:Z5')return {getValues:()=>[core.VX.headers]};
    return {
      setNumberFormat(){},
      getValues:()=>rows.slice(i-6,i-6+n).map(r=>r.slice(j-2,j-2+k)),
      getFormulas:()=>[Array(k).fill('')],
      setValues(v){assert(locked);assert.equal(v[0].length,k);rows[i-6]=[...v[0]]},
      setValue(v){assert(locked);rows[i-6][j-2]=v}
    }
  }
};
const core=vm.createContext({
 console:{log(){}},
 ContentService:{MimeType:{JSON:'application/json'},createTextOutput:value=>({
   setMimeType(type){assert.equal(type,'application/json');return JSON.parse(value)}
 })},
 Session:{getTemporaryActiveUserKey:()=>'visitor',getEffectiveUser:()=>user},
 Utilities:{getUuid:randomUUID,formatDate:()=>new Date().toISOString(),DigestAlgorithm:{SHA_256:'sha256'},
  base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>Buffer.from(s,'base64'),
  computeDigest:(a,b)=>[...createHash(a).update(b).digest()],newBlob:b=>({getBytes:()=>Buffer.from(b)})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 ScriptApp:{getProjectTriggers:()=>trigger?[{getHandlerFunction:()=>'review_'}]:[],
  newTrigger:()=>({timeBased:()=>({everyMinutes:()=>({create:()=>++trigger})})})},
 PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...props}),getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},
 LockService:{getScriptLock:()=>({tryLock(){if(locked)return false;locked=true;return true;},releaseLock(){locked=false;}})},
 SpreadsheetApp:{flush(){},openById:id=>{assert.equal(id,sheetID);return {getSheetByName:n=>{assert.equal(n,'Website');return sheet;}}}},
 DriveApp:{Access:{PRIVATE:'PRIVATE'},getFileById:id=>id===sheetID?resource:{...resource,getBlob:()=>({getBytes:()=>qr}),getSize:()=>qr.length},
  getFolderById:id=>{assert.equal(id,folderID);return {...resource,createFile(b){files.push(b);return {...resource,getUrl:()=>'https://drive.invalid/test'}}}}},
 MailApp:{getRemainingDailyQuota:()=>quota,sendEmail:e=>mails.push(e)}
});
vm.runInContext(source+'\nthis.VX=VX;this.C=C;',core);
const {C}=core;
assert.deepEqual(core.doGet(),{service:'VISTARAX 2K26',version:1});
assert(!source.includes('portalHtml_'));
assert.deepEqual([...core.VX.tracks],assets.tracks.map(t=>t.title));
const publicFns=Object.keys(core).filter(k=>typeof core[k]==='function'&&!k.endsWith('_')).sort();
assert.deepEqual(publicFns,['doGet','doPost','getChallenge','getPayment','lookup','register','submitReceipt']);
const ok=r=>{assert.equal(r.ok,true,r.error);return r.data};
const no=r=>assert.equal(r.ok,false);
assert.equal(ok(core.getChallenge()).mode,'CLOSED');
core.setup_();core.setup_();assert.equal(trigger,1);
function input(size){
  const {id}=ok(core.getChallenge());
  return {size,challenge:id,answer:cache.get('check:'+id),code:core.token_(),consent:true,
    name:'Leader '+size,email:'leader'+size+'@example.invalid',mobile:'981234567'+size,
    track:core.VX.tracks[0],team:'Team '+size,college:'College',dept:'IT',year:'2nd year',
    members:Array.from({length:size-1},(_,i)=>({name:'Teammate '+i,email:'m'+size+i+'@example.invalid',
      mobile:'96000000'+size+i,year:'3rd year',college:'Sample College',dept:'ECE'}))};
}
const team=input(3);
for(const [key,value] of Object.entries({year:'0th year',name:'=TEXT()',mobile:'123',email:'abc',college:'x|y',dept:''})){
  assert.throws(()=>core.validate_({...team,members:[{...team.members[0],[key]:value},team.members[1]]}));
}
assert.throws(()=>core.validate_({...team,mobile:team.members[0].mobile}));
assert.throws(()=>core.validate_({...team,email:team.members[0].email}));
const entries=[];
for(let n=1;n<=4;n++){
  const p=input(n),r=ok(core.register({...p,fee:1,status:'Confirmed',total:1}));
  assert.equal(r.total,300*n);assert.equal(r.status,'Awaiting payment');assert.equal(r.id,ok(core.lookup(p.code)).id);
  assert(!JSON.stringify(r).includes(p.email));assert(!JSON.stringify(rows).includes(p.code));
  p.members.forEach((m,i)=>assert.equal(rows[n-1][C.member+i],
    [m.name,m.year,m.dept,m.college,m.mobile,m.email].join(' | ')));
  entries.push(p);
}
no(core.register(entries[0]));no(core.register(input(1)));no(core.register({...input(2),name:'=1+1'}));
no(core.register({...input(1),answer:'incorrect'}));no(core.lookup('0'.repeat(32)));
assert.equal(rows.length,4);
const [a,b]=entries;
no(core.getPayment(a.code));no(core.submitReceipt({code:a.code}));assert.equal(files.length,0);
shared=true;no(core.lookup(a.code));shared=false;
Object.assign(props,{MODE:'CLOSED',UPI_ID:'test@invalid',RECEIVER:'Test Only',QR_FILE_ID:'sample',DEADLINE:'2099-01-01T00:00:00+05:30'});
core.pinVerifiedPayment_();props.MODE='LIVE';
const pay=ok(core.getPayment(a.code));
qr=Buffer.from(bytes);qr[28]^=1;no(core.getPayment(a.code));qr=bytes;
props.RECEIVER='Changed';no(core.getPayment(a.code));props.RECEIVER='Test Only';
const upload={code:a.code,utr:'012345678901',pin:pay.pin,image:bytes.toString('base64')};
no(core.submitReceipt({...upload,image:'bm90YW5pbWFnZQ=='}));
no(core.submitReceipt({...upload,pin:'wrong'}));
assert.equal(ok(core.submitReceipt(upload)).status,'Under review');
ok(core.submitReceipt(upload));no(core.submitReceipt({...upload,code:b.code}));
no(core.submitReceipt({...upload,code:b.code,utr:'123456789012'}));assert.equal(files.length,1);
const r=rows[0];r[C.confirm]=r[C.id];r[C.bank]=upload.utr;r[C.amount]=299;
core.review_();assert.equal(mails.length,0);r[C.amount]=300;r[C.bank]='999999999999';core.review_();assert.equal(mails.length,0);
r[C.bank]=upload.utr;quota=0;core.review_();assert.equal(rows[0][C.mail],'Queued');
quota=1;core.review_();core.review_();assert.equal(mails.length,1);assert.equal(mails[0].to,a.email);
assert.equal(ok(core.lookup(a.code)).status,'Confirmed');no(core.getPayment(a.code));
props.DEADLINE='2000-01-01T10:00:00+05:30';no(core.getPayment(b.code));
assert.equal(ok(core.getChallenge()).mode,'CLOSED');
props.DEADLINE='';no(core.getPayment(b.code));
props.UNTIL_CLOSED='YES';ok(core.getPayment(b.code));
props.MODE='CLOSED';no(core.getPayment(b.code));
const browser=core.token_();
function post(action,data,overrides={},extra={}){
  const contents=JSON.stringify({action,data,version:1,browser,...overrides});
  return core.doPost({postData:{contents,length:Buffer.byteLength(contents),type:'text/plain;charset=UTF-8',...extra}});
}
no(core.doPost({}));no(post('getChallenge',null,{}, {contents:'bad json'}));
no(post('getChallenge',null,{version:2}));no(post('getChallenge',null,{browser:'xyz'}));
no(post('getChallenge',null,{}, {length:2160001}));no(post('getChallenge',null,{}, {type:'text/html'}));
for(const action of ['setup_', 'review_', 'openRegistration_', 'pinVerifiedPayment_', 'toString'])no(post(action));
assert.deepEqual(ok(post('getChallenge')),{mode:'CLOSED'});
props.MODE='LIVE';
const next=ok(post('getChallenge'));
assert.equal(next.mode,'LIVE');assert.equal(next.fee,300);
const data={...team,size:1,members:[],mobile:'9967771212',email:'sample@example.invalid',team:'',
  challenge:next.id,answer:cache.get('check:'+browser+next.id),code:core.token_()};
no(post('register',data,{browser:core.token_()}));
const record=ok(post('register',data));
assert.equal(record.total,300);
assert.deepEqual(ok(post('lookup',data.code)),record);
assert(!JSON.stringify(record).includes(data.email));
assert(!JSON.stringify(record).includes(sheetID));
const details=ok(post('getPayment',data.code));
assert.equal(details.total,300);
assert(!JSON.stringify(details).includes(folderID));
const fresh=Buffer.from(bytes);fresh[30]^=2;
const proof={...upload,code:data.code,pin:details.pin,utr:'432109876543',image:fresh.toString('base64')};
assert.equal(ok(post('submitReceipt',proof)).status,'Under review');
assert.equal(ok(post('lookup',data.code)).status,'Under review');
no(post('getPayment',data.code));assert.equal(files.length,2);
assert(!locked);
console.log('Portal simulation passed: 1–4 participants, separate private codes, consent, challenge, duplicates, sharing, QR pin, uploads, UTR, review, quota retry and deadline.');
