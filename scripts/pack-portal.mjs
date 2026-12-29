import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read = file => fs.readFileSync(file,'utf8');
const [sheet,folder]=[process.env.VX_SHEET,process.env.VX_FOLDER];
if(![sheet,folder].every(v=>/^[a-zA-Z0-9_-]{18,128}$/.test(v || '')))throw Error('Supply VX_SHEET and VX_FOLDER privately.');
const image=read('event-site/src/lib/sample.ts').split('"')[1];
const html=read('apps-script/Portal.html').replace('__DEMO__',image);
const script=read('apps-script/Code.gs').replace('__SHEET__',sheet).replace('__FOLDER__',folder);
const {VX_QR_FILE:qrFile,VX_QR_PATH:path,VX_UPI:upi,VX_RECEIVER:receiver}=process.env;
let activate='';
if(qrFile||path||upi||receiver){
  if(!/^[a-zA-Z0-9_-]{18,128}$/.test(qrFile||'')||!path||!upi||!receiver) throw Error('Incomplete payment settings.');
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
  const pin=sha(JSON.stringify([upi,receiver,sha(fs.readFileSync(path)),300]));
  const values={QR_FILE_ID:qrFile,UPI_ID:upi,RECEIVER:receiver,APPROVED_PIN:pin,UNTIL_CLOSED:'YES'};
  activate=`
// Run once in the private editor after setup and organizer approval.
function openRegistration_() {
  const props=PropertiesService.getScriptProperties();
  const verified=${JSON.stringify(values)};
  desk_();
  private_(DriveApp.getFolderById(VX.folder));
  if(props.getProperty('MODE')!=='PRE_REGISTER'||props.getProperty('DEADLINE')||
      props.getProperty('APPROVED_PIN')||qr_(verified).pin!==verified.APPROVED_PIN)
    throw Error('Check the original QR, payment window and mode before activation.');
  props.setProperties({...verified,MODE:'LIVE'});
  console.log('Registration open. Original QR and fee verified.');
}
`;
}
process.stdout.write(script+activate+'\nfunction portalHtml_() { return '+JSON.stringify(html)+'; }\n');
