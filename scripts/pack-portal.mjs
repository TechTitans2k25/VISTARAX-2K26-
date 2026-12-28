import fs from 'node:fs';
const read = file => fs.readFileSync(file,'utf8');
const [sheet,folder]=[process.env.VX_SHEET,process.env.VX_FOLDER];
if(![sheet,folder].every(v=>/^[a-zA-Z0-9_-]{18,128}$/.test(v || '')))throw Error('Supply VX_SHEET and VX_FOLDER privately.');
const image=read('event-site/src/lib/sample.ts').split('"')[1];
const html=read('apps-script/Portal.html').replace('__DEMO__',image);
const script=read('apps-script/Code.gs').replace('__SHEET__',sheet).replace('__FOLDER__',folder);
process.stdout.write(script+'\nfunction portalHtml_() { return '+JSON.stringify(html)+'; }\n');
