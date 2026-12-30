// Exercise the static Pages output without sending registration requests.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const origin = 'http://127.0.0.1/VISTARAX-2K26-/';
const out = path.resolve('event-site/out');
const snapshots = process.env.VX_SCREENSHOTS || 'mobile-checks';
const screens = [[320,568],[360,740],[390,844],[430,932],[600,900],[768,1024],[1280,820]];

async function serve(route) {
  const url = route.request().url();
  if (url.startsWith('https://script.google.com/')) {
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{ok:true,data:{
      id:'test',mode:'LIVE',fee:300,tracks:['Open Innovation'],
      image:'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg=='
    }}});
  }
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) return route.continue();
  if (!url.startsWith(origin)) return route.abort();
  const key = url.slice(origin.length).split(/[?#]/)[0];
  const file = path.resolve(out,key && !key.endsWith('/') ? key : key+'index.html');
  if (!file.startsWith(out+path.sep) || !fs.existsSync(file)) return route.abort();
  return route.fulfill({path:file});
}
async function run() {
  fs.mkdirSync(snapshots,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    for(const [width,height] of screens) {
      const mobile=width<850;
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',serve);
      await page.goto(origin);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(()=>{
        const canvas=document.querySelector('.stage canvas');
        return canvas && canvas.width===canvas.clientWidth && canvas.width>0;
      });
      const check=()=>page.evaluate(()=>({y:scrollY,width:document.documentElement.scrollWidth}));
      await page.screenshot({path:path.join(snapshots,'home-'+width+'.png')});
      assert.deepEqual(await check(),{y:0,width});
      if(mobile) {
        const title=await page.locator('h1 em').boundingBox();
        const model=await page.locator('.stage').boundingBox();
        const cta=await page.locator('.hero .cta').boundingBox();
        assert.ok(model.y < title.y+title.height && model.y+model.height > title.y,'art beside edition');
        assert.ok(cta.y+cta.height < height,'register above fold');
        await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));
        assert.ok((await check()).y > height);
        await page.reload();
        await page.waitForLoadState('networkidle');
        assert.deepEqual(await check(),{y:0,width},'home after reload');
        if(width===390 && require('../event-site/registration.json').deploymentId) {
          await page.getByRole('button',{name:'Pause animation'}).tap();
          await page.getByRole('button',{name:'Play animation'}).tap();
          await page.getByRole('button',{name:'Open menu'}).tap();
          await page.getByRole('navigation').getByText('Schedule').tap();
          await page.waitForFunction(()=>Math.abs(document.getElementById('timeline').getBoundingClientRect().top)<90);
          await page.screenshot({path:path.join(snapshots,'schedule.png')});
          await page.reload();
          await page.waitForLoadState('networkidle');
          assert.deepEqual(await check(),{y:0,width},'reopening after a section jump');
          await page.locator('.outlineBtn').tap();
          await page.waitForURL(origin+'registration/');
          await page.getByText('Team details',{exact:true}).waitFor();
          assert.deepEqual(await check(),{y:0,width});
          await page.screenshot({path:path.join(snapshots,'registration.png')});
        }
      }
      assert.deepEqual(errors,[]);
      console.log('Layout passed at',width,height);
      await page.close();
    }
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
