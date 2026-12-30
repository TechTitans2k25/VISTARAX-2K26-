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
let locked=false, shared=false, quota=100, trigger=0, active='owner@example.invalid';
const cache=new Map(), rows=[], props={}, mails=[],files=[];
const bytes=Buffer.from(readFileSync('event-site/src/lib/sample.ts','utf8').split(',')[1].split('"')[0],'base64');
let qr=bytes;
const user={getEmail:()=>'owner@example.invalid'};
const resource={isTrashed:()=>false,getOwner:()=>user,getViewers:()=>[],getEditors:()=>[],getSharingAccess:()=>shared?'PUBLIC':'PRIVATE'};
const sheet={
  getLastRow:()=>1+rows.length, getMaxRows:()=>1000,
  setFrozenRows:n=>assert.equal(n,1),setFrozenColumns:n=>assert.equal(n,2),
  getRange(i,j,n=1,k=1){
    if(i==='A1:AB1')return {getValues:()=>[core.VX.headers]};
    return {
      setNumberFormat(){},
      getValues:()=>rows.slice(i-2,i-2+n).map(r=>r.slice(j-1,j-1+k)),
      getFormulas:()=>[Array(k).fill('')],
      setValues(v){assert(locked);assert.equal(v[0].length,k);(rows[i-2]??=[]).splice(j-1,k,...v[0])},
      setValue(v){assert(locked);rows[i-2][j-1]=v}
    }
  }
};
const core=vm.createContext({
 console:{log(){}},
 ContentService:{MimeType:{JSON:'application/json'},createTextOutput:value=>({
   setMimeType(type){assert.equal(type,'application/json');return JSON.parse(value)}
 })},
 HtmlService:{createHtmlOutput:html=>({html,setTitle(){return this},addMetaTag(){return this}})},
 Session:{getActiveUser:()=>({getEmail:()=>active}),getTemporaryActiveUserKey:()=>'visitor',getEffectiveUser:()=>user},
 Utilities:{getUuid:randomUUID,formatDate:()=>new Date().toISOString(),DigestAlgorithm:{SHA_256:'sha256'},
  base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>Buffer.from(s,'base64'),
  computeDigest:(a,b)=>[...createHash(a).update(b).digest()],newBlob:(b,mime,name)=>({mime,name,getBytes:()=>Buffer.from(b)})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},
 ScriptApp:{getProjectTriggers:()=>trigger?[{getHandlerFunction:()=>'review_'}]:[],
  newTrigger:()=>({timeBased:()=>({everyMinutes:()=>({create:()=>++trigger})})})},
 PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...props}),getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},
 LockService:{getScriptLock:()=>({tryLock(){if(locked)return false;locked=true;return true;},releaseLock(){locked=false;}})},
 SpreadsheetApp:{flush(){},openById:id=>{assert.equal(id,sheetID);return {getSheetByName:n=>{assert.equal(n,'All Details');return sheet;}}}},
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
assert.deepEqual(publicFns,['doGet','doPost','getChallenge','getPayment','lookup','organizerDesk','register','submitReceipt']);
const ok=r=>{assert.equal(r.ok,true,r.error);return r.data};
const no=r=>assert.equal(r.ok,false);
assert.equal(ok(core.getChallenge()).mode,'CLOSED');
core.setup_();core.setup_();assert.equal(trigger,1);
function input(size){
  const {id}=ok(core.getChallenge());
  return {size,challenge:id,answer:cache.get('check:'+id),code:core.token_(),consent:true,
    name:'Leader '+size,email:'leader'+size+'@example.invalid',mobile:'981234567'+size,
    track:core.VX.tracks[0],team:'Team '+size,college:'College',
    members:Array.from({length:size-1},(_,i)=>({name:'Teammate '+i,email:'m'+size+i+'@example.invalid',
      college:'Sample College'}))};
}
const team=input(3);
for(const [key,value] of Object.entries({name:'=TEXT()',email:'abc',college:'x|y'})){
  assert.throws(()=>core.validate_({...team,members:[{...team.members[0],[key]:value},team.members[1]]}));
}
assert.throws(()=>core.validate_({...team,mobile:'123'}));
assert.throws(()=>core.validate_({...team,email:team.members[0].email}));
function readOtp(){
  const msg=mails.pop();assert(msg);const otp=msg.body.match(/\b\d{6}\b/)[0];
  assert(!msg.subject.includes(otp));return otp;
}
function authorize(input){
  const {request}=ok(core.sendOtp_(input));
  return {...input,request,otp:readOtp()};
}
const entries=[];
for(let n=1;n<=4;n++){
  const p=authorize(input(n)),r=ok(core.register({...p,fee:1,status:'Confirmed',total:1}));
  no(core.lookup(p.code));no(core.lookup(r.id));
  p.code=r.session;
  assert.equal(r.id,String(1000+n));assert.equal(rows[n-1].length,28);
  assert.equal(r.total,300*n);assert.equal(r.status,'Awaiting payment');assert.equal(r.id,ok(core.lookup(p.code)).id);
  assert(!JSON.stringify(r).includes(p.email));assert(!JSON.stringify(rows).includes(p.code));
  p.members.forEach((m,i)=>assert.deepEqual(rows[n-1].slice(C.member+3*i,C.member+3*i+3),[m.name,m.email,m.college]));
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
assert.equal(files[0].name,upload.utr+(files[0].mime==='image/png'?'.png':'.jpg'));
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
props.MODE='LIVE';quota=100;
const next=ok(post('getChallenge'));
assert.equal(next.mode,'LIVE');assert.equal(next.fee,300);
const data={...team,size:1,members:[],mobile:'9967771212',email:'sample@example.invalid',team:'',
  challenge:next.id,answer:cache.get('check:'+browser+next.id),code:core.token_()};
no(post('register',data,{browser:core.token_()}));
assert.equal(next.emailOtp,true);
no(post('register',data));
const sent=ok(post('sendOtp',data));assert.deepEqual(Object.keys(sent),['request']);
data.request=sent.request;data.otp=readOtp();
no(post('sendOtp',data)); // visual challenge is single use
no(post('register',data,{browser:core.token_()}));
no(post('register',{...data,email:'different@example.invalid'}));
no(post('register',{...data,otp:'abcdef'}));
const record=ok(post('register',data));
no(post('register',data));
assert.equal(record.total,300);
no(post('lookup',data.code));
data.code=record.session;
const {session,...publicRecord}=record;
assert.deepEqual(ok(post('lookup',data.code)),publicRecord);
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
const req=()=>core.doGet({parameter:{view:'admin'}}).html;
active='';assert.match(req(),/Organizer access required/);
active='other@example.invalid';assert.match(req(),/Organizer access required/);
active=user.getEmail();
const dashboard=req();
const ticket=dashboard.match(/const ticket='([0-9a-f]{32})'/)[1];
assert(!dashboard.includes(data.email));
const list=ok(core.organizerDesk(ticket));
assert.equal(list.items.length,5);assert(!JSON.stringify(list).includes(a.code));
no(core.organizerDesk('invalid'));no(post('organizerDesk',ticket));
active='';no(core.organizerDesk(ticket));active=user.getEmail();
shared=true;no(core.organizerDesk(ticket));shared=false;
const match={id:record.id,checked:true,amount:300,utr:proof.utr};
for(const change of [{checked:false},{amount:200},{id:'VX-unknown'},{utr:upload.utr}])
  no(core.organizerDesk(ticket,{...match,...change}));
assert(!rows[4][C.confirm]);assert(ok(core.organizerDesk(ticket,match)).accepted);
no(core.organizerDesk(ticket,match));assert.equal(rows[4][C.status],'Confirmed');assert.equal(rows[4][C.mail],'Sent');const sentCount=mails.length;
core.review_();assert.equal(mails.length,sentCount);assert.equal(rows[4][C.status],'Confirmed');assert.equal(rows[4][C.mail],'Sent');
no(core.organizerDesk(ticket,match));cache.delete('desk:'+ticket);no(core.organizerDesk(ticket));
function issue(email){
  const c=ok(post('getChallenge'));
  return {...data,email,challenge:c.id,answer:cache.get('check:'+browser+c.id)};
}
cache.delete('otp:'+browser);
cache.delete('registration:'+browser); // fresh throttle window
const sample=issue('limit@example.invalid');
const ref=ok(post('sendOtp',sample)).request;
const actual=readOtp(),wrong=actual==='123456'?'000000':'123456';
for(let i=0;i<5;i++)no(post('register',{...sample,request:ref,otp:wrong},{browser}));
assert(!cache.has('otp:'+core.sha_(sample.email)));
no(post('sendOtp',issue(sample.email)));
const other=issue('timeout@example.invalid');
const id2=ok(post('sendOtp',other)).request;
const k='otp:'+core.sha_(other.email), state=JSON.parse(cache.get(k));
assert.equal(state.request,id2);state.until=Date.now()-1;cache.set(k,JSON.stringify(state));
assert.throws(()=>core.consumeOtp_({request:id2,otp:readOtp()},other.email));
quota=0;no(post('sendOtp',issue('quota@example.invalid')));
assert.equal(rows.length,5);
assert(!locked);
console.log('OTP, expiry, lockout, owner-only dashboard, payment match and replay tests passed.');
console.log('Portal simulation passed: 1–4 participants, browser-bound sessions, consent, challenge, duplicates, sharing, QR pin, uploads, UTR, review, quota retry and deadline.');


// Exercise the actual embedded dashboard client with mock DOM and Apps Script RPC.
const elements=new Map(),screens=[];
function el(tag){
  return {tag,value:'',children:[],append(child){this.children.push(child)},replaceChildren(){this.children=[]},
    reset(){},showModal(){this.open=true},close(){this.open=false}};
}
const ui=vm.createContext({
 document:{getElementById(id){if(!elements.has(id))elements.set(id,el(id));return elements.get(id)},createElement:el},
 setTimeout(){}, FormData:class {get(k){return k==='amount'?'300':'012345678901'}has(){return true}},
 google:{script:{run:{withSuccessHandler(f){this.done=f;return this},withFailureHandler(){return this},
   organizerDesk(t,m){
     assert.equal(t,ticket);
     if(m){screens.push(m);this.done({ok:true,data:{queued:true}});return}
     const items=Array.from({length:20},(_,i)=>({id:'ID'+i,team:'Test '+i,lead:'Alex',college:'College',utr:'012345678901',
       proof:'https://drive.google.com/file/d/test',status:i===19?'Under review':'Confirmed',total:300,size:1}));
     this.done({ok:true,data:{items,quota:80,mode:'LIVE',time:'12:00'}});
   }}}}
});
vm.runInContext(dashboard.split('<script>')[1].split('</script>')[0],ui);
const get=k=>elements.get(k);
assert.equal(get('rows').children.length,15);
get('next').onclick();assert.equal(get('rows').children.length,5);
get('filter').value='Under review';get('filter').onchange();assert.equal(get('rows').children.length,1);
get('rows').children[0].children[4].children[0].onclick();
assert.equal(get('detail').open,true);assert.equal(get('match').hidden,false);
get('match').onsubmit({preventDefault(){},target:null});
assert.equal(screens[0].id,'ID19');assert.equal(screens[0].amount,300);assert.equal(get('detail').open,false);
console.log('Dashboard rendering, filtering, pagination and review submission passed.');

// Returning teams use a purpose-specific email OTP, including when intake is closed.
cache.clear();
quota=70;
const delivery=(email)=>{
  const c=ok(post('getStatusChallenge'));
  assert(c.image);
  return {email,challenge:c.id,answer:cache.get('check:'+browser+c.id)};
};
function signin(email){
  const challenge=delivery(email);
  const result=ok(post('sendStatusOtp',challenge));
  assert.deepEqual(Object.keys(result),['request']);
  assert.equal(mails.at(-1).to,email.toLowerCase());
  assert(mails.at(-1).subject.includes('status'));
  return {email,request:result.request,otp:readOtp()};
}
const before=JSON.stringify(rows);
const lastCount=mails.length;
for(const email of [b.members[0].email,'missing@example.invalid']){
  assert.deepEqual(Object.keys(ok(post('sendStatusOtp',delivery(email)))),['request']);
  assert.equal(mails.length,lastCount);
}
const login=signin(b.email.toUpperCase());
no(post('sendStatusOtp',delivery(b.email)));
no(post('verifyStatusOtp',login,{browser:core.token_()}));
no(post('verifyStatusOtp',{...login,email:a.email}));
no(post('verifyStatusOtp',{...login,otp:'00000'}));
no(post('register',{...b,...login})); // status OTP cannot authorize a signup
const resumed=ok(post('verifyStatusOtp',login));
assert.match(resumed.session,/^s\.[0-9a-f]{32}$/);
assert.equal(resumed.id,rows[1][C.id]);
assert.equal(resumed.total,600);
assert(!JSON.stringify(resumed).includes(b.email));
assert(!JSON.stringify(resumed).includes(b.code));
assert(!JSON.stringify(rows).includes(resumed.session));
no(post('verifyStatusOtp',login));
no(post('lookup',resumed.session,{browser:core.token_()}));
assert.equal(ok(post('lookup',resumed.session)).id,resumed.id);
no(post('lookup',b.code));
assert.equal(ok(post('getPayment',resumed.session)).total,600);
assert.equal(before,JSON.stringify(rows));
rows[1][C.email]='changed@example.invalid';no(post('lookup',resumed.session));rows[1][C.email]=b.email;
ok(post('endSession',resumed.session));
no(post('lookup',resumed.session));no(post('getPayment',resumed.session));
no(post('lookup',b.code));
cache.clear();
props.MODE='CLOSED';
const closed=ok(post('verifyStatusOtp',signin(a.email)));
assert.equal(closed.status,'Confirmed');
assert.equal(closed.mode,'CLOSED');
no(post('getPayment',closed.session));
const closedWaiting=ok(post('verifyStatusOtp',signin(b.email)));
no(post('getPayment',closedWaiting.session));
no(post('submitReceipt',{...proof,code:closedWaiting.session}));
const sk=core.sessionKey_(closed.session),expired=JSON.parse(cache.get(sk));
expired.until=Date.now()-1;cache.set(sk,JSON.stringify(expired));no(post('lookup',closed.session));
assert.equal(before,JSON.stringify(rows));
cache.clear();
props.MODE='LIVE';
const freshSignup=issue('newlead@example.invalid');
const requested=ok(post('sendOtp',freshSignup));
const signup={...freshSignup,code:undefined,sessionOnly:true,mobile:'9970077100',request:requested.request,otp:readOtp()};
no(post('verifyStatusOtp',signup)); // registration OTP cannot log into a team
const added=ok(post('register',signup));
assert.match(added.session,/^s\.[0-9a-f]{32}$/);
assert.equal(ok(post('lookup',added.session)).id,added.id);
ok(post('endSession',added.session));
const returned=ok(post('verifyStatusOtp',signin(signup.email)));
assert.equal(returned.id,added.id);
const newQr=ok(post('getPayment',returned.session));
const pic=Buffer.from(bytes);pic[40]^=2;
const latest={code:returned.session,pin:newQr.pin,utr:'123123123123',image:pic.toString('base64')};
assert.equal(ok(post('submitReceipt',latest)).status,'Under review');
assert.equal(ok(post('lookup',returned.session)).status,'Under review');
no(post('getPayment',returned.session));
assert.equal(rows.length,6);
cache.clear();
const obsolete=signin(a.email);
cache.delete('statusWait:'+core.sha_(a.email));
const newest=signin(a.email);
no(post('verifyStatusOtp',obsolete));
ok(post('verifyStatusOtp',newest));
const blocked=signin(b.email);
for(let i=0;i<5;i++)no(post('verifyStatusOtp',{...blocked,otp:'bad'}));
no(post('verifyStatusOtp',blocked));
assert(!locked);
console.log('Returning lead email, status-only OTP, old code rejection, new registration, session expiry, sign out, receipt resume and closed intake passed.');


const removed=core.token_();

no(post('lookup',removed));no(post('getPayment',removed));no(post('submitReceipt',{...proof,code:removed}));
rows[3][C.team]='R&D';
const pass=core.entryPass_(rows[3]);
assert.equal(pass.to,entries[3].email);
assert.match(pass.htmlBody,/R&amp;D/);
assert.match(pass.htmlBody,/ENTRY PASS/);
assert.match(pass.htmlBody,/1004/);
assert.match(pass.htmlBody,/₹1200/);
for(const p of [entries[3],...entries[3].members]){
  assert(pass.htmlBody.includes(p.name)&&pass.body.includes(p.college));
  assert(!pass.htmlBody.includes(p.email));
}
assert(mails.some(m=>m.htmlBody?.includes('ENTRY PASS')&&m.htmlBody.includes('1001')&&!m.body.includes(upload.utr)));
console.log('Four-digit IDs, removed codes, UTR filename, entry pass, teammates and immediate mail passed.');
