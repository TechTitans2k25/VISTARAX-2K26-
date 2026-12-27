import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { once } from "node:events";
import { createServer } from "node:net";
import sharp from "sharp";

const folder = mkdtempSync(join(tmpdir(), "vx-test-"));
const sock = createServer().listen(0, "127.0.0.1");
await once(sock, "listening");
const port = String(sock.address().port);
sock.close();
const origin = "http://127.0.0.1:" + port;
const image = background => sharp({create:{width:40,height:48,channels:3,background}}).png().toBuffer();
const qr = await image("blue"), proof = await image("red"), other = await image("yellow");
const random = () => randomBytes(32).toString("hex");
const env = {
  ...process.env, NODE_ENV: "production", APP_ORIGIN: origin, DATABASE_URL: "file:" + join(folder,"test.db"),
  PRIVATE_STORAGE_DIR: folder, SEED_ADMIN_EMAIL: "admin@example.org", SEED_ADMIN_PASSWORD: random(),
  OFFICIAL_QR_SHA256: createHash("sha256").update(qr).digest("hex"), OFFICIAL_UPI_ID: "fixture@invalid",
  OFFICIAL_UPI_NAME: "Test Only", SESSION_SECRET: random(), TRUST_PROXY: "false",
  TURNSTILE_SITE_KEY: "fixture", TURNSTILE_SECRET_KEY: random(),
  GOOGLE_APPS_SCRIPT_WEBHOOK_URL: "https://script.google.com/macros/s/fixture/exec",
  GOOGLE_SHEETS_WEBHOOK_SECRET: random(), GOOGLE_SHEETS_SPREADSHEET_ID: "fixture",
};
let server;
let checks = 0;
async function call(path, expected, cookie="", body, method=body===undefined?"GET":"POST", from=origin) {
  const headers = {cookie};
  if (from) headers.origin = from;
  if (body !== undefined && !(body instanceof FormData)) {
    headers["content-type"]="application/json";
    body = JSON.stringify(body);
  }
  const res = await fetch(origin + "/api/" + path, {headers, method, body});
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : await res.arrayBuffer();
  assert([expected].flat().includes(res.status), path + " " + res.status + " " + (data.error || ""));
  checks++;
  return {data, status:res.status, cookie: res.headers.get("set-cookie")?.split(";")[0], headers:res.headers};
}
try {
  const run = args => execFileSync(process.execPath, args, {env,stdio:"inherit"});
  run(["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"]);
  run(["prisma/seed.mjs"]);
  server = spawn(process.execPath, ["--require","./tests/providers.cjs","node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",port], {env,stdio:"inherit"});
  for(let i=0;i<100;i++) {
    try { if ((await fetch(origin+"/api/public/event")).ok) break; } catch {}
    await pause(150);
  }
  const info = (await call("public/event",200)).data;
  assert.equal(info.settings.isRegistrationOpen,false);
  assert(!JSON.stringify(info).includes("fixture@"));
  await call("admin/settings",401);
  const creds = {email: env.SEED_ADMIN_EMAIL,password:env.SEED_ADMIN_PASSWORD};
  await call("auth/login",403,"",creds,"POST",null);
  await call("auth/login",403,"",creds,"POST","https://wrong.invalid");
  const login=await call("auth/login",200,"",creds);
  const admin=login.cookie;
  assert.match(login.headers.get("set-cookie"),/Secure/i);
  assert.match(login.headers.get("set-cookie"),/HttpOnly/i);
  await call("admin/sheets/sync",500,admin,{}); // HTTP 200 with {ok:false}
  await call("admin/settings",403,admin,{isRegistrationOpen:true},"PATCH","https://wrong.invalid");
  await call("admin/settings",400,admin,{upiId:"other@invalid"},"PATCH");
  const upload = (bytes) => {
    const form = new FormData();
    form.append("qrImage",new Blob([bytes]),"qr.png");
    return form;
  };
  await call("admin/settings/qr",400,admin,upload(other));
  await call("admin/settings/qr",200,admin,upload(qr));
  await call("settings/qr",200);
  const settings=(await call("admin/settings",200,admin)).data.settings;
  const future = new Date(Date.now()+86400000).toISOString();
  await call("admin/settings",200,admin,{...settings,registrationDeadlineIso:future,isRegistrationOpen:true},"PATCH");
  const record = {fullName:"Test Leader",email:"lead@example.org",password:random(),mobile:"9876543210",
    college:"College",department:"IT",yearOfStudy:"3rd Year",city:"Trichy",country:"India",trackId:info.tracks[0].id,
    participationType:"TEAM",teamName:"=Test",teamSize:2,members:[{fullName:"Test Two",email:"two@example.org"}],
    agreedTerms:true,turnstileToken:"ok",role:"ADMIN",totalFee:1};
  await call("registrations",403,"",{...record,turnstileToken:"bad"});
  await call("registrations",403,"",{...record,turnstileToken:"wrong-host"});
  const a = await call("registrations",201,"",record);
  assert.equal(a.data.totalFee,600);
  await call("registrations",409,"",record);
  const b=await call("registrations",201,"",{...record,email:"b@example.org",participationType:"INDIVIDUAL",teamSize:1,members:[]});
  assert.equal(b.data.totalFee,200);
  await call("admin/export",403,a.cookie);
  await call("admin/registrations",403,a.cookie);
  await call("registrations/"+a.data.registrationCode,403,b.cookie);
  const first = async () => (await call("admin/registrations",200,admin)).data.registrations.find(r=>r.registrationCode===a.data.registrationCode);
  const before=await first();
  const review=(registration,expected,data,cookie=admin)=>call("admin/registrations/"+registration.id+"/review",expected,cookie,{
    action:"APPROVE",paymentVersion:registration.payment.updatedAt,...data
  },"PATCH");
  await review(before,409,{});
  const utr="012345678901";
  function pay(who, expected, reference=utr, bytes=proof, amount=who.data.totalFee) {
    const form = new FormData();
    form.append("registrationCode",who.data.registrationCode);
    form.append("utrNumber",reference);
    form.append("amountPaid",String(amount));
    form.append("screenshot",new Blob([bytes]),"receipt.png");
    return call("payments/submit",expected,who.cookie,form);
  }
  await pay(a,400,utr,proof,599.99);
  await pay(a,400,utr,proof.subarray(0,20));
  await pay(a,400,"invalid");
  await pay(a,200);
  await pay(a,409);
  await pay(b,409,utr,other);
  await pay(b,409,"012345678902",proof);
  const submitted=await first();
  const proofUrl="payments/proof/"+submitted.payment.proofs[0].id;
  await call(proofUrl,401);
  await call(proofUrl,403,b.cookie);
  await call(proofUrl,200,a.cookie);
  await call(proofUrl,200,admin);
  await review(submitted,403,{},a.cookie);
  await review(submitted,400,{registrationStatus:"CONFIRMED",action:"REJECT",rejectionReason:"invalid"});
  await review(submitted,400,{bankUtr:utr,bankAmount:10});
  await review(submitted,400,{bankUtr:"000000000000",bankAmount:600});
  await review(submitted,200,{action:"REJECT",rejectionReason:"Recheck",adminNotes:"Private note"});
  await pay(a,200);
  await review(submitted,409,{bankUtr:utr,bankAmount:600});
  const pending=await first();
  await review(pending,200,{action:"MARK_IN_PROGRESS"});
  const inReview=await first();
  await pay(a,409);
  const approved=await review(inReview,200,{bankUtr:utr,bankAmount:600});
  assert.equal(approved.data.registration.status,"CONFIRMED");
  await review(inReview,409,{action:"REJECT",rejectionReason:"Stale"});
  await pay(a,409);
  for(const path of ["participant/dashboard","registrations/"+a.data.registrationCode]) {
    const result=await call(path,200,a.cookie);
    assert.doesNotMatch(JSON.stringify(result.data),/adminNotes|Private note|storageKey|passwordHash|verifiedById/);
    assert.match(result.headers.get("cache-control"),/no-store/);
  }
  const c=await call("registrations",201,"",{...record,email:"c@example.org",participationType:"INDIVIDUAL",teamSize:1,members:[]});
  const race=await Promise.all([
    pay(b,[200,409],"012345678902",other),
    pay(c,[200,409],"012345678903",other),
  ]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const loser = race[0].status===409 ? b : c;
  await pay(loser,409,race[0].status===409 ? "012345678903":"012345678902",await image("green"));
  await call("admin/sheets/sync",200,admin,{});
  await call("admin/export?format=xlsx",200,admin);
  const csv=await call("admin/export",200,admin);
  assert.match(Buffer.from(csv.data).toString(),/'=Test/);
  await call("admin/settings",200,admin,{registrationDeadlineIso:"2020-01-01T00:00:00.000Z"},"PATCH");
  await call("registrations",403,"",{...record,email:"closed@example.org"});
  await call("auth/logout",200,admin,{});
  await call("admin/settings",401,admin);
  for(let i=0; i<8; i++) await call("auth/login",401,"",{email:"nobody@example.org",password:random()});
  await call("auth/login",429,"",{email:"nobody@example.org",password:random()});
  const files=await import("node:fs");
  writeFileSync(join(folder,"qr",files.readdirSync(join(folder,"qr"))[0]),other);
  await call("settings/qr",503);
  console.log("Passed", checks, "HTTP status checks plus response, privacy, export and state assertions.");
} finally {
  if(server && server.exitCode === null) {
    const done=once(server,"exit");
    server.kill();
    await done;
  }
  rmSync(folder,{force:true,recursive:true});
}
