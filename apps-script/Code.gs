// VISTARAX • Standalone Google Apps Script. Use the assembled private installer.
// No participant API receives Drive IDs, record lists or reviewer permissions.
const VX = {
  sheet: '__SHEET__', folder: '__FOLDER__', fee: 300,
  headers: ["Registration ID","Payment status","People","Fee (₹)","Submitted UTR","Receipt","Bank UTR","Credit (₹)","Confirm ID","Pass email","Registered (IST)","Lead name","Lead email","Lead mobile","Lead college","Track","Team name","Member 2","Email 2","College 2","Member 3","Email 3","College 3","Member 4","Email 4","College 4","Receipt digest","Verified (IST)"],
  tracks: ["Artificial Intelligence","Web & App Development","Cybersecurity","FinTech & Smart Payments","Healthcare Technology","Sustainable Innovation","Open Innovation"]
};
const C = {id:0,status:1,size:2,due:3,utr:4,proof:5,bank:6,amount:7,confirm:8,
  mail:9,time:10,name:11,email:12,mobile:13,college:14,
  track:15,team:16,member:17,payment:26,verified:27};

function json_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e) {
  if(e && e.parameter && e.parameter.view==='admin')return adminPage_();
  return json_({service:'VISTARAX 2K26',version:1});
}
// The public web app executes as its owner. Never dispatch a caller-supplied
// function name. In particular, configuration and bank review stay private.
let browserId_='';
function doPost(e) {
  let out={ok:false,error:'Invalid registration request.'};
  try {
    if(!e || !e.postData || e.postData.length>2160000 ||
       !/^text\/plain(?:;|$)/i.test(e.postData.type)) return json_(out);
    const msg=JSON.parse(e.postData.contents);
    if(msg.version!==1 || typeof msg.browser!=='string' || !/^[a-f0-9]{32}$/.test(msg.browser))return json_(out);
    browserId_=msg.browser;
    switch(msg.action) {
      case 'getChallenge': out=getChallenge(); break;
      case 'getStatusChallenge': out=getChallenge(true); break;
      case 'sendOtp': out=sendOtp_(msg.data); break;
      case 'sendStatusOtp': out=sendOtp_(msg.data,true); break;
      case 'verifyStatusOtp': out=verifyStatusOtp_(msg.data); break;
      case 'endSession': out=endSession_(msg.data); break;
      case 'register': out=register(msg.data); break;
      case 'lookup': out=lookup(msg.data); break;
      case 'getPayment': out=getPayment(msg.data); break;
      case 'submitReceipt': out=submitReceipt(msg.data); break;
    }
  } catch (e) { /* Do not return internal errors or request data. */ }
  return json_(out);
}

function private_(resource) {
  const owner = Session.getEffectiveUser().getEmail();
  if (!owner || resource.isTrashed() || resource.getSharingAccess() !== DriveApp.Access.PRIVATE ||
      resource.getEditors().concat(resource.getViewers()).some(u=>u.getEmail()!==owner) ||
      resource.getOwner().getEmail() !== owner) {
    throw new Error('Check owner-only sharing on event storage.');
  }
  return resource;
}
function desk_() {
  private_(DriveApp.getFileById(VX.sheet));
  const sh = SpreadsheetApp.openById(VX.sheet).getSheetByName('All Details');
  if (!sh || JSON.stringify(sh.getRange('A1:AB1').getValues()[0]) !== JSON.stringify(VX.headers))
    throw new Error('Check the registration columns.');
  return sh;
}
function setup_() {
  const sh = desk_();
  private_(DriveApp.getFolderById(VX.folder));
  sh.setFrozenRows(1);
  sh.setFrozenColumns(2);
  sh.getRange('G2:G').setNumberFormat('@');
  sh.getRange('I2:I').setNumberFormat('@');
  sh.getRange('H2:H').setNumberFormat('0');
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('MODE')) props.setProperty('MODE','PRE_REGISTER');
  if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='review_'))
    ScriptApp.newTrigger('review_').timeBased().everyMinutes(5).create();
  console.log('Ready. Payment mode: ' + props.getProperty('MODE'));
}
function sha_(value) {
  const bytes = typeof value === 'string' ? Utilities.newBlob(value).getBytes() : value;
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(x=>('0'+(x & 255).toString(16)).slice(-2)).join('');
}
function now_() { return Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy-MM-dd HH:mm:ss'); }
function token_() {return Utilities.getUuid().replace(/-/g,'');}
function reject_(message) {throw {publicMessage:message};}
function safe_(fn) {
  try {return {ok:true, data:fn()};}
  catch(e) {return {ok:false,error:e && e.publicMessage || 'Service unavailable. Contact Tech Titans. Do not pay again.'};}
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) reject_('Busy. Please wait and try again.');
  try {return fn();} finally {try {SpreadsheetApp.flush();} finally {lock.releaseLock();}}
}
function rows_(sheet) {
  const n=sheet.getLastRow()-1;
  return n>0 ? sheet.getRange(2,1,n,VX.headers.length).getValues() : [];
}
function throttle_(action,limit) {
  const cache=CacheService.getScriptCache();
  const k=action+':'+browserId_;
  const n=Number(cache.get(k)||0);
  if(n>=limit) reject_('Too many attempts. Try again in five minutes.');
  const group='event:'+action+':'+Math.floor(Date.now()/300000);
  const used=Number(cache.get(group)||0);
  if(used>=limit*40)reject_('High demand. Please try again in a few minutes.');
  cache.put(group,String(used+1),305);
  cache.put(k,String(n+1),300);
}
function mode_() {
  const p=PropertiesService.getScriptProperties().getProperties();
  if (p.DEADLINE && !(Date.parse(p.DEADLINE)>Date.now())) return 'CLOSED';
  return ['LIVE','PRE_REGISTER'].includes(p.MODE) ? p.MODE : 'CLOSED';
}
function qr_(p) {
  if(!/^[a-zA-Z0-9._-]{2,100}@[a-zA-Z0-9.-]{2,50}$/.test(p.UPI_ID||'') ||
     !/^[a-zA-Z0-9 .&()'-]{2,90}$/.test(p.RECEIVER||'') || !p.QR_FILE_ID)
    throw Error('Missing payee configuration');
  const file=private_(DriveApp.getFileById(p.QR_FILE_ID));
  if(file.getSize()>500000) throw Error('QR image too large');
  const data=file.getBlob().getBytes();
  // Only the organizer's pinned QR may use the original WebP file.
  const webp=data.length>40 && [82,73,70,70,87,69,66,80].every((b,i)=>data[i<4?i:i+4]===b);
  const mime=webp?'image/webp':imageType_(data);
  return {pin:sha_(JSON.stringify([p.UPI_ID,p.RECEIVER,sha_(data),VX.fee])),
    image:'data:'+mime+';base64,'+Utilities.base64Encode(data), vpa:p.UPI_ID,name:p.RECEIVER};
}
function paymentWindow_(p) {
  return p.DEADLINE ? Date.parse(p.DEADLINE)>Date.now() : p.UNTIL_CLOSED==='YES';
}
// Only run from the private editor after independently scanning and verifying the recipient.
function pinVerifiedPayment_() {
  const props=PropertiesService.getScriptProperties();
  const p=props.getProperties();
  if(p.MODE!=='CLOSED' || !paymentWindow_(p)) throw Error('Close intake and configure the payment window first.');
  const qr=qr_(p);
  if(p.APPROVED_PIN && p.APPROVED_PIN!==qr.pin) throw Error('Existing payment pin differs. Investigate before changing it.');
  props.setProperty('APPROVED_PIN',qr.pin);
}
function approvedQr_() {
  const p=PropertiesService.getScriptProperties().getProperties();
  if(mode_()!=='LIVE' || !p.APPROVED_PIN || !paymentWindow_(p)) reject_('Payments are closed.');
  const qr=qr_(p);
  if(qr.pin!==p.APPROVED_PIN) reject_('Payment details changed. Do not pay. Contact Tech Titans.');
  private_(DriveApp.getFolderById(VX.folder));
  return qr;
}

// One-use visual check. The public browser ID is a throttling hint, never authorization.
function getChallenge(forStatus) {
  return safe_(()=>{
    throttle_('challenge',20);
    const mode=mode_();
    if(mode==='CLOSED' && !forStatus) return {mode};
    const id=token_();
    const answer=String(Math.floor(10000+Math.random()*90000));
    const bars=['M4 4h16','M21 6v13','M21 23v13','M4 38h16','M3 23v13','M3 6v13','M4 21h16'];
    const patterns=[63,6,91,79,102,109,125,7,127,111];
    const paths=answer.split('').map((n,i)=>{
      const d=bars.filter((_,j)=>patterns[Number(n)]&(1<<j)).join(' ');
      return '<path transform="translate('+(12+i*36)+' '+(7+Math.random()*8)+') rotate('+(Math.random()*14-7)+' 12 21)" d="'+d+'"/>';
    }).join('');
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="192" height="64"><rect width="100%" height="100%" fill="#fff"/><g stroke="#35115b" stroke-width="4">'+paths+'</g></svg>';
    CacheService.getScriptCache().put('check:'+browserId_+id,answer,600);
    return {mode,id,emailOtp:true,tracks:VX.tracks,fee:VX.fee,image:'data:image/svg+xml;base64,'+Utilities.base64Encode(svg)};
  });
}
function check_(p) {
  const cache=CacheService.getScriptCache();
  if(!/^[a-f0-9]{32}$/.test(p.challenge)) reject_('Refresh the verification code.');
  const key='check:'+browserId_+p.challenge;
  const answer=cache.get(key);
  cache.remove(key);
  if(!answer || p.answer!==answer) reject_('Verification code incorrect or expired. Try the new one.');
}
function field_(s,n) {
  if(typeof s!=='string'||s.trim().length<2||s.length>n||/^[=+@'\-]/.test(s.trim())||
    /[<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s)) reject_('Check the text fields and remove special characters at the start.');
  return s.trim();
}
function email_(v) {
  const e=field_(v,140).toLowerCase();
  if(!/^[a-z0-9][a-z0-9._%+'-]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(e)) reject_('Check each email address.');
  return e;
}
function participant_(p) {
  return {name:field_(p.name,90),college:field_(p.college,140),email:email_(p.email)};
}
function validate_(p) {
  if(p.consent!==true||!VX.tracks.includes(p.track)||!Number.isInteger(p.size)||p.size<1||p.size>4||
     !Array.isArray(p.members)||p.members.length!==p.size-1) reject_('Check your team size, track and consent.');
  if(typeof p.mobile!=='string'||!/^[6-9][0-9]{9}$/.test(p.mobile))reject_('Enter a 10-digit Indian mobile number for the lead.');
  const lead=participant_(p),people=p.members.map(participant_);
  const emails=[lead.email,...people.map(m=>m.email)];
  if(new Set(emails).size!==p.size) reject_('Use one distinct email per participant.');
  const members=people.flatMap(m=>[m.name,m.email,m.college]);
  while(members.length<9)members.push('');
  return {...lead,emails,team:p.size===1?'':field_(p.team,70),members,lead:lead.email};
}
function roster_(r) {
  const people=[{name:String(r[C.name]),college:String(r[C.college])}];
  for(let j=C.member;j<C.payment;j+=3){
    if(r[j])people.push({name:String(r[j]),college:String(r[j+2]||'')});
  }
  return people;
}
function status_(r) {
  return {id:String(r[C.id]),status:r[C.status],total:r[C.due],size:r[C.size],mode:mode_()};
}
function checkFee_(r) {
  if(![1,2,3,4].includes(r[C.size])||r[C.due]!==r[C.size]*VX.fee) reject_('Fee mismatch. Contact Tech Titans.');
}
// Sessions expire in 30 minutes and are tied to this browser and lead.
function binding_(r) {
  return sha_(JSON.stringify([String(r[C.id]),r[C.time],r[C.email]]));
}
function sessionKey_(secret) {
  return 'resume:'+sha_(browserId_+':'+secret);
}
function startSession_(r) {
  checkFee_(r);
  const session='s.'+token_();
  CacheService.getScriptCache().put(sessionKey_(session),
    JSON.stringify({id:String(r[C.id]),binding:binding_(r),until:Date.now()+1800000}),1800);
  return {...status_(r),session};
}
function endSession_(secret) {
  return safe_(()=>{
    if(typeof secret==='string'&&/^s\.[a-f0-9]{32}$/.test(secret))
      CacheService.getScriptCache().remove(sessionKey_(secret));
    return {ended:true};
  });
}
function find_(sheet,secret) {
  const expired='Select Check status and verify the team lead’s email again. If you paid, do not pay twice.';
  if(typeof secret!=='string'||!/^s\.[a-f0-9]{32}$/.test(secret))reject_(expired);
  const s=JSON.parse(CacheService.getScriptCache().get(sessionKey_(secret))||'null');
  if(!s||!(s.until>Date.now()))reject_(expired);
  const rows=rows_(sheet),i=rows.findIndex(r=>String(r[C.id])===s.id&&binding_(r)===s.binding);
  if(i<0)reject_(expired);
  const r=rows[i];
  checkFee_(r);
  return {r,number:i+2,rows};
}
function register(p) {
  return safe_(()=>locked_(()=>{
    throttle_('registration',8);
    if(mode_()==='CLOSED') reject_('Registration is closed.');
    const v=validate_(p);
    consumeOtp_(p,v.lead);
    const sheet=desk_(),rows=rows_(sheet);
    let last=1000;
    for(const r of rows) {
      if(/^\d{4}$/.test(r[C.id]))last=Math.max(last,Number(r[C.id]));
      const emails=[r[C.email],r[C.member+1],r[C.member+4],r[C.member+7]];
      if(v.emails.some(e=>emails.includes(e))||p.mobile===String(r[C.mobile])||
         (v.team&&v.team.toLowerCase()===String(r[C.team]).toLowerCase()))
        reject_('An entry conflicts with an existing registration. Choose Check status with the team lead’s email or contact Tech Titans.');
    }
    if(last>=9999)reject_('Registration numbers are full. Please contact Tech Titans.');
    const id=String(last+1);
    const row=[id,'Awaiting payment',p.size,p.size*VX.fee,'','','','','','',now_(),v.name,v.lead,p.mobile,v.college,p.track,v.team,
      ...v.members,'',''];
    const i=rows.length+2;
    if(i>sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(),100);
    sheet.getRange(i,1).setNumberFormat('@');
    sheet.getRange(i,5,1,3).setNumberFormat('@');
    sheet.getRange(i,11,1,18).setNumberFormat('@');
    sheet.getRange(i,1,1,row.length).setValues([row]);
    return startSession_(row);
  }));
}
function lookup(code) {
  return safe_(()=>{
    throttle_('checkstatus',30);
    return status_(find_(desk_(),code).r);
  });
}
function getPayment(code) {
  return safe_(()=>{
    throttle_('pay',12);
    const {r}=find_(desk_(),code);
    if(r[C.status]!=='Awaiting payment') reject_('Check your status before paying.');
    return {...approvedQr_(),total:r[C.due]};
  });
}
function imageType_(b) {
  const is=(offset,arr)=>arr.every((n,i)=>(b[offset+i]&255)===n);
  if(b.length>40&&is(0,[137,80,78,71,13,10,26,10])&&is(12,[73,72,68,82])&&is(b.length-8,[73,69,78,68,174,66,96,130])) return 'image/png';
  if(b.length>40&&is(0,[255,216,255])&&is(b.length-2,[255,217])) return 'image/jpeg';
  reject_('Use a PNG or JPEG screenshot.');
}
function submitReceipt(p) {
  return safe_(()=>locked_(()=>{
    throttle_('upload',6);
    const sh=desk_(),{r,rows,number}=find_(sh,p.code);
    if(r[C.status]!=='Awaiting payment') return status_(r);
    const qr=approvedQr_();
    if(qr.pin!==p.pin) reject_('Payment details changed. Contact the organizer. Do not pay twice.');
    if(typeof p.utr!=='string'||!/^\d{12}$/.test(p.utr)||/^0+$/.test(p.utr)||rows.some(row=>String(row[C.utr])===p.utr))
      reject_('Check the 12-digit UTR. If already submitted, contact the organizer.');
    if(typeof p.image!=='string'||p.image.length>2097152||!/^[A-Za-z0-9+/]+={0,2}$/.test(p.image))
      reject_('Choose a smaller screenshot.');
    const bytes=Utilities.base64Decode(p.image), mime=imageType_(bytes),digest=sha_(bytes);
    if(rows.some(row=>String(row[C.payment]).endsWith(digest))) reject_('Receipt already submitted. Contact Tech Titans.');
    const folder=private_(DriveApp.getFolderById(VX.folder));
    const f=folder.createFile(Utilities.newBlob(bytes,mime,p.utr+(mime==='image/png'?'.png':'.jpg')));
    private_(f);
    const range=sh.getRange(number,1,1,VX.headers.length);
    if(range.getValues()[0][C.id]!==r[C.id]) reject_('Registration moved. Please review your status.');
    r[C.status]='Under review'; r[C.utr]=p.utr; r[C.proof]=f.getUrl();
    r[C.payment]=digest;
    r[C.bank]=r[C.amount]=r[C.confirm]=r[C.mail]='';
    range.setValues([r]);
    return status_(r);
  }));
}

function html_(s) {
  return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function entryPass_(r) {
  const people=roster_(r), id=String(r[C.id]);
  if(people.length!==r[C.size]||people.some(p=>!p.name||!p.college))throw Error('Incomplete roster');
  const title=String(r[C.team]||r[C.name]);
  const detail=String(r[C.track])+' · '+people.length+(people.length===1?' participant':' participants');
  const venue='Dhanalakshmi Srinivasan University · Samayapuram, Trichy';
  const instructions='Show this email at check-in. The team lead can also check registration status using their email.';
  const body=['VISTARAX 2K26  /  ENTRY PASS','Registration ID: '+id,title,detail,venue,
    'Payment verified · ₹'+r[C.due],'',...people.map((p,i)=>(i+1)+'. '+p.name+(i?'':' (Lead)')+' — '+p.college),
    '',instructions,'Tech Titans · techtitan@gmail.com · +91 97915 57351'].join('\n');
  const list=people.map((p,i)=>'<tr><td style="padding:12px 0;border-top:1px solid #dadde1;font-size:16px;overflow-wrap:anywhere"><b>'+
    html_(p.name)+'</b>'+(i?'':' <span style="color:#984016;font-size:12px"> / LEAD</span>')+
    '<br><span style="color:#545861;font-size:14px">'+html_(p.college)+'</span></td></tr>').join('');
  const htmlBody='<div style="background:#e8e9ec;padding:24px 10px;font:15px/1.5 Arial,sans-serif;color:#15171c">'+
    '<table role="presentation" align="center" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:white;border-radius:18px;overflow:hidden">'+
    '<tr><td style="padding:24px;background:#13151a;color:white;border-top:5px solid #ff6933">'+
    '<b style="font-size:19px">VISTARA<span style="color:#ff713f">X</span> 2K26</b> &nbsp; / &nbsp; ENTRY PASS'+
    '<div style="margin-top:22px;font-size:12px;letter-spacing:2px;color:#ccc">REGISTRATION ID</div>'+
    '<div style="font:bold 54px/1.2 monospace;letter-spacing:5px">'+html_(id)+'</div>'+
    '<div style="color:#91e8be">Payment verified &nbsp; · &nbsp; ₹'+html_(r[C.due])+'</div></td></tr>'+
    '<tr><td style="padding:22px 24px;overflow-wrap:anywhere"><b style="font-size:23px">'+html_(title)+'</b><br>'+html_(detail)+
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:18px">'+list+'</table></td></tr>'+
    '<tr><td style="padding:20px 24px;border-top:2px dashed #c9cbd0"><b>'+venue+'</b><p>'+instructions+'</p>'+
    '<small>TECH TITANS &nbsp; / &nbsp; <a href="mailto:techtitan@gmail.com" style="color:#904020">techtitan@gmail.com</a> · +91 97915 57351</small></td></tr></table></div>';
  return {to:email_(r[C.email]),subject:'VISTARAX 2K26 · Entry pass '+id+' · Payment verified',
    body,htmlBody,name:'Tech Titans',replyTo:'techtitan@gmail.com'};
}

// The dashboard processes just the matched team. The timer retries queued passes.
function review_() {
  return locked_(()=>processMatches_(desk_()));
}
function processMatches_(sh,onlyId) {
    const rows=rows_(sh);
    let quota=MailApp.getRemainingDailyQuota(), count=0;
    for(let i=0;i<rows.length&&count<8;i++){
      const r=rows[i],n=i+2;
      if(onlyId&&String(r[C.id])!==onlyId)continue;
      if(!['Under review','Confirmed'].includes(r[C.status])||!r[C.confirm]||
         r[C.mail]==='Sent'||['Sending','Check outbox'].includes(r[C.mail])) continue;
      if(!/^[1-9]\d{3}$/.test(r[C.id])||String(r[C.confirm])!==String(r[C.id])||
         !/^\d{12}$/.test(r[C.utr])||String(r[C.bank])!==String(r[C.utr])||
         ![1,2,3,4].includes(r[C.size])||r[C.amount]!==r[C.due]||r[C.amount]!==r[C.size]*VX.fee||
         !r[C.proof]||!r[C.payment]||rows.some((x,j)=>i!==j&&String(x[C.utr])===String(r[C.utr]))) continue;
      const range=sh.getRange(n,1,1,VX.headers.length);
      if(JSON.stringify(range.getValues()[0])!==JSON.stringify(r)||range.getFormulas()[0].some(Boolean))continue;
      let pass;
      try{pass=entryPass_(r);}catch(e){continue;}
      r[C.status]='Confirmed';
      r[C.verified]=r[C.verified]||now_();
      r[C.mail]=quota>0?'Sending':'Queued';
      range.setValues([r]);
      count++;
      if(quota<=0)continue;
      SpreadsheetApp.flush();
      try {
        MailApp.sendEmail(pass);
        quota--;
        sh.getRange(n,10).setValue('Sent');
      } catch(e) {
        sh.getRange(n,10).setValue('Check outbox');
      }
    }
}

// Public mail requests require a fresh visual challenge. The server is the
// only authority for new registrations, even with a cached or custom client.
function mailbox_(e) {
  const [user,domain]=e.split('@');
  return /^(gmail|googlemail)\.com$/.test(domain) ?
    user.split('+')[0].replace(/\./g,'')+'@gmail.com' : e;
}
function leadRecord_(email) {
  const rows=rows_(desk_()).filter(r=>String(r[C.email]).trim().toLowerCase()===email);
  return rows.length===1 && /^[1-9]\d{3}$/.test(rows[0][C.id]) ? rows[0] : null;
}
function sendOtp_(p,forStatus=false) {
  return safe_(()=>locked_(()=>{
    if(!forStatus&&mode_()==='CLOSED') reject_('Registration is closed.');
    if(!p || (!forStatus && p.consent!==true)) reject_('Consent is required.');
    throttle_('otp',4);
    check_(p);
    const email=email_(p.email), cache=CacheService.getScriptCache(), now=Date.now();
    const target=sha_(mailbox_(email)), key=(forStatus?'statusOtp:':'otp:')+target;
    const wait=(forStatus?'statusWait:':'wait:')+target;
    const bucket='delivery:'+target, global='delivery:window:'+Math.floor(now/300000);
    const n=Number(cache.get(bucket)||0), total=Number(cache.get(global)||0);
    if(cache.get(wait)) reject_('Please wait a minute before requesting another email code.');
    if(n>=4 || total>=40) reject_('Too many requests. Try again in 15 minutes.');
    if(MailApp.getRemainingDailyQuota()<=5)
      reject_('Email verification is temporarily unavailable. Please contact Tech Titans or try later.');
    const request=token_();
    const digits=String(parseInt(sha_(token_()+token_()).slice(0,12),16)%1000000).padStart(6,'0');
    const state={request,browser:browserId_,digest:sha_(request+email+digits),tries:0,until:now+600000};
    cache.put(bucket,String(n+1),900);
    cache.put(global,String(total+1),305);
    cache.put(wait,'1',60);
    // Do not disclose whether a team exists, or send to a teammate or an
    // unknown address. Only the single registered lead can resume the entry.
    if(forStatus) {
      const r=leadRecord_(email);
      state.binding=r?binding_(r):'';
    }
    cache.put(key,JSON.stringify(state),600);
    if(forStatus&&!state.binding)return {request};
    try {
      const purpose=forStatus?'status sign-in':'registration';
      MailApp.sendEmail({to:email,name:'Tech Titans',subject:forStatus?'VISTARAX 2K26 • Check your team status':'VISTARAX 2K26 • Verify your registration email',
        body:'Your VISTARAX '+purpose+' code is '+digits+'. It expires in 10 minutes.\n\nEnter this code only on the VISTARAX registration page in the same browser. Never share it. It does not confirm payment. If you did not request it, ignore this email.'});
    } catch(e) {
      if(forStatus)return {request};
      cache.remove(key);
      reject_('Email delivery failed. Check your address and try again after one minute.');
    }
    return {request};
  }));
}
function consumeOtp_(p,email,forStatus=false) {
  const cache=CacheService.getScriptCache(), key=(forStatus?'statusOtp:':'otp:')+sha_(mailbox_(email));
  const state=JSON.parse(cache.get(key)||'null');
  if(!state || state.until<=Date.now() || !state.request || state.request!==p.request ||
     state.browser!==browserId_) reject_('Request a new email code in this browser.');
  // Remove first so a failed cache write cannot extend the attempt limit.
  cache.remove(key);
  if(typeof p.otp!=='string'||!/^\d{6}$/.test(p.otp)||sha_(state.request+email+p.otp)!==state.digest) {
    if(++state.tries>=5) reject_('Attempt limit reached. Request a new email code.');
    cache.put(key,JSON.stringify(state),Math.max(1,Math.ceil((state.until-Date.now())/1000)));
    reject_('Incorrect email code. '+(5-state.tries)+' attempts left.');
  }
  return state;
}
function verifyStatusOtp_(p) {
  return safe_(()=>locked_(()=>{
    throttle_('verifyStatus',12);
    const email=email_(p.email);
    const state=consumeOtp_(p,email,true);
    const r=leadRecord_(email);
    if(!r||!state.binding||binding_(r)!==state.binding)
      reject_('Unable to verify this entry. Contact Tech Titans.');
    return startSession_(r);
  }));
}

// Only serve the dashboard to the authenticated spreadsheet owner. Never use
// the effective identity alone, since anonymous requests run as the deployer.
function owner_() {
  const active=Session.getActiveUser().getEmail();
  if(!active || active!==Session.getEffectiveUser().getEmail()) reject_('Organizer access required.');
  return desk_(); // checks the actual file owner and sharing settings too
}
function adminPage_() {
  try {
    owner_();
    const ticket=token_();
    CacheService.getScriptCache().put('desk:'+ticket,'1',1800);
    const html=/*ADMIN_HTML*/'';
    return HtmlService.createHtmlOutput(html.replace('__TICKET__',ticket))
      .setTitle('VISTARAX • Organizer desk').addMetaTag('viewport','width=device-width, initial-scale=1');
  } catch(e) {
    return HtmlService.createHtmlOutput('<h2>Organizer access required</h2><p>Open this link with the Google account that owns the private registration sheet.</p>');
  }
}
// Calls from the owner HTML use google.script.run. No HTTP action dispatches here.
function organizerDesk(ticket,match) {
  return safe_(()=>{
    if(typeof ticket!=='string'||!/^[a-f0-9]{32}$/.test(ticket)||
       CacheService.getScriptCache().get('desk:'+ticket)!=='1') reject_('Session expired. Reload the dashboard.');
    const sh=owner_();
    if(match) return locked_(()=>{
      const rows=rows_(sh), i=rows.findIndex(row=>String(row[C.id])===match.id);
      if(i<0 || !/^[1-9]\d{3}$/.test(match.id) || match.checked!==true)
        reject_('Select a registration and verify the bank credit.');
      const r=rows[i], range=sh.getRange(i+2,1,1,VX.headers.length);
      if(r[C.status]!=='Under review'||!r[C.payment]||!r[C.proof]||r[C.confirm]||r[C.bank]||r[C.amount]||
         r[C.mail]||range.getFormulas()[0].some(Boolean)||
         JSON.stringify(range.getValues()[0])!==JSON.stringify(r)) reject_('Record changed or already reviewed. Refresh the dashboard.');
      if(typeof match.utr!=='string'||!/^\d{12}$/.test(match.utr)||/^0+$/.test(match.utr)||
         match.utr!==String(r[C.utr])||![1,2,3,4].includes(r[C.size])||
         match.amount!==r[C.due]||match.amount!==VX.fee*r[C.size]||
         rows.some((x,j)=>j!==i&&(String(x[C.utr])===match.utr||String(x[C.bank])===match.utr||String(x[C.id])===match.id)))
        reject_('Bank reference or amount does not match a unique pending payment.');
      sh.getRange(i+2,7).setNumberFormat('@');
      sh.getRange(i+2,7,1,3).setValues([[match.utr,match.amount,match.id]]);
      SpreadsheetApp.flush();
      processMatches_(sh,match.id);
      return {accepted:true};
    });
    const items=rows_(sh).filter(r=>r[C.id]).map(r=>({
      id:String(r[C.id]),team:String(r[C.team]||r[C.name]),lead:String(r[C.name]),college:String(r[C.college]),
      size:Number(r[C.size]),total:Number(r[C.due]),status:String(r[C.status]),utr:String(r[C.utr]),
      roster:roster_(r),mail:String(r[C.mail]),queued:!!r[C.confirm],time:String(r[C.time]),track:String(r[C.track]),
      proof:/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)[a-zA-Z0-9_-]+/.test(String(r[C.proof]))?String(r[C.proof]):''
    }));
    return {items,mode:mode_(),quota:MailApp.getRemainingDailyQuota(),time:now_()};
  });
}
