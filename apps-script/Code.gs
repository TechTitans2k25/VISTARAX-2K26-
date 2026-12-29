// VISTARAX • Standalone Google Apps Script. Use the assembled private installer.
// No participant API receives Drive IDs, record lists or reviewer permissions.
const VX = {
  sheet: '__SHEET__', folder: '__FOLDER__', fee: 300,
  headers: ["Registration ID","Status","People","Fee (₹)","Submitted UTR","Receipt","Bank UTR","Credit (₹)","Confirm ID","Email status","Registered (IST)","Lead name","Lead email","Mobile","College","Department","Study year","Track","Team","Member 2","Member 3","Member 4","Access hash","Payment record","Verified (IST)"],
  tracks: ["Artificial Intelligence","Web & App Development","Cybersecurity","FinTech & Smart Payments","Healthcare Technology","Sustainable Innovation","Open Innovation"],
  years: ['1st year','2nd year','3rd year','4th year','5th year','Postgraduate','Other']
};
const C = {id:0,status:1,size:2,due:3,utr:4,proof:5,bank:6,amount:7,confirm:8,
  mail:9,time:10,name:11,email:12,mobile:13,college:14,dept:15,year:16,
  track:17,team:18,member:19,key:22,payment:23,verified:24};

function json_(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() {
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
  const sh = SpreadsheetApp.openById(VX.sheet).getSheetByName('Website');
  if (!sh || JSON.stringify(sh.getRange('B5:Z5').getValues()[0]) !== JSON.stringify(VX.headers))
    throw new Error('Check the registration columns.');
  return sh;
}
function setup_() {
  const sh = desk_();
  private_(DriveApp.getFolderById(VX.folder));
  sh.setFrozenRows(5);
  sh.setFrozenColumns(2);
  sh.getRange('H6:H').setNumberFormat('@');
  sh.getRange('J6:J').setNumberFormat('@');
  sh.getRange('I6:I').setNumberFormat('0');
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
  catch(e) {return {ok:false,error:e && e.publicMessage || 'Service unavailable. Keep your code and contact Tech Titans. Do not pay again.'};}
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) reject_('Busy. Please wait and try again.');
  try {return fn();} finally {try {SpreadsheetApp.flush();} finally {lock.releaseLock();}}
}
function rows_(sheet) {
  const n=sheet.getLastRow()-5;
  return n>0 ? sheet.getRange(6,2,n,VX.headers.length).getValues() : [];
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
function getChallenge() {
  return safe_(()=>{
    throttle_('challenge',20);
    const mode=mode_();
    if(mode==='CLOSED') return {mode};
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
    return {mode,id,tracks:VX.tracks,fee:VX.fee,image:'data:image/svg+xml;base64,'+Utilities.base64Encode(svg)};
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
  if(!p || typeof p.mobile!=='string'||!(/^[6-9][0-9]{9}$/).test(p.mobile))
    reject_('Enter a 10-digit Indian mobile number for each participant.');
  if(!VX.years.includes(p.year)) reject_('Choose a study year for every participant.');
  return {name:field_(p.name,90),year:p.year,dept:field_(p.dept,80),college:field_(p.college,140),
    mobile:p.mobile,email:email_(p.email)};
}
function validate_(p) {
  if(p.consent!==true||!VX.tracks.includes(p.track)||!Number.isInteger(p.size)||p.size<1||p.size>4||
     !Array.isArray(p.members)||p.members.length!==p.size-1) reject_('Check your team size, track and consent.');
  const lead=participant_(p),people=p.members.map(participant_);
  const emails=[lead.email,...people.map(m=>m.email)];
  const mobiles=[lead.mobile,...people.map(m=>m.mobile)];
  const team=p.size===1?'':field_(p.team,70);
  // The private Participants tab splits the same six fields in this order.
  const members=people.map(m=>[m.name,m.year,m.dept,m.college,m.mobile,m.email].join(' | '));
  if(new Set(emails).size!==p.size) reject_('Use one distinct email per participant.');
  if(new Set(mobiles).size!==p.size) reject_('Use one distinct phone number per participant.');
  return {...lead,emails,mobiles,team,members,lead:lead.email};
}
function status_(r) {
  return {id:r[C.id],status:r[C.status],total:r[C.due],size:r[C.size],mode:mode_()};
}
function find_(sheet,secret) {
  if(typeof secret!=='string'||!/^[a-f0-9]{32}$/.test(secret)) reject_('Check your private code.');
  const hash=sha_(secret),rows=rows_(sheet),i=rows.findIndex(r=>r[C.key]===hash);
  if(i<0) reject_('Check your private code.');
  const r=rows[i];
  if(![1,2,3,4].includes(r[C.size])||r[C.due]!==r[C.size]*VX.fee) reject_('Fee mismatch. Contact Tech Titans.');
  return {r,number:i+6,rows};
}
function register(p) {
  return safe_(()=>locked_(()=>{
    throttle_('registration',8);
    if(mode_()==='CLOSED') reject_('Registration is closed.');
    check_(p);
    const v=validate_(p);
    if(typeof p.code!=='string'||!/^[a-f0-9]{32}$/.test(p.code)) reject_('Refresh the page for a private code.');
    const sheet=desk_(), rows=rows_(sheet), key=sha_(p.code);
    for(const r of rows) {
      const people=r.slice(C.member,C.key).filter(Boolean).map(m=>String(m).split(' | '));
      const emails=[r[C.email],...people.map(fields=>fields[fields.length-1])];
      const mobiles=[String(r[C.mobile]),...people.map(fields=>fields[4])];
      if(r[C.key]===key) {
        if (r[C.email]!==v.lead || r[C.size]!==p.size) reject_('An earlier submission was saved. Use Check an existing entry.');
        return status_(r);
      }
      if(v.emails.some(e=>emails.includes(e))||v.mobiles.some(m=>mobiles.includes(m))||
         (v.team&&v.team.toLowerCase()===String(r[C.team]).toLowerCase()))
        reject_('An entry conflicts with an existing registration. Use your saved code or contact Tech Titans.');
    }
    const id='VX-'+token_().slice(0,14).toUpperCase();
    const row=[id,'Awaiting payment',p.size,p.size*VX.fee,'','','','','','',now_(),v.name,v.lead,p.mobile,v.college,v.dept,v.year,p.track,v.team,
      v.members[0]||'',v.members[1]||'',v.members[2]||'',key,'',''];
    const i=rows.length+6;
    if(i>sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(),100);
    sheet.getRange(i,6,1,3).setNumberFormat('@');
    sheet.getRange(i,12,1,15).setNumberFormat('@');
    sheet.getRange(i,2,1,row.length).setValues([row]);
    return status_(row);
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
    const f=folder.createFile(Utilities.newBlob(bytes,mime,r[C.id]+'-'+token_().slice(0,8)+(mime==='image/png'?'.png':'.jpg')));
    private_(f);
    const range=sh.getRange(number,2,1,VX.headers.length);
    if(range.getValues()[0][C.id]!==r[C.id]) reject_('Registration moved. Please review your status.');
    r[C.status]='Under review'; r[C.utr]=p.utr; r[C.proof]=f.getUrl();
    r[C.payment]=[qr.vpa,qr.name,qr.pin,now_(),digest].join(' | ');
    r[C.bank]=r[C.amount]=r[C.confirm]=r[C.mail]='';
    range.setValues([r]);
    return status_(r);
  }));
}

// Only the owner's private scheduled trigger can process bank matches.
function review_() {
  return locked_(()=>{
    const sh=desk_(), rows=rows_(sh);
    let quota=MailApp.getRemainingDailyQuota(), count=0;
    for(let i=0;i<rows.length&&count<8;i++){
      const r=rows[i],n=i+6;
      if(!['Under review','Confirmed'].includes(r[C.status])||!r[C.confirm]||
         r[C.mail]==='Sent'||['Sending','Check outbox'].includes(r[C.mail])) continue;
      if(!/^VX-[A-F0-9]{14}$/.test(r[C.id])||r[C.confirm]!==r[C.id]||
         !/^\d{12}$/.test(r[C.utr])||String(r[C.bank])!==String(r[C.utr])||
         ![1,2,3,4].includes(r[C.size])||r[C.amount]!==r[C.due]||r[C.amount]!==r[C.size]*VX.fee||
         !r[C.proof]||!r[C.payment]||rows.some((x,j)=>i!==j&&String(x[C.utr])===String(r[C.utr]))) continue;
      const range=sh.getRange(n,2,1,VX.headers.length);
      if(JSON.stringify(range.getValues()[0])!==JSON.stringify(r)||range.getFormulas()[0].some(Boolean))continue;
      const to=email_(r[C.email]);
      r[C.status]='Confirmed';
      r[C.verified]=r[C.verified]||now_();
      r[C.mail]=quota>0?'Sending':'Queued';
      range.setValues([r]);
      count++;
      if(quota<=0)continue;
      SpreadsheetApp.flush();
      try {
        MailApp.sendEmail({to,subject:'VISTARAX 2K26 registration confirmed • '+r[C.id],
          body:'Tech Titans has verified your payment of INR '+r[C.due]+' for '+r[C.size]+' participant(s).\nRegistration ID: '+r[C.id]+'\nKeep this email for check-in. Questions? techtitan@gmail.com or +91 97915 57351.',
          name:'Tech Titans',replyTo:'techtitan@gmail.com'});
        quota--;
        sh.getRange(n,11).setValue('Sent');
      } catch(e) {
        sh.getRange(n,11).setValue('Check outbox');
      }
    }
  });
}
